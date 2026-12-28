# Author: ArslanML-Dev
# Project: Yatranama
"""Records hero.html as docs/assets/hero.webp, a still (hero.jpg) and the social preview.

    npm i --no-save @fontsource/cormorant-garamond
    pip install playwright pillow && playwright install chromium
    python scripts/readme/hero.py "Yatranama"

If the app is ever renamed, pass the new name.
"""
import io
import os
import sys
from pathlib import Path
from urllib.parse import quote

from PIL import Image
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "docs" / "assets"
FRAMES = 96  # one day; it rests on evening, night, dawn and day
name = sys.argv[1] if len(sys.argv) > 1 else "Yatranama"


def shot(page) -> Image.Image:
    return Image.open(io.BytesIO(page.screenshot())).convert("RGB")


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
    page = browser.new_page(viewport={"width": 1280, "height": 560})
    page.goto(f"{(HERE / 'hero.html').as_uri()}?name={quote(name)}")
    page.evaluate("document.fonts.ready.then(() => 1)")
    page.wait_for_timeout(500)
    frames = []
    for i in range(FRAMES):
        page.evaluate("(u) => draw(u)", i / FRAMES)
        frames.append(shot(page))
    page.set_viewport_size({"width": 1280, "height": 640})
    page.evaluate("draw(0)")
    shot(page).save(OUT / "social-preview.png")
    browser.close()

rest = FRAMES // 4
frames[0].save(OUT / "hero.jpg", quality=88)
frames[0].save(OUT / "hero.webp", save_all=True, append_images=frames[1:], loop=0, quality=66, method=4,
               duration=[1800 if i % rest == 0 else 90 for i in range(FRAMES)])
