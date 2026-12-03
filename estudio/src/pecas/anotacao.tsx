import React, { useEffect, useRef, useState } from 'react';
import { Easing, continueRender, delayRender, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { esperaFonteVariante, fonteVariante } from '../estilos/fontes';
import { clamp } from '../util';
import { VERMELHO_CANETA, type Px } from './soltas';

type Dados = {
  texto: string;
  cor?: string;
  tamanho?: number; // px da letra (padrão 58)
  lado?: 'direita' | 'esquerda' | 'cima' | 'baixo'; // onde o texto fica em relação ao ponto (padrão direita)
  distancia?: number; // px entre o ponto e o texto (padrão 190)
  riscarEm?: number; // um traço risca o texto nesse tempo ("como quem corrige")
  _px?: Px[];
};

/**
 * Largura real do texto, medida na própria página depois que as fontes carregaram. O quadro em que
 * a anotação aparece espera a medida (delayRender), então a trava da borda já vale nele.
 */
function useLarguraReal(ativo: boolean, texto: string): [React.RefObject<HTMLSpanElement | null>, number | null] {
  const ref = useRef<HTMLSpanElement>(null);
  const [larg, setLarg] = useState<number | null>(null);
  const espera = useRef<number | null>(null);
  if (ativo && larg === null && espera.current === null) espera.current = delayRender('medindo o texto da anotação');
  useEffect(() => {
    if (!ativo || larg !== null) return;
    let vivo = true;
    // espera a Caveat do Remotion terminar de carregar e só então mede
    esperaFonteVariante('Caveat', '700')
      .catch(() => undefined)
      .then(() => {
        if (vivo) setLarg(ref.current?.offsetWidth ?? 0);
      });
    return () => {
      vivo = false;
    };
  }, [ativo, larg, texto]);
  useEffect(() => {
    if (larg !== null && espera.current !== null) {
      continueRender(espera.current);
      espera.current = null;
    }
  }, [larg]);
  useEffect(
    () => () => {
      if (espera.current !== null) continueRender(espera.current);
    },
    [],
  );
  return [ref, larg];
}

/**
 * Anotação à mão, como caneta vermelha sobre a imagem: o texto se escreve e uma seta curva aponta para o ponto.
 * Use com "ancora" (ponto 3D, acompanha a câmera) ou "ponto" ([x, y] de 0 a 1).
 */
export const Anotacao: React.FC<PropsPeca<Dados>> = ({ dados }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = dados._px?.[0];
  const t = frame / fps - (dados.entraEm ?? 0);
  const tam = dados.tamanho ?? 58;
  const fonteTexto = fonteVariante('Caveat', '700');
  const [refTexto, larg] = useLarguraReal(!!p && t >= 0, dados.texto);
  if (!p || t < 0) return null;
  const cor = dados.cor ?? VERMELHO_CANETA;
  const dist = dados.distancia ?? 190;
  const lado = dados.lado ?? 'direita';

  // onde começa o texto (A) em relação ao ponto (P)
  const desl: Record<string, [number, number]> = {
    direita: [dist, -dist * 0.55],
    esquerda: [-dist, -dist * 0.55],
    cima: [dist * 0.25, -dist],
    baixo: [dist * 0.25, dist],
  };
  const [dx, dy] = desl[lado] ?? desl.direita;
  // o texto nunca sai da tela: perto da borda ele chega para dentro, e a seta sai de onde ele ficou
  const minX = 24;
  const maxX = 1056;
  let ax = p.x + dx;
  if (larg !== null) {
    if (lado === 'esquerda') ax = Math.min(Math.max(ax, minX + larg), maxX);
    else if (lado === 'cima' || lado === 'baixo') ax = Math.min(Math.max(ax, minX + larg / 2), maxX - larg / 2);
    else ax = Math.max(Math.min(ax, maxX - larg), minX);
  }
  const ay = p.y + dy;

  // 1) o texto se escreve da esquerda para a direita; 2) a seta se desenha até o ponto
  const escrita = interpolate(t, [0, 0.45], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const traco = interpolate(t, [0.3, 0.65], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const ponta = interpolate(t, [0.6, 0.72], [0, 1], clamp);

  // seta: sai da beira do texto, curva, e para um pouco antes do ponto
  const sx = ax - Math.sign(dx || 1) * 14;
  const sy = ay + (lado === 'baixo' ? -10 : lado === 'cima' ? 10 : tam * 0.15);
  const comp = Math.hypot(p.x - sx, p.y - sy) || 1;
  const ux = (p.x - sx) / comp;
  const uy = (p.y - sy) / comp;
  const ex = p.x - ux * 16;
  const ey = p.y - uy * 16;
  const curva = (lado === 'esquerda' ? -1 : 1) * comp * 0.28;
  const cx = (sx + ex) / 2 - uy * curva;
  const cy = (sy + ey) / 2 + ux * curva;
  // direção da ponta: tangente no fim da curva
  const tx = ex - cx;
  const ty = ey - cy;
  const tl = Math.hypot(tx, ty) || 1;
  const ang = Math.atan2(ty / tl, tx / tl);
  const asa = 22;
  const a1 = [ex - Math.cos(ang - 0.5) * asa, ey - Math.sin(ang - 0.5) * asa];
  const a2 = [ex - Math.cos(ang + 0.5) * asa, ey - Math.sin(ang + 0.5) * asa];

  const caixa: React.CSSProperties =
    lado === 'esquerda'
      ? { right: 1080 - ax, top: ay - tam * 0.62, textAlign: 'right' }
      : lado === 'cima'
        ? { left: ax - 300, width: 600, bottom: 1920 - ay, textAlign: 'center' }
        : lado === 'baixo'
          ? { left: ax - 300, width: 600, top: ay, textAlign: 'center' }
          : { left: ax, top: ay - tam * 0.62, textAlign: 'left' };

  return (
    <>
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <path
          d={`M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`}
          fill="none"
          stroke="rgba(251,244,234,0.85)"
          strokeWidth={12}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - traco}
        />
        <path
          d={`M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`}
          fill="none"
          stroke={cor}
          strokeWidth={6}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - traco}
        />
        <path
          d={`M ${a1[0]} ${a1[1]} L ${ex} ${ey} L ${a2[0]} ${a2[1]}`}
          fill="none"
          stroke={cor}
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={ponta}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          ...caixa,
          ...fonteTexto,
          fontSize: tam,
          lineHeight: 1,
          color: cor,
          whiteSpace: 'pre',
          transform: 'rotate(-3deg)',
          // halo creme em volta da letra: a caneta vermelha lê sobre madeira, cerâmica ou papel
          textShadow: [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, -2], [-2, 2], [2, 2]].map(([x, y]) => `${x}px ${y}px 0 rgba(251,244,234,0.92)`).join(', ') + ', 0 0 14px rgba(251,244,234,0.7)',
          clipPath: `inset(-20% ${(1 - escrita) * 100}% -20% -5%)`,
        }}
      >
        {/* o texto (e o traço que risca) medem só a palavra, não a caixa de 600 px de "cima"/"baixo" */}
        <span ref={refTexto} style={{ position: 'relative', display: 'inline-block' }}>
          {dados.texto}
          {dados.riscarEm !== undefined ? (
            <span
              style={{
                position: 'absolute',
                left: '-4%',
                top: '52%',
                height: Math.max(5, tam * 0.09),
                borderRadius: 4,
                background: cor,
                width: `${108 * interpolate(frame / fps, [dados.riscarEm, dados.riscarEm + 0.3], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) })}%`,
              }}
            />
          ) : null}
        </span>
      </div>
    </>
  );
};
