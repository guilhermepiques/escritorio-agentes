// Alfinete que cai num lugar do mapa (cenário ou qualquer fundo) com o nome escrito à mão ao lado.
// Peça solta: "ponto" é onde a ponta do alfinete crava. Toca "gota" ao cravar.
import React from 'react';
import { Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { fonteVariante } from '../estilos/fontes';
import { clamp } from '../util';
import type { Px } from './soltas';

type Dados = { nome: string; detalhe?: string; lado?: 'direita' | 'esquerda'; cor?: string; corTexto?: string; tamanho?: number; som?: string; _px?: Px[] };

export const Alfinete: React.FC<PropsPeca<Dados>> = ({ dados, volumeEfeitos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const ini = dados.entraEm ?? 0;
  const p = dados._px?.[0];
  if (!p || t < ini) return null;
  const cai = spring({ frame: frame - Math.round(ini * fps), fps, config: { damping: 12, stiffness: 180 } });
  const texto = interpolate(t, [ini + 0.2, ini + 0.5], [0, 1], clamp);
  const cor = dados.cor ?? '#FF5A3C';
  const tam = dados.tamanho ?? 60;
  const esq = dados.lado === 'esquerda';
  const som = dados.som ?? 'gota';
  return (
    <>
      <svg style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }} width={1080} height={1920}>
        <ellipse cx={p.x} cy={p.y} rx={16 * cai} ry={6 * cai} fill="#000" opacity={0.45} />
        <circle cx={p.x} cy={p.y} r={10 + 30 * Math.max(0, 1 - (t - ini) / 0.6)} fill="none" stroke={cor} strokeWidth={3} opacity={Math.max(0, 1 - (t - ini) / 0.6)} />
        <g transform={`translate(${p.x} ${p.y - (1 - cai) * 160})`}>
          <line x1={0} y1={0} x2={0} y2={-46} stroke="#d9dde3" strokeWidth={5} strokeLinecap="round" />
          <circle cx={0} cy={-60} r={22} fill={cor} stroke="#050A18" strokeWidth={4} />
          <circle cx={-7} cy={-67} r={7} fill="#fff" opacity={0.6} />
        </g>
      </svg>
      <div
        style={{
          position: 'absolute',
          top: p.y - 64 - tam * 0.6,
          ...(esq ? { right: 1080 - p.x + 40 } : { left: p.x + 40 }),
          ...fonteVariante('Caveat', '700'),
          fontSize: tam,
          lineHeight: 1,
          color: dados.corTexto ?? '#ffffff',
          opacity: texto,
          whiteSpace: 'nowrap',
          textShadow: '0 0 6px #050A18, 0 0 14px #050A18, 0 2px 0 #050A18',
          textAlign: esq ? 'right' : 'left',
        }}
      >
        {dados.nome}
        {dados.detalhe ? <div style={{ fontSize: tam * 0.62, color: '#FFB547' }}>{dados.detalhe}</div> : null}
      </div>
      {som !== 'nenhum' ? (
        <Sequence from={Math.round((ini + 0.12) * fps)} layout="none">
          <Audio src={staticFile(`sons/${som}.wav`)} volume={volumeEfeitos * 0.8} />
        </Sequence>
      ) : null}
    </>
  );
};
