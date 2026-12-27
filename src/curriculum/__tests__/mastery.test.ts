import { describe, expect, it } from "vitest";
import { fresh, session, validProgress } from "../mastery";
import { exercises } from "../bridges";
import { initGameState, updateGameState } from "../../games/listenchoose/logic";
import { makeCountRound } from "../../games/count/logic";
import { makeSumsRound } from "../../games/sums/logic";
import { makeNumberRound, settingsForNumbers } from "../../games/numbers/logic";
import { makeLetterRound } from "../../games/letters/logic";
import { makeRng } from "../../rng";

const save = () => {};

describe("learning evidence", () => {
  it("counts eventual completion separately from first attempts and targeted help", () => {
    const p = fresh();
    const game = session(p, "all", save);
    game.hint("apple");
    game.finish("pear");
    game.finish("apple");
    game.miss();
    game.miss();
    game.finish("cat");
    expect(p.completed).toBe(3);
    expect(p.independent).toBe(1);
    expect(p.evidence).toEqual([true, false, false]);
    expect(game.practice()).toBe(true);
    expect(game.due()).toBeUndefined();
    game.finish("dog");
    expect(game.due()).toBe("apple");
    game.finish("apple");
    expect(game.due()).toBe("cat");
    game.finish("cat");
    expect(p.review).toEqual([]);
  });

  it("carries a late miss into a new session", () => {
    const p = fresh();
    const game = session(p, "all", save);
    game.miss();
    game.finish("cat");
    expect(session(p, "all", save).due()).toBe("cat");
  });

  it("moves one tier at a time and waits until a new session to apply it", () => {
    const p = fresh();
    const game = session(p, "all", save);
    for (let i = 0; i < 20; i++) game.finish();
    expect(game.level).toBe("easy");
    expect(game.changed()).toBe(true);
    const harder = session(p, "all", save);
    expect(harder.level).toBe("medium");
    for (let i = 0; i < 6; i++) {
      harder.hint();
      harder.finish();
    }
    expect(harder.level).toBe("medium");
    expect(session(p, "all", save).level).toBe("easy");
    expect(validProgress(p)).toBe(true);
  });

  it("respects manual levels and keeps automatic evidence separate", () => {
    const p = fresh();
    const manual = session(p, "hard", save);
    for (let i = 0; i < 10; i++) manual.finish();
    expect(manual.level).toBe("hard");
    expect(manual.changed()).toBe(false);
    expect(p.evidence).toEqual([]);
    expect(p.completed).toBe(10);
  });

  it("keeps coached wins in Listen & Choose at the introductory level", () => {
    const rng = makeRng(337);
    let state = initGameState(rng);
    for (let i = 0; i < 12; i++) {
      const { target, distractor } = state.currentRound;
      state = updateGameState(state, distractor.icon, rng);
      state = updateGameState(state, distractor.icon, rng);
      expect(state.highlightCorrect).toBe(true);
      state = updateGameState(state, target.icon, rng);
    }
    expect(state.won).toBe(true);
    expect(state.level).toBe(1);
    expect(state.independent).toBe(0);
  });

  it("rebuilds the requested target with legal choices for each activity", () => {
    const rng = makeRng(123);
    const first = initGameState(rng).currentRound;
    const retry = initGameState(rng, "easy", "en", first.target.icon).currentRound;
    expect(retry.target.icon).toBe(first.target.icon);
    expect(retry.choices.filter(w => w.icon === first.target.icon)).toHaveLength(1);
    expect(makeCountRound(rng, "easy", undefined, undefined, "3").n).toBe(3);
    expect(makeCountRound(rng, "easy", undefined, undefined, "9").n).toBeLessThanOrEqual(5);
    const sums = makeSumsRound(rng, "easy", "4");
    expect(sums.a + sums.b).toBe(4);
    const numbers = makeNumberRound(rng, settingsForNumbers("easy", "en"), "en", undefined, "0");
    expect(numbers.tiles[numbers.answerIdx].n).toBe(0);
    const letters = makeLetterRound(rng, "upper", 6, undefined, "en", "M");
    expect(letters.tiles[letters.answerIdx].key).toBe("M");
  });

  it("provides distinct answers and localized exercises", () => {
    for (const lang of ["en", "ja", "cmn", "yue"] as const) {
      for (const game of ["count", "compare", "numbers", "bingo", "cm-shapes"]) {
        const rounds = exercises(game, lang);
        expect(rounds.length).toBeGreaterThan(1);
        for (const round of rounds) {
          expect(round.answer).not.toBe(round.other);
          expect(round.voice[0]).toBeTruthy();
        }
      }
      expect(exercises("letters", lang)).toHaveLength(lang === "en" ? 3 : 0);
    }
  });
});

it("records an abandoned challenge once even after multiple taps", () => {
  const p = fresh();
  const play = session(p, "all", save);
  play.miss();
  play.miss();
  expect(p.evidence).toEqual([false]);
  expect(p.completed).toBe(0);
  play.finish();
  expect(p.evidence).toEqual([false]);
  expect(p.completed).toBe(1);
});

it("keeps review targets within the selected tier", () => {
  const p = fresh();
  const hard = session(p, "hard", save);
  hard.miss();
  hard.finish("18");
  expect(session(p, "all", save).due()).toBeUndefined();
  expect(session(p, "hard", save).due()).toBe("18");
});
