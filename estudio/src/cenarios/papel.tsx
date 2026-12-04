// Mesa de madeira vista de cima com uma folha de papel grande presa por tachinhas (fundo para
// mapa, recortes e anotações). Luz de luminária que passeia devagar e poeira no ar.
import React from 'react';
import { MUNDO } from '../camera2d';
import { aleatorio } from '../util';
import { Camada, type PropsCenario } from './comum';

type Dados = { papel?: string; madeira?: string; folha?: boolean };

export const Papel: React.FC<PropsCenario> = ({ dados, t, pose, hora }) => {
  const d = dados as Dados;
  const corPapel = d.papel ?? '#f1e3c4';
  const madeira = d.madeira ?? (hora === 'noite' ? '#4a2f22' : '#8a5a3b');
  const baseY = MUNDO.y + MUNDO.h;
  // veios da madeira: linhas onduladas paralelas
  const veios = Array.from({ length: 70 }, (_, i) => {
    const y = MUNDO.y + i * (MUNDO.h / 70) + aleatorio(i) * 20;
    const amp = 6 + aleatorio(i + 40) * 14;
    let dd = `M ${MUNDO.x} ${y}`;
    for (let x = 0; x < MUNDO.w; x += 160) dd += ` q 40 ${amp * (aleatorio(i * 9 + x) - 0.5) * 2} 80 0 t 80 0`;
    return <path key={i} d={dd} fill="none" stroke="#000" strokeOpacity={0.08 + aleatorio(i + 7) * 0.08} strokeWidth={2 + aleatorio(i + 3) * 5} />;
  });
  // luz da luminária: um círculo quente que passeia
  const lx = 540 + Math.sin(t * 0.25) * 160;
  const ly = 820 + Math.cos(t * 0.21) * 220;
  return (
    <>
      <Camada pose={pose} fator={0.85}>
        <defs>
          <radialGradient id="papel-luz" cx={lx} cy={ly} r={1300} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fff3d6" stopOpacity={hora === 'noite' ? 0.35 : 0.22} />
            <stop offset="1" stopColor="#000" stopOpacity={hora === 'noite' ? 0.55 : 0.3} />
          </radialGradient>
        </defs>
        <rect x={MUNDO.x} y={MUNDO.y} width={MUNDO.w} height={MUNDO.h} fill={madeira} />
        {veios}
        {/* tábuas */}
        {Array.from({ length: 8 }, (_, i) => (
          <rect key={i} x={MUNDO.x} y={MUNDO.y + i * (MUNDO.h / 8)} width={MUNDO.w} height={4} fill="#000" opacity={0.25} />
        ))}
        {/* objetos de mesa nas bordas: caneca (marca de café), lápis, clipe */}
        <circle cx={-120} cy={260} r={130} fill="#e9e4da" />
        <circle cx={-120} cy={260} r={100} fill="#4a2a1a" />
        <ellipse cx={-150} cy={230} rx={40} ry={18} fill="#fff" opacity={0.25} />
        <g transform="translate(1260 2050) rotate(-30)">
          <rect x={-260} y={-16} width={460} height={32} rx={6} fill="#f2b632" />
          <rect x={200} y={-16} width={40} height={32} fill="#e8a3a3" />
          <path d="M -260 -16 L -320 0 L -260 16 Z" fill="#e9c9a0" />
          <path d="M -300 -5 L -320 0 L -300 5 Z" fill="#333" />
        </g>
      </Camada>
      {d.folha !== false ? (
        <Camada pose={pose} fator={1}>
          <defs>
            <filter id="papel-fibra" x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={3} seed={9} result="r" />
              <feColorMatrix in="r" type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.33  0 0 0 0 0.18  0 0 0 0.35 0" />
              <feComposite in2="SourceGraphic" operator="in" />
            </filter>
          </defs>
          <g transform="rotate(-2 540 960)">
            <rect x={70} y={200} width={940} height={1540} fill="#000" opacity={0.35} transform="translate(14 18)" />
            <rect x={70} y={200} width={940} height={1540} fill={corPapel} />
            <rect x={70} y={200} width={940} height={1540} fill={corPapel} filter="url(#papel-fibra)" />
            {/* dobras do papel */}
            <line x1={540} y1={200} x2={540} y2={1740} stroke="#000" strokeOpacity={0.08} strokeWidth={6} />
            <line x1={70} y1={970} x2={1010} y2={970} stroke="#000" strokeOpacity={0.07} strokeWidth={6} />
            <line x1={543} y1={200} x2={543} y2={1740} stroke="#fff" strokeOpacity={0.35} strokeWidth={3} />
            {/* tachinhas */}
            {[
              [110, 240],
              [970, 240],
              [110, 1700],
              [970, 1700],
            ].map(([x, y], i) => (
              <g key={i}>
                <ellipse cx={x + 8} cy={y + 10} rx={22} ry={16} fill="#000" opacity={0.3} />
                <circle cx={x} cy={y} r={22} fill={['#e0392b', '#2f8f9d', '#f2b632', '#e0392b'][i]} />
                <circle cx={x - 7} cy={y - 7} r={7} fill="#fff" opacity={0.5} />
              </g>
            ))}
          </g>
        </Camada>
      ) : null}
      {/* luz e poeira por cima */}
      <Camada pose={pose} fator={1.1}>
        <rect x={MUNDO.x} y={MUNDO.y} width={MUNDO.w} height={baseY - MUNDO.y} fill="url(#papel-luz)" />
        {Array.from({ length: 26 }, (_, i) => {
          const x = MUNDO.x + ((aleatorio(i + 60) * MUNDO.w + t * (8 + i)) % MUNDO.w);
          const y = MUNDO.y + ((aleatorio(i + 70) * MUNDO.h - t * (5 + (i % 5) * 3)) % MUNDO.h + MUNDO.h) % MUNDO.h;
          return <circle key={i} cx={x} cy={y} r={2 + aleatorio(i + 80) * 3} fill="#fff6dc" opacity={0.25 + 0.25 * Math.sin(t * 1.5 + i)} />;
        })}
      </Camada>
    </>
  );
};
