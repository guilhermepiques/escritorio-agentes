import React from 'react';
import { aleatorio } from '../util';

// Desenho compartilhado da bandeira do Brasil (bandeira-brasil, selo-nacional e brasao).
// Coordenadas em módulos (M) da Lei 5.700/1971, Anexo: bandeira de 20 x 14 M,
// losango a 1,7 M das bordas, círculo de raio 3,5 M no centro, faixa branca entre
// arcos de raio 8 M e 8,5 M com centro 2 M à esquerda do pé do diâmetro vertical.
// As estrelas são um desenho NOSSO, simplificado: 27 estrelas (26 abaixo da faixa,
// 1 acima, a Espiga), com o Cruzeiro do Sul no lugar certo; as outras são distribuídas.

export const VERDE = '#009C3B';
export const AMARELO = '#FFDF00';
export const AZUL = '#002776';
export const BRANCO = '#FFFFFF';

export const CENTRO = { x: 10, y: 7 };
export const RAIO = 3.5;
const ARCO = { x: 8, y: 14 };

export type Estrela = { x: number; y: number; r: number; ordem: number };

export function caminhoEstrela(x: number, y: number, r: number, pontas = 5, interno = 0.4): string {
  const p: string[] = [];
  for (let i = 0; i < pontas * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / pontas;
    const rr = i % 2 === 0 ? r : r * interno;
    p.push(`${i === 0 ? 'M' : 'L'}${(x + rr * Math.cos(a)).toFixed(3)} ${(y + rr * Math.sin(a)).toFixed(3)}`);
  }
  return p.join(' ') + 'Z';
}

const distArco = (x: number, y: number) => Math.hypot(x - ARCO.x, y - ARCO.y);

let cache: Estrela[] | null = null;
export function estrelasDaBandeira(): Estrela[] {
  if (cache) return cache;
  const fixas: { x: number; y: number; r: number }[] = [
    // Cruzeiro do Sul
    { x: 10.0, y: 8.35, r: 0.2 },
    { x: 10.05, y: 10.35, r: 0.24 },
    { x: 9.25, y: 9.35, r: 0.18 },
    { x: 10.8, y: 9.15, r: 0.17 },
    { x: 10.4, y: 9.75, r: 0.11 },
    // Espiga, a única acima da faixa
    { x: 10.75, y: 5.15, r: 0.2 },
  ];
  const todas = [...fixas];
  let semente = 11;
  while (todas.length < 27 && semente < 5000) {
    const a = aleatorio(semente++) * Math.PI * 2;
    const d = Math.sqrt(aleatorio(semente++)) * 3.1;
    const x = CENTRO.x + Math.cos(a) * d;
    const y = CENTRO.y + Math.sin(a) * d;
    if (distArco(x, y) > 7.55) continue; // só abaixo da faixa
    if (todas.some((e) => Math.hypot(e.x - x, e.y - y) < 0.62)) continue;
    todas.push({ x, y, r: 0.08 + aleatorio(semente++) * 0.11 });
  }
  cache = todas.map((e, i) => ({ ...e, ordem: i }));
  return cache;
}

/** Ponto da faixa (no meio dela) na altura x, em M. */
export function yDaFaixa(x: number, raio = 8.25) {
  return ARCO.y - Math.sqrt(raio * raio - (x - ARCO.x) ** 2);
}

type PropsEsfera = {
  /** 0→1 por estrela (acende); padrão 1 */
  brilhoEstrela?: (e: Estrela) => number;
  corLetra?: string;
  brilhoLetra?: number; // 0→1, halo nas letras
  fonteLetra?: React.CSSProperties;
  monocromatico?: string; // cor única (selo em tinta)
  idBase: string;
};

/** A esfera azul com a faixa "ORDEM E PROGRESSO" e as estrelas, em coordenadas da bandeira (centro 10,7, raio 3,5). */
export const EsferaBandeira: React.FC<PropsEsfera> = ({ brilhoEstrela, corLetra, brilhoLetra = 0, fonteLetra, monocromatico, idBase }) => {
  const mono = monocromatico;
  const estrelas = estrelasDaBandeira();
  const xa = 6.62;
  const xb = 13.38;
  const caminhoTexto = `M${xa} ${yDaFaixa(xa).toFixed(3)} A8.25 8.25 0 0 1 ${xb} ${yDaFaixa(xb).toFixed(3)}`;
  return (
    <g>
      <defs>
        <clipPath id={`${idBase}-circ`}>
          <circle cx={CENTRO.x} cy={CENTRO.y} r={RAIO} />
        </clipPath>
        <path id={`${idBase}-txt`} d={caminhoTexto} />
      </defs>
      <circle cx={CENTRO.x} cy={CENTRO.y} r={RAIO} fill={mono ? 'none' : AZUL} stroke={mono ?? 'none'} strokeWidth={mono ? 0.16 : 0} />
      <g clipPath={`url(#${idBase}-circ)`}>
        {/* faixa branca: anel entre os raios 8 e 8,5 */}
        <circle cx={ARCO.x} cy={ARCO.y} r={8.25} fill="none" stroke={mono ?? BRANCO} strokeWidth={mono ? 0.08 : 0.5} />
        {mono && <circle cx={ARCO.x} cy={ARCO.y} r={8.5} fill="none" stroke={mono} strokeWidth={0.08} />}
        {mono && <circle cx={ARCO.x} cy={ARCO.y} r={8.0} fill="none" stroke={mono} strokeWidth={0.08} />}
        {estrelas.map((e) => {
          const b = brilhoEstrela ? brilhoEstrela(e) : 1;
          return (
            <g key={e.ordem}>
              {b > 0.05 && !mono && <circle cx={e.x} cy={e.y} r={e.r * 2.6} fill={BRANCO} opacity={0.22 * b} />}
              <path d={caminhoEstrela(e.x, e.y, e.r)} fill={mono ?? BRANCO} opacity={mono ? 1 : 0.3 + 0.7 * b} />
            </g>
          );
        })}
      </g>
      {brilhoLetra > 0.01 && !mono && (
        <text fontSize={0.4} fontWeight={900} textAnchor="middle" fill={AMARELO} opacity={brilhoLetra * 0.8} style={{ ...fonteLetra, filter: 'blur(0.06px)' }} stroke={AMARELO} strokeWidth={0.12}>
          <textPath href={`#${idBase}-txt`} startOffset="50%" dominantBaseline="central">ORDEM E PROGRESSO</textPath>
        </text>
      )}
      <text fontSize={0.4} fontWeight={900} textAnchor="middle" fill={corLetra ?? mono ?? VERDE} style={{ ...fonteLetra, letterSpacing: 0.02 }}>
        <textPath href={`#${idBase}-txt`} startOffset="50%" dominantBaseline="central">ORDEM E PROGRESSO</textPath>
      </text>
    </g>
  );
};
