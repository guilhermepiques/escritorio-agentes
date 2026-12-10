import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { TransitionSeries, linearTiming, type TransitionPresentation } from '@remotion/transitions';
import { clockWipe } from '@remotion/transitions/clock-wipe';
import { cube } from '@remotion/transitions/cube';
import { fade } from '@remotion/transitions/fade';
import { flip } from '@remotion/transitions/flip';
import { iris } from '@remotion/transitions/iris';
import { pushCut } from '@remotion/transitions/push-cut';
import { slide } from '@remotion/transitions/slide';
import { wipe } from '@remotion/transitions/wipe';
import type { PropsVideo } from './tipos';
import { Cena } from './Cena';
import { ContextoEmoji3D } from './EmojiArte';
import { fonte } from './estilos/fontes';
import { Conferencia, type ConfigConferencia } from './Conferencia';
import { CamadaMiolo } from './Miolo';
import { CamadaSerie, ContextoMolde } from './Serie';

/** Transições oficiais do Remotion: a cena nova entra por cima da anterior (0,4 s de sobreposição). */
export const QUADROS_TRANSICAO = 12;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TRANSICOES: Record<string, () => TransitionPresentation<any>> = {
  cortina: () => wipe({ direction: 'from-left' }),
  'cortina-diagonal': () => wipe({ direction: 'from-top-left' }),
  empurrar: () => slide({ direction: 'from-right' }),
  'empurrar-cima': () => slide({ direction: 'from-bottom' }),
  virar: () => flip({ direction: 'from-right' }),
  cubo: () => cube({ direction: 'from-right' }),
  relogio: () => clockWipe({ width: 1080, height: 1920 }),
  iris: () => iris({ width: 1080, height: 1920 }),
  dissolver: () => fade(),
  soco: () => pushCut(),
};

/** Transições que movem a imagem (as outras só revelam): com "desfoque": "tudo" ganham motion blur. */
const TRANSICOES_QUE_ANDAM = ['empurrar', 'empurrar-cima', 'virar', 'cubo']; // o "soco" é um corte: rastro nele só adianta o pulo

/** Motion blur nas transições entre cenas: só nos quadros das janelas, o resto passa limpo. */
const DesfoqueTransicoes: React.FC<{ janelas: Array<[number, number]>; children: React.ReactNode }> = ({ janelas, children }) => {
  const frame = useCurrentFrame();
  const dentro = janelas.some(([a, b]) => frame >= a - 1 && frame < b);
  return (
    <CameraMotionBlur samples={dentro ? 6 : 0} shutterAngle={180}>
      {children}
    </CameraMotionBlur>
  );
};

export const Video: React.FC<PropsVideo & { textos?: string[]; conferir?: ConfigConferencia }> = ({ cenas, legenda, volumes, textos, emoji3d, conferir, mascote, serie, molde }) => {
  const { fps } = useVideoConfig();
  // carrega as fontes usadas antes do primeiro quadro
  cenas.forEach((c) => {
    fonte(c.estilo.fonte);
    fonte(c.estilo.fonteApoio);
  });
  if (legenda.fonte) fonte(legenda.fonte);

  // janelas de motion blur das transições (quadros do vídeo) e, por cena, os quadros em que a cena não desfoca sozinha
  const janelas: Array<[number, number]> = [];
  const bloqueios: Array<Array<[number, number]>> = cenas.map(() => []);
  const quadrosDe = cenas.map((cena) => {
    const de = Math.round(cena.inicio * fps);
    return Math.max(QUADROS_TRANSICAO + 1, Math.round((cena.inicio + cena.duracao) * fps) - de);
  });
  cenas.forEach((cena, i) => {
    if (i === 0 || conferir || cena.desfoque !== 'tudo' || !TRANSICOES_QUE_ANDAM.includes(cena.entrada)) return;
    if (cena.palco3d || cenas[i - 1].palco3d) return; // o 3D desenhado várias vezes por quadro pesa demais
    const de = Math.round(cena.inicio * fps);
    janelas.push([de, de + QUADROS_TRANSICAO]);
    bloqueios[i].push([0, QUADROS_TRANSICAO]);
    bloqueios[i - 1].push([quadrosDe[i - 1] - QUADROS_TRANSICAO, quadrosDe[i - 1]]);
  });

  const itens: React.ReactNode[] = [];
  cenas.forEach((cena, i) => {
    const de = Math.round(cena.inicio * fps);
    const quadros = Math.max(QUADROS_TRANSICAO + 1, Math.round((cena.inicio + cena.duracao) * fps) - de);
    const transicao = i > 0 ? TRANSICOES[cena.entrada] : undefined;
    if (transicao) {
      itens.push(
        <TransitionSeries.Transition key={`t${i}`} presentation={transicao()} timing={linearTiming({ durationInFrames: QUADROS_TRANSICAO })} />,
      );
    }
    itens.push(
      <TransitionSeries.Sequence key={`c${i}`} durationInFrames={quadros}>
        <Cena indice={i} cena={cena} legenda={cena.legenda === false ? { ...legenda, modo: 'desligada' } : cena.legenda ? { ...legenda, ...cena.legenda } : legenda} volumes={volumes} inicioGlobal={de} textoNarracao={textos?.[i] ?? ''} bloqueios={bloqueios[i]} semDesfoque={!!conferir} />
      </TransitionSeries.Sequence>,
    );
  });

  return (
    <ContextoEmoji3D.Provider value={emoji3d ?? {}}>
      <ContextoMolde.Provider value={molde ?? { topo: 0, base: 0 }}>
      <AbsoluteFill style={{ background: '#000' }}>
        {janelas.length ? (
          <DesfoqueTransicoes janelas={janelas}>
            <TransitionSeries>{itens}</TransitionSeries>
          </DesfoqueTransicoes>
        ) : (
          <TransitionSeries>{itens}</TransitionSeries>
        )}
        {serie ? <CamadaSerie serie={serie} cenas={cenas} /> : null}
        {mascote ? <CamadaMiolo cenas={cenas} config={mascote} /> : null}
        {conferir ? <Conferencia config={conferir} /> : null}
      </AbsoluteFill>
      </ContextoMolde.Provider>
    </ContextoEmoji3D.Provider>
  );
};
