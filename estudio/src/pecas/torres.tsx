import React from 'react';
import { Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { fonte } from '../estilos/fontes';
import { EmojiArte } from '../EmojiArte';
import { clamp, tamanhoQueCabe } from '../util';

type Torre = { valor: number; rotulo?: string; emoji?: string; em?: number; cor?: string };
type Dados = {
  torres: Torre[]; // da esquerda para a direita
  prefixo?: string; // "R$ "
  sufixo?: string; // " bi"
  casas?: number;
  altura?: number; // px da torre mais alta (padrão 680)
  duracaoSubida?: number; // s de cada torre crescendo (padrão 1,2)
  intervalo?: number; // s entre as torres sem "em" (padrão 0,5)
  regua?: boolean; // régua com marcas ao lado (padrão sim)
  marcas?: number; // quantas marcas na régua (padrão 4)
  tipo?: 'notas' | 'moedas'; // pilha de maços de nota (padrão) ou de moedas
  som?: string; // ao começar cada torre (padrão "rolar"); no topo toca "bong"
};

const MACO = 30; // altura de cada maço na pilha (px)

/** Torres de dinheiro que crescem lado a lado, com régua: a comparação de tamanho na cara. */
export const Torres: React.FC<PropsPeca<Dados>> = ({ dados, estilo, continua, volumeEfeitos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const ini = dados.entraEm ?? 0;
  const torres = dados.torres ?? [];
  const max = Math.max(...torres.map((x) => x.valor), 1e-9);
  const H = dados.altura ?? 680;
  const dur = dados.duracaoSubida ?? 1.2;
  const quando = torres.map((x, i) => x.em ?? ini + 0.2 + i * (dados.intervalo ?? 0.5));
  const n = torres.length;
  const largCol = Math.min(240, (760 - (dados.regua === false ? 0 : 90)) / Math.max(1, n) - 30);
  const fT = fonte(estilo.fonte);
  const fA = fonte(estilo.fonteApoio);
  const casas = dados.casas ?? 0;
  const fmt = (v: number) => `${dados.prefixo ?? ''}${v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })}${dados.sufixo ?? ''}`;
  const moedas = dados.tipo === 'moedas';
  const marcas = dados.marcas ?? 4;
  const som = dados.som ?? 'rolar';
  // o valor de cima cabe na largura da coluna (+ metade do vão): nenhum número encosta no vizinho
  const tamValor = Math.min(...torres.map((x) => tamanhoQueCabe(fmt(x.valor), fT, Math.min(64, largCol * 0.32), largCol + 20, { maxLinhas: 1 })));

  const coluna = (x: Torre, i: number) => {
    const alvo = (x.valor / max) * H;
    const p = continua ? 1 : interpolate(t, [quando[i], quando[i] + dur * (0.4 + 0.6 * (x.valor / max))], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
    const h = Math.max(4, alvo * p);
    const qtd = Math.ceil(h / MACO);
    const cor = x.cor ?? (moedas ? '#e9b949' : '#5fae5a');
    const escura = moedas ? '#b9862a' : '#3d7f3b';
    const pulo = p >= 1 && !continua ? Math.max(0, 1 - (t - quando[i] - dur) / 0.25) : 0;
    const col = i + (dados.regua === false ? 1 : 2);
    return (
      <React.Fragment key={i}>
      {/* linhas 1 e 2 da grade: o valor fica em cima da pilha, que cresce do chão da linha 2 */}
      <div style={{ gridColumn: col, gridRow: '1 / 3', alignSelf: 'end', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        {som !== 'nenhum' && !continua ? (
          <>
            <Sequence from={Math.round(quando[i] * fps)} durationInFrames={Math.round(0.9 * fps)} layout="none">
              <Audio src={staticFile(`sons/${som}.wav`)} volume={volumeEfeitos * 0.8} />
            </Sequence>
            <Sequence from={Math.round((quando[i] + dur * (0.4 + 0.6 * (x.valor / max))) * fps)} durationInFrames={Math.round(0.6 * fps)} layout="none">
              <Audio src={staticFile('sons/bong.wav')} volume={volumeEfeitos * 0.7} />
            </Sequence>
          </>
        ) : null}
        {/* valor contando, em cima da torre */}
        <div style={{ ...fT, fontSize: tamValor, color: estilo.cores.destaque, lineHeight: 1, marginBottom: 14, whiteSpace: 'nowrap', opacity: p > 0 ? 1 : 0, WebkitTextStroke: estilo.contorno ? `${Math.min(6, estilo.contorno)}px ${estilo.cores.contorno}` : undefined, paintOrder: 'stroke fill', transform: `scale(${1 + pulo * 0.15})` }}>
          {fmt(x.valor * p)}
        </div>
        {/* a pilha */}
        <div style={{ position: 'relative', width: largCol * 0.86, height: h, transform: `scaleY(${1 + pulo * 0.03})`, transformOrigin: 'bottom' }}>
          {Array.from({ length: qtd }, (_, k) => {
            const topo = h - (k + 1) * MACO;
            const desvio = Math.sin(k * 2.3 + i) * 5; // pilha à mão, não um bloco perfeito
            return (
              <div
                key={k}
                style={{
                  position: 'absolute',
                  left: desvio,
                  right: -desvio,
                  top: Math.max(0, topo),
                  height: Math.min(MACO, h - k * MACO) - 3,
                  background: moedas ? `linear-gradient(90deg, ${escura}, ${cor} 35%, #fff3c4 50%, ${cor} 65%, ${escura})` : `linear-gradient(180deg, ${cor}, ${escura})`,
                  borderRadius: moedas ? 999 : 5,
                  boxShadow: `0 3px 0 ${escura}`,
                  overflow: 'hidden',
                }}
              >
                {/* cinta de papel do maço */}
                {moedas ? null : <div style={{ position: 'absolute', left: '42%', width: '16%', top: 0, bottom: 0, background: '#f1e6c8' }} />}
              </div>
            );
          })}
        </div>
      </div>
      {/* base, emoji e rótulo */}
      <div style={{ gridColumn: col, gridRow: 3, width: largCol, height: 10, borderRadius: 5, background: estilo.cores.contorno, opacity: 0.6, marginTop: 4 }} />
      {x.emoji ? <div style={{ gridColumn: col, gridRow: 4, display: 'flex', justifyContent: 'center', marginTop: 10 }}><EmojiArte emoji={x.emoji} tamanho={Math.min(90, largCol * 0.5)} estilo={estilo} /></div> : null}
      {x.rotulo ? <div style={{ ...fA, gridColumn: col, gridRow: 5, alignSelf: 'start', marginTop: 8, fontSize: Math.min(46, largCol * 0.24), color: estilo.cores.texto, textAlign: 'center', lineHeight: 1.1 }}>{x.rotulo}</div> : null}
      </React.Fragment>
    );
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `${dados.regua === false ? '' : '70px '}repeat(${n}, ${largCol}px)`,
        gridTemplateRows: `80px ${H}px auto auto auto`,
        columnGap: 30,
        justifyContent: 'center',
        width: '100%',
      }}
    >
      {dados.regua === false ? null : (
        <div style={{ gridColumn: 1, gridRow: 2, position: 'relative', width: 70, height: H }}>
          <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 6, borderRadius: 3, background: estilo.cores.texto, opacity: 0.8 }} />
          {Array.from({ length: marcas * 4 + 1 }, (_, k) => {
            const y = H - (k / (marcas * 4)) * H;
            const maior = k % 4 === 0;
            return <div key={k} style={{ position: 'absolute', right: 0, top: y - 2, width: maior ? 34 : 18, height: 4, borderRadius: 2, background: estilo.cores.texto, opacity: maior ? 0.85 : 0.5 }} />;
          })}
          {Array.from({ length: marcas + 1 }, (_, k) => (
            <div key={k} style={{ ...fA, position: 'absolute', right: 42, top: H - (k / marcas) * H - 16, fontSize: 28, color: estilo.cores.texto, whiteSpace: 'nowrap', opacity: 0.85 }}>
              {((max * k) / marcas).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}
            </div>
          ))}
        </div>
      )}
      {torres.map(coluna)}
    </div>
  );
};
