// Texturas geradas no próprio código (grátis, sem download): chão de grama, terra, asfalto, calçada,
// areia, madeira, tijolo, água e plantação. Cada uma é "emendável" (repete sem costura) e sai igual
// em todo quadro (semente fixa), então nada pisca no vídeo.
import * as THREE from 'three';

/** Aleatório com semente (sempre o mesmo resultado para a mesma semente). */
export function semente(s: number) {
  let a = s >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ruído de valor emendável: período "p" células, em coordenadas 0..1 da textura. */
function ruidoEmendavel(p: number, s: number) {
  const r = semente(s);
  const grade = Array.from({ length: p * p }, () => r());
  const v = (x: number, y: number) => grade[(((y % p) + p) % p) * p + (((x % p) + p) % p)];
  const suave = (t: number) => t * t * (3 - 2 * t);
  return (u: number, w: number) => {
    const x = u * p;
    const y = w * p;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = suave(x - x0);
    const fy = suave(y - y0);
    const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * fx;
    const b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * fx;
    return a + (b - a) * fy;
  };
}

/** Ruído emendável com períodos diferentes em x e y (veio de madeira, fibras esticadas). */
function ruidoXY(px: number, py: number, s: number) {
  const r = semente(s);
  const grade = Array.from({ length: px * py }, () => r());
  const v = (x: number, y: number) => grade[(((y % py) + py) % py) * px + (((x % px) + px) % px)];
  const suave = (t: number) => t * t * (3 - 2 * t);
  return (u: number, w: number) => {
    const x = u * px;
    const y = w * py;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = suave(x - x0);
    const fy = suave(y - y0);
    const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * fx;
    const b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * fx;
    return a + (b - a) * fy;
  };
}

/** Soma de oitavas (fbm), resultado ~0..1. */
function fbm(base: number, oitavas: number, s: number) {
  const camadas = Array.from({ length: oitavas }, (_, i) => ruidoEmendavel(base * 2 ** i, s + i * 101));
  return (u: number, w: number) => {
    let soma = 0;
    let peso = 0.5;
    let total = 0;
    for (const c of camadas) {
      soma += c(u, w) * peso;
      total += peso;
      peso *= 0.5;
    }
    return soma / total;
  };
}

const rgb = (hex: string) => {
  const c = new THREE.Color(hex);
  return [c.r * 255, c.g * 255, c.b * 255];
};

type Pintor = (g: CanvasRenderingContext2D, n: number, cor: number[], r: () => number) => void;

/** Preenche pixel a pixel: f(u, v) → multiplicador de brilho e mistura de tom. */
function pixels(g: CanvasRenderingContext2D, n: number, f: (u: number, v: number) => [number, number, number]) {
  const img = g.createImageData(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const [r, gg, b] = f(x / n, y / n);
      const i = (y * n + x) * 4;
      img.data[i] = r;
      img.data[i + 1] = gg;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
}

/** Desenha nas 9 posições (para a figura atravessar a borda e a textura continuar emendável). */
function emendado(n: number, desenhar: (dx: number, dy: number) => void) {
  for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) desenhar(dx, dy);
}

const mix = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a: number[], k: number) => [a[0] * k, a[1] * k, a[2] * k] as [number, number, number];

const PINTORES: Record<string, Pintor> = {
  grama: (g, n, cor, r) => {
    const amarelo = mix(cor, [196, 182, 110], 0.55);
    const escuro = mul(cor, 0.72);
    const m = fbm(4, 5, 11);
    const fino = fbm(64, 2, 12);
    pixels(g, n, (u, v) => {
      const a = m(u, v);
      const base = a > 0.5 ? mix(cor, amarelo, (a - 0.5) * 1.6) : mix(escuro, cor, a * 2);
      return mul(base, 0.85 + fino(u, v) * 0.3);
    });
    // folhinhas: tracinhos curtos claros e escuros
    for (let i = 0; i < n * 14; i++) {
      const x = r() * n;
      const y = r() * n;
      const claro = r() > 0.5;
      const c = claro ? mix(cor, [230, 220, 150], 0.35 + r() * 0.3) : mul(cor, 0.55 + r() * 0.2);
      g.strokeStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${0.35 + r() * 0.4})`;
      g.lineWidth = 1 + r() * 1.2;
      const ang = -Math.PI / 2 + (r() - 0.5) * 1.2;
      const len = 3 + r() * 7;
      emendado(n, (dx, dy) => {
        g.beginPath();
        g.moveTo(x + dx, y + dy);
        g.lineTo(x + dx + Math.cos(ang) * len, y + dy + Math.sin(ang) * len);
        g.stroke();
      });
    }
  },
  terra: (g, n, cor, r) => {
    const m = fbm(5, 5, 21);
    const fino = fbm(96, 2, 22);
    pixels(g, n, (u, v) => mul(cor, 0.78 + m(u, v) * 0.38 + (fino(u, v) - 0.5) * 0.18));
    for (let i = 0; i < n * 2; i++) {
      const x = r() * n;
      const y = r() * n;
      const c = r() > 0.5 ? mul(cor, 1.25) : mul(cor, 0.6);
      g.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},0.7)`;
      const rr = 1 + r() * 2.5;
      emendado(n, (dx, dy) => {
        g.beginPath();
        g.ellipse(x + dx, y + dy, rr, rr * 0.7, r() * 3, 0, Math.PI * 2);
        g.fill();
      });
    }
  },
  asfalto: (g, n, cor, r) => {
    const m = fbm(6, 4, 31);
    const fino = fbm(128, 1, 32);
    pixels(g, n, (u, v) => mul(cor, 0.85 + m(u, v) * 0.2 + (fino(u, v) - 0.5) * 0.3));
    for (let i = 0; i < n * 10; i++) {
      const c = r() > 0.6 ? mul(cor, 1.5 + r() * 0.4) : mul(cor, 0.55);
      g.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},0.6)`;
      g.fillRect(r() * n, r() * n, 1 + r(), 1 + r());
    }
  },
  calcada: (g, n, cor, r) => {
    const m = fbm(8, 4, 41);
    const ladrilhos = 4;
    const lado = n / ladrilhos;
    const tons = Array.from({ length: ladrilhos * ladrilhos }, () => 0.92 + r() * 0.14);
    pixels(g, n, (u, v) => {
      const tx = Math.floor(u * ladrilhos);
      const ty = Math.floor(v * ladrilhos);
      return mul(cor, tons[ty * ladrilhos + tx] * (0.9 + m(u, v) * 0.18));
    });
    g.strokeStyle = `rgba(${(cor[0] * 0.55) | 0},${(cor[1] * 0.55) | 0},${(cor[2] * 0.55) | 0},0.8)`;
    g.lineWidth = 3;
    for (let i = 0; i <= ladrilhos; i++) {
      g.beginPath();
      g.moveTo(i * lado, 0);
      g.lineTo(i * lado, n);
      g.moveTo(0, i * lado);
      g.lineTo(n, i * lado);
      g.stroke();
    }
  },
  areia: (g, n, cor) => {
    const m = fbm(4, 4, 51);
    const fino = fbm(160, 1, 52);
    const ondas = ruidoEmendavel(3, 53);
    pixels(g, n, (u, v) => {
      const onda = Math.sin((v + ondas(u, v) * 0.6) * Math.PI * 2 * 18) * 0.04;
      return mul(cor, 0.9 + m(u, v) * 0.14 + onda + (fino(u, v) - 0.5) * 0.16);
    });
  },
  agua: (g, n, cor) => {
    const m = fbm(3, 5, 61);
    const claro = mix(cor, [235, 245, 240], 0.45);
    pixels(g, n, (u, v) => mix(cor, claro, Math.max(0, m(u, v) - 0.45) * 1.4));
  },
  madeira: (g, n, cor) => {
    // tampo de madeira: veio comprido ao longo de x, fibras finas, nós suaves
    const torce = fbm(2, 3, 71);
    const fibras = ruidoXY(3, 220, 72);
    const fibras2 = ruidoXY(6, 90, 73);
    const largo = ruidoXY(2, 9, 74);
    const claro = mix(cor, [245, 222, 180], 0.35);
    const escuro = mul(cor, 0.74);
    pixels(g, n, (u, v) => {
      const w = v * 7 + torce(u, v) * 1.6;
      const anel = Math.pow(0.5 + 0.5 * Math.sin(w * Math.PI * 2), 3);
      const f = fibras(u, v) * 0.6 + fibras2(u, v) * 0.4;
      const base = mix(claro, escuro, anel * 0.55 + (1 - f) * 0.3);
      return mul(base, 0.9 + largo(u, v) * 0.16);
    });
  },
  taco: (g, n, cor, r) => {
    // assoalho de tábuas
    const tabuas = 6;
    const dist = fbm(3, 4, 81);
    const tons = Array.from({ length: tabuas }, () => 0.85 + r() * 0.25);
    pixels(g, n, (u, v) => {
      const t = Math.floor(v * tabuas);
      const w = v * 40 + dist(u, v) * 2;
      const anel = Math.pow(Math.abs(Math.sin(w * Math.PI)), 0.4);
      return mul(mix(mul(cor, 0.75), cor, anel), tons[t]);
    });
    g.strokeStyle = 'rgba(40,25,15,0.55)';
    g.lineWidth = 2;
    for (let i = 0; i <= tabuas; i++) {
      g.beginPath();
      g.moveTo(0, (i * n) / tabuas);
      g.lineTo(n, (i * n) / tabuas);
      g.stroke();
      const x = r() * n;
      g.beginPath();
      g.moveTo(x, (i * n) / tabuas);
      g.lineTo(x, ((i + 1) * n) / tabuas);
      g.stroke();
    }
  },
  tijolo: (g, n, cor, r) => {
    const fileiras = 8;
    const h = n / fileiras;
    const w = n / 4;
    const m = fbm(32, 3, 91);
    g.fillStyle = '#d8cfc0';
    g.fillRect(0, 0, n, n);
    for (let y = 0; y < fileiras; y++)
      for (let x = -1; x < 5; x++) {
        const k = 0.82 + r() * 0.3;
        const c = mul(cor, k);
        g.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
        const ox = (y % 2) * (w / 2);
        g.fillRect(x * w + ox + 3, y * h + 3, w - 6, h - 6);
      }
    const img = g.getImageData(0, 0, n, n);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = (y * n + x) * 4;
        const k = 0.88 + m(x / n, y / n) * 0.24;
        img.data[i] *= k;
        img.data[i + 1] *= k;
        img.data[i + 2] *= k;
      }
    g.putImageData(img, 0, 0);
  },
  telha: (g, n, cor, r) => {
    // telhado de barro: fileiras de telhas curvas (sombra em cada canal), tons variando
    const fileiras = 8;
    const colunas = 10;
    const h = n / fileiras;
    const w = n / colunas;
    for (let y = 0; y < fileiras; y++)
      for (let x = 0; x < colunas; x++) {
        const k = 0.85 + r() * 0.25;
        for (let i = 0; i < w; i++) {
          const curva = Math.sin((i / w) * Math.PI);
          const c = mul(cor, k * (0.62 + curva * 0.45));
          g.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
          g.fillRect(x * w + i, y * h, 1, h);
        }
        const sombra = g.createLinearGradient(0, y * h + h * 0.75, 0, (y + 1) * h);
        sombra.addColorStop(0, 'rgba(40,20,10,0)');
        sombra.addColorStop(1, 'rgba(40,20,10,0.45)');
        g.fillStyle = sombra;
        g.fillRect(x * w, y * h, w, h);
      }
  },
  reboco: (g, n, cor) => {
    const m = fbm(10, 4, 111);
    const fino = fbm(120, 1, 112);
    pixels(g, n, (u, v) => mul(cor, 0.94 + m(u, v) * 0.08 + (fino(u, v) - 0.5) * 0.06));
  },
  plantacao: (g, n, cor) => {
    // fileiras de plantação: terra escura entre linhas verdes
    const m = fbm(6, 4, 101);
    const terra = [122, 92, 62];
    pixels(g, n, (u, v) => {
      const linha = Math.sin(u * Math.PI * 2 * 8);
      const verde = linha > -0.2 ? 1 : 0;
      const base = verde ? mul(cor, 0.8 + m(u, v) * 0.4) : mul(terra, 0.85 + m(u, v) * 0.3);
      return base;
    });
  },
};

export const TEXTURAS = Object.keys(PINTORES);

/** Tom padrão de cada textura (quando o roteiro não deu cor). */
export const COR_TEXTURA: Record<string, string> = {
  grama: '#7f8a5c',
  terra: '#a07a55',
  asfalto: '#5d5a57',
  calcada: '#c9c0b2',
  areia: '#e3cfa6',
  agua: '#5f9aa0',
  madeira: '#c8955c',
  taco: '#a8764a',
  tijolo: '#b5634a',
  plantacao: '#7d8a4a',
  telha: '#b8603e',
  reboco: '#efe2cc',
};

const cache = new Map<string, THREE.CanvasTexture>();

/** Textura pronta (guardada em cache): tipo + cor. Repita com texture.repeat. */
export function texturaProcedural(tipo: string, cor?: string, tamanho = 1024): THREE.CanvasTexture {
  const c = cor ?? COR_TEXTURA[tipo] ?? '#888888';
  const chave = `${tipo}|${c}|${tamanho}`;
  const pronta = cache.get(chave);
  if (pronta) return pronta;
  const canvas = document.createElement('canvas');
  canvas.width = tamanho;
  canvas.height = tamanho;
  const g = canvas.getContext('2d')!;
  (PINTORES[tipo] ?? PINTORES.grama)(g, tamanho, rgb(c), semente(tipo.length * 977 + 7));
  const tx = new THREE.CanvasTexture(canvas);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.wrapS = THREE.RepeatWrapping;
  tx.wrapT = THREE.RepeatWrapping;
  tx.anisotropy = 8;
  cache.set(chave, tx);
  return tx;
}

/** Cópia da textura com outra repetição (a imagem é a mesma, só muda a escala). */
export function texturaRepetida(tipo: string, cor: string | undefined, rx: number, ry: number) {
  const base = texturaProcedural(tipo, cor);
  const t = base.clone();
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return t;
}

/** Manchas grandes e suaves (para quebrar a repetição de chão em vistas de drone). */
export function texturaManchas(): THREE.CanvasTexture {
  const chave = 'manchas';
  const pronta = cache.get(chave);
  if (pronta) return pronta;
  const n = 512;
  const canvas = document.createElement('canvas');
  canvas.width = n;
  canvas.height = n;
  const g = canvas.getContext('2d')!;
  const m = fbm(3, 4, 7);
  const img = g.createImageData(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      const a = m(x / n, y / n);
      img.data[i] = 40;
      img.data[i + 1] = 45;
      img.data[i + 2] = 20;
      img.data[i + 3] = Math.max(0, Math.min(255, (a - 0.42) * 520));
    }
  g.putImageData(img, 0, 0);
  const tx = new THREE.CanvasTexture(canvas);
  tx.wrapS = THREE.RepeatWrapping;
  tx.wrapT = THREE.RepeatWrapping;
  cache.set(chave, tx);
  return tx;
}
