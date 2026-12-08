import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { fonteVariante } from '../estilos/fontes';
import { clamp } from '../util';
import { VERMELHO_CANETA } from './soltas';

type Dados = {
  titulo: string; // palavras entre *asteriscos* saem em itálico colorido
  data?: string; // etiqueta no canto: "17/11/2026"
  fonte?: string; // linha pequena acima do título: "ANEEL · reunião da diretoria"
  nota?: string; // anotação à mão embaixo
  cor?: string; // cor dos destaques (padrão terracota)
  angulo?: number; // graus (padrão -2)
  largura?: number; // px (padrão 820)
  escala?: number; // aumenta tudo (letra, papel) por igual: 1,3 = 30% maior (a largura final é largura × escala)
};

const TERRACOTA = '#c0583a';

/** Divide "texto com *destaque*" em pedaços normais e destacados. */
export function pedacos(texto: string): { t: string; d: boolean }[] {
  return texto.split(/(\*[^*]+\*)/g).filter(Boolean).map((t) => (t.startsWith('*') && t.endsWith('*') ? { t: t.slice(1, -1), d: true } : { t, d: false }));
}

/**
 * Recorte de notícia em papel, levemente torto e preso com fita: data, fonte e título com destaques
 * em itálico. Para mostrar a fonte de um fato (a notícia real que o vídeo explica).
 */
export const Manchete: React.FC<PropsPeca<Dados>> = ({ dados }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ini = Math.round((dados.entraEm ?? 0) * fps);
  if (frame < ini) return <div style={{ height: 0 }} />;
  const m = spring({ frame: frame - ini, fps, config: { damping: 15, stiffness: 120 } });
  const ang = dados.angulo ?? -2;
  const cor = dados.cor ?? TERRACOTA;
  const nota = interpolate(frame - ini, [12, 24], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  return (
    <div style={{ display: 'flex', justifyContent: 'center', zoom: dados.escala ?? 1 }}>
      <div
        style={{
          width: dados.largura ?? 820,
          position: 'relative',
          background: '#fbf6ec',
          borderRadius: 6,
          padding: '40px 42px 34px',
          boxShadow: '0 22px 40px rgba(40,25,10,0.28), 0 3px 8px rgba(40,25,10,0.18)',
          transform: `translateY(${(1 - m) * 90}px) rotate(${ang + (1 - m) * -5}deg)`,
          opacity: Math.min(1, m * 2.5),
        }}
      >
        {/* fita adesiva */}
        <div
          style={{
            position: 'absolute',
            top: -22,
            left: '50%',
            width: 170,
            height: 44,
            marginLeft: -85,
            background: 'rgba(236,222,190,0.82)',
            transform: 'rotate(3deg)',
            boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
          }}
        />
        {dados.data ? (
          <div
            style={{
              ...fonteVariante('Inter', '800'),
              display: 'inline-block',
              fontSize: 26,
              color: VERMELHO_CANETA,
              border: `3px solid ${VERMELHO_CANETA}`,
              borderRadius: 8,
              padding: '2px 12px',
              marginBottom: 12,
              transform: 'rotate(-3deg)',
            }}
          >
            {dados.data}
          </div>
        ) : null}
        {dados.fonte ? (
          <div style={{ ...fonteVariante('Inter', '700'), fontSize: 22, letterSpacing: 2, color: '#8a7f73', textTransform: 'uppercase', marginBottom: 10 }}>
            {dados.fonte}
          </div>
        ) : null}
        <div style={{ ...fonteVariante('Inter', '800'), fontSize: 50, lineHeight: 1.12, color: '#2b2622', letterSpacing: -0.5 }}>
          {pedacos(dados.titulo).map((p, i) =>
            p.d ? (
              <span key={i} style={{ ...fonteVariante('Playfair Display', '700', 'italic'), color: cor, fontSize: 54 }}>
                {p.t}
              </span>
            ) : (
              <span key={i}>{p.t}</span>
            ),
          )}
        </div>
        {dados.nota ? (
          <div
            style={{
              ...fonteVariante('Caveat', '700'),
              fontSize: 38,
              color: '#5b5249',
              marginTop: 14,
              textAlign: 'right',
              clipPath: `inset(0 ${(1 - nota) * 100}% 0 0)`,
            }}
          >
            {dados.nota}
          </div>
        ) : null}
      </div>
    </div>
  );
};
