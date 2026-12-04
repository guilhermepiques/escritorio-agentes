import React from 'react';
import { Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { fonte } from '../estilos/fontes';
import { EmojiArte } from '../EmojiArte';
import { clamp } from '../util';

type Mensagem = {
  texto: string;
  lado?: 'esquerda' | 'direita'; // quem manda (padrão: alterna, começando pela esquerda)
  em?: number; // s: quando chega (os "..." aparecem antes)
  nome?: string; // linha pequena em cima do balão
  emoji?: string; // "foto" de quem manda, ao lado do balão
};
type Dados = {
  mensagens: Mensagem[];
  digitando?: number; // s com os três pontinhos antes de cada mensagem (padrão 0,8; 0 = sem)
  intervalo?: number; // s entre as mensagens sem "em" (padrão 1,4)
  maxVisiveis?: number; // quantas ficam na tela; as antigas sobem e somem (padrão 4)
  tamanho?: number; // px da letra (padrão 52)
  cor?: string; // balão da esquerda (padrão: cartão do estilo)
  corDireita?: string; // balão da direita (padrão: destaque do estilo)
  som?: string; // ao chegar cada uma (padrão "pop")
};

/** Conversa de mensagens: "digitando..." e o balão chega voando do lado de quem manda. */
export const Balao: React.FC<PropsPeca<Dados>> = ({ dados, estilo, continua, volumeEfeitos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const inicio = dados.entraEm ?? 0;
  const dig = dados.digitando ?? 0.8;
  const tam = dados.tamanho ?? 52;
  const som = dados.som ?? 'pop';
  const msgs = (dados.mensagens ?? []).map((m, i) => ({
    ...m,
    lado: m.lado ?? (i % 2 ? 'direita' : 'esquerda'),
    chega: m.em ?? inicio + dig + i * (dados.intervalo ?? 1.4),
  }));
  const chegadas = msgs.filter((m) => continua || t >= m.chega).length;
  const max = dados.maxVisiveis ?? 4;
  // a próxima que está "digitando"
  const proxima = msgs.find((m) => !continua && t < m.chega && t >= m.chega - dig && dig > 0);
  const visiveis = msgs.slice(Math.max(0, chegadas - max), chegadas);
  const f = fonte(estilo.fonteApoio);
  const corE = dados.cor ?? estilo.cores.cartao;
  const corD = dados.corDireita ?? estilo.cores.destaque;

  const bolha = (lado: string, conteudo: React.ReactNode, p: number, chave: React.Key, sumindo = 1, m?: Mensagem) => {
    const esq = lado === 'esquerda';
    const fundo = esq ? corE : corD;
    return (
      <div
        key={chave}
        style={{
          display: 'flex',
          flexDirection: esq ? 'row' : 'row-reverse',
          alignItems: 'flex-end',
          gap: 16,
          opacity: interpolate(p, [0, 0.3], [0, 1], clamp) * sumindo,
          transform: `translateX(${(1 - p) * (esq ? -420 : 420)}px) translateY(${(1 - p) * 60}px) rotate(${(1 - p) * (esq ? -8 : 8)}deg) scale(${0.7 + 0.3 * p})`,
          transformOrigin: esq ? 'left bottom' : 'right bottom',
        }}
      >
        {m?.emoji ? (
          <div style={{ width: 96, height: 96, borderRadius: 48, background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 6px 16px rgba(0,0,0,0.2)' }}>
            <EmojiArte emoji={m.emoji} tamanho={64} estilo={estilo} />
          </div>
        ) : null}
        <div style={{ maxWidth: '78%', display: 'flex', flexDirection: 'column', alignItems: esq ? 'flex-start' : 'flex-end', gap: 6 }}>
          {m?.nome ? <div style={{ ...f, fontSize: tam * 0.55, color: estilo.cores.texto, opacity: 0.85, padding: '0 14px' }}>{m.nome}</div> : null}
          <div
            style={{
              ...f,
              position: 'relative',
              fontSize: tam,
              lineHeight: 1.18,
              padding: `${tam * 0.42}px ${tam * 0.6}px`,
              background: fundo,
              color: esq ? estilo.cores.cartaoTexto : estilo.cores.contorno,
              borderRadius: 38,
              borderBottomLeftRadius: esq ? 8 : 38,
              borderBottomRightRadius: esq ? 38 : 8,
              boxShadow: '0 10px 26px rgba(0,0,0,0.22)',
            }}
          >
            {conteudo}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 26, width: '100%' }}>
      {msgs.map((m, i) =>
        som !== 'nenhum' && !continua ? (
          <Sequence key={`s${i}`} from={Math.round(m.chega * fps)} durationInFrames={Math.round(0.5 * fps)} layout="none">
            <Audio src={staticFile(`sons/${som}.wav`)} volume={volumeEfeitos} />
          </Sequence>
        ) : null,
      )}
      {visiveis.map((m) => {
        const i = msgs.indexOf(m);
        const p = continua ? 1 : spring({ frame: frame - Math.round(m.chega * fps), fps, config: { damping: 14, stiffness: 170 } });
        // a mais antiga some quando passa do limite
        const proximaChega = msgs[Math.max(0, chegadas - max) + max]?.chega;
        const sumindo = i === chegadas - max && proximaChega !== undefined ? interpolate(t, [proximaChega - 0.25, proximaChega], [1, 0], clamp) : 1;
        return bolha(m.lado, m.texto, p, i, sumindo, m);
      })}
      {proxima
        ? bolha(
            proxima.lado,
            <div style={{ display: 'flex', gap: tam * 0.22, padding: `${tam * 0.18}px 0` }}>
              {[0, 1, 2].map((k) => (
                <div key={k} style={{ width: tam * 0.32, height: tam * 0.32, borderRadius: tam, background: proxima.lado === 'esquerda' ? estilo.cores.cartaoTexto : estilo.cores.contorno, opacity: 0.35 + 0.65 * Math.max(0, Math.sin(t * 9 - k * 0.9)), transform: `translateY(${-Math.max(0, Math.sin(t * 9 - k * 0.9)) * 8}px)` }} />
              ))}
            </div>,
            spring({ frame: frame - Math.round((proxima.chega - dig) * fps), fps, config: { damping: 14, stiffness: 200 } }),
            'digitando',
            1,
            { ...proxima, nome: undefined },
          )
        : null}
    </div>
  );
};
