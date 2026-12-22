"""v7 typeface exploration for the Devizcomp Tally C lockup (white wordmark / red mark)."""
import os, sys, subprocess, time
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
V6 = os.path.join(os.path.dirname(HERE), "v6")
V5 = os.path.join(os.path.dirname(HERE), "v5")
V4 = os.path.join(os.path.dirname(HERE), "v4")
for p in (V4, V5, V6):
    sys.path.insert(0, p)
from type import Face
import make_tally as T

EX = os.path.join(HERE, "explore")
os.makedirs(EX, exist_ok=True)
INK = "#101012"; WHITE = "#FFFFFF"; RED = "#FF5B36"; MUTED = "rgba(255,255,255,0.62)"
DESC = Face("SpaceGrotesk.ttf", {"wght": 600})
C_BOX = (28.0, 28.0, 228.0, 228.0)
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
PROF = r"C:\Users\Hi\AppData\Local\Temp\opencode\chrome-prof-v7"


def c_mark():
    return (f'<path d="{T.c_ring(40)}" fill="{RED}"/>\n'
            f'<circle cx="168" cy="128" r="24" fill="{WHITE}"/>')


def lockup_svg(word, size=104, skew=0.0, desc=("TV CHANNEL", 23, 0.36)):
    W, H = 1200, 320
    d, _, bb, pl = word.shape("DEVIZCOMP", size, 0.0, 0, 0, detail=True)
    ink_w = bb[2] - bb[0]
    x0box, y0box, x1box, y1box = C_BOX
    ink_h = y1box - y0box
    ms = 150.0 / ink_h
    mw = (x1box - x0box) * ms
    gap = 48.0
    total = mw + gap + ink_w
    x0 = (W - total) / 2
    baseline = 176.0
    cap_top = baseline + bb[1] * size / 1000.0
    cap_bot = baseline + bb[3] * size / 1000.0
    mark_top = (cap_top + cap_bot) / 2 - 75.0
    tx = x0 + mw + gap - bb[0]
    parts = [f'<g transform="translate({x0 - x0box * ms:.2f},{mark_top - y0box * ms:.2f}) scale({ms:.5f})">\n{c_mark()}\n</g>']
    if skew:
        # skew around the baseline so letters lean right while sitting on the same baseline
        parts.append(f'<g transform="translate({tx:.2f},{baseline:.2f}) skewX({skew}) translate(0,0)">'
                     f'<path d="{d}" fill="{WHITE}"/></g>')
    else:
        parts.append(f'<path d="{d}" fill="{WHITE}" transform="translate({tx:.2f},{baseline:.2f})"/>')
    desc_x = tx + bb[0] + 2
    dd, dw, db = DESC.shape(desc[0], desc[1], desc[2], desc_x, baseline + 62)
    parts.append(f'<path d="{dd}" fill="{MUTED}"/>')
    rx0 = desc_x
    rx1 = tx + bb[2] - 2
    rule_y = baseline + 82
    acc = min(48.0, (rx1 - rx0) * 0.22)
    parts.append(f'<rect x="{rx0:.2f}" y="{rule_y:.2f}" width="{rx1 - rx0 - acc:.2f}" height="3" fill="{WHITE}"/>')
    parts.append(f'<rect x="{rx1 - acc:.2f}" y="{rule_y:.2f}" width="{acc:.2f}" height="3" fill="{RED}"/>')
    bg = f'<rect width="{W}" height="{H}" fill="{INK}"/>\n'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">\n'
            f'<title>Devizcomp Tally C lockup - type explore</title>\n{bg}{chr(10).join(parts)}\n</svg>\n')


def render(name, w=1200, h=320, scale=1.0):
    svg = os.path.join(EX, name + ".svg")
    png = os.path.join(EX, name + ".png")
    if os.path.exists(png):
        os.remove(png)
    args = [CHROME, "--headless=new", "--disable-gpu", "--no-first-run", "--user-data-dir=" + PROF,
            "--hide-scrollbars", f"--force-device-scale-factor={scale}", f"--window-size={w},{h}",
            "--screenshot=" + png, "file:///" + svg.replace("\\", "/")]
    subprocess.run(args, capture_output=True, timeout=120)
    for _ in range(60):
        if os.path.exists(png) and os.path.getsize(png) > 60:
            return Image.open(png).convert("RGB")
        time.sleep(0.25)
    raise RuntimeError("render failed " + svg)


CANDS = [
    ("a-archivo", "Archivo 800 / wdth 118  (versi lama)", Face("Archivo.ttf", {"wght": 800, "wdth": 118}), 0.0),
    ("b-sora", "Sora 800", Face("Sora.ttf", {"wght": 800}), 0.0),
    ("c-outfit", "Outfit 800", Face("Outfit.ttf", {"wght": 800}), 0.0),
    ("d-barlow", "Barlow ExtraBold", Face("Barlow-ExtraBold.ttf"), 0.0),
    ("e-saira", "Saira 800 / wdth 100", Face("Saira.ttf", {"wght": 800, "wdth": 100}), 0.0),
    ("f-space", "Space Grotesk 700", Face("SpaceGrotesk.ttf", {"wght": 700}), 0.0),
    ("g-outfit-lean", "Outfit 800, lean 9 deg", Face("Outfit.ttf", {"wght": 800}), -9.0),
    ("h-barlow-lean", "Barlow ExtraBold, lean 8 deg", Face("Barlow-ExtraBold.ttf"), -8.0),
]

if __name__ == "__main__":
    ims = []
    for key, label, face, skew in CANDS:
        open(os.path.join(EX, key + ".svg"), "w", encoding="utf-8", newline="\n").write(lockup_svg(face, skew=skew))
        ims.append((label, render(key, scale=1.25)))
    W = 1500
    rowh = 440
    board = Image.new("RGB", (W, rowh * len(ims) + 20), "#101012")
    d = ImageDraw.Draw(board)
    f = ImageFont.truetype(r"C:\Windows\Fonts\segoeuib.ttf", 22)
    y = 10
    for label, im in ims:
        d.text((30, y + 2), label, font=f, fill="#8B8C91")
        board.paste(im, (0, y + 30))
        y += rowh
    board.save(os.path.join(HERE, "font-explore.png"))
    print("ok")
