import React from 'react';
import { Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Estilo, PropsPeca } from '../tipos';
import { fonte } from '../estilos/fontes';
import { clamp } from '../util';

const INICIO = 150; // graus (0 = direita, sentido horário): o arco vai de 150° a 390°
const VARREDURA = 240;

/**
 * Mostrador de velocímetro: arco com marcas e números, zona vermelha, ponteiro e visor no meio.
 * `fracao` de 0 a 1 é onde o ponteiro está. Usado pela peça `velocimetro` e pelo `cronometro` (forma "velocimetro").
 */
export const Mostrador: React.FC<{
  estilo: Estilo;
  fracao: number;
  max: number;
  marcas?: number; // números no arco (padrão 6)
  visor: string; // texto grande do meio
  unidade?: string;
  rotulo?: string;
  zonaVermelha?: number; // a partir de que fração o arco fica vermelho (padrão 0,8)
  vermelhoAte?: number; // contagem regressiva: o vermelho fica no começo do arco, de 0 até esta fração
  tremer?: number; // 0 a 1: o ponteiro vibra (motor no talo)
  tamanho?: number;
  corPonteiro?: string;
}> = ({ estilo, fracao, max, marcas = 6, visor, unidade, rotulo, zonaVermelha = 0.8, vermelhoAte, tremer = 0, tamanho = 560, corPonteiro }) => {
  const frame = useCurrentFrame();
  const s = tamanho;
  const c = s / 2;
  const r = s * 0.42;
  const ang = (f: number) => ((INICIO + VARREDURA * f) * Math.PI) / 180;
  const ponto = (f: number, raio: number) => [c + Math.cos(ang(f)) * raio, c + Math.sin(ang(f)) * raio];
  const arco = (f0: number, f1: number, raio: number) => {
    const [x0, y0] = ponto(f0, raio);
    const [x1, y1] = ponto(f1, raio);
    return `M ${x0} ${y0} A ${raio} ${raio} 0 ${VARREDURA * (f1 - f0) > 180 ? 1 : 0} 1 ${x1} ${y1}`;
  };
  const vib = tremer * (Math.sin(frame * 2.1) * 0.006 + Math.sin(frame * 3.7) * 0.004);
  const fp = Math.max(0, Math.min(1.02, fracao + vib));
  const [px, py] = ponto(fp, r * 0.86);
  const [bx1, by1] = ponto(fp - 0.25, s * 0.035);
  const [bx2, by2] = ponto(fp + 0.25, s * 0.035);
  const fT = fonte(estilo.fonte);
  const fA = fonte(estilo.fonteApoio);
  const corArco = estilo.cores.cartao;
  const corPont = corPonteiro ?? estilo.cores.destaque2;
  const marcasMenores = (marcas - 1) * 5;
  return (
    <svg width={s} height={s * 0.86} viewBox={`0 0 ${s} ${s * 0.86}`} style={{ overflow: 'visible' }}>
      {/* caixa do mostrador */}
      <circle cx={c} cy={c} r={r * 1.16} fill={estilo.cores.contorno} />
      <circle cx={c} cy={c} r={r * 1.1} fill="none" stroke="#ffffff" strokeOpacity={0.12} strokeWidth={s * 0.012} />
      {/* arco e zona vermelha */}
      <path d={arco(0, 1, r)} fill="none" stroke={corArco} strokeOpacity={0.35} strokeWidth={s * 0.05} strokeLinecap="round" />
      {vermelhoAte !== undefined ? (
        <>
          <path d={arco(0, vermelhoAte, r)} fill="none" stroke="#e8343f" strokeOpacity={fp < vermelhoAte ? 1 : 0.55} strokeWidth={s * 0.05} strokeLinecap="round" />
          {fp > vermelhoAte ? <path d={arco(vermelhoAte, fp, r)} fill="none" stroke={estilo.cores.destaque} strokeWidth={s * 0.05} strokeLinecap="round" /> : null}
        </>
      ) : (
        <>
          {fp > 0.001 ? <path d={arco(0, Math.min(fp, zonaVermelha), r)} fill="none" stroke={estilo.cores.destaque} strokeWidth={s * 0.05} strokeLinecap="round" /> : null}
          <path d={arco(zonaVermelha, 1, r)} fill="none" stroke="#e8343f" strokeOpacity={fp > zonaVermelha ? 1 : 0.55} strokeWidth={s * 0.05} strokeLinecap="round" />
        </>
      )}
      {/* marcas */}
      {Array.from({ length: marcasMenores + 1 }, (_, i) => {
        const f = i / marcasMenores;
        const maior = i % 5 === 0;
        const [x0, y0] = ponto(f, r * (maior ? 0.78 : 0.84));
        const [x1, y1] = ponto(f, r * 0.9);
        return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke="#ffffff" strokeOpacity={maior ? 0.95 : 0.5} strokeWidth={maior ? s * 0.012 : s * 0.006} strokeLinecap="round" />;
      })}
      {Array.from({ length: marcas }, (_, i) => {
        const f = i / (marcas - 1);
        const [x, y] = ponto(f, r * 0.64);
        return (
          <text key={i} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={s * 0.058} fill="#ffffff" style={fA}>
            {Math.round((max * i) / (marcas - 1))}
          </text>
        );
      })}
      {/* ponteiro */}
      <polygon points={`${bx1},${by1} ${px},${py} ${bx2},${by2}`} fill={corPont} style={{ filter: `drop-shadow(0 0 ${s * 0.015}px ${corPont})` }} />
      <circle cx={c} cy={c} r={s * 0.055} fill={estilo.cores.contorno} stroke={corPont} strokeWidth={s * 0.014} />
      {/* visor */}
      <text x={c} y={c + r * 0.52} textAnchor="middle" dominantBaseline="central" fontSize={s * 0.15} fill="#ffffff" style={fT}>
        {visor}
      </text>
      {unidade ? (
        <text x={c} y={c + r * 0.78} textAnchor="middle" dominantBaseline="central" fontSize={s * 0.05} fill="#ffffff" fillOpacity={0.7} style={fA}>
          {unidade}
        </text>
      ) : null}
      {rotulo ? (
        <text x={c} y={c - r * 0.3} textAnchor="middle" dominantBaseline="central" fontSize={s * 0.055} fill={estilo.cores.destaque} style={fA}>
          {rotulo}
        </text>
      ) : null}
    </svg>
  );
};

type Dados = {
  valor: number; // onde o ponteiro para
  de?: number; // de onde ele sai (padrão 0)
  max?: number; // fim da escala (padrão: 100, ou o valor arredondado para cima)
  comecaEm?: number; // s
  duracaoSubida?: number; // s (padrão 1,4)
  unidade?: string; // "km/h"
  rotulo?: string; // texto pequeno no alto do mostrador ("HYPE")
  casas?: number;
  marcas?: number;
  zonaVermelha?: number;
  tremer?: boolean; // vibra no fim (padrão sim, se passar da zona vermelha)
  tamanho?: number; // px (padrão 560)
  som?: string; // ao começar a subir (padrão "rolar"; "nenhum" desliga)
};

/** Velocímetro: o ponteiro sobe até o valor, com o número contando no visor. */
export const Velocimetro: React.FC<PropsPeca<Dados>> = ({ dados, estilo, continua, volumeEfeitos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const max = dados.max ?? (dados.valor <= 100 ? 100 : Math.ceil(dados.valor / 50) * 50);
  const ini = dados.comecaEm ?? dados.entraEm ?? 0;
  const dur = dados.duracaoSubida ?? 1.4;
  const v = continua && dados.comecaEm === undefined ? dados.valor : interpolate(t, [ini, ini + dur], [dados.de ?? 0, dados.valor], { ...clamp, easing: Easing.out(Easing.cubic) });
  const casas = dados.casas ?? 0;
  const zona = dados.zonaVermelha ?? 0.8;
  const tremer = (dados.tremer ?? dados.valor / max > zona) ? interpolate(t, [ini + dur * 0.6, ini + dur], [0, 1], clamp) : 0;
  const som = dados.som ?? 'rolar';
  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      {som !== 'nenhum' && !continua ? (
        <Sequence from={Math.round(ini * fps)} durationInFrames={Math.round(1 * fps)} layout="none">
          <Audio src={staticFile(`sons/${som}.wav`)} volume={volumeEfeitos} />
        </Sequence>
      ) : null}
      <Mostrador
        estilo={estilo}
        fracao={v / max}
        max={max}
        marcas={dados.marcas}
        visor={v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })}
        unidade={dados.unidade}
        rotulo={dados.rotulo}
        zonaVermelha={zona}
        tremer={tremer}
        tamanho={dados.tamanho}
      />
    </div>
  );
};
