// End-to-end routes with more than one kind of action. Use touch events
// throughout, and require a terminal screen and a working reset.
module.exports = async function journey({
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
}) {
  const win = id("win-overlay");
  const won = () => win.count();
  const step = async (el, what, ms = 300) => {
    await tap(el, what);
    await wait(ms);
  };
  const end = async () => {
    await win.waitFor({ timeout: 9000 });
    await wait(850);
    await snap("win");
    await step(id("play-again"), "restart", 900);
    await win.waitFor({ state: "hidden", timeout: 4000 });
    await snap("restart");
  };
  const memory = g === "memory" || g.startsWith("cm-");
  if (memory) {
    if (g !== "memory")
      await step(id("pair-symbols"), "ask for face-up partner symbols");
    const count = await cards.count();
    let known = {},
      matched = new Set();
    const reveal = async (i) => {
      const el = cards.nth(i);
      // Collect the visible face as soon as the flip is committed. The second
      // card may already have turned back by the next Playwright round trip.
      await el.evaluate((e, plain) => {
        const observer = new MutationObserver(() => {
          if (e.getAttribute("aria-disabled") !== "true") return;
          const face = plain
            ? e.getAttribute("aria-label")
            : e.querySelector('[data-testid="pair-symbol"]')?.innerText;
          if (face) {
            e.seenFace = face;
            observer.disconnect();
          }
        });
        e.seenFace = null;
        observer.observe(e, {
          attributes: true,
          subtree: true,
          childList: true,
        });
      }, g === "memory");
      await step(el, "turn over " + i, 370);
      const face = await el.evaluate((e) => e.seenFace);
      if (!face) throw Error("no observed flip");
      return face;
    };
    for (let turn = 0; turn < count * 2 && matched.size < count; turn++) {
      let pool = Array.from({ length: count }, (_, i) => i).filter(
        (i) => !matched.has(i),
      );
      if (coarse || early) pool.reverse();
      const a =
        pool.find(
          (i) => known[i] && pool.some((j) => i !== j && known[j] === known[i]),
        ) ??
        pool.find((i) => !known[i]) ??
        pool[0];
      known[a] = await reveal(a);
      if (!turn) await snap("cue");
      let rest = pool.filter((i) => i !== a);
      const b =
        rest.find((i) => known[i] === known[a]) ??
        rest.find((i) => !known[i]) ??
        rest[0];
      known[b] = await reveal(b);
      if (!known[a] || !known[b]) throw Error("missing face");
      if (known[a] === known[b]) {
        matched.add(a);
        matched.add(b);
        if (!d.recovery) await snap("recovery");
      } else {
        if (!d.error) await snap("error");
        await wait(550);
      }
    }
    await end();
  } else if (g === "sticker" || g === "musicbox") {
    if (g === "sticker") {
      const placed = prefix("sticker-placed-");
      await step(cards.nth(coarse ? 1 : 0), "place");
      await placed.first().waitFor();
      await snap("cue");
      await step(id("sticker-undo"), "undo");
      if (await placed.count()) throw Error("undo failed");
      await snap("error");
      await step(cards.nth(coarse ? 0 : 1), "replace");
      await step(cards.nth(2), "add another");
      if ((await placed.count()) !== 2) throw Error("placement failed");
    } else {
      const box = await cards.first().boundingBox();
      for (let i = 0; i < 43; i++) {
        await tap(
          cards.first(),
          "stage " + i,
          0,
          (coarse ? -1 : 1) * ((i % 3) - 1) * box.height * 0.24,
        );
        await wait(215);
        if (i === 8) await snap("cue");
      }
    }
    await snap("result");
    await step(id("back-button"), "return to scene picker", 650);
    await step(prefix("scene-pick-").first(), "start again", 800);
    await cards.first().waitFor();
    await snap("restart");
  } else if (g === "story") {
    for (let i = 0; i < 16; i++) {
      const choice = p.getByTestId(/^story-(choice-(?!say-)|action-)/);
      await p
        .getByTestId(/^story-(choice-(?!say-)|action-|restart|skip)/)
        .first()
        .waitFor({ timeout: 22000 });
      if (await id("story-restart").count()) break;
      if (await id("story-skip").count()) {
        await wait(coarse ? 600 : 3300);
        if (await id("story-skip").count())
          await step(id("story-skip"), "skip clip");
        continue;
      }
      const c = choice.nth(coarse ? (await choice.count()) - 1 : 0);
      await c.scrollIntoViewIfNeeded();
      await snap("page" + i);
      await step(c, "choose path", 1300);
    }
    if (process.env.END_CLIP && (await id("story-end-clip").count())) {
      const replay = id("story-end-replay");
      await replay.waitFor({ timeout: 20000 });
      await snap("lastframe");
      await step(replay, "replay ending", 600);
      await replay.waitFor({ timeout: 20000 });
      d.endingReplayed = true;
    }
    await id("story-restart").scrollIntoViewIfNeeded();
    await snap("result");
    await step(id("story-restart"), "read again", 1200);
    await cards.first().waitFor();
    await snap("restart");
  } else if (g === "carmode") {
    await step(cards.first(), "start listening");
    for (let j = 0; j < 100 && !(await prefix("carmode-pack-").count()); j++) {
      const txt = await cards
        .first()
        .innerText({ timeout: 2000 })
        .catch(() => "");
      if (txt.includes("🤔") || txt.includes("👆")) {
        if (!d.cue) await snap("cue");
        await step(cards.first(), "respond", coarse ? 420 : 850);
      } else await wait(350);
    }
    const pack = prefix("carmode-pack-").first();
    await pack.waitFor();
    await snap("result");
    await step(pack, "start pack", 700);
    await cards.first().waitFor();
    await snap("restart");
  } else if (g === "escape") {
    d.assistance = "Sleepy Puppy walkthrough";
    for (const spot of ["pen", "pillow", "pillow", "chest", "chest", "pen"]) {
      await step(id("escape-spot-" + spot), spot, 820);
      if (!d.error) await snap("error");
      if (spot === "chest") await snap("cue");
    }
    await end();
  } else if (g === "diff" || g === "hidden") {
    d.assistance = "explore scene using button geometry";
    const targets = prefix(g === "diff" ? "left-target-" : "hidden-target-");
    await targets.first().waitFor();
    const indices = Array.from({ length: await targets.count() }, (_, i) => i);
    if (coarse) indices.reverse();
    for (let i of indices) {
      await step(targets.nth(i), "search " + i, 550);
      if (!d.cue) await snap("cue");
    }
    await end();
  } else if (g === "puzzle") {
    d.assistance = "piece order from tile identifiers";
    await step(id("puzzle-peek"), "study finished picture", 2700);
    for (let i = 0; i < 14 && !(await won()); i++) {
      const parts = await cards.evaluateAll((nodes) =>
        nodes.map((n) => Number(n.dataset.testid.split("-").at(-1))),
      );
      const a = parts.findIndex((x, j) => x !== j);
      if (a < 0) break;
      const b = parts.indexOf(a);
      await step(cards.nth(coarse ? a : b), "choose first piece");
      if (!d.cue) await snap("cue");
      await step(cards.nth(coarse ? b : a), "swap", 750);
    }
    await end();
  } else if (["balance", "count", "sums"].includes(g)) {
    for (let r = 0; r < 12 && !(await won()); r++) {
      let answer, options;
      if (g === "count") {
        answer = await cards.count();
        for (let j = 0; j < answer; j++)
          await step(cards.nth(early ? answer - 1 - j : j), "point " + j, 230);
        options = prefix("count-choice-");
      } else if (g === "sums") {
        options = cards;
        answer =
          (await prefix("sums-initial-").count()) +
          (await prefix("sums-incoming-").count());
      } else {
        options = cards;
        let nums = (await p.locator("body").innerText()).match(
          /Number Balance:\s*(\d+)\s*[?\s]*(\d+)/,
        );
        if (!nums) throw Error("missing total or part");
        answer = +nums[1] - Number(nums[2]);
      }
      await options.first().waitFor();
      const i = (await options.allInnerTexts()).findIndex(
        (s) => parseInt(s.replace(/●/g, "")) === answer,
      );
      if (i < 0)
        throw Error(
          "missing numeral " + answer + " " + (await options.allInnerTexts()),
        );
      if (!r) {
        await step(
          options.nth((i + 1) % (await options.count())),
          "try another number",
        );
        await snap("error");
        await wait(900);
      }
      await step(options.nth(i), "choose " + answer, 1800);
      if (!r) await snap("recovery");
    }
    await end();
  } else if (["sounds", "rhyme", "oddone", "rules"].includes(g)) {
    d.assistance = "follow the visible comparison symbols after a guess";
    for (let turn = 0; turn < 60 && !(await won()); turn++) {
      const remaining = await cards.evaluateAll((els) =>
        els
          .map((el, i) => ({
            i,
            selected:
              el.getAttribute("aria-selected") === "true" ||
              el.getAttribute("aria-pressed") === "true" ||
              el.getAttribute("aria-disabled") === "true",
            cue: el.querySelector('[data-testid="review-link"]')?.innerText,
          }))
          .filter((c) => !c.selected),
      );
      if (!remaining.length) {
        await wait(700);
        continue;
      }
      if (coarse) remaining.reverse();
      const next = remaining.find((c) => c.cue === "★") || remaining[0];
      await step(
        cards.nth(next.i),
        next.cue ? "follow link" : "try a picture",
        g === "rules" ? 720 : 1080,
      );
      if (!d.cue && (await id("review-link").count())) await snap("cue");
      if (turn === 4) await snap("middle");
    }
    await end();
  } else if (g === "spell") {
    for (let r = 0; r < 10 && !(await won()); r++) {
      const slots = prefix("spell-slot-");
      const count = await slots.count();
      for (let j = 0; j < count; j++) {
        const pick = async () => {
          let text = (await slots.nth(j).innerText()).trim();
          const opts = await cards.evaluateAll((es) =>
            es.map((e) =>
              getComputedStyle(e.parentElement).pointerEvents === "none"
                ? ""
                : e.innerText.trim(),
            ),
          );
          const options = opts
            .map((t, i) => (t ? i : -1))
            .filter((i) => i >= 0);
          const x = text
            ? opts.indexOf(text)
            : options[early ? options.length - 1 : 0];
          if (!(x >= 0)) throw Error("missing letter " + text + " " + opts);
          await step(cards.nth(x), "spell " + j, 420);
        };
        if (!j && !r) await snap("cue");
        await pick();
        if (j === count - 1) {
          await wait(1000);
          if (
            !(await won()) &&
            (await slots.nth(j).count()) &&
            (await cards.evaluateAll(
              (es) =>
                es.filter(
                  (e) =>
                    getComputedStyle(e.parentElement).pointerEvents === "none",
                ).length,
            )) === j
          )
            await pick();
        }
      }
      await wait(650);
    }
    await end();
  } else if (g === "samediff" || g === "fastslow") {
    for (let i = 0; i < 24 && !(await won()); i++) {
      await cards.first().or(win).first().waitFor();
      if (await won()) break;
      let pick;
      if (g === "samediff") {
        if (await id("samediff-hint").count()) {
          await step(id("samediff-hint"), "show contours");
          continue;
        }
        const shape = async (n) =>
          prefix("melody-" + n + "-stem-").evaluateAll((es) =>
            es.map((e) => Math.round(e.getBoundingClientRect().height)),
          );
        let [a, b] = await Promise.all([shape(0), shape(1)]);
        if (!a.length || !b.length) throw Error("contour missing");
        pick = a.join() === b.join() ? "same" : "diff";
      } else {
        // Compare time between changing visible pulse dots on replay.
        if (await id("fastslow-hint").count())
          await step(id("fastslow-hint"), "visual tempo");
        await cards.first().waitFor();
        await p.evaluate(() => {
          window.pulses = [];
          window.ob?.disconnect();
          // The listen panel is inserted only after the replay gesture.
          window.ob = new MutationObserver(() => {
            const dots = Array.from(
              document.querySelectorAll('[data-testid^="melody-dot-"]'),
            );
            const n = dots.filter(
              (el) =>
                !["transparent", "rgba(0, 0, 0, 0)"].includes(
                  getComputedStyle(el).backgroundColor,
                ),
            ).length;
            if (n > window.pulses.length) window.pulses.push(performance.now());
          });
          window.ob.observe(document.body, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ["class", "style"],
          });
        });
        await step(id("fastslow-replay"), "watch the pulse", 450);
        await cards.first().waitFor();
        let gaps = await p.evaluate(() =>
          window.pulses.slice(1).map((x, j) => x - window.pulses[j]),
        );
        await p.evaluate(() => window.ob.disconnect());
        if (!gaps.length) throw Error("no pulse");
        (d.intervals ??= []).push(gaps);
        pick =
          gaps.sort((a, b) => a - b)[Math.floor(gaps.length / 2)] < 560
            ? "fast"
            : "slow";
      }
      if (!i) await snap("cue");
      await step(id(g + "-" + pick), pick, 1220);
    }
    await end();
  } else if (g === "bells") {
    for (let k = 0; k < 22 && !(await won()); k++) {
      await id("tap-dot-row").or(win).first().waitFor();
      if (await won()) break;
      let pattern = await id("tap-dot-row").innerText(),
        labels = await cards.allInnerTexts();
      let guide = Array.from(pattern.replace(/\s/g, ""));
      if (guide.length && !d.cue) await snap("cue");
      let n = await p.getByTestId(/^tap-dot-\d+$/).count();
      for (let j = 0; j < n; j++) {
        let i = guide.length
          ? labels.findIndex((x) => x.includes(guide[j]))
          : coarse
            ? 0
            : 1;
        if (i < 0) throw Error("bell shape missing");
        await step(cards.nth(i), "bell " + i, 380);
        if (!(await id("tap-dot-row").count())) break;
      }
      await wait(1180);
    }
    await end();
  } else if (g === "steadybeat" || g === "echobeat") {
    const target = cards.first();
    for (let r = 0; r < 17 && !(await won()); r++) {
      await target
        .and(p.locator(":not([aria-disabled=true])"))
        .or(win)
        .first()
        .waitFor({ timeout: 14000 });
      if (await won()) break;
      const box = await target.boundingBox();
      const beat = async (label) => {
        const x = box.x + box.width / 2,
          y = box.y + box.height / 2;
        await p.touchscreen.tap(x, y);
        d.events.push({
          what: label,
          x,
          y,
          hit: x < p.viewportSize().width && y < p.viewportSize().height,
          ms: Date.now() - started,
        });
      };
      if (g === "steadybeat") {
        d.accentContrast = true;
        for (let j = 1; j <= 8; j++) {
          try {
            await p.waitForFunction(
              (n) => {
                const pulse = document.querySelector("[data-testid=steady-pulse]");
                if (!pulse) return false;
                // Even and odd accents alternate contrast without relying on digits.
                const light = getComputedStyle(pulse).backgroundColor === "rgb(255, 255, 255)";
                return light === Boolean(n % 2);
              },
              j,
              { timeout: 1400 },
            );
          } catch {
            break;
          }
          await beat("pulse " + j);
        }
      } else {
        const gaps = await id("echobeat-tap-dots")
          .locator("[data-testid=echo-beat-marker]")
          .evaluateAll((es) =>
            es.map(
              (e) => (parseFloat(getComputedStyle(e).marginLeft) * 1000) / 32,
            ),
          );
        if (!gaps.length) throw Error("gap cue missing");
        const start = Date.now();
        let elapsed = 0;
        for (const gap of gaps) {
          elapsed += gap;
          await wait(Math.max(0, start + elapsed - Date.now()));
          await beat("copy " + gap);
        }
      }
      if (!r) await snap("cue");
      await wait(g === "steadybeat" ? 2050 : 1100);
    }
    await end();
  } else return false;
  return true;
};
