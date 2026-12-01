# Onde achar mais modelos, texturas e céus grátis

É uma biblioteca para consultar **na hora**: nada daqui foi baixado ainda. Quando um vídeo pedir algo que os pacotes de `modelos3d/` não têm, ou que neles fica feio, o Edu procura aqui, baixa **só o que vai usar** e registra a licença.

## Regras

- **Licença:**
  - **CC0** (domínio público): use à vontade.
  - **CC-BY**: só se valer muito a pena. Anote o crédito ("modelo: Fulano, CC-BY") no `post.md` do vídeo, para a Samanta pôr na legenda.
  - Qualquer outra (CC-BY-NC, "uso pessoal", "editorial", pago): **não use**.
- **Sem login:** os agentes nunca fazem login nem criam conta. Se o site exigir conta (Sketchfab, por exemplo), peça ao gerente; o dono baixa e põe o arquivo na pasta.
- **Formato:** prefira `.glb`. `.gltf` com texturas também serve. Fuja de `.blend`, `.fbx` e `.obj` quando houver `.glb`.
- **Onde guardar:** `modelos3d/extra/<nome>.glb`, de preferência um `.glb` com as texturas dentro. Registre fonte, autor, licença e link numa linha de `modelos3d/extra/LICENCAS.md`. A pasta fica fora do Git. Use no palco com `"modelo": "extra/<nome>"` (ver "Modelo avulso" no `LEIA-ME.md`).
- **Estilo:** o vídeo inteiro precisa combinar. Um objeto realista no meio de um cenário de brinquedo destoa, a não ser que seja um close só dele.

## Modelos 3D

| Fonte | O que tem | Licença | Como baixar |
|---|---|---|---|
| **Kenney** (kenney.nl) | +100 pacotes no estilo dos nossos: cidade, interior, fazenda, espaço, trem, barco, castelo... | CC0 | `scripts/baixar_modelos.py` (acrescente uma linha em `PACOTES`) |
| **Quaternius** (quaternius.com) | pacotes estilizados com um pouco mais de detalhe: cidade, casas, carros, fazenda, animais animados, personagens animados, comida, móveis | CC0 | botão de download → pasta do Google Drive (público, sem login; `pip install gdown` baixa pela linha de comando) |
| **Poly Pizza** (poly.pizza) | milhares de modelos soltos, muitos da Quaternius e do Google Poly | **filtre CC0**; há muito CC-BY | página do modelo → Download → GLB |
| **KayKit** (kaylousberg.itch.io) | pacotes de brinquedo bem acabados: cidade, restaurante, masmorra, personagens | CC0 | itch.io, "Download Now" → "No thanks, just take me to the downloads" |
| **Poly Haven** (polyhaven.com/models) | +500 objetos **realistas** escaneados: ferramentas, móveis, plantas, comida, objetos de casa | CC0 | API sem login: `https://api.polyhaven.com/files/<id>` → `gltf` |
| **Smithsonian 3D** (3d.si.edu) | peças de museu escaneadas: fósseis, foguetes, arte | algumas CC0 (veja em cada uma) | página do objeto → Download |
| **Sketchfab** (sketchfab.com) | o maior acervo, de tudo | filtre "Downloadable" + CC0 ou CC-BY | **exige login**: o dono baixa |

## Texturas (chão, parede, metal, madeira...)

| Fonte | O que tem | Licença |
|---|---|---|
| **ambientCG** (ambientcg.com) | +2.000 texturas PBR: grama, terra, asfalto, calçada, telha, concreto, metal | CC0, download direto sem login |
| **Poly Haven** (polyhaven.com/textures) | texturas PBR escaneadas, muito boas para chão e paredes | CC0, mesma API dos modelos |

## Céus 360° (HDRI)

| Fonte | Licença |
|---|---|
| **Poly Haven** (polyhaven.com/hdris): pôr do sol, nublado, noite, estúdio, interior. Os que já usamos estão em `modelos3d/hdri/` | CC0 |

Para mudar o céu de uma luz, troque em `HDRIS` no `scripts/baixar_modelos.py` e em `HDRI_DA_LUZ` no `render.mjs`. Prefira as versões `_puresky`, que não têm chão. O palco corta o sol da foto e acerta o brilho sozinho.
