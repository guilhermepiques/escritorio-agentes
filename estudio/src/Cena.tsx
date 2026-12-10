import React, { useContext } from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Cena as TCena, Legenda as TLegenda, Peca } from './tipos';
import { Fundo } from './Fundo';
import { Palco3D } from './palco3d/Palco3D';
import { Legenda } from './Legenda';
import { REGISTRO } from './pecas';
import { SEGURO, clamp, useEntrada } from './util';
import { projetar } from './palco3d/camera';
import { PECAS_DE_PONTO, ehSolta, type Px } from './pecas/soltas';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { ALTURA, LARGURA, poseCamera2D, projetar2D, transformCamera } from './camera2d';
import { Cenario } from './cenarios';
import { NoCenario, type ConfigNoCenario } from './NoCenario';
import { ContextoMolde } from './Serie';

type V3 = [number, number, number];

/** Pontos da peça solta, em pixels, no quadro atual (âncoras 3D acompanham a câmera). */
function usePontos(peca: Peca, cena: TCena): Px[] {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  // com câmera 2D, o "ponto" é um lugar do mundo e acompanha a câmera (a não ser com "fixo": true)
  const pose = cena.camera2d && !peca.fixo ? poseCamera2D(cena.camera2d, t) : null;
  const tela = (pt: [number, number]): Px => (pose ? { ...projetar2D(pose, pt), visivel: true } : { x: pt[0] * width, y: pt[1] * height, visivel: true });
  const tres = (pt: V3): Px => (cena.palco3d ? projetar(cena.palco3d, t, pt, width, height) : { x: 0, y: 0, visivel: false });
  if (peca.ancoras) return (peca.ancoras as V3[]).map(tres);
  if (peca.ancora) return [tres(peca.ancora as V3)];
  if (peca.pontos) return (peca.pontos as [number, number][]).map(tela);
  if (peca.ponto) return [tela(peca.ponto as [number, number])];
  return [];
}

/** Peça solta: desenhada sobre a tela inteira (anotação, X, alvo) ou centrada no ponto (etiqueta, texto...). */
const PecaSolta: React.FC<{ peca: Peca; cena: TCena; volumeEfeitos: number; dono: string }> = ({ peca, cena, volumeEfeitos, dono }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pontos = usePontos(peca, cena);
  const saida = peca.saiEm !== undefined ? interpolate(frame, [peca.saiEm * fps, peca.saiEm * fps + 6], [1, 0], clamp) : 1;
  if (PECAS_DE_PONTO.includes(peca.tipo)) {
    const Comp = REGISTRO[peca.tipo];
    return (
      <AbsoluteFill style={{ opacity: saida }} data-peca={dono}>
        <Comp dados={{ ...peca, _px: pontos }} estilo={cena.estilo} duracaoCena={cena.duracao} volumeEfeitos={volumeEfeitos} continua={false} />
      </AbsoluteFill>
    );
  }
  const p = pontos[0];
  if (!p) return null;
  // no mundo da câmera 2D a peça cresce e gira junto com o zoom
  const pose = cena.camera2d && !peca.fixo && peca.ponto ? poseCamera2D(cena.camera2d, frame / fps) : null;
  const largura = typeof peca.larguraSolta === 'number' ? peca.larguraSolta : 900;
  return (
    <div data-peca={dono} style={{ position: 'absolute', left: p.x, top: p.y, width: largura, marginLeft: -largura / 2, transform: `translateY(-50%)${pose ? ` rotate(${pose.giro}deg) scale(${pose.zoom})` : ''}` }}>
      <PecaAnimada peca={peca} cena={cena} volumeEfeitos={volumeEfeitos} />
    </div>
  );
};

/** Uma peça com a entrada animada e a saída (saiEm), conforme o estilo. */
const PecaAnimada: React.FC<{ peca: Peca; cena: TCena; volumeEfeitos: number; dono?: string }> = ({ peca, cena, volumeEfeitos, dono }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // numa cena "continua" as peças já estão no lugar, exceto as que têm `entraEm` (entram nesse momento)
  const continua = cena.entrada === 'continua' && peca.entraEm === undefined;
  const animacao = (peca.animacao as TCena['estilo']['animacao']) ?? cena.estilo.animacao;
  const semEntrada = continua || peca.animacao === 'nenhuma'; // 'nenhuma': a peça cuida da própria entrada
  const entrada = useEntrada(animacao, peca.entraEm ?? 0, semEntrada);
  const Comp = REGISTRO[peca.tipo];
  const saida = peca.saiEm !== undefined ? interpolate(frame, [peca.saiEm * fps, peca.saiEm * fps + 6], [1, 0], clamp) : 1;
  if (!Comp) {
    return <div style={{ background: '#fff', color: 'red', fontSize: 50, padding: 20 }}>PEÇA DESCONHECIDA: {peca.tipo}</div>;
  }
  return (
    <div data-peca={dono} style={{ width: '100%', marginTop: peca.margemTopo as number | undefined, marginLeft: peca.margemEsquerda as number | undefined, ...entrada, opacity: (entrada.opacity as number | undefined ?? 1) * saida }}>
      {peca.noCenario ? (
        <NoCenario config={peca.noCenario as true | ConfigNoCenario} cena={cena}>
          <Comp dados={peca} estilo={cena.estilo} duracaoCena={cena.duracao} volumeEfeitos={volumeEfeitos} continua={continua} />
        </NoCenario>
      ) : (
        <Comp dados={peca} estilo={cena.estilo} duracaoCena={cena.duracao} volumeEfeitos={volumeEfeitos} continua={continua} />
      )}
    </div>
  );
};

/** Nome da peça nos avisos da conferência de texto (Conferencia.tsx). */
const donoPeca = (peca: Peca, i: number) => `peça ${i + 1} (${peca.tipo})`;

type PropsCena = {
  indice?: number;
  cena: TCena;
  legenda: TLegenda;
  volumes: { narracao: number; efeitos: number };
  inicioGlobal: number;
  textoNarracao: string;
  /** Quadros (da cena) em que o motion blur fica com o Video (transição entre cenas): aqui não desfoca. */
  bloqueios?: Array<[number, number]>;
  /** Sem motion blur (a conferência de texto mede o quadro limpo). */
  semDesfoque?: boolean;
};

/** O que se vê da cena num quadro. Tudo sai do quadro atual: o motion blur desenha de novo em instantes vizinhos. */
const Visual: React.FC<PropsCena> = ({ cena, legenda, volumes, inicioGlobal, textoNarracao }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // transição de entrada da cena inteira
  const p = interpolate(frame, [0, 8], [0, 1], clamp);
  let transicao: React.CSSProperties = {};
  if (cena.entrada === 'deslizar') transicao = { transform: `translateX(${(1 - p) * 1080}px)` };
  if (cena.entrada === 'subir') transicao = { transform: `translateY(${(1 - p) * 1920}px)` };
  if (cena.entrada === 'zoom') transicao = { transform: `scale(${interpolate(p, [0, 1], [0.6, 1])})`, opacity: p };

  // espaço reservado para a legenda e para o molde da série (selo no topo, Miolo embaixo)
  const molde = useContext(ContextoMolde);
  const alturaLegenda = legenda.modo === 'desligada' || !cena.narracao ? 0 : Math.round(legenda.tamanho * 2.5 + 40 + (legenda.subir ?? 0));
  const area: React.CSSProperties = {
    position: 'absolute',
    left: SEGURO.esquerda,
    right: SEGURO.direita,
    top: SEGURO.topo + molde.topo + (legenda.posicao === 'cima' ? alturaLegenda : 0),
    // com o Miolo, a legenda de baixo fica ao lado dele (dentro do espaço já reservado para ele)
    bottom: Math.max(SEGURO.base + (legenda.posicao === 'baixo' && !molde.legenda ? alturaLegenda : 0), molde.base),
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 44,
  };

  const pose = poseCamera2D(cena.camera2d, frame / fps);
  let fundo: React.ReactNode;
  if (cena.palco3d) fundo = <Palco3D palco={cena.palco3d} />;
  else if (cena.cenario) fundo = <Cenario cenario={cena.cenario} estilo={cena.estilo} pose={pose} inicioGlobal={inicioGlobal} />;
  else if (cena.camera2d) {
    // fundo de padrão com câmera: desenhado maior que a tela, andando na metade da velocidade
    fundo = (
      <AbsoluteFill style={{ transformOrigin: '0 0', transform: transformCamera(pose, 0.5) }}>
        <div style={{ position: 'absolute', left: -216, top: -384, width: 1512, height: 2688 }}>
          <Fundo estilo={cena.estilo} inicioGlobal={inicioGlobal} />
        </div>
      </AbsoluteFill>
    );
  } else fundo = <Fundo estilo={cena.estilo} inicioGlobal={inicioGlobal} />;
  const pilha = (
    <div style={area}>
      {cena.pecas.map((peca, i) => (ehSolta(peca) ? null : <PecaAnimada key={i} peca={peca} cena={cena} volumeEfeitos={volumes.efeitos} dono={donoPeca(peca, i)} />))}
    </div>
  );

  const em = cena.narracao?.em ?? 0;
  const palavras = (cena.narracao?.palavras ?? []).map((w) => ({ ...w, inicio: w.inicio + em, fim: w.fim + em }));

  return (
    <AbsoluteFill style={transicao}>
      {fundo}
      {cena.camera2d?.pecas ? <AbsoluteFill style={{ transformOrigin: '0 0', transform: transformCamera(pose) }}>{pilha}</AbsoluteFill> : pilha}
      {cena.pecas.map((peca, i) => (ehSolta(peca) ? <PecaSolta key={i} peca={peca} cena={cena} volumeEfeitos={volumes.efeitos} dono={donoPeca(peca, i)} /> : null))}
      <Legenda config={legenda} estilo={cena.estilo} palavras={palavras} texto={textoNarracao} />
    </AbsoluteFill>
  );
};

/** Entradas da própria cena que andam (as transições entre cenas ficam no Video.tsx). */
const ENTRADAS_QUE_ANDAM = ['deslizar', 'subir', 'zoom'];

/** A cena desfoca algum quadro? (decidido uma vez por cena, para a árvore não mudar de forma entre quadros) */
export function cenaDesfoca(cena: TCena): boolean {
  if (cena.palco3d || cena.desfoque === false) return false;
  return !!cena.camera2d || (cena.desfoque === 'tudo' && ENTRADAS_QUE_ANDAM.includes(cena.entrada));
}

/** Quantas amostras de motion blur este quadro pede (0 = quadro limpo). */
function amostrasDesfoque(cena: TCena, frame: number, fps: number, bloqueios: Array<[number, number]> = []): number {
  // as amostras olham até 1 quadro à frente: por isso o "- 1" e o "1,5" abaixo
  if (bloqueios.some(([a, b]) => frame >= a - 1 && frame < b)) return 0;
  if (cena.desfoque === 'tudo' && ENTRADAS_QUE_ANDAM.includes(cena.entrada) && frame < 8) return 6;
  if (!cena.camera2d || cena.desfoque === false) return 0;
  const t = frame / fps;
  const dt = 1 / fps;
  // corte seco: pula limpo, sem rastro entre os dois lugares
  if (cena.camera2d.pontos.some((k) => k.corte && k.em > t - dt && k.em <= t + 1.5 * dt)) return 0;
  const p = poseCamera2D(cena.camera2d, t);
  const q = poseCamera2D(cena.camera2d, t + dt);
  // quanto a imagem anda até o próximo quadro, em pixels (zoom e giro medidos na borda da tela)
  const anda =
    Math.abs(Math.log(q.zoom / p.zoom)) * 1100 +
    Math.hypot((q.x - p.x) * LARGURA * p.zoom, (q.y - p.y) * ALTURA * p.zoom) +
    (Math.abs(q.giro - p.giro) * Math.PI * 1100) / 180 +
    Math.hypot(q.dx - p.dx, q.dy - p.dy);
  if (anda < 6 || anda > 250) return 0; // parado demais, ou um pulo (corte sem "corte": true)
  return anda < 20 ? 4 : 6;
}

export const Cena: React.FC<PropsCena> = (props) => {
  const { indice, cena, volumes, bloqueios, semDesfoque } = props;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const flash = cena.entrada === 'piscar' ? interpolate(frame, [0, 6], [0.9, 0], clamp) : 0;
  const em = cena.narracao?.em ?? 0;

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }} data-cena={indice}>
      {!semDesfoque && cenaDesfoca(cena) ? (
        <CameraMotionBlur samples={amostrasDesfoque(cena, frame, fps, bloqueios)} shutterAngle={180}>
          <Visual {...props} />
        </CameraMotionBlur>
      ) : (
        <Visual {...props} />
      )}
      {flash > 0 ? <AbsoluteFill style={{ background: '#fff', opacity: flash }} /> : null}
      {cena.narracao ? (
        <Sequence from={Math.round(em * fps)} layout="none">
          <Audio src={staticFile(cena.narracao.arquivo)} volume={volumes.narracao} startFrom={Math.round((cena.narracao.corte ?? 0) * fps)} />
        </Sequence>
      ) : null}
      {cena.efeitos.map((e, i) => (
        <Sequence key={i} from={Math.round(e.em * fps)} layout="none">
          <Audio src={staticFile(`sons/${e.som}.wav`)} volume={(e.volume ?? 1) * volumes.efeitos} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
