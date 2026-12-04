// Câmera 2D: zoom, pan, giro e corte seco sobre o cenário (e sobre as peças presas a um ponto).
// Tudo sai do tempo da cena (nunca de relógio próprio), com as mesmas curvas do palco 3D.
//
// Coordenadas do "mundo": [x, y] de 0 a 1 é a tela padrão (0,5, 0,5 = centro). O cenário é
// desenhado maior que a tela (MARGEM de cada lado), então dá para afastar até zoom 0,7 e
// andar para os lados sem ver a borda.
import type { Camera2D } from './tipos';
import { amostrar, lerp } from './palco3d/anim';

export const LARGURA = 1080;
export const ALTURA = 1920;
/** Quanto o mundo desenhado passa da tela, de cada lado (fração da tela). */
export const MARGEM = 0.3;
/** Retângulo do mundo em pixels (para o viewBox das camadas do cenário). */
export const MUNDO = {
  x: -LARGURA * MARGEM,
  y: -ALTURA * MARGEM,
  w: LARGURA * (1 + 2 * MARGEM),
  h: ALTURA * (1 + 2 * MARGEM),
};

export type Pose2D = { x: number; y: number; zoom: number; giro: number; dx: number; dy: number };

export const POSE_PARADA: Pose2D = { x: 0.5, y: 0.5, zoom: 1, giro: 0, dx: 0, dy: 0 };

/** Onde a câmera está no instante t (s da cena). */
export function poseCamera2D(cam: Camera2D | undefined, t: number): Pose2D {
  if (!cam) return POSE_PARADA;
  const chaves = cam.pontos ?? [];
  let x = amostrar<number>(chaves, 'x', t, 0.5, lerp);
  let y = amostrar<number>(chaves, 'y', t, 0.5, lerp);
  let zoom = amostrar<number>(chaves, 'zoom', t, 1, lerp);
  const giro = amostrar<number>(chaves, 'giro', t, 0, lerp);
  // deriva: a câmera nunca fica parada de todo (respira devagar)
  const d = cam.deriva ?? 1;
  if (d) {
    // no cenário contínuo o respiro conta do começo da primeira cena, para não dar salto na troca
    const td = t + (cam.derivaDesde ?? 0);
    x += Math.sin(td * 0.55) * 0.004 * d;
    y += Math.sin(td * 0.7 + 1) * 0.003 * d;
    zoom *= 1 + Math.sin(td * 0.45 + 0.5) * 0.008 * d;
  }
  // tremor (impacto): a força some aos poucos
  let dx = 0;
  let dy = 0;
  const tremores = Array.isArray(cam.tremor) ? cam.tremor : cam.tremor ? [cam.tremor] : [];
  for (const tr of tremores) {
    if (t >= tr.de && t <= tr.ate) {
      const f = (tr.forca ?? 1) * 18 * (1 - (t - tr.de) / Math.max(0.01, tr.ate - tr.de));
      dx += Math.sin(t * 61) * f;
      dy += Math.sin(t * 47 + 2) * f;
    }
  }
  return { x, y, zoom: Math.max(0.3, zoom), giro, dx, dy };
}

/** A pose vista por uma camada com profundidade `fator` (0 = longe, quase parada; 1 = plano das peças; >1 = primeiro plano). */
export function poseNaCamada(p: Pose2D, fator: number): Pose2D {
  return {
    x: 0.5 + (p.x - 0.5) * fator,
    y: 0.5 + (p.y - 0.5) * fator,
    zoom: Math.max(0.3, 1 + (p.zoom - 1) * fator),
    giro: p.giro,
    dx: p.dx * Math.min(1, fator),
    dy: p.dy * Math.min(1, fator),
  };
}

/** transform CSS (com transform-origin 0 0) de uma camada do tamanho da tela. */
export function transformCamera(p: Pose2D, fator = 1): string {
  const q = poseNaCamada(p, fator);
  return `translate(${LARGURA / 2 + q.dx}px, ${ALTURA / 2 + q.dy}px) rotate(${q.giro}deg) scale(${q.zoom}) translate(${-q.x * LARGURA}px, ${-q.y * ALTURA}px)`;
}

/** Ponto do mundo ([x, y] de 0 a 1) → pixels na tela, como a câmera mostra. */
export function projetar2D(p: Pose2D, ponto: [number, number], fator = 1): { x: number; y: number } {
  const q = poseNaCamada(p, fator);
  const wx = (ponto[0] - q.x) * LARGURA * q.zoom;
  const wy = (ponto[1] - q.y) * ALTURA * q.zoom;
  const r = (q.giro * Math.PI) / 180;
  return {
    x: LARGURA / 2 + q.dx + wx * Math.cos(r) - wy * Math.sin(r),
    y: ALTURA / 2 + q.dy + wx * Math.sin(r) + wy * Math.cos(r),
  };
}
