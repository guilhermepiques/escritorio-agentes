// Clarão: a tela inteira clareia num tom quente a partir de um ponto (o céu fica amarelo-claro)
// e volta ao normal. Peça solta: "ponto" é de onde vem a luz. Sem som (ponha "vidro" nos efeitos).
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { clamp } from '../util';
import type { Px } from './soltas';

type Dados = { acendeEm?: number; dura?: number; cor?: string; forca?: number; _px?: Px[] };

export const Clarao: React.FC<PropsPeca<Dados>> = ({ dados }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const ini = dados.acendeEm ?? dados.entraEm ?? 0;
  const dura = dados.dura ?? 0.8;
  const f = dados.forca ?? 1;
  const v = interpolate(t, [ini, ini + 0.08, ini + dura * 0.45, ini + dura + 0.5], [0, 1, 0.75, 0], clamp) * f;
  if (v <= 0.001) return null;
  const p = dados._px?.[0] ?? { x: 540, y: 700 };
  const cor = dados.cor ?? '#FFE9A8';
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${p.x}px ${p.y}px, #ffffff 0%, ${cor} 22%, rgba(255,181,71,0.55) 55%, rgba(255,181,71,0.25) 100%)`, opacity: v * 0.85, mixBlendMode: 'screen' }} />
      <AbsoluteFill style={{ background: '#fff7dc', opacity: v * 0.25 }} />
    </AbsoluteFill>
  );
};
