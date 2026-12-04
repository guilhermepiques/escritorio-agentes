import React from 'react';
import { Audio, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PropsPeca } from '../tipos';
import { fonte } from '../estilos/fontes';
import { clamp, tamanhoQueCabe } from '../util';

type Linha = string | { texto: string; seta?: Seta; detalhe?: string };
type Seta = 'esquerda' | 'direita' | 'cima' | 'diagonal-esquerda' | 'diagonal-direita';
type Dados = {
  linhas: Linha[]; // cada linha: destino (com seta e "12 km" opcionais)
  titulo?: string; // faixa pequena no alto ("SAÍDA 3", "PERGUNTA 2")
  cor?: 'verde' | 'azul' | 'marrom' | string; // padrão verde (rodovia)
  chegada?: 'horizonte' | 'cair' | 'nenhuma'; // padrão "horizonte": vem de longe, crescendo
  correta?: number; // linha certa (começa em 0)
  revelarEm?: number; // s: a certa ganha moldura amarela e as outras apagam
  postes?: boolean; // padrão sim
  tamanho?: number; // px da letra (padrão 84)
  som?: string; // na chegada (padrão "whoosh")
};

const CORES: Record<string, string> = { verde: '#0d7a45', azul: '#1450a8', marrom: '#6b3b1f' };
const GIRO: Record<Seta, number> = { direita: 0, esquerda: 180, cima: -90, 'diagonal-direita': -45, 'diagonal-esquerda': -135 };

const SetaSvg: React.FC<{ seta: Seta; tam: number }> = ({ seta, tam }) => (
  <svg width={tam} height={tam} viewBox="-50 -50 100 100" style={{ transform: `rotate(${GIRO[seta]}deg)`, flexShrink: 0 }}>
    <path d="M -38 -12 L 8 -12 L 8 -34 L 44 0 L 8 34 L 8 12 L -38 12 Z" fill="#ffffff" />
  </svg>
);

/** Placa de rodovia (verde, borda branca, postes) que chega do horizonte. Serve de pergunta com `correta` + `revelarEm`. */
export const Placa: React.FC<PropsPeca<Dados>> = ({ dados, estilo, continua, volumeEfeitos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const ini = dados.entraEm ?? 0;
  const chegada = continua ? 'nenhuma' : dados.chegada ?? 'horizonte';
  const fundo = CORES[dados.cor ?? 'verde'] ?? dados.cor ?? CORES.verde;
  const f = fonte('Oswald');
  const linhas = (dados.linhas ?? []).map((l) => (typeof l === 'string' ? { texto: l } : l));
  const tam = Math.min(...linhas.map((l) => tamanhoQueCabe(l.texto, f, dados.tamanho ?? 84, l.seta || l.detalhe ? 470 : 640, { maxLinhas: 1 })));
  const p =
    chegada === 'nenhuma'
      ? 1
      : chegada === 'cair'
        ? spring({ frame: frame - Math.round(ini * fps), fps, config: { damping: 11, stiffness: 140 } })
        : interpolate(t, [ini, ini + 0.7], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const transform =
    chegada === 'horizonte'
      ? `translateY(${(1 - p) * -260}px) scale(${0.12 + 0.88 * p})`
      : chegada === 'cair'
        ? `translateY(${(1 - p) * -900}px) rotate(${(1 - p) * 6}deg)`
        : '';
  const revelado = dados.revelarEm !== undefined && t >= dados.revelarEm;
  const pRev = dados.revelarEm !== undefined ? spring({ frame: frame - Math.round(dados.revelarEm * fps), fps, config: { damping: 10, stiffness: 170 } }) : 0;
  // balanço de placa ao vento depois que chega
  const balanco = Math.sin(t * 1.7) * 0.6 * Math.min(1, p);

  return (
    <div style={{ display: 'flex', justifyContent: 'center', opacity: chegada === 'horizonte' ? Math.min(1, p * 2.5) : 1 }}>
      {dados.som !== 'nenhum' && !continua ? (
        <Sequence from={Math.round(ini * fps)} durationInFrames={Math.round(0.8 * fps)} layout="none">
          <Audio src={staticFile(`sons/${dados.som ?? 'whoosh'}.wav`)} volume={volumeEfeitos} />
        </Sequence>
      ) : null}
      <div style={{ position: 'relative', transform: `${transform} rotate(${balanco}deg)`, transformOrigin: 'center bottom', paddingBottom: dados.postes === false ? 0 : 170 }}>
        {dados.postes === false ? null : (
          <>
            {[0.22, 0.78].map((x) => (
              <div key={x} style={{ position: 'absolute', left: `${x * 100}%`, bottom: 0, width: 26, marginLeft: -13, height: '60%', background: 'linear-gradient(90deg, #8d939c, #d5d9df 45%, #7b818a)', borderRadius: 6 }} />
            ))}
          </>
        )}
        <div
          style={{
            position: 'relative',
            background: fundo,
            borderRadius: 26,
            padding: 12,
            boxShadow: '0 22px 50px rgba(0,0,0,0.45)',
          }}
        >
          <div style={{ border: '8px solid #ffffff', borderRadius: 18, padding: '26px 40px 30px', minWidth: 660, display: 'flex', flexDirection: 'column', gap: 18 }}>
            {dados.titulo ? (
              <div style={{ alignSelf: 'flex-start', ...fonte('Oswald'), fontSize: 40, background: '#ffffff', color: fundo, padding: '2px 20px', borderRadius: 8, letterSpacing: 2, textTransform: 'uppercase' }}>{dados.titulo}</div>
            ) : null}
            {linhas.map((l, i) => {
              const certa = i === dados.correta;
              const apaga = revelado && !certa ? interpolate(pRev, [0, 1], [1, 0.3], clamp) : 1;
              return (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 22,
                    padding: '6px 16px',
                    borderRadius: 12,
                    opacity: apaga,
                    outline: revelado && certa ? `8px solid ${estilo.cores.destaque}` : undefined,
                    background: revelado && certa ? 'rgba(255,255,255,0.12)' : undefined,
                    transform: revelado && certa ? `scale(${1 + 0.05 * Math.min(1, pRev)})` : undefined,
                  }}
                >
                  {l.seta && l.seta !== 'direita' ? <SetaSvg seta={l.seta} tam={tam * 1.05} /> : null}
                  <div style={{ ...f, flex: 1, fontSize: tam, lineHeight: 1.05, color: '#ffffff', whiteSpace: 'nowrap' }}>{l.texto}</div>
                  {l.detalhe ? <div style={{ ...f, fontSize: tam * 0.72, color: '#ffffff', opacity: 0.95 }}>{l.detalhe}</div> : null}
                  {l.seta === 'direita' ? <SetaSvg seta={l.seta} tam={tam * 1.05} /> : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
