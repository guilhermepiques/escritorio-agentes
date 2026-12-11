import React from 'react';
import { Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { fonte } from '../estilos/fontes';
import { aleatorio } from '../util';
import { tempoDaFase, useChave, type DadosFases } from './fases';

// O caminho da luz do Sol pela camada de ar até quem olha (céu azul, pôr do sol laranja,
// e o contrário em Marte). Planeta curvo embaixo, camada de ar exagerada, sol que desce.
// Fases: alto (sol a pino: raio curto no ar), baixo (sol no horizonte: raio longo),
//        espalha (bolinhas da cor espalhada saem do raio), cor (o raio chega na cor do pôr do sol).
type Dados = DadosFases & {
  planeta?: 'terra' | 'marte';
  largura?: number; // px (padrão 860; altura 0,85 x)
  rotulos?: boolean; // "pouco ar" / "muito ar" (padrão sim)
  rotuloAlto?: string;
  rotuloBaixo?: string;
  corCeu?: string;
  corEspalha?: string;
  corPor?: string;
  som?: string;
};

const W = 860;
const H = 730;
const OBS = { x: 590, y: 600 };
const R = 1500; // raio do planeta
const A = 125; // espessura (exagerada) da camada de ar
const PC = { x: OBS.x, y: OBS.y + R };
const RSOL = 520;

const PALETA = {
  terra: { ceu: '#7EC8FF', espalha: '#3B82F6', por: '#FF8A3D', chao: ['#3FA34D', '#1F6E3A'], ar: '#8FD3FF' },
  marte: { ceu: '#E0A26B', espalha: '#D9773A', por: '#5AA8FF', chao: ['#C1440E', '#7A2A0A'], ar: '#E8B27A' },
};

function mistura(a: string, b: string, k: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * k)).join(',')})`;
}

export const LuzNoAr: React.FC<PropsPeca<Dados>> = ({ dados, estilo, volumeEfeitos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const pal = PALETA[dados.planeta ?? 'terra'];
  const corCeu = dados.corCeu ?? pal.ceu;
  const corEsp = dados.corEspalha ?? pal.espalha;
  const corPor = dados.corPor ?? pal.por;
  const larg = dados.largura ?? 860;
  const id = `la${dados.planeta ?? 'terra'}`;

  const baixo = useChave(dados, ['baixo', 'espalha', 'cor'], 1.3);
  const espalha = useChave(dados, ['espalha', 'cor'], 0.6);
  const cor = useChave(dados, ['cor'], 1.0);
  const visivel = useChave(dados, ['alto', 'baixo', 'espalha', 'cor'], 0.4);

  // sol: de 0° (a pino) a 84° (no horizonte, à esquerda)
  const ang = (baixo * 84 * Math.PI) / 180;
  const sol = { x: OBS.x - Math.sin(ang) * RSOL, y: OBS.y - 40 - Math.cos(ang) * RSOL };

  // trecho do raio dentro do ar
  let entra = 1;
  for (let i = 0; i <= 200; i++) {
    const k = i / 200;
    const x = sol.x + (OBS.x - sol.x) * k;
    const y = sol.y + (OBS.y - 40 - sol.y) * k;
    if (Math.hypot(x - PC.x, y - PC.y) <= R + A) {
      entra = k;
      break;
    }
  }
  const pe = { x: sol.x + (OBS.x - sol.x) * entra, y: sol.y + (OBS.y - 40 - sol.y) * entra };
  const fim = { x: OBS.x, y: OBS.y - 40 };
  const compAr = Math.hypot(fim.x - pe.x, fim.y - pe.y);
  const dirX = (fim.x - pe.x) / (compAr || 1);
  const dirY = (fim.y - pe.y) / (compAr || 1);

  // bolinhas espalhadas: nascem ao longo do raio no ar e saem para os lados
  const n = Math.round(14 + (compAr / 520) * 40);
  const bolinhas = Array.from({ length: n }, (_, i) => {
    const ciclo = 1.6;
    const fase = (t / ciclo + aleatorio(i + 3)) % 1;
    const k = aleatorio(i + 41);
    const lado = aleatorio(i + 7) > 0.5 ? 1 : -1;
    const dist = 12 + fase * (70 + aleatorio(i + 19) * 60);
    return {
      x: pe.x + dirX * compAr * k - dirY * dist * lado,
      y: pe.y + dirY * compAr * k + dirX * dist * lado,
      op: (1 - fase) * espalha,
    };
  });

  const corRaioFim = mistura('#FFF6C8', corPor, cor);
  const ceuObs = mistura(corCeu, corPor, cor);
  const f = fonte(estilo.fonteApoio);
  const mostraRotulo = dados.rotulos !== false;
  const meio = { x: (pe.x + fim.x) / 2, y: (pe.y + fim.y) / 2 };
  const som = dados.som !== 'nenhum';
  const tBaixo = tempoDaFase(dados, 'baixo', -1);
  const tEsp = tempoDaFase(dados, 'espalha', -1);

  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <svg width={larg} height={(larg * H) / W} viewBox={`0 0 ${W} ${H}`} style={{ overflow: 'hidden', borderRadius: 26 }}>
        <defs>
          <radialGradient id={`${id}-ar`} cx={PC.x} cy={PC.y} r={R + A} gradientUnits="userSpaceOnUse">
            <stop offset={R / (R + A)} stopColor={pal.ar} stopOpacity={0.75} />
            <stop offset={1} stopColor={pal.ar} stopOpacity={0.05} />
          </radialGradient>
          <linearGradient id={`${id}-chao`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={pal.chao[0]} />
            <stop offset="1" stopColor={pal.chao[1]} />
          </linearGradient>
          <linearGradient id={`${id}-raio`} gradientUnits="userSpaceOnUse" x1={pe.x} y1={pe.y} x2={fim.x} y2={fim.y}>
            <stop offset="0" stopColor="#FFF6C8" />
            <stop offset="1" stopColor={corRaioFim} />
          </linearGradient>
          <radialGradient id={`${id}-sol`}>
            <stop offset="0" stopColor="#FFF9D6" />
            <stop offset="0.45" stopColor="#FFE066" />
            <stop offset="1" stopColor="#FFB300" stopOpacity={0} />
          </radialGradient>
        </defs>
        <rect x={0} y={0} width={W} height={H} fill="#0E1630" />
        {/* estrelinhas do espaço */}
        {Array.from({ length: 40 }, (_, i) => (
          <circle key={i} cx={aleatorio(i + 100) * W} cy={aleatorio(i + 200) * 420} r={1 + aleatorio(i + 300) * 1.6} fill="#fff" opacity={0.25 + 0.4 * aleatorio(i + 400)} />
        ))}
        <circle cx={PC.x} cy={PC.y} r={R + A} fill={`url(#${id}-ar)`} />
        {/* brilho do céu em volta de quem olha */}
        <circle cx={OBS.x} cy={OBS.y} r={150} fill={ceuObs} opacity={0.55 * visivel} style={{ filter: 'blur(26px)' }} />
        <circle cx={PC.x} cy={PC.y} r={R} fill={`url(#${id}-chao)`} />
        <circle cx={PC.x} cy={PC.y} r={R + A} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={2} strokeDasharray="10 12" />

        {/* raio de luz: fora do ar fino e branco; dentro do ar mais grosso, mudando de cor */}
        <g opacity={visivel}>
          <line x1={sol.x} y1={sol.y} x2={pe.x} y2={pe.y} stroke="#FFF6C8" strokeWidth={10} strokeLinecap="round" opacity={0.9} />
          <line x1={pe.x} y1={pe.y} x2={fim.x} y2={fim.y} stroke={corRaioFim} strokeOpacity={0.35} strokeWidth={34} strokeLinecap="round" />
          <line x1={pe.x} y1={pe.y} x2={fim.x} y2={fim.y} stroke={`url(#${id}-raio)`} strokeWidth={14} strokeLinecap="round" />
          {bolinhas.map((b, i) => (
            <circle key={i} cx={b.x} cy={b.y} r={9} fill={corEsp} stroke="#fff" strokeOpacity={0.6} strokeWidth={2} opacity={b.op} />
          ))}
        </g>

        {/* sol */}
        <circle cx={sol.x} cy={sol.y} r={95} fill={`url(#${id}-sol)`} />
        <circle cx={sol.x} cy={sol.y} r={42} fill="#FFE45C" stroke="#FFB300" strokeWidth={5} />

        {/* quem olha: bonequinho em pé no planeta */}
        <g transform={`translate(${OBS.x} ${OBS.y}) scale(1.5)`} stroke="#fff" strokeWidth={6} strokeLinecap="round" fill="none">
          <circle cx={0} cy={-46} r={11} fill="#0E1630" />
          <line x1={0} y1={-35} x2={0} y2={-12} />
          <line x1={0} y1={-12} x2={-9} y2={2} />
          <line x1={0} y1={-12} x2={9} y2={2} />
          <line x1={0} y1={-28} x2={-12} y2={-18} />
          <line x1={0} y1={-28} x2={12} y2={-18} />
        </g>

        {mostraRotulo && visivel > 0.5 && (
          <g style={f}>
            <rect x={meio.x - 120} y={meio.y - 92} width={240} height={58} rx={29} fill="#000" opacity={0.55} />
            <text x={meio.x} y={meio.y - 62} textAnchor="middle" dominantBaseline="central" fontSize={36} fontWeight={900} fill="#fff">
              {baixo > 0.5 ? (dados.rotuloBaixo ?? 'muito ar') : (dados.rotuloAlto ?? 'pouco ar')}
            </text>
          </g>
        )}
      </svg>
      {som && tBaixo > 0 && (
        <Sequence from={Math.round(tBaixo * fps)} layout="none">
          <Audio src={staticFile('sons/whoosh.wav')} volume={volumeEfeitos * 0.6} />
        </Sequence>
      )}
      {som && tEsp > 0 && (
        <Sequence from={Math.round(tEsp * fps)} layout="none">
          <Audio src={staticFile('sons/brilho.wav')} volume={volumeEfeitos * 0.8} />
        </Sequence>
      )}
    </div>
  );
};
