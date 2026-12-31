// Run against an exported web build. KGB_BASE must include the trailing slash.
// Optional output folder for screenshots, e.g. node e2e/storybook.cjs audit_out
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright-core");
const out = process.argv[2];

(async () => {
  assert(process.env.KGB_BASE, "Set KGB_BASE to the app URL");
  if (out) fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  });
  try {
    const page = await browser.newPage({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 320, height: 568 },
    });
    page.setDefaultTimeout(18000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("response", (r) => {
      if (r.status() >= 400 && r.url().includes("/gallery/"))
        errors.push(r.url());
    });
    const id = (name) => page.getByTestId(name).first();
    const snap = async (name) => {
      if (!out) return;
      await page.waitForTimeout(450);
      await page.screenshot({ path: out + "/" + name + ".jpg", quality: 90 });
    };
    const cards = () =>
      page
        .locator('[role=button][data-testid^="menu-"]')
        .evaluateAll((nodes) => nodes.map((n) => n.dataset.testid));
    await page.goto(process.env.KGB_BASE, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    await id("menu-spotit").waitFor({ timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    const all = await cards();
    await page.waitForFunction(() =>
      [
        ...document.querySelectorAll('[role=button][data-testid^="menu-"]'),
      ].every((n) => n.querySelector("img")?.naturalWidth > 0),
    );
    const union = [];
    for (const category of ["explore", "words", "numbers", "pairs", "music"]) {
      await id("shelf-" + category).tap();
      const visible = await cards();
      assert(visible.length > 0);
      union.push(...visible);
      await snap(category);
    }
    assert.deepEqual(
      union.sort(),
      all.sort(),
      "Every available game should appear in exactly one category",
    );
    await id("shelf-numbers").tap();
    await id("menu-numbers").tap();
    await id("back-button").tap();
    await id("menu-numbers").waitFor();
    assert.equal(
      await id("shelf-numbers").getAttribute("aria-pressed"),
      "true",
    );
    assert.equal(await id("menu-spotit").count(), 0);
    await id("shelf-all").tap();
    const titles = new Set();
    for (const lang of ["en", "ja", "cmn", "yue"]) {
      await id("menu-spotit").waitFor();
      titles.add(await id("box-title").innerText());
      await snap("menu-" + lang);
      const overflow = await page
        .locator("[role=button], [role=switch]")
        .evaluateAll((nodes) =>
          nodes
            .filter((n) => {
              const b = n.getBoundingClientRect();
              return b.left < -1 || b.right > innerWidth + 1;
            })
            .map((n) => n.dataset.testid),
        );
      assert.deepEqual(overflow, [], lang + " menu overflow");
      await id("lang-cycle").tap();
    }
    assert.equal(titles.size, 4);
    await id("shelf-pairs").tap();
    await id("menu-cm-picspeak").tap();
    await id("pair-symbols").tap();
    await id("captions-toggle").tap();
    const deck = page.locator('[role=button][data-testid^="concept-card-"]');
    await deck.first().tap();
    await snap("first-flip");
    for (const button of await id("game-banner")
      .locator("[role=button],[role=switch]")
      .all()) {
      const r = await button.boundingBox();
      assert(
        r &&
          r.x >= 0 &&
          r.x + r.width <= 320 &&
          r.width >= 44 &&
          r.height >= 44,
        JSON.stringify(r),
      );
    }
    await deck.nth(1).tap();
    await snap("pair");
    assert.deepEqual(errors, []);
    console.log(
      "Passed",
      all.length,
      "menu covers, category membership, round trip, four languages, matching controls",
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
