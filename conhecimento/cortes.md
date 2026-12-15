# Sala de cortes — regras

Vale para Fernanda, Tiago, Edu, Samanta e Renata **nos turnos de cortes** (`/turno-cortes`). Nos turnos de crescimento, ninguém precisa ler este arquivo. Base: `DECISOES.md` (seção 8, "Sala de cortes") e `pesquisa/regras-plataformas.md`.

## A ideia

Cortes curtos de podcasts **autorizados**, na mesma conta do crescimento, para ganhar seguidor com menos custo. Tudo no PC, de graça: yt-dlp + faster-whisper (modelo `large-v3-turbo` na placa de vídeo, com os nomes do episódio como vocabulário) + opencv (detector de rosto YuNet, que acha quem fala pela boca mexendo junto com a voz) + ffmpeg + o estúdio (`ferramentas/cortes/cortes.py` e `estudio/scripts/render-corte.mjs`).

## Regra número 1: só fonte autorizada

- Só entra corte de podcast listado em `cortes/fontes.md` com **autorização registrada**: regra pública de cortes (com link e data), autorização por escrito (print em `cortes/autorizacoes/`) ou **decisão do dono** de liberar a fonte assumindo o risco (registrada em `DECISOES.md`).
- Sem registro, ou com `PENDENTE`, **não corta**, mesmo que outros canais cortem aquele podcast. Só o dono libera uma fonte sem prova; agente nenhum faz isso por conta própria.
- **Por quê:** uma conta revogada por direitos autorais pode tirar o TikTok Shop de **todas** as contas do mesmo CPF (`pesquisa/regras-plataformas.md`, seção do TikTok Shop).
- Cada fonte tem as **próprias regras**, anotadas em `cortes/fontes.md` (exemplo: esperar o episódio terminar, título honesto, link do episódio completo). Elas valem como bloqueio.
- Os agentes **nunca** mandam mensagem, fazem login ou criam conta. Quem pede a autorização é o dono.

## O que todo corte precisa ter

1. **Edição nova:** trecho escolhido por nós, gancho nosso no topo, legenda de 1 palavra, enquadramento 9:16. Nunca o vídeo inteiro nem um trecho sem mudança.
2. **Crédito:** na legenda do post, com o **link do episódio completo**. Nada de crédito escrito na tela (pedido do dono, 01/12/2026).
3. **Gancho honesto:** o texto no topo promete só o que a fala do trecho entrega. Nada de tirar frase do contexto para parecer que a pessoa disse outra coisa.
4. **Sem marca d'água de outra rede.** O trecho vem do vídeo original, não de um corte de outro canal.
5. **Temas proibidos** são os mesmos de `conhecimento/crescimento.md`: saúde e remédios, política e eleição, tragédia recente, crime real com vítimas, religião em tom de polêmica, crianças, apostas, conteúdo adulto, armas e drogas. Corte em que a pessoa **ofende** alguém ou um grupo também não entra.
6. **Sem rótulo de IA:** a voz é real; legenda feita por IA não exige o aviso.

## Aproveitar o episódio

Baixar e transcrever custa tempo e o Tiago ler a transcrição custa token. Por isso **um episódio rende o máximo de cortes bons**: o Tiago traz todos os trechos bons, o dono escolhe 3 por turno e as sobras (`cortes.py sobras`) viram os próximos turnos, sem ninguém ler a transcrição de novo. Episódio novo só quando acabarem as sobras boas ou o dono pedir. **Nunca trecho fraco para fazer número.**

## Palavrão

Pode ter, como na fala normal, sem bip e sem bloqueio. Só evite trecho em que o palavrão é o assunto ou aparece a cada frase.

## O que faz um corte bom

- **Abre já na frase forte.** Nada de "então, como eu tava falando". Os 2 primeiros segundos decidem.
- **Uma ideia completa:** começo, virada e fim. O corte termina na risada, na resposta ou na frase de efeito, nunca no meio do raciocínio.
- **Duração:** de **30 a 55 s** (regra do dono de 08/12). Nunca mais de 60 s. Se a história não cabe, comece mais tarde, no meio da ação.
- **Tipos que funcionam:** história engraçada, opinião forte (sem tema proibido), revelação ("eu nunca contei isso"), resposta rápida e boa, discussão leve, conselho prático.
- **Gancho no topo:** até 8 palavras, em linguagem de TikTok, sem spoiler do final, com 1 a 3 palavras-chave entre `*asteriscos*` (saem em amarelo). Fica os 3 primeiros segundos, em letra grande com contorno, sem caixa.
- **Visual (padrão do dono, 01/12, revisto em 15/12):** quem fala grande na tela, mas sem colar no rosto: o vídeo fica em 85% da altura, mostrando mais o ambiente, com faixas finas do próprio vídeo desfocado em cima e embaixo (nunca o vídeo pequeno no meio); legenda de 3 palavras com a palavra falada em amarelo; pausas longas e "ééé" cortados; som sem fala (motor, risada, cena importante) fica inteiro, salvo se o Tiago pedir para encurtar; zoom dinâmico suave (pulo de 6% nos cortes de pausa, nunca nos 3 primeiros segundos, e aproximação nos picos de volume); capa pronta (`capa.jpg`) num momento entre as falas, de boca fechada ou sorriso e olhos abertos, nunca careta nem boca aberta no meio da palavra (o Edu confere nas opções de `quadros/capas.png`). O `montar` e o `render-corte` fazem tudo isso sozinhos.
- **Sinal do público:** ▲ na transcrição = trecho muito reassistido no YouTube. É um ótimo sinal, mas não basta sozinho: o trecho ainda precisa funcionar sem o resto do episódio.

## Onde fica cada coisa

```
cortes/                                    (fora do Git)
  fontes.md                                Fernanda: podcasts autorizados e as regras de cada um
  autorizacoes/                            prints das autorizações por escrito
  episodios/AAAA-MM-DD-<slug>/             um episódio
    info.json, audio.m4a, palavras.json    script (nenhum agente lê palavras.json)
    transcricao.txt                        script: o que o Tiago lê
    trechos.json                           Tiago: todos os trechos bons; os usados ficam marcados ("usado")
crescimento/videos/AAAA-MM-DD-corte-<slug>/  um corte escolhido (aparece no painel Vídeos)
  roteiro.md                               script "escolher" (formato: Corte; tem a fala do trecho)
  corte.json, fonte.mp4                    script "montar"
  quadros/quadros.png, video.mp4, capa.jpg Edu (render-corte)
  checagem.md                              script "checar" (antes da Renata)
  post.md                                  Samanta
  revisao.md                               Renata
```

### Status do corte (no `roteiro.md`)

`rascunho` (escolhido pelo dono) → `revisado` ou `ajustar` (Renata, já com o vídeo pronto) → `pronto` (dono aprovou, pelo gerente) → `postado` (dono, pelo gerente)

## Formato do `trechos.json` (Tiago)

```json
{
  "episodio": "cortes/episodios/2026-11-22-exemplo",
  "trechos": [
    { "n": 1, "inicio": "12:34.5", "fim": "13:41.0", "titulo": "Ele achou que era golpe",
      "gancho": "ELE ACHOU QUE *ERA GOLPE*", "porque": "história completa com virada no fim; ▲ forte",
      "sem_fala": 8 }
  ]
}
```

`inicio` e `fim` em `mm:ss.s` (ou `h:mm:ss.s`), tirados da transcrição. O script encosta nas palavras certas. `sem_fala` é opcional: só quando um som sem fala (motor, risada) é mais longo do que precisa, quantos segundos dele manter. Sem ele, o som fica inteiro.

## Por que este jeito gasta pouco

- Baixar, transcrever, achar rosto e cortar é script: **zero token**.
- Só o Tiago lê texto grande (a transcrição das janelas quentes, ~10 a 15 mil tokens). O resto lê só a fala do trecho (no `roteiro.md`) ou a folha de quadros.
- Episódio longo com mapa de "mais repetidos": só as janelas em volta dos picos são transcritas e lidas.
