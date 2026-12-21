"""NUSA TV untuk PC Desktop.

Aplikasi jendela sendiri (tanpa bilah alamat dan tanpa tab) yang menjalankan mesin web
NUSA TV dari komputer ini, dengan database channel yang sama dengan aplikasi lain.

    python apps/desktop/nusatv_desktop.py              buka jendela NUSA TV
    python apps/desktop/nusatv_desktop.py --fullscreen buka langsung layar penuh (F11)
    python apps/desktop/nusatv_desktop.py --check      cek berkas tanpa membuka jendela
    python apps/desktop/nusatv_desktop.py --smoke      uji muat halaman tanpa jendela

Jendela memakai Microsoft Edge (sudah ada di Windows 10/11) atau Chrome dalam mode
aplikasi. Profil, pengaturan, dan Daftar Saya tersimpan di folder profil pengguna,
jadi tidak hilang saat aplikasi ditutup. Pintasan: F11 layar penuh, F5 muat ulang.
"""

import argparse
import functools
import http.server
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import threading
import urllib.request

JUDUL = "NUSA TV - Devizcomp TV Channel"


def akar_berkas():
    """Folder yang berisi web/ dan data/. Saat dibungkus jadi .exe, berkas ada di folder sementara PyInstaller."""
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return sys._MEIPASS
    sini = os.path.dirname(os.path.abspath(__file__))
    return os.path.dirname(os.path.dirname(sini))


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript; charset=utf-8",
        ".mjs": "text/javascript; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".webmanifest": "application/manifest+json; charset=utf-8",
        ".svg": "image/svg+xml",
    }

    def log_message(self, *args):
        pass

    def end_headers(self):
        # Selalu ambil versi terbaru saat F5, jangan pakai salinan lama.
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


def mulai_server(akar):
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
    handler = functools.partial(Handler, directory=akar)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", port), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, port


def cari_peramban():
    """Kembalikan (jenis, path) peramban berbasis Chromium yang bisa mode aplikasi."""
    kandidat = []
    if os.environ.get("NUSATV_BROWSER"):
        kandidat.append(("chrome", os.environ["NUSATV_BROWSER"]))
    pf = os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)")
    pf64 = os.environ.get("ProgramFiles", r"C:\Program Files")
    lokal = os.environ.get("LOCALAPPDATA", "")
    kandidat += [
        ("edge", os.path.join(pf, "Microsoft", "Edge", "Application", "msedge.exe")),
        ("edge", os.path.join(pf64, "Microsoft", "Edge", "Application", "msedge.exe")),
        ("chrome", os.path.join(pf64, "Google", "Chrome", "Application", "chrome.exe")),
        ("chrome", os.path.join(pf, "Google", "Chrome", "Application", "chrome.exe")),
        ("chrome", os.path.join(lokal, "Google", "Chrome", "Application", "chrome.exe")),
        ("brave", os.path.join(pf64, "BraveSoftware", "Brave-Browser", "Application", "brave.exe")),
    ]
    for jenis, path in kandidat:
        if path and os.path.isfile(path):
            return jenis, path
    for nama in ("msedge", "chrome", "brave", "chromium"):
        ketemu = shutil.which(nama)
        if ketemu:
            return nama, ketemu
    return None, None


def ukuran_jendela():
    """Ukuran jendela dalam satuan logis Windows (DIP) supaya pas dengan area layar.

    Edge/Chrome menganggap --window-size dalam DIP; pada skala tampilan 125% angka itu
    dikali 1,25 menjadi piksel fisik. Karena itu ukuran fisik area kerja dibagi skala DPI dulu.
    """
    try:
        import ctypes
        from ctypes import wintypes

        class RECT(ctypes.Structure):
            _fields_ = [("left", wintypes.LONG), ("top", wintypes.LONG), ("right", wintypes.LONG), ("bottom", wintypes.LONG)]

        # Tanpa ini proses yang tidak DPI-aware hanya melihat ukuran dan DPI virtual (96).
        try:
            ctypes.windll.shcore.SetProcessDpiAwareness(2)  # PER_MONITOR_DPI_AWARE
        except Exception:
            try:
                ctypes.windll.user32.SetProcessDPIAware()
            except Exception:
                pass
        area = RECT()
        if not ctypes.windll.user32.SystemParametersInfoW(48, 0, ctypes.byref(area), 0):  # SPI_GETWORKAREA
            return None
        try:
            dpi = ctypes.windll.user32.GetDpiForSystem()
        except Exception:
            dpi = 96
        if not dpi or dpi < 72:
            dpi = 96
        lebar = int((area.right - area.left) * 96 / dpi * 0.985)
        tinggi = int((area.bottom - area.top) * 96 / dpi * 0.985)
        return max(800, lebar), max(560, tinggi)
    except Exception:
        return None


def folder_profil():
    dasar = os.environ.get("LOCALAPPDATA") or os.environ.get("APPDATA") or tempfile.gettempdir()
    path = os.path.join(dasar, "NUSA TV", "profil")
    os.makedirs(path, exist_ok=True)
    return path


def daftar_wajib():
    return [
        os.path.join("web", "index.html"),
        os.path.join("web", "tv-langsung.html"),
        os.path.join("web", "channel.html"),
        os.path.join("web", "akun.html"),
        os.path.join("web", "masuk.html"),
        os.path.join("web", "src", "inti.js"),
        os.path.join("data", "channels", "index.json"),
        os.path.join("data", "channels", "by-country", "ID.json"),
    ]


def cek(akar):
    """Pemeriksaan cepat tanpa jendela: semua berkas inti ada dan bisa dilayani."""
    hilang = [p for p in daftar_wajib() if not os.path.isfile(os.path.join(akar, p))]
    if hilang:
        print("Berkas belum lengkap:", ", ".join(hilang))
        print("Jalankan dulu: node tools/fetch-channels.mjs")
        return 1
    server, port = mulai_server(akar)
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/web/index.html", timeout=10) as r:
            isi = r.read().decode("utf-8", "replace")
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/data/channels/index.json", timeout=10) as r:
            data = r.read().decode("utf-8", "replace")
        if "NUSA TV" not in isi or '"negara"' not in data:
            print("Isi halaman atau database tidak dikenali.")
            return 1
        print(f"OK: server lokal siap, {len(data)} bita database terbaca.")
        return 0
    finally:
        server.shutdown()


def smoke(akar, peramban):
    """Muat halaman tanpa jendela lalu simpan tangkapan layar untuk diperiksa."""
    jenis, path = peramban
    server, port = mulai_server(akar)
    keluar = os.path.join(tempfile.gettempdir(), "nusatv-desktop-smoke.png")
    try:
        perintah = [
            path,
            "--headless=new",
            "--disable-gpu",
            "--no-first-run",
            "--hide-scrollbars",
            "--mute-audio",
            f"--user-data-dir={os.path.join(tempfile.gettempdir(), 'nusatv-smoke-profil')}",
            "--window-size=1440,900",
            "--virtual-time-budget=9000",
            f"--screenshot={keluar}",
            f"http://127.0.0.1:{port}/web/index.html",
        ]
        hasil = subprocess.run(perintah, capture_output=True, timeout=90)
        if os.path.isfile(keluar) and os.path.getsize(keluar) > 20000:
            print(f"SMOKE OK: {keluar} ({os.path.getsize(keluar)} bita)")
            return 0
        print("SMOKE GAGAL:", hasil.stderr.decode("utf-8", "replace")[-400:])
        return 1
    finally:
        server.shutdown()


def main():
    ap = argparse.ArgumentParser(description="NUSA TV Desktop")
    ap.add_argument("--check", action="store_true", help="cek berkas lalu keluar tanpa membuka jendela")
    ap.add_argument("--smoke", action="store_true", help="uji muat halaman tanpa jendela lalu keluar")
    ap.add_argument("--fullscreen", action="store_true", help="buka langsung layar penuh")
    arg = ap.parse_args()

    akar = akar_berkas()
    if arg.check:
        return cek(akar)

    peramban = cari_peramban()
    if not peramban[0]:
        print("Microsoft Edge atau Google Chrome tidak ditemukan. Pasang salah satunya, lalu coba lagi.")
        return 1
    if arg.smoke:
        return smoke(akar, peramban)

    jenis, path = peramban
    server, port = mulai_server(akar)
    url = f"http://127.0.0.1:{port}/web/index.html"
    argumen = [
        path,
        f"--app={url}",
        f"--user-data-dir={folder_profil()}",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-features=Translate,msEdgeTranslate",
        "--lang=id",
    ]
    if jenis == "edge":
        argumen.append("--app-title-bar-style=default")
    if arg.fullscreen:
        argumen.append("--start-fullscreen")
    else:
        # Utamakan jendela maksimalkan; ukuran cadangan dihitung dari area layar supaya
        # tetap pas dengan skala tampilan Windows 100%, 125%, maupun 150%.
        argumen.append("--start-maximized")
        ukuran = ukuran_jendela()
        if ukuran:
            argumen += [f"--window-size={ukuran[0]},{ukuran[1]}", "--window-position=0,0"]
    # Jangan teruskan variabel yang bisa mengganggu mode aplikasi.
    env = os.environ.copy()
    for nama in ("ELECTRON_RUN_AS_NODE", "CHROME_CRASHPAD_PIPE_NAME"):
        env.pop(nama, None)
    try:
        proses = subprocess.Popen(argumen, env=env)
        proses.wait()
    except KeyboardInterrupt:
        try:
            proses.terminate()
        except Exception:
            pass
    finally:
        server.shutdown()
    return 0


if __name__ == "__main__":
    sys.exit(main())
