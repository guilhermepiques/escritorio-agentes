// Gramado de estádio à noite, visto de trás da marca do pênalti olhando para o gol:
// grama em faixas de corte com textura, linhas do campo levemente gastas, gol com rede,
// arquibancada só como manchas escuras com luzinhas de celular piscando (sem bandeira,
// faixa, escudo nem torcida reconhecível), quatro torres de refletor com fachos varrendo
// devagar e mosquitinhos brilhando nos fachos. Nada de logo ou cor de clube além do verde.
//
// Geometria: o chão é um plano em perspectiva. Um ponto do campo (X lateral, D distância
// da câmera, em "unidades" de ~6 m) vai para a tela em  x = 540 + F·X/D,  y = HORIZ + F/D.
// Marca do pênalti em [0.5, 0.797] e centro do gol em [0.5, 0.56] (pontos para peças soltas).
import React from 'react';
import { MUNDO } from '../camera2d';
import { aleatorio } from '../util';
import { Camada, type PropsCenario } from './comum';

type Dados = { grama1?: string; grama2?: string; ceu?: string; gol?: boolean; refletores?: boolean };

const F = 1800;
const HORIZ = 700;
const U = 6; // metros por unidade
const D_GOL = 4; // linha do gol
const proj = (X: number, D: number, Y = 0) => [540 + (F * X) / D, HORIZ + (F * (1 - Y)) / D] as const;
const m = (metros: number) => metros / U;

/** Linha no chão, amostrada em pontos do campo (X, D) e projetada. */
const caminho = (pts: Array<[number, number]>) => pts.map(([X, D], i) => `${i ? 'L' : 'M'} ${proj(X, D)[0].toFixed(1)} ${proj(X, D)[1].toFixed(1)}`).join(' ');

export const Gramado: React.FC<PropsCenario> = ({ dados, t, pose }) => {
  const d = dados as Dados;
  const g1 = d.grama1 ?? '#1F8A3E';
  const g2 = d.grama2 ?? '#239A46';
  const ceu = d.ceu ?? '#0C1B2E';
  const baseY = MUNDO.y + MUNDO.h;
  const fundoCampoY = proj(0, D_GOL + m(5))[1]; // fim do gramado atrás do gol (placas)

  // faixas de corte da grama, atravessadas (paralelas à linha do gol), mais largas perto da câmera
  const faixas: React.ReactNode[] = [];
  const largFaixa = m(5.5);
  for (let k = 0; k < 7; k++) {
    const dLonge = D_GOL + m(5) - k * largFaixa;
    if (dLonge <= 0.3) break;
    const dPerto = Math.max(0.2, dLonge - largFaixa);
    const y0 = proj(0, dLonge)[1];
    const y1 = proj(0, dPerto)[1];
    faixas.push(<rect key={k} x={MUNDO.x - 400} y={y0} width={MUNDO.w + 800} height={y1 - y0} fill={k % 2 ? g1 : g2} />);
    if (k % 2 === 0) faixas.push(<rect key={`b${k}`} x={MUNDO.x - 400} y={y0} width={MUNDO.w + 800} height={y1 - y0} fill="#ffffff" opacity={0.035} />);
  }
  // linhas do campo (grande área, pequena área, marca do pênalti, meia-lua, linha do gol)
  const golY = D_GOL;
  const linhas: string[] = [];
  linhas.push(caminho([[-m(40), golY], [m(40), golY]]));
  const ga = m(20.16), gp = m(16.5); // grande área: meia largura e profundidade
  linhas.push(caminho([[-ga, golY], [-ga, golY - gp], [ga, golY - gp], [ga, golY]]));
  const pa = m(9.16), pp = m(5.5);
  linhas.push(caminho([[-pa, golY], [-pa, golY - pp], [pa, golY - pp], [pa, golY]]));
  const marcaD = golY - m(11);
  const r = m(9.15);
  const arco: Array<[number, number]> = [];
  for (let a = 0; a <= 180; a += 6) {
    const x = Math.cos((a * Math.PI) / 180) * r;
    const dd = marcaD - Math.sin((a * Math.PI) / 180) * r;
    if (dd < golY - gp) arco.push([x, dd]);
  }
  if (arco.length > 1) linhas.push(caminho(arco));
  const marca = proj(0, marcaD);

  // gol: traves, travessão e rede (2 m de fundo)
  const meioGol = m(7.32) / 2;
  const alt = m(2.44);
  const fundoGol = golY + m(2);
  const [plx, ply] = proj(-meioGol, golY);
  const [prx] = proj(meioGol, golY);
  const [, tTop] = proj(-meioGol, golY, alt);
  const [blx, bly] = proj(-meioGol, fundoGol);
  const [brx] = proj(meioGol, fundoGol);
  const [, bTop] = proj(-meioGol, fundoGol, alt * 0.75);
  const rede: React.ReactNode[] = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    rede.push(<line key={`v${i}`} x1={blx + (brx - blx) * u} y1={bTop} x2={blx + (brx - blx) * u} y2={bly} />);
    rede.push(<line key={`f${i}`} x1={plx + (prx - plx) * u} y1={tTop} x2={blx + (brx - blx) * u} y2={bTop} />);
  }
  for (let j = 0; j <= 8; j++) {
    const v = j / 8;
    rede.push(<line key={`h${j}`} x1={blx} y1={bTop + (bly - bTop) * v} x2={brx} y2={bTop + (bly - bTop) * v} />);
    rede.push(<line key={`le${j}`} x1={plx} y1={tTop + (ply - tTop) * v} x2={blx} y2={bTop + (bly - bTop) * v} />);
    rede.push(<line key={`ld${j}`} x1={prx} y1={tTop + (ply - tTop) * v} x2={brx} y2={bTop + (bly - bTop) * v} />);
  }
  const pesoTrave = 12;

  // refletores: 4 torres (duas grandes nas pontas, duas ao fundo), fachos varrendo devagar
  const torres = [
    { x: -150, y: 120, e: 1.25, lado: 1 },
    { x: 1230, y: 120, e: 1.25, lado: -1 },
    { x: 170, y: 360, e: 0.7, lado: 1 },
    { x: 910, y: 360, e: 0.7, lado: -1 },
  ];

  return (
    <>
      {/* céu e névoa */}
      <Camada pose={pose} fator={0.15}>
        <defs>
          <linearGradient id="gram-ceu" x1="0" y1={MUNDO.y} x2="0" y2={900} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#050c18" />
            <stop offset="0.7" stopColor={ceu} />
            <stop offset="1" stopColor="#1d3550" />
          </linearGradient>
        </defs>
        <rect x={MUNDO.x} y={MUNDO.y} width={MUNDO.w} height={MUNDO.h} fill="url(#gram-ceu)" />
        {Array.from({ length: 40 }, (_, i) => (
          <circle key={i} cx={MUNDO.x + aleatorio(i + 31) * MUNDO.w} cy={MUNDO.y + aleatorio(i + 77) * 700} r={1.5 + aleatorio(i + 5) * 2} fill="#fff" opacity={0.2 + 0.4 * Math.abs(Math.sin(t * (0.6 + aleatorio(i) * 1.2) + i))} />
        ))}
        {[0, 1, 2].map((i) => {
          const x = MUNDO.x + ((aleatorio(i + 3) * MUNDO.w + t * (10 + i * 4)) % (MUNDO.w + 800)) - 400;
          return <ellipse key={i} cx={x} cy={250 + i * 140} rx={520} ry={60} fill="#9fb6d6" opacity={0.06} />;
        })}
      </Camada>

      {/* arquibancada: manchas escuras em degraus com luzinhas de celular */}
      <Camada pose={pose} fator={0.55}>
        <defs>
          <linearGradient id="gram-arq" x1="0" y1={420} x2="0" y2={fundoCampoY} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#0a1f16" />
            <stop offset="1" stopColor="#123826" />
          </linearGradient>
        </defs>
        <path d={`M ${MUNDO.x} ${fundoCampoY + 40} L ${MUNDO.x} 470 Q 540 400 ${MUNDO.x + MUNDO.w} 470 L ${MUNDO.x + MUNDO.w} ${fundoCampoY + 40} Z`} fill="url(#gram-arq)" />
        {Array.from({ length: 9 }, (_, i) => {
          const y = 480 + i * ((fundoCampoY - 500) / 9);
          return <rect key={i} x={MUNDO.x} y={y} width={MUNDO.w} height={5} fill="#000" opacity={0.28} />;
        })}
        {Array.from({ length: 170 }, (_, i) => {
          const x = MUNDO.x + aleatorio(i + 900) * MUNDO.w;
          const y = 470 + aleatorio(i + 1300) * (fundoCampoY - 500);
          const on = Math.sin(t * (0.5 + aleatorio(i + 50) * 1.4) + i * 2.1);
          return <circle key={i} cx={x} cy={y} r={2.2 + aleatorio(i + 7) * 2} fill={i % 5 ? '#f4f8ff' : '#d8ffd0'} opacity={on > 0.2 ? 0.35 + 0.5 * on : 0.08} />;
        })}
        {/* placas de publicidade apagadas (sem texto), só uma faixa de luz verde correndo */}
        <rect x={MUNDO.x} y={fundoCampoY - 6} width={MUNDO.w} height={46} fill="#0b2416" />
        <rect x={MUNDO.x + ((t * 120) % MUNDO.w)} y={fundoCampoY} width={260} height={34} fill="#7CFF6B" opacity={0.14} />
      </Camada>

      {/* torres de refletor (atrás do campo) */}
      <Camada pose={pose} fator={0.4}>
        <defs>
          <linearGradient id="gram-facho" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f4fbff" stopOpacity={0.42} />
            <stop offset="1" stopColor="#f4fbff" stopOpacity={0} />
          </linearGradient>
          <radialGradient id="gram-halo">
            <stop offset="0" stopColor="#ffffff" stopOpacity={0.9} />
            <stop offset="0.3" stopColor="#e8f4ff" stopOpacity={0.35} />
            <stop offset="1" stopColor="#e8f4ff" stopOpacity={0} />
          </radialGradient>
        </defs>
        {torres.map((tr, i) => {
          const ang = tr.lado * (28 + Math.sin(t * (0.35 + i * 0.07) + i * 1.3) * 9);
          return (
            <g key={i}>
              <g transform={`translate(${tr.x} ${tr.y}) rotate(${-ang})`} style={{ mixBlendMode: 'screen' }}>
                <path d={`M ${-60 * tr.e} 0 L ${60 * tr.e} 0 L ${520 * tr.e} 2200 L ${-520 * tr.e} 2200 Z`} fill="url(#gram-facho)" />
                {/* mosquitinhos brilhando dentro do facho */}
                {Array.from({ length: 22 }, (_, k) => {
                  const fy = ((aleatorio(k + i * 50) * 1600 + t * (25 + aleatorio(k + 3) * 30)) % 1600) + 100;
                  const fx = (aleatorio(k + i * 50 + 9) - 0.5) * (fy / 2200) * 900 * tr.e + Math.sin(t * 2 + k) * 14;
                  return <circle key={k} cx={fx} cy={fy} r={2 + aleatorio(k + 1) * 2.5} fill="#fff" opacity={0.25 + 0.45 * Math.abs(Math.sin(t * 3 + k))} />;
                })}
              </g>
              {/* poste e banco de lâmpadas */}
              <rect x={tr.x - 9 * tr.e} y={tr.y} width={18 * tr.e} height={900} fill="#0a1220" />
              <rect x={tr.x - 95 * tr.e} y={tr.y - 70 * tr.e} width={190 * tr.e} height={84 * tr.e} rx={8} fill="#1a2433" />
              {Array.from({ length: 8 }, (_, k) => (
                <circle key={k} cx={tr.x + (-72 + (k % 4) * 48) * tr.e} cy={tr.y + (-48 + Math.floor(k / 4) * 40) * tr.e} r={15 * tr.e} fill="#fbfdff" />
              ))}
              <circle cx={tr.x} cy={tr.y - 28 * tr.e} r={260 * tr.e} fill="url(#gram-halo)" opacity={0.85 + Math.sin(t * 1.7 + i) * 0.08} />
            </g>
          );
        })}
      </Camada>

      {/* gramado, linhas e gol */}
      <Camada pose={pose} fator={1}>
        <defs>
          {/* textura em ladrilho (padrão SVG: vale em qualquer zoom, ao contrário de filtro em área grande) */}
          <pattern id="gram-textura" width={140} height={90} patternUnits="userSpaceOnUse">
            {Array.from({ length: 70 }, (_, i) => {
              const x = aleatorio(i + 4000) * 140;
              const y = aleatorio(i + 4100) * 90;
              const h = 5 + aleatorio(i + 4200) * 9;
              return <line key={i} x1={x} y1={y} x2={x + (aleatorio(i + 4300) - 0.5) * 4} y2={y - h} stroke={i % 3 ? '#0c4a1e' : '#6fd38a'} strokeOpacity={i % 3 ? 0.35 : 0.22} strokeWidth={1.6} strokeLinecap="round" />;
            })}
          </pattern>
          <linearGradient id="gram-sombra" x1="0" y1={fundoCampoY} x2="0" y2={baseY} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#000" stopOpacity={0.35} />
            <stop offset="0.25" stopColor="#000" stopOpacity={0} />
            <stop offset="0.8" stopColor="#000" stopOpacity={0} />
            <stop offset="1" stopColor="#000" stopOpacity={0.4} />
          </linearGradient>
          <radialGradient id="gram-luz" cx={540} cy={1500} r={1300} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#eaffd8" stopOpacity={0.16} />
            <stop offset="1" stopColor="#eaffd8" stopOpacity={0} />
          </radialGradient>
        </defs>
        <rect x={MUNDO.x} y={fundoCampoY} width={MUNDO.w} height={baseY - fundoCampoY} fill={g1} />
        {faixas}
        {/* manchas grandes de tom (grama com variação) */}
        {Array.from({ length: 26 }, (_, i) => (
          <ellipse key={`m${i}`} cx={MUNDO.x + aleatorio(i + 5000) * MUNDO.w} cy={fundoCampoY + 60 + aleatorio(i + 5100) * (baseY - fundoCampoY)} rx={120 + aleatorio(i + 5200) * 260} ry={40 + aleatorio(i + 5300) * 90} fill={i % 2 ? '#0b3d18' : '#5cc97a'} opacity={i % 2 ? 0.16 : 0.07} />
        ))}
        <rect x={MUNDO.x - 400} y={fundoCampoY} width={MUNDO.w + 800} height={baseY - fundoCampoY} fill="url(#gram-textura)" />
        {/* folhinhas no primeiro plano, balançando de leve */}
        {Array.from({ length: 160 }, (_, i) => {
          const y = 1250 + aleatorio(i + 3000) * (baseY - 1250);
          const x = MUNDO.x + aleatorio(i + 3100) * MUNDO.w;
          const h = 8 + ((y - 1250) / (baseY - 1250)) * 34;
          const b = Math.sin(t * 1.6 + i) * h * 0.25;
          return <path key={i} d={`M ${x} ${y} q ${b * 0.4} ${-h * 0.6} ${b} ${-h}`} stroke={i % 3 ? '#2db455' : '#156b2f'} strokeWidth={2 + h / 14} fill="none" opacity={0.7} strokeLinecap="round" />;
        })}
        <g stroke="#f3f7f0" strokeOpacity={0.82} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {linhas.map((dd, i) => (
            <path key={i} d={dd} strokeWidth={7} />
          ))}
        </g>
        {/* marca do pênalti */}
        <ellipse cx={marca[0]} cy={marca[1]} rx={16} ry={7} fill="#f3f7f0" opacity={0.9} />
        <rect x={MUNDO.x} y={fundoCampoY} width={MUNDO.w} height={baseY - fundoCampoY} fill="url(#gram-luz)" />
        <rect x={MUNDO.x} y={fundoCampoY} width={MUNDO.w} height={baseY - fundoCampoY} fill="url(#gram-sombra)" />
        {d.gol !== false ? (
          <g>
            {/* sombra do gol no gramado */}
            <path d={`M ${plx} ${ply} L ${prx} ${ply} L ${brx + 30} ${bly + 6} L ${blx - 30} ${bly + 6} Z`} fill="#000" opacity={0.22} />
            <g stroke="#e9f0f2" strokeOpacity={0.5} strokeWidth={2.2}>
              {rede}
            </g>
            {/* traves */}
            <rect x={plx - pesoTrave / 2} y={tTop} width={pesoTrave} height={ply - tTop} fill="#ffffff" />
            <rect x={prx - pesoTrave / 2} y={tTop} width={pesoTrave} height={ply - tTop} fill="#ffffff" />
            <rect x={plx - pesoTrave / 2} y={tTop - pesoTrave / 2} width={prx - plx + pesoTrave} height={pesoTrave} fill="#ffffff" />
            <rect x={plx - pesoTrave / 2} y={tTop} width={4} height={ply - tTop} fill="#b9c4c8" />
          </g>
        ) : null}
      </Camada>
    </>
  );
};

/** Pontos úteis do cenário, em fração da tela (para "ponto" das peças soltas). */
export const PONTOS_GRAMADO = {
  marca: [proj(0, D_GOL - m(11))[0] / 1080, proj(0, D_GOL - m(11))[1] / 1920],
  gol: [0.5, (proj(0, D_GOL, m(2.44) * 0.45)[1]) / 1920],
};
