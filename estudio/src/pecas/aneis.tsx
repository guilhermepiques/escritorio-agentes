// Anel de efeito desenhado no plano do mapa (cenário "mapa-noite"): abre do centro até o raio
// pedido, na perspectiva do mapa. Tracejado (alcance de luz) ou cheio com borda viva (área).
// Peça solta: "pontos" são 2 referências quaisquer do mundo (ex.: [[0, 0], [1, 1]]) só para a
// peça saber onde a câmera 2D está; o anel sai do "centro" e do "raio" em km.
import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { clamp } from '../util';
import { mundoParaTela, zoomDe, type Px } from './soltas';
import { Z_MIN, projMapa } from '../cenarios/mapa-proj';

type Dados = {
  pontos?: [number, number][];
  centro?: [number, number]; // km (leste, norte) do centro do mapa
  raio: number; // km
  abreEm?: number;
  chegaEm?: number; // quando chega no raio (padrão abreEm + 1,2)
  cor?: string;
  tracejado?: boolean;
  preenchimento?: number; // opacidade do miolo (0 = sem)
  pulso?: boolean; // a borda pulsa de leve depois de abrir (padrão sim)
  _px?: Px[];
};

export const Aneis: React.FC<PropsPeca<Dados>> = ({ dados }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const w = dados.pontos;
  const px = dados._px;
  const aTela = mundoParaTela(w, px);
  const zoom = zoomDe(w, px);
  const ini = dados.abreEm ?? dados.entraEm ?? 0;
  const fim = dados.chegaEm ?? ini + 1.2;
  const u = interpolate(t, [ini, fim], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  if (t < ini) return null;
  const r = Math.max(0.05, dados.raio * u);
  const [cX, cY] = dados.centro ?? [0, 0];
  const cor = dados.cor ?? '#FFB547';
  let d = '';
  let caneta = false;
  let completo = true;
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const [x, y, z] = projMapa(cX + Math.cos(a) * r, cY + Math.sin(a) * r);
    if (z < Z_MIN) {
      caneta = false;
      completo = false;
      continue;
    }
    const [sx, sy] = aTela(x, y);
    d += `${caneta ? 'L' : 'M'}${sx.toFixed(1)} ${sy.toFixed(1)}`;
    caneta = true;
  }
  const pulso = dados.pulso === false || t < fim ? 0 : Math.sin((t - fim) * 4) * 0.5 + 0.5;
  const esp = (dados.tracejado ? 5 : 6) * Math.max(0.7, Math.min(1.6, zoom));
  return (
    <svg style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }} width={1080} height={1920}>
      {dados.preenchimento && completo ? <path d={`${d}Z`} fill={cor} opacity={dados.preenchimento} /> : null}
      <path d={d} fill="none" stroke={cor} strokeOpacity={0.35 + 0.2 * pulso} strokeWidth={esp * 3.2} strokeLinejoin="round" style={{ filter: 'blur(6px)' }} />
      <path d={d} fill="none" stroke={cor} strokeWidth={esp} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={dados.tracejado ? `${esp * 4} ${esp * 3}` : undefined} />
    </svg>
  );
};
