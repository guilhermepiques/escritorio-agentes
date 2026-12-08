// Bola de futebol genérica (gomos pretos e brancos) parada num ponto; com "chuteEm" ela voa em
// arco até o segundo ponto, girando e diminuindo com a distância, e a rede estufa na chegada.
// Peça solta: "pontos": [[x, y] da bola, [x, y] do fundo do gol] (no cenário "gramado":
// marca [0.5, 0.797] e gol [0.5, 0.556]). Acompanha a câmera 2D.
import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { clamp } from '../util';
import type { Px } from './soltas';

type Dados = {
  pontos?: [number, number][];
  chuteEm?: number;
  duracao?: number; // s do voo (padrão 0,55)
  tamanho?: number; // diâmetro da bola na marca, em px com zoom 1 (padrão 64)
  _px?: Px[];
};

/** Bola com gomos: pentágono preto no meio e pedaços em volta, sombreada. */
export const Bola: React.FC<{ r: number; giro: number }> = ({ r, giro }) => {
  const pent = (cx: number, cy: number, s: number, rot: number) =>
    Array.from({ length: 5 }, (_, i) => {
      const a = ((rot + i * 72 - 90) * Math.PI) / 180;
      return `${cx + Math.cos(a) * s},${cy + Math.sin(a) * s}`;
    }).join(' ');
  return (
    <g>
      <defs>
        <radialGradient id="bola-luz" cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.65" stopColor="#e6ebe8" />
          <stop offset="1" stopColor="#8e9a95" />
        </radialGradient>
        <clipPath id="bola-clip">
          <circle cx={0} cy={0} r={r} />
        </clipPath>
      </defs>
      <circle cx={0} cy={0} r={r} fill="url(#bola-luz)" />
      <g clipPath="url(#bola-clip)" transform={`rotate(${giro})`}>
        <polygon points={pent(0, 0, r * 0.36, 0)} fill="#1b1f22" />
        {[0, 72, 144, 216, 288].map((a, i) => {
          const rad = ((a - 90) * Math.PI) / 180;
          return <polygon key={i} points={pent(Math.cos(rad) * r * 0.95, Math.sin(rad) * r * 0.95, r * 0.3, 36)} fill="#1b1f22" />;
        })}
        {[0, 72, 144, 216, 288].map((a, i) => {
          const rad = ((a - 90) * Math.PI) / 180;
          return <line key={`l${i}`} x1={Math.cos(rad) * r * 0.36} y1={Math.sin(rad) * r * 0.36} x2={Math.cos(rad) * r * 0.68} y2={Math.sin(rad) * r * 0.68} stroke="#1b1f22" strokeWidth={r * 0.05} />;
        })}
      </g>
      <circle cx={0} cy={0} r={r} fill="none" stroke="#000" strokeOpacity={0.35} strokeWidth={r * 0.04} />
      <ellipse cx={-r * 0.35} cy={-r * 0.4} rx={r * 0.28} ry={r * 0.16} fill="#fff" opacity={0.6} transform={`rotate(-30 ${-r * 0.35} ${-r * 0.4})`} />
    </g>
  );
};

export const Chute: React.FC<PropsPeca<Dados>> = ({ dados }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const px = dados._px ?? [];
  const w = dados.pontos ?? [];
  if (!px[0]) return null;
  const a = px[0];
  const b = px[1] ?? px[0];
  // zoom da câmera, medido pela distância na tela contra a distância no mundo
  const dMundo = w[1] ? Math.hypot((w[1][0] - w[0][0]) * 1080, (w[1][1] - w[0][1]) * 1920) : 0;
  const zoom = dMundo > 0 ? Math.hypot(b.x - a.x, b.y - a.y) / dMundo : 1;
  const r0 = ((dados.tamanho ?? 64) / 2) * zoom;
  const ini = dados.chuteEm;
  const dur = dados.duracao ?? 0.55;
  const u = ini === undefined ? 0 : interpolate(t, [ini, ini + dur], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const x = a.x + (b.x - a.x) * u;
  const yLinha = a.y + (b.y - a.y) * u;
  const arco = Math.sin(u * Math.PI) * 90 * zoom;
  const y = yLinha - arco - r0 * (1 - u * 0.4);
  const r = r0 * (1 - 0.5 * u);
  const giro = ini === undefined ? Math.sin(t * 0.8) * 4 : u * 720;
  // rede estufando (mola) depois da chegada
  const chegou = ini !== undefined && t >= ini + dur;
  const estufa = chegou ? spring({ frame: frame - Math.round((ini + dur) * fps), fps, config: { damping: 7, stiffness: 120 } }) : 0;
  const amp = chegou ? (1 - Math.min(1, (t - ini - dur) / 1.4)) * 34 * zoom * Math.min(1.2, estufa) : 0;
  const sombraY = yLinha;
  return (
    <svg style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }} width={1080} height={1920}>
      {chegou && amp > 0.5 ? (
        <g stroke="#ffffff" strokeOpacity={0.75} strokeWidth={2.4 * zoom} fill="none">
          {Array.from({ length: 7 }, (_, i) => {
            const dx = (i - 3) * 22 * zoom;
            return <path key={i} d={`M ${b.x + dx} ${b.y - 70 * zoom} Q ${b.x + dx * 1.1} ${b.y - amp * (1 - Math.abs(i - 3) / 4)} ${b.x + dx} ${b.y + 40 * zoom}`} />;
          })}
          {Array.from({ length: 5 }, (_, j) => {
            const dy = (j - 2) * 24 * zoom;
            return <path key={`h${j}`} d={`M ${b.x - 75 * zoom} ${b.y + dy} Q ${b.x} ${b.y + dy - amp * (1 - Math.abs(j - 2) / 3)} ${b.x + 75 * zoom} ${b.y + dy}`} />;
          })}
        </g>
      ) : null}
      <ellipse cx={x} cy={sombraY + 2} rx={r * 1.05 * (1 - u * 0.3)} ry={r * 0.32 * (1 - u * 0.3)} fill="#000" opacity={0.4 * (1 - Math.sin(u * Math.PI) * 0.6)} />
      <g transform={`translate(${x} ${y})`}>
        <Bola r={r} giro={giro} />
      </g>
    </svg>
  );
};
