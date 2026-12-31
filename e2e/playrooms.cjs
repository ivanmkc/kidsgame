const { chromium } = require("playwright-core"),
  fs = require("fs");
// KGB_BASE=http://localhost:8080/kidsgame/ node e2e/playrooms.cjs captures 1280 800
// Optional LEVEL=hard LANG_CODE=ja. Append route names to inspect a subset.
const [out, w = "1280", h = "800", ...games] = process.argv.slice(2);
const base = process.env.KGB_BASE,
  level = process.env.LEVEL ?? "all",
  lang = process.env.LANG_CODE ?? "en";
if (!out || !base?.endsWith("/"))
  throw Error(
    "Provide a capture directory and set KGB_BASE to the app URL ending in /",
  );
const levels = ["all", "easy", "medium", "hard"],
  languages = ["en", "ja", "cmn", "yue"];
if (!levels.includes(level) || !languages.includes(lang))
  throw Error("Unknown level or language");
const failures = [];

fs.mkdirSync(out, { recursive: true });
const examples = require("../src/curriculum/examples.json");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  });
  try {
    const p = await b.newPage({
      viewport: { width: +w, height: +h },
      hasTouch: true,
      isMobile: true,
    });
    p.on("pageerror", (e) => failures.push(e.message));
    p.setDefaultTimeout(9000);
    p.on("response", (r) => {
      if (r.status() > 399 && !r.url().includes("version.json"))
        failures.push(r.status() + " " + r.url());
    });
    const id = (s) => p.getByTestId(s).first();
    await p.goto(base, { waitUntil: "domcontentloaded", timeout: 60000 });
    await id("menu-spotit").waitFor({ timeout: 60000 });
    await id("sound-toggle").tap();
    for (let i = 0; i < levels.indexOf(level); i++)
      await id("difficulty-cycle").tap();
    for (let i = 0; i < languages.indexOf(lang); i++)
      await id("lang-cycle").tap();
    const targets = games.length ? games : Object.keys(examples);
    for (let g of targets) {
      try {
        await p.goto(base + "#/" + g, { waitUntil: "commit" });
        await id("back-button").waitFor();
        await p.waitForTimeout(130);
        if (await id(/^scene-pick-/).count()) {
          await id(/^scene-pick-/).tap();
          await p.waitForTimeout(250);
        }
        if (await id("play-button").count()) await id("play-button").tap();
        if (g === "carmode") await id("carmode-tap").tap();
        if (["highlow", "fastslow", "samediff"].includes(g))
          await id(/^(highlow-high|fastslow-fast|samediff-same)$/).waitFor({
            timeout: 15000,
          });
        await p.waitForTimeout(g === "story" ? 1300 : 460);
        await p.evaluate(() =>
          Promise.race([
            new Promise((r) => setTimeout(r, 3200)),
            Promise.all(
              [...document.images].map((i) => i.decode().catch(() => null)),
            ),
          ]),
        );
        await p.waitForTimeout(180);
        await p.locator("#play-" + g).waitFor();
        let audit = await p.evaluate(() => {
          const room = document.querySelector("[id^=room-] > div");
          const rect = room.getBoundingClientRect();
          if (
            Math.abs(rect.width - innerWidth) > 2 ||
            Math.abs(rect.height - innerHeight) > 2
          )
            throw Error(
              "Scenery fails to cover stage " +
                rect.width +
                " x " +
                rect.height,
            );
          const nodes = [
            ...document.querySelectorAll("[role=button],[role=switch]"),
          ];
          let clipped = [];
          for (const n of nodes) {
            const r = n.getBoundingClientRect();
            if (
              !r.width ||
              !r.height ||
              n.closest("[data-testid=sticker-tray-scroll]")
            )
              continue;
            if (
              r.x < -2 ||
              r.right > innerWidth + 2 ||
              r.top < -1 ||
              r.bottom > innerHeight + 2
            )
              clipped.push([
                n.dataset.testid || n.innerText.slice(0, 10),
                Math.round(r.y),
                Math.round(r.bottom),
              ]);
          }
          return [
            location.hash,
            clipped.slice(0, 4),
            document
              .querySelector("[data-testid=game-banner]")
              ?.getBoundingClientRect().height || 0,
          ];
        });
        console.log(g, JSON.stringify(audit));
        if (audit[1].length) failures.push([g, audit[1]]);
        await p.screenshot({
          path: out + "/" + g + ".jpg",
          type: "jpeg",
          quality: 90,
          timeout: 10000,
        });
      } catch (e) {
        console.log("STOP", g, e.message.slice(0, 160));
        failures.push([g, e.message.slice(0, 160)]);
      }
    }
  } finally {
    await b.close();
  }
  if (failures.length) throw Error(JSON.stringify(failures));
})();
