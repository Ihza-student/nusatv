"""Devizcomp v7 - Tally C, white wordmark + red mark with white dot.
Typeface: Outfit ExtraBold, 9 degree forward lean (simple + dynamic), all text as outlines.
"""
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__))
V5 = os.path.join(os.path.dirname(HERE), "v5")
V4 = os.path.join(os.path.dirname(HERE), "v4")
sys.path.insert(0, V4)
sys.path.insert(0, V5)
from type import Face
import make_tally as T

OUT = os.path.join(HERE, "svg")
PNG = os.path.join(HERE, "png")
os.makedirs(OUT, exist_ok=True)
os.makedirs(PNG, exist_ok=True)

INK = "#101012"
WHITE = "#FFFFFF"
RED = "#FF5B36"
RED_PRINT = "#F4512C"
MUTED = "rgba(255,255,255,0.62)"

WORD = Face("Outfit.ttf", {"wght": 800})
DESC = Face("Outfit.ttf", {"wght": 600})
LEAN = -9.0
TAN = math.tan(math.radians(abs(LEAN)))

C_BOX = (28.0, 28.0, 228.0, 228.0)


def svg_doc(w, h, body, title, bg=None):
    b = f'<rect width="{w}" height="{h}" fill="{bg}"/>\n' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" '
            f'role="img" aria-labelledby="title">\n<title id="title">{title}</title>\n{b}{body}\n</svg>\n')


def write(name, s):
    with open(os.path.join(OUT, name), "w", encoding="utf-8", newline="\n") as f:
        f.write(s)


def c_mark(red=RED, accent=WHITE):
    return (f'<path d="{T.c_ring(40)}" fill="{red}"/>\n'
            f'<circle cx="168" cy="128" r="24" fill="{accent}"/>')


def symbol(name, red, accent, bg=None):
    write(name, svg_doc(256, 256, c_mark(red, accent), "Devizcomp Tally C symbol", bg))


def word_metrics(text, size):
    d, _, bb, pl = WORD.shape(text, size, 0.0, 0, 0, detail=True)
    ink_w = bb[2] - bb[0]
    shift = -bb[1] * TAN                      # upper part leans right
    vis_w = ink_w + shift
    return d, bb, ink_w, shift, vis_w


def lockup(name, bg=None, descriptor="TV CHANNEL"):
    W, H = 1200, 320
    size = 104
    d, bb, ink_w, shift, vis_w = word_metrics("DEVIZCOMP", size)
    x0box, y0box, x1box, y1box = C_BOX
    ink_h = y1box - y0box
    ms = 150.0 / ink_h
    mw = (x1box - x0box) * ms
    gap = 46.0
    total = mw + gap + vis_w
    x0 = (W - total) / 2
    baseline = 176.0
    cap_top = baseline + bb[1] * size / 1000.0
    cap_bot = baseline + bb[3] * size / 1000.0
    mark_top = (cap_top + cap_bot) / 2 - 75.0
    tx = x0 + mw + gap - bb[0]
    parts = [f'<g transform="translate({x0 - x0box * ms:.2f},{mark_top - y0box * ms:.2f}) scale({ms:.5f})">\n{c_mark()}\n</g>']
    parts.append(f'<g transform="translate({tx:.2f},{baseline:.2f}) skewX({LEAN})">'
                 f'<path d="{d}" fill="{WHITE}"/></g>')
    desc_x = tx + bb[0] + 2
    dd, dw, db = DESC.shape(descriptor, 23, 0.36, desc_x, baseline + 62)
    parts.append(f'<path d="{dd}" fill="{MUTED}"/>')
    rx0 = desc_x
    rx1 = tx + bb[2] + shift - 2
    rule_y = baseline + 82
    acc = min(48.0, (rx1 - rx0) * 0.22)
    parts.append(f'<rect x="{rx0:.2f}" y="{rule_y:.2f}" width="{rx1 - rx0 - acc:.2f}" height="3" fill="{WHITE}"/>')
    parts.append(f'<rect x="{rx1 - acc:.2f}" y="{rule_y:.2f}" width="{acc:.2f}" height="3" fill="{RED}"/>')
    write(name, svg_doc(W, H, "\n".join(parts), "Devizcomp Tally C lockup (Outfit)", bg))


def square(name, bg=None, mark_px=470, word_size=132, gap=78, descriptor="TV NETWORK"):
    W = H = 1600
    d, bb, ink_w, shift, vis_w = word_metrics("DEVIZCOMP", word_size)
    x0box, y0box, x1box, y1box = C_BOX
    ms = mark_px / (x1box - x0box)
    mw = mark_px
    mh = (y1box - y0box) * ms
    word_h = bb[3] - bb[1]
    block_h = mh + gap + word_h + 104
    top = (H - block_h) / 2
    mark_top = top
    mark_left = (W - mw) / 2
    parts = [f'<g transform="translate({mark_left - x0box * ms:.2f},{mark_top - y0box * ms:.2f}) scale({ms:.5f})">\n{c_mark()}\n</g>']
    baseline = mark_top + mh + gap - bb[1]
    tx = (W - vis_w) / 2 - bb[0]
    parts.append(f'<g transform="translate({tx:.2f},{baseline:.2f}) skewX({LEAN})">'
                 f'<path d="{d}" fill="{WHITE}"/></g>')
    left = tx + bb[0]
    right = tx + bb[2] + shift
    dd, dw, db = DESC.shape(descriptor, 30, 0.34, 0, 0)
    ddx = (W - dw) / 2
    parts.append(f'<path d="{dd}" fill="{MUTED}" transform="translate({ddx:.2f},{baseline + 74:.2f})"/>')
    ry = baseline + 110
    acc = 96
    parts.append(f'<rect x="{left + 2:.2f}" y="{ry:.2f}" width="{right - left - 4 - acc:.2f}" height="4" fill="{WHITE}" opacity="0.92"/>')
    parts.append(f'<rect x="{right - 2 - acc:.2f}" y="{ry:.2f}" width="{acc}" height="4" fill="{RED}"/>')
    write(name, svg_doc(W, H, "\n".join(parts), "Devizcomp Tally C 1:1 brand card (Outfit)", bg))


if __name__ == "__main__":
    symbol("devizcomp-c-mark.svg", RED, WHITE)
    symbol("devizcomp-c-mark-on-dark.svg", RED, WHITE, INK)
    W = 512
    ms = 330.0 / 200.0
    parts = [f'<rect width="512" height="512" fill="{INK}"/>',
             f'<g transform="translate({256 - 128 * ms:.2f},{256 - 128 * ms:.2f}) scale({ms:.5f})">\n{c_mark()}\n</g>']
    write("devizcomp-c-app-icon.svg", svg_doc(W, W, "\n".join(parts), "Devizcomp app icon"))
    lockup("devizcomp-c-lockup-white.svg")
    lockup("devizcomp-c-lockup-white-on-dark.svg", bg=INK)
    square("devizcomp-c-square-dark.svg", bg=INK)
    square("devizcomp-c-square-transparent.svg")
    print("v7 svg written", OUT)
