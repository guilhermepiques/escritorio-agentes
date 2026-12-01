import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { clamp } from '../util';
import { VERMELHO_CANETA, type Px } from './soltas';

type Dados = {
  cor?: string;
  tamanho?: number; // diâmetro em px (padrão 220)
  _px?: Px[];
};

/**
 * Alvo vermelho sobre um ponto: os anéis se desenham, a mira fecha e o anel de fora gira devagar.
 * Para apontar "é aqui", "este é o alvo", "quem perde".
 */
export const Alvo: React.FC<PropsPeca<Dados>> = ({ dados }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = dados._px?.[0];
  const t = frame / fps - (dados.entraEm ?? 0);
  if (!p || t < 0) return null;
  const cor = dados.cor ?? VERMELHO_CANETA;
  const r = (dados.tamanho ?? 220) / 2;
  const fecha = interpolate(t, [0, 0.35], [1.7, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const aparece = interpolate(t, [0, 0.12], [0, 1], clamp);
  const anel = (k: number) => interpolate(t, [0.05 + k * 0.08, 0.4 + k * 0.08], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const pulso = 1 + Math.sin(t * 4.5) * 0.035 * interpolate(t, [0.5, 0.8], [0, 1], clamp);
  const giro = t * 25;
  return (
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <g transform={`translate(${p.x} ${p.y}) scale(${fecha * pulso})`} opacity={aparece}>
        <circle r={r} fill="none" stroke={cor} strokeWidth={5} strokeDasharray="18 12" transform={`rotate(${giro})`} opacity={0.85} />
        {[0.72, 0.44].map((f, k) => (
          <circle
            key={k}
            r={r * f}
            fill="none"
            stroke={cor}
            strokeWidth={k === 0 ? 8 : 7}
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - anel(k)}
            transform="rotate(-90)"
          />
        ))}
        <circle r={r * 0.12} fill={cor} opacity={anel(2)} />
        {[0, 90, 180, 270].map((g) => (
          <line key={g} x1={r * 0.82} y1={0} x2={r * 1.18} y2={0} stroke={cor} strokeWidth={7} strokeLinecap="round" transform={`rotate(${g})`} opacity={anel(1)} />
        ))}
      </g>
    </svg>
  );
};
