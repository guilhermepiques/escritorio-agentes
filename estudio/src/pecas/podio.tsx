// Pódio de colunas que sobem (ranking simples): cada coluna tem o nome embaixo, o valor em cima,
// opcional uma estrela dourada no topo e uma marca pulsando ("+1?") acima.
import React from 'react';
import { Audio, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { fonte } from '../estilos/fontes';
import { clamp, tamanhoQueCabe } from '../util';
import { Desenho } from './desenhos';

type Coluna = { rotulo: string; valor: number; em?: number; cor?: string; estrela?: boolean; marca?: string; marcaEm?: number };
type Dados = { colunas: Coluna[]; altura?: number; intervalo?: number; duracaoSubida?: number; som?: string };

export const Podio: React.FC<PropsPeca<Dados>> = ({ dados, estilo, continua, volumeEfeitos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const ini = dados.entraEm ?? 0;
  const cols = dados.colunas ?? [];
  const max = Math.max(...cols.map((c) => c.valor), 1);
  const H = dados.altura ?? 560;
  const dur = dados.duracaoSubida ?? 0.9;
  const fT = fonte(estilo.fonte);
  const fA = fonte(estilo.fonteApoio);
  const larg = 210;
  const tamRot = Math.min(...cols.map((c) => tamanhoQueCabe(c.rotulo, fA, 48, larg + 30, { maxLinhas: 1 })));
  const som = dados.som ?? 'rolar';
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 36, height: H + 250 }}>
      {cols.map((c, i) => {
        const em = c.em ?? ini + 0.2 + i * (dados.intervalo ?? 0.45);
        const p = continua ? 1 : interpolate(t, [em, em + dur], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
        const h = (c.valor / max) * H * p;
        const cor = c.cor ?? estilo.cores.destaque;
        const mEm = c.marcaEm ?? em + dur;
        const mp = continua ? 1 : spring({ frame: frame - Math.round(mEm * fps), fps, config: { damping: 10 } });
        return (
          <div key={i} style={{ width: larg, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {c.marca ? (
              <div style={{ ...fT, fontSize: 64, color: estilo.cores.destaque2, transform: `scale(${mp * (1 + 0.08 * Math.sin(t * 6))})`, textShadow: `4px 4px 0 ${estilo.cores.contorno}`, marginBottom: 10 }}>{c.marca}</div>
            ) : null}
            {c.estrela ? (
              <svg width={110} height={110} viewBox="0 0 200 200" style={{ marginBottom: 4, opacity: p >= 1 ? 1 : 0, transform: `rotate(${Math.sin(t * 2) * 6}deg)` }}>
                <Desenho nome="estrela" p={interpolate(t, [em + dur, em + dur + 0.5], [0, 1], clamp)} t={t} destaque={estilo.cores.destaque2} />
              </svg>
            ) : null}
            <div style={{ ...fT, fontSize: 92, lineHeight: 1, color: '#ffffff', opacity: p, textShadow: `5px 5px 0 ${estilo.cores.contorno}`, marginBottom: 10 }}>{Math.round(c.valor * p)}</div>
            <div style={{ width: larg, height: h, borderRadius: '14px 14px 0 0', background: `repeating-linear-gradient(0deg, rgba(0,0,0,0.12) 0 3px, transparent 3px 46px), linear-gradient(90deg, ${cor}, ${cor}cc 60%, ${cor}88)`, border: `4px solid ${estilo.cores.contorno}`, borderBottom: 'none', boxShadow: `inset 0 10px 0 rgba(255,255,255,0.25), 6px 0 0 ${estilo.cores.contorno}` }} />
            <div style={{ width: larg + 30, height: 16, background: estilo.cores.contorno, borderRadius: 4 }} />
            <div style={{ ...fA, fontSize: tamRot, color: '#ffffff', marginTop: 14, whiteSpace: 'nowrap', textShadow: '0 3px 8px rgba(0,0,0,0.7)' }}>{c.rotulo}</div>
            {!continua && som !== 'nenhum' ? (
              <Sequence from={Math.round(em * fps)} layout="none">
                <Audio src={staticFile(`sons/${som}.wav`)} volume={volumeEfeitos * 0.6} />
              </Sequence>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};
