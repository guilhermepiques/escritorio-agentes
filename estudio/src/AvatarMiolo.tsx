// Foto de perfil do canal: o Miolo no centro de um quadrado (as redes cortam em círculo).
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { DesenhoMiolo } from './Miolo';
import type { ExpressaoMiolo, PoseMiolo } from './tipos';

export type PropsAvatar = { fundo: string; anel?: string; expressao?: ExpressaoMiolo; pose?: PoseMiolo };

export const AvatarMiolo: React.FC<PropsAvatar> = ({ fundo, anel, expressao = 'normal', pose = 'acenando' }) => {
  const larg = 1400; // a cabeça enche o círculo
  const alt = (larg * 302) / 280;
  return (
    <AbsoluteFill style={{ background: fundo }}>
      {anel ? <AbsoluteFill style={{ borderRadius: '50%', border: `34px solid ${anel}`, margin: 0 }} /> : null}
      {/* o corpo fica no centro do círculo; pernas e tênis podem sair um pouco pela base */}
      <div style={{ position: 'absolute', left: 540 - larg * (140 / 280), top: 560 - alt * (128 / 302), width: larg, height: alt }}>
        <DesenhoMiolo expressao={expressao} pose={pose} t={0.11} />
      </div>
    </AbsoluteFill>
  );
};
