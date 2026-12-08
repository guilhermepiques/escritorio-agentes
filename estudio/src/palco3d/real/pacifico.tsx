// Maquete do Oceano Pacífico em corte (El Niño): bloco de oceano de 40 m (x de -20 a 20, oeste à
// esquerda), 8 m de altura e 10 m de fundo, com a frente cortada mostrando duas camadas de água
// (quente em cima, fria embaixo) e a termoclina entre elas. A camada quente muda de forma com o
// tempo: "piscina inclinada" (normal) ou espalhada para o leste (El Niño).
// Também aqui: a costa do Peru (morros, vila de pescadores, barcos, farol), as ilhas da Ásia e
// Oceania, o vento (alísios), as nuvens de chuva, a régua-termômetro e o Brasil em maquete.
// Tudo é guiado por "t" (segundos da cena) e por pontos-chave { em, valor } (aceitam "palavra:X").
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { PropsModelo } from '../modelos';
import { Mat } from '../modelos';
import { MatReal, fonteCanvas, prog, useCanvasTextura } from './comum';
import { liso } from './casa';
import { semente } from '../texturas';
import brasil from '../../dados/brasil.json';

type Chave = { em: number; valor: number };
const S = 8; // altura da superfície
const FUNDO = 0.6; // leito do mar
const X0 = -20;
const X1 = 20;
const Z = 5; // meia profundidade (frente em z = +5)

/** Espessura da camada quente em x, para a inclinação `incl` (0 = plana, 1 = piscina inclinada) e o El Niño `k` (0 a 1, avança de oeste para leste). */
export function espessuraQuente(x: number, incl: number, k: number, t: number) {
  const u = (x - X0) / (X1 - X0); // 0 = oeste, 1 = leste
  const media = 2.2;
  const normal = 0.7 + 3.6 * Math.pow(1 - u, 1.3);
  const hNormal = media + (normal - media) * incl;
  const hNino = 1.9 + 0.7 * u;
  // a frente quente anda de oeste para leste conforme k sobe
  const local = Math.max(0, Math.min(1, k * 1.7 - u * 0.7));
  const s = local * local * (3 - 2 * local);
  const onda = Math.sin(x * 0.55 + t * 1.3) * 0.07 + Math.sin(x * 1.3 - t * 0.9) * 0.04;
  return hNormal + (hNino - hNormal) * s + onda;
}

const corQ1 = new THREE.Color('#E8643A');
const corQ2 = new THREE.Color('#F2A65A');
const corF1 = new THREE.Color('#1D4E89');
const corF2 = new THREE.Color('#0E2A4F');
const corForte = new THREE.Color('#d8321e');

/** Camada (quente ou fria) como um perfil extrudado no eixo z, com cor por altura. */
function geoCamada(quente: boolean, incl: number, k: number, t: number, forte: number) {
  const n = 64;
  const forma = new THREE.Shape();
  const termo = (x: number) => S - espessuraQuente(x, incl, k, t);
  if (quente) {
    forma.moveTo(X0, S);
    forma.lineTo(X1, S);
    for (let i = n; i >= 0; i--) {
      const x = X0 + ((X1 - X0) * i) / n;
      forma.lineTo(x, termo(x));
    }
  } else {
    forma.moveTo(X0, FUNDO);
    forma.lineTo(X1, FUNDO);
    for (let i = n; i >= 0; i--) {
      const x = X0 + ((X1 - X0) * i) / n;
      forma.lineTo(x, termo(x) - 0.002);
    }
  }
  forma.closePath();
  const g = new THREE.ExtrudeGeometry(forma, { depth: Z * 2, bevelEnabled: false, curveSegments: 1 });
  g.translate(0, 0, -Z);
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  const cores = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    if (quente) {
      const base = termo(x);
      const p = Math.max(0, Math.min(1, (y - base) / Math.max(0.3, S - base)));
      c.copy(corQ1).lerp(corQ2, p);
      if (forte > 0) c.lerp(corForte, forte * (1 - p * 0.5));
    } else {
      const p = Math.max(0, Math.min(1, (y - FUNDO) / (S - FUNDO)));
      c.copy(corF2).lerp(corF1, p);
    }
    cores[i * 3] = c.r;
    cores[i * 3 + 1] = c.g;
    cores[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  g.computeVertexNormals();
  return g;
}

/** Descarta a geometria antiga quando uma nova é feita. */
function useDescarta(g: THREE.BufferGeometry | null) {
  useEffect(() => () => g?.dispose(), [g]);
}

export const Pacifico: React.FC<PropsModelo> = ({ t, dados }) => {
  const incl = liso(dados.inclinacao as Chave[], t, 1);
  const k = liso(dados.elnino as Chave[], t, 0);
  const forte = liso(dados.forte as Chave[], t, 0);
  const tq = Math.round(t * 30) / 30;
  const quente = useMemo(() => geoCamada(true, incl, k, tq, forte), [incl, k, tq, forte]);
  const fria = useMemo(() => geoCamada(false, incl, k, tq, 0), [incl, k, tq]);
  useDescarta(quente);
  useDescarta(fria);

  // superfície com ondinhas, cor pela espessura da camada quente (fina = água fria aflorando)
  const sup = useMemo(() => {
    const g = new THREE.PlaneGeometry(X1 - X0, Z * 2, 100, 26);
    g.rotateX(-Math.PI / 2);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 3), 3));
    return g;
  }, []);
  const pos = sup.getAttribute('position') as THREE.BufferAttribute;
  const col = sup.getAttribute('color') as THREE.BufferAttribute;
  const c = new THREE.Color();
  const frio = new THREE.Color('#3f86b8');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const borda = Math.min(1, (X1 - Math.abs(x)) / 0.6, (Z - Math.abs(z)) / 0.6);
    const y = S + (Math.sin(x * 1.1 + t * 1.6) * 0.06 + Math.sin(z * 1.7 - t * 1.2 + x * 0.3) * 0.05) * Math.max(0, borda);
    pos.setY(i, y);
    const h = espessuraQuente(x, incl, k, t);
    const q = Math.max(0, Math.min(1, (h - 0.6) / 1.4));
    c.copy(frio).lerp(corQ2, q);
    if (forte > 0) c.lerp(corForte, forte * q * 0.6);
    col.setXYZ(i, c.r, c.g, c.b);
  }
  pos.needsUpdate = true;
  col.needsUpdate = true;
  sup.computeVertexNormals();

  // termoclina: faixa clara ondulada na frente do corte
  const termo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 80; i++) {
      const x = X0 + 0.05 + ((X1 - X0 - 0.1) * i) / 80;
      pts.push(new THREE.Vector3(x, S - espessuraQuente(x, incl, k, tq), Z + 0.03));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.07, 6, false);
  }, [incl, k, tq]);
  useDescarta(termo);

  const brilho = forte * (0.35 + 0.15 * Math.sin(t * 5));
  const vidro = '#e9e2d0';
  const aresta = 0.1;
  return (
    <group>
      {/* leito do mar (areia escura, com pedras) */}
      <mesh position={[0, FUNDO / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[X1 - X0, FUNDO, Z * 2]} />
        <Mat c="#8a7354" />
      </mesh>
      {Array.from({ length: 14 }, (_, i) => {
        const r = semente(i + 5);
        return (
          <mesh key={i} position={[X0 + 1 + r() * 38, FUNDO, Z - 0.5 - r() * 9]} scale={[0.5 + r() * 0.6, 0.3 + r() * 0.3, 0.5 + r() * 0.5]}>
            <icosahedronGeometry args={[0.6, 0]} />
            <Mat c="#6d5c46" />
          </mesh>
        );
      })}
      <mesh geometry={fria} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.32} metalness={0} transparent opacity={0.94} />
      </mesh>
      <mesh geometry={quente} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.28} metalness={0} transparent opacity={0.93} emissive={'#ff5a2a'} emissiveIntensity={brilho} />
      </mesh>
      <mesh geometry={termo}>
        <meshStandardMaterial color="#fff1d6" emissive="#ffe2b0" emissiveIntensity={0.35} roughness={0.6} />
      </mesh>
      <mesh geometry={sup} receiveShadow>
        <meshPhysicalMaterial vertexColors roughness={0.32} metalness={0} clearcoat={0.15} clearcoatRoughness={0.35} transparent opacity={0.92} emissive={'#ff5a2a'} emissiveIntensity={brilho * 0.6} />
      </mesh>
      {/* arestas do "aquário" (vidro) */}
      {[
        [0, S, Z, X1 - X0 + aresta, aresta, aresta],
        [0, S, -Z, X1 - X0 + aresta, aresta, aresta],
        [0, 0.02, Z, X1 - X0 + aresta, aresta, aresta],
        [X0, S / 2, Z, aresta, S, aresta],
        [X1, S / 2, Z, aresta, S, aresta],
        [X0, S / 2, -Z, aresta, S, aresta],
        [X1, S / 2, -Z, aresta, S, aresta],
        [X0, S, 0, aresta, aresta, Z * 2],
        [X1, S, 0, aresta, aresta, Z * 2],
      ].map(([x, y, z, a, b, c2], i) => (
        <mesh key={i} position={[x, y, z]}>
          <boxGeometry args={[a, b, c2]} />
          <MatReal c={vidro} rug={0.3} />
        </mesh>
      ))}
    </group>
  );
};

// ======================= TERRAS =======================

/** Casinha simples (parede clara, telhado de barro), base no chão, ~1,2 m. */
const Casinha: React.FC<{ p: [number, number, number]; r?: number; e?: number; parede?: string }> = ({ p, r = 0, e = 1, parede = '#efe3cf' }) => (
  <group position={p} rotation={[0, r, 0]} scale={e}>
    <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
      <boxGeometry args={[1, 0.7, 0.8]} />
      <Mat c={parede} />
    </mesh>
    <mesh position={[0, 0.88, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1.12, 1, 0.9]} castShadow>
      <coneGeometry args={[0.78, 0.42, 4]} />
      <Mat c="#b8573a" />
    </mesh>
    <mesh position={[0.18, 0.25, 0.405]}>
      <boxGeometry args={[0.2, 0.4, 0.02]} />
      <Mat c="#6b4a33" />
    </mesh>
    <mesh position={[-0.25, 0.42, 0.405]}>
      <boxGeometry args={[0.2, 0.18, 0.02]} />
      <Mat c="#9fc6d8" />
    </mesh>
  </group>
);

/** Coqueiro simples: tronco curvo em gomos + folhas caídas, balançando. */
const Coqueiro: React.FC<{ p: [number, number, number]; h?: number; t: number; f?: number }> = ({ p, h = 2.4, t, f = 0 }) => {
  const gomos = 6;
  const bal = Math.sin(t * 1.4 + f) * 0.05;
  return (
    <group position={p}>
      {Array.from({ length: gomos }, (_, i) => (
        <mesh key={i} position={[Math.sin((i / gomos) * 1.2) * 0.25, (i + 0.5) * (h / gomos), 0]} castShadow>
          <cylinderGeometry args={[0.07 - i * 0.006, 0.08 - i * 0.006, h / gomos, 6]} />
          <Mat c={i % 2 ? '#8a6a45' : '#9c7a52'} />
        </mesh>
      ))}
      <group position={[Math.sin(1.2) * 0.25, h, 0]} rotation={[bal, 0, bal * 0.6]}>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i} rotation={[0, (i / 7) * Math.PI * 2 + f, -1.05]} position={[0, 0, 0]} castShadow>
            <boxGeometry args={[0.08, 1.25, 0.32]} />
            <Mat c={i % 2 ? '#4f8a3c' : '#3f7431'} />
          </mesh>
        ))}
        <mesh>
          <icosahedronGeometry args={[0.12, 0]} />
          <Mat c="#6b4a2e" />
        </mesh>
      </group>
    </group>
  );
};

/** Morro low-poly (icosaedro achatado), base enterrada. */
const Morro: React.FC<{ p: [number, number, number]; e: [number, number, number]; c: string; s?: number }> = ({ p, e, c, s = 1 }) => {
  const g = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(1, 1);
    const r = semente(s * 13 + 3);
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    // deforma de leve (sempre igual), mantendo as costuras fechadas
    const mapa = new Map<string, number>();
    for (let i = 0; i < pos.count; i++) {
      const key = `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
      if (!mapa.has(key)) mapa.set(key, 0.85 + r() * 0.3);
      const f = mapa.get(key)!;
      pos.setXYZ(i, pos.getX(i) * f, pos.getY(i) * f, pos.getZ(i) * f);
    }
    geo.computeVertexNormals();
    return geo;
  }, [s]);
  return (
    <mesh geometry={g} position={p} scale={e} castShadow receiveShadow>
      <Mat c={c} />
    </mesh>
  );
};

/** Ilhas da Ásia e Oceania: plataforma à esquerda do bloco (x de -29 a -20) e duas ilhas no mar. */
export const IlhasAsia: React.FC<PropsModelo> = ({ t }) => (
  <group>
    {/* plataforma de terra (mesma altura do mar) com praia */}
    <mesh position={[-24.6, S / 2 - 0.15, 0]} castShadow receiveShadow>
      <boxGeometry args={[9, S - 0.3, Z * 2]} />
      <Mat c="#7d6a4f" />
    </mesh>
    <mesh position={[-24.6, S - 0.2, 0]} receiveShadow>
      <boxGeometry args={[9, 0.3, Z * 2]} />
      <Mat c="#e3cd9b" />
    </mesh>
    <Morro p={[-25.5, S, -1.2]} e={[3.2, 1.6, 2.6]} c="#5f9248" s={1} />
    <Morro p={[-27.2, S, 2.2]} e={[2, 1.1, 1.8]} c="#6aa053" s={2} />
    <Morro p={[-23.4, S, 2.6]} e={[1.6, 0.8, 1.4]} c="#74a85a" s={3} />
    <Casinha p={[-22.2, S - 0.05, 1.2]} r={0.3} />
    <Casinha p={[-21.4, S - 0.05, -0.6]} r={-0.2} e={0.85} parede="#f3dcc0" />
    <Casinha p={[-23, S - 0.05, -3]} r={0.5} e={0.9} />
    {/* pequeno porto */}
    <mesh position={[-20.3, S + 0.05, 3.2]} castShadow>
      <boxGeometry args={[2.2, 0.12, 0.7]} />
      <Mat c="#8b6a48" />
    </mesh>
    {[-21.2, -20.4, -19.6].map((x, i) => (
      <mesh key={i} position={[x, S - 0.3, 3.45]}>
        <cylinderGeometry args={[0.06, 0.06, 0.8, 6]} />
        <Mat c="#6b4a33" />
      </mesh>
    ))}
    <Coqueiro p={[-21.6, S - 0.05, 3.6]} t={t} f={0.3} />
    <Coqueiro p={[-26.8, S + 0.4, -3.4]} t={t} f={1.2} h={2.8} />
    <Coqueiro p={[-28.2, S - 0.05, 3.9]} t={t} f={2.1} h={2.1} />
    {/* ilhas no mar */}
    <Morro p={[-16.5, S - 0.6, -1.5]} e={[2.3, 1.5, 1.8]} c="#5f9248" s={4} />
    <Morro p={[-12.8, S - 0.5, -3.2]} e={[1.4, 0.9, 1.1]} c="#6aa053" s={5} />
    <Coqueiro p={[-16.2, S + 0.55, -1.3]} t={t} f={0.8} h={1.8} />
    <Coqueiro p={[-17.1, S + 0.3, -2.2]} t={t} f={2.6} h={1.5} />
  </group>
);

/** Costa do Peru (x de 20 a 29): morros cor de areia, vila de pescadores, barcos no mar, farol. */
export const CostaPeru: React.FC<PropsModelo> = ({ t, dados }) => {
  const estrela = prog(t, Number(dados.estrelaEm ?? 1e9), 0.5);
  const barcos: Array<[number, number, string, number]> = [
    [17.2, 3.2, '#d9534f', 0],
    [15.6, 1.6, '#f0c33c', 1.3],
    [18.4, 0.6, '#2f8f9d', 2.2],
    [14.2, 3.8, '#e8e2d0', 0.7],
  ];
  return (
    <group>
      <mesh position={[24.6, S / 2 - 0.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[9, S - 0.3, Z * 2]} />
        <Mat c="#a88660" />
      </mesh>
      <mesh position={[21.2, S - 0.2, 0]} receiveShadow>
        <boxGeometry args={[2.2, 0.3, Z * 2]} />
        <Mat c="#e6d2a4" />
      </mesh>
      {/* morros altos da costa */}
      <Morro p={[25.8, S + 0.4, -2.2]} e={[3.6, 3.2, 2.8]} c="#c9a26b" s={7} />
      <Morro p={[27.6, S + 0.3, 1.6]} e={[2.8, 2.6, 2.6]} c="#b8915e" s={8} />
      <Morro p={[24.4, S, 3.4]} e={[1.8, 1.2, 1.5]} c="#d3b07a" s={9} />
      {/* vila de pescadores */}
      <Casinha p={[22.1, S - 0.05, 1.8]} r={-0.4} e={0.8} parede="#f1e6d2" />
      <Casinha p={[22.6, S - 0.05, -0.4]} r={0.2} e={0.75} parede="#e9d6b6" />
      <Casinha p={[23.4, S + 0.1, 3.6]} r={-0.1} e={0.7} parede="#f6efe2" />
      <Casinha p={[22.4, S - 0.05, -2.6]} r={0.5} e={0.7} parede="#efd9c0" />
      {/* farol listrado no alto da ponta, com a estrelinha de Natal */}
      <group position={[21.4, S - 0.05, 3.9]}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0, 0.35 + i * 0.6, 0]} castShadow>
            <cylinderGeometry args={[0.34 - i * 0.05 - 0.05, 0.34 - i * 0.05, 0.6, 12]} />
            <MatReal c={i % 2 ? '#c73a2e' : '#f4efe6'} rug={0.5} />
          </mesh>
        ))}
        <mesh position={[0, 2.75, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.36, 12]} />
          <MatReal c="#fff6c8" rug={0.2} emissivo="#ffd36a" forcaEmissivo={0.8 + estrela * 1.5} />
        </mesh>
        <mesh position={[0, 3.03, 0]}>
          <coneGeometry args={[0.26, 0.28, 12]} />
          <MatReal c="#3a3430" rug={0.6} />
        </mesh>
        <group position={[0, 3.5, 0]} scale={0.15 + estrela * 0.85} rotation={[0, t * 0.8, 0]}>
          <mesh>
            <octahedronGeometry args={[0.32, 0]} />
            <MatReal c="#ffd34d" rug={0.2} metal={0.6} emissivo="#ffcf3a" forcaEmissivo={estrela * 2.2} />
          </mesh>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} rotation={[0, 0, (i / 5) * Math.PI * 2]} position={[Math.sin((i / 5) * Math.PI * 2) * -0.3, Math.cos((i / 5) * Math.PI * 2) * 0.3, 0]}>
              <coneGeometry args={[0.12, 0.34, 4]} />
              <MatReal c="#ffd34d" rug={0.2} metal={0.6} emissivo="#ffcf3a" forcaEmissivo={estrela * 2.2} />
            </mesh>
          ))}
        </group>
      </group>
      {/* barquinhos de pesca balançando na água */}
      {barcos.map(([x, z, cor, f], i) => (
        <group key={i} position={[x, S + 0.06 + Math.sin(t * 1.8 + f) * 0.05, z]} rotation={[Math.sin(t * 1.5 + f) * 0.08, 0.4 + f, Math.sin(t * 1.2 + f) * 0.06]}>
          <mesh position={[0, 0.12, 0]} castShadow>
            <boxGeometry args={[1.1, 0.22, 0.42]} />
            <Mat c={cor} />
          </mesh>
          <mesh position={[0.62, 0.14, 0]} rotation={[0, 0, 0]} castShadow>
            <coneGeometry args={[0.21, 0.3, 4]} />
            <Mat c={cor} />
          </mesh>
          <mesh position={[-0.15, 0.5, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.6, 5]} />
            <Mat c="#6b4a33" />
          </mesh>
          <mesh position={[0, 0.26, 0]}>
            <boxGeometry args={[0.9, 0.04, 0.34]} />
            <Mat c="#7a5a3c" />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// ======================= VENTO, NUVENS, CHUVA =======================

/** Alísios: fitas de ar brancas translúcidas correndo de leste para oeste sobre a água, com setas. "forca" (chaves) de 0 a 1 afina, desacelera e apaga. */
export const Vento: React.FC<PropsModelo> = ({ t, dados }) => {
  const forca = liso(dados.forca as Chave[], t, 1);
  const n = Number(dados.quantidade ?? 14);
  const base = useMemo(() => {
    const r = semente(77);
    return Array.from({ length: n }, () => [r(), 9.2 + r() * 2.4, -4 + r() * 8, 3 + r() * 4, r() * 6.28]);
  }, [n]);
  if (forca <= 0.01) return null;
  return (
    <group>
      {base.map(([fase, y, z, comp, f], i) => {
        // cada fita apaga numa hora diferente quando o vento enfraquece
        const limiar = (i / n) * 0.9;
        const vis = Math.max(0, Math.min(1, (forca - limiar) / 0.15));
        if (vis <= 0) return null;
        const vel = 0.16 * (0.4 + 0.6 * forca);
        const p = ((t * vel + fase) % 1 + 1) % 1;
        const x = 24 - p * 50;
        const a = Math.sin(Math.PI * p) * vis;
        return (
          <mesh key={i} position={[x, y + Math.sin(t * 1.5 + f) * 0.15, z]} rotation={[0, 0, Math.sin(t + f) * 0.03]}>
            <boxGeometry args={[comp, 0.16 * (0.4 + 0.6 * forca), 0.5 * (0.4 + 0.6 * forca)]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.7 * a} emissive="#ffffff" emissiveIntensity={0.6} depthWrite={false} />
          </mesh>
        );
      })}
      {[0, 1, 2].map((i) => {
        const vis = Math.max(0, Math.min(1, (forca - 0.25 - i * 0.2) / 0.15));
        if (vis <= 0) return null;
        const x = 12 - i * 13 - ((t * 1.2) % 3);
        return (
          <group key={`s${i}`} position={[x, 10.6 - i * 0.4, 1 - i * 1.5]} rotation={[0, 0, Math.PI / 2]} scale={1.3 * (0.6 + 0.4 * forca)}>
            <mesh position={[0, -0.6, 0]}>
              <cylinderGeometry args={[0.12, 0.12, 1.4, 8]} />
              <meshStandardMaterial color="#ffffff" transparent opacity={0.75 * vis} emissive="#ffffff" emissiveIntensity={0.3} />
            </mesh>
            <mesh position={[0, 0.3, 0]}>
              <coneGeometry args={[0.35, 0.6, 10]} />
              <meshStandardMaterial color="#ffffff" transparent opacity={0.75 * vis} emissive="#ffffff" emissiveIntensity={0.3} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/** Nuvem de chuva cinza (bolas facetadas) com traços de chuva caindo até a água. Anda em x pelas chaves "x"; "cresce" (0 a 1) e "chuva" (0 a 1) também por chaves. */
export const NuvemChuva: React.FC<PropsModelo> = ({ t, dados }) => {
  const x = liso(dados.x as Chave[], t, 0);
  const cresce = liso(dados.cresce as Chave[], t, 1);
  const chuva = liso(dados.chuva as Chave[], t, 1);
  const altura = Number(dados.altura ?? 13);
  const base = Number(dados.base ?? S);
  const sem = Number(dados.semente ?? 1);
  const bolas = useMemo(() => {
    const r = semente(sem * 19);
    // base larga e achatada + bolas menores em cima (cara de nuvem de chuva, não de balão)
    const baixo = Array.from({ length: 8 }, (_, i) => [(i - 3.5) * 0.75 + (r() - 0.5) * 0.3, 0, (r() - 0.5) * 1.6, 0.7 + r() * 0.35]);
    const cima = Array.from({ length: 5 }, (_, i) => [(i - 2) * 0.8 + (r() - 0.5) * 0.4, 0.55 + r() * 0.35, (r() - 0.5) * 1.0, 0.65 + r() * 0.4]);
    return [...baixo, ...cima];
  }, [sem]);
  const gotas = useMemo(() => {
    const r = semente(sem * 23 + 1);
    return Array.from({ length: 40 }, () => [(r() - 0.5) * 5.5, (r() - 0.5) * 2.4, r()]);
  }, [sem]);
  if (cresce <= 0.01) return null;
  const queda = altura - 0.6 - base;
  return (
    <group position={[x, 0, Number(dados.z ?? 0)]}>
      <group position={[0, altura, 0]} scale={cresce}>
        {bolas.map(([bx, by, bz, r], i) => (
          <mesh key={i} position={[bx, by, bz]} scale={[1, 0.72, 1]} castShadow>
            <icosahedronGeometry args={[r, 1]} />
            <Mat c={by > 0.3 ? (i % 2 ? '#c3c9d2' : '#b5bcc7') : i % 2 ? '#8f97a4' : '#9aa2ae'} />
          </mesh>
        ))}
      </group>
      {chuva > 0.01
        ? gotas.map(([gx, gz, f], i) => {
            const p = ((t * 1.6 + f) % 1 + 1) % 1;
            return (
              <mesh key={i} position={[gx * cresce, altura - 0.6 - p * queda, gz]}>
                <boxGeometry args={[0.04, 0.55, 0.04]} />
                <meshStandardMaterial color="#d8e6f5" transparent opacity={0.7 * chuva * Math.sin(Math.PI * p)} depthWrite={false} />
              </mesh>
            );
          })
        : null}
    </group>
  );
};

/** Régua-termômetro enfiada na água: tubo de vidro, coluna vermelha subindo até "valor" (chaves) sobre uma escala de 0 a 3. */
export const TermometroRegua: React.FC<PropsModelo> = ({ t, dados }) => {
  const v = liso(dados.valor as Chave[], t, 0);
  const H = 5;
  const max = 3;
  const escala = useCanvasTextura(256, 1280, 'escala-regua', (g, w, h) => {
    g.fillStyle = '#f6f1e6';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2b2622';
    g.textAlign = 'right';
    g.textBaseline = 'middle';
    for (let i = 0; i <= max * 2; i++) {
      const y = h - 60 - (i / (max * 2)) * (h - 120);
      g.fillRect(w * 0.62, y - 3, i % 2 ? 40 : 70, 6);
      if (i % 2 === 0) {
        g.font = fonteCanvas(64, 'Inter', '800');
        g.fillText(`${i / 2}`, w * 0.55, y);
      }
    }
    g.font = fonteCanvas(56, 'Inter', '800');
    g.textAlign = 'center';
    g.fillText('°C', w * 0.5, 34);
  });
  const altCol = Math.max(0.05, (v / max) * (H - 0.6));
  return (
    <group>
      <mesh position={[0, H / 2, 0]} castShadow>
        <boxGeometry args={[0.9, H, 0.12]} />
        <MatReal c="#ffffff" rug={0.5} />
      </mesh>
      <mesh position={[0, H / 2, 0.065]}>
        <planeGeometry args={[0.86, H - 0.04]} />
        <MatReal c="#ffffff" mapa={escala} rug={0.6} />
      </mesh>
      <mesh position={[0.3, H / 2, 0.16]}>
        <cylinderGeometry args={[0.13, 0.13, H - 0.3, 14]} />
        <MatReal c="#eef3f3" rug={0.05} opac={0.35} vidro />
      </mesh>
      <mesh position={[0.3, 0.3 + altCol / 2, 0.16]}>
        <cylinderGeometry args={[0.085, 0.085, altCol, 12]} />
        <MatReal c="#d8321e" rug={0.3} emissivo="#ff3a1a" forcaEmissivo={0.4} />
      </mesh>
      <mesh position={[0.3, 0.3, 0.16]}>
        <sphereGeometry args={[0.15, 14, 10]} />
        <MatReal c="#d8321e" rug={0.3} emissivo="#ff3a1a" forcaEmissivo={0.4} />
      </mesh>
    </group>
  );
};

// ======================= BRASIL EM MAQUETE =======================

const BR = brasil as number[][];

/** Placa do Brasil (contorno do Natural Earth) com relevo leve: Sul verde molhado, Norte e Nordeste cor de terra com rachaduras. Escala: "km" (m por grau, padrão 0,42). */
export const BrasilMaquete: React.FC<PropsModelo> = ({ t, dados }) => {
  const k = Number(dados.escalaGrau ?? 0.42);
  const sulEm = Number(dados.sulEm ?? 1e9);
  const secaEm = Number(dados.secaEm ?? 1e9);
  const sul = prog(t, sulEm, 0.6);
  const seca = prog(t, secaEm, 0.6);
  // centro do Brasil ~ (-52, -14)
  const cx = -52;
  const cy = -14;
  const { geo, minx, miny, w, h } = useMemo(() => {
    const forma = new THREE.Shape();
    BR.forEach(([lon, lat], i) => {
      const x = (lon - cx) * k;
      const y = (lat - cy) * k;
      if (i === 0) forma.moveTo(x, y);
      else forma.lineTo(x, y);
    });
    forma.closePath();
    const geo = new THREE.ExtrudeGeometry(forma, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 1, curveSegments: 1 });
    geo.computeBoundingBox();
    const bb = geo.boundingBox!;
    return { geo, minx: bb.min.x, miny: bb.min.y, w: bb.max.x - bb.min.x, h: bb.max.y - bb.min.y };
  }, [k]);
  const chave = `${Math.round(sul * 10)}-${Math.round(seca * 10)}`;
  const mapa = useCanvasTextura(1024, 1024, chave, (g, W, H) => {
    // fundo neutro (Centro-Oeste e Sudeste)
    g.fillStyle = '#b9b48a';
    g.fillRect(0, 0, W, H);
    const px = (lon: number) => (((lon - cx) * k - minx) / w) * W;
    const py = (lat: number) => H - (((lat - cy) * k - miny) / h) * H;
    // Norte e Nordeste (aproximado: acima de 10° S, ou a leste de 46,5° O acima de 18° S)
    const corNN = `rgb(${Math.round(196 + 20 * seca)}, ${Math.round(160 - 10 * seca)}, ${Math.round(104 - 20 * seca)})`;
    g.fillStyle = corNN;
    g.fillRect(0, 0, W, py(-10));
    g.fillRect(px(-46.5), 0, W - px(-46.5), py(-18));
    // Sul (abaixo de 22,5° S e a oeste de 48° O)
    const corSul = `rgb(${Math.round(110 - 40 * sul)}, ${Math.round(160 + 10 * sul)}, ${Math.round(92 + 10 * sul)})`;
    g.fillStyle = corSul;
    g.fillRect(0, py(-23.2), px(-48.2), H - py(-23.2));
    g.fillRect(0, py(-25.5), px(-46), H - py(-25.5));
    // textura de relevo
    const r = semente(9);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.05})`;
      g.beginPath();
      g.arc(r() * W, r() * H, 2 + r() * 8, 0, Math.PI * 2);
      g.fill();
    }
    // rachaduras finas no Norte e Nordeste (seca)
    if (seca > 0.05) {
      g.strokeStyle = `rgba(90,55,25,${0.75 * seca})`;
      g.lineWidth = 3;
      const r2 = semente(4);
      for (let i = 0; i < 70; i++) {
        let x = r2() * W;
        let y = r2() * py(-10);
        if (r2() > 0.5) {
          x = px(-46.5) + r2() * (W - px(-46.5));
          y = r2() * py(-18);
        }
        g.beginPath();
        g.moveTo(x, y);
        for (let s = 0; s < 4; s++) {
          x += (r2() - 0.5) * 50;
          y += (r2() - 0.5) * 50;
          g.lineTo(x, y);
        }
        g.stroke();
      }
    }
    // fronteiras das regiões, em traço leve
    g.strokeStyle = 'rgba(60,50,30,0.35)';
    g.lineWidth = 4;
    g.setLineDash([16, 10]);
    g.strokeRect(-10, py(-23.2), px(-48.2) + 10, H);
    g.beginPath();
    g.moveTo(0, py(-10));
    g.lineTo(px(-46.5), py(-10));
    g.lineTo(px(-46.5), py(-18));
    g.lineTo(W, py(-18));
    g.stroke();
  });
  // as tampas da extrusão usam (x, y) como UV: ajusta a textura ao retângulo do Brasil
  mapa.repeat.set(1 / w, 1 / h);
  mapa.offset.set(-minx / w, -miny / h);
  mapa.wrapS = THREE.ClampToEdgeWrapping;
  mapa.wrapT = THREE.ClampToEdgeWrapping;
  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial attach="material-0" map={mapa} roughness={0.9} flatShading />
        <meshStandardMaterial attach="material-1" color="#8a7a5a" roughness={0.9} flatShading />
      </mesh>
    </group>
  );
};
