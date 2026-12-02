// Peças comuns dos modelos "de verdade" (objeto principal feito na hora): material liso com reflexo,
// textura desenhada em canvas (tela de celular, papel impresso, visor) e fontes já carregadas.
// Tudo é guiado pelo tempo "t" que vem do quadro atual: nada de relógio próprio.
import React, { useContext, useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { continueRender, delayRender } from 'remotion';
import { ContextoAcabamento, type PropsModelo } from '../modelos';
import { fonteVariante } from '../../estilos/fontes';
import { texturaProcedural, semente } from '../texturas';

/** Material liso (sem facetas), com reflexo da HDRI; "brilho" do objeto aumenta o reflexo. */
export const MatReal: React.FC<{
  c: string;
  rug?: number; // rugosidade 0 (espelho) a 1 (fosco)
  metal?: number;
  mapa?: THREE.Texture | null;
  relevo?: THREE.Texture | null;
  forcaRelevo?: number;
  opac?: number;
  emissivo?: string;
  forcaEmissivo?: number;
  verniz?: number; // camada de verniz (cerâmica, plástico brilhante)
  lados?: 'frente' | 'dois';
  vidro?: boolean;
  attach?: string; // "material-0", "material-1"... quando a malha tem mais de um material
  mapaEmissivo?: THREE.Texture | null; // só o que é claro nesta imagem acende (dígitos de visor)
}> = ({ c, rug = 0.5, metal = 0, mapa, relevo, forcaRelevo = 1, opac = 1, emissivo, forcaEmissivo = 1, verniz, lados, vidro, attach, mapaEmissivo }) => {
  const a = useContext(ContextoAcabamento);
  const opacidade = opac * a.opacidade;
  const rugosidade = Math.max(0.02, rug - a.brilho * 0.25);
  const comum = {
    attach,
    color: c,
    roughness: rugosidade,
    metalness: metal,
    map: mapa ?? null,
    bumpMap: relevo ?? null,
    bumpScale: forcaRelevo,
    transparent: opacidade < 1 || vidro,
    opacity: opacidade,
    depthWrite: !vidro && opacidade >= 0.99,
    side: lados === 'dois' ? THREE.DoubleSide : THREE.FrontSide,
    emissive: a.emissivo ?? emissivo ?? '#000000',
    emissiveMap: a.emissivo ? null : (mapaEmissivo ?? null),
    emissiveIntensity: a.emissivo ? a.forca : emissivo ? forcaEmissivo : 0,
    envMapIntensity: 1 + a.brilho * 2 + (metal > 0.5 ? 0.6 : 0),
  };
  if (verniz !== undefined) return <meshPhysicalMaterial {...comum} clearcoat={verniz} clearcoatRoughness={0.12} />;
  return <meshStandardMaterial {...comum} />;
};

// ---------- fontes do canvas ----------

const FONTES_CANVAS: Array<[string, string, 'normal' | 'italic']> = [
  ['Inter', '400', 'normal'],
  ['Inter', '600', 'normal'],
  ['Inter', '700', 'normal'],
  ['Inter', '800', 'normal'],
  ['Playfair Display', '700', 'normal'],
  ['Playfair Display', '700', 'italic'],
  ['Space Grotesk', '700', 'normal'],
  ['Caveat', '700', 'normal'],
];

/** Família CSS já carregada para usar em ctx.font. */
export function familia(nome: string, peso = '400', estilo: 'normal' | 'italic' = 'normal') {
  return String(fonteVariante(nome, peso, estilo).fontFamily);
}

/** ctx.font pronto: fonteCanvas(40, 'Inter', '700'). */
export function fonteCanvas(px: number, nome = 'Inter', peso = '400', estilo: 'normal' | 'italic' = 'normal') {
  return `${estilo === 'italic' ? 'italic ' : ''}${peso} ${px}px ${familia(nome, peso, estilo)}`;
}

/**
 * Segura o quadro até as fontes do canvas carregarem (o palco só monta depois disso,
 * para o texto desenhado nas telas e papéis nunca sair na fonte reserva).
 */
export function useFontesCanvas(): boolean {
  const descritores = useMemo(() => FONTES_CANVAS.map(([n, p, e]) => fonteCanvas(40, n, p, e)), []);
  const [pronto, setPronto] = useState(() => descritores.every((d) => document.fonts.check(d)));
  useEffect(() => {
    if (pronto) return;
    const h = delayRender('fontes do palco 3D');
    Promise.all(descritores.map((d) => document.fonts.load(d)))
      .catch(() => null)
      .then(() => {
        setPronto(true);
        continueRender(h);
      });
  }, [descritores, pronto]);
  return pronto;
}

// ---------- textura desenhada ----------

/**
 * Textura de canvas que é redesenhada só quando "chave" muda (ex.: o número do visor, a linha que
 * apareceu no papel). "desenhar" recebe o contexto 2D já limpo.
 */
export function useCanvasTextura(largura: number, altura: number, chave: string, desenhar: (g: CanvasRenderingContext2D, l: number, a: number) => void, opcoes?: { cor?: boolean }) {
  const { canvas, tx } = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = largura;
    canvas.height = altura;
    const tx = new THREE.CanvasTexture(canvas);
    if (opcoes?.cor !== false) tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 8;
    return { canvas, tx };
  }, [largura, altura]); // eslint-disable-line react-hooks/exhaustive-deps
  useMemo(() => {
    const g = canvas.getContext('2d')!;
    g.clearRect(0, 0, largura, altura);
    desenhar(g, largura, altura);
    tx.needsUpdate = true;
  }, [chave, canvas]); // eslint-disable-line react-hooks/exhaustive-deps
  return tx;
}

/** Progresso 0→1 entre dois tempos (com suavização). */
export const prog = (t: number, de: number, dur: number) => {
  const x = Math.max(0, Math.min(1, (t - de) / Math.max(0.001, dur)));
  return x * x * (3 - 2 * x);
};

/** Número com vírgula no padrão do Brasil. */
export const reais = (v: number, casas = 2) => v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });

/** Retângulo de cantos redondos no canvas. */
export function caixaRedonda(g: CanvasRenderingContext2D, x: number, y: number, l: number, a: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + l, y, x + l, y + a, r);
  g.arcTo(x + l, y + a, x, y + a, r);
  g.arcTo(x, y + a, x, y, r);
  g.arcTo(x, y, x + l, y, r);
  g.closePath();
}

/** Forma 2D de retângulo com cantos redondos (para extrudar corpos de aparelho). */
export function formaRedonda(l: number, a: number, r: number) {
  const s = new THREE.Shape();
  const x = -l / 2;
  const y = -a / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + l - r, y);
  s.quadraticCurveTo(x + l, y, x + l, y + r);
  s.lineTo(x + l, y + a - r);
  s.quadraticCurveTo(x + l, y + a, x + l - r, y + a);
  s.lineTo(x + r, y + a);
  s.quadraticCurveTo(x, y + a, x, y + a - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Caixa de cantos arredondados (corpo de aparelho), centrada, de pé no eixo y. */
export function caixaArredondada(l: number, a: number, p: number, r: number, chanfro = 0) {
  const g = new THREE.ExtrudeGeometry(formaRedonda(l, a, r), {
    depth: p - chanfro * 2,
    bevelEnabled: chanfro > 0,
    bevelThickness: chanfro,
    bevelSize: chanfro,
    bevelSegments: 3,
    curveSegments: 10,
  });
  g.translate(0, 0, -(p - chanfro * 2) / 2);
  g.computeVertexNormals();
  return g;
}

// ---------- modelos de apoio ----------

/**
 * Piso com textura: um retângulo de grama, terra, asfalto, calçada, areia, água, plantação...
 * dados: textura, largura (x), comprimento (z), escala (tamanho de cada repetição), brilho.
 */
export const Piso: React.FC<PropsModelo> = ({ dados }) => {
  const tipo = String(dados.textura ?? 'terra');
  const l = Number(dados.largura ?? 10);
  const c = Number(dados.comprimento ?? 10);
  const esc = Number(dados.escalaTextura ?? 6);
  const corBase = dados.cor as string | undefined;
  const mapa = useMemo(() => {
    const t = texturaProcedural(tipo, corBase).clone();
    t.repeat.set(l / esc, c / esc);
    t.needsUpdate = true;
    return t;
  }, [tipo, corBase, l, c, esc]);
  const alt = Number(dados.altura ?? 0.02);
  return (
    <mesh position={[0, alt, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[l, c]} />
      <MatReal c="#ffffff" mapa={mapa} relevo={mapa} forcaRelevo={esc * 0.003} rug={tipo === 'agua' ? 0.08 : 0.95} metal={0} />
    </mesh>
  );
};

/**
 * Poeira no ar contra a luz: pontinhos claros flutuando devagar numa caixa.
 * dados: tamanho [x, y, z] da caixa, quantidade, ponto (tamanho do grão).
 * O grão tem tamanho máximo na tela e some perto da câmera (nada de bolha clara na frente da lente).
 */
export const Poeira: React.FC<PropsModelo> = ({ t, dados }) => {
  const [lx, ly, lz] = (dados.tamanho as [number, number, number]) ?? [20, 10, 20];
  const n = Number(dados.quantidade ?? 220);
  const grao = Number(dados.ponto ?? 0.06);
  const base = useMemo(() => {
    const r = semente(42);
    return Array.from({ length: n }, () => [r() * lx - lx / 2, r() * ly, r() * lz - lz / 2, r() * 6.28, 0.4 + r() * 0.8]);
  }, [n, lx, ly, lz]);
  const { geo, mat } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { tam: { value: grao }, perto: { value: grao * 25 } },
      vertexShader: `
        uniform float tam; uniform float perto; varying float a;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float d = -mv.z;
          gl_PointSize = clamp(tam * 1400.0 / d, 1.5, 9.0);
          a = smoothstep(perto, perto * 2.5, d) * (1.0 - smoothstep(perto * 30.0, perto * 60.0, d));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        varying float a;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          float k = (1.0 - smoothstep(0.0, 1.0, r)) * a * 0.55;
          gl_FragColor = vec4(1.0, 0.92, 0.78, k);
        }`,
    });
    return { geo, mat };
  }, [n, grao]);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  base.forEach(([x, y, z, f, v], i) => {
    pos.setXYZ(i, x + Math.sin(t * 0.3 * v + f) * lx * 0.03, (y + t * 0.03 * ly * v) % ly, z + Math.cos(t * 0.25 * v + f) * lz * 0.03);
  });
  pos.needsUpdate = true;
  return <points geometry={geo} material={mat} frustumCulled={false} />;
};

/**
 * Fio pendurado entre pontos (fios de poste): catenária simples.
 * dados: pontos [[x,y,z], ...] (em coordenadas do palco, a posição do objeto fica em 0), cai (barriga, m), espessura, cor.
 */
export const Fio: React.FC<PropsModelo> = ({ dados }) => {
  const pontos = (dados.pontos as [number, number, number][]) ?? [];
  const cai = Number(dados.cai ?? 0.6);
  const esp = Number(dados.espessura ?? 0.03);
  const geo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < pontos.length - 1; i++) {
      const a = new THREE.Vector3(...pontos[i]);
      const b = new THREE.Vector3(...pontos[i + 1]);
      for (let k = 0; k <= 16; k++) {
        if (i > 0 && k === 0) continue;
        const p = k / 16;
        const v = a.clone().lerp(b, p);
        v.y -= Math.sin(Math.PI * p) * cai;
        pts.push(v);
      }
    }
    if (pts.length < 2) return null;
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, esp, 5, false);
  }, [JSON.stringify(pontos), cai, esp]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!geo) return null;
  return (
    <mesh geometry={geo}>
      <MatReal c={String(dados.cor ?? '#2a2622')} rug={0.6} />
    </mesh>
  );
};

/** Ponto de um fio no parâmetro p (0..1 no trecho i): a mesma conta do Fio, para o pacote andar nele. */
export function pontoNoFio(a: [number, number, number], b: [number, number, number], p: number, cai: number): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p - Math.sin(Math.PI * p) * cai, a[2] + (b[2] - a[2]) * p];
}
