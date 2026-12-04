import React from 'react';
import { Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { fonte } from '../estilos/fontes';
import { EmojiArte } from '../EmojiArte';
import { clamp, estiloCartao } from '../util';

type Faixa = { de: number; ate?: number; texto: string; emoji?: string; cor?: string };
type Dados = {
  faixas: Faixa[]; // ex.: [{ de: 5, texto: "zerou", emoji: "🏆" }, { de: 3, ate: 4, texto: "craque" }, { de: 0, ate: 2, texto: "carregando" }]
  maximo?: number; // topo da régua (padrão: o maior número das faixas)
  tempos?: number[]; // s: quando cada faixa aparece (na ordem da lista)
  intervalo?: number; // s entre as faixas sem "tempos" (padrão 0,7)
  tamanho?: number; // px da letra (padrão 62)
  som?: string; // ao aparecer cada faixa (padrão "pop")
};

/** Placar de faixas do fim do quiz: régua de 0 a N que vai enchendo e o que cada faixa de acertos significa. */
export const PlacarFaixas: React.FC<PropsPeca<Dados>> = ({ dados, estilo, continua, volumeEfeitos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const ini = dados.entraEm ?? 0;
  const faixas = (dados.faixas ?? []).map((fx) => ({ ...fx, ate: fx.ate ?? fx.de }));
  const maximo = dados.maximo ?? Math.max(...faixas.map((fx) => fx.ate));
  const tempos = faixas.map((_, i) => dados.tempos?.[i] ?? ini + 0.2 + i * (dados.intervalo ?? 0.7));
  // a régua enche até o topo da faixa mais alta que já apareceu
  let alcance = -1;
  faixas.forEach((fx, i) => {
    if (continua || t >= tempos[i]) alcance = Math.max(alcance, fx.ate);
  });
  const tam = dados.tamanho ?? 62;
  const fA = fonte(estilo.fonteApoio);
  const fT = fonte(estilo.fonte);
  const som = dados.som ?? 'pop';
  // em ordem do maior para o menor (topo da tela = melhor)
  const ordem = faixas.map((fx, i) => ({ fx, i })).sort((a, b) => b.fx.ate - a.fx.ate);
  const cores = [estilo.cores.destaque, estilo.cores.destaque2, estilo.cores.texto];

  return (
    <div style={{ display: 'flex', gap: 30, width: '100%', alignItems: 'stretch' }}>
      {/* régua de 0 a N */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
        {Array.from({ length: maximo + 1 }, (_, k) => maximo - k).map((n) => {
          const cheio = n <= alcance;
          const p = continua ? 1 : spring({ frame: frame - Math.round((tempos[faixas.findIndex((fx) => n >= fx.de && n <= fx.ate)] ?? 0) * fps), fps, config: { damping: 11, stiffness: 190 } });
          return (
            <div
              key={n}
              style={{
                ...fT,
                width: 96,
                height: 96,
                borderRadius: 48,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 54,
                background: cheio ? estilo.cores.destaque : 'transparent',
                color: cheio ? estilo.cores.contorno : estilo.cores.texto,
                border: `6px solid ${cheio ? estilo.cores.destaque : estilo.cores.texto}`,
                opacity: cheio ? 1 : 0.45,
                transform: cheio ? `scale(${interpolate(p, [0, 1], [0.6, 1])})` : undefined,
              }}
            >
              {n}
            </div>
          );
        })}
      </div>
      {/* faixas */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-around', gap: 18 }}>
        {ordem.map(({ fx, i }, k) => {
          const p = continua ? 1 : spring({ frame: frame - Math.round(tempos[i] * fps), fps, config: { damping: 13, stiffness: 170 } });
          const cor = fx.cor ?? cores[k % cores.length];
          return (
            <div
              key={i}
              style={{
                ...estiloCartao(estilo),
                display: 'flex',
                alignItems: 'center',
                gap: 22,
                padding: '20px 26px',
                opacity: interpolate(p, [0, 0.35], [0, 1], clamp),
                transform: `translateX(${(1 - p) * 220}px)`,
              }}
            >
              {som !== 'nenhum' && !continua ? (
                <Sequence from={Math.round(tempos[i] * fps)} durationInFrames={Math.round(0.5 * fps)} layout="none">
                  <Audio src={staticFile(`sons/${som}.wav`)} volume={volumeEfeitos} />
                </Sequence>
              ) : null}
              <div style={{ ...fT, fontSize: tam * 0.9, minWidth: tam * 2.2, textAlign: 'center', padding: '4px 14px', borderRadius: 16, background: cor, color: estilo.cores.contorno }}>
                {fx.de === fx.ate ? fx.de : `${fx.de}–${fx.ate}`}
              </div>
              <div style={{ ...fA, flex: 1, fontSize: tam, lineHeight: 1.1, color: estilo.cores.cartaoTexto }}>{fx.texto}</div>
              {fx.emoji ? <EmojiArte emoji={fx.emoji} tamanho={tam * 1.25} estilo={estilo} /> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};
