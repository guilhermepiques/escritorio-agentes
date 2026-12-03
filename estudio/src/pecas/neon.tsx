import React from 'react';
import { Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { fonte } from '../estilos/fontes';
import { LARGURA_UTIL, aleatorio, clamp, tamanhoQueCabe } from '../util';

type Dados = {
  texto?: string; // um letreiro só
  textos?: string[]; // vários, um embaixo do outro ("REAL" / "INVENTADO")
  cor?: string; // cor do tubo (padrão: destaque do estilo)
  cores?: string[]; // uma cor por texto
  acendeEm?: number; // s: liga piscando (padrão: quando a peça entra)
  escolha?: number; // posição do texto que fica aceso na revelação (começa em 0)
  escolhaEm?: number; // s: os outros apagam e o escolhido pisca forte e cresce
  piscar?: boolean; // depois de aceso, falha de vez em quando (padrão sim)
  ilumina?: boolean; // o brilho vaza para a cena (padrão sim)
  placa?: boolean; // placa escura atrás, com parafusos (padrão sim)
  tamanho?: number; // px da letra (padrão 150, diminui se não couber)
  fonte?: string; // padrão: a fonte do título do estilo
  som?: string; // ao acender (padrão "interruptor"; "nenhum" desliga)
};

/** Letreiro de neon: tubo de luz que acende piscando; na revelação, só o escolhido fica aceso. */
export const Neon: React.FC<PropsPeca<Dados>> = ({ dados, estilo, continua, volumeEfeitos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const textos = dados.textos ?? [dados.texto ?? ''];
  const acende = dados.acendeEm ?? dados.entraEm ?? 0;
  const som = dados.som ?? 'interruptor';
  const f = fonte(dados.fonte ?? estilo.fonte);
  const tam = Math.min(...textos.map((x) => tamanhoQueCabe(x, f, dados.tamanho ?? 150, LARGURA_UTIL - 120, { maiusculas: true, maxLinhas: 1 })));
  const escolheu = dados.escolhaEm !== undefined && dados.escolha !== undefined && t >= dados.escolhaEm;
  const pEscolha = dados.escolhaEm !== undefined ? spring({ frame: frame - Math.round(dados.escolhaEm * fps), fps, config: { damping: 10, stiffness: 160 } }) : 0;

  /** Brilho 0..1 de um texto no instante t: liga com 3 piscadas, falha de leve, apaga na escolha. */
  const brilho = (i: number) => {
    const dt = t - acende - i * 0.18;
    if (!continua && dt < 0) return 0;
    let b = 1;
    if (!continua && dt < 0.55) {
      // piscadas de quem liga um letreiro velho
      const passo = Math.floor(dt / 0.07);
      b = [1, 0, 0.6, 0, 0, 1, 0.3, 1][passo % 8] ?? 1;
    } else if (dados.piscar !== false && aleatorio(Math.floor(t * 8) + i * 131) > 0.965) b = 0.45;
    if (dados.escolhaEm !== undefined && dados.escolha !== undefined && t >= dados.escolhaEm) {
      const dtE = t - dados.escolhaEm;
      if (i === dados.escolha) b = dtE < 0.3 ? [1, 0.4, 1, 0.5, 1][Math.floor(dtE / 0.06)] ?? 1 : 1;
      else b = interpolate(dtE, [0, 0.15], [b, 0.06], clamp);
    }
    return b;
  };

  const mais = textos.map((_, i) => brilho(i));
  const maxBrilho = Math.max(...mais);
  const corDe = (i: number) => dados.cores?.[i] ?? dados.cor ?? (i % 2 ? estilo.cores.destaque2 : estilo.cores.destaque);
  const corGeral = corDe(escolheu ? dados.escolha ?? 0 : 0);

  return (
    <div style={{ position: 'relative', display: 'flex', justifyContent: 'center' }}>
      {som !== 'nenhum' && !continua ? (
        <>
          <Sequence from={Math.round(acende * fps)} durationInFrames={Math.round(0.6 * fps)} layout="none">
            <Audio src={staticFile(`sons/${som}.wav`)} volume={volumeEfeitos} />
          </Sequence>
          {dados.escolhaEm !== undefined ? (
            <Sequence from={Math.round(dados.escolhaEm * fps)} durationInFrames={Math.round(0.6 * fps)} layout="none">
              <Audio src={staticFile(`sons/${som}.wav`)} volume={volumeEfeitos} />
            </Sequence>
          ) : null}
        </>
      ) : null}
      {/* luz que vaza para a cena */}
      {dados.ilumina !== false ? (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: 1500,
            height: 1500,
            marginLeft: -750,
            marginTop: -750,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${corGeral}55 0%, ${corGeral}22 35%, transparent 65%)`,
            opacity: maxBrilho,
            pointerEvents: 'none',
          }}
        />
      ) : null}
      <div
        style={{
          position: 'relative',
          padding: dados.placa === false ? 0 : '46px 56px',
          borderRadius: 34,
          background: dados.placa === false ? undefined : 'linear-gradient(160deg, #1d1a2b, #0c0a14)',
          boxShadow: dados.placa === false ? undefined : 'inset 0 0 0 6px #2c2840, 0 20px 50px rgba(0,0,0,0.5)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 24,
        }}
      >
        {dados.placa === false
          ? null
          : [
              [18, 18],
              [null, 18],
              [18, null],
              [null, null],
            ].map(([l, tp], i) => (
              <div key={i} style={{ position: 'absolute', left: l ?? undefined, right: l === null ? 18 : undefined, top: tp ?? undefined, bottom: tp === null ? 18 : undefined, width: 16, height: 16, borderRadius: 8, background: '#5a5670' }} />
            ))}
        {textos.map((x, i) => {
          const b = mais[i];
          const cor = corDe(i);
          const escala = escolheu && i === dados.escolha ? 1 + 0.12 * Math.min(1, pEscolha) : 1;
          return (
            <div
              key={i}
              style={{
                ...f,
                fontSize: tam,
                lineHeight: 1.05,
                textTransform: 'uppercase',
                letterSpacing: 4,
                whiteSpace: 'nowrap',
                transform: `scale(${escala})`,
                // tubo apagado: vidro cinza; aceso: miolo claro + brilho em camadas
                color: b > 0.1 ? '#fff8f0' : '#3a3650',
                WebkitTextStroke: `${Math.max(3, tam * 0.03)}px ${b > 0.1 ? cor : '#4a4660'}`,
                paintOrder: 'stroke fill',
                textShadow: b > 0.1 ? `0 0 ${tam * 0.06}px ${cor}, 0 0 ${tam * 0.16}px ${cor}, 0 0 ${tam * 0.34}px ${cor}` : 'none',
                opacity: 0.35 + 0.65 * b,
              }}
            >
              {x}
            </div>
          );
        })}
      </div>
    </div>
  );
};
