// Espaço: fundo profundo com nebulosas que respiram, estrelas em três profundidades (parallax forte),
// planeta grande com anéis e faixas que giram, uma lua, um satélite cruzando, estrelas cadentes de
// vez em quando e asteroides girando em primeiro plano. A "hora" não muda nada aqui (sempre noite).
import React from 'react';
import { MUNDO } from '../camera2d';
import { aleatorio } from '../util';
import { Camada, type PropsCenario } from './comum';

type Dados = { planeta?: string; nebulosa?: string; asteroides?: boolean };

const Estrelas3: React.FC<{ t: number; n: number; semente: number; r: number; brilho: number }> = ({ t, n, semente, r, brilho }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const s = semente * 1000 + i;
      const x = MUNDO.x + aleatorio(s) * MUNDO.w;
      const y = MUNDO.y + aleatorio(s + 1) * MUNDO.h;
      const pisca = 0.5 + 0.5 * Math.abs(Math.sin(t * (0.6 + aleatorio(s + 2) * 1.8) + i));
      const cor = ['#ffffff', '#cfe0ff', '#ffe9c4', '#ffd0e8'][i % 4];
      return <circle key={i} cx={x} cy={y} r={r * (0.6 + aleatorio(s + 3) * 0.8)} fill={cor} opacity={brilho * pisca} />;
    })}
  </g>
);

export const Espaco: React.FC<PropsCenario> = ({ dados, t, pose }) => {
  const d = dados as Dados;
  const corPlaneta = d.planeta ?? '#e0894f';
  const corNebulosa = d.nebulosa ?? '#8c4fd1';
  const baseY = MUNDO.y + MUNDO.h;
  const respira = 1 + Math.sin(t * 0.4) * 0.05;
  // estrela cadente a cada ~3,5 s, cruzando em 0,6 s
  const ciclo = 3.5;
  const k = Math.floor(t / ciclo);
  const u = (t % ciclo) / 0.6;
  const cadX = MUNDO.x + 200 + aleatorio(k + 500) * (MUNDO.w - 600);
  const cadY = MUNDO.y + 300 + aleatorio(k + 501) * 900;

  return (
    <>
      <Camada pose={pose} fator={0.05}>
        <defs>
          <linearGradient id="espaco-fundo" x1="0" y1={MUNDO.y} x2="0" y2={baseY} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#05030f" />
            <stop offset="0.5" stopColor="#0d0a2a" />
            <stop offset="1" stopColor="#140a2e" />
          </linearGradient>
          <radialGradient id="espaco-neb1">
            <stop offset="0" stopColor={corNebulosa} stopOpacity={0.55} />
            <stop offset="1" stopColor={corNebulosa} stopOpacity={0} />
          </radialGradient>
          <radialGradient id="espaco-neb2">
            <stop offset="0" stopColor="#2fb6d1" stopOpacity={0.4} />
            <stop offset="1" stopColor="#2fb6d1" stopOpacity={0} />
          </radialGradient>
        </defs>
        <rect x={MUNDO.x} y={MUNDO.y} width={MUNDO.w} height={MUNDO.h} fill="url(#espaco-fundo)" />
        <ellipse cx={850} cy={420} rx={760 * respira} ry={460 * respira} fill="url(#espaco-neb1)" />
        <ellipse cx={120} cy={1150} rx={620 / respira} ry={520 / respira} fill="url(#espaco-neb2)" />
        <Estrelas3 t={t} n={140} semente={1} r={1.8} brilho={0.7} />
      </Camada>
      <Camada pose={pose} fator={0.2}>
        <Estrelas3 t={t} n={70} semente={2} r={2.8} brilho={0.85} />
        {u < 1 ? (
          <line x1={cadX + u * 420} y1={cadY + u * 220} x2={cadX + u * 420 - 160} y2={cadY + u * 220 - 84} stroke="#ffffff" strokeWidth={5} strokeLinecap="round" opacity={Math.sin(u * Math.PI)} />
        ) : null}
      </Camada>
      {/* planeta com anéis */}
      <Camada pose={pose} fator={0.4}>
        <defs>
          <radialGradient id="espaco-planeta" cx="0.35" cy="0.35" r="0.75">
            <stop offset="0" stopColor="#ffffff" stopOpacity={0.35} />
            <stop offset="0.35" stopColor={corPlaneta} stopOpacity={0} />
            <stop offset="1" stopColor="#000000" stopOpacity={0.6} />
          </radialGradient>
          <clipPath id="espaco-recorte">
            <circle cx={0} cy={0} r={380} />
          </clipPath>
        </defs>
        <g transform="translate(180 1500) rotate(-18)">
          <ellipse cx={0} cy={0} rx={700} ry={130} fill="none" stroke="#e9c9a0" strokeOpacity={0.55} strokeWidth={46} />
          <circle cx={0} cy={0} r={380} fill={corPlaneta} />
          <g clipPath="url(#espaco-recorte)">
            {Array.from({ length: 7 }, (_, i) => {
              const desliza = ((t * 18 + i * 140) % 1000) - 500;
              return <ellipse key={i} cx={desliza} cy={-300 + i * 95} rx={620} ry={22 + (i % 3) * 10} fill="#000" opacity={0.08 + (i % 2) * 0.06} />;
            })}
          </g>
          <circle cx={0} cy={0} r={380} fill="url(#espaco-planeta)" />
          {/* metade da frente do anel passa na frente do planeta */}
          <path d="M -700 0 A 700 130 0 0 0 700 0" fill="none" stroke="#f3dcb8" strokeOpacity={0.8} strokeWidth={46} />
        </g>
      </Camada>
      {/* lua e satélite */}
      <Camada pose={pose} fator={0.65}>
        <g transform="translate(860 560)">
          <circle r={110} fill="#cfcad9" />
          <circle cx={-30} cy={-20} r={22} fill="#b3adc2" />
          <circle cx={40} cy={30} r={16} fill="#b3adc2" />
          <circle cx={10} cy={-60} r={10} fill="#b3adc2" />
          <circle r={110} fill="#000" opacity={0.25} transform="translate(30 0)" />
        </g>
        <g transform={`translate(${MUNDO.x + ((t * 60) % (MUNDO.w + 400)) - 200} ${820 + Math.sin(t * 0.5) * 30}) rotate(${t * 20})`}>
          <rect x={-60} y={-14} width={50} height={28} fill="#3b6fd6" />
          <rect x={10} y={-14} width={50} height={28} fill="#3b6fd6" />
          <rect x={-14} y={-22} width={28} height={44} rx={4} fill="#d9d9e6" />
          <circle cx={0} cy={-34} r={5} fill="#ff4f4f" opacity={Math.sin(t * 6) > 0 ? 1 : 0.2} />
        </g>
      </Camada>
      <Camada pose={pose} fator={0.9}>
        <Estrelas3 t={t} n={30} semente={3} r={4} brilho={1} />
      </Camada>
      {/* asteroides girando em primeiro plano */}
      {d.asteroides !== false ? (
        <Camada pose={pose} fator={1.3}>
          {Array.from({ length: 8 }, (_, i) => {
            const x = MUNDO.x + 100 + ((aleatorio(i + 900) * MUNDO.w + t * (14 + i * 6)) % MUNDO.w);
            const y = 200 + aleatorio(i + 901) * 1600;
            const r = 30 + aleatorio(i + 902) * 50;
            const pontos = Array.from({ length: 9 }, (_, k2) => {
              const a = (k2 / 9) * Math.PI * 2;
              const rr = r * (0.75 + aleatorio(i * 10 + k2) * 0.4);
              return `${Math.cos(a) * rr},${Math.sin(a) * rr}`;
            }).join(' ');
            return (
              <g key={i} transform={`translate(${x} ${y}) rotate(${t * (20 + i * 9)})`}>
                <polygon points={pontos} fill="#6b5d6e" />
                <circle cx={-r * 0.2} cy={-r * 0.15} r={r * 0.2} fill="#544855" />
                <polygon points={pontos} fill="#000" opacity={0.3} transform={`translate(${r * 0.18} ${r * 0.12}) scale(0.85)`} />
              </g>
            );
          })}
        </Camada>
      ) : null}
    </>
  );
};
