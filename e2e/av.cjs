// Real Chromium touch smoke tests. See docs/browser-av.md for capture setup.
const { chromium } = require("playwright-core"),
  fs = require("fs"),
  { spawn } = require("child_process");
const [dir, ...only] = process.argv.slice(2),
  sink = process.env.PULSE_SINK,
  base = process.env.KGB_BASE || "http://127.0.0.1:8791/kidsgame/";
if (!dir || !sink)
  throw Error("Supply a capture directory and dedicated PULSE_SINK");
fs.mkdirSync(dir, { recursive: true });
const games = [
  "spotit",
  "diff",
  "hidden",
  "memory",
  "puzzle",
  "shadow",
  "oddone",
  "rules",
  "sticker",
  "story",
  "bingo",
  "cm-shapes",
  "cm-animals",
  "cm-mixed",
  "musicbox",
  "escape",
  "phonicsdoors",
  "missingletter",
  "letters",
  "sounds",
  "rhyme",
  "spell",
  "listenchoose",
  "cm-picword",
  "cm-picspeak",
  "cm-colors",
  "cm-letters",
  "count",
  "numbers",
  "compare",
  "balance",
  "sums",
  "cm-numdots",
  "cm-numhan",
  "highlow",
  "bells",
  "echobeat",
  "steadybeat",
  "fastslow",
  "samediff",
  "carmode",
];
const targets = {
  spotit: "top-symbol-",
  shadow: "shadow-option-",
  oddone: "oddone-item-",
  rules: "rules-tile-",
  bingo: "bingo-cell-",
  phonicsdoors: "door-",
  missingletter: "letter-",
  letters: "letters-tile-",
  sounds: "sounds-tile-",
  rhyme: "rhyme-tile-",
  spell: "spell-tile-",
  numbers: "numbers-tile-",
  compare: "compare-plate-",
  balance: "choice-",
  sums: "sums-choice-",
};
const listen = {
  highlow: "highlow-low",
  fastslow: "fastslow-slow",
  samediff: "samediff-diff",
  bells: "bell-0",
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    ignoreDefaultArgs: ["--mute-audio"],
    env: { ...process.env, PULSE_SINK: sink },
  });
  let p = await b.newPage({
    viewport: { width: +process.env.W || 390, height: +process.env.H || 844 },
    hasTouch: true,
    isMobile: true,
  });
  p.setDefaultTimeout(12000);
  let data = {},
    id = (k) => p.getByTestId(k).first(),
    ids = () =>
      p
        .locator("[data-testid]")
        .evaluateAll((es) => es.map((e) => e.dataset.testid).filter(Boolean));
  p.on("pageerror", (e) => data.errors?.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) data.errors?.push([r.url(), r.status()]);
    if (/\.mp[34]/.test(r.url())) data.media?.push(r.url().split("/").pop());
  });
  await p.goto(base, { waitUntil: "domcontentloaded", timeout: 45000 });
  await id("menu-spotit").waitFor({ timeout: 80000 });
  for (let g of only.length ? only : games) {
    if (!games.includes(g)) throw Error("Unknown game " + g);
    let f = dir + "/" + g;
    data = { g, errors: [], media: [], events: [] };
    let start = Date.now(),
      rec;
    async function tap(k, ms = 650) {
      if (!k) throw Error("No matching touch target in " + g);
      await id(k).waitFor({ state: "visible", timeout: 17000 });
      if (k.startsWith("menu-") || k.startsWith("scene-pick-"))
        await id(k).scrollIntoViewIfNeeded();
      let rect = await id(k).boundingBox();
      if (!rect) throw Error(k + " missing");
      let x = rect.x + rect.width / 2,
        y = rect.y + rect.height / 2;
      let hit = await id(k).evaluate(
        (e, [x, y]) => e.contains(document.elementFromPoint(x, y)),
        [x, y],
      );
      if (!hit) throw Error(k + " obscured at " + x + "," + y);
      await p.touchscreen.tap(x, y);
      data.events.push([Date.now() - start, k]);
      await wait(ms);
    }
    async function shot(n) {
      await p.screenshot({ path: f + n + ".png", timeout: 18000 });
      data[n] = await p.evaluate(() => ({
        text: document.body.innerText.slice(0, 240),
        ids: [...document.querySelectorAll("[data-testid]")].map(
          (e) => e.dataset.testid,
        ),
        bad: [...document.images]
          .filter((i) => i.complete && !i.naturalWidth)
          .map((i) => i.src.slice(-70)),
        video: [...document.querySelectorAll("video")].map((v) => [
          v.currentTime,
          v.videoWidth,
          v.error?.message,
        ]),
      }));
    }
    try {
      if (!(await id("menu-spotit").count())) {
        await p.goto(base + "#/menu", { waitUntil: "commit", timeout: 25000 });
        await id("menu-spotit").waitFor({ timeout: 25000 });
      }
      if (g !== "carmode" && !(await id("menu-" + g).count())) {
        throw Error("Missing menu entry " + g);
      }
      if (g !== "carmode") await id("menu-" + g).scrollIntoViewIfNeeded();
      const fd = fs.openSync(f + ".raw", "w");
      rec = spawn(
        "parec",
        [
          "-d",
          sink + ".monitor",
          "--rate=24000",
          "--channels=1",
          "--raw",
          "--latency-msec=40",
        ],
        { stdio: ["ignore", fd, "inherit"] },
      );
      fs.closeSync(fd);
      start = Date.now();
      if (g === "carmode") {
        await p.goto(base + "#/carmode", { waitUntil: "commit" });
        await wait(900);
        await tap("carmode-tap", 1250);
      } else await tap("menu-" + g, 700);
      let choice = (await ids()).find(
        (x) => x.startsWith("scene-pick-") || x === "play-button",
      );
      if (choice) await tap(g === "story" ? "scene-pick-acorn" : choice, 950);
      await wait(+process.env.DELAY || 2750);
      let music = [
        "highlow",
        "bells",
        "fastslow",
        "samediff",
        "echobeat",
        "steadybeat",
      ].includes(g);
      if (music) await wait(2200);
      if (music && ["samediff", "highlow", "fastslow"].includes(g))
        await id(g + "-replay").waitFor({ timeout: 17000 });
      await shot(0);
      let a = await ids();
      const keys = a.filter((x) =>
        x.startsWith(g === "memory" ? "memory-card-" : "concept-card-"),
      );
      if (g === "listenchoose") {
        await tap("speaker-button", 1850);
        await tap("choice-0", 620);
      } else if (g === "musicbox") {
        for (let i = 0; i < 5; i++) await tap("musicbox-stage", 490);
      } else if (g === "carmode") {
        await wait(1700);
        await tap("carmode-tap", 2400);
      } else if (g === "story") {
        await tap(
          a.includes("story-action-a") ? "story-action-a" : "story-choice-a",
          950,
        );
        await shot("clip");
        await id("story-text-a").waitFor({ timeout: 20000 });
      } else if (g === "echobeat" || g === "steadybeat") {
        for (let i = 0; i < 5; i++)
          await tap(
            g === "echobeat" ? "echobeat-drum" : "steadybeat-circle",
            510,
          );
      } else if (g.startsWith("cm-") || g === "memory") {
        let first = keys[0],
          match = keys.find(
            (x) =>
              x !== first &&
              (g === "memory"
                ? x.split("-").pop() === first.split("-").pop()
                : x.split("-")[2] === first.split("-")[2]),
          );
        await tap(first, 1150);
        await tap(match || keys[1], 900);
      } else if (g === "sticker") {
        await tap(
          a.find(
            (x) => x.startsWith("sticker-tray-") && x !== "sticker-tray-scroll",
          ),
        );
        await tap("sticker-stage");
      } else if (g === "puzzle") {
        await tap("puzzle-peek");
        await id("puzzle-peek-overlay").waitFor({ state: "hidden" });
        let tiles = a.filter((x) => x.startsWith("puzzle-tile-"));
        await tap(tiles[0]);
        await tap(tiles[1]);
      } else if (g === "hidden" || g === "diff") {
        await tap(a.find((x) => x.includes("-target-")));
      } else if (g === "count") {
        await tap("count-critter-0");
        // A one-animal round moves directly to the number choices.
        if (a.includes("count-critter-1")) await tap("count-critter-1");
        else await tap("count-choice-1-answer");
      } else if (g === "escape") {
        await tap("escape-spot-chest");
        await tap("escape-spot-pillow");
      } else if (music) {
        await tap(listen[g], 360);
      } else {
        let k =
          a.find((x) => /(-odd|-y|-correct|-answer)$/.test(x)) ||
          a.find((x) => x.startsWith(targets[g]));
        await tap(k, 480);
      }
      if (data.events.length < 2) throw Error("Missing play interaction");
      await shot(1);
      await wait(2200);
    } catch (e) {
      data.errors.push(e.message.slice(0, 350));
      await shot("fail").catch(() => {});
    } finally {
      if (rec) {
        const stopped = new Promise((done) => rec.once("exit", done));
        if (rec.exitCode === null && rec.signalCode === null) {
          rec.kill();
          await stopped;
        }
        const pcm = fs.readFileSync(f + ".raw");
        let peak = 0;
        for (let i = 0; i + 1 < pcm.length; i += 2)
          peak = Math.max(peak, Math.abs(pcm.readInt16LE(i)));
        data.peak = peak / 32768;
        if (peak < 64) data.errors.push("No audible signal");
      }
      if (
        !data[1] ||
        data[0]?.bad.length ||
        data[1]?.bad.length ||
        data.errors.length
      )
        process.exitCode = 1;
      fs.writeFileSync(f + ".json", JSON.stringify(data));
      console.log(
        g,
        data.events.map((x) => x[1]).join(" "),
        JSON.stringify(data.errors).slice(0, 140),
      );
    }
  }
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
