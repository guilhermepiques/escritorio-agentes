import React from 'react';
import { Audio, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { fonteVariante } from '../estilos/fontes';
import { EmojiArte } from '../EmojiArte';
import { clamp } from '../util';
import { VERMELHO_CANETA } from './soltas';

type P2 = [number, number];
type Local = { nome: string; x: number; y: number; emoji?: string; em?: number; lado?: 'direita' | 'esquerda' | 'cima' | 'baixo' };
type Dados = {
  forma?: 'peninsula' | 'ilha' | 'costa'; // contorno da terra (padrão "peninsula", parecida com a Flórida)
  contorno?: P2[]; // ou o contorno à mão: lista de [x, y] de 0 a 1 dentro do mapa
  titulo?: string; // escrito à mão no canto do mapa
  desenharEm?: number; // s: a costa se desenha a lápis (padrão: quando a peça entra)
  locais?: Local[]; // alfinetes com nome, [x, y] de 0 a 1 dentro do mapa
  rota?: { pontos: P2[]; em?: number; duracao?: number; cor?: string }; // tracejado que anda de ponto a ponto
  largura?: number; // px (padrão 860; a altura é 1,2x)
  cores?: { papel?: string; terra?: string; mar?: string; tinta?: string };
  som?: string; // ao cair cada alfinete (padrão "gota")
};

// Contornos prontos (0 a 1). A "peninsula" lembra a Flórida: braço no alto e a península descendo à direita.
const FORMAS: Record<string, P2[]> = {
  peninsula: [
    [0.03, 0.1], [0.3, 0.1], [0.55, 0.09], [0.62, 0.07], [0.78, 0.08], [0.8, 0.16], [0.83, 0.3], [0.87, 0.43], [0.91, 0.56], [0.94, 0.68],
    [0.93, 0.79], [0.88, 0.87], [0.82, 0.9], [0.75, 0.88], [0.69, 0.81], [0.64, 0.71], [0.6, 0.6], [0.56, 0.49], [0.55, 0.39], [0.51, 0.31],
    [0.45, 0.26], [0.38, 0.23], [0.3, 0.22], [0.2, 0.21], [0.1, 0.23], [0.03, 0.22],
  ],
  ilha: [
    [0.3, 0.18], [0.52, 0.12], [0.72, 0.2], [0.84, 0.38], [0.8, 0.58], [0.86, 0.74], [0.7, 0.86], [0.48, 0.84], [0.3, 0.88], [0.16, 0.72],
    [0.2, 0.52], [0.12, 0.36],
  ],
  costa: [
    [0.0, 0.0], [0.62, 0.0], [0.58, 0.14], [0.66, 0.28], [0.6, 0.42], [0.7, 0.55], [0.64, 0.7], [0.74, 0.84], [0.7, 1.0], [0.0, 1.0],
  ],
};

/** Curva suave (Catmull-Rom) fechada passando pelos pontos. */
function suave(pts: P2[], w: number, h: number, fechado = true): string {
  const q = pts.map(([x, y]) => [x * w, y * h] as P2);
  const n = q.length;
  const at = (i: number) => (fechado ? q[(i + n) % n] : q[Math.max(0, Math.min(n - 1, i))]);
  let d = `M ${q[0][0]} ${q[0][1]}`;
  for (let i = 0; i < (fechado ? n : n - 1); i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    d += ` C ${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`;
  }
  return fechado ? `${d} Z` : d;
}

/** Ponto a uma fração do comprimento de um caminho SVG (o render roda num Chrome de verdade). */
function pontoNoCaminho(d: string, fracao: number): P2 {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  el.setAttribute('d', d);
  const p = el.getPointAtLength(el.getTotalLength() * fracao);
  return [p.x, p.y];
}

/** Mapa de papel desenhado à mão: a costa se desenha, o mar tem ondinhas, alfinetes caem com nome e uma rota anda. */
export const Mapa: React.FC<PropsPeca<Dados>> = ({ dados, estilo, continua, volumeEfeitos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const W = dados.largura ?? 860;
  const H = Math.round(W * 1.2);
  const papel = dados.cores?.papel ?? '#efe0bd';
  const terra = dados.cores?.terra ?? '#d9c48e';
  const mar = dados.cores?.mar ?? '#a9cfc9';
  const tinta = dados.cores?.tinta ?? '#3b2a1e';
  const contorno = dados.contorno ?? FORMAS[dados.forma ?? 'peninsula'] ?? FORMAS.peninsula;
  const d = suave(contorno, W, H);
  const desenha = dados.desenharEm ?? dados.entraEm ?? 0;
  const pDesenho = continua ? 1 : interpolate(t, [desenha, desenha + 1.3], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const pTerra = continua ? 1 : interpolate(t, [desenha + 0.8, desenha + 1.5], [0, 1], clamp);
  const mao = fonteVariante('Caveat', '700');
  const som = dados.som ?? 'gota';
  const id = `mapa-${Math.round(W)}-${contorno.length}`;
  const rosa = Math.sin(t * 0.6) * 6;

  // rota tracejada
  const rota = dados.rota;
  const pRota = rota ? (continua ? 1 : interpolate(t, [rota.em ?? desenha + 1.5, (rota.em ?? desenha + 1.5) + (rota.duracao ?? 1.6)], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) })) : 0;
  const dRota = rota && rota.pontos.length > 1 ? suave(rota.pontos, W, H, false) : '';
  // ponta da rota: uma bolinha anda na frente do tracejado
  let ponta: P2 | null = null;
  if (dRota && pRota > 0 && pRota < 1) ponta = pontoNoCaminho(dRota, pRota);

  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      {(dados.locais ?? []).map((l, i) =>
        som !== 'nenhum' && !continua ? (
          <Sequence key={i} from={Math.round((l.em ?? desenha + 1.4 + i * 0.35) * fps)} durationInFrames={Math.round(0.5 * fps)} layout="none">
            <Audio src={staticFile(`sons/${som}.wav`)} volume={volumeEfeitos} />
          </Sequence>
        ) : null,
      )}
      <div style={{ position: 'relative', width: W, height: H, transform: 'rotate(-1.5deg)', filter: 'drop-shadow(0 18px 30px rgba(0,0,0,0.35))' }}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <defs>
            {/* papel com fibra e linha tremida de mão */}
            <filter id={`${id}-fibra`} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves={3} seed={4} result="r" />
              <feColorMatrix in="r" type="matrix" values="0 0 0 0 0.42  0 0 0 0 0.3  0 0 0 0 0.16  0 0 0 0.28 0" />
              <feComposite in2="SourceGraphic" operator="in" />
            </filter>
            <filter id={`${id}-mao`}>
              <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves={2} seed={7} />
              <feDisplacementMap in="SourceGraphic" scale={7} />
            </filter>
            <pattern id={`${id}-hachura`} width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
              <line x1="0" y1="0" x2="0" y2="16" stroke={tinta} strokeOpacity={0.18} strokeWidth={3} />
            </pattern>
            <clipPath id={`${id}-folha`}>
              <rect x={0} y={0} width={W} height={H} rx={10} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${id}-folha)`}>
            {/* papel e mar */}
            <rect x={0} y={0} width={W} height={H} fill={papel} />
            <rect x={0} y={0} width={W} height={H} fill={mar} opacity={0.55} />
            <rect x={0} y={0} width={W} height={H} fill={papel} filter={`url(#${id}-fibra)`} />
            {/* ondinhas no mar que balançam */}
            {Array.from({ length: 26 }, (_, i) => {
              const x = ((i * 0.37) % 1) * W * 0.95 + 20;
              const y = ((i * 0.61) % 1) * H * 0.95 + 20;
              const dx = Math.sin(t * 1.2 + i) * 6;
              return <path key={i} d={`M ${x + dx} ${y} q 12 -10 24 0 t 24 0`} fill="none" stroke={tinta} strokeOpacity={0.3} strokeWidth={3} strokeLinecap="round" />;
            })}
            {/* terra: preenchimento + hachura + contorno a lápis que se desenha */}
            <g filter={`url(#${id}-mao)`}>
              <path d={d} fill={terra} opacity={pTerra} />
              <path d={d} fill={`url(#${id}-hachura)`} opacity={pTerra} />
              <path d={d} fill="none" stroke={tinta} strokeWidth={6} strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - pDesenho} />
              <path d={d} fill="none" stroke={tinta} strokeOpacity={0.35} strokeWidth={2} pathLength={1} strokeDasharray="0.004 0.006" opacity={pTerra} transform={`translate(10 8)`} />
              {/* ilhotas e lago, se for a península */}
              {(dados.forma ?? 'peninsula') === 'peninsula' && !dados.contorno ? (
                <g opacity={pTerra}>
                  {[0.8, 0.75, 0.7, 0.65].map((x, i) => (
                    <ellipse key={i} cx={x * W} cy={(0.93 + i * 0.012) * H} rx={14 - i * 2} ry={6} fill={terra} stroke={tinta} strokeWidth={3} />
                  ))}
                  <ellipse cx={0.8 * W} cy={0.66 * H} rx={30} ry={24} fill={mar} stroke={tinta} strokeWidth={4} />
                </g>
              ) : null}
            </g>
            {/* rota tracejada, revelada da origem até a ponta (máscara) */}
            {dRota ? (
              <>
                <mask id={`${id}-rota`}>
                  <path d={dRota} fill="none" stroke="#fff" strokeWidth={24} pathLength={1} strokeDasharray={`${pRota} 2`} />
                </mask>
                <path d={dRota} fill="none" stroke={rota?.cor ?? VERMELHO_CANETA} strokeWidth={8} strokeLinecap="round" strokeDasharray="22 16" mask={`url(#${id}-rota)`} />
              </>
            ) : null}
            {/* rosa dos ventos */}
            <g transform={`translate(${W - 110} ${H - 130}) rotate(${rosa})`} opacity={pTerra}>
              <circle r={58} fill="none" stroke={tinta} strokeWidth={3} />
              <path d="M 0 -70 L 12 0 L 0 70 L -12 0 Z" fill={tinta} opacity={0.85} />
              <path d="M -70 0 L 0 10 L 70 0 L 0 -10 Z" fill={tinta} opacity={0.5} />
              <text y={-80} textAnchor="middle" fontSize={34} fill={tinta} style={mao}>
                N
              </text>
            </g>
            {/* dobras do papel */}
            <line x1={W / 2} y1={0} x2={W / 2} y2={H} stroke="#000" strokeOpacity={0.07} strokeWidth={5} />
            <line x1={0} y1={H / 2} x2={W} y2={H / 2} stroke="#000" strokeOpacity={0.06} strokeWidth={5} />
          </g>
          <rect x={0} y={0} width={W} height={H} rx={10} fill="none" stroke={tinta} strokeOpacity={0.35} strokeWidth={4} />
        </svg>
        {ponta ? (
          <div style={{ position: 'absolute', left: ponta[0] - 22, top: ponta[1] - 22, width: 44, height: 44, borderRadius: 22, background: rota?.cor ?? VERMELHO_CANETA, boxShadow: '0 0 0 6px rgba(255,255,255,0.7)' }} />
        ) : null}
        {dados.titulo ? (
          <div style={{ position: 'absolute', left: 40, top: H * 0.3, ...mao, fontSize: 82, color: tinta, transform: 'rotate(-6deg)', opacity: pTerra, letterSpacing: 4 }}>{dados.titulo}</div>
        ) : null}
        {/* alfinetes */}
        {(dados.locais ?? []).map((l, i) => {
          const quando = l.em ?? desenha + 1.4 + i * 0.35;
          const p = continua ? 1 : spring({ frame: frame - Math.round(quando * fps), fps, config: { damping: 9, stiffness: 170 } });
          if (!continua && t < quando) return null;
          const x = l.x * W;
          const y = l.y * H;
          const lado = l.lado ?? (l.x > 0.6 ? 'esquerda' : 'direita');
          const rotulo: React.CSSProperties =
            lado === 'esquerda' ? { right: W - x + 34, top: y - 66 } : lado === 'cima' ? { left: x - 200, width: 400, top: y - 150, textAlign: 'center' } : lado === 'baixo' ? { left: x - 200, width: 400, top: y + 20, textAlign: 'center' } : { left: x + 34, top: y - 66 };
          return (
            <React.Fragment key={i}>
              <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -100%) translateY(${(1 - p) * -120}px)`, opacity: Math.min(1, p * 3) }}>
                {l.emoji ? (
                  <EmojiArte emoji={l.emoji} tamanho={70} estilo={estilo} />
                ) : (
                  <svg width={50} height={74} viewBox="-25 -70 50 74">
                    <path d="M 0 2 L -14 -34 A 18 18 0 1 1 14 -34 Z" fill={VERMELHO_CANETA} stroke="#7a1a12" strokeWidth={3} />
                    <circle cx={0} cy={-46} r={7} fill="#fff" opacity={0.8} />
                  </svg>
                )}
              </div>
              <div
                style={{
                  position: 'absolute',
                  ...rotulo,
                  ...mao,
                  fontSize: 58,
                  color: tinta,
                  whiteSpace: 'nowrap',
                  transform: 'rotate(-3deg)',
                  clipPath: `inset(-30% ${(1 - interpolate(t, [quando + 0.1, quando + 0.5], [0, 1], clamp)) * 100}% -30% -5%)`,
                  textShadow: `0 0 6px ${papel}, 0 0 12px ${papel}`,
                }}
              >
                {l.nome}
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
