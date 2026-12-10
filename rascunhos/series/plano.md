# Séries — decisões do brainstorm (09/12/2026)

Base: `pesquisa/seguidores.md`. Nada disto foi aplicado aos agentes ainda: este arquivo junta o que o dono já decidiu, para aplicar tudo de uma vez depois.

## Decidido

- **Séries numeradas** (selo e número do episódio, `#N`) para **quiz** e **curiosidade**. Modelos A (quiz) e B (curiosidade) da seção 4 da pesquisa, adaptados às regras de retenção do dono.
- **Mascote 2D** do canal, só nessas duas séries: o **Miolo**, um cerebrozinho rosa (escolhido em 10/12 entre 4 conceitos de `mascote-conceitos.html`).
- **O Miolo narra os vídeos**, com a boca mexendo com a fala (peça pronta no estúdio em 10/12: `estudio/src/Miolo.tsx`). Folha de referência aprovada sem mudanças: `miolo-referencia.html`.
- **Voz do Miolo: Gemini `Sadachbia`**, sempre a mesma, escolhida em 10/12 entre 6 testes (`estudio/saida/vozes-miolo/`).
- **Nomes das séries:** **Quiz do Miolo #N** (quiz), **O Miolo Explica #N** (curiosidade) e **Como Funciona #N** (3D, sem mascote).
- Sai das preferências do dono: "sem série numerada" e "sem mascote ou avatar" (as duas de 30/11).
- **Sem funcionário novo e sem sala nova.** A sala de crescimento passa a se chamar **sala das séries** (`escritorio/salas.json`).
- **"Como funciona" em 3D** também vira série numerada, sem mascote. É raro: entra para a sala fazer sentido.
- **Cortes não mudam:** mesma capa, mesma estrutura, sem número.
- **Volume** (revisto em 10/12): 7 vídeos por dia. `/turno-series` sempre em pares (mínimo 1 + 1, padrão 2 + 2) e `/turno-cortes` com 3. O turno de crescimento virou `/turno-series`.
- **Sem plano de 30 dias:** o dono conduz os testes do jeito dele.
- **Métricas só quando o dono pedir.**

- **Perfil guarda-chuva** (10/12): Miolo na foto, bio com cortes + quiz + curiosidades, **@ sem mudar** (a conta vai para o TikTok Shop). No Shop, talvez o Miolo siga como apresentador, conforme o tipo de vídeo; decidir depois dos 1.000.

## Trabalhos que acontecem uma vez só (nesta ordem)

1. ✅ **Mascote:** Miolo, peça 2D no estúdio com boca que fala (10/12).
2. ✅ **Nomes das séries** (10/12).
3. ✅ **Molde de cada série** (proposta `molde-proposta.html` aprovada e construída em 10/12): selo e placar fixos, cores, lugares (legenda ao lado do Miolo, cronômetro ao lado dele), "ding" de abertura e capa automática. Como usar: `estudio/CATALOGO.md`, seção "Séries numeradas".
4. ✅ **Lista do perfil** (10/12): em `privado/perfil/` (fora do Git), com 3 opções de foto do Miolo. O dono aplica à mão.

## Aplicado em 10/12/2026

- `conhecimento/series.md` (manual das séries, com o Miolo, a estrutura do quiz e da curiosidade e a promessa).
- Contador `ferramentas/series.mjs` + `crescimento/series.json` (fora do Git), já com o Quiz #1 e o Explica #1 e as promessas dos #2.
- Preferências do dono: saíram as duas regras de 30/11 e entrou a seção "Séries do Miolo".
- Regras novas em Carla (agora escolhe temas), Roberto, Samanta, Renata, Edu e no `/turno-series` (padrão de 2 + 2, números e promessas).
- Sala de crescimento → sala das séries; `CLAUDE.md`, `DECISOES.md` (seção 8) e `conhecimento/crescimento.md` atualizados.

## Em aberto

- Resposta a comentário em vídeo: o dono teria de colar os comentários no turno. Decidir se vale.
