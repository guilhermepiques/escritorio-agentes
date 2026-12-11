// Registro das peças. O nome à esquerda é o que vai no "tipo" do video.json.
// Peça nova: crie src/pecas/<nome>.tsx, importe aqui, ponha uma linha no REGISTRO
// (no formato  'nome': Componente,  uma por linha — o render.mjs lê esta lista)
// e descreva no CATALOGO.md. Guia: COMO-CRIAR-PECA.md.

import type React from 'react';
import type { PropsPeca } from '../tipos';
import { Alvo } from './alvo';
import { Anotacao } from './anotacao';
import { Asa } from './asa';
import { BarraTempo } from './barra-tempo';
import { Calendario } from './calendario';
import { Carimbo } from './carimbo';
import { Chamada } from './chamada';
import { Comparacao } from './comparacao';
import { Cronometro } from './cronometro';
import { Emoji } from './emoji';
import { Emojis } from './emojis';
import { Espaco } from './espaco';
import { Forno } from './forno';
import { Etiqueta } from './etiqueta';
import { GradeEmojis } from './grade-emojis';
import { Icone } from './icone';
import { Lista } from './lista';
import { Manchete } from './manchete';
import { MarcaX } from './marca-x';
import { Molecula } from './molecula';
import { Numero } from './numero';
import { Ondas } from './ondas';
import { Pergunta } from './pergunta';
import { Placar } from './placar';
import { Prato } from './prato';
import { Selo } from './selo';
import { Balao } from './balao';
import { Mapa } from './mapa';
import { Neon } from './neon';
import { Placa } from './placa';
import { PlacarFaixas } from './placar-faixas';
import { Torres } from './torres';
import { Velocimetro } from './velocimetro';
import { Texto } from './texto';
import { DesenhoPeca } from './desenho';
import { CartaoNumero } from './cartao-numero';
import { Chute } from './chute';
import { PlacarLed } from './placar-led';
import { Taca } from './taca';
import { Podio } from './podio';
import { ChuvaCartoes } from './chuva-cartoes';
import { Bolido } from './bolido';
import { Aneis } from './aneis';
import { Clarao } from './clarao';
import { Alfinete } from './alfinete';
import { Globo } from './globo';
import { Regua } from './regua';
import { BandeiraBrasil } from './bandeira-brasil';
import { Brasao } from './brasao';
import { SeloNacional } from './selo-nacional';
import { LuzNoAr } from './luz-no-ar';
import { Prisma } from './prisma';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const REGISTRO: Record<string, React.FC<PropsPeca<any>>> = {
  'texto': Texto,
  'etiqueta': Etiqueta,
  'pergunta': Pergunta,
  'cronometro': Cronometro,
  'numero': Numero,
  'lista': Lista,
  'grade-emojis': GradeEmojis,
  'emojis': Emojis,
  'comparacao': Comparacao,
  'emoji': Emoji,
  'icone': Icone,
  'chamada': Chamada,
  'espaco': Espaco,
  'selo': Selo,
  'asa': Asa,
  'anotacao': Anotacao,
  'marca-x': MarcaX,
  'alvo': Alvo,
  'manchete': Manchete,
  'prato': Prato,
  'molecula': Molecula,
  'forno': Forno,
  'ondas': Ondas,
  'calendario': Calendario,
  'carimbo': Carimbo,
  'placar': Placar,
  'barra-tempo': BarraTempo,
  'mapa': Mapa,
  'torres': Torres,
  'neon': Neon,
  'balao': Balao,
  'placa': Placa,
  'velocimetro': Velocimetro,
  'placar-faixas': PlacarFaixas,
  'desenho': DesenhoPeca,
  'cartao-numero': CartaoNumero,
  'chute': Chute,
  'placar-led': PlacarLed,
  'taca': Taca,
  'podio': Podio,
  'chuva-cartoes': ChuvaCartoes,
  'bolido': Bolido,
  'aneis': Aneis,
  'clarao': Clarao,
  'alfinete': Alfinete,
  'globo': Globo,
  'regua': Regua,
  'bandeira-brasil': BandeiraBrasil,
  'brasao': Brasao,
  'selo-nacional': SeloNacional,
  'luz-no-ar': LuzNoAr,
  'prisma': Prisma,
};
