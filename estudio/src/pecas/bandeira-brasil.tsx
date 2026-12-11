import React from 'react';
import { Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { fonte } from '../estilos/fontes';
import { suave } from './fases';
import { AMARELO, AZUL, EsferaBandeira, VERDE, type Estrela } from './brasil-desenho';

type Alvo = 'inteira' | 'losango' | 'circulo' | 'faixa' | 'estrelas' | 'cruzeiro' | 'espiga';
type Dados = {
  largura?: number; // px (padrão 860; altura = 0,7 x)
  /** zoom em partes: [{ "alvo": "faixa", "em": "palavra:faixa" }, { "alvo": "inteira", "em": 4 }] */
  foco?: { alvo: Alvo; em?: number }[];
  estrelasEm?: number; // as estrelas acendem em cascata (antes disso ficam apagadas)
  letrasEm?: number; // "ORDEM E PROGRESSO" pisca 3 vezes
  tremular?: boolean; // brilho de tecido passando (padrão sim)
  som?: string; // 'nenhum' desliga
};

// centro (em M) e zoom de cada alvo
const ALVOS: Record<Alvo, { x: number; y: number; z: number }> = {
  inteira: { x: 10, y: 7, z: 1 },
  losango: { x: 10, y: 7, z: 1.15 },
  circulo: { x: 10, y: 7, z: 2.1 },
  faixa: { x: 10, y: 6.6, z: 2.4 },
  estrelas: { x: 10, y: 8.3, z: 2.1 },
  cruzeiro: { x: 10, y: 9.35, z: 3.6 },
  espiga: { x: 10.6, y: 5.6, z: 4 },
};

const DUR_ZOOM = 0.7;

export const BandeiraBrasil: React.FC<PropsPeca<Dados>> = ({ dados, estilo, volumeEfeitos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const W = dados.largura ?? 860;
  const H = W * 0.7;
  const id = `bb${Math.round(W)}`;

  // zoom: vai de um alvo ao outro, suave
  const focos = [...(dados.foco ?? [])].sort((a, b) => (a.em ?? 0) - (b.em ?? 0));
  let atual = ALVOS.inteira;
  for (const f of focos) {
    const ini = f.em ?? 0;
    if (t < ini) break;
    const k = suave((t - ini) / DUR_ZOOM);
    const alvo = ALVOS[f.alvo] ?? ALVOS.inteira;
    atual = { x: atual.x + (alvo.x - atual.x) * k, y: atual.y + (alvo.y - atual.y) * k, z: atual.z + (alvo.z - atual.z) * k };
  }
  const vw = 20 / atual.z;
  const vh = 14 / atual.z;
  const vx = Math.min(20 - vw, Math.max(0, atual.x - vw / 2));
  const vy = Math.min(14 - vh, Math.max(0, atual.y - vh / 2));

  // estrelas acendendo de baixo para cima
  const ePrimeiro = dados.estrelasEm;
  const brilhoEstrela = (e: Estrela) => {
    if (ePrimeiro === undefined) return 1;
    const atraso = ((10.6 - e.y) / 6) * 1.2 + (e.ordem % 3) * 0.04;
    return suave((t - ePrimeiro - atraso) / 0.25);
  };

  // letras piscando
  let brilhoLetra = 0;
  if (dados.letrasEm !== undefined) {
    const x = t - dados.letrasEm;
    if (x >= 0 && x < 1.5) brilhoLetra = Math.max(0, Math.sin((x / 1.5) * Math.PI * 3));
  }

  const tremular = dados.tremular !== false;
  const brilhoX = ((t * 0.35) % 1.6) * 30 - 8;
  const ondula = tremular ? Math.sin(t * 2.2) * 0.6 : 0;
  const som = dados.som !== 'nenhum';

  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <div style={{ width: W, height: H, borderRadius: 18, overflow: 'hidden', boxShadow: '0 18px 40px rgba(0,0,0,0.35)', transform: `perspective(1600px) rotateY(${ondula}deg)` }}>
        <svg width={W} height={H} viewBox={`${vx} ${vy} ${vw} ${vh}`} style={{ display: 'block' }}>
          <defs>
            <linearGradient id={`${id}-tecido`} x1="0" y1="0" x2="1" y2="0.3">
              <stop offset="0" stopColor="#fff" stopOpacity={0} />
              <stop offset="0.5" stopColor="#fff" stopOpacity={0.16} />
              <stop offset="1" stopColor="#fff" stopOpacity={0} />
            </linearGradient>
          </defs>
          <rect x={0} y={0} width={20} height={14} fill={VERDE} />
          <polygon points="1.7,7 10,1.7 18.3,7 10,12.3" fill={AMARELO} />
          <EsferaBandeira idBase={id} brilhoEstrela={brilhoEstrela} brilhoLetra={brilhoLetra} fonteLetra={fonte(estilo.fonteApoio ?? estilo.fonte)} />
          {tremular && <rect x={brilhoX} y={-2} width={6} height={18} fill={`url(#${id}-tecido)`} transform={`skewX(-20)`} />}
          <rect x={0} y={0} width={20} height={14} fill="none" stroke={AZUL} strokeOpacity={0.15} strokeWidth={0.08} />
        </svg>
      </div>
      {som && ePrimeiro !== undefined && (
        <Sequence from={Math.round(ePrimeiro * fps)} layout="none">
          <Audio src={staticFile('sons/brilho.wav')} volume={volumeEfeitos} />
        </Sequence>
      )}
      {som && dados.letrasEm !== undefined && (
        <Sequence from={Math.round(dados.letrasEm * fps)} layout="none">
          <Audio src={staticFile('sons/interruptor.wav')} volume={volumeEfeitos * 0.7} />
        </Sequence>
      )}
      {som &&
        focos.filter((f) => (f.em ?? 0) > 0.05).map((f, i) => (
          <Sequence key={i} from={Math.round((f.em ?? 0) * fps)} layout="none">
            <Audio src={staticFile('sons/whoosh.wav')} volume={volumeEfeitos * 0.5} />
          </Sequence>
        ))}
    </div>
  );
};
