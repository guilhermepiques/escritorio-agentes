import React from 'react';
import { Composition } from 'remotion';
import { Corte, type PropsCorte } from './Corte';

const exemplo: PropsCorte = {
  fonte: 'fonte.mp4',
  largura: 1920,
  altura: 1080,
  duracao: 4,
  segmentos: [{ de: 0, ate: 4, modo: 'quadro', x: 0.5 }],
  palavras: [],
  gancho: { texto: 'Exemplo de gancho', ate: 3 },
};

export const RaizCorte: React.FC = () => (
  <Composition
    id="Corte"
    component={Corte as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={120}
    defaultProps={exemplo as unknown as Record<string, unknown>}
    calculateMetadata={({ props }) => ({
      durationInFrames: Math.max(1, Math.floor(((props as unknown as PropsCorte).duracao ?? 4) * 30)),
    })}
  />
);
