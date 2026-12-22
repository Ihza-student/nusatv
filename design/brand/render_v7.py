import os, subprocess, time
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SVG = os.path.join(HERE, "svg")
PNG = os.path.join(HERE, "png")
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
PROF = r"C:\Users\Hi\AppData\Local\Temp\opencode\chrome-prof-v7-final"


def render(name, w, h, out_png, transparent=True, scale=1):
    src = os.path.join(SVG, name)
    dst = os.path.join(PNG, out_png)
    if os.path.exists(dst):
        os.remove(dst)
    args = [CHROME, "--headless=new", "--disable-gpu", "--no-first-run", "--user-data-dir=" + PROF,
            "--hide-scrollbars", f"--force-device-scale-factor={scale}", f"--window-size={w},{h}"]
    if transparent:
        args.append("--default-background-color=00000000")
    args += ["--screenshot=" + dst, "file:///" + src.replace("\\", "/")]
    subprocess.run(args, capture_output=True, timeout=120)
    for _ in range(60):
        if os.path.exists(dst) and os.path.getsize(dst) > 60:
            return Image.open(dst).size
        time.sleep(0.25)
    raise RuntimeError("render failed " + src)


if __name__ == "__main__":
    os.makedirs(PNG, exist_ok=True)
    print(render("devizcomp-c-mark.svg", 512, 512, "devizcomp-c-mark-512.png"))
    print(render("devizcomp-c-mark-on-dark.svg", 512, 512, "devizcomp-c-mark-dark-512.png", transparent=False))
    print(render("devizcomp-c-lockup-white.svg", 1200, 320, "devizcomp-c-lockup-white-2400.png", scale=2))
    print(render("devizcomp-c-lockup-white-on-dark.svg", 1200, 320, "devizcomp-c-lockup-white-dark-2400.png", transparent=False, scale=2))
    print(render("devizcomp-c-square-dark.svg", 1600, 1600, "devizcomp-c-square-dark-1600.png", transparent=False))
    print(render("devizcomp-c-square-transparent.svg", 1600, 1600, "devizcomp-c-square-transparent-1600.png"))
    print(render("devizcomp-c-app-icon.svg", 512, 512, "devizcomp-c-app-icon-512.png", transparent=False))
    src = Image.open(os.path.join(PNG, "devizcomp-c-app-icon-512.png")).convert("RGBA")
    for s in (16, 32, 48, 180, 192):
        src.resize((s, s), Image.LANCZOS).save(os.path.join(PNG, f"devizcomp-c-favicon-{s}.png"))
    print("done")
