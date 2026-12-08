// Cartão escuro com borda viva, um desenho em traço e um número que dispara de 0 até o valor
// (com brilho quando para). Bom para "curiosidades com números". Pode ir na pilha ou solto (ponto).
import React from 'react';
import { Audio, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { fonte } from '../estilos/fontes';
import { clamp, tamanhoQueCabe } from '../util';
import { Desenho, type NomeDesenho } from './desenhos';

type Dados = {
  desenho?: NomeDesenho;
  ate: number;
  de?: number;
  prefixo?: string;
  sufixo?: string;
  legenda?: string; // linha embaixo do número
  titulo?: string; // linha em cima (nome)
  comecaEm?: number;
  duracaoContagem?: number;
  extraEm?: number; // animação própria do desenho (jogada da prancheta)
  largura?: number; // px (padrão 620)
  corBorda?: string;
  corFundo?: string;
  som?: boolean; // rolar na subida + brilho no fim (padrão sim)
};

export const CartaoNumero: React.FC<PropsPeca<Dados>> = ({ dados, estilo, continua, volumeEfeitos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const ini = dados.entraEm ?? 0;
  const comeca = dados.comecaEm ?? ini + 0.4;
  const dur = dados.duracaoContagem ?? 1.1;
  const v = continua && dados.comecaEm === undefined ? dados.ate : interpolate(t, [comeca, comeca + dur], [dados.de ?? 0, dados.ate], { ...clamp, easing: Easing.out(Easing.cubic) });
  const pTraco = continua ? 1 : interpolate(t, [ini, ini + 0.9], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const ex = dados.extraEm !== undefined ? interpolate(t, [dados.extraEm, dados.extraEm + 1.3], [0, 1], clamp) : continua ? 1 : 0;
  const fim = comeca + dur;
  const pulso = continua ? 0 : spring({ frame: frame - Math.round(fim * fps), fps, config: { damping: 9, stiffness: 160 } });
  const brilho = t >= fim ? Math.max(0, 1 - (t - fim) / 0.8) : 0;
  const L = dados.largura ?? 620;
  const borda = dados.corBorda ?? estilo.cores.destaque;
  const fT = fonte(estilo.fonte);
  const fA = fonte(estilo.fonteApoio);
  const txt = `${dados.prefixo ?? ''}${Math.round(v).toLocaleString('pt-BR')}${dados.sufixo ?? ''}`;
  const tamNum = tamanhoQueCabe(`${dados.prefixo ?? ''}${dados.ate}${dados.sufixo ?? ''}`, fT, 190, L - 300, { maxLinhas: 1 });
  const tamLeg = dados.legenda ? tamanhoQueCabe(dados.legenda, fA, 46, L - 70, { maxLinhas: 2 }) : 0;
  const tamTit = dados.titulo ? tamanhoQueCabe(dados.titulo, fA, 44, L - 70, { maxLinhas: 2 }) : 0;
  const somLigado = dados.som !== false && !continua;
  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <div
        style={{
          width: L,
          padding: '34px 34px 30px',
          borderRadius: 18,
          background: dados.corFundo ?? 'rgba(11,36,22,0.9)',
          border: `4px solid ${borda}`,
          boxShadow: `8px 8px 0 ${estilo.cores.contorno}, 0 0 ${30 + brilho * 60}px ${borda}55`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
        }}
      >
        {dados.titulo ? <div style={{ ...fA, fontSize: tamTit, color: '#ffffff', textAlign: 'center', lineHeight: 1.1 }}>{dados.titulo}</div> : null}
        <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
          {dados.desenho ? (
            <svg width={210} height={210} viewBox="0 0 200 200" style={{ overflow: 'visible' }}>
              <Desenho nome={dados.desenho} p={pTraco} t={t} destaque={estilo.cores.destaque} extra={ex} />
            </svg>
          ) : null}
          <div style={{ ...fT, fontSize: tamNum, lineHeight: 1, color: estilo.cores.destaque, transform: `scale(${1 + 0.12 * pulso * (1 - Math.min(1, (t - fim) / 0.6))})`, textShadow: `0 0 ${10 + brilho * 40}px ${estilo.cores.destaque}, 6px 6px 0 ${estilo.cores.contorno}` }}>{txt}</div>
        </div>
        {dados.legenda ? <div style={{ ...fA, fontSize: tamLeg, color: '#ffffff', opacity: 0.92, textAlign: 'center', lineHeight: 1.1 }}>{dados.legenda}</div> : null}
      </div>
      {somLigado ? (
        <>
          <Sequence from={Math.round(comeca * fps)} layout="none">
            <Audio src={staticFile('sons/rolar.wav')} volume={volumeEfeitos * 0.7} />
          </Sequence>
          <Sequence from={Math.round(fim * fps)} layout="none">
            <Audio src={staticFile('sons/brilho.wav')} volume={volumeEfeitos * 0.8} />
          </Sequence>
        </>
      ) : null}
    </div>
  );
};
