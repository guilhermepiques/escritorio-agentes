#!/usr/bin/env node
// Memória das novelas: em que episódio estamos, o que já aconteceu e o que falta cumprir.
// Quem usa: o Gerson, no /turno-novela. Sem dependências.
//
// Tudo fica em novelas/ (fora do Git, porque conta o final da história):
//   novelas/atual.json              qual novela está em andamento
//   novelas/<slug>/memoria.json     a memória (só este script grava)
//   novelas/painel.json             resumo SEM spoiler que o escritório visual lê
//
//   ver                                     onde a novela parou e o que vem a seguir (ler no começo do turno)
//   historia [ep]                           o que já aconteceu, o que cada um sabe e as pistas (tem spoiler)
//   criar <ep> [AAAA-MM-DD]                 cria a pasta do episódio em crescimento/videos/
//   etapa <ep> <etapa> ["nota"]             muda a etapa (e o status: do roteiro.md)
//   adiar <ep> ["nota"]                     o dono deixou para depois: sai da vez, mas continua em aberto
//   titulo | plano | gancho <ep> "..."      título; plano (antes de escrever); suspense em que ele termina
//   resumo <ep> "..."                       o que aconteceu no episódio
//   sabe <personagem> "..."                 o que o personagem passou a saber
//   pista <ep> "..."                        pista plantada;   responder <id> <ep>  foi respondida
//   prometer <ep> "..."                     promessa ao público para o episódio;   cumprir <id> <ep>
//   sumiu <ep> <valor>                      valor que aparece no visor da caixa registradora
//   pronto <vozes|lugares|objetos|personagens> "..."   material que já existe
//   pendencia "..."                         coisa por fazer;   resolver <id>
//   checar <ep>                             lista de conferência (persuasão) em branco para a revisão
//   rodar <comando...>                      roda um comando com temporários e modelos no mesmo disco do projeto
//   nova <slug> "Nome"                      começa outra novela (a anterior fica guardada)
//
// Opção em qualquer comando: --raiz <pasta> (para testar sem mexer na memória real).

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
let RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const iRaiz = args.indexOf('--raiz');
if (iRaiz > -1 && args[0] !== 'rodar') { RAIZ = resolve(args[iRaiz + 1]); args.splice(iRaiz, 2); }

const NOVELAS = join(RAIZ, 'novelas');
const ATUAL = join(NOVELAS, 'atual.json');
const VIDEOS = join(RAIZ, 'crescimento', 'videos');

// As etapas, na ordem. `status` é o que vai no roteiro.md (o mesmo dos outros vídeos).
// `quem` é o id do funcionário (o nome dele fica só em escritorio/equipe.json) ou "dono".
const ETAPAS = {
  planejado: { rotulo: 'Planejado', status: 'rascunho', quem: 'roteirista-novela', proximo: 'escreve o roteiro' },
  roteiro: { rotulo: 'Roteiro', status: 'rascunho', quem: 'revisora-virais', proximo: 'revisa o roteiro' },
  'aprovar-roteiro': { rotulo: 'Roteiro revisado', status: 'revisado', quem: 'dono', proximo: 'aprova o roteiro' },
  vozes: { rotulo: 'Vozes', status: 'aprovado', quem: 'animador-novela', proximo: 'grava as vozes' },
  animacao: { rotulo: 'Animação', status: 'aprovado', quem: 'animador-novela', proximo: 'anima e gera o vídeo' },
  fechamento: { rotulo: 'Fechamento', status: 'aprovado', quem: 'animador-novela', proximo: 'termina capa, legenda e revisão final com a equipe' },
  'aprovar-video': { rotulo: 'Vídeo revisado', status: 'aprovado', quem: 'dono', proximo: 'aprova o vídeo' },
  pronto: { rotulo: 'Pronto', status: 'pronto', quem: 'dono', proximo: 'posta' },
  postado: { rotulo: 'Postado', status: 'postado', quem: '', proximo: '' },
};
const ORDEM = Object.keys(ETAPAS);

const sair = (msg) => { console.error(msg); process.exit(1); };
const lerJson = (arq) => JSON.parse(readFileSync(arq, 'utf8').replace(/^\uFEFF/, ''));
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function gravar(arq, texto) {
  mkdirSync(dirname(arq), { recursive: true });
  const tmp = `${arq}.${process.pid}.tmp`;
  writeFileSync(tmp, texto, 'utf8');
  try { renameSync(tmp, arq); } catch { writeFileSync(arq, texto, 'utf8'); }
}
const gravarJson = (arq, d) => gravar(arq, JSON.stringify(d, null, 2) + '\n');

const [cmd = 'ver', ...resto] = args;

// ---------- rodar: tudo que for temporário ou modelo fica no disco do projeto ----------
if (cmd === 'rodar') {
  if (!resto.length) sair('Uso: rodar <comando...>   (ex.: rodar python grava.py ep02)');
  const cache = join(RAIZ, 'novelas', '.cache');
  const temp = join(cache, 'temp');
  mkdirSync(temp, { recursive: true });
  const env = {
    ...process.env, TEMP: temp, TMP: temp, TMPDIR: temp, GRADIO_TEMP_DIR: temp,
    HF_HOME: join(cache, 'huggingface'), XDG_CACHE_HOME: cache, PYTHONIOENCODING: 'utf-8',
  };
  // no PC há dois Pythons, e só o padrão do lançador (py -3) tem o conferidor de falas
  if (resto[0] === 'python' && process.platform === 'win32') resto.splice(0, 1, 'py', '-3');
  const r = spawnSync(resto[0], resto.slice(1), { stdio: 'inherit', env, shell: false });
  if (r.error) sair(`Não consegui rodar "${resto[0]}": ${r.error.message}`);
  process.exit(r.status ?? 1);
}

const vazia = (slug, nome) => ({
  novela: { slug, nome, temporada: 1, total: 0 }, caminhos: {}, sumiu: {},
  episodios: {}, sabe: {}, pistas: [], promessas: [], pendencias: [],
  pronto: { personagens: [], vozes: [], lugares: [], objetos: [] },
});

if (cmd === 'nova') {
  const [slug, ...n] = resto;
  if (!/^[a-z0-9-]+$/.test(slug || '') || !n.length) sair('Uso: nova <slug> "Nome da novela"');
  const arq = join(NOVELAS, slug, 'memoria.json');
  if (existsSync(arq)) sair(`A novela "${slug}" já existe. Para voltar a ela, troque o "atual" em ${ATUAL}.`);
  gravarJson(arq, vazia(slug, n.join(' ')));
  gravarJson(ATUAL, { atual: slug });
  console.log(`Novela "${n.join(' ')}" criada em ${arq}.`);
  process.exit(0);
}

if (!existsSync(ATUAL)) sair('Nenhuma novela em andamento. Comece com: node ferramentas/novela.mjs nova <slug> "Nome"');
const slug = lerJson(ATUAL).atual;
const ARQ = join(NOVELAS, slug, 'memoria.json');
if (!existsSync(ARQ)) sair(`Não achei a memória da novela "${slug}" (${ARQ}).`);
const m = lerJson(ARQ);

const numero = (v) => {
  const n = Number(String(v ?? '').toLowerCase().replace(/^ep\.?0*/, ''));
  if (!Number.isInteger(n) || n < 1) sair(`Episódio inválido: "${v ?? ''}" (use 2 ou ep02).`);
  return n;
};
const ep = (v) => {
  const n = numero(v);
  if (!m.episodios[n]) m.episodios[n] = { titulo: '', etapa: 'planejado' };
  return [n, m.episodios[n]];
};
const eps = () => Object.entries(m.episodios).map(([n, e]) => [Number(n), e]).sort((a, b) => a[0] - b[0]);
const texto = (partes, uso) => { const t = partes.join(' ').trim(); if (!t) sair(`Uso: ${uso}`); return t; };
const proximoId = (lista, letra) => `${letra}${lista.reduce((x, i) => Math.max(x, Number(i.id.slice(1))), 0) + 1}`;
const achar = (lista, id) => lista.find((i) => i.id === String(id || '').toLowerCase()) || sair(`Não achei "${id}". Veja com: historia`);
const roteiroDe = (e) => (e.video ? join(VIDEOS, e.video, 'roteiro.md') : '');

// O dono marca "Postei" no escritório, que grava no roteiro.md: a memória acompanha.
let mudou = false;
for (const [, e] of eps()) {
  const r = roteiroDe(e);
  if (!r || !existsSync(r)) continue;
  const st = (readFileSync(r, 'utf8').match(/^status:\s*(\S+)/m) || [])[1];
  if (st === 'postado' && e.etapa !== 'postado') { e.etapa = 'postado'; e.desde = hoje(); mudou = true; }
  if (st === 'pronto' && e.etapa === 'postado') { e.etapa = 'pronto'; e.desde = hoje(); mudou = true; }
}

const valorAtual = () => { const v = Object.entries(m.sumiu).sort((a, b) => a[0] - b[0]).pop(); return v ? v[1] : 0; };
const reais = (v) => `R$ ${Number(v).toLocaleString('pt-BR')}`;
// O episódio da vez: o primeiro que ninguém terminou, tirando os que só esperam uma pendência adiada.
const daVez = () => eps().find(([, e]) => !e.adiado && ORDEM.indexOf(e.etapa) < ORDEM.indexOf('pronto'));

function salvar() {
  gravarJson(ARQ, m);
  const vez = daVez();
  gravarJson(join(NOVELAS, 'painel.json'), {
    nome: m.novela.nome, temporada: m.novela.temporada, sumiu: valorAtual(), daVez: vez ? vez[0] : 0,
    episodios: eps().map(([n, e]) => {
      const t = ETAPAS[e.etapa];
      return { n, titulo: e.titulo, etapa: e.etapa, rotulo: t.rotulo, passo: ORDEM.indexOf(e.etapa), passos: ORDEM.length - 1, quem: t.quem, proximo: t.proximo, nota: e.nota || '', video: e.video || '' };
    }),
    pendencias: m.pendencias.filter((p) => !p.feita).map((p) => p.texto),
  });
}

function marcarRoteiro(e) {
  const r = roteiroDe(e);
  if (!r || !existsSync(r)) return;
  let t = readFileSync(r, 'utf8');
  const st = ETAPAS[e.etapa].status;
  t = /^status:.*$/m.test(t) ? t.replace(/^status:.*$/m, `status: ${st}`) : t.replace(/^(#.*\r?\n)/, `$1\nstatus: ${st}\n`);
  t = /^etapa:.*$/m.test(t) ? t.replace(/^etapa:.*$/m, `etapa: ${e.etapa}`) : t.replace(/^status:.*$/m, (l) => `${l}\netapa: ${e.etapa}`);
  gravar(r, t);
}

const dizer = (n, e) => {
  const t = ETAPAS[e.etapa];
  return `ep. ${n}${e.titulo ? ` "${e.titulo}"` : ''}: ${t.rotulo}${t.proximo ? ` → ${t.quem === 'dono' ? 'o dono' : t.quem} ${t.proximo}` : ''}${e.nota ? ` (${e.nota})` : ''}`;
};

const comandos = {
  ver() {
    const lista = eps();
    const por = (f) => lista.filter(([, e]) => f(ORDEM.indexOf(e.etapa))).map(([n]) => n).join(', ') || 'nenhum';
    const iPronto = ORDEM.indexOf('pronto');
    console.log(`NOVELA: ${m.novela.nome} · temporada ${m.novela.temporada} · ${m.novela.total || lista.length} episódios`);
    console.log(`Postados: ${por((i) => i > iPronto)} | Prontos para postar: ${por((i) => i === iPronto)} | Sumiu até agora: ${reais(valorAtual())}`);
    const vez = daVez();
    if (vez) {
      const [n, e] = vez;
      console.log(`\nAGORA → ${dizer(n, e)}`);
      if (e.video) console.log(`   pasta: crescimento/videos/${e.video}/`);
      if (e.plano) console.log(`   plano: ${e.plano}`);
      const ant = m.episodios[n - 1];
      if (ant && ant.gancho) console.log(`   responder nos primeiros 10 s: ${ant.gancho}`);
      for (const p of m.promessas.filter((x) => !x.cumprida && x.ep <= n)) console.log(`   PROMESSA A CUMPRIR (${p.id}): ${p.texto}`);
    } else console.log('\nAGORA → nenhum episódio em produção.');
    const adiados = lista.filter(([, e]) => e.adiado && ORDEM.indexOf(e.etapa) < iPronto);
    if (adiados.length) { console.log('\nEM ABERTO (adiado pelo dono):'); for (const [n, e] of adiados) console.log(` - ${dizer(n, e)}`); }
    const pend = m.pendencias.filter((p) => !p.feita);
    if (pend.length) { console.log('\nPENDÊNCIAS:'); for (const p of pend) console.log(` - ${p.id}: ${p.texto}`); }
    console.log('\nArquivos:');
    for (const [k, v] of Object.entries(m.caminhos)) console.log(` - ${k}: ${v}`);
  },
  historia([v]) {
    const ate = v ? numero(v) : Infinity;
    console.log(`TEM SPOILER. ${m.novela.nome}, temporada ${m.novela.temporada}\n\nO QUE JÁ ACONTECEU`);
    for (const [n, e] of eps()) if (e.resumo && n <= ate) console.log(` ep. ${n}: ${e.resumo}`);
    console.log('\nO QUE CADA UM SABE');
    for (const [q, l] of Object.entries(m.sabe)) console.log(` ${q}: ${l.join(' | ')}`);
    console.log('\nPISTAS');
    for (const p of m.pistas) console.log(` ${p.id} (ep. ${p.ep}): ${p.texto}${p.respondida ? ` — respondida no ep. ${p.respondida}` : ' — ABERTA'}`);
    console.log('\nPROMESSAS');
    for (const p of m.promessas) console.log(` ${p.id} (para o ep. ${p.ep}): ${p.texto}${p.cumprida ? ` — cumprida no ep. ${p.cumprida}` : ' — ABERTA'}`);
    console.log('\nJÁ EXISTE NO ESTÚDIO');
    for (const [k, l] of Object.entries(m.pronto)) console.log(` ${k}: ${l.join('; ') || '—'}`);
    const prox = eps().filter(([, e]) => e.plano && ORDEM.indexOf(e.etapa) <= ORDEM.indexOf('roteiro'));
    if (prox.length) { console.log('\nPLANO DOS PRÓXIMOS'); for (const [n, e] of prox) console.log(` ep. ${n} "${e.titulo}": ${e.plano}`); }
  },
  criar([v, data = hoje()]) {
    const [n, e] = ep(v);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) sair('Data no formato AAAA-MM-DD.');
    if (e.video) { console.log(`O ep. ${n} já tem pasta: crescimento/videos/${e.video}/`); return; }
    const id = `${data}-novela-${slug}-ep${String(n).padStart(2, '0')}`;
    const arq = join(VIDEOS, id, 'roteiro.md');
    if (!existsSync(arq)) {
      gravar(arq, `# ${m.novela.nome} — Parte ${n}${e.titulo ? `: ${e.titulo}` : ''}\n\nstatus: ${ETAPAS[e.etapa].status}\netapa: ${e.etapa}\nid: ${id}\nformato: Novela\nnovela: ${slug}\nepisodio: ${n}\nredes: tiktok\n`);
    }
    e.video = id;
    salvar();
    console.log(`Pasta do ep. ${n}: crescimento/videos/${id}/`);
  },
  etapa([v, nova, ...nota]) {
    if (!ETAPAS[nova]) sair(`Etapa "${nova ?? ''}" não existe. Use: ${ORDEM.join(' | ')}`);
    const [n, e] = ep(v);
    e.etapa = nova; e.desde = hoje(); e.nota = nota.join(' ').trim(); delete e.adiado;
    marcarRoteiro(e);
    salvar();
    console.log(dizer(n, e));
  },
  adiar([v, ...nota]) {
    const [n, e] = ep(v);
    e.adiado = true; if (nota.length) e.nota = nota.join(' ');
    salvar();
    console.log(`Adiado: ${dizer(n, e)}`);
  },
  resumo([v, ...t]) { const [n, e] = ep(v); e.resumo = texto(t, 'resumo <ep> "..."'); salvar(); console.log(`Resumo do ep. ${n} anotado.`); },
  gancho([v, ...t]) { const [n, e] = ep(v); e.gancho = texto(t, 'gancho <ep> "o suspense em que ele termina"'); salvar(); console.log(`Final do ep. ${n} anotado: o próximo responde em até 10 s.`); },
  plano([v, ...t]) { const [n, e] = ep(v); e.plano = texto(t, 'plano <ep> "..."'); salvar(); console.log(`Plano do ep. ${n} anotado.`); },
  titulo([v, ...t]) { const [n, e] = ep(v); e.titulo = texto(t, 'titulo <ep> "..."'); salvar(); console.log(`Título do ep. ${n}: ${e.titulo}`); },
  sabe([quem, ...t]) { const x = texto(t, 'sabe <personagem> "..."'); (m.sabe[quem] ??= []).push(x); salvar(); console.log(`${quem} agora sabe: ${x}`); },
  pista([v, ...t]) { const p = { id: proximoId(m.pistas, 'p'), ep: numero(v), texto: texto(t, 'pista <ep> "..."') }; m.pistas.push(p); salvar(); console.log(`Pista ${p.id} plantada no ep. ${p.ep}.`); },
  responder([id, v]) { const p = achar(m.pistas, id); p.respondida = numero(v); salvar(); console.log(`Pista ${p.id} respondida no ep. ${p.respondida}.`); },
  prometer([v, ...t]) { const p = { id: proximoId(m.promessas, 'k'), ep: numero(v), texto: texto(t, 'prometer <ep> "..."') }; m.promessas.push(p); salvar(); console.log(`Promessa ${p.id} para o ep. ${p.ep}.`); },
  cumprir([id, v]) { const p = achar(m.promessas, id); p.cumprida = numero(v); salvar(); console.log(`Promessa ${p.id} cumprida no ep. ${p.cumprida}.`); },
  sumiu([v, valor]) {
    const n = numero(v), x = Number(String(valor ?? '').replace(/[^\d]/g, ''));
    if (!x) sair('Uso: sumiu <ep> <valor>   (ex.: sumiu 2 3480)');
    if (Object.entries(m.sumiu).some(([k, a]) => Number(k) < n && a > x)) sair(`O valor só cresce: já está em ${reais(valorAtual())}.`);
    m.sumiu[n] = x; salvar(); console.log(`Visor no fim do ep. ${n}: ${reais(x)}`);
  },
  pronto([tipo, ...t]) {
    if (!m.pronto[tipo]) sair(`Use: pronto <${Object.keys(m.pronto).join('|')}> "..."`);
    m.pronto[tipo].push(texto(t, 'pronto <tipo> "..."')); salvar(); console.log(`Anotado em ${tipo}.`);
  },
  pendencia(t) { const p = { id: proximoId(m.pendencias, 'd'), texto: texto(t, 'pendencia "..."') }; m.pendencias.push(p); salvar(); console.log(`Pendência ${p.id} anotada.`); },
  resolver([id]) { const p = achar(m.pendencias, id); p.feita = hoje(); salvar(); console.log(`Resolvida: ${p.texto}`); },
  checar([v]) {
    const [n] = ep(v), ant = m.episodios[n - 1];
    const abertas = m.promessas.filter((p) => !p.cumprida && p.ep <= n);
    console.log(`## Persuasão do ep. ${n} (cada linha: ok ou o que falta)
1. Gancho: quem nunca viu entende o segredo com a 1ª imagem e a 1ª fala →
2. Suspense anterior respondido até 10 s${ant && ant.gancho ? ` ("${ant.gancho}")` : ''} →
3. Uma pergunta aberta no fim, cortada antes da resposta →
4. Pista escondida nova, que dá motivo para rever →
5. Pedido para seguir curto e ligado à história →
6. Legenda fala da pista sem entregar →
7. Capa mostra a situação engraçada, não o crime →
8. Nada prometido que o próximo não entregue →${abertas.map((p) => `\n   promessa ${p.id}: ${p.texto} →`).join('')}`);
  },
  painel() { salvar(); console.log('Painel do escritório atualizado.'); },
};

if (!Object.hasOwn(comandos, cmd)) sair(`Comando "${cmd}" não existe. Use: ${[...Object.keys(comandos), 'rodar', 'nova'].join(' | ')}`);
if (mudou) salvar();
comandos[cmd](resto);
