// Estúdio de vídeo — transforma um video.json em video.mp4 (1080x1920, H.264 + AAC).
//
//   npm run render  -- <pasta-do-video | arquivo.json>   → gera o mp4
//   npm run quadros -- <pasta-do-video | arquivo.json>   → só as imagens paradas (rápido)
//
// Opções: --saida <arquivo.mp4>   --sem-cache (gera as vozes de novo)
//         --previa (em vez do vídeo final, uma prévia leve de 360x640 para ver o movimento)
//         --sem-conferencia (pula a conferência de texto e a folha de movimento)
//         --voz-final / --voz-provisoria: os quadros usam uma voz provisória grátis (edge-tts) no lugar do
//         Gemini, para não gastar a cota de 10 pedidos por dia enquanto a narração ainda muda. O render (e a
//         prévia, que pode ir para o dono) usa o Gemini. Se a fala exata já está no cache do Gemini, usa a de verdade.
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
const previa = args.includes('--previa');
const semConferencia = args.includes('--sem-conferencia');
const vozProvisoria = args.includes('--voz-provisoria') || (soQuadros && !args.includes('--voz-final'));
let usouVozProvisoria = false;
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
const saidaPrevia = saidaMp4.replace(/\.mp4$/i, '') + '-previa.mp4';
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
    const chaveReal = sha(JSON.stringify(['gemini', voz.id, voz.estilo, textos, process.env.ESTUDIO_TESTE_SEM_GEMINI ?? '']));
    const temReal = !semCache && existsSync(join(pastaCache, `gemini-${chaveReal}`, 'resultado.json'));
    // voz provisória: mesma fala, lida pelo edge-tts e cortada do mesmo jeito (os tempos ficam parecidos)
    const provisoria = vozProvisoria && !temReal;
    const chave = provisoria ? sha(JSON.stringify(['provisoria', voz.id, voz.estilo, textos])) : chaveReal;
    const pasta = join(pastaCache, `gemini-${chave}`);
    const arq = join(pasta, 'resultado.json');
    if (provisoria) {
      usouVozProvisoria = true;
      console.log(`      voz provisória (edge-tts, grátis) no lugar do Gemini ${voz.id}: o Gemini só entra no render final`);
    } else if (temReal) console.log(`      voz do Gemini (${voz.id}): já estava pronta (cache, sem gastar cota)`);
    if (semCache || !existsSync(arq)) {
      mkdirSync(pasta, { recursive: true });
      const pedido = join(pasta, 'pedido.json');
      writeFileSync(pedido, JSON.stringify({ voz: voz.id, estilo: voz.estilo, textos }), 'utf8');
      if (!provisoria) console.log(`      voz do Gemini (${voz.id}): ${textos.length} cenas num pedido só (gasta 1 dos 10 pedidos do dia)...`);
      const env = provisoria ? { ...process.env, ESTUDIO_TESTE_SEM_GEMINI: '1' } : process.env;
      const r = spawnSync('python', [join(ESTUDIO, 'scripts/voz_gemini.py'), '--entrada', pedido, '--saida', pasta], { encoding: 'utf8', env });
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
function resolverCamera2D(cam, ctx, onde, fimPadrao, poseInicial) {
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
    let [a, b] = fazer(cam.forca ?? 1);
    // cenário contínuo: o movimento pronto parte de onde a câmera está (mesmo zoom/pan relativo)
    if (poseInicial) [a, b] = movRelativo(a, b, poseInicial);
    pontos.push({ ...a, em: de }, { ...b, em: arred(ate) });
  } else if (poseInicial && pontos.length) {
    // pontos próprios: a câmera sai de onde parou e chega ao primeiro ponto (em até 0,6 s, se ele era no começo)
    const primeiro = pontos.reduce((m, k) => (k.em < m.em ? k : m));
    if (!primeiro.corte && primeiro.em < 0.05) {
      const seguinte = Math.min(...pontos.filter((k) => k !== primeiro).map((k) => k.em), Infinity);
      primeiro.em = arred(Math.min(0.6, seguinte / 2));
      primeiro.suave ??= 'suave';
    }
  }
  if (poseInicial && pontos.length) pontos.unshift({ em: 0, ...poseInicial });
  if (!pontos.length) falhar(`${onde}: a camera2d precisa de "pontos" ou de um "mov"`);
  const r = { pontos: pontos.sort((a, b) => a.em - b.em) };
  if (cam.tremor) {
    const um = (tr, k) => ({ forca: tr.forca, de: tempo(tr.de ?? 0, `${onde}, camera2d.tremor${k}.de`), ate: tempo(tr.ate ?? 0, `${onde}, camera2d.tremor${k}.ate`) });
    r.tremor = Array.isArray(cam.tremor) ? cam.tremor.map((tr, k) => um(tr, `[${k}]`)) : um(cam.tremor, '');
  }
  if (cam.deriva !== undefined) r.deriva = cam.deriva;
  if (cam.pecas !== undefined) r.pecas = !!cam.pecas;
  // som da câmera: true (padrão), false (mudo) ou { movimento, corte, tremor } com o nome do som ou false
  if (cam.som !== undefined) {
    if (typeof cam.som === 'boolean') r.som = cam.som;
    else if (ehObjeto(cam.som)) {
      for (const [k, v] of Object.entries(cam.som)) {
        if (!['movimento', 'corte', 'tremor', 'volume'].includes(k)) falhar(`${onde}: camera2d.som.${k} não existe (movimento, corte, tremor, volume)`);
        if (k === 'volume' ? typeof v !== 'number' : v !== false && !SONS.includes(v)) falhar(`${onde}: camera2d.som.${k} = ${JSON.stringify(v)}: use ${k === 'volume' ? 'um número (1 = normal)' : `false ou um som (${SONS.join(', ')})`}`);
      }
      r.som = cam.som;
    } else falhar(`${onde}: camera2d.som é true, false ou { "movimento", "corte", "tremor", "volume" }`);
  }
  return [r, precisa];
}

/** Onde a câmera para no fim (último valor de cada campo; sem respiro nem tremor). */
function poseFinal2D(cam) {
  return {
    x: arred(campoCamera(cam.pontos, 'x', Infinity, 0.5)),
    y: arred(campoCamera(cam.pontos, 'y', Infinity, 0.5)),
    zoom: arred(campoCamera(cam.pontos, 'zoom', Infinity, 1)),
    giro: arred(campoCamera(cam.pontos, 'giro', Infinity, 0)),
  };
}

/** Movimento pronto a partir de uma pose: o zoom multiplica, o pan e o giro somam, sem passar da borda do cenário. */
function movRelativo(a, b, p) {
  const zoom = (z) => Math.min(4, Math.max(0.7, z));
  const za = p.zoom;
  const zb = zoom(p.zoom * ((b.zoom ?? 1) / (a.zoom ?? 1)));
  // com zoom z, o centro pode ir de -0,3 + 0,5/z a 1,3 - 0,5/z (o cenário passa 30% da tela de cada lado)
  const dentro = (v, z) => Math.min(1.3 - 0.5 / z, Math.max(-0.3 + 0.5 / z, v));
  const pa = { x: dentro(p.x, za), y: dentro(p.y, za), zoom: za, giro: p.giro };
  const pb = {
    x: dentro(p.x + ((b.x ?? 0.5) - (a.x ?? 0.5)), zb),
    y: dentro(p.y + ((b.y ?? 0.5) - (a.y ?? 0.5)), zb),
    zoom: zb,
    giro: p.giro + ((b.giro ?? 0) - (a.giro ?? 0)),
    ...(b.suave ? { suave: b.suave } : {}),
  };
  for (const q of [pa, pb]) for (const k of ['x', 'y', 'zoom', 'giro']) q[k] = arred(q[k]);
  return [pa, pb];
}

// ---------- som que acompanha a câmera 2D ----------

/** Sons de cada momento da câmera (o "som" da camera2d troca ou desliga cada um). */
const SOM_CAMERA = { movimento: 'whoosh', corte: 'batida', tremor: 'batida' };
/** Quanto a curva concentra o movimento: velocidade da parte rápida ÷ velocidade média. */
const PICO_CURVA = { rapido: 4.3, mola: 3.5, suave: 1.75, acelera: 2.4, linear: 1 };
/** Onde fica a parte rápida do trecho (0 = começo, 1 = fim). */
const ONDE_PICO = { rapido: 0, mola: 0, linear: 0, suave: 0.5, acelera: 1 };

/** Valor de um campo da câmera no instante t (linear entre os pontos; basta para medir o tamanho do movimento). */
function campoCamera(pontos, campo, t, padrao) {
  const com = pontos.filter((k) => k[campo] !== undefined);
  if (!com.length) return padrao;
  if (t <= com[0].em) return com[0][campo];
  for (let i = 0; i < com.length - 1; i++) {
    const a = com[i];
    const b = com[i + 1];
    if (t < b.em) return b.corte ? a[campo] : a[campo] + (b[campo] - a[campo]) * ((t - a.em) / Math.max(0.001, b.em - a.em));
  }
  return com[com.length - 1][campo];
}

/**
 * Lê a câmera 2D da cena e devolve os efeitos sonoros que acompanham o movimento:
 * whoosh no movimento rápido (empurrão, mergulho, recuo, pan ligeiro), batida no corte seco e no tremor.
 * Não repete um som que o roteiro já pôs no mesmo lugar (até 0,4 s de distância).
 */
function sonsDaCamera(cam, efeitosDaCena) {
  if (cam.som === false) return [];
  const escolha = { ...SOM_CAMERA, ...(ehObjeto(cam.som) ? cam.som : {}) };
  const vol = ehObjeto(cam.som) && typeof cam.som.volume === 'number' ? cam.som.volume : 1;
  const pose = (t) => ({ x: campoCamera(cam.pontos, 'x', t, 0.5), y: campoCamera(cam.pontos, 'y', t, 0.5), zoom: campoCamera(cam.pontos, 'zoom', t, 1), giro: campoCamera(cam.pontos, 'giro', t, 0) });
  // tamanho do movimento: 1 ≈ zoom de 25%, um quarto da tela de pan ou 8° de giro
  const tamanho = (p, q) => {
    const z = (p.zoom + q.zoom) / 2;
    return Math.max(Math.abs(Math.log(q.zoom / p.zoom)) / 0.25, (Math.abs(q.x - p.x) * z) / 0.25, (Math.abs(q.y - p.y) * z * 1.78) / 0.25, Math.abs(q.giro - p.giro) / 8);
  };
  const achados = [];
  const pts = cam.pontos;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dt = b.em - a.em;
    const antes = pose(a.em);
    const depois = pose(b.em + 0.0005);
    const tam = tamanho(antes, depois);
    if (tam < 0.1) continue;
    if (b.corte || dt < 0.05) {
      if (escolha.corte) achados.push({ som: escolha.corte, em: b.em, volume: 0.8, motivo: 'corte seco' });
      continue;
    }
    const curva = PICO_CURVA[b.suave ?? 'suave'] !== undefined ? b.suave ?? 'suave' : 'suave';
    const velocidade = (tam * PICO_CURVA[curva]) / dt;
    if (tam < 0.5 || velocidade < 1) continue;
    // o whoosh (0,45 s) chega ao máximo no meio: começa um pouco antes da parte rápida
    const pico = a.em + dt * ONDE_PICO[curva];
    if (escolha.movimento) achados.push({ som: escolha.movimento, em: Math.max(0, Math.min(pico - 0.15, b.em - 0.3)), volume: Math.min(1, 0.55 + 0.15 * velocidade), motivo: 'movimento rápido' });
  }
  const tremores = Array.isArray(cam.tremor) ? cam.tremor : cam.tremor ? [cam.tremor] : [];
  for (const tr of tremores) if (escolha.tremor) achados.push({ som: escolha.tremor, em: tr.de, volume: Math.min(1, 0.6 + 0.4 * (tr.forca ?? 1)), motivo: 'tremor' });
  const sons = [];
  for (const s of achados.sort((p, q) => p.em - q.em)) {
    if (efeitosDaCena.some((e) => e.som === s.som && Math.abs(e.em - s.em) < 0.4)) continue;
    const mesmo = sons.find((o) => o.som === s.som && Math.abs(o.em - s.em) < 0.3);
    if (mesmo) {
      mesmo.volume = Math.max(mesmo.volume, s.volume);
      continue;
    }
    sons.push({ ...s, em: arred(s.em), volume: arred(s.volume * vol) });
  }
  return sons;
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

// ---------- mascote Miolo (src/Miolo.tsx) ----------

const EXPRESSOES_MIOLO = ['normal', 'falando', 'pensando', 'nervoso', 'surpreso', 'acertou', 'errou', 'provocando', 'piscando'];
const POSES_MIOLO = ['parado', 'acenando', 'apontando', 'queixo', 'comemorando', 'cintura'];

/** "mascote" do vídeo: liga o Miolo. true = lugar padrão; ou { x, y, tamanho, espelhar, automatico }. */
function montarMascote(m) {
  if (m === undefined || m === false) return undefined;
  const padrao = { x: 0.24, y: 0.76, tamanho: 340 };
  if (m === true) return padrao;
  if (!ehObjeto(m)) falhar('"mascote" do vídeo é true (lugar padrão) ou { "x", "y", "tamanho", "espelhar", "automatico" }');
  for (const [k, v] of Object.entries(m)) {
    if (!['x', 'y', 'tamanho', 'espelhar', 'automatico'].includes(k)) falhar(`mascote.${k} não existe (x, y, tamanho, espelhar, automatico)`);
    if (['espelhar', 'automatico'].includes(k) ? typeof v !== 'boolean' : typeof v !== 'number') falhar(`mascote.${k} = ${JSON.stringify(v)} não vale`);
  }
  return { ...padrao, ...m };
}

/** "mascote" de uma cena: { expressao, pose, trocas: [{ em, expressao, pose }] } ou false (some nesta cena). */
function resolverMascote(m, ctx, onde) {
  if (m === false) return { esconder: true };
  if (!ehObjeto(m)) falhar(`${onde}: "mascote" é false (some na cena) ou { "expressao", "pose", "trocas" }`);
  const conferir = (x, o) => {
    if (x.expressao !== undefined && !EXPRESSOES_MIOLO.includes(x.expressao)) falhar(`${o}: expressão "${x.expressao}" não existe (${EXPRESSOES_MIOLO.join(', ')})`);
    if (x.pose !== undefined && !POSES_MIOLO.includes(x.pose)) falhar(`${o}: pose "${x.pose}" não existe (${POSES_MIOLO.join(', ')})`);
  };
  for (const k of Object.keys(m)) if (!['expressao', 'pose', 'trocas', 'automatico'].includes(k)) falhar(`${onde}: mascote.${k} não existe (expressao, pose, trocas, automatico)`);
  if (m.automatico !== undefined && m.automatico !== false) falhar(`${onde}: mascote.automatico só vale false (desliga as reações automáticas nesta cena)`);
  conferir(m, `${onde}, mascote`);
  if (m.trocas !== undefined && !Array.isArray(m.trocas)) falhar(`${onde}: mascote.trocas é uma lista de { "em", "expressao", "pose" }`);
  const trocas = (m.trocas ?? [])
    .map((tr, j) => {
      const o = `${onde}, mascote.trocas[${j}]`;
      if (!ehObjeto(tr)) falhar(`${o}: cada troca é { "em", "expressao", "pose" }`);
      for (const k of Object.keys(tr)) if (!['em', 'expressao', 'pose'].includes(k)) falhar(`${o}: "${k}" não existe (em, expressao, pose)`);
      conferir(tr, o);
      return { ...tr, em: arred(resolverTempo(tr.em ?? 0, ctx, `${o}, em`)) };
    })
    .sort((a, b) => a.em - b.em);
  return { ...(m.expressao ? { expressao: m.expressao } : {}), ...(m.pose ? { pose: m.pose } : {}), ...(trocas.length ? { trocas } : {}), ...(m.automatico === false ? { automatico: false } : {}) };
}

// ---------- Miolo automático: reações e olhar onde o roteiro não disse nada ----------
// Regras curtas e conservadoras (o roteiro sempre manda; "automatico": false desliga):
//  - gesto e reação não atravessam a cena: numa cena sem expressão/pose própria, aceno e comemoração
//    viram "parado" e acertou/piscando/surpreso/errou viram "normal" (sem isso ele leria a próxima pergunta acenando);
//  - cronômetro correndo → ele pensa (pensando + queixo), se já não estiver pensando ou nervoso;
//  - revelação da pergunta numa cena sem expressão própria → comemora (acertou) e volta ao normal 1,6 s depois;
//  - nunca duas trocas a menos de 0,5 s, nunca por cima de uma troca do roteiro.
//  - olhar: lendo a pergunta (a última frase da fala da cena) e no cronômetro ele olha para ela; no fim da
//    pergunta e no resto da fala (como o "segue o Miolo"), olha para quem assiste; em silêncio longo, olha a tela.

const MIOLO_PENSANDO = ['pensando', 'nervoso'];
const MIOLO_REAGINDO = ['acertou', 'surpreso', 'errou', 'piscando'];
const MIOLO_GESTOS = ['acenando', 'comemorando'];

/** Expressão e pose do Miolo no segundo t do vídeo (a mesma regra do src/Miolo.tsx) e quando foi a última troca. */
function estadoMiolo(cenas, t) {
  let e = { expressao: 'normal', pose: 'parado', desde: -99 };
  for (const c of cenas) {
    if (c.inicio > t) break;
    const m = c.mascote;
    if (!m || m.esconder) continue;
    const nova = { expressao: m.expressao ?? e.expressao, pose: m.pose ?? e.pose };
    if (nova.expressao !== e.expressao || nova.pose !== e.pose) e = { ...nova, desde: c.inicio };
    for (const tr of m.trocas ?? []) {
      const em = c.inicio + tr.em;
      if (em > t) break;
      const ex = tr.expressao ?? e.expressao;
      const po = tr.pose ?? e.pose;
      if (ex !== e.expressao || po !== e.pose) e = { expressao: ex, pose: po, desde: em };
    }
  }
  return e;
}

function porTrocaMiolo(c, troca) {
  c.mascote = c.mascote ?? {};
  c.mascote.trocas = [...(c.mascote.trocas ?? []), troca].sort((a, b) => a.em - b.em);
}

/** Põe as reações automáticas nas cenas (em c.mascote.trocas, com auto: true). Devolve o que fez, para o log. */
function reacoesAutomaticas(cenas) {
  const feito = { acalma: [], pensa: [], comemora: [] };
  cenas.forEach((c, i) => {
    const m = c.mascote;
    if (m?.esconder || m?.automatico === false) return;
    const explicitas = (m?.trocas ?? []).map((tr) => tr.em);
    const livre = (a, b) => !explicitas.some((em) => em >= a && em <= b);
    // não colar numa troca anterior: empurra para 0,5 s depois dela
    const semColar = (em) => {
      const e = estadoMiolo(cenas, c.inicio + em - 0.001);
      return { e, em: Math.max(em, e.desde + 0.5 - c.inicio) };
    };
    // gesto e reação da cena anterior não continuam numa cena que não disse o que ele faz
    if (i > 0 && livre(0, 0.5)) {
      const ant = estadoMiolo(cenas, c.inicio - 0.001);
      const ex = m?.expressao === undefined && MIOLO_REAGINDO.includes(ant.expressao) ? 'normal' : undefined;
      const po = m?.pose === undefined && MIOLO_GESTOS.includes(ant.pose) ? 'parado' : undefined;
      if (ex || po) {
        porTrocaMiolo(c, { em: 0, ...(ex ? { expressao: ex } : {}), ...(po ? { pose: po } : {}), auto: true, leve: true });
        feito.acalma.push(i + 1);
      }
    }
    for (const p of c.pecas) {
      if (p.tipo !== 'cronometro') continue;
      const a0 = p.comecaEm ?? p.entraEm ?? 0;
      const b = a0 + (p.segundos ?? 3);
      if (!livre(a0 - 0.4, b)) continue;
      const { e, em } = semColar(a0);
      if (MIOLO_PENSANDO.includes(e.expressao) || em > b - 1) continue;
      porTrocaMiolo(c, { em: arred(em), expressao: 'pensando', pose: 'queixo', auto: true });
      feito.pensa.push(i + 1);
    }
    if (m?.expressao !== undefined) return; // cena de revelação com reação escolhida pelo roteiro
    for (const p of c.pecas) {
      if (p.tipo !== 'pergunta' || p.revelarEm === undefined) continue;
      const r0 = p.revelarEm;
      if (!livre(r0 - 0.4, r0 + 1.6)) continue;
      const { e, em } = semColar(r0);
      if (MIOLO_REAGINDO.includes(e.expressao) || em > r0 + 0.4) continue;
      porTrocaMiolo(c, { em: arred(em), expressao: 'acertou', pose: 'comemorando', auto: true });
      const volta = em + 1.6;
      if (volta < c.duracao - 0.4 && livre(volta, c.duracao)) porTrocaMiolo(c, { em: arred(volta), expressao: 'normal', pose: 'parado', auto: true, leve: true });
      feito.comemora.push(i + 1);
    }
  });
  return feito;
}

/** Quantas palavras tem a última frase de uma fala (numa cena de pergunta, é a pergunta). */
function palavrasDaUltimaFrase(texto) {
  const frases = String(texto ?? '').split(/(?<=[.!?…])\s+/).filter((f) => f.trim());
  return (frases[frases.length - 1] ?? '').split(/\s+/).map(normal).filter(Boolean).length;
}

/** Trechos (s, no vídeo todo) em que o Miolo olha para o conteúdo em vez de para quem assiste. */
function trechosOlhar(cenas, textos) {
  const trechos = [];
  const falas = [];
  for (const c of cenas) {
    const n = c.narracao;
    if (n) for (const w of n.palavras) falas.push([c.inicio + n.em + w.inicio, c.inicio + n.em + w.fim]);
  }
  falas.sort((a, b) => a[0] - b[0]);
  cenas.forEach((c, i) => {
    if (c.mascote?.automatico === false) return;
    // cena de pergunta (ainda sem resposta): lê a pergunta olhando para ela; no finzinho, olha para quem assiste
    if (!c.pecas.some((p) => p.tipo === 'pergunta' && p.revelarEm === undefined)) return;
    const n = c.narracao;
    if (n?.palavras.length) {
      const k = Math.min(n.palavras.length, palavrasDaUltimaFrase(textos[i]) || n.palavras.length);
      const a = c.inicio + n.em + n.palavras[n.palavras.length - k].inicio + 0.1;
      const b = c.inicio + n.em + n.palavras[n.palavras.length - 1].fim - 0.7;
      if (b - a >= 0.9) trechos.push([a, b]);
    }
    for (const p of c.pecas) {
      if (p.tipo !== 'cronometro') continue;
      const a = c.inicio + (p.comecaEm ?? p.entraEm ?? 0);
      trechos.push([a + 0.1, a + (p.segundos ?? 3)]);
    }
  });
  // silêncio longo (fora das pausas normais entre cenas): olha a tela
  for (let k = 1; k < falas.length; k++) {
    const a = falas[k - 1][1];
    const b = falas[k][0];
    if (b - a >= 1.4) trechos.push([a + 0.35, b - 0.2]);
  }
  trechos.sort((x, y) => x[0] - y[0]);
  const juntos = [];
  for (const [a, b] of trechos) {
    const ult = juntos[juntos.length - 1];
    if (ult && a <= ult[1] + 0.3) ult[1] = Math.max(ult[1], b);
    else juntos.push([a, b]);
  }
  return juntos.map(([a, b]) => [arred(a), arred(b)]);
}

// ---------- séries numeradas (molde aprovado pelo dono em 10/12/2026; src/Serie.tsx) ----------

const SERIES = {
  quiz: { titulo: 'QUIZ DO MIOLO', atalho: 'miolo-quiz', miolo: true, placar: true, jeito: 'apresentando um quiz' },
  explica: { titulo: 'O MIOLO EXPLICA', atalho: 'miolo-explica', miolo: true, placar: false, jeito: 'contando uma curiosidade' },
  'como-funciona': { titulo: 'COMO FUNCIONA', miolo: false, placar: false },
};
/** Voz do Miolo (escolha do dono em 10/12/2026): sempre a Sadachbia. */
const vozMiolo = (jeito) => ({
  motor: 'gemini',
  nome: 'Sadachbia',
  estilo: `personagem de desenho animado, um cerebrozinho empolgado e brincalhão ${jeito}; ritmo natural, volume normal de conversa, nada sussurrado`,
});
const TOPO_SERIE = 140; // px abaixo da faixa segura de cima: a linha do selo (src/Serie.tsx)
/** x (px) logo à direita do Miolo: onde começa a legenda dele. */
const ladoMiolo = (m) => Math.round(m.x * 1080 + m.tamanho * 0.5 + 10);

/** "serie": { "nome": "quiz" | "explica" | "como-funciona", "numero": 12 }. */
function montarSerie(s) {
  if (s === undefined) return undefined;
  if (!ehObjeto(s)) falhar(`"serie" é { "nome": "${Object.keys(SERIES).join('" | "')}", "numero": 12 }`);
  for (const k of Object.keys(s)) if (!['nome', 'numero'].includes(k)) falhar(`serie.${k} não existe (nome, numero)`);
  const def = SERIES[s.nome];
  if (!def) falhar(`serie.nome "${s.nome}" não existe (${Object.keys(SERIES).join(', ')})`);
  if (!Number.isInteger(s.numero) || s.numero < 1) falhar('serie.numero é o número do episódio (1, 2, 3...), do contador da série');
  return { nome: s.nome, titulo: def.titulo, numero: s.numero, placar: def.placar };
}

/** Copia a versão 3D (Fluent Emoji, MIT) de um emoji para a pasta pública. Devolve o caminho, ou undefined se não há 3D. */
function copiarEmoji3d(e, pastaPublica) {
  const cod = [...e].map((ch) => ch.codePointAt(0).toString(16).padStart(4, '0'));
  const tentativas = [cod.join('-'), cod.filter((c) => c !== 'fe0f').join('-'), [...cod, 'fe0f'].join('-')];
  const achado = tentativas.find((n) => existsSync(join(PASTA_EMOJI3D, `${n}.webp`)));
  if (!achado) return undefined;
  mkdirSync(join(pastaPublica, 'emoji3d'), { recursive: true });
  cpSync(join(PASTA_EMOJI3D, `${achado}.webp`), join(pastaPublica, 'emoji3d', `${achado}.webp`));
  return `emoji3d/${achado}.webp`;
}

function montar(video, pastaPublica, pastaCache) {
  if (!Array.isArray(video.cenas) || !video.cenas.length) falhar('O video.json precisa de "cenas" (lista com pelo menos uma cena).');
  const serie = montarSerie(video.serie);
  const defSerie = serie ? SERIES[serie.nome] : undefined;
  // série do Miolo: visual fixo da série (o "atalho" vem do molde), voz do Miolo e o Miolo ligado
  const baseEstilo = defSerie?.atalho ? { atalho: defSerie.atalho } : undefined;
  if (baseEstilo) {
    if (video.estilo?.atalho !== undefined) falhar(`"serie" ${serie.nome}: o visual é fixo do molde. Tire o "atalho" do estilo.`);
    video.cenas.forEach((c, i) => {
      if (c.estilo?.atalho !== undefined) falhar(`cena ${i + 1}: na série ${serie.nome} o visual é fixo do molde. Tire o "atalho" do estilo.`);
    });
  }
  if (defSerie?.miolo) {
    video = { ...video, voz: video.voz ?? vozMiolo(defSerie.jeito), mascote: video.mascote ?? true };
  }
  const estiloVideo = montarEstilo([baseEstilo, video.estilo], 'estilo do vídeo');
  const legenda = mesclar(
    mesclar({ modo: 'karaoke', palavrasPorVez: 3, posicao: 'baixo', tamanho: 72, caixa: false, maiusculas: false }, defSerie?.miolo ? { posicao: 'baixo', tamanho: 58 } : {}),
    video.legenda ?? {},
  );
  if (!['karaoke', 'palavra', 'frase', 'editorial', 'desligada'].includes(legenda.modo)) falhar(`legenda: modo "${legenda.modo}" não existe (karaoke, palavra, frase, editorial, desligada)`);
  // editorial: texto menor, no terço de cima (como nas referências), se o roteiro não disse outra coisa
  if (legenda.modo === 'editorial') {
    if (video.legenda?.tamanho === undefined) legenda.tamanho = 50;
    if (video.legenda?.posicao === undefined) legenda.posicao = 'cima';
  }
  if (legenda.fonte && !FONTES.includes(legenda.fonte)) falhar(`legenda: fonte "${legenda.fonte}" não existe`);
  const volumes = mesclar({ narracao: 1, efeitos: 0.5 }, video.volumes ?? {});
  const mascote = montarMascote(video.mascote);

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
  let anterior; // { pedidoCenario, cena }: para o cenário contínuo

  video.cenas.forEach((c, i) => {
    const onde = `cena ${i + 1}`;
    const entrada = c.entrada ?? 'corte';
    if (!ENTRADAS.includes(entrada) && !TRANSICOES.includes(entrada))
      falhar(`${onde}: entrada "${entrada}" não existe. Opções: ${[...ENTRADAS, ...TRANSICOES].join(', ')}`);
    // transição oficial: a cena começa 0,4 s antes do fim da anterior (entra por cima)
    if (i > 0 && TRANSICOES.includes(entrada)) inicio -= SOBREPOSICAO;
    const estilo = c.estilo ? montarEstilo([baseEstilo, video.estilo, c.estilo], `${onde}, estilo`) : estiloVideo;
    const pecasBrutas = c.pecas ?? [];
    if (!Array.isArray(pecasBrutas)) falhar(`${onde}: "pecas" precisa ser uma lista`);
    pecasBrutas.forEach((p, j) => {
      if (!PECAS.includes(p?.tipo)) falhar(`${onde}, peça ${j + 1}: tipo "${p?.tipo}" não existe. Opções: ${PECAS.join(', ')}`);
      const nc = p.noCenario;
      if (nc !== undefined && nc !== true && nc !== false) {
        if (!ehObjeto(nc)) falhar(`${onde}, peça ${j + 1}: "noCenario" é true ou { "sombra", "luz", "perspectiva", "chao" }`);
        for (const [k, v] of Object.entries(nc)) {
          if (!['sombra', 'luz', 'perspectiva', 'chao'].includes(k)) falhar(`${onde}, peça ${j + 1}: noCenario.${k} não existe (sombra, luz, perspectiva, chao)`);
          if (k === 'luz' ? typeof v !== 'boolean' : k === 'chao' ? typeof v !== 'number' : typeof v !== 'boolean' && typeof v !== 'number') falhar(`${onde}, peça ${j + 1}: noCenario.${k} = ${JSON.stringify(v)} não vale`);
        }
      }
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
    // molde do quiz: o cronômetro sai da pilha e fica ao lado do Miolo (a pergunta e as alternativas ganham o meio da tela)
    if (defSerie?.miolo && mascote) {
      const x = (ladoMiolo(mascote) + (1080 - 150)) / 2 / 1080;
      for (const p of pecas) {
        if (p.tipo !== 'cronometro' || p.ponto !== undefined || p.ancora !== undefined) continue;
        p.ponto = [arred(x), 0.655];
        if (!p.forma || p.forma === 'barra') p.forma = 'circulo'; // barra não cabe ao lado do Miolo
        p.tamanho ??= 150;
      }
    }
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
    // cenário contínuo: mesmo cenário da cena anterior → a câmera segue de onde parou (só as peças trocam)
    if (c.continuarCamera !== undefined && typeof c.continuarCamera !== 'boolean') falhar(`${onde}: "continuarCamera" é true ou false`);
    const pedidoCenario = cenario ? JSON.stringify(cenPedido) : undefined;
    const ant = anterior;
    const continua = !!(cenario && ant && ant.pedidoCenario === pedidoCenario && c.continuarCamera !== false && (ant.cena.camera2d || c.camera2d !== undefined));
    const poseInicial = continua ? (ant.cena.camera2d ? poseFinal2D(ant.cena.camera2d) : { x: 0.5, y: 0.5, zoom: 1, giro: 0 }) : undefined;

    let camera2d;
    if (c.camera2d !== undefined) {
      if (c.palco3d !== undefined) falhar(`${onde}: "camera2d" não vale em cena com palco3d (lá a câmera é a "camera" do palco)`);
      const fimPadrao = ctx.fimNarracao ?? c.duracao ?? 3;
      const [cm, ate] = resolverCamera2D(c.camera2d, ctx, onde, fimPadrao, poseInicial);
      camera2d = cm;
      precisa = Math.max(precisa, ate);
    } else if (continua) {
      // sem câmera própria: fica onde a anterior parou (com o mesmo respiro)
      camera2d = { pontos: [{ em: 0, ...poseInicial }], ...(ant.cena.camera2d?.deriva !== undefined ? { deriva: ant.cena.camera2d.deriva } : {}) };
    }
    if (continua) {
      // o respiro conta do começo da cadeia: sem salto na troca de cena
      if (ant.cena.camera2d && ant.cena.camera2d.derivaDesde === undefined) ant.cena.camera2d.derivaDesde = arred(ant.cena.inicio);
      camera2d.derivaDesde = arred(inicio);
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
    // som de abertura da série: o mesmo "plim" em 0 s, junto com a primeira fala ("plim": false desliga)
    if (i === 0 && serie && video.plim !== false) efeitos.push({ som: 'ding', em: 0, volume: 0.8 });

    // placar da série ("2/5"): vale desta cena em diante; false esconde
    let placar;
    if (c.placar !== undefined) {
      if (!serie?.placar) falhar(`${onde}: "placar" só existe na série quiz`);
      if (c.placar !== false && (typeof c.placar !== 'string' || !c.placar.trim() || c.placar.length > 6)) falhar(`${onde}: "placar" é um texto curto, como "2/5", ou false`);
      placar = c.placar;
    }
    // som que acompanha a câmera 2D (whoosh, batida); "somCamera": false no vídeo ou "som": false na camera2d desliga
    if (camera2d) {
      if (video.somCamera !== false) {
        const auto = sonsDaCamera(camera2d, efeitos);
        for (const s of auto) efeitos.push({ som: s.som, em: s.em, volume: s.volume });
        if (auto.length) console.log(`      ${onde}: som da câmera → ${auto.map((s) => `${s.som} aos ${s.em.toFixed(1).replace('.', ',')} s (${s.motivo})`).join(', ')}`);
      }
      delete camera2d.som;
    }

    // motion blur: "camera" (padrão: só nos movimentos rápidos da câmera 2D), "tudo" (também nas transições que andam) ou false
    const desfoque = c.desfoque !== undefined ? c.desfoque : video.desfoque !== undefined ? video.desfoque : 'camera';
    if (![true, false, 'camera', 'tudo'].includes(desfoque)) falhar(`${onde}: "desfoque" é "camera" (padrão), "tudo" ou false`);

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

    // mascote: o que o Miolo faz nesta cena
    let mascoteCena;
    if (c.mascote !== undefined) {
      if (!mascote) falhar(`${onde}: "mascote" na cena só vale com "mascote" ligado no vídeo`);
      mascoteCena = resolverMascote(c.mascote, ctx, onde);
    }

    cenas.push({ inicio: arred(inicio), duracao: arred(duracao), entrada, estilo, pecas, narracao, efeitos, palco3d, ...(mascoteCena ? { mascote: mascoteCena } : {}), ...(placar !== undefined ? { placar } : {}), ...(cenario ? { cenario } : {}), ...(camera2d ? { camera2d } : {}), ...(legendaCena !== undefined ? { legenda: legendaCena } : {}), ...(desfoque !== 'camera' ? { desfoque: desfoque === true ? 'tudo' : desfoque } : {}) });
    anterior = { pedidoCenario, cena: cenas[cenas.length - 1] };
    inicio += duracao;
  });

  // Miolo automático (reações e olhar), a não ser que o vídeo diga "mascote": { "automatico": false }
  if (mascote && mascote.automatico !== false) {
    const feito = reacoesAutomaticas(cenas);
    mascote.olhar = trechosOlhar(cenas, textos);
    const partes = [];
    if (feito.acalma.length) partes.push(`para de acenar/comemorar na cena seguinte (cenas ${feito.acalma.join(', ')})`);
    if (feito.pensa.length) partes.push(`pensa no cronômetro (cenas ${feito.pensa.join(', ')})`);
    if (feito.comemora.length) partes.push(`comemora a resposta (cenas ${feito.comemora.join(', ')})`);
    if (mascote.olhar.length) partes.push(`olha para a pergunta em ${mascote.olhar.length} trecho(s)`);
    if (partes.length) console.log(`      Miolo automático: ${partes.join('; ')}`);
  }
  if (mascote) delete mascote.automatico;

  // emojis 3D (Fluent Emoji, MIT): copia só os usados nas cenas com estilo emoji "3d"
  const emoji3d = {};
  const usa3d = cenas.some((c) => c.estilo.emoji === '3d');
  if (usa3d) {
    mkdirSync(join(pastaPublica, 'emoji3d'), { recursive: true });
    const textos3d = JSON.stringify(cenas.filter((c) => c.estilo.emoji === '3d').map((c) => [c.pecas, c.estilo.fundo]));
    for (const [e] of textos3d.matchAll(/\p{RGI_Emoji}/gv)) {
      if (emoji3d[e]) continue;
      const arq = copiarEmoji3d(e, pastaPublica);
      if (arq) emoji3d[e] = arq; // sem versão 3D: o vídeo usa o emoji plano
    }
  }

  // capa da série: { "gancho": "linha 1|linha 2", "simbolo": "🇧🇷", "expressao", "pose" } → capa.jpg no molde
  let capa;
  if (video.capa !== undefined && video.capa !== false) {
    if (!defSerie?.miolo) falhar('"capa" só existe nas séries do Miolo (serie quiz ou explica)');
    if (!ehObjeto(video.capa)) falhar('"capa" é { "gancho": "linha 1|linha 2", "simbolo", "expressao", "pose" }');
    for (const k of Object.keys(video.capa)) if (!['gancho', 'simbolo', 'expressao', 'pose'].includes(k)) falhar(`capa.${k} não existe (gancho, simbolo, expressao, pose)`);
    const simbolo = video.capa.simbolo;
    if (simbolo !== undefined && !(typeof simbolo === 'string' && /^\p{RGI_Emoji}$/v.test(simbolo.trim())))
      falhar('capa.simbolo é UM emoji do tema (ex.: "🇧🇷", "🌅", "🪐"), sem texto junto');
    const linhas = (Array.isArray(video.capa.gancho) ? video.capa.gancho : String(video.capa.gancho ?? '').split('|')).map((l) => String(l).trim()).filter(Boolean);
    if (!linhas.length || linhas.length > 2) falhar('capa.gancho: 1 ou 2 linhas curtas, separadas por "|" (ex.: "Capitais que|todo mundo erra")');
    if (linhas.some((l) => l.length > 22)) falhar('capa.gancho: cada linha com até 22 letras, para caber grande na capa');
    // com símbolo, ele aponta para o símbolo
    const padrao = serie.nome === 'quiz' ? { expressao: 'provocando', pose: simbolo ? 'apontando' : 'cintura' } : { expressao: 'surpreso', pose: 'apontando' };
    const expressao = video.capa.expressao ?? padrao.expressao;
    const pose = video.capa.pose ?? padrao.pose;
    if (!EXPRESSOES_MIOLO.includes(expressao)) falhar(`capa.expressao "${expressao}" não existe (${EXPRESSOES_MIOLO.join(', ')})`);
    if (!POSES_MIOLO.includes(pose)) falhar(`capa.pose "${pose}" não existe (${POSES_MIOLO.join(', ')})`);
    const simbolo3d = simbolo ? copiarEmoji3d(simbolo.trim(), pastaPublica) : undefined;
    capa = { serie, estilo: estiloVideo, gancho: linhas, expressao, pose, ...(simbolo ? { simbolo: simbolo.trim() } : {}), ...(simbolo3d ? { simbolo3d } : {}) };
  }

  // espaço que o molde reserva: a linha do selo no topo e, com o Miolo, tudo do alto da cabeça dele para baixo
  const molde = {
    topo: serie ? TOPO_SERIE : 0,
    base: mascote ? Math.round(1920 - (mascote.y * 1920 - mascote.tamanho * (207 / 280)) + 30) : 0,
    // série do Miolo: a legenda de baixo fica ao lado dele, como a fala dele
    ...(defSerie?.miolo && mascote && legenda.posicao === 'baixo' ? { legenda: { esquerda: ladoMiolo(mascote) } } : {}),
  };
  return {
    legenda,
    volumes,
    cenas,
    textos,
    emoji3d,
    duracaoTotal: arred(inicio),
    ...(mascote ? { mascote } : {}),
    ...(serie ? { serie } : {}),
    ...(molde.topo || molde.base ? { molde } : {}),
    ...(capa ? { capa } : {}),
  };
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
  if (dur < 15) avisos.push(`vídeo curto (${dur.toFixed(1)} s): o combinado é de 30 a 50 s (quiz até 55)`);
  if (dur > 55) avisos.push(`vídeo longo (${dur.toFixed(1)} s): o combinado é de 30 a 50 s (quiz até 55), nunca mais de 60`);
  if (usouVozProvisoria) {
    if (!soQuadros && !previa && ehVideoJson) falhar('--voz-provisoria não vale no render final de um video.json: o vídeo de postar sai com a voz de verdade (rode sem essa opção)');
    avisos.push(soQuadros || previa
      ? 'voz provisória nos quadros/prévia: com a voz final os tempos mudam um pouco; o render final confere o texto de novo sozinho'
      : 'VÍDEO COM VOZ PROVISÓRIA: só para teste, não é para postar');
  }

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

    // capa das séries do Miolo, no molde
    if (props.capa) {
      const saidaCapa = ehVideoJson && !saidaPedida ? join(dirname(arquivoJson), 'capa.jpg') : saidaMp4.replace(/\.mp4$/i, '') + '-capa.jpg';
      const compCapa = await selectComposition({ serveUrl, id: 'Capa', inputProps: props.capa });
      await renderStill({ composition: compCapa, serveUrl, inputProps: props.capa, frame: 0, output: saidaCapa, imageFormat: 'jpeg', jpegQuality: 92, puppeteerInstance: navegador, chromiumOptions: { gl: 'angle' } });
      console.log(`      capa: ${saidaCapa}`);
    } else if (props.serie && SERIES[props.serie.nome].miolo) avisos.push('sem capa: ponha "capa": { "gancho": "linha 1|linha 2" } no video.json');

    if (!semConferencia) {
      const r = await conferir(props, composition, serveUrl, navegador);
      if (r.problemas) avisos.push(`a conferência de texto achou ${r.problemas} problema(s) de texto (lista acima e em ${r.arquivo})`);
    }

    if (!soQuadros) {
      console.log(previa ? '      renderizando a prévia (360x640)...' : '      renderizando o vídeo...');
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
        outputLocation: previa ? saidaPrevia : saidaMp4,
        ...(previa ? { scale: 1 / 3, crf: 28, audioBitrate: '96k' } : {}),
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
      if (previa) {
        console.log(`\nPRÉVIA PRONTA: ${saidaPrevia}  (${((Date.now() - t0) / 1000).toFixed(0)} s; o vídeo final não foi feito)`);
        return finalizar(avisos);
      }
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
  finalizar(avisos);
}

function finalizar(avisos) {
  for (const a of avisos) console.log(`AVISO: ${a}`);
}

// ---------- conferência de texto e folha de movimento ----------

// momentos de cada cena (fração da duração): 5 por cena, do começo ao fim
const MOMENTOS_CONFERENCIA = [0.1, 0.3, 0.5, 0.7, 0.92];
const virgula = (n, c = 1) => n.toFixed(c).replace('.', ',');

/**
 * Tira 5 quadros pequenos de cada cena com a Conferencia ligada (src/Conferencia.tsx): ela mede
 * todo texto das peças e da legenda e diz se dois se encostam ou se algum entra na interface do
 * TikTok/Reels. Os quadros, marcados, viram a folha de movimento (folha-1.png, folha-2.png...).
 */
async function conferir(props, composition, serveUrl, navegador) {
  const pasta = join(pastaQuadros, 'folha');
  mkdirSync(pasta, { recursive: true });
  const tarefas = [];
  props.cenas.forEach((c, i) => {
    // fora das transições: no começo a cena ainda está entrando; no fim, a seguinte já entra por cima
    const seguinte = props.cenas[i + 1];
    const ini = i > 0 && c.entrada !== 'corte' && c.entrada !== 'continua' ? Math.min(0.45, c.duracao * 0.2) : 0;
    const fim = c.duracao - (seguinte && TRANSICOES.includes(seguinte.entrada) ? Math.min(0.45, c.duracao * 0.2) : 0);
    MOMENTOS_CONFERENCIA.forEach((f, k) => {
      const tCena = ini + (fim - ini) * f;
      tarefas.push({ i, k, tCena, frame: Math.min(composition.durationInFrames - 1, Math.round((c.inicio + tCena) * FPS)) });
    });
  });
  console.log(`      conferência de texto e folha de movimento (${tarefas.length} momentos)...`);
  const t0 = Date.now();
  const resultados = [];
  let proxima = 0;
  const trabalhar = async () => {
    while (proxima < tarefas.length) {
      const tarefa = tarefas[proxima++];
      let achou;
      // o Remotion manda para a página as props da composição (não as inputProps): troca nas duas
      const comConferir = { ...props, conferir: { cena: tarefa.i, t: tarefa.tCena, rotulo: `cena ${tarefa.i + 1} · ${virgula(tarefa.tCena)} s` } };
      await renderStill({
        composition: { ...composition, props: comConferir },
        serveUrl,
        inputProps: comConferir,
        frame: tarefa.frame,
        scale: 0.25,
        imageFormat: 'jpeg',
        jpegQuality: 85,
        output: join(pasta, `c${String(tarefa.i + 1).padStart(2, '0')}-${tarefa.k + 1}.jpg`),
        puppeteerInstance: navegador,
        chromiumOptions: { gl: 'angle' },
        onBrowserLog: (log) => {
          if (log.text.startsWith('CONFERENCIA ')) achou = JSON.parse(log.text.slice(12));
        },
      });
      // com problema: mede de novo 0,1 s depois para saber se o texto está parado ou só passando
      let depois;
      if (achou?.problemas?.length) {
        const temp = join(pasta, `_mais-${tarefa.i}-${tarefa.k}.jpg`);
        await renderStill({
          composition: { ...composition, props: comConferir },
          serveUrl,
          inputProps: comConferir,
          frame: Math.min(composition.durationInFrames - 1, tarefa.frame + 3),
          scale: 0.1,
          imageFormat: 'jpeg',
          output: temp,
          puppeteerInstance: navegador,
          chromiumOptions: { gl: 'angle' },
          onBrowserLog: (log) => {
            if (log.text.startsWith('CONFERENCIA ')) depois = JSON.parse(log.text.slice(12));
          },
        });
        rmSync(temp, { force: true });
      }
      resultados.push({ ...tarefa, medida: achou, depois });
    }
  };
  await Promise.all(Array.from({ length: 3 }, trabalhar));

  // junta o mesmo problema em vários momentos da cena
  const grupos = new Map();
  let semMedida = 0;
  for (const r of resultados.sort((a, b) => a.frame - b.frame)) {
    if (!r.medida) {
      semMedida++;
      continue;
    }
    const chaveDe = (p) => [p.tipo === 'encosta' ? 'sobrepoe' : p.tipo, p.a, p.b ?? p.lado].join('|');
    for (const p of r.medida.problemas) {
      const chave = `${r.i}|${chaveDe(p)}`;
      const g = grupos.get(chave) ?? { cena: r.i, p, momentos: [], passando: 0 };
      // passando: 0,1 s depois o problema sumiu ou o texto andou mais de 6 px
      const mesmo = r.depois?.problemas?.find((q) => chaveDe(q) === chaveDe(p));
      const andou = !mesmo || Math.max(...['x0', 'y0', 'x1', 'y1'].map((k) => Math.abs(mesmo.caixa[k] - p.caixa[k]))) > 6;
      if (andou) g.passando++;
      // fica o pior caso: sobreposto vale mais que encostado; mais px na interface vale mais que menos
      const peso = (x) => (({ sobrepoe: 1e6, fora: 1e5, encosta: 1e4 })[x.tipo] ?? 0) + (x.px ?? 0) - (x.distancia ?? 0);
      if (peso(p) > peso(g.p)) g.p = p;
      g.momentos.push(r.tCena);
      grupos.set(chave, g);
    }
  }
  // "de passagem": em todos os momentos em que apareceu, o texto estava andando (entrando, saindo, voando)
  const dePassagem = (g) => g.passando === g.momentos.length;
  const descrever = ({ cena, p, momentos }) => {
    const quando = `aos ${momentos.map((t) => virgula(t)).join(' / ')} s da cena`;
    const c = `cena ${cena + 1}`;
    if (p.tipo === 'sobrepoe') return `${c}: SOBREPOSTOS — ${p.a} × ${p.b}: "${p.textoA}" × "${p.textoB}" (${quando})`;
    if (p.tipo === 'encosta') return `${c}: SE ENCOSTAM (${p.distancia} px) — ${p.a} × ${p.b}: "${p.textoA}" × "${p.textoB}" (${quando})`;
    if (p.tipo === 'fora') return `${c}: SAI DA TELA pela ${p.lado} (${p.px} px) — ${p.a}: "${p.textoA}" (${quando})`;
    if (p.lado === 'margem esquerda') return `${c}: COLADO NA BORDA ESQUERDA (${p.px} px dentro da margem) — ${p.a}: "${p.textoA}" (${quando})`;
    return `${c}: NA INTERFACE do TikTok/Reels, faixa ${p.lado} (${p.px} px) — ${p.a}: "${p.textoA}" (${quando})`;
  };
  const linhas = [...grupos.values()].filter((g) => !dePassagem(g)).map(descrever);
  const linhasPassagem = [...grupos.values()].filter(dePassagem).map(descrever);
  if (semMedida) linhas.push(`(${semMedida} momento(s) sem medida: a conferência não respondeu nesses quadros)`);
  const arquivo = join(pastaQuadros, 'conferencia.txt');
  const relatorio = [
    linhas.length ? linhas.join('\n') : 'Nenhum texto encostando em outro nem na interface.',
    ...(linhasPassagem.length ? ['', 'De passagem (o texto estava andando: entrando, saindo ou voando; veja na folha se incomoda):', ...linhasPassagem] : []),
  ];
  writeFileSync(arquivo, relatorio.join('\n') + '\n', 'utf8');
  writeFileSync(join(pastaQuadros, 'conferencia.json'), JSON.stringify(resultados.map(({ i, tCena, frame, medida }) => ({ cena: i + 1, tCena: arred(tCena), frame, problemas: medida?.problemas ?? null, textos: medida?.textos ?? null })), null, 1));

  // folha de movimento: uma linha por cena (5 momentos), até 4 cenas por folha
  for (const f of readdirSync(pastaQuadros)) if (/^folha-\d+\.png$/.test(f)) rmSync(join(pastaQuadros, f));
  const porFolha = 4;
  const folhas = [];
  for (let ini = 0; ini < props.cenas.length; ini += porFolha) {
    const lista = join(pasta, `lista-${folhas.length + 1}.txt`);
    const cenas = props.cenas.slice(ini, ini + porFolha);
    const arqs = cenas.flatMap((_, d) => MOMENTOS_CONFERENCIA.map((__, k) => join(pasta, `c${String(ini + d + 1).padStart(2, '0')}-${k + 1}.jpg`)));
    writeFileSync(lista, arqs.map((a) => `file '${a.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'), 'utf8');
    const saida = join(pastaQuadros, `folha-${folhas.length + 1}.png`);
    spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lista, '-vf', `tile=${MOMENTOS_CONFERENCIA.length}x${cenas.length}:padding=6:color=white`, '-frames:v', '1', saida]);
    folhas.push(saida);
  }
  console.log(`      folha de movimento: ${folhas.join(', ')} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  console.log(linhas.length ? `\n  CONFERÊNCIA DE TEXTO — ${linhas.length} problema(s):\n${linhas.map((l) => `   - ${l}`).join('\n')}\n` : '      conferência de texto: nenhum texto encostando em outro nem na interface.');
  if (linhasPassagem.length) console.log(`      (mais ${linhasPassagem.length} de passagem, com o texto andando: ver ${arquivo})`);
  return { problemas: linhas.length, arquivo };
}

principal().catch((e) => {
  if (e instanceof ErroRoteiro) console.error(`\nERRO NO video.json: ${e.message}`);
  else console.error(`\nERRO: ${e.stack ?? e}`);
  process.exit(1);
});
