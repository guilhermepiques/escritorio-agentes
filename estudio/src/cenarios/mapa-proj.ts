// Projeção do cenário "mapa-noite": o mapa (em km a leste e a norte do centro) visto por uma
// câmera de drone inclinada, com o céu no terço de cima. Usado pelo cenário e pelas peças que
// desenham no plano do mapa (aneis, alfinete). Os geradores de video.json repetem esta conta
// (ver crescimento/videos/<id>/gerador/) para achar o "ponto" [x, y] de cada lugar.
export const PROJ = {
  cx: 540,
  cy: 1120, // onde fica o centro do mapa (km 0, 0) na tela
  F: 757,
  inclinacao: 35, // graus abaixo do horizonte
  R: 69, // km da câmera até o centro
};

const phi = (PROJ.inclinacao * Math.PI) / 180;
const SIN = Math.sin(phi);
const COS = Math.cos(phi);
const DC = PROJ.R * COS;
const HC = PROJ.R * SIN;

/** km (leste, norte) [+ altura em km] → pixels do mundo (tela padrão 1080 x 1920) e profundidade z (km). */
export function projMapa(X: number, Y: number, alt = 0): [number, number, number] {
  const fy = Y + DC;
  const fz = alt - HC;
  const z = fy * COS - fz * SIN;
  const up = fy * SIN + fz * COS;
  return [PROJ.cx + (PROJ.F * X) / z, PROJ.cy - (PROJ.F * up) / z, z];
}

/** Linha do horizonte (y em px do mundo). */
export const HORIZONTE = PROJ.cy - PROJ.F * Math.tan(phi);

/** Profundidade mínima desenhada (mais perto que isso, o ponto sai muito abaixo da tela). */
export const Z_MIN = 9;

/** Caminho SVG de uma linha em km (pula os trechos perto demais da câmera). */
export function caminhoMapa(pts: number[][], fechar = false): string {
  let d = '';
  let caneta = false;
  for (const [X, Y] of pts) {
    const [x, y, z] = projMapa(X, Y);
    if (z < Z_MIN) {
      caneta = false;
      continue;
    }
    d += `${caneta ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    caneta = true;
  }
  return fechar && d ? `${d}Z` : d;
}

/** Fração da tela ([0..1, 0..1]) de um lugar do mapa: o "ponto" das peças soltas. */
export function pontoMapa(X: number, Y: number, alt = 0): [number, number] {
  const [x, y] = projMapa(X, Y, alt);
  return [x / 1080, y / 1920];
}

/** km a partir de latitude e longitude (centro na Av. Paulista). */
export const LAT0 = -23.5614;
export const LON0 = -46.6559;
export function kmDe(lat: number, lon: number): [number, number] {
  return [(lon - LON0) * 111.32 * Math.cos((LAT0 * Math.PI) / 180), (lat - LAT0) * 110.57];
}
