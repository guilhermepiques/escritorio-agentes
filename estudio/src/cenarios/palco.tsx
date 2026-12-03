// Palco de programa de auditório (quiz): fundo escuro com painéis, moldura de lâmpadas que
// correm, holofotes varrendo e piso brilhante com reflexo. As cores vêm de "cor1" e "cor2".
import React from 'react';
import { MUNDO } from '../camera2d';
import { aleatorio } from '../util';
import { Camada, type PropsCenario } from './comum';

type Dados = { cor1?: string; cor2?: string };

const PISO = 1380;

export const Palco: React.FC<PropsCenario> = ({ dados, t, pose, hora }) => {
  const d = dados as Dados;
  const c1 = d.cor1 ?? '#ff3fa4';
  const c2 = d.cor2 ?? '#38e1ff';
  const fundo = hora === 'dia' ? '#2a1d5e' : '#0d0a24';
  const baseY = MUNDO.y + MUNDO.h;

  // moldura de lâmpadas (as acesas "correm")
  const lampadas: React.ReactNode[] = [];
  const caixa = { x: -40, y: 260, w: 1160, h: 980 };
  const per = 2 * (caixa.w + caixa.h);
  const n = 64;
  for (let i = 0; i < n; i++) {
    let s = (i / n) * per;
    let x: number;
    let y: number;
    if (s < caixa.w) [x, y] = [caixa.x + s, caixa.y];
    else if ((s -= caixa.w) < caixa.h) [x, y] = [caixa.x + caixa.w, caixa.y + s];
    else if ((s -= caixa.h) < caixa.w) [x, y] = [caixa.x + caixa.w - s, caixa.y + caixa.h];
    else [x, y] = [caixa.x, caixa.y + caixa.h - (s - caixa.w)];
    const acesa = (i + Math.floor(t * 10)) % 4 === 0;
    lampadas.push(
      <g key={i}>
        {acesa ? <circle cx={x} cy={y} r={26} fill="#ffe38a" opacity={0.35} /> : null}
        <circle cx={x} cy={y} r={11} fill={acesa ? '#fff6cf' : '#8a6a2a'} />
      </g>,
    );
  }

  // holofotes: cones de luz que balançam
  const holofotes = [-1, 1, -1, 1].map((lado, i) => {
    const ang = Math.sin(t * (0.7 + i * 0.13) + i * 1.7) * 22 + lado * 12;
    const x = [80, 1000, 330, 750][i];
    return (
      <g key={i} transform={`translate(${x} ${MUNDO.y + 200}) rotate(${ang})`} style={{ mixBlendMode: 'screen' }}>
        <path d="M -30 0 L 30 0 L 340 2300 L -340 2300 Z" fill={`url(#palco-cone-${i % 2})`} />
      </g>
    );
  });

  return (
    <>
      <Camada pose={pose} fator={0.4}>
        <defs>
          <linearGradient id="palco-fundo" x1="0" y1={MUNDO.y} x2="0" y2={PISO} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#000" />
            <stop offset="1" stopColor={fundo} />
          </linearGradient>
        </defs>
        <rect x={MUNDO.x} y={MUNDO.y} width={MUNDO.w} height={PISO - MUNDO.y} fill="url(#palco-fundo)" />
        {/* painéis verticais que acendem em onda */}
        {Array.from({ length: 14 }, (_, i) => {
          const x = MUNDO.x + 40 + i * 125;
          const onda = 0.25 + 0.75 * Math.max(0, Math.sin(t * 2.2 - i * 0.55));
          return <rect key={i} x={x} y={120} width={70} height={1180} rx={35} fill={i % 2 ? c1 : c2} opacity={0.12 + 0.3 * onda} />;
        })}
        {/* pontinhos de luz ao fundo (plateia, câmeras) */}
        {Array.from({ length: 50 }, (_, i) => (
          <circle key={i} cx={MUNDO.x + aleatorio(i + 200) * MUNDO.w} cy={MUNDO.y + 200 + aleatorio(i + 210) * 700} r={3 + aleatorio(i + 220) * 3} fill="#ffffff" opacity={0.15 + 0.35 * Math.abs(Math.sin(t * 1.1 + i))} />
        ))}
      </Camada>
      <Camada pose={pose} fator={0.8}>
        {lampadas}
      </Camada>
      {/* piso brilhante */}
      <Camada pose={pose} fator={1}>
        <defs>
          <linearGradient id="palco-piso" x1="0" y1={PISO} x2="0" y2={baseY} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={c1} stopOpacity={0.55} />
            <stop offset="0.25" stopColor="#140f33" />
            <stop offset="1" stopColor="#05040f" />
          </linearGradient>
          <linearGradient id="palco-cone-0" x1="0" y1="0" x2="0" y2="2300" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={c2} stopOpacity={0.55} />
            <stop offset="1" stopColor={c2} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="palco-cone-1" x1="0" y1="0" x2="0" y2="2300" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={c1} stopOpacity={0.5} />
            <stop offset="1" stopColor={c1} stopOpacity={0} />
          </linearGradient>
        </defs>
        <rect x={MUNDO.x} y={PISO} width={MUNDO.w} height={baseY - PISO} fill="url(#palco-piso)" />
        {/* linhas do piso em perspectiva */}
        {Array.from({ length: 15 }, (_, i) => (
          <line key={i} x1={540 + (i - 7) * 60} y1={PISO} x2={540 + (i - 7) * 420} y2={baseY} stroke={c2} strokeOpacity={0.18} strokeWidth={3} />
        ))}
        {[0, 1, 2, 3, 4].map((k) => {
          const y = PISO + Math.pow(k + 1, 1.8) * 40;
          return <line key={k} x1={MUNDO.x} y1={y} x2={MUNDO.x + MUNDO.w} y2={y} stroke={c2} strokeOpacity={0.14} strokeWidth={3} />;
        })}
        {/* círculo de luz no chão, no meio */}
        <ellipse cx={540} cy={PISO + 230} rx={420 + Math.sin(t * 1.6) * 20} ry={110} fill={c2} opacity={0.18} />
        <ellipse cx={540} cy={PISO + 230} rx={300} ry={70} fill="#ffffff" opacity={0.08} />
        {holofotes}
      </Camada>
    </>
  );
};
