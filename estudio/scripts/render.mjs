// Estúdio de vídeo — transforma um video.json em video.mp4 (1080x1920, H.264 + AAC).
//
//   npm run render  -- <pasta-do-video | arquivo.json>   → gera o mp4
//   npm run quadros -- <pasta-do-video | arquivo.json>   → só as imagens paradas (rápido)
//
// Opções: --saida <arquivo.mp4>   --sem-cache (gera as vozes de novo)
// Formato do video.json: README.md. Cardápio de peças, estilos e vozes: CATALOGO.md.

import { bundle } from '@remotion/bundler';
import { openBrowser, renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ESTUDIO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FPS = 30;

// ---------- utilidades ----------

class ErroRoteiro extends Error {}
const falhar = (msg) => {
  throw new ErroRoteiro(msg);
};
const sha = (s) => createHash('sha1').update(s).digest('hex');
const normal = (s) =>
  String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]/gu, '');
const arred = (n) => Math.round(n * 1000) / 1000;
const ehObjeto = (v) => v && typeof v === 'object' && !Array.isArray(v);
function mesclar(base, extra) {
  const r = { ...base };
  for (const [k, v] of Object.entries(extra ?? {})) r[k] = ehObjeto(v) && ehObjeto(base?.[k]) ? mesclar(base[k], v) : v;
  return r;
}

// ---------- o que existe no estúdio (lido dos próprios arquivos) ----------

const ATALHOS = JSON.parse(readFileSync(join(ESTUDIO, 'src/estilos/atalhos.json'), 'utf8'));
const MODELOS = [...readFileSync(join(ESTUDIO, 'src/palco3d/modelos.tsx'), 'utf8').matchAll(/^\s+'([a-z0-9-]+)':\s*\w+,\s*$/gm)].map((m) => m[1]);
const CENARIOS = [...readFileSync(join(ESTUDIO, 'src/cenarios/index.tsx'), 'utf8').matchAll(/^\s+'([a-z0-9-]+)':\s*\w+,\s*$/gm)].map((m) => m[1]);
const PECAS = [...readFileSync(join(ESTUDIO, 'src/pecas/index.ts'), 'utf8').matchAll(/^\s+'([a-z0-9-]+)':\s*\w+,\s*$/gm)].map((m) => m[1]);
const FONTES = [...readFileSync(join(ESTUDIO, 'src/estilos/fontes.ts'), 'utf8').matchAll(/^\s+(?:'([^']+)'|(\w+)):\s*\[/gm)].map((m) => m[1] ?? m[2]);
const SONS = readdirSync(join(ESTUDIO, 'public/sons')).filter((f) => f.endsWith('.wav')).map((f) => f.slice(0, -4));
const PASTA_EMOJI3D = join(ESTUDIO, 'node_modules/@lobehub/fluent-emoji-3d/assets');
// modelos 3D baixados (pacotes CC0): "modelo": "pacote/nome" → modelos3d/<pacote>/<nome>.glb
const PASTA_MODELOS3D = join(ESTUDIO, 'modelos3d');
const PACOTES3D = existsSync(join(PASTA_MODELOS3D, 'pacotes.json')) ? JSON.parse(readFileSync(join(PASTA_MODELOS3D, 'pacotes.json'), 'utf8')) : {};
/** Nomes das animações embutidas num .glb (lidos do cabeçalho JSON do arquivo). */
function animacoesGlb(arquivo) {
  const b = readFileSync(arquivo);
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'));
  return (j.animations ?? []).map((a) => a.name ?? '');
}
const GLB_USADOS = new Set();
// HDRI (foto de céu 360°, Poly Haven, CC0) de cada luz do palco; "hdri" no palco3d troca ou desliga (false)
const HDRI_DA_LUZ = { dia: 'nublado', tarde: 'por-do-sol', poeira: 'poeira', noite: 'noite', estudio: 'estudio' };
const HDRI_USADAS = new Set();
let avisoHdri = false; // "pacote/nome" usados no vídeo (só eles vão para a pasta pública)
const VOZES = {
  francisca: 'pt-BR-FranciscaNeural',
  antonio: 'pt-BR-AntonioNeural',
  thalita: 'pt-BR-ThalitaMultilingualNeural',
  // vozes multilíngues: falam português, algumas com sotaque leve
  andrew: 'en-US-AndrewMultilingualNeural',
  ava: 'en-US-AvaMultilingualNeural',
  brian: 'en-US-BrianMultilingualNeural',
  remy: 'fr-FR-RemyMultilingualNeural',
  giuseppe: 'it-IT-GiuseppeMultilingualNeural',
};
// vozes prontas do Gemini (motor "gemini"); o tom vem do campo "estilo" da voz
const VOZES_GEMINI = ['Zephyr', 'Puck', 'Charon', 'Kore', 'Fenrir', 'Leda', 'Orus', 'Aoede', 'Callirrhoe', 'Autonoe', 'Enceladus', 'Iapetus', 'Umbriel', 'Algieba', 'Despina', 'Erinome', 'Algenib', 'Rasalgethi', 'Laomedeia', 'Achernar', 'Alnilam', 'Schedar', 'Gacrux', 'Pulcherrima', 'Achird', 'Zubenelgenubi', 'Vindemiatrix', 'Sadachbia', 'Sadaltager', 'Sulafat'];
const VOZES_GEMINI_VETADAS = ['Puck']; // o dono ouviu e reprovou
const ENTRADAS = ['corte', 'deslizar', 'zoom', 'piscar', 'subir', 'continua'];
// transições oficiais do Remotion (Video.tsx): a cena nova entra por cima da anterior
const TRANSICOES = ['cortina', 'cortina-diagonal', 'empurrar', 'empurrar-cima', 'virar', 'cubo', 'relogio', 'iris', 'dissolver', 'soco'];
const SOBREPOSICAO = 12 / FPS;
const FUNDOS = ['chapado', 'degrade', 'bolinhas', 'listras', 'formas', 'grade', 'raios', 'emojis', 'manchas'];
const ANIMACOES = ['pop', 'deslizar', 'subir', 'zoom', 'maquina', 'girar'];

// ---------- argumentos ----------

const args = process.argv.slice(2);
const soQuadros = args.includes('--quadros');
// --fim 0.95: em que ponto de cada cena tirar o quadro de conferência (padrão 0,8 = perto do fim)
const FRACAO_QUADRO = args.includes('--fim') ? parseFloat(args[args.indexOf('--fim') + 1]) || 0.8 : 0.8;
const semCache = args.includes('--sem-cache');
const iSaida = args.indexOf('--saida');
const saidaPedida = iSaida >= 0 ? args[iSaida + 1] : undefined;
const entradaArg = args.find((a, i) => !a.startsWith('--') && (iSaida < 0 || i !== iSaida + 1) && (!args.includes('--fim') || i !== args.indexOf('--fim') + 1));
const base = process.env.INIT_CWD ?? process.cwd();

if (!entradaArg) {
  console.error('Uso: npm run render -- <pasta-do-video | arquivo.json>   (ou npm run quadros -- ...)');
  process.exit(1);
}

let arquivoJson = resolve(base, entradaArg);
if (existsSync(arquivoJson) && statSync(arquivoJson).isDirectory()) arquivoJson = join(arquivoJson, 'video.json');
if (!existsSync(arquivoJson)) {
  console.error(`Não achei o arquivo: ${arquivoJson}`);
  process.exit(1);
}

// saída: video.json → mesma pasta; outro nome → estudio/saida/<nome>.mp4
const ehVideoJson = basename(arquivoJson) === 'video.json';
const nome = ehVideoJson ? basename(dirname(arquivoJson)) : basename(arquivoJson, '.json');
const saidaMp4 = saidaPedida ? resolve(base, saidaPedida) : ehVideoJson ? join(dirname(arquivoJson), 'video.mp4') : join(ESTUDIO, 'saida', `${nome}.mp4`);
const pastaQuadros = ehVideoJson && !saidaPedida ? join(dirname(arquivoJson), 'quadros') : join(dirname(saidaMp4), `${basename(saidaMp4, '.mp4')}-quadros`);

// ---------- estilo ----------

function montarEstilo(camadas, onde) {
  let estilo;
  for (const c of camadas) {
    if (!c) continue;
    if (c.atalho !== undefined) {
      if (!ATALHOS[c.atalho]) falhar(`${onde}: atalho de estilo "${c.atalho}" não existe. Opções: ${Object.keys(ATALHOS).join(', ')}`);
      estilo = structuredClone(ATALHOS[c.atalho]);
    }
    if (!estilo) falhar(`${onde}: escolha um estilo com "atalho" (${Object.keys(ATALHOS).join(', ')}) e altere o que quiser.`);
    const { atalho, ...resto } = c;
    estilo = mesclar(estilo, resto);
  }
  if (!estilo) falhar('O vídeo precisa de "estilo" (com "atalho"). Veja o CATALOGO.md.');
  for (const campo of ['fonte', 'fonteApoio'])
    if (!FONTES.includes(estilo[campo])) falhar(`${onde}: fonte "${estilo[campo]}" não existe. Opções: ${FONTES.join(', ')}`);
  if (!FUNDOS.includes(estilo.fundo?.tipo)) falhar(`${onde}: fundo "${estilo.fundo?.tipo}" não existe. Opções: ${FUNDOS.join(', ')}`);
  if (!ANIMACOES.includes(estilo.animacao)) falhar(`${onde}: animação "${estilo.animacao}" não existe. Opções: ${ANIMACOES.join(', ')}`);
  if (estilo.emoji !== undefined && !['plano', '3d'].includes(estilo.emoji)) falhar(`${onde}: emoji "${estilo.emoji}" não existe (plano ou 3d)`);
  return estilo;
}

// ---------- voz ----------

function montarVoz(camadas, onde) {
  const v = Object.assign({}, ...camadas.filter(Boolean));
  if (v.motor === 'gemini') {
    const nome = VOZES_GEMINI.find((n) => n.toLowerCase() === String(v.nome ?? '').toLowerCase());
    if (!nome) falhar(`${onde}: voz do Gemini "${v.nome}" não existe. Opções: ${VOZES_GEMINI.join(', ')}`);
    if (VOZES_GEMINI_VETADAS.includes(nome)) falhar(`${onde}: a voz "${nome}" foi vetada pelo dono. Boas: Kore, Charon, Sadachbia (ver CATALOGO)`);
    return { motor: 'gemini', id: nome, estilo: v.estilo ?? 'com naturalidade, como numa conversa animada' };
  }
  if (v.motor && v.motor !== 'edge') falhar(`${onde}: motor de voz "${v.motor}" não existe (edge ou gemini)`);
  if (!v.nome) falhar(`${onde}: falta escolher a voz ("voz": {"nome": ...}). Opções: ${Object.keys(VOZES).join(', ')}`);
  const id = VOZES[v.nome] ?? (/Neural$/.test(v.nome) ? v.nome : null);
  if (!id) falhar(`${onde}: voz "${v.nome}" não existe. Opções: ${Object.keys(VOZES).join(', ')}`);
  const pct = (x) => (typeof x === 'number' ? `${x >= 0 ? '+' : ''}${x}%` : x ?? '+0%');
  const hz = (x) => (typeof x === 'number' ? `${x >= 0 ? '+' : ''}${x}Hz` : x ?? '+0Hz');
  return { id, velocidade: pct(v.velocidade), tom: hz(v.tom) };
}

function gerarVoz(texto, voz, pastaCache) {
  const chave = sha(JSON.stringify([texto, voz.id, voz.velocidade, voz.tom]));
  const mp3 = join(pastaCache, `${chave}.mp3`);
  const js = join(pastaCache, `${chave}.json`);
  if (semCache || !existsSync(mp3) || !existsSync(js)) {
    const txt = join(pastaCache, `${chave}.txt`);
    writeFileSync(txt, texto, 'utf8');
    const r = spawnSync(
      'python',
      [join(ESTUDIO, 'scripts/tts.py'), '--voz', voz.id, `--velocidade=${voz.velocidade}`, `--tom=${voz.tom}`, '--texto', txt, '--mp3', mp3, '--json', js],
      { encoding: 'utf8' },
    );
    if (r.status !== 0) throw new Error(`Falha na voz: ${r.stderr || r.stdout || r.error}`);
  }
  const palavras = JSON.parse(readFileSync(js, 'utf8')).palavras;
  const p = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3], { encoding: 'utf8' });
  const duracao = parseFloat(p.stdout);
  if (!duracao) throw new Error(`Não consegui medir o áudio da voz (${mp3}). O ffmpeg está instalado?`);
  // o fim real da fala é a última palavra (o mp3 tem um pouco de silêncio no fim)
  const fimFala = palavras.length ? palavras[palavras.length - 1].fim : duracao;
  return { mp3, palavras, duracao, fimFala };
}

// Gemini: um pedido por vídeo (por voz), cortado por cena com o Whisper local
function gerarVozesGemini(grupos, pastaCache) {
  const resultados = new Map();
  for (const [chaveGrupo, { voz, textos }] of grupos) {
    const chave = sha(JSON.stringify(['gemini', voz.id, voz.estilo, textos, process.env.ESTUDIO_TESTE_SEM_GEMINI ?? '']));
    const pasta = join(pastaCache, `gemini-${chave}`);
    const arq = join(pasta, 'resultado.json');
    if (semCache || !existsSync(arq)) {
      mkdirSync(pasta, { recursive: true });
      const pedido = join(pasta, 'pedido.json');
      writeFileSync(pedido, JSON.stringify({ voz: voz.id, estilo: voz.estilo, textos }), 'utf8');
      console.log(`      voz do Gemini (${voz.id}): ${textos.length} cenas num pedido só...`);
      const r = spawnSync('python', [join(ESTUDIO, 'scripts/voz_gemini.py'), '--entrada', pedido, '--saida', pasta], { encoding: 'utf8' });
      if (r.status !== 0) throw new Error(`Falha na voz do Gemini: ${(r.stderr || r.stdout || r.error || '').toString().trim().split(/\r?\n/).slice(-3).join(' ')}`);
    }
    resultados.set(chaveGrupo, JSON.parse(readFileSync(arq, 'utf8')).cenas);
  }
  return resultados;
}

// ---------- tempos ("fim-da-narracao", "palavra:Camberra+0.3"...) ----------

const CAMPOS_TEMPO = ['entraEm', 'saiEm', 'comecaEm', 'revelarEm', 'em', 'chacoalhaEm', 'calorEm', 'ondasEm', 'quentesEm', 'friosEm', 'circuloEm', 'novoEm', 'crescerEm', 'entraA', 'entraB'];

function resolverTempo(valor, ctx, onde) {
  if (typeof valor === 'number') return valor;
  if (typeof valor !== 'string') falhar(`${onde}: tempo inválido (${JSON.stringify(valor)})`);
  let texto = valor.trim();
  let ajuste = 0;
  const m = texto.match(/([+-]\s*\d+(?:[.,]\d+)?)\s*$/);
  if (m && !/^-?\d+([.,]\d+)?$/.test(texto)) {
    ajuste = parseFloat(m[1].replace(/\s/g, '').replace(',', '.'));
    texto = texto.slice(0, m.index).trim();
  }
  if (/^-?\d+([.,]\d+)?$/.test(texto)) return parseFloat(texto.replace(',', '.')) + ajuste;
  if (texto === 'inicio') return ajuste;
  if (texto === 'fim-da-narracao') {
    if (ctx.fimNarracao === undefined) falhar(`${onde}: "fim-da-narracao" numa cena sem narração`);
    return ctx.fimNarracao + ajuste;
  }
  if (texto === 'fim-do-cronometro') {
    if (ctx.fimCronometro === undefined) falhar(`${onde}: "fim-do-cronometro" numa cena sem cronômetro (ou o cronômetro depende disso)`);
    return ctx.fimCronometro + ajuste;
  }
  const mp = texto.match(/^(palavra|fim-da-palavra):(.+?)(?:#(\d+))?$/);
  if (mp) {
    const alvo = normal(mp[2].trim().split(/\s+/)[0]);
    const n = Number(mp[3] ?? 1);
    const achadas = ctx.palavras.filter((p) => normal(p.texto) === alvo);
    if (achadas.length < n)
      falhar(`${onde}: a palavra "${mp[2]}" não aparece ${n > 1 ? `${n} vezes ` : ''}na narração da cena. Narração: "${ctx.textoNarracao ?? ''}"`);
    const p = achadas[n - 1];
    return (mp[1] === 'palavra' ? p.inicio : p.fim) + ajuste;
  }
  falhar(`${onde}: não entendi o tempo "${valor}". Use segundos (2.5), "inicio", "fim-da-narracao", "fim-do-cronometro", "palavra:X" ou "fim-da-palavra:X", com ajuste opcional (+0.3).`);
}

function resolverPeca(peca, ctx, onde) {
  const r = { ...peca };
  for (const campo of CAMPOS_TEMPO) if (r[campo] !== undefined) r[campo] = arred(resolverTempo(r[campo], ctx, `${onde}, campo "${campo}"`));
  // qualquer outro campo terminado em "Em" (riscarEm, abreEm...) também aceita "palavra:X"
  for (const [campo, v] of Object.entries(r)) if (/Em$/.test(campo) && !CAMPOS_TEMPO.includes(campo) && (typeof v === 'string' || typeof v === 'number')) r[campo] = arred(resolverTempo(v, ctx, `${onde}, campo "${campo}"`));
  if (r.lado && typeof r.lado === 'object') {
    r.lado = { ...r.lado };
    for (const campo of ['cinzaEm', 'forteEm']) if (r.lado[campo] !== undefined) r.lado[campo] = arred(resolverTempo(r.lado[campo], ctx, `${onde}, lado.${campo}`));
  }
  if (Array.isArray(r.tempos)) r.tempos = r.tempos.map((t, i) => arred(resolverTempo(t, ctx, `${onde}, tempos[${i}]`)));
  // dentro de listas e objetos (itens[].riscarEm, mensagens[].em, torres[].em...): "em" e "...Em" também aceitam "palavra:X"
  for (const [campo, v] of Object.entries(r)) {
    if (campo === 'lado' || campo === 'tempos' || !(Array.isArray(v) || ehObjeto(v))) continue;
    r[campo] = temposAninhados(v, ctx, `${onde}, ${campo}`);
  }
  return r;
}

/** Resolve as chaves "em" e terminadas em "Em" em qualquer nível. Anota o maior tempo em `ctx.ultimoAninhado`. */
function temposAninhados(v, ctx, caminho) {
  if (Array.isArray(v)) return v.map((item, k) => temposAninhados(item, ctx, `${caminho}[${k}]`));
  if (!ehObjeto(v)) return v;
  const novo = {};
  for (const [k, val] of Object.entries(v)) {
    if ((k === 'em' || /Em$/.test(k)) && (typeof val === 'string' || typeof val === 'number')) {
      novo[k] = arred(resolverTempo(val, ctx, `${caminho}.${k}`));
      ctx.ultimoAninhado = Math.max(ctx.ultimoAninhado ?? 0, novo[k]);
    } else novo[k] = temposAninhados(val, ctx, `${caminho}.${k}`);
  }
  return novo;
}

// ---------- câmera 2D e cenário ilustrado ----------

/** Movimentos prontos da câmera 2D ("mov"): pontos de `de` até `ate`, com força 1 = o padrão. */
const MOVS2D = {
  empurrao: (f) => [{ zoom: 1 }, { zoom: 1 + 0.25 * f, suave: 'rapido' }],
  recuo: (f) => [{ zoom: 1 + 0.3 * f }, { zoom: 1, suave: 'rapido' }],
  'pan-direita': (f) => [{ x: 0.5 - 0.1 * f, zoom: 1.15 }, { x: 0.5 + 0.1 * f, zoom: 1.15, suave: 'suave' }],
  'pan-esquerda': (f) => [{ x: 0.5 + 0.1 * f, zoom: 1.15 }, { x: 0.5 - 0.1 * f, zoom: 1.15, suave: 'suave' }],
  subir: (f) => [{ y: 0.5 + 0.08 * f, zoom: 1.15 }, { y: 0.5 - 0.08 * f, zoom: 1.15, suave: 'suave' }],
  descer: (f) => [{ y: 0.5 - 0.08 * f, zoom: 1.15 }, { y: 0.5 + 0.08 * f, zoom: 1.15, suave: 'suave' }],
  giro: (f) => [{ giro: -3 * f, zoom: 1.12 }, { giro: 3 * f, zoom: 1.12, suave: 'suave' }],
  mergulho: (f) => [{ zoom: 0.8, y: 0.45 }, { zoom: 1 + 0.4 * f, y: 0.5, suave: 'rapido' }],
};

/** Confere a camera2d e troca os tempos por segundos. Devolve [camera, até quando precisa]. */
function resolverCamera2D(cam, ctx, onde, fimPadrao) {
  if (typeof cam === 'string') cam = { mov: cam };
  if (Array.isArray(cam)) cam = { pontos: cam };
  if (!ehObjeto(cam)) falhar(`${onde}: "camera2d" é uma lista de pontos ({ em, zoom, x, y, giro }), um movimento pronto (${Object.keys(MOVS2D).join(', ')}) ou { pontos, mov, tremor, deriva, pecas }`);
  let precisa = 0;
  const tempo = (v, o) => {
    const s = arred(resolverTempo(v, ctx, o));
    precisa = Math.max(precisa, s);
    return s;
  };
  const pontos = (cam.pontos ?? []).map((k, i) => {
    const o = `${onde}, camera2d.pontos[${i}]`;
    if (!ehObjeto(k)) falhar(`${o}: cada ponto é { em, zoom, x, y, giro, suave, corte }`);
    for (const c of ['zoom', 'x', 'y', 'giro']) if (k[c] !== undefined && typeof k[c] !== 'number') falhar(`${o}: "${c}" precisa ser um número`);
    if (k.zoom !== undefined && (k.zoom < 0.7 || k.zoom > 4)) falhar(`${o}: zoom ${k.zoom} fora do limite (0.7 a 4; abaixo de 0.7 aparece a borda do cenário)`);
    return { ...k, em: tempo(k.em ?? 0, `${o}, em`) };
  });
  if (cam.mov !== undefined) {
    const fazer = MOVS2D[cam.mov];
    if (!fazer) falhar(`${onde}: movimento de câmera "${cam.mov}" não existe. Opções: ${Object.keys(MOVS2D).join(', ')}`);
    const de = tempo(cam.de ?? 0, `${onde}, camera2d.de`);
    const ate = cam.ate !== undefined ? tempo(cam.ate, `${onde}, camera2d.ate`) : Math.max(de + 0.5, fimPadrao);
    const [a, b] = fazer(cam.forca ?? 1);
    pontos.push({ ...a, em: de }, { ...b, em: arred(ate) });
  }
  if (!pontos.length) falhar(`${onde}: a camera2d precisa de "pontos" ou de um "mov"`);
  const r = { pontos: pontos.sort((a, b) => a.em - b.em) };
  if (cam.tremor) {
    const um = (tr, k) => ({ forca: tr.forca, de: tempo(tr.de ?? 0, `${onde}, camera2d.tremor${k}.de`), ate: tempo(tr.ate ?? 0, `${onde}, camera2d.tremor${k}.ate`) });
    r.tremor = Array.isArray(cam.tremor) ? cam.tremor.map((tr, k) => um(tr, `[${k}]`)) : um(cam.tremor, '');
  }
  if (cam.deriva !== undefined) r.deriva = cam.deriva;
  if (cam.pecas !== undefined) r.pecas = !!cam.pecas;
  return [r, precisa];
}

const HORAS2D = ['dia', 'por-do-sol', 'noite'];
function resolverCenario(cen, ctx, onde) {
  if (typeof cen === 'string') cen = { nome: cen };
  if (!ehObjeto(cen)) falhar(`${onde}: "cenario" é o nome (${CENARIOS.join(', ')}) ou { nome, hora, ... }`);
  if (!CENARIOS.includes(cen.nome)) falhar(`${onde}: cenário "${cen.nome}" não existe. Opções: ${CENARIOS.join(', ')}`);
  if (cen.hora !== undefined && !HORAS2D.includes(cen.hora)) falhar(`${onde}: hora "${cen.hora}" não existe. Opções: ${HORAS2D.join(', ')}`);
  const c2 = { ...ctx, ultimoAninhado: 0 };
  const r = temposAninhados(cen, c2, `${onde}, cenario`);
  return [r, c2.ultimoAninhado];
}

// ---------- palco 3D ----------

const LUZES3D = ['dia', 'tarde', 'poeira', 'noite', 'estudio'];
const ENTRADAS3D = ['crescer', 'cair', 'subir', 'nenhuma'];
const ehV3 = (v) => Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number');

/** Confere o palco3d e troca os tempos ("palavra:X"...) por segundos. Devolve [palco, até quando precisa]. */
function resolverPalco(palco, ctx, onde) {
  if (!ehObjeto(palco)) falhar(`${onde}: "palco3d" precisa ser um objeto { luz, camera, objetos }`);
  const r = { ...palco };
  let precisa = 0;
  const tempo = (v, o) => {
    const s = arred(resolverTempo(v, ctx, o));
    precisa = Math.max(precisa, s);
    return s;
  };
  if (r.luz !== undefined && !LUZES3D.includes(r.luz)) falhar(`${onde}: luz "${r.luz}" não existe. Opções: ${LUZES3D.join(', ')}`);
  {
    const nome = r.hdri === false ? false : (r.hdri ?? HDRI_DA_LUZ[r.luz ?? 'dia']);
    if (nome && !existsSync(join(PASTA_MODELOS3D, 'hdri', `${nome}.hdr`))) {
      if (r.hdri !== undefined) falhar(`${onde}: a HDRI "${nome}" não existe. Opções: ${Object.values(HDRI_DA_LUZ).filter((v, i, a) => a.indexOf(v) === i).join(', ')} ou false`);
      if (!avisoHdri) console.log('      aviso: sem as HDRIs (rode npm run modelos); o palco fica com a luz simples');
      avisoHdri = true;
      r.hdri = false;
    } else {
      r.hdri = nome;
      if (nome) HDRI_USADAS.add(nome);
    }
  }
  if (r.tremor) {
    const um = (tr, k) => ({ ...tr, de: tempo(tr.de ?? 0, `${onde}, tremor${k}.de`), ate: tempo(tr.ate ?? 0, `${onde}, tremor${k}.ate`) });
    r.tremor = Array.isArray(r.tremor) ? r.tremor.map((tr, k) => um(tr, `[${k}]`)) : um(r.tremor, '');
  }
  r.camera = (r.camera ?? []).map((c, i) => {
    const o = `${onde}, camera[${i}]`;
    for (const k of ['posicao', 'olhaPara']) if (c[k] !== undefined && !ehV3(c[k])) falhar(`${o}: "${k}" precisa ser [x, y, z]`);
    return { ...c, em: tempo(c.em ?? 0, `${o}, em`) };
  });
  r.objetos = (r.objetos ?? []).map((ob, i) => {
    const o = `${onde}, objeto ${i + 1}`;
    let glb;
    if (typeof ob?.modelo === 'string' && ob.modelo.includes('/')) {
      const [pacote, ...resto] = ob.modelo.split('/');
      const nomeModelo = resto.join('/');
      // "extra/<nome>": modelo avulso baixado na hora (modelos3d/extra/<nome>.glb, tamanho original; ajuste com "escala")
      const info = pacote === 'extra' ? { escala: 1 } : PACOTES3D[pacote];
      if (!info) falhar(`${o}: pacote 3D "${pacote}" não existe. Opções: ${Object.keys(PACOTES3D).join(', ')} (ver modelos3d/LEIA-ME.md)`);
      if (!existsSync(join(PASTA_MODELOS3D, pacote, `${nomeModelo}.glb`)))
        falhar(`${o}: o pacote "${pacote}" não tem o modelo "${nomeModelo}". Veja modelos3d/${pacote}/catalogo.jpg e LISTA.md`);
      if (ob.acao !== undefined) {
        const anims = animacoesGlb(join(PASTA_MODELOS3D, pacote, `${nomeModelo}.glb`));
        const a = String(ob.acao).toLowerCase();
        if (!anims.some((n) => n.toLowerCase().includes(a)))
          falhar(`${o}: o modelo "${ob.modelo}" não tem a ação "${ob.acao}". ${anims.length ? `Opções: ${anims.join(', ')}` : 'Ele não tem animação.'}`);
      }
      GLB_USADOS.add(`${pacote}/${nomeModelo}`);
      glb = { url: `modelos3d/${pacote}/${nomeModelo}.glb`, escala: info.escala ?? 1 };
      if (ob.variacao !== undefined) {
        const pasta = join(PASTA_MODELOS3D, pacote, 'Textures');
        const opcoes = existsSync(pasta) ? readdirSync(pasta).map((f) => f.match(/^variation-(.+)\.png$/)?.[1]).filter(Boolean) : [];
        if (!opcoes.includes(String(ob.variacao)))
          falhar(`${o}: o pacote "${pacote}" não tem a variação de cor "${ob.variacao}". ${opcoes.length ? `Opções: ${opcoes.join(', ')}` : 'Ele não tem variações.'}`);
        glb.textura = `modelos3d/${pacote}/Textures/variation-${ob.variacao}.png`;
      }
    } else if (!MODELOS.includes(ob?.modelo))
      falhar(`${o}: modelo "${ob?.modelo}" não existe. Opções: ${MODELOS.join(', ')} ou um modelo baixado, "pacote/nome" (ver modelos3d/LEIA-ME.md)`);
    for (const k of ['posicao', 'rotacao']) if (ob[k] !== undefined && !ehV3(ob[k])) falhar(`${o}: "${k}" precisa ser [x, y, z]`);
    if (ob.entrada !== undefined && !ENTRADAS3D.includes(ob.entrada)) falhar(`${o}: entrada "${ob.entrada}" não existe. Opções: ${ENTRADAS3D.join(', ')}`);
    const x = { ...ob };
    if (glb) x.glb = glb;
    if (x.entraEm !== undefined) x.entraEm = tempo(x.entraEm, `${o}, entraEm`);
    if (x.saiEm !== undefined) x.saiEm = tempo(x.saiEm, `${o}, saiEm`);
    if (x.acaoEm !== undefined) x.acaoEm = tempo(x.acaoEm, `${o}, acaoEm`);
    x.movimentos = (x.movimentos ?? []).map((m, j) => ({ ...m, de: tempo(m.de ?? 0, `${o}, movimento ${j + 1}, de`), ate: tempo(m.ate ?? 0, `${o}, movimento ${j + 1}, ate`) }));
    // campos de tempo próprios de cada modelo (ex.: "abreEm", "linhas": [{ "em": "palavra:INSS" }]):
    // toda chave "em" ou terminada em "Em", em qualquer nível, aceita "palavra:X" e companhia
    const proprios = (v, caminho) => {
      if (Array.isArray(v)) return v.map((item, k) => proprios(item, `${caminho}[${k}]`));
      if (!ehObjeto(v)) return v;
      const novo = {};
      for (const [k, val] of Object.entries(v)) {
        if ((k === 'em' || /Em$/.test(k)) && (typeof val === 'string' || typeof val === 'number')) novo[k] = arred(resolverTempo(val, ctx, `${caminho}.${k}`));
        else novo[k] = proprios(val, `${caminho}.${k}`);
      }
      return novo;
    };
    for (const [k, val] of Object.entries(x)) {
      if (['entraEm', 'saiEm', 'acaoEm', 'movimentos', 'glb', 'posicao', 'rotacao', 'escala', 'repetir'].includes(k)) continue;
      if ((k === 'em' || /Em$/.test(k)) && (typeof val === 'string' || typeof val === 'number')) x[k] = arred(resolverTempo(val, ctx, `${o}, ${k}`));
      else x[k] = proprios(val, `${o}, ${k}`);
    }
    if (x.repetir && x.entraEm !== undefined) {
      const q = x.repetir.quantidade;
      const n = typeof q === 'number' ? q : Array.isArray(q) ? q.reduce((a, b) => a * b, 1) : 1;
      precisa = Math.max(precisa, x.entraEm + (x.repetir.atraso ?? 0) * (n - 1));
    }
    return x;
  });
  return [r, precisa];
}

// ---------- montar o vídeo ----------

function carregarJson() {
  try {
    return JSON.parse(readFileSync(arquivoJson, 'utf8').replace(/^﻿/, ''));
  } catch (e) {
    falhar(`O video.json não é um JSON válido: ${e.message}`);
  }
}

function montar(video, pastaPublica, pastaCache) {
  if (!Array.isArray(video.cenas) || !video.cenas.length) falhar('O video.json precisa de "cenas" (lista com pelo menos uma cena).');
  const estiloVideo = montarEstilo([video.estilo], 'estilo do vídeo');
  const legenda = mesclar({ modo: 'karaoke', palavrasPorVez: 3, posicao: 'baixo', tamanho: 72, caixa: false, maiusculas: false }, video.legenda ?? {});
  if (!['karaoke', 'palavra', 'frase', 'editorial', 'desligada'].includes(legenda.modo)) falhar(`legenda: modo "${legenda.modo}" não existe (karaoke, palavra, frase, editorial, desligada)`);
  // editorial: texto menor, no terço de cima (como nas referências), se o roteiro não disse outra coisa
  if (legenda.modo === 'editorial') {
    if (video.legenda?.tamanho === undefined) legenda.tamanho = 50;
    if (video.legenda?.posicao === undefined) legenda.posicao = 'cima';
  }
  if (legenda.fonte && !FONTES.includes(legenda.fonte)) falhar(`legenda: fonte "${legenda.fonte}" não existe`);
  const volumes = mesclar({ narracao: 1, efeitos: 0.5 }, video.volumes ?? {});

  mkdirSync(join(pastaPublica, 'narracao'), { recursive: true });

  // narração com *destaques*: a voz lê sem os asteriscos; a legenda pinta essas palavras
  const marcasPorCena = video.cenas.map((c) => [...String(c.narracao ?? '').matchAll(/\*([^*]+)\*/g)].map((m) => m[1].split(/\s+/).map(normal).filter(Boolean)));
  video = { ...video, cenas: video.cenas.map((c) => (c.narracao ? { ...c, narracao: String(c.narracao).replace(/\*/g, '') } : c)) };

  // vozes do Gemini primeiro: todas as cenas da mesma voz vão num pedido só
  const grupos = new Map();
  const posGemini = new Map(); // índice da cena → [grupo, posição]
  video.cenas.forEach((c, i) => {
    if (!c.narracao || !String(c.narracao).trim()) return;
    const voz = montarVoz([video.voz, c.voz], `cena ${i + 1}`);
    if (voz.motor !== 'gemini') return;
    const g = `${voz.id}|${voz.estilo}`;
    if (!grupos.has(g)) grupos.set(g, { voz, textos: [] });
    posGemini.set(i, [g, grupos.get(g).textos.length]);
    grupos.get(g).textos.push(String(c.narracao).trim());
  });
  const vozesGemini = grupos.size ? gerarVozesGemini(grupos, pastaCache) : new Map();

  const cenas = [];
  const textos = [];
  let inicio = 0;

  video.cenas.forEach((c, i) => {
    const onde = `cena ${i + 1}`;
    const entrada = c.entrada ?? 'corte';
    if (!ENTRADAS.includes(entrada) && !TRANSICOES.includes(entrada))
      falhar(`${onde}: entrada "${entrada}" não existe. Opções: ${[...ENTRADAS, ...TRANSICOES].join(', ')}`);
    // transição oficial: a cena começa 0,4 s antes do fim da anterior (entra por cima)
    if (i > 0 && TRANSICOES.includes(entrada)) inicio -= SOBREPOSICAO;
    const estilo = c.estilo ? montarEstilo([video.estilo, c.estilo], `${onde}, estilo`) : estiloVideo;
    const pecasBrutas = c.pecas ?? [];
    if (!Array.isArray(pecasBrutas)) falhar(`${onde}: "pecas" precisa ser uma lista`);
    pecasBrutas.forEach((p, j) => {
      if (!PECAS.includes(p?.tipo)) falhar(`${onde}, peça ${j + 1}: tipo "${p?.tipo}" não existe. Opções: ${PECAS.join(', ')}`);
    });

    // narração
    let narracao;
    const ctx = { palavras: [], textoNarracao: c.narracao };
    if (c.narracao && String(c.narracao).trim()) {
      const voz = montarVoz([video.voz, c.voz], onde);
      const gerada = posGemini.has(i)
        ? vozesGemini.get(posGemini.get(i)[0])[posGemini.get(i)[1]]
        : gerarVoz(String(c.narracao).trim(), voz, pastaCache);
      const em = c.narracaoEm !== undefined ? resolverTempo(c.narracaoEm, ctx, `${onde}, narracaoEm`) : 0.1;
      const arquivo = `narracao/cena-${String(i + 1).padStart(2, '0')}.mp3`;
      cpSync(gerada.mp3, join(pastaPublica, arquivo));
      // marca na lista de palavras as sequências que estavam entre *asteriscos*
      const palavras = gerada.palavras.map((w) => ({ ...w }));
      const norm = palavras.map((w) => normal(w.texto));
      for (const seq of marcasPorCena[i]) {
        const k = norm.findIndex((_, a) => seq.every((s, b) => norm[a + b] === s) && !palavras[a].destaque);
        if (k < 0) falhar(`${onde}: não achei "*${seq.join(' ')}*" na fala gerada. Confira a grafia entre os asteriscos.`);
        for (let b = 0; b < seq.length; b++) palavras[k + b].destaque = true;
      }
      // "cortarSilencio": tira o respiro antes da primeira palavra (a pausa entre cenas fica só a pausaDepois)
      const lead = palavras.length ? palavras[0].inicio : 0;
      const corte = video.cortarSilencio && lead > 0.08 ? arred(lead - 0.06) : 0;
      if (corte) for (const w of palavras) { w.inicio = arred(w.inicio - corte); w.fim = arred(w.fim - corte); }
      narracao = { arquivo, em: arred(em), duracao: arred(gerada.duracao - corte), palavras, corte };
      ctx.palavras = gerada.palavras.map((p) => ({ ...p, inicio: p.inicio - corte + em, fim: p.fim - corte + em }));
      ctx.fimNarracao = em + gerada.fimFala - corte;
      textos.push(String(c.narracao));
    } else textos.push('');

    // cronômetros primeiro (outros tempos podem depender do fim deles)
    const pecas = pecasBrutas.map((p) => ({ ...p }));
    let precisa = 0;
    pecas.forEach((p, j) => {
      if (p.tipo !== 'cronometro') return;
      pecas[j] = resolverPeca(p, ctx, `${onde}, peça ${j + 1} (cronometro)`);
      const fim = (pecas[j].comecaEm ?? pecas[j].entraEm ?? 0) + (pecas[j].segundos ?? 3);
      ctx.fimCronometro = Math.max(ctx.fimCronometro ?? 0, fim);
      precisa = Math.max(precisa, fim + 0.3);
    });
    pecas.forEach((p, j) => {
      if (p.tipo === 'cronometro') return;
      pecas[j] = resolverPeca(p, ctx, `${onde}, peça ${j + 1} (${p.tipo})`);
      const q = pecas[j];
      if (q.revelarEm !== undefined) precisa = Math.max(precisa, q.revelarEm + 1.2);
      if (q.tipo === 'numero') precisa = Math.max(precisa, (q.comecaEm ?? q.entraEm ?? 0) + (q.duracaoContagem ?? 1.2) + 0.5);
      if (q.tempos?.length) precisa = Math.max(precisa, Math.max(...q.tempos) + 0.8);
      if (q.entraEm !== undefined) precisa = Math.max(precisa, q.entraEm + 0.6);
      // peças novas do 2D: a cena dura até a animação delas terminar
      const ent = q.entraEm ?? 0;
      if (q.tipo === 'velocimetro') precisa = Math.max(precisa, (q.comecaEm ?? ent) + (q.duracaoSubida ?? 1.4) + 0.5);
      if (q.tipo === 'neon') precisa = Math.max(precisa, (q.acendeEm ?? ent) + 0.8, (q.escolhaEm ?? 0) + 1);
      if (q.tipo === 'torres' && Array.isArray(q.torres))
        q.torres.forEach((x, k) => (precisa = Math.max(precisa, (x.em ?? ent + 0.2 + k * (q.intervalo ?? 0.5)) + (q.duracaoSubida ?? 1.2) + 0.5)));
      if (q.tipo === 'balao' && Array.isArray(q.mensagens))
        q.mensagens.forEach((m, k) => (precisa = Math.max(precisa, (m.em ?? ent + (q.digitando ?? 0.8) + k * (q.intervalo ?? 1.4)) + 0.6)));
      if (q.tipo === 'placar-faixas' && Array.isArray(q.faixas) && !q.tempos) precisa = Math.max(precisa, ent + 0.2 + (q.faixas.length - 1) * (q.intervalo ?? 0.7) + 0.6);
      if (q.tipo === 'placa') precisa = Math.max(precisa, ent + 0.9);
      if (q.tipo === 'mapa') {
        const d0 = q.desenharEm ?? ent;
        precisa = Math.max(precisa, d0 + 1.6);
        (q.locais ?? []).forEach((l, k) => (precisa = Math.max(precisa, (l.em ?? d0 + 1.4 + k * 0.35) + 0.6)));
        if (q.rota) precisa = Math.max(precisa, (q.rota.em ?? d0 + 1.5) + (q.rota.duracao ?? 1.6) + 0.3);
      }
      if (q.tipo === 'placa' && q.correta !== undefined && q.revelarEm === undefined) falhar(`${onde}, peça ${j + 1} (placa): com "correta", diga também "revelarEm"`);
    });
    if (ctx.ultimoAninhado) precisa = Math.max(precisa, ctx.ultimoAninhado + 0.6);

    // peças soltas (presas a um ponto da tela ou a uma âncora 3D)
    pecas.forEach((q, j) => {
      const o = `${onde}, peça ${j + 1} (${q.tipo})`;
      const ehPonto = (v) => Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number' && n >= -0.2 && n <= 1.2);
      if (q.ponto !== undefined && !ehPonto(q.ponto)) falhar(`${o}: "ponto" precisa ser [x, y], de 0 a 1 na tela ([0.5, 0.5] é o centro)`);
      if (q.pontos !== undefined && !(Array.isArray(q.pontos) && q.pontos.every(ehPonto))) falhar(`${o}: "pontos" precisa ser uma lista de [x, y], de 0 a 1`);
      if (q.ancora !== undefined && !ehV3(q.ancora)) falhar(`${o}: "ancora" precisa ser [x, y, z] (um ponto do palco 3D)`);
      if (q.ancoras !== undefined && !(Array.isArray(q.ancoras) && q.ancoras.every(ehV3))) falhar(`${o}: "ancoras" precisa ser uma lista de [x, y, z]`);
      if ((q.ancora !== undefined || q.ancoras !== undefined) && c.palco3d === undefined) falhar(`${o}: "ancora" só funciona em cena com palco3d. Sem palco, use "ponto" ([x, y] de 0 a 1)`);
      const temPonto = q.ponto !== undefined || q.pontos !== undefined || q.ancora !== undefined || q.ancoras !== undefined;
      if (['anotacao', 'marca-x', 'alvo'].includes(q.tipo) && !temPonto) falhar(`${o}: diga onde fica, com "ancora" ([x, y, z] no palco 3D) ou "ponto" ([x, y] de 0 a 1)`);
      if (q.tipo === 'anotacao' && !q.texto) falhar(`${o}: falta o "texto"`);
      if (q.tipo === 'manchete' && !q.titulo) falhar(`${o}: falta o "titulo"`);
      if (q.tipo === 'marca-x') {
        const n = (q.ancoras ?? q.pontos ?? [0]).length;
        precisa = Math.max(precisa, (q.entraEm ?? 0) + (q.atraso ?? 0.12) * (n - 1) + 0.4);
      }
    });

    // cenário ilustrado (o do vídeo vale para toda cena sem palco3d; "cenario": false desliga na cena)
    let cenario;
    const cenPedido = c.cenario !== undefined ? c.cenario : c.palco3d === undefined ? video.cenario : undefined;
    if (cenPedido) {
      if (c.palco3d !== undefined) falhar(`${onde}: escolha "palco3d" ou "cenario", não os dois`);
      const [cn, ate] = resolverCenario(cenPedido, ctx, onde);
      cenario = cn;
      if (ate) precisa = Math.max(precisa, ate + 0.4);
    }
    let camera2d;
    if (c.camera2d !== undefined) {
      if (c.palco3d !== undefined) falhar(`${onde}: "camera2d" não vale em cena com palco3d (lá a câmera é a "camera" do palco)`);
      const fimPadrao = ctx.fimNarracao ?? c.duracao ?? 3;
      const [cm, ate] = resolverCamera2D(c.camera2d, ctx, onde, fimPadrao);
      camera2d = cm;
      precisa = Math.max(precisa, ate);
    }

    let palco3d;
    if (c.palco3d !== undefined) {
      const [p3, ate] = resolverPalco(c.palco3d, ctx, `${onde}, palco3d`);
      palco3d = p3;
      precisa = Math.max(precisa, ate + 0.4);
    }

    const efeitos = (c.efeitos ?? []).map((e, j) => {
      if (!SONS.includes(e.som)) falhar(`${onde}, efeito ${j + 1}: som "${e.som}" não existe. Opções: ${SONS.join(', ')}`);
      const em = arred(resolverTempo(e.em ?? 0, ctx, `${onde}, efeito ${j + 1}`));
      precisa = Math.max(precisa, em + 0.2);
      return { som: e.som, em, volume: e.volume };
    });

    const pausa = c.pausaDepois ?? 0.35;
    const pelaFala = ctx.fimNarracao !== undefined ? ctx.fimNarracao + pausa : 0;
    const duracao = Math.max(c.duracao ?? 0, pelaFala, precisa, SOBREPOSICAO * 2);
    if (!duracao) falhar(`${onde}: sem narração e sem "duracao". Diga quanto tempo a cena fica na tela.`);

    // legenda só desta cena: false desliga (pergunta grande, relógio, final); um objeto muda campos (ex.: posicao)
    let legendaCena;
    if (c.legenda !== undefined) {
      if (c.legenda === false) legendaCena = false;
      else if (ehObjeto(c.legenda)) {
        if (c.legenda.modo !== undefined && !['karaoke', 'palavra', 'frase', 'editorial', 'desligada'].includes(c.legenda.modo)) falhar(`${onde}, legenda: modo "${c.legenda.modo}" não existe`);
        if (c.legenda.fonte !== undefined && !FONTES.includes(c.legenda.fonte)) falhar(`${onde}, legenda: fonte "${c.legenda.fonte}" não existe`);
        legendaCena = c.legenda;
      } else falhar(`${onde}: "legenda" na cena é false (desliga) ou um objeto com o que muda (ex.: { "posicao": "cima" })`);
    }

    cenas.push({ inicio: arred(inicio), duracao: arred(duracao), entrada, estilo, pecas, narracao, efeitos, palco3d, ...(cenario ? { cenario } : {}), ...(camera2d ? { camera2d } : {}), ...(legendaCena !== undefined ? { legenda: legendaCena } : {}) });
    inicio += duracao;
  });

  // emojis 3D (Fluent Emoji, MIT): copia só os usados nas cenas com estilo emoji "3d"
  const emoji3d = {};
  const usa3d = cenas.some((c) => c.estilo.emoji === '3d');
  if (usa3d) {
    mkdirSync(join(pastaPublica, 'emoji3d'), { recursive: true });
    const textos3d = JSON.stringify(cenas.filter((c) => c.estilo.emoji === '3d').map((c) => [c.pecas, c.estilo.fundo]));
    for (const [e] of textos3d.matchAll(/\p{RGI_Emoji}/gv)) {
      if (emoji3d[e]) continue;
      const cod = [...e].map((ch) => ch.codePointAt(0).toString(16).padStart(4, '0'));
      const tentativas = [cod.join('-'), cod.filter((c) => c !== 'fe0f').join('-'), [...cod, 'fe0f'].join('-')];
      const achado = tentativas.find((n) => existsSync(join(PASTA_EMOJI3D, `${n}.webp`)));
      if (!achado) continue; // sem versão 3D: o vídeo usa o emoji plano
      cpSync(join(PASTA_EMOJI3D, `${achado}.webp`), join(pastaPublica, 'emoji3d', `${achado}.webp`));
      emoji3d[e] = `emoji3d/${achado}.webp`;
    }
  }

  return { legenda, volumes, cenas, textos, emoji3d, duracaoTotal: arred(inicio) };
}

// ---------- principal ----------

async function principal() {
  const video = carregarJson();
  const trabalho = join(ESTUDIO, '.trabalho', `${nome}-${sha(arquivoJson).slice(0, 8)}`);
  const pastaPublica = join(trabalho, 'publico');
  const pastaCache = join(ESTUDIO, '.trabalho', 'cache-voz');
  rmSync(pastaPublica, { recursive: true, force: true });
  mkdirSync(pastaCache, { recursive: true });
  cpSync(join(ESTUDIO, 'public'), pastaPublica, { recursive: true });

  console.log(`[1/3] Voz e tempos (${video.cenas?.length ?? 0} cenas)...`);
  const props = montar(video, pastaPublica, pastaCache);
  for (const h of HDRI_USADAS) {
    mkdirSync(join(pastaPublica, 'hdri'), { recursive: true });
    cpSync(join(PASTA_MODELOS3D, 'hdri', `${h}.hdr`), join(pastaPublica, 'hdri', `${h}.hdr`));
  }
  // modelos 3D baixados: só os usados, com a textura do pacote
  for (const usado of GLB_USADOS) {
    const [pacote, ...resto] = usado.split('/');
    const destino = join(pastaPublica, 'modelos3d', pacote);
    mkdirSync(dirname(join(destino, `${resto.join('/')}.glb`)), { recursive: true });
    cpSync(join(PASTA_MODELOS3D, pacote, `${resto.join('/')}.glb`), join(destino, `${resto.join('/')}.glb`));
    const texturas = join(PASTA_MODELOS3D, pacote, 'Textures');
    if (existsSync(texturas) && !existsSync(join(destino, 'Textures'))) cpSync(texturas, join(destino, 'Textures'), { recursive: true });
  }
  writeFileSync(join(trabalho, 'props.json'), JSON.stringify(props, null, 2));
  const dur = props.duracaoTotal;
  console.log(`      duração: ${dur.toFixed(1)} s`);
  const avisos = [];
  if (dur < 15) avisos.push(`vídeo curto (${dur.toFixed(1)} s): o combinado é de 15 a 45 s`);
  if (dur > 45) avisos.push(`vídeo longo (${dur.toFixed(1)} s): o combinado é de 15 a 45 s`);

  console.log('[2/3] Preparando a animação...');
  const serveUrl = await bundle({ entryPoint: join(ESTUDIO, 'src/index.ts'), publicDir: pastaPublica });
  const composition = await selectComposition({ serveUrl, id: 'Video', inputProps: props });

  // quadros: um no gancho (0,6 s) e um perto do fim de cada cena
  const momentos = [0.6, ...props.cenas.map((c) => c.inicio + c.duracao * FRACAO_QUADRO)];
  rmSync(pastaQuadros, { recursive: true, force: true });
  mkdirSync(pastaQuadros, { recursive: true });
  // "angle" liga o WebGL no Chrome sem tela (necessário para o palco 3D)
  const navegador = await openBrowser('chrome', { chromiumOptions: { gl: 'angle' } });
  try {
    console.log(`[3/3] ${soQuadros ? 'Quadros' : 'Quadros de conferência'} (${momentos.length})...`);
    for (const [i, t] of momentos.entries()) {
      const frame = Math.min(composition.durationInFrames - 1, Math.round(t * FPS));
      await renderStill({
        composition,
        serveUrl,
        inputProps: props,
        frame,
        output: join(pastaQuadros, `q${String(i + 1).padStart(2, '0')}.png`),
        puppeteerInstance: navegador,
        chromiumOptions: { gl: 'angle' },
      });
    }
    const colunas = Math.min(momentos.length, 5);
    const linhas = Math.ceil(momentos.length / colunas);
    spawnSync('ffmpeg', ['-y', '-v', 'error', '-framerate', '1', '-i', join(pastaQuadros, 'q%02d.png'), '-vf', `scale=270:480,tile=${colunas}x${linhas}:padding=8:color=white`, '-frames:v', '1', join(pastaQuadros, 'quadros.png')]);
    console.log(`      quadros: ${join(pastaQuadros, 'quadros.png')}`);

    if (!soQuadros) {
      console.log('      renderizando o vídeo...');
      mkdirSync(dirname(saidaMp4), { recursive: true });
      let ultimo = -1;
      const t0 = Date.now();
      await renderMedia({
        composition,
        serveUrl,
        inputProps: props,
        codec: 'h264',
        audioCodec: 'aac',
        pixelFormat: 'yuv420p',
        crf: 20,
        outputLocation: saidaMp4,
        puppeteerInstance: navegador,
        chromiumOptions: { gl: 'angle' },
        onProgress: ({ progress }) => {
          const p = Math.floor(progress * 10);
          if (p !== ultimo) {
            ultimo = p;
            process.stdout.write(`      ${p * 10}%\n`);
          }
        },
      });
      // volume no padrão das redes (-14 LUFS), sem mexer na imagem
      const bruto = saidaMp4.replace(/\.mp4$/, '.bruto.mp4');
      rmSync(bruto, { force: true });
      cpSync(saidaMp4, bruto);
      const norm = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', bruto, '-c:v', 'copy', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', saidaMp4], { encoding: 'utf8' });
      if (norm.status !== 0) {
        cpSync(bruto, saidaMp4);
        avisos.push(`não consegui ajustar o volume (${norm.stderr?.trim()}); o vídeo saiu com o volume original`);
      }
      rmSync(bruto, { force: true });
      const segs = ((Date.now() - t0) / 1000).toFixed(0);
      const info = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,width,height:format=duration', '-of', 'json', saidaMp4], { encoding: 'utf8' });
      const j = JSON.parse(info.stdout);
      const v = j.streams.find((s) => s.width);
      const a = j.streams.find((s) => !s.width);
      console.log(`\nPRONTO: ${saidaMp4}`);
      console.log(`  ${v.width}x${v.height} ${v.codec_name} + ${a?.codec_name ?? 'SEM ÁUDIO'} — ${parseFloat(j.format.duration).toFixed(1)} s — renderizado em ${segs} s`);
    } else {
      console.log('\nPRONTO (só quadros).');
    }
  } finally {
    await navegador.close({ silent: true });
  }
  for (const a of avisos) console.log(`AVISO: ${a}`);
}

principal().catch((e) => {
  if (e instanceof ErroRoteiro) console.error(`\nERRO NO video.json: ${e.message}`);
  else console.error(`\nERRO: ${e.stack ?? e}`);
  process.exit(1);
});
