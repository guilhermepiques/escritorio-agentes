import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { fonteVariante } from '../estilos/fontes';
import { clamp } from '../util';

type Dados = {
  ate: number; // fim da escala (ex.: 40)
  marca: number; // a marca do meio (ex.: 10)
  rotulo?: string; // unidade (padrão "s")
  cheioEm?: number; // a barra enche até a marca
  correEm?: number; // a barra corre até o fim e muda de cor
  cor?: string; // cor até a marca (padrão verde-água)
  corFim?: string; // cor quando passa (padrão terracota)
  largura?: number; // px (padrão 520)
};

/**
 * Barra de tempo com uma marca (ex.: "10 s" e "40 s"): enche até a marca na cor boa e, em "correEm",
 * corre até o fim e fica na cor ruim. Boa para prazos ("tem que chegar em até 10 s; passou de 40, cancela").
 */
export const BarraTempo: React.FC<PropsPeca<Dados>> = ({ dados }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const larg = dados.largura ?? 520;
  const ate = dados.ate ?? 40;
  const marca = dados.marca ?? 10;
  const r = dados.rotulo ?? 's';
  const cheio = interpolate(t, [dados.cheioEm ?? 0, (dados.cheioEm ?? 0) + 0.6], [0, marca / ate], { ...clamp, easing: Easing.out(Easing.cubic) });
  const corre = dados.correEm !== undefined ? interpolate(t, [dados.correEm, dados.correEm + 0.9], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) }) : 0;
  const p = cheio + (1 - marca / ate) * corre;
  const cor = corre > 0.02 ? (dados.corFim ?? '#c0583a') : (dados.cor ?? '#2f9c84');
  const fonte = fonteVariante('Inter', '800');
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ position: 'relative', width: larg, height: 34, borderRadius: 17, background: 'rgba(251,246,238,0.92)', boxShadow: '0 6px 18px rgba(40,25,15,0.25)', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${p * 100}%`, background: cor, borderRadius: 17 }} />
        <div style={{ position: 'absolute', left: `${(marca / ate) * 100}%`, top: 4, bottom: 4, width: 3, background: '#2b2622', opacity: 0.7 }} />
      </div>
      <div style={{ position: 'relative', width: larg, height: 46, marginTop: 6 }}>
        {[
          [marca, (marca / ate) * 100],
          [ate, 100],
        ].map(([v, x]) => (
          <div key={v} style={{ ...fonte, position: 'absolute', left: `${x}%`, transform: 'translateX(-50%)', fontSize: 34, color: '#2b2622', textShadow: '0 0 8px rgba(251,244,234,0.9)', whiteSpace: 'nowrap' }}>
            {v} {r}
          </div>
        ))}
      </div>
    </div>
  );
};
