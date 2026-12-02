// Modelos 3D baixados (.glb) de pacotes grátis CC0 (modelos3d/, ver modelos3d/LEIA-ME.md).
// O arquivo é carregado com useLoader: o ThreeCanvas do Remotion espera o carregamento (Suspense + delayRender).
// Todo modelo é ajustado para a regra do palco: base no chão (y = 0) e centro da base na origem.
import React, { useContext, useMemo } from 'react';
import { useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as clonarComEsqueleto } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { staticFile } from 'remotion';
import { ContextoAcabamento } from './modelos';

export type DadosGLB = {
  /** caminho na pasta pública, ex.: "modelos3d/bairro/building-type-a.glb" */
  url: string;
  /** multiplica o tamanho original do pacote para virar metros */
  escala: number;
  /** outra paleta do pacote ("variacao"), ex.: "modelos3d/bairro/Textures/variation-terracota.png" */
  textura?: string;
};

type Props = {
  glb: DadosGLB;
  t: number;
  /** tinge o modelo inteiro (multiplica a cor original) */
  tinta?: string;
  /** nome (ou parte do nome) da animação embutida, para personagens */
  acao?: string;
  /** começa a animação em outro ponto, para cópias não ficarem iguais */
  defasagem?: number;
  /** segundo da cena em que a animação começa (antes disso, fica na primeira pose) */
  acaoEm?: number;
  /** false = a animação roda uma vez e para na última pose (abrir, cair, pular) */
  repetir?: boolean;
  /** troca a cor das partes verdes (folhas) por esta, sem mexer no tronco */
  folhagem?: string;
};

/** Com "variacao": carrega a outra paleta e troca a textura de cores do modelo. */
export const ModeloGLB: React.FC<Props> = (props) => (props.glb.textura ? <ComPaleta {...props} url={props.glb.textura} /> : <Modelo {...props} />);

const ComPaleta: React.FC<Props & { url: string }> = ({ url, ...props }) => {
  const paleta = useLoader(THREE.TextureLoader, staticFile(url));
  return <Modelo {...props} paleta={paleta} />;
};

const Modelo: React.FC<Props & { paleta?: THREE.Texture }> = ({ glb, t, tinta, acao, defasagem = 0, acaoEm = 0, repetir = true, paleta, folhagem }) => {
  const gltf = useLoader(GLTFLoader, staticFile(glb.url));
  const a = useContext(ContextoAcabamento);

  // cada uso ganha a sua cópia (e os seus materiais), para opacidade e cor não vazarem para outras cópias
  const { cena, materiais, desloc } = useMemo(() => {
    const cena = clonarComEsqueleto(gltf.scene) as THREE.Object3D;
    const materiais: THREE.MeshStandardMaterial[] = [];
    cena.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const lista = Array.isArray(m.material) ? m.material : [m.material];
      const novos = lista.map((mat) => {
        const c = (mat as THREE.Material).clone() as THREE.MeshStandardMaterial;
        if (c.map && paleta) {
          const nova = paleta.clone();
          nova.flipY = c.map.flipY;
          nova.colorSpace = c.map.colorSpace;
          nova.wrapS = c.map.wrapS;
          nova.wrapT = c.map.wrapT;
          nova.needsUpdate = true;
          c.map = nova;
        }
        if (c.map) {
          // texturas de paleta (Kenney): sem borrar a cor do vizinho
          c.map.magFilter = THREE.NearestFilter;
          c.map.needsUpdate = true;
        }
        // glTF sem metalicidade declarada vira metal (padrão do formato) e fica preto sem reflexo: força fosco
        if (!c.metalnessMap) c.metalness = 0;
        if (!c.roughnessMap) c.roughness = Math.max(c.roughness ?? 1, 0.7);
        c.userData.corOriginal = c.color?.clone();
        materiais.push(c);
        return c;
      });
      m.material = Array.isArray(m.material) ? novos : novos[0];
    });
    // base no chão, centro da base na origem
    const caixa = new THREE.Box3().setFromObject(cena);
    const centro = caixa.getCenter(new THREE.Vector3());
    const desloc: [number, number, number] = [-centro.x, -caixa.min.y, -centro.z];
    return { cena, materiais, desloc };
  }, [gltf, paleta]);

  // animação embutida (personagens): posição exata a partir do tempo, nada de relógio próprio
  const mixer = useMemo(() => {
    if (!acao || !gltf.animations?.length) return null;
    const alvo = acao.toLowerCase();
    const clip =
      gltf.animations.find((c) => c.name.toLowerCase() === alvo) ??
      gltf.animations.find((c) => c.name.toLowerCase().includes(alvo));
    if (!clip) return null;
    const mx = new THREE.AnimationMixer(cena);
    mx.clipAction(clip).play();
    return { mx, duracao: clip.duration };
  }, [gltf, cena, acao]);
  if (mixer) {
    // tempo calculado aqui (e não pelo LoopOnce do three.js), para qualquer quadro dar sempre a mesma pose
    const desde = Math.max(0, t - acaoEm);
    const tempo = repetir ? desde + (t >= acaoEm ? defasagem : 0) : Math.min(desde, mixer.duracao - 0.001);
    mixer.mx.setTime(tempo);
  }

  // acabamento do objeto (opacidade, brilho próprio, tinta) aplicado a cada quadro
  for (const m of materiais) {
    m.transparent = a.opacidade < 1;
    m.opacity = a.opacidade;
    m.depthWrite = a.opacidade >= 0.99;
    if (m.color && m.userData.corOriginal) {
      m.color.copy(m.userData.corOriginal);
      const o = m.userData.corOriginal as THREE.Color;
      if (folhagem && o.g > o.r * 1.15 && o.g > o.b * 1.1) {
        // folha: cor nova com o mesmo claro/escuro da original
        const hsl = { h: 0, s: 0, l: 0 };
        o.getHSL(hsl);
        const nova = new THREE.Color(folhagem);
        const n = { h: 0, s: 0, l: 0 };
        nova.getHSL(n);
        m.color.setHSL(n.h, n.s, Math.min(0.8, n.l * (0.75 + hsl.l)));
      } else if (tinta) m.color.multiply(new THREE.Color(tinta));
    }
    if (a.brilho > 0) {
      m.metalness = a.brilho * 0.5;
      m.roughness = 0.85 - a.brilho * 0.6;
    }
    // reflexo da HDRI: pouco no que é fosco, bastante no que tem "brilho" (vidro, metal, placa solar)
    m.envMapIntensity = 1 + a.brilho * 3;
    if (m.emissive) {
      m.emissive.set(a.emissivo ?? '#000000');
      m.emissiveIntensity = a.emissivo ? a.forca : 0;
    }
  }

  return (
    <group scale={glb.escala}>
      <primitive object={cena} position={desloc} />
    </group>
  );
};
