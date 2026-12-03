// Pátio de motel de beira de estrada com piscina: prédio de dois andares com portas e corrimão,
// placa alta com seta de neon, piscina com reflexos que se mexem, espreguiçadeiras e palmeiras.
import React from 'react';
import { MUNDO } from '../camera2d';
import { aleatorio } from '../util';
import { fonte } from '../estilos/fontes';
import { Camada, Ceu, Estrelas, Nuvens, PALETAS, Palmeira, Sol, type PropsCenario } from './comum';

const CHAO = 1160; // pé do prédio
type Dados = { placa?: string };

export const Piscina: React.FC<PropsCenario> = ({ dados, t, pose, hora }) => {
  const d = dados as Dados;
  const p = PALETAS[hora];
  const noite = hora === 'noite';
  const baseY = MUNDO.y + MUNDO.h;
  const parede = noite ? '#4b3f6b' : hora === 'por-do-sol' ? '#e9a184' : '#f3d9b4';
  const porta = ['#2f8f9d', '#e0533d', '#f2b632', '#5a7fd6'];
  const neon = '#ff4f7b';
  const acesa = noite ? 1 : hora === 'por-do-sol' ? 0.7 : 0.25;
  const seta = Math.floor(t * 3) % 4; // a seta acende em sequência
  const letreiro = d.placa ?? 'MOTEL';
  const f = fonte('Righteous');

  const quartos = (andar: number) =>
    Array.from({ length: 9 }, (_, i) => {
      const x = MUNDO.x + 80 + i * 200;
      const y = andar === 0 ? CHAO - 230 : CHAO - 520;
      const luz = noite && aleatorio(i * 7 + andar * 3) > 0.4;
      return (
        <g key={`${andar}-${i}`}>
          <rect x={x} y={y} width={78} height={170} rx={6} fill={porta[(i + andar) % 4]} />
          <circle cx={x + 64} cy={y + 90} r={5} fill="#f4e6a8" />
          <rect x={x + 100} y={y + 30} width={70} height={70} rx={6} fill={luz ? '#ffd98a' : noite ? '#1d1b36' : '#9fd3e6'} opacity={0.9} />
          <rect x={x + 100} y={y + 30} width={70} height={14} fill="#000" opacity={0.15} />
          <text x={x + 39} y={y - 14} textAnchor="middle" fontSize={26} fill={noite ? '#c9c0e6' : '#6a4a3a'} style={f}>
            {andar * 10 + i + 1}
          </text>
        </g>
      );
    });

  // reflexos na água: linhas onduladas que andam devagar
  const piscinaTopo = 1330;
  const piscinaBase = 1760;
  const reflexos = Array.from({ length: 16 }, (_, i) => {
    const y = piscinaTopo + 24 + i * 26;
    const k = (y - piscinaTopo) / (piscinaBase - piscinaTopo);
    const meia = 330 + k * 140;
    let dd = `M ${540 - meia + 20} ${y}`;
    for (let x = -meia + 20; x < meia - 20; x += 40) dd += ` q 10 ${Math.sin(t * 2.2 + x * 0.05 + i) * 6} 20 0 t 20 0`;
    return <path key={i} d={dd} fill="none" stroke="#ffffff" strokeWidth={3 + k * 2} opacity={0.12 + 0.18 * Math.abs(Math.sin(t * 1.3 + i * 0.7))} />;
  });

  return (
    <>
      <Camada pose={pose} fator={0.12}>
        <Ceu id="piscina-ceu" cores={p.ceu} horizonte={CHAO} />
        {noite ? <Estrelas t={t} yMax={560} /> : null}
        <Sol id="piscina-sol" x={240} y={hora === 'por-do-sol' ? 520 : 260} r={noite ? 60 : 110} p={p} t={t} hora={hora} />
        <Nuvens p={p} t={t} yMin={100} yMax={420} n={4} semente={7} opacidade={noite ? 0.4 : 0.8} />
      </Camada>
      {/* prédio de dois andares */}
      <Camada pose={pose} fator={0.6}>
        <rect x={MUNDO.x} y={CHAO - 640} width={MUNDO.w} height={640} fill={parede} />
        <rect x={MUNDO.x} y={CHAO - 660} width={MUNDO.w} height={34} fill={noite ? '#2c244a' : '#c8553d'} />
        {quartos(1)}
        {/* laje e corrimão do 2º andar */}
        <rect x={MUNDO.x} y={CHAO - 300} width={MUNDO.w} height={28} fill={noite ? '#2c244a' : '#ffffff'} />
        {Array.from({ length: 70 }, (_, i) => (
          <rect key={i} x={MUNDO.x + i * 26} y={CHAO - 380} width={6} height={80} fill={noite ? '#2c244a' : '#ffffff'} />
        ))}
        <rect x={MUNDO.x} y={CHAO - 384} width={MUNDO.w} height={10} fill={noite ? '#2c244a' : '#ffffff'} />
        {quartos(0)}
        {/* luminárias de parede com halo */}
        {Array.from({ length: 9 }, (_, i) => (
          <g key={i}>
            <circle cx={MUNDO.x + 180 + i * 200} cy={CHAO - 250} r={9} fill="#fff1b8" />
            <circle cx={MUNDO.x + 180 + i * 200} cy={CHAO - 250} r={46} fill="#fff1b8" opacity={0.16 * acesa} />
          </g>
        ))}
      </Camada>
      {/* placa alta com seta (no meio do caminho) */}
      <Camada pose={pose} fator={0.8}>
        <g transform="translate(860 360)">
          <rect x={60} y={120} width={26} height={700} fill={noite ? '#25203d' : '#5a5560'} />
          <rect x={-70} y={-140} width={290} height={260} rx={30} fill={noite ? '#1a1630' : '#2f8f9d'} stroke={noite ? '#3a3360' : '#ffffff'} strokeWidth={10} />
          <text x={75} y={10} textAnchor="middle" fontSize={64} fill="#ffffff" style={{ ...f, filter: acesa > 0.5 ? `drop-shadow(0 0 12px ${neon})` : undefined }} fillOpacity={1}>
            {letreiro}
          </text>
          {/* seta de lâmpadas */}
          {[0, 1, 2, 3].map((k) => (
            <circle key={k} cx={-20 + k * 60} cy={70} r={14} fill={neon} opacity={seta === k ? 1 : 0.25 + 0.2 * (1 - acesa)} style={seta === k && acesa > 0.5 ? { filter: `drop-shadow(0 0 10px ${neon})` } : undefined} />
          ))}
          <path d="M 200 50 L 236 70 L 200 90 Z" fill={neon} opacity={seta === 3 ? 1 : 0.4} />
        </g>
      </Camada>
      {/* pátio e piscina */}
      <Camada pose={pose} fator={1}>
        <defs>
          <linearGradient id="piscina-agua" x1="0" y1={piscinaTopo} x2="0" y2={piscinaBase} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={noite ? '#1a6f8f' : '#55d6e8'} />
            <stop offset="1" stopColor={noite ? '#0d4c73' : '#1aa3c9'} />
          </linearGradient>
          <pattern id="piscina-piso" width="120" height="120" patternUnits="userSpaceOnUse">
            <rect width="120" height="120" fill={noite ? '#5b5480' : '#e9dcc6'} />
            <rect width="118" height="118" fill={noite ? '#625a88' : '#efe4d0'} />
          </pattern>
        </defs>
        <rect x={MUNDO.x} y={CHAO} width={MUNDO.w} height={baseY - CHAO} fill="url(#piscina-piso)" />
        {/* borda e água */}
        <path d={`M ${540 - 360} ${piscinaTopo - 26} L ${540 + 360} ${piscinaTopo - 26} L ${540 + 500} ${piscinaBase + 30} L ${540 - 500} ${piscinaBase + 30} Z`} fill={noite ? '#cfc8e6' : '#ffffff'} />
        <path d={`M ${540 - 330} ${piscinaTopo} L ${540 + 330} ${piscinaTopo} L ${540 + 470} ${piscinaBase} L ${540 - 470} ${piscinaBase} Z`} fill="url(#piscina-agua)" />
        {reflexos}
        {noite ? <ellipse cx={540} cy={(piscinaTopo + piscinaBase) / 2} rx={260} ry={120} fill="#7ff0ff" opacity={0.15 + 0.05 * Math.sin(t * 2)} /> : null}
        {/* escadinha */}
        <path d={`M ${540 + 260} ${piscinaTopo - 80} q 0 -30 30 -30 L ${540 + 290} ${piscinaTopo + 60} M ${540 + 320} ${piscinaTopo - 80} q 0 -30 30 -30 L ${540 + 350} ${piscinaTopo + 60}`} stroke="#d9dde3" strokeWidth={10} fill="none" />
        {/* espreguiçadeiras */}
        {[-1, 1].map((lado) => (
          <g key={lado} transform={`translate(${540 + lado * 640} 1500) scale(${lado} 1)`}>
            <path d="M -90 0 L 90 0 L 140 -90" stroke={noite ? '#d9d0f0' : '#ffffff'} strokeWidth={14} fill="none" strokeLinejoin="round" />
            <path d="M -90 0 L 90 0 L 140 -90" stroke={lado > 0 ? '#e0533d' : '#2f8f9d'} strokeWidth={8} fill="none" strokeDasharray="18 10" strokeLinejoin="round" />
            <line x1={-80} y1={0} x2={-80} y2={40} stroke="#aaa" strokeWidth={8} />
            <line x1={80} y1={0} x2={80} y2={40} stroke="#aaa" strokeWidth={8} />
          </g>
        ))}
        <Palmeira x={-30} y={1460} altura={820} curva={90} t={t} p={p} fase={0.4} />
        <Palmeira x={1110} y={1480} altura={760} curva={-80} t={t} p={p} fase={2.1} />
      </Camada>
    </>
  );
};
