// Chuva de cartões (amarelos por padrão): caem um a um, girando, e se empilham tortos no chão
// da peça; cada um toca "pop". Bom para "foram N cartões".
import React from 'react';
import { Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { aleatorio, clamp } from '../util';

type Dados = { quantidade: number; comecaEm?: number; intervalo?: number; cor?: string; largura?: number; altura?: number; som?: string };

export const ChuvaCartoes: React.FC<PropsPeca<Dados>> = ({ dados, continua, volumeEfeitos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const n = dados.quantidade ?? 9;
  const ini = dados.comecaEm ?? dados.entraEm ?? 0;
  const iv = dados.intervalo ?? 0.14;
  const W = dados.largura ?? 760;
  const Hc = dados.altura ?? 420;
  const cor = dados.cor ?? '#FFD23F';
  const som = dados.som ?? 'pop';
  const queda = 0.45;
  return (
    <div style={{ position: 'relative', width: W, height: Hc, margin: '0 auto' }}>
      {Array.from({ length: n }, (_, i) => {
        const em = ini + i * iv;
        const u = continua ? 1 : interpolate(t, [em, em + queda], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
        if (u <= 0) return null;
        // pilha: espalhados na largura, um pouco por cima dos anteriores
        const xf = W / 2 + (aleatorio(i * 3 + 1) - 0.5) * (W - 180);
        const yf = Hc - 120 - Math.floor(i / 3) * 14 - aleatorio(i + 9) * 20;
        const rotF = (aleatorio(i * 5 + 2) - 0.5) * 70;
        const x = xf + (1 - u) * (aleatorio(i + 20) - 0.5) * 300;
        const y = yf - (1 - u) * 1200;
        const rot = rotF + (1 - u) * (aleatorio(i + 30) > 0.5 ? 400 : -400);
        const assentou = t - em - queda;
        const quique = assentou > 0 && assentou < 0.25 ? Math.sin((assentou / 0.25) * Math.PI) * -14 : 0;
        return (
          <div key={i} style={{ position: 'absolute', left: x - 55, top: y - 80 + quique, width: 110, height: 160, borderRadius: 12, background: `linear-gradient(135deg, #fff3a8, ${cor} 35%, #e0b21a)`, border: '3px solid rgba(0,0,0,0.35)', transform: `rotate(${rot}deg) rotateX(${(1 - u) * 50}deg)`, boxShadow: '0 10px 18px rgba(0,0,0,0.45)' }} />
        );
      })}
      {!continua && som !== 'nenhum'
        ? Array.from({ length: n }, (_, i) => (
            <Sequence key={i} from={Math.round((ini + i * iv + queda) * fps)} layout="none">
              <Audio src={staticFile(`sons/${som}.wav`)} volume={volumeEfeitos * 0.55} />
            </Sequence>
          ))
        : null}
    </div>
  );
};
