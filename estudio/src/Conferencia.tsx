// Conferência automática de texto (só nos quadros de conferência do render.mjs, nunca no vídeo).
//
// Depois que tudo carregou (fontes, imagens, 3D), mede a caixa da tinta de todo texto das peças
// (inclusive as soltas) e da legenda da cena conferida e procura:
//   - texto de duas peças diferentes (ou peça e legenda) se encostando ou um por cima do outro;
//   - texto entrando na faixa da interface do TikTok/Reels (SEGURO) ou saindo da tela.
// O resultado vai para o console da página (o render.mjs lê) e o quadro ganha marcas:
// as faixas da interface escurecidas, caixa vermelha no choque, laranja na interface.

import React, { useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender } from 'remotion';
import { SEGURO } from './util';

export type ConfigConferencia = { cena: number; t: number; rotulo: string };

type Caixa = { x0: number; y0: number; x1: number; y1: number };
type Texto = Caixa & { dono: string; texto: string };
export type Problema =
  | { tipo: 'sobrepoe' | 'encosta'; a: string; b: string; textoA: string; textoB: string; caixa: Caixa; distancia: number }
  | { tipo: 'interface' | 'fora'; a: string; textoA: string; lado: string; px: number; caixa: Caixa };

const W = 1080;
const H = 1920;
const ENCOSTA = 8; // px: mais perto que isso já "encosta"
const FOLGA_ZONA = 4; // px de tolerância na faixa da interface
const FOLGA_LEGENDA = 40; // a legenda já é posta rente à faixa (e 40 px para dentro da direita): só avisa se passar disso
const BOTOES_TOPO = 700; // na direita, os botões (perfil, curtir, comentar...) começam por volta daqui

let canvas: CanvasRenderingContext2D | null = null;

function opacidade(el: Element | null): number {
  let o = 1;
  for (let a = el; a; a = a.parentElement) {
    const cs = getComputedStyle(a);
    if (cs.visibility === 'hidden' || cs.display === 'none') return 0;
    o *= parseFloat(cs.opacity || '1');
    if (o < 0.01) return 0;
  }
  return o;
}

/** Recorte das caixas pelos pais com overflow escondido (texto escondido não conta). */
function recorte(el: Element): Caixa {
  const r: Caixa = { x0: -1e6, y0: -1e6, x1: 1e6, y1: 1e6 };
  for (let a = el.parentElement; a; a = a.parentElement) {
    const cs = getComputedStyle(a);
    if (a instanceof SVGElement && !(a instanceof SVGSVGElement)) continue;
    if (!/hidden|clip/.test(cs.overflow + cs.overflowX + cs.overflowY)) continue;
    const b = a.getBoundingClientRect();
    r.x0 = Math.max(r.x0, b.left);
    r.y0 = Math.max(r.y0, b.top);
    r.x1 = Math.min(r.x1, b.right);
    r.y1 = Math.min(r.y1, b.bottom);
  }
  return r;
}

/** Caixas da tinta de cada linha de texto dentro de `raiz` (a caixa de linha do navegador é mais alta que as letras). */
function textosDe(raiz: Element, dono: string): Texto[] {
  const saida: Texto[] = [];
  canvas ??= document.createElement('canvas').getContext('2d');
  const andar = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  for (let no = andar.nextNode(); no; no = andar.nextNode()) {
    const bruto = no.textContent ?? '';
    if (!/[\p{L}\p{N}]/u.test(bruto)) continue; // emoji e símbolo sozinhos não contam
    const el = no.parentElement;
    if (!el || opacidade(el) < 0.15) continue;
    const cs = getComputedStyle(el);
    const texto = cs.textTransform === 'uppercase' ? bruto.toUpperCase() : bruto;
    const ehSvg = !!el.closest('svg');
    const range = document.createRange();
    range.selectNodeContents(no);
    let rects = Array.from(range.getClientRects()).filter((r) => r.width > 1 && r.height > 1);
    if (!rects.length && ehSvg) rects = [el.getBoundingClientRect()].filter((r) => r.width > 1 && r.height > 1);
    if (!rects.length) continue;
    let ajuste = (r: DOMRect): Caixa => ({ x0: r.left, y0: r.top, x1: r.right, y1: r.bottom });
    if (canvas && !ehSvg) {
      canvas.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const m = canvas.measureText(texto.trim() || texto);
      const fa = m.fontBoundingBoxAscent;
      const fd = m.fontBoundingBoxDescent;
      const traco = parseFloat((cs as unknown as Record<string, string>).webkitTextStrokeWidth || '0') || 0;
      if (fa + fd > 0) {
        ajuste = (r) => {
          const k = r.height / (fa + fd); // escala da linha na tela (transform do pai)
          const t = (traco / 2) * k;
          return { x0: r.left - t, x1: r.right + t, y0: r.top + (fa - m.actualBoundingBoxAscent) * k - t, y1: r.top + (fa + m.actualBoundingBoxDescent) * k + t };
        };
      }
    }
    const corte = recorte(el);
    for (const r of rects) {
      const c = ajuste(r);
      const x0 = Math.max(c.x0, corte.x0);
      const y0 = Math.max(c.y0, corte.y0);
      const x1 = Math.min(c.x1, corte.x1);
      const y1 = Math.min(c.y1, corte.y1);
      if (x1 - x0 < 2 || y1 - y0 < 2) continue;
      saida.push({ x0, y0, x1, y1, dono, texto: bruto.trim() });
    }
  }
  return saida;
}

const curto = (s: string) => (s.length > 28 ? `${s.slice(0, 26)}…` : s);

function analisar(textos: Texto[]): Problema[] {
  const problemas: Problema[] = [];
  // choques entre donos diferentes (uma vez por par: o pior)
  const pares = new Map<string, Problema>();
  for (let i = 0; i < textos.length; i++) {
    for (let j = i + 1; j < textos.length; j++) {
      const a = textos[i];
      const b = textos[j];
      if (a.dono === b.dono) continue;
      const dx = Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1); // < 0: se cruzam no eixo
      const dy = Math.max(a.y0, b.y0) - Math.min(a.y1, b.y1);
      const distancia = Math.max(dx, dy);
      if (distancia >= ENCOSTA) continue;
      const sobrepoe = dx < -2 && dy < -2;
      const chave = [a.dono, b.dono].sort().join('|');
      const velho = pares.get(chave);
      if (velho && 'distancia' in velho && velho.distancia <= distancia) continue;
      const [p, q] = a.dono < b.dono ? [a, b] : [b, a];
      pares.set(chave, {
        tipo: sobrepoe ? 'sobrepoe' : 'encosta',
        a: p.dono,
        b: q.dono,
        textoA: curto(p.texto),
        textoB: curto(q.texto),
        distancia: Math.round(distancia),
        caixa: { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) },
      });
    }
  }
  problemas.push(...pares.values());
  // faixas da interface e borda da tela (por dono: o pior)
  const zonas = new Map<string, Problema>();
  for (const c of textos) {
    if (c.x1 <= 0 || c.x0 >= W || c.y1 <= 0 || c.y0 >= H) continue; // fora de vista: não aparece
    const fora = [
      ['esquerda', -c.x0],
      ['direita', c.x1 - W],
      ['topo', -c.y0],
      ['base', c.y1 - H],
    ] as const;
    const zona = [
      ['margem esquerda', SEGURO.esquerda - c.x0],
      ['direita (botões)', c.y1 > BOTOES_TOPO ? c.x1 - (W - SEGURO.direita) : 0],
      ['topo', SEGURO.topo - c.y0],
      ['base (legenda do post)', c.y1 - (H - SEGURO.base)],
    ] as const;
    const [ladoF, pxF] = fora.reduce((m, x) => (x[1] > m[1] ? x : m));
    const [ladoZ, pxZ] = zona.reduce((m, x) => (x[1] > m[1] ? x : m));
    let p: Problema | null = null;
    if (pxF > FOLGA_ZONA) p = { tipo: 'fora', a: c.dono, textoA: curto(c.texto), lado: ladoF, px: Math.round(pxF), caixa: c };
    else if (pxZ > (c.dono === 'legenda' ? FOLGA_LEGENDA : FOLGA_ZONA)) p = { tipo: 'interface', a: c.dono, textoA: curto(c.texto), lado: ladoZ, px: Math.round(pxZ), caixa: c };
    if (!p) continue;
    const velho = zonas.get(c.dono) as (Problema & { px: number }) | undefined;
    const peso = (x: Problema & { px: number }) => (x.tipo === 'fora' ? 1e5 : 0) + x.px;
    if (!velho || peso(p as Problema & { px: number }) > peso(velho)) zonas.set(c.dono, p);
  }
  problemas.push(...zonas.values());
  return problemas;
}

export const Conferencia: React.FC<{ config: ConfigConferencia }> = ({ config }) => {
  const [handle] = useState(() => delayRender('conferência de texto', { timeoutInMilliseconds: 60000 }));
  const [problemas, setProblemas] = useState<Problema[] | null>(null);

  useEffect(() => {
    let vivo = true;
    const outros = () => ((window as unknown as { remotion_delayRenderHandles?: number[] }).remotion_delayRenderHandles ?? []).some((h) => h !== handle);
    const medir = () => {
      const raiz = document.querySelector(`[data-cena="${config.cena}"]`);
      const textos: Texto[] = [];
      if (raiz) for (const el of Array.from(raiz.querySelectorAll('[data-peca]'))) {
        // peça dentro de peça (raro): a de dentro conta como parte da de fora
        if (el.parentElement?.closest('[data-peca]') && raiz.contains(el.parentElement.closest('[data-peca]'))) continue;
        textos.push(...textosDe(el, el.getAttribute('data-peca') ?? '?'));
      }
      const ps = analisar(textos);
      console.log(`CONFERENCIA ${JSON.stringify({ cena: config.cena, t: config.t, problemas: ps, textos: textos.map((x) => ({ d: x.dono, t: x.texto.slice(0, 20), c: [x.x0, x.y0, x.x1, x.y1].map(Math.round) })) })}`);
      setProblemas(ps);
    };
    // espera todo o resto ficar pronto (fontes, imagens, 3D) e mede no quadro final
    const tentar = (estavel: number) => {
      if (!vivo) return;
      if (outros()) return void setTimeout(() => tentar(0), 25);
      if (estavel < 2) return void requestAnimationFrame(() => tentar(estavel + 1));
      document.fonts.ready.then(() => vivo && (outros() ? tentar(0) : medir()));
    };
    tentar(0);
    return () => {
      vivo = false;
    };
  }, [config.cena, handle]);

  useEffect(() => {
    if (problemas) requestAnimationFrame(() => continueRender(handle));
  }, [problemas, handle]);

  const faixa = (s: React.CSSProperties) => <div style={{ position: 'absolute', background: 'rgba(0,0,0,0.38)', ...s }} />;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {faixa({ left: 0, right: 0, top: 0, height: SEGURO.topo })}
      {faixa({ left: 0, right: 0, bottom: 0, height: SEGURO.base })}
      {faixa({ left: 0, width: SEGURO.esquerda, top: SEGURO.topo, bottom: SEGURO.base })}
      {faixa({ right: 0, width: SEGURO.direita, top: BOTOES_TOPO, bottom: SEGURO.base })}
      {(problemas ?? []).map((p, i) => {
        const cor = p.tipo === 'sobrepoe' || p.tipo === 'encosta' ? '#ff2d2d' : '#ff9d00';
        const m = 10;
        return (
          <div
            key={i}
            style={{ position: 'absolute', left: p.caixa.x0 - m, top: p.caixa.y0 - m, width: p.caixa.x1 - p.caixa.x0 + 2 * m, height: p.caixa.y1 - p.caixa.y0 + 2 * m, border: `12px solid ${cor}`, borderRadius: 12, boxShadow: '0 0 0 4px #000' }}
          />
        );
      })}
      <div style={{ position: 'absolute', left: 0, top: 0, right: 0, padding: '26px 36px', background: problemas?.length ? '#b00000' : 'rgba(0,0,0,0.75)', color: '#fff', font: '700 72px Arial, sans-serif', whiteSpace: 'nowrap' }}>
        {config.rotulo}
        {problemas?.length ? `  ⚠ ${problemas.length}` : ''}
      </div>
    </AbsoluteFill>
  );
};
