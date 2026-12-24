// Arte da sala das novelas: um set de filmagem com o cenário da lanchonete e o elenco
// de salgados atrás do balcão. Tudo desenhado em código, como o resto (ver arte.js).
// Medidas em pixels de arte. "luz" vai de 0 (set apagado) a 1 (gravando).

import { R, letreiro, larguraLetreiro, sorte, zzz, TELAS } from './arte.js';

const mistura = (a, b, f) => a + (b - a) * f;
function linha(x0, y0, x1, y1, cor) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) R(mistura(x0, x1, i / n), mistura(y0, y1, i / n), 1, 1, cor);
}

// ---------- elenco ----------
// Só o busto: na novela eles também não têm pernas, sempre há um balcão na frente.
export const ELENCO = ['amadeu', 'palmira', 'quirino', 'vandinho', 'queila', 'nildo'];
const CAMISAS = { amadeu: '#2b3a55', palmira: '#8e4fb0', quirino: '#c2332f', vandinho: '#1fa394', queila: '#e8702a', nildo: '#eef0f2' };

function olhosS(cx, y, olhar, fechado, sep = 3) {
  for (const lado of [-1, 1]) {
    const x = lado < 0 ? cx - sep - 2 : cx + sep - 1;
    if (fechado) { R(x, y + 1, 3, 1, '#3b2418'); continue; }
    R(x, y, 3, 3, '#ffffff'); R(x + 1 + olhar, y + 1, 1, 2, '#2b1b13');
  }
}
function bocaS(cx, y, aberta, cor = '#7a2b22') {
  if (aberta) { R(cx - 2, y, 4, 3, '#5b1a17'); R(cx - 1, y + 2, 2, 1, '#e8737a'); } else R(cx - 2, y, 4, 1, cor);
}

// cx = centro, yb = linha do balcão (tudo abaixo fica escondido)
export function salgado(id, cx, yb, { t, fala, olhar = 0, dorme = false, semente = 0 }) {
  const respira = Math.sin(t / 620 + semente) > 0.35 ? 1 : 0;
  const pulo = fala ? (Math.floor(t / 130) % 2 ? 2 : 1) : 0;
  const y = yb - 24 - pulo + (dorme ? 2 : respira);
  const fechado = dorme || (t + semente * 900) % 3900 < 130;
  const aberta = fala && Math.floor(t / 115) % 3 !== 0;
  const cor = CAMISAS[id];
  // ombros e braços (quem fala gesticula)
  R(cx - 6, y + 16, 12, 9, cor); R(cx - 6, y + 16, 12, 1, 'rgba(255,255,255,.28)');
  const m = fala && Math.floor(t / 240) % 2;
  R(cx - 8, y + 17 - (m ? 3 : 0), 2, 6, cor); R(cx + 6, y + 17 - (fala && !m ? 3 : 0), 2, 6, cor);

  if (id === 'quirino') { // bolinha de queijo com o bico de coxinha torto
    R(cx - 4, y + 16, 8, 9, '#f8f4ec'); R(cx - 4, y + 19, 8, 1, '#c2332f');
    R(cx - 5, y + 4, 10, 12, '#e3a53c'); R(cx - 7, y + 6, 14, 8, '#e3a53c'); R(cx - 6, y + 5, 12, 10, '#e3a53c');
    R(cx - 5, y + 5, 5, 2, '#f6cd74'); R(cx - 6, y + 13, 12, 2, '#c4822a');
    for (const [a, b] of [[-5, 9], [4, 6], [5, 11], [-3, 14], [1, 5]]) R(cx + a, y + b, 1, 1, '#b87322');
    const torto = fala && Math.floor(t / 260) % 2 ? 1 : 0;
    R(cx - 3 + torto, y + 3, 7, 2, '#d08a2c'); R(cx - 1 + torto, y + 1, 5, 2, '#dd9a38'); R(cx + 1 + torto, y - 1, 3, 2, '#e8ab4a'); R(cx + 3 + torto, y - 2, 1, 1, '#f6cd74');
    olhosS(cx, y + 7, olhar, fechado); R(cx - 5, y + 5, 3, 1, '#f8f9fa'); R(cx + 2, y + 5, 3, 1, '#f8f9fa');
    bocaS(cx, y + 12, aberta); R(cx - 4, y + 10, 8, 2, '#f8f9fa'); R(cx - 5, y + 11, 2, 1, '#f8f9fa'); R(cx + 3, y + 11, 2, 1, '#f8f9fa');
    if (fala) { const g = (t / 70) % 9; R(cx + 6, y + 6 + g, 1, 2, '#ffe27a'); } // sua queijo
  } else if (id === 'vandinho') { // pastel de vento, meia-lua inflada
    for (const [px, py] of [[-4, 18], [2, 20], [-1, 23], [4, 17]]) R(cx + px, y + py, 1, 1, '#ffd43b');
    const infla = fala ? 1 : 0;
    R(cx - 8 - infla, y + 9, 16 + infla * 2, 6, '#efbd62'); R(cx - 7, y + 6, 14, 4, '#efbd62'); R(cx - 5, y + 4, 10, 3, '#efbd62'); R(cx - 3, y + 3, 6, 1, '#efbd62');
    R(cx - 5, y + 5, 4, 1, '#fbdc98'); R(cx + 3, y + 7, 2, 2, '#fbdc98'); R(cx - 7, y + 11, 1, 1, '#d1963f');
    for (let i = -8; i < 8; i += 2) R(cx + i, y + 15, 1, 1, '#c98a35');
    R(cx - 2, y + 1, 5, 2, '#c4822a'); R(cx + 1, y, 3, 2, '#d99a3c'); R(cx + 3, y - 1, 2, 1, '#d99a3c');
    olhosS(cx, y + 7, olhar, fechado);
    if (aberta) bocaS(cx, y + 11, true); else { R(cx - 4, y + 11, 8, 2, '#ffffff'); R(cx - 4, y + 13, 8, 1, '#7a2b22'); R(cx - 5, y + 11, 1, 1, '#7a2b22'); R(cx + 4, y + 11, 1, 1, '#7a2b22'); }
  } else if (id === 'palmira') { // empada, a tampa é o penteado
    R(cx - 3, y + 17, 1, 1, '#ffe8a3'); R(cx - 1, y + 18, 1, 1, '#ffe8a3'); R(cx + 1, y + 18, 1, 1, '#ffe8a3'); R(cx + 3, y + 17, 1, 1, '#ffe8a3');
    R(cx - 6, y + 6, 12, 10, '#eab765'); R(cx - 5, y + 15, 10, 1, '#c98f3f');
    R(cx - 8, y + 3, 16, 4, '#cd8a35'); R(cx - 6, y + 1, 12, 3, '#d99a45'); R(cx - 3, y, 6, 1, '#e8b25a');
    for (let i = -8; i < 8; i += 3) R(cx + i, y + 6, 2, 2, '#b87322');
    R(cx - 1, y + 1, 2, 1, '#6b3d14');
    R(cx - 7, y + 11, 1, 3, '#ffd43b'); R(cx + 6, y + 11, 1, 3, '#ffd43b');
    olhosS(cx, y + 9, olhar, fechado); R(cx - 5, y + 8, 3, 1, '#7a4a9a'); R(cx + 2, y + 8, 3, 1, '#7a4a9a');
    bocaS(cx, y + 13, aberta, '#c2255c');
    if (fala) for (let i = 0; i < 3; i++) { const f = ((t / 700) + i / 3) % 1; R(cx - 8 + i * 7, y + 8 + f * 14, 1, 1, '#e8b25a'); } // esfarela
  } else if (id === 'queila') { // pão de queijo com lenço
    R(cx - 5, y + 4, 10, 12, '#f1d68a'); R(cx - 7, y + 6, 14, 8, '#f1d68a'); R(cx - 6, y + 13, 12, 2, '#d8b45e');
    R(cx + 3, y + 12, 1, 2, '#c79b45'); R(cx + 4, y + 11, 2, 1, '#c79b45'); R(cx - 6, y + 12, 2, 1, '#c79b45');
    R(cx - 6, y + 3, 12, 4, '#d6336c'); R(cx - 4, y + 2, 8, 1, '#d6336c'); R(cx - 4, y + 4, 1, 1, '#ffdeeb'); R(cx, y + 3, 1, 1, '#ffdeeb'); R(cx + 3, y + 5, 1, 1, '#ffdeeb');
    R(cx + 6, y + 3, 3, 2, '#d6336c'); R(cx + 7, y + 5, 2, 2, '#b02a5b');
    R(cx - 8, y + 5, 2, 1, '#ffd43b'); R(cx - 7, y + 6, 2, 1, '#ffd43b');
    olhosS(cx, y + 8, olhar, fechado); R(cx - 6, y + 11, 2, 1, '#f2a07a'); R(cx + 4, y + 11, 2, 1, '#f2a07a');
    bocaS(cx, y + 12, aberta);
  } else if (id === 'nildo') { // enroladinho alto, salsicha como cabelo e touca
    R(cx - 3, y + 19, 2, 2, '#e8b25a'); R(cx + 1, y + 22, 2, 1, '#c2433a');
    R(cx - 5, y + 1, 10, 15, '#e6af57');
    for (let i = 0; i < 4; i++) for (let k = 0; k < 10; k++) R(cx - 5 + k, y + 3 + i * 4 + Math.floor(k / 4), 1, 1, '#c07a2b');
    R(cx - 3, y - 2, 6, 3, '#c2433a'); R(cx - 2, y - 2, 2, 1, '#e8737a');
    R(cx - 5, y - 4, 10, 3, '#ffffff'); R(cx - 6, y - 6, 12, 3, '#f1f3f5'); R(cx - 5, y - 2, 10, 1, '#ced4da');
    olhosS(cx, y + 6, olhar, fechado, 2); bocaS(cx, y + 11, aberta);
  } else { // croquete liso, óculos e gravata-borboleta
    R(cx - 5, y + 2, 10, 14, '#a9672d'); R(cx - 6, y + 4, 12, 10, '#a9672d'); R(cx - 4, y + 3, 3, 1, '#cf8d4c'); R(cx - 5, y + 13, 10, 2, '#8a5120');
    R(cx - 2, y + 16, 4, 3, '#f1f3f5'); R(cx - 3, y + 16, 2, 3, '#d6336c'); R(cx + 1, y + 16, 2, 3, '#d6336c'); R(cx - 1, y + 17, 2, 1, '#a61e4d');
    olhosS(cx, y + 7, olhar, fechado);
    const o = '#ffe8a3'; R(cx - 6, y + 6, 5, 1, o); R(cx + 1, y + 6, 5, 1, o); R(cx - 6, y + 10, 5, 1, o); R(cx + 1, y + 10, 5, 1, o); R(cx - 1, y + 7, 2, 1, o);
    bocaS(cx, y + 12, aberta);
  }
  if (dorme) zzz(cx + 3, y - 2, t + semente * 700);
}

// Conversa de mentira: uma dupla troca 4 falas, depois entra outra dupla.
export function quemFala(t) {
  const bloco = Math.floor(t / 7200), r = sorte(bloco * 7919 + 13); r();
  const a = Math.floor(r() * 6), b = (a + 1 + Math.floor(r() * 5)) % 6;
  const n = Math.floor((t % 7200) / 1800);
  return { i: n % 2 ? b : a, ouve: n % 2 ? a : b, icone: Math.floor(r() * 5 + n * 3) % 5, f: (t % 1800) / 1800 };
}

function balaoFala(cx, y, icone, f) {
  if (f < 0.06 || f > 0.92) return;
  const x = cx - 7;
  R(x, y, 14, 10, '#2b1b13'); R(x + 1, y + 1, 12, 8, '#ffffff'); R(cx - 1, y + 10, 3, 1, '#2b1b13'); R(cx - 1, y + 9, 2, 1, '#ffffff'); R(cx, y + 11, 1, 1, '#2b1b13');
  const c = x + 7;
  if (icone === 0) { R(c - 1, y + 2, 2, 4, '#e03131'); R(c - 1, y + 7, 2, 1, '#e03131'); }
  else if (icone === 1) { R(c - 2, y + 2, 4, 1, '#4263eb'); R(c + 1, y + 3, 1, 2, '#4263eb'); R(c - 1, y + 4, 2, 2, '#4263eb'); R(c - 1, y + 7, 2, 1, '#4263eb'); }
  else if (icone === 2) { R(c - 3, y + 2, 2, 3, '#e64980'); R(c + 1, y + 2, 2, 3, '#e64980'); R(c - 3, y + 3, 6, 2, '#e64980'); R(c - 2, y + 5, 4, 1, '#e64980'); R(c - 1, y + 6, 2, 1, '#e64980'); }
  else if (icone === 3) { R(c - 3, y + 3, 6, 4, '#2f9e44'); R(c - 1, y + 4, 2, 2, '#d3f9d8'); }
  else for (let i = 0; i < 3; i++) R(c - 4 + i * 3, y + 5 - (Math.floor(f * 12) % 3 === i ? 1 : 0), 2, 2, '#495057');
}

// ---------- o cenário da lanchonete ----------
export const SET = { largura: 126, fundo: 48, balcao: 64 };

// Chão xadrez do set, com a borda do palco (parte fixa).
export function palco(x, y, w, h) {
  R(x - 3, y, w + 5, h + 5, '#1d1220');
  for (let yy = 0; yy < h; yy += 8) for (let xx = 0; xx < w; xx += 8) R(x + xx, y + yy, Math.min(8, w - xx), Math.min(8, h - yy), ((xx + yy) / 8) % 2 ? '#b9473f' : '#ecdcc0');
  R(x, y, w, 3, 'rgba(0,0,0,.25)'); R(x - 3, y + h, w + 5, 1, '#c9a24a');
}
// Luzinhas na borda do palco: correm quando está gravando.
export function rampa(x, y, w, t, luz) {
  const n = Math.floor(w / 8), k = Math.floor(t / 110) % n;
  for (let i = 0; i < n; i++) {
    const perto = luz > 0.4 && (i - k + n) % 8 < 3;
    R(x + 3 + i * 8, y, 2, 2, perto ? '#fff3bf' : luz > 0.4 ? '#c98a35' : '#5d4326');
  }
}

export function fachada(x, y, w, { t, luz, noite, ep, passo, passos }) {
  R(x, y, w, 48, '#6d2427');
  // letreiro
  R(x, y, w, 15, '#3a141c'); R(x, y, w, 1, '#8c3b3f'); R(x, y + 14, w, 1, '#c9a24a');
  const aceso = (luz > 0.25 || noite) && !(t % 6100 < 70 || (t % 6100 > 150 && t % 6100 < 200));
  if (aceso) { R(x + 1, y + 1, w - 36, 13, 'rgba(255,90,120,.16)'); letreiro('LANCHONETE', x + 7, y + 3, 'rgba(255,120,150,.45)', 2); }
  letreiro('LANCHONETE', x + 6, y + 2, aceso ? '#ffe3ea' : '#8f5560', 2);
  // placa do episódio: o número de verdade e uma lâmpada por etapa vencida
  const px = x + w - 34;
  R(px, y + 1, 32, 13, '#c9a24a'); R(px + 1, y + 2, 30, 11, '#1d1220');
  const txt = ep ? `EP ${ep}` : 'EP';
  letreiro(txt, px + 16 - Math.floor(larguraLetreiro(txt) / 2), y + 3, '#ffe08a');
  const n = passos || 8, larg = n * 3 - 1, bx = px + 16 - Math.floor(larg / 2);
  for (let i = 0; i < n; i++) R(bx + i * 3, y + 10, 2, 2, i < passo ? '#69db7c' : i === passo && Math.floor(t / 450) % 2 ? '#ffd43b' : '#4a3440');
  // toldo listrado
  for (let i = 0; i < w; i += 8) {
    const c = (i / 8) % 2 ? '#f6ead2' : '#d8423b', s = (i / 8) % 2 ? '#d9c9a8' : '#a92f2b';
    R(x + i, y + 15, 8, 7, c); R(x + i, y + 20, 8, 1, s); R(x + i + 1, y + 22, 6, 1, c); R(x + i + 2, y + 23, 4, 1, s);
  }
  // parede de azulejo
  R(x, y + 24, w, 24, '#f3e7cb');
  for (let yy = 24; yy < 48; yy += 6) R(x, y + yy, w, 1, '#e0d0ab');
  for (let xx = 6; xx < w; xx += 6) R(x + xx, y + 24, 1, 24, '#e6d8b6');
  R(x, y + 22, w, 3, 'rgba(60,20,10,.2)');
  // cardápio de letrinha
  R(x + 9, y + 27, 26, 13, '#5b3a29'); R(x + 10, y + 28, 24, 11, '#2f3b33');
  for (let i = 0; i < 3; i++) { R(x + 12, y + 30 + i * 3, 10 + (i % 2) * 3, 1, '#f3e7cb'); R(x + 28, y + 30 + i * 3, 4, 1, '#ffd43b'); }
  // estufa acesa, com salgado girando
  const ex = x + 44;
  R(ex, y + 26, 40, 16, '#8f99a3'); R(ex + 1, y + 27, 38, 14, luz > 0.3 || noite ? '#ffdf9a' : '#d8bd86'); R(ex + 1, y + 33, 38, 1, '#b98f4a');
  for (let i = 0; i < 6; i++) { const sx = ex + 3 + i * 6; R(sx + 1, y + 29, 2, 1, '#c98a35'); R(sx, y + 30, 4, 3, '#d99a3c'); R(sx, y + 37, 4, 3, i % 2 ? '#b8702a' : '#e3a53c'); }
  R(ex + 3, y + 28, 1, 11, 'rgba(255,255,255,.55)'); R(ex + 5, y + 28, 1, 6, 'rgba(255,255,255,.35)');
  // prateleira de garrafas
  R(x + 92, y + 40, 28, 2, '#8b5e3c');
  ['#2f9e44', '#e03131', '#f08c00', '#1c7ed6', '#e8590c', '#2f9e44'].forEach((c, i) => { R(x + 94 + i * 4, y + 32, 3, 8, c); R(x + 95 + i * 4, y + 29, 1, 3, c); R(x + 94 + i * 4, y + 34, 3, 2, '#f8f4ec'); });
  // cortinas de veludo dos lados, com um leve balanço
  for (const lado of [0, 1]) {
    const b = Math.round(Math.sin(t / 1100 + lado * 2));
    for (let i = 0; i < 4; i++) {
      const cx = lado ? x + w - 8 + i * 2 : x + i * 2;
      R(cx, y + 15, 2, 33, i % 2 ? '#8f1f2c' : '#b52a3a'); R(cx + (i % 2 ? b : 0), y + 36, 2, 12, i % 2 ? '#7c1a26' : '#a52434');
    }
    R(lado ? x + w - 9 : x, y + 34, 9, 2, '#ffd43b');
  }
}

export function balcao(x, y, w) { // y = tampo; 20 de altura
  R(x, y, w, 5, '#d9a66a'); R(x, y, w, 1, '#f0c78f'); R(x, y + 5, w, 1, '#7c4a26');
  R(x, y + 6, w, 14, '#c2332f'); R(x, y + 8, w, 2, '#f6ead2');
  for (let i = 0; i < w; i += 4) { R(x + i, y + 14, 4, 3, (i / 4) % 2 ? '#2b1b20' : '#f6ead2'); R(x + i, y + 17, 4, 3, (i / 4) % 2 ? '#f6ead2' : '#2b1b20'); }
  // no tampo: ketchup, mostarda e guardanapo
  R(x + 25, y - 6, 3, 7, '#e03131'); R(x + 26, y - 8, 1, 2, '#f8f9fa'); R(x + 29, y - 6, 3, 7, '#fab005'); R(x + 30, y - 8, 1, 2, '#f8f9fa');
  R(x + 70, y - 3, 6, 4, '#adb5bd'); R(x + 71, y - 5, 4, 3, '#ffffff');
}

// Caixa registradora com o valor de verdade que já sumiu na história.
export function registradora(x, y, valor, t, luz) { // y = tampo do balcão
  R(x + 1, y - 7, 24, 9, '#8a6d2c'); R(x + 1, y - 7, 24, 1, '#e0c27a'); R(x + 3, y - 5, 20, 1, '#5b4517');
  for (let i = 0; i < 5; i++) R(x + 4 + i * 4, y - 3, 2, 2, i % 2 ? '#f8f4ec' : '#c2332f');
  R(x, y - 22, 26, 15, '#c9a24a'); R(x + 1, y - 21, 24, 13, '#160d12');
  const pisca = luz > 0.3 && t % 2600 < 1300 && Math.floor(t / 160) % 2;
  letreiro('SUMIU', x + 13 - Math.floor(larguraLetreiro('SUMIU') / 2), y - 20, '#ffd43b');
  const v = valor ? Number(valor).toLocaleString('pt-BR') : '---';
  letreiro(v, x + 13 - Math.floor(larguraLetreiro(v) / 2), y - 14, pisca ? '#ffffff' : '#ff5a4f');
}

// Canhão de luz seguindo quem fala.
export function canhao(x, y, ax, ay, luz) {
  if (luz < 0.05) return;
  for (let yy = y; yy < ay; yy++) {
    const f = (yy - y) / (ay - y), c = mistura(x, ax, f), h = mistura(2, 11, f);
    R(c - h, yy, h * 2, 1, `rgba(255,240,180,${(0.3 * luz * (1 - f * 0.4)).toFixed(3)})`);
  }
}
export function suporteCanhao(x, y, luz) { R(x, y, 7, 5, '#17131c'); R(x + 1, y + 5, 5, 2, luz > 0.2 ? '#fff6d0' : '#6c6353'); R(x + 3, y - 2, 1, 2, '#3b3946'); }

// O elenco inteiro atrás do balcão. Devolve onde está quem fala (para a luz).
export function elenco(x, yb, { t, luz, noite, gravando }) {
  const q = gravando && luz > 0.5 ? quemFala(t) : null;
  const pos = (i) => x + 13 + i * 15;
  ELENCO.forEach((id, i) => {
    const parado = [0, 1, -1, 0, 0, -1, 1, 0][Math.floor(t / 2300 + i * 1.7) % 8];
    const olhar = q ? Math.sign((q.i === i ? q.ouve : q.i) - i) : parado;
    salgado(id, pos(i), yb, { t, fala: !!q && q.i === i && q.f > 0.05 && q.f < 0.9, olhar, dorme: noite && !gravando && i % 2 === 1, semente: i * 1.3 });
  });
  return q ? { x: pos(q.i), icone: q.icone, f: q.f } : null;
}
export function falaDoElenco(q, yb) { if (q) balaoFala(q.x, yb - 40, q.icone, q.f); }

// ---------- equipamento ----------
export function trilho(x, y, w) {
  for (let i = 0; i < w; i += 8) R(x + i, y - 1, 3, 9, '#3a2a22');
  R(x, y, w, 2, '#aeb6be'); R(x, y + 5, w, 2, '#8a929a'); R(x, y, w, 1, '#d5dade');
}
export function cameraNoTrilho(x, y, t, gravando) { // x = centro, y = trilho de baixo
  R(x - 11, y - 5, 22, 5, '#2b2933'); R(x - 11, y - 5, 22, 1, '#55536a');
  const roda = Math.floor(t / 160) % 2;
  for (const d of [-9, 6]) { R(x + d, y - 1, 4, 4, '#121017'); R(x + d + (gravando ? 1 + roda : 1), y, 1, 1, '#868e96'); }
  R(x - 1, y - 14, 3, 10, '#1b1922'); linha(x - 6, y - 5, x - 1, y - 12, '#3b3946'); linha(x + 6, y - 5, x + 2, y - 12, '#3b3946');
  R(x - 9, y - 26, 18, 13, '#1b1922'); R(x - 9, y - 26, 18, 1, '#55536a'); R(x - 5, y - 31, 5, 5, '#2b2933'); R(x + 1, y - 31, 6, 5, '#2b2933'); R(x - 4, y - 30, 3, 3, '#4a4858'); R(x + 2, y - 30, 4, 3, '#4a4858');
  // visor: a cena em miniatura
  R(x - 7, y - 24, 11, 8, gravando ? '#f3e7cb' : '#26232e');
  if (gravando) { R(x - 7, y - 24, 11, 2, '#d8423b'); R(x - 7, y - 18, 11, 2, '#c2332f'); const k = Math.floor(t / 300) % 3; for (let i = 0; i < 3; i++) R(x - 6 + i * 3, y - 21 - (i === k ? 1 : 0), 2, 3, '#e3a53c'); }
  R(x + 6, y - 24, 2, 2, gravando && Math.floor(t / 450) % 2 ? '#ff2d2d' : '#5c2b2e');
}
export function claqueteGrande(cx, y, dt, ep) { // bate e sai de cena
  if (dt < 0 || dt > 1500) return;
  const sobe = dt < 180 ? 1 - dt / 180 : dt > 1250 ? (dt - 1250) / 250 : 0;
  const x = cx - 17, yy = Math.round(y + sobe * 26), aberta = dt < 620;
  R(x, yy + 6, 34, 20, '#17131c'); R(x + 1, yy + 7, 32, 18, '#26222e');
  letreiro('CENA', x + 4, yy + 10, '#f8f9fa'); letreiro(ep ? `EP ${ep}` : 'EP', x + 4, yy + 18, '#ffd43b');
  R(x + 23, yy + 9, 1, 14, '#868e96'); R(x + 26, yy + 11, 5, 1, '#adb5bd'); R(x + 26, yy + 15, 5, 1, '#adb5bd'); R(x + 26, yy + 19, 5, 1, '#adb5bd');
  for (let i = 0; i < 11; i++) R(x + 1 + i * 3, yy + (aberta ? Math.round(1 - i * 0.7) : 2), 3, 4, i % 2 ? '#f8f9fa' : '#17131c');
}
export function cadeiraDiretor(x, y) { // de costas, 16x20
  R(x, y, 16, 9, '#c2332f'); R(x, y, 16, 1, '#e8737a'); R(x, y + 8, 16, 1, '#8f1f2c');
  R(x + 7, y + 1, 2, 2, '#ffd43b'); R(x + 4, y + 3, 8, 1, '#ffd43b'); R(x + 5, y + 4, 6, 1, '#ffd43b'); R(x + 6, y + 5, 4, 1, '#ffd43b'); R(x + 5, y + 6, 2, 1, '#ffd43b'); R(x + 9, y + 6, 2, 1, '#ffd43b');
  R(x - 1, y - 1, 2, 13, '#8b5e3c'); R(x + 15, y - 1, 2, 13, '#8b5e3c');
  linha(x, y + 12, x + 14, y + 18, '#6f4a2f'); linha(x + 15, y + 12, x + 1, y + 18, '#8b5e3c');
}
// Tapete em forma de rolo de filme, com o "chão" das cadeiras de diretor.
export function tapeteFilme(x, y, w, h) {
  R(x, y, w, h, '#1d1220'); R(x, y + 6, w, h - 12, '#8f2433'); R(x, y + 8, w, h - 16, '#a52d3d');
  for (let i = 3; i < w - 3; i += 8) { R(x + i, y + 2, 4, 2, '#f3ead7'); R(x + i, y + h - 4, 4, 2, '#f3ead7'); }
  for (let i = 1; i < 4; i++) R(x + Math.round((w * i) / 4), y + 6, 1, h - 12, '#7a1c2a');
}
export function cabo(x0, y0, x1, y1) { // fio no chão, com barriga
  let px = x0, py = y0;
  for (let i = 1; i <= 24; i++) { const f = i / 24, nx = Math.round(mistura(x0, x1, f)), ny = Math.round(mistura(y0, y1, f) + Math.sin(f * Math.PI) * 7); linha(px, py, nx, ny, '#1d1216'); px = nx; py = ny; }
}
export function fitaNoChao(x, y) { R(x, y, 7, 1, '#ffd43b'); R(x + 3, y - 2, 1, 5, '#ffd43b'); }
// Carrinho de pipoca: estoura enquanto grava.
export function pipoqueira(x, y, t, gravando) { // y = base; 26x40
  for (let i = 0; i < 26; i += 4) { R(x + i, y - 40, 4, 5, (i / 4) % 2 ? '#f6ead2' : '#d8423b'); R(x + i + 1, y - 35, 2, 1, (i / 4) % 2 ? '#d9c9a8' : '#a92f2b'); }
  R(x + 2, y - 35, 22, 19, '#c9a24a'); R(x + 3, y - 34, 20, 17, gravando ? '#ffe9b0' : '#cdbd95');
  R(x + 9, y - 34, 8, 3, '#868e96'); R(x + 3, y - 23, 20, 6, '#fff3cf');
  const r = sorte(77); for (let i = 0; i < 16; i++) R(x + 3 + Math.floor(r() * 18), y - 25 + Math.floor(r() * 7), 2, 2, r() < 0.4 ? '#ffe08a' : '#fffaf0');
  if (gravando) for (let i = 0; i < 5; i++) { const f = (t / 620 + i * 0.21) % 1; R(x + 12 + Math.sin(i * 2.4) * f * 8, y - 31 - Math.sin(f * Math.PI) * 2 + f * 7, 2, 2, '#fffaf0'); }
  R(x + 4, y - 33, 1, 14, 'rgba(255,255,255,.7)');
  R(x + 1, y - 16, 24, 11, '#c2332f'); R(x + 1, y - 16, 24, 1, '#e8737a'); R(x + 4, y - 13, 18, 5, '#f6ead2');
  for (let i = 0; i < 4; i++) R(x + 6 + i * 4, y - 12, 2, 3, i % 2 ? '#d8423b' : '#f08c00');
  for (const d of [3, 17]) { R(x + d, y - 6, 6, 6, '#2b1b20'); R(x + d + 2, y - 4, 2, 2, '#c9a24a'); }
}
export function balde(x, y) { R(x + 1, y - 13, 9, 1, '#adb5bd'); R(x, y - 12, 1, 3, '#adb5bd'); R(x + 10, y - 12, 1, 3, '#adb5bd'); R(x, y - 9, 11, 3, '#339af0'); R(x + 1, y - 6, 9, 6, '#1c7ed6'); R(x + 2, y - 8, 7, 1, '#1864ab'); R(x + 2, y - 5, 1, 4, '#74c0fc'); }
export function sacoVivo(x, y, t) { // de vez em quando ele se mexe
  const f = t % 5200, m = f < 700 ? Math.round(Math.sin(f / 45) * 1.4) : 0;
  R(x + 1, y - 11, 14, 11, '#9c8055'); R(x, y - 8, 16, 7, '#9c8055'); R(x + 2 + m, y - 13, 12, 4, '#ab8f62'); R(x + 5 + m, y - 16, 6, 3, '#9c8055'); R(x + 5 + m, y - 14, 6, 1, '#c2332f');
  R(x + 3, y - 9, 2, 5, '#b89c6e'); R(x + 11, y - 6, 2, 4, '#836a44');
  if (m) { R(x - 3, y - 10, 1, 2, '#ffe08a'); R(x + 18, y - 9, 1, 2, '#ffe08a'); }
}
export function arara(x, y, t) { // figurino pendurado, 46x30 (y = base)
  R(x, y - 30, 46, 2, '#adb5bd'); R(x + 1, y - 28, 2, 27, '#868e96'); R(x + 43, y - 28, 2, 27, '#868e96'); R(x - 2, y - 2, 8, 2, '#495057'); R(x + 40, y - 2, 8, 2, '#495057');
  ELENCO.forEach((id, i) => {
    const b = Math.round(Math.sin(t / 1300 + i) * 0.6), px = x + 5 + i * 6 + b;
    R(px + 2, y - 28, 1, 2, '#495057'); R(px, y - 26, 6, 15 + (i % 2) * 2, CAMISAS[id]); R(px, y - 26, 6, 1, 'rgba(255,255,255,.35)'); R(px + 5, y - 25, 1, 14, 'rgba(0,0,0,.2)');
    if (id === 'vandinho') { R(px + 1, y - 22, 1, 1, '#ffd43b'); R(px + 3, y - 18, 1, 1, '#ffd43b'); }
  });
}
export function varal(x, y, w, t, noite) { // luzinhas coloridas de parede a parede
  const cs = ['#ffd43b', '#ff8fab', '#74c0fc', '#8ce99a', '#ffa94d'];
  for (let i = 0; i <= w; i++) R(x + i, y + Math.round(Math.sin(((i % 44) / 44) * Math.PI) * 5), 1, 1, '#1b1018');
  for (let i = 4, n = 0; i < w; i += 9, n++) {
    const yy = y + Math.round(Math.sin(((i % 44) / 44) * Math.PI) * 5) + 1, aceso = noite || (Math.floor(t / 600) + n) % 3;
    if (aceso && noite) R(x + i - 1, yy - 1, 4, 5, 'rgba(255,240,180,.18)');
    R(x + i, yy, 2, 3, aceso ? cs[n % 5] : '#6b5560');
  }
}

// ---------- canto de quem escreve ----------
// Mural de investigação: o elenco preso na cortiça, com fios vermelhos ligando os suspeitos.
export function muralDePistas(x, y, w, h, t, ativo) {
  R(x, y, w, h, '#5b3a29'); R(x + 1, y + 1, w - 2, h - 2, '#b98a55');
  const r = sorte(91); for (let i = 0; i < (w * h) / 22; i++) R(x + 2 + Math.floor(r() * (w - 4)), y + 2 + Math.floor(r() * (h - 4)), 1, 1, r() < 0.5 ? '#a67845' : '#c99c68');
  const cores = ['#a9672d', '#cd8a35', '#e3a53c', '#efbd62', '#f1d68a', '#e6af57'];
  const pts = [[0.1, 0.24], [0.37, 0.7], [0.5, 0.2], [0.66, 0.72], [0.9, 0.26], [0.12, 0.76]].map(([a, b]) => [Math.round(x + 5 + a * (w - 11)), Math.round(y + 5 + b * (h - 11))]);
  const fios = [[0, 2], [2, 4], [4, 3], [3, 1], [1, 5], [5, 0], [2, 3]];
  pts.forEach(([px, py], i) => { R(px - 4, py - 4, 9, 10, '#f8f4ec'); R(px - 3, py - 3, 7, 6, '#7fb3c8'); R(px - 2, py - 2, 5, 5, cores[i]); R(px - 1, py, 1, 1, '#2b1b13'); R(px + 1, py, 1, 1, '#2b1b13'); });
  const k = Math.floor(t / 520) % (fios.length + 2);
  fios.forEach(([a, b], i) => linha(pts[a][0], pts[a][1] - 4, pts[b][0], pts[b][1] - 4, ativo && i === k ? '#ff8787' : '#c92a2a'));
  pts.forEach(([px, py]) => R(px, py - 5, 2, 2, '#ffd43b'));
  if (ativo) { // a suspeita pula de um para outro
    const [px, py] = pts[Math.floor(t / 1560) % pts.length], c = Math.floor(t / 260) % 2 ? '#ffffff' : '#ff3b3b';
    R(px - 5, py - 5, 11, 1, c); R(px - 5, py + 6, 11, 1, c); R(px - 5, py - 5, 1, 12, c); R(px + 5, py - 5, 1, 12, c);
  }
}
export function luminariaBanco(x, y, acesa) { R(x, y - 9, 11, 4, acesa ? '#37b24d' : '#2b6b3a'); R(x + 1, y - 10, 9, 1, '#69db7c'); if (acesa) R(x + 1, y - 5, 9, 1, '#fff3bf'); R(x + 5, y - 5, 1, 5, '#c9a24a'); R(x + 3, y, 5, 1, '#c9a24a'); }
export function pilhaRoteiros(x, y, n) { for (let i = 0; i < n; i++) { R(x + (i % 2), y - i * 2, 9, 2, i % 3 ? '#f8f4ec' : '#ffe8a3'); R(x + (i % 2), y - i * 2 + 1, 9, 1, '#d5cbb8'); } }
export function lixeira(x, y, t, ativo, deX, deY) { // bolinhas de papel: rascunho que não prestou
  R(x, y - 11, 11, 11, '#6c757d'); R(x, y - 11, 11, 1, '#adb5bd'); for (let i = 2; i < 11; i += 3) R(x + i, y - 9, 1, 8, '#495057');
  R(x + 1, y - 13, 4, 3, '#f8f4ec'); R(x + 5, y - 14, 4, 4, '#ece5d6'); R(x - 5, y - 3, 3, 3, '#f8f4ec');
  const f = (t % 4600) / 620;
  if (ativo && f < 1) R(mistura(deX, x + 4, f), mistura(deY, y - 13, f) - Math.sin(f * Math.PI) * 20, 3, 3, '#ffffff');
}

// ---------- canto do animador ----------
export function ilha3D(x, y, w) { // tampo em y-4
  R(x, y - 4, w, 11, '#2a2d42'); R(x, y - 4, w, 1, '#4c5170'); R(x, y + 7, w, 7, '#191b2a'); R(x, y + 8, w, 1, '#22b8cf'); R(x + 2, y + 14, 2, 3, '#121017'); R(x + w - 4, y + 14, 2, 3, '#121017');
  R(x + 19, y + 1, 15, 3, '#d0d0dc'); R(x + 37, y, 9, 5, '#121017'); R(x + 38, y + 1, 7, 3, '#3b4160');
}
// Holograma de um salgado girando em cima da mesa.
export function holograma(cx, y, t, ligado, vez) {
  R(cx - 7, y - 3, 15, 3, '#121017'); R(cx - 5, y - 4, 11, 1, ligado ? '#66d9e8' : '#3b4160');
  if (!ligado) return;
  for (let i = 0; i < 22; i++) { const h = 3 + i * 0.28; R(cx - h, y - 5 - i, h * 2 + 1, 1, `rgba(102,217,232,${(0.17 * (1 - i / 26)).toFixed(3)})`); }
  // coxinha, pastel e empada em fatias: a largura muda com o giro
  const formas = [[1, 2, 3, 4, 5, 6, 6, 6, 5, 3], [2, 4, 5, 6, 7, 7, 7, 7, 6, 2], [3, 6, 7, 7, 5, 5, 5, 5, 4, 4]];
  const f = formas[vez % 3], giro = Math.cos(t / 420), flutua = Math.round(Math.sin(t / 500));
  f.forEach((m, i) => {
    const l = Math.max(1, m * (0.45 + 0.55 * Math.abs(giro))), yy = y - 24 + i * 2 + flutua;
    R(cx - l, yy, l * 2 + 1, 1, '#99e9f2'); R(cx - l, yy + 1, l * 2 + 1, 1, '#3bc9db'); R(cx + giro * l * 0.8, yy, 1, 2, '#ffffff');
  });
  const v = Math.floor(t / 70) % 24; R(cx - 8, y - 26 + v, 17, 1, 'rgba(255,255,255,.35)');
}

// ---------- telas ----------
TELAS.maquina = (x, y, w, h, t) => { // página de roteiro sendo escrita
  R(x, y, w, h, '#f3ead7'); R(x, y, 2, h, '#e0d3b8');
  const total = 5, n = Math.floor(t / 520) % (total + 2);
  for (let l = 0; l < Math.min(n, total); l++) { const yy = y + 1 + l * 2; if (l % 2) R(x + 4, yy, 5 + ((l * 7) % (w - 11)), 1, '#495057'); else R(x + Math.floor(w / 2) - 2, yy, 5, 1, '#c2332f'); }
  if (Math.floor(t / 260) % 2) R(x + 4, y + 1 + Math.min(n, total) * 2, 2, 1, '#1d1220');
};
TELAS.cena3d = (x, y, w, h, t) => { // cena em 3D: grade no chão, salgado girando e a barra do render
  R(x, y, w, h, '#141828'); R(x, y, w, Math.floor(h * 0.45), '#1d2440');
  const chao = y + Math.floor(h * 0.5), cx = x + Math.floor(w / 2);
  for (let i = 0; i < 4; i++) { const yy = chao + Math.floor((i * i + ((t / 300) % 1) * (2 * i + 1)) * 0.6); if (yy < y + h - 2) R(x, yy, w, 1, '#2f4a7a'); }
  for (let i = -3; i <= 3; i++) linha(cx + i * 2, chao, cx + i * 6, y + h - 3, 'rgba(76,110,180,.55)');
  const g = Math.abs(Math.cos(t / 520)), m = Math.max(2, Math.round((h / 3.4) * (0.5 + 0.5 * g)));
  R(cx - m, y + Math.floor(h * 0.38), m * 2, Math.floor(h * 0.3), '#e3a53c'); R(cx - Math.floor(m * 0.6), y + Math.floor(h * 0.22), Math.max(1, Math.floor(m * 1.2)), Math.floor(h * 0.18), '#d08a2c'); R(cx - 1, y + Math.floor(h * 0.12), 2, 2, '#f6cd74');
  R(cx - m, y + Math.floor(h * 0.38), 1, Math.floor(h * 0.3), '#f6cd74');
  R(x, y + h - 2, w, 2, '#0c0f1a'); R(x, y + h - 2, Math.floor(w * ((t / 9000) % 1)), 2, '#20c997');
};
