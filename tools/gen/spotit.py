"""Spot It icon sprites: shared stickers, chroma-keyed to transparent RGBA.

The first 31 entries MUST match the game's symbol indices (src/games/spotit/logic.ts).
"""

from __future__ import annotations

from pathlib import Path

from .chroma import key_out_magenta
from .judge import ask_yes_no
from .nbp import generate

# index-aligned with the emoji list the game logic was built on
ICONS = [
    ("dog", "a puppy standing side-on with its wagging tail up and a floppy ear"),
    ("cat", "a sitting orange cat with a long upright tail and pointed ears"),
    ("lion", "a lion standing side-on with a big mane and tufted tail"),
    ("frog", "a green frog squatting front-on with webbed feet and bent hind legs"),
    ("panda", "a sitting panda with its arms and feet outstretched"),
    ("fox", "a side-on orange fox with a bushy tail and pointed ears"),
    ("monkey", "a seated monkey with arms out and a long curled tail"),
    ("pig", "a side-on pink pig with four legs, a round snout and curly tail"),
    ("rabbit", "a white rabbit face with long ears"),
    ("koala", "a grey koala face"),
    ("unicorn", "a magical unicorn head with rainbow mane"),
    ("octopus", "a friendly teal-blue octopus"),
    ("crab", "a red crab with big claws"),
    ("fish", "a colorful tropical fish"),
    ("butterfly", "a butterfly with orange wings"),
    ("ladybug", "a red ladybug with black dots"),
    ("blossom", "a pink cherry blossom flower with five distinct petals and a long stem with two leaves"),
    ("sunflower", "a bright yellow sunflower"),
    ("apple", "a red apple with a tall stem and one leaf angled to the side"),
    ("banana", "a yellow banana"),
    ("strawberry", "a red strawberry"),
    ("pizza", "a slice of cheese pizza"),
    ("icecream", "an ice cream cone with a pink scoop"),
    ("balloon", "a red party balloon on a string"),
    ("car", "a little red car"),
    ("plane", "a small blue airplane"),
    ("rocket", "a cartoon space rocket"),
    ("soccer", "a black and white soccer ball"),
    ("rainbow", "a rainbow with two small clouds"),
    ("star", "a golden five-pointed star with a smiling face, classic star shape with correct proportions (as tall as it is wide)"),
    ("gift", "a tall wrapped gift box with a big bow and two trailing ribbons"),
    # Supplemental stickers do not participate in the order-5 Spot It deck.
    ("grapes", "a bunch of purple grapes"),
    ("carrot", "an orange carrot with a green leafy top"),
    ("bread", "a long loaf of crusty bread"),
    ("train", "a cheerful little steam train engine"),
    ("teddy", "a soft brown teddy bear toy with a red bow and stitched paws"),
]

def _touches_edge(img, tol: int = 6) -> bool:
    """True if non-magenta artwork reaches the native canvas border — the
    sticker would be flush-cut with no die-cut outline on that side."""
    import numpy as np
    rgb = np.asarray(img.convert("RGB"), np.int16)
    border = np.concatenate([rgb[0, :], rgb[-1, :], rgb[:, 0], rgb[:, -1],
                             rgb[1, :], rgb[-2, :], rgb[:, 1], rgb[:, -2]])
    bg = np.median(border, axis=0)
    for edge in (rgb[:tol, :], rgb[-tol:, :], rgb[:, :tol], rgb[:, -tol:]):
        if (np.abs(edge - bg).sum(-1) > 120).mean() > 0.004:
            return True
    return False


STYLE = (
    "Cheerful cartoon sticker for a toddler's game, bold black outline, flat "
    "bright colors, thick white sticker border, centered, fills most of the "
    "frame but with clear magenta margin on ALL sides (nothing touching the "
    "image edges), on a plain solid bright magenta background (#FF00FF). "
    "Children's book style. No text, no watermark, single object only."
)


def gen_icon(name: str, desc: str, out_dir: Path, attempts: int = 3) -> bool:
    out = out_dir / f"{name}.png"
    if out.exists():
        return True
    for i in range(attempts):
        # Key at NBP's native resolution — resizing to a square first would
        # squash the sticker (native output is ~1.8:1).
        img = generate(f"{desc}. {STYLE}", None)
        if _touches_edge(img):
            print(f"  {name}: artwork touches the render edge (flush-cut), retry {i + 1}")
            continue
        sprite, coverage = key_out_magenta(img, out_size=256)
        if not (0.15 <= coverage <= 0.98):
            print(f"  {name}: coverage {coverage:.2f} out of range, retry {i + 1}")
            continue
        if not ask_yes_no(
            f"Is this a single cartoon {desc.split(',')[0]} sticker on a transparent/plain background, suitable for a children's game?",
            [sprite],
        ):
            print(f"  {name}: judge rejected, retry {i + 1}")
            continue
        sprite.save(out)
        print(f"  icon OK: {name} (coverage {coverage:.2f})")
        return True
    print(f"  FAIL icon {name} after {attempts} attempts")
    return False
