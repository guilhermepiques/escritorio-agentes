// Figurantes: gente simples em 2D, SEM rosto (regra do dono: nada de mascote nem cara de canal).
// Cabeça lisa com cabelo, corpo, braços e pernas que andam. Servem para dar vida à rua, ao campo,
// à orla... Andam de um lado ao outro do mundo (e voltam pelo outro lado) ou ficam parados, mexendo pouco.
import React from 'react';
import { MUNDO } from '../camera2d';
import { aleatorio } from '../util';
import type { Hora } from './comum';

const PELES = ['#f2c9a5', '#e0a77e', '#c68456', '#9c6340', '#6e4329', '#f6d8bd'];
const CABELOS = ['#2b1d14', '#5a3a22', '#141014', '#a8662e', '#d9b36c', '#6b6b6b'];
const ROUPAS = ['#e0533d', '#2f8f9d', '#f2b632', '#5a7fd6', '#8c4fd1', '#3aa36b', '#f07fa8', '#ffffff', '#30343f'];
const CALCAS = ['#24324f', '#3b3b46', '#5a4636', '#1f5a73', '#6b6f7a', '#2a2a2a'];

/** Uma pessoa vista de lado (de frente para a direita), com o pé em (0, 0). Altura ~ 300 px na escala 1. */
export const Pessoa: React.FC<{ semente: number; t: number; andando: boolean; escala?: number }> = ({ semente, t, andando, escala = 1 }) => {
  const pele = PELES[Math.floor(aleatorio(semente + 1) * PELES.length)];
  const cabelo = CABELOS[Math.floor(aleatorio(semente + 2) * CABELOS.length)];
  const roupa = ROUPAS[Math.floor(aleatorio(semente + 3) * ROUPAS.length)];
  const calca = CALCAS[Math.floor(aleatorio(semente + 4) * CALCAS.length)];
  const alto = 0.88 + aleatorio(semente + 5) * 0.24;
  const largo = 0.9 + aleatorio(semente + 6) * 0.25;
  const saia = aleatorio(semente + 7) > 0.72;
  const coque = aleatorio(semente + 8) > 0.6;
  const fase = aleatorio(semente + 9) * 6;
  // passada: pernas e braços balançam em oposição; o corpo sobe e desce duas vezes por passo
  const passo = andando ? Math.sin(t * 7.5 + fase) : Math.sin(t * 1.4 + fase) * 0.08;
  const pulo = andando ? Math.abs(Math.cos(t * 7.5 + fase)) * 6 : Math.sin(t * 1.1 + fase) * 1.5;
  const perna = 128 * alto;
  const tronco = 112 * alto;
  const quadril = -perna;
  const ombro = quadril - tronco + 14;
  const cabeca = ombro - 44;
  const lw = 22 * largo;
  const membro = (ang: number, comp: number, larg: number, cor: string, x: number, y: number) => (
    <g transform={`translate(${x} ${y}) rotate(${ang})`}>
      <rect x={-larg / 2} y={0} width={larg} height={comp} rx={larg / 2} fill={cor} />
    </g>
  );
  return (
    <g transform={`scale(${escala})`}>
      <ellipse cx={0} cy={2} rx={46 * largo} ry={9} fill="#000" opacity={0.22} />
      <g transform={`translate(0 ${-pulo})`}>
        {/* perna e braço de trás (mais escuros) */}
        <g opacity={0.78}>
          {membro(-passo * 28, perna, lw, calca, -2, quadril)}
          {membro(passo * 32, tronco * 0.95, lw * 0.75, roupa, 0, ombro + 6)}
        </g>
        {/* corpo */}
        {saia ? (
          <path d={`M ${-30 * largo} ${ombro} L ${30 * largo} ${ombro} L ${44 * largo} ${quadril + 34} L ${-44 * largo} ${quadril + 34} Z`} fill={roupa} />
        ) : (
          <rect x={-30 * largo} y={ombro} width={60 * largo} height={tronco} rx={24 * largo} fill={roupa} />
        )}
        {/* perna e braço da frente */}
        {membro(passo * 28, perna, lw, saia ? pele : calca, 2, quadril)}
        {membro(-passo * 32, tronco * 0.95, lw * 0.75, roupa, 2, ombro + 6)}
        {/* mão da frente */}
        <g transform={`translate(2 ${ombro + 6}) rotate(${-passo * 32})`}>
          <circle cx={0} cy={tronco * 0.95} r={lw * 0.42} fill={pele} />
        </g>
        {/* pescoço, cabeça lisa (sem rosto) e cabelo */}
        <rect x={-9} y={cabeca + 22} width={18} height={30} fill={pele} />
        <circle cx={4} cy={cabeca} r={34} fill={pele} />
        <path d={`M ${4 - 36} ${cabeca + 4} Q ${4 - 38} ${cabeca - 40} ${4} ${cabeca - 37} Q ${4 + 36} ${cabeca - 36} ${4 + 30} ${cabeca - 8} Q ${4 + 6} ${cabeca - 22} ${4 - 22} ${cabeca + 18} Z`} fill={cabelo} />
        {coque ? <circle cx={4 - 30} cy={cabeca - 22} r={16} fill={cabelo} /> : null}
      </g>
    </g>
  );
};

export type ConfigFigurantes = {
  n?: number; // quantas pessoas (padrão 5)
  y?: number; // linha do chão no mundo (px; a tela vai de 0 a 1920)
  profundidade?: number; // px de faixa: as de trás ficam mais acima e menores (padrão 120)
  escala?: number; // tamanho (padrão 1 ≈ 300 px de altura na frente)
  parados?: number; // fração que fica parada (padrão 0,3)
  velocidade?: number; // passo (padrão 1)
};

/** Uma turma de figurantes andando numa faixa do chão. A ordem de desenho segue a profundidade. */
export const Figurantes: React.FC<{ config: ConfigFigurantes; yPadrao: number; t: number; hora: Hora; semente?: number }> = ({ config, yPadrao, t, hora, semente = 3 }) => {
  const n = config.n ?? 5;
  const y0 = config.y ?? yPadrao;
  const prof = config.profundidade ?? 120;
  const esc = config.escala ?? 1;
  const vel = config.velocidade ?? 1;
  const parados = config.parados ?? 0.3;
  const faixa = MUNDO.w + 300;
  const pessoas = Array.from({ length: n }, (_, i) => {
    const s = semente * 100 + i * 13;
    const k = aleatorio(s + 20); // 0 = lá atrás, 1 = na frente
    const andando = aleatorio(s + 21) >= parados;
    const dir = aleatorio(s + 22) > 0.5 ? 1 : -1;
    const v = (70 + aleatorio(s + 23) * 50) * vel;
    const x0 = aleatorio(s + 24) * faixa;
    const x = andando ? MUNDO.x - 150 + ((((x0 + dir * t * v) % faixa) + faixa) % faixa) : MUNDO.x + 150 + x0 * ((MUNDO.w - 300) / faixa);
    return { s, k, andando, dir, x, y: y0 - (1 - k) * prof, e: esc * (0.62 + 0.38 * k) };
  }).sort((a, b) => a.k - b.k);
  // luz da hora: de noite viram quase silhuetas; no fim de tarde, mais quentes
  const filtro = hora === 'noite' ? 'brightness(0.5) saturate(0.7)' : hora === 'por-do-sol' ? 'brightness(0.85) sepia(0.2)' : undefined;
  return (
    <g style={filtro ? { filter: filtro } : undefined}>
      {pessoas.map((q) => (
        <g key={q.s} transform={`translate(${q.x} ${q.y}) scale(${q.andando ? q.dir : 1} 1)`}>
          <Pessoa semente={q.s} t={t} andando={q.andando} escala={q.e} />
        </g>
      ))}
    </g>
  );
};
