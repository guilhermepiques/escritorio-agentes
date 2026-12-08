// Mapa de cidade à noite em vista inclinada de drone, desenhado a partir de dados abertos do
// OpenStreetMap (© colaboradores do OpenStreetMap, ODbL): vias em ciano, avenidas grandes
// mais claras, rios com brilho correndo na direção da corrente, parques com pontinhos, mar,
// e o céu noturno no terço de cima (degradê, estrelas em três profundidades, nuvens finas).
// O crédito do OSM fica fixo no canto de baixo à esquerda, em todas as cenas com o mapa.
//
// Dados: src/dados/<mapa>.json (linhas em km a leste/norte do centro), gerados de uma consulta
// ao Overpass; ver o README ("Mapa de cidade"). Projeção: mapa-proj.ts.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { MUNDO } from '../camera2d';
import { fonte } from '../estilos/fontes';
import { aleatorio } from '../util';
import { Camada, type PropsCenario } from './comum';
import { HORIZONTE, Z_MIN, caminhoMapa, projMapa } from './mapa-proj';
import saoPaulo from '../dados/sao-paulo.json';

type DadosMapa = { grande: number[][][]; via: number[][][]; menor: number[][][]; rio: number[][][]; costa: number[][][]; parque: number[][][] };
const MAPAS: Record<string, DadosMapa> = { 'sao-paulo': saoPaulo as DadosMapa };

type Dados = { mapa?: string; credito?: boolean | string; fundo?: string; via?: string; grande?: string; rio?: string; parque?: string };

// caminhos projetados uma vez só (a câmera 2D mexe por CSS)
const cache: Record<string, Record<string, string>> = {};
function caminhos(nome: string) {
  if (cache[nome]) return cache[nome];
  const m = MAPAS[nome] ?? MAPAS['sao-paulo'];
  const junta = (lista: number[][][], fechar = false) => lista.map((l) => caminhoMapa(l, fechar)).join('');
  // mar: a linha da costa principal (terra à esquerda) fechada pelo lado do mar
  const principal = [...m.costa].sort((a, b) => b.length - a.length)[0] ?? [];
  const ilhas = m.costa.filter((c) => c !== principal && c.length > 3);
  let mar = '';
  if (principal.length > 2) {
    const ini = principal[0];
    const fim = principal[principal.length - 1];
    mar = caminhoMapa([...principal, [fim[0] + 80, fim[1]], [fim[0] + 80, -66], [ini[0] - 90, -66], [ini[0] - 90, ini[1]], ini], true);
  }
  // terra: um quadrilátero grande do horizonte até perto da câmera
  const terra = caminhoMapa([[-400, 400], [400, 400], [400, -66], [-400, -66]], true);
  cache[nome] = {
    terra,
    mar,
    ilhas: junta(ilhas, true),
    parque: junta(m.parque, true),
    menor: junta(m.menor),
    via: junta(m.via),
    grande: junta(m.grande),
    rio: junta(m.rio),
  };
  return cache[nome];
}

export const MapaNoite: React.FC<PropsCenario> = ({ dados, t, pose }) => {
  const d = dados as Dados;
  const c = caminhos(d.mapa ?? 'sao-paulo');
  const fundo = d.fundo ?? '#0E1A2B';
  const corVia = d.via ?? '#5FD3E0';
  const corGrande = d.grande ?? '#A8F0F7';
  const corRio = d.rio ?? '#2E7BD6';
  const corParque = d.parque ?? '#1E4D3A';
  const credito = d.credito === false ? null : typeof d.credito === 'string' ? d.credito : 'Mapa: © colaboradores do OpenStreetMap';
  const [, yPerto] = projMapa(0, -40);
  const esp = (PX: number) => Math.max(0.6, PX);
  return (
    <>
      {/* céu: degradê + estrelas ao longe */}
      <Camada pose={pose} fator={0.08}>
        <defs>
          <linearGradient id="mn-ceu" x1="0" y1={MUNDO.y} x2="0" y2={HORIZONTE + 60} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#050A18" />
            <stop offset="0.75" stopColor="#16244A" />
            <stop offset="1" stopColor="#24386a" />
          </linearGradient>
        </defs>
        <rect x={MUNDO.x - 800} y={MUNDO.y - 800} width={MUNDO.w + 1600} height={MUNDO.h + 1600} fill="url(#mn-ceu)" />
        {Array.from({ length: 90 }, (_, i) => (
          <circle key={i} cx={MUNDO.x - 600 + aleatorio(i + 11) * (MUNDO.w + 1200)} cy={MUNDO.y - 600 + aleatorio(i + 21) * (HORIZONTE - MUNDO.y + 600)} r={1 + aleatorio(i + 31) * 1.4} fill="#fff" opacity={0.25 + 0.55 * Math.abs(Math.sin(t * (0.5 + aleatorio(i + 41) * 1.5) + i))} />
        ))}
      </Camada>
      <Camada pose={pose} fator={0.18}>
        {Array.from({ length: 45 }, (_, i) => (
          <circle key={i} cx={MUNDO.x - 500 + aleatorio(i + 111) * (MUNDO.w + 1000)} cy={MUNDO.y - 500 + aleatorio(i + 121) * (HORIZONTE - MUNDO.y + 450)} r={1.6 + aleatorio(i + 131) * 1.8} fill="#e8eeff" opacity={0.35 + 0.6 * Math.abs(Math.sin(t * (0.7 + aleatorio(i + 141) * 1.2) + i * 1.7))} />
        ))}
        {/* nuvens finas passando */}
        {Array.from({ length: 5 }, (_, i) => {
          const faixa = MUNDO.w + 2000;
          const x = MUNDO.x - 1000 + ((aleatorio(i + 7) * faixa + t * (14 + i * 5)) % faixa);
          const y = MUNDO.y + 150 + aleatorio(i + 17) * (HORIZONTE - MUNDO.y - 250);
          return <ellipse key={i} cx={x} cy={y} rx={380 + aleatorio(i) * 260} ry={18 + aleatorio(i + 3) * 16} fill="#8fa3d6" opacity={0.12} />;
        })}
      </Camada>
      <Camada pose={pose} fator={0.35}>
        {Array.from({ length: 22 }, (_, i) => (
          <circle key={i} cx={MUNDO.x - 300 + aleatorio(i + 211) * (MUNDO.w + 600)} cy={MUNDO.y - 300 + aleatorio(i + 221) * (HORIZONTE - MUNDO.y + 200)} r={2.4 + aleatorio(i + 231) * 1.6} fill="#ffffff" opacity={0.5 + 0.5 * Math.abs(Math.sin(t * (0.9 + aleatorio(i + 241)) + i))} />
        ))}
      </Camada>

      {/* o mapa no chão */}
      <Camada pose={pose} fator={1}>
        <defs>
          {/* textura de papel escuro em ladrilho (padrão SVG: vale em qualquer zoom) */}
          <pattern id="mn-papel" width={160} height={160} patternUnits="userSpaceOnUse">
            {Array.from({ length: 46 }, (_, i) => (
              <circle key={i} cx={aleatorio(i + 900) * 160} cy={aleatorio(i + 950) * 160} r={0.8 + aleatorio(i + 990) * 2.2} fill={i % 2 ? '#2b4a74' : '#050A18'} opacity={0.35} />
            ))}
            {Array.from({ length: 6 }, (_, i) => (
              <line key={`f${i}`} x1={aleatorio(i + 1100) * 160} y1={aleatorio(i + 1110) * 160} x2={aleatorio(i + 1100) * 160 + 30} y2={aleatorio(i + 1110) * 160 + 8} stroke="#3a5a86" strokeOpacity={0.18} strokeWidth={1.2} />
            ))}
          </pattern>
          <pattern id="mn-pontos" width={9} height={9} patternUnits="userSpaceOnUse">
            <circle cx={4.5} cy={4.5} r={1.6} fill="#4fa37a" opacity={0.7} />
          </pattern>
          <linearGradient id="mn-nevoa" x1="0" y1={HORIZONTE - 10} x2="0" y2={HORIZONTE + 260} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#24386a" stopOpacity={1} />
            <stop offset="0.45" stopColor="#1b2b50" stopOpacity={0.7} />
            <stop offset="1" stopColor="#16244A" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="mn-perto" x1="0" y1={yPerto} x2="0" y2={yPerto + 900} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#050A18" stopOpacity={0} />
            <stop offset="1" stopColor="#050A18" stopOpacity={0.55} />
          </linearGradient>
          <radialGradient id="mn-cidade" cx={540} cy={1120} r={700} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ffcf8a" stopOpacity={0.1} />
            <stop offset="1" stopColor="#ffcf8a" stopOpacity={0} />
          </radialGradient>
        </defs>
        <path d={c.terra} fill={fundo} />
        <path d={c.terra} fill="url(#mn-papel)" />
        <path d={c.mar} fill="#0a1630" />
        <path d={c.mar} fill="none" stroke={corVia} strokeOpacity={0.35} strokeWidth={1.5} />
        <path d={c.ilhas} fill={fundo} stroke={corVia} strokeOpacity={0.3} strokeWidth={1} />
        <path d={c.parque} fill={corParque} opacity={0.9} />
        <path d={c.parque} fill="url(#mn-pontos)" />
        <ellipse cx={540} cy={1120} rx={700} ry={420} fill="url(#mn-cidade)" />
        <path d={c.menor} fill="none" stroke={corVia} strokeOpacity={0.5} strokeWidth={esp(1.5)} strokeLinecap="round" strokeLinejoin="round" />
        <path d={c.via} fill="none" stroke={corVia} strokeOpacity={0.22} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
        <path d={c.via} fill="none" stroke={corVia} strokeOpacity={0.75} strokeWidth={esp(2)} strokeLinecap="round" strokeLinejoin="round" />
        <path d={c.grande} fill="none" stroke={corGrande} strokeOpacity={0.35} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
        <path d={c.grande} fill="none" stroke={corGrande} strokeOpacity={0.95} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
        {/* rios: corpo azul + brilho correndo na direção da corrente */}
        <path d={c.rio} fill="none" stroke={corRio} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" opacity={0.95} />
        <path d={c.rio} fill="none" stroke="#9fd0ff" strokeWidth={2.4} strokeLinecap="round" strokeDasharray="18 60" strokeDashoffset={-t * 22} opacity={0.75} />
        <rect x={MUNDO.x - 1200} y={HORIZONTE - 10} width={MUNDO.w + 2400} height={280} fill="url(#mn-nevoa)" />
        <rect x={MUNDO.x - 1200} y={yPerto} width={MUNDO.w + 2400} height={3000} fill="url(#mn-perto)" />
        {/* luzinhas da cidade piscando (pontos nas vias grandes) */}
        {Array.from({ length: 60 }, (_, i) => {
          const X = (aleatorio(i + 501) - 0.5) * 50;
          const Y = (aleatorio(i + 601) - 0.5) * 40;
          const [x, y, z] = projMapa(X, Y);
          if (z < Z_MIN) return null;
          return <circle key={i} cx={x} cy={y} r={1.8} fill="#ffe2a8" opacity={0.25 + 0.5 * Math.abs(Math.sin(t * (0.4 + aleatorio(i + 701)) + i))} />;
        })}
      </Camada>
      {credito ? (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <div style={{ position: 'absolute', left: 70, top: 1438, ...fonte('Space Grotesk'), fontSize: 26, color: 'rgba(255,255,255,0.6)', textShadow: '0 1px 4px rgba(0,0,0,0.8)', whiteSpace: 'nowrap' }}>{credito}</div>
        </AbsoluteFill>
      ) : null}
    </>
  );
};
