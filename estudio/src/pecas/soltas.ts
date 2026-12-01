// Peças "soltas": ficam num ponto da tela em vez de entrar na pilha do meio.
// O ponto vem de "ponto" ([x, y] de 0 a 1 na tela) ou de "ancora" ([x, y, z] no palco 3D).
// Presa a uma âncora 3D, a peça acompanha o objeto quando a câmera anda.

/** Ponto já convertido para pixels da tela (1080 x 1920). */
export type Px = { x: number; y: number; visivel: boolean };

/** Peças que desenham por conta própria a partir dos pontos (ocupam a tela inteira). */
export const PECAS_DE_PONTO = ['anotacao', 'marca-x', 'alvo'];

export const ehSolta = (p: Record<string, unknown>) =>
  p.ancora !== undefined || p.ancoras !== undefined || p.ponto !== undefined || p.pontos !== undefined;

/** Vermelho de caneta das referências. */
export const VERMELHO_CANETA = '#e0392b';

/** Variação pequena e sempre igual para o mesmo número (o traço à mão não fica perfeito). */
export const tremido = (n: number) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x) - 0.5;
};
