import React from 'react';
import { AbsoluteFill, Audio, OffthreadVideo, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Legenda } from '../Legenda';
import { fonte } from '../estilos/fontes';
import { SEGURO } from '../util';
import atalhos from '../estilos/atalhos.json';
import type { Estilo, Legenda as TLegenda, Palavra } from '../tipos';

/** Uma tomada do corte: "cheio" = quem fala em tela cheia (x, y = centro do rosto, 0 a 1; zoom de 0,6 a 1,4:
 *  1 = altura inteira; menos que 1 = mais ambiente, com faixas desfocadas em cima e embaixo);
 *  "quadro" = o quadro horizontal inteiro no meio, com o próprio vídeo desfocado atrás. */
export type Segmento = { de: number; ate: number; modo: 'cheio' | 'quadro'; x: number; y?: number; zoom?: number };

export type PropsCorte = {
  fonte: string; // arquivo do trecho (copiado para a pasta pública)
  largura: number; // tamanho do vídeo de origem
  altura: number;
  duracao: number;
  segmentos: Segmento[];
  palavras: Palavra[]; // tempos contados do começo do trecho
  gancho: { texto: string; ate: number }; // ate: até quando o gancho fica (s); -1 = o vídeo todo
  legenda?: Partial<TLegenda>;
  // zoom dinâmico: "pulos" = cortes de pausa (alterna 100% / 112%); "enfases" = picos de volume (aproxima e volta)
  zooms?: { pulos: number[]; enfases: number[] };
  capa?: { em: number; opcoes?: number[] }; // momento usado na capa (e outras boas opções, para o Edu escolher)
  modoCapa?: boolean; // renderizando a capa: gancho fixo, sem legenda
};

/** Quanto a mais de zoom no instante t (1 = nada). */
function zoomDinamico(t: number, seg: Segmento, z?: PropsCorte['zooms']): number {
  if (!z) return 1;
  // pulos: a cada corte de pausa dentro da mesma tomada, alterna entre normal e 6% mais perto
  // (era 12%: aperto demais no rosto, dono 15/12)
  const pulos = z.pulos.filter((x) => x > seg.de + 0.01 && x <= t).length;
  const base = pulos % 2 === 1 ? 1.06 : 1;
  // ênfase: aproxima 15% em 0,18 s, segura e volta em 0,35 s
  let extra = 0;
  for (const e of z.enfases) {
    const d = t - e;
    if (d < -0.02 || d > 1.6) continue;
    const sobe = Math.min(1, Math.max(0, d / 0.18));
    const desce = Math.min(1, Math.max(0, (1.6 - d) / 0.35));
    const v = Math.min(sobe, desce);
    extra = Math.max(extra, 0.15 * (1 - Math.pow(1 - v, 3)));
  }
  return base * (1 + extra);
}

// legenda dos cortes (padrão do dono, 01/12): 3 palavras por vez, a que está sendo falada em amarelo
const LEGENDA: TLegenda = {
  modo: 'karaoke',
  palavrasPorVez: 3,
  posicao: 'baixo',
  fonte: 'Montserrat',
  tamanho: 84,
  cor: '#FFFFFF',
  corDestaque: '#FFE14D',
  caixa: false,
  maiusculas: true,
  contorno: 11,
  corContorno: '#000000',
};
const AMARELO = '#FFE14D';

/** Gancho: *palavra* entre asteriscos sai em amarelo. */
function partesDoGancho(texto: string) {
  return texto.split(/(\*[^*]+\*)/).filter(Boolean).map((s) => (s.startsWith('*') && s.endsWith('*') ? { s: s.slice(1, -1), cor: AMARELO } : { s, cor: '#FFFFFF' }));
}

const ESTILO = atalhos.pop as Estilo;

export const Corte: React.FC<PropsCorte> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const seg = p.segmentos.find((s) => t >= s.de && t < s.ate) ?? p.segmentos[p.segmentos.length - 1];
  const src = staticFile(p.fonte);

  // tela cheia: o vídeo na altura de 1920 (vezes o zoom) e deslocado para o rosto ficar no meio,
  // com os olhos um pouco acima do centro. Zoom abaixo de 1 (padrão 0,85 desde 15/12: mostra mais o
  // ambiente) deixa faixas em cima e embaixo, cobertas pelo próprio vídeo desfocado; o vídeo fica no meio.
  const larguraCheia = (1920 / p.altura) * p.largura;
  const zoom = Math.max(0.6, seg.zoom ?? 1) * (p.modoCapa ? 1 : zoomDinamico(t, seg, p.zooms));
  const larguraZ = larguraCheia * zoom;
  const alturaZ = 1920 * zoom;
  const esquerda = Math.min(0, Math.max(1080 - larguraZ, 540 - seg.x * larguraZ));
  const comFaixas = alturaZ < 1919.5;
  const topo = comFaixas ? (1920 - alturaZ) / 2 : Math.min(0, Math.max(1920 - alturaZ, 1920 * 0.36 - (seg.y ?? 0.4) * alturaZ));
  // quadro: o vídeo ampliado 30% (corta um pouco das laterais) para as pessoas não ficarem pequenas
  const larguraQuadro = 1080 * 1.3;
  const alturaQuadro = (larguraQuadro / p.largura) * p.altura;

  const ganchoAte = p.gancho.ate < 0 ? p.duracao : p.gancho.ate;
  const entra = p.modoCapa ? 1 : spring({ frame, fps, config: { damping: 13, stiffness: 170 } });
  const sai = p.modoCapa || ganchoAte >= p.duracao ? 1 : 1 - spring({ frame: frame - Math.round(ganchoAte * fps), fps, config: { damping: 20, stiffness: 200 } });

  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Audio src={src} />
      {seg.modo === 'quadro' ? (
        <>
          <OffthreadVideo
            src={src}
            muted
            style={{
              position: 'absolute',
              height: 1920,
              width: larguraCheia,
              left: (1080 - larguraCheia) / 2,
              filter: 'blur(36px) brightness(0.5)',
              transform: 'scale(1.12)',
            }}
          />
          <OffthreadVideo src={src} muted style={{ position: 'absolute', width: larguraQuadro, height: alturaQuadro, left: (1080 - larguraQuadro) / 2, top: (1920 - alturaQuadro) / 2 }} />
        </>
      ) : (
        <>
          {comFaixas ? (
            <OffthreadVideo
              src={src}
              muted
              style={{
                position: 'absolute',
                height: 1920,
                width: larguraCheia,
                left: Math.min(0, Math.max(1080 - larguraCheia, 540 - seg.x * larguraCheia)),
                filter: 'blur(36px) brightness(0.5)',
                transform: 'scale(1.12)',
              }}
            />
          ) : null}
          <OffthreadVideo src={src} muted style={{ position: 'absolute', height: alturaZ, width: larguraZ, left: esquerda, top: topo }} />
        </>
      )}

      {p.gancho.texto && sai > 0.01 ? (
        <div style={{ position: 'absolute', top: SEGURO.topo - 30, left: SEGURO.esquerda - 30, right: SEGURO.direita - 60, display: 'flex', justifyContent: 'center' }}>
          <div
            style={{
              ...fonte('Montserrat'),
              fontSize: p.modoCapa ? 92 : 76,
              lineHeight: 1.08,
              textAlign: 'center',
              textTransform: 'uppercase',
              WebkitTextStroke: '12px #000',
              paintOrder: 'stroke fill',
              filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.55))',
              transform: `rotate(-2deg) scale(${(0.6 + 0.4 * entra) * (0.85 + 0.15 * sai)})`,
              opacity: Math.min(1, entra * 1.5, sai),
            }}
          >
            {partesDoGancho(p.gancho.texto).map((x, i) => (
              <span key={i} style={{ color: x.cor }}>
                {x.s}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {/* sem crédito escrito na tela (pedido do dono, 01/12): o crédito fica na legenda do post */}
      {p.modoCapa ? null : <Legenda config={{ ...LEGENDA, ...p.legenda }} estilo={ESTILO} palavras={p.palavras} texto={p.palavras.map((w) => w.texto).join(' ')} />}
    </AbsoluteFill>
  );
};
