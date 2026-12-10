# Séries do Miolo — manual

Vale para Carla, Roberto, Samanta, Renata, Edu e Gerson, **em todo vídeo de IA**. Decidido pelo dono em 09 e 10/12/2026 (ver `DECISOES.md`, seção 8, "Séries do Miolo"). Base: `pesquisa/seguidores.md`.

**Por quê:** a pessoa segue uma conta cujo próximo vídeo ela consegue prever. Vídeo avulso de tema aleatório dá view e não dá seguidor. Por isso os vídeos de IA viraram **séries numeradas, com moldura fixa e um mascote**: o tema muda, a moldura não.

## As séries

| Série | Selo | O que é | Duração |
|---|---|---|---|
| **Quiz do Miolo** (`quiz`) | QUIZ DO MIOLO #N | 5 perguntas de um tema só, da fácil para a difícil, com uma pegadinha | 40 a 55 s |
| **O Miolo Explica** (`explica`) | O MIOLO EXPLICA #N | 1 fato ou "por quê" surpreendente, explicado até o fim | 30 a 50 s |
| **Como Funciona** (`como-funciona`) | COMO FUNCIONA #N | o 3D "como funciona" de sempre, só com o selo; **sem Miolo**. Raro, só quando o dono pedir | 30 a 50 s |

- **Cortes de podcast não entram:** mesma capa, mesma estrutura, sem número.
- **Volume (decisão do dono):** o `/turno-series` faz **sempre pares**, um quiz para cada curiosidade: no mínimo 1 + 1, padrão **2 Quiz do Miolo + 2 O Miolo Explica**. Os cortes saem no `/turno-cortes` (padrão de 3). Total do dia: 7. O dono pode mudar o número, sempre em pares.

## O Miolo

Cerebrozinho 2D rosa, mascote e **narrador** das duas séries. Referência visual: `rascunhos/series/miolo-referencia.html`. No estúdio: `estudio/CATALOGO.md`, seções "Séries numeradas" e "Mascote Miolo".

- **Voz:** Gemini `Sadachbia`, sempre a mesma (escolha do dono). O molde do estúdio já põe; ninguém troca.
- **Jeito:** curioso, empolgado e um pouco competitivo ("duvido"), mas torce por quem assiste. Nunca zomba de quem erra: ri junto. Frases curtas, "você", ritmo de conversa, sem palavrão.
- **Bordões (poucos e fixos, um por vídeo no máximo cada):**
  - quiz: "Esquenta o miolo aí." (abertura, colado no gancho);
  - pedido para seguir: "Segue o Miolo: …" + o que vem no próximo;
  - curiosidade: "Segura essa…" (antes do fato principal ou na abertura).
- **Nunca:** mentir ou exagerar um fato, prometer episódio que não vem, tema proibido, xingar.
- **Em cena o vídeo todo**, no canto de baixo à esquerda, reagindo: `provocando` antes da difícil, `pensando` no cronômetro, `nervoso` na pegadinha, `acertou`/`errou` na revelação, `surpreso` no fato, `piscando` no pedido para seguir. A boca mexe sozinha com a fala.

## Número e promessa (o contador)

Quem cuida é o **Gerson**, com `node ferramentas/series.mjs` (dados em `crescimento/series.json`, fora do Git):

- `ver`: o próximo número de cada série e o que já foi prometido;
- `usar <serie> <id>`: dá o próximo número a um vídeo (rodar quando o dono escolhe as pautas, antes do Roberto);
- `soltar <serie> <id>`: devolve o número de um vídeo que o dono desistiu de fazer (só o último dado da série);
- `prometer <serie> <numero> "…"`: anota o que um vídeo prometeu para o episódio seguinte (rodar quando o dono aprova o roteiro).

Regras:
- **Número nunca se repete nem pula.** Se o dono desistir de um roteiro, o Gerson solta o número. Se um vídeo pronto não for postado, o Gerson avisa o dono no turno seguinte: o número e a promessa dele ficam presos até ele sair.
- **O dono posta na ordem dos números** (o `post.md` diz o número). O Gerson lembra quando houver dois da mesma série no dia.
- **Promessa é dívida.** O episódio prometido **tem** que entregar o que foi prometido, logo nos primeiros segundos.
- **Prometa só o concreto e o que dá para cumprir:** um tema com nome ("por que o pôr do sol fica laranja", "capitais da Europa") ou, **de vez em quando**, "o nível 2" (o mesmo tema, mais difícil). Nível 2 não é padrão: só quando o tema rende (decisão do dono, 10/12).
- **Não prometa hora errada.** Com 2 episódios da mesma série por dia, o 1º do dia promete "no próximo" (ou "no #N+1"); só o último do dia pode dizer "amanhã".

## Estrutura do Quiz do Miolo (modelo A adaptado)

| Momento | O que acontece |
|---|---|
| 0 s | Gancho com contexto, frase completa (regra do dono de 10/12), e "Esquenta o miolo aí". Selo já no topo. Miolo `provocando`. Nada de introdução. |
| P1 e P2 | Fácil e média: pergunta + 3 alternativas + cronômetro de 3 s + revelação (cena `continua`, som `acerto`). `"placar": "1/5"`, `"2/5"`… |
| Antes da mais difícil | **O único pedido para seguir**, ligado ao próximo episódio: "Segue o Miolo: no próximo tem o nível 2." (~1,5 s de texto na tela). Miolo `piscando` + `acenando`. |
| P3 a P5 | A mais difícil e a pegadinha. Na revelação, 1 linha de "porquê" (com fonte, se for fato). |
| Final | `placar-faixas` ("0–2: revanche no #N+1 · 3–4: quase · 5: gênio"), `"placar": false`, **corte seco**. Nada de "segue aí" no fim. De preferência emenda no começo (loop). |

Varie a **mecânica** dentro da moldura (é o que segura o "mais do mesmo" sem perder a cara da série): alternativas, "verdade ou mentira", "qual é maior", "complete a frase", "ache o intruso", bandeira/mapa/emoji. A moldura (selo, Miolo, placar, final) não muda.

## Estrutura do O Miolo Explica (modelo B adaptado)

| Momento | O que acontece |
|---|---|
| 0 s | A afirmação ou pergunta que surpreende, com contexto ("Segura essa: se o ar não tem cor, por que o céu é azul?"). Miolo `surpreso`. |
| Meio | Por que parece impossível; explicação em 2 ou 3 batidas, algo novo a cada 5–8 s. **O único pedido para seguir** no pico da explicação, ligado ao próximo episódio. |
| Dado central | A resposta inteira, **com a fonte na tela** (`manchete` ou etiqueta). Nunca esconder a resposta para "o próximo". |
| Final | Gancho honesto do #N+1 ("E por que o pôr do sol fica laranja? No próximo.") e **corte seco**. |

## O que vale nas duas séries

- **O molde do estúdio manda no visual:** cor, fundo, fonte, selo, lugar do Miolo, da legenda e do cronômetro são fixos. A regra geral do 2D de "cenário ilustrado e câmera em toda cena" **não vale nas séries** (o dono aprovou o molde em 10/12). A energia vem do Miolo reagindo, das peças, dos sons e de algo novo a cada 5–8 s.
- **Retenção do dono continua valendo:** 1º segundo forte, gancho com contexto, pausa de ~0,6 s entre cenas, sem barriga, nunca mais de 60 s.
- **Fatos:** tudo com fonte confiável, como sempre.
- **Rótulo de IA** ligado em todo vídeo (voz de IA).
- **Nada de isca proibida:** sem "comenta <palavra ou emoji>", sem esconder a resposta, sem "segue para ver a resposta", sem promessa que não vem.
- **Pergunta genuína** na legenda ("qual você errou?") para puxar comentário; comentário bom pode virar episódio.
- **Capa:** sempre a `capa.jpg` do estúdio (série, número gigante, gancho em 2 linhas, Miolo apontando para o **símbolo do tema** num medalhão). O Roberto escreve as 2 linhas (até 22 letras cada) e escolhe o emoji-símbolo; o dono baixa a capa no painel do vídeo do escritório.
- **O Miolo reage sozinho** no que é sempre igual (pensa no cronômetro, comemora a resposta, olha para a pergunta): o roteiro escreve só a personalidade dele.
