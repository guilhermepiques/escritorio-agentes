import React from 'react';
import { Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { fonte } from '../estilos/fontes';
import { EmojiArte } from '../EmojiArte';
import { clamp, estiloCartao } from '../util';

type Item =
  | string
  | {
      texto: string;
      emoji?: string;
      riscarEm?: number; // s: um traço risca o item e ele apaga um pouco ("2025" riscado)
      trocaEm?: number; // s: o emoji troca por "emojiDepois" (✓ ou ? no momento da fala)
      emojiDepois?: string;
    };
type Dados = {
  itens: Item[];
  tempos?: number[]; // s: quando cada item aparece
  intervalo?: number;
  numerada?: boolean;
  destacarAtual?: boolean;
  som?: string; // efeito ao aparecer cada item (ex.: "pop"); "nenhum" para silêncio
  tamanho?: number; // px da letra (padrão 66)
  compacta?: boolean; // cartões mais baixos e mais juntos (cabe mais coisa na tela)
};

export const Lista: React.FC<PropsPeca<Dados>> = ({ dados, estilo, continua, volumeEfeitos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inicio = dados.entraEm ?? 0;
  const itens = (dados.itens ?? []).map((it) => (typeof it === 'string' ? { texto: it } as Exclude<Item, string> : it));
  const tam = dados.tamanho ?? 66;
  const k = dados.compacta ? 0.72 : 1;
  const tempos = itens.map((_, i) => dados.tempos?.[i] ?? inicio + i * (dados.intervalo ?? 0.6));
  const t = frame / fps;
  let atual = -1;
  tempos.forEach((tt, i) => {
    if (t >= tt) atual = i;
  });
  const numerada = dados.numerada ?? true;
  const som = dados.som ?? 'pop';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: Math.round(24 * k), width: '100%' }}>
      {itens.map((it, i) => {
        const p = continua ? 1 : spring({ frame: frame - Math.round(tempos[i] * fps), fps, config: { damping: 13, stiffness: 170 } });
        const riscado = it.riscarEm !== undefined ? interpolate(t, [it.riscarEm, it.riscarEm + 0.3], [0, 1], clamp) : 0;
        const ativo = (dados.destacarAtual ?? true) && i === atual && riscado === 0;
        const trocou = it.trocaEm !== undefined && it.emojiDepois !== undefined && t >= it.trocaEm;
        const pTroca = it.trocaEm !== undefined ? spring({ frame: frame - Math.round(it.trocaEm * fps), fps, config: { damping: 9, stiffness: 180 } }) : 1;
        const emoji = trocou ? it.emojiDepois : it.emoji;
        const ladoEmoji = Math.round(84 * Math.min(1, tam / 66) * (dados.compacta ? 0.85 : 1));
        return (
          <div
            key={i}
            style={{
              ...estiloCartao(estilo, ativo ? estilo.cores.destaque : estilo.cores.cartao),
              ...fonte(estilo.fonteApoio),
              fontSize: tam,
              color: ativo ? estilo.cores.contorno : estilo.cores.cartaoTexto,
              padding: `${Math.round(22 * k)}px ${Math.round(30 * k)}px`,
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              opacity: interpolate(p, [0, 0.4], [0, 1], clamp) * (atual > i && dados.destacarAtual !== false ? 0.75 : 1) * (1 - riscado * 0.35),
              transform: `translateY(${interpolate(p, [0, 1], [70, 0])}px) scale(${interpolate(p, [0, 1], [0.85, 1])})`,
            }}
          >
            {som !== 'nenhum' && !continua ? (
              <Sequence from={Math.round(tempos[i] * fps)} durationInFrames={Math.round(0.5 * fps)} layout="none">
                <Audio src={staticFile(`sons/${som}.wav`)} volume={volumeEfeitos} />
              </Sequence>
            ) : null}
            {emoji || numerada ? (
              <span
                style={{
                  minWidth: ladoEmoji,
                  height: ladoEmoji,
                  borderRadius: Math.min(estilo.cantos, ladoEmoji / 2),
                  background: emoji ? 'transparent' : estilo.cores.destaque2,
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: emoji ? Math.round(ladoEmoji * 0.86) : Math.round(ladoEmoji * 0.6),
                  transform: trocou ? `scale(${interpolate(pTroca, [0, 1], [0.3, 1])})` : undefined,
                }}
              >
                {emoji ? <EmojiArte emoji={emoji} tamanho={Math.round(ladoEmoji * 0.86)} estilo={estilo} /> : i + 1}
              </span>
            ) : null}
            {it.trocaEm !== undefined && it.emojiDepois && som !== 'nenhum' && !continua ? (
              <Sequence from={Math.round(it.trocaEm! * fps)} durationInFrames={Math.round(0.5 * fps)} layout="none">
                <Audio src={staticFile('sons/selecao.wav')} volume={volumeEfeitos} />
              </Sequence>
            ) : null}
            <span style={{ flex: 1, lineHeight: 1.12 }}>
              <span style={{ position: 'relative', display: 'inline-block' }}>
                {it.texto}
                {riscado > 0 ? (
                  <span style={{ position: 'absolute', left: '-3%', top: '50%', height: Math.max(5, tam * 0.1), width: `${106 * riscado}%`, background: estilo.cores.destaque2, borderRadius: 4, transform: 'rotate(-3deg)' }} />
                ) : null}
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
};
