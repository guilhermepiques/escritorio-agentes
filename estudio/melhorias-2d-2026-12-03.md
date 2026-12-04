# O que o estúdio 2D precisa melhorar (turno GTA 6, 03/12/2026)

Lista do Edu depois de fabricar os 5 vídeos em 2D com o estúdio do jeito que está (sem mexer no código, regra do dono). Ordem: do que mais faltou para o que menos faltou.

> **Feito em 03/12/2026 (sessão do estúdio), itens 1 a 15 e 17:** câmera 2D (`camera2d`), legenda por cena (`"legenda": false`), 5 cenários ilustrados (`estrada`, `orla`, `piscina`, `papel`, `palco`), peças `mapa`, `torres`, `neon`, `balao`, `placa`, `velocimetro` e `placar-faixas`, cronômetro `velocimetro`, e os ajustes em `pergunta`, `comparacao`, `lista`, `anotacao`, `placar` e `numero`. Tudo no `CATALOGO.md`; exemplo em `exemplos/teste-2d.json`. O item 12 (emoji grande) não era um limite de tamanho: o emoji 3D tem 256 px na origem e borra acima de ~450 px (anotado no CATALOGO). O item 16 (ritmo) é do roteiro, não do estúdio.

## 1. Faltou de verdade (os 5 roteiros pediram)

1. **Câmera 2D.** Não existe. O fundo 2D é um padrão que se mexe sozinho (emojis subindo, degradê, raios) e as peças ficam paradas no centro. Falta uma cena maior que a tela com zoom, pan, recuo, giro e corte seco por palavra (`"camera2d"` com pontos-chave, como a `camera` do palco 3D). Só dá a sensação de movimento com as transições entre cenas (`empurrar`, `soco`, `deslizar`, `cortina-diagonal`, `dissolver`).
2. **Legenda desligada por cena.** A legenda é a mesma no vídeo inteiro. Os roteiros pediam a legenda desligada nas cenas de pergunta, no relógio e no final, para não repetir o texto grande. Ficou ligada em todas. Bastaria `"legenda": false` na cena (uns 3 linhas no `Cena.tsx` e no `render.mjs`).
3. **Cenário ilustrado de tela cheia (peça de fundo desenhada).** Estrada costeira ao pôr do sol com o conversível, pátio do motel com piscina, calçadão art déco, orla à noite e o mapa de papel. Nenhum existe. Usei fundo `emojis` (🌴, ✨, 💬, 🪙, 🧭, 🌊, 🌾, 📦) e `degrade`/`raios`. O resultado parece "slide com emoji", que é o erro (4) da lista do dono. Precisa de cenários em camadas (SVG) com parallax.
4. **Mapa desenhado à mão (Flórida).** Não existe. Ficou o emoji 3D 🗺️ (mapa-múndi genérico) com `anotacao` e `alvo` por cima. O mergulho que vira ilustração da região virou um emoji por região (🏙️, 🏝️, 🐊).
5. **Pilhas/torres de dinheiro que crescem com régua.** Não existe. Ficou emoji 💰/💵/🪙 de tamanhos diferentes + `numero` contando. Sem a comparação visual de alturas, que era a alma do vídeo de escala.

## 2. Peças que existem, mas não deram conta

6. **`pergunta` sem "pele".** Não dá para virar placa de rodovia (postes, borda, chegar do horizonte). As alternativas têm tamanho fixo (62 px) e o `destaque` sai sempre na cor `destaque` (o "NÃO" ficou amarelo, o roteiro pedia vermelho).
7. **`cronometro` sem forma de velocímetro.** Ficou o `circulo`.
8. **`comparacao` usada como letreiro/botões.** No real ou inventado, o "letreiro de neon que acende" virou a `comparacao` REAL × INVENTADO com a barra enchendo 100% na resposta. Não pisca, não tem tubo de neon, não ilumina a cena. Ela também é alta (~530 px): com cartão + relógio + placar, a pilha passou da área e encostou na legenda; tive de tirar o placar da pilha.
9. **`lista` alta demais e sem riscar item.** Não dá para riscar um item ("2025" riscado) nem trocar o emoji de um item numa palavra (✓ ou ? no momento da fala). No real ou inventado, as 3 datas viraram uma linha de texto com ✗ e ✓.
10. **Peças com `entrada: "continua"` aparecem já no valor final.** Um `numero` numa cena `continua` mostra o valor final desde o começo, a não ser que tenha `entraEm`. Vale documentar no CATALOGO ou mudar o padrão.
11. **`anotacao` com `riscarEm`.** O traço que risca passa muito do tamanho da palavra ("Flórida"). E, perto da borda, o texto sai da tela sem aviso; tive de passar as anotações para o lado esquerdo.
12. **`emoji` não passa de ~480 px.** O `tamanho` 600 sai igual ao 480. Para um objeto principal "de tela cheia" não serve.
13. **`placar` com `crescerEm`** desce 300 px e deixa um buraco entre a chamada e o placar. Não usei.
14. **Sem placar de faixas (0 a 5)** para o fim do quiz. Ficou uma `lista` com 3 faixas (🏆 5 · zerou, 😎 3–4 · craque, ⏳ 0–2 · carregando).
15. **Balão de mensagem** (com 3 pontinhos "digitando", chegando voando e indo para a pilha da esquerda) não existe. Ficou `texto` com caixa e 💬 no começo.

## 3. Ritmo e duração

16. **Todos passaram de 45 s** (47 a 69 s), com a fala inteira e a pausa de 0,6 s, sem cortar nada. Os roteiros estimavam de 46 a 56 s. A voz do Gemini fala mais devagar do que a conta dos roteiros. Usei `cortarSilencio: true` nos vídeos do Gemini. Sugestão: o Roberto calcular cerca de 2,3 palavras por segundo e somar 3 s por cena de relógio.

## 4. Visual que ainda fica com cara de slide

17. A pilha de peças fica sempre centralizada. Sem câmera e sem cenário, quadro vazio em volta é o normal. Com a câmera 2D (item 1) e os cenários (item 3), isso se resolve junto.
