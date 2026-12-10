// Molde das séries numeradas ("Quiz do Miolo", "O Miolo Explica", "Como Funciona"):
// selo da série e placar fixos no topo, numa camada acima das cenas (não entram nem saem a cada cena),
// e o espaço que o molde reserva (ContextoMolde), lido pela pilha de peças e pela legenda.
// Proposta aprovada pelo dono em 10/12/2026: rascunhos/series/molde-proposta.html.

import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Cena, ConfigSerie } from './tipos';
import { fonte } from './estilos/fontes';
import { SEGURO, clamp } from './util';

const TINTA = '#2B1B2E';
const ROSA = '#FF9BBE';
const ROSA_ESCURO = '#E0668F';

/** Espaço extra que o molde reserva: `topo` = px a mais abaixo da faixa segura de cima; `base` = px mínimos livres embaixo (lugar do Miolo). */
export type Molde = { topo: number; base: number; legenda?: { esquerda: number } };
export const ContextoMolde = React.createContext<Molde>({ topo: 0, base: 0 });

/** Linha do selo (px): topo e altura. */
export const SELO_TOPO = SEGURO.topo + 22;
export const SELO_ALTURA = 88;

/** Selo da série: "QUIZ DO MIOLO #12". Fica igual do primeiro ao último quadro. */
export const SeloSerie: React.FC<{ titulo: string; numero?: number; escala?: number }> = ({ titulo, numero, escala = 1 }) => {
  const f = fonte('Baloo 2');
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 14 * escala,
        height: SELO_ALTURA * escala,
        padding: `0 ${36 * escala}px`,
        borderRadius: 999,
        background: TINTA,
        boxShadow: `0 ${7 * escala}px 0 ${ROSA_ESCURO}`,
        color: '#fff',
        fontFamily: f.fontFamily,
        fontWeight: f.fontWeight,
        fontSize: 50 * escala,
        letterSpacing: 1 * escala,
        lineHeight: 1,
        whiteSpace: 'nowrap',
      }}
    >
      <span style={{ transform: `translateY(${3 * escala}px)` }}>{titulo}</span>
      {numero !== undefined ? <span style={{ color: ROSA, transform: `translateY(${3 * escala}px)` }}>#{numero}</span> : null}
    </div>
  );
};

/** Placar no segundo `t`: o último "placar" definido por uma cena até ali (false esconde). */
function placarEm(cenas: Cena[], t: number): { texto: string; desde: number } | null {
  let atual: { texto: string; desde: number } | null = null;
  for (const c of cenas) {
    if (c.inicio > t) break;
    if (c.placar === undefined) continue;
    if (c.placar === false) atual = null;
    else if (!atual || atual.texto !== c.placar) atual = { texto: c.placar, desde: c.inicio };
  }
  return atual;
}

export const LARGURA_PLACAR = 168;

export const CamadaSerie: React.FC<{ serie: ConfigSerie; cenas: Cena[] }> = ({ serie, cenas }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = frame / fps;
  const placar = serie.placar ? placarEm(cenas, t) : null;
  const f = fonte('Baloo 2');
  // com placar, o selo divide a linha com ele; sem placar, fica no meio da área segura
  const dirPlacar = SEGURO.direita + 10;
  const fimSelo = serie.placar ? width - dirPlacar - LARGURA_PLACAR - 24 : width - SEGURO.direita;
  const cx = (SEGURO.esquerda + fimSelo) / 2;
  const pulo = placar ? interpolate(t - placar.desde, [0, 0.12, 0.35], [1.28, 0.94, 1], clamp) : 1;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div data-peca="selo-serie" style={{ position: 'absolute', top: SELO_TOPO, left: cx, transform: 'translateX(-50%)' }}>
        <SeloSerie titulo={serie.titulo} numero={serie.numero} />
      </div>
      {placar ? (
        <div
          data-peca="placar-serie"
          style={{
            position: 'absolute',
            top: SELO_TOPO + 4,
            right: dirPlacar,
            width: LARGURA_PLACAR,
            height: SELO_ALTURA - 8,
            borderRadius: 999,
            background: '#fff',
            border: `6px solid ${TINTA}`,
            boxShadow: `0 6px 0 ${TINTA}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: f.fontFamily,
            fontWeight: f.fontWeight,
            fontSize: 46,
            color: TINTA,
            transform: `scale(${pulo})`,
          }}
        >
          <span style={{ transform: 'translateY(3px)' }}>{placar.texto}</span>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
