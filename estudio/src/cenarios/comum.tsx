// Peças de desenho comuns aos cenários: camada com parallax, céu, sol, nuvens, estrelas,
// palmeira, gaivotas. Tudo em SVG, em pixels do mundo (a tela padrão vai de 0 a 1080 e de 0 a 1920).
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { MUNDO, transformCamera, type Pose2D } from '../camera2d';
import { aleatorio } from '../util';

export type Hora = 'dia' | 'por-do-sol' | 'noite';

/** O que todo cenário recebe. `t` é o tempo do vídeo (contínuo entre cenas), em s. */
export type PropsCenario = { dados: Record<string, unknown>; t: number; pose: Pose2D; hora: Hora };

export type Paleta = {
  ceu: string[]; // do alto para o horizonte
  sol: string;
  halo: string;
  mar: [string, string]; // horizonte → perto
  brilhoMar: string;
  nuvem: string;
  longe: string; // morros/prédios distantes
  meio: string;
  folha: string;
  folhaEscura: string;
  tronco: string;
  areia: string;
  luzes: number; // 0 de dia, 1 à noite (janelas e neon acesos)
};

export const PALETAS: Record<Hora, Paleta> = {
  dia: {
    ceu: ['#2f86d6', '#6fb9ec', '#bfe6f8'],
    sol: '#fff8d6',
    halo: 'rgba(255,248,214,0.55)',
    mar: ['#1d7fb5', '#2aa8c9'],
    brilhoMar: '#e9fbff',
    nuvem: '#ffffff',
    longe: '#7fae9c',
    meio: '#4e8a6c',
    folha: '#2f9a55',
    folhaEscura: '#1f6e3d',
    tronco: '#9a6b43',
    areia: '#efd9a7',
    luzes: 0,
  },
  'por-do-sol': {
    ceu: ['#241a57', '#7d2f74', '#d9506d', '#ff9a52', '#ffd27a'],
    sol: '#ffe7a6',
    halo: 'rgba(255,200,120,0.6)',
    mar: ['#7a3f78', '#d26a63'],
    brilhoMar: '#ffd99a',
    nuvem: '#ff9c8a',
    longe: '#6a3266',
    meio: '#46204f',
    folha: '#2c1a3c',
    folhaEscura: '#1d1129',
    tronco: '#2c1a35',
    areia: '#e7a07a',
    luzes: 0.55,
  },
  noite: {
    ceu: ['#050822', '#0f1640', '#262a63', '#3b3277'],
    sol: '#f2efd6',
    halo: 'rgba(200,210,255,0.35)',
    mar: ['#121a48', '#1d2c66'],
    brilhoMar: '#c9d4ff',
    nuvem: '#3a3f7c',
    longe: '#1c1e4a',
    meio: '#141539',
    folha: '#0f1a33',
    folhaEscura: '#0a1124',
    tronco: '#10162b',
    areia: '#3b3a66',
    luzes: 1,
  },
};

/** Uma camada do cenário. `fator` é a profundidade: 0,1 = céu (quase não anda), 1 = plano das peças, 1,3 = primeiro plano. */
export const Camada: React.FC<{ pose: Pose2D; fator: number; children: React.ReactNode; opacidade?: number }> = ({ pose, fator, children, opacidade }) => (
  <AbsoluteFill style={{ transformOrigin: '0 0', transform: transformCamera(pose, fator), opacity: opacidade }}>
    <svg
      style={{ position: 'absolute', left: MUNDO.x, top: MUNDO.y, overflow: 'visible' }}
      width={MUNDO.w}
      height={MUNDO.h}
      viewBox={`${MUNDO.x} ${MUNDO.y} ${MUNDO.w} ${MUNDO.h}`}
    >
      {children}
    </svg>
  </AbsoluteFill>
);

/** Céu em degradê de cima até `horizonte` (y), cobrindo o mundo todo. */
export const Ceu: React.FC<{ id: string; cores: string[]; horizonte: number }> = ({ id, cores, horizonte }) => (
  <>
    <defs>
      <linearGradient id={id} x1="0" y1={MUNDO.y} x2="0" y2={horizonte} gradientUnits="userSpaceOnUse">
        {cores.map((c, i) => (
          <stop key={i} offset={i / Math.max(1, cores.length - 1)} stopColor={c} />
        ))}
      </linearGradient>
    </defs>
    <rect x={MUNDO.x} y={MUNDO.y} width={MUNDO.w} height={MUNDO.h} fill={`url(#${id})`} />
  </>
);

/** Sol (ou lua, à noite) com halo que pulsa de leve. */
export const Sol: React.FC<{ id: string; x: number; y: number; r: number; p: Paleta; t: number; hora: Hora }> = ({ id, x, y, r, p, t, hora }) => {
  const pulso = 1 + Math.sin(t * 1.3) * 0.03;
  return (
    <g>
      <defs>
        <radialGradient id={id}>
          <stop offset="0" stopColor={p.halo} />
          <stop offset="1" stopColor="rgba(255,255,255,0)" />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y} r={r * 3.2 * pulso} fill={`url(#${id})`} />
      <circle cx={x} cy={y} r={r} fill={p.sol} />
      {hora === 'noite' ? (
        <>
          <circle cx={x - r * 0.3} cy={y - r * 0.2} r={r * 0.18} fill="#d9d4b8" opacity={0.7} />
          <circle cx={x + r * 0.25} cy={y + r * 0.3} r={r * 0.12} fill="#d9d4b8" opacity={0.6} />
        </>
      ) : hora === 'por-do-sol' ? (
        // faixas do sol de fim de tarde
        [0.25, 0.45, 0.62].map((k, i) => <rect key={i} x={x - r} y={y + r * k} width={r * 2} height={r * (0.06 + i * 0.03)} fill={PALETAS['por-do-sol'].ceu[3]} opacity={0.85} />)
      ) : null}
    </g>
  );
};

/** Nuvens achatadas que andam devagar para o lado (dão vida ao céu). */
export const Nuvens: React.FC<{ p: Paleta; t: number; yMin: number; yMax: number; n?: number; semente?: number; opacidade?: number }> = ({ p, t, yMin, yMax, n = 6, semente = 1, opacidade = 0.85 }) => (
  <g opacity={opacidade}>
    {Array.from({ length: n }, (_, i) => {
      const s = semente * 31 + i;
      const larg = 220 + aleatorio(s) * 260;
      const vel = 6 + aleatorio(s + 5) * 10;
      const faixa = MUNDO.w + larg * 2;
      const x = MUNDO.x - larg + ((aleatorio(s + 9) * faixa + t * vel) % faixa);
      const y = yMin + aleatorio(s + 3) * (yMax - yMin);
      const h = larg * 0.22;
      return (
        <g key={i} transform={`translate(${x} ${y})`}>
          <ellipse cx={0} cy={0} rx={larg / 2} ry={h / 2} fill={p.nuvem} />
          <ellipse cx={-larg * 0.15} cy={-h * 0.45} rx={larg * 0.22} ry={h * 0.55} fill={p.nuvem} />
          <ellipse cx={larg * 0.12} cy={-h * 0.6} rx={larg * 0.18} ry={h * 0.6} fill={p.nuvem} />
        </g>
      );
    })}
  </g>
);

/** Estrelas que piscam (só à noite). */
export const Estrelas: React.FC<{ t: number; yMax: number; n?: number }> = ({ t, yMax, n = 70 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const x = MUNDO.x + aleatorio(i + 400) * MUNDO.w;
      const y = MUNDO.y + aleatorio(i + 500) * (yMax - MUNDO.y);
      const brilho = 0.45 + 0.55 * Math.abs(Math.sin(t * (0.8 + aleatorio(i + 600) * 1.6) + i));
      const r = 1.6 + aleatorio(i + 700) * 2.6;
      return <circle key={i} cx={x} cy={y} r={r} fill="#ffffff" opacity={brilho} />;
    })}
  </g>
);

/** Gaivotas batendo asa, cruzando o céu. */
export const Gaivotas: React.FC<{ t: number; y: number; cor: string; n?: number }> = ({ t, y, cor, n = 3 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const faixa = MUNDO.w + 400;
      const x = MUNDO.x - 200 + ((aleatorio(i + 800) * faixa + t * (40 + i * 12)) % faixa);
      const yy = y + aleatorio(i + 810) * 160 + Math.sin(t * 0.8 + i) * 18;
      const asa = Math.sin(t * 7 + i * 2) * 14;
      const e = 0.8 + aleatorio(i + 820) * 0.6;
      return (
        <path
          key={i}
          d={`M ${-26 * e} ${asa * e} Q ${-12 * e} ${-10 * e} 0 0 Q ${12 * e} ${-10 * e} ${26 * e} ${asa * e}`}
          transform={`translate(${x} ${yy})`}
          fill="none"
          stroke={cor}
          strokeWidth={5 * e}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    })}
  </g>
);

/** Folha de palmeira: sai da copa (0,0) no ângulo `a` (graus), com comprimento `c` e caída `queda`. */
function caminhoFolha(a: number, c: number, queda: number, largura: number) {
  const r = (a * Math.PI) / 180;
  const ux = Math.cos(r);
  const uy = Math.sin(r);
  const fx = ux * c;
  const fy = uy * c + queda;
  const mx = ux * c * 0.5;
  const my = uy * c * 0.5 - c * 0.18;
  // normal à folha
  const nl = Math.hypot(fy, fx) || 1;
  const nx = -fy / nl;
  const ny = fx / nl;
  return {
    corpo: `M 0 0 Q ${mx + nx * largura} ${my + ny * largura} ${fx} ${fy} Q ${mx - nx * largura * 0.6} ${my - ny * largura * 0.6} 0 0 Z`,
    nervura: `M 0 0 Q ${mx} ${my} ${fx} ${fy}`,
    meio: [mx, my, nx, ny, fx, fy] as const,
  };
}

/** Palmeira com tronco curvo em anéis e folhas que balançam no vento. (x, y) é a base. */
export const Palmeira: React.FC<{
  x: number;
  y: number;
  altura: number;
  curva?: number; // px que o topo desvia para o lado
  t: number;
  p: Paleta;
  fase?: number;
  opacidade?: number;
}> = ({ x, y, altura, curva = 60, t, p, fase = 0, opacidade = 1 }) => {
  const topoX = x + curva;
  const topoY = y - altura;
  const ctrlX = x + curva * 0.1;
  const ctrlY = y - altura * 0.55;
  const larguraBase = altura * 0.065;
  const larguraTopo = altura * 0.032;
  // tronco: polígono seguindo a curva, mais fino no topo
  const pontos: string[] = [];
  const voltar: string[] = [];
  const passos = 14;
  const aneis: React.ReactNode[] = [];
  for (let i = 0; i <= passos; i++) {
    const u = i / passos;
    const bx = (1 - u) * (1 - u) * x + 2 * (1 - u) * u * ctrlX + u * u * topoX;
    const by = (1 - u) * (1 - u) * y + 2 * (1 - u) * u * ctrlY + u * u * topoY;
    const w = larguraBase + (larguraTopo - larguraBase) * u;
    pontos.push(`${bx - w},${by}`);
    voltar.unshift(`${bx + w},${by}`);
    if (i > 0 && i < passos) aneis.push(<path key={i} d={`M ${bx - w} ${by} Q ${bx} ${by + w * 0.5} ${bx + w} ${by}`} stroke={p.folhaEscura} strokeOpacity={0.35} strokeWidth={Math.max(2, w * 0.18)} fill="none" />);
  }
  const balanco = Math.sin(t * 1.25 + fase) * 4 + Math.sin(t * 2.7 + fase * 2) * 1.5;
  const folhas = [-170, -140, -105, -70, -35, -8, -195].map((a, i) => {
    const c = altura * (0.42 + (i % 3) * 0.05);
    return { a: a + balanco * (1 + (i % 2) * 0.4), c, queda: c * (0.35 + (i % 2) * 0.12), largura: c * 0.17 };
  });
  return (
    <g opacity={opacidade}>
      <polygon points={[...pontos, ...voltar].join(' ')} fill={p.tronco} />
      {aneis}
      <g transform={`translate(${topoX} ${topoY})`}>
        {folhas.map((f, i) => {
          const c = caminhoFolha(f.a, f.c, f.queda, f.largura);
          return (
            <g key={i}>
              <path d={c.corpo} fill={i % 2 ? p.folhaEscura : p.folha} />
              <path d={c.nervura} stroke={p.folhaEscura} strokeWidth={altura * 0.006} fill="none" opacity={0.6} />
            </g>
          );
        })}
        <circle cx={-altura * 0.02} cy={altura * 0.03} r={altura * 0.03} fill={p.tronco} />
        <circle cx={altura * 0.03} cy={altura * 0.035} r={altura * 0.028} fill={p.tronco} />
      </g>
    </g>
  );
};
