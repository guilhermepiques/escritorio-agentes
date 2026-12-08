// Peça "desenho": um desenho em traço branco que se desenha na tela (chuteira, prancheta,
// braçadeira, cartão amarelo, placar, janela, estrela). Ver desenhos.tsx.
import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { clamp } from '../util';
import { Desenho as Arte, type NomeDesenho } from './desenhos';

type Dados = {
  nome: NomeDesenho;
  tamanho?: number; // px (padrão 320)
  cor?: string;
  duracaoTraco?: number; // s para o traço se desenhar (padrão 0,9)
  extraEm?: number; // começa a animação própria (jogada na prancheta, rachadura na janela)
  extraDur?: number;
  girar?: boolean; // gira em volta do eixo vertical (braçadeira girando)
  flutuar?: boolean;
};

export const DesenhoPeca: React.FC<PropsPeca<Dados>> = ({ dados, estilo, continua }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const ini = dados.entraEm ?? 0;
  const p = continua ? 1 : interpolate(t, [ini, ini + (dados.duracaoTraco ?? 0.9)], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const ex = dados.extraEm !== undefined ? interpolate(t, [dados.extraEm, dados.extraEm + (dados.extraDur ?? 1.2)], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) }) : 0;
  const tam = dados.tamanho ?? 320;
  const giro = dados.girar ? Math.cos(t * 1.6) : 1;
  const sobe = dados.flutuar === false ? 0 : Math.sin(t * 1.8) * 8;
  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <svg width={tam} height={tam} viewBox="0 0 200 200" style={{ overflow: 'visible', transform: `translateY(${sobe}px) scaleX(${0.35 + 0.65 * Math.abs(giro)})`, filter: 'drop-shadow(0 10px 18px rgba(0,0,0,0.45))' }}>
        <Arte nome={dados.nome} p={p} t={t} cor={dados.cor ?? '#ffffff'} destaque={estilo.cores.destaque} extra={ex} />
      </svg>
    </div>
  );
};
