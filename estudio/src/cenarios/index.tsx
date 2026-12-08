// Cenários ilustrados de tela cheia (no lugar do fundo), em camadas com parallax.
// Cenário novo: crie src/cenarios/<nome>.tsx, importe aqui e ponha uma linha no CENARIOS
// (formato  'nome': Componente,  uma por linha — o render.mjs lê esta lista). Descreva no CATALOGO.md.
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Cenario2D, Estilo } from '../tipos';
import type { Pose2D } from '../camera2d';
import type { Hora, PropsCenario } from './comum';
import { Estrada } from './estrada';
import { Orla } from './orla';
import { Piscina } from './piscina';
import { Papel } from './papel';
import { Palco } from './palco';
import { Rua } from './rua';
import { Quarto } from './quarto';
import { Campo } from './campo';
import { Espaco } from './espaco';
import { Gramado } from './gramado';
import { MapaNoite } from './mapa-noite';

export const CENARIOS: Record<string, React.FC<PropsCenario>> = {
  'estrada': Estrada,
  'orla': Orla,
  'piscina': Piscina,
  'papel': Papel,
  'palco': Palco,
  'rua': Rua,
  'quarto': Quarto,
  'campo': Campo,
  'espaco': Espaco,
  'gramado': Gramado,
  'mapa-noite': MapaNoite,
};

export const HORA_PADRAO: Record<string, Hora> = { estrada: 'por-do-sol', orla: 'noite', piscina: 'dia', papel: 'dia', palco: 'noite', rua: 'dia', quarto: 'dia', campo: 'dia', espaco: 'noite', gramado: 'noite', 'mapa-noite': 'noite' };

export const Cenario: React.FC<{ cenario: Cenario2D; estilo: Estilo; pose: Pose2D; inicioGlobal: number }> = ({ cenario, pose, inicioGlobal }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const Comp = CENARIOS[cenario.nome];
  const t = (frame + inicioGlobal) / fps;
  const hora = cenario.hora ?? HORA_PADRAO[cenario.nome] ?? 'dia';
  const escurecer = cenario.escurecer ?? 0;
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      {Comp ? <Comp dados={cenario} t={t} pose={pose} hora={hora} /> : <div style={{ background: '#fff', color: 'red', fontSize: 50, padding: 20 }}>CENÁRIO DESCONHECIDO: {cenario.nome}</div>}
      {/* vinheta leve + escurecer (para o texto ler melhor por cima) */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.32) 100%)' }} />
      {escurecer > 0 ? <AbsoluteFill style={{ background: `rgba(0,0,0,${Math.min(0.85, escurecer)})` }} /> : null}
    </AbsoluteFill>
  );
};
