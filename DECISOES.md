# Decisões do projeto

Registro do que foi combinado desde a sessão de visão (25/11/2026). **Este arquivo vale mais que qualquer outro.** Os dados pessoais do dono ficam em `privado/`, fora do Git.

As regras das plataformas, com fontes, estão em [`pesquisa/regras-plataformas.md`](pesquisa/regras-plataformas.md).

---

## 1. Objetivo

- **Principal:** renda extra.
- **Secundário:** aprendizado e **portfólio** para emprego ou estágio na área de IA.
- **Reinvestimento:** o primeiro dinheiro vai para o Gemini pago (vídeos realistas com modelos de IA) e depois para um plano maior do Claude (hoje é o Pro).

## 2. O dono

- Começa do zero: sem conta em nenhuma rede e sem nicho definido.
- **Nunca aparece:** nem rosto, nem voz, nem mãos.
- **E-mail novo, só da marca**, para todas as contas. Ele cria.
- PC comum, sem placa para gerar vídeo de IA localmente. Posta pelo PC ou pelo celular, mas o Shopee Vídeo e a marcação de produto exigem o celular.
- Documento, agenda e equipamento: em `privado/dono.md` (fora do Git).

## 3. Canais e o papel de cada um

| Canal | Papel | Conta | Conteúdo |
|---|---|---|---|
| **TikTok** | Ganhar seguidores até 1.000 (afiliado) / 2.000 (fim do período de teste) e depois vender pelo TikTok Shop | **Pessoal** (não comercial), **sem link da Shopee** | Começo: **o formato que estiver viralizando no dia** (quizzes, curiosidades etc.), de **qualquer tema**, em motion feito com IA. Depois: produtos, com motion e modelos de IA |
| **Shopee Vídeo** | Vender como afiliado desde o começo | Afiliado Shopee | Vídeos de produto: motion e modelos de IA |
| **Instagram** | Desde o começo: receber **os mesmos vídeos virais do TikTok como Reels**. Depois: vender pelo link de afiliado | Conta da marca | **Só motion, sem modelos de IA.** Link na bio para a página própria |
| **Página própria** ("link na bio") | Levar do Instagram para o produto ("produto do vídeo 12") | Site nosso, grátis | Lista de produtos com link de afiliado da Shopee ou do TikTok Shop |
| **Pinterest** | **Só referência de imagens.** Não é canal de postagem | — | — |

- O mesmo vídeo, roteiro e produto servem a mais de um canal. Cada rede recebe o **arquivo original e limpo**, sem marca d'água de outra.
- **Não** usar Mercado Livre nem outras lojas por enquanto.
- **Várias contas no futuro** (por exemplo, uma por nicho). O TikTok Shop aceita até 5 contas de criador por CPF; uma conta punida pode contaminar as outras.

## 4. Conteúdo

- **Formatos:**
  - **motion**: animação feita com IA e código, a partir das fotos reais do produto;
  - **modelo de IA** realista apresentando o produto, **uma modelo diferente em cada vídeo**.
- **Marca:** conta com "cara de marca". O **nome** será escolhido na fase de criação; "achadinhos" foi só um exemplo, **não é o nome**.
- **Volume:** no mínimo **3 vídeos por dia** no começo.
- **Conta generalista, sem nicho fixo:** toda semana os agentes veem o que está em alta e escolhem os produtos de qualquer categoria. A consistência fica no **formato e na promessa da conta** (identidade visual, voz, estilo de gancho), não na categoria. O **tema guarda-chuva** da conta (ex.: "coisas úteis que resolvem um problema por menos de R$ 100") será definido na criação, junto com o nome.
  - Mais pra frente, as categorias que venderem melhor podem virar contas próprias (ver "várias contas" acima).
  - Fitness em janeiro continua sendo uma boa aposta de tendência, mas **só acessórios**. Suplemento de ganho de massa ou emagrecimento é proibido no TikTok Shop, e whey só passa falando de bem-estar.
- **Vídeos para crescer (antes do TikTok Shop):** o que estiver viralizando no dia, de qualquer tema. Não precisam ter ligação com os produtos. Os seguidores funcionam como chave para destravar o afiliado; as vendas vêm da distribuição de cada vídeo de produto na página "Para Você".
- **Regras que já valem para todo vídeo** (detalhes na pesquisa):
  - sempre **narração (voz de IA) + texto** apresentando o produto, nunca só fotos e música;
  - cada vídeo com roteiro e narração próprios, variando o estilo (vídeos quase iguais em massa são punidos);
  - aviso **"Publicidade"/"#publi" no começo** do vídeo e da legenda (Guia CONAR 2026);
  - modelo de IA ou voz realista → **rótulo de conteúdo de IA** ligado ao postar;
  - a IA nunca altera o produto; nada de "eu uso", promessa de saúde, antes e depois ou falsa escassez;
  - vídeo com produto do TikTok Shop não cita Shopee, site nem "link na bio".
- O rótulo de IA do Instagram fica **para decidir na hora de postar**. Como o Insta não terá modelos de IA, o rótulo "perfil gerado por IA" não deve ser necessário.

## 5. Operação e automação

- **Postagem sempre manual**, feita pelo dono. Os agentes entregam tudo pronto.
- **No começo o dono aprova todas as etapas** (produto, roteiro, vídeo final, legenda). Cada retorno dele ("gancho fraco", "texto grande demais") vira regra para os agentes. Quando estiverem treinados, a operação passa para o automático.
- **Aprovação pelo Telegram:** desejada, mas fica para depois.
- **Custo zero no começo:** só ferramentas grátis e a assinatura do Claude que ele já tem.

## 6. Repositório e privacidade

- Código no **GitHub, público**.
- **Público:** código, definição dos agentes, ferramentas, escritório visual, README da arquitetura.
- **Privado (fora do Git):** produtos, métricas, relatórios, ganhos, aprendizados, chaves e senhas, @ e nomes das contas.
- O **nome do dono não pode ficar ligado publicamente** às contas da marca: o README não cita os @.
- **Conta do GitHub: a pessoal do dono** (decidido em 25/11/2026), porque o projeto também é portfólio. Depois de uma revisão do histórico inteiro, o repositório ficou **público** em 26/11/2026: `escritorio-agentes`, para servir de portfólio.
  - Antes de cada envio (push), conferir se nada privado entrou no commit.
  - **O escritório roda só no PC do dono.** Não há cópia do projeto em outro computador.
  - Os commits usam o e-mail **noreply do GitHub**, configurado só neste repositório (nunca o e-mail pessoal).
  - **Feito antes do primeiro commit:**
    - o nome do dono saiu de `rascunhos/produto/CLAUDE-produto.md`;
    - os dados pessoais e o `PLANO.md` antigo foram para `privado/`, fora do Git;
    - foi escrito um `README.md` público.
- **Escritório visual:** ele tem uma **sessão principal própria**, aberta pelo dono. Cada versão ou melhoria do escritório é uma subsessão dela, e não desta sessão de planejamento.

## 7. Próximos passos (decidido em 25/11/2026)

**Começar a crescer já, em paralelo.** Os agentes de produto são construídos nas próximas semanas, enquanto a conta cresce.

- **Contas no começo:** **uma** conta pessoal no TikTok + os mesmos vídeos nos Reels do Instagram. Segunda conta no TikTok só depois de saber qual formato funciona.
- **Nome provisório:** a conta pode nascer com nome provisório (o TikTok deixa trocar o @ a cada 30 dias e o nome de exibição a cada 7). O nome definitivo sai depois.

| Quando | O quê | Quem |
|---|---|---|
| Esta semana (10 min por dia) | Criar o e-mail da marca e a conta pessoal no TikTok **pelo celular**. Usar como pessoa normal (assistir e curtir quiz e curiosidade) para aquecer a conta | dono |
| Sessão 1 | Definir os **2 primeiros funcionários**: o **caçador de virais** (descobre o formato que está bombando no dia) e o **produtor de vídeos** (faz a nossa versão). Nada de produtos ainda | dono + Claude |
| Sessão 2 | **Estúdio de vídeo**: moldes de motion, voz grátis em português, legendas sincronizadas, exportação 1080x1920. Primeiros vídeos de teste para o dono aprovar | dono + Claude |
| Sessão 3 | **Escritório visual v1** com os 2 funcionários. Construído do zero, sem o Pixel Agents. Pode rodar ao mesmo tempo que a sessão 2 | dono + Claude |
| ~01/12/2026 | Começar a postar **3 vídeos por dia** no TikTok + Reels | dono posta |
| Dezembro em diante | Sessões dos agentes de produto (revisar os rascunhos de `.claude/agents/`), criação do nome da marca e entrada na Shopee | dono + Claude |

**Regra para os vídeos virais:** o caçador descobre o **formato** que viraliza; o produtor faz a **nossa versão**, com roteiro e visual próprios. Nunca copiar nem repostar o vídeo de outra pessoa (é "não original", perde alcance e viola as regras). A conta pessoal pode usar os sons em alta do TikTok. **Exceção (01/12/2026):** cortes de podcasts com autorização registrada, na sala de cortes (seção 8, "Sala de cortes").

## 8. Equipes e escritório visual (decidido em 25/11/2026)

**Equipe da fase de crescimento** (vídeos virais, sem produto): Gerson (gerente), Carla (caçadora de virais), Roberto (roteirista), Samanta (social media), Renata (revisora) e Edu (editor de vídeo). Detalhes em `CLAUDE.md`.

**Modelo misto para as equipes:**
- Os **criativos são separados por fase**: caçador, roteirista, revisor e social media da fase de produtos serão **outros funcionários**, com regras próprias (publicidade, rótulo, produto fiel ao real). Os rascunhos estão em `rascunhos/produto/`.
- O **Edu é compartilhado**: ele fabrica o vídeo para as duas equipes, operando o estúdio. As regras de conteúdo já chegam aplicadas pelo roteirista e pelo revisor de cada equipe.
- O **Gerson também é compartilhado**: é o gerente das duas equipes, coordena os turnos de crescimento e, depois, os de produtos.

**O escritório visual é dividido em salas, não em andares:**

| Sala | Quem fica |
|---|---|
| **Sala do gerente** | Gerson, sozinho |
| **Estúdio** | Edu (e o estúdio de vídeo que ele opera) |
| **Sala das séries** (a antiga sala de crescimento; renomeada em 10/12/2026) | Carla, Roberto, Samanta e Renata |
| **Sala das novelas** (24/12/2026) | Roni e Pedro |
| **Sala de produtos** (criada depois) | a equipe de produtos do TikTok Shop e da Shopee |

- Se o escritório precisar saber a sala de cada um, `escritorio/equipe.json` pode ganhar o campo `"sala"`. O formato é combinado entre a sessão do escritório e a dos agentes, e a ferramenta `ferramentas/escritorio.mjs` continua a mesma.

### Estúdio de vídeo (decidido em 25/11/2026, sessão do estúdio)

- **O estúdio de vídeo (`estudio/`) é, literalmente, a sala do Edu no escritório visual.** A sala "Estúdio" deve parecer um estúdio de verdade: ilha de edição, telas, microfone, claquete. É onde o Edu trabalha quando fabrica um vídeo.
- **O Roberto decide como o vídeo vai ser**: visual, voz, legenda, peças de cada cena e efeitos sonoros. **Nada é fixo** na conta: cada vídeo tem o visual que o roteiro pedir, e as vozes se alternam.
- **O Edu executa**: traduz a "Direção do vídeo" do roteiro para as instruções do estúdio e gera o `video.mp4`. Se o roteiro pedir algo que ainda não existe, o Edu cria a peça nova, que fica no estúdio para os próximos vídeos.
- **O estúdio é só a ferramenta**: oferece o cardápio (`estudio/CATALOGO.md`) e não escolhe nada. A única regra imposta por ele é a zona segura, para o texto não ficar embaixo da interface do app.
- **Som do arquivo:** só narração e efeitos sonoros, sem música. O som em alta é escolhido no app.
- Plano completo em `estudio/PLANO.md`.

### Escritório visual v1 (decidido em 25/11/2026, sessão do escritório)

- **Visual:** pixel art vista de cima (3/4, paredes do fundo aparentes), desenhada do zero em código. O pacote "Office Pixel Art 32x32" (Imersa Studios) serve **só de referência** de estilo: a licença dele proíbe redistribuir, então nenhuma imagem dele entra no repositório.
- **Planta: versão 2, "corredor principal"** (esboço em `escritorio/esbocos/plantas.html`). Em cima, lado a lado: sala de crescimento, sala do gerente (no meio, maior, frente de vidro) e estúdio. Um corredor atravessa o prédio. Embaixo: copa grande e sala de produtos ("em breve"). Ajuste pedido: tem que parecer **um escritório grande com salas dentro**, não uma rua com prédios separados.
- **Salas:**
  - **gerente:** a mais sofisticada (madeira escura, janela panorâmica, tapete, mesa executiva, sofá, minibar);
  - **estúdio:** moderno e diferente, com tudo de estúdio (ilha de edição com 3 telas, microfone, claquete, fundo verde, luzes, câmera);
  - **crescimento:** simples e moderna, com as 4 mesas;
  - **copa compartilhada:** videogame, máquina de café, geladeira e mesinha. É onde fica quem está livre.
- **Estados:**
  - **livre:** passeia, pega café, senta no sofá ou na mesinha da copa;
  - **trabalhando:** senta na mesa, digita, tela acesa e balão com a tarefa. Cada cargo tem uma tela própria. O estúdio fica "no ar" quando o Edu trabalha (placa NO AR, claquete, linha do tempo, ondas no microfone). Canecas de café se acumulam quanto mais tempo na mesma tarefa;
  - **esperando:** ampulheta e impaciência que cresce com o tempo (bate o pé, olha o relógio, senta no chão e cochila);
  - **erro:** "!" vermelho, tela com fumaça, luz vermelha girando na sala e o Gerson vai até a mesa de quem travou.
- **Também na v1:** dia e noite pelo relógio do PC.
- **Fica para a v2:** mural de eventos, ficha ao clicar no boneco e aviso (som + aba piscando) quando precisam do dono. **Antes da v2**, trazer ao dono mais opções de funções (que informem algo, não enfeites).
- **Como abre:** um servidor Node pequeno, sem dependências, roda só no PC. Um atalho na área de trabalho liga o servidor e abre o navegador. O celular abre pelo Wi-Fi de casa. Não liga junto com o Windows. O Tailscale (abrir de fora de casa) fica para depois. Hospedar na Vercel só se for decidido mais tarde: o código deixa a fonte dos dados separada do desenho para isso.
- **No celular em pé** as salas ficam uma embaixo da outra.
- **Formato:** cada pessoa de `escritorio/equipe.json` ganha `"sala"`, e a lista de salas fica em `escritorio/salas.json`. Sala nova = uma linha a mais nesse arquivo. `ferramentas/escritorio.mjs` não muda.

### Escritório visual v2 (decidido em 25/11/2026, sessão do escritório)

- **Correção antes da v2 (pedido do dono):** a página mostrava a hora atrasada (a da última mudança de estado, não a atual) e, por isso, escura demais no PC. Agora cada envio do servidor leva a hora do momento. A noite também ficou mais leve (escurecimento máximo de 0,42 para 0,26), e o relógio do topo deixou de errar o minuto. Cada sala ganhou **luz de teto** à noite (antes só o corredor tinha), no tom da sala: branca no escritório, quente no gerente e na copa, lilás no estúdio, quase apagada na sala "em breve".
- **Regra para escolher funções:** só entra o que informa o dono ou ajuda a agir. Enfeites (bichinho, clima, música, enfeite de época, roupa dos bonecos) ficam de fora.
- **Funções da v2:**
  - **Falta você:** lista do que espera o dono, nesta ordem: quem travou, quem está esperando por ele (estado `esperando` com "dono" ou "você" na tarefa), pautas do dia sem escolha, roteiros `revisado` para aprovar e vídeos `pronto` para postar. O botão mostra o número e pulsa quando há algo.
  - **Aviso:** quando aparece um item novo, toca um som curto (feito em código, sem arquivo) e a aba pisca até o dono voltar. O ícone da aba ganha um ponto vermelho enquanto houver pendência. O som começa **desligado**: o navegador só toca depois de um clique, então o sino liga. Notificação do sistema fica de fora, porque exige HTTPS.
  - **Quadro dos vídeos:** cada vídeo, agrupado por dia, com a etapa (`rascunho → revisado/ajustar → aprovado → pronto → postado`) e o próximo passo. A etapa é lida da linha `status:` do `roteiro.md`.
  - **Pacote para postar:** ao abrir um vídeo, aparece o `video.mp4` (para assistir e baixar no celular), a legenda e as hashtags de cada rede com botão **copiar** (funciona também no celular pelo Wi-Fi, sem HTTPS), o checklist e, recolhidos, o roteiro e a revisão.
  - **Mural:** os últimos 40 eventos de `estado/eventos.jsonl`, com o nome de quem fez (abre a ficha) e o link para o vídeo citado. O botão mostra quantos são novos, e o último evento aparece no topo, ao lado da hora (só em tela larga).
  - **Ficha:** clicar no boneco ou no balão mostra o cargo, a sala, o estado, a tarefa, desde quando e os últimos eventos dele.
- **Como os dados chegam:** o servidor passa a **ler** `crescimento/videos/<id>/` e `crescimento/pautas/` (nunca grava) e serve os arquivos de cada vídeo em `/api/video/<id>/<arquivo>`, com o vídeo em pedaços (Range) para o celular tocar. Os formatos de `equipe.json`, `estado/agentes/<id>.json` e `eventos.jsonl` e o `ferramentas/escritorio.mjs` não mudaram.
- **No PC** a barra de botões fica no alto à direita e o painel abre na lateral, abaixo dela. **No celular em pé** a barra fica embaixo e o painel sobe de baixo.
- **Fica para a v3:** ao dar zoom, mudar um pouco a perspectiva, como nos jogos de RPG, para deixar de ser 100% 2D. O dono acha que é difícil e deixou para depois.

### Escritório visual v3 (decidido em 04/12/2026, sessão do escritório)

- **Pacote para postar mais enxuto (pedido do dono):** o painel do vídeo deixa de mostrar o **checklist na hora de postar** e a **legenda alternativa**. O dono nunca usava nenhum dos dois. Agora **Copiar legenda + hashtags** copia só a legenda principal e as hashtags dela, prontas para colar de uma vez. Antes, a alternativa entrava junto na cópia.
- **A Samanta também parou de escrever as duas partes:** se o dono não lê, ela não gasta cota escrevendo. O `post.md` agora tem uma legenda por rede e nada de checklist no fim. O lembrete do rótulo de IA, que é obrigatório (regra de ouro 4) e que a Renata confere, passou a ser um item `- Rótulo:` na lista de cada rede, que aparece na página logo abaixo do botão de copiar. Nos cortes, a voz é real e esse item não entra.
- Os `post.md` antigos ainda trazem as duas partes. Por isso a página continua escondendo o que vem depois de `**Legenda alternativa:**` (até os itens) e qualquer seção com "checklist" no título.
- A perspectiva de RPG no zoom continua para depois.

### Sala de cortes (decidido em 01/12/2026)

- **Por quê:** o dono acha que cortes dão mais view e engajamento e gastam menos tokens que os vídeos de IA. Os sites de cortes prontos não serviram (quso.ai sem plano grátis, Flowjin trava no login, OpusClip grátis com marca d'água). Por isso o cortador é local e de custo zero: yt-dlp + faster-whisper + opencv + ffmpeg + o estúdio.
- **Regra nova (exceção à regra dos virais da seção 7):** pode cortar vídeo de outra pessoa **só** de podcast com **autorização registrada** em `cortes/fontes.md`: regra pública de cortes do próprio podcast (link e data) ou autorização por escrito (print em `cortes/autorizacoes/`). Sem registro, não corta. Todo corte tem edição nova (trecho, gancho, legenda, enquadramento), crédito e link do episódio completo na legenda do post (sem crédito escrito na tela, pedido do dono em 01/12/2026).
- **Risco aceito e conhecido:** uma conta revogada por direitos autorais pode tirar o TikTok Shop de todas as contas do mesmo CPF. A regra de "só autorizado" não tem exceção.
- **Mesma conta:** os cortes saem na conta do crescimento. Primeiro, um **teste de 3 dias** intercalando cortes e vídeos de IA; a tabela fica em `conhecimento/aprendizados.md` e a decisão final é do dono.
- **Equipe:** Fernanda (fontes, só quando entra podcast novo) e Tiago (trechos e ganchos) são novos e ficam na **sala de cortes**. Edu (vídeo), Samanta (post), Renata (revisão) e Gerson (turno `/turno-cortes`) são compartilhados: nos turnos de cortes leem só `conhecimento/cortes.md`, para não pesar nos turnos de crescimento. Todos no Opus, com esforço por função (Tiago alto; os outros médio ou baixo).
- **Fontes liberadas pelo dono (01/12/2026): Flow Podcast e Podpah, sem prova escrita.** A Fernanda não achou regra oficial atual de cortes de terceiros no Flow (ele tem canal próprio de cortes, o @cortesdoflow). O dono decidiu liberar os dois mesmo assim, porque conhece quem corta esses podcasts há tempos, e **assume o risco** de denúncia por direitos autorais. Crédito, link do episódio e gancho honesto continuam obrigatórios. O rascunho do pedido de autorização fica em `cortes/fontes.md`, caso ele queira a prova escrita depois. Se um dos dois pedir para parar, paramos na hora.
- Cada corte escolhido vira uma pasta em `crescimento/videos/<data>-corte-<slug>/` (`formato: Corte`), para aparecer no painel Vídeos ao lado dos vídeos de IA. O material do episódio fica em `cortes/`, fora do Git.

### Séries do Miolo (decidido em 09 e 10/12/2026)

- **Por quê:** os vídeos tinham views e quase nenhum seguidor. A pesquisa (`pesquisa/seguidores.md`) mostrou que a pessoa segue quando consegue prever o próximo vídeo: vídeo avulso de tema aleatório não cria esse motivo. As duas regras de 30/11 ("sem série numerada" e "sem mascote") caíram.
- **Séries:** "Quiz do Miolo #N" e "O Miolo Explica #N" (motion 2D, qualquer tema) e "Como Funciona #N" (o 3D de sempre, raro, sem mascote). **Os cortes não mudam.** O tema muda; a moldura (selo, número, mascote, voz, visual) não. Manual: `conhecimento/series.md`.
- **Mascote Miolo:** um cerebrozinho 2D rosa, escolhido entre 4 conceitos (`rascunhos/series/`). Ele **narra** os vídeos, com a boca mexendo com a fala, sempre na voz Gemini Sadachbia (escolhida entre 6 testes).
- **Molde no estúdio** (proposta aprovada e construída em 10/12): selo e placar fixos, cor de cada série, Miolo no canto de baixo, legenda ao lado dele, cronômetro em círculo ao lado dele, "ding" de abertura e capa automática com o número gigante. Mudou em relação à proposta: a legenda e o cronômetro foram para o lado do Miolo para a pergunta ficar inteira no meio da tela.
- **Promessa:** um único pedido para seguir, no meio do vídeo, ligado ao próximo episódio. O episódio seguinte tem que cumprir. O Gerson guarda número e promessas em `crescimento/series.json` (fora do Git) com `ferramentas/series.mjs`.
- **Volume:** 7 vídeos por dia. O `/turno-series` (o antigo `/turno-crescimento`, renomeado em 10/12) faz sempre pares: 1 quiz + 1 curiosidade no mínimo, padrão de 2 + 2. O `/turno-cortes` faz 3. O dono ajusta depois de ver o consumo.
- **Equipe:** sem funcionário novo e sem sala nova. A Carla passa a escolher os **temas** dos episódios (o formato é fixo). A sala de crescimento virou **sala das séries**.
- **Perfil guarda-chuva:** Miolo na foto, bio com cortes + quiz + curiosidades, **@ sem mudar** (a conta vai para o TikTok Shop). No Shop, o Miolo talvez siga como apresentador, conforme o tipo de vídeo (o dono quer vídeos de produto mais realistas também): decidir depois dos 1.000 seguidores.
- **Sem plano de testes fixo e métricas só quando o dono pedir.**

### Sala das novelas (decidido em 24/12/2026)

- **Por quê:** a conta nova existe só para isso: chegar aos **1.000 seguidores** e abrir o TikTok Shop o quanto antes, com novelinhas em 3D. O episódio 1 foi aprovado e é o padrão de estilo.
- **Conta:** outra conta no TikTok, só de novelas, com nome que serve para várias. Sem Instagram. Nome e @ ficam em `privado/`.
- **Equipe:** dois funcionários novos, na sala das novelas: **Roni**, roteirista de novela (o que acontece), e **Pedro**, animador 3D (como aparece na tela). Gerson, Renata e Samanta são compartilhados e leem só o manual da novela. **A Samanta não sabe o final**, para não soltar spoiler. Roberto e Edu não entram.
- **Turno:** `/turno-novela`. O dono aprova duas vezes: **roteiro** e **vídeo final**. Vozes e render rodam em segundo plano, sem cota. Quando dois episódios fecham a mesma história, os roteiros saem juntos; a animação é um por vez.
- **Memória:** `ferramentas/novela.mjs`, com os dados em `novelas/` (fora do Git). Guarda etapa de cada episódio, resumo, o que cada personagem sabe, pistas, promessas e o que já existe no estúdio. Qualquer sessão nova continua a partir dela. Serve para outras novelas depois.
- **Persuasão:** lista de 8 itens conferida em todo episódio (`conhecimento/novelas.md`). Limite: nunca prometer o que o próximo não entrega.
- **Sigilo:** o final, a pesquisa de roteiro e o estúdio 3D da novela ficam fora do Git.
- **Disco:** tudo no HD (`D:`), nada no SSD. `novela.mjs rodar` põe temporários e modelos em `novelas/.cache/`.
- **Rótulo de IA:** ligado nas novelas.
- **Sala:** um set de filmagem na fileira de cima, com o cenário da lanchonete, o elenco no balcão, a câmera no trilho e o mural de pistas. Mostra o episódio da vez, as etapas e o valor do caixa; clicar no set abre o painel da novela. A copa ficou mais larga, porque a equipe cresceu.
- **Painéis:** Vídeos passou a mostrar todos os vídeos desta semana para a frente (antes, só os 30 mais novos, e um estoque grande escondia os dias mais próximos). Falta você põe o dia mais próximo primeiro.

## 9. Pontos em aberto

- **Risco aceito:** como os vídeos de crescimento são de qualquer tema, o TikTok pode demorar para mostrar os primeiros vídeos de produto ao público certo. Acompanhar nas métricas quando a conta mudar para produtos.
- **Shopee:** a aprovação de afiliado pede perfil público com posts dos últimos 3 meses. As contas precisam ter alguns vídeos antes do pedido.
- **Shopee Vídeo paga pouco** (3%, ou 1,5% segundo terceiros) perto do link de afiliado (de 7% a 11% em esporte e lazer). O caminho Instagram → página → link deve render mais por venda.
- **Afiliado Shopee dentro do Instagram** (marcar produto no Reels, desde jul/2026): pode ser melhor que o link na bio. Confirmar no app.
- **Voz de IA no Instagram:** a Meta pede rótulo para áudio realista. Confirmar se a narração precisa do aviso.
- A lista completa do que só dá para confirmar com conta criada está no fim da pesquisa.
- **Cérebro da empresa (analisar, não fazer):** depois da **primeira semana de postagem**, analisar se vale reorganizar o conhecimento em `.md` para gastar menos cota e tempo, e só então **decidir** se muda algo.
  - O que olhar: o que os agentes releem a cada turno, quais arquivos cresceram demais, o que nunca é usado, o tamanho do `CLAUDE.md` (carregado em toda sessão e em todo agente) e quanto a Carla repete pesquisa.
  - Ideias possíveis, se a análise mostrar que vale: índice `conhecimento/00-indice.md` (o que cada nota tem e quem lê), cada agente declarando quais notas lê, notas pequenas com assunto único, consolidação semanal pelo Gerson e links no estilo Obsidian.
  - O cérebro da empresa fica em `D:\Escritório`, **separado** do segundo cérebro pessoal do dono.
