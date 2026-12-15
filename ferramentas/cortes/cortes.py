"""Cortador da sala de cortes. Custo zero: yt-dlp + faster-whisper + opencv + ffmpeg, tudo no PC.

  python ferramentas/cortes/cortes.py listar   <url-do-canal> [--n 12]
  python ferramentas/cortes/cortes.py preparar <url-do-episodio> [--modelo large-v3-turbo] [--tudo] [--refazer]
  python ferramentas/cortes/cortes.py escolher <pasta-do-episodio> 1,3,5 [--data AAAA-MM-DD] [--abertura 3]
  python ferramentas/cortes/cortes.py montar   <pasta-do-video> [--rebaixar] [--sem-ritmo]
  python ferramentas/cortes/cortes.py aplicar  <pasta-do-video> [<pasta> ...]
  python ferramentas/cortes/cortes.py checar   <pasta-do-video> [<pasta> ...]
  python ferramentas/cortes/cortes.py sobras

listar   episódios recentes de um canal (título, duração, views, link). Não baixa nada.
preparar baixa SÓ O ÁUDIO do episódio, lê o mapa de "mais repetidos" do YouTube e transcreve
         (só as janelas em volta dos picos, ou o episódio todo com --tudo / sem mapa).
         Saída em cortes/episodios/<data>-<slug>/: info.json, audio.*, palavras.json
         (tempo de cada palavra: nenhum agente lê) e transcricao.txt (compacta: é o que o Tiago lê).
escolher pega os trechos escolhidos pelo dono em trechos.json (do Tiago), ajusta início e fim
         às palavras e cria crescimento/videos/<data>-corte-<slug>/roteiro.md de cada um.
         --abertura N (teste, opcional): o trecho N abre com o melhor momento dele ("abertura": {inicio, fim}
         em trechos.json, 2 a 3 s) e depois volta ao começo da história. Sem a opção, nada muda.
montar   baixa SÓ O TRECHO em vídeo (até 1440p), corta as pausas longas e os "ééé" (editado.mp4),
         mantém som sem fala (motor, risada), encurtado só se o roteiro pedir (sem_fala_max), acha rostos, trocas de câmera e quem
         está falando, marca o zoom dinâmico e o momento da capa e grava corte.json, que o estúdio
         renderiza: node estudio/scripts/render-corte.mjs <pasta-do-video> (vídeo + capa.jpg)
aplicar  depois de o Edu escrever correções em "ajustes" no corte.json (enquadramento, palavras, capa,
         sem_zoom): refaz o resultado na hora, sem detectar de novo. Os ajustes sobrevivem a um novo
         montar, mesmo com --rebaixar e trecho mudado (vão pelo tempo do episódio).
sobras   trechos que o Tiago já achou e ainda não viraram corte, de todos os episódios (o turno começa por eles).
checar   confere sem gastar token: palavras duvidosas da transcrição, trechos sem legenda,
         vídeo (1080x1920, áudio, duração), capa e post (link, crédito, hashtags) → checagem.md
"""

import argparse
import json
import math
import re
import shutil
import subprocess
import sys
import time
import unicodedata
from datetime import date
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
EPISODIOS = RAIZ / "cortes" / "episodios"
VIDEOS = RAIZ / "crescimento" / "videos"

sys.stdout.reconfigure(encoding="utf-8")


# ---------- utilidades ----------

def falhar(msg):
    print(f"ERRO: {msg}")
    sys.exit(1)


def slug(texto, n=40):
    t = unicodedata.normalize("NFD", texto.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    t = re.sub(r"[^a-z0-9]+", "-", t).strip("-")
    return t[:n].rstrip("-") or "sem-nome"


def rel(caminho):
    """Caminho a partir da raiz do Escritório (ou o caminho inteiro, se estiver fora dela)."""
    try:
        return Path(caminho).resolve().relative_to(RAIZ).as_posix()
    except ValueError:
        return str(caminho)


def mmss(s):
    s = max(0.0, float(s))
    h, resto = divmod(s, 3600)
    m, seg = divmod(resto, 60)
    return f"{int(h)}:{int(m):02d}:{seg:04.1f}" if h else f"{int(m):02d}:{seg:04.1f}"


def segundos(v):
    """'1:02:03.5', '12:34.5', '754.5' ou número → segundos."""
    if isinstance(v, (int, float)):
        return float(v)
    partes = [float(p) for p in str(v).strip().replace(",", ".").split(":")]
    total = 0.0
    for p in partes:
        total = total * 60 + p
    return total


def ydl(opcoes):
    import yt_dlp
    return yt_dlp.YoutubeDL({"quiet": True, "no_warnings": True, "noprogress": True, **opcoes})


def duracao_arquivo(arq):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(arq)],
                       capture_output=True, text=True)
    try:
        return float(r.stdout.strip())
    except ValueError:
        return 0.0


# ---------- listar ----------

def listar(a):
    url = a.url.rstrip("/")
    if re.search(r"youtube\.com/(@[^/]+|channel/[^/]+|c/[^/]+)$", url):
        url += "/videos"  # só os vídeos longos (sem shorts nem lives)
    with ydl({"extract_flat": "in_playlist", "playlistend": a.n}) as y:
        info = y.extract_info(url, download=False)
    print(f"Canal: {info.get('channel') or info.get('title')}")
    print("n | título | duração | views | link")
    for i, e in enumerate(info.get("entries") or [], 1):
        if e.get("live_status") in ("is_live", "is_upcoming", "post_live"):
            continue  # ao vivo ou acabou de acabar: as regras pedem esperar
        dur = e.get("duration")
        views = e.get("view_count")
        print(f"{i} | {e.get('title')} | {mmss(dur)[:-2] if dur else '?'} | "
              f"{f'{views:,}'.replace(',', '.') if views else '?'} | {e.get('url')}")


# ---------- preparar ----------

def picos_de_replay(heatmap, duracao, maximo=8, raio=150, distancia=240, minimo=0.35):
    """Escolhe os picos do mapa de "mais repetidos" e devolve janelas [(ini, fim, pico, força)]."""
    if not heatmap:
        return []
    bins = sorted(heatmap, key=lambda b: b["value"], reverse=True)
    picos = []
    for b in bins:
        if len(picos) >= maximo or b["value"] < minimo:
            break
        centro = (b["start_time"] + b["end_time"]) / 2
        if centro < 45:  # o começo do vídeo costuma ser a vinheta
            continue
        if all(abs(centro - p[0]) >= distancia for p in picos):
            picos.append((centro, b["value"]))
    janelas = []
    for centro, forca in sorted(picos):
        ini, fim = max(0.0, centro - raio), min(duracao, centro + raio)
        if janelas and ini <= janelas[-1][1]:
            u = janelas[-1]
            janelas[-1] = (u[0], max(u[1], fim), u[2] if u[3] >= forca else centro, max(u[3], forca))
        else:
            janelas.append((ini, fim, centro, forca))
    return janelas


def liberar_dlls_cuda():
    """As bibliotecas da NVIDIA (cuBLAS e cuDNN) vêm do pip (nvidia-cublas-cu12, nvidia-cudnn-cu12),
    dentro de site-packages/nvidia/*/bin. O Windows só as acha se a pasta estiver no caminho."""
    import os
    try:
        import nvidia
    except ImportError:
        return
    for base in nvidia.__path__:
        for pasta in Path(base).glob("*/bin"):
            os.add_dll_directory(str(pasta))
            os.environ["PATH"] = str(pasta) + os.pathsep + os.environ.get("PATH", "")


MODELO_PADRAO = "large-v3-turbo"  # preciso e rápido; cabe na GTX 1060 (6 GB)
MODELO_RESERVA = "small"  # se o grande não carregar, ou no processador (o grande seria lento demais)


def vocabulario(info):
    """Nomes do episódio (título + palavras com maiúscula da descrição) para o Whisper acertar nomes próprios."""
    titulo = info.get("title") or info.get("titulo") or ""
    desc = info.get("description") or info.get("descricao") or ""
    desc = re.sub(r"https?://\S+|[@#]\S+", " ", desc)
    nomes = []
    for n in re.findall(r"\b[A-ZÀ-Ý][\wÀ-ÿ'’-]+(?: [A-ZÀ-Ý][\wÀ-ÿ'’-]+)*", desc):
        if len(n) > 2 and n.lower() not in (x.lower() for x in nomes):
            nomes.append(n)
    return titulo.strip(), ", ".join(nomes[:40])


class Transcritor:
    """faster-whisper na placa de vídeo (CUDA) com o modelo grande; no processador, o modelo pequeno."""

    def __init__(self, modelo, titulo="", nomes=""):
        self.modelo_nome = modelo
        self.modelo = None
        self.onde = None
        self.titulo = titulo
        self.nomes = nomes

    def _carregar(self, onde, nome=None):
        if onde == "cuda":
            liberar_dlls_cuda()
        from faster_whisper import WhisperModel
        tipo = "int8_float32" if onde == "cuda" else "int8"
        nome = nome or self.modelo_nome
        self.modelo = WhisperModel(nome, device=onde, compute_type=tipo)
        self.onde, self.carregado = onde, nome

    def _carregar_melhor(self):
        for onde, nome in (("cuda", self.modelo_nome), ("cuda", MODELO_RESERVA), ("cpu", MODELO_RESERVA)):
            try:
                self._carregar(onde, nome)
                return
            except Exception as e:
                print(f"      não deu para carregar {nome} no {'placa de vídeo' if onde == 'cuda' else 'processador'} ({str(e)[:70]})")
        falhar("nenhum modelo do Whisper carregou")

    def transcrever(self, audio):
        if self.modelo is None:
            self._carregar_melhor()
            print(f"      modelo: {self.carregado} no {'placa de vídeo' if self.onde == 'cuda' else 'processador'}")
        try:
            return self._rodar(audio)
        except Exception as e:  # falta DLL do CUDA, memória da placa etc.: refaz com o reserva
            if self.onde != "cuda":
                raise
            print(f"      placa de vídeo falhou ({str(e)[:80]}); usando o {MODELO_RESERVA} no processador")
            self._carregar("cpu", MODELO_RESERVA)
            return self._rodar(audio)

    def _rodar(self, audio):
        # o ffmpeg decodifica (o PyAV instalado não conversa com esta versão do faster-whisper)
        import numpy as np
        bruto = subprocess.run(["ffmpeg", "-v", "error", "-i", str(audio), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                               capture_output=True, check=True).stdout
        segs, _ = self.modelo.transcribe(np.frombuffer(bruto, np.float32), language="pt", word_timestamps=True,
                                         vad_filter=True, beam_size=5, condition_on_previous_text=False,
                                         initial_prompt=self.titulo or None, hotwords=self.nomes or None)
        saida = []
        for s in segs:
            palavras = [(w.word.strip(), w.start, w.end, w.probability) for w in (s.words or []) if w.word.strip()]
            if palavras:
                saida.append((s.start, s.text.strip(), palavras))
        return saida


def preparar(a):
    t0 = time.time()
    with ydl({}) as y:
        info = y.extract_info(a.url, download=False)
    if info.get("live_status") in ("is_live", "is_upcoming", "post_live"):
        falhar("o episódio está ao vivo ou acabou de acabar. Espere ele terminar de processar.")
    data = info.get("upload_date") or date.today().strftime("%Y%m%d")
    pasta = EPISODIOS / f"{data[:4]}-{data[4:6]}-{data[6:]}-{slug(info.get('title', 'episodio'))}"
    pasta.mkdir(parents=True, exist_ok=True)
    duracao = float(info.get("duration") or 0)
    heatmap = info.get("heatmap") or []
    resumo = {
        "id": info.get("id"), "titulo": info.get("title"), "canal": info.get("channel"),
        "url": info.get("webpage_url"), "data": data, "duracao": duracao,
        "views": info.get("view_count"), "descricao": (info.get("description") or "")[:3000], "heatmap": heatmap,
    }
    (pasta / "info.json").write_text(json.dumps(resumo, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"[1/3] {info.get('title')} — {info.get('channel')} — {mmss(duracao)}")

    if (pasta / "transcricao.txt").exists() and not a.refazer:
        print(f"Já preparado: {rel(pasta)} (use --refazer para transcrever de novo)")
        return
    audio = next(pasta.glob("audio.*"), None)
    if not audio:
        print("[2/3] Baixando só o áudio...")
        with ydl({"format": "bestaudio[ext=m4a]/bestaudio", "outtmpl": str(pasta / "audio.%(ext)s")}) as y:
            y.download([info["webpage_url"]])
        audio = next(pasta.glob("audio.*"))
    else:
        print("[2/3] Áudio já baixado.")

    janelas = [] if a.tudo or duracao < 20 * 60 else picos_de_replay(heatmap, duracao)
    tr = Transcritor(a.modelo, *vocabulario(info))
    palavras, linhas = [], []
    if janelas:
        total = sum(j[1] - j[0] for j in janelas)
        print(f"[3/3] Transcrevendo {len(janelas)} janelas em volta dos picos de replay ({mmss(total)[:-2]} de {mmss(duracao)[:-2]})...")
        tmp = pasta / "_janela.wav"
        for k, (ini, fim, pico, forca) in enumerate(janelas, 1):
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{ini:.2f}", "-to", f"{fim:.2f}", "-i", str(audio),
                            "-ac", "1", "-ar", "16000", str(tmp)], check=True)
            linhas.append(f"\n## Janela {k} · {mmss(ini)[:-2]} a {mmss(fim)[:-2]} · pico de replay em {mmss(pico)[:-2]} (força {round(forca * 100)}%)")
            for inicio, texto, ws in tr.transcrever(tmp):
                linhas.append(f"[{mmss(ini + inicio)}]{marca_calor(heatmap, ini + inicio)} {texto}")
                palavras += [{"t": w, "i": round(ini + s, 2), "f": round(ini + e, 2), "p": round(pr, 2)} for w, s, e, pr in ws]
            print(f"      janela {k}/{len(janelas)} pronta")
        tmp.unlink(missing_ok=True)
    else:
        motivo = "pedido --tudo" if a.tudo else ("episódio curto" if duracao < 20 * 60 else "sem mapa de replay")
        print(f"[3/3] Transcrevendo o episódio inteiro ({motivo})... pode demorar")
        linhas.append(f"\n## Episódio inteiro ({motivo})")
        for inicio, texto, ws in tr.transcrever(audio):
            linhas.append(f"[{mmss(inicio)}]{marca_calor(heatmap, inicio)} {texto}")
            palavras += [{"t": w, "i": round(s, 2), "f": round(e, 2), "p": round(pr, 2)} for w, s, e, pr in ws]

    (pasta / "palavras.json").write_text(json.dumps(palavras, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    cab = [f"# {info.get('title')}", f"canal: {info.get('channel')} · duração: {mmss(duracao)[:-2]} · link: {info.get('webpage_url')}",
           "Legenda: [mm:ss.s] = início da frase · ▲ = trecho muito reassistido pelo público"]
    texto = "\n".join(cab + linhas) + "\n"
    (pasta / "transcricao.txt").write_text(texto, encoding="utf-8")
    print(f"\nPRONTO: {rel(pasta)}")
    print(f"  {len(palavras)} palavras · transcricao.txt com ~{len(texto) // 4000} mil tokens · "
          f"transcrito com {getattr(tr, 'carregado', '?')} no {'processador' if tr.onde == 'cpu' else 'placa de vídeo'} · {round((time.time() - t0) / 60, 1)} min")


def marca_calor(heatmap, t):
    for b in heatmap:
        if b["start_time"] <= t < b["end_time"]:
            return " ▲" if b["value"] >= 0.6 else ""
    return ""


# ---------- escolher ----------

def carregar_palavras(pasta_ep):
    return json.loads((pasta_ep / "palavras.json").read_text(encoding="utf-8"))


def ajustar(palavras, ini, fim):
    """Encosta o início no começo de uma palavra e o fim no fim de uma palavra."""
    dentro = [p for p in palavras if p["i"] >= ini - 0.4 and p["i"] < fim - 0.05 and p["f"] <= fim + 0.6]
    if not dentro:
        falhar(f"não há fala transcrita entre {mmss(ini)} e {mmss(fim)}")
    return dentro[0]["i"], dentro[-1]["f"], dentro


def escolher(a):
    pasta_ep = Path(a.pasta).resolve()
    trechos = json.loads((pasta_ep / "trechos.json").read_text(encoding="utf-8"))
    info = json.loads((pasta_ep / "info.json").read_text(encoding="utf-8"))
    palavras = carregar_palavras(pasta_ep)
    data = a.data or date.today().isoformat()
    numeros = [int(x) for x in a.numeros.split(",") if x.strip()]
    if a.abertura is not None and a.abertura not in numeros:
        falhar(f"--abertura {a.abertura}: esse trecho não está entre os escolhidos ({a.numeros})")
    for n in numeros:
        t = next((x for x in trechos["trechos"] if int(x["n"]) == n), None)
        if not t:
            falhar(f"não existe o trecho {n} em trechos.json")
        ini, fim, dentro = ajustar(palavras, segundos(t["inicio"]), segundos(t["fim"]))
        vid = f"{data}-corte-{slug(t['titulo'], 32)}"
        pasta = VIDEOS / vid
        pasta.mkdir(parents=True, exist_ok=True)
        fala = " ".join(p["t"] for p in dentro)
        # teste "abertura com o melhor momento": só no trecho pedido com --abertura (opcional)
        linha_abertura = ""
        if a.abertura == n:
            ab = t.get("abertura") or falhar(f"o trecho {n} não tem 'abertura' em trechos.json")
            ab_ini, ab_fim = segundos(ab["inicio"]), segundos(ab["fim"])
            if not (ini - 0.5 <= ab_ini < ab_fim <= fim + 0.5):
                falhar(f"a abertura do trecho {n} ({mmss(ab_ini)} a {mmss(ab_fim)}) está fora do trecho")
            linha_abertura = f"abertura: {mmss(ab_ini)} a {mmss(ab_fim)} ({ab_fim - ab_ini:.1f} s)\n"
        roteiro = f"""# {t['titulo']}

status: rascunho
id: {vid}
formato: Corte
fonte: {info['canal']}
episodio: {info['titulo']}
link: {info['url']}
trecho: {mmss(ini)} a {mmss(fim)} ({fim - ini:.1f} s)
{linha_abertura}sem_fala_max: {t['sem_fala'] if t.get('sem_fala') is not None else 'sem limite'}
episodio_pasta: {rel(pasta_ep)}

## Gancho
- Na tela: "{t['gancho']}"

## Por que este trecho
{t.get('porque', '')}

## Fala do trecho
{fala}
"""
        (pasta / "roteiro.md").write_text(roteiro, encoding="utf-8")
        t["usado"] = vid
        print(f"{n} → {rel(pasta)}  ({fim - ini:.1f} s)")
    (pasta_ep / "trechos.json").write_text(json.dumps(trechos, ensure_ascii=False, indent=1), encoding="utf-8")
    sobra = [x for x in trechos["trechos"] if not x.get("usado")]
    if sobra:
        print(f"Sobram {len(sobra)} trecho(s) bons neste episódio para o próximo turno: {', '.join(str(x['n']) for x in sobra)}")


def sobras(a):
    """Trechos que o Tiago já achou e ainda não viraram corte: o próximo turno começa por eles (custo zero)."""
    achou = False
    for ep in sorted(EPISODIOS.glob("*/trechos.json"), reverse=True):
        tr = json.loads(ep.read_text(encoding="utf-8"))
        livres = [x for x in tr["trechos"] if not x.get("usado")]
        if not livres:
            continue
        achou = True
        print(f"{rel(ep.parent)}")
        for x in livres:
            dur = segundos(x["fim"]) - segundos(x["inicio"])
            print(f"  {x['n']} — ~{dur:.0f} s — {x['gancho']} — {x.get('porque', '')}")
    if not achou:
        print("Nenhum trecho sobrando: é hora de um episódio novo.")


# ---------- montar ----------

def ler_roteiro(pasta):
    txt = (pasta / "roteiro.md").read_text(encoding="utf-8")
    campo = lambda k: (re.search(rf"^{k}:\s*(.+)$", txt, re.M) or falhar(f"roteiro.md sem '{k}:'")).group(1).strip()
    m = re.search(r"^trecho:\s*([\d:.]+)\s+a\s+([\d:.]+)", txt, re.M) or falhar("roteiro.md sem 'trecho: <início> a <fim>'")
    g = re.search(r'^- Na tela:\s*"(.+)"\s*$', txt, re.M)
    s = re.search(r"^sem_fala_max:\s*([\d.]+)", txt, re.M)
    ab = re.search(r"^abertura:\s*([\d:.]+)\s+a\s+([\d:.]+)", txt, re.M)  # opcional: sem a linha, nada muda
    return {"link": campo("link"), "fonte": campo("fonte"), "episodio_pasta": campo("episodio_pasta"),
            "ini": segundos(m.group(1)), "fim": segundos(m.group(2)), "gancho": g.group(1) if g else "",
            "abertura": (segundos(ab.group(1)), segundos(ab.group(2))) if ab else None,
            "sem_fala_max": float(s.group(1)) if s else SEM_FALA_PADRAO}  # "sem limite" → None


def baixar_trecho(link, ini, fim, destino):
    import yt_dlp.utils
    for velho in destino.parent.glob("fonte.*"):
        velho.unlink()
    opc = {
        "format": "bv*[height<=1440][vcodec^=avc1]+ba[ext=m4a]/bv*[height<=1440]+ba/b[height<=1440]/b",
        "merge_output_format": "mp4",
        "outtmpl": str(destino.parent / "fonte.%(ext)s"),
        "download_ranges": yt_dlp.utils.download_range_func(None, [(ini, fim)]),
        "force_keyframes_at_cuts": True,
    }
    with ydl(opc) as y:
        y.download([link])
    arq = next(destino.parent.glob("fonte.*"))
    if arq.suffix != ".mp4":
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(arq), "-c:v", "libx264", "-crf", "16", "-preset", "fast",
                        "-c:a", "aac", "-b:a", "192k", str(destino)], check=True)
        arq.unlink()


# ---------- ritmo: tira as pausas longas e os "ééé" ----------

SEM_FALA_PADRAO = None  # som sem fala (motor, risada) fica inteiro; o Tiago encurta com "sem_fala" se sobrar

HESITACAO = re.compile(r"^(h+u+m+|h+m+|h+ã+|ã+h*|a+h+n*|é{2,}|e{2,}h*|u+h+|hum+|ahn+)$", re.I)


def limpar(texto):
    return re.sub(r"^[\"'(«]+|[\"'),.;:!?»…-]+$", "", texto).strip()


def niveis_de_audio(video, passo=0.05):
    """Volume (dBFS) a cada 50 ms do áudio do vídeo."""
    import numpy as np
    bruto = subprocess.run(["ffmpeg", "-v", "error", "-i", str(video), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                           capture_output=True, check=True).stdout
    a = np.frombuffer(bruto, np.float32)
    n = int(16000 * passo)
    blocos = a[: len(a) // n * n].reshape(-1, n)
    return passo, 20 * np.log10(np.sqrt((blocos ** 2).mean(axis=1)) + 1e-9)


def tem_som(niveis, a, b, limite=-30.0):
    """A pausa tem som forte sem fala (motor, risada, aplauso)? Então fica no corte."""
    if niveis is None or b - a <= 0:
        return False
    passo, db = niveis
    trecho = db[int(a / passo): max(int(a / passo) + 1, int(b / passo))]
    return len(trecho) > 0 and float((trecho > limite).mean()) >= 0.5


def intervalos_de_fala(palavras, duracao, pausa_max=0.35, folga_antes=0.08, folga_depois=0.14, niveis=None,
                       sem_fala_max=SEM_FALA_PADRAO):
    """Trechos do vídeo que ficam: a fala, com as pausas longas encurtadas e as hesitações fora.
    Pausa com som forte (motor, risada) fica inteira; com `sem_fala_max`, só os primeiros segundos dela."""
    fala = [p for p in palavras if not HESITACAO.match(limpar(p["t"]))]
    if not fala:
        return [(0.0, duracao)]
    blocos = []
    ini = max(0.0, fala[0]["i"] - folga_antes)
    fim = fala[0]["f"]
    for p in fala[1:]:
        lacuna = p["i"] - fim
        if lacuna > pausa_max:
            if not tem_som(niveis, fim + folga_depois, p["i"] - folga_antes):
                blocos.append((ini, min(duracao, fim + folga_depois)))
                ini = max(0.0, p["i"] - folga_antes)
            elif sem_fala_max is not None and lacuna > sem_fala_max + 0.5:
                # som sem fala longo demais: fica só o começo dele
                blocos.append((ini, min(duracao, fim + folga_depois + sem_fala_max)))
                ini = max(0.0, p["i"] - folga_antes)
        fim = p["f"]
    blocos.append((ini, min(duracao, fim + 0.3)))
    # blocos que se encostam viram um só
    unidos = []
    for a, b in blocos:
        if unidos and a <= unidos[-1][1] + 0.02:
            unidos[-1] = (unidos[-1][0], max(b, unidos[-1][1]))
        else:
            unidos.append((a, b))
    return unidos


def editar_ritmo(origem, destino, blocos):
    """Junta os blocos num vídeo só (corte seco, com 15 ms de fade no áudio para não estalar)."""
    partes, rotulos = [], []
    for k, (a, b) in enumerate(blocos):
        d = b - a
        partes.append(f"[0:v]trim={a:.3f}:{b:.3f},setpts=PTS-STARTPTS[v{k}]")
        partes.append(f"[0:a]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.015,"
                      f"afade=t=out:st={max(0, d - 0.015):.3f}:d=0.015[a{k}]")
        rotulos.append(f"[v{k}][a{k}]")
    filtro = ";".join(partes) + f";{''.join(rotulos)}concat=n={len(blocos)}:v=1:a=1[v][a]"
    script = destino.with_suffix(".filtro.txt")
    script.write_text(filtro, encoding="utf-8")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(origem), "-/filter_complex", str(script),
                    "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "16", "-preset", "fast",
                    "-c:a", "aac", "-b:a", "192k", str(destino)], check=True)
    script.unlink()


def remapear(t, blocos):
    """Tempo no trecho original → tempo no vídeo editado (None se caiu numa parte cortada)."""
    base = 0.0
    for a, b in blocos:
        if a - 0.001 <= t <= b + 0.001:
            return base + (min(max(t, a), b) - a)
        base += b - a
    return None


def para_o_trecho(t, blocos):
    """Tempo no vídeo editado → tempo no trecho original (o contrário de remapear)."""
    base = 0.0
    for a, b in blocos:
        if t <= base + (b - a) + 0.001:
            return a + max(0.0, t - base)
        base += b - a
    return blocos[-1][1] if blocos else t


def remapear_perto(t, blocos):
    """Como remapear, mas um tempo que caiu numa pausa cortada vai para o começo do bloco seguinte."""
    r = remapear(t, blocos)
    if r is not None:
        return r
    base = 0.0
    for a, b in blocos:
        if t < a:
            return base
        base += b - a
    return base


# ---------- ajustes à mão do Edu (sobrevivem a um novo "montar") ----------
# corte.json → "ajustes": {
#   "enquadramento": [{"de": 0, "ate": 4, "x": 0.5, "y": 0.34, "zoom": 0.85}],   # tempos do vídeo editado
#   "palavras": {"Rakuta": "Rockstar", "Moura": ""},                         # "" tira a palavra
#   "palavras": {"pra@4.44": "na"},                                          # só a palavra perto de 4,44 s
#   "capa": 22.5,                                                            # momento da capa (s)
#   "sem_zoom": [12.3]                                                       # tira pulo/ênfase perto desse tempo
# }
# "auto" guarda o que o detector achou; "segmentos", "palavras", "capa" e "zooms" são o resultado final.

def aplicar_ajustes(corte):
    auto, aj = corte["auto"], corte.get("ajustes") or {}
    dur = corte["duracao"]
    # enquadramento: o ajuste vale no intervalo dele, o automático no resto
    segs = []
    for s in auto["segmentos"]:
        pedacos = [(s["de"], s["ate"])]
        for m in aj.get("enquadramento", []):
            novos = []
            for a, b in pedacos:
                if m["ate"] <= a or m["de"] >= b:
                    novos.append((a, b))
                    continue
                if a < m["de"]:
                    novos.append((a, m["de"]))
                if m["ate"] < b:
                    novos.append((m["ate"], b))
            pedacos = novos
        segs += [{**s, "de": round(a, 2), "ate": round(b, 2)} for a, b in pedacos if b - a > 0.01]
    for m in aj.get("enquadramento", []):
        de, ate = max(0.0, m["de"]), min(dur, m["ate"])
        if ate - de > 0.01:
            segs.append({"de": round(de, 2), "ate": round(ate, 2), "modo": m.get("modo", "cheio"),
                         "x": m["x"], "y": m["y"], "zoom": m.get("zoom", ZOOM_BASE)})
    corte["segmentos"] = sorted(segs, key=lambda s: s["de"])
    # palavras trocadas (ou tiradas) na legenda inteira
    # chave "palavra@segundos" troca só a ocorrência que começa perto (0,3 s) daquele tempo
    trocas, pontuais = {}, []
    for k, v in aj.get("palavras", {}).items():
        if "@" in k:
            txt, t = k.rsplit("@", 1)
            pontuais.append((txt.lower(), float(t), v))
        else:
            trocas[k.lower()] = v
    pal = []
    for w in auto["palavras"]:
        novo = trocas.get(w["texto"].lower(), w["texto"])
        for txt, t, v in pontuais:
            if w["texto"].lower() == txt and abs(w["inicio"] - t) <= 0.3:
                novo = v
        if novo:
            pal.append({**w, "texto": novo, **({"p": 1.0} if novo != w["texto"] else {})})
    corte["palavras"] = pal
    corte["capa"] = {"em": aj.get("capa", auto["capa"]), "opcoes": auto.get("capa_opcoes", [])}
    fora = aj.get("sem_zoom", [])
    corte["zooms"] = {k: [t for t in v if all(abs(t - f) > 0.5 for f in fora)] for k, v in auto["zooms"].items()}
    return corte


def levar_ajustes(antigo, ini_novo, blocos_novos, dur_nova):
    """Leva os ajustes do corte.json antigo para o vídeo novo (trecho ou pausas mudaram):
    vídeo antigo → tempo do episódio → vídeo novo. O que ficou fora do trecho novo some."""
    aj = antigo.get("ajustes")
    if not aj:
        return {}
    mapa = antigo.get("mapa")
    if not mapa:  # corte.json de antes dos ajustes: só dá para levar o que não depende de tempo
        return {k: v for k, v in aj.items() if k == "palavras"}

    def leva(t):
        ep = mapa["ini"] + para_o_trecho(t, mapa["blocos"])
        return remapear_perto(ep - ini_novo, blocos_novos)

    novo = {k: v for k, v in aj.items() if k == "palavras"}
    enq = []
    for m in aj.get("enquadramento", []):
        de, ate = leva(m["de"]), leva(m["ate"])
        if ate - de > 0.2:
            enq.append({**m, "de": round(de, 2), "ate": round(min(ate, dur_nova), 2)})
    if enq:
        novo["enquadramento"] = enq
    if "capa" in aj:
        c = leva(aj["capa"])
        if 0.3 < c < dur_nova - 0.3:
            novo["capa"] = round(c, 2)
    sz = [round(leva(t), 2) for t in aj.get("sem_zoom", [])]
    if sz:
        novo["sem_zoom"] = sz
    return novo


def aplicar(a):
    """Depois de mexer nos "ajustes" do corte.json: refaz o resultado final sem detectar nada de novo."""
    for p in a.pastas:
        pasta = Path(p).resolve()
        arq = pasta / "corte.json"
        corte = json.loads(arq.read_text(encoding="utf-8"))
        if "auto" not in corte:
            falhar(f"{rel(arq)} é de antes dos ajustes: rode o montar de novo")
        aplicar_ajustes(corte)
        arq.write_text(json.dumps(corte, ensure_ascii=False, indent=1), encoding="utf-8")
        aj = corte.get("ajustes", {})
        print(f"{pasta.name}: {len(aj.get('enquadramento', []))} enquadramento(s) à mão, "
              f"{len(aj.get('palavras', {}))} palavra(s) trocada(s), capa em {corte['capa']['em']} s")


# ---------- enquadramento: zoom em quem está falando ----------

# 1 = vídeo na altura inteira do 9:16 (bem perto do rosto). 0,85 mostra mais o ambiente, com faixas
# desfocadas finas em cima e embaixo (opção escolhida pelo dono em 15/12, no lugar do zoom em 1)
ZOOM_BASE = 0.85

YUNET = Path(__file__).resolve().parent / "modelos" / "face_detection_yunet_2023mar.onnx"
YUNET_URL = "https://github.com/opencv/opencv_zoo/raw/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx"


def detector_de_rostos(largura, altura):
    """YuNet (OpenCV, licença MIT): acha rostos de frente e de lado e devolve os cantos da boca."""
    import cv2
    if not YUNET.exists():
        import urllib.request
        YUNET.parent.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(YUNET_URL, YUNET)
    # Carrega da memória: o OpenCV não abre caminho com acento (ex.: "Escritório") no Windows.
    import numpy as np
    modelo = np.frombuffer(YUNET.read_bytes(), np.uint8)
    return cv2.FaceDetectorYN.create("onnx", modelo, np.array([], np.uint8), (largura, altura), 0.6, 0.3, 50)


def regiao(cinza, cx, cy, w, h):
    y0, y1 = max(0, int(cy - h / 2)), min(cinza.shape[0], int(cy + h / 2))
    x0, x1 = max(0, int(cx - w / 2)), min(cinza.shape[1], int(cx + w / 2))
    return (y0, y1, x0, x1) if y1 - y0 >= 3 and x1 - x0 >= 3 else None


def movimento(atual, anterior, r):
    import numpy as np
    import cv2
    if r is None or anterior is None:
        return 0.0
    y0, y1, x0, x1 = r
    return float(np.mean(cv2.absdiff(atual[y0:y1, x0:x1], anterior[y0:y1, x0:x1])))


def detectar(video, fps_amostra=6):
    """Trocas de câmera (histograma) + rostos (YuNet) + boca mexendo junto com a voz → segmentos {de, ate, x, y, zoom}.
    Em cada tomada, a câmera vai para quem está falando: a pessoa cuja boca mais mexe enquanto há voz no áudio
    (o movimento da cabeça inteira é descontado). Se dois rostos cabem juntos no 9:16, mostra os dois."""
    import cv2
    import numpy as np
    niveis = niveis_de_audio(video)
    cap = cv2.VideoCapture(str(video))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    W = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    H = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    passo = max(1, round(fps / fps_amostra))
    PW = 960  # rostos pequenos de plano aberto aparecem melhor com mais resolução
    PH = round(H * PW / W)
    detector = detector_de_rostos(PW, PH)
    amostras, hist_ant, cinza_ant, cortes = [], None, None, [0.0]
    i = 0
    while True:
        if not cap.grab():
            break
        if i % passo == 0:
            ok, quadro = cap.retrieve()
            if not ok:
                break
            t = i / fps
            peq = cv2.resize(quadro, (PW, PH))
            hsv = cv2.cvtColor(peq, cv2.COLOR_BGR2HSV)
            hist = cv2.calcHist([hsv], [0, 1], None, [32, 32], [0, 180, 0, 256])
            cv2.normalize(hist, hist)
            troca = hist_ant is not None and cv2.compareHist(hist_ant, hist, cv2.HISTCMP_CORREL) < 0.55
            if troca:
                cortes.append(t)
            hist_ant = hist
            cinza = cv2.cvtColor(peq, cv2.COLOR_BGR2GRAY)
            _, achados = detector.detect(peq)
            # tem voz neste momento? (a boca só conta quando há som)
            passo_a, db = niveis
            k = min(len(db) - 1, int(t / passo_a))
            voz = len(db) > 0 and db[max(0, k - 1): k + 2].max() > -35
            rostos = []
            for f in (achados if achados is not None else []):
                x, y, w, h = f[:4]
                (mdx, mdy), (mex, mey) = f[10:12], f[12:14]  # cantos da boca (direito e esquerdo)
                largura_boca = max(6.0, float(np.hypot(mex - mdx, mey - mdy)))
                boca = regiao(cinza, (mdx + mex) / 2, (mdy + mey) / 2 + largura_boca * 0.1, largura_boca * 1.5, largura_boca * 1.0)
                olhos = regiao(cinza, (f[4] + f[6]) / 2, (f[5] + f[7]) / 2, w * 0.7, h * 0.25)
                mov, parado = 0.0, 99.0
                rosto = regiao(cinza, x + w / 2, y + h / 2, w, h)
                if not troca:
                    # boca mexendo menos a cabeça inteira se mexendo
                    mov = max(0.0, movimento(cinza, cinza_ant, boca) - 0.8 * movimento(cinza, cinza_ant, olhos))
                    parado = movimento(cinza, cinza_ant, rosto)  # rosto inteiro mudando (piscada, careta, borrão)
                nitidez = 0.0
                if rosto is not None:
                    y0, y1, x0, x1 = rosto
                    nitidez = float(cv2.Laplacian(cinza[y0:y1, x0:x1], cv2.CV_64F).var())
                rostos.append({"x": float(x + w / 2) / PW, "y": float(y + h / 2) / PH, "h": float(h) / PH,
                               "w": float(w) / PW, "boca": mov if voz else 0.0, "boca_mov": mov,
                               "parado": parado, "nitidez": nitidez, "nota": float(f[14]),
                               # nariz fora do meio dos olhos = rosto virado de lado
                               "lado": float(abs(f[8] - (f[4] + f[6]) / 2) / max(1.0, np.hypot(f[6] - f[4], f[7] - f[5])))})
            amostras.append((t, rostos))
            cinza_ant = cinza
        i += 1
    cap.release()
    duracao = i / fps
    cortes.append(duracao)
    return {"W": W, "H": H, "duracao": duracao, "cortes": cortes, "amostras": amostras}


def rostos_de_verdade(rostos):
    """Tira o que o YuNet confunde com rosto num estúdio de podcast: bonecos e quadros no cenário,
    estampa de camisa e fotos na parede. Rosto de verdade é dos grandes do quadro, fica acima
    do terço de baixo e não está pendurado embaixo de outro rosto (estampa)."""
    rostos = [f for f in rostos if f.get("nota", 1.0) >= 0.75 and f["y"] <= 0.68]
    if not rostos:
        return []
    maior = max(f["h"] for f in rostos)
    rostos = [f for f in rostos if f["h"] >= 0.6 * maior]
    return [f for f in rostos
            if not any(g is not f and g["h"] > f["h"] and abs(g["x"] - f["x"]) < g["w"] * 0.8
                       and 0.6 * g["h"] < f["y"] - g["y"] < 3.5 * g["h"] for g in rostos)]


def trocas_pelos_rostos(amostras, salto=0.07):
    """Troca entre câmeras parecidas (mesmo cenário) passa batida no histograma: aí os rostos pulam
    de lugar de uma amostra para a outra. É troca quando nenhum rosto ficou onde estava e a
    posição nova se mantém na amostra seguinte."""
    def mudou(a, b):
        return bool(a) and bool(b) and not any(abs(f["x"] - g["x"]) < salto and abs(f["y"] - g["y"]) < salto
                                               for f in a for g in b)
    trocas = []
    for k in range(1, len(amostras) - 1):
        (_, ant), (t, agora), (_, depois) = amostras[k - 1], amostras[k], amostras[k + 1]
        if mudou(ant, agora) and not mudou(agora, depois) and (not trocas or t - trocas[-1] >= 0.7):
            trocas.append(t)
    return trocas


def escolher_capa(det, palavras, video, n_opcoes=6):
    """Momento da capa: rosto grande, de frente, olhos abertos e boca fechada. Antes a capa ia para quem
    estava falando, e saía careta e boca aberta (dono, 15/12). Agora vale: fora de uma palavra (entre as
    falas), boca parada, rosto sem mudar de uma amostra para a outra (sem piscada, careta no meio ou
    borrão), de frente, nítido e com os dois olhos achados. Devolve o melhor e as opções (bem separadas
    no tempo) que o render-corte mostra em quadros/capas.png para o Edu escolher olhando."""
    import cv2
    amostras = [(t, rostos_de_verdade(r)) for t, r in det["amostras"]]
    duracao = det["duracao"]
    falas = [(w["inicio"] - 0.05, w["fim"] + 0.05) for w in palavras]
    cands = []
    for k, (t, rostos) in enumerate(amostras):
        if not rostos or not 0.5 < t < duracao - 0.5:
            continue
        f = max(rostos, key=lambda r: r["h"])
        # o mesmo rosto na amostra seguinte: a expressão tem de durar, não ser um instante
        seg = amostras[k + 1][1] if k + 1 < len(amostras) else []
        g = min(seg, key=lambda r: abs(r["x"] - f["x"]), default=None)
        depois = g["parado"] if g is not None and abs(g["x"] - f["x"]) < 0.05 else 99.0
        cands.append({"t": t, "f": f, "muda": f.get("parado", 99.0) + depois,
                      "falando": any(a <= t <= b for a, b in falas)})
    if not cands:
        return 1.0, []
    mudancas = sorted(c["muda"] for c in cands if c["muda"] < 50)
    ref = max(0.5, mudancas[len(mudancas) // 2]) if mudancas else 1.0
    nit_max = max(c["f"].get("nitidez", 0.0) for c in cands) or 1.0
    for c in cands:
        f = c["f"]
        c["nota"] = (f["h"] * (1.0 - 0.5 * abs(f["x"] - 0.5))
                     * (0.4 if c["falando"] else 1.0)                    # no meio de uma palavra: boca aberta
                     * 1.0 / (1.0 + f.get("boca_mov", 0.0) / 1.5)        # boca mexendo
                     * 1.0 / (1.0 + min(c["muda"], 50.0) / ref)          # piscada, careta, borrão
                     * 1.0 / (1.0 + (f.get("lado", 0.0) / 0.3) ** 2)     # virado de lado
                     * (0.6 + 0.4 * f.get("nitidez", 0.0) / nit_max))
    # os melhores, separados por 1,5 s; olhos conferidos no quadro em resolução cheia
    cands.sort(key=lambda c: -c["nota"])
    finalistas = []
    for c in cands:
        if all(abs(c["t"] - x["t"]) >= 1.5 for x in finalistas):
            finalistas.append(c)
        if len(finalistas) >= 12:
            break
    olho = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_eye.xml")
    cap = cv2.VideoCapture(str(video))
    for c in finalistas:
        cap.set(cv2.CAP_PROP_POS_MSEC, c["t"] * 1000)
        ok, q = cap.read()
        if not ok:
            continue
        H, W = q.shape[:2]
        f = c["f"]
        w, h = f["w"] * W, f["h"] * H
        x0, y0 = int(max(0, f["x"] * W - w / 2)), int(max(0, f["y"] * H - h / 2))
        cinza = cv2.cvtColor(q[y0:int(y0 + h * 0.6), x0:int(x0 + w)], cv2.COLOR_BGR2GRAY)
        achados = olho.detectMultiScale(cinza, 1.1, 5, minSize=(max(8, int(w / 8)),) * 2) if cinza.size else []
        c["nota"] *= (0.5, 0.75, 1.0)[min(2, len(achados))]  # olho fechado ou olhando para baixo some
    cap.release()
    finalistas.sort(key=lambda c: -c["nota"])
    opcoes = sorted(round(c["t"], 2) for c in finalistas[:n_opcoes])
    return round(finalistas[0]["t"], 2), opcoes


def enquadrar(video, fps_amostra=6):
    """Detecta (detectar) e monta os segmentos (segmentar). Devolve também a detecção, para a capa."""
    det = detectar(video, fps_amostra)
    return (*segmentar(det), det)


def segmentar(det):
    W, H, duracao = det["W"], det["H"], det["duracao"]
    amostras = [(t, rostos_de_verdade(r)) for t, r in det["amostras"]]
    cortes = sorted(det["cortes"] + trocas_pelos_rostos(amostras))
    limpos = [cortes[0]]
    for c in cortes[1:]:
        if c - limpos[-1] >= 0.7 or c == duracao:
            limpos.append(c)
    largura_corte = (H * 9 / 16) / W  # fração da largura que cabe no 9:16 sem zoom

    def zoom_para(altura_rosto):
        # rosto pequeno (plano aberto): altura inteira; o resto mostra mais o ambiente (dono, 15/12)
        return 1.0 if altura_rosto < 0.11 else ZOOM_BASE

    segmentos = []
    for de, ate in zip(limpos, limpos[1:]):
        doTrecho = [(t, r) for t, r in amostras if de <= t < ate]
        com_rosto = [(t, r) for t, r in doTrecho if r]
        if not com_rosto:
            segmentos.append({"de": de, "ate": ate, "x": 0.5, "y": 0.4, "zoom": ZOOM_BASE})
            continue
        # agrupa os rostos da tomada pela posição (cada grupo = uma pessoa)
        pessoas = []
        for t, r in com_rosto:
            for f in r:
                p = next((p for p in pessoas if abs(p["x"] - f["x"]) < max(0.04, f["w"] * 0.7)), None)
                if p is None:
                    p = {"x": f["x"], "amostras": []}
                    pessoas.append(p)
                p["amostras"].append((t, f))
                p["x"] = sum(a[1]["x"] for a in p["amostras"]) / len(p["amostras"])
        # só conta quem aparece em boa parte da tomada
        pessoas = [p for p in pessoas if len(p["amostras"]) >= max(2, len(com_rosto) * 0.25)] or \
                  [max(pessoas, key=lambda p: len(p["amostras"]))]
        for p in pessoas:
            fs = [a[1] for a in p["amostras"]]
            p["y"] = sorted(f["y"] for f in fs)[len(fs) // 2]
            p["h"] = sorted(f["h"] for f in fs)[len(fs) // 2]
        if len(pessoas) == 1:
            p = pessoas[0]
            segmentos.append({"de": de, "ate": ate, "x": p["x"], "y": p["y"], "zoom": zoom_para(p["h"])})
            continue
        # duas pessoas que cabem juntas: mostra as duas
        xs = sorted(p["x"] for p in pessoas)
        if xs[-1] - xs[0] < largura_corte * 0.75:
            segmentos.append({"de": de, "ate": ate, "x": (xs[0] + xs[-1]) / 2,
                              "y": sum(p["y"] for p in pessoas) / len(pessoas), "zoom": ZOOM_BASE})
            continue
        # várias pessoas longe: segue quem fala, em janelas de 1 s, sem trocar a cada piscada
        janela, atual, inicio_atual = 1.0, None, de
        t = de
        trechos = []
        while t < ate:
            fim_j = min(ate, t + janela)
            mov = {id(p): sum(f["boca"] for tt, f in p["amostras"] if t <= tt < fim_j) for p in pessoas}
            melhor = max(pessoas, key=lambda p: mov[id(p)])
            if atual is None:
                atual = melhor
            elif melhor is not atual and mov[id(melhor)] > 1.3 * mov[id(atual)] + 0.5 and t - inicio_atual >= 1.5:
                trechos.append((inicio_atual, t, atual))
                atual, inicio_atual = melhor, t
            t = fim_j
        trechos.append((inicio_atual, ate, atual))
        for a, b, p in trechos:
            segmentos.append({"de": a, "ate": b, "x": p["x"], "y": p["y"], "zoom": zoom_para(p["h"])})
    unidos = []
    for s in segmentos:
        s = {"de": round(s["de"], 2), "ate": round(s["ate"], 2), "modo": "cheio",
             "x": round(s["x"], 3), "y": round(s["y"], 3), "zoom": s["zoom"]}
        u = unidos[-1] if unidos else None
        if u and abs(u["x"] - s["x"]) < 0.04 and abs(u["y"] - s["y"]) < 0.06 and u["zoom"] == s["zoom"]:
            u["ate"] = s["ate"]
        else:
            unidos.append(s)
    return W, H, duracao, unidos


def montar(a):
    pasta = Path(a.pasta).resolve()
    r = ler_roteiro(pasta)
    destino = pasta / "fonte.mp4"
    if a.rebaixar or not destino.exists():
        print(f"[1/4] Baixando só o trecho em vídeo ({r['fim'] - r['ini']:.1f} s)...")
        baixar_trecho(r["link"], r["ini"], r["fim"], destino)
    else:
        print("[1/4] Trecho já baixado (use --rebaixar se mudou o início ou o fim).")
    dur_real = duracao_arquivo(destino)
    if abs(dur_real - (r["fim"] - r["ini"])) > 1.5:
        print(f"AVISO: o trecho baixado tem {dur_real:.1f} s, mas o roteiro pede {r['fim'] - r['ini']:.1f} s")

    # palavras do trecho, com o tempo contado do começo do trecho
    todas = carregar_palavras(RAIZ / r["episodio_pasta"])
    doTrecho = [{"t": p["t"], "i": p["i"] - r["ini"], "f": p["f"] - r["ini"], "p": p.get("p", 1.0)}
                for p in todas if p["i"] >= r["ini"] - 0.05 and p["f"] <= r["fim"] + 0.3]

    editado = pasta / "editado.mp4"
    if a.sem_ritmo:
        blocos = [(0.0, dur_real)]
        print("[2/4] Ritmo: sem cortar pausas (--sem-ritmo).")
        shutil.copy(destino, editado)
    else:
        blocos = intervalos_de_fala(doTrecho, dur_real, niveis=niveis_de_audio(destino), sem_fala_max=r["sem_fala_max"])
        tirado = dur_real - sum(b - a for a, b in blocos)
        limite = "inteiro" if r["sem_fala_max"] is None else f"até {r['sem_fala_max']:g} s"
        print(f"[2/4] Ritmo: {len(blocos) - 1} pausas cortadas ({tirado:.1f} s a menos; som sem fala: {limite})...")
        if not r["abertura"]:
            editar_ritmo(destino, editado, blocos)

    # teste "abertura com o melhor momento": o momento (tempo do trecho) vai também para o começo do vídeo,
    # e depois a história corre do início. Sem "abertura:" no roteiro, nada disso acontece.
    abertura = None
    if r["abertura"]:
        fala_ab = [p for p in doTrecho if p["i"] >= r["abertura"][0] - r["ini"] - 0.15
                   and p["f"] <= r["abertura"][1] - r["ini"] + 0.3]
        if not fala_ab:
            falhar("a abertura do roteiro não tem fala transcrita dentro do trecho")
        abertura = (max(0.0, fala_ab[0]["i"] - 0.08), min(dur_real, fala_ab[-1]["f"] + 0.14))
        blocos = [abertura] + blocos
        print(f"      Abertura: {abertura[1] - abertura[0]:.1f} s do melhor momento antes da história.")
        editar_ritmo(destino, editado, blocos)

    print("[3/4] Procurando rostos, trocas de câmera e quem está falando...")
    W, H, duracao, segmentos, det = enquadrar(editado)

    print("[4/4] Legenda...")
    leg = []
    # com abertura, a fala dela aparece duas vezes: no começo e no lugar dela na história
    partes = [([abertura], 0.0), (blocos[1:], abertura[1] - abertura[0])] if abertura else [(blocos, 0.0)]
    for bl, desloc in partes:
        for p in doTrecho:
            texto = limpar(p["t"])
            if not texto or HESITACAO.match(texto):
                continue
            i, f = remapear(p["i"], bl), remapear(p["f"], bl)
            if i is None or f is None:
                continue
            i, f = i + desloc, f + desloc
            leg.append({"texto": texto, "inicio": round(i, 2), "fim": round(max(f, i + 0.08), 2), "p": p.get("p", 1.0)})
    capa_em, capa_opcoes = escolher_capa(det, leg, editado)
    antigo = json.loads((pasta / "corte.json").read_text(encoding="utf-8")) if (pasta / "corte.json").exists() else {}
    dur_final = round(min(duracao, duracao_arquivo(editado) or duracao), 2)
    blocos_r = [[round(x, 3), round(y, 3)] for x, y in blocos]
    corte = {
        "fonte": "editado.mp4", "largura": W, "altura": H, "duracao": dur_final,
        "gancho": {"texto": r["gancho"], "ate": antigo.get("gancho", {}).get("ate", 3.0)},
        # o que o detector achou; o resultado final sai daqui + "ajustes" (aplicar_ajustes)
        "auto": {"segmentos": segmentos, "palavras": leg, "capa": capa_em, "capa_opcoes": capa_opcoes,
                 "zooms": zoom_dinamico(blocos, segmentos, niveis_de_audio(editado), duracao)},
        # tempo do episódio de cada pedaço do vídeo: leva os ajustes se o trecho mudar
        "mapa": {"ini": r["ini"], "blocos": blocos_r},
        "ajustes": levar_ajustes(antigo, r["ini"], blocos_r, dur_final),
        **{k: v for k, v in antigo.items() if k in ("legenda",)},
    }
    aplicar_ajustes(corte)
    (pasta / "corte.json").write_text(json.dumps(corte, ensure_ascii=False, indent=1), encoding="utf-8")
    aj = corte["ajustes"]
    print(f"\nPRONTO: {rel(pasta / 'corte.json')}")
    print(f"  {W}x{H} · {corte['duracao']:.1f} s (era {dur_real:.1f} s) · {len(segmentos)} enquadramentos · {len(leg)} palavras")
    if aj:
        print(f"  ajustes à mão mantidos: {len(aj.get('enquadramento', []))} enquadramento(s), "
              f"{len(aj.get('palavras', {}))} palavra(s), capa {'sim' if 'capa' in aj else 'não'}")


# ---------- zoom dinâmico ----------

def zoom_dinamico(blocos, segmentos, niveis, duracao, gancho=3.0):
    """Onde dar zoom: (1) "pulo" de zoom em cada corte de pausa (esconde o corte seco, como nos canais
    de cortes grandes); (2) aproximação rápida nos picos de volume (risada, grito, frase forte)."""
    import numpy as np
    trocas = {round(s["de"], 2) for s in segmentos}
    pulos, base = [], 0.0
    for a, b in blocos[:-1]:
        base += b - a
        # não no gancho (o começo fica parado: pulo logo de cara dava vontade de pular o vídeo, dono 15/12)
        # e não onde a câmera já troca de tomada
        if base > gancho and all(abs(base - x) > 0.3 for x in trocas):
            pulos.append(round(base, 2))
    passo, db = niveis
    enfases = []
    if len(db):
        limite = max(float(np.percentile(db, 93)), float(np.median(db)) + 8)
        ordem = np.argsort(db)[::-1]
        for k in ordem:
            if db[k] < limite or len(enfases) >= max(1, int(duracao / 8)):
                break
            t = k * passo
            if t < gancho or t > duracao - 1.5:
                continue
            if all(abs(t - e) >= 5 for e in enfases):
                enfases.append(round(float(t), 2))
    return {"pulos": pulos, "enfases": sorted(enfases)}


# ---------- checar (antes da Renata) ----------

def checar(a):
    """Confere sozinho o que dá para conferir sem token e grava checagem.md em cada pasta.
    A Renata lê só esse resumo em vez de caçar erro na legenda inteira."""
    for pasta in [Path(x).resolve() for x in a.pastas]:
        problemas, avisos = [], []
        r = ler_roteiro(pasta)
        corte = json.loads((pasta / "corte.json").read_text(encoding="utf-8")) if (pasta / "corte.json").exists() else None
        if not corte:
            problemas.append("falta o corte.json (o Edu não rodou o montar)")
        else:
            pal = corte["palavras"]
            # palavras de que o Whisper não tem certeza (provável erro de transcrição)
            for k, w in enumerate(pal):
                if w.get("p", 1.0) < 0.45 and len(w["texto"]) > 2:
                    ctx = " ".join(x["texto"] for x in pal[max(0, k - 3): k + 4])
                    avisos.append(f'palavra duvidosa "{w["texto"]}" em {w["inicio"]:.1f} s (certeza {w["p"]:.0%}): ...{ctx}...')
            # nome próprio que só aparece uma vez no episódio inteiro: costuma ser palavra mal ouvida ("Moura" por "amor")
            try:
                ep = carregar_palavras(RAIZ / r["episodio_pasta"])
                vezes, comeca_frase = {}, {}
                for j, x in enumerate(ep):
                    t = limpar(x["t"]).lower()
                    vezes[t] = vezes.get(t, 0) + 1
                    comeca_frase[t] = j == 0 or ep[j - 1]["t"].rstrip().endswith((".", "?", "!", "…"))
                for k, w in enumerate(pal):
                    tx = w["texto"]
                    if k and tx[:1].isupper() and len(tx) > 2 and 0.45 <= w.get("p", 1.0) < 0.9 \
                            and vezes.get(tx.lower(), 0) <= 1 and not comeca_frase.get(tx.lower(), False):
                        ctx = " ".join(x["texto"] for x in pal[max(0, k - 3): k + 4])
                        avisos.append(f'nome que só aparece aqui no episódio: "{tx}" em {w["inicio"]:.1f} s '
                                      f'(certeza {w["p"]:.0%}); confira se não é outra palavra: ...{ctx}...')
            except Exception:
                pass
            # muito tempo sem legenda
            marcas = [0.0] + [x for w in pal for x in (w["inicio"], w["fim"])] + [corte["duracao"]]
            for k in range(0, len(marcas) - 1, 2):
                if marcas[k + 1] - marcas[k] > 4:
                    avisos.append(f"{marcas[k + 1] - marcas[k]:.1f} s sem legenda (de {marcas[k]:.1f} a {marcas[k + 1]:.1f} s)")
            if not r["gancho"]:
                problemas.append("roteiro sem gancho (- Na tela:)")
        # vídeo e capa
        video = pasta / "video.mp4"
        if not video.exists():
            problemas.append("falta o video.mp4")
        else:
            info = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height:format=duration",
                                              "-of", "json", str(video)], capture_output=True, text=True).stdout)
            v = next((s for s in info["streams"] if s["codec_type"] == "video"), {})
            if (v.get("width"), v.get("height")) != (1080, 1920):
                problemas.append(f"vídeo em {v.get('width')}x{v.get('height')}, não 1080x1920")
            if not any(s["codec_type"] == "audio" for s in info["streams"]):
                problemas.append("vídeo sem áudio")
            dur = float(info["format"]["duration"])
            if corte and abs(dur - corte["duracao"]) > 0.6:
                problemas.append(f"vídeo com {dur:.1f} s, mas o corte.json diz {corte['duracao']:.1f} s")
            if dur > 95:
                avisos.append(f"corte longo: {dur:.0f} s")
        if not (pasta / "capa.jpg").exists():
            avisos.append("falta a capa.jpg")
        # post
        post = (pasta / "post.md").read_text(encoding="utf-8") if (pasta / "post.md").exists() else ""
        if not post:
            problemas.append("falta o post.md")
        else:
            if r["link"] not in post:
                problemas.append("o post não tem o link do episódio completo")
            if "corte do" not in post.lower():
                problemas.append('o post não tem o crédito ("Corte do <podcast>")')
            sem_checklist = "\n".join(l for l in post.splitlines() if not l.lstrip().startswith("- ["))
            if re.search(r"#publi|shopee\.|tiktok\.com/shop|s\.shopee|amzn\.|mercadolivre", sem_checklist, re.I):
                problemas.append("o post tem link de loja ou #publi")
            blocos = re.split(r"^## ", post, flags=re.M)
            for b in blocos:
                tags = re.findall(r"(?<![\w/])#[\wÀ-ÿ]+", b.split("**Legenda alternativa")[0])
                if b.startswith("TikTok") and not 6 <= len(set(tags)) <= 8:
                    avisos.append(f"TikTok com {len(set(tags))} hashtags (o combinado é 6 a 8)")
                if b.startswith("Instagram") and len(set(tags)) != 5:
                    avisos.append(f"Instagram com {len(set(tags))} hashtags (o combinado é 5)")
        linhas = [f"# Checagem automática — {pasta.name}", "",
                  f"resultado: {'PROBLEMA' if problemas else 'ok'}", "", "## Problemas (bloqueiam)"]
        linhas += [f"- {x}" for x in problemas] or ["- nenhum"]
        linhas += ["", "## Avisos (a Renata decide)"]
        linhas += [f"- {x}" for x in avisos] or ["- nenhum"]
        (pasta / "checagem.md").write_text("\n".join(linhas) + "\n", encoding="utf-8")
        print(f"{pasta.name}: {'PROBLEMA' if problemas else 'ok'} · {len(problemas)} problema(s), {len(avisos)} aviso(s)")


# ---------- principal ----------

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("listar"); p.add_argument("url"); p.add_argument("--n", type=int, default=12); p.set_defaults(f=listar)
    p = sub.add_parser("preparar"); p.add_argument("url"); p.add_argument("--modelo", default=MODELO_PADRAO)
    p.add_argument("--tudo", action="store_true"); p.add_argument("--refazer", action="store_true")
    p.set_defaults(f=preparar)
    p = sub.add_parser("escolher"); p.add_argument("pasta"); p.add_argument("numeros"); p.add_argument("--data")
    p.add_argument("--abertura", type=int, help="nº do trecho que abre com o melhor momento (teste, opcional)")
    p.set_defaults(f=escolher)
    p = sub.add_parser("montar"); p.add_argument("pasta"); p.add_argument("--rebaixar", action="store_true")
    p.add_argument("--sem-ritmo", action="store_true")
    p.set_defaults(f=montar)
    p = sub.add_parser("aplicar"); p.add_argument("pastas", nargs="+"); p.set_defaults(f=aplicar)
    p = sub.add_parser("checar"); p.add_argument("pastas", nargs="+"); p.set_defaults(f=checar)
    p = sub.add_parser("sobras"); p.set_defaults(f=sobras)
    a = ap.parse_args()
    if not shutil.which("ffmpeg"):
        falhar("ffmpeg não encontrado")
    a.f(a)


if __name__ == "__main__":
    main()
