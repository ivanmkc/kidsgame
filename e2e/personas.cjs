// Scenario probes for the exported web game. No answer key or hidden game state.
const { chromium } = require("playwright-core"),
  fs = require("node:fs"),
  { spawn, execFileSync } = require("node:child_process"),
  { once } = require("node:events");
const [out, profile, ...only] = process.argv.slice(2);
const base = process.env.KGB_BASE || "http://127.0.0.1:8795/kidsgame/";
const quiet = ["reader", "pictures", "beginner"].includes(profile);
const early = profile === "emerging" || profile === "beginner",
  coarse = profile === "listener" || profile === "pictures";
if (
  !out ||
  !["reader", "pictures", "emerging", "listener", "beginner"].includes(profile)
)
  throw Error("Use directory and profile");
if (process.env.GOAL && !only.length)
  throw Error("Provide the game names for a goal run (see docs/personas.md)");
if (process.env.GOAL && profile === "listener" && !process.env.PULSE_SINK)
  throw Error("The listener needs a dedicated PulseAudio monitor");
const groups = {
  letters: "letters-tile-",
  listenchoose: "choice-",
  "cm-animals": "concept-card-",
  "cm-picspeak": "concept-card-",
  phonicsdoors: "door-",
  missingletter: "letter-",
  story: "story-choice-",
  highlow: "highlow-",
  fastslow: "fastslow-",
  samediff: "samediff-",
  rules: "rules-tile-",
  bingo: "bingo-cell-",
  sounds: "sounds-tile-",
  rhyme: "rhyme-tile-",
  spell: "spell-tile-",
  spotit: "top-symbol-",
  diff: "left-backdrop",
  hidden: "hidden-backdrop",
  memory: "memory-card-",
  puzzle: "puzzle-tile-",
  shadow: "shadow-option-",
  oddone: "oddone-item-",
  sticker: "sticker-tray-",
  escape: "escape-spot-",
  musicbox: "musicbox-stage",
  count: "count-critter-",
  numbers: "numbers-tile-",
  compare: "compare-plate-",
  balance: "choice-",
  sums: "sums-choice-",
  bells: "bell-",
  echobeat: "echobeat-drum",
  steadybeat: "steadybeat-circle",
  carmode: "carmode-tap",
};
for (const k of [
  "shapes",
  "mixed",
  "numdots",
  "numhan",
  "picword",
  "colors",
  "letters",
])
  groups["cm-" + k] = "concept-card-";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const dir = out + "/" + profile;
fs.mkdirSync(dir, { recursive: true });
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    ignoreDefaultArgs: ["--mute-audio"],
  });
  try {
    const p = await b.newPage({
      hasTouch: true,
      isMobile: true,
      viewport: early
        ? { width: 320, height: 568 }
        : { width: 390, height: 844 },
    });
    const id = (k) => p.getByTestId(k).first(),
      prefix = (k) => p.locator('[data-testid^="' + k + '"]');
    p.setDefaultTimeout(30000);
    await p.goto(base, { waitUntil: "domcontentloaded", timeout: 60000 });
    await id("menu-spotit").waitFor({ timeout: 60000 });
    if (quiet) await id("sound-toggle").tap();
    if (profile !== "reader") {
      await p.addStyleTag({
        content:
          "::highlight(unreadable){color:transparent!important;background-color:#91879838;text-shadow:none}",
      });
      await p.evaluate((early) => {
        const update = () => {
          const nodes = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT,
          );
          const h = new Highlight();
          for (let n = nodes.nextNode(); n; n = nodes.nextNode()) {
            for (const m of n.data.matchAll(/[\p{Letter}\p{Number}]+/gu)) {
              if (early && /^([a-z]|[0-9]+)$/i.test(m[0])) continue;
              const r = new Range();
              r.setStart(n, m.index);
              r.setEnd(n, m.index + m[0].length);
              h.add(r);
            }
          }
          CSS.highlights.set("unreadable", h);
        };
        update();
        new MutationObserver(update).observe(document.body, {
          subtree: true,
          childList: true,
          characterData: true,
        });
      }, early);
    }
    for (const g of only.length ? only : Object.keys(groups)) {
      if (!groups[g]) throw Error("unknown game");
      let f = dir + "/" + g,
        d = { profile, g, events: [], errors: [] },
        rec,
        recognizer,
        lines,
        started = Date.now();
      const snap = async (tag) => {
        await p.screenshot({
          path: f + "-" + tag + ".jpg",
          type: "jpeg",
          quality: 84,
          timeout: 20000,
        });
        d[tag] = await p.evaluate(
          ({ early, profile }) => {
            let text = document.body.innerText;
            if (profile !== "reader")
              text = text.replace(/[\p{Letter}\p{Number}]+/gu, (x) =>
                early && /^([a-z]|[0-9]+)$/i.test(x) ? x : "▧",
              );
            return {
              visible: text.slice(0, 420),
              hidden: CSS.highlights.get("unreadable")?.size || 0,
              images: [...document.images].filter((i) => i.naturalWidth > 0)
                .length,
            };
          },
          { early, profile },
        );
      };
      const tap = async (el, what, dx = 0, dy = 0) => {
        // A correct choice can replace the whole board between two observations.
        // Reacquire a visible choice before testing the next touch.
        if (what === "different position") {
          await el.waitFor({ state: "visible" });
        }
        let rect = await el.boundingBox();
        if (!rect && what === "different position") {
          await el.waitFor({ state: "visible" });
          rect = await el.boundingBox();
        }
        if (!rect) throw Error("no target " + what);
        let x = rect.x + rect.width / 2 + dx,
          y = rect.y + rect.height / 2 + dy;
        let hit = await el.evaluate(
          (e, [x, y]) => e.contains(document.elementFromPoint(x, y)),
          [x, y],
        );
        d.events.push({
          what,
          ms: Date.now() - started,
          x: Math.round(x),
          y: Math.round(y),
          w: Math.round(rect.width),
          h: Math.round(rect.height),
          hit,
        });
        if (
          x >= 0 &&
          x < p.viewportSize().width &&
          y >= 0 &&
          y < p.viewportSize().height
        )
          await p.touchscreen.tap(x, y);
      };
      try {
        if (!process.env.DIRECT && !(await id("menu-spotit").count()))
          await p.goto(base + "#/menu", { waitUntil: "commit" });
        if (!process.env.DIRECT) await id("menu-spotit").waitFor();
        if (process.env.PULSE_SINK) {
          const fd = fs.openSync(f + ".raw", "w");
          rec = spawn(
            "parec",
            [
              "-d",
              process.env.PULSE_SINK + ".monitor",
              "--rate=24000",
              "--channels=1",
              "--raw",
              "--latency-msec=40",
            ],
            { stdio: ["ignore", fd, "inherit"] },
          );
          fs.closeSync(fd);
        }
        started = Date.now();
        if (g === "carmode" || process.env.DIRECT)
          await p.goto(base + "#/" + g, { waitUntil: "commit" });
        else await id("menu-" + g).tap();
        await id("back-button").waitFor();
        await wait(220);
        let chooser = prefix("scene-pick-").first();
        if ((await chooser.count()) || (await id("play-button").count())) {
          await snap("entry");
          let el = (await chooser.count()) ? chooser : id("play-button");
          await el.scrollIntoViewIfNeeded();
          await tap(el, "first start control");
          await wait(500);
        }
        let cards = prefix(groups[g]);
        if (["highlow", "fastslow", "samediff"].includes(g))
          cards = p.getByTestId(
            /^(highlow-(high|low)|fastslow-(fast|slow)|samediff-(same|diff))$/,
          );
        if (g === "sticker")
          cards = cards.and(
            p.locator(':not([data-testid="sticker-tray-scroll"])'),
          );
        // The animated drum container also matches the prefix. Only the
        // button reports when the demonstration has finished.
        if (g === "echobeat") cards = id("echobeat-drum");
        if (g === "bells") cards = p.getByTestId(/^bell-\d+$/);
        if (g === "listenchoose") cards = p.getByTestId(/^choice-\d+$/);
        await cards.first().waitFor();
        await wait(quiet ? 420 : 1500);
        await snap("first");
        const n = await cards.count();
        if (process.env.GOAL) {
          if (
            await require("./journeys.cjs")({
              started,
              p,
              g,
              d,
              id,
              prefix,
              cards,
              tap,
              snap,
              wait,
              quiet,
              early,
              coarse,
            })
          ) {
            if (d.events.some((e) => !e.hit)) throw Error("Missed target");
            continue;
          }
          const pixels = async (els) => {
            for (let retry = 0; retry < 25; retry++) {
              if (
                await els.evaluateAll(
                  (nodes) =>
                    nodes.length > 0 &&
                    nodes.every((el) => el.querySelector("img")?.naturalWidth),
                )
              )
                break;
              await wait(200);
            }
            return els.evaluateAll((nodes) =>
              nodes.map((el) => {
                const img = el.querySelector("img"),
                  box = img?.getBoundingClientRect();
                if (
                  !img?.naturalWidth ||
                  !box.width ||
                  box.bottom > innerHeight + 1 ||
                  box.top < 0
                )
                  throw Error("picture unavailable " + JSON.stringify(box));
                const c = document.createElement("canvas");
                c.width = c.height = 24;
                const ctx = c.getContext("2d");
                ctx.fillStyle = "white";
                ctx.fillRect(0, 0, 24, 24);
                ctx.drawImage(img, 0, 0, 24, 24);
                return [...ctx.getImageData(0, 0, 24, 24).data].filter(
                  (v, i) => i % 4 !== 3,
                );
              }),
            );
          };
          d.rounds = [];
          for (let r = 0; r < 16 && !(await id("win-overlay").count()); r++) {
            let choice = -1,
              proof = {};
            if (["phonicsdoors", "missingletter"].includes(g)) {
              await id("reading-reward").waitFor({ state: "hidden" });
              if (await id("win-overlay").count()) break;
            }
            if (g === "highlow") {
              await cards.first().or(id("win-overlay")).first().waitFor();
              if (await id("win-overlay").count()) break;
              if (profile === "listener" && process.env.PITCH_AUDIO) {
                for (let tries = 0; tries < 3; tries++) {
                  const offset = fs.statSync(f + ".raw").size;
                  await tap(id("highlow-replay"), "listen to both tones");
                  await wait(3400);
                  await cards.first().waitFor();
                  proof.hz = JSON.parse(
                    execFileSync(
                      "python",
                      ["e2e/pitch.py", f + ".raw", String(offset)],
                      {
                        encoding: "utf8",
                        env: { ...process.env, OPENBLAS_NUM_THREADS: "1" },
                      },
                    ),
                  );
                  if (proof.hz.length === 2) break;
                }
                if (proof.hz.length !== 2)
                  throw Error("indistinct recorded tones");
              } else if (await id("highlow-hint").isVisible()) {
                await tap(id("highlow-hint"), "show pitch");
                d.assistance = "Requested pitch contours";
              }
              await wait(200);
            }
            const tiles = await cards.count();
            if (g === "highlow") {
              if (proof.hz) {
                const arrow = proof.hz[0] < proof.hz[1] ? "↗" : "↘";
                choice = (await cards.allInnerTexts()).findIndex((text) =>
                  text.includes(arrow),
                );
              } else {
                const first = await id("melody-dot-0").boundingBox();
                const second = await id("melody-dot-1").boundingBox();
                proof.y = [first.y, second.y];
                if (Math.abs(first.y - second.y) >= 2) {
                  const arrow = first.y > second.y ? "↗" : "↘";
                  choice = (await cards.allInnerTexts()).findIndex((text) =>
                    text.includes(arrow),
                  );
                }
              }
            } else if (quiet && (g === "listenchoose" || g === "bingo")) {
              const sample = await pixels(
                id(g === "bingo" ? "bingo-prompt" : "listenchoose-model"),
              );
              choice = (await pixels(cards)).findIndex(
                (v) => v.join() === sample[0].join(),
              );
            } else if (
              quiet &&
              (g === "phonicsdoors" || g === "missingletter")
            ) {
              proof.prompt = (await id("reading-model").innerText()).trim();
              proof.options = (await cards.allInnerTexts()).map((t) =>
                t.trim(),
              );
              if (g === "missingletter") {
                const word = (await id("reading-word").innerText()).replace(
                  /\s/g,
                  "",
                );
                proof.options = proof.options.map((c) => word.replace("_", c));
              }
              choice = proof.options.indexOf(proof.prompt);
            } else if (quiet && g === "numbers") {
              proof.prompt = (
                await prefix("numbers-prompt-").first().innerText()
              ).match(/\d+/)?.[0];
              proof.options = (await cards.allInnerTexts()).map((t) =>
                t.trim(),
              );
              choice = proof.options.indexOf(proof.prompt);
            } else if (quiet && g === "compare") {
              // Read only dots and an arrow. Never inspect the answer metadata.
              const prompt = (
                await prefix("compare-prompt-").first().innerText()
              ).replace(/[^●→]/gu, "");
              const [a, b] = prompt.split("→");
              if (!a || !b) throw Error("missing quantity cue");
              proof.direction = b.length > a.length ? "more" : "fewer";
              proof.counts = await cards.evaluateAll((nodes) =>
                nodes.map((n) => n.querySelectorAll("img").length),
              );
              if (proof.counts[0] !== proof.counts[1])
                choice =
                  proof.counts[0] > proof.counts[1] === b.length > a.length
                    ? 0
                    : 1;
            } else if (g === "shadow") {
              const [reference] = await pixels(prefix("shadow-answer-"));
              // Compare each dark outline with occupied pixels in the colour choices.
              const shape = (a) =>
                a
                  .filter((_, i) => i % 3 === 0)
                  .map((_, i) => Math.min(...a.slice(3 * i, 3 * i + 3)) < 225);
              const mask = shape(reference);
              proof.distance = (await pixels(cards)).map(
                (tile) => shape(tile).filter((v, i) => v !== mask[i]).length,
              );
              const smallest = Math.min(...proof.distance);
              if (proof.distance.filter((d) => d === smallest).length === 1)
                choice = proof.distance.indexOf(smallest);
            } else if (g === "spotit") {
              const lower = (await pixels(prefix("bottom-symbol-"))).map((a) =>
                a.join(),
              );
              choice = (await pixels(cards)).findIndex((a) =>
                lower.includes(a.join()),
              );
            } else if (
              g === "letters" ||
              (g === "listenchoose" && profile === "reader")
            ) {
              if (early && !(await id("letters-glyph").count())) {
                await tap(id("captions-toggle"), "try speech bubble");
                await wait(350);
              }
              proof.prompt = await id(
                g === "letters" ? "letters-glyph" : "listenchoose-caption",
              ).innerText();
              proof.options = await cards.allInnerTexts();
              if (
                early &&
                ![proof.prompt, ...proof.options].every((x) =>
                  /^[a-z]$/i.test(x),
                )
              )
                throw Error("unreadable");
              choice = proof.options.indexOf(proof.prompt);
            } else if (g === "listenchoose" && profile === "listener") {
              if (!r) {
                recognizer = spawn(
                  "python",
                  ["-u", "e2e/heard.py", f + ".raw"],
                  {
                    env: { ...process.env, OPENBLAS_NUM_THREADS: "1" },
                    stdio: ["pipe", "pipe", "inherit"],
                  },
                );
                lines = require("node:readline")
                  .createInterface({ input: recognizer.stdout })
                  [Symbol.asyncIterator]();
              }
              for (let attempt = 0; attempt < 3 && choice < 0; attempt++) {
                const offset = fs.statSync(f + ".raw").size;
                await tap(id("speaker-button"), "listen again");
                await wait(2400);
                for (let k = 0; k < 20; k++) {
                  if (
                    await cards.evaluateAll((nodes) =>
                      nodes.every(
                        (el) => el.querySelector("img")?.naturalWidth,
                      ),
                    )
                  )
                    break;
                  await wait(300);
                }
                await snap("word-" + (r + 1));
                recognizer.stdin.write(
                  JSON.stringify([offset, await pixels(cards)]) + "\n",
                );
                const res = await lines.next();
                if (res.done) throw Error("Audio comparison stopped");
                proof = JSON.parse(res.value);
                proof.listens = attempt + 1;
                const sorted = Object.values(proof.scores).sort(
                  (a, b) => b - a,
                );
                if (sorted[0] > 0.45 && sorted[0] - sorted[1] > 0.25)
                  choice = proof.labels.findIndex(
                    (k) => proof.scores[k] === sorted[0],
                  );
              }
            } else throw Error("unsupported goal");
            d.rounds.push({ ...proof, choice });
            if (choice < 0)
              throw Error("insufficient evidence " + JSON.stringify(proof));
            if (!r) {
              await snap("cue");
              await tap(cards.nth((choice + 1) % tiles), "intentional error");
              await wait(230);
              await snap("error");
              await wait(1350);
              if (g === "highlow") {
                await cards.first().waitFor();
                await wait(300);
              }
            }
            await tap(
              cards.nth(choice),
              "match " + (r + 1),
              coarse ? 12 : 0,
              coarse ? 8 : 0,
            );
            await wait(
              ["phonicsdoors", "missingletter"].includes(g) ? 2700 : 1500,
            );
            if (!r) await snap("recovery");
          }
          await id("win-overlay").waitFor();
          await wait(700);
          await snap("win");
          await tap(id("play-again"), "restart");
          await id("win-overlay").waitFor({ state: "hidden" });
          await wait(750);
          await snap("restart");
          if (d.events.some((e) => !e.hit))
            throw Error("A task tap missed its visible target");
          if (await id("win-overlay").count()) throw Error("Restart failed");
          continue;
        }
        let i = early && n > 1 ? 1 : 0;
        if (
          profile === "reader" &&
          (await id("captions-toggle").count()) &&
          /OFF/.test(await id("captions-toggle").innerText())
        ) {
          await tap(id("captions-toggle"), "enable captions");
          await wait(180);
          await snap("caption");
        }
        if (!quiet && g === "listenchoose") {
          await tap(id("speaker-button"), "replay word");
          await wait(1050);
        }
        await tap(cards.nth(i), "explore", coarse ? 19 : 0, coarse ? 13 : 0);
        if (profile === "listener" && !["story", "carmode"].includes(g)) {
          await wait(105);
          await p.touchscreen.tap(d.events.at(-1).x, d.events.at(-1).y);
          d.repeat = true;
        }
        await wait(g === "story" ? 1200 : 460);
        await snap("response");
        if (
          n > 1 &&
          !(await id("reading-reward").count()) &&
          ![
            "story",
            "sticker",
            "escape",
            "highlow",
            "fastslow",
            "samediff",
          ].includes(g) &&
          (await cards.count()) >= 2
        ) {
          await tap(cards.nth(i ? 0 : 1), "different position");
          await wait(420);
          await snap("retry");
        } else if (
          g === "musicbox" ||
          g === "echobeat" ||
          g === "steadybeat" ||
          g === "carmode"
        ) {
          await tap(cards.first(), "second beat");
          await wait(450);
        }
      } catch (e) {
        await snap("stopped").catch(() => {});
        d.errors.push(e.message.slice(0, 220));
        process.exitCode = 1;
      } finally {
        recognizer?.stdin.end();
        if (rec) {
          let stopped = once(rec, "exit");
          rec.kill();
          await stopped;
          const a = fs.readFileSync(f + ".raw");
          let peak = 0;
          for (let j = 0; j + 1 < a.length; j += 2)
            peak = Math.max(peak, Math.abs(a.readInt16LE(j)));
          d.peak = peak / 32768;
        }
        fs.writeFileSync(f + ".json", JSON.stringify(d));
        console.log(
          profile,
          g,
          d.events.length,
          d.peak,
          d.errors.join("").slice(0, 85),
        );
      }
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
