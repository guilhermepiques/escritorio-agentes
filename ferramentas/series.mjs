#!/usr/bin/env node
// Contador das séries numeradas (Quiz do Miolo, O Miolo Explica, Como Funciona).
// Quem usa: o Gerson, no /turno-series. Os dados ficam em crescimento/series.json (fora do Git).
//
//   node ferramentas/series.mjs ver                              próximo número e promessas de cada série
//   node ferramentas/series.mjs usar <serie> <id-do-video>       dá o próximo número ao vídeo (mostra a promessa que ele precisa cumprir)
//   node ferramentas/series.mjs soltar <serie> <id-do-video>     devolve o número (só o último dado), se o dono desistiu do vídeo
//   node ferramentas/series.mjs prometer <serie> <numero> "..."  anota o que o vídeo prometeu para o episódio <numero>
//
// <serie>: quiz | explica | como-funciona

import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ARQ = join(RAIZ, 'crescimento', 'series.json');
const NOMES = { quiz: 'Quiz do Miolo', explica: 'O Miolo Explica', 'como-funciona': 'Como Funciona' };

const vazio = () => Object.fromEntries(Object.keys(NOMES).map((s) => [s, { proximo: 1, episodios: {}, promessas: {} }]));
const ler = () => (existsSync(ARQ) ? JSON.parse(readFileSync(ARQ, 'utf8')) : vazio());
const gravar = (d) => {
  mkdirSync(dirname(ARQ), { recursive: true });
  writeFileSync(ARQ, JSON.stringify(d, null, 2) + '\n', 'utf8');
};
const sair = (msg) => {
  console.error(msg);
  process.exit(1);
};

const [cmd, serie, ...resto] = process.argv.slice(2);
const dados = ler();
const conferirSerie = () => {
  if (!NOMES[serie]) sair(`Série "${serie}" não existe. Use: ${Object.keys(NOMES).join(', ')}`);
  dados[serie] ??= { proximo: 1, episodios: {}, promessas: {} };
  return dados[serie];
};

if (!cmd || cmd === 'ver') {
  for (const [s, nome] of Object.entries(NOMES)) {
    const d = dados[s] ?? { proximo: 1, episodios: {}, promessas: {} };
    const prom = d.promessas[d.proximo];
    console.log(`${nome} (${s}): próximo #${d.proximo}${prom ? ` — PROMETIDO: ${prom}` : ''}`);
    const outras = Object.entries(d.promessas).filter(([n]) => Number(n) > d.proximo);
    for (const [n, p] of outras) console.log(`   #${n} prometido: ${p}`);
  }
} else if (cmd === 'usar') {
  const d = conferirSerie();
  const id = resto[0];
  if (!id) sair('Uso: usar <serie> <id-do-video>');
  const ja = Object.entries(d.episodios).find(([, v]) => v === id);
  if (ja) {
    console.log(`${NOMES[serie]} #${ja[0]} já é o vídeo ${id}.`);
  } else {
    const n = d.proximo;
    d.episodios[n] = id;
    d.proximo = n + 1;
    gravar(dados);
    console.log(`${NOMES[serie]} #${n} → ${id}`);
    if (d.promessas[n]) console.log(`PROMESSA A CUMPRIR (responder nos primeiros segundos): ${d.promessas[n]}`);
  }
} else if (cmd === 'soltar') {
  const d = conferirSerie();
  const id = resto[0];
  const ultimo = d.proximo - 1;
  if (!id || d.episodios[ultimo] !== id) sair(`Só dá para soltar o último número dado (#${ultimo} = ${d.episodios[ultimo] ?? 'nenhum'}).`);
  delete d.episodios[ultimo];
  d.proximo = ultimo;
  gravar(dados);
  console.log(`${NOMES[serie]} #${ultimo} solto: o próximo vídeo da série fica com ele.`);
} else if (cmd === 'prometer') {
  const d = conferirSerie();
  const [n, ...texto] = resto;
  if (!Number.isInteger(Number(n)) || !texto.length) sair('Uso: prometer <serie> <numero> "o que foi prometido"');
  d.promessas[n] = texto.join(' ');
  gravar(dados);
  console.log(`${NOMES[serie]} #${n} prometido: ${d.promessas[n]}`);
} else {
  sair('Comandos: ver | usar <serie> <id> | soltar <serie> <id> | prometer <serie> <numero> "texto"');
}
