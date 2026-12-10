// Miolo: o mascote do canal (séries "Quiz do Miolo" e "O Miolo Explica").
// Fica numa camada acima das cenas, no vídeo inteiro: não entra nem sai a cada cena.
// Cada cena diz a expressão e a pose ("mascote" no video.json); a boca mexe sozinha com a narração,
// sílaba por sílaba, a partir do tempo de cada palavra. Ele respira, pisca sozinho e pula quando reage.
// O render.mjs ainda põe reações automáticas (pensa no cronômetro, comemora a resposta) onde o roteiro
// não disse nada, e os trechos em que ele olha para a pergunta (config.olhar).
// Folha de referência (cores, regras, expressões e poses): rascunhos/series/miolo-referencia.html.

import React, { useContext } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Cena, ConfigMascote, ExpressaoMiolo, PoseMiolo } from './tipos';
import { ContextoMolde } from './Serie';
import { SEGURO } from './util';

const D = '#2B1B2E'; // contorno
const ROSA = '#FF9BBE';
const DOBRA = '#E0668F';
const BRILHO = '#FFD3E2';
const TENIS = '#3D7BFF';
const LINGUA = '#FF6B8A';
const SUOR = '#8FD3FF';

// rosto (coordenadas do desenho, viewBox 0 0 240 262)
const LX = 103;
const RX = 139;
const EY = 112;
const MX = 121;
const MY = 138;
const S = 1.15;
const MW = 15;

const BLOBS: Array<[number, number, number]> = [
  [80, 98, 40],
  [120, 72, 46],
  [160, 98, 40],
  [96, 134, 42],
  [144, 134, 42],
];

// ---------- rosto ----------

const Olho: React.FC<{ x: number; r?: number; px?: number; py?: number; pr?: number; brilho?: boolean }> = ({ x, r = 10, px = 1.5, py = -1, pr = 5, brilho = true }) => (
  <g>
    <circle cx={x} cy={EY} r={r * S} fill="#fff" stroke={D} strokeWidth={2.5 * S} />
    <circle cx={x + px * S} cy={EY + py * S} r={pr * S} fill={D} />
    {brilho ? <circle cx={x + px * S + 1.8 * S} cy={EY + py * S - 2 * S} r={1.6 * S} fill="#fff" /> : null}
  </g>
);

const Sobr: React.FC<{ x: number; y: number; inclin?: number }> = ({ x, y, inclin = 0 }) => (
  <path d={`M${x - 9 * S} ${y + inclin * S} L${x + 9 * S} ${y - inclin * S}`} stroke={D} strokeWidth={3.5 * S} strokeLinecap="round" />
);

const Fechado: React.FC<{ x: number; y?: number; cima?: boolean }> = ({ x, y = EY, cima = true }) => (
  <path d={`M${x - 9 * S} ${y + 2 * S} Q${x} ${y + (cima ? -9 : 7) * S} ${x + 9 * S} ${y + 2 * S}`} fill="none" stroke={D} strokeWidth={4 * S} strokeLinecap="round" />
);

const Palpebra: React.FC<{ x: number }> = ({ x }) => {
  const rr = 10 * S + 1.5;
  return <path d={`M${x - rr} ${EY - 1} A${rr} ${rr} 0 0 1 ${x + rr} ${EY - 1} Z`} fill={ROSA} stroke={D} strokeWidth={2.5 * S} />;
};

const sorriso = (f = 0.7) => <path d={`M${MX - MW} ${MY} Q${MX} ${MY + MW * f} ${MX + MW} ${MY}`} fill="none" stroke={D} strokeWidth={4 * S} strokeLinecap="round" />;

/** Boca aberta: `a` de 0 (fechada) a 1 (bem aberta). */
const bocaAberta = (a: number, larga = 1) => {
  if (a < 0.08) return <path d={`M${MX - MW * 0.6} ${MY + 1} Q${MX} ${MY + 5} ${MX + MW * 0.6} ${MY + 1}`} fill="none" stroke={D} strokeWidth={4 * S} strokeLinecap="round" />;
  const w = MW * (0.62 + 0.38 * a) * larga;
  const h = 5 + 19 * a;
  return (
    <g>
      <path d={`M${MX - w} ${MY - 2} Q${MX} ${MY - 2 + h * 2} ${MX + w} ${MY - 2} Z`} fill={D} stroke={D} strokeWidth={3} strokeLinejoin="round" />
      {a > 0.35 ? <ellipse cx={MX} cy={MY - 2 + h * 0.75} rx={w * 0.45} ry={h * 0.22} fill={LINGUA} /> : null}
    </g>
  );
};

type Rosto = { olhos: React.ReactNode; piscaveis: boolean; boca: React.ReactNode; resto?: React.ReactNode };
/** Para onde as pupilas vão além do normal (unidades do desenho; [0, 0] = olhando para quem assiste). */
type Olhar = [number, number];

const ROSTOS: Record<ExpressaoMiolo, (o: Olhar) => Rosto> = {
  normal: ([ox, oy]) => ({ olhos: <><Olho x={LX} px={1.5 + ox} py={-1 + oy} /><Olho x={RX} px={1.5 + ox} py={-1 + oy} /></>, piscaveis: true, boca: sorriso() }),
  falando: ([ox, oy]) => ({ olhos: <><Olho x={LX} px={1.5 + ox} py={-1 + oy} /><Olho x={RX} px={1.5 + ox} py={-1 + oy} /></>, piscaveis: true, boca: bocaAberta(0.55) }),
  pensando: () => ({
    olhos: <><Olho x={LX} px={4} py={-4} pr={4.5} brilho={false} /><Olho x={RX} px={4} py={-4} pr={4.5} brilho={false} /></>,
    piscaveis: true,
    boca: <path d={`M${MX - MW * 0.6} ${MY + 3} L${MX + MW * 0.7} ${MY}`} stroke={D} strokeWidth={4 * S} strokeLinecap="round" />,
    resto: <Sobr x={RX} y={EY - 19} inclin={2} />,
  }),
  surpreso: ([ox, oy]) => ({
    olhos: <><Olho x={LX} r={13} px={ox * 1.3} py={oy * 1.3} pr={3.8} /><Olho x={RX} r={13} px={ox * 1.3} py={oy * 1.3} pr={3.8} /></>,
    piscaveis: true,
    boca: <ellipse cx={MX} cy={MY + 5} rx={6.5 * S} ry={9 * S} fill={D} />,
    resto: (
      <>
        <path d={`M${LX - 9} ${EY - 23} Q${LX} ${EY - 30} ${LX + 9} ${EY - 23}`} fill="none" stroke={D} strokeWidth={3.5 * S} strokeLinecap="round" />
        <path d={`M${RX - 9} ${EY - 23} Q${RX} ${EY - 30} ${RX + 9} ${EY - 23}`} fill="none" stroke={D} strokeWidth={3.5 * S} strokeLinecap="round" />
      </>
    ),
  }),
  acertou: () => ({ olhos: <><Fechado x={LX} /><Fechado x={RX} /></>, piscaveis: false, boca: bocaAberta(0.85, 1.05) }),
  errou: () => ({
    olhos: <><Olho x={LX} px={-1} py={3} pr={4.5} /><Olho x={RX} px={1} py={3} pr={4.5} /></>,
    piscaveis: true,
    boca: <path d={`M${MX - MW} ${MY + 8} Q${MX} ${MY - 6} ${MX + MW} ${MY + 8}`} fill="none" stroke={D} strokeWidth={4 * S} strokeLinecap="round" />,
    resto: <><Sobr x={LX} y={EY - 18} inclin={3} /><Sobr x={RX} y={EY - 18} inclin={-3} /></>,
  }),
  nervoso: ([ox, oy]) => ({
    olhos: <><Olho x={LX} r={11} px={ox * 1.2} py={oy * 1.2} pr={3} /><Olho x={RX} r={11} px={ox * 1.2} py={oy * 1.2} pr={3} /></>,
    piscaveis: true,
    boca: (
      <g>
        <rect x={MX - MW} y={MY - 3} width={MW * 2} height={13} rx={5} fill="#fff" stroke={D} strokeWidth={3.5} />
        <path d={`M${MX - MW + 2} ${MY + 3.5} L${MX + MW - 2} ${MY + 3.5} M${MX - 5} ${MY - 3} L${MX - 5} ${MY + 10} M${MX + 5} ${MY - 3} L${MX + 5} ${MY + 10}`} stroke={D} strokeWidth={2} />
      </g>
    ),
    resto: (
      <>
        <Sobr x={LX} y={EY - 19} inclin={3} />
        <Sobr x={RX} y={EY - 19} inclin={-3} />
        <path d="M171 78 Q164 92 171 96 Q178 92 171 78 Z" fill={SUOR} stroke={D} strokeWidth={2.5} />
      </>
    ),
  }),
  piscando: () => ({ olhos: <><Olho x={LX} /><Fechado x={RX} y={EY + 2} cima={false} /></>, piscaveis: false, boca: sorriso(0.8) }),
  provocando: ([ox]) => ({
    // a pálpebra cobre a metade de cima: o olhar só anda para os lados
    olhos: <><Olho x={LX} px={Math.min(4.5, 3 + ox)} py={1} /><Palpebra x={LX} /><Olho x={RX} px={Math.min(4.5, 3 + ox)} py={1} /><Palpebra x={RX} /></>,
    piscaveis: false,
    boca: <path d={`M${MX - MW * 0.5} ${MY + 3} Q${MX + 5} ${MY + 9} ${MX + MW} ${MY - 5}`} fill="none" stroke={D} strokeWidth={4 * S} strokeLinecap="round" />,
    resto: <Sobr x={RX} y={EY - 21} inclin={4} />,
  }),
};

// ---------- braços ----------

type P = [number, number];
const OMBRO_E: P = [54, 132];
const OMBRO_D: P = [186, 132];

/** Por pose: [controle, mão, na frente do corpo] de cada braço. `t`: segundos (para acenar e comemorar). */
function bracos(pose: PoseMiolo, t: number): { e: [P, P, boolean]; d: [P, P, boolean] } {
  const parado: [P, P, boolean] = [[36, 150], [30, 170], false];
  switch (pose) {
    case 'acenando': {
      const a = Math.sin(t * Math.PI * 2 * 2.2) * 9;
      return { e: parado, d: [[214, 118], [214 + a, 66 - Math.abs(a) * 0.3], false] };
    }
    case 'apontando':
      return { e: parado, d: [[206, 112], [224, 80], false] };
    case 'queixo':
      return { e: parado, d: [[196, 182], [146, 158], true] };
    case 'comemorando': {
      const b = Math.sin(t * Math.PI * 2 * 2.6) * 6;
      return { e: [[26, 104], [24, 56 + b], false], d: [[214, 104], [216, 56 - b], false] };
    }
    case 'cintura':
      return { e: [[18, 150], [64, 170], true], d: [[222, 150], [176, 170], true] };
    default: {
      const r = Math.sin(t * Math.PI * 2 * 0.4) * 2;
      return { e: [[36, 150], [30, 170 + r], false], d: [[204, 150], [210, 170 - r], false] };
    }
  }
}

const Braco: React.FC<{ ombro: P; ctrl: P; mao: P }> = ({ ombro, ctrl, mao }) => (
  <g>
    <path d={`M${ombro[0]} ${ombro[1]} Q${ctrl[0]} ${ctrl[1]} ${mao[0]} ${mao[1]}`} fill="none" stroke={D} strokeWidth={7} strokeLinecap="round" />
    <circle cx={mao[0]} cy={mao[1]} r={10} fill="#fff" stroke={D} strokeWidth={4} />
  </g>
);

const CONFETE: Array<[number, number, string, number]> = [
  [40, 30, '#FFD23F', 20],
  [200, 24, '#3D7BFF', -15],
  [120, 14, '#29C27F', 35],
  [12, 90, '#FF8A1F', 10],
  [232, 96, '#FFD23F', -30],
  [70, 18, '#FF6B8A', 0],
  [168, 12, '#FF8A1F', 25],
];

// ---------- desenho ----------

export const DesenhoMiolo: React.FC<{
  expressao: ExpressaoMiolo;
  pose: PoseMiolo;
  t: number;
  boca?: number;
  olhosFechados?: number;
  desdeTroca?: number;
  /** pupilas: deslocamento extra no desenho (até ~3,5); [0, 0] olha para quem assiste */
  olhar?: Olhar;
  /** no vídeo, ninguém falando agora (a expressão "falando" fecha a boca num sorriso) */
  silencio?: boolean;
}> = ({ expressao, pose, t, boca, olhosFechados = 0, desdeTroca = 99, olhar = [0, 0], silencio = false }) => {
  const rosto = ROSTOS[expressao](olhar);
  const br = bracos(pose, t);
  const atras: React.ReactNode[] = [];
  const frente: React.ReactNode[] = [];
  ([['e', OMBRO_E], ['d', OMBRO_D]] as const).forEach(([k, ombro]) => {
    const [ctrl, mao, naFrente] = br[k];
    (naFrente ? frente : atras).push(<Braco key={k} ombro={ombro} ctrl={ctrl} mao={mao} />);
  });
  // piscar: os olhos achatam no eixo y em volta da linha dos olhos
  const fy = 1 - 0.92 * olhosFechados;
  const olhos = rosto.piscaveis && olhosFechados > 0 ? <g transform={`translate(0 ${EY}) scale(1 ${fy}) translate(0 ${-EY})`}>{rosto.olhos}</g> : rosto.olhos;
  // falando: a boca da fala substitui a da expressão (menos no "nervoso", que fala entre os dentes).
  // "falando" em silêncio (no cronômetro, na pausa) não fica de boca aberta parada: sorri.
  const bocaFinal = boca !== undefined && expressao !== 'nervoso' ? bocaAberta(boca) : expressao === 'falando' && silencio ? sorriso() : rosto.boca;
  // confete caindo devagar
  const confete =
    pose === 'comemorando'
      ? CONFETE.map(([x, y, c, a], i) => {
          const yy = ((y + desdeTroca * 70 + i * 13) % 120) - 10;
          const aa = a + desdeTroca * 180 * (i % 2 ? 1 : -1);
          return <rect key={i} x={x - 5} y={yy - 3} width={10} height={6} rx={2} fill={c} transform={`rotate(${aa} ${x} ${yy})`} />;
        })
      : null;
  return (
    <svg viewBox="-20 -20 280 302" width="100%" height="100%" overflow="visible" xmlns="http://www.w3.org/2000/svg">
      <path d="M104 170 L99 216" stroke={D} strokeWidth={7} strokeLinecap="round" />
      <path d="M138 170 L143 216" stroke={D} strokeWidth={7} strokeLinecap="round" />
      <path d="M78 226 C78 208 114 208 114 226 Z" fill={TENIS} stroke={D} strokeWidth={4} strokeLinejoin="round" />
      <path d="M128 226 C128 208 164 208 164 226 Z" fill={TENIS} stroke={D} strokeWidth={4} strokeLinejoin="round" />
      <rect x={76} y={224} width={40} height={9} rx={4.5} fill="#fff" stroke={D} strokeWidth={3} />
      <rect x={126} y={224} width={40} height={9} rx={4.5} fill="#fff" stroke={D} strokeWidth={3} />
      {atras}
      {BLOBS.map(([x, y, r], i) => (
        <circle key={`c${i}`} cx={x} cy={y} r={r + 5} fill={D} />
      ))}
      {BLOBS.map(([x, y, r], i) => (
        <circle key={`f${i}`} cx={x} cy={y} r={r} fill={ROSA} />
      ))}
      <path d="M120 30 C112 44 128 52 119 66 C112 76 126 82 120 92" fill="none" stroke={DOBRA} strokeWidth={5} strokeLinecap="round" />
      <path d="M62 82 C76 76 84 90 98 82" fill="none" stroke={DOBRA} strokeWidth={5} strokeLinecap="round" />
      <path d="M144 78 C156 88 172 80 182 92" fill="none" stroke={DOBRA} strokeWidth={5} strokeLinecap="round" />
      <path d="M64 150 C74 160 88 154 94 166" fill="none" stroke={DOBRA} strokeWidth={5} strokeLinecap="round" />
      <path d="M150 164 C160 156 170 160 180 146" fill="none" stroke={DOBRA} strokeWidth={5} strokeLinecap="round" />
      <path d="M86 50 C94 40 106 36 112 38" fill="none" stroke={BRILHO} strokeWidth={8} strokeLinecap="round" />
      <circle cx={82} cy={128} r={7} fill={DOBRA} opacity={0.35} />
      <circle cx={160} cy={128} r={7} fill={DOBRA} opacity={0.35} />
      {olhos}
      {rosto.resto}
      {bocaFinal}
      {frente}
      {pose === 'apontando' ? (
        <>
          <path d="M230 72 L240 58" stroke={D} strokeWidth={7} strokeLinecap="round" />
          <path d="M230 72 L240 58" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" />
        </>
      ) : null}
      {confete}
    </svg>
  );
};

// ---------- estado ao longo do vídeo ----------

type Estado = { expressao: ExpressaoMiolo; pose: PoseMiolo; desde: number; visivel: boolean; leve?: boolean };

/** Expressão e pose no segundo `t` do vídeo: cada cena começa do que a anterior deixou e aplica as próprias trocas. */
function estadoEm(cenas: Cena[], t: number): Estado {
  let e: Estado = { expressao: 'normal', pose: 'parado', desde: -99, visivel: true };
  for (const c of cenas) {
    if (c.inicio > t) break;
    const m = c.mascote;
    if (m === undefined) {
      if (!e.visivel) e = { ...e, visivel: true, desde: c.inicio };
      continue;
    }
    if (m.esconder) {
      e = { ...e, visivel: false, desde: c.inicio };
      continue;
    }
    const nova = { expressao: m.expressao ?? e.expressao, pose: m.pose ?? e.pose };
    if (nova.expressao !== e.expressao || nova.pose !== e.pose || !e.visivel) e = { ...nova, desde: c.inicio, visivel: true };
    for (const tr of m.trocas ?? []) {
      const em = c.inicio + tr.em;
      if (em > t) break;
      const ex = tr.expressao ?? e.expressao;
      const po = tr.pose ?? e.pose;
      if (ex === e.expressao && po === e.pose && e.visivel) continue; // troca que não muda nada: sem pulinho à toa
      e = { expressao: ex, pose: po, desde: em, visivel: true, leve: tr.leve };
    }
  }
  return e;
}

/** Sílabas aproximadas de uma palavra (grupos de vogais). */
function silabas(p: string): number {
  const g = p.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').match(/[aeiouy]+/g);
  return Math.max(1, g ? g.length : 1);
}

/** Abertura da boca (0 a 1) no segundo `t` do vídeo, ou undefined se ninguém está falando. */
function bocaEm(cenas: Cena[], t: number): number | undefined {
  for (const c of cenas) {
    const n = c.narracao;
    if (!n || t < c.inicio || t > c.inicio + c.duracao) continue;
    const local = t - c.inicio - n.em;
    for (const w of n.palavras) {
      if (local < w.inicio || local > w.fim) continue;
      const k = silabas(w.texto);
      const p = (local - w.inicio) / Math.max(0.04, w.fim - w.inicio);
      return Math.abs(Math.sin(Math.PI * k * p)) * (0.75 + 0.25 * Math.sin(w.inicio * 13));
    }
  }
  return undefined;
}

/** 0 a 1: quanto ele está olhando para o conteúdo (entra e sai em ~0,2 s, sem pular de uma vez). */
function pesoOlhar(trechos: Array<[number, number]> | undefined, t: number): number {
  let w = 0;
  for (const [a, b] of trechos ?? []) {
    if (t < a || t > b) continue;
    const suave = (x: number) => x * x * (3 - 2 * x);
    w = Math.max(w, suave(Math.min(1, (t - a) / 0.2)) * suave(Math.min(1, (b - t) / 0.2)));
  }
  return w;
}

export const CamadaMiolo: React.FC<{ cenas: Cena[]; config: ConfigMascote }> = ({ cenas, config }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const molde = useContext(ContextoMolde);
  const t = frame / fps;
  const e = estadoEm(cenas, t);
  if (!e.visivel) return null;
  const desde = t - e.desde;
  const boca = bocaEm(cenas, t);

  // piscar a cada ~3,8 s (fica 0,14 s de olho fechado), com um pouco de variação
  const ciclo = 3.8;
  const k = Math.floor((t + 1.3) / ciclo);
  const fase = (t + 1.3) % ciclo;
  const quando = 0.3 + ((k * 7) % 5) * 0.35;
  const d = fase - quando;
  const olhosFechados = d > 0 && d < 0.14 ? Math.sin((d / 0.14) * Math.PI) : 0;

  // respiração, pulinho na troca de expressão e balanço leve enquanto fala
  const resp = Math.sin(t * Math.PI * 2 * 0.42);
  const forca = e.leve ? 0.35 : 1; // troca "leve" (voltar ao normal): quase sem pulinho
  const pulo = desde < 0.6 ? forca * Math.exp(-desde * 7) * Math.abs(Math.sin(desde * 14)) : 0;
  const escalaTroca = desde < 0.5 ? 1 + forca * 0.07 * Math.exp(-desde * 8) * Math.sin(desde * 26) : 1;
  const fala = boca ?? 0;

  const larg = config.tamanho;
  const alt = (larg * 302) / 280;
  const cx = config.x * width;
  const base = config.y * height;
  const sy = (1 + 0.018 * resp) * escalaTroca;
  const sx = (1 - 0.01 * resp) * escalaTroca;
  const dy = -pulo * larg * 0.07 - fala * larg * 0.008;

  // olhar: dos olhos dele até o meio da área do conteúdo (entre o selo e o alto da cabeça dele)
  const w = pesoOlhar(config.olhar, t);
  let olhar: Olhar = [0, 0];
  if (w > 0) {
    const olhoX = cx + ((121 + 20) / 280 - 0.5) * larg;
    const olhoY = base - alt * (253 / 302) + ((112 + 20) / 302) * alt;
    const alvoY = (SEGURO.topo + molde.topo + (height - molde.base)) / 2;
    let dx = width / 2 - olhoX;
    const dyO = alvoY - olhoY;
    if (config.espelhar) dx = -dx;
    const n = Math.hypot(dx, dyO) || 1;
    olhar = [(dx / n) * 3.2 * w, (dyO / n) * 3.2 * w];
  }

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* sombra no chão */}
      <div
        style={{
          position: 'absolute',
          left: cx - larg * 0.2,
          top: base - larg * 0.035,
          width: larg * 0.4,
          height: larg * 0.07,
          borderRadius: '50%',
          background: 'rgba(0,0,0,0.18)',
          transform: `scale(${1 - pulo * 0.25})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: cx - larg / 2,
          top: base - alt * (253 / 302),
          width: larg,
          height: alt,
          transformOrigin: `50% ${(253 / 302) * 100}%`,
          transform: `translateY(${dy}px) scale(${sx}, ${sy})${config.espelhar ? ' scaleX(-1)' : ''}`,
        }}
      >
        <DesenhoMiolo expressao={e.expressao} pose={e.pose} t={t} boca={boca} olhosFechados={olhosFechados} desdeTroca={desde} olhar={olhar} silencio={boca === undefined} />
      </div>
    </AbsoluteFill>
  );
};
