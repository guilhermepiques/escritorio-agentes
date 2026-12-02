# Cardápio do estúdio

Tudo o que o Roberto pode pedir na "Direção do vídeo". **Nada aqui é padrão da conta:** em cada vídeo, escolha o que combina com o tema e com o formato do dia, e varie entre os vídeos.

Se precisar de algo que não está aqui (uma roleta, um mapa, um placar diferente), **descreva na direção**: o Edu cria a peça nova, e ela entra neste cardápio.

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
| `pergunta` | quiz com alternativas | `pergunta`, `destaque`, `alternativas` (lista), `correta` (posição começando em 0), `revelarEm` (a certa fica colorida com ✓ e as outras apagam com ✗), `letras` (A/B/C, padrão sim), `intervalo` |
| `cronometro` | contagem regressiva com tique a cada segundo | `segundos`, `comecaEm` (ex.: `"fim-da-narracao"`), `forma` (`circulo`, `barra`, `numero`), `som` (`tique`, `toque`, `nenhum`), `tamanho` |
| `numero` | número gigante contando até o valor | `ate`, `de`, `prefixo`, `sufixo` (ex.: `%`), `legenda` (texto embaixo), `comecaEm`, `duracaoContagem`, `casas` (decimais), `tamanho`, `cor` |
| `lista` | itens aparecendo um a um (top 3, passo a passo) | `itens` (texto ou `{ "emoji", "texto" }`), `tempos` (quando cada um aparece; use `"palavra:..."`), `intervalo`, `numerada`, `destacarAtual`, `som` |
| `grade-emojis` | "ache o diferente" | `emoji`, `diferente`, `linhas`, `colunas`, `posicao` (onde fica o diferente, começando em 0), `revelarEm` (circula o diferente) |
| `emojis` | sequência de emojis ("adivinhe o filme") | `emojis` (lista), `tamanho`, `tempos`, `intervalo`, `separador` (ex.: `+`, `ou`, `VS`), `som` |
| `comparacao` | isto ou aquilo, A contra B | `a` e `b` (`{ "emoji", "texto" }`), `meio` (padrão "ou"), `porcentagens` (ex.: `[58, 42]`), `revelarEm` (as barras enchem) |
| `emoji` | um emoji grande | `emoji`, `tamanho`, `movimento` (`flutuar`, `pulsar`, `girar`, `tremer`, `nenhum`) |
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
| `manchete` | recorte de notícia em papel, torto e preso com fita, para mostrar a fonte de um fato | `titulo` (trechos entre `*asteriscos*` saem em itálico terracota), `data` (etiqueta vermelha), `fonte` (linha pequena acima), `nota` (anotação à mão embaixo), `cor`, `angulo` (padrão -2), `largura` |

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

Extras das soltas: a `anotacao` aceita `riscarEm` (um traço risca o texto, "como quem corrige") e tem halo creme para ler sobre madeira, cerâmica ou papel; a `etiqueta` aceita `tamanho` (px) e `maiusculas: false`; o `carimbo` com `ancora` fica centrado no ponto.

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
