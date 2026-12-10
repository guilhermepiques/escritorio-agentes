// Capa dos vídeos das séries do Miolo (molde aprovado em 10/12/2026): série no alto, número gigante,
// gancho em até 2 linhas e o Miolo grande. Com "simbolo" (um emoji do tema: 🇧🇷, 🌅, 🪐...), o Miolo vai
// para a esquerda e aponta para o símbolo num medalhão à direita: o tema fica claro até na miniatura.
//
// Pensada para a grade do perfil (TikTok e Instagram mostram a capa em 3:4, de y 240 a 1680):
//  - nada importante fora desse recorte;
//  - embaixo à esquerda o app põe o número de views: ali só ficam os pés do Miolo;
//  - em cima à esquerda vai o "Fixado" dos vídeos fixados: o selo fica no meio;
//  - na miniatura a capa fica com ~1/8 do tamanho: número de 330 px e gancho de até 116 px, ajustado
//    à largura para nunca quebrar em 3 linhas.

import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import type { ConfigSerie, Estilo, ExpressaoMiolo, PoseMiolo } from './tipos';
import { Fundo } from './Fundo';
import { DesenhoMiolo } from './Miolo';
import { SeloSerie } from './Serie';
import { fonte, fonteEmoji } from './estilos/fontes';

export type PropsCapa = {
  serie: ConfigSerie;
  estilo: Estilo;
  gancho: string[];
  expressao: ExpressaoMiolo;
  pose: PoseMiolo;
  /** emoji do tema (opcional) */
  simbolo?: string;
  /** versão 3D do emoji (Fluent), se existir; sem ela usa o emoji plano (bandeiras, por exemplo) */
  simbolo3d?: string;
};

const TINTA = '#2B1B2E';

/** Largura aproximada de uma linha em "em" (Baloo 2, peso forte): para escolher o tamanho sem medir no navegador. */
function larguraEm(texto: string): number {
  let w = 0;
  for (const ch of texto) {
    if (ch === ' ') w += 0.26;
    else if (/[il!.,:;'|1]/.test(ch)) w += 0.3;
    else if (/[mwMW]/.test(ch)) w += 0.8;
    else if (/[A-ZÀ-Ý]/.test(ch)) w += 0.64;
    else if (/[0-9]/.test(ch)) w += 0.56;
    else if (/\p{Extended_Pictographic}/u.test(ch)) w += 1.1;
    else w += 0.52;
  }
  return w;
}

export const CapaSerie: React.FC<PropsCapa> = ({ serie, estilo, gancho, expressao, pose, simbolo, simbolo3d }) => {
  const f = fonte('Baloo 2');
  const comSimbolo = !!simbolo;
  const larg = comSimbolo ? 520 : 560;
  const alt = (larg * 302) / 280;
  const pes = 1590;
  const cx = comSimbolo ? 330 : 540;
  // o gancho ocupa até 940 px de largura, com letra de no máximo 116 px
  const tamGancho = Math.round(Math.min(116, 940 / Math.max(...gancho.map(larguraEm), 1)));
  const medalhao = { cx: 770, cy: 1255, r: 205 };
  return (
    <AbsoluteFill>
      <Fundo estilo={estilo} inicioGlobal={0} />
      <AbsoluteFill style={{ alignItems: 'center' }}>
        <div style={{ position: 'absolute', top: 300 }}>
          <SeloSerie titulo={serie.titulo} escala={1.2} />
        </div>
        <div
          style={{
            position: 'absolute',
            top: 400,
            fontFamily: f.fontFamily,
            fontWeight: f.fontWeight,
            fontSize: 330,
            lineHeight: 1,
            color: '#FF9BBE',
            WebkitTextStroke: `22px ${TINTA}`,
            paintOrder: 'stroke fill',
            letterSpacing: -4,
          }}
        >
          #{serie.numero}
        </div>
        <div
          style={{
            position: 'absolute',
            top: 770,
            width: 1000,
            textAlign: 'center',
            fontFamily: f.fontFamily,
            fontWeight: f.fontWeight,
            fontSize: tamGancho,
            lineHeight: 1.06,
            color: TINTA,
            whiteSpace: 'nowrap',
          }}
        >
          {gancho.map((l, i) => (
            <div key={i}>{l}</div>
          ))}
        </div>
      </AbsoluteFill>
      {comSimbolo ? (
        <div
          style={{
            position: 'absolute',
            left: medalhao.cx - medalhao.r,
            top: medalhao.cy - medalhao.r,
            width: medalhao.r * 2,
            height: medalhao.r * 2,
            borderRadius: '50%',
            background: '#FFFFFF',
            border: `12px solid ${TINTA}`,
            boxShadow: `14px 16px 0 ${TINTA}`,
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: 'rotate(-6deg)',
          }}
        >
          {simbolo3d ? (
            <Img src={staticFile(simbolo3d)} style={{ width: 270, height: 270, objectFit: 'contain' }} />
          ) : (
            <span style={{ fontFamily: fonteEmoji(), fontSize: 230, lineHeight: 1, marginTop: 10 }}>{simbolo}</span>
          )}
        </div>
      ) : null}
      {/* sombra no chão e o Miolo */}
      <div style={{ position: 'absolute', left: cx - larg * 0.22, top: pes - larg * 0.04, width: larg * 0.44, height: larg * 0.08, borderRadius: '50%', background: 'rgba(0,0,0,0.16)' }} />
      <div style={{ position: 'absolute', left: cx - larg * 0.5, top: pes - alt * (253 / 302), width: larg, height: alt }}>
        <DesenhoMiolo expressao={expressao} pose={pose} t={0} olhar={comSimbolo ? [2.6, -1.4] : [0, 0]} />
      </div>
    </AbsoluteFill>
  );
};
