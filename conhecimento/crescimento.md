# Fase de crescimento — regras dos vídeos virais

Vale para Carla, Roberto, Samanta, Renata e Edu. Base: `DECISOES.md` (seções 3, 4, 5 e 7) e `pesquisa/regras-plataformas.md`.

## A missão

- **Uma** conta pessoal no TikTok, de **0 a 2.000 seguidores**. Os mesmos vídeos vão para os **Reels do Instagram**.
- **7 vídeos por dia** (desde 10/12/2026): 4 das séries no `/turno-series` (2 Quiz do Miolo e 2 O Miolo Explica, sempre em pares) e 3 cortes no `/turno-cortes`. Quem posta é sempre o dono, à mão.
- Conteúdo de IA: **duas séries numeradas com o mascote Miolo** (quiz e curiosidade), de **qualquer tema**, em **motion** 2D (sem pessoa realista). Manual: `conhecimento/series.md`, que vale mais que esta nota no que for das séries.
- **Nada de produto, link, loja ou "#publi"** nesta fase. Sem produto, não é publicidade.
- A consistência vem da **moldura** (série, número, Miolo, voz e visual fixos), não do tema. O perfil é um guarda-chuva com a cara do Miolo: cortes, quiz e curiosidades.

## Copiar o formato, nunca o vídeo

- **Pode:** usar a mesma **estrutura** que está bombando (ex.: "3 perguntas, 3 segundos cada, placar no fim").
- **Não pode:** repetir o roteiro, as perguntas, o texto, as imagens ou a voz de um vídeo de outra pessoa; repostar ou recortar vídeo alheio; marca d'água de outra rede. Isso é "não original": perde alcance e viola as regras.
- Cada vídeo tem **roteiro e narração próprios**. Vídeos quase iguais em série são punidos: nas séries a moldura é fixa, então varie **o conteúdo**: tema, gancho, mecânica do quiz, peças e o que o Miolo faz.

## Verdade acima de tudo

- **Todo fato, número ou resposta de quiz precisa de fonte confiável** (enciclopédia, órgão oficial, imprensa séria). Sem fonte, sai do roteiro.
- Nada de "fato" inventado, boato, teoria da conspiração ou pseudociência.
- **Temas proibidos:** saúde e remédios (dica ou promessa), política e eleição, tragédia recente, crime real com vítimas, religião em tom de polêmica, crianças reais, apostas, conteúdo adulto, armas e drogas.
- **Sem pessoa, marca ou personagem real** na imagem (rosto de famoso, logo, personagem de desenho ou filme). Citar no texto um fato público sobre eles pode.

## IA e rótulos

- A narração é **voz de IA**. No TikTok, voz sintética realista pede o rótulo **"Conteúdo gerado por IA"** ao postar. O `post.md` sempre lembra de ligar.
- Instagram: a Meta pede o rótulo de IA para **áudio realista**. Fica para o dono decidir na hora de postar; o `post.md` lembra de conferir.
- Sem modelo de IA realista nesta fase: só motion.

## O que faz um vídeo crescer

- **Gancho no 1º segundo**, com a imagem mais forte, texto grande na tela e movimento desde o primeiro quadro. Quem não entende em 1 s pula (ver "Retenção" em `preferencias-do-dono.md`).
- **30 a 50 s** (quiz até 55 s). Nunca mais de 60 s sem pedido do dono.
- **Motivo para seguir:** a promessa do próximo episódio, dita uma vez no meio do vídeo (ver `series.md`).
- **Motivo para comentar:** pergunta genuína na legenda ("qual você errou?"). Nunca "comenta <palavra, número ou emoji>": o Instagram trata isso como isca.
- **Motivo para assistir de novo:** final seco que emenda no começo (loop).
- Texto na tela legível sem som: até **6 palavras por cena**, fonte grande, longe das bordas (a interface do app cobre o topo, o rodapé e a lateral direita).
- Narração em português do Brasil falado, frases curtas, números por extenso quando soar melhor.
- **Sons em alta:** a conta pessoal pode usar os sons do TikTok. O som é escolhido **no app, na hora de postar**, por cima da narração, em volume baixo. No Instagram é escolhido de novo no app.

## Onde fica cada coisa

```
crescimento/
  pautas/AAAA-MM-DD.md          Carla: temas dos episódios do dia; o dono escolhe
  series.json                   Gerson: contador de episódios e promessas (ferramentas/series.mjs)
  videos/AAAA-MM-DD-<slug>/
    roteiro.md                  Roberto
    post.md                     Samanta
    revisao.md                  Renata
    video.mp4                   Edu (quando o estúdio estiver pronto)
```

O `<slug>` é curto, em minúsculas, sem acento e com hífen: `quiz-capitais-europa`.

### Status do vídeo

Fica na primeira linha de dados do `roteiro.md` (`status:`). Só o gerente e quem está escrito abaixo mudam:

`rascunho` (Roberto) → `revisado` ou `ajustar` (Renata) → `aprovado` ou `ajustar` (dono, pelo gerente) → `pronto` (Edu, com o mp4) → `postado` (dono, pelo gerente)
