# Sala das novelas: manual

Vale para quem trabalha no `/turno-novela`. Nos outros turnos ninguém precisa ler. Base: `DECISOES.md` (seção 8, "Sala das novelas"). **Este arquivo é público: aqui não entra história, final nem nome da conta.** Isso fica em `novelas/`, `rascunhos/novelinhas/` e `privado/novelinhas/`, fora do Git.

## A ideia

Novelinhas 3D em episódios de até 90 s, numa conta do TikTok **só de novelas** (sem Instagram), para chegar aos 1.000 seguidores e abrir o TikTok Shop. O padrão de qualidade e de estilo é o **episódio 1**, aprovado pelo dono em 24/12/2026: seguir na mesma levada.

## Quem faz o quê

Os nomes estão em `escritorio/equipe.json`.

| Id | Papel |
|---|---|
| `roteirista-novela` | roteiro, falas, continuidade, pistas, gancho, final e a frase de pista da legenda |
| `animador-novela` | vozes, cenários, animação, som, capa e vídeo |
| `gerente` | turno, aprovações, memória |
| `revisora-virais` | história, regras e vídeo pronto |
| `social-virais` | legenda e hashtags, **sem saber o final** |

## Memória da novela

`node ferramentas/novela.mjs ver` diz onde a novela parou, o que vem a seguir, a promessa a cumprir e onde estão os arquivos. `historia` traz o que aconteceu, o que cada personagem sabe e as pistas. **Só o gerente grava na memória**; os outros devolvem o que mudou.

Etapas: `planejado → roteiro → aprovar-roteiro → vozes → animacao → fechamento → aprovar-video → pronto → postado`. O comando `etapa` também muda o `status:` do `roteiro.md`, então **ninguém mexe no `status:` à mão**.

## Onde fica cada coisa

- `crescimento/videos/<data>-novela-<novela>-epNN/`: `roteiro.md`, `falas.json`, `post.md`, `revisao.md`, `video.mp4`, `capa.jpg`. É o que aparece no escritório.
- `novelas/<novela>/memoria.json`: a memória.
- O estúdio 3D e as vozes: o caminho está no `ver`.
- **Tudo no HD (`D:`), nada no SSD.** Todo comando de voz, render ou som roda com `node <raiz>/ferramentas/novela.mjs rodar <comando>`, que põe temporários e modelos em `novelas/.cache/`. Nada de salvar em `C:`, na área de trabalho ou em Downloads.

## O roteiro

- **Até 90 s**: 200 a 240 palavras, 24 a 32 falas, no máximo 15 palavras por fala, 5 ou 6 cenas, 18 a 24 planos.
- **Quem lê sem contexto precisa entender.** O dono reprovou falas "meio perdidas" na primeira versão do ep. 1.
- Um bloco de 20 a 25 s de respostas rápidas, com uma piada a cada 4 ou 5 s. Humor é o que mais se espalha.
- Uma virada, um momento de carinho e uma piada que só aquele personagem pode fazer.
- Passou de 90 s? Corta cena, não pausa.
- O molde por tempo e as 12 perguntas de prova estão na pesquisa de roteiro (caminho no `ver`).

## Persuasão: conferir em todo episódio

`node ferramentas/novela.mjs checar <ep>` imprime esta lista já com o suspense e as promessas daquele episódio. **Um item que falha volta para ajuste.**

1. **Gancho:** quem nunca viu a novela entende o segredo com a 1ª imagem e a 1ª fala. Fala desde 0,0 s.
2. **Resposta rápida:** o suspense do episódio anterior é respondido em até 10 s, e a resposta abre um problema novo.
3. **Pergunta aberta:** termina numa pergunta maior e corta **antes** da resposta e antes da reação acabar.
4. **Motivo para rever:** pelo menos uma pista nova, à vista, com algo distraindo na mesma hora.
5. **Pedido para seguir:** um só, curto, ligado à história ("segue para descobrir quem é"). Nunca em troca de resposta escondida.
6. **Legenda:** fala da pista sem entregar e chama para o próximo.
7. **Capa:** mostra a situação engraçada, não o crime. Texto entre 240 e 1680 px de altura.
8. **Honestidade:** nunca prometer o que o próximo episódio não entrega. Se existe votação, não dizer que o público escolhe algo que já está decidido.

## Vozes

- **Só as escolhidas pelo dono.** Fila cheia ou cota estourada: esperar. **Nunca trocar de voz** e nunca usar a cota do Gemini na novela.
- A gravação pula o que já foi gravado: se cair, é só rodar de novo.
- Fala muito curta sozinha foge da voz: gravar dentro de uma frase maior e recortar.

## Vídeo

- Antes do render longo, folha de prova de cada cena e conferência em tamanho cheio.
- Um render por vez. Cena por cena: se cair, só refaz a que faltou.
- 1080x1920, 30 quadros por segundo, com música e ambiente feitos por nós.
- **Capa sempre.** Nenhum episódio fica pronto sem ela.

## Post

- Só TikTok. Rótulo **"Conteúdo gerado por IA" ligado** (nas novelas, sim; a regra de só avisar na legenda é das séries do Miolo).
- O título leva "Parte N", para a pessoa achar a próxima.
- 6 a 8 hashtags, com uma da novela.
- **Nunca** contar nem insinuar o final em legenda, comentário ou capa.

## O que não entra

Violência, traição, armas, criança em risco, humilhação de trabalhador, marca real, personagem ou história de outra conta. O humor nasce do personagem, nunca de um grupo de pessoas.
