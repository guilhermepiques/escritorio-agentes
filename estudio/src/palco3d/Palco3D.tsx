// Palco 3D: uma cena inteira em 3D low-poly, por trás das peças e da legenda.
// Tudo é guiado por useCurrentFrame() (regra do Remotion: nada de useFrame para animar).
// A única exceção é a PosProducao, que usa useFrame só para DESENHAR o quadro (sem mexer em nada).
import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Group } from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { AbsoluteFill, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Objeto3D, Palco3D as TPalco } from '../tipos';
import { CURVAS, cl01, graus, lerp, lerp3, v3, type V3 } from './anim';
import { poseCamera } from './camera';
import { ContextoAcabamento, MODELOS, PARTE_PRINCIPAL } from './modelos';
import { ModeloGLB, type DadosGLB } from './glb';

// Cada luz: céu em degradê (topo → horizonte), cor do chão, luzes e de onde vem o sol.
// "poeira" é a luz de fim de tarde empoeirado das referências (céu bege, sol baixo, sombra longa).
type Luz = {
  topo: string;
  horizonte: string;
  chao: string;
  hemiCeu: string;
  hemiChao: string;
  hemi: number;
  sol: number;
  corSol: string;
  amb: number;
  posSol: V3;
};
const LUZES: Record<string, Luz> = {
  dia: { topo: '#bfe0ff', horizonte: '#eef7ff', chao: '#c9a985', hemiCeu: '#e3f3ff', hemiChao: '#c9a985', hemi: 0.9, sol: 1.7, corSol: '#fff6e5', amb: 0.25, posSol: [9, 16, 7] },
  tarde: { topo: '#f3c9a5', horizonte: '#ffe8d2', chao: '#a8876a', hemiCeu: '#ffe1c4', hemiChao: '#a8876a', hemi: 0.75, sol: 1.6, corSol: '#ffc58a', amb: 0.2, posSol: [12, 10, 6] },
  poeira: { topo: '#bda593', horizonte: '#efdfcb', chao: '#7f8a5c', hemiCeu: '#f3e2cf', hemiChao: '#a89c7a', hemi: 1.35, sol: 2.5, corSol: '#ffd9ae', amb: 0.3, posSol: [-12, 9, 10] },
  noite: { topo: '#151d3a', horizonte: '#2b3a66', chao: '#1d2233', hemiCeu: '#2b3a66', hemiChao: '#1d2233', hemi: 0.45, sol: 0.55, corSol: '#aebdff', amb: 0.15, posSol: [9, 16, 7] },
  estudio: { topo: '#ffffff', horizonte: '#ffffff', chao: '#bbbbbb', hemiCeu: '#ffffff', hemiChao: '#bbbbbb', hemi: 1, sol: 1.2, corSol: '#ffffff', amb: 0.35, posSol: [9, 16, 7] },
};

/** Câmera animada por pontos-chave, com uma deriva leve para nunca ficar parada. */
const Camera: React.FC<{ palco: TPalco; t: number }> = ({ palco, t }) => {
  const { camera } = useThree();
  const { pos, alvo, fov } = poseCamera(palco, t);
  camera.position.set(...pos);
  camera.lookAt(...alvo);
  if ('fov' in camera && camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  return null;
};

/** Céu em degradê vertical, preso à tela (como o céu das referências). */
const Ceu: React.FC<{ topo: string; horizonte: string }> = ({ topo, horizonte }) => {
  const textura = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 256;
    const g = c.getContext('2d')!;
    const d = g.createLinearGradient(0, 0, 0, 256);
    d.addColorStop(0, topo);
    d.addColorStop(0.75, horizonte);
    d.addColorStop(1, horizonte);
    g.fillStyle = d;
    g.fillRect(0, 0, 4, 256);
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  }, [topo, horizonte]);
  return <primitive attach="background" object={textura} />;
};

/**
 * Deixa qualquer HDRI com o mesmo brilho: corta o disco do sol (a sombra e o brilho do sol vêm do
 * nosso sol direcional) e ajusta o brilho médio para 1. Assim trocar de HDRI muda a COR da luz,
 * nunca estoura a cena. Feito uma vez por textura.
 */
function normalizarHdri(tx: THREE.Texture) {
  if (tx.userData.normalizada) return;
  const img = tx.image as { data: Float32Array };
  const d = img.data;
  const lum = (i: number) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
  // teto: um pouco acima dos 0,5% mais claros (só o disco do sol passa disso)
  const amostras: number[] = [];
  for (let i = 0; i < d.length; i += 4 * 97) amostras.push(lum(i));
  amostras.sort((a, b) => a - b);
  const teto = (amostras[Math.floor(amostras.length * 0.995)] || 1) * 1.5;
  let soma = 0;
  for (let i = 0; i < d.length; i += 4) {
    const l = lum(i);
    if (l > teto) {
      const f = teto / l;
      d[i] *= f;
      d[i + 1] *= f;
      d[i + 2] *= f;
    }
    soma += Math.min(l, teto);
  }
  const media = soma / (d.length / 4) || 1;
  for (let i = 0; i < d.length; i += 4) {
    d[i] /= media;
    d[i + 1] /= media;
    d[i + 2] /= media;
  }
  tx.needsUpdate = true;
  tx.userData.normalizada = true;
}

/**
 * Luz de ambiente vinda de uma foto de céu 360° (HDRI): ilumina por todos os lados com as cores
 * do céu de verdade e aparece nos reflexos (vidro, carro, placa solar). O céu que se VÊ continua
 * sendo o degradê (direção de arte); a HDRI só ilumina.
 */
const Ambiente: React.FC<{ nome: string; forca: number; giro: number }> = ({ nome, forca, giro }) => {
  const hdr = useLoader(HDRLoader, staticFile(`hdri/${nome}.hdr`), (l) => l.setDataType(THREE.FloatType));
  const { scene } = useThree();
  normalizarHdri(hdr);
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = hdr;
  scene.environmentIntensity = forca;
  scene.environmentRotation.set(0, (giro * Math.PI) / 180, 0);
  return null;
};

/**
 * Pós-produção: sombra de contato (oclusão ambiente, o "cantinho escuro" que dá peso aos objetos)
 * e brilho em volta do que acende. Só desenha o quadro: nenhuma animação aqui.
 */
const PosProducao: React.FC<{ oclusao: number; brilho: number }> = ({ oclusao, brilho }) => {
  const { gl, scene, camera, size } = useThree();
  const composer = useMemo(() => {
    const c = new EffectComposer(gl);
    c.addPass(new RenderPass(scene, camera));
    if (oclusao > 0) {
      const ao = new GTAOPass(scene, camera, size.width, size.height);
      ao.blendIntensity = oclusao * 0.75;
      ao.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 2, scale: 1 });
      c.addPass(ao);
    }
    if (brilho > 0) c.addPass(new UnrealBloomPass(new THREE.Vector2(size.width, size.height), brilho, 0.5, 1.3));
    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera, size.width, size.height, oclusao, brilho]);
  useLayoutEffect(() => composer.setSize(size.width, size.height), [composer, size.width, size.height]);
  gl.toneMappingExposure = 1.12;
  // prioridade 1: o composer desenha no lugar do render normal, no mesmo quadro que o Remotion pediu
  useFrame(() => composer.render(), 1);
  return null;
};

/** Liga sombra em todas as malhas do grupo. */
const ComSombra: React.FC<{ children: React.ReactNode; sombra: boolean }> = ({ children, sombra }) => {
  const ref = useRef<Group>(null);
  useLayoutEffect(() => {
    ref.current?.traverse((o) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const m = o as any;
      if (m.isMesh) {
        m.castShadow = sombra;
        m.receiveShadow = true;
      }
    });
  });
  return <group ref={ref}>{children}</group>;
};

const UmObjeto: React.FC<{ o: Objeto3D; t: number; fps: number; atraso: number; desloc: V3; giroVar: number; escVar: number }> = ({
  o,
  t,
  fps,
  atraso,
  desloc,
  giroVar,
  escVar,
}) => {
  const Modelo = MODELOS[o.modelo];
  const glb = o.glb as DadosGLB | undefined; // modelo baixado (modelos3d/), preenchido pelo render.mjs
  if (!Modelo && !glb) return null;
  const entra = (o.entraEm ?? 0) + atraso;
  if (o.entraEm !== undefined && t < entra) return null;
  if (o.saiEm !== undefined && o.saida === 'sumir' && t >= o.saiEm) return null;

  // posição, rotação e escala base + movimentos em sequência
  let pos = v3(o.posicao, [0, 0, 0]);
  let rot = v3(o.rotacao, [0, 0, 0]);
  let esc = v3(o.escala, [1, 1, 1]);
  let opac = o.opacidade ?? 1;
  for (const m of [...(o.movimentos ?? [])].sort((a, b) => a.de - b.de)) {
    if (t <= m.de) break;
    const curva = CURVAS[m.suave ?? 'suave'] ?? CURVAS.suave;
    const p = curva(cl01((t - m.de) / Math.max(0.001, m.ate - m.de)));
    if (m.posicao) pos = lerp3(pos, m.posicao, p);
    if (m.rotacao) rot = lerp3(rot, m.rotacao, p);
    if (m.escala !== undefined) esc = lerp3(esc, v3(m.escala, [1, 1, 1]), p);
    if (m.opacidade !== undefined) opac = lerp(opac, m.opacidade, p);
  }
  if (o.girar) rot = [rot[0] + o.girar[0] * t, rot[1] + o.girar[1] * t, rot[2] + o.girar[2] * t];
  rot = [rot[0], rot[1] + giroVar, rot[2]];
  esc = [esc[0] * escVar, esc[1] * escVar, esc[2] * escVar];

  // entrada e saída animadas
  const entrada = o.entrada ?? (o.entraEm !== undefined ? 'crescer' : 'nenhuma');
  const mola = o.entraEm !== undefined ? spring({ frame: Math.round((t - entra) * fps), fps, config: { damping: 11, stiffness: 120 } }) : 1;
  if (entrada === 'crescer') esc = [esc[0] * mola, esc[1] * mola, esc[2] * mola];
  if (entrada === 'cair') pos = [pos[0], pos[1] + (1 - mola) * 7, pos[2]];
  if (entrada === 'subir') pos = [pos[0], pos[1] - (1 - mola) * 4, pos[2]];
  if (o.saiEm !== undefined && o.saida !== 'sumir') {
    const s = 1 - cl01((t - o.saiEm) / 0.35);
    if (s <= 0) return null;
    esc = [esc[0] * s, esc[1] * s, esc[2] * s];
  }

  // "cor" pinta a parte principal do modelo; "cores" pinta qualquer parte pelo nome
  const principais = PARTE_PRINCIPAL[o.modelo] ?? ['principal'];
  const cor = (parte: string, padrao: string) =>
    o.cores?.[parte] ?? (o.cor && principais.includes(parte) ? o.cor : undefined) ?? padrao;
  return (
    <ContextoAcabamento.Provider value={{ opacidade: opac, brilho: o.brilho ?? 0, emissivo: o.brilhoProprio, forca: o.forcaBrilho ?? 0.8 }}>
      <group position={[pos[0] + desloc[0], pos[1] + desloc[1], pos[2] + desloc[2]]} rotation={graus(rot)} scale={esc}>
        <ComSombra sombra={o.sombra !== false}>
          {glb ? (
            <ModeloGLB
              glb={glb}
              t={t}
              tinta={o.cor}
              acao={o.acao}
              acaoEm={typeof o.acaoEm === 'number' ? o.acaoEm : 0}
              repetir={o.repetirAcao !== false}
              defasagem={atraso + giroVar / 97}
            />
          ) : (
            <Modelo cor={cor} t={t} acao={o.acao} dados={o as unknown as Record<string, unknown>} />
          )}
        </ComSombra>
      </group>
    </ContextoAcabamento.Provider>
  );
};

/** Um objeto do palco (ou vários, com "repetir"). */
const Objeto: React.FC<{ o: Objeto3D; i: number; t: number; fps: number }> = ({ o, i, t, fps }) => {
  const r = o.repetir;
  if (!r) return <UmObjeto o={o} t={t} fps={fps} atraso={0} desloc={[0, 0, 0]} giroVar={0} escVar={1} />;
  const [nx, ny, nz] = v3(r.quantidade, [1, 1, 1]).map((n) => Math.max(1, Math.round(n)));
  const [dx, dy, dz] = v3(r.espaco, [1.1, 1.1, 1.1]);
  const variar = r.variar ?? 0;
  const copias: React.ReactNode[] = [];
  let k = 0;
  for (let y = 0; y < ny; y++)
    for (let z = 0; z < nz; z++)
      for (let x = 0; x < nx; x++) {
        const semente = `${i}-${k}`;
        const jx = (random(`x${semente}`) - 0.5) * variar * dx * 0.4;
        const jz = (random(`z${semente}`) - 0.5) * variar * dz * 0.4;
        copias.push(
          <UmObjeto
            key={k}
            o={o}
            t={t}
            fps={fps}
            atraso={(r.atraso ?? 0) * k}
            desloc={[(x - (nx - 1) / 2) * dx + jx, y * dy, (z - (nz - 1) / 2) * dz + jz]}
            giroVar={random(`r${semente}`) * variar * 360}
            escVar={1 + (random(`e${semente}`) - 0.5) * variar * 0.5}
          />,
        );
        k++;
      }
  return <>{copias}</>;
};

export const Palco3D: React.FC<{ palco: TPalco }> = ({ palco }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const luz = LUZES[palco.luz ?? 'dia'] ?? LUZES.dia;
  const horizonte = palco.ceu ?? luz.horizonte;
  const topo = palco.ceuTopo ?? palco.ceu ?? luz.topo;
  const chao = palco.chao === false ? null : (palco.chao ?? luz.chao);
  // neblina: true = começa a 30 m; um número = onde começa (cenas grandes, com modelos baixados: 60 a 90)
  const neblina = typeof palco.neblina === 'number' ? palco.neblina : 30;
  const oclusao = palco.oclusao === false ? 0 : typeof palco.oclusao === 'number' ? palco.oclusao : 1;
  const brilho = palco.brilhoLuzes === false ? 0 : typeof palco.brilhoLuzes === 'number' ? palco.brilhoLuzes : 0.6;
  // gira a HDRI para o sol da foto ficar do mesmo lado do sol que faz a sombra
  const giroSol = (Math.atan2(luz.posSol[0], luz.posSol[2]) * 180) / Math.PI;
  const miniatura = palco.miniatura === true ? 1 : typeof palco.miniatura === 'number' ? palco.miniatura : 0;
  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} shadows="percentage" camera={{ fov: 50, near: 0.1, far: 400, position: [7, 6, 11] }} gl={{ antialias: true }}>
        <Ceu topo={topo} horizonte={horizonte} />
        {palco.neblina !== false ? <fog attach="fog" args={[horizonte, neblina, neblina * 3]} /> : null}
        {palco.hdri ? <Ambiente nome={palco.hdri} forca={palco.ambiente ?? 0.3} giro={giroSol} /> : null}
        <hemisphereLight args={[luz.hemiCeu, luz.hemiChao, palco.hdri ? luz.hemi * 0.35 : luz.hemi]} />
        <ambientLight intensity={palco.hdri ? 0 : luz.amb} />
        <directionalLight
          position={luz.posSol}
          intensity={luz.sol}
          color={luz.corSol}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-45}
          shadow-camera-right={45}
          shadow-camera-top={45}
          shadow-camera-bottom={-45}
          shadow-camera-near={-60}
          shadow-camera-far={120}
          shadow-radius={6}
          shadow-blurSamples={16}
          shadow-bias={-0.0004}
        />
        <Camera palco={palco} t={t} />
        {chao ? (
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[400, 400]} />
            <meshStandardMaterial color={chao} roughness={1} envMapIntensity={1} />
          </mesh>
        ) : null}
        {(palco.objetos ?? []).map((o, i) => (
          <Objeto key={i} o={o} i={i} t={t} fps={fps} />
        ))}
        <PosProducao oclusao={oclusao} brilho={brilho} />
      </ThreeCanvas>
      {miniatura > 0 ? <Miniatura forca={miniatura} /> : null}
      {/* vinheta leve: escurece os cantos, como lente de câmera */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(30,20,10,0.28) 100%)', pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};

/** Efeito miniatura (tilt-shift): desfoca o alto e o pé da imagem, deixando nítida a faixa do meio. */
const Miniatura: React.FC<{ forca: number }> = ({ forca }) => {
  const faixa = (de: 'top' | 'bottom', altura: number, px: number) => {
    const mascara = `linear-gradient(to ${de === 'top' ? 'bottom' : 'top'}, black 0%, transparent 100%)`;
    return (
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          [de]: 0,
          height: `${altura}%`,
          backdropFilter: `blur(${px * forca}px)`,
          WebkitBackdropFilter: `blur(${px * forca}px)`,
          maskImage: mascara,
          WebkitMaskImage: mascara,
        }}
      />
    );
  };
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {faixa('top', 38, 9)}
      {faixa('bottom', 30, 11)}
    </AbsoluteFill>
  );
};
