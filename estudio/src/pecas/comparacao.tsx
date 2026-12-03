import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { fonte } from '../estilos/fontes';
import { EmojiArte } from '../EmojiArte';
import { clamp, estiloCartao } from '../util';

type Lado = { texto: string; emoji?: string };
type Dados = {
  a: Lado;
  b: Lado;
  meio?: string; // texto do selo do meio (padrão "OU")
  porcentagens?: [number, number];
  revelarEm?: number;
  entraA?: number; // s: quando a metade de cima entra (sem isso, já está lá)
  entraB?: number; // s: quando a metade de baixo entra
  compacta?: boolean; // versão baixa (~330 px em vez de ~530): cabe com cartão + relógio + placar
};

export const Comparacao: React.FC<PropsPeca<Dados>> = ({ dados, estilo, continua }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const rev = dados.revelarEm !== undefined && dados.porcentagens ? interpolate(t, [dados.revelarEm, dados.revelarEm + 1], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) }) : 0;
  const lados = [dados.a, dados.b];
  const vencedor = dados.porcentagens ? (dados.porcentagens[0] >= dados.porcentagens[1] ? 0 : 1) : -1;

  const c = dados.compacta;
  const cartao = (lado: Lado, i: number) => {
    const pct = dados.porcentagens?.[i] ?? 0;
    const cor = i === 0 ? estilo.cores.destaque : estilo.cores.destaque2;
    const quando = i === 0 ? dados.entraA : dados.entraB;
    const ent = quando === undefined || continua ? 1 : interpolate(t, [quando, quando + 0.25], [0, 1], clamp);
    return (
      <div
        key={i}
        style={{
          ...estiloCartao(estilo),
          position: 'relative',
          overflow: 'hidden',
          padding: c ? '18px 26px' : '34px 30px',
          display: 'flex',
          alignItems: 'center',
          gap: c ? 20 : 26,
          minHeight: c ? 150 : 250,
          opacity: ent,
          transform: `${rev > 0 && i === vencedor ? `scale(${1 + 0.04 * rev})` : ''} translateY(${(1 - ent) * 60}px)`,
        }}
      >
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${pct * rev}%`, background: cor, opacity: 0.35 }} />
        {lado.emoji ? <EmojiArte emoji={lado.emoji} tamanho={c ? 96 : 150} estilo={estilo} style={{ position: 'relative' }} /> : null}
        <span style={{ ...fonte(estilo.fonteApoio), fontSize: c ? 54 : 64, lineHeight: 1.1, flex: 1, position: 'relative', color: estilo.cores.cartaoTexto }}>{lado.texto}</span>
        {rev > 0 ? (
          <span style={{ ...fonte(estilo.fonte), fontSize: c ? 66 : 84, position: 'relative', color: estilo.cores.cartaoTexto }}>{Math.round(pct * rev)}%</span>
        ) : null}
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0, width: '100%', alignItems: 'stretch' }}>
      {cartao(lados[0], 0)}
      <div style={{ display: 'flex', justifyContent: 'center', margin: c ? '-22px 0' : '-30px 0', zIndex: 2 }}>
        <div
          style={{
            ...fonte(estilo.fonte),
            fontSize: c ? 46 : 64,
            padding: c ? '6px 30px' : '10px 40px',
            borderRadius: 999,
            background: estilo.cores.contorno,
            color: estilo.cores.destaque,
            textTransform: 'uppercase',
          }}
        >
          {dados.meio ?? 'ou'}
        </div>
      </div>
      {cartao(lados[1], 1)}
    </div>
  );
};
