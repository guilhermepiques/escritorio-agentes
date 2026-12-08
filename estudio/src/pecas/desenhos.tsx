// Desenhos em traço branco (sem marca, sem escudo): chuteira, prancheta tática, braçadeira de
// capitão, cartão amarelo, placar, janela. O traço "se desenha" de 0 a 1 (progresso `p`).
// Usado pela peça `desenho` e pelo `cartao-numero`. Tudo em viewBox 0 0 200 200.
import React from 'react';

export type NomeDesenho = 'chuteira' | 'prancheta' | 'bracadeira' | 'cartao-amarelo' | 'placar' | 'janela' | 'estrela';
export const NOMES_DESENHO: NomeDesenho[] = ['chuteira', 'prancheta', 'bracadeira', 'cartao-amarelo', 'placar', 'janela', 'estrela'];

/** Traço que se desenha: pathLength 1 + dashoffset. */
const T: React.FC<{ d: string; p: number; w?: number; cor: string; fill?: string; atraso?: number }> = ({ d, p, w = 7, cor, fill, atraso = 0 }) => {
  const q = Math.max(0, Math.min(1, (p - atraso) / Math.max(0.01, 1 - atraso)));
  return <path d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - q} stroke={cor} strokeWidth={w} fill={fill && q >= 1 ? fill : 'none'} strokeLinecap="round" strokeLinejoin="round" />;
};

/** Um desenho; `p` = quanto do traço já saiu (0 a 1); `t` = segundos (para os detalhes que se mexem); `extra` = de 0 a 1, a animação própria (jogada na prancheta, rachadura na janela). */
export const Desenho: React.FC<{ nome: NomeDesenho; p: number; t: number; cor?: string; destaque?: string; extra?: number }> = ({ nome, p, t, cor = '#ffffff', destaque = '#7CFF6B', extra = 0 }) => {
  const enche = Math.max(0, Math.min(1, (p - 0.75) / 0.25));
  switch (nome) {
    case 'chuteira':
      return (
        <g>
          <path d="M 24 120 C 24 98 40 92 58 92 L 92 92 C 104 70 120 60 140 62 L 156 64 C 166 92 176 104 178 122 C 180 136 170 142 156 142 L 40 142 C 30 142 24 134 24 120 Z" fill={destaque} opacity={0.18 * enche} />
          <T d="M 24 120 C 24 98 40 92 58 92 L 92 92 C 104 70 120 60 140 62 L 156 64 C 166 92 176 104 178 122 C 180 136 170 142 156 142 L 40 142 C 30 142 24 134 24 120 Z" p={p} cor={cor} />
          <T d="M 96 94 L 150 80 M 102 104 L 156 90 M 108 114 L 160 100" p={p} cor={cor} w={5} atraso={0.3} />
          <T d="M 40 142 L 40 156 M 70 142 L 70 156 M 100 142 L 100 156 M 130 142 L 130 156 M 160 142 L 160 156" p={p} cor={cor} w={6} atraso={0.5} />
          <T d="M 36 116 L 120 116" p={p} cor={destaque} w={6} atraso={0.6} />
        </g>
      );
    case 'prancheta': {
      // quadro tático: campo com bolinhas e setas que se desenham com `extra`
      const e = extra;
      return (
        <g>
          <T d="M 40 22 L 160 22 Q 170 22 170 32 L 170 182 Q 170 190 160 190 L 40 190 Q 30 190 30 182 L 30 32 Q 30 22 40 22 Z" p={p} cor={cor} fill="rgba(124,255,107,0.12)" />
          <T d="M 80 14 L 120 14 L 120 30 L 80 30 Z" p={p} cor={cor} w={6} />
          <T d="M 46 46 L 154 46 L 154 176 L 46 176 Z M 46 111 L 154 111 M 100 111 m -18 0 a 18 18 0 1 0 36 0 a 18 18 0 1 0 -36 0" p={p} cor={cor} w={3.5} atraso={0.3} />
          {[
            [70, 150],
            [130, 150],
            [100, 128],
            [72, 90],
            [128, 90],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={7} fill={destaque} opacity={Math.max(0, Math.min(1, (p - 0.6) * 3 - i * 0.15))} />
          ))}
          <path d="M 70 150 Q 60 118 72 96" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - Math.min(1, e * 2)} stroke={destaque} strokeWidth={4} fill="none" strokeLinecap="round" />
          <path d="M 128 90 Q 112 64 100 56" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - Math.max(0, Math.min(1, e * 2 - 1))} stroke={destaque} strokeWidth={4} fill="none" strokeLinecap="round" />
          <g opacity={Math.max(0, Math.min(1, e * 2 - 1.6) * 2.5)}>
            <path d="M 92 52 L 108 64 M 108 52 L 92 64" stroke="#ffffff" strokeWidth={5} strokeLinecap="round" />
          </g>
        </g>
      );
    }
    case 'bracadeira':
      return (
        <g>
          <path d="M 26 70 Q 100 50 174 70 L 174 132 Q 100 112 26 132 Z" fill="#ffffff" opacity={0.95 * enche} />
          <T d="M 26 70 Q 100 50 174 70 L 174 132 Q 100 112 26 132 Z" p={p} cor={cor} />
          <T d="M 30 80 Q 100 62 170 80 M 30 122 Q 100 104 170 122" p={p} cor={enche > 0 ? '#cfd8d3' : cor} w={3} atraso={0.4} />
          <text x={100} y={115} textAnchor="middle" fontFamily="Bungee, Arial Black, sans-serif" fontSize={64} fill={destaque === '#7CFF6B' ? '#1F8A3E' : destaque} opacity={enche}>
            C
          </text>
        </g>
      );
    case 'cartao-amarelo':
      return (
        <g transform={`rotate(${-8 + Math.sin(t * 2) * 2} 100 100)`}>
          <rect x={58} y={30} width={84} height={124} rx={10} fill="#FFD23F" opacity={enche} />
          <T d="M 68 30 L 132 30 Q 142 30 142 40 L 142 144 Q 142 154 132 154 L 68 154 Q 58 154 58 144 L 58 40 Q 58 30 68 30 Z" p={p} cor={cor} />
          <rect x={64} y={36} width={22} height={112} rx={8} fill="#ffffff" opacity={0.25 * enche} />
        </g>
      );
    case 'placar':
      return (
        <g>
          <T d="M 20 50 L 180 50 L 180 140 L 20 140 Z" p={p} cor={cor} fill="rgba(0,0,0,0.35)" />
          <T d="M 60 140 L 60 176 M 140 140 L 140 176" p={p} cor={cor} w={6} atraso={0.4} />
          <text x={70} y={115} textAnchor="middle" fontFamily="Bungee, sans-serif" fontSize={52} fill={destaque} opacity={enche}>1</text>
          <text x={100} y={112} textAnchor="middle" fontFamily="Bungee, sans-serif" fontSize={36} fill="#ffffff" opacity={enche}>×</text>
          <text x={130} y={115} textAnchor="middle" fontFamily="Bungee, sans-serif" fontSize={52} fill="#ffffff" opacity={enche}>0</text>
        </g>
      );
    case 'janela': {
      // janela de casa em traço, com rachadura que corre com `extra`
      return (
        <g>
          <T d="M 34 24 L 166 24 L 166 176 L 34 176 Z" p={p} cor={cor} w={8} fill="rgba(95,211,224,0.12)" />
          <T d="M 100 24 L 100 176 M 34 100 L 166 100" p={p} cor={cor} w={6} atraso={0.35} />
          <T d="M 22 182 L 178 182" p={p} cor={cor} w={8} atraso={0.5} />
          <path
            d="M 128 54 L 116 70 L 132 82 L 112 96 M 116 70 L 100 66 M 132 82 L 154 88 M 112 96 L 120 120 L 108 140 M 120 120 L 146 128"
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1 - extra}
            stroke="#ffffff"
            strokeWidth={3.5}
            fill="none"
            strokeLinecap="round"
          />
          <path d="M 44 34 L 70 34 L 44 70 Z" fill="#ffffff" opacity={0.15 * enche} />
        </g>
      );
    }
    case 'estrela':
      return (
        <g>
          <path d="M 100 20 L 122 74 L 180 78 L 135 114 L 150 172 L 100 140 L 50 172 L 65 114 L 20 78 L 78 74 Z" fill={destaque} opacity={enche} />
          <T d="M 100 20 L 122 74 L 180 78 L 135 114 L 150 172 L 100 140 L 50 172 L 65 114 L 20 78 L 78 74 Z" p={p} cor={cor} />
        </g>
      );
  }
};
