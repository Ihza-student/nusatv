"""Membuat ikon dan splash Android dari logo Devizcomp di design/brand/png.

    python apps/android/scripts/buat-ikon.py

Dijalankan sekali setiap logo berubah. Hasilnya ditulis ke android/app/src/main/res.
Butuh Pillow (pip install pillow).
"""
from pathlib import Path

from PIL import Image, ImageDraw

sini = Path(__file__).resolve().parent
res = sini.parent / "android" / "app" / "src" / "main" / "res"
brand = sini.parents[2] / "design" / "brand" / "png"

ikon = Image.open(brand / "devizcomp-c-app-icon-512.png").convert("RGBA")
latar = ikon.getpixel((3, 3))[:3]
warna_latar = "#%02X%02X%02X" % latar
print("warna latar logo:", warna_latar)

# Lambang saja (huruf C oranye + titik putih) dengan latar dibuat transparan,
# untuk lapisan depan ikon adaptif Android.
polos = Image.new("RGBA", ikon.size, (0, 0, 0, 0))
px = ikon.load()
px2 = polos.load()
for y in range(ikon.height):
    for x in range(ikon.width):
        r, g, b, a = px[x, y]
        if r > 75 or g > 75 or b > 85:  # bukan latar gelap
            px2[x, y] = (r, g, b, a)
lambang = polos.crop(polos.getbbox())


def bulat(gambar):
    """Potong gambar menjadi lingkaran (untuk ikon bundar)."""
    n = gambar.size[0]
    besar = n * 4
    topeng = Image.new("L", (besar, besar), 0)
    ImageDraw.Draw(topeng).ellipse((0, 0, besar - 1, besar - 1), fill=255)
    topeng = topeng.resize((n, n), Image.LANCZOS)
    hasil = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    hasil.paste(gambar, (0, 0), topeng)
    return hasil


for folder in sorted(res.glob("mipmap-*")):
    if not folder.is_dir() or folder.name.startswith("mipmap-anydpi"):
        continue
    for nama in ("ic_launcher.png", "ic_launcher_round.png", "ic_launcher_foreground.png"):
        berkas = folder / nama
        if not berkas.exists():
            continue
        n = Image.open(berkas).size[0]
        if nama == "ic_launcher.png":
            ikon.resize((n, n), Image.LANCZOS).save(berkas)
        elif nama == "ic_launcher_round.png":
            bulat(ikon.resize((n, n), Image.LANCZOS)).save(berkas)
        else:
            # Ikon adaptif: lambang di tengah, aman dari guntingan bentuk apa pun.
            kanvas = Image.new("RGBA", (n, n), (0, 0, 0, 0))
            target = int(n * 0.56)
            skala = min(target / lambang.width, target / lambang.height)
            ukuran = (max(1, int(lambang.width * skala)), max(1, int(lambang.height * skala)))
            kecil = lambang.resize(ukuran, Image.LANCZOS)
            kanvas.paste(kecil, ((n - ukuran[0]) // 2, (n - ukuran[1]) // 2), kecil)
            kanvas.save(berkas)
    print("ikon:", folder.name)

# Splash: latar gelap NUSA TV + logo Devizcomp di tengah.
lengkap = Image.open(brand / "devizcomp-c-square-dark-1600.png").convert("RGB")
for berkas in sorted(res.glob("drawable*/splash.png")):
    lebar, tinggi = Image.open(berkas).size
    kanvas = Image.new("RGB", (lebar, tinggi), (11, 11, 15))
    tinggi_logo = int(tinggi * (0.60 if tinggi >= lebar else 0.74))
    skala = min(tinggi_logo / lengkap.height, (lebar * 0.62) / lengkap.width)
    ukuran = (max(1, int(lengkap.width * skala)), max(1, int(lengkap.height * skala)))
    kecil = lengkap.resize(ukuran, Image.LANCZOS)
    kanvas.paste(kecil, ((lebar - ukuran[0]) // 2, (tinggi - ukuran[1]) // 2))
    kanvas.save(berkas)
    print("splash:", berkas.parent.name, f"{lebar}x{tinggi}")

# Warna latar ikon adaptif mengikuti latar logo.
(res / "values" / "ic_launcher_background.xml").write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
    f'    <color name="ic_launcher_background">{warna_latar}</color>\n'
    "</resources>\n",
    encoding="utf-8",
)
print("selesai.")
