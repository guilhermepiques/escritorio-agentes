// Estrada costeira em perspectiva: céu, sol no horizonte, mar à direita, morros à esquerda,
// palmeiras e faixas da pista vindo na direção da câmera (sensação de andar), e um conversível
// visto de trás (opcional).
import React from 'react';
import { MUNDO } from '../camera2d';
import { Camada, Ceu, Gaivotas, Nuvens, PALETAS, Palmeira, Sol, Estrelas, type PropsCenario } from './comum';

const HORIZONTE = 820;
const FUGA_X = 540;
// perspectiva: ponto a z metros → y = HORIZONTE + K / z
const K = 2600;
const Z_LONGE = 60;
const Z_PERTO = 1.6;
const yDe = (z: number) => HORIZONTE + K / z;
// meia largura da pista (px) a uma distância z
const meiaPista = (z: number) => 1500 / z;
const ZB = 0.9; // distância usada para desenhar as faixas até o pé do mundo

type Dados = { carro?: boolean; corCarro?: string; velocidade?: number; palmeiras?: boolean };

export const Estrada: React.FC<PropsCenario> = ({ dados, t, pose, hora }) => {
  const d = dados as Dados;
  const p = PALETAS[hora];
  const vel = (d.velocidade ?? 1) * 9; // m/s de "andar"
  const andado = t * vel;
  const baseY = MUNDO.y + MUNDO.h;

  // faixas tracejadas do meio: segmentos de 3 m a cada 8 m
  const faixas: React.ReactNode[] = [];
  const passo = 8;
  for (let k = 0; k < 40; k++) {
    const z1 = Z_PERTO * 0.6 + ((k * passo - andado) % (passo * 40) + passo * 40) % (passo * 40);
    const z2 = z1 + 3;
    if (z1 > Z_LONGE) continue;
    const y1 = yDe(z1);
    const y2 = yDe(z2);
    const w1 = 40 / z1;
    const w2 = 40 / z2;
    faixas.push(<polygon key={k} points={`${FUGA_X - w1},${y1} ${FUGA_X + w1},${y1} ${FUGA_X + w2},${y2} ${FUGA_X - w2},${y2}`} fill="#ffe9a8" opacity={Math.min(1, (Z_LONGE - z1) / 15)} />);
  }

  // palmeiras dos dois lados, vindo na direção da câmera (de longe para perto)
  const arvores: Array<{ z: number; lado: number; i: number }> = [];
  if (d.palmeiras !== false) {
    const esp = 14;
    for (let i = 0; i < 10; i++) {
      for (const lado of [-1, 1]) {
        const z = Z_PERTO + ((((i + (lado > 0 ? 0.5 : 0)) * esp - andado) % (esp * 10)) + esp * 10) % (esp * 10);
        arvores.push({ z, lado, i });
      }
    }
    arvores.sort((a, b) => b.z - a.z);
  }

  // conversível de trás, balançando de leve
  const carro = d.carro !== false;
  const corCarro = d.corCarro ?? (hora === 'noite' ? '#d8336b' : '#e8434f');
  const pulo = Math.sin(t * 9) * 2.5 + Math.sin(t * 3.1) * 1.5;

  return (
    <>
      {/* céu e sol */}
      <Camada pose={pose} fator={0.12}>
        <Ceu id="estrada-ceu" cores={p.ceu} horizonte={HORIZONTE} />
        {hora === 'noite' ? <Estrelas t={t} yMax={HORIZONTE - 100} /> : null}
        <Sol id="estrada-sol" x={hora === 'dia' ? 820 : 640} y={hora === 'dia' ? 260 : HORIZONTE - 90} r={hora === 'noite' ? 70 : 150} p={p} t={t} hora={hora} />
        <Nuvens p={p} t={t} yMin={140} yMax={HORIZONTE - 200} n={5} opacidade={hora === 'noite' ? 0.5 : 0.8} />
      </Camada>
      {/* morros e mar distantes */}
      <Camada pose={pose} fator={0.3}>
        <path
          d={`M ${MUNDO.x} ${HORIZONTE + 4} L ${MUNDO.x} ${HORIZONTE - 160} Q ${-80} ${HORIZONTE - 300} ${160} ${HORIZONTE - 170} Q ${300} ${HORIZONTE - 90} ${420} ${HORIZONTE - 60} L ${520} ${HORIZONTE + 4} Z`}
          fill={p.longe}
        />
        <path d={`M ${MUNDO.x} ${HORIZONTE + 4} L ${MUNDO.x} ${HORIZONTE - 80} Q ${120} ${HORIZONTE - 150} ${340} ${HORIZONTE - 40} L ${480} ${HORIZONTE + 4} Z`} fill={p.meio} />
        {/* mar à direita até o horizonte */}
        <rect x={FUGA_X} y={HORIZONTE} width={MUNDO.x + MUNDO.w - FUGA_X} height={40} fill={p.mar[0]} />
        <Gaivotas t={t} y={HORIZONTE - 420} cor={hora === 'dia' ? '#2a3a4a' : p.meio} />
      </Camada>
      {/* chão, mar perto, pista */}
      <Camada pose={pose} fator={0.75}>
        <defs>
          <linearGradient id="estrada-mar" x1="0" y1={HORIZONTE} x2="0" y2={baseY} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={p.mar[0]} />
            <stop offset="1" stopColor={p.mar[1]} />
          </linearGradient>
          <linearGradient id="estrada-asfalto" x1="0" y1={HORIZONTE} x2="0" y2={baseY} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={hora === 'dia' ? '#7d7d86' : hora === 'noite' ? '#1f2140' : '#5b3b55'} />
            <stop offset="1" stopColor={hora === 'dia' ? '#3b3c44' : hora === 'noite' ? '#0d0e22' : '#2a1a2e'} />
          </linearGradient>
        </defs>
        {/* terra/grama à esquerda */}
        <rect x={MUNDO.x} y={HORIZONTE} width={MUNDO.w} height={baseY - HORIZONTE} fill={hora === 'dia' ? '#6aa556' : p.meio} />
        {/* à direita: areia e depois o mar, em faixas que fogem para o ponto de fuga */}
        <polygon points={`${FUGA_X},${HORIZONTE} ${MUNDO.x + MUNDO.w},${HORIZONTE} ${MUNDO.x + MUNDO.w},${baseY} ${FUGA_X + meiaPista(ZB) * 2.3},${yDe(ZB)}`} fill="url(#estrada-mar)" />
        <polygon points={`${FUGA_X},${HORIZONTE} ${FUGA_X + meiaPista(ZB) * 2.3},${yDe(ZB)} ${FUGA_X + meiaPista(ZB) * 1.12},${yDe(ZB)}`} fill={p.areia} />
        {/* espuma da beira da água */}
        <line x1={FUGA_X} y1={HORIZONTE} x2={FUGA_X + meiaPista(ZB) * 2.3} y2={yDe(ZB)} stroke="#ffffff" strokeWidth={10} opacity={0.35 + Math.sin(t * 1.6) * 0.15} />
        {/* reflexo do sol tremendo no mar */}
        {Array.from({ length: 9 }, (_, i) => {
          const y = HORIZONTE + 8 + i * i * 9;
          const w = 30 + i * 22 + Math.sin(t * 3 + i) * 12;
          return <rect key={i} x={720 + i * 40 - w / 2 + Math.sin(t * 2 + i * 1.7) * 10} y={y} width={w} height={3 + i * 0.8} rx={2} fill={p.brilhoMar} opacity={0.55 - i * 0.04} />;
        })}
        {/* pista */}
        <polygon points={`${FUGA_X - 2},${HORIZONTE} ${FUGA_X + 2},${HORIZONTE} ${FUGA_X + meiaPista(Z_PERTO * 0.5)},${yDe(Z_PERTO * 0.5)} ${FUGA_X - meiaPista(Z_PERTO * 0.5)},${yDe(Z_PERTO * 0.5)}`} fill="url(#estrada-asfalto)" />
        {/* bordas brancas e guard-rail */}
        <line x1={FUGA_X - 1} y1={HORIZONTE} x2={FUGA_X - meiaPista(Z_PERTO * 0.5) * 0.95} y2={yDe(Z_PERTO * 0.5)} stroke="#f4f1e6" strokeWidth={14} opacity={0.85} />
        <line x1={FUGA_X + 1} y1={HORIZONTE} x2={FUGA_X + meiaPista(Z_PERTO * 0.5) * 0.95} y2={yDe(Z_PERTO * 0.5)} stroke="#f4f1e6" strokeWidth={14} opacity={0.85} />
        <line x1={FUGA_X + 3} y1={HORIZONTE - 3} x2={FUGA_X + meiaPista(Z_PERTO * 0.5) * 1.18} y2={yDe(Z_PERTO * 0.5) - 120} stroke={hora === 'dia' ? '#c9ccd2' : '#8c8aa8'} strokeWidth={22} />
        {faixas}
      </Camada>
      {/* palmeiras passando */}
      <Camada pose={pose} fator={1}>
        {arvores.map(({ z, lado, i }) => {
          const x = FUGA_X + lado * meiaPista(z) * (lado > 0 ? 1.62 : 1.55);
          const y = yDe(z);
          const altura = 5200 / z;
          const op = Math.min(1, (Z_LONGE * 0.9 - z) / 18);
          if (op <= 0 || y > MUNDO.y + MUNDO.h + altura) return null;
          return <Palmeira key={`${lado}-${i}`} x={x} y={y} altura={altura} curva={lado * altura * 0.12} t={t} p={p} fase={i * 1.7 + lado} opacidade={op} />;
        })}
      </Camada>
      {carro ? (
        <Camada pose={pose} fator={1.15}>
          <g transform={`translate(540 ${1640 + pulo})`}>
            {/* sombra */}
            <ellipse cx={0} cy={150} rx={340} ry={40} fill="#000" opacity={0.35} />
            {/* rodas */}
            <rect x={-300} y={70} width={110} height={100} rx={26} fill="#151515" />
            <rect x={190} y={70} width={110} height={100} rx={26} fill="#151515" />
            {/* carroceria */}
            <path d="M -330 40 Q -330 -30 -270 -50 L 270 -50 Q 330 -30 330 40 L 320 120 Q 300 140 270 140 L -270 140 Q -300 140 -320 120 Z" fill={corCarro} />
            <path d="M -330 40 Q -330 -30 -270 -50 L 270 -50 Q 330 -30 330 40 L 330 52 L -330 52 Z" fill="#ffffff" opacity={0.16} />
            {/* para-choque e placa sem texto */}
            <rect x={-320} y={95} width={640} height={22} rx={10} fill="#d9d9de" />
            <rect x={-70} y={42} width={140} height={44} rx={6} fill="#f6f3e8" stroke="#22222a" strokeWidth={4} />
            {/* lanternas acesas */}
            <rect x={-310} y={-18} width={120} height={36} rx={12} fill="#ff3b3b" />
            <rect x={190} y={-18} width={120} height={36} rx={12} fill="#ff3b3b" />
            <rect x={-330} y={-40} width={160} height={80} rx={30} fill="#ff4b4b" opacity={0.25 + p.luzes * 0.35} />
            <rect x={170} y={-40} width={160} height={80} rx={30} fill="#ff4b4b" opacity={0.25 + p.luzes * 0.35} />
            {/* interior aberto: bancos e encostos */}
            <path d="M -250 -50 Q -240 -110 -160 -118 L 160 -118 Q 240 -110 250 -50 Z" fill="#2a1d1d" />
            <rect x={-170} y={-190} width={120} height={110} rx={40} fill="#3b2a28" />
            <rect x={50} y={-190} width={120} height={110} rx={40} fill="#3b2a28" />
            <rect x={-150} y={-176} width={80} height={14} rx={7} fill="#ffffff" opacity={0.12} />
            <rect x={70} y={-176} width={80} height={14} rx={7} fill="#ffffff" opacity={0.12} />
            {/* para-brisa visto de trás */}
            <path d="M -230 -118 L -200 -210 L 200 -210 L 230 -118 Z" fill="#bfe3ff" opacity={0.28} />
            <path d="M -230 -118 L -200 -210 L 200 -210 L 230 -118" fill="none" stroke="#e9e9ef" strokeWidth={8} />
          </g>
        </Camada>
      ) : null}
    </>
  );
};
