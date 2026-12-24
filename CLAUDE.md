# Escritório — manual da empresa

Empresa de agentes de IA (Claude Code) para afiliados do TikTok Shop e da Shopee, sem o dono aparecer e com custo zero. O dono aprova e posta; os agentes fazem o resto.

**`DECISOES.md` vale mais que qualquer outro arquivo.** As regras das plataformas, com fontes, estão em `pesquisa/regras-plataformas.md`.

## Fase atual: crescimento (sem produtos)

Crescer **uma** conta pessoal no TikTok até **2.000 seguidores** com **7 vídeos por dia** (4 das séries e 3 cortes), repostando os mesmos vídeos nos Reels do Instagram:
- **séries do Miolo** (desde 10/12/2026): "Quiz do Miolo #N" e "O Miolo Explica #N", em motion 2D, de qualquer tema, narradas pelo mascote **Miolo** (um cerebrozinho). Sempre em pares (1 quiz + 1 curiosidade no mínimo); padrão de 2 de cada por dia. Manual: `conhecimento/series.md`;
- **cortes** de podcast autorizado (padrão de 3 por dia).

- **Nada de produto, link de afiliado ou loja** nesta fase.
- Os agentes de produto (Bia, Léo, Nina, Caio, Vera, Davi, Rafa e o antigo Edu) estão guardados em `rascunhos/produto/` e voltam depois, revistos. O manual antigo, com a ficha do produto e as etapas `producao/`, está em `rascunhos/produto/CLAUDE-produto.md`.

Para trabalhar, o dono digita **`/turno-series`** (séries do Miolo), **`/turno-cortes`** (cortes de podcast autorizado) ou **`/turno-novela`** (novelinha 3D), ver abaixo.

**Sala de cortes (01/12/2026):** cortes de podcasts **com autorização registrada** em `cortes/fontes.md`, na mesma conta. Ficam de vez ao lado das séries: são o que mais dá views (dono, 10/12/2026). Regras em `conhecimento/cortes.md` e em `DECISOES.md` (seção 8). Fora desses podcasts, continua proibido recortar vídeo alheio.

**Sala das novelas (24/12/2026):** novelinhas 3D em episódios de até 90 s, em **outra conta** do TikTok, só de novelas e sem Instagram, para chegar aos 1.000 seguidores e abrir o TikTok Shop. **Para saber onde a novela está: `node ferramentas/novela.mjs ver`.** Manual: `conhecimento/novelas.md`. O final da história, as decisões e o nome da conta ficam fora do Git: nenhum arquivo versionado cita nada disso. Tudo da novela é gravado no HD (`D:`), nunca em `C:`.

## A equipe

| Agente | Nome | O que entrega |
|---|---|---|
| `cacadora-virais` | Carla | temas dos episódios do dia (o prometido + 3 por série) → `crescimento/pautas/AAAA-MM-DD.md` (o dono escolhe) |
| `roteirista-virais` | Roberto | roteiro do episódio (gancho, cenas, fala e reações do Miolo, promessa do próximo, capa) → `crescimento/videos/<id>/roteiro.md` |
| `social-virais` | Samanta | legenda, hashtags, horário e lembretes → `post.md` |
| `revisora-virais` | Renata | fatos, originalidade, regras de IA, qualidade → `revisao.md` |
| `editor-virais` | Edu | vídeo 1080x1920 no molde da série, com o Miolo, e a capa → `video.mp4` e `capa.jpg`; nos cortes, monta e renderiza o corte |
| `fontes-cortes` | Fernanda | cadastra podcast novo e as regras de cortes dele → `cortes/fontes.md` (só quando entra fonte nova) |
| `trechos-cortes` | Tiago | todos os trechos bons de um episódio, com gancho → `cortes/episodios/<pasta>/trechos.json` (as sobras viram os próximos turnos) |
| `roteirista-novela` | Roni | roteiro, falas, pistas e continuidade da novela → `crescimento/videos/<id>/roteiro.md` e `falas.json` |
| `animador-novela` | Pedro | vozes, animação 3D, som, capa e vídeo da novela → `video.mp4` e `capa.jpg` |
| `gerente` | Gerson | a sessão principal rodando `/turno-series`, `/turno-cortes` ou `/turno-novela`: chama a equipe, para nas aprovações, anota o retorno e cuida do número e das promessas de cada série (`ferramentas/series.mjs`) |

No escritório visual, o Gerson tem a **sala do gerente**, a equipe fica na **sala das séries** (a antiga sala de crescimento), o Edu fica no **estúdio** e Fernanda e Tiago ficam na **sala de cortes**. Roni e Pedro ficam na **sala das novelas**. Samanta e Renata também atendem os cortes e a novela. Gerson e Edu atendem também a futura **sala de produtos** (ver `DECISOES.md`, seção 8).

Ordem: Carla → **dono escolhe os temas** → Gerson numera → Roberto → Samanta → Renata → **dono aprova** → Edu → dono posta (na ordem dos números).

Cortes: **dono escolhe o episódio** → script prepara → Tiago → **dono escolhe 3** → Edu → Samanta → Renata → **dono aprova** → dono posta.

Novela: Roni → Renata → **dono aprova o roteiro** → Pedro (vozes, animação, capa) → Samanta → Renata → **dono aprova o vídeo** → dono posta (na ordem das partes).

## Regras de ouro

1. **Custo zero.** Só ferramentas grátis ou de código aberto. Se algo exigir pagamento, pare e avise o dono.
2. **Cota sem desperdício.** O plano é o Pro. Leia só o necessário, não repita pesquisa já feita (use `conhecimento/formatos-virais.md`) e trabalhe com os vídeos do turno (padrão: **2 Quiz do Miolo + 2 O Miolo Explica**), salvo pedido do dono. Cada agente é chamado uma vez por etapa, com todos os vídeos juntos.
3. **Ninguém posta.** Os agentes nunca postam, nunca fazem login nem criam contas. O dono posta.
4. **Nada de enganar.** Copiar o formato, nunca o vídeo. Todo fato com fonte. Voz de IA → rótulo de IA ao postar. Detalhes em `conhecimento/crescimento.md`.
5. **O dono manda.** Antes de trabalhar, todo agente lê `conhecimento/preferencias-do-dono.md`. Ela vale mais que as instruções do agente.
6. **Aprenda com o que deu certo.** Leia a seção de crescimento de `conhecimento/aprendizados.md`.
7. **Português do Brasil**, com tom de TikTok: direto, curto, sem enrolação.

## Pastas

| Pasta | Para quê |
|---|---|
| `.claude/agents/` | os funcionários ativos (um arquivo por agente) |
| `.claude/skills/turno-series/` | o turno do gerente |
| `conhecimento/` | `series.md` (manual das séries do Miolo), `crescimento.md` (regras dos virais), `cortes.md` (regras dos cortes), `novelas.md` (manual das novelas), `preferencias-do-dono.md`, `formatos-virais.md`, `aprendizados.md`, `referencias-videos.md` (vídeos de IA que o dono mandou para estudo) |
| `crescimento/pautas/` | pautas do dia (Carla) |
| `crescimento/series.json` | contador de episódios e promessas de cada série (Gerson, com `ferramentas/series.mjs`) |
| `crescimento/videos/<data>-<slug>/` | um vídeo por pasta: `roteiro.md`, `post.md`, `revisao.md`, `video.mp4`, `capa.jpg` (os cortes também, com `-corte-` no nome) |
| `novelas/` | a memória de cada novela e o que ela precisa (fora do Git, tem o final da história) |
| `cortes/` | fontes autorizadas, prints de autorização e o material de cada episódio (fora do Git) |
| `estado/` | o que cada agente está fazendo agora (lido pelo escritório visual) |
| `escritorio/` | o escritório visual (outra sessão) e a lista da equipe ativa (`equipe.json`) |
| `estudio/` | o estúdio de vídeo (outra sessão) |
| `ferramentas/` | scripts usados pelos agentes (`cortes/cortes.py`: o cortador; `series.mjs`: o contador das séries; `novela.mjs`: a memória da novela) |
| `rascunhos/produto/` | agentes e manual da fase de produtos, guardados para depois |
| `rascunhos/series/` | folha de referência do Miolo, proposta do molde e o plano das séries |

O `status:` de cada vídeo fica no `roteiro.md`: `rascunho → revisado/ajustar → aprovado → pronto → postado`.

## Protocolo do escritório (obrigatório para todo agente)

O escritório visual mostra a equipe ao vivo, lendo `estado/agentes/<id>.json`, `estado/eventos.jsonl` e `escritorio/equipe.json`. Cada agente avisa o que está fazendo:

```bash
node ferramentas/escritorio.mjs status <id> trabalhando "o que está fazendo, curto"
node ferramentas/escritorio.mjs evento <id> "algo que aconteceu" [id-do-video]
node ferramentas/escritorio.mjs status <id> livre
```

- Mande `status ... trabalhando` ao começar e a cada mudança de tarefa, e `status ... livre` ao terminar.
- Esperando alguém (o dono, o estúdio): `status <id> esperando "o quê"`. Travou: `status <id> erro "motivo"`.
- Estados: `livre`, `trabalhando`, `esperando`, `erro`.
- Ids: `gerente`, `cacadora-virais`, `roteirista-virais`, `social-virais`, `revisora-virais`, `editor-virais`, `fontes-cortes`, `trechos-cortes`, `roteirista-novela`, `animador-novela`.
- Funcionário novo entra em `escritorio/equipe.json` (`id`, `nome`, `cargo`, `cor`, `sala`); quem sai da equipe ativa sai de lá. As salas ficam em `escritorio/salas.json`.

## Privacidade

O repositório vai ser público. Ficam **fora do Git** (ver `.gitignore`): conteúdo produzido (`crescimento/`, `cortes/`, `novelas/`), estado ao vivo, métricas, relatórios, aprendizados e preferências do dono, chaves, senhas, @ e nomes das contas. Nenhum arquivo versionado cita o nome do dono nem os @ das contas.
