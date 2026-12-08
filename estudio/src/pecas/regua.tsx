// Régua vertical (altura, profundidade): marcas de 0 ao máximo e um marcador que sobe até o valor
// com o número ao lado. Bom solto num canto ("ponto" + "fixo": true).
import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { fonte } from '../estilos/fontes';
import { clamp } from '../util';

type Dados = { max: number; valor: number; passo?: number; unidade?: string; sobeEm?: number; duracao?: number; altura?: number; cor?: string };

export const Regua: React.FC<PropsPeca<Dados>> = ({ dados, estilo, continua }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const H = dados.altura ?? 640;
  const max = dados.max ?? 50;
  const passo = dados.passo ?? 10;
  const ini = dados.sobeEm ?? (dados.entraEm ?? 0) + 0.3;
  const v = continua ? dados.valor : interpolate(t, [ini, ini + (dados.duracao ?? 1)], [0, dados.valor], { ...clamp, easing: Easing.out(Easing.cubic) });
  const cor = dados.cor ?? estilo.cores.destaque;
  const fA = fonte(estilo.fonteApoio);
  const y = (val: number) => H - (val / max) * H;
  const un = dados.unidade ?? 'km';
  return (
    <div style={{ position: 'relative', width: 300, height: H + 40, margin: '0 auto' }}>
      <svg width={300} height={H + 40} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        <line x1={60} y1={20} x2={60} y2={H + 20} stroke="#F2F6FF" strokeOpacity={0.6} strokeWidth={4} />
        {Array.from({ length: Math.floor(max / passo) + 1 }, (_, i) => (
          <line key={i} x1={44} y1={y(i * passo) + 20} x2={76} y2={y(i * passo) + 20} stroke="#F2F6FF" strokeOpacity={0.6} strokeWidth={3} />
        ))}
        <line x1={60} y1={H + 20} x2={60} y2={y(v) + 20} stroke={cor} strokeWidth={8} strokeLinecap="round" />
        <path d={`M 84 ${y(v) + 20} l 22 -14 l 0 28 Z`} fill={cor} />
      </svg>
      {Array.from({ length: Math.floor(max / passo) + 1 }, (_, i) => (
        <div key={i} style={{ position: 'absolute', right: 300 - 36, top: y(i * passo) + 20 - 16, ...fA, fontSize: 26, color: '#F2F6FF', opacity: 0.65, textAlign: 'right' }}>{i * passo}</div>
      ))}
      <div style={{ position: 'absolute', left: 116, top: y(v) + 20 - 30, ...fA, fontSize: 52, color: cor, whiteSpace: 'nowrap', textShadow: `0 0 12px ${cor}88, 3px 3px 0 ${estilo.cores.contorno}` }}>
        {Math.round(v)} {un}
      </div>
    </div>
  );
};
