const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const dir = process.argv[2];
fs.mkdirSync(dir, { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: "/usr/bin/chromium" });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const id = (x) => p.getByTestId(x).first();
    const log = [];
    p.setDefaultTimeout(30000);
    await p.goto(process.env.KGB_BASE, {
      waitUntil: "domcontentloaded",
      timeout: 90000,
    });
    await id("menu-spotit").waitFor({ timeout: 60000 });
    await id("sound-toggle").tap();
    const go = async (g) => {
      await p.goto(process.env.KGB_BASE + "#/" + g, { waitUntil: "commit" });
      await p.locator("#play-" + g).waitFor();
      await p.waitForTimeout(300);
      if (await id(/^scene-pick-/).count()) await id(/^scene-pick-/).tap();
    };
    const screenshot = async (key) =>
      p.screenshot({
        type: "jpeg",
        path: dir + "/" + key + ".jpg",
        quality: 80,
        timeout: 18000,
      });
    const key = async (x, k = "Space") => {
      await x.focus();
      await p.keyboard.press(k);
      await p.waitForTimeout(280);
    };
    await go("puzzle");
    const tile = id(/^puzzle-tile-/);
    await key(tile);
    await p.keyboard.press("Tab");
    assert.equal(await tile.getAttribute("aria-pressed"), "true");
    assert.equal(
      await tile.evaluate((n) => n === document.activeElement),
      false,
    );
    assert.equal(
      await p.evaluate(
        () => getComputedStyle(document.activeElement).outlineWidth,
      ),
      "3px",
    );
    await screenshot("selection");
    await key(tile, "Enter");
    assert.equal(await tile.getAttribute("aria-pressed"), "false");
    log.push(
      "Puzzle selects with Space, keeps check after Tab, then deselects with Enter.",
    );
    await go("musicbox");
    const note = id("musicbox-note");
    await note.waitFor();
    const count = () =>
      p.getByRole("button", { name: "Music note", exact: true }).count();
    await key(note, "Enter");
    assert.equal(await count(), 1);
    await note.tap();
    await p.waitForTimeout(250);
    assert.equal(await count(), 2);
    await screenshot("notes");
    log.push("Music Box advances exactly once on Enter and once on touch.");
    await go("cm-shapes");
    const pair = id("pair-symbols");
    await key(pair);
    assert.equal(await pair.getAttribute("aria-pressed"), "true");
    const cards = p.getByTestId(/^concept-card-/);
    const n = await cards.count();
    assert.equal(n, 4);
    const labels = await cards.evaluateAll((nodes) =>
      nodes.map((n) => n.getAttribute("aria-label")),
    );
    assert.equal(new Set(labels).size, 1);
    assert.equal(await id("pair-symbol").count(), 0);
    const seen = new Map();
    let solved = new Set();
    for (let turn = 0; turn < 12 && solved.size < n; turn++) {
      let pool = Array.from({ length: n }, (_, i) => i).filter(
        (i) => !solved.has(i),
      );
      const a =
        pool.find(
          (i) =>
            seen.has(i) &&
            pool.some((j) => j !== i && seen.get(i) === seen.get(j)),
        ) ??
        pool.find((i) => !seen.has(i)) ??
        pool[0];
      async function turnOver(i) {
        await key(cards.nth(i), "Enter");
        assert.equal(await cards.nth(i).getAttribute("aria-pressed"), "true");
        return await cards
          .nth(i)
          .getByTestId("pair-symbol")
          .innerText({ timeout: 1500 });
      }
      const first = await turnOver(a);
      seen.set(a, first);
      const j =
        pool.find((i) => i !== a && first === seen.get(i)) ??
        pool.find((i) => !seen.has(i)) ??
        pool.find((i) => i !== a);
      const second = await turnOver(j);
      seen.set(j, second);
      if (first === second) {
        solved.add(a);
        solved.add(j);
      }
      await p.waitForTimeout(950);
    }
    const win = id("win-overlay");
    await win.waitFor();
    await p.waitForTimeout(800);
    assert.equal(await win.getAttribute("role"), "dialog");
    assert.equal(
      await win.evaluate((n) => n.contains(document.activeElement)),
      true,
    );
    assert.ok(
      await id("back-button").evaluate((n) => n.closest("[inert]") !== null),
    );
    await screenshot("finish");
    await key(id("play-again"), "Enter");
    await win.waitFor({ state: "hidden" });
    assert.equal(
      await id("back-button").evaluate((n) => n.closest("[inert]")),
      null,
    );
    await key(id("back-button"), "Enter");
    await id("menu-spotit").waitFor();
    log.push(
      "Shape Match conceals faces, exposes the partner toggle, wins with Enter, isolates the dialog, restarts and releases Home.",
    );
    console.log(log);
    fs.writeFileSync(dir + "/keys.json", JSON.stringify(log));
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
