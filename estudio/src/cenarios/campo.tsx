// Campo aberto: céu grande, morros em camadas, catavento girando ao lado de uma casinha, árvores,
// plantação em linhas que somem no horizonte, trilha de terra, cerca de madeira e capim com
// flores balançando em primeiro plano. Pássaros cruzam o céu. Aceita figurantes na trilha.
import React from 'react';
import { MUNDO } from '../camera2d';
import { aleatorio } from '../util';
import { Camada, Ceu, Estrelas, Gaivotas, Nuvens, PALETAS, Sol, type PropsCenario } from './comum';
import { Figurantes, type ConfigFigurantes } from './figurantes';

const HORIZONTE = 1040;
const CERCA = 1500;

type Dados = { catavento?: boolean; plantacao?: boolean; figurantes?: false | number | ConfigFigurantes };

/** Morro: curva suave de lado a lado do mundo. */
const morro = (y: number, amp: number, fase: number, ondas = 2) => {
  let d = `M ${MUNDO.x} ${MUNDO.y + MUNDO.h} L ${MUNDO.x} ${y}`;
  for (let i = 0; i <= 24; i++) {
    const x = MUNDO.x + (MUNDO.w * i) / 24;
    d += ` L ${x} ${y - amp * (0.5 + 0.5 * Math.sin((i / 24) * Math.PI * ondas + fase))}`;
  }
  return `${d} L ${MUNDO.x + MUNDO.w} ${MUNDO.y + MUNDO.h} Z`;
};

const Arvore: React.FC<{ x: number; y: number; h: number; cor: string; escura: string; tronco: string; t: number; fase: number }> = ({ x, y, h, cor, escura, tronco, t, fase }) => {
  const b = Math.sin(t * 1.1 + fase) * 2;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-h * 0.05} y={-h * 0.45} width={h * 0.1} height={h * 0.45} fill={tronco} />
      <g transform={`rotate(${b} 0 ${-h * 0.4})`}>
        <circle cx={0} cy={-h * 0.62} r={h * 0.3} fill={escura} />
        <circle cx={-h * 0.18} cy={-h * 0.72} r={h * 0.22} fill={cor} />
        <circle cx={h * 0.16} cy={-h * 0.78} r={h * 0.2} fill={cor} />
      </g>
    </g>
  );
};

export const Campo: React.FC<PropsCenario> = ({ dados, t, pose, hora }) => {
  const d = dados as Dados;
  const p = PALETAS[hora];
  const noite = hora === 'noite';
  const tarde = hora === 'por-do-sol';
  const baseY = MUNDO.y + MUNDO.h;
  const verde = noite ? ['#1d3a3a', '#16302f', '#10262a'] : tarde ? ['#8a7a4a', '#6f6a3c', '#565a34'] : ['#8fcf6a', '#6db457', '#4f9a45'];
  const terra = noite ? '#3a3448' : tarde ? '#c98a5a' : '#d9b27a';
  const giro = (t * 60) % 360;
  const fig = d.figurantes === undefined || d.figurantes === false ? null : typeof d.figurantes === 'number' ? { n: d.figurantes } : d.figurantes;

  // plantação: linhas que convergem para o horizonte
  const linhas = d.plantacao === false
    ? null
    : Array.from({ length: 26 }, (_, i) => {
        const xb = MUNDO.x - 600 + i * 120;
        return <line key={i} x1={540 + (xb - 540) * 0.08} y1={HORIZONTE + 30} x2={xb} y2={CERCA + 40} stroke={verde[2]} strokeWidth={10} opacity={0.55} />;
      });

  return (
    <>
      <Camada pose={pose} fator={0.1}>
        <Ceu id="campo-ceu" cores={p.ceu} horizonte={HORIZONTE} />
        {noite ? <Estrelas t={t} yMax={HORIZONTE - 200} n={90} /> : null}
        <Sol id="campo-sol" x={300} y={tarde ? HORIZONTE - 160 : 260} r={noite ? 55 : 110} p={p} t={t} hora={hora} />
        <Nuvens p={p} t={t} yMin={80} yMax={560} n={7} semente={33} opacidade={noite ? 0.3 : 0.9} />
      </Camada>
      <Camada pose={pose} fator={0.25}>
        <path d={morro(HORIZONTE - 40, 220, 0.8, 1.6)} fill={p.longe} opacity={0.85} />
        {!noite ? <Gaivotas t={t} y={HORIZONTE - 620} cor={tarde ? '#3a2040' : '#3a3f4a'} n={4} /> : null}
      </Camada>
      <Camada pose={pose} fator={0.45}>
        <path d={morro(HORIZONTE + 20, 140, 2.4, 2.2)} fill={verde[2]} />
        {/* casinha e catavento no morro */}
        <g transform="translate(900 950)">
          <rect x={-90} y={-110} width={180} height={110} fill={noite ? '#6a4a5a' : '#e8d8c0'} />
          <path d="M -110 -110 L 0 -190 L 110 -110 Z" fill="#c8553d" />
          <rect x={-20} y={-60} width={40} height={60} fill="#5a3a2a" />
          <rect x={40} y={-90} width={34} height={30} fill={noite ? '#ffd98a' : '#9fd3e6'} />
        </g>
        {d.catavento !== false ? (
          <g transform="translate(640 980)">
            <path d="M -14 0 L -6 -340 L 6 -340 L 14 0 Z" fill={noite ? '#9a9ab0' : '#f2f2f2'} />
            <g transform={`translate(0 -340) rotate(${giro})`}>
              {[0, 90, 180, 270].map((a) => (
                <path key={a} d="M 0 0 L 22 -10 L 30 -170 L 0 -170 Z" fill={noite ? '#c9c9d9' : '#ffffff'} stroke="#999" strokeWidth={3} transform={`rotate(${a})`} />
              ))}
              <circle r={14} fill="#c8553d" />
            </g>
          </g>
        ) : null}
        {[140, 260, 1280].map((x, i) => (
          <Arvore key={i} x={x} y={HORIZONTE + 10} h={220 + i * 30} cor={verde[0]} escura={verde[1]} tronco={p.tronco} t={t} fase={i} />
        ))}
      </Camada>
      {/* campo, plantação e trilha */}
      <Camada pose={pose} fator={0.75}>
        <rect x={MUNDO.x} y={HORIZONTE + 20} width={MUNDO.w} height={baseY - HORIZONTE} fill={verde[1]} />
        {linhas}
        <path d={`M ${540 - 20} ${HORIZONTE + 30} L ${540 + 20} ${HORIZONTE + 30} L ${540 + 420} ${baseY} L ${540 - 420} ${baseY} Z`} fill={terra} />
        {fig ? <Figurantes config={{ profundidade: 260, escala: 0.8, ...fig }} yPadrao={CERCA - 60} t={t} hora={hora} semente={9} /> : null}
      </Camada>
      {/* cerca */}
      <Camada pose={pose} fator={1}>
        <rect x={MUNDO.x} y={CERCA - 110} width={MUNDO.w} height={18} fill={noite ? '#4a3a3a' : '#9a6b43'} />
        <rect x={MUNDO.x} y={CERCA - 50} width={MUNDO.w} height={18} fill={noite ? '#4a3a3a' : '#9a6b43'} />
        {Array.from({ length: 13 }, (_, i) => (
          <rect key={i} x={MUNDO.x + i * 150} y={CERCA - 150} width={26} height={170} rx={4} fill={noite ? '#3a2c2c' : '#7d5233'} />
        ))}
        <rect x={MUNDO.x} y={CERCA + 10} width={MUNDO.w} height={baseY - CERCA} fill={verde[0]} />
      </Camada>
      {/* capim e flores em primeiro plano, balançando com o vento */}
      <Camada pose={pose} fator={1.3}>
        {Array.from({ length: 150 }, (_, i) => {
          const x = MUNDO.x + aleatorio(i + 300) * MUNDO.w;
          const y = 2000 - aleatorio(i + 301) * 300; // pé do capim na parte de baixo da tela
          const h = 110 + aleatorio(i + 302) * 170;
          const curva = Math.sin(t * 1.6 + x * 0.01) * 22 + 14;
          const cor = verde[i % 3];
          const flor = aleatorio(i + 303) > 0.78;
          return (
            <g key={i}>
              <path d={`M ${x - 16} ${y} Q ${x + curva * 0.4} ${y - h * 0.6} ${x + curva} ${y - h} Q ${x + curva * 0.3} ${y - h * 0.5} ${x + 16} ${y} Z`} fill={cor} />
              {flor ? <circle cx={x + curva} cy={y - h} r={15} fill={['#f2b632', '#ffffff', '#f07fa8', '#e0533d'][i % 4]} opacity={noite ? 0.5 : 1} /> : null}
            </g>
          );
        })}
      </Camada>
    </>
  );
};
