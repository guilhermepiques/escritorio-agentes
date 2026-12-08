// Globo terrestre em traço: oceano azul, continentes em contorno (Natural Earth 1:110m, domínio
// público), girando devagar, com brilho na borda e um ponto que pisca num lugar escolhido.
import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { clamp } from '../util';
import terra from '../dados/terra.json';

type Dados = {
  tamanho?: number; // diâmetro em px (padrão 640)
  giro?: number; // graus por segundo (padrão 8)
  longitude?: number; // longitude no centro no começo
  inclinacao?: number; // graus (padrão 18: mostra mais o hemisfério norte)
  oceano?: string;
  traco?: string;
  marca?: [number, number]; // [longitude, latitude] do ponto que pisca
  marcaEm?: number;
  corMarca?: string;
};

const POLIS = terra as number[][][];

export const Globo: React.FC<PropsPeca<Dados>> = ({ dados, continua }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const D = dados.tamanho ?? 640;
  const R = D / 2;
  const ini = dados.entraEm ?? 0;
  const entra = continua ? 1 : spring({ frame: frame - Math.round(ini * fps), fps, config: { damping: 14 } });
  const lon0 = ((dados.longitude ?? -40) + t * (dados.giro ?? 8)) * (Math.PI / 180);
  const inc = ((dados.inclinacao ?? 18) * Math.PI) / 180;
  const proj = (lon: number, lat: number) => {
    const l = (lon * Math.PI) / 180 - lon0;
    const f = (lat * Math.PI) / 180;
    const x = Math.cos(f) * Math.sin(l);
    const y0 = Math.sin(f);
    const z0 = Math.cos(f) * Math.cos(l);
    const y = y0 * Math.cos(inc) - z0 * Math.sin(inc);
    const z = y0 * Math.sin(inc) + z0 * Math.cos(inc);
    return [R + x * R, R - y * R, z] as const;
  };
  let caminho = '';
  for (const poli of POLIS) {
    let caneta = false;
    for (const [lon, lat] of poli) {
      const [x, y, z] = proj(lon, lat);
      if (z < 0) {
        caneta = false;
        continue;
      }
      caminho += `${caneta ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
      caneta = true;
    }
  }
  // paralelos e meridianos leves
  let grade = '';
  for (let lat = -60; lat <= 60; lat += 30) {
    let caneta = false;
    for (let lon = -180; lon <= 180; lon += 6) {
      const [x, y, z] = proj(lon, lat);
      if (z < 0) { caneta = false; continue; }
      grade += `${caneta ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
      caneta = true;
    }
  }
  for (let lon = -180; lon < 180; lon += 30) {
    let caneta = false;
    for (let lat = -90; lat <= 90; lat += 6) {
      const [x, y, z] = proj(lon, lat);
      if (z < 0) { caneta = false; continue; }
      grade += `${caneta ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
      caneta = true;
    }
  }
  const traco = dados.traco ?? '#5FD3E0';
  const marca = dados.marca ? proj(dados.marca[0], dados.marca[1]) : null;
  const mEm = dados.marcaEm ?? ini + 0.6;
  const mVis = marca && marca[2] > 0.05 ? interpolate(t, [mEm, mEm + 0.2], [0, 1], clamp) : 0;
  const pis = 0.5 + 0.5 * Math.sin((t - mEm) * 7);
  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <svg width={D} height={D} viewBox={`0 0 ${D} ${D}`} style={{ overflow: 'visible', transform: `scale(${0.6 + 0.4 * entra})`, opacity: Math.min(1, entra * 1.5) }}>
        <defs>
          <radialGradient id="globo-oceano" cx="0.4" cy="0.35" r="0.75">
            <stop offset="0" stopColor="#24507e" />
            <stop offset="0.7" stopColor={dados.oceano ?? '#16304F'} />
            <stop offset="1" stopColor="#0b1a2e" />
          </radialGradient>
          <radialGradient id="globo-halo">
            <stop offset="0.82" stopColor={traco} stopOpacity={0.35} />
            <stop offset="1" stopColor={traco} stopOpacity={0} />
          </radialGradient>
        </defs>
        <circle cx={R} cy={R} r={R * 1.14} fill="url(#globo-halo)" />
        <circle cx={R} cy={R} r={R} fill="url(#globo-oceano)" />
        <path d={grade} fill="none" stroke={traco} strokeOpacity={0.14} strokeWidth={1.5} />
        <path d={caminho} fill="none" stroke={traco} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={R} cy={R} r={R} fill="none" stroke={traco} strokeOpacity={0.7} strokeWidth={4} />
        {marca && mVis > 0 ? (
          <g opacity={mVis}>
            <circle cx={marca[0]} cy={marca[1]} r={14 + 26 * (1 - pis)} fill="none" stroke={dados.corMarca ?? '#FFB547'} strokeWidth={3} opacity={pis} />
            <circle cx={marca[0]} cy={marca[1]} r={11} fill={dados.corMarca ?? '#FFB547'} />
          </g>
        ) : null}
      </svg>
    </div>
  );
};
