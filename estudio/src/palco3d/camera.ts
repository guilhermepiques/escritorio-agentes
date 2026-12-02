// Posição da câmera do palco 3D num instante, e projeção de um ponto 3D para a tela.
// A mesma conta serve para a câmera do Three e para as peças presas a um ponto 3D ("ancora"),
// por isso a etiqueta acompanha o objeto quando a câmera anda.
import * as THREE from 'three';
import type { Palco3D } from '../tipos';
import { amostrar, lerp, lerp3, type V3 } from './anim';

export type PoseCamera = { pos: V3; alvo: V3; fov: number };

export function poseCamera(palco: Palco3D, t: number): PoseCamera {
  const chaves = palco.camera ?? [];
  let pos = amostrar<V3>(chaves, 'posicao', t, [7, 6, 11], lerp3);
  const alvo = amostrar<V3>(chaves, 'olhaPara', t, [0, 1, 0], lerp3);
  const fov = amostrar<number>(chaves, 'fov', t, 50, lerp);
  const d = palco.deriva ?? 0.15;
  if (d) pos = [pos[0] + Math.sin(t * 0.7) * d, pos[1] + Math.sin(t * 0.9 + 1) * d * 0.5, pos[2] + Math.cos(t * 0.6) * d];
  // um tremor ou uma lista deles; a força some aos poucos (nada de parar seco)
  const tremores = Array.isArray(palco.tremor) ? palco.tremor : palco.tremor ? [palco.tremor] : [];
  for (const tr of tremores) {
    if (t >= tr.de && t <= tr.ate) {
      const f = (tr.forca ?? 0.15) * (1 - (t - tr.de) / Math.max(0.01, tr.ate - tr.de));
      pos = [pos[0] + Math.sin(t * 61) * f, pos[1] + Math.sin(t * 47 + 2) * f, pos[2]];
    }
  }
  return { pos, alvo, fov };
}

const cam = new THREE.PerspectiveCamera();
const v = new THREE.Vector3();

/** Ponto 3D → pixels na tela (x, y) e se está na frente da câmera. */
export function projetar(palco: Palco3D, t: number, ponto: V3, largura: number, altura: number) {
  const p = poseCamera(palco, t);
  cam.fov = p.fov;
  cam.aspect = largura / altura;
  cam.near = 0.1;
  cam.far = 400;
  cam.position.set(...p.pos);
  cam.lookAt(...p.alvo);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  v.set(...ponto).project(cam);
  return { x: ((v.x + 1) / 2) * largura, y: ((1 - v.y) / 2) * altura, visivel: v.z < 1 };
}
