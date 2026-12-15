// Estúdio — render dos CORTES (sala de cortes). Lê o corte.json gerado por
// `python ferramentas/cortes/cortes.py montar <pasta>` e grava video.mp4 na mesma pasta.
//
//   node estudio/scripts/render-corte.mjs <pasta-do-video>            → quadros + video.mp4
//   node estudio/scripts/render-corte.mjs <pasta-do-video> --quadros  → só a folha de quadros (rápido)
//
// Saídas: <pasta>/quadros/quadros.png (o meio de cada tomada; tempos em quadros.txt), <pasta>/capa.jpg (capa com o gancho)
// e <pasta>/video.mp4 (1080x1920, H.264 + AAC, -14 LUFS).

import { bundle } from '@remotion/bundler';
import { openBrowser, renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ESTUDIO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FPS = 30;
const args = process.argv.slice(2);
const soQuadros = args.includes('--quadros');
const pastaArg = args.find((a) => !a.startsWith('--'));
if (!pastaArg) {
  console.error('Uso: node estudio/scripts/render-corte.mjs <pasta-do-video> [--quadros]');
  process.exit(1);
}
const pasta = resolve(process.env.INIT_CWD ?? process.cwd(), pastaArg);
const arqCorte = join(pasta, 'corte.json');
if (!existsSync(arqCorte)) {
  console.error(`Não achei ${arqCorte}. Rode antes: python ferramentas/cortes/cortes.py montar <pasta>`);
  process.exit(1);
}

async function principal() {
  const props = JSON.parse(readFileSync(arqCorte, 'utf8'));
  if (!existsSync(join(pasta, props.fonte))) throw new Error(`falta o trecho ${props.fonte} na pasta`);
  if (!props.segmentos?.length) throw new Error('corte.json sem segmentos');

  const publico = join(ESTUDIO, '.trabalho', `corte-${basename(pasta)}`);
  rmSync(publico, { recursive: true, force: true });
  mkdirSync(publico, { recursive: true });
  cpSync(join(pasta, props.fonte), join(publico, props.fonte));

  console.log(`[1/2] Preparando (${props.duracao.toFixed(1)} s, ${props.segmentos.length} tomadas)...`);
  const serveUrl = await bundle({ entryPoint: join(ESTUDIO, 'src/corte/index.ts'), publicDir: publico });
  const composition = await selectComposition({ serveUrl, id: 'Corte', inputProps: props });

  // um quadro no meio de cada tomada (e mais um a cada 5 s nas longas), além do gancho em 1 s:
  // 6 momentos espalhados escondiam tomada mirando boneco da estante (turno de 01/12)
  const momentos = [1];
  for (const s of props.segmentos) {
    const d = s.ate - s.de;
    const n = Math.max(1, Math.round(d / 5));
    for (let k = 0; k < n; k++) {
      const t = s.de + (d * (k + 0.5)) / n;
      if (t - momentos[momentos.length - 1] >= 1) momentos.push(t);
    }
  }
  momentos.splice(48);
  const pastaQuadros = join(pasta, 'quadros');
  rmSync(pastaQuadros, { recursive: true, force: true });
  mkdirSync(pastaQuadros, { recursive: true });
  const navegador = await openBrowser('chrome');
  try {
    for (const [i, t] of momentos.entries()) {
      await renderStill({
        composition,
        serveUrl,
        inputProps: props,
        frame: Math.min(composition.durationInFrames - 1, Math.round(t * FPS)),
        output: join(pastaQuadros, `q${String(i + 1).padStart(2, '0')}.png`),
        puppeteerInstance: navegador,
      });
    }
    const colunas = Math.min(8, momentos.length);
    const linhas = Math.ceil(momentos.length / colunas);
    spawnSync('ffmpeg', ['-y', '-v', 'error', '-framerate', '1', '-i', join(pastaQuadros, 'q%02d.png'), '-vf', `scale=216:384,tile=${colunas}x${linhas}:padding=6:color=white`, '-frames:v', '1', join(pastaQuadros, 'quadros.png')]);
    // a folha não tem texto: o tempo de cada quadro (da esquerda para a direita, linha a linha) vai aqui
    writeFileSync(join(pastaQuadros, 'quadros.txt'), momentos.map((t, i) => `${i + 1}: ${t.toFixed(1)} s`).join('\n') + '\n');
    console.log(`      quadros: ${join(pastaQuadros, 'quadros.png')} (${momentos.length}, tempos em quadros.txt)`);

    // capa: o melhor quadro (rosto grande e no meio) com o gancho fixo e sem legenda
    const emCapa = props.capa?.em ?? 1;
    // o Remotion usa composition.props (resolvidas no selectComposition), então o modoCapa vai nelas também
    await renderStill({
      composition: { ...composition, props: { ...composition.props, modoCapa: true } },
      serveUrl,
      inputProps: { ...props, modoCapa: true },
      frame: Math.min(composition.durationInFrames - 1, Math.round(emCapa * FPS)),
      output: join(pasta, 'capa.jpg'),
      imageFormat: 'jpeg',
      jpegQuality: 90,
      puppeteerInstance: navegador,
    });
    console.log(`      capa: ${join(pasta, 'capa.jpg')} (momento ${emCapa.toFixed(1)} s)`);

    // opções de capa (o cortador escolhe as melhores fora da fala; o Edu olha e troca se outra for melhor)
    const opcoes = (props.capa?.opcoes ?? []).slice(0, 8);
    if (opcoes.length) {
      const pastaCapas = join(pastaQuadros, 'capas');
      mkdirSync(pastaCapas, { recursive: true });
      for (const [i, t] of opcoes.entries()) {
        await renderStill({
          composition: { ...composition, props: { ...composition.props, modoCapa: true } },
          serveUrl,
          inputProps: { ...props, modoCapa: true },
          frame: Math.min(composition.durationInFrames - 1, Math.round(t * FPS)),
          output: join(pastaCapas, `c${String(i + 1).padStart(2, '0')}.png`),
          puppeteerInstance: navegador,
        });
      }
      spawnSync('ffmpeg', ['-y', '-v', 'error', '-framerate', '1', '-i', join(pastaCapas, 'c%02d.png'), '-vf', `scale=270:480,tile=${opcoes.length}x1:padding=6:color=white`, '-frames:v', '1', join(pastaQuadros, 'capas.png')]);
      writeFileSync(join(pastaQuadros, 'capas.txt'), opcoes.map((t, i) => `${i + 1}: ${t.toFixed(2)} s${Math.abs(t - emCapa) < 0.01 ? ' (a capa atual)' : ''}`).join('\n') + '\n');
      console.log(`      opções de capa: ${join(pastaQuadros, 'capas.png')} (${opcoes.length}, tempos em capas.txt)`);
    }

    if (soQuadros) {
      console.log('\nPRONTO (só quadros).');
      return;
    }
    console.log('[2/2] Renderizando o vídeo...');
    const saida = join(pasta, 'video.mp4');
    const bruto = join(pasta, 'video.bruto.mp4');
    const t0 = Date.now();
    let ultimo = -1;
    await renderMedia({
      composition,
      serveUrl,
      inputProps: props,
      codec: 'h264',
      audioCodec: 'aac',
      pixelFormat: 'yuv420p',
      crf: 18,
      outputLocation: bruto,
      puppeteerInstance: navegador,
      onProgress: ({ progress }) => {
        const p = Math.floor(progress * 10);
        if (p !== ultimo) {
          ultimo = p;
          process.stdout.write(`      ${p * 10}%\n`);
        }
      },
    });
    // volume no padrão das redes (-14 LUFS), sem mexer na imagem
    const norm = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', bruto, '-c:v', 'copy', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', saida], { encoding: 'utf8' });
    if (norm.status !== 0) {
      cpSync(bruto, saida);
      console.log(`AVISO: não consegui ajustar o volume (${norm.stderr?.trim()})`);
    }
    rmSync(bruto, { force: true });
    const info = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,width,height:format=duration', '-of', 'json', saida], { encoding: 'utf8' }).stdout);
    const v = info.streams.find((s) => s.width);
    const a = info.streams.find((s) => !s.width);
    console.log(`\nPRONTO: ${saida}`);
    console.log(`  ${v.width}x${v.height} ${v.codec_name} + ${a?.codec_name ?? 'SEM ÁUDIO'} — ${parseFloat(info.format.duration).toFixed(1)} s — renderizado em ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  } finally {
    await navegador.close({ silent: true });
    rmSync(publico, { recursive: true, force: true });
  }
}

principal().catch((e) => {
  console.error(`\nERRO: ${e.stack ?? e}`);
  process.exit(1);
});
