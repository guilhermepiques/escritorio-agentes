# Modelos 3D baixados (grátis, CC0)

São modelos prontos, feitos por artistas, para o palco 3D. Eles têm bem mais acabamento do que os modelos montados com formas simples em `src/palco3d/modelos.tsx`. **Prefira estes.** Monte um modelo à mão só quando nenhum pacote tiver o que o roteiro pede.

Os modelos não vão para o Git (são grandes). Para baixar ou refazer a pasta, rode **`npm run modelos`** dentro de `estudio/`. Os pacotes que já estão aqui são pulados.

## Como usar

No `palco3d`, use `"modelo": "<pacote>/<nome>"`:

```jsonc
{ "modelo": "bairro/building-type-h", "posicao": [-9, 0, -10], "rotacao": [0, 90, 0] }
{ "modelo": "carros/sedan", "posicao": [-12, 0, 1.5], "rotacao": [0, 90, 0],
  "movimentos": [{ "de": 0, "ate": 5, "posicao": [12, 0, 1.5], "suave": "linear" }] }
```

- **Para escolher o modelo**, abra o `catalogo.jpg` do pacote, que tem a imagem e o nome de cada um. O `LISTA.md` traz o tamanho de cada modelo em metros.
- **Tamanho:** tudo já vem em metros reais (um carro tem ~4,4 m, uma casa ~9 m, uma porta ~2,1 m). Cenas com estes modelos são maiores que as antigas, então afaste a câmera. Uma vista de drone de um quarteirão fica em `[30, 24, 34]` com `fov` 40. Use `"neblina": 70` para a névoa não apagar o fundo.
- **Chão:** todo modelo fica com a base em `y = 0`, centrado em x e z.
- **Ruas:** cada peça de `ruas/` tem 7 × 7 m. Para emendar, ponha uma a cada 7 m. `road-straight` corre no eixo x; para virar no eixo z, use `"rotacao": [0, 90, 0]`.
- **Funciona igual aos outros modelos:** `entraEm`, `entrada`, `movimentos`, `girar`, `repetir`, `opacidade`, `brilhoProprio`, `escala` (multiplica o tamanho em metros).
- **`variacao`** troca a paleta de cores do pacote. `"terracota"` (telhado de barro, como nas referências) existe em `bairro`, `comercio` e `ruas`. O `bairro` tem ainda `a` (telhado azul), `b` (tudo laranja) e `c` (cinza). O render mostra as opções de cada pacote.
- **`cor`** tinge o modelo inteiro (multiplica a cor original, por isso cores claras funcionam melhor). Não há `cores` por parte.
- **Animações (personagens e alguns objetos):** a coluna "Animações" do `LISTA.md` mostra o que cada modelo sabe fazer. Por exemplo, os personagens têm `idle`, `walk`, `sprint`, `jump`, `sit`, `emote-yes`, `emote-no`, `pick-up` e `die`, e o baú tem `open`.
  - `"acao": "walk"` repete a animação a cena toda.
  - `"acaoEm": "palavra:abre"` começa a animação nessa palavra. Antes dela, o modelo fica na primeira pose.
  - `"repetirAcao": false` roda a animação uma vez e para na última pose: baú que abre, personagem que pula ou senta.
  - Para andar de verdade, junte `"acao": "walk"` com `movimentos` que mudam a `posicao`, e vire o personagem (`rotacao`) para onde ele anda.
  - O render recusa uma ação que o modelo não tem e mostra as opções.

## Pacotes

| Pacote | O que tem | Origem |
|---|---|---|
| `bairro` | casas de bairro (algumas com placa solar), cercas, caminhos, árvores | Kenney City Kit Suburban |
| `comercio` | prédios, lojas, arranha-céus, toldos, guarda-sóis | Kenney City Kit Commercial |
| `ruas` | ruas, cruzamentos, rotatória, pontes, postes, placas, semáforos, obras | Kenney City Kit Roads |
| `carros` | sedã, SUV, táxi, polícia, ambulância, bombeiro, caminhões, kart, cones, peças soltas | Kenney Car Kit |
| `moveis` | sala, quarto, cozinha, banheiro, TV, computador, eletrodomésticos | Kenney Furniture Kit |
| `natureza` | árvores, pedras, plantas, flores, cogumelos, troncos, terreno | Kenney Nature Kit |
| `comida` | comidas, bebidas, utensílios | Kenney Food Kit |
| `personagens` | personagens pequenos, com animações | Kenney Mini Characters |
| `objetos` | barracas, ferramentas, caixas, barris, fogueira | Kenney Survival Kit |

A escala de cada pacote fica em `pacotes.json`. O `render.mjs` lê esse arquivo, e o script `scripts/baixar_modelos.py` o grava.

## Modelo avulso

Um modelo baixado na hora (ver `FONTES.md`) vai em `modelos3d/extra/<nome>.glb` e entra no palco como `"modelo": "extra/<nome>"`.
- Ele vem no tamanho original do arquivo: acerte com `escala` e confira no `npm run quadros`.
- A base vai para o chão e o centro para a origem, como nos outros.

## Pacote novo

1. Ache um pacote com licença **CC0** e arquivos `.glb`. Bons lugares: kenney.nl, quaternius.com e poly.pizza (lá, só os modelos marcados CC0).
2. Se for da Kenney, acrescente uma linha em `PACOTES` no `scripts/baixar_modelos.py` com a chave em português, o nome do pacote no site e a escala. Para achar a escala, meça um objeto conhecido no `LISTA.md` e ajuste até ele dar a medida real. Depois rode `npm run modelos -- <chave>`.
3. Registre a licença no `LICENCAS.md` e a linha na tabela acima.

## Iluminação (HDRI)

Cada luz do palco usa uma foto de céu 360° (`hdri/`, Poly Haven, CC0) que ilumina a cena com as cores de um céu de verdade e aparece nos reflexos.
- O céu que se vê no vídeo continua sendo o degradê.
- O palco corta o sol da foto e acerta o brilho sozinho.
- Objetos com `"brilho"` (0 a 1) refletem bastante, como vidro, metal, carro novo e placa solar. Os foscos recebem só a luz.
- No `palco3d`, `"hdri": "nublado"` troca a foto (`poeira`, `por-do-sol`, `nublado`, `noite`, `estudio`), `"hdri": false` desliga e `"ambiente"` muda a força (padrão 0.3).

## Licença

Todos os pacotes são CC0 1.0 (domínio público): podem ser usados em vídeo comercial, sem dar crédito. Cada pasta guarda o `LICENCA.txt` original. O crédito à Kenney (kenney.nl) é opcional, mas bem-vindo.
