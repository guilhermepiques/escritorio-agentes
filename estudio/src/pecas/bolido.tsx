// Bólido (meteoro): rocha irregular cinza-escura, facetada, com a frente incandescente, cauda de
// plasma afinando para trás e rastro de fumaça que se abre em dois. Nada de explosivo: no fim ele
// "se parte" em fragmentos que se apagam caindo devagar.
//
// Peça solta. Modo "voo" (padrão): "pontos": [[x, y] de onde entra, [x, y] onde chega] (frações
// do mundo da câmera 2D); cruzaEm → chegaEm; parteEm (opcional) quebra em fragmentos.
// Modo "close": "ponto" único, a rocha grande girando devagar, com brilho na frente
// (e, com "predio": true, um prédio de 6 andares em traço ao lado, para dar escala).
import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { aleatorio, clamp } from '../util';
import { mundoParaTela, zoomDe, type Px } from './soltas';

type Dados = {
  modo?: 'voo' | 'close';
  pontos?: [number, number][];
  ponto?: [number, number];
  cruzaEm?: number;
  chegaEm?: number;
  parteEm?: number;
  tamanho?: number; // diâmetro da rocha em px (voo: 46; close: 300)
  brilhaEm?: number; // fica mais forte (perto de se partir)
  rastro?: boolean; // fumaça (padrão sim)
  predio?: boolean;
  corPredio?: string;
  _px?: Px[];
};

/** Contorno irregular da rocha (raio 1), sempre igual. */
const ROCHA = Array.from({ length: 11 }, (_, i) => {
  const a = (i / 11) * Math.PI * 2;
  const r = 0.78 + aleatorio(i * 7 + 3) * 0.32;
  return [Math.cos(a) * r, Math.sin(a) * r] as const;
});

/** Rocha com frente incandescente; `dir` = ângulo (rad) para onde ela anda. */
const Rocha: React.FC<{ r: number; dir: number; giro: number; calor: number; id: string }> = ({ r, dir, giro, calor, id }) => {
  const fx = 0.5 + Math.cos(dir) * 0.42;
  const fy = 0.5 + Math.sin(dir) * 0.42;
  const pts = ROCHA.map(([x, y]) => `${(x * r).toFixed(1)},${(y * r).toFixed(1)}`).join(' ');
  // facetas: triângulos do miolo até cada aresta, só com variação de tom (sem riscos)
  const facetas = ROCHA.map(([x, y], i) => {
    const [x2, y2] = ROCHA[(i + 1) % ROCHA.length];
    const claro = aleatorio(i + 50);
    return <polygon key={i} points={`${-r * 0.08},${-r * 0.12} ${x * r},${y * r} ${x2 * r},${y2 * r}`} fill={claro > 0.5 ? `rgba(255,255,255,${0.04 + claro * 0.07})` : `rgba(0,0,0,${0.08 + claro * 0.12})`} />;
  });
  // crateras pequenas
  const crateras = [0, 1, 2, 3].map((i) => <circle key={`c${i}`} cx={(aleatorio(i + 70) - 0.5) * r} cy={(aleatorio(i + 80) - 0.5) * r} r={r * (0.07 + aleatorio(i + 90) * 0.08)} fill="rgba(0,0,0,0.22)" />);
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-quente`} cx={fx} cy={fy} r="0.75">
          <stop offset="0" stopColor="#fffbe8" stopOpacity={calor} />
          <stop offset="0.25" stopColor="#ffc35a" stopOpacity={calor} />
          <stop offset="0.55" stopColor="#ff6a2a" stopOpacity={calor * 0.75} />
          <stop offset="1" stopColor="#3a3634" stopOpacity={0} />
        </radialGradient>
      </defs>
      <g transform={`rotate(${giro})`}>
        <polygon points={pts} fill="#3d3a38" />
        {facetas}
        {crateras}
      </g>
      <polygon points={pts} transform={`rotate(${giro})`} fill={`url(#${id}-quente)`} />
    </g>
  );
};

export const Bolido: React.FC<PropsPeca<Dados>> = ({ dados }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const px = dados._px ?? [];
  if (!px[0]) return null;

  if (dados.modo === 'close') {
    const p = px[0];
    const r = (dados.tamanho ?? 300) / 2;
    const ini = dados.entraEm ?? 0;
    const entra = interpolate(t, [ini, ini + 0.6], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.4)) });
    const giro = t * 9;
    const dir = (155 * Math.PI) / 180; // anda para baixo à esquerda (a cauda fica para cima à direita)
    const corP = dados.corPredio ?? '#5FD3E0';
    const hP = r * 2; // prédio da mesma altura da pedra (~18 m)
    const xP = p.x + r * 1.55;
    return (
      <svg style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }} width={1080} height={1920}>
        <defs>
          <linearGradient id="bol-cauda-c" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff6cf" stopOpacity={0.85} />
            <stop offset="0.35" stopColor="#ffb547" stopOpacity={0.45} />
            <stop offset="1" stopColor="#ff5a3c" stopOpacity={0} />
          </linearGradient>
          <radialGradient id="bol-halo-c">
            <stop offset="0" stopColor="#ffcf7a" stopOpacity={0.55} />
            <stop offset="1" stopColor="#ffcf7a" stopOpacity={0} />
          </radialGradient>
        </defs>
        <g opacity={entra} transform={`translate(${p.x} ${p.y}) scale(${0.7 + 0.3 * entra})`}>
          <circle r={r * 2.2} fill="url(#bol-halo-c)" opacity={0.8 + Math.sin(t * 5) * 0.1} />
          {/* cauda curta para trás (cima à direita) */}
          <g transform="rotate(-25)">
            <path d={`M ${r * 0.2} ${-r * 0.7} L ${r * 4.2} ${-r * 0.15} L ${r * 4.2} ${r * 0.15} L ${r * 0.2} ${r * 0.7} Z`} fill="url(#bol-cauda-c)" />
          </g>
          {/* fagulhas */}
          {Array.from({ length: 14 }, (_, i) => {
            const k = ((t * (0.8 + aleatorio(i) * 0.6) + aleatorio(i + 9)) % 1);
            const x = r * (0.6 + k * 3.2);
            const y = (aleatorio(i + 20) - 0.5) * r * 1.2 * (1 + k);
            return <circle key={i} cx={x * Math.cos(-0.44) - y * Math.sin(-0.44)} cy={x * Math.sin(-0.44) + y * Math.cos(-0.44)} r={2 + aleatorio(i + 40) * 3} fill="#ffd08a" opacity={1 - k} />;
          })}
          <Rocha r={r} dir={dir} giro={giro} calor={0.95} id="bol-c" />
        </g>
        {dados.predio ? (
          <g transform={`translate(${xP} ${p.y + r})`} opacity={entra} stroke={corP} strokeWidth={4} fill="none" strokeLinejoin="round">
            <rect x={0} y={-hP} width={hP * 0.55} height={hP} fill="rgba(95,211,224,0.08)" />
            {Array.from({ length: 6 }, (_, k) => (
              <g key={k}>
                <line x1={0} y1={-hP + (k * hP) / 6} x2={hP * 0.55} y2={-hP + (k * hP) / 6} strokeOpacity={0.6} />
                {[0.12, 0.3].map((u, j) => (
                  <rect key={j} x={hP * 0.55 * (j ? 0.58 : 0.15)} y={-hP + (k * hP) / 6 + hP / 24} width={hP * 0.12} height={hP / 14} strokeWidth={2.5} strokeOpacity={0.8} />
                ))}
              </g>
            ))}
            <rect x={hP * 0.2} y={-hP / 12} width={hP * 0.15} height={hP / 12} strokeWidth={3} />
          </g>
        ) : null}
      </svg>
    );
  }

  // ---- voo ----
  const w = dados.pontos ?? [];
  const aTela = mundoParaTela(w, px);
  const zoom = zoomDe(w, px);
  const A = [w[0][0] * 1080, w[0][1] * 1920];
  const B = [(w[1] ?? w[0])[0] * 1080, (w[1] ?? w[0])[1] * 1920];
  const ini = dados.cruzaEm ?? dados.entraEm ?? 0;
  const fim = dados.chegaEm ?? ini + 1.5;
  if (t < ini) return null;
  const parte = dados.parteEm;
  const tMov = parte !== undefined ? Math.min(t, parte) : t;
  const u = interpolate(tMov, [ini, fim], [0, 1], clamp);
  const pos = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u];
  const [sx, sy] = aTela(pos[0], pos[1]);
  const [ax, ay] = aTela(A[0], A[1]);
  const dir = Math.atan2(B[1] - A[1], B[0] - A[0]);
  const [dx2, dy2] = aTela(pos[0] + Math.cos(dir), pos[1] + Math.sin(dir));
  const dirTela = Math.atan2(dy2 - sy, dx2 - sx);
  const r = ((dados.tamanho ?? 46) / 2) * zoom;
  const brilho = dados.brilhaEm !== undefined ? interpolate(t, [dados.brilhaEm, (parte ?? dados.brilhaEm + 1) ], [1, 1.8], clamp) : 1;
  const depois = parte !== undefined ? t - parte : -1;
  const vivo = depois < 0;
  const caudaL = r * 7 * brilho;
  const deg = (dirTela * 180) / Math.PI;
  // rastro de fumaça: do ponto de entrada até a rocha; depois de partir, abre em dois e esmaece
  const abre = depois > 0 ? Math.min(1, depois / 1.6) : 0;
  const someRastro = depois > 0 ? Math.max(0, 1 - depois / 2.2) : 1;
  const nx = -Math.sin(dirTela);
  const ny = Math.cos(dirTela);
  const lado = (s: number) => {
    const mx = (ax + sx) / 2 + nx * s * 40 * zoom * abre;
    const my = (ay + sy) / 2 + ny * s * 40 * zoom * abre;
    return `M ${ax} ${ay} Q ${mx} ${my} ${sx + nx * s * 26 * zoom * abre} ${sy + ny * s * 26 * zoom * abre}`;
  };
  return (
    <svg style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }} width={1080} height={1920}>
      <defs>
        <linearGradient id="bol-fumaca" gradientUnits="userSpaceOnUse" x1={ax} y1={ay} x2={sx} y2={sy}>
          <stop offset="0" stopColor="#9aa3b5" stopOpacity={0} />
          <stop offset="0.6" stopColor="#b9c0cc" stopOpacity={0.35} />
          <stop offset="1" stopColor="#dfe3ea" stopOpacity={0.6} />
        </linearGradient>
        <linearGradient id="bol-cauda" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fffbe8" stopOpacity={0.95} />
          <stop offset="0.3" stopColor="#ffe08a" stopOpacity={0.6} />
          <stop offset="1" stopColor="#ffb547" stopOpacity={0} />
        </linearGradient>
        <radialGradient id="bol-halo">
          <stop offset="0" stopColor="#fff3cf" stopOpacity={0.9} />
          <stop offset="0.4" stopColor="#ffb547" stopOpacity={0.35} />
          <stop offset="1" stopColor="#ffb547" stopOpacity={0} />
        </radialGradient>
      </defs>
      {dados.rastro !== false ? (
        <g opacity={someRastro} fill="none" strokeLinecap="round">
          <path d={lado(1)} stroke="url(#bol-fumaca)" strokeWidth={r * 0.9 * (1 + abre * 0.6)} />
          <path d={lado(-1)} stroke="url(#bol-fumaca)" strokeWidth={r * 0.9 * (1 + abre * 0.6)} />
        </g>
      ) : null}
      {vivo ? (
        <g transform={`translate(${sx} ${sy})`}>
          <circle r={r * 3.2 * brilho} fill="url(#bol-halo)" />
          <g transform={`rotate(${deg + 180})`}>
            <path d={`M 0 ${-r * 0.85} L ${caudaL} ${-r * 0.12} L ${caudaL} ${r * 0.12} L 0 ${r * 0.85} Z`} fill="url(#bol-cauda)" />
          </g>
          <Rocha r={r} dir={dirTela} giro={t * 40} calor={Math.min(1, 0.8 * brilho)} id="bol-v" />
        </g>
      ) : (
        // fragmentos que se apagam caindo devagar
        <g>
          <circle cx={sx} cy={sy} r={r * 6 * Math.max(0, 1 - depois / 0.7)} fill="url(#bol-halo)" />
          {Array.from({ length: 8 }, (_, i) => {
            const a = dirTela + (aleatorio(i + 3) - 0.5) * 1.6;
            const v = (40 + aleatorio(i + 13) * 70) * zoom;
            const fx = sx + Math.cos(a) * v * depois;
            const fy = sy + Math.sin(a) * v * depois + 30 * zoom * depois * depois;
            const vida = Math.max(0, 1 - depois / (1.4 + aleatorio(i) * 0.8));
            const rr = r * (0.22 + aleatorio(i + 23) * 0.2);
            return (
              <g key={i} opacity={vida}>
                <line x1={fx} y1={fy} x2={fx - Math.cos(a) * rr * 5} y2={fy - Math.sin(a) * rr * 5 - 6 * zoom} stroke="#ffd08a" strokeWidth={rr * 0.8} strokeLinecap="round" opacity={0.6} />
                <circle cx={fx} cy={fy} r={rr} fill="#ffe2a8" />
              </g>
            );
          })}
        </g>
      )}
    </svg>
  );
};
