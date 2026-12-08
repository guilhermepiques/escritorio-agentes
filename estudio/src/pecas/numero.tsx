import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { clamp, estiloTitulo, tamanho } from '../util';
import { fonte } from '../estilos/fontes';

type Dados = {
  ate: number;
  de?: number;
  prefixo?: string;
  sufixo?: string;
  legenda?: string; // texto pequeno embaixo do número
  comecaEm?: number;
  duracaoContagem?: number;
  casas?: number;
  tamanho?: string | number;
  cor?: string;
  milhar?: boolean; // separador de milhar (padrão sim; use false em anos: 2010)
  sufixoApoio?: boolean; // o sufixo sai na fonte de apoio, menor e alto (ex.: "ª" em fonte que não tem o sinal)
  terminaEm?: number; // a contagem termina nessa hora (no lugar de duracaoContagem)
  linear?: boolean; // conta em ritmo constante (relógio), sem desacelerar no fim
  relogio?: boolean; // mostra o valor (segundos) como relógio m:ss ("1:37"), contando para cima
};

export const Numero: React.FC<PropsPeca<Dados>> = ({ dados, estilo, continua }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const comeca = dados.comecaEm ?? dados.entraEm ?? 0;
  const dur = dados.terminaEm !== undefined ? Math.max(0.1, dados.terminaEm - comeca) : (dados.duracaoContagem ?? 1.2);
  // numa cena "continua" o número já aparece pronto, a não ser que tenha "comecaEm" (aí conta de novo)
  const v = continua && dados.comecaEm === undefined
    ? dados.ate
    : interpolate(frame / fps, [comeca, comeca + dur], [dados.de ?? 0, dados.ate], { ...clamp, easing: dados.linear ? Easing.linear : Easing.out(Easing.cubic) });
  const casas = dados.casas ?? 0;
  const mmss = (x: number) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
  const texto = dados.relogio ? mmss(v) : v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas, useGrouping: dados.milhar !== false });
  const tam = tamanho(dados.tamanho, 240);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <div style={{ ...estiloTitulo(estilo, { cor: dados.cor ?? estilo.cores.destaque, tamanho: tam, texto: `${dados.prefixo ?? ''}${dados.relogio ? mmss(dados.ate) : dados.ate.toLocaleString('pt-BR', { useGrouping: dados.milhar !== false })}${dados.sufixo ?? ''}`, maxLinhas: 1 }), lineHeight: 1 }}>
        {dados.prefixo ?? ''}
        {texto}
        {dados.sufixoApoio ? <span style={{ ...fonte(estilo.fonteApoio), fontSize: '0.5em', verticalAlign: '0.8em' }}>{dados.sufixo ?? ''}</span> : (dados.sufixo ?? '')}
      </div>
      {dados.legenda ? <div style={estiloTitulo(estilo, { tamanho: Math.round(tam * 0.3), apoio: true, texto: dados.legenda, maxLinhas: 2 })}>{dados.legenda}</div> : null}
    </div>
  );
};
