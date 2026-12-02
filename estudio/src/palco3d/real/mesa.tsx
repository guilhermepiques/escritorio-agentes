// Objetos de mesa (vídeo do 13º): moeda de R$ 1 bicolor, cofrinho, pote de vidro, tampa, calendário de mesa,
// holerite, recorte de jornal, tampo de madeira, parede com janela e objetos de apoio.
// MEDIDAS EM CENTÍMETROS (cena de perto): use "sombraArea" ~80 e câmera perto no palco.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import type { PropsModelo } from '../modelos';
import { MatReal, caixaArredondada, caixaRedonda, fonteCanvas, prog, useCanvasTextura } from './comum';
import { semente, texturaProcedural } from '../texturas';

type V3 = [number, number, number];
const G = (x: number) => (x * Math.PI) / 180;

// ======================= MOEDA DE R$ 1 =======================
// 27 mm de diâmetro, 1,95 mm de espessura. Anel dourado (bronze) e miolo prateado (aço),
// borda com serrilha intermitente, "1" em relevo no miolo e um desenho simples em relevo no anel.
const R_MOEDA = 1.35;
const R_MIOLO = 0.86;
const ESP_MOEDA = 0.195;

let cacheMoeda: { anel: THREE.ExtrudeGeometry; miolo: THREE.ExtrudeGeometry; relevo: THREE.CanvasTexture; cor: THREE.CanvasTexture } | null = null;
function pecasMoeda() {
  if (cacheMoeda) return cacheMoeda;
  const b = 0.018; // chanfro
  // anel com serrilha intermitente: 12 trechos serrilhados alternando com trechos lisos
  const forma = new THREE.Shape();
  const N = 480;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const trecho = Math.floor((i / N) * 24) % 2 === 0;
    const r = R_MOEDA - b - (trecho && i % 2 === 0 ? 0.016 : 0);
    if (i === 0) forma.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else forma.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const furo = new THREE.Path();
  furo.absarc(0, 0, R_MIOLO, 0, Math.PI * 2, true);
  forma.holes.push(furo);
  const anel = new THREE.ExtrudeGeometry(forma, { depth: ESP_MOEDA - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.8, bevelSegments: 2, curveSegments: 64 });
  anel.translate(0, 0, b);
  anel.rotateX(-Math.PI / 2);
  const formaMiolo = new THREE.Shape();
  formaMiolo.absarc(0, 0, R_MIOLO - 0.004 - b * 0.8, 0, Math.PI * 2, false);
  const miolo = new THREE.ExtrudeGeometry(formaMiolo, { depth: ESP_MOEDA - 2 * b - 0.01, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.8, bevelSegments: 2, curveSegments: 64 });
  miolo.translate(0, 0, b + 0.005);
  miolo.rotateX(-Math.PI / 2);
  // relevo desenhado: branco = alto
  const n = 512;
  const c = document.createElement('canvas');
  c.width = n;
  c.height = n;
  const g = c.getContext('2d')!;
  const cx = n / 2;
  const esc = n / (2 * R_MOEDA);
  g.fillStyle = '#6a6a6a';
  g.fillRect(0, 0, n, n);
  g.strokeStyle = '#ffffff';
  g.fillStyle = '#ffffff';
  // borda alta do anel e do miolo
  g.lineWidth = 0.07 * esc;
  g.beginPath();
  g.arc(cx, cx, (R_MOEDA - 0.06) * esc, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 0.05 * esc;
  g.beginPath();
  g.arc(cx, cx, (R_MIOLO - 0.06) * esc, 0, Math.PI * 2);
  g.stroke();
  // desenho simples no anel: raios curtos e pontinhos alternados
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const r1 = (R_MIOLO + 0.1) * esc;
    const r2 = (R_MOEDA - 0.16) * esc;
    if (i % 2 === 0) {
      g.lineWidth = 0.035 * esc;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r1, cx + Math.sin(a) * r1);
      g.lineTo(cx + Math.cos(a) * r2, cx + Math.sin(a) * r2);
      g.stroke();
    } else {
      g.beginPath();
      g.arc(cx + Math.cos(a) * (r1 + r2) / 2, cx + Math.sin(a) * (r1 + r2) / 2, 0.035 * esc, 0, Math.PI * 2);
      g.fill();
    }
  }
  // "1" no miolo e "REAL" embaixo
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = fonteCanvas(Math.round(0.95 * esc), 'Playfair Display', '700');
  g.fillText('1', cx, cx - 0.08 * esc);
  g.font = fonteCanvas(Math.round(0.17 * esc), 'Inter', '800');
  g.fillText('REAL', cx, cx + 0.5 * esc);
  // desgaste: ruído fino
  const r = semente(5);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},0.06)`;
    g.fillRect(r() * n, r() * n, 2, 2);
  }
  const relevo = new THREE.CanvasTexture(c);
  relevo.repeat.set(1 / (2 * R_MOEDA), 1 / (2 * R_MOEDA));
  relevo.offset.set(0.5, 0.5);
  // cor: o alto fica um pouco mais claro (polido), o fundo um pouco mais escuro (sujinho)
  const c2 = document.createElement('canvas');
  c2.width = n;
  c2.height = n;
  const g2 = c2.getContext('2d')!;
  g2.filter = 'blur(1px)';
  g2.drawImage(c, 0, 0);
  const img = g2.getImageData(0, 0, n, n);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 200 + (img.data[i] / 255) * 55;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
  }
  g2.putImageData(img, 0, 0);
  const cor = new THREE.CanvasTexture(c2);
  cor.colorSpace = THREE.SRGBColorSpace;
  cor.repeat.copy(relevo.repeat);
  cor.offset.copy(relevo.offset);
  cacheMoeda = { anel, miolo, relevo, cor };
  return cacheMoeda;
}

const Moeda: React.FC<PropsModelo> = ({ cor }) => {
  const m = pecasMoeda();
  return (
    <group>
      <mesh geometry={m.anel} castShadow receiveShadow>
        <MatReal attach="material-0" c={cor('anel', '#d6aa55')} metal={1} rug={0.3} mapa={m.cor} relevo={m.relevo} forcaRelevo={0.6} />
        <MatReal attach="material-1" c={cor('anel', '#d6aa55')} metal={1} rug={0.36} />
      </mesh>
      <mesh geometry={m.miolo} castShadow receiveShadow>
        <MatReal attach="material-0" c={cor('miolo', '#d3d6d9')} metal={1} rug={0.26} mapa={m.cor} relevo={m.relevo} forcaRelevo={0.6} />
        <MatReal attach="material-1" c={cor('miolo', '#d3d6d9')} metal={1} rug={0.3} />
      </mesh>
    </group>
  );
};

// ======================= COFRINHO DE PORQUINHO =======================
// Cerâmica terracota com verniz, ~17 cm de comprimento, focinho para +x, fenda em cima (ao longo de x).
const Cofrinho: React.FC<PropsModelo> = ({ cor }) => {
  const c = cor('principal', '#c2603f');
  const esc = '#3a2219';
  const cauda = useMemo(() => {
    const pts = Array.from({ length: 20 }, (_, i) => {
      const a = (i / 19) * Math.PI * 2.6;
      const r = 0.9 - i * 0.025;
      return new THREE.Vector3(-0.2 - i * 0.04, Math.sin(a) * r, Math.cos(a) * r);
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.22, 8, false);
  }, []);
  return (
    <group>
      {/* corpo */}
      <mesh position={[0, 7.6, 0]} scale={[1.32, 0.98, 1]} castShadow receiveShadow>
        <sphereGeometry args={[5.8, 48, 32]} />
        <MatReal c={c} rug={0.32} verniz={0.7} />
      </mesh>
      {/* focinho */}
      <mesh position={[7.4, 7.3, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[2.1, 2.35, 1.8, 32]} />
        <MatReal c={c} rug={0.32} verniz={0.7} />
      </mesh>
      <mesh position={[8.32, 7.3, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[2.0, 2.1, 0.08, 32]} />
        <MatReal c={cor('focinho', '#cf7457')} rug={0.3} verniz={0.7} />
      </mesh>
      {[-0.65, 0.65].map((z) => (
        <mesh key={z} position={[8.33, 7.3, z]} scale={[0.25, 1, 0.7]}>
          <sphereGeometry args={[0.42, 16, 12]} />
          <MatReal c={esc} rug={0.6} />
        </mesh>
      ))}
      {/* olhos */}
      {[-2.1, 2.1].map((z) => (
        <mesh key={z} position={[6.35, 9.6, z]}>
          <sphereGeometry args={[0.42, 16, 12]} />
          <MatReal c="#1b1512" rug={0.12} verniz={1} />
        </mesh>
      ))}
      {/* orelhas */}
      {[-2.6, 2.6].map((z) => (
        <mesh key={z} position={[4.4, 12.4, z]} rotation={[z > 0 ? 0.35 : -0.35, 0, -0.35]} scale={[1, 1, 0.45]} castShadow>
          <coneGeometry args={[1.5, 2.6, 24]} />
          <MatReal c={c} rug={0.32} verniz={0.7} />
        </mesh>
      ))}
      {/* patas */}
      {[
        [4.2, -3],
        [4.2, 3],
        [-4.2, -3],
        [-4.2, 3],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 1.4, z]} castShadow receiveShadow>
          <cylinderGeometry args={[1.35, 1.2, 2.8, 24]} />
          <MatReal c={c} rug={0.32} verniz={0.7} />
        </mesh>
      ))}
      {/* rabinho enrolado */}
      <mesh geometry={cauda} position={[-7.4, 8.4, 0]} castShadow>
        <MatReal c={c} rug={0.32} verniz={0.7} />
      </mesh>
      {/* fenda: borda alta + abertura escura, ao longo de x, no topo */}
      <mesh position={[-0.6, 13.15, 0]} castShadow>
        <boxGeometry args={[4.0, 0.5, 1.0]} />
        <MatReal c={c} rug={0.3} verniz={0.7} />
      </mesh>
      <mesh position={[-0.6, 13.42, 0]}>
        <boxGeometry args={[3.3, 0.04, 0.38]} />
        <MatReal c="#120b08" rug={0.9} />
      </mesh>
    </group>
  );
};

// ======================= POTE DE VIDRO E TAMPA =======================
// Pote: raio 4 cm, 9,5 cm de altura, boca com rosca. A tampa é outro objeto (para abrir e fechar).
const Pote: React.FC<PropsModelo> = ({ cor }) => {
  const vidro = cor('principal', '#e6f1ee');
  const lateral = useMemo(() => {
    const pts = [
      new THREE.Vector2(3.6, 0),
      new THREE.Vector2(3.95, 0.25),
      new THREE.Vector2(4.0, 1),
      new THREE.Vector2(4.0, 8.0),
      new THREE.Vector2(3.7, 8.5),
      new THREE.Vector2(3.6, 9.5),
      new THREE.Vector2(3.45, 9.5),
      new THREE.Vector2(3.5, 8.5),
      new THREE.Vector2(3.82, 8.0),
      new THREE.Vector2(3.82, 1),
      new THREE.Vector2(3.6, 0.6),
      new THREE.Vector2(0, 0.6),
    ];
    return new THREE.LatheGeometry(pts, 64);
  }, []);
  return (
    <group>
      <mesh geometry={lateral} renderOrder={2}>
        <MatReal c={vidro} rug={0.04} opac={0.24} vidro lados="dois" />
      </mesh>
      {[8.85, 9.15].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={2}>
          <torusGeometry args={[3.62, 0.06, 8, 64]} />
          <MatReal c={vidro} rug={0.05} opac={0.4} vidro />
        </mesh>
      ))}
      {/* fundo grosso de vidro (um pouco verde, como vidro de verdade) */}
      <mesh position={[0, 0.3, 0]} renderOrder={1}>
        <cylinderGeometry args={[3.7, 3.6, 0.6, 48]} />
        <MatReal c="#cfe3dc" rug={0.05} opac={0.4} vidro />
      </mesh>
    </group>
  );
};

let cacheRisca: THREE.CanvasTexture | null = null;
function riscasTampa() {
  if (cacheRisca) return cacheRisca;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 16;
  const g = c.getContext('2d')!;
  for (let x = 0; x < 256; x += 4) {
    g.fillStyle = x % 8 === 0 ? '#ffffff' : '#404040';
    g.fillRect(x, 0, 4, 16);
  }
  cacheRisca = new THREE.CanvasTexture(c);
  cacheRisca.wrapS = THREE.RepeatWrapping;
  cacheRisca.repeat.set(6, 1);
  return cacheRisca;
}

const Tampa: React.FC<PropsModelo> = ({ cor }) => {
  const c = cor('principal', '#cdb07a');
  return (
    <group>
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[4.08, 4.08, 1.1, 96, 1, true]} />
        <MatReal c={c} metal={1} rug={0.3} relevo={riscasTampa()} forcaRelevo={0.3} lados="dois" />
      </mesh>
      <mesh position={[0, 1.08, 0]} castShadow>
        <cylinderGeometry args={[4.0, 4.08, 0.08, 96]} />
        <MatReal c={c} metal={1} rug={0.24} />
      </mesh>
      <mesh position={[0, 1.16, 0]}>
        <cylinderGeometry args={[3.3, 3.5, 0.1, 96]} />
        <MatReal c={c} metal={1} rug={0.2} />
      </mesh>
      {/* vedação clara por dentro da tampa (vista de baixo quando ela abre) */}
      <mesh position={[0, 1.0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[4.0, 64]} />
        <MatReal c="#e6dcc6" rug={0.6} />
      </mesh>
    </group>
  );
};

// ======================= CALENDÁRIO DE MESA (DEZEMBRO 2026) =======================
// Cavalete de papelão (18 x 15 cm), folha da frente inclinada 14°, espiral no alto.
// Ponto da folha (u da esquerda p/ direita, v de baixo p/ cima): ver calPonto no gerador.
export const CAL = { L: 18, A: 15, INCL: 14, grade: { u0: 0.06, u1: 0.94, v0: 0.06, v1: 0.64 } };

const Calendario: React.FC<PropsModelo> = () => {
  const { L, A, INCL } = CAL;
  const tx = useCanvasTextura(1080, 900, 'dez-2026', (g, w, h) => {
    g.fillStyle = '#f7f2e8';
    g.fillRect(0, 0, w, h);
    // cabeçalho
    g.fillStyle = '#c0583a';
    g.fillRect(0, 0, w, h * 0.2);
    g.fillStyle = '#fbf4ea';
    g.textBaseline = 'middle';
    g.font = fonteCanvas(96, 'Inter', '800');
    g.textAlign = 'left';
    g.fillText('DEZEMBRO', w * 0.06, h * 0.105);
    g.font = fonteCanvas(70, 'Inter', '400');
    g.textAlign = 'right';
    g.fillText('2026', w * 0.94, h * 0.105);
    // dias da semana
    const { u0, u1, v0, v1 } = CAL.grade;
    const cw = ((u1 - u0) * w) / 7;
    const dias = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
    g.textAlign = 'center';
    g.font = fonteCanvas(44, 'Inter', '700');
    dias.forEach((d, i) => {
      g.fillStyle = i === 0 ? '#c0583a' : '#6b6259';
      g.fillText(d, u0 * w + cw * (i + 0.5), h * (1 - 0.7));
    });
    // grade: dezembro de 2026 começa numa terça
    const rh = ((v1 - v0) * h) / 5;
    const topo = h * (1 - v1);
    g.strokeStyle = '#ddd3c4';
    g.lineWidth = 2;
    for (let k = 0; k <= 5; k++) {
      g.beginPath();
      g.moveTo(u0 * w, topo + rh * k);
      g.lineTo(u1 * w, topo + rh * k);
      g.stroke();
    }
    g.font = fonteCanvas(62, 'Inter', '600');
    for (let d = 1; d <= 31; d++) {
      const pos = d + 1; // terça = coluna 2
      const col = pos % 7;
      const lin = Math.floor(pos / 7);
      g.fillStyle = col === 0 ? '#c0583a' : '#2b2622';
      g.fillText(String(d), u0 * w + cw * (col + 0.5), topo + rh * (lin + 0.52));
    }
  });
  const cosI = Math.cos(G(INCL));
  const sinI = Math.sin(G(INCL));
  const alt = A * cosI;
  const fundo = A * sinI;
  const espiral = useMemo(() => Array.from({ length: 24 }, (_, i) => -L / 2 + 0.8 + (i * (L - 1.6)) / 23), [L]);
  return (
    <group>
      {/* folha da frente (bloco de folhas) */}
      <group position={[0, alt / 2, fundo / 2]} rotation={[-G(INCL), 0, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[L, A, 0.25]} />
          <MatReal c="#efe7da" rug={0.9} />
        </mesh>
        <mesh position={[0, 0, 0.13]}>
          <planeGeometry args={[L - 0.1, A - 0.1]} />
          <MatReal c="#ffffff" mapa={tx} rug={0.85} />
        </mesh>
      </group>
      {/* costas de papelão */}
      <mesh position={[0, alt / 2, -fundo / 2]} rotation={[G(INCL), 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[L, A, 0.3]} />
        <MatReal c="#8e7f6c" rug={0.95} />
      </mesh>
      {/* espiral */}
      {espiral.map((x) => (
        <mesh key={x} position={[x, alt + 0.05, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
          <torusGeometry args={[0.38, 0.06, 8, 20]} />
          <MatReal c="#3b3a38" metal={1} rug={0.3} />
        </mesh>
      ))}
    </group>
  );
};

// ======================= HOLERITE =======================
// Folha 21 x 29,7 cm deitada na mesa, cabeçalho cinza e linhas impressas. dados.linhas:
//  [{ rotulo, valor, cor, em?, valorEm? }] — "em": a linha inteira se escreve nesse tempo;
//  "valorEm": só o valor; sem nenhum dos dois: já impressa. Cada linha tem uma altura fixa (HOL.linha(i)).
export const HOL = { L: 21, C: 29.7, topo: 360, passo: 128, px: 50 };

type Linha = { rotulo: string; valor?: string; cor?: string; em?: number; valorEm?: number; riscadaEm?: number };

const Holerite: React.FC<PropsModelo> = ({ t, dados }) => {
  const linhas = (dados.linhas as Linha[]) ?? [];
  const W = HOL.L * HOL.px;
  const H = Math.round(HOL.C * HOL.px);
  // a chave muda só enquanto alguma linha está se escrevendo
  const estados = linhas.map((l) => [l.em !== undefined ? Math.round(prog(t, l.em, 0.5) * 20) : 20, l.valorEm !== undefined ? Math.round(prog(t, l.valorEm, 0.5) * 20) : 20]);
  const tx = useCanvasTextura(W, H, JSON.stringify(estados) + JSON.stringify(linhas), (g) => {
    g.fillStyle = '#f7f5ef';
    g.fillRect(0, 0, W, H);
    const r = semente(9);
    for (let i = 0; i < 3000; i++) {
      g.fillStyle = `rgba(120,110,90,${r() * 0.05})`;
      g.fillRect(r() * W, r() * H, 2, 2);
    }
    // cabeçalho
    g.fillStyle = '#dcdad4';
    g.fillRect(40, 40, W - 80, 170);
    g.fillStyle = '#3d3a36';
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.font = fonteCanvas(44, 'Inter', '800');
    g.fillText('RECIBO DE PAGAMENTO', 70, 100);
    g.font = fonteCanvas(28, 'Inter', '400');
    g.fillText('Empresa Exemplo Ltda.  ·  dezembro de 2026', 70, 160);
    g.font = fonteCanvas(26, 'Inter', '700');
    g.fillStyle = '#7a756d';
    g.fillText('DESCRIÇÃO', 70, 275);
    g.textAlign = 'right';
    g.fillText('VALOR', W - 70, 275);
    g.strokeStyle = '#9c968c';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(60, 300);
    g.lineTo(W - 60, 300);
    g.stroke();
    linhas.forEach((l, i) => {
      const y = HOL.topo + i * HOL.passo + 30;
      const [pl, pv] = estados[i];
      const pLinha = pl / 20;
      const pValor = pv / 20;
      if (pLinha <= 0) return;
      g.save();
      // a linha se escreve da esquerda para a direita
      g.beginPath();
      g.rect(0, y - 60, 60 + (W - 60) * pLinha, 120);
      g.clip();
      g.textAlign = 'left';
      g.fillStyle = '#2b2622';
      g.font = fonteCanvas(40, 'Inter', l.rotulo === 'Líquido' ? '800' : '600');
      g.fillText(l.rotulo, 70, y);
      // pontilhado guia
      g.fillStyle = '#b9b3a8';
      for (let x = 80 + g.measureText(l.rotulo).width; x < W - 360; x += 14) g.fillRect(x, y + 12, 5, 3);
      g.restore();
      if (l.valor && pValor > 0) {
        g.save();
        g.font = fonteCanvas(42, 'Inter', '700');
        const larg = g.measureText(l.valor).width;
        g.beginPath();
        g.rect(W - 70 - larg - 10, y - 60, (larg + 20) * Math.min(pValor, pLinha), 120);
        g.clip();
        g.textAlign = 'right';
        g.fillStyle = l.cor ?? '#2b2622';
        g.fillText(l.valor, W - 70, y);
        g.restore();
      }
      g.strokeStyle = '#e2ddd3';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(60, y + 64);
      g.lineTo(W - 60, y + 64);
      g.stroke();
    });
    // rodapé
    g.strokeStyle = '#9c968c';
    g.beginPath();
    g.moveTo(120, H - 220);
    g.lineTo(W - 120, H - 220);
    g.stroke();
    g.fillStyle = '#8a847a';
    g.textAlign = 'center';
    g.font = fonteCanvas(24, 'Inter', '400');
    g.fillText('assinatura do empregado', W / 2, H - 190);
    g.fillText('exemplo: salário de R$ 4.000, ano completo, sem dependentes', W / 2, H - 110);
  });
  const geo = useMemo(() => {
    const p = new THREE.PlaneGeometry(HOL.L, HOL.C, 32, 8);
    p.rotateX(-Math.PI / 2);
    const pos = p.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) / (HOL.L / 2);
      const z = pos.getZ(i) / (HOL.C / 2);
      pos.setY(i, 0.04 + 0.35 * Math.pow(Math.abs(x), 5) + 0.25 * Math.pow(Math.max(0, z), 6));
    }
    p.computeVertexNormals();
    return p;
  }, []);
  return (
    <mesh geometry={geo} castShadow receiveShadow>
      <MatReal c="#ffffff" mapa={tx} rug={0.88} lados="dois" />
    </mesh>
  );
};

// ======================= RECORTE DE JORNAL =======================
// Recorte de papel jornal deitado na mesa, preso com fita. dados: fonte, linhas (lista de linhas do título,
// trechos entre *asteriscos* em itálico terracota), data. 16 x 11 cm.
export const REC = { L: 16, C: 11 };

const Recorte: React.FC<PropsModelo> = ({ dados }) => {
  const linhas = (dados.linhas as string[]) ?? [];
  const W = 1280;
  const H = 880;
  const tx = useCanvasTextura(W, H, JSON.stringify(dados), (g) => {
    g.fillStyle = '#efe8d8';
    g.fillRect(0, 0, W, H);
    const r = semente(13);
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = `rgba(90,80,60,${r() * 0.06})`;
      g.fillRect(r() * W, r() * H, 2, 2);
    }
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#3a342d';
    g.font = fonteCanvas(40, 'Inter', '800');
    g.textAlign = 'left';
    g.fillText(String(dados.fonte ?? '').toUpperCase(), 70, 100);
    g.fillStyle = '#c0583a';
    g.font = fonteCanvas(30, 'Inter', '700');
    const data = String(dados.data ?? '');
    const ld = g.measureText(data).width + 40;
    caixaRedonda(g, W - 70 - ld, 62, ld, 52, 8);
    g.fill();
    g.fillStyle = '#fff6ee';
    g.textAlign = 'center';
    g.fillText(data, W - 70 - ld / 2, 99);
    g.strokeStyle = '#3a342d';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(70, 135);
    g.lineTo(W - 70, 135);
    g.stroke();
    // título com trechos em itálico terracota
    g.textAlign = 'left';
    let italico = false;
    linhas.forEach((linha, i) => {
      let x = 70;
      const y = 245 + i * 104;
      for (const parte of linha.split(/(\*)/)) {
        if (parte === '*') {
          italico = !italico;
          continue;
        }
        g.font = fonteCanvas(78, 'Playfair Display', '700', italico ? 'italic' : 'normal');
        g.fillStyle = italico ? '#c0583a' : '#221d18';
        g.fillText(parte, x, y);
        x += g.measureText(parte).width;
      }
    });
    // texto corrido da matéria (linhas cinza)
    g.fillStyle = 'rgba(60,55,48,0.35)';
    const y0 = 245 + linhas.length * 104 + 10;
    for (let k = 0; y0 + k * 34 < H - 50; k++) g.fillRect(70, y0 + k * 34, (W - 140) * (k % 4 === 3 ? 0.6 : 1), 12);
  });
  const fita = (x: number, z: number, a: number) => (
    <mesh position={[x, 0.09, z]} rotation={[-Math.PI / 2, 0, G(a)]} key={`${x}${z}`}>
      <planeGeometry args={[4.2, 1.5]} />
      <MatReal c="#efe3c2" rug={0.4} opac={0.55} />
    </mesh>
  );
  return (
    <group>
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow castShadow>
        <planeGeometry args={[REC.L, REC.C]} />
        <MatReal c="#ffffff" mapa={tx} rug={0.92} />
      </mesh>
      {fita(-REC.L / 2 + 0.6, -REC.C / 2 + 0.4, 35)}
      {fita(REC.L / 2 - 0.6, -REC.C / 2 + 0.4, -35)}
      {fita(REC.L / 2 - 0.6, REC.C / 2 - 0.4, 35)}
    </group>
  );
};

// ======================= TAMPO DE MADEIRA E PAREDE COM JANELA =======================
// Tampo com o topo em y = 0 (o resto fica para baixo), madeira mel com veio.
const Tampo: React.FC<PropsModelo> = ({ dados }) => {
  const L = Number(dados.largura ?? 160);
  const P = Number(dados.profundidade ?? 80);
  const mapa = useMemo(() => {
    const t = texturaProcedural('madeira', String(dados.cor ?? '#d9ad74')).clone();
    t.repeat.set(L / 150, P / 150);
    t.needsUpdate = true;
    return t;
  }, [L, P, dados.cor]);
  const lado = useMemo(() => {
    const t = texturaProcedural('madeira', '#a77a48').clone();
    t.repeat.set(L / 90, 0.05);
    t.needsUpdate = true;
    return t;
  }, [L]);
  return (
    <group>
      <mesh position={[0, -2, 0]} receiveShadow castShadow>
        <boxGeometry args={[L, 4, P]} />
        <MatReal c="#ffffff" mapa={lado} rug={0.6} />
      </mesh>
      <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[L - 0.2, P - 0.2]} />
        <MatReal c="#ffffff" mapa={mapa} relevo={mapa} forcaRelevo={0.15} rug={0.45} verniz={0.25} />
      </mesh>
      {[
        [-L / 2 + 5, -P / 2 + 5],
        [L / 2 - 5, -P / 2 + 5],
        [-L / 2 + 5, P / 2 - 5],
        [L / 2 - 5, P / 2 - 5],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, -40, z]} castShadow receiveShadow>
          <boxGeometry args={[5, 72, 5]} />
          <MatReal c="#8a6440" rug={0.6} />
        </mesh>
      ))}
    </group>
  );
};

// Parede com uma janela grande (vão aberto, com moldura, travessas e peitoril). Base em y = dados.base.
// dados: largura, altura, base (y do pé da parede), janela [x0, x1, y0, y1].
const ParedeJanela: React.FC<PropsModelo> = ({ dados, cor }) => {
  const L = Number(dados.largura ?? 300);
  const base = Number(dados.base ?? -76);
  const topo = Number(dados.altura ?? 180);
  const [x0, x1, y0, y1] = (dados.janela as [number, number, number, number]) ?? [-55, 55, 8, 125];
  const esp = 12;
  const parede = cor('principal', '#e8dccb');
  const moldura = cor('moldura', '#f1ebe0');
  const bloco = (cx: number, cy: number, l: number, a: number, p = esp, c = parede, z = 0) => (
    <mesh key={`${cx}|${cy}|${l}|${a}|${z}`} position={[cx, cy, z]} castShadow receiveShadow>
      <boxGeometry args={[l, a, p]} />
      <MatReal c={c} rug={0.9} />
    </mesh>
  );
  const f = 4; // largura da moldura
  return (
    <group>
      {bloco((-L / 2 + x0) / 2, (base + topo) / 2, x0 + L / 2, topo - base)}
      {bloco((x1 + L / 2) / 2, (base + topo) / 2, L / 2 - x1, topo - base)}
      {bloco((x0 + x1) / 2, (base + y0) / 2, x1 - x0, y0 - base)}
      {bloco((x0 + x1) / 2, (y1 + topo) / 2, x1 - x0, topo - y1)}
      {/* moldura */}
      {bloco((x0 + x1) / 2, y1 - f / 2, x1 - x0, f, esp + 2, moldura)}
      {bloco(x0 + f / 2, (y0 + y1) / 2, f, y1 - y0, esp + 2, moldura)}
      {bloco(x1 - f / 2, (y0 + y1) / 2, f, y1 - y0, esp + 2, moldura)}
      {/* travessas da janela */}
      {bloco((x0 + x1) / 2, (y0 + y1) / 2, 2.6, y1 - y0, 4, moldura)}
      {bloco((x0 + x1) / 2, y0 + (y1 - y0) * 0.62, x1 - x0, 2.6, 4, moldura)}
      {/* peitoril */}
      {bloco((x0 + x1) / 2, y0 - 1.5, x1 - x0 + 10, 3, esp + 10, moldura, 5)}
    </group>
  );
};

// ======================= OBJETOS DE APOIO =======================

const Caneca: React.FC<PropsModelo> = ({ cor }) => {
  const geo = useMemo(() => {
    const pts = [
      [0, 0],
      [3.6, 0],
      [3.9, 0.4],
      [3.95, 9],
      [3.65, 9.1],
      [3.6, 0.8],
      [0, 0.8],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 64);
  }, []);
  const alca = useMemo(() => new THREE.TorusGeometry(2.3, 0.45, 16, 40, Math.PI * 1.1), []);
  const c = cor('principal', '#efe5d0');
  return (
    <group>
      <mesh geometry={geo} castShadow receiveShadow>
        <MatReal c={c} rug={0.25} verniz={0.8} lados="dois" />
      </mesh>
      <mesh position={[0, 7.3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3.6, 48]} />
        <MatReal c="#3b2416" rug={0.1} verniz={1} />
      </mesh>
      <mesh geometry={alca} position={[4.0, 4.6, 0]} rotation={[0, 0, -Math.PI * 0.55]} castShadow>
        <MatReal c={c} rug={0.25} verniz={0.8} />
      </mesh>
    </group>
  );
};

const Suculenta: React.FC<PropsModelo> = () => {
  const vaso = useMemo(() => {
    const pts = [
      [0, 0],
      [3.4, 0],
      [4.4, 6],
      [4.7, 6.2],
      [4.7, 6.8],
      [4.2, 6.8],
      [3.9, 5.6],
      [0, 5.6],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 48);
  }, []);
  const folhas = useMemo(() => {
    const r = semente(3);
    const lista: Array<{ a: number; inc: number; tam: number; anel: number }> = [];
    [
      [10, 1.0, 70],
      [8, 0.8, 50],
      [6, 0.6, 32],
      [4, 0.42, 15],
    ].forEach(([n, tam, inc], anel) => {
      for (let i = 0; i < n; i++) lista.push({ a: (i / n) * 360 + anel * 17 + r() * 8, inc, tam: tam * (0.9 + r() * 0.2), anel });
    });
    return lista;
  }, []);
  return (
    <group>
      <mesh geometry={vaso} castShadow receiveShadow>
        <MatReal c="#b8603f" rug={0.85} lados="dois" />
      </mesh>
      <mesh position={[0, 5.8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[4.1, 32]} />
        <MatReal c="#4a3426" rug={1} />
      </mesh>
      {folhas.map((f, i) => (
        <group key={i} position={[0, 6.2 + f.anel * 0.35, 0]} rotation={[0, G(f.a), 0]}>
          <group rotation={[0, 0, -G(f.inc)]}>
            <mesh position={[0, 1.6 * f.tam, 0]} scale={[0.55 * f.tam, 1.7 * f.tam, 0.3 * f.tam]} castShadow>
              <sphereGeometry args={[1, 16, 12]} />
              <MatReal c={f.anel === 0 ? '#8d9a66' : '#7e905a'} rug={0.55} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
};

const Luminaria: React.FC<PropsModelo> = ({ cor }) => {
  const c = cor('principal', '#3f4a3a');
  const braco = (de: V3, ate: V3, r = 0.55) => {
    const a = new THREE.Vector3(...de);
    const b = new THREE.Vector3(...ate);
    const meio = a.clone().add(b).multiplyScalar(0.5);
    const dir = b.clone().sub(a);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    return (
      <mesh key={`${de}${ate}`} position={meio.toArray()} quaternion={q} castShadow>
        <cylinderGeometry args={[r, r, dir.length(), 16]} />
        <MatReal c={c} rug={0.35} metal={0.6} />
      </mesh>
    );
  };
  const j1: V3 = [0, 2, 0];
  const j2: V3 = [6, 30, 0];
  const j3: V3 = [24, 42, 0];
  return (
    <group>
      <mesh position={[0, 1, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[7, 7.5, 2, 48]} />
        <MatReal c={c} rug={0.35} metal={0.6} />
      </mesh>
      {braco(j1, j2)}
      {braco(j2, j3)}
      {[j1, j2, j3].map((j) => (
        <mesh key={String(j)} position={j}>
          <sphereGeometry args={[1.1, 16, 12]} />
          <MatReal c={c} rug={0.35} metal={0.6} />
        </mesh>
      ))}
      <group position={[27, 38, 0]} rotation={[0, 0, G(-35)]}>
        <mesh castShadow>
          <coneGeometry args={[6, 9, 40, 1, true]} />
          <MatReal c={c} rug={0.35} metal={0.6} lados="dois" />
        </mesh>
      </group>
    </group>
  );
};

const Caderno: React.FC<PropsModelo> = ({ cor }) => {
  const capa = useMemo(() => caixaArredondada(20, 27, 1.4, 0.6, 0.15), []);
  return (
    <group>
      <mesh geometry={capa} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.7, 0]} castShadow receiveShadow>
        <MatReal c={cor('principal', '#6f7a4c')} rug={0.7} />
      </mesh>
      <mesh position={[10.02, 0.7, 0]}>
        <boxGeometry args={[0.05, 1.0, 26.4]} />
        <MatReal c="#f1ead9" rug={0.95} />
      </mesh>
      <mesh position={[6.5, 0.72, 0]} castShadow>
        <boxGeometry args={[0.6, 1.5, 27.2]} />
        <MatReal c="#2a2622" rug={0.6} />
      </mesh>
    </group>
  );
};

const Calculadora: React.FC<PropsModelo> = ({ cor }) => {
  const corpo = useMemo(() => caixaArredondada(9, 15, 1.4, 0.8, 0.2), []);
  const tecla = useMemo(() => caixaArredondada(1.5, 1.1, 0.4, 0.25, 0.08), []);
  return (
    <group>
      <mesh geometry={corpo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.7, 0]} castShadow receiveShadow>
        <MatReal c={cor('principal', '#e3dac7')} rug={0.5} />
      </mesh>
      <mesh position={[0, 1.42, -4.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7, 2.6]} />
        <MatReal c="#9aa38a" rug={0.2} />
      </mesh>
      {Array.from({ length: 20 }, (_, i) => {
        const col = i % 4;
        const lin = Math.floor(i / 4);
        return (
          <mesh key={i} geometry={tecla} rotation={[-Math.PI / 2, 0, 0]} position={[-2.9 + col * 1.95, 1.55, -1.6 + lin * 1.65]} castShadow>
            <MatReal c={col === 3 ? '#c0583a' : lin === 0 ? '#8d8576' : '#f6f1e6'} rug={0.45} />
          </mesh>
        );
      })}
    </group>
  );
};

const Oculos: React.FC<PropsModelo> = ({ cor }) => {
  const c = cor('principal', '#2b211c');
  const aro = useMemo(() => new THREE.TorusGeometry(2.1, 0.22, 10, 48), []);
  return (
    <group position={[0, 0.25, 0]}>
      {[-2.6, 2.6].map((x) => (
        <group key={x} position={[x, 1.6, 0]} rotation={[-G(70), 0, 0]}>
          <mesh geometry={aro} scale={[1, 0.82, 1]} castShadow>
            <MatReal c={c} rug={0.2} verniz={1} />
          </mesh>
          <mesh scale={[1, 0.82, 1]}>
            <circleGeometry args={[2.05, 40]} />
            <MatReal c="#dfe9ec" rug={0.02} opac={0.2} vidro lados="dois" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 2.1, -0.3]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.18, 0.18, 1.2, 10]} />
        <MatReal c={c} rug={0.2} verniz={1} />
      </mesh>
      {[-1, 1].map((l) => (
        <mesh key={l} position={[l * 1.4, 0.3, -1.5]} rotation={[0, l * G(80), 0]} castShadow>
          <boxGeometry args={[0.3, 0.35, 9.5]} />
          <MatReal c={c} rug={0.2} verniz={1} />
        </mesh>
      ))}
    </group>
  );
};

const Lapis: React.FC<PropsModelo> = ({ cor }) => (
  <group position={[0, 0.38, 0]} rotation={[0, 0, Math.PI / 2]}>
    <mesh castShadow receiveShadow>
      <cylinderGeometry args={[0.38, 0.38, 15, 6]} />
      <MatReal c={cor('principal', '#6f7a4c')} rug={0.4} verniz={0.6} />
    </mesh>
    <mesh position={[0, 8.2, 0]} castShadow>
      <coneGeometry args={[0.38, 1.6, 6]} />
      <MatReal c="#d9b27c" rug={0.8} />
    </mesh>
    <mesh position={[0, 8.85, 0]}>
      <coneGeometry args={[0.12, 0.4, 12]} />
      <MatReal c="#3a3836" rug={0.4} metal={0.4} />
    </mesh>
    <mesh position={[0, -7.9, 0]}>
      <cylinderGeometry args={[0.4, 0.4, 0.9, 16]} />
      <MatReal c="#b9b3a8" metal={1} rug={0.35} />
    </mesh>
    <mesh position={[0, -8.7, 0]}>
      <cylinderGeometry args={[0.38, 0.38, 0.8, 16]} />
      <MatReal c="#d98f7c" rug={0.7} />
    </mesh>
  </group>
);

export const MODELOS_MESA: Record<string, React.FC<PropsModelo>> = {
  moeda: Moeda,
  cofrinho: Cofrinho,
  pote: Pote,
  tampa: Tampa,
  'calendario-mesa': Calendario,
  holerite: Holerite,
  recorte: Recorte,
  tampo: Tampo,
  'parede-janela': ParedeJanela,
  caneca: Caneca,
  suculenta: Suculenta,
  luminaria: Luminaria,
  caderno: Caderno,
  calculadora: Calculadora,
  oculos: Oculos,
  lapis: Lapis,
};

export { Moeda, Cofrinho, Pote, Tampa, Calendario, Holerite, Recorte, Tampo, ParedeJanela, Caneca, Suculenta, Luminaria, Caderno, Calculadora, Oculos, Lapis };
