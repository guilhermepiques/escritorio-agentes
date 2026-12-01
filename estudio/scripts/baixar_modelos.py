"""Baixa os pacotes de modelos 3D grátis (CC0, da Kenney) e prepara a pasta modelos3d/.

    npm run modelos                 → baixa e prepara os pacotes que faltam
    npm run modelos -- --refazer    → prepara tudo de novo (usa os zips já baixados)

Para cada pacote, cria modelos3d/<pacote>/ com:
  *.glb          os modelos (o palco 3D usa "modelo": "<pacote>/<nome>")
  Textures/      a textura de cores do pacote, quando há
  LICENCA.txt    a licença original (CC0)
  catalogo.jpg   folha com a imagem e o nome de cada modelo, para escolher
  LISTA.md       nome e tamanho em metros (largura x altura x profundidade) de cada modelo
e grava modelos3d/pacotes.json (escala de cada pacote, lida pelo render.mjs).

Só usa a biblioteca padrão do Python e o Pillow (para o catálogo).
"""

import io
import json
import math
import os
import re
import shutil
import struct
import sys
import time
import urllib.request
import zipfile
from http.cookiejar import CookieJar

ESTUDIO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DESTINO = os.path.join(ESTUDIO, "modelos3d")
ZIPS = os.path.join(ESTUDIO, ".trabalho", "zips")

# chave (usada no video.json) → pacote da Kenney, escala para metros, descrição
# A escala deixa cada pacote em metros de verdade (carro ~4,4 m, casa ~9 m, porta ~2,1 m).
PACOTES = {
    "bairro": ("city-kit-suburban", 7, "casas de bairro, cercas, caminhos, árvores"),
    "comercio": ("city-kit-commercial", 7, "prédios, lojas, arranha-céus, toldos"),
    "ruas": ("city-kit-roads", 7, "ruas, cruzamentos, pontes, postes, placas, semáforos"),
    "carros": ("car-kit", 1.7, "carros, caminhões, ambulância, polícia, táxi, cones, peças"),
    "moveis": ("furniture-kit", 2.1, "móveis de casa: sala, quarto, cozinha, banheiro, eletrônicos"),
    "natureza": ("nature-kit", 3, "árvores, pedras, plantas, flores, cogumelos, terreno"),
    "comida": ("food-kit", 0.4, "comidas e utensílios de cozinha"),
    "personagens": ("mini-characters", 2.3, "personagens pequenos, com animações"),
    "objetos": ("survival-kit", 3, "barracas, ferramentas, caixas, fogueira, barris"),
}

AGENTE = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"

# fotos de céu 360° (HDRI) do Poly Haven, CC0: iluminam o palco e dão reflexo de verdade
# luz do palco3d → nome no polyhaven.com
HDRIS = {
    "poeira": "spruit_sunrise",
    "por-do-sol": "kloppenheim_06_puresky",
    "nublado": "kloofendal_48d_partly_cloudy_puresky",
    "noite": "moonless_golf",
    "estudio": "studio_small_09",
}


def baixar_hdris(refazer):
    pasta = os.path.join(DESTINO, "hdri")
    os.makedirs(pasta, exist_ok=True)
    for nome, ident in HDRIS.items():
        arquivo = os.path.join(pasta, f"{nome}.hdr")
        if os.path.exists(arquivo) and not refazer:
            continue
        req = urllib.request.Request(f"https://api.polyhaven.com/files/{ident}", headers={"User-Agent": AGENTE})
        url = json.loads(urllib.request.urlopen(req, timeout=60).read())["hdri"]["1k"]["hdr"]["url"]
        req = urllib.request.Request(url, headers={"User-Agent": AGENTE})
        with urllib.request.urlopen(req, timeout=600) as r, open(arquivo + ".parcial", "wb") as f:
            shutil.copyfileobj(r, f)
        os.replace(arquivo + ".parcial", arquivo)
        print(f"  hdri {nome}: {ident} (Poly Haven, CC0)")
    with open(os.path.join(pasta, "LICENCA.txt"), "w", encoding="utf-8") as f:
        f.write("HDRIs do Poly Haven (polyhaven.com), licença CC0 1.0 (domínio público).\n")
        for nome, ident in HDRIS.items():
            f.write(f"{nome}.hdr = https://polyhaven.com/a/{ident}\n")


def baixar_kenney(slug, arquivo):
    """Baixa um pacote pelo próprio botão do site ("Continue without donating")."""
    jar = CookieJar()
    abrir = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
    abrir.addheaders = [("User-Agent", AGENTE)]
    pagina = f"https://kenney.nl/assets/{slug}"
    abrir.open(pagina, timeout=60).read()
    ident = f"assets/{slug}".encode().hex()
    req = urllib.request.Request(f"https://kenney.nl/download-link/{ident}", headers={"Referer": pagina})
    url = json.loads(abrir.open(req, timeout=60).read())["url"]
    tmp = arquivo + ".parcial"
    with abrir.open(url, timeout=600) as r, open(tmp, "wb") as f:
        shutil.copyfileobj(r, f)
    os.replace(tmp, arquivo)


# ---------- tamanho real de um .glb (com as transformações dos nós) ----------

def ler_glb(caminho):
    b = open(caminho, "rb").read()
    n = struct.unpack("<I", b[12:16])[0]
    return json.loads(b[20 : 20 + n])


def matriz(no):
    if "matrix" in no:
        m = no["matrix"]
        return [[m[c * 4 + r] for c in range(4)] for r in range(4)]
    tx, ty, tz = no.get("translation", [0, 0, 0])
    qx, qy, qz, qw = no.get("rotation", [0, 0, 0, 1])
    sx, sy, sz = no.get("scale", [1, 1, 1])
    r = [
        [1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy - qz * qw), 2 * (qx * qz + qy * qw)],
        [2 * (qx * qy + qz * qw), 1 - 2 * (qx * qx + qz * qz), 2 * (qy * qz - qx * qw)],
        [2 * (qx * qz - qy * qw), 2 * (qy * qz + qx * qw), 1 - 2 * (qx * qx + qy * qy)],
    ]
    return [
        [r[0][0] * sx, r[0][1] * sy, r[0][2] * sz, tx],
        [r[1][0] * sx, r[1][1] * sy, r[1][2] * sz, ty],
        [r[2][0] * sx, r[2][1] * sy, r[2][2] * sz, tz],
        [0, 0, 0, 1],
    ]


def mult(a, b):
    return [[sum(a[i][k] * b[k][j] for k in range(4)) for j in range(4)] for i in range(4)]


def tamanho(caminho):
    j = ler_glb(caminho)
    mn, mx = [math.inf] * 3, [-math.inf] * 3

    def visitar(i, pai):
        no = j["nodes"][i]
        m = mult(pai, matriz(no))
        if "mesh" in no:
            for pr in j["meshes"][no["mesh"]]["primitives"]:
                a = j["accessors"][pr["attributes"]["POSITION"]]
                for x in (a["min"][0], a["max"][0]):
                    for y in (a["min"][1], a["max"][1]):
                        for z in (a["min"][2], a["max"][2]):
                            p = [m[r][0] * x + m[r][1] * y + m[r][2] * z + m[r][3] for r in range(3)]
                            for k in range(3):
                                mn[k] = min(mn[k], p[k])
                                mx[k] = max(mx[k], p[k])
        for f in no.get("children", []):
            visitar(f, m)

    ident = [[1 if r == c else 0 for c in range(4)] for r in range(4)]
    cena = j["scenes"][j.get("scene", 0)]
    for i in cena["nodes"]:
        visitar(i, ident)
    if mn[0] == math.inf:
        return [0, 0, 0], []
    anims = [a.get("name", "") for a in j.get("animations", [])]
    return [mx[k] - mn[k] for k in range(3)], anims


# ---------- catálogo (folha de imagens) ----------

def achar_imagem(raiz, nome):
    """Imagem de prévia do modelo dentro do zip extraído (cada pacote guarda num lugar)."""
    alvo = nome.lower()
    melhor = None
    for pasta, _, arquivos in os.walk(raiz):
        for a in arquivos:
            base, ext = os.path.splitext(a)
            if ext.lower() != ".png":
                continue
            b = base.lower()
            if b == alvo:
                return os.path.join(pasta, a)
            if melhor is None and re.fullmatch(re.escape(alvo) + r"[_ -]?(ne|nw|se|sw|iso.*|side)?", b):
                melhor = os.path.join(pasta, a)
    return melhor


def fazer_catalogo(raiz, nomes, saida):
    from PIL import Image, ImageDraw, ImageFont

    lado, col = 200, 8
    linhas = math.ceil(len(nomes) / col)
    folha = Image.new("RGB", (col * lado, linhas * (lado + 22)), (235, 238, 242))
    d = ImageDraw.Draw(folha)
    try:
        fonte = ImageFont.truetype("arial.ttf", 14)
    except OSError:
        fonte = ImageFont.load_default()
    for i, nome in enumerate(nomes):
        x, y = (i % col) * lado, (i // col) * (lado + 22)
        img = achar_imagem(raiz, nome)
        if img:
            im = Image.open(img).convert("RGBA")
            caixa = im.getchannel("A").getbbox()
            if caixa:
                im = im.crop(caixa)
            f = min((lado - 16) / im.width, (lado - 16) / im.height)
            im = im.resize((max(1, round(im.width * f)), max(1, round(im.height * f))), Image.LANCZOS)
            fundo = Image.new("RGBA", im.size, (235, 238, 242, 255))
            fundo.alpha_composite(im)
            folha.paste(fundo.convert("RGB"), (x + (lado - im.width) // 2, y + (lado - im.height) // 2))
            d.rectangle([x, y, x + lado - 1, y + lado + 21], outline=(210, 214, 220))
        else:
            d.text((x + 10, y + lado // 2), "(sem imagem)", fill="gray", font=fonte)
        d.text((x + 4, y + lado + 2), nome[:26], fill="black", font=fonte)
    folha.save(saida, quality=82)


# ---------- paleta terracota (telhado de barro, como nas referências) ----------

def paleta_terracota(origem, destino):
    """Troca os verdes e azuis fortes da paleta por terracota, mantendo o claro e o escuro de cada cor."""
    import colorsys

    from PIL import Image

    im = Image.open(origem).convert("RGBA")
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            if s > 0.25 and 0.2 < h < 0.5:  # verdes (telhados, toldos)
                nr, ng, nb = colorsys.hls_to_rgb(0.035, l * 0.92, min(1, s * 0.72))
                px[x, y] = (round(nr * 255), round(ng * 255), round(nb * 255), a)
    im.save(destino)


# ---------- preparar um pacote ----------

def preparar(chave, slug, escala, refazer):
    pasta = os.path.join(DESTINO, chave)
    if os.path.isdir(pasta) and not refazer:
        print(f"  {chave}: já está pronto")
        return True
    os.makedirs(ZIPS, exist_ok=True)
    arquivo = os.path.join(ZIPS, f"{slug}.zip")
    if not os.path.exists(arquivo):
        print(f"  {chave}: baixando {slug} da Kenney...")
        try:
            baixar_kenney(slug, arquivo)
        except Exception as e:  # noqa: BLE001
            print(f"  {chave}: falhou ao baixar ({e}). Pulei.")
            return False
    extraido = os.path.join(ZIPS, slug)
    shutil.rmtree(extraido, ignore_errors=True)
    with zipfile.ZipFile(arquivo) as z:
        z.extractall(extraido)

    # pasta com os .glb (cada pacote chama de um jeito: "GLB format", "GLTF format"...)
    candidatas = {}
    for p, _, arqs in os.walk(extraido):
        n = sum(1 for a in arqs if a.lower().endswith(".glb"))
        if n:
            candidatas[p] = n
    if not candidatas:
        print(f"  {chave}: o pacote não tem .glb. Pulei.")
        return False
    origem = max(candidatas, key=candidatas.get)

    shutil.rmtree(pasta, ignore_errors=True)
    os.makedirs(pasta)
    nomes = []
    for a in sorted(os.listdir(origem)):
        if a.lower().endswith(".glb"):
            shutil.copy2(os.path.join(origem, a), os.path.join(pasta, a))
            nomes.append(a[:-4])
    if os.path.isdir(os.path.join(origem, "Textures")):
        shutil.copytree(os.path.join(origem, "Textures"), os.path.join(pasta, "Textures"))
        # outras paletas do pacote (variation-a.png...): "variacao": "a" no palco3d
        for p, _, arqs in os.walk(extraido):
            for a in arqs:
                m = re.fullmatch(r"variation-([a-z])\.png", a.lower())
                if m:
                    shutil.copy2(os.path.join(p, a), os.path.join(pasta, "Textures", f"variation-{m.group(1)}.png"))
        mapa = os.path.join(pasta, "Textures", "colormap.png")
        if os.path.exists(mapa):
            paleta_terracota(mapa, os.path.join(pasta, "Textures", "variation-terracota.png"))
    lic =next((os.path.join(p, a) for p, _, arqs in os.walk(extraido) for a in arqs if a.lower() == "license.txt"), None)
    if lic:
        shutil.copy2(lic, os.path.join(pasta, "LICENCA.txt"))

    linhas = [
        f"# {chave} — {PACOTES[chave][2]}",
        "",
        f"Kenney, {slug} (CC0). Use no palco3d: `\"modelo\": \"{chave}/<nome>\"`. Imagens: `catalogo.jpg`.",
        "Tamanho já na escala do palco, em metros: largura (x) × altura (y) × profundidade (z).",
        "",
        "| Modelo | L × A × P (m) | Animações |",
        "|---|---|---|",
    ]
    anterior = None
    for n in nomes:
        (lx, ly, lz), anims = tamanho(os.path.join(pasta, f"{n}.glb"))
        texto = ", ".join(anims)
        if anims and anims == anterior:
            texto = "as mesmas de cima"
        anterior = anims or anterior
        linhas.append(f"| `{n}` | {lx * escala:.1f} × {ly * escala:.1f} × {lz * escala:.1f} | {texto} |")
    open(os.path.join(pasta, "LISTA.md"), "w", encoding="utf-8").write("\n".join(linhas) + "\n")
    try:
        fazer_catalogo(extraido, nomes, os.path.join(pasta, "catalogo.jpg"))
    except ImportError:
        print("  (sem o Pillow: pulei o catalogo.jpg — pip install pillow)")
    print(f"  {chave}: {len(nomes)} modelos")
    return True


def main():
    refazer = "--refazer" in sys.argv
    pedidos = [a for a in sys.argv[1:] if not a.startswith("--")]
    os.makedirs(DESTINO, exist_ok=True)
    for chave, (slug, escala, _) in PACOTES.items():
        if pedidos and chave not in pedidos:
            continue
        preparar(chave, slug, escala, refazer)
    if not pedidos or "hdri" in pedidos:
        baixar_hdris(refazer)
    prontos = {
        chave: {"escala": escala, "descricao": desc, "origem": f"Kenney — {slug}", "licenca": "CC0 1.0"}
        for chave, (slug, escala, desc) in PACOTES.items()
        if os.path.isdir(os.path.join(DESTINO, chave))
    }
    with open(os.path.join(DESTINO, "pacotes.json"), "w", encoding="utf-8") as f:
        json.dump(prontos, f, ensure_ascii=False, indent=2)
    print(f"Pronto: {len(prontos)} pacotes em modelos3d/")


if __name__ == "__main__":
    main()
