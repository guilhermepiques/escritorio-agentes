import React from 'react';
import { Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { fonte } from '../estilos/fontes';
import { suave } from './fases';

// Prisma: um raio de luz branca entra num prisma de vidro e sai aberto nas cores.
// O azul/violeta desvia mais que o vermelho (como na física). `destacar` acende uma cor.
type Dados = {
  largura?: number; // px (padrão 860; altura 0,6 x)
  luzEm?: number; // o raio branco atravessa até o prisma (padrão: já está lá)
  abreEm?: number; // as cores se abrem do outro lado (padrão: logo depois da luz)
  destacar?: 'vermelho' | 'laranja' | 'amarelo' | 'verde' | 'azul' | 'anil' | 'violeta';
  destacarEm?: number; // a cor destacada engrossa e as outras apagam
  rotulo?: string; // escrito ao lado da cor destacada (ex.: "espalha mais")
  fundo?: boolean; // painel escuro atrás (padrão sim: o vidro e a luz branca precisam de contraste)
  som?: string;
};

const W = 860;
const H = 520;
const CORES: { nome: NonNullable<Dados['destacar']>; c: string }[] = [
  { nome: 'vermelho', c: '#FF3B30' },
  { nome: 'laranja', c: '#FF9500' },
  { nome: 'amarelo', c: '#FFD60A' },
  { nome: 'verde', c: '#34C759' },
  { nome: 'azul', c: '#0A84FF' },
  { nome: 'anil', c: '#5E5CE6' },
  { nome: 'violeta', c: '#BF5AF2' },
];

// prisma (triângulo com ponta para cima)
const P = { topo: { x: 430, y: 110 }, esq: { x: 290, y: 400 }, dir: { x: 570, y: 400 } };
const ENTRA = { x: 362, y: 255 }; // ponto na face esquerda
const SAI = { x: 500, y: 262 }; // ponto na face direita

export const Prisma: React.FC<PropsPeca<Dados>> = ({ dados, estilo, volumeEfeitos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const larg = dados.largura ?? 860;
  const luzEm = dados.luzEm;
  const luz = luzEm === undefined ? 1 : suave((t - luzEm) / 0.5);
  const abreEm = dados.abreEm ?? (luzEm !== undefined ? luzEm + 0.5 : undefined);
  const abre = abreEm === undefined ? 1 : suave((t - abreEm) / 0.6);
  const dest = dados.destacar && (dados.destacarEm === undefined ? 1 : suave((t - dados.destacarEm) / 0.4));
  const f = fonte(estilo.fonteApoio);
  const id = 'pr';

  const inicio = { x: -20, y: 300 };
  const pontaLuz = { x: inicio.x + (ENTRA.x - inicio.x) * luz, y: inicio.y + (ENTRA.y - inicio.y) * luz };
  const som = dados.som !== 'nenhum';

  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <svg width={larg} height={(larg * H) / W} viewBox={`0 0 ${W} ${H}`} style={{ overflow: 'hidden', borderRadius: 26 }}>
        {dados.fundo !== false && <rect x={0} y={0} width={W} height={H} fill="#0E1630" />}
        <defs>
          <linearGradient id={`${id}-vidro`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity={0.55} />
            <stop offset="0.5" stopColor="#CFE8FF" stopOpacity={0.25} />
            <stop offset="1" stopColor="#ffffff" stopOpacity={0.45} />
          </linearGradient>
        </defs>

        {/* raio branco */}
        <line x1={inicio.x} y1={inicio.y} x2={pontaLuz.x} y2={pontaLuz.y} stroke="#fff" strokeOpacity={0.35} strokeWidth={30} strokeLinecap="round" />
        <line x1={inicio.x} y1={inicio.y} x2={pontaLuz.x} y2={pontaLuz.y} stroke="#fff" strokeWidth={12} strokeLinecap="round" />
        {luz > 0.98 && <line x1={ENTRA.x} y1={ENTRA.y} x2={SAI.x} y2={SAI.y} stroke="#fff" strokeOpacity={0.8} strokeWidth={10} />}

        {/* leque de cores: o vermelho desvia menos, o violeta mais */}
        {CORES.map((cor, i) => {
          const desvio = 0.16 + i * 0.075; // radianos para baixo
          const comp = 300 * abre;
          const x2 = SAI.x + Math.cos(desvio) * comp;
          const y2 = SAI.y + Math.sin(desvio) * comp;
          const ehDest = dados.destacar === cor.nome;
          const op = dest ? (ehDest ? 1 : 1 - 0.7 * dest) : 1;
          const grosso = 12 + (ehDest && dest ? 10 * dest : 0);
          return (
            <g key={cor.nome} opacity={abre > 0.01 ? op : 0}>
              <line x1={SAI.x} y1={SAI.y} x2={x2} y2={y2} stroke={cor.c} strokeOpacity={0.35} strokeWidth={grosso * 2.2} strokeLinecap="round" />
              <line x1={SAI.x} y1={SAI.y} x2={x2} y2={y2} stroke={cor.c} strokeWidth={grosso} strokeLinecap="round" />
              {ehDest && dest && dados.rotulo && (
                <g opacity={dest}>
                  <rect x={Math.min(x2, W - 190) - 160} y={y2 + 22} width={320} height={62} rx={31} fill={cor.c} />
                  <text x={Math.min(x2, W - 190)} y={y2 + 53} textAnchor="middle" dominantBaseline="central" fontSize={36} fontWeight={900} fill="#fff" style={f}>
                    {dados.rotulo}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* prisma por cima */}
        <polygon points={`${P.topo.x},${P.topo.y} ${P.dir.x},${P.dir.y} ${P.esq.x},${P.esq.y}`} fill={`url(#${id}-vidro)`} stroke="#fff" strokeWidth={6} strokeLinejoin="round" />
        <polyline points={`${P.topo.x - 18},${P.topo.y + 50} ${P.esq.x + 40},${P.esq.y - 30}`} stroke="#fff" strokeOpacity={0.7} strokeWidth={5} strokeLinecap="round" fill="none" />
      </svg>
      {som && luzEm !== undefined && (
        <Sequence from={Math.round(luzEm * fps)} layout="none">
          <Audio src={staticFile('sons/whoosh.wav')} volume={volumeEfeitos * 0.6} />
        </Sequence>
      )}
      {som && abreEm !== undefined && (
        <Sequence from={Math.round(abreEm * fps)} layout="none">
          <Audio src={staticFile('sons/brilho.wav')} volume={volumeEfeitos} />
        </Sequence>
      )}
    </div>
  );
};
