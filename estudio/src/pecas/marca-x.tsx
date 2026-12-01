import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { clamp } from '../util';
import { VERMELHO_CANETA, tremido, type Px } from './soltas';

type Dados = {
  cor?: string;
  tamanho?: number; // px (padrão 70)
  espessura?: number; // px do traço (padrão 10)
  atraso?: number; // s entre um X e o próximo (padrão 0.12)
  _px?: Px[];
};

/**
 * X vermelho riscado à mão, um em cada ponto ("ancoras" 3D ou "pontos" na tela), em cascata.
 * Para marcar o que foi cortado, desligado ou está errado (as placas solares das referências).
 */
export const MarcaX: React.FC<PropsPeca<Dados>> = ({ dados }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t0 = frame / fps - (dados.entraEm ?? 0);
  const cor = dados.cor ?? VERMELHO_CANETA;
  const s = (dados.tamanho ?? 70) / 2;
  const esp = dados.espessura ?? 10;
  const atraso = dados.atraso ?? 0.12;
  return (
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      {(dados._px ?? []).map((p, i) => {
        const t = t0 - i * atraso;
        if (t < 0 || !p.visivel) return null;
        const r1 = interpolate(t, [0, 0.09], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
        const r2 = interpolate(t, [0.1, 0.19], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
        const pop = interpolate(t, [0, 0.22], [1.35, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
        const j = (k: number) => tremido(i * 7 + k) * s * 0.18;
        const giro = tremido(i * 3 + 1) * 16;
        return (
          <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${giro}) scale(${pop})`}>
            <path
              d={`M ${-s + j(1)} ${-s + j(2)} Q ${j(3)} ${j(4)} ${s + j(5)} ${s + j(6)}`}
              fill="none"
              stroke={cor}
              strokeWidth={esp}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - r1}
            />
            <path
              d={`M ${s + j(7)} ${-s + j(8)} Q ${j(9)} ${j(10)} ${-s + j(11)} ${s + j(12)}`}
              fill="none"
              stroke={cor}
              strokeWidth={esp}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - r2}
            />
          </g>
        );
      })}
    </svg>
  );
};
