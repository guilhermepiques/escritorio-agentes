# Licenças dos recursos de terceiros

Tudo o que o estúdio usa é gratuito e permite uso comercial.

| Recurso | Onde | Licença |
|---|---|---|
| Remotion e pacotes `@remotion/*` | `node_modules/` | Remotion License: grátis para pessoa física e empresa de até 3 pessoas (https://remotion.dev/license) |
| Fluent Emoji 3D, da Microsoft | `@lobehub/fluent-emoji-3d` | MIT, Copyright (c) Microsoft Corporation (https://github.com/microsoft/fluentui-emoji) |
| Noto Color Emoji, do Google | Google Fonts | Apache 2.0 / SIL OFL |
| Fontes do Google Fonts | Google Fonts | SIL Open Font License |
| Ícones Lucide | `lucide-react` | ISC |
| Sons do Kenney (Interface Sounds, UI Audio) | `public/sons/` (os nomes estão no `CATALOGO.md`) | CC0 1.0, domínio público (`public/sons/LICENCA-kenney.txt`) |
| Sons sintetizados | `public/sons/` (`scripts/gerar-sons.mjs`) | criados pelo estúdio |
| Vozes `edge-tts` | serviço da Microsoft | não oficial; vídeo com voz de IA leva o rótulo de IA ao postar |

Aviso MIT do Fluent Emoji:

> MIT License — Copyright (c) Microsoft Corporation. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.

## 3D

- `three` (three.js) — MIT — https://github.com/mrdoob/three.js
- `@react-three/fiber` — MIT — https://github.com/pmndrs/react-three-fiber
- `@remotion/three` — licença do Remotion (a mesma do resto do estúdio)
- Modelos feitos no próprio código (`src/palco3d/modelos.tsx`), com formas simples.
- Modelos baixados (`modelos3d/`, ver `modelos3d/LEIA-ME.md`): pacotes da **Kenney** (kenney.nl). City Kit Suburban, City Kit Commercial, City Kit Roads, Car Kit, Furniture Kit, Nature Kit, Food Kit, Mini Characters e Survival Kit. Licença **CC0 1.0** (domínio público, uso comercial liberado, crédito opcional). O `LICENCA.txt` original fica na pasta de cada pacote.
- Céus 360° (HDRI) do **Poly Haven** (polyhaven.com) em `modelos3d/hdri/`: spruit_sunrise, kloppenheim_06_puresky, kloofendal_48d_partly_cloudy_puresky, moonless_golf e studio_small_09. Licença **CC0 1.0**.
- Modelos avulsos baixados na hora (`modelos3d/extra/`): fonte e licença de cada um em `modelos3d/extra/LICENCAS.md`. Ver `modelos3d/FONTES.md`.

## Mapas e dados geográficos (07/12/2026)

- `src/dados/sao-paulo.json` (cenário `mapa-noite`): vias, rios, costa e parques da Grande São Paulo, do **OpenStreetMap** (Overpass API). Licença **ODbL**: o crédito "© colaboradores do OpenStreetMap" fica na tela (o cenário escreve sozinho) e na legenda do post. Como refazer: `scripts/mapa-osm/LEIA-ME.md`.
- `src/dados/terra.json` (peça `globo`) e `src/dados/brasil.json` (modelo `brasil-maquete`): **Natural Earth** (1:110m e 1:50m), domínio público.
