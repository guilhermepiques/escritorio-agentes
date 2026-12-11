import React from 'react';
import { Audio, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { fonte } from '../estilos/fontes';
import { aleatorio, clamp } from '../util';
import { EsferaBandeira } from './brasil-desenho';

// Selo Nacional: desenho NOSSO, simplificado. A esfera da bandeira dentro de um anel com
// "REPÚBLICA FEDERATIVA DO BRASIL". Sai como carimbo de tinta (ou colorido) e "bate" em
// carimbaEm; com `documento`, bate num papel (diploma, certidão) que aparece antes.
type Dados = {
  tamanho?: number; // diâmetro do selo em px (padrão 380; 300 sobre o documento)
  carimbaEm?: number; // o selo bate (de cima, 130% → 100%, tremor) — sem ele, já aparece
  colorido?: boolean; // padrão: tinta de uma cor só
  cor?: string; // cor da tinta (padrão azul-tinta)
  angulo?: number; // graus (padrão -8)
  /** papel por baixo: { "titulo": "DIPLOMA", "linhas": 4, "nome": "Fulano de Tal" } */
  documento?: { titulo?: string; linhas?: number; nome?: string };
  som?: string;
};

const TINTA = '#1F3A93';

export const SeloNacional: React.FC<PropsPeca<Dados>> = ({ dados, estilo, volumeEfeitos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const doc = dados.documento;
  const D = dados.tamanho ?? (doc ? 300 : 380);
  const cor = dados.cor ?? TINTA;
  const colorido = dados.colorido === true;
  const id = `sn${Math.round(D)}`;
  const f = fonte(estilo.fonteApoio);

  const c = dados.carimbaEm;
  const x = c === undefined ? 1 : t - c;
  const visivel = c === undefined || x >= 0;
  const bate = c === undefined ? 1 : interpolate(x, [0, 0.15], [1.35, 1], clamp);
  const cai = c === undefined ? 0 : interpolate(x, [0, 0.15], [-160, 0], clamp);
  const tremor = c !== undefined && x > 0.15 && x < 0.45 ? Math.sin(x * 90) * 7 * (1 - (x - 0.15) / 0.3) : 0;
  const aparece = c === undefined ? 1 : interpolate(x, [0, 0.05], [0, 1], clamp);
  const tinta = colorido ? undefined : cor;

  // viewBox do selo: 0..20 (centro 10,10); a esfera da bandeira tem centro (10,7) e raio 3,5 → escala
  const esc = 6.2 / 3.5;
  const falhas = Array.from({ length: 70 }, (_, i) => ({ x: 1 + aleatorio(i + 5) * 18, y: 1 + aleatorio(i + 77) * 18, r: 0.05 + aleatorio(i + 13) * 0.18 }));

  const selo = (
    <svg width={D} height={D} viewBox="0 0 20 20" style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <path id={`${id}-anel`} d="M10 18.1 a8.1 8.1 0 1 1 0 -16.2 a8.1 8.1 0 1 1 0 16.2" />
        <mask id={`${id}-falhas`}>
          <rect x={0} y={0} width={20} height={20} fill="#fff" />
          {!colorido && falhas.map((q, i) => <ellipse key={i} cx={q.x} cy={q.y} rx={q.r} ry={q.r * 1.8} fill="#000" opacity={0.85} />)}
        </mask>
      </defs>
      <g mask={`url(#${id}-falhas)`} opacity={colorido ? 1 : 0.88}>
        <circle cx={10} cy={10} r={9.7} fill={colorido ? '#FFF6D5' : 'none'} stroke={tinta ?? '#B8860B'} strokeWidth={0.45} />
        <circle cx={10} cy={10} r={6.55} fill="none" stroke={tinta ?? '#B8860B'} strokeWidth={0.25} />
        <text fontSize={1.45} fontWeight={900} fill={tinta ?? '#002776'} style={{ ...f, letterSpacing: 0.12 }}>
          <textPath href={`#${id}-anel`} startOffset="50%" textAnchor="middle" dominantBaseline="central">
            REPÚBLICA FEDERATIVA DO BRASIL
          </textPath>
        </text>
        {[-1, 1].map((s) => (
          <circle key={s} cx={10 + s * 3.2} cy={10 + 7.6} r={0.35} fill={tinta ?? '#002776'} />
        ))}
        <g transform={`translate(10 10) scale(${esc}) translate(-10 -7)`}>
          <EsferaBandeira idBase={id} monocromatico={tinta} fonteLetra={f} />
        </g>
      </g>
    </svg>
  );

  const carimbo = visivel ? (
    <div style={{ opacity: aparece, transform: `translate(${tremor}px, ${cai}px) rotate(${dados.angulo ?? -8}deg) scale(${bate})` }}>{selo}</div>
  ) : (
    <div style={{ width: D, height: D }} />
  );

  const som =
    dados.som !== 'nenhum' && c !== undefined ? (
      <Sequence from={Math.round(c * fps)} layout="none">
        <Audio src={staticFile('sons/batida.wav')} volume={volumeEfeitos} />
      </Sequence>
    ) : null;

  if (!doc) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        {carimbo}
        {som}
      </div>
    );
  }

  const Wp = 700;
  const Hp = 520;
  const linhas = doc.linhas ?? 4;
  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <div style={{ position: 'relative', width: Wp, height: Hp, background: '#FFF8E7', borderRadius: 14, boxShadow: '0 16px 36px rgba(0,0,0,0.3)', border: '10px double #C9A227' }}>
        <div style={{ ...f, position: 'absolute', top: 34, left: 0, right: 0, textAlign: 'center', fontSize: 64, fontWeight: 900, color: '#3E2C12', letterSpacing: 6 }}>{doc.titulo ?? 'DIPLOMA'}</div>
        {doc.nome && <div style={{ ...f, position: 'absolute', top: 128, left: 0, right: 0, textAlign: 'center', fontSize: 40, color: '#5A4520', fontStyle: 'italic' }}>{doc.nome}</div>}
        {Array.from({ length: linhas }, (_, i) => (
          <div key={i} style={{ position: 'absolute', left: 60, width: i === linhas - 1 ? 300 : 580, top: (doc.nome ? 205 : 160) + i * 52, height: 8, borderRadius: 4, background: '#D9CBA6' }} />
        ))}
        <div style={{ position: 'absolute', left: 60, bottom: 54, width: 200, height: 4, background: '#5A4520' }} />
        <div style={{ position: 'absolute', right: 30, bottom: 24 }}>{carimbo}</div>
      </div>
      {som}
    </div>
  );
};
