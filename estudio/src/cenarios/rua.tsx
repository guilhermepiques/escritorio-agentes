// Rua de cidade vista da calçada do outro lado: horizonte de prédios ao longe, fachadas com lojas
// e toldos, calçada com postes e gente andando, avenida com carros nos dois sentidos e o meio-fio
// em primeiro plano. À noite as janelas e vitrines acendem e os faróis ligam.
import React from 'react';
import { MUNDO } from '../camera2d';
import { aleatorio } from '../util';
import { fonte } from '../estilos/fontes';
import { Camada, Ceu, Estrelas, Nuvens, PALETAS, Sol, type PropsCenario } from './comum';
import { Figurantes, type ConfigFigurantes } from './figurantes';

const BASE_PREDIOS = 1120; // pé das fachadas
const FIM_CALCADA = 1270;
const FIM_RUA = 1880; // faixa da frente: os carros passam rente ao pé da tela

const FACHADAS_DIA = ['#d9826b', '#e8c39e', '#9fb8c9', '#c7a3c9', '#e3d4a4', '#a6c9a0', '#cf9f86'];
const FACHADAS_NOITE = ['#4d3349', '#3d3a55', '#2d3c52', '#45365a', '#3e3a4a', '#2f4148', '#4a3a45'];
const TOLDOS = ['#e0533d', '#2f8f9d', '#f2b632', '#5a7fd6', '#3aa36b'];
const CARROS = ['#e0533d', '#f2b632', '#2f8f9d', '#ffffff', '#5a7fd6', '#30343f', '#3aa36b'];

type Dados = { carros?: boolean; figurantes?: false | number | ConfigFigurantes; letreiros?: string[] };

const Carro: React.FC<{ cor: string; t: number; noite: boolean; dir: number }> = ({ cor, t, noite, dir }) => {
  const giro = (t * 720 * dir) % 360;
  const roda = (x: number) => (
    <g transform={`translate(${x} 0)`}>
      <circle r={34} fill="#1d1d24" />
      <circle r={16} fill="#9aa0aa" />
      <g transform={`rotate(${giro})`}>
        <rect x={-3} y={-16} width={6} height={32} fill="#5d626b" />
        <rect x={-16} y={-3} width={32} height={6} fill="#5d626b" />
      </g>
    </g>
  );
  return (
    <g>
      <ellipse cx={0} cy={36} rx={170} ry={12} fill="#000" opacity={0.3} />
      <path d="M -165 10 L -160 -40 Q -150 -62 -110 -66 L -70 -118 Q -60 -128 -40 -128 L 60 -128 Q 82 -128 96 -112 L 130 -66 Q 160 -62 166 -40 L 168 10 Z" fill={cor} />
      <path d="M -58 -110 L -20 -110 L -20 -70 L -92 -70 Z M -8 -110 L 58 -110 Q 72 -110 80 -100 L 104 -70 L -8 -70 Z" fill={noite ? '#2a3550' : '#bfe0f0'} opacity={0.9} />
      <rect x={-160} y={-22} width={328} height={10} fill="#000" opacity={0.12} />
      {/* farol (frente = direita) e lanterna */}
      <rect x={150} y={-46} width={18} height={14} rx={4} fill={noite ? '#fff6c8' : '#f4f4f4'} />
      <rect x={-168} y={-46} width={12} height={14} rx={3} fill="#c62828" />
      {noite ? <path d="M 168 -40 L 420 -90 L 420 20 Z" fill="#fff6c8" opacity={0.18} /> : null}
      {roda(-100)}
      {roda(100)}
    </g>
  );
};

export const Rua: React.FC<PropsCenario> = ({ dados, t, pose, hora }) => {
  const d = dados as Dados;
  const p = PALETAS[hora];
  const noite = hora === 'noite';
  const tarde = hora === 'por-do-sol';
  const baseY = MUNDO.y + MUNDO.h;
  const f = fonte('Righteous');
  const letreiros = d.letreiros ?? ['CAFÉ', 'LOJA', 'PADARIA', 'HOTEL', 'BAR', 'FARMÁCIA', 'LIVROS'];

  // horizonte: torres altas ao longe
  const torres = Array.from({ length: 16 }, (_, i) => {
    const w = 90 + aleatorio(i + 40) * 120;
    const h = 380 + aleatorio(i + 60) * 520;
    const x = MUNDO.x + i * (MUNDO.w / 15) - 40;
    return (
      <g key={i}>
        <rect x={x} y={BASE_PREDIOS - 120 - h} width={w} height={h + 120} fill={p.longe} />
        {noite
          ? Array.from({ length: 10 }, (_, k) => (
              <rect key={k} x={x + 12 + (k % 3) * (w / 3.4)} y={BASE_PREDIOS - 80 - h + Math.floor(k / 3) * 70 + 30} width={14} height={20} fill="#ffd98a" opacity={aleatorio(i * 31 + k) > 0.5 ? 0.7 : 0.1} />
            ))
          : null}
      </g>
    );
  });

  // fachadas: largura variada, andares com janelas, loja embaixo com toldo e letreiro
  const fachadas: React.ReactNode[] = [];
  let x = MUNDO.x - 40;
  for (let i = 0; x < MUNDO.x + MUNDO.w; i++) {
    const w = 280 + aleatorio(i + 1) * 180;
    const andares = 4 + Math.floor(aleatorio(i + 2) * 4);
    const topo = BASE_PREDIOS - 170 - andares * 120;
    const cor = (noite ? FACHADAS_NOITE : FACHADAS_DIA)[i % 7];
    const toldo = TOLDOS[i % TOLDOS.length];
    const janelas: React.ReactNode[] = [];
    const cols = Math.max(2, Math.floor(w / 110));
    for (let a = 0; a < andares; a++) {
      for (let c = 0; c < cols; c++) {
        const jx = x + 26 + c * ((w - 52) / cols) + 10;
        const jy = topo + 40 + a * 120;
        const acesa = (noite || tarde) && aleatorio(i * 500 + a * 17 + c) > (noite ? 0.4 : 0.75);
        janelas.push(
          <g key={`${a}-${c}`}>
            <rect x={jx} y={jy} width={(w - 52) / cols - 20} height={74} rx={4} fill={acesa ? '#ffd98a' : noite ? '#1b1a30' : '#8fc1db'} opacity={acesa ? 0.7 + 0.3 * Math.sin(t * 0.6 + a + c * 2) : 0.85} />
            <rect x={jx - 4} y={jy + 74} width={(w - 52) / cols - 12} height={8} fill="#000" opacity={0.15} />
          </g>,
        );
      }
    }
    fachadas.push(
      <g key={i}>
        <rect x={x} y={topo} width={w + 2} height={BASE_PREDIOS - topo + 260} fill={cor} />
        <rect x={x} y={topo - 18} width={w + 2} height={22} fill="#000" opacity={0.18} />
        <rect x={x + w - 20} y={topo} width={20} height={BASE_PREDIOS - topo} fill="#000" opacity={0.1} />
        {janelas}
        {/* loja */}
        <rect x={x + 20} y={BASE_PREDIOS - 150} width={w - 40} height={150} fill={noite ? '#ffcf7a' : '#3a4a5a'} opacity={noite ? 0.75 : 0.85} />
        <rect x={x + w / 2 - 34} y={BASE_PREDIOS - 130} width={68} height={130} fill={noite ? '#c98a3a' : '#22303c'} />
        {Array.from({ length: Math.floor((w - 20) / 40) }, (_, k) => (
          <path key={k} d={`M ${x + 10 + k * 40} ${BASE_PREDIOS - 210} L ${x + 50 + k * 40} ${BASE_PREDIOS - 210} L ${x + 56 + k * 40} ${BASE_PREDIOS - 160} L ${x + 4 + k * 40} ${BASE_PREDIOS - 160} Z`} fill={k % 2 ? '#ffffff' : toldo} opacity={noite ? 0.7 : 1} />
        ))}
        <rect x={x + w / 2 - 90} y={BASE_PREDIOS - 270} width={180} height={50} rx={10} fill={noite ? '#1a1630' : '#ffffff'} />
        <text x={x + w / 2} y={BASE_PREDIOS - 233} textAnchor="middle" fontSize={32} fill={noite ? toldo : '#2b2b35'} style={{ ...f, filter: noite ? `drop-shadow(0 0 8px ${toldo})` : undefined }}>
          {letreiros[i % letreiros.length]}
        </text>
      </g>,
    );
    x += w;
  }

  // carros: faixa de trás vai para a direita, a da frente para a esquerda
  const carros = d.carros === false
    ? null
    : [0, 1, 2, 3, 4, 5].map((i) => {
        const tras = i < 3;
        const dir = tras ? 1 : -1;
        const vel = (tras ? 260 : 340) + aleatorio(i + 90) * 80;
        const faixa = MUNDO.w + 900;
        const x0 = (aleatorio(i + 91) * faixa + (i % 3) * (faixa / 3)) % faixa;
        const cx = MUNDO.x - 450 + ((((x0 + dir * t * vel) % faixa) + faixa) % faixa);
        const e = tras ? 0.85 : 1.2;
        return { i, tras, dir, cx, e };
      });

  const fig = d.figurantes === false ? null : typeof d.figurantes === 'number' ? { n: d.figurantes } : d.figurantes ?? {};

  return (
    <>
      <Camada pose={pose} fator={0.1}>
        <Ceu id="rua-ceu" cores={p.ceu} horizonte={BASE_PREDIOS} />
        {noite ? <Estrelas t={t} yMax={500} n={40} /> : null}
        <Sol id="rua-sol" x={760} y={tarde ? 560 : 220} r={noite ? 55 : 100} p={p} t={t} hora={hora} />
        <Nuvens p={p} t={t} yMin={60} yMax={420} n={5} semente={11} opacidade={noite ? 0.35 : 0.8} />
      </Camada>
      <Camada pose={pose} fator={0.3}>{torres}</Camada>
      <Camada pose={pose} fator={0.65}>{fachadas}</Camada>
      {/* calçada, postes e gente */}
      <Camada pose={pose} fator={0.85}>
        <rect x={MUNDO.x} y={BASE_PREDIOS} width={MUNDO.w} height={FIM_CALCADA - BASE_PREDIOS + 340} fill={noite ? '#4a4762' : '#c9c2b6'} />
        {Array.from({ length: 30 }, (_, i) => (
          <line key={i} x1={MUNDO.x + i * 70} y1={BASE_PREDIOS} x2={MUNDO.x + i * 70 - 30} y2={FIM_CALCADA + 40} stroke="#000" strokeOpacity={0.08} strokeWidth={3} />
        ))}
        {[-140, 420, 980, 1340].map((px, i) => (
          <g key={i}>
            <rect x={px - 7} y={BASE_PREDIOS - 520} width={14} height={600} fill={noite ? '#2a2840' : '#4b4f5a'} />
            <path d={`M ${px} ${BASE_PREDIOS - 520} q 0 -40 60 -40 l 30 0`} stroke={noite ? '#2a2840' : '#4b4f5a'} strokeWidth={12} fill="none" />
            <rect x={px + 70} y={BASE_PREDIOS - 566} width={50} height={20} rx={8} fill={noite || tarde ? '#fff1b8' : '#e6e6e6'} />
            {noite || tarde ? <path d={`M ${px + 70} ${BASE_PREDIOS - 546} L ${px + 10} ${BASE_PREDIOS + 80} L ${px + 190} ${BASE_PREDIOS + 80} L ${px + 120} ${BASE_PREDIOS - 546} Z`} fill="#fff1b8" opacity={noite ? 0.14 : 0.07} /> : null}
          </g>
        ))}
        {fig ? <Figurantes config={fig} yPadrao={FIM_CALCADA + 20} t={t} hora={hora} semente={5} /> : null}
      </Camada>
      {/* avenida */}
      <Camada pose={pose} fator={1}>
        <rect x={MUNDO.x} y={FIM_CALCADA + 40} width={MUNDO.w} height={baseY - FIM_CALCADA} fill={noite ? '#26243a' : '#4a4a55'} />
        <rect x={MUNDO.x} y={FIM_CALCADA + 40} width={MUNDO.w} height={18} fill="#000" opacity={0.25} />
        {Array.from({ length: 16 }, (_, i) => (
          <rect key={i} x={MUNDO.x + i * 130} y={(FIM_CALCADA + FIM_RUA) / 2 + 10} width={80} height={14} fill="#f2e6b0" opacity={0.85} />
        ))}
        {carros?.filter((c) => c.tras).map((c) => (
          <g key={c.i} transform={`translate(${c.cx} ${FIM_CALCADA + 250}) scale(${c.e * c.dir} ${c.e})`}>
            <Carro cor={CARROS[(c.i * 3) % CARROS.length]} t={t} noite={noite} dir={1} />
          </g>
        ))}
        {carros?.filter((c) => !c.tras).map((c) => (
          <g key={c.i} transform={`translate(${c.cx} ${FIM_RUA - 40}) scale(${c.e * c.dir} ${c.e})`}>
            <Carro cor={CARROS[(c.i * 3) % CARROS.length]} t={t} noite={noite} dir={1} />
          </g>
        ))}
      </Camada>
      {/* meio-fio em primeiro plano */}
      <Camada pose={pose} fator={1.25}>
        <rect x={MUNDO.x} y={FIM_RUA + 60} width={MUNDO.w} height={34} fill={noite ? '#5a5776' : '#d7d2c8'} />
        <rect x={MUNDO.x} y={FIM_RUA + 94} width={MUNDO.w} height={baseY - FIM_RUA} fill={noite ? '#3a3852' : '#b9b2a6'} />
        <g transform={`translate(${MUNDO.x + 230} ${FIM_RUA + 80})`}>
          <rect x={-26} y={-120} width={52} height={120} rx={12} fill="#d6332b" />
          <rect x={-36} y={-84} width={72} height={20} rx={8} fill="#b02822" />
          <circle cx={0} cy={-124} r={24} fill="#d6332b" />
        </g>
      </Camada>
    </>
  );
};
