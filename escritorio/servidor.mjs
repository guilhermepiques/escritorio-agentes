#!/usr/bin/env node
// Servidor do escritório visual. Node puro, sem dependências.
//
// Uso:
//   node escritorio/servidor.mjs [--porta 4800] [--raiz <pasta>]
//
// --raiz aponta para outra pasta com a mesma estrutura do projeto
// (escritorio/equipe.json, escritorio/salas.json, estado/agentes/*.json,
// estado/eventos.jsonl, crescimento/, novelas/painel.json). Serve para testar sem mexer no estado real.
//
// Rotas:
//   /              a página (escritorio/publico/)
//   /api/estado    tudo de uma vez, em JSON
//   /api/eventos   o mesmo, ao vivo (Server-Sent Events), a cada mudança
//   /api/video/<id>/<arquivo>   roteiro.md, post.md, revisao.md, video.mp4 ou capa.jpg
//                  de crescimento/videos/<id>/ (?baixar=1 baixa o vídeo ou a capa)
//   /api/video/<id>/postado     (POST {"rede":"tiktok"|"instagram","feito":true|false})
//                  o dono marca (ou desmarca) que postou o vídeo numa rede
//   /api/saude     usado pelo atalho para saber se já está ligado
//   /api/desligar  (POST, só deste PC) desliga o servidor
//
// O servidor só LÊ, com UMA exceção: o botão "Postei" do dono. Ele grava as linhas
// postado_tiktok:/postado_instagram: e o status: no roteiro.md de um vídeo pronto
// e um evento em estado/eventos.jsonl. Nada mais.

import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const PUBLICO = path.join(AQUI, 'publico');

function argumento(nome, padrao) {
  const i = process.argv.indexOf(`--${nome}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : padrao;
}

const PORTA = Number(argumento('porta', process.env.ESCRITORIO_PORTA || 4800));
const RAIZ = path.resolve(argumento('raiz', path.join(AQUI, '..')));
const ARQ = {
  equipe: path.join(RAIZ, 'escritorio', 'equipe.json'),
  salas: path.join(RAIZ, 'escritorio', 'salas.json'),
  agentes: path.join(RAIZ, 'estado', 'agentes'),
  eventos: path.join(RAIZ, 'estado', 'eventos.jsonl'),
  videos: path.join(RAIZ, 'crescimento', 'videos'),
  pautas: path.join(RAIZ, 'crescimento', 'pautas'),
  novela: path.join(RAIZ, 'novelas', 'painel.json'), // resumo sem spoiler, escrito por ferramentas/novela.mjs
};
const MAX_EVENTOS = 40;
const MAX_VIDEOS = 30;   // os mais novos (a pasta começa pela data)...
const DIAS_VIDEOS = 7;   // ...e todos desta semana para a frente, mesmo com estoque de muitos dias
const MAX_PAUTAS = 7;
const ID_VIDEO = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const ARQUIVOS_VIDEO = {
  'roteiro.md': 'text/plain; charset=utf-8',
  'post.md': 'text/plain; charset=utf-8',
  'revisao.md': 'text/plain; charset=utf-8',
  'video.mp4': 'video/mp4',
  'capa.jpg': 'image/jpeg',
};
const REDES = { tiktok: 'TikTok', instagram: 'Instagram' };
const dois = (n) => String(n).padStart(2, '0');
function hojeLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

// ---------- leitura dos arquivos ----------
// Se um arquivo estiver sendo gravado (JSON pela metade), fica a última leitura boa.
const ultimaBoa = new Map();

function lerJson(arquivo, padrao) {
  try {
    const valor = JSON.parse(fs.readFileSync(arquivo, 'utf8').replace(/^﻿/, ''));
    ultimaBoa.set(arquivo, valor);
    return valor;
  } catch (erro) {
    if (erro.code === 'ENOENT') { ultimaBoa.delete(arquivo); return padrao; }
    return ultimaBoa.has(arquivo) ? ultimaBoa.get(arquivo) : padrao;
  }
}

function lerAgentes() {
  const agentes = {};
  let nomes = [];
  try { nomes = fs.readdirSync(ARQ.agentes); } catch { return agentes; }
  for (const nome of nomes) {
    if (!nome.endsWith('.json')) continue;
    const a = lerJson(path.join(ARQ.agentes, nome), null);
    if (a && typeof a.id === 'string') agentes[a.id] = a;
  }
  return agentes;
}

// Lê só o fim do arquivo de eventos: ele cresce para sempre.
function lerEventos() {
  let fd;
  try {
    fd = fs.openSync(ARQ.eventos, 'r');
    const tamanho = fs.fstatSync(fd).size;
    const ler = Math.min(tamanho, 64 * 1024);
    const buf = Buffer.alloc(ler);
    fs.readSync(fd, buf, 0, ler, tamanho - ler);
    const linhas = buf.toString('utf8').split('\n').filter(Boolean);
    if (ler < tamanho) linhas.shift(); // a primeira pode ter vindo cortada
    const eventos = [];
    for (const linha of linhas.slice(-MAX_EVENTOS)) {
      try { eventos.push(JSON.parse(linha)); } catch { /* linha incompleta */ }
    }
    return eventos;
  } catch {
    return [];
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

// ---------- vídeos e pautas (crescimento/) ----------
function pastasDeVideo() {
  try {
    const d = new Date(); d.setDate(d.getDate() - DIAS_VIDEOS);
    const desde = `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
    return fs.readdirSync(ARQ.videos, { withFileTypes: true })
      .filter((p) => p.isDirectory() && ID_VIDEO.test(p.name))
      .map((p) => p.name).sort().reverse()
      .filter((nome, i) => i < MAX_VIDEOS || (/^\d{4}-/.test(nome) && nome.slice(0, 10) >= desde) || nome.includes('-novela-'));
  } catch { return []; }
}

function existeArquivo(arq) {
  try { return fs.statSync(arq).isFile(); } catch { return false; }
}

// Só o começo do roteiro.md: título, status e formato ficam no topo.
function inicioDoArquivo(arq, bytes = 2048) {
  let fd;
  try {
    fd = fs.openSync(arq, 'r');
    const buf = Buffer.alloc(bytes);
    const lidos = fs.readSync(fd, buf, 0, bytes, 0);
    return buf.toString('utf8', 0, lidos).replace(/^﻿/, '');
  } catch { return ''; } finally { if (fd !== undefined) fs.closeSync(fd); }
}

// Redes em que o vídeo sai: todas, ou só as da linha "redes:" do roteiro.md (as novelas são só TikTok).
function redesDe(texto) {
  const linha = (texto.match(/^redes:\s*(.+)$/m) || [])[1] || '';
  const so = Object.keys(REDES).filter((r) => linha.toLowerCase().includes(r));
  return so.length ? so : Object.keys(REDES);
}

function lerVideos() {
  return pastasDeVideo().map((id) => {
    const pasta = path.join(ARQ.videos, id);
    const tem = {};
    for (const nome of Object.keys(ARQUIVOS_VIDEO)) tem[nome.split('.')[0]] = existeArquivo(path.join(pasta, nome));
    const topo = tem.roteiro ? inicioDoArquivo(path.join(pasta, 'roteiro.md')) : '';
    const achar = (re) => ((topo.match(re) || [])[1] || '').trim();
    return {
      id,
      data: (id.match(/^\d{4}-\d{2}-\d{2}/) || [''])[0],
      titulo: achar(/^#\s+(.+)$/m) || id,
      status: achar(/^status:\s*([\p{L}-]+)/mu).toLowerCase() || (tem.roteiro ? 'rascunho' : 'sem-roteiro'),
      formato: achar(/^formato:\s*(.+)$/m),
      etapa: achar(/^etapa:\s*([\w-]+)/m),   // só nas novelas
      redes: redesDe(topo),
      // quando o dono marcou que postou em cada rede ('' = ainda não)
      postado: Object.fromEntries(Object.keys(REDES).map((r) => [r, achar(new RegExp(`^postado_${r}:\\s*(.+)$`, 'm'))])),
      arquivos: tem,
    };
  });
}

function lerPautas() {
  try {
    return fs.readdirSync(ARQ.pautas).filter((n) => /^\d{4}-\d{2}-\d{2}\.md$/.test(n))
      .map((n) => n.slice(0, 10)).sort().reverse().slice(0, MAX_PAUTAS);
  } catch { return []; }
}

function montarEstado() {
  return {
    equipe: lerJson(ARQ.equipe, []),
    salas: lerJson(ARQ.salas, []),
    agentes: lerAgentes(),
    eventos: lerEventos(),
    videos: lerVideos(),
    pautas: lerPautas(),
    novela: lerJson(ARQ.novela, null),
    hoje: hojeLocal(),
    agora: new Date().toISOString(),
  };
}

// Assinatura barata (tamanho + data de cada arquivo) para saber se algo mudou.
function assinatura() {
  const partes = [hojeLocal()];
  const marca = (arq) => { try { const s = fs.statSync(arq); partes.push(arq, s.size, s.mtimeMs); } catch { partes.push(arq, '-'); } };
  marca(ARQ.equipe); marca(ARQ.salas); marca(ARQ.eventos); marca(ARQ.novela);
  try { for (const n of fs.readdirSync(ARQ.agentes).sort()) marca(path.join(ARQ.agentes, n)); } catch { partes.push('sem-agentes'); }
  for (const id of pastasDeVideo()) for (const nome of Object.keys(ARQUIVOS_VIDEO)) marca(path.join(ARQ.videos, id, nome));
  partes.push(lerPautas().join(','));
  return partes.join('|');
}

// ---------- ao vivo (SSE) ----------
const clientes = new Set();
let ultimaAssinatura = '';
let ultimoEstado = montarEstado();

// "agora" vai sempre com a hora do envio: a página acerta o relógio por ele.
// (O estado guardado pode ser de muito antes, da última mudança nos arquivos.)
const comHora = (estado) => JSON.stringify({ ...estado, agora: new Date().toISOString() });

function enviar(res, estado) {
  res.write(`event: estado\ndata: ${comHora(estado)}\n\n`);
}

function verificar() {
  const nova = assinatura();
  if (nova === ultimaAssinatura) return;
  ultimaAssinatura = nova;
  ultimoEstado = montarEstado();
  for (const res of clientes) enviar(res, ultimoEstado);
}

let agendado = null;
function verificarLogo() {
  clearTimeout(agendado);
  agendado = setTimeout(verificar, 80);
}

// fs.watch avisa na hora; o polling garante, caso o aviso falhe (acontece no Windows).
function vigiar(pasta, { criar = true, recursivo = false } = {}) {
  try {
    if (criar) fs.mkdirSync(pasta, { recursive: true });
    fs.watch(pasta, { persistent: false, recursive: recursivo }, verificarLogo).on('error', () => {});
  } catch { /* fica só o polling */ }
}
vigiar(path.dirname(ARQ.equipe));
vigiar(ARQ.agentes);
vigiar(path.dirname(ARQ.eventos));
// crescimento/ é dos agentes: o servidor não cria nada lá, só olha.
vigiar(ARQ.videos, { criar: false, recursivo: true });
vigiar(ARQ.pautas, { criar: false });
vigiar(path.dirname(ARQ.novela), { criar: false });
setInterval(verificar, 1000);
setInterval(() => { for (const res of clientes) res.write(': ainda aqui\n\n'); }, 25000);
verificar();

// ---------- arquivos da página ----------
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function servirArquivo(req, res, caminhoUrl) {
  let relativo;
  try { relativo = decodeURIComponent(caminhoUrl); } catch { relativo = '/'; }
  if (relativo.endsWith('/')) relativo += 'index.html';
  const arquivo = path.normalize(path.join(PUBLICO, relativo));
  if (!arquivo.startsWith(PUBLICO + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(arquivo, (erro, dados) => {
    if (erro) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Não encontrado'); return; }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arquivo)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : dados);
  });
}

// Arquivos de um vídeo. O vídeo aceita pedaços (Range): o celular precisa disso para tocar.
function servirDoVideo(req, res, idBruto, nome, baixar) {
  let id;
  try { id = decodeURIComponent(idBruto); } catch { id = ''; }
  const tipo = ARQUIVOS_VIDEO[nome];
  if (!tipo || !ID_VIDEO.test(id)) { res.writeHead(404).end(); return; }
  const arquivo = path.join(ARQ.videos, id, nome);
  if (!arquivo.startsWith(ARQ.videos + path.sep)) { res.writeHead(403).end(); return; }
  let st;
  try { st = fs.statSync(arquivo); } catch { st = null; }
  if (!st || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Ainda não existe.'); return; }

  const base = { 'Content-Type': tipo, 'Cache-Control': 'no-cache' };
  if (baixar && nome === 'capa.jpg') base['Content-Disposition'] = `attachment; filename="${id}-capa.jpg"`;
  if (nome !== 'video.mp4') {
    fs.readFile(arquivo, (erro, dados) => {
      if (erro) { res.writeHead(500).end(); return; }
      res.writeHead(200, base).end(req.method === 'HEAD' ? undefined : dados);
    });
    return;
  }
  base['Accept-Ranges'] = 'bytes';
  if (baixar) base['Content-Disposition'] = `attachment; filename="${id}.mp4"`;
  const tam = st.size;
  let ini = 0, fim = tam - 1, status = 200;
  const pedaco = req.headers.range && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
  if (req.headers.range) {
    if (!pedaco || (pedaco[1] === '' && pedaco[2] === '')) { res.writeHead(416, { 'Content-Range': `bytes */${tam}` }).end(); return; }
    if (pedaco[1] === '') { ini = Math.max(0, tam - Number(pedaco[2])); }
    else { ini = Number(pedaco[1]); if (pedaco[2] !== '') fim = Math.min(Number(pedaco[2]), tam - 1); }
    if (ini > fim || ini >= tam) { res.writeHead(416, { 'Content-Range': `bytes */${tam}` }).end(); return; }
    status = 206;
    base['Content-Range'] = `bytes ${ini}-${fim}/${tam}`;
  }
  base['Content-Length'] = fim - ini + 1;
  res.writeHead(status, base);
  if (req.method === 'HEAD' || tam === 0) { res.end(); return; }
  fs.createReadStream(arquivo, { start: ini, end: fim }).on('error', () => res.destroy()).pipe(res);
}

// ---------- o dono marca que postou ----------
function agoraLocal() {
  const d = new Date();
  return `${hojeLocal()} ${dois(d.getHours())}:${dois(d.getMinutes())}`;
}

function registrarEvento(texto, ref) {
  const linha = JSON.stringify({ ts: new Date().toISOString(), agente: 'gerente', texto, ref }) + '\n';
  fs.mkdirSync(path.dirname(ARQ.eventos), { recursive: true });
  fs.appendFileSync(ARQ.eventos, linha, 'utf8');
}

// Só mexe em vídeo pronto (ou já postado) e só nas linhas status:/postado_<rede>: do roteiro.md.
function marcarPostado(id, rede, feito) {
  if (!ID_VIDEO.test(id) || !REDES[rede]) return { erro: 400, msg: 'pedido inválido' };
  const arq = path.join(ARQ.videos, id, 'roteiro.md');
  if (!arq.startsWith(ARQ.videos + path.sep)) return { erro: 403, msg: 'fora da pasta' };
  let texto;
  try { texto = fs.readFileSync(arq, 'utf8'); } catch { return { erro: 404, msg: 'roteiro.md não existe' }; }
  const fim = texto.includes('\r\n') ? '\r\n' : '\n';
  const linhas = texto.split(/\r?\n/);
  const iStatus = linhas.findIndex((l) => /^status:\s*/.test(l));
  if (iStatus < 0) return { erro: 409, msg: 'roteiro.md sem status:' };
  const status = linhas[iStatus].replace(/^status:\s*/, '').trim().toLowerCase();
  if (status !== 'pronto' && status !== 'postado') return { erro: 409, msg: `o vídeo está "${status}", não pronto` };
  const chave = (r) => new RegExp(`^postado_${r}:`);
  const redes = redesDe(texto);
  if (!redes.includes(rede)) return { erro: 409, msg: `este vídeo não sai no ${REDES[rede]}` };
  const marcados = {};
  for (const r of Object.keys(REDES)) marcados[r] = linhas.find((l) => chave(r).test(l)) || '';
  const sem = linhas.filter((l) => !Object.keys(REDES).some((r) => chave(r).test(l)));
  if (feito) marcados[rede] = marcados[rede] || `postado_${rede}: ${agoraLocal()}`; else marcados[rede] = '';
  const todas = redes.every((r) => marcados[r]);
  const iS = sem.findIndex((l) => /^status:\s*/.test(l));
  sem[iS] = `status: ${todas ? 'postado' : 'pronto'}`;
  sem.splice(iS + 1, 0, ...Object.keys(REDES).map((r) => marcados[r]).filter(Boolean));
  const novo = sem.join(fim);
  if (novo !== texto) {
    const tmp = `${arq}.tmp`;
    fs.writeFileSync(tmp, novo, 'utf8');
    fs.renameSync(tmp, arq);
    const titulo = ((texto.match(/^#\s+(.+)$/m) || [])[1] || id).trim();
    registrarEvento(feito ? `Dono postou no ${REDES[rede]}: ${titulo}` : `Dono desmarcou o ${REDES[rede]}: ${titulo}`, id);
  }
  verificarLogo();
  return { ok: true, status: todas ? 'postado' : 'pronto' };
}

function postado(req, res, idBruto) {
  let id;
  try { id = decodeURIComponent(idBruto); } catch { id = ''; }
  // só JSON: um formulário de outro site não consegue mandar este pedido
  if (!/^application\/json\b/.test(req.headers['content-type'] || '')) { res.writeHead(415).end(); return; }
  let corpo = '';
  req.on('data', (c) => { corpo += c; if (corpo.length > 1000) req.destroy(); });
  req.on('end', () => {
    let pedido;
    try { pedido = JSON.parse(corpo); } catch { pedido = {}; }
    let r;
    try { r = marcarPostado(id, pedido.rede, pedido.feito !== false); } catch (e) { r = { erro: 500, msg: e.message }; }
    res.writeHead(r.erro || 200, { 'Content-Type': 'application/json; charset=utf-8' }).end(JSON.stringify(r));
  });
}

const DESTE_PC = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

const servidor = http.createServer((req, res) => {
  const { pathname, searchParams } = new URL(req.url, 'http://localhost');
  // Desligar: só aceito pedidos do próprio PC (usado por desligar-escritorio.vbs).
  if (req.method === 'POST' && pathname === '/api/desligar') {
    if (!DESTE_PC.has(req.socket.remoteAddress)) { res.writeHead(403).end(); return; }
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Escritório desligado.');
    console.log('Desligando a pedido deste PC.');
    setTimeout(() => process.exit(0), 100);
    return;
  }
  const marcar = req.method === 'POST' && pathname.match(/^\/api\/video\/([^/]+)\/postado$/);
  if (marcar) { postado(req, res, marcar[1]); return; }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }

  if (pathname === '/api/saude') {
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ app: 'escritorio', ok: true }));
    return;
  }
  if (pathname === '/api/estado') {
    verificar();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(comHora(ultimoEstado));
    return;
  }
  if (pathname === '/api/eventos') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    res.write('retry: 2000\n\n');
    clientes.add(res);
    enviar(res, ultimoEstado);
    req.on('close', () => clientes.delete(res));
    return;
  }
  const doVideo = pathname.match(/^\/api\/video\/([^/]+)\/([^/]+)$/);
  if (doVideo) { servirDoVideo(req, res, doVideo[1], doVideo[2], searchParams.has('baixar')); return; }
  servirArquivo(req, res, pathname);
});

function enderecosDaRede() {
  const lista = [];
  for (const placas of Object.values(os.networkInterfaces())) {
    for (const p of placas || []) if (p.family === 'IPv4' && !p.internal) lista.push(p.address);
  }
  return lista;
}

servidor.on('error', (erro) => {
  if (erro.code === 'EADDRINUSE') {
    console.log(`A porta ${PORTA} já está em uso: o escritório provavelmente já está ligado.`);
    console.log(`Abra http://localhost:${PORTA}`);
    process.exit(0);
  }
  console.error('Erro no servidor do escritório:', erro.message);
  process.exit(1);
});

servidor.listen(PORTA, '0.0.0.0', () => {
  console.log('Escritório ligado.');
  console.log(`  Neste PC:  http://localhost:${PORTA}`);
  for (const ip of enderecosDaRede()) console.log(`  No celular (mesmo Wi-Fi): http://${ip}:${PORTA}`);
  console.log(`  Dados lidos de: ${RAIZ}`);
});
