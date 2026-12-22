import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
PNG = os.path.join(HERE, "png")
FB = r"C:\Windows\Fonts\segoeuib.ttf"
F = r"C:\Windows\Fonts\segoeui.ttf"

W, H = 1600, 980
board = Image.new("RGB", (W, H), "#101012")
d = ImageDraw.Draw(board)
f_t = ImageFont.truetype(FB, 34)
f_s = ImageFont.truetype(F, 20)
f_c = ImageFont.truetype(F, 18)

sq = Image.open(os.path.join(PNG, "devizcomp-c-square-dark-1600.png")).convert("RGB").resize((720, 720), Image.LANCZOS)
board.paste(sq, (60, 120))

lk = Image.open(os.path.join(PNG, "devizcomp-c-lockup-white-2400.png")).convert("RGBA")
lw = 700
lk = lk.resize((lw, int(lk.height * lw / lk.width)), Image.LANCZOS)
card = Image.new("RGB", (760, 300), "#17181B")
card.paste(lk, ((760 - lk.width) // 2, (300 - lk.height) // 2), lk)
board.paste(card, (820, 150))

d.text((820, 500), "FAVICON / APP ICON", font=f_c, fill="#8B8C91")
x = 840
for s, px in [(16, 16), (32, 32), (48, 48), (180, 180)]:
    im = Image.open(os.path.join(PNG, f"devizcomp-c-favicon-{s}.png")).convert("RGB").resize((px, px), Image.LANCZOS)
    board.paste(im, (x, 540 + (180 - px) // 2))
    d.text((x, 740), f"{s} px", font=f_c, fill="#8B8C91")
    x += px + 40

d.text((820, 810), "PALETTE", font=f_c, fill="#8B8C91")
px = 820
for c, name in [("#FFFFFF", "White"), ("#FF5B36", "Red"), ("#101012", "Ink")]:
    d.rectangle([px, 840, px + 64, 904], fill=c, outline="#2A2B30")
    d.text((px + 74, 858), name, font=f_c, fill="#C9C9CE")
    px += 200

d.text((60, 50), "DEVIZCOMP  /  TALLY C  /  OUTFIT LEAN", font=f_t, fill="#FFFFFF")
d.text((820, 80), "Wordmark putih. Monogram merah, titik putih.", font=f_s, fill="#B9B9C0")
d.text((820, 110), "Tipografi: Outfit ExtraBold, miring 9 derajat.", font=f_s, fill="#8B8C91")

board.save(os.path.join(HERE, "devizcomp-v7-board.png"))
print("board ok")
