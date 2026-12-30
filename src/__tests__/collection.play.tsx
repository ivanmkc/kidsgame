// @vitest-environment happy-dom
// Opt-in integration walkthrough. Engine outputs drive the correct choices.
// Never interpret success as the performance of a child or a real speaker.
import React from "react";

import {
  act,
  fireEvent,
  render,
  screen,
  cleanup,
} from "@testing-library/react";

import { ALL_MENU_CARDS } from "../menuCards";
import { expect, test, vi } from "vitest";

vi.mock("expo-font", () => ({
  useFonts: () => [true, null],
}));

vi.mock("../analytics", () => ({
  track: vi.fn(),
}));

vi.mock("../sound", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../sound")>();
  return {
    ...actual,
    say: vi.fn(),
  };
});

vi.stubGlobal(
  "fetch",
  vi.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({}),
  }),
);

// Load the full asset registry once, after installing the browser stubs.
// This keeps module loading outside the first routing test's timeout.
const { default: App } = await import("../../App");
import * as sound from "../sound";
import { writeFileSync } from "node:fs";
const output: any = {};
const makers: Record<string, any> = {
  letters: [await import("../games/letters/logic"), "makeLetterRound"],
  numbers: [await import("../games/numbers/logic"), "makeNumberRound"],
  sounds: [await import("../games/sounds/logic"), "makeSoundsRound"],
  rhyme: [await import("../games/rhymegame/logic"), "makeRhymeRound"],
  spell: [await import("../games/spell/logic"), "makeRound"],
  listenchoose: [await import("../games/listenchoose/logic"), "initGameState"],
  phonicsdoors: [await import("../games/reading/logic"), "makeReadingRound"],
  balance: [await import("../games/balance/logic"), "makeBalanceRound"],
  bingo: [await import("../games/bingo/logic"), "makeBoard"],
  highlow: [await import("../games/highlow/logic"), "makeHighLowRound"],
  fastslow: [await import("../games/fastslow/logic"), "makeFastSlowRound"],
  samediff: [await import("../games/samediff/logic"), "makeSameDiffRound"],
  bells: [await import("../games/bells/logic"), "makeBellsRound"],
  echobeat: [await import("../games/echobeat/logic"), "makeEchoBeatRound"],
  steadybeat: [
    await import("../games/steadybeat/logic"),
    "makeSteadyBeatRound",
  ],
};
makers.missingletter = makers.phonicsdoors;
import * as music from "../music";
import { t } from "../i18n";
import { LANGS } from "../lang";
const selected = LANGS.find(x => x.id === (process.env.KGB_LANG ?? 'en'))?.id;
if (!selected) throw new Error('Use en, ja, cmn or yue');
const lang = selected;
function run(game: string) {
  vi.useFakeTimers();
  let seed = Number(process.env.KGB_SEED ?? 17);
  vi.spyOn(Math, "random").mockImplementation(
    () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  );
  let voice: string[] = [];
  vi.spyOn(sound, "say").mockImplementation((t) => {
    voice.push(t);
  });
  vi.spyOn(sound, "saySequence").mockImplementation((t, d) => {
    voice.push(...t);
    if (d) setTimeout(d, 400);
  });
  vi.spyOn(sound, "sayThen").mockImplementation((t, d) => {
    voice.push(...t);
    setTimeout(d, 400);
  });
  for (const k of Object.keys(sound.sfx))
    vi.spyOn(sound.sfx, k as keyof typeof sound.sfx).mockImplementation(
      () => {},
    );
  window.localStorage.clear();
  window.localStorage.setItem("kgb.lang.v1", lang);
  window.localStorage.setItem("kgb.filter.v1", "easy");
  window.location.hash = game === "carmode" ? "#/carmode" : "#/";
  let log: any[] = (output[game] = []);
  const wait = (ms = 700) =>
    act(() => {
      vi.advanceTimersByTime(ms);
    });
  const all = () =>
    Array.from(document.querySelectorAll<HTMLElement>("[data-testid]"));
  const id = (el: HTMLElement) => el.dataset.testid!;
  const ids = () => all().map(id);
  const get = (key: string) => screen.getByTestId(key);
  const tap = (key: string) => {
    log.push(key);
    fireEvent.click(get(key));
  };
  const snap = () =>
    log.push({
      won: document.querySelector('[data-testid="win-overlay"]') !== null,
      text: document.body.textContent?.slice(0, 160),
      voice: voice.splice(0).slice(-6),
      ids: ids()
        .filter(
          (x) => !["back-button", "lang-cycle", "feedback-open"].includes(x),
        )
        .slice(0, 30),
    });
  const played = vi.spyOn(music, "playNote");
  const has = (key: string) => ids().includes(key);
  const find = (r: RegExp) => ids().find((x) => r.test(x))!;
  const until = (check: () => boolean, limit = 12000, step = 100) => {
    for (let i = 0; i < limit && !check() && !has("win-overlay"); i += step)
      wait(step);
  };
  const click = (k: string, delay = 800) => {
    if (!k) throw Error("no target");
    tap(k);
    wait(delay);
  };
  let round: any;
  if (makers[game]) {
    const [m, k] = makers[game],
      orig = m[k];
    vi.spyOn(m, k).mockImplementation((...args: any[]) => {
      const r = orig(...args);
      if (!round || game !== "bingo") round = r;
      return r;
    });
  }
  if (game === "listenchoose") {
    const m = makers[game][0],
      orig = m.updateGameState;
    vi.spyOn(m, "updateGameState").mockImplementation(
      (...args: any[]) => (round = orig(...args)),
    );
  }
  const next = (good: string, bad?: string) => {
    if (bad) {
      click(bad, 180);
      snap();
      wait(1000);
    }
    click(good, 1300);
  };
  const won = () => has("win-overlay");
  try {
    render(<App />);
    if (game !== "carmode") tap("menu-" + game);
    wait(1200);
    snap();
    if (has("play-button")) {
      click("play-button");
      snap();
    }
    if (find(/^scene-pick-/)) {
      click(game === "story" ? "scene-pick-acorn" : find(/^scene-pick-/), 2000);
      snap();
    }
    if (game.startsWith("cm-") || game === "memory") {
      const cards = ids().filter((x) => /^(concept|memory)-card-/.test(x));
      const groups: Record<string, string[]> = {};
      for (const k of cards) {
        const key =
          game === "memory"
            ? k.split("-").at(-1)!
            : k.slice(0, k.lastIndexOf("-"));
        (groups[key] ??= []).push(k);
      }
      const pairs = Object.values(groups);
      click(pairs[0][0], 300);
      click(pairs[1][0], 150);
      snap();
      wait(1800);
      for (let [a, b] of pairs) {
        if (/-(audio|sound)$/.test(b)) [a, b] = [b, a];
        click(a, 300);
        if (has("concept-replay")) click("concept-replay", 200);
        click(b, 1400);
        snap();
      }
    } else if (game === "puzzle") {
      click("puzzle-peek", 2600);
      snap();
      for (let i = 0; i < 20 && !won(); i++) {
        const first = find(/^puzzle-tile-(\d+)-piece-(?!\1$)/);
        if (!first) break;
        click(first, 250);
        click(
          find(new RegExp("^puzzle-tile-" + first.split("-").at(-1) + "-")),
          400,
        );
      }
    } else if (game === "diff" || game === "hidden") {
      const side = game === "diff" ? "left" : "hidden";
      click(side + "-backdrop");
      for (const key of ids().filter((x) => x.startsWith(side + "-target-")))
        click(key);
    } else if (game === "story") {
      for (let i = 0; i < 5; i++) {
        const choice = find(/^story-choice-[^-]+$/);
        if (!choice) break;
        click(choice, 500);
        if (has("story-skip") && i === 0) click("story-skip");
        wait(4000);
        snap();
      }
    } else if (game === "sticker") {
      const tray = ids().filter((x) => /^sticker-tray-(?!scroll)/.test(x));
      click(tray[0]);
      click(tray[1]);
      snap();
      click("sticker-clear");
      snap();
      click("sticker-undo");
      snap();
    } else if (game === "escape") {
      for (const k of [
        "spot-chest",
        "spot-pillow",
        "spot-pillow",
        "item-key",
        "spot-chest",
        "spot-chest",
        "item-bone",
        "spot-pen",
      ]) {
        if (has("escape-" + k)) click("escape-" + k, 5500);
        snap();
      }
    } else if (game === "carmode") {
      click("carmode-tap");
      for (let i = 0; i < 25 && !won(); i++) {
        wait(1600);
        if (i % 3 === 0) snap();
      }
    } else if (game === "musicbox") {
      for (let i = 0; i < 16; i++) {
        const el = get("musicbox-stage");
        fireEvent.pointerDown(el, { pointerId: 1, clientX: 200, clientY: 200 });
        fireEvent.pointerUp(el, { pointerId: 1 });
        wait(550);
        log.push("pointer " + (i + 1) + " • calls " + played.mock.calls.length);
      }
    } else
      for (let i = 0; i < 15 && !won(); i++) {
        const first = i === 0;
        let good = "",
          bad = "";
        switch (game) {
          case "spotit": {
            const top = ids().filter((x) => x.startsWith("top-symbol-"));
            good = top.find((x) => has(x.replace("top", "bottom")))!;
            bad = top.find((x) => x !== good)!;
            break;
          }
          case "shadow":
            good = find(/^shadow-answer/).replace("answer", "option");
            bad = ids().find(
              (x) => x.startsWith("shadow-option") && x !== good,
            )!;
            break;
          case "oddone":
            good = find(/-odd$/);
            bad = find(/^oddone-item-.*(?<!-odd)$/);
            break;
          case "rules": {
            if (first) click(find(/-n$/));
            for (const k of ids().filter((x) => x.endsWith("-y")))
              click(k, 180);
            wait(1200);
            break;
          }
          case "count": {
            const set = ids().filter((x) => /^count-critter-\d+$/.test(x));
            for (const k of set) {
              click(k, 120);
              if (first && k === set[0] && has(k + "-tapped"))
                click(k + "-tapped", 50);
            }
            wait(900);
            good = find(/-answer$/);
            bad = find(/^count-choice-\d+$/);
            break;
          }
          case "compare":
            good = find(/-correct$/);
            bad = find(/^compare-plate-.*\d$/);
            break;
          case "balance":
            good = "choice-" + round.answer;
            bad = ids().find((x) => x.startsWith("choice-") && x !== good)!;
            break;
          case "sums": {
            const [a, b] = find(/^sums-stage/)
              .split("-")[2]
              .split("+")
              .map(Number);
            good = "sums-choice-" + (a + b) + "-answer";
            bad = ids().find(
              (x) => x.startsWith("sums-choice-") && x !== good,
            )!;
            break;
          }
          case "bingo":
            good = "bingo-cell-" + round.calls[i].answerIdx;
            bad = "bingo-cell-" + ((round.calls[i].answerIdx + 1) % 9);
            break;
          case "letters":
          case "numbers":
          case "rhyme":
          case "sounds":
            good = game + "-tile-" + round.answerIdx;
            bad = game + "-tile-" + (round.answerIdx ? 0 : 1);
            break;
          case "phonicsdoors":
          case "missingletter": {
            const pre = game === "phonicsdoors" ? "door-" : "letter-";
            good = pre + round.answerIndex;
            bad = pre + (round.answerIndex ? 0 : 1);
            break;
          }
          case "spell": {
            const pool = round.tiles.slice();
            if (first)
              click(
                "spell-tile-" +
                  pool.find((t: any) => t.char !== round.chars[0]).id,
              );
            for (const ch of round.chars) {
              const j = pool.findIndex((t: any) => t.char === ch);
              click("spell-tile-" + pool.splice(j, 1)[0].id, 180);
            }
            wait(1200);
            break;
          }
          case "listenchoose": {
            const r = round.currentRound;
            const n = r.choices.findIndex((c: any) => c.icon === r.target.icon);
            good = "choice-" + r.target.icon;
            bad = "choice-" + r.choices[n ? 0 : 1].icon;
            break;
          }
          case "highlow":
          case "fastslow":
          case "samediff": {
            const opts =
              game === "highlow"
                ? ["high", "low"]
                : game === "fastslow"
                  ? ["fast", "slow"]
                  : ["same", "diff"];
            const isA =
              game === "highlow"
                ? round.noteB > round.noteA
                : game === "fastslow"
                  ? makers[game][0].getActualSpeed(round) === "fast"
                  : round.answer === "same";
            const a = game + "-" + opts[isA ? 0 : 1],
              b = game + "-" + opts[isA ? 1 : 0];
            until(() => has(a));
            if (won()) break;
            if (first) {
              click(game + "-replay", 400);
              until(() => has(a));
              snap();
              click(b, 200);
              snap();
              wait(1400);
              until(() => has(a));
            }
            click(a, 1600);
            break;
          }
          case "bells": {
            until(() => has("tap-dot-row"));
            if (won()) break;
            if (first) {
              click("replay-button", 300);
              until(() => has("tap-dot-row"));
              snap();
            }
            for (const b of round.sequence) click("bell-" + b, 400);
            wait(1300);
            break;
          }
          case "echobeat":
          case "steadybeat": {
            const echo = game === "echobeat",
              key = echo ? "echobeat-drum" : "steadybeat-circle";
            until(
              () => get(key).getAttribute("aria-disabled") !== "true",
              12000,
              50,
            );
            if (won()) break;
            if (first) snap();
            if (echo) {
              click(key, 0);
              for (const gap of round.gaps) {
                wait(Math.round(gap * 1000));
                tap(key);
              }
              wait(1600);
            } else {
              for (let j = 0; j < round.beatsPerRound; j++) {
                wait(Math.round(60000 / round.bpm));
                tap(key);
              }
              wait(1800);
              snap();
              wait(1300);
            }
            break;
          }
          default:
            throw Error("Add a walkthrough for " + game);
        }
        if (good) next(good, first ? bad : undefined);
        snap();
      }
    wait(2000);
    snap();
    if (game === "musicbox") {
      expect(played.mock.calls.length).toBeGreaterThanOrEqual(16);
      click("back-button");
      click(find(/^scene-pick-/));
      expect(has("musicbox-stage")).toBe(true);
    } else if (game === "sticker") {
      expect(ids().filter((x) => x.startsWith("sticker-placed-"))).toHaveLength(
        2,
      );
      click("back-button");
      click("scene-pick-d-farm");
      expect(find(/^sticker-placed/)).toBeUndefined();
    } else if (game === "story") {
      click("story-restart");
      expect(has("story-text-start")).toBe(true);
    } else if (game === "carmode") {
      expect(document.body.textContent).toContain(t(lang, "carmode.done"));
      click(find(/^carmode-pack-/));
      expect(get("carmode-score").textContent).toContain("1/3");
    } else {
      expect(won()).toBe(true);
      click("play-again", 1200);
      snap();
      expect(won()).toBe(false);
    }

    snap();
    log.push("restarted");
    for (let n = 0; n < 2 && !has("menu-spotit"); n++)
      click("back-button", 200);
    expect(has("menu-spotit")).toBe(true);
    log.push("home");
  } catch (e) {
    snap();
    log.push(String(e).slice(0, 120));
    throw e;
  } finally {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
    if (process.env.KGB_TRACE)
      writeFileSync(process.env.KGB_TRACE, JSON.stringify(output, null, 1));
  }
}
const games = [...ALL_MENU_CARDS.map((card) => card.route), "carmode"];
test.each(games)("play %s, restart, return home", run, 30000);
