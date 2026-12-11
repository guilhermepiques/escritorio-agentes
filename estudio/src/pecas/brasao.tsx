import React from 'react';
import { Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { fonte } from '../estilos/fontes';
import { suave } from './fases';
import { caminhoEstrela } from './brasil-desenho';

// Brasão da República: desenho NOSSO, simplificado (não é a arte oficial).
// Estrela de 20 pontas dourada atrás, espada em pé, estrela de 5 pontas verde e amarela,
// círculo azul com o Cruzeiro do Sul e o anel de 27 estrelas, ramo de café (esquerda) e
// de fumo (direita) e a faixa azul embaixo, com o texto que o roteiro mandar.
type Dados = {
  tamanho?: number; // largura em px (padrão 680; altura 0,97 x)
  /** texto da faixa: string (no meio) ou [esquerda, meio, direita].
   *  Oficial: ["15 DE NOVEMBRO", "REPÚBLICA FEDERATIVA DO BRASIL", "DE 1889"] */
  faixa?: string | string[];
  faixaAntes?: string | string[]; // o que a faixa mostra antes de faixaEm (padrão: vazia)
  faixaEm?: number; // o texto da faixa aparece
  montarEm?: number; // monta peça por peça (raios, espada, estrela, ramos, faixa) em ~1,3 s
  brilhoEm?: number; // um brilho passa pelo brasão
  som?: string;
};

const OURO = '#E8B923';
const OURO_ESCURO = '#A8780F';
const VERDE = '#009C3B';
const AMARELO = '#FFDF00';
const AZUL = '#002776';
const VERMELHO = '#C8102E';
const FOLHA = '#2E7D32';
const FOLHA_CLARA = '#5BAA3C';

const CX = 500;
const CY = 430;

const ehLista = (v: unknown): v is string[] => Array.isArray(v);
function partes(v: string | string[] | undefined): [string, string, string] {
  if (!v) return ['', '', ''];
  if (ehLista(v)) return [v[0] ?? '', v[1] ?? '', v[2] ?? ''];
  return ['', v, ''];
}

function ramo(lado: -1 | 1, t: number): React.ReactNode {
  // eixo do ramo: de baixo (perto da faixa) subindo pelo lado
  // ângulos com y para baixo: 90° = embaixo, 180° = esquerda, 0° = direita
  const de = lado === -1 ? 102 : 78;
  const ate = lado === -1 ? 212 : -32;
  const pts: { x: number; y: number; a: number }[] = [];
  for (let i = 0; i <= 12; i++) {
    const k = i / 12;
    const a = ((de + (ate - de) * k) * Math.PI) / 180;
    const r = 372 - 20 * k;
    pts.push({ x: CX + Math.cos(a) * r, y: CY + 20 + Math.sin(a) * r, a });
  }
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const cafe = lado === -1;
  const balanco = Math.sin(t * 1.6) * 1.2;
  return (
    <g transform={`rotate(${balanco * lado} ${CX} 820)`}>
      <path d={d} fill="none" stroke="#5D4037" strokeWidth={10} strokeLinecap="round" />
      {pts.slice(1).map((p, i) => {
        const fora = i % 2 === 0 ? 1 : -1;
        const nx = Math.cos(p.a) * fora;
        const ny = Math.sin(p.a) * fora;
        const ang = (Math.atan2(ny, nx) * 180) / Math.PI;
        const comp = cafe ? 40 : 54;
        const larg = cafe ? 15 : 24;
        const fx = p.x + nx * comp * 0.85;
        const fy = p.y + ny * comp * 0.85;
        return (
          <g key={i}>
            <ellipse cx={fx} cy={fy} rx={comp} ry={larg} fill={cafe ? FOLHA : FOLHA_CLARA} stroke="#1B5E20" strokeWidth={3} transform={`rotate(${ang} ${fx} ${fy})`} />
            <line x1={p.x} y1={p.y} x2={p.x + nx * comp * 1.6} y2={p.y + ny * comp * 1.6} stroke="#1B5E20" strokeWidth={2} opacity={0.6} />
            {cafe && i % 3 === 1 && (
              <g>
                <circle cx={p.x} cy={p.y} r={10} fill={VERMELHO} />
                <circle cx={p.x + 13} cy={p.y - 9} r={9} fill="#8E0E0E" />
                <circle cx={p.x - 12} cy={p.y - 8} r={8.5} fill={VERMELHO} />
              </g>
            )}
            {!cafe && i % 3 === 1 && <path d={caminhoEstrela(p.x, p.y, 15, 5, 0.55)} fill="#F4A6C1" stroke="#C2185B" strokeWidth={2} />}
          </g>
        );
      })}
    </g>
  );
}

export const Brasao: React.FC<PropsPeca<Dados>> = ({ dados, estilo, volumeEfeitos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const W = dados.tamanho ?? 680;
  const H = W * 0.97;
  const id = `br${Math.round(W)}`;

  const m = dados.montarEm;
  const etapa = (i: number) => (m === undefined ? 1 : suave((t - m - i * 0.25) / 0.3));
  const escalaEtapa = (i: number) => 0.6 + 0.4 * etapa(i);

  const revelado = dados.faixaEm === undefined ? 1 : suave((t - dados.faixaEm) / 0.35);
  const textoDepois = partes(dados.faixa);
  const textoAntes = partes(dados.faixaAntes);
  const pulo = dados.faixaEm !== undefined && t >= dados.faixaEm && t < dados.faixaEm + 0.4 ? Math.sin(((t - dados.faixaEm) / 0.4) * Math.PI) * 0.06 : 0;

  const brilho = dados.brilhoEm === undefined ? -1 : (t - dados.brilhoEm) / 0.9;
  const estrelasAnel = Array.from({ length: 27 }, (_, i) => {
    const a = (i / 27) * Math.PI * 2 - Math.PI / 2;
    return { x: CX + Math.cos(a) * 106, y: CY + Math.sin(a) * 106 };
  });
  const f = fonte(estilo.fonteApoio);
  const som = dados.som !== 'nenhum';

  // texto que encolhe para caber na largura (sem vazar da faixa)
  const textoFaixa = (txt: string, x: number, y: number, tam: number, rot: number, maxLarg: number) => {
    const largEstimada = txt.length * tam * 0.62;
    const ajusta = largEstimada > maxLarg;
    return (
      <text x={x} y={y} fontSize={tam} fontWeight={900} textAnchor="middle" dominantBaseline="central" fill="#FFF6D5" transform={`rotate(${rot} ${x} ${y})`} style={{ ...f, letterSpacing: 1 }} {...(ajusta ? { textLength: maxLarg, lengthAdjust: 'spacingAndGlyphs' } : {})}>
        {txt}
      </text>
    );
  };
  const camadaTexto = (lista: [string, string, string], op: number) => (
    <g opacity={op}>
      {lista[0] && textoFaixa(lista[0], 165, 905, 30, 0, 165)}
      {lista[1] && textoFaixa(lista[1], CX, 858, 44, 0, 590)}
      {lista[2] && textoFaixa(lista[2], 835, 905, 30, 0, 165)}
    </g>
  );

  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <svg width={W} height={H} viewBox="0 0 1000 970" style={{ overflow: 'visible' }}>
        <defs>
          <radialGradient id={`${id}-ouro`} cx="50%" cy="45%" r="55%">
            <stop offset="0" stopColor="#FFE58A" />
            <stop offset="0.6" stopColor={OURO} />
            <stop offset="1" stopColor={OURO_ESCURO} />
          </radialGradient>
          <linearGradient id={`${id}-brilho`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity={0} />
            <stop offset="0.5" stopColor="#fff" stopOpacity={0.55} />
            <stop offset="1" stopColor="#fff" stopOpacity={0} />
          </linearGradient>
          <clipPath id={`${id}-clip`}>
            <path d={caminhoEstrela(CX, CY, 400, 20, 0.78)} />
          </clipPath>
        </defs>

        {/* raios */}
        <g opacity={etapa(0)} transform={`translate(${CX} ${CY}) scale(${escalaEtapa(0)}) translate(${-CX} ${-CY})`}>
          <path d={caminhoEstrela(CX, CY, 400, 20, 0.78)} fill={`url(#${id}-ouro)`} stroke={OURO_ESCURO} strokeWidth={5} />
        </g>

        {/* espada */}
        <g opacity={etapa(1)} transform={`translate(0 ${(1 - etapa(1)) * 60})`}>
          <polygon points={`${CX},20 ${CX + 16},70 ${CX + 16},770 ${CX - 16},770 ${CX - 16},70`} fill="#D9DEE3" stroke="#7B8A97" strokeWidth={4} />
          <rect x={CX - 70} y={770} width={140} height={20} rx={8} fill={OURO} stroke={OURO_ESCURO} strokeWidth={4} />
          <rect x={CX - 13} y={790} width={26} height={55} rx={6} fill={AZUL} />
          <circle cx={CX} cy={854} r={16} fill={OURO} stroke={OURO_ESCURO} strokeWidth={4} />
        </g>

        {/* ramos: café (esquerda) e fumo (direita) */}
        <g opacity={etapa(3)}>
          {ramo(-1, t)}
          {ramo(1, t)}
        </g>

        {/* estrela grande */}
        <g opacity={etapa(2)} transform={`translate(${CX} ${CY}) scale(${escalaEtapa(2)}) translate(${-CX} ${-CY})`}>
          <path d={caminhoEstrela(CX, CY, 318, 5, 0.46)} fill={VERMELHO} />
          <path d={caminhoEstrela(CX, CY, 300, 5, 0.46)} fill={VERDE} stroke={AMARELO} strokeWidth={16} strokeLinejoin="round" />
          <path d={caminhoEstrela(CX, CY, 236, 5, 0.46)} fill="none" stroke={AMARELO} strokeWidth={8} strokeLinejoin="round" />
          <circle cx={CX} cy={CY} r={128} fill={AZUL} stroke={AMARELO} strokeWidth={14} />
          <circle cx={CX} cy={CY} r={92} fill="none" stroke={AMARELO} strokeWidth={4} />
          {estrelasAnel.map((e, i) => (
            <path key={i} d={caminhoEstrela(e.x, e.y, 8)} fill="#fff" />
          ))}
          {[
            [0, -46, 13],
            [0, 52, 15],
            [-40, 4, 12],
            [38, -4, 11],
            [18, 22, 7],
          ].map(([dx, dy, r], i) => (
            <path key={i} d={caminhoEstrela(CX + dx, CY + dy, r)} fill="#fff" />
          ))}
        </g>

        {/* faixa */}
        <g opacity={etapa(4)} transform={`translate(${CX} 862) scale(${1 + pulo}) translate(${-CX} -862)`}>
          <path d="M40 870 L262 862 L262 940 L40 948 L78 908 Z" fill="#001A52" stroke={AMARELO} strokeWidth={5} strokeLinejoin="round" />
          <path d="M960 870 L738 862 L738 940 L960 948 L922 908 Z" fill="#001A52" stroke={AMARELO} strokeWidth={5} strokeLinejoin="round" />
          <path d="M175 818 Q500 790 825 818 L842 892 Q500 862 158 892 Z" fill={AZUL} stroke={AMARELO} strokeWidth={6} strokeLinejoin="round" />
          {camadaTexto(textoAntes, 1 - revelado)}
          {camadaTexto(textoDepois, revelado)}
        </g>

        {brilho > -0.2 && brilho < 1.2 && (
          <g clipPath={`url(#${id}-clip)`}>
            <rect x={-300 + brilho * 1400} y={0} width={260} height={950} fill={`url(#${id}-brilho)`} transform="skewX(-18)" />
          </g>
        )}
      </svg>
      {som && dados.faixaEm !== undefined && (
        <Sequence from={Math.round(dados.faixaEm * fps)} layout="none">
          <Audio src={staticFile('sons/confirma.wav')} volume={volumeEfeitos} />
        </Sequence>
      )}
      {som && m !== undefined && (
        <Sequence from={Math.round(m * fps)} layout="none">
          <Audio src={staticFile('sons/whoosh.wav')} volume={volumeEfeitos * 0.6} />
        </Sequence>
      )}
      {som && dados.brilhoEm !== undefined && (
        <Sequence from={Math.round(dados.brilhoEm * fps)} layout="none">
          <Audio src={staticFile('sons/brilho.wav')} volume={volumeEfeitos} />
        </Sequence>
      )}
    </div>
  );
};
