// Objetos do vídeo do Pix (metros, maquete vista de drone): celular com tela animada (sem marca nem logo),
// envelope do Pix com brilho, prédio do Banco Central (genérico), galpão do catálogo de chaves com estantes
// de gavetas, fachada de banco (genérica, sem nome), cofre com moedas e platô.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import type { PropsModelo } from '../modelos';
import { MatReal, caixaArredondada, caixaRedonda, fonteCanvas, prog, useCanvasTextura } from './comum';
import { semente, texturaProcedural } from '../texturas';

const VERDE = '#2f9c84';
const VERDE_CLARO = '#3fb59a';

// ======================= CELULAR =======================
// Smartphone genérico 7,5 × 15,5 × 0,85 cm (use "escala" para deixá-lo gigante na maquete), deitado com a
// tela para cima (+y) e o topo para -z. Alumínio grafite fosco, vidro com borda fina e furo da câmera.
// dados (tempos): modo "envio" | "recebe"; chaveDe/chaveAte (digitação), enviarEm (botão afunda),
// confirmacaoEm (cartão sobe), confirmaEm (botão afunda), enviadoEm, notificacaoEm, piscaEm.
const CHAVE = 'lucas.s@email.com';
const Celular: React.FC<PropsModelo> = ({ t, dados }) => {
  const L = 0.075;
  const C = 0.155;
  const E = 0.0085;
  const corpo = useMemo(() => caixaArredondada(L, C, E, 0.011, 0.0018), []);
  const modo = String(dados.modo ?? 'envio');
  const tm = (k: string) => (dados[k] !== undefined ? Number(dados[k]) : 1e9);
  const chaveP = dados.chaveDe !== undefined ? prog(t, tm('chaveDe'), Math.max(0.1, tm('chaveAte') - tm('chaveDe'))) : dados.chaveCheia ? 1 : 0;
  const nChave = Math.round(chaveP * CHAVE.length);
  const aperta = (em: number) => (t >= em && t < em + 0.35 ? Math.sin(((t - em) / 0.35) * Math.PI) : 0);
  const pEnviar = aperta(tm('enviarEm'));
  const pConf = prog(t, tm('confirmacaoEm'), 0.35);
  const pConfirma = aperta(tm('confirmaEm'));
  const pEnviado = prog(t, tm('enviadoEm'), 0.3);
  const pNotif = prog(t, tm('notificacaoEm'), 0.35);
  const pisca = t >= tm('piscaEm') ? 0.5 + 0.5 * Math.sin((t - tm('piscaEm')) * 7) : 0;
  const cursor = Math.floor(t * 2.5) % 2;
  const q = (x: number) => Math.round(x * 20);
  const chave = [modo, nChave, q(pEnviar), q(pConf), q(pConfirma), q(pEnviado), q(pNotif), q(pisca), chaveP > 0 && chaveP < 1 ? cursor : 0].join('|');
  const tela = useCanvasTextura(560, 1160, chave, (g, w, h) => {
    if (modo === 'recebe') {
      // tela apagada até a notificação; depois, tela de bloqueio com a notificação descendo
      g.fillStyle = '#0b0d0e';
      g.fillRect(0, 0, w, h);
      if (pNotif <= 0) return;
      g.globalAlpha = Math.min(1, pNotif * 1.6);
      const fundo = g.createLinearGradient(0, 0, 0, h);
      fundo.addColorStop(0, '#d9c6ad');
      fundo.addColorStop(1, '#8fa39a');
      g.fillStyle = fundo;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#fbf7f0';
      g.textAlign = 'center';
      g.font = fonteCanvas(120, 'Inter', '300' as string);
      g.font = fonteCanvas(120, 'Inter', '600');
      g.fillText('9:41', w / 2, 300);
      g.font = fonteCanvas(30, 'Inter', '600');
      g.fillText('segunda-feira, 30 de novembro', w / 2, 350);
      const y = 430 - (1 - pNotif) * 140;
      g.fillStyle = 'rgba(251,248,242,0.95)';
      caixaRedonda(g, 30, y, w - 60, 170, 34);
      g.fill();
      g.fillStyle = VERDE;
      caixaRedonda(g, 56, y + 30, 64, 64, 16);
      g.fill();
      g.strokeStyle = '#ffffff';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(72, y + 62);
      g.lineTo(84, y + 75);
      g.lineTo(104, y + 48);
      g.stroke();
      g.textAlign = 'left';
      g.fillStyle = '#2b2622';
      g.font = fonteCanvas(28, 'Inter', '600');
      g.fillText('Banco Verde · agora', 140, y + 56);
      g.font = fonteCanvas(38, 'Inter', '800');
      g.fillText('Você recebeu R$ 10,00', 140, y + 112);
      g.globalAlpha = 1;
      return;
    }
    // ---- tela de envio ----
    g.fillStyle = '#f6f3ee';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2b2622';
    g.font = fonteCanvas(26, 'Inter', '700');
    g.textAlign = 'left';
    g.fillText('9:41', 46, 62);
    g.textAlign = 'right';
    g.fillRect(w - 86, 44, 42, 20);
    g.textAlign = 'left';
    g.font = fonteCanvas(52, 'Inter', '800');
    g.fillText('Transferir', 46, 190);
    g.fillStyle = '#7a746b';
    g.font = fonteCanvas(28, 'Inter', '600');
    g.fillText('Valor', 46, 280);
    g.fillStyle = '#2b2622';
    g.font = fonteCanvas(110, 'Inter', '800');
    g.fillText('R$ 10,00', 40, 400);
    g.fillStyle = '#7a746b';
    g.font = fonteCanvas(28, 'Inter', '600');
    g.fillText('Chave', 46, 500);
    g.strokeStyle = nChave > 0 && nChave < CHAVE.length ? VERDE : '#cfc8bd';
    g.lineWidth = 4;
    g.fillStyle = '#ffffff';
    caixaRedonda(g, 40, 525, w - 80, 104, 22);
    g.fill();
    g.stroke();
    g.fillStyle = '#2b2622';
    g.font = fonteCanvas(38, 'Inter', '600');
    const digitado = CHAVE.slice(0, nChave);
    g.fillText(digitado, 70, 592);
    if (chaveP > 0 && chaveP < 1 && cursor) g.fillRect(72 + g.measureText(digitado).width, 556, 4, 48);
    if (nChave === 0) {
      g.fillStyle = '#b3aca1';
      g.fillText('celular, e-mail ou documento', 70, 592);
    }
    // botão Enviar
    const sobe = pEnviar * 10;
    g.fillStyle = pisca > 0 ? `rgba(47,156,132,${0.75 + pisca * 0.25})` : VERDE;
    caixaRedonda(g, 40 + sobe, 980 + sobe, w - 80 - sobe * 2, 120 - sobe * 2, 30);
    g.fill();
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.font = fonteCanvas(44, 'Inter', '800');
    g.fillText('Enviar R$ 10', w / 2, 1056);
    // cartão de confirmação subindo
    if (pConf > 0) {
      g.fillStyle = `rgba(30,25,20,${0.35 * pConf})`;
      g.fillRect(0, 0, w, h);
      const y = h - 560 * pConf;
      g.fillStyle = '#ffffff';
      caixaRedonda(g, 0, y, w, 600, 40);
      g.fill();
      g.textAlign = 'left';
      g.fillStyle = '#7a746b';
      g.font = fonteCanvas(28, 'Inter', '600');
      g.fillText('Confirme os dados', 46, y + 80);
      g.fillStyle = '#2b2622';
      g.font = fonteCanvas(44, 'Inter', '800');
      g.fillText('Lucas S. · Banco Verde', 46, y + 160);
      g.font = fonteCanvas(64, 'Inter', '800');
      g.fillText('R$ 10,00', 46, y + 260);
      const s2 = pConfirma * 10;
      g.fillStyle = VERDE;
      caixaRedonda(g, 40 + s2, y + 360 + s2, w - 80 - s2 * 2, 120 - s2 * 2, 30);
      g.fill();
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.font = fonteCanvas(44, 'Inter', '800');
      g.fillText('Confirmar', w / 2, y + 436);
    }
    if (pEnviado > 0) {
      g.globalAlpha = pEnviado;
      g.fillStyle = '#f6f3ee';
      g.fillRect(0, 0, w, h);
      g.fillStyle = VERDE;
      g.beginPath();
      g.arc(w / 2, 480, 110 * (0.7 + 0.3 * pEnviado), 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#ffffff';
      g.lineWidth = 18;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(w / 2 - 48, 482);
      g.lineTo(w / 2 - 12, 520);
      g.lineTo(w / 2 + 52, 440);
      g.stroke();
      g.fillStyle = '#2b2622';
      g.textAlign = 'center';
      g.font = fonteCanvas(64, 'Inter', '800');
      g.fillText('Enviado ✓', w / 2, 700);
      g.globalAlpha = 1;
    }
  });
  const lente = (x: number, z: number) => (
    <group key={`${x}${z}`} position={[x, -0.0012, z]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0062, 0.0066, 0.0016, 28]} />
        <MatReal c="#8d9093" metal={1} rug={0.25} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.0009, 0]}>
        <cylinderGeometry args={[0.0045, 0.0045, 0.0004, 28]} />
        <MatReal c="#0d1014" rug={0.05} verniz={1} />
      </mesh>
    </group>
  );
  return (
    <group position={[0, E / 2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh geometry={corpo} castShadow receiveShadow>
        <MatReal c="#3b3e42" metal={0.7} rug={0.42} />
      </mesh>
      {/* borda preta fina + tela */}
      <mesh position={[0, 0, E / 2 + 0.0002]}>
        <planeGeometry args={[L - 0.0026, C - 0.0026]} />
        <MatReal c="#050607" rug={0.2} />
      </mesh>
      <mesh position={[0, 0, E / 2 + 0.0004]}>
        <planeGeometry args={[L - 0.0052, C - 0.0052]} />
        <MatReal c="#ffffff" mapa={tela} mapaEmissivo={tela} emissivo="#ffffff" forcaEmissivo={0.22} rug={0.35} />
      </mesh>
      {/* furo da câmera de frente */}
      <mesh position={[0, C / 2 - 0.0075, E / 2 + 0.0006]}>
        <circleGeometry args={[0.0018, 20]} />
        <MatReal c="#020203" rug={0.1} />
      </mesh>
      {/* vidro por cima (reflete o céu) */}
      <mesh position={[0, 0, E / 2 + 0.0008]} renderOrder={3}>
        <planeGeometry args={[L - 0.0024, C - 0.0024]} />
        <MatReal c="#ffffff" rug={0.04} opac={0.1} vidro verniz={1} />
      </mesh>
      {/* botões laterais */}
      {[[0.032, 0.022], [0.032, 0.004]].map(([y, l], i) => (
        <mesh key={i} position={[-L / 2 - 0.0006, y, 0]}>
          <boxGeometry args={[0.0014, 0.014 + l * 0, 0.0035]} />
          <MatReal c="#33363a" metal={0.7} rug={0.35} />
        </mesh>
      ))}
      <mesh position={[L / 2 + 0.0006, 0.024, 0]}>
        <boxGeometry args={[0.0014, 0.02, 0.0035]} />
        <MatReal c="#33363a" metal={0.7} rug={0.35} />
      </mesh>
      {/* módulo de câmera atrás, com duas lentes */}
      <group position={[-L / 2 + 0.019, C / 2 - 0.021, -E / 2]}>
        <mesh position={[0, 0, -0.0008]} rotation={[Math.PI / 2, 0, 0]}>
          <boxGeometry args={[0.03, 0.0016, 0.03]} />
          <MatReal c="#2f3236" metal={0.6} rug={0.3} />
        </mesh>
        <group rotation={[-Math.PI / 2, 0, 0]}>
          {lente(-0.006, -0.006)}
          {lente(0.006, 0.006)}
        </group>
      </group>
    </group>
  );
};

// ======================= ENVELOPE DO PIX =======================
// Envelope de papel (2 × 1,3 m na maquete) com brilho verde-água. Use "brilhoProprio" para acender mais.
const Envelope: React.FC<PropsModelo> = ({ t }) => {
  const aba = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-1, 0.65);
    s.lineTo(1, 0.65);
    s.lineTo(0, -0.1);
    s.closePath();
    return new THREE.ShapeGeometry(s);
  }, []);
  const pulso = 0.8 + Math.sin(t * 6) * 0.2;
  return (
    <group position={[0, 0.7, 0]}>
      <mesh castShadow>
        <boxGeometry args={[2, 1.3, 0.06]} />
        <MatReal c="#f3ecdd" rug={0.9} emissivo={VERDE_CLARO} forcaEmissivo={0.25 * pulso} />
      </mesh>
      <mesh geometry={aba} position={[0, 0, 0.032]}>
        <MatReal c="#e8dfcc" rug={0.9} emissivo={VERDE_CLARO} forcaEmissivo={0.2 * pulso} />
      </mesh>
      <mesh position={[0, 0, 0.035]}>
        <circleGeometry args={[0.16, 24]} />
        <MatReal c={VERDE} rug={0.4} emissivo={VERDE_CLARO} forcaEmissivo={1.2 * pulso} />
      </mesh>
      {/* halo de luz em volta */}
      <mesh>
        <sphereGeometry args={[1.5, 24, 16]} />
        <meshBasicMaterial color={VERDE_CLARO} transparent opacity={0.13 * pulso} depthWrite={false} />
      </mesh>
    </group>
  );
};

/** Bolinha de luz do rastro do envelope (o gerador põe várias, atrasadas). dados: tamanho, opacidade. */
const Brilho: React.FC<PropsModelo> = ({ dados }) => (
  <mesh position={[0, 0.7, 0]}>
    <sphereGeometry args={[Number(dados.tamanho ?? 0.5), 16, 12]} />
    <meshBasicMaterial color={VERDE_CLARO} transparent opacity={Number(dados.opacidade ?? 0.35)} depthWrite={false} />
  </mesh>
);

// ======================= PRÉDIO DO BANCO CENTRAL (GENÉRICO) =======================
// Torre escura de vidro 18 × 44 × 18 m sobre um embasamento de pedra, com porta de vidro na frente (+z).
// dados: acendeDe / acendeAte (as janelas acendem uma a uma), apagaEm.
export const BC = { L: 18, A: 44, base: 4 };
const BancoCentral: React.FC<PropsModelo> = ({ t, dados }) => {
  const { L, A, base } = BC;
  const de = dados.acendeDe !== undefined ? Number(dados.acendeDe) : 1e9;
  const ate = dados.acendeAte !== undefined ? Number(dados.acendeAte) : de + 1;
  const apaga = dados.apagaEm !== undefined ? Number(dados.apagaEm) : 1e9;
  const p = prog(t, de, ate - de) * (1 - prog(t, apaga, 0.5));
  const nivel = Math.round(p * 40);
  const janelas = useCanvasTextura(512, 1024, String(nivel), (g, w, h) => {
    g.fillStyle = '#1e242c';
    g.fillRect(0, 0, w, h);
    const col = 8;
    const lin = 22;
    const r = semente(77);
    const ordem = Array.from({ length: col * lin }, () => r());
    for (let y = 0; y < lin; y++)
      for (let x = 0; x < col; x++) {
        const k = ordem[y * col + x];
        const acesa = k < nivel / 40;
        g.fillStyle = acesa ? '#ffd48a' : k > 0.85 ? '#3a4552' : '#2a323c';
        g.fillRect(8 + x * (w / col), 10 + y * (h / lin), w / col - 16, h / lin - 18);
      }
  });
  const reflexo = useCanvasTextura(512, 1024, 'reflexo', (g, w, h) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    const col = 8;
    const lin = 22;
    for (let y = 0; y < lin; y++) for (let x = 0; x < col; x++) {
      g.fillStyle = '#fff';
      g.fillRect(8 + x * (w / col), 10 + y * (h / lin), w / col - 16, h / lin - 18);
    }
  }, { cor: false });
  const fachada = (rot: number) => (
    <mesh key={rot} rotation={[0, rot, 0]} position={[Math.sin(rot) * (L / 2 + 0.02), base + A / 2, Math.cos(rot) * (L / 2 + 0.02)]}>
      <planeGeometry args={[L - 1, A - 1]} />
      <MatReal c="#ffffff" mapa={janelas} mapaEmissivo={janelas} emissivo="#ffffff" forcaEmissivo={0.9 * p + 0.02} rug={0.15} metal={0.6} relevo={reflexo} forcaRelevo={0.02} />
    </mesh>
  );
  return (
    <group>
      {/* embasamento de pedra com escadaria e porta */}
      <mesh position={[0, base / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[L + 6, base, L + 6]} />
        <MatReal c="#c9c0b0" rug={0.85} />
      </mesh>
      {Array.from({ length: 4 }, (_, i) => (
        <mesh key={i} position={[0, base * (i + 0.5) / 4 / 1, L / 2 + 3 + 2.4 - i * 0.6]} castShadow receiveShadow>
          <boxGeometry args={[10, base * (i + 1) / 4, 1.2]} />
          <MatReal c="#d6cdbd" rug={0.85} />
        </mesh>
      ))}
      <mesh position={[0, base + 2.2, L / 2 + 0.05]}>
        <planeGeometry args={[5, 4.4]} />
        <MatReal c="#1b2127" rug={0.1} metal={0.5} emissivo="#ffd48a" forcaEmissivo={0.15} />
      </mesh>
      {/* torre */}
      <mesh position={[0, base + A / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[L, A, L]} />
        <MatReal c="#262d35" rug={0.3} metal={0.5} />
      </mesh>
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map(fachada)}
      {/* coroamento */}
      <mesh position={[0, base + A + 0.6, 0]} castShadow>
        <boxGeometry args={[L + 0.8, 1.2, L + 0.8]} />
        <MatReal c="#3a424c" rug={0.4} metal={0.4} />
      </mesh>
      {/* frisos verticais */}
      {[-1, 1].map((sx) => [-1, 1].map((sz) => (
        <mesh key={`${sx}${sz}`} position={[sx * L / 2, base + A / 2, sz * L / 2]} castShadow>
          <boxGeometry args={[0.8, A, 0.8]} />
          <MatReal c="#3a424c" rug={0.4} metal={0.4} />
        </mesh>
      )))}
    </group>
  );
};

// ======================= GALPÃO DO CATÁLOGO DE CHAVES =======================
// Galpão 34 × 9 × 14 m com a frente (+z) aberta e fileiras de estantes altas de gavetas.
// dados: gavetaEm (a gaveta da frente abre e solta uma ficha).
export const ARQ = { L: 34, A: 9, P: 14 };
const Arquivo: React.FC<PropsModelo> = ({ t, dados }) => {
  const { L, A, P } = ARQ;
  const gavetas = useCanvasTextura(512, 512, 'gavetas', (g, w, h) => {
    g.fillStyle = '#b9ad98';
    g.fillRect(0, 0, w, h);
    const n = 8;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const px = (x * w) / n;
      const py = (y * h) / n;
      g.fillStyle = (x + y) % 3 === 0 ? '#cbbfa9' : '#c2b6a0';
      g.fillRect(px + 3, py + 3, w / n - 6, h / n - 6);
      g.fillStyle = '#6d6455';
      g.fillRect(px + w / n / 2 - 10, py + h / n * 0.55, 20, 5);
      g.fillStyle = '#efe8da';
      g.fillRect(px + w / n / 2 - 14, py + h / n * 0.2, 28, 12);
    }
  });
  const telhado = useMemo(() => {
    const tx = texturaProcedural('telha', '#9a9a92').clone();
    tx.repeat.set(8, 3);
    tx.needsUpdate = true;
    return tx;
  }, []);
  const estante = (x: number, z: number, key: string) => {
    const tx = gavetas.clone();
    tx.repeat.set(3, 3);
    tx.wrapS = THREE.RepeatWrapping;
    tx.wrapT = THREE.RepeatWrapping;
    tx.needsUpdate = true;
    return (
      <group key={key} position={[x, 0, z]}>
        <mesh position={[0, 3.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.4, 7.2, 10]} />
          <MatReal c="#8a7d68" rug={0.7} />
        </mesh>
        {[-1, 1].map((l) => (
          <mesh key={l} position={[l * 0.71, 3.6, 0]} rotation={[0, (l * Math.PI) / 2, 0]}>
            <planeGeometry args={[10, 7.2]} />
            <MatReal c="#ffffff" mapa={tx} rug={0.7} />
          </mesh>
        ))}
      </group>
    );
  };
  const gavetaEm = dados.gavetaEm !== undefined ? Number(dados.gavetaEm) : 1e9;
  const abre = prog(t, gavetaEm, 0.35);
  const ficha = prog(t, gavetaEm + 0.3, 0.4);
  return (
    <group>
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <boxGeometry args={[L, 0.1, P]} />
        <MatReal c="#b8ad9c" rug={0.8} />
      </mesh>
      {/* paredes do fundo e laterais */}
      <mesh position={[0, A / 2, -P / 2]} castShadow receiveShadow>
        <boxGeometry args={[L, A, 0.3]} />
        <MatReal c="#d8cdb9" rug={0.9} />
      </mesh>
      {[-1, 1].map((l) => (
        <mesh key={l} position={[(l * L) / 2, A / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.3, A, P]} />
          <MatReal c="#d8cdb9" rug={0.9} />
        </mesh>
      ))}
      {/* pilares da frente aberta */}
      {[-L / 2 + 0.3, -L / 6, L / 6, L / 2 - 0.3].map((x) => (
        <mesh key={x} position={[x, A / 2, P / 2 - 0.3]} castShadow>
          <boxGeometry args={[0.6, A, 0.6]} />
          <MatReal c="#cfc3ae" rug={0.85} />
        </mesh>
      ))}
      <mesh position={[0, A - 0.5, P / 2 - 0.3]} castShadow>
        <boxGeometry args={[L, 1, 0.6]} />
        <MatReal c="#cfc3ae" rug={0.85} />
      </mesh>
      {/* telhado de duas águas, cinza */}
      {[-1, 1].map((l) => (
        <mesh key={l} position={[0, A + 1.4, (l * P) / 4]} rotation={[l * 0.38, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[L + 1, 0.25, P / 2 + 1.2]} />
          <MatReal c="#ffffff" mapa={telhado} rug={0.8} />
        </mesh>
      ))}
      {/* estantes */}
      {[-13, -9, -5, -1, 3, 7, 11].map((x, i) => estante(x, -0.5, `e${i}`))}
      {/* a gaveta que abre (na estante de x = 3, lado +x, a 2,4 m do chão) e a ficha */}
      <group position={[3.71 + abre * 0.9, 2.4, 2.2]}>
        <mesh castShadow>
          <boxGeometry args={[1.0 + 0.02, 0.72, 1.12]} />
          <MatReal c="#cbbfa9" rug={0.7} />
        </mesh>
        <mesh position={[0.52, 0, 0]}>
          <boxGeometry args={[0.04, 0.08, 0.3]} />
          <MatReal c="#6d6455" metal={0.6} rug={0.4} />
        </mesh>
        {ficha > 0 ? (
          <mesh position={[0.1, 0.36 + ficha * 0.55, 0]} rotation={[0, Math.PI / 2, 0.15 * ficha]} castShadow>
            <boxGeometry args={[0.7, 0.9, 0.02]} />
            <MatReal c="#fbf7ee" rug={0.9} emissivo={VERDE_CLARO} forcaEmissivo={0.25 * ficha} />
          </mesh>
        ) : null}
      </group>
    </group>
  );
};

// ======================= FACHADA DE BANCO (GENÉRICA, SEM NOME) =======================
// Prédio de 3 andares 16 × 12 × 12 m com colunas, frontão e escadinha. cores: principal.
const Banco: React.FC<PropsModelo> = ({ cor }) => {
  const c = cor('principal', '#eadfc8');
  const escuro = '#3a3630';
  return (
    <group>
      <mesh position={[0, 6, 0]} castShadow receiveShadow>
        <boxGeometry args={[16, 12, 12]} />
        <MatReal c={c} rug={0.85} />
      </mesh>
      {[-5.5, -1.8, 1.8, 5.5].map((x) => (
        <mesh key={x} position={[x, 4.6, 6.6]} castShadow>
          <cylinderGeometry args={[0.55, 0.6, 8.6, 20]} />
          <MatReal c="#f3ecdf" rug={0.7} />
        </mesh>
      ))}
      <mesh position={[0, 9.3, 6.6]} castShadow>
        <boxGeometry args={[14.4, 0.9, 1.6]} />
        <MatReal c="#f3ecdf" rug={0.7} />
      </mesh>
      <mesh position={[0, 0.35, 7.4]} castShadow receiveShadow>
        <boxGeometry args={[13, 0.7, 2.2]} />
        <MatReal c="#d8cfbf" rug={0.8} />
      </mesh>
      <mesh position={[0, 3.2, 6.01]}>
        <planeGeometry args={[2.8, 5]} />
        <MatReal c={escuro} rug={0.2} metal={0.4} />
      </mesh>
      {[-4, 4].map((x) => [3.5, 8].map((y) => (
        <mesh key={`${x}${y}`} position={[x, y, 6.01]}>
          <planeGeometry args={[2.2, 2.6]} />
          <MatReal c="#2c3238" rug={0.15} metal={0.5} />
        </mesh>
      )))}
      <mesh position={[0, 12.2, 0]} castShadow>
        <boxGeometry args={[16.6, 0.6, 12.6]} />
        <MatReal c="#f3ecdf" rug={0.7} />
      </mesh>
    </group>
  );
};

// ======================= COFRE COM MOEDAS =======================
// Cofre de aço 3 × 4 × 3 m com a porta redonda aberta e pilhas de moedas dentro. Frente para +z.
const Cofre: React.FC<PropsModelo> = ({ cor }) => {
  const c = cor('principal', '#d9ccb0');
  const pilhas = useMemo(() => {
    const r = semente(5);
    return Array.from({ length: 9 }, (_, i) => ({ x: -0.8 + (i % 3) * 0.8, z: -0.7 + Math.floor(i / 3) * 0.55, n: 4 + Math.floor(r() * 6) }));
  }, []);
  return (
    <group>
      <mesh position={[0, 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[3, 4, 3]} />
        <MatReal c={c} metal={0.6} rug={0.35} />
      </mesh>
      {/* abertura e interior escuro */}
      <mesh position={[0, 2, 1.501]}>
        <circleGeometry args={[1.15, 48]} />
        <MatReal c="#2a2722" rug={0.8} />
      </mesh>
      {/* moedas dentro (aparecem pela abertura) */}
      {pilhas.map((p, i) => (
        <group key={i} position={[p.x, 1.05, p.z + 0.9]}>
          {Array.from({ length: p.n }, (_, k) => (
            <mesh key={k} position={[0, k * 0.09, 0]}>
              <cylinderGeometry args={[0.22, 0.22, 0.08, 24]} />
              <MatReal c="#d6aa55" metal={1} rug={0.3} />
            </mesh>
          ))}
        </group>
      ))}
      {/* porta redonda aberta, presa na dobradiça da direita */}
      <group position={[1.25, 2, 1.55]} rotation={[0, 1.9, 0]}>
        <mesh position={[-1.25, 0, 0.12]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[1.25, 1.25, 0.24, 48]} />
          <MatReal c={c} metal={0.7} rug={0.3} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[-1.25, 0, 0.3]} rotation={[0, 0, (i * Math.PI) / 3]}>
            <boxGeometry args={[1.2, 0.08, 0.08]} />
            <MatReal c="#8f8a80" metal={1} rug={0.3} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

// ======================= PLATÔ =======================
// Morro de topo plano: base de terra/pedra e topo de grama. dados: largura, profundidade, altura.
const Plato: React.FC<PropsModelo> = ({ dados }) => {
  const L = Number(dados.largura ?? 60);
  const P = Number(dados.profundidade ?? 50);
  const A = Number(dados.altura ?? 6);
  const tx = useMemo(() => {
    const lado = texturaProcedural('terra', '#a58a68').clone();
    lado.repeat.set(L / 8, A / 8);
    lado.needsUpdate = true;
    const topo = texturaProcedural('grama', '#8a925f').clone();
    topo.repeat.set(L / 8, P / 8);
    topo.needsUpdate = true;
    return { lado, topo };
  }, [L, P, A]);
  return (
    <group>
      <mesh position={[0, A / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[Math.max(L, P) / 2, Math.max(L, P) / 2 + A * 0.8, A, 9]} />
        <MatReal c="#ffffff" mapa={tx.lado} rug={0.95} />
      </mesh>
      <mesh position={[0, A + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[Math.max(L, P) / 2, 9]} />
        <MatReal c="#ffffff" mapa={tx.topo} rug={0.95} />
      </mesh>
    </group>
  );
};

// ======================= POSTE DE CONCRETO =======================
// Poste de concreto com cruzeta e isoladores (fio amarrado a 'altura' do chão). dados: altura (padrão 7).
const Poste: React.FC<PropsModelo> = ({ dados }) => {
  const A = Number(dados.altura ?? 7);
  return (
    <group>
      <mesh position={[0, A / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.13, 0.2, A + 0.4, 10]} />
        <MatReal c="#bdb6aa" rug={0.85} />
      </mesh>
      <mesh position={[0, A - 0.1, 0]} castShadow>
        <boxGeometry args={[2.4, 0.14, 0.14]} />
        <MatReal c="#8d8579" rug={0.8} />
      </mesh>
      {[-0.9, 0, 0.9].map((x) => (
        <mesh key={x} position={[x, A + 0.05, 0]}>
          <cylinderGeometry args={[0.06, 0.08, 0.22, 10]} />
          <MatReal c="#e8e4da" rug={0.3} verniz={0.6} />
        </mesh>
      ))}
    </group>
  );
};

export { Poste, Celular, Envelope, Brilho, BancoCentral, Arquivo, Banco, Cofre, Plato };
