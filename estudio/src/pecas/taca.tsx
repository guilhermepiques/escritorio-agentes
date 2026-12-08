// Taça genérica (sem inscrição, sem figura em cima, sem a forma de nenhuma taça oficial):
// cálice dourado liso de duas alças, haste curta, base cilíndrica verde-escura com dois aros
// dourados. Sobe do chão, "gira" (o reflexo corre pelo corpo e as alças se movem em perspectiva)
// e brilha. Pode ir na pilha ou solta (ponto), e desfocada ao fundo.
import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { clamp } from '../util';

type Dados = {
  tamanho?: number; // altura em px (padrão 520)
  ouro?: string;
  base?: string;
  sobeEm?: number; // sobe do gramado (padrão: entraEm)
  desfoque?: number; // px de desfoque (taça ao fundo)
  brilhoEm?: number; // um brilho forte passa nessa hora
  sombra?: boolean;
};

export const Taca: React.FC<PropsPeca<Dados>> = ({ dados, continua }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const H = dados.tamanho ?? 520;
  const ouro = dados.ouro ?? '#E9B949';
  const base = dados.base ?? '#0F3D22';
  const ini = dados.sobeEm ?? dados.entraEm ?? 0;
  const sobe = continua ? 1 : interpolate(t, [ini, ini + 0.9], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.3)) });
  // giro: as alças andam em perspectiva e o reflexo corre pelo cálice
  const ang = t * 0.9;
  const s = Math.sin(ang);
  const c = Math.cos(ang);
  const reflexo = 0.5 + 0.38 * Math.sin(ang * 1.0 + 0.6);
  const brilhoForte = dados.brilhoEm !== undefined ? Math.max(0, 1 - Math.abs(t - dados.brilhoEm - 0.3) / 0.35) : 0;
  const alca = (lado: number) => {
    const z = lado * c; // >0 = alça na frente
    const x = 100 + lado * s * 0; // centro
    const abre = 52 + 22 * Math.abs(c);
    const xs = 100 + lado * abre * (0.55 + 0.45 * Math.abs(c)) * (s >= 0 ? 1 : 1);
    return { z, d: `M ${100 + lado * 46} 70 C ${xs + lado * 26} 66 ${xs + lado * 30} 128 ${100 + lado * 34} 140`, x };
  };
  const alcas = [alca(-1), alca(1)];
  const corpo = 'M 52 52 L 148 52 C 148 120 128 150 108 160 L 108 186 C 108 192 124 196 128 204 L 72 204 C 76 196 92 192 92 186 L 92 160 C 72 150 52 120 52 52 Z';
  return (
    <div style={{ display: 'flex', justifyContent: 'center', height: H * 1.08, alignItems: 'flex-end', overflow: 'visible' }}>
      <svg width={H * 0.78} height={H} viewBox="0 0 200 256" style={{ overflow: 'visible', transform: `translateY(${(1 - sobe) * H * 0.9}px) scale(${0.6 + 0.4 * sobe})`, opacity: Math.min(1, sobe * 1.6), filter: `${dados.desfoque ? `blur(${dados.desfoque}px) ` : ''}drop-shadow(0 0 ${18 + brilhoForte * 40}px rgba(255,214,110,${0.35 + brilhoForte * 0.5}))` }}>
        <defs>
          <linearGradient id="taca-ouro" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#7a5514" />
            <stop offset={Math.max(0.05, reflexo - 0.22)} stopColor={ouro} />
            <stop offset={reflexo} stopColor="#fff6d0" />
            <stop offset={Math.min(0.95, reflexo + 0.18)} stopColor={ouro} />
            <stop offset="1" stopColor="#6b4a12" />
          </linearGradient>
          <linearGradient id="taca-base" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#06200f" />
            <stop offset={reflexo} stopColor="#1f6a3d" />
            <stop offset="1" stopColor="#051a0c" />
          </linearGradient>
          <linearGradient id="taca-boca" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5a3e0e" />
            <stop offset="1" stopColor="#b98a2a" />
          </linearGradient>
        </defs>
        {dados.sombra !== false ? <ellipse cx={100} cy={250} rx={70} ry={9} fill="#000" opacity={0.45} /> : null}
        {/* alças de trás */}
        {alcas.filter((a) => a.z < 0).map((a, i) => <path key={`t${i}`} d={a.d} stroke="#8a6418" strokeWidth={9} fill="none" strokeLinecap="round" />)}
        {/* base verde com aros dourados */}
        <path d="M 62 204 L 138 204 L 142 246 L 58 246 Z" fill="url(#taca-base)" />
        <rect x={60} y={210} width={80} height={6} fill="url(#taca-ouro)" />
        <rect x={58} y={236} width={84} height={6} fill="url(#taca-ouro)" />
        {/* cálice */}
        <path d={corpo} fill="url(#taca-ouro)" />
        <ellipse cx={100} cy={52} rx={48} ry={9} fill="url(#taca-boca)" />
        <ellipse cx={100} cy={52} rx={48} ry={9} fill="none" stroke="#fff2c0" strokeOpacity={0.7} strokeWidth={2} />
        <path d="M 92 168 L 108 168" stroke="#fff2c0" strokeOpacity={0.5} strokeWidth={3} />
        {/* alças da frente */}
        {alcas.filter((a) => a.z >= 0).map((a, i) => <path key={`f${i}`} d={a.d} stroke="url(#taca-ouro)" strokeWidth={9} fill="none" strokeLinecap="round" />)}
        {/* brilho estrela */}
        <g opacity={0.5 + 0.5 * Math.max(brilhoForte, Math.max(0, Math.sin(t * 2.2)) ** 6)} transform={`translate(${70 + reflexo * 60} 84)`}>
          <path d="M 0 -16 L 3 -3 L 16 0 L 3 3 L 0 16 L -3 3 L -16 0 L -3 -3 Z" fill="#ffffff" />
        </g>
      </svg>
    </div>
  );
};
