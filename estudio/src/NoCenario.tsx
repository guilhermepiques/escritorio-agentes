// Peça que faz parte do cenário ("noCenario" na peça): sombra no chão, luz da hora do cenário
// e um pouco de perspectiva (inclinada para trás e virando de leve com o pan da câmera).
// A sombra mede a peça a cada quadro (cresce junto quando a peça entra crescendo).
import React, { useLayoutEffect, useRef, useState } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import type { Cena as TCena } from './tipos';
import { poseCamera2D } from './camera2d';
import { HORA_PADRAO } from './cenarios';
import type { Hora } from './cenarios/comum';

export type ConfigNoCenario = {
  sombra?: boolean | number; // número = força da sombra (padrão 1)
  luz?: boolean; // tinge a peça com a luz da hora (padrão sim)
  perspectiva?: boolean | number; // número = graus de inclinação para trás (padrão 6)
  chao?: number; // px entre o pé da peça e a sombra (padrão 8)
};

/** Luz de cada hora: filtro da peça, sombra projetada (dx, dy, desfoque, cor) e a sombra no chão. */
const LUZ: Record<Hora, { filtro: string; projetada: [number, number, number, string]; chao: { cor: string /* r,g,b */; esticar: number; inclinar: number; dx: number } }> = {
  dia: { filtro: '', projetada: [0, 16, 12, 'rgba(0,0,0,0.32)'], chao: { cor: '0,0,0', esticar: 1, inclinar: 0, dx: 0 } },
  'por-do-sol': { filtro: 'sepia(0.2) saturate(1.18) brightness(0.95)', projetada: [22, 20, 16, 'rgba(45,10,50,0.42)'], chao: { cor: '45,10,50', esticar: 1.35, inclinar: -28, dx: 60 } },
  noite: { filtro: 'brightness(0.84) saturate(0.82) contrast(1.04)', projetada: [0, 12, 22, 'rgba(0,0,25,0.5)'], chao: { cor: '0,0,30', esticar: 1.1, inclinar: 0, dx: 0 } },
};

type Base = { cx: number; largura: number; pe: number };

export const NoCenario: React.FC<{ config: true | ConfigNoCenario; cena: TCena; children: React.ReactNode }> = ({ config, cena, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cfg: ConfigNoCenario = config === true ? {} : config;
  const hora: Hora = cena.cenario ? ((cena.cenario.hora as Hora | undefined) ?? HORA_PADRAO[cena.cenario.nome] ?? 'dia') : 'dia';
  const luz = LUZ[hora];
  const ref = useRef<HTMLDivElement>(null);
  const [base, setBase] = useState<Base | null>(null);

  // mede onde a peça está desenhada (união das caixas de dentro), em px do próprio bloco, sem a escala da entrada
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !el.offsetWidth) return;
    const caixa = el.getBoundingClientRect();
    const k = caixa.width / el.offsetWidth || 1;
    let x0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const filho of Array.from(el.querySelectorAll('*'))) {
      const r = filho.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.width > caixa.width * 0.98) continue;
      x0 = Math.min(x0, r.left);
      x1 = Math.max(x1, r.right);
      y1 = Math.max(y1, r.bottom);
    }
    if (x1 <= x0) return;
    const nova = { cx: ((x0 + x1) / 2 - caixa.left) / k, largura: (x1 - x0) / k, pe: (y1 - caixa.top) / k };
    if (!base || Math.abs(nova.cx - base.cx) > 1 || Math.abs(nova.largura - base.largura) > 1 || Math.abs(nova.pe - base.pe) > 1) setBase(nova);
  });

  const usarLuz = cfg.luz !== false;
  const forca = cfg.sombra === false ? 0 : typeof cfg.sombra === 'number' ? cfg.sombra : 1;
  const inclinacao = cfg.perspectiva === false ? 0 : typeof cfg.perspectiva === 'number' ? cfg.perspectiva : 6;
  // vira de leve com o pan da câmera, como um objeto de pé no mundo
  const pose = cena.camera2d ? poseCamera2D(cena.camera2d, frame / fps) : null;
  const virar = inclinacao && pose ? Math.max(-10, Math.min(10, (pose.x - 0.5) * -40)) : 0;
  const [dx, dy, desf, cor] = luz.projetada;
  const filtros = [usarLuz ? luz.filtro : '', forca ? `drop-shadow(${dx * forca}px ${dy * forca}px ${desf}px ${cor})` : ''].filter(Boolean).join(' ');
  const chao = cfg.chao ?? 8;
  const altSombra = base ? Math.max(28, base.largura * 0.11) : 0;

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      {forca && base ? (
        <div
          style={{
            position: 'absolute',
            left: base.cx - (base.largura * 0.95 * luz.chao.esticar) / 2 + luz.chao.dx,
            top: base.pe + chao - altSombra / 2,
            width: base.largura * 0.95 * luz.chao.esticar,
            height: altSombra,
            borderRadius: '50%',
            background: `radial-gradient(ellipse at center, rgba(${luz.chao.cor},0.62) 0%, rgba(${luz.chao.cor},0.38) 40%, rgba(${luz.chao.cor},0) 72%)`,
            opacity: Math.min(1, forca),
            transform: luz.chao.inclinar ? `skewX(${luz.chao.inclinar}deg)` : undefined,
          }}
        />
      ) : null}
      <div
        ref={ref}
        style={{
          width: '100%',
          filter: filtros || undefined,
          transformOrigin: '50% 100%',
          transform: inclinacao ? `perspective(1600px) rotateX(${inclinacao}deg) rotateY(${virar}deg)` : undefined,
        }}
      >
        {children}
      </div>
    </div>
  );
};
