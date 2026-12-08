// Placar de estádio estilizado: painel preto-esverdeado com letras em LED (pontinhos), sem logo.
// Desce do alto, balança e assenta; o gol de cada lado acende na hora pedida.
import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { fonte } from '../estilos/fontes';
import { clamp, tamanhoQueCabe } from '../util';

type Dados = {
  timeA: string;
  timeB: string;
  golsA: number | string;
  golsB: number | string;
  acendeAEm?: number; // o gol do time A acende (antes fica apagado)
  acendeBEm?: number;
  cor?: string; // cor do LED (padrão destaque)
  largura?: number; // px (padrão 860)
};

export const PlacarLed: React.FC<PropsPeca<Dados>> = ({ dados, estilo, continua }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const ini = dados.entraEm ?? 0;
  const desce = continua ? 1 : spring({ frame: frame - Math.round(ini * fps), fps, config: { damping: 11, stiffness: 90 } });
  const led = dados.cor ?? estilo.cores.destaque;
  const L = dados.largura ?? 860;
  const fN = fonte('Bungee');
  const fT = fonte(estilo.fonteApoio);
  const tamTime = Math.min(tamanhoQueCabe(dados.timeA, fT, 54, L * 0.36, { maxLinhas: 1 }), tamanhoQueCabe(dados.timeB, fT, 54, L * 0.36, { maxLinhas: 1 }));
  const aceso = (em?: number) => (continua || em === undefined ? 1 : interpolate(t, [em, em + 0.12, em + 0.22, em + 0.3], [0.12, 1, 0.5, 1], clamp));
  const pisca = (em?: number) => (em !== undefined && t >= em && t < em + 1.2 ? 0.75 + 0.25 * Math.cos((t - em) * 18) : 1);
  const ledTexto = (txt: string, a: number, tam: number, cor: string) => (
    <div style={{ ...fN, fontSize: tam, lineHeight: 1, color: cor, opacity: 0.18 + 0.82 * a, textShadow: a > 0.5 ? `0 0 ${tam * 0.25}px ${cor}, 0 0 ${tam * 0.6}px ${cor}88` : 'none', WebkitMaskImage: 'radial-gradient(circle, #000 55%, rgba(0,0,0,0.55) 60%)', WebkitMaskSize: '7px 7px' }}>{txt}</div>
  );
  return (
    <div style={{ display: 'flex', justifyContent: 'center', transform: `translateY(${(1 - desce) * -700}px) rotate(${(1 - desce) * 4}deg)` }}>
      <div style={{ width: L, position: 'relative' }}>
        {/* cabos */}
        <div style={{ position: 'absolute', left: L * 0.2, top: -400, width: 6, height: 400, background: '#1c2a24' }} />
        <div style={{ position: 'absolute', left: L * 0.8, top: -400, width: 6, height: 400, background: '#1c2a24' }} />
        <div style={{ background: 'radial-gradient(rgba(255,255,255,0.05) 1.5px, transparent 1.6px) 0 0 / 9px 9px, linear-gradient(#0d1c15, #07110c)', border: '8px solid #1d2f27', borderRadius: 14, padding: '26px 26px 30px', boxShadow: `0 20px 50px rgba(0,0,0,0.6), 0 0 60px ${led}22`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ width: L * 0.36, display: 'flex', justifyContent: 'center' }}>
            <div style={{ ...fT, fontSize: tamTime, color: '#f2fff0', whiteSpace: 'nowrap', textShadow: `0 0 12px ${led}66` }}>{dados.timeA}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ opacity: pisca(dados.acendeAEm) }}>{ledTexto(String(dados.golsA), aceso(dados.acendeAEm), 120, led)}</div>
            <div style={{ ...fN, fontSize: 60, color: '#f2fff0', opacity: 0.8 }}>×</div>
            <div style={{ opacity: pisca(dados.acendeBEm) }}>{ledTexto(String(dados.golsB), aceso(dados.acendeBEm), 120, led)}</div>
          </div>
          <div style={{ width: L * 0.36, display: 'flex', justifyContent: 'center' }}>
            <div style={{ ...fT, fontSize: tamTime, color: '#f2fff0', whiteSpace: 'nowrap', textShadow: `0 0 12px ${led}66` }}>{dados.timeB}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
