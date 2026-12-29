"""Playtest a locally served Expo export with Python Playwright and Chromium.

Usage: python tools/check_reading.py http://localhost:3000/kidsgame/
Use a review build, since tools/ship.sh deliberately hides the reading beta.
"""

import argparse
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import Page, sync_playwright

GAMES = (("phonicsdoors", "door"), ("missingletter", "letter"))
SIZES = ((390, 844), (844, 390), (768, 1024), (1024, 768))


def check_layout(page: Page, base: str, output: Path) -> None:
    element = page.get_by_test_id
    page.goto(base)
    element("reading-count-2").click()
    page.reload()
    element("reading-count-2").scroll_into_view_if_needed()
    page.screenshot(path=output / "menu.png")
    for width, height in SIZES:
        page.set_viewport_size({"width": width, "height": height})
        for route, prefix in GAMES:
            page.goto(base + "#/" + route)
            element(prefix + "-2").wait_for()
            for key in ("reading-replay", "back-button", prefix + "-0", prefix + "-2"):
                box = element(key).bounding_box()
                assert box and 0 <= box["x"] <= width + 1 - box["width"], (key, box)
                assert 0 <= box["y"] <= height + 1 - box["height"], (key, box)
            word = "door-0" if prefix == "door" else "reading-word"
            assert len(element(word).text_content()) == 2
            page.screenshot(path=output / f"{route}-{width}.png")
            element("back-button").click()


def check_lockdown(page: Page, base: str) -> None:
    element = page.get_by_test_id
    for hidden in [["missingletter"], ["missingletter", "phonicsdoors"], []]:
        page.evaluate("""hiddenGames => localStorage.setItem("kgb.lockdown.v1",
            JSON.stringify({hiddenGames, hiddenLangs: []}))""", hidden)
        page.reload()
        element("menu-letters").wait_for()
        assert element("reading-count-2").count() == int(len(hidden) != 2)
        if hidden:
            page.goto(base + "#/missingletter")
            element("menu-letters").wait_for()
            assert not element("reading-round").count()
            page.goto(base)


def play(page: Page, base: str, output: Path, route: str, prefix: str, length: int) -> None:
    element = page.get_by_test_id
    page.emulate_media(reduced_motion="reduce" if length == 1 else "no-preference")
    page.evaluate("n => localStorage.setItem('kgb.reading.letters.v1', n)", str(length))
    page.evaluate("localStorage.setItem('kgb.sound.v1', 'muted')")
    page.reload()
    page.goto(base + "#/" + route)
    element("reading-replay").click()
    assert page.evaluate("localStorage.getItem('kgb.sound.v1')") == "on"
    for index in range(6):
        word = "door-0" if prefix == "door" else "reading-word"
        assert len(element(word).text_content()) == length
        if index == 1:
            element("lang-cycle").click()
        assert f"{index} / 6" in element("reading-score").text_content()
        # Try legal choices using only visible controls. This checks transitions
        # and duplicate taps. A listener must verify pronunciation separately.
        for guess in range(3):
            element("reading-replay").click()
            element(f"{prefix}-{guess}").evaluate("el => {for(let i=0;i<20;i++) el.click()}")
            page.wait_for_timeout(100)
            if element("reading-reward").count():
                break
        assert f"{index + 1} / 6" in element("reading-score").text_content()
        if length == 3 and index < 3:
            page.wait_for_timeout(450)
            page.screenshot(path=output / f"{route}-reward-{index}.png")
        element("reading-reward").wait_for(state="hidden")
    element("play-again").click()
    assert "0 / 6" in element("reading-score").text_content()
    element("back-button").click()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url", help="Loopback URL of the exported app")
    parser.add_argument("--output", type=Path, default=Path("reading-captures"))
    parser.add_argument("--chromium", help="Optional local Chromium executable")
    args = parser.parse_args()
    base = args.url.rstrip("/") + "/"
    if urlparse(base).hostname not in {"localhost", "127.0.0.1", "::1"}:
        parser.error("Serve your review export locally.")
    args.output.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium)
        page = browser.new_page(has_touch=True, service_workers="block")
        page.set_default_timeout(20_000)
        page.route("https://**/*", lambda route: route.abort())
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        check_layout(page, base, args.output)
        check_lockdown(page, base)
        page.set_viewport_size({"width": 844, "height": 390})
        for route, prefix in GAMES:
            for length in (1, 2, 3):
                play(page, base, args.output, route, prefix, length)
                print(f"Passed {route} at {length} letter(s)")
        browser.close()
        assert not errors, errors


if __name__ == "__main__":
    main()
