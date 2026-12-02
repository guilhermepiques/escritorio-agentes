import React from 'react';
import type { PropsPeca } from '../tipos';
import { fonte } from '../estilos/fontes';

type Dados = { texto: string; cor?: string; corTexto?: string; tamanho?: number; maiusculas?: boolean };

export const Etiqueta: React.FC<PropsPeca<Dados>> = ({ dados, estilo }) => (
  <div style={{ display: 'flex', justifyContent: 'center' }}>
    <div
      style={{
        ...fonte(estilo.fonteApoio),
        fontSize: dados.tamanho ?? 46,
        padding: '12px 34px',
        borderRadius: 999,
        background: dados.cor ?? estilo.cores.contorno,
        color: dados.corTexto ?? estilo.cores.destaque,
        textTransform: dados.maiusculas === false ? 'none' : 'uppercase',
        letterSpacing: dados.maiusculas === false ? 0 : 2,
        whiteSpace: 'nowrap',
        boxShadow: '0 6px 18px rgba(40,25,15,0.25)',
      }}
    >
      {dados.texto}
    </div>
  </div>
);
