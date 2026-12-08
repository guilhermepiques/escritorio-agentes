// Peças "soltas": ficam num ponto da tela em vez de entrar na pilha do meio.
// O ponto vem de "ponto" ([x, y] de 0 a 1 na tela) ou de "ancora" ([x, y, z] no palco 3D).
// Presa a uma âncora 3D, a peça acompanha o objeto quando a câmera anda.

/** Ponto já convertido para pixels da tela (1080 x 1920). */
export type Px = { x: number; y: number; visivel: boolean };

/** Peças que desenham por conta própria a partir dos pontos (ocupam a tela inteira). */
export const PECAS_DE_PONTO = ['anotacao', 'marca-x', 'alvo', 'chute', 'bolido', 'aneis', 'clarao', 'alfinete'];

export const ehSolta = (p: Record<string, unknown>) =>
  p.ancora !== undefined || p.ancoras !== undefined || p.ponto !== undefined || p.pontos !== undefined;

/** Vermelho de caneta das referências. */
export const VERMELHO_CANETA = '#e0392b';

/** Variação pequena e sempre igual para o mesmo número (o traço à mão não fica perfeito). */
export const tremido = (n: number) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x) - 0.5;
};

/**
 * Transformação do mundo da câmera 2D para a tela, achada a partir de 2 pontos soltos
 * (o mundo em px: a tela padrão de 1080 x 1920). Zoom, giro, pan e tremor saem exatos.
 * Peças que desenham no plano de um cenário (aneis, bolido) usam isso.
 */
export function mundoParaTela(mundo: [number, number][] | undefined, px: Px[] | undefined): (x: number, y: number) => [number, number] {
  if (!mundo || !px || mundo.length < 2 || px.length < 2) return (x, y) => [x, y];
  const w0 = [mundo[0][0] * 1080, mundo[0][1] * 1920];
  const w1 = [mundo[1][0] * 1080, mundo[1][1] * 1920];
  const dwx = w1[0] - w0[0];
  const dwy = w1[1] - w0[1];
  const dsx = px[1].x - px[0].x;
  const dsy = px[1].y - px[0].y;
  const lw = Math.hypot(dwx, dwy) || 1;
  const esc = Math.hypot(dsx, dsy) / lw;
  const rot = Math.atan2(dsy, dsx) - Math.atan2(dwy, dwx);
  const c = Math.cos(rot) * esc;
  const s = Math.sin(rot) * esc;
  return (x, y) => {
    const dx = x - w0[0];
    const dy = y - w0[1];
    return [px[0].x + dx * c - dy * s, px[0].y + dx * s + dy * c];
  };
}

/** Zoom da câmera medido por 2 pontos soltos (1 = tela padrão). */
export function zoomDe(mundo: [number, number][] | undefined, px: Px[] | undefined): number {
  if (!mundo || !px || mundo.length < 2 || px.length < 2) return 1;
  const lw = Math.hypot((mundo[1][0] - mundo[0][0]) * 1080, (mundo[1][1] - mundo[0][1]) * 1920) || 1;
  return Math.hypot(px[1].x - px[0].x, px[1].y - px[0].y) / lw;
}
