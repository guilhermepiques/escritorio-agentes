// Quarto visto de dentro: parede com janela (o céu da hora lá fora, com nuvens ou estrelas),
// cortinas que balançam, prateleira com livros, quadros, relógio com ponteiro andando, cama,
// escrivaninha com abajur e tela acesa, tapete e uma planta em primeiro plano.
// De dia entra um facho de luz pela janela com poeira; à noite o abajur esquenta o quarto.
import React from 'react';
import { MUNDO } from '../camera2d';
import { aleatorio } from '../util';
import { Camada, Ceu, Estrelas, Nuvens, PALETAS, Sol, type PropsCenario } from './comum';

const RODAPE = 1330; // onde a parede encontra o chão
const JANELA = { x: 90, y: 240, w: 460, h: 560 };

type Dados = { parede?: string; cama?: string; tela?: boolean };

export const Quarto: React.FC<PropsCenario> = ({ dados, t, pose, hora }) => {
  const d = dados as Dados;
  const p = PALETAS[hora];
  const noite = hora === 'noite';
  const tarde = hora === 'por-do-sol';
  const baseY = MUNDO.y + MUNDO.h;
  const parede = d.parede ?? (noite ? '#3b3557' : tarde ? '#e7b9a0' : '#e9e1d2');
  const sombraParede = noite ? '#2c2744' : '#000';
  const corCama = d.cama ?? '#4f7fd6';
  const madeira = noite ? '#5a4030' : '#b88356';
  const vento = Math.sin(t * 0.9) * 10 + Math.sin(t * 2.1) * 4;
  // relógio: segundos de verdade a partir do tempo do vídeo
  const seg = (t * 6) % 360;
  const min = (t * 0.1 + 140) % 360;
  const { x: jx, y: jy, w: jw, h: jh } = JANELA;

  const livros = Array.from({ length: 11 }, (_, i) => {
    const w = 26 + aleatorio(i + 3) * 18;
    const h = 90 + aleatorio(i + 4) * 50;
    return { w, h, cor: ['#e0533d', '#2f8f9d', '#f2b632', '#5a7fd6', '#8c4fd1', '#3aa36b'][i % 6], inclina: i === 7 ? -14 : 0 };
  });
  let lx = 640;

  return (
    <>
      {/* lá fora (visto pela janela): anda bem pouco */}
      <Camada pose={pose} fator={0.15}>
        <Ceu id="quarto-ceu" cores={p.ceu} horizonte={jy + jh + 200} />
        {noite ? <Estrelas t={t} yMax={jy + jh} n={50} /> : null}
        <Sol id="quarto-sol" x={jx + jw * 0.65} y={tarde ? jy + jh * 0.7 : jy + 160} r={noite ? 45 : 70} p={p} t={t} hora={hora} />
        <Nuvens p={p} t={t * 2} yMin={jy + 40} yMax={jy + jh * 0.6} n={6} semente={21} opacidade={noite ? 0.35 : 0.85} />
        <path d={`M ${MUNDO.x} ${jy + jh - 60} Q ${jx + 120} ${jy + jh - 150} ${jx + 260} ${jy + jh - 90} T ${MUNDO.x + MUNDO.w} ${jy + jh - 80} L ${MUNDO.x + MUNDO.w} ${baseY} L ${MUNDO.x} ${baseY} Z`} fill={p.longe} />
      </Camada>
      {/* parede (com o buraco da janela), quadros, prateleira e relógio */}
      <Camada pose={pose} fator={0.55}>
        <path
          fillRule="evenodd"
          d={`M ${MUNDO.x} ${MUNDO.y} H ${MUNDO.x + MUNDO.w} V ${baseY} H ${MUNDO.x} Z M ${jx} ${jy} V ${jy + jh} H ${jx + jw} V ${jy} Z`}
          fill={parede}
        />
        {/* listras discretas do papel de parede */}
        {Array.from({ length: 26 }, (_, i) => {
          const sx = MUNDO.x + i * 70;
          if (sx > jx - 20 && sx < jx + jw + 20) return null;
          return <rect key={i} x={sx} y={MUNDO.y} width={24} height={RODAPE - MUNDO.y} fill={sombraParede} opacity={0.035} />;
        })}
        {/* moldura e cruz da janela */}
        <rect x={jx - 22} y={jy - 22} width={jw + 44} height={jh + 44} fill="none" stroke="#f7f3ea" strokeWidth={26} />
        <rect x={jx + jw / 2 - 8} y={jy} width={16} height={jh} fill="#f7f3ea" />
        <rect x={jx} y={jy + jh * 0.45} width={jw} height={16} fill="#f7f3ea" />
        <rect x={jx - 50} y={jy + jh + 18} width={jw + 100} height={26} rx={6} fill="#f7f3ea" />
        {/* cortinas que balançam */}
        {[-1, 1].map((lado) => {
          const bx = lado < 0 ? jx - 70 : jx + jw + 70;
          const onda = vento * (lado < 0 ? 1 : -0.8);
          return (
            <path
              key={lado}
              d={`M ${bx - 60} ${jy - 60} L ${bx + 60} ${jy - 60} Q ${bx + 60 + onda} ${jy + jh * 0.5} ${bx + 70 + onda * 1.6} ${jy + jh + 120} L ${bx - 70 + onda * 1.6} ${jy + jh + 120} Q ${bx - 60 + onda} ${jy + jh * 0.5} ${bx - 60} ${jy - 60} Z`}
              fill={noite ? '#7b4f8e' : '#e46c58'}
              opacity={0.95}
            />
          );
        })}
        <rect x={jx - 160} y={jy - 78} width={jw + 320} height={16} rx={8} fill="#6b5a4a" />
        {/* quadros */}
        <g transform="translate(700 260)">
          <rect x={0} y={0} width={190} height={240} fill="#f7f3ea" stroke="#3a3040" strokeWidth={10} />
          <circle cx={95} cy={100} r={50} fill="#f2b632" />
          <path d="M 10 230 L 80 140 L 130 200 L 160 160 L 180 230 Z" fill="#2f8f9d" />
        </g>
        <g transform="translate(930 330)">
          <rect x={0} y={0} width={150} height={150} fill="#f7f3ea" stroke="#3a3040" strokeWidth={10} />
          <rect x={30} y={30} width={40} height={90} fill="#e0533d" />
          <rect x={80} y={60} width={40} height={60} fill="#5a7fd6" />
        </g>
        {/* relógio */}
        <g transform="translate(1250 300)">
          <circle r={86} fill="#f7f3ea" stroke="#3a3040" strokeWidth={10} />
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x={-3} y={-74} width={6} height={14} fill="#3a3040" transform={`rotate(${i * 30})`} />
          ))}
          <rect x={-5} y={-50} width={10} height={54} rx={5} fill="#3a3040" transform={`rotate(${min})`} />
          <rect x={-2} y={-66} width={4} height={74} fill="#e0533d" transform={`rotate(${seg})`} />
          <circle r={8} fill="#3a3040" />
        </g>
        {/* prateleira com livros */}
        <rect x={620} y={700} width={560} height={22} rx={4} fill={madeira} />
        {livros.map((l, i) => {
          const el = (
            <rect key={i} x={lx} y={700 - l.h} width={l.w} height={l.h} rx={3} fill={l.cor} transform={l.inclina ? `rotate(${l.inclina} ${lx + l.w} 700)` : undefined} />
          );
          lx += l.w + 4;
          return el;
        })}
        <rect x={MUNDO.x} y={RODAPE - 40} width={MUNDO.w} height={40} fill="#f7f3ea" opacity={0.9} />
      </Camada>
      {/* chão, tapete, cama e escrivaninha */}
      <Camada pose={pose} fator={0.9}>
        <rect x={MUNDO.x} y={RODAPE} width={MUNDO.w} height={baseY - RODAPE} fill={madeira} />
        {Array.from({ length: 22 }, (_, i) => (
          <line key={i} x1={MUNDO.x + i * 90 - 200} y1={RODAPE} x2={MUNDO.x + i * 150 - 600} y2={baseY} stroke="#000" strokeOpacity={0.12} strokeWidth={4} />
        ))}
        {/* facho de luz da janela (dia/tarde) com poeira */}
        {!noite ? (
          <g>
            <path d={`M ${jx} ${jy} L ${jx + jw} ${jy} L ${jx + jw + 520} ${RODAPE + 420} L ${jx + 260} ${RODAPE + 420} Z`} fill={tarde ? '#ffc98a' : '#fff8d6'} opacity={0.16} />
            {Array.from({ length: 26 }, (_, i) => {
              const px = jx + 80 + aleatorio(i + 70) * (jw + 300) + Math.sin(t * 0.5 + i) * 30;
              const py = jy + 100 + ((aleatorio(i + 71) * 1100 + t * (8 + aleatorio(i + 72) * 10)) % 1100);
              return <circle key={i} cx={px} cy={py} r={2 + aleatorio(i + 73) * 3} fill="#fffbe6" opacity={0.35 + 0.35 * Math.sin(t * 1.5 + i)} />;
            })}
          </g>
        ) : null}
        <ellipse cx={560} cy={RODAPE + 330} rx={520} ry={120} fill={noite ? '#6a3f6e' : '#e8a24a'} />
        <ellipse cx={560} cy={RODAPE + 330} rx={440} ry={90} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={10} strokeDasharray="30 20" />
        {/* cama (direita) */}
        <g transform={`translate(${MUNDO.x + MUNDO.w - 640} ${RODAPE - 260})`}>
          <rect x={0} y={0} width={60} height={420} rx={10} fill={madeira} />
          <rect x={40} y={190} width={640} height={150} rx={20} fill="#f7f3ea" />
          <rect x={90} y={150} width={180} height={70} rx={30} fill="#ffffff" />
          <path d={`M 230 200 Q 420 ${170 + Math.sin(t * 0.8) * 4} 680 200 L 680 330 L 230 330 Z`} fill={corCama} />
          <rect x={230} y={300} width={450} height={30} fill="#000" opacity={0.12} />
        </g>
        {/* escrivaninha com abajur e tela (esquerda) */}
        <g transform={`translate(${MUNDO.x + 40} ${RODAPE - 120})`}>
          <rect x={0} y={0} width={460} height={26} rx={6} fill={madeira} />
          <rect x={20} y={26} width={22} height={260} fill={madeira} />
          <rect x={420} y={26} width={22} height={260} fill={madeira} />
          <rect x={220} y={-190} width={210} height={140} rx={10} fill="#202330" />
          {d.tela !== false ? <rect x={232} y={-178} width={186} height={116} rx={6} fill={noite ? '#5ad1ff' : '#8fd0f0'} opacity={0.75 + 0.15 * Math.sin(t * 3)} /> : null}
          <rect x={312} y={-50} width={30} height={50} fill="#202330" />
          <g transform="translate(110 0)">
            <rect x={-6} y={-150} width={12} height={150} fill="#3a3040" />
            <path d="M -60 -150 L 60 -150 L 36 -230 L -36 -230 Z" fill="#f2b632" />
            {noite ? <circle cx={0} cy={-120} r={220} fill="#ffd98a" opacity={0.13 + 0.02 * Math.sin(t * 2)} /> : null}
          </g>
        </g>
      </Camada>
      {/* planta em primeiro plano, balançando de leve */}
      <Camada pose={pose} fator={1.25}>
        <g transform={`translate(${MUNDO.x + 260} ${baseY - 520})`}>
          <path d="M -90 0 L 90 0 L 70 180 L -70 180 Z" fill="#c8553d" />
          {Array.from({ length: 8 }, (_, i) => {
            const a = -150 + i * 17 + Math.sin(t * 1.2 + i) * 4;
            return <ellipse key={i} cx={0} cy={-120} rx={34} ry={140} fill={i % 2 ? '#2f9a55' : '#1f6e3d'} transform={`rotate(${a + 90} 0 0) translate(0 -20)`} />;
          })}
        </g>
      </Camada>
    </>
  );
};
