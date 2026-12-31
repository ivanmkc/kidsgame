"""Render the design handbook from the canonical Markdown. Requires Pandoc 3 and installed app fonts."""
import base64
import html
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
FONTS = ROOT / "node_modules/@expo-google-fonts"
TITLE = "Kids Game Box · Design language"
FONT_FILES = [
    ("Baloo", 800, "baloo-2/800ExtraBold/Baloo2_800ExtraBold.ttf"),
    ("Nunito", 600, "nunito/600SemiBold/Nunito_600SemiBold.ttf"),
    ("Nunito", 700, "nunito/700Bold/Nunito_700Bold.ttf"),
]


def uri(file):
    mime = {".jpg": "image/jpeg", ".png": "image/png", ".ttf": "font/ttf"}[file.suffix]
    data = file.read_bytes()
    if data.startswith(b"version https://git-lfs"):
        raise ValueError(f"Fetch Git LFS media first: {file}")
    return f"data:{mime};base64," + base64.b64encode(data).decode()


def figures(match):
    files = re.findall(r'<img src="([^"]+)" alt="([^"]*)"', match[0])
    if not files:
        raise ValueError("Expected an image with alt text")
    items = []
    for name, caption in files:
        items.append(f'<figure><img src="{uri(DOCS / name)}" alt="{caption}">'
                     f'<figcaption aria-hidden="true">{caption}</figcaption></figure>')
    return '<div class="examples">' + "".join(items) + "</div>"


def table_labels(match):
    """Repeat column labels when a narrow screen stacks the cells."""
    table = match[0]
    columns = re.findall(r"<th>(.*?)</th>", table)
    if not columns:
        return table
    labels = iter(columns * (table.count("<td>") // len(columns)))
    return re.sub(r"<td>", lambda _: f'<td data-heading="{next(labels)}">', table)


def control_examples():
    """Static comparison survives printing. A separate toggle shows keyboard behavior."""
    tiles = [
        ("rest", "1 · Ready"),
        ("pressed", "2 · Pressed"),
        ("focused", "3 · Focused"),
        ("picked", "4 · Selected"),
    ]
    samples = "".join(
        f'<div><span aria-hidden="true" class="block {state}">B</span>{caption}</div>'
        for state, caption in tiles
    )
    wood = uri(ROOT / "assets/game/gallery/maple.jpg")
    return f"""
    <div class="specimen" style="--grain:url({wood})">
        <div class="poses">{samples}</div>
        <div class="try">
            <button aria-pressed="false" aria-label="Letter B"
                onclick="this.setAttribute('aria-pressed',this.getAttribute('aria-pressed')==='false'?'true':'false')">
                <span class="block">B</span>
            </button>
            <p><strong>Try the block.</strong> Tap to select, then tap again to clear.
            Use Tab to move the focus outline independently of the check.</p>
        </div>
    </div>"""


def render():
    text = subprocess.check_output([
        "pandoc", "-f", "gfm", "-t", "html5", "--wrap=none",
        str(DOCS / "playroom-design.md"),
    ], text=True)
    style = (DOCS / "playroom/guide.css").read_text()
    for family, weight, filename in FONT_FILES:
        style += f'\n@font-face{{font-family:{family};font-weight:{weight};src:url("{uri(FONTS / filename)}")}}'
    license_text = "\n".join((FONTS / name / "LICENSE_FONT").read_text() for name in ["baloo-2", "nunito"])
    nav, pages = [], []
    sections = re.split(r'(?=<h2 id=")', text)[1:]
    if not sections:
        raise ValueError("No chapters in the handbook")
    for index, section in enumerate(sections, 1):
        anchor, heading = re.search(r'<h2 id="([^"]+)">([^<]+)</h2>', section).groups()
        nav.append(f'<a href="#{anchor}"><b>{index:02}</b>{heading}</a>')
        section = section.replace(f'id="{anchor}"', f'id="label-{anchor}"', 1)
        if anchor == "one-control-in-four-states":
            section = re.sub(r'<p><img src="../assets/game/gallery/maple.jpg" [^\n]+?</p>',
                             lambda _: control_examples(), section)
        section = re.sub(r'<p><img [^\n]+?</p>', figures, section)
        section = re.sub(r'<code>(#[A-F0-9]{6})</code>',
                         r'<code><i style="background:\1"></i>\1</code>', section)
        section = re.sub(r"<table>.*?</table>", table_labels, section, flags=re.S)
        if index == 1:
            section = section.replace("</h2>", '</h2><img class="hero" alt="" src="' +
                                      uri(ROOT / "assets/game/gallery/bell-red.png") + '">', 1)
        pages.append(f'<section id="{anchor}" aria-labelledby="label-{anchor}">'
                     f'<div class="running"><span>Kids Game Box</span>Design language <b>{index:02}</b></div>'
                     f'{section}<footer>Handmade toy theatre <a href="#contents">Contents ↑</a>'
                     f'<span>{index:02} / {len(sections):02}</span></footer></section>')
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{TITLE}</title><style>{style}</style></head>
<body><nav id="contents" aria-label="Contents"><h1>{TITLE}</h1>{''.join(nav)}</nav>
<main>{''.join(pages)}
<details><summary>Typefaces and licenses</summary><pre>{html.escape(license_text)}</pre></details>
</main></body></html>"""


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python tools/render_design_guide.py output.html")
    Path(sys.argv[1]).write_text(render(), encoding="utf-8")
