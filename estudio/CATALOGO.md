# Cardápio do estúdio

Tudo o que o Roberto pode pedir na "Direção do vídeo". **Nada aqui é padrão da conta:** em cada vídeo, escolha o que combina com o tema e com o formato do dia, e varie entre os vídeos.

Se precisar de algo que não está aqui (uma roleta, uma balança, um cenário novo), **descreva na direção**: o Edu cria a peça nova, e ela entra neste cardápio.

Os nomes estão `entre crases` assim como vão no `video.json`. O formato completo está no `README.md`.

## Voz

| Nome | Voz |
|---|---|
| Nome | Voz | O dono achou |
|---|---|---|
| `francisca` | feminina, brasileira, simpática | **boa** (a +8%) |
| `antonio` | masculina, brasileira, clara | ainda não avaliou |
| `thalita` | feminina, brasileira, mais jovem | "muita cara de IA": evite |
| `andrew`, `brian`, `remy`, `giuseppe` | masculinas multilíngues (falam português, podem ter sotaque leve) | médias |
| `ava` | feminina multilíngue | média |

- **Velocidade:** em %, por exemplo `8` (mais rápida) ou `-5`. Para TikTok, de 5 a 15 costuma soar natural.
- **Tom:** em Hz, por exemplo `-3` (mais grave) ou `4` (mais aguda).
- Dá para **trocar a voz numa cena** (pergunta e resposta com duas vozes, por exemplo).
- Emma, William e Vivienne foram reprovadas pelo dono e saíram do estúdio. As amostras saem com `npm.cmd run vozes`.

**Vozes do Gemini** (mais naturais; precisam da chave configurada, ver README):

```json
"voz": { "motor": "gemini", "nome": "Kore", "estilo": "animada, ritmo rápido, como apresentadora de quiz" }
```

- O `estilo` é uma instrução livre de tom, por exemplo:
  - "misteriosa e baixinho, como quem conta um segredo";
  - "empolgada, como narrador de futebol";
  - "calma e simpática".
- Velocidade e tom em número não valem para o Gemini: descreva no `estilo`.
- Use **uma voz do Gemini por vídeo**. Cada voz diferente gasta 1 pedido do limite do dia (10 por dia).

O dono ouviu as amostras em 25/11/2026:

| Avaliação | Vozes | Uso |
|---|---|---|
| **Boas** | `Kore` (firme), `Charon` (informativa), `Sadachbia` (viva) | use à vontade, alternando entre elas |
| Médias | `Zephyr` (brilhante), `Leda` (jovem), `Fenrir` (empolgada), `Achird` (simpática), `Aoede` (leve) | de vez em quando, se combinar muito com o tom |
| **Vetada** | `Puck` | não use: o estúdio recusa |

Ainda não testadas: Laomedeia, Sulafat, Zubenelgenubi, Callirrhoe, Iapetus, Algieba, Gacrux, Schedar, Achernar e outras. Só use depois que o dono ouvir a amostra (`npm.cmd run vozes -- --gemini Nome1,Nome2`).

## Visual (`estilo`)

**Atalhos**: pontos de partida. Mude o que quiser por cima.

| Atalho | Cara | Fonte do título / de apoio |
|---|---|---|
| `pop` | fundo amarelo com bolinhas, cartões brancos com sombra dura, divertido | Baloo 2 / Baloo 2 |
| `neon` | escuro com grade, lima e rosa, cara de game show | Anton / Archivo Black |
| `editorial` | creme e preto, uma cor de destaque, cara de revista | DM Serif Display / Space Grotesk |
| `cartoon` | azul com raios girando, contorno grosso, maiúsculas | Luckiest Guy / Fredoka |
| `giz` | quadro-negro verde, letra de giz, efeito máquina de escrever | Permanent Marker / Caveat |
| `pixel` | videogame antigo, fonte pixelada | Press Start 2P / Press Start 2P |
| `doce` | rosa e azul pastel, formas flutuando, cantos bem redondos | Fredoka / Fredoka |
| `impacto` | preto, branco e vermelho, letras altas, sério e direto | Bebas Neue / Oswald |

**O que dá para mudar:**

| Campo | Opções |
|---|---|
| `cores` | `fundo`, `fundo2` (o desenho do fundo), `texto`, `destaque` (palavra em destaque, resposta certa), `destaque2` (detalhes, letras A/B/C), `contorno` (contornos e sombras), `cartao` (fundo dos cartões), `cartaoTexto`. Use cores em hex: `#FF4F3D` |
| `fonte` (títulos) e `fonteApoio` (cartões, listas) | Anton, Archivo Black, Baloo 2, Bangers, Bebas Neue, Bungee, Caveat, DM Serif Display, Fredoka, Inter, Lilita One, Luckiest Guy, Montserrat, Oswald, Permanent Marker, Playfair Display, Poppins, Press Start 2P, Righteous, Rubik, Space Grotesk |
| `fundo.tipo` | `chapado`, `degrade`, `bolinhas`, `listras`, `grade`, `raios` (girando), `formas` (flutuando), `emojis` (um emoji flutuando ao fundo, escolhido em `fundo.emoji`), `manchas` (manchas de cor macias que se mexem devagar) |
| `fundo.movimento` | `true` (o fundo se mexe devagar) ou `false` |
| `animacao` (como as peças entram) | `pop`, `deslizar`, `subir`, `zoom`, `girar`, `maquina` (máquina de escrever nos textos) |
| `contorno` | espessura do contorno das letras do título, em px (`0` = sem contorno) |
| `sombra` | `dura` (sombra chapada, estilo adesivo), `suave` ou `nenhuma` |
| `cantos` | arredondamento dos cartões, em px (`0` = quadrado) |
| `maiusculas` | `true` deixa os títulos em CAIXA ALTA |
| `emoji` | `plano` (emoji comum, padrão) ou `3d` (emoji 3D da Microsoft, com volume e brilho; vale para os emojis das peças e do fundo, não para emoji no meio do texto) |

- **Cada cena pode ter o próprio visual.** Por exemplo, trocar a cor do fundo a cada pergunta ou mudar o atalho inteiro numa cena.
- **Transição de cena** (`entrada`):
  - **A cena entra sozinha:** `corte`, `deslizar`, `subir`, `zoom`, `piscar` (flash branco) ou `continua` (sem transição, para a revelação ficar no mesmo lugar).
  - **Transições de cinema, em que a cena nova entra por cima da anterior** (0,4 s): `cortina`, `cortina-diagonal`, `empurrar`, `empurrar-cima`, `virar`, `cubo` (gira como um cubo), `relogio` (ponteiro de relógio), `iris` (círculo abrindo), `dissolver` e `soco` (empurrão com flash).

## 2D sem cara de slide: cenário, câmera e legenda por cena

Regra do dono para todo vídeo em 2D: tela cheia, câmera mexendo, fundo com movimento, sons nos passos e texto nunca por cima de texto. Use os três recursos abaixo juntos. Exemplo completo com tudo: `exemplos/teste-2d.json`.

### Cenário ilustrado (`cenario`)

Desenho de tela cheia em camadas (SVG), no lugar do `fundo`. Cada camada anda numa velocidade com a câmera (parallax): o céu quase não se mexe e o primeiro plano anda mais que as peças. Todo cenário já tem movimento próprio (nuvens, ondas, carros, luzes).

```jsonc
"cenario": { "nome": "estrada", "hora": "por-do-sol", "escurecer": 0.2 }   // ou só "cenario": "estrada"
```

| Cenário | O que é | Campos próprios |
|---|---|---|
| `estrada` | estrada costeira em perspectiva: sol no horizonte, mar à direita, morros, palmeiras e faixas vindo na direção da câmera (dá sensação de andar) e um conversível visto de trás | `carro` (`false` tira), `corCarro`, `velocidade` (padrão 1), `palmeiras` (`false` tira) |
| `orla` | orla com prédios art déco em tons pastel (neon aceso à noite), avenida com carros passando, calçadão de ondas com palmeiras e postes, areia na frente | `neon` (padrão: aceso fora do `dia`), `carros` (`false` tira) |
| `piscina` | pátio de motel de beira de estrada: prédio de dois andares com portas numeradas, placa alta com seta de lâmpadas, piscina com reflexo que se mexe, espreguiçadeiras e palmeiras | `placa` (texto da placa, padrão "MOTEL") |
| `papel` | mesa de madeira vista de cima com uma folha presa por tachinhas, luz de luminária passeando e poeira no ar. Bom atrás do `mapa`, de `manchete` e de `anotacao` | `folha` (`false` tira a folha, para o `mapa` não ficar com papel duplo), `papel`, `madeira` (cores) |
| `palco` | palco de programa de auditório: painéis que acendem em onda, moldura de lâmpadas correndo, holofotes varrendo e piso brilhante. Bom para quiz | `cor1`, `cor2` (padrão rosa e ciano) |

- `hora`: `dia`, `por-do-sol` ou `noite` (muda céu, luz, janelas e neon). Padrões: estrada `por-do-sol`, orla `noite`, piscina `dia`, papel `dia`, palco `noite`.
- `escurecer`: de 0 a 0,85. Escurece o cenário por igual para o texto ler melhor (0,2 a 0,35 costuma bastar).
- **No vídeo inteiro:** `"cenario"` no nível do vídeo vale para toda cena sem `palco3d`; uma cena com `"cenario": false` volta ao `fundo` do estilo.
- O cenário não leva `cores` do estilo: escolha cores de peça que contrastem (os quadros mostram).
- Faltou um cenário (rua de cidade, deserto, quarto)? Descreva na direção; o Edu desenha um novo (`COMO-CRIAR-PECA.md`, "Cenário novo").

### Câmera 2D (`camera2d`)

A câmera anda sobre o cenário: zoom, pan, recuo, giro, tremor e corte seco na palavra. Também funciona com o `fundo` de padrão (mais devagar, para não aparecer a borda).

```jsonc
"camera2d": "empurrao"                                   // um movimento pronto, do começo ao fim da fala
"camera2d": { "mov": "recuo", "de": 0, "ate": "palavra:casas", "forca": 1.2 }
"camera2d": {
  "pontos": [
    { "em": 0, "zoom": 1.1, "x": 0.5, "y": 0.5 },
    { "em": "palavra:Miami", "zoom": 1.6, "x": 0.7, "y": 0.62, "suave": "rapido" },
    { "em": "palavra:Keys", "zoom": 1, "corte": true }    // corte seco: pula na hora
  ],
  "tremor": { "de": "palavra:bum", "ate": "palavra:bum+0.4", "forca": 1 },
  "deriva": 1,                                            // respiro leve sempre ligado (0 = parada entre os pontos)
  "pecas": false                                          // true: a pilha de peças também anda com a câmera
}
```

| Campo do ponto | O que é |
|---|---|
| `em` | quando a câmera chega (aceita `"palavra:X"`) |
| `zoom` | 1 = tela padrão; 1,5 aproxima; de **0,7** (o mais aberto) a 4 |
| `x`, `y` | o centro do quadro no mundo (0,5 = centro). Com zoom 1, fique entre 0,3 e 0,7; com zoom maior dá para ir mais longe |
| `giro` | graus (de -6 a 6 já é bastante) |
| `suave` | `rapido` (chega rápido e assenta: o padrão dos Reels), `suave`, `linear`, `acelera`, `mola` |
| `corte` | `true`: corte seco, a câmera pula para este ponto na hora |

Movimentos prontos (`mov`): `empurrao`, `recuo`, `pan-direita`, `pan-esquerda`, `subir`, `descer`, `giro`, `mergulho` (começa aberto e mergulha). `forca` aumenta ou diminui (padrão 1).

- **O que a câmera move:** o cenário (com parallax) e as peças soltas com `"ponto"` (elas ficam presas ao lugar do mundo e crescem com o zoom, como o `mapa` num mergulho). A pilha do meio fica parada e legível, a não ser com `"pecas": true`. Uma peça solta com `"fixo": true` fica parada na tela.
- **Peça solta grande:** `"larguraSolta"` (px, padrão 900) muda a caixa da peça solta (ex.: `mapa` de 860 px no mundo).
- Mesmas regras da "Câmera de Reels" (palco 3D): troque o movimento a cada 1,5 a 3 s, chegue na palavra, não repita o mesmo movimento em duas cenas seguidas.

### Legenda por cena

`"legenda": false` na cena desliga a legenda só nela (pergunta grande na tela, relógio, final: assim o texto grande e a legenda não repetem a mesma frase). Um objeto muda só nesta cena o que quiser: `"legenda": { "posicao": "cima" }`.

## Legenda

A legenda sai da narração, sincronizada palavra por palavra.

| Campo | Opções |
|---|---|
| `modo` | `karaoke` (grupo de palavras com a palavra falada acesa), `palavra` (uma palavra por vez, grande), `frase` (a frase inteira, acendendo conforme é falada), `editorial` (ver abaixo), `desligada` |
| `palavrasPorVez` | no karaokê, de 1 a 5 (padrão 3) |
| `posicao` | `baixo`, `cima` ou `meio` (por cima das peças) |
| `tamanho` | em px (60 a 100 costuma ficar bom) |
| `caixa` | `true` põe a legenda dentro de um cartão. `false` usa letra branca com contorno preto |
| `contorno`, `corContorno` | contorno da letra em px (`0` = sem contorno, bom para letra escura em fundo claro) |
| `fonte`, `cor`, `corDestaque`, `maiusculas` | como no visual |
| `fonteDestaque` | no `editorial`, a fonte das palavras destacadas (padrão `Playfair Display` itálico) |

**Legenda `editorial` (a das referências, recomendada com o palco 3D):**
- A frase fica no terço de cima, por cima do céu, em letra pequena e escura (Inter).
- Cada palavra surge na hora em que é falada, saindo do desfocado para o nítido.
- As palavras que estão entre **\*asteriscos\*** na narração saem em serifada itálica cor de terracota, um pouco maiores. Exemplo: `"narracao": "A distribuidora vai poder *desligar a sua usina* com um *controle*."`. A voz lê sem os asteriscos.
- Marque 1 ou 2 trechos por cena, só a ideia principal.
- Padrões: `tamanho` 50, `posicao` `cima`, `cor` `#2b2622`, `corDestaque` `#c0583a`.
- Use com o palco 3D na luz `poeira` e com a câmera deixando céu no alto do quadro.

## Peças

Cada cena empilha peças de cima para baixo. Toda peça aceita:

- `entraEm`: quando aparece;
- `saiEm`: quando some;
- `animacao`: muda o jeito de entrar.

Numa cena `continua`, as peças já ficam no lugar, menos as que têm `entraEm` (entram nesse momento).

Os tempos podem ser segundos ou momentos da fala: `"fim-da-narracao"`, `"palavra:Camberra"`, `"fim-do-cronometro"`, com ajuste opcional (`"palavra:três+0.2"`).

| Peça | Para quê | Campos |
|---|---|---|
| `texto` | frase de impacto, título | `texto`, `destaque` (palavras coloridas; `"barulho#2"` marca só a 2ª vez), `destaque2` (palavras na cor destaque2), `corDestaque`, `tamanho` (`p`, `m`, `g`, `gg` ou px), `cor`, `apoio` (usa a fonte de apoio), `caixa` (dentro de um cartão), `maquina` (efeito de digitação) |
| `etiqueta` | selo pequeno: "Pergunta 1 de 3", "Fato 2" | `texto`, `cor`, `corTexto` |
| `pergunta` | quiz com alternativas | `pergunta`, `destaque`, `corDestaque` (cor das palavras destacadas, ex.: `#FF3B5C` para um "NÃO" vermelho), `alternativas` (lista), `tamanhoAlternativas` (px, padrão 62), `correta` (posição começando em 0), `revelarEm` (a certa fica colorida com ✓ e as outras apagam com ✗), `corCerta` (fundo da certa), `letras` (A/B/C, padrão sim), `intervalo`. Para "placa de rodovia", use a peça `placa` |
| `cronometro` | contagem regressiva com tique a cada segundo | `segundos`, `comecaEm` (ex.: `"fim-da-narracao"`), `forma` (`circulo`, `barra`, `numero`, `velocimetro`: ponteiro descendo até zero), `som` (`tique`, `toque`, `nenhum`), `tamanho` |
| `numero` | número gigante contando até o valor | `ate`, `de`, `prefixo`, `sufixo` (ex.: `%`), `legenda` (texto embaixo), `comecaEm`, `duracaoContagem`, `casas` (decimais), `tamanho`, `cor`. Numa cena `continua`, ele já aparece no valor final, **a não ser que tenha `comecaEm`** (aí conta de novo, de `de` até `ate`) |
| `lista` | itens aparecendo um a um (top 3, passo a passo) | `itens` (texto ou `{ "emoji", "texto", "riscarEm", "trocaEm", "emojiDepois" }`: `riscarEm` risca o item e apaga um pouco, `trocaEm` troca o emoji por `emojiDepois`, como ✓ ou ❌ na hora da fala), `tempos` (quando cada um aparece; use `"palavra:..."`), `intervalo`, `numerada`, `destacarAtual`, `som`, `tamanho` (px da letra, padrão 66), `compacta` (cartões mais baixos e juntos) |
| `grade-emojis` | "ache o diferente" | `emoji`, `diferente`, `linhas`, `colunas`, `posicao` (onde fica o diferente, começando em 0), `revelarEm` (circula o diferente) |
| `emojis` | sequência de emojis ("adivinhe o filme") | `emojis` (lista), `tamanho`, `tempos`, `intervalo`, `separador` (ex.: `+`, `ou`, `VS`), `som` |
| `comparacao` | isto ou aquilo, A contra B | `a` e `b` (`{ "emoji", "texto" }`), `meio` (padrão "ou"), `porcentagens` (ex.: `[58, 42]`), `revelarEm` (as barras enchem), `compacta` (~330 px de altura em vez de ~530: cabe com cartão + relógio + placar). Para "letreiro que acende", use a peça `neon` |
| `emoji` | um emoji grande | `emoji`, `tamanho` (até ~840, a largura útil), `movimento` (`flutuar`, `pulsar`, `girar`, `tremer`, `nenhum`). **O emoji 3D tem 256 px na origem:** acima de ~450 px ele fica borrado. Para o objeto principal de tela cheia, use um cenário, uma peça desenhada ou o emoji plano |
| `icone` | ícone desenhado (coração, raio, relógio...) | `nome` (lista em lucide.dev/icons, ex.: `heart`, `alarm-clock`), `tamanho`, `cor`, `movimento`, `espessura` |
| `chamada` | fechamento: "comenta quantas acertou" | `texto`, `emoji` (padrão 👇; `""` para nenhum), `subtexto`, `destaque` |
| `selo` | estrela estourada com texto, girando ("Você sabia?", "1%", "TOP 3") | `texto` (curto), `escalaTexto` (tamanho fixo, com quebra de linha; use em textos de 2 palavras), `subtexto`, `pontas`, `tamanho`, `cor`, `corTexto`, `girar` |
| `asa` | asa de avião em corte com linhas de ar ("Como funciona": sustentação) | `fases` e `tempos` (a fase `i` começa em `tempos[i]`, aceita `"palavra:..."`), `escala`. Fases: `fluxo` (linhas de ar), `curva` (as de trás curvam para baixo), `menos` ("−" em cima), `pressao` ("−" e "+", em cima o ar corre mais rápido), `baixo` (setas azuis para baixo atrás da asa), `forca` (e seta laranja para cima), `vacuo` (sem ar, asa parada). Usa `destaque` (ar) e `destaque2` (força) |
| `prato` | prato visto de cima com mapa de calor (micro-ondas) | `fases`, `tempos`, `escala`, `duracaoConducao`. Fases: `frio-quente` (borda `destaque` com vapor, centro `destaque2`), `ondas` (ondas entram e param perto da borda), `conducao` (o calor avança ao centro), `girando` (prato gira sob pontos quentes fixos) |
| `molecula` | molécula de água (O vermelho, 2 H brancos) | `tamanho` (fator), `chacoalhaEm`, `calorEm` (aparecem linhas de calor) |
| `forno` | caixa do forno de frente, com ondas batendo e pontos quentes e frios | `escala`, `ondasEm`, `quentesEm` (`destaque`), `friosEm` (`destaque2`) |
| `ondas` | ondas que se anulam (cancelamento de ruído) | `fases`, `tempos`, `escala`. Fases: `onda`, `invertida` (aparece a espelhada), `sobe` e `desce` (marcador com seta), `soma` (se aproximam), `reta` (viram linha reta cinza e o movimento para), `dupla` (grave larga e lenta + aguda curtinha e rápida, com 🚗 e 🔔; `emojiGrave`, `emojiAgudo`), `dupla-reta` (a grave vira reta, a aguda só diminui) |
| `espaco` | respiro entre peças | `altura` (px) |
| `barra-tempo` | prazo numa barra com uma marca ("10 s" e "40 s"): enche até a marca na cor boa e depois corre até o fim na cor ruim | `ate` (fim, ex.: 40), `marca` (ex.: 10), `rotulo` (padrão `s`), `cheioEm`, `correEm`, `cor`, `corFim`, `largura` |
| `placar` | placar de giz "MITO: n  VERDADE: n" com um risquinho por ponto | `mito`, `verdade`, `novo` (`mito`/`verdade`: ganha um risco em `novoEm`), `rotuloA`, `rotuloB`, `crescerEm` (cresce no lugar, até 1,35x, sem abrir buraco) |
| `manchete` | recorte de notícia em papel, torto e preso com fita, para mostrar a fonte de um fato | `titulo` (trechos entre `*asteriscos*` saem em itálico terracota), `data` (etiqueta vermelha), `fonte` (linha pequena acima), `nota` (anotação à mão embaixo), `cor`, `angulo` (padrão -2), `largura` |

### Peças desenhadas para o 2D (03/12/2026)

Todas tocam som sozinhas nos passos (`"som": "nenhum"` desliga) e aceitam `"palavra:X"` nos tempos, inclusive dentro das listas (`locais[].em`, `torres[].em`, `mensagens[].em`).

| Peça | Para quê | Campos |
|---|---|---|
| `mapa` | mapa de papel desenhado à mão: a costa se desenha a lápis, a terra ganha hachura, o mar tem ondinhas, alfinetes caem com o nome escrito à mão e uma rota tracejada anda até o destino. Com `camera2d` e `"ponto"`, dá para mergulhar numa região | `forma` (`peninsula`, parecida com a Flórida; `ilha`; `costa`) ou `contorno` (lista de `[x, y]` de 0 a 1), `titulo`, `desenharEm`, `locais` (`[{ "nome", "x", "y", "em", "emoji", "lado" }]`, x e y de 0 a 1 no mapa), `rota` (`{ "pontos": [[x, y]...], "em", "duracao", "cor" }`), `largura` (px, padrão 860; altura 1,2x), `cores` (`papel`, `terra`, `mar`, `tinta`), `som` (padrão `gota`) |
| `torres` | torres de dinheiro que crescem lado a lado com régua: a comparação de tamanho na cara ("em um dia vendeu mais que o filme") | `torres` (`[{ "valor", "rotulo", "emoji", "em", "cor" }]`), `prefixo` (`"R$ "`), `sufixo` (`" bi"`), `casas`, `altura` (px da mais alta, padrão 680), `duracaoSubida`, `intervalo`, `regua` (padrão sim), `marcas`, `tipo` (`notas` ou `moedas`), `som` (padrão `rolar`; no topo toca `bong`) |
| `neon` | letreiro de neon que acende piscando e ilumina a cena; na revelação, só o escolhido fica aceso ("REAL" × "INVENTADO") | `texto` ou `textos` (lista), `cor` ou `cores`, `acendeEm`, `escolha` (posição, começa em 0) + `escolhaEm`, `piscar` (falhas leves, padrão sim), `ilumina` (padrão sim), `placa` (placa escura atrás, padrão sim), `tamanho`, `fonte`, `som` (padrão `interruptor`) |
| `balao` | conversa de mensagens: três pontinhos "digitando" e o balão chega voando do lado de quem manda; as antigas sobem e somem | `mensagens` (`[{ "texto", "lado", "em", "nome", "emoji" }]`), `digitando` (s, padrão 0,8), `intervalo`, `maxVisiveis` (padrão 4), `tamanho`, `cor`, `corDireita`, `som` (padrão `pop`) |
| `placa` | placa de rodovia verde (borda branca, postes) que chega do horizonte e balança. Vira pergunta com `correta` + `revelarEm` (a certa ganha moldura) | `linhas` (texto ou `{ "texto", "seta", "detalhe" }`; `seta`: `direita`, `esquerda`, `cima`, `diagonal-direita`, `diagonal-esquerda`; `detalhe`: "12 km"), `titulo` ("SAÍDA 3"), `cor` (`verde`, `azul`, `marrom` ou hex), `chegada` (`horizonte`, `cair`, `nenhuma`), `correta`, `revelarEm`, `postes`, `tamanho`, `som` (padrão `whoosh`) |
| `velocimetro` | velocímetro: o ponteiro sobe até o valor e vibra na zona vermelha ("o hype foi a cem") | `valor`, `de`, `max`, `comecaEm`, `duracaoSubida`, `unidade`, `rotulo`, `casas`, `marcas`, `zonaVermelha` (fração, padrão 0,8), `tremer`, `tamanho` (padrão 560), `som` (padrão `rolar`). Para contagem regressiva, use o `cronometro` com `"forma": "velocimetro"` |
| `placar-faixas` | placar do fim do quiz: régua de 0 a N que enche e o que cada faixa de acertos quer dizer | `faixas` (`[{ "de", "ate", "texto", "emoji", "cor" }]`), `maximo`, `tempos` (um por faixa, na ordem da lista), `intervalo`, `tamanho`, `som` |

### Peças soltas: presas a um ponto ou a um objeto 3D

Uma peça com `ponto` ou `ancora` sai da pilha e fica num lugar da tela:

- `"ponto": [x, y]`: lugar na tela, de 0 a 1 (`[0.5, 0.5]` é o centro, `[0.2, 0.3]` fica em cima à esquerda);
- `"ancora": [x, y, z]`: um ponto do **palco 3D**, em metros. A peça **acompanha o objeto** quando a câmera anda. É assim que se põe nome nas coisas, como nas referências.

Qualquer peça aceita `ponto` ou `ancora`; uma `etiqueta` com `ancora` vira o rótulo de um objeto. Estas três só existem soltas:

| Peça | Para quê | Campos |
|---|---|---|
| `anotacao` | anotação de caneta vermelha: o texto se escreve à mão e uma seta curva aponta o ponto ("medidor", "desligados") | `texto`, `ancora` ou `ponto` (para onde a seta aponta), `lado` (onde fica o texto: `direita`, `esquerda`, `cima`, `baixo`), `distancia` (px, padrão 190), `tamanho` (padrão 58), `cor` |
| `marca-x` | X vermelho riscado à mão, um em cada ponto, em cascata (o que foi cortado, desligado ou está errado) | `ancoras` (lista de `[x, y, z]`) ou `pontos` (lista de `[x, y]`), `atraso` (s entre um X e outro, padrão 0.12), `tamanho` (padrão 70), `espessura`, `cor` |
| `alvo` | alvo vermelho: anéis se desenham, a mira fecha e o anel de fora gira ("é aqui", "quem perde") | `ancora` ou `ponto`, `tamanho` (padrão 220), `cor` |

Extras das soltas: a `anotacao` aceita `riscarEm` (um traço do tamanho da palavra risca o texto, "como quem corrige"), nunca sai da tela (perto da borda, o texto chega para dentro e a seta continua no ponto) e tem halo creme para ler sobre madeira, cerâmica ou papel; a `etiqueta` aceita `tamanho` (px) e `maiusculas: false`; o `carimbo` com `ancora` fica centrado no ponto.

Dica: para achar a `ancora`, pegue a `posicao` do objeto e some a altura dele (o `LISTA.md` de cada pacote dá o tamanho). Confira no `npm run quadros`.

## Efeitos sonoros

Sem direitos autorais: os da primeira tabela foram gerados no próprio código, e os da segunda são do Kenney, de domínio público (CC0). Na cena: `"efeitos": [{ "som": "ding", "em": "palavra:Camberra" }]`.

| Som | Bom para |
|---|---|
| `whoosh` | troca de cena, algo entrando rápido |
| `pop` | item aparecendo (a `lista` e os `emojis` já tocam sozinhos) |
| `tique` / `toque` | relógio (o `cronometro` já toca sozinho) |
| `ding` | resposta revelada |
| `acerto` | resposta certa (duas notas subindo) |
| `erro` | resposta errada, pegadinha |
| `tambor` | rufar antes de revelar |
| `suspense` | gancho misterioso (pulso grave, 2 s) |
| `brilho` | número grande, conquista |

**Sons do Kenney:** gravados, mais "de verdade" que os sintetizados.

| Som | Bom para |
|---|---|
| `confirma`, `confirma2` | resposta certa, item confirmado |
| `errado`, `errado2` | resposta errada |
| `pergunta` | abrir uma pergunta |
| `vidro` | revelação delicada, brilho |
| `gota` | item caindo no lugar |
| `abre` / `fecha` | algo aparecendo / sumindo |
| `bong` | batida curta, destaque |
| `dedilhado` | toque leve, item de lista |
| `selecao` | escolha, marcação |
| `rolar` | lista rolando, roleta |
| `interruptor` | virada, troca |
| `clique`, `tic-tac`, `tic-tac2` | cliques e tique de relógio curtinhos (no cronômetro: `"som": "tic-tac"`) |
| `arranhao` | corte brusco, "pera aí" |

## Palco 3D (cena inteira em 3D)

Para o formato **"Como funciona"** e qualquer cena que precise de "mundo": cidade, rua, máquina, corte em camadas. O visual é **3D low-poly**, feito de formas simples, com sombra, luz e câmera que se move. As peças 2D, como `etiqueta` e `texto`, continuam por cima, e a legenda também. Formato completo no `README.md`, seção "Palco 3D". Exemplo: `exemplos/teste-3d.json`.

**Como pedir na direção:** descreva o que aparece, de onde a câmera olha e como ela se move. Por exemplo: "rua de terra vista do alto; o caminhão-tanque entra pela esquerda; a câmera desce até o asfalto". Diga também em que palavra da fala cada coisa acontece. O Edu traduz isso para posições.

**Modelos prontos (prefira):** há mais de 400 modelos grátis feitos por artistas, como casas, prédios, ruas, carros, móveis, natureza, comida, personagens e objetos. Use `"modelo": "pacote/nome"`. O cardápio com imagens fica em `modelos3d/<pacote>/catalogo.jpg` e as regras em `modelos3d/LEIA-ME.md`. Na direção, o Roberto pode citar o objeto (por exemplo "casa com placa solar") e o Edu acha o modelo.

Modelos feitos com formas simples (use só se não houver um pronto):

| Modelo | O que é | Partes que dá para pintar (`cores`) |
|---|---|---|
| `caixa`, `cilindro`, `esfera`, `cone`, `plano` | formas básicas de tamanho 1. Mude o tamanho com `escala` (por exemplo `[4, 0.3, 2]` para uma camada) | `principal` |
| `pedra` | pedra facetada | `principal` |
| `seta` | seta 3D, aponta para cima (gire com `rotacao`) | `principal` |
| `casa` | casa com telhado, porta e janelas | `parede`, `telhado`, `porta`, `janela` |
| `predio` | prédio (`andares`) | `parede`, `janela` |
| `arvore` | árvore low-poly | `tronco`, `copa` |
| `rua` | rua com faixas e calçadas (`comprimento`, `largura`, `faixas: false`, `calcadas: false`) | `asfalto`, `faixa`, `borda`, `calcada` |
| `poste` | poste com luminária | `principal`, `lampada` |
| `nuvem` | nuvem | `principal` |
| `boneco` | pessoa simples. `acao`: `acenar`, `andar`, `pular` | `camisa`, `calca`, `pele`, `cabelo` |
| `carro` | carro. `acao: "rodar"` gira as rodas | `principal`, `vidro` |
| `caminhao` | caminhão de caçamba (`carga: true` põe pedras) | `cabine`, `cacamba`, `vidro`, `carga` |
| `aviao` | avião de passageiros, ~9 m, nariz para +z (gire com `rotacao`), com 2 motores sob as asas. **Defeito conhecido:** as asas aparecem soltas da fuselagem; corrigir antes de usar de novo | `principal`, `detalhe` |
| `asa-corte` | perfil de asa extrudado (corda 4 m, grosso na frente = -x, fino atrás), inclinada (`inclinacao` em graus, padrão 8) | `principal` |

O que dá para fazer com qualquer objeto:
- **aparecer** num momento (`entraEm`), crescendo, caindo do alto ou subindo do chão;
- **sair** (`saiEm`);
- **mover, girar e mudar de tamanho** em etapas (`movimentos`), com curva `suave`, `linear`, `rapido`, `acelera` ou `mola`;
- **girar sem parar** (`girar`);
- **ficar transparente** (`opacidade`) ou **brilhar** (`brilhoProprio`: uma cor), para mostrar algo quente ou ligado;
- **repetir** num bloco (`repetir`): pedras, tijolos, uma fileira de casas. Pode variar posição e tamanho e aparecer em cascata.

Luz: `poeira`, `dia`, `tarde`, `noite` ou `estudio` (fundo liso, bom para close de objeto). A câmera nunca fica parada: tem uma deriva leve, que dá para desligar.

**O visual das referências (use por padrão no palco 3D):**
- `"luz": "poeira"`: fim de tarde empoeirado, com céu bege em degradê, sol baixo de lado, sombra longa e cores neutras.
- Modelos prontos com `"variacao": "terracota"` (casas e prédios com telhado de barro).
- `"miniatura": true` desfoca o alto e o pé da imagem, como uma maquete fotografada.
- Câmera de drone, alta e inclinada, com uma faixa de céu no alto do quadro, onde fica a legenda `editorial`.
- Quadro cheio: fileiras de árvores ao fundo (`repetir`), cercas, carros e postes. Nada de chão vazio.
- `"neblina": 45` a `70` para o fundo sumir no céu.
- Árvores com `"cor": "#a8a477"` (verde oliva).
- Exemplo completo: `exemplos/teste-editorial.json`.

### Câmera de Reels (vale para todo vídeo em 3D)

A câmera das referências **nunca para e anda rápido**. Regras:

- **Troque de ângulo a cada 1,5 a 3 s.** Pode ser um movimento novo na mesma cena (mais um ponto em `camera`) ou um corte seco para outra cena com os mesmos `objetos` e outra câmera (`"entrada": "corte"`).
- **Toda cena tem movimento** do começo ao fim: um ponto-chave no `"em": 0` e outro perto do fim da fala. Nada de plano aberto parado.
- **Não repita o mesmo movimento** em duas cenas seguidas.
- **Movimento com intenção:** a câmera chega ao que a fala está dizendo **na palavra** (`"em": "palavra:X"`) e termina o movimento antes da próxima frase.
- **Curvas:** use `"suave": "rapido"` para chegar rápido e assentar devagar, que é o padrão dos Reels. `"suave"` serve para movimentos longos. `"linear"` só em passagens contínuas.
- **Impacto:** nas palavras fortes, um `tremor` curto (0,3 s, `forca` 0.1).

Receitas (O = o objeto, h = a altura dele; troque os números pela cena):

| Movimento | Como fazer | Duração |
|---|---|---|
| **Empurrão** | mesma direção, a câmera chega 40 a 50% mais perto de O (`suave: rapido`) | 1 a 2 s |
| **Mergulho do drone** | começa alto e longe (O + `[15, 20, 25]`) e termina perto, por cima de O (O + `[2, h + 3, 4]`), mirando O | 1,5 a 2,5 s |
| **Órbita** | 3 ou 4 pontos em volta de O, na mesma altura e distância, girando 60 a 120° | 2 a 3 s |
| **Passagem rente** | câmera baixa (`y` de 1 a 2) andando de lado, com objetos passando na frente (dá profundidade) | 2 a 3 s |
| **Revelação subindo** | começa baixa, atrás de algo, e sobe até mostrar a cena inteira | 1,5 a 2,5 s |
| **Recuo** | o contrário do empurrão: sai do detalhe e mostra o todo (bom para "e isso acontece em X casas") | 1,5 a 2 s |
| **Corte seco** | cena nova, mesmos `objetos`, outro ângulo e outra distância, `"entrada": "corte"` | instantâneo |

Exemplo de mergulho na palavra "telhado":

```jsonc
"camera": [
  { "em": 0, "posicao": [18, 22, 28], "olhaPara": [0, 0, 0], "fov": 40 },
  { "em": "palavra:telhado", "posicao": [3, 9, 6], "olhaPara": [0, 4, 0], "fov": 40, "suave": "rapido" },
  { "em": "fim-da-narracao", "posicao": [2, 8, 5], "olhaPara": [0, 4, 0] }
]
```

### Chão com textura (sempre)

O chão do palco **nunca é cor lisa**: por padrão sai grama com variação de tom (manchas grandes + folhinhas), gerada no próprio código (grátis, sem download, sempre igual em todo quadro).

| Campo do `palco3d` | O que faz |
|---|---|
| `chaoTextura` | `grama` (padrão), `terra`, `asfalto`, `calcada`, `areia`, `madeira` (tampo com veio), `taco` (assoalho), `tijolo`, `telha`, `reboco`, `agua`, `plantacao` (fileiras). `false` volta à cor lisa |
| `chao` | o tom da textura (ex.: `#7f8a5c` para grama oliva) |
| `chaoEscala` | tamanho de cada repetição (padrão 8; em cena de mesa em cm, use ~140) |
| `chaoAltura`, `chaoTamanho` | altura do chão e lado do quadrado (padrão 0 e 400) |

Para um pedaço de outro piso (rua de asfalto, calçada, areia, mar, plantação) use o modelo `piso`: `{ "modelo": "piso", "textura": "areia", "largura": 40, "comprimento": 12, "escalaTextura": 6 }`.

### Mais controle do palco

- **Corte seco dentro da cena:** um ponto de `camera` com `"corte": true` pula para a nova posição na hora (sem deslizar).
- **Vários tremores:** `tremor` aceita uma lista. A força some aos poucos.
- **Sol:** `"sol": [x, y, z]` diz de onde vem a luz (ex.: sol baixo entrando por uma janela) e `"forcaSol"` muda a força. `"sombraArea"` é o tamanho da área com sombra (cena de perto: menor = sombra mais nítida).
- **Cena de perto (mesa):** dá para trabalhar em centímetros: `sombraArea` ~75, `perto` 0.02 (plano de corte da câmera) e câmera a 25–60 unidades.
- **Objeto que salta em arco:** um `movimento` com `"arco": 4` sobe 4 unidades no meio do caminho (moeda jogada, pacote pulando).
- **Objeto que treme:** `"tremeEm"`, `"tremeDur"`, `"tremeForca"`.
- **Folhas oliva nos modelos baixados:** `"folhagem": "#a3a06e"` troca só a cor das folhas (árvores, arbustos, coqueiros), sem mexer no tronco.
- **Campos de tempo dos modelos** (`abreEm`, `linhas[].em`, `visor[].em`...): toda chave `em` ou terminada em `Em` aceita `"palavra:X"`.
- **`"cortarSilencio": true`** (no nível do vídeo): tira o respiro que a voz do Gemini deixa antes de cada frase, para a pausa entre cenas ser só a `pausaDepois` (~0,6 s).

### Objetos de verdade (feitos na hora, com material e reflexo)

Objeto principal com cara de real, feito no código (`src/palco3d/real/`). Medidas em metros, menos os da mesa (em cm).

| Modelo | O que é | Campos |
|---|---|---|
| `moeda` | moeda de R$ 1 bicolor (miolo prateado, anel dourado), borda serrilhada, "1" em relevo (cm) | `brilho` |
| `cofrinho`, `pote` + `tampa`, `calendario-mesa`, `holerite`, `recorte`, `tampo`, `parede-janela`, `caneca`, `suculenta`, `luminaria`, `caderno`, `calculadora`, `oculos`, `lapis` | mesa de trabalho em miniatura (cm). O `holerite` escreve as linhas na hora (`linhas: [{rotulo, valor, cor, em, valorEm}]`); o calendário é dezembro de 2026 | ver `real/mesa.tsx` |
| `split` | ar-condicionado de parede, branco, sem marca: visor de LED (`visor: [{em, valor}]`), `ligaEm`, aleta que abre e balança (`aleta: [{em, valor}]`) | |
| `condensadora` | unidade de fora com grade e hélice girando (`giro`, `ligaEm`), suporte de parede | |
| `canos` | canos de cobre com espuma pelos `pontos`; `fluxoEm` faz o calor correr laranja | |
| `controle` | controle remoto com tela de cristal líquido (`visor`) | |
| `termometro`, `medidor` | termômetro de parede (`valores` deslizando) e medidor de luz com disco girando (`velocidade`) | |
| `casa-corte` | casa de bonecas com dois quartos (frente aberta), telhado de barro, janelas (`embacaEm`) | |
| `cama`, `tapete`, `cortina`, `quadro`, `ventilador`, `cobertor`, `muro`, `luz-ponto` | apoio da casa | |
| `particulas` | ar andando de um ponto a outro (`de`, `para`, `cor`, `quantidade`, `espalha`, `ondula`) | |
| `celular` | smartphone grafite sem marca, tela animada de Pix (`modo`, `chaveDe`, `enviarEm`, `confirmacaoEm`, `notificacaoEm`...) | |
| `envelope` + `brilho-pix` | o "pacote" do Pix com brilho verde-água e rastro | |
| `banco-central`, `arquivo-chaves`, `banco`, `cofre`, `plato`, `poste-luz`, `fio`, `piso`, `poeira` | cenário de maquete (genérico, sem nome nem logo) | |

O palco já faz sozinho: sombra de contato nos cantos (`"oclusao"`, `false` desliga), brilho em volta do que acende (`"brilhoLuzes"`) e vinheta leve.

Faltou um modelo, como um micro-ondas, uma asa ou uma usina? **Descreva na direção.** O Edu procura nos pacotes (`modelos3d/`). Se não houver, ele monta o modelo com formas simples e ele entra nesta tabela (`COMO-CRIAR-PECA.md`, seção "Modelo 3D novo").

## Fora do cardápio, por enquanto

Fotos de banco de imagens, música de fundo, vídeo gravado e pessoa realista. Se um roteiro precisar disso, fale com o gerente.
