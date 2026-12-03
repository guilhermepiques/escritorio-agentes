// Orla com prédios art déco: céu, prédios em tons pastel (com neon aceso à noite), avenida com
// carros passando, calçadão de ondas com palmeiras e postes, e a areia em primeiro plano.
import React from 'react';
import { MUNDO } from '../camera2d';
import { aleatorio } from '../util';
import { Camada, Ceu, Estrelas, Nuvens, PALETAS, Palmeira, Sol, type Paleta, type PropsCenario } from './comum';

const BASE_PREDIOS = 1190;
const FIM_RUA = 1420;
const FIM_CALCADA = 1610;

const PASTEL_DIA = ['#f6c1c7', '#bfe8dc', '#fbe3a2', '#cfc6f2', '#f9cfa8', '#b9dcf2'];
const PASTEL_NOITE = ['#4a3466', '#2c4a63', '#5a3a58', '#34345e', '#4d3a4f', '#2f3f5c'];
const NEONS = ['#ff4fb8', '#3ff0ff', '#ffd23f', '#9b6bff', '#4fff9b'];

type Dados = { carros?: boolean; neon?: boolean };

/** Prédio art déco: corpo, degraus no topo, frisos, janelas e (à noite) contorno de neon. */
const Predio: React.FC<{ x: number; w: number; h: number; i: number; p: Paleta; t: number; noite: boolean; neon: boolean }> = ({ x, w, h, i, p, t, noite, neon }) => {
  const cor = (noite ? PASTEL_NOITE : PASTEL_DIA)[i % 6];
  const corNeon = NEONS[i % NEONS.length];
  const topo = BASE_PREDIOS - h;
  const degrau = Math.min(70, w * 0.18);
  // neon pisca de vez em quando (pequena falha, como letreiro de verdade)
  const falha = aleatorio(Math.floor(t * 6) + i * 97) > 0.97 ? 0.35 : 1;
  const forca = p.luzes * falha;
  const janelas: React.ReactNode[] = [];
  const cols = Math.max(2, Math.floor((w - 60) / 62));
  const linhas = Math.floor((h - degrau * 2 - 120) / 92);
  for (let r = 0; r < linhas; r++) {
    for (let c = 0; c < cols; c++) {
      const jx = x + 30 + c * ((w - 60) / cols) + 8;
      const jy = topo + degrau * 2 + 50 + r * 92;
      const acesa = noite && aleatorio(i * 1000 + r * 37 + c) > 0.45;
      janelas.push(
        <rect key={`${r}-${c}`} x={jx} y={jy} width={(w - 60) / cols - 16} height={56} rx={6} fill={acesa ? '#ffd98a' : noite ? '#1c1c38' : '#7fb3d0'} opacity={acesa ? 0.75 + 0.25 * Math.sin(t * 0.7 + r + c) : noite ? 0.9 : 0.75} />,
      );
    }
  }
  const contorno = `M ${x} ${BASE_PREDIOS} L ${x} ${topo + degrau * 2} L ${x + degrau * 0.5} ${topo + degrau * 2} L ${x + degrau * 0.5} ${topo + degrau} L ${x + degrau} ${topo + degrau} L ${x + degrau} ${topo} L ${x + w - degrau} ${topo} L ${x + w - degrau} ${topo + degrau} L ${x + w - degrau * 0.5} ${topo + degrau} L ${x + w - degrau * 0.5} ${topo + degrau * 2} L ${x + w} ${topo + degrau * 2} L ${x + w} ${BASE_PREDIOS}`;
  return (
    <g>
      <path d={`${contorno} Z`} fill={cor} />
      {/* sombra do lado direito: dá volume */}
      <rect x={x + w - 26} y={topo + degrau * 2} width={26} height={h - degrau * 2} fill="#000" opacity={0.12} />
      {/* frisos horizontais (o "art déco") */}
      {[0.32, 0.62].map((k) => (
        <rect key={k} x={x - 8} y={topo + h * k} width={w + 16} height={14} rx={7} fill={noite ? '#23233f' : '#ffffff'} opacity={noite ? 0.8 : 0.65} />
      ))}
      {janelas}
      {/* porta e toldo */}
      <rect x={x + w / 2 - 50} y={BASE_PREDIOS - 110} width={100} height={110} rx={10} fill={noite ? '#ffcf7a' : '#5a4a3a'} opacity={noite ? 0.8 : 0.9} />
      <path d={`M ${x + w / 2 - 90} ${BASE_PREDIOS - 120} L ${x + w / 2 + 90} ${BASE_PREDIOS - 120} L ${x + w / 2 + 70} ${BASE_PREDIOS - 160} L ${x + w / 2 - 70} ${BASE_PREDIOS - 160} Z`} fill={corNeon} opacity={noite ? 0.6 : 0.85} />
      {/* faixa vertical no meio do topo (aleta) */}
      <rect x={x + w / 2 - 16} y={topo - 70} width={32} height={degrau * 2 + 70} rx={16} fill={noite ? '#2a2a4a' : '#ffffff'} />
      {neon ? (
        <g opacity={forca} style={{ filter: `drop-shadow(0 0 10px ${corNeon}) drop-shadow(0 0 26px ${corNeon})` }}>
          <path d={contorno} fill="none" stroke={corNeon} strokeWidth={7} strokeLinejoin="round" />
          <rect x={x + w / 2 - 16} y={topo - 70} width={32} height={degrau * 2 + 70} rx={16} fill="none" stroke={corNeon} strokeWidth={6} />
          <line x1={x - 8} x2={x + w + 8} y1={topo + h * 0.32 + 7} y2={topo + h * 0.32 + 7} stroke={corNeon} strokeWidth={5} />
        </g>
      ) : null}
    </g>
  );
};

/** Calçadão de ondas (pedras portuguesas). */
const Ondas: React.FC<{ y0: number; y1: number; noite: boolean }> = ({ y0, y1, noite }) => {
  const linhas: React.ReactNode[] = [];
  const passo = 46;
  for (let y = y0 + 20, k = 0; y < y1; y += passo, k++) {
    let d = `M ${MUNDO.x} ${y}`;
    for (let x = MUNDO.x; x < MUNDO.x + MUNDO.w; x += 120) d += ` q 30 ${k % 2 ? -22 : 22} 60 0 t 60 0`;
    linhas.push(<path key={k} d={d} fill="none" stroke={noite ? '#15152b' : '#2a2a2a'} strokeWidth={14} />);
  }
  return (
    <g>
      <rect x={MUNDO.x} y={y0} width={MUNDO.w} height={y1 - y0} fill={noite ? '#6c6c8c' : '#f2efe6'} />
      {linhas}
    </g>
  );
};

export const Orla: React.FC<PropsCenario> = ({ dados, t, pose, hora }) => {
  const d = dados as Dados;
  const p = PALETAS[hora];
  const noite = hora === 'noite';
  const neon = d.neon ?? hora !== 'dia';
  const baseY = MUNDO.y + MUNDO.h;

  // prédios ocupando a largura toda do mundo
  const predios: Array<{ x: number; w: number; h: number }> = [];
  let x = MUNDO.x - 40;
  for (let i = 0; x < MUNDO.x + MUNDO.w; i++) {
    const w = 250 + aleatorio(i + 11) * 140;
    predios.push({ x, w, h: 560 + aleatorio(i + 21) * 330 });
    x += w + 10;
  }

  // carros passando nos dois sentidos
  const carros = d.carros === false ? [] : [0, 1, 2, 3].map((i) => {
    const sentido = i % 2 ? -1 : 1;
    const faixa = MUNDO.w + 600;
    const vel = 260 + i * 60;
    const pos = ((aleatorio(i + 50) * faixa + t * vel) % faixa) - 300;
    return { x: sentido > 0 ? MUNDO.x + pos : MUNDO.x + MUNDO.w - pos, y: sentido > 0 ? FIM_RUA - 70 : BASE_PREDIOS + 70, sentido, cor: ['#e8434f', '#3d7bd9', '#f2b632', '#ececec'][i] };
  });

  return (
    <>
      <Camada pose={pose} fator={0.12}>
        <Ceu id="orla-ceu" cores={p.ceu} horizonte={BASE_PREDIOS} />
        {noite ? <Estrelas t={t} yMax={600} /> : null}
        <Sol id="orla-sol" x={830} y={noite ? 230 : 300} r={noite ? 64 : 110} p={p} t={t} hora={hora} />
        <Nuvens p={p} t={t} yMin={120} yMax={520} n={5} opacidade={noite ? 0.4 : 0.85} semente={4} />
      </Camada>
      {/* torres distantes */}
      <Camada pose={pose} fator={0.35}>
        {Array.from({ length: 12 }, (_, i) => {
          const w = 120 + aleatorio(i + 300) * 120;
          const h = 500 + aleatorio(i + 310) * 520;
          const xx = MUNDO.x + i * (MUNDO.w / 12);
          return (
            <g key={i}>
              <rect x={xx} y={BASE_PREDIOS - h} width={w} height={h} fill={p.longe} />
              {noite
                ? Array.from({ length: 10 }, (_, k) => (
                    <rect key={k} x={xx + 16 + (k % 3) * (w / 3.4)} y={BASE_PREDIOS - h + 30 + Math.floor(k / 3) * 70} width={14} height={22} fill="#ffd98a" opacity={aleatorio(i * 40 + k) > 0.5 ? 0.6 : 0} />
                  ))
                : null}
            </g>
          );
        })}
      </Camada>
      <Camada pose={pose} fator={0.7}>
        {predios.map((q, i) => (
          <Predio key={i} {...q} i={i} p={p} t={t} noite={noite} neon={neon} />
        ))}
      </Camada>
      {/* avenida com carros */}
      <Camada pose={pose} fator={0.85}>
        <rect x={MUNDO.x} y={BASE_PREDIOS} width={MUNDO.w} height={FIM_RUA - BASE_PREDIOS} fill={noite ? '#1c1c30' : '#55565e'} />
        {Array.from({ length: 22 }, (_, i) => (
          <rect key={i} x={MUNDO.x + i * 90} y={(BASE_PREDIOS + FIM_RUA) / 2 - 4} width={50} height={8} fill="#f4e6a8" opacity={0.8} />
        ))}
        {carros.map((c, i) => (
          <g key={i} transform={`translate(${c.x} ${c.y}) scale(${c.sentido} 1)`}>
            <rect x={-90} y={-36} width={180} height={50} rx={18} fill={c.cor} />
            <path d="M -50 -36 L -30 -72 L 40 -72 L 60 -36 Z" fill={c.cor} />
            <path d="M -40 -38 L -26 -64 L 36 -64 L 50 -38 Z" fill={noite ? '#26304f' : '#bfe3ff'} />
            <circle cx={-52} cy={16} r={20} fill="#141414" />
            <circle cx={52} cy={16} r={20} fill="#141414" />
            {noite ? <path d="M 90 -22 L 300 -60 L 300 30 Z" fill="#fff6c8" opacity={0.22} /> : null}
            <rect x={80} y={-26} width={12} height={12} rx={4} fill="#fff6c8" />
            <rect x={-92} y={-26} width={10} height={12} rx={4} fill="#ff4040" />
          </g>
        ))}
        {/* meio-fio */}
        <rect x={MUNDO.x} y={FIM_RUA - 12} width={MUNDO.w} height={14} fill={noite ? '#3a3a58' : '#d9d6cc'} />
      </Camada>
      {/* calçadão, postes e palmeiras */}
      <Camada pose={pose} fator={1}>
        <Ondas y0={FIM_RUA} y1={FIM_CALCADA} noite={noite} />
        {Array.from({ length: 6 }, (_, i) => {
          const px = MUNDO.x + 120 + i * 330;
          const aceso = p.luzes;
          return (
            <g key={i}>
              <rect x={px - 7} y={FIM_RUA - 380} width={14} height={400} fill={noite ? '#2a2a40' : '#3d3d46'} />
              <path d={`M ${px} ${FIM_RUA - 380} q 0 -40 50 -40`} fill="none" stroke={noite ? '#2a2a40' : '#3d3d46'} strokeWidth={12} />
              <circle cx={px + 56} cy={FIM_RUA - 410} r={18} fill={aceso ? '#fff1b8' : '#e9e9e9'} />
              {aceso ? <circle cx={px + 56} cy={FIM_RUA - 410} r={70} fill="#fff1b8" opacity={0.18 * aceso} /> : null}
            </g>
          );
        })}
        {Array.from({ length: 5 }, (_, i) => (
          <Palmeira key={i} x={MUNDO.x + 280 + i * 370} y={FIM_CALCADA - 30} altura={620 + aleatorio(i + 70) * 140} curva={(i % 2 ? 1 : -1) * 70} t={t} p={p} fase={i * 1.3} />
        ))}
      </Camada>
      {/* areia em primeiro plano */}
      <Camada pose={pose} fator={1.25}>
        <defs>
          <linearGradient id="orla-areia" x1="0" y1={FIM_CALCADA} x2="0" y2={baseY} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={p.areia} />
            <stop offset="1" stopColor={noite ? '#1f1d3d' : '#d9b77a'} />
          </linearGradient>
        </defs>
        <path d={`M ${MUNDO.x} ${FIM_CALCADA + 40} Q 540 ${FIM_CALCADA - 10} ${MUNDO.x + MUNDO.w} ${FIM_CALCADA + 50} L ${MUNDO.x + MUNDO.w} ${baseY} L ${MUNDO.x} ${baseY} Z`} fill="url(#orla-areia)" />
        {Array.from({ length: 40 }, (_, i) => (
          <circle key={i} cx={MUNDO.x + aleatorio(i + 900) * MUNDO.w} cy={FIM_CALCADA + 80 + aleatorio(i + 910) * (baseY - FIM_CALCADA - 80)} r={3 + aleatorio(i + 920) * 4} fill="#000" opacity={0.08} />
        ))}
      </Camada>
    </>
  );
};
