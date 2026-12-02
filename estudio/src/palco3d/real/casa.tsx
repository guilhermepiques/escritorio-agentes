// Objetos da casa (vídeo do ar-condicionado), em METROS: split de parede, unidade de fora, canos de cobre
// com espuma, controle remoto, termômetro de parede, medidor de luz, casa em corte (casa de bonecas),
// muro de tijolo, cortina, quadro, ventilador, cobertor e partículas de ar (quente e frio).
// Sem logo nem marca em nenhum aparelho.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import type { PropsModelo } from '../modelos';
import { MatReal, caixaArredondada, caixaRedonda, fonteCanvas, prog, useCanvasTextura } from './comum';
import { semente, texturaProcedural } from '../texturas';

type V3 = [number, number, number];
type Chave = { em: number; valor: number };

/** Valor numa lista de pontos-chave: "degrau" (troca na hora) ou "liso" (desliza entre eles). */
export function valorEm(chaves: Chave[] | undefined, t: number, padrao: number, liso = false): number {
  if (!chaves?.length) return padrao;
  const lista = [...chaves].sort((a, b) => a.em - b.em);
  if (t < lista[0].em) return liso ? lista[0].valor : padrao;
  for (let i = lista.length - 1; i >= 0; i--) {
    if (t >= lista[i].em) {
      const prox = lista[i + 1];
      if (liso && prox) return lista[i].valor;
      return lista[i].valor;
    }
  }
  return padrao;
}

/** Interpolação lisa entre pontos-chave (termômetro, aleta, velocidade). */
export function liso(chaves: Chave[] | undefined, t: number, padrao: number): number {
  if (!chaves?.length) return padrao;
  const l = [...chaves].sort((a, b) => a.em - b.em);
  if (t <= l[0].em) return l[0].valor;
  for (let i = 0; i < l.length - 1; i++) {
    if (t < l[i + 1].em) {
      const p = (t - l[i].em) / Math.max(0.001, l[i + 1].em - l[i].em);
      const s = p * p * (3 - 2 * p);
      return l[i].valor + (l[i + 1].valor - l[i].valor) * s;
    }
  }
  return l[l.length - 1].valor;
}

// ---------- dígitos de 7 segmentos (visor de LED e de cristal líquido) ----------
const SEG: Record<string, string> = { '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g' };
export function digito(g: CanvasRenderingContext2D, ch: string, x: number, y: number, w: number, h: number, cor: string, apagado?: string) {
  const e = w * 0.18;
  const segs: Record<string, [number, number, number, number]> = {
    a: [x + e, y, w - 2 * e, e],
    b: [x + w - e, y + e, e, h / 2 - 1.5 * e],
    c: [x + w - e, y + h / 2 + e / 2, e, h / 2 - 1.5 * e],
    d: [x + e, y + h - e, w - 2 * e, e],
    e: [x, y + h / 2 + e / 2, e, h / 2 - 1.5 * e],
    f: [x, y + e, e, h / 2 - 1.5 * e],
    g: [x + e, y + h / 2 - e / 2, w - 2 * e, e],
  };
  const liga = SEG[ch] ?? '';
  for (const [nome, [sx, sy, sw, sh]] of Object.entries(segs)) {
    const on = liga.includes(nome);
    if (!on && !apagado) continue;
    g.fillStyle = on ? cor : apagado!;
    g.save();
    g.transform(1, 0, -0.08, 1, (sy + sh / 2) * 0.08, 0); // leve itálico, como visor de verdade
    caixaRedonda(g, sx, sy, sw, sh, Math.min(sw, sh) / 2);
    g.fill();
    g.restore();
  }
}

// ======================= SPLIT (UNIDADE DE DENTRO) =======================
// 0,86 m × 0,29 m × 0,21 m, branco-gelo, cantos arredondados, grade em cima, aleta embaixo, visor à direita.
// dados: visor [{em, valor}], ligaEm, aleta [{em, valor 0..1}] (0 = fechada), balanca (true).
const Split: React.FC<PropsModelo> = ({ t, dados }) => {
  const W = 0.86;
  const H = 0.29;
  const D = 0.21;
  const corpo = useMemo(() => caixaArredondada(W, H, D, 0.05, 0.012), []);
  const ligaEm = Number(dados.ligaEm ?? 0);
  const ligado = t >= ligaEm;
  const num = Math.round(valorEm(dados.visor as Chave[], t, 23));
  const brilhoLed = ligado ? prog(t, ligaEm, 0.25) : 0;
  const visor = useCanvasTextura(256, 128, `${num}|${Math.round(brilhoLed * 10)}`, (g, w, h) => {
    g.fillStyle = '#0d1418';
    g.fillRect(0, 0, w, h);
    if (brilhoLed > 0) {
      const cor = `rgba(150,215,255,${brilhoLed})`;
      g.shadowColor = 'rgba(120,200,255,0.9)';
      g.shadowBlur = 14 * brilhoLed;
      const s = String(num).padStart(2, ' ');
      digito(g, s[0], 34, 18, 62, 92, cor);
      digito(g, s[1], 112, 18, 62, 92, cor);
      g.shadowBlur = 0;
      g.fillStyle = cor;
      g.beginPath();
      g.arc(196, 30, 7, 0, Math.PI * 2);
      g.lineWidth = 4;
      g.strokeStyle = cor;
      g.stroke();
      // luz verde de ligado
      g.fillStyle = `rgba(110,240,140,${brilhoLed})`;
      g.shadowColor = 'rgba(110,240,140,0.9)';
      g.shadowBlur = 12;
      g.beginPath();
      g.arc(222, 100, 8, 0, Math.PI * 2);
      g.fill();
    }
  });
  const abertura = liso(dados.aleta as Chave[], t, ligado ? 1 : 0);
  const balanco = dados.balanca !== false && abertura > 0.6 ? Math.sin(t * 1.4) * 0.07 : 0;
  const angAleta = -(abertura * 0.85 + balanco); // gira para baixo e para fora
  const fendas = Array.from({ length: 22 }, (_, i) => -W / 2 + 0.06 + (i * (W - 0.12)) / 21);
  return (
    <group position={[0, H / 2, 0]}>
      <mesh geometry={corpo} castShadow receiveShadow>
        <MatReal c="#e7eae9" rug={0.42} verniz={0.12} />
      </mesh>
      {/* frente: painel levemente saltado e friso */}
      <mesh position={[0, 0.03, D / 2 + 0.001]}>
        <planeGeometry args={[W - 0.05, H - 0.11]} />
        <MatReal c="#eceeed" rug={0.38} verniz={0.15} />
      </mesh>
      <mesh position={[0, -0.085, D / 2 + 0.002]}>
        <planeGeometry args={[W - 0.06, 0.004]} />
        <MatReal c="#c9cdcc" rug={0.5} />
      </mesh>
      {/* grade de entrada de ar em cima */}
      {fendas.map((x) => (
        <mesh key={x} position={[x, H / 2 + 0.0005, -0.01]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.012, D - 0.07]} />
          <MatReal c="#7f8584" rug={0.7} />
        </mesh>
      ))}
      {/* visor */}
      <mesh position={[W / 2 - 0.13, 0.02, D / 2 + 0.003]}>
        <planeGeometry args={[0.1, 0.05]} />
        <MatReal c="#ffffff" mapa={visor} mapaEmissivo={visor} rug={0.15} emissivo="#ffffff" forcaEmissivo={1.6 * brilhoLed} />
      </mesh>
      {/* boca de saída (escura) e aleta */}
      <mesh position={[0, -H / 2 + 0.035, D / 2 - 0.045]} rotation={[-0.5, 0, 0]}>
        <planeGeometry args={[W - 0.1, 0.06]} />
        <MatReal c="#2c3134" rug={0.8} />
      </mesh>
      <group position={[0, -H / 2 + 0.06, D / 2 - 0.005]} rotation={[angAleta, 0, 0]}>
        <mesh position={[0, -0.035, 0.002]} castShadow>
          <boxGeometry args={[W - 0.1, 0.07, 0.008]} />
          <MatReal c="#eef0ef" rug={0.3} verniz={0.4} />
        </mesh>
      </group>
    </group>
  );
};

// ======================= UNIDADE DE FORA (CONDENSADORA) =======================
// 0,82 × 0,58 × 0,30 m, metal cinza-claro, grade redonda com a hélice atrás, aletas na lateral, suporte de parede.
// A frente fica para +z. dados: giro (voltas por segundo quando ligada), ligaEm.
const Condensadora: React.FC<PropsModelo> = ({ t, dados }) => {
  const W = 0.82;
  const H = 0.58;
  const D = 0.3;
  const corpo = useMemo(() => caixaArredondada(W, H, D, 0.025, 0.006), []);
  const ligaEm = Number(dados.ligaEm ?? 0);
  const giro = Number(dados.giro ?? 6);
  // gira com aceleração suave depois de ligar (ângulo pela integral da velocidade)
  const tl = Math.max(0, t - ligaEm);
  const ang = (giro * Math.PI * 2 * (tl > 0.8 ? tl - 0.4 : (tl * tl) / 1.6)) % (Math.PI * 2);
  const cx = -0.12;
  const pa = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.06, 0.02, 0.17, 0.05, 0.19, 0.0);
    s.bezierCurveTo(0.18, -0.06, 0.08, -0.06, 0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false });
    return g;
  }, []);
  const aneis = [0.06, 0.1, 0.14, 0.18, 0.215];
  return (
    <group position={[0, H / 2, 0]}>
      <mesh geometry={corpo} castShadow receiveShadow>
        <MatReal c="#dcdfdf" metal={0.35} rug={0.42} />
      </mesh>
      {/* abertura escura atrás da grade */}
      <mesh position={[cx, 0, D / 2 + 0.001]}>
        <circleGeometry args={[0.225, 48]} />
        <MatReal c="#1f2427" rug={0.9} />
      </mesh>
      {/* hélice (3 pás) */}
      <group position={[cx, 0, D / 2 - 0.03]} rotation={[0, 0, -ang]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} geometry={pa} rotation={[0.25, 0, (i * Math.PI * 2) / 3]}>
            <MatReal c="#3b4246" rug={0.5} metal={0.2} />
          </mesh>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.04, 20]} />
          <MatReal c="#2b3135" rug={0.5} />
        </mesh>
      </group>
      {/* grade: anéis + travessas */}
      {aneis.map((r) => (
        <mesh key={r} position={[cx, 0, D / 2 + 0.012]}>
          <torusGeometry args={[r, 0.0035, 6, 64]} />
          <MatReal c="#9aa0a2" metal={0.8} rug={0.35} />
        </mesh>
      ))}
      {[0, Math.PI / 2].map((a) => (
        <mesh key={a} position={[cx, 0, D / 2 + 0.012]} rotation={[0, 0, a]}>
          <boxGeometry args={[0.44, 0.006, 0.006]} />
          <MatReal c="#9aa0a2" metal={0.8} rug={0.35} />
        </mesh>
      ))}
      {/* painel da direita com venezianas */}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[0.27, -0.2 + i * 0.05, D / 2 + 0.004]} rotation={[0.5, 0, 0]}>
          <boxGeometry args={[0.18, 0.006, 0.03]} />
          <MatReal c="#c9cdcd" metal={0.35} rug={0.45} />
        </mesh>
      ))}
      {/* aletas metálicas na lateral esquerda */}
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} position={[-W / 2 - 0.002, -H / 2 + 0.06 + i * 0.034, 0]}>
          <boxGeometry args={[0.004, 0.012, D - 0.06]} />
          <MatReal c="#b8bdbe" metal={0.6} rug={0.4} />
        </mesh>
      ))}
      {/* suporte em L: barra embaixo da unidade, barra na parede e mão-francesa (a parede fica a 0,25 m atrás) */}
      {[-0.28, 0.28].map((x) => (
        <group key={x}>
          <mesh position={[x, -H / 2 - 0.02, -0.06]} castShadow>
            <boxGeometry args={[0.045, 0.04, 0.38]} />
            <MatReal c="#5b6164" metal={0.7} rug={0.4} />
          </mesh>
          <mesh position={[x, -H / 2 - 0.19, -0.23]} castShadow>
            <boxGeometry args={[0.045, 0.36, 0.04]} />
            <MatReal c="#5b6164" metal={0.7} rug={0.4} />
          </mesh>
          <mesh position={[x, -H / 2 - 0.185, -0.075]} rotation={[-0.75, 0, 0]} castShadow>
            <boxGeometry args={[0.035, 0.035, 0.42]} />
            <MatReal c="#5b6164" metal={0.7} rug={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// ======================= CANOS DE COBRE COM ESPUMA =======================
// Dois canos lado a lado, isolados com espuma preta, pelos pontos dados (coordenadas do palco; ponha a
// posição do objeto em [0,0,0]). Pontas de cobre aparecem nas duas extremidades.
// dados: pontos, fluxoEm (o calor corre laranja pelo cano), fluxoCor.
const Canos: React.FC<PropsModelo> = ({ t, dados }) => {
  const pontos = (dados.pontos as V3[]) ?? [];
  const { espumas, cobres } = useMemo(() => {
    const curva = (desloc: number) => {
      const pts = pontos.map((p, i) => {
        const a = new THREE.Vector3(...pontos[Math.max(0, i - 1)]);
        const b = new THREE.Vector3(...pontos[Math.min(pontos.length - 1, i + 1)]);
        const dir = b.sub(a).normalize();
        const lado = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 0, 1));
        if (lado.lengthSq() < 0.01) lado.set(1, 0, 0);
        lado.normalize().multiplyScalar(desloc);
        return new THREE.Vector3(...p).add(lado);
      });
      return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1);
    };
    const espumas = [-0.026, 0.026].map((d) => new THREE.TubeGeometry(curva(d), Math.max(40, pontos.length * 24), 0.022, 10, false));
    const cobres = [-0.026, 0.026].flatMap((d) => {
      const c = curva(d);
      return [0, 1].map((ponta) => {
        const p0 = c.getPointAt(ponta ? 0.985 : 0);
        const p1 = c.getPointAt(ponta ? 1 : 0.015);
        return new THREE.TubeGeometry(new THREE.LineCurve3(p0, p1), 2, 0.011, 8, false);
      });
    });
    return { espumas, cobres };
  }, [JSON.stringify(pontos)]); // eslint-disable-line react-hooks/exhaustive-deps
  const fluxoEm = dados.fluxoEm !== undefined ? Number(dados.fluxoEm) : undefined;
  const faixa = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 8;
    const g = c.getContext('2d')!;
    const grad = g.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, 'rgba(30,30,30,1)');
    grad.addColorStop(0.5, 'rgba(255,255,255,1)');
    grad.addColorStop(1, 'rgba(30,30,30,1)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 8);
    const tx = new THREE.CanvasTexture(c);
    tx.wrapS = THREE.RepeatWrapping;
    tx.repeat.set(1.5, 1);
    return tx;
  }, []);
  const ativo = fluxoEm !== undefined && t >= fluxoEm;
  if (ativo) faixa.offset.x = -(t - fluxoEm!) * 0.9;
  const forca = ativo ? prog(t, fluxoEm!, 0.4) * 1.1 : 0;
  return (
    <group>
      {espumas.map((g, i) => (
        <mesh key={i} geometry={g} castShadow receiveShadow>
          <meshStandardMaterial color="#1d1d1f" roughness={0.85} emissive={String(dados.fluxoCor ?? '#ff7a2a')} emissiveMap={faixa} emissiveIntensity={forca} />
        </mesh>
      ))}
      {cobres.map((g, i) => (
        <mesh key={i} geometry={g}>
          <MatReal c="#c47a4a" metal={1} rug={0.3} />
        </mesh>
      ))}
    </group>
  );
};

// ======================= CONTROLE REMOTO =======================
// 5 × 17 × 1,8 cm, branco, deitado (comprimento em z, topo da tela para -z). dados: visor [{em, valor}].
const Controle: React.FC<PropsModelo> = ({ t, dados }) => {
  const corpo = useMemo(() => caixaArredondada(0.05, 0.17, 0.018, 0.014, 0.004), []);
  const botao = useMemo(() => caixaArredondada(0.011, 0.007, 0.004, 0.0025, 0.001), []);
  const num = Math.round(valorEm(dados.visor as Chave[], t, 23));
  const lcd = useCanvasTextura(256, 160, String(num), (g, w, h) => {
    g.fillStyle = '#b7c0ad';
    g.fillRect(0, 0, w, h);
    const cor = '#20251f';
    const s = String(num);
    digito(g, s[0], 50, 30, 58, 100, cor, 'rgba(32,37,31,0.06)');
    digito(g, s[1], 122, 30, 58, 100, cor, 'rgba(32,37,31,0.06)');
    g.fillStyle = cor;
    g.font = fonteCanvas(34, 'Inter', '700');
    g.fillText('°C', 192, 62);
    // floco de neve (modo frio)
    g.strokeStyle = cor;
    g.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      g.beginPath();
      g.moveTo(24 + Math.cos(a) * 12, 40 + Math.sin(a) * 12);
      g.lineTo(24 - Math.cos(a) * 12, 40 - Math.sin(a) * 12);
      g.stroke();
    }
    // ventilador (barrinhas)
    for (let i = 0; i < 3; i++) g.fillRect(200 + i * 12, 120 - i * 10, 8, 14 + i * 10);
  });
  return (
    <group position={[0, 0.009, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh geometry={corpo} castShadow receiveShadow>
        <MatReal c="#f4f4f1" rug={0.32} verniz={0.4} />
      </mesh>
      <mesh position={[0, 0.045, 0.0092]}>
        <planeGeometry args={[0.038, 0.026]} />
        <MatReal c="#ffffff" mapa={lcd} rug={0.25} />
      </mesh>
      {/* setas (para cima e para baixo), liga e botões menores */}
      {[0.012, -0.004].map((y, i) => (
        <mesh key={y} position={[0.012, y, 0.0095]} rotation={[0, 0, i ? Math.PI : 0]}>
          <circleGeometry args={[0.0055, 3]} />
          <MatReal c="#5d6266" rug={0.5} />
        </mesh>
      ))}
      <mesh position={[-0.012, 0.004, 0.0095]}>
        <circleGeometry args={[0.0065, 24]} />
        <MatReal c="#c9564a" rug={0.4} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} geometry={botao} position={[-0.014 + (i % 3) * 0.014, -0.025 - Math.floor(i / 3) * 0.013, 0.0095]}>
          <MatReal c="#dcdedb" rug={0.4} />
        </mesh>
      ))}
    </group>
  );
};

// ======================= TERMÔMETRO DE PAREDE =======================
// Placa 12 × 44 cm com escala de 16 a 36 °C e coluna vermelha num tubo de vidro. A placa olha para +z.
// dados: valores [{em, valor}] (desliza entre eles).
const T_MIN = 16;
const T_MAX = 36;
const Termometro: React.FC<PropsModelo> = ({ t, dados }) => {
  const W = 0.12;
  const H = 0.44;
  const valor = liso(dados.valores as Chave[], t, 30);
  const y0 = -H / 2 + 0.07; // 16 °C
  const y1 = H / 2 - 0.05; // 36 °C
  const yv = y0 + ((Math.min(T_MAX, Math.max(T_MIN, valor)) - T_MIN) / (T_MAX - T_MIN)) * (y1 - y0);
  const escala = useCanvasTextura(240, 880, 'escala', (g, w, h) => {
    g.fillStyle = '#f3ece0';
    g.fillRect(0, 0, w, h);
    const py = (v: number) => h * (1 - ((v - T_MIN) / (T_MAX - T_MIN)) * ((y1 - y0) / H) - (y0 + H / 2) / H);
    g.fillStyle = '#2b2622';
    g.textAlign = 'right';
    g.textBaseline = 'middle';
    for (let v = T_MIN; v <= T_MAX; v++) {
      const y = py(v);
      const grande = v % 2 === 0;
      g.fillRect(w * 0.6, y - 2, grande ? 46 : 26, 4);
      if (grande) {
        g.font = fonteCanvas(40, 'Inter', '700');
        g.fillStyle = v >= 30 ? '#c0583a' : v <= 20 ? '#3c7fa6' : '#2b2622';
        g.fillText(String(v), w * 0.52, y);
        g.fillStyle = '#2b2622';
      }
    }
    g.font = fonteCanvas(36, 'Inter', '800');
    g.textAlign = 'center';
    g.fillText('°C', w / 2, h - 40);
  });
  return (
    <group position={[0, H / 2, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[W, H, 0.012]} />
        <MatReal c="#ffffff" rug={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.0065]}>
        <planeGeometry args={[W - 0.006, H - 0.006]} />
        <MatReal c="#ffffff" mapa={escala} rug={0.6} />
      </mesh>
      <group position={[0.022, 0, 0.016]}>
        <mesh position={[0, (y0 + y1) / 2 + 0.01, 0]}>
          <cylinderGeometry args={[0.0065, 0.0065, y1 - y0 + 0.04, 16]} />
          <MatReal c="#eef3f3" rug={0.05} opac={0.35} vidro />
        </mesh>
        <mesh position={[0, (y0 - 0.02 + yv) / 2, 0]}>
          <cylinderGeometry args={[0.0032, 0.0032, yv - y0 + 0.02, 12]} />
          <MatReal c="#d23a2a" rug={0.3} emissivo="#a01a10" forcaEmissivo={0.3} />
        </mesh>
        <mesh position={[0, y0 - 0.03, 0]}>
          <sphereGeometry args={[0.012, 20, 14]} />
          <MatReal c="#d23a2a" rug={0.2} emissivo="#a01a10" forcaEmissivo={0.3} />
        </mesh>
      </group>
    </group>
  );
};

// ======================= MEDIDOR DE LUZ =======================
// Caixa 20 × 30 × 12 cm com janela de vidro, mostrador com "kWh", contador e o disco que gira.
// Olha para +z. dados: velocidade (voltas por segundo), leitura (kWh no começo da cena).
const Medidor: React.FC<PropsModelo> = ({ t, dados }) => {
  const W = 0.2;
  const H = 0.3;
  const D = 0.12;
  const vel = Number(dados.velocidade ?? 0.5);
  const leitura0 = Number(dados.leitura ?? 4821);
  const corpo = useMemo(() => caixaArredondada(W, H, D, 0.02, 0.004), []);
  const leitura = leitura0 + Math.floor(t * vel * 2);
  const face = useCanvasTextura(400, 360, String(leitura), (g, w, h) => {
    g.fillStyle = '#f4f1ea';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2b2622';
    g.textAlign = 'center';
    g.font = fonteCanvas(34, 'Inter', '800');
    g.fillText('kWh', w / 2, 48);
    // contador de rolinhos
    const s = String(leitura).padStart(5, '0');
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i === 4 ? '#b8452f' : '#1e1c1a';
      g.fillRect(60 + i * 58, 80, 50, 70);
      g.fillStyle = '#f4f1ea';
      g.font = fonteCanvas(52, 'Inter', '700');
      g.fillText(s[i], 85 + i * 58, 133);
    }
    g.fillStyle = '#6a645c';
    g.font = fonteCanvas(22, 'Inter', '600');
    g.fillText('MEDIDOR DE ENERGIA', w / 2, 200);
    // fenda do disco
    g.fillStyle = '#1e1c1a';
    caixaRedonda(g, 60, 240, w - 120, 50, 10);
    g.fill();
  });
  const ang = (t * vel * Math.PI * 2) % (Math.PI * 2);
  return (
    <group position={[0, H / 2, 0]}>
      <mesh geometry={corpo} castShadow receiveShadow>
        <MatReal c="#4a4f4c" rug={0.55} metal={0.2} />
      </mesh>
      <mesh position={[0, 0.03, D / 2 + 0.002]}>
        <planeGeometry args={[W - 0.03, H * 0.62]} />
        <MatReal c="#ffffff" mapa={face} rug={0.5} />
      </mesh>
      {/* disco de alumínio, deitado, aparecendo pela fenda; a marca preta gira */}
      <group position={[0, -0.048, D / 2 - 0.035]} rotation={[0, ang, 0]}>
        <mesh>
          <cylinderGeometry args={[0.07, 0.07, 0.003, 48]} />
          <MatReal c="#d9dcdd" metal={1} rug={0.25} />
        </mesh>
        <mesh position={[0.06, 0.002, 0]}>
          <boxGeometry args={[0.02, 0.003, 0.012]} />
          <MatReal c="#151515" rug={0.6} />
        </mesh>
      </group>
      {/* tampa de vidro */}
      <mesh position={[0, 0, D / 2 + 0.012]} renderOrder={2}>
        <boxGeometry args={[W - 0.02, H - 0.03, 0.004]} />
        <MatReal c="#e8f0f0" rug={0.04} opac={0.18} vidro />
      </mesh>
    </group>
  );
};

// ======================= CASA EM CORTE (CASA DE BONECAS) =======================
// Dois quartos iguais lado a lado, sem a parede da frente (+z). Centro no meio dos dois quartos.
// Cada quarto: 4 m de largura, 3,5 m de fundo, pé-direito 3 m (piso em y = 0,2). Janela na parede de fora
// de cada quarto. Telhado de barro de duas águas, cortado na frente. dados: embacaEm (a janela do quarto
// da esquerda embaça), cores.
export const CASA = { larg: 4, fundo: 3.5, piso: 0.2, pe: 3.0, e: 0.15 };
const CasaCorte: React.FC<PropsModelo> = ({ t, dados }) => {
  const { larg, fundo, piso, pe, e } = CASA;
  const xo = larg + e; // face de fora das paredes laterais = ±(larg + 1,5 e)
  const zf = fundo / 2;
  const topo = piso + pe;
  const tx = useMemo(() => {
    const parede = texturaProcedural('reboco', '#efe2cc').clone();
    parede.repeat.set(3, 2);
    parede.needsUpdate = true;
    const dentro = texturaProcedural('reboco', '#f3ebde').clone();
    dentro.repeat.set(2, 2);
    dentro.needsUpdate = true;
    const taco = texturaProcedural('taco', '#c49464').clone();
    taco.repeat.set(2, 1.75);
    taco.needsUpdate = true;
    const telha = texturaProcedural('telha', '#b8603e').clone();
    telha.repeat.set(6, 2.4);
    telha.needsUpdate = true;
    return { parede, dentro, taco, telha };
  }, []);
  const embaca = dados.embacaEm !== undefined ? prog(t, Number(dados.embacaEm), 1.6) : 0;
  const caixa = (key: string, pos: V3, tam: V3, mat: React.ReactNode) => (
    <mesh key={key} position={pos} castShadow receiveShadow>
      <boxGeometry args={tam} />
      {mat}
    </mesh>
  );
  const reboco = <MatReal c="#ffffff" mapa={tx.parede} rug={0.9} />;
  const interno = <MatReal c="#ffffff" mapa={tx.dentro} rug={0.92} />;
  // janela: vão em z de -0,55 a 0,65, y de 1,15 a 2,25 (a partir do chão)
  const jz0 = -0.55;
  const jz1 = 0.65;
  const jy0 = 1.15;
  const jy1 = 2.25;
  const paredeLateral = (lado: number) => {
    const x = lado * (larg + e / 2 + e / 2);
    return (
      <group key={lado}>
        {caixa(`l${lado}a`, [x, piso + jy0 / 2, 0], [e, jy0, fundo + e], reboco)}
        {caixa(`l${lado}b`, [x, (piso + jy1 + topo) / 2, 0], [e, topo - piso - jy1, fundo + e], reboco)}
        {caixa(`l${lado}c`, [x, piso + (jy0 + jy1) / 2, (-zf - e / 2 + jz0) / 2], [e, jy1 - jy0, jz0 + zf + e / 2], reboco)}
        {caixa(`l${lado}d`, [x, piso + (jy0 + jy1) / 2, (jz1 + zf) / 2], [e, jy1 - jy0, zf - jz1], reboco)}
        {/* batente e vidro */}
        {caixa(`l${lado}e`, [x, piso + jy0 - 0.03, (jz0 + jz1) / 2], [e + 0.08, 0.06, jz1 - jz0 + 0.1], <MatReal c="#f4efe6" rug={0.6} />)}
        {caixa(`l${lado}f`, [x, piso + (jy0 + jy1) / 2, (jz0 + jz1) / 2], [0.04, jy1 - jy0, 0.04], <MatReal c="#f4efe6" rug={0.6} />)}
        <mesh position={[x, piso + (jy0 + jy1) / 2, (jz0 + jz1) / 2]} rotation={[0, Math.PI / 2, 0]} renderOrder={2}>
          <planeGeometry args={[jz1 - jz0, jy1 - jy0]} />
          <MatReal c={lado < 0 && embaca > 0 ? '#eef2f2' : '#dceef2'} rug={lado < 0 ? 0.05 + embaca * 0.6 : 0.05} opac={0.18 + (lado < 0 ? embaca * 0.62 : 0)} vidro lados="dois" />
        </mesh>
      </group>
    );
  };
  // telhado: cumeeira em z = 0, a 1,4 m acima do teto; água de trás com beiral, a da frente cortada em z = zf
  const cume = topo + 0.1 + 1.4;
  const inclin = Math.atan2(1.4, zf + e + 0.5);
  const comprTras = (zf + e + 0.5) / Math.cos(inclin);
  const comprFrente = zf / Math.cos(inclin);
  const largTelhado = 2 * xo + 0.8;
  const empena = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-zf - e, 0);
    s.lineTo(zf, 0);
    s.lineTo(zf, 1.4 * (1 - zf / (zf + e + 0.5)));
    s.lineTo(0, 1.4);
    s.lineTo(-zf - e, 1.4 * (1 - (zf + e) / (zf + e + 0.5)));
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: false });
    g.translate(0, 0, -e / 2);
    g.rotateY(-Math.PI / 2);
    return g;
  }, [zf, e]);
  return (
    <group>
      {/* laje do piso e piso de taco */}
      {caixa('laje', [0, piso / 2, -e / 2], [2 * xo + e, piso, fundo + e], <MatReal c="#cfc5b4" rug={0.9} />)}
      <mesh position={[0, piso + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[2 * larg + e, fundo]} />
        <MatReal c="#ffffff" mapa={tx.taco} rug={0.55} verniz={0.2} />
      </mesh>
      {/* parede do fundo (por dentro e por fora) */}
      {caixa('fundo', [0, (piso + topo) / 2, -zf - e / 2], [2 * xo + e, pe, e], reboco)}
      <mesh position={[0, (piso + topo) / 2, -zf + 0.001]} receiveShadow>
        <planeGeometry args={[2 * larg + e, pe]} />
        {interno}
      </mesh>
      {/* parede do meio */}
      {caixa('meio', [0, (piso + topo) / 2, 0], [e, pe, fundo], interno)}
      {paredeLateral(-1)}
      {paredeLateral(1)}
      {/* rodapé */}
      {[-1, 1].map((l) => (
        <mesh key={l} position={[(l * (larg + e)) / 2, piso + 0.05, -zf + 0.012]}>
          <boxGeometry args={[larg, 0.1, 0.02]} />
          <MatReal c="#8a6a4c" rug={0.6} />
        </mesh>
      ))}
      {/* teto */}
      {caixa('teto', [0, topo + 0.05, -e / 2], [2 * xo + e, 0.1, fundo + e], <MatReal c="#f6f1e8" rug={0.9} />)}
      {/* empenas (triângulos laterais) */}
      {[-1, 1].map((l) => (
        <mesh key={l} geometry={empena} position={[l * (xo + e / 2 - e / 2), topo + 0.1, 0]} castShadow receiveShadow>
          {reboco}
        </mesh>
      ))}
      {/* águas do telhado */}
      <group position={[0, cume, 0]}>
        <mesh position={[0, -Math.sin(inclin) * comprTras / 2, -Math.cos(inclin) * comprTras / 2]} rotation={[inclin, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[largTelhado, 0.08, comprTras]} />
          <MatReal c="#ffffff" mapa={tx.telha} relevo={tx.telha} forcaRelevo={0.02} rug={0.75} />
        </mesh>
        <mesh position={[0, -Math.sin(inclin) * comprFrente / 2, Math.cos(inclin) * comprFrente / 2]} rotation={[-inclin, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[largTelhado, 0.08, comprFrente]} />
          <MatReal c="#ffffff" mapa={tx.telha} relevo={tx.telha} forcaRelevo={0.02} rug={0.75} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.09, 0.09, largTelhado, 12]} />
          <MatReal c="#a9543a" rug={0.7} />
        </mesh>
      </group>
    </group>
  );
};

// ======================= MURO DE TIJOLO =======================
// dados: largura (x), altura, espessura. Base no chão, centrado.
const Muro: React.FC<PropsModelo> = ({ dados }) => {
  const L = Number(dados.largura ?? 6);
  const A = Number(dados.altura ?? 1.5);
  const E = Number(dados.espessura ?? 0.18);
  const tx = useMemo(() => {
    const t = texturaProcedural('tijolo', '#ad7a62').clone();
    t.repeat.set(L / 1.1, A / 0.55);
    t.needsUpdate = true;
    return t;
  }, [L, A]);
  return (
    <group>
      <mesh position={[0, A / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[L, A, E]} />
        <MatReal c="#ffffff" mapa={tx} relevo={tx} forcaRelevo={0.015} rug={0.9} />
      </mesh>
      <mesh position={[0, A + 0.03, 0]} castShadow receiveShadow>
        <boxGeometry args={[L + 0.04, 0.06, E + 0.06]} />
        <MatReal c="#cfc8bb" rug={0.85} />
      </mesh>
    </group>
  );
};

// ======================= CORTINA, QUADRO, VENTILADOR, COBERTOR =======================
const Cortina: React.FC<PropsModelo> = ({ cor, dados }) => {
  const L = Number(dados.largura ?? 0.6);
  const A = Number(dados.altura ?? 2.2);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(L, A, 40, 4);
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / L) * Math.PI * 9) * 0.035);
    g.computeVertexNormals();
    return g;
  }, [L, A]);
  return (
    <group>
      <mesh geometry={geo} position={[0, A / 2, 0]} castShadow receiveShadow>
        <MatReal c={cor('principal', '#d9c7a7')} rug={0.95} lados="dois" />
      </mesh>
      <mesh position={[0, A + 0.03, 0.03]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.012, 0.012, L + 0.2, 10]} />
        <MatReal c="#6b5a48" metal={0.5} rug={0.4} />
      </mesh>
    </group>
  );
};

const Quadro: React.FC<PropsModelo> = ({ dados }) => {
  const L = Number(dados.largura ?? 0.7);
  const A = Number(dados.altura ?? 0.5);
  const tela = useCanvasTextura(420, 300, String(dados.semente ?? 1), (g, w, h) => {
    // paisagem simples: céu, morros e sol
    const ceu = g.createLinearGradient(0, 0, 0, h);
    ceu.addColorStop(0, '#e9cfae');
    ceu.addColorStop(1, '#f4e6d2');
    g.fillStyle = ceu;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#d9894f';
    g.beginPath();
    g.arc(w * 0.7, h * 0.35, 34, 0, Math.PI * 2);
    g.fill();
    const morro = (cor: string, base: number, amp: number, fase: number) => {
      g.fillStyle = cor;
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 10) g.lineTo(x, base + Math.sin(x / 60 + fase) * amp);
      g.lineTo(w, h);
      g.fill();
    };
    morro('#a8a477', h * 0.62, 18, 1);
    morro('#7f8a5c', h * 0.75, 14, 3);
    morro('#5f6a45', h * 0.88, 10, 5);
  });
  return (
    <group position={[0, A / 2, 0]}>
      <mesh castShadow>
        <boxGeometry args={[L + 0.06, A + 0.06, 0.03]} />
        <MatReal c="#6e5139" rug={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.016]}>
        <planeGeometry args={[L, A]} />
        <MatReal c="#ffffff" mapa={tela} rug={0.8} />
      </mesh>
    </group>
  );
};

const Ventilador: React.FC<PropsModelo> = () => (
  <group>
    <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.17, 0.19, 0.04, 32]} />
      <MatReal c="#efefec" rug={0.35} />
    </mesh>
    <mesh position={[0, 0.5, 0]} castShadow>
      <cylinderGeometry args={[0.018, 0.018, 0.95, 12]} />
      <MatReal c="#d9d9d5" metal={0.6} rug={0.3} />
    </mesh>
    <group position={[0, 1.02, 0]}>
      <mesh position={[0, 0, -0.1]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.07, 0.14, 20]} />
        <MatReal c="#efefec" rug={0.35} />
      </mesh>
      {[0.05, 0.12, 0.19, 0.24].map((r) => (
        <mesh key={r} position={[0, 0, 0.02]}>
          <torusGeometry args={[r, 0.003, 6, 48]} />
          <MatReal c="#cfd0cc" metal={0.6} rug={0.3} />
        </mesh>
      ))}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 0, -0.01]} rotation={[0, 0, (i * Math.PI * 2) / 3 + 0.4]} scale={[1, 0.38, 0.05]} castShadow>
          <sphereGeometry args={[0.11, 16, 10]} />
          <MatReal c="#9fc7d6" rug={0.3} opac={0.85} />
        </mesh>
      ))}
    </group>
  </group>
);

const Cobertor: React.FC<PropsModelo> = ({ cor }) => {
  const bolas = useMemo(() => {
    const r = semente(17);
    return Array.from({ length: 9 }, () => [(r() - 0.5) * 0.9, 0.08 + r() * 0.12, (r() - 0.5) * 0.7, 0.22 + r() * 0.14] as const);
  }, []);
  return (
    <group>
      {bolas.map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y, z]} scale={[s * 1.6, s * 0.6, s * 1.3]} castShadow receiveShadow>
          <sphereGeometry args={[1, 20, 14]} />
          <MatReal c={cor('principal', i % 3 ? '#c8b28f' : '#b89c76')} rug={1} />
        </mesh>
      ))}
    </group>
  );
};

// ======================= PARTÍCULAS DE AR =======================
// Fluxo de pontinhos de uma região para um ponto (calor sendo puxado) ou saindo de um ponto (ar frio,
// ar quente). dados: de [x,y,z], para [x,y,z], espalha (m), quantidade, cor, velocidade (viagens/s),
// ondula (m), tamanho (px), comecaEm, paraEm. Coordenadas do palco (posição do objeto em 0).
const Particulas: React.FC<PropsModelo> = ({ t, dados }) => {
  const de = (dados.de as V3) ?? [0, 1, 0];
  const para = (dados.para as V3) ?? [0, 2, 0];
  const n = Number(dados.quantidade ?? 60);
  const espalha = Number(dados.espalha ?? 0.4);
  const espalhaFim = Number(dados.espalhaFim ?? 0.05);
  const vel = Number(dados.velocidade ?? 0.6);
  const ondula = Number(dados.ondula ?? 0.05);
  const tam = Number(dados.tamanho ?? 9);
  const comeca = Number(dados.comecaEm ?? 0);
  const para_ = dados.paraEm !== undefined ? Number(dados.paraEm) : 1e9;
  const base = useMemo(() => {
    const r = semente(31 + n);
    return Array.from({ length: n }, () => [r(), (r() - 0.5) * 2, (r() - 0.5) * 2, (r() - 0.5) * 2, r() * 6.28, (r() - 0.5) * 2, (r() - 0.5) * 2, (r() - 0.5) * 2]);
  }, [n]);
  const { geo, mat } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('alfa', new THREE.BufferAttribute(new Float32Array(n), 1));
    const c = new THREE.Color(String(dados.cor ?? '#ff8a3d'));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { cor: { value: c }, tam: { value: tam } },
      vertexShader: `
        attribute float alfa; varying float a; uniform float tam;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(tam * 6.0 / -mv.z, 2.0, tam * 1.6);
          a = alfa;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        varying float a; uniform vec3 cor;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          float k = (1.0 - smoothstep(0.2, 1.0, r)) * a;
          gl_FragColor = vec4(cor, k);
        }`,
    });
    return { geo, mat };
  }, [n, tam, dados.cor]); // eslint-disable-line react-hooks/exhaustive-deps
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const alfa = geo.getAttribute('alfa') as THREE.BufferAttribute;
  const liga = prog(t, comeca, 0.4) * (1 - prog(t, para_, 0.5));
  base.forEach(([fase, ax, ay, az, f, bx, by, bz], i) => {
    const p = (((t - comeca) * vel + fase) % 1 + 1) % 1;
    const sx = de[0] + ax * espalha;
    const sy = de[1] + ay * espalha * 0.5;
    const sz = de[2] + az * espalha;
    const ex = para[0] + bx * espalhaFim;
    const ey = para[1] + by * espalhaFim;
    const ez = para[2] + bz * espalhaFim;
    const w = Math.sin(p * 9 + f + t * 2) * ondula;
    pos.setXYZ(i, sx + (ex - sx) * p + w, sy + (ey - sy) * p + Math.cos(p * 7 + f) * ondula * 0.6, sz + (ez - sz) * p + w * 0.5);
    alfa.setX(i, liga * Math.sin(Math.PI * p) * 0.9);
  });
  pos.needsUpdate = true;
  alfa.needsUpdate = true;
  return <points geometry={geo} material={mat} frustumCulled={false} />;
};

// ======================= CAMA DE CASAL, TAPETE E LUZ =======================
// Cama 1,6 × 2,1 m: cabeceira de madeira (atrás, -z), colchão, colcha e dois travesseiros.
// A colcha fica a ~0,54 m do chão (o controle remoto deitado nela vai em y = base + 0,545).
const Cama: React.FC<PropsModelo> = ({ cor }) => {
  const colchao = useMemo(() => caixaArredondada(1.56, 2.0, 0.24, 0.08, 0.03), []);
  const travesseiro = useMemo(() => caixaArredondada(0.62, 0.4, 0.13, 0.06, 0.04), []);
  const madeira = '#8f6845';
  const colcha = cor('principal', '#c9b48f');
  return (
    <group>
      <mesh position={[0, 0.17, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.64, 0.22, 2.08]} />
        <MatReal c={madeira} rug={0.55} />
      </mesh>
      {[[-0.76, -1.0], [0.76, -1.0], [-0.76, 1.0], [0.76, 1.0]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.03, z]} castShadow>
          <boxGeometry args={[0.07, 0.06, 0.07]} />
          <MatReal c={madeira} rug={0.55} />
        </mesh>
      ))}
      <mesh position={[0, 0.62, -1.06]} castShadow receiveShadow>
        <boxGeometry args={[1.7, 0.95, 0.07]} />
        <MatReal c={madeira} rug={0.5} />
      </mesh>
      <mesh geometry={colchao} position={[0, 0.39, 0.02]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <MatReal c="#f4f0e8" rug={0.9} />
      </mesh>
      {/* colcha: cobre o colchão e cai um pouco nas laterais */}
      <mesh position={[0, 0.505, 0.3]} castShadow receiveShadow>
        <boxGeometry args={[1.64, 0.05, 1.42]} />
        <MatReal c={colcha} rug={1} />
      </mesh>
      {[-0.83, 0.83].map((x) => (
        <mesh key={x} position={[x, 0.41, 0.3]} castShadow>
          <boxGeometry args={[0.03, 0.22, 1.42]} />
          <MatReal c={colcha} rug={1} />
        </mesh>
      ))}
      <mesh position={[0, 0.41, 1.02]} castShadow>
        <boxGeometry args={[1.69, 0.22, 0.03]} />
        <MatReal c={colcha} rug={1} />
      </mesh>
      {/* dobra do lençol */}
      <mesh position={[0, 0.535, -0.42]} castShadow>
        <boxGeometry args={[1.6, 0.03, 0.18]} />
        <MatReal c="#efe9dc" rug={1} />
      </mesh>
      {[-0.4, 0.4].map((x) => (
        <mesh key={x} geometry={travesseiro} position={[x, 0.58, -0.78]} rotation={[-Math.PI / 2 + 0.25, 0, 0]} castShadow>
          <MatReal c="#f7f3ea" rug={0.95} />
        </mesh>
      ))}
    </group>
  );
};

const Tapete: React.FC<PropsModelo> = ({ cor, dados }) => {
  const r = Number(dados.raio ?? 0.9);
  return (
    <group>
      <mesh position={[0, 0.008, 0]} receiveShadow>
        <cylinderGeometry args={[r, r, 0.016, 64]} />
        <MatReal c={cor('principal', '#cdb892')} rug={1} />
      </mesh>
      <mesh position={[0, 0.017, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[r * 0.8, r * 0.86, 64]} />
        <MatReal c="#a98d66" rug={1} />
      </mesh>
    </group>
  );
};

/** Luz de ambiente quente (lâmpada) para clarear o interior. dados: forca, cor, alcance. */
const LuzPonto: React.FC<PropsModelo> = ({ dados }) => (
  <pointLight intensity={Number(dados.forca ?? 3)} color={String(dados.cor ?? '#ffe2b8')} distance={Number(dados.alcance ?? 6)} decay={1.6} />
);

export { Cama, Tapete, LuzPonto, Split, Condensadora, Canos, Controle, Termometro, Medidor, CasaCorte, Muro, Cortina, Quadro, Ventilador, Cobertor, Particulas };
