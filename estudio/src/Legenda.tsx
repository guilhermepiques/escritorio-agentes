import React, { useContext } from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Estilo, Legenda as TLegenda, Palavra } from './tipos';
import { fonte, fonteVariante } from './estilos/fontes';
import { SEGURO } from './util';
import { ContextoMolde } from './Serie';

type Grupo = { palavras: Palavra[]; inicio: number; fim: number };

/** Junta as palavras em grupos (quebra em pontuação e respeita o limite por vez). */
function agrupar(palavras: Palavra[], porVez: number, frase: boolean, textoOriginal: string): Grupo[] {
  const grupos: Grupo[] = [];
  let atual: Palavra[] = [];
  // posições de fim de frase no texto original, para quebrar o grupo nelas
  const fimDeFrase = (p: Palavra) => {
    const i = textoOriginal.indexOf(p.texto);
    if (i < 0) return false;
    const depois = textoOriginal.slice(i + p.texto.length, i + p.texto.length + 2);
    textoOriginal = textoOriginal.slice(i + p.texto.length);
    return /^[.!?…,;:]/.test(depois);
  };
  for (const p of palavras) {
    atual.push(p);
    const quebra = fimDeFrase(p);
    if ((!frase && atual.length >= porVez) || quebra) {
      grupos.push({ palavras: atual, inicio: atual[0].inicio, fim: atual[atual.length - 1].fim });
      atual = [];
    }
  }
  if (atual.length) grupos.push({ palavras: atual, inicio: atual[0].inicio, fim: atual[atual.length - 1].fim });
  return grupos;
}

export const Legenda: React.FC<{
  config: TLegenda;
  estilo: Estilo;
  palavras: Palavra[]; // tempos já contados do começo da cena
  texto: string;
}> = ({ config, estilo, palavras, texto }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const molde = useContext(ContextoMolde);
  const t = frame / fps;
  if (config.modo === 'desligada' || !palavras.length) return null;

  const porVez = config.modo === 'palavra' ? 1 : Math.max(1, config.palavrasPorVez);
  const grupos = agrupar(palavras, porVez, config.modo === 'frase' || config.modo === 'editorial', texto);

  // o grupo fica na tela até o próximo começar (se a pausa for curta)
  let ativo: Grupo | undefined;
  for (let i = 0; i < grupos.length; i++) {
    const g = grupos[i];
    const proximo = grupos[i + 1];
    const ate = proximo && proximo.inicio - g.fim < 0.8 ? proximo.inicio : g.fim + 0.5;
    if (t >= g.inicio - 0.05 && t < ate) ativo = g;
  }
  if (!ativo) return null;
  if (config.modo === 'editorial') return <Editorial config={config} grupo={ativo} t={t} />;

  const f = fonte(config.fonte ?? estilo.fonte);
  const cor = config.cor ?? (config.caixa ? estilo.cores.cartaoTexto : '#FFFFFF');
  const corDestaque = config.corDestaque ?? estilo.cores.destaque;
  const entrada = spring({ frame: frame - Math.round(ativo.inicio * fps), fps, config: { damping: 14, stiffness: 200 } });

  const posicao: React.CSSProperties =
    config.posicao === 'cima'
      ? { top: SEGURO.topo + molde.topo }
      : config.posicao === 'meio'
        ? { top: 860 }
        : { bottom: SEGURO.base + 10 + (config.subir ?? 0) };

  return (
    <div
      data-peca="legenda"
      style={{
        position: 'absolute',
        // molde da série com o Miolo: a legenda de baixo fica ao lado dele, como a fala dele
        left: config.posicao === 'baixo' && molde.legenda ? molde.legenda.esquerda : SEGURO.esquerda,
        right: SEGURO.direita - (config.posicao === 'baixo' && molde.legenda ? 0 : 40),
        ...posicao,
        display: 'flex',
        justifyContent: 'center',
        transform: `scale(${0.85 + entrada * 0.15})`,
      }}
    >
      <div
        style={{
          ...f,
          fontSize: config.tamanho,
          lineHeight: 1.15,
          textAlign: 'center',
          textTransform: config.maiusculas ? 'uppercase' : 'none',
          color: cor,
          padding: config.caixa ? '14px 30px' : 0,
          background: config.caixa ? (config.corCaixa ?? estilo.cores.cartao) : 'transparent',
          borderRadius: config.caixa ? Math.min(estilo.cantos, 30) : 0,
          WebkitTextStroke: config.caixa || config.contorno === 0 ? undefined : `${config.contorno ?? Math.round(config.tamanho / 9)}px ${config.corContorno ?? '#000'}`,
          paintOrder: 'stroke fill',
          maxWidth: '100%',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          columnGap: '0.3em',
        }}
      >
        {ativo.palavras.map((p, i) => {
          // acende só a última palavra que começou (até a próxima começar)
          const atual = ativo!.palavras.reduce((a, w, k) => (t >= w.inicio ? k : a), -1);
          const falando = i === atual && t < (ativo!.palavras[i + 1]?.inicio ?? p.fim + 0.3);
          const jaFoi = t >= p.inicio;
          const destacar = config.modo === 'palavra' || falando;
          return (
            <span
              key={i}
              style={{
                color: destacar ? (config.caixa && !config.corDestaque ? estilo.cores.contorno : corDestaque) : cor,
                background: destacar && config.caixa ? (config.corDestaque ? undefined : estilo.cores.destaque) : undefined,
                borderRadius: 10,
                padding: destacar && config.caixa ? "0 10px" : undefined,
                opacity: config.modo === 'frase' && !jaFoi ? 0.55 : 1,
                display: 'inline-block',
                transform: falando && config.modo !== 'palavra' ? 'scale(1.06)' : undefined,
              }}
            >
              {p.texto}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Legenda editorial (como nas referências): a frase no terço de cima, letra pequena e escura;
 * cada palavra surge, de desfocada para nítida, quando é falada; as palavras que estavam entre
 * *asteriscos* na narração saem numa serifada itálica cor de terracota, um pouco maiores.
 */
const Editorial: React.FC<{ config: TLegenda; grupo: Grupo; t: number }> = ({ config, grupo, t }) => {
  const molde = useContext(ContextoMolde);
  const normal = fonteVariante(config.fonte ?? 'Inter', '700');
  const destaque = fonteVariante(config.fonteDestaque ?? 'Playfair Display', '700', 'italic');
  const cor = config.cor ?? '#2b2622';
  const corDestaque = config.corDestaque ?? '#c0583a';
  const posicao: React.CSSProperties =
    config.posicao === 'baixo' ? { bottom: SEGURO.base + 10 + (config.subir ?? 0) } : config.posicao === 'meio' ? { top: 860 } : { top: SEGURO.topo + molde.topo + 10 };
  return (
    <div data-peca="legenda" style={{ position: 'absolute', left: config.posicao === 'baixo' && molde.legenda ? molde.legenda.esquerda : SEGURO.esquerda + 20, right: SEGURO.direita - 20, ...posicao, display: 'flex', justifyContent: 'center' }}>
      <div
        style={{
          fontSize: config.tamanho,
          lineHeight: 1.22,
          textAlign: 'center',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'baseline',
          columnGap: '0.26em',
          maxWidth: '100%',
        }}
      >
        {grupo.palavras.map((p, i) => {
          const v = Math.max(0, Math.min(1, (t - p.inicio + 0.04) / 0.28));
          const e = 1 - Math.pow(1 - v, 3);
          return (
            <span
              key={i}
              style={{
                ...(p.destaque ? destaque : normal),
                color: p.destaque ? corDestaque : cor,
                fontSize: p.destaque ? '1.14em' : '1em',
                display: 'inline-block',
                opacity: e,
                filter: e < 1 ? `blur(${(1 - e) * 9}px)` : undefined,
                transform: `translateY(${(1 - e) * 14}px)`,
                textShadow: '0 0 3px rgba(255,248,238,0.95), 0 0 10px rgba(255,248,238,0.85), 0 1px 22px rgba(255,248,238,0.75)',
              }}
            >
              {p.texto}
            </span>
          );
        })}
      </div>
    </div>
  );
};
