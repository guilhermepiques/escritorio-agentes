# Mapa de cidade a partir do OpenStreetMap (cenário `mapa-noite`)

Como foi feito `src/dados/sao-paulo.json` (07/12/2026). Para outra cidade, troque as caixas
(sul, oeste, norte, leste) das consultas e o centro (`LAT0`, `LON0`) no `processar.py` e no
`src/cenarios/mapa-proj.ts`.

1. Baixe cada consulta do Overpass (grátis, sem login; use um User-Agent genérico e espere entre os pedidos):
   `curl -A "estudio-mapa/1.0" --data-urlencode data@qa.txt https://overpass-api.de/api/interpreter -o qa.json`
   (`qa` autoestradas, `qb` vias expressas, `qc` avenidas do miolo, `qd` rios e costa, `qe` parques).
2. `python processar.py ../../src/dados/<cidade>.json` (na pasta com os `.json` baixados): projeta em km
   a partir do centro, simplifica as linhas e separa em `grande`, `via`, `menor`, `rio`, `costa`, `parque`.
3. Registre o arquivo em `MAPAS`, no topo de `src/cenarios/mapa-noite.tsx`.

`terra.py` gera `src/dados/terra.json` (continentes do Natural Earth 1:110m, domínio público) para a peça `globo`.

Licença: dados © colaboradores do OpenStreetMap, ODbL. O cenário escreve o crédito na tela; o post também cita.
