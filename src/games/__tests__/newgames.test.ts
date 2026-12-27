import { describe, expect, it } from "vitest";
import { DIFFICULTIES } from "../../difficulty";
import { manifest } from "../../manifest";
import { makeRng } from "../../rng";
import { PlayerIx } from "../../multiplayer";
import {
  DuelState,
  duelInit,
  duelResolve,
  duelWinner,
  nextStarter,
} from "../../components/memoryLogic";
import { buildBoard } from "../memory/logic";
import { isSolved, makePuzzle, swap } from "../puzzle/logic";

describe("memory match", () => {
  it.each([4, 6, 8])(
    "builds a %i-pair board with each icon exactly twice",
    (pairs) => {
      for (let seed = 1; seed <= 20; seed++) {
        const board = buildBoard(makeRng(seed), manifest.spotit.icons, pairs);
        expect(board).toHaveLength(pairs * 2);
        const counts = new Map<string, number>();
        for (const c of board)
          counts.set(c.icon, (counts.get(c.icon) ?? 0) + 1);
        expect(counts.size).toBe(pairs);
        for (const n of counts.values()) expect(n).toBe(2);
        expect(new Set(board.map((c) => c.key)).size).toBe(board.length);
      }
    },
  );
});

describe("memory duel", () => {
  it("a match keeps the turn and credits the scorer (classic extra-turn)", () => {
    const s = duelResolve(duelInit(0), true);
    expect(s.turn).toBe(0);
    expect(s.pairs).toEqual([1, 0]);
    const s2 = duelResolve(duelInit(1), true);
    expect(s2.turn).toBe(1);
    expect(s2.pairs).toEqual([0, 1]);
  });

  it("a miss flips the turn and credits nobody", () => {
    const s = duelResolve(duelInit(0), false);
    expect(s.turn).toBe(1);
    expect(s.pairs).toEqual([0, 0]);
    const s2 = duelResolve(s, false);
    expect(s2.turn).toBe(0);
    expect(s2.pairs).toEqual([0, 0]);
  });

  it("random full games: pair credits always sum to totalPairs", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const rng = makeRng(seed);
      const totalPairs = 4 + Math.floor(rng() * 5);
      let s: DuelState = duelInit(rng() < 0.5 ? 0 : 1);
      let remaining = totalPairs;
      while (remaining > 0) {
        const isMatch = rng() < 0.4;
        if (isMatch) remaining -= 1;
        s = duelResolve(s, isMatch);
      }
      expect(s.pairs[0] + s.pairs[1]).toBe(totalPairs);
    }
  });

  it("duelWinner: both ways and the tie", () => {
    expect(duelWinner({ turn: 0, pairs: [3, 1] })).toBe(0);
    expect(duelWinner({ turn: 1, pairs: [1, 3] })).toBe(1);
    expect(duelWinner({ turn: 0, pairs: [2, 2] })).toBe("tie");
  });

  it("nextStarter: the loser starts the rematch; ties alternate from the last mover", () => {
    expect(nextStarter({ turn: 0, pairs: [3, 1] })).toBe(1);
    expect(nextStarter({ turn: 1, pairs: [1, 3] })).toBe(0);
    expect(nextStarter({ turn: 0, pairs: [2, 2] })).toBe(1);
    expect(nextStarter({ turn: 1, pairs: [2, 2] })).toBe(0);
    const _typecheck: PlayerIx = nextStarter({ turn: 0, pairs: [0, 1] });
    expect(_typecheck).toBe(0);
  });
});

describe("picture puzzle", () => {
  it.each([6, 9, 12])(
    "size %i: never starts solved, every piece once",
    (size) => {
      for (let seed = 1; seed <= 30; seed++) {
        const perm = makePuzzle(makeRng(seed), size);
        expect(perm).toHaveLength(size);
        expect(isSolved(perm)).toBe(false);
        expect(new Set(perm).size).toBe(size);
      }
    },
  );

  it("swapping toward identity solves it", () => {
    let perm = makePuzzle(makeRng(7), 12);
    let guard = 0;
    while (!isSolved(perm) && guard++ < 30) {
      const pos = perm.findIndex((piece, i) => piece !== i);
      const target = perm.indexOf(pos);
      perm = swap(perm, pos, target);
    }
    expect(isSolved(perm)).toBe(true);
  });
});

describe("difficulty table", () => {
  it("is monotonic: harder means more rounds, pairs, tiles", () => {
    const { easy, medium, hard } = DIFFICULTIES;
    expect(easy.spotitRounds).toBeLessThan(medium.spotitRounds);
    expect(medium.spotitRounds).toBeLessThan(hard.spotitRounds);
    expect(easy.memoryPairs).toBeLessThan(medium.memoryPairs);
    expect(medium.memoryPairs).toBeLessThan(hard.memoryPairs);
    expect(easy.puzzleCols * easy.puzzleRows).toBeLessThan(
      medium.puzzleCols * medium.puzzleRows,
    );
    expect(medium.puzzleCols * medium.puzzleRows).toBeLessThan(
      hard.puzzleCols * hard.puzzleRows,
    );
    expect(easy.diffHint).toBe(true);
    expect(easy.rulesTiles).toBeLessThan(medium.rulesTiles);
    expect(medium.rulesTiles).toBeLessThan(hard.rulesTiles);
    expect(hard.rulesRecallFrom).toBeLessThan(medium.rulesRecallFrom);
    expect(easy.duelWins).toBeLessThan(medium.duelWins);
    expect(medium.duelWins).toBeLessThan(hard.duelWins);
    expect(easy.duelHintSecs).toBeLessThan(medium.duelHintSecs);
    expect(medium.duelHintSecs).toBeLessThan(hard.duelHintSecs);
  });

  it("memory pairs never exceed available icons", () => {
    for (const d of Object.values(DIFFICULTIES)) {
      expect(d.memoryPairs).toBeLessThanOrEqual(manifest.spotit.icons.length);
    }
  });
});

describe("shadow match", () => {
  it("answer among options; options unique; transforms only when enabled", async () => {
    const { makeShadowRound } = await import("../shadow/logic");
    const diffs = [
      { choices: 3, categoryDistractors: false, transform: false },
      { choices: 4, categoryDistractors: true, transform: true },
      { choices: 5, categoryDistractors: true, transform: true },
    ];
    for (let seed = 1; seed <= 40; seed++) {
      for (const d of diffs) {
        const r = makeShadowRound(
          makeRng(seed * d.choices),
          manifest.spotit.icons,
          d,
        );
        expect(r.options).toHaveLength(d.choices);
        expect(new Set(r.options).size).toBe(d.choices);
        expect(r.options).toContain(r.answer);
        if (!d.transform) {
          expect(r.rotation).toBe(0);
          expect(r.mirrored).toBe(false);
        }
      }
    }
  });

  it("never offers an icon whose silhouette is the same shape as the answer", async () => {
    // The pig and the panda cast the same shadow — a round head with two
    // small rounded ears (IoU 0.93, measured by
    // tools/shadow_confusability.py). Whichever is the answer, the other
    // cannot be on the board: nothing in the shadow separates them.
    const { makeShadowRound, SHADOW_TWINS } = await import("../shadow/logic");
    const diffs = [
      { choices: 3, categoryDistractors: false, transform: false },
      { choices: 4, categoryDistractors: true, transform: true },
      { choices: 5, categoryDistractors: true, transform: true },
    ];
    let sawTwinAnswer = false;
    for (let seed = 1; seed <= 600; seed++) {
      for (const d of diffs) {
        const r = makeShadowRound(
          makeRng(seed * d.choices),
          manifest.spotit.icons,
          d,
        );
        expect(r.options).toHaveLength(d.choices);
        expect(r.options).toContain(r.answer);
        const twins = SHADOW_TWINS[r.answer] ?? [];
        if (twins.length) sawTwinAnswer = true;
        for (const twin of twins) expect(r.options).not.toContain(twin);
      }
    }
    expect(sawTwinAnswer).toBe(true); // the guard was actually exercised
  });
});

describe("odd one out (which does not belong)", () => {
  it("n-1 same-category items + one intruder at oddIndex", async () => {
    const { makeOddOneRound } = await import("../oddone/logic");
    const { categoryOf } = await import("../../curriculum/iconCategories");
    const { CURRICULUM } = await import("../../curriculum/content");
    for (let seed = 1; seed <= 40; seed++) {
      for (const n of [4, 6, 9]) {
        const r = makeOddOneRound(makeRng(seed * n), manifest.spotit.icons, n);
        expect(r.items).toHaveLength(n);
        const available = CURRICULUM.categories[r.baseCategory].length;
        expect(new Set(r.items).size).toBe(Math.min(available, n - 1) + 1);
        expect(r.items[r.oddIndex]).toBe(r.odd);
        expect(categoryOf(r.odd)).toBe(r.oddCategory);
        expect(r.oddCategory).not.toBe(r.baseCategory);
        for (let i = 0; i < n; i++) {
          if (i !== r.oddIndex)
            expect(categoryOf(r.items[i])).toBe(r.baseCategory);
        }
      }
    }
  });

  it("hard difficulty (n=9) selects diverse base categories across rounds", async () => {
    const { makeOddOneRound } = await import("../oddone/logic");
    const { CURRICULUM } = await import("../../curriculum/content");
    const seenBases = new Set<string>();
    for (let seed = 1; seed <= 100; seed++) {
      const r = makeOddOneRound(makeRng(seed), manifest.spotit.icons, 9);
      seenBases.add(r.baseCategory);
    }
    expect(seenBases).toEqual(new Set(Object.keys(CURRICULUM.categories)));
  });

  it("the intruder never comes from a category that conflicts with the base", async () => {
    // CATEGORY_CONFLICTS says animals read as nature too, and edible animals
    // read as food. Rule Time already honours that for its fillers; asked
    // "which one is NOT a flower, rainbow or star?" or "which one is NOT
    // food?", a kid who counts the butterfly as nature or seafood as food
    // has nowhere to go, so the intruder must not come from there either.
    const { makeOddOneRound } = await import("../oddone/logic");
    const { CATEGORY_CONFLICTS } = await import("../../curriculum/iconCategories");
    const seenConflictedBases = new Set<string>();
    for (let seed = 1; seed <= 400; seed++) {
      for (const n of [4, 6, 9]) {
        const r = makeOddOneRound(makeRng(seed * n), manifest.spotit.icons, n);
        const conflicts = CATEGORY_CONFLICTS[r.baseCategory] ?? [];
        if (conflicts.length) seenConflictedBases.add(r.baseCategory);
        expect(
          conflicts,
          `${r.baseCategory} vs ${r.oddCategory}`,
        ).not.toContain(r.oddCategory);
      }
    }
    expect(seenConflictedBases).toEqual(new Set(["nature", "food"]));
  });

  it("food rounds never draw an animal intruder", async () => {
    const { makeOddOneRound } = await import("../oddone/logic");
    let foodRounds = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const r = makeOddOneRound(makeRng(seed), manifest.spotit.icons, 4);
      if (r.baseCategory === "food") {
        foodRounds++;
        expect(r.oddCategory).not.toBe("animals");
      }
    }
    expect(foodRounds).toBeGreaterThan(0);
  });

  it("every category the round builder can pick has a spoken question in all four langs", async () => {
    const { CATEGORY_TEXT } = await import("../../curriculum/iconCategories");
    const { CURRICULUM } = await import("../../curriculum/content");
    const { t } = await import("../../i18n");
    // The generic "Which one does not belong?" fallback tells a kid nothing
    // about WHICH group the board is built from, so no category may reach it.
    expect(Object.keys(CATEGORY_TEXT).sort()).toEqual(
      Object.keys(CURRICULUM.categories).sort(),
    );
    for (const [name, text] of Object.entries(CATEGORY_TEXT)) {
      expect(text.tap, name).toBeTruthy();
      for (const lang of ["en", "ja", "cmn", "yue"] as const) {
        expect(t(lang, text.not), `${name}/${lang}`).toBeTruthy();
      }
    }
  });
});

describe("rule time", () => {
  it("rounds have the right matches and recall flag", async () => {
    const { makeRules, makeRulesRound } = await import("../rules/logic");
    const { CURRICULUM } = await import("../../curriculum/content");
    for (let seed = 1; seed <= 30; seed++) {
      const rng = makeRng(seed);
      const rules = makeRules(rng, 5);
      expect(rules).toHaveLength(5);
      for (let idx = 0; idx < 5; idx++) {
        const round = makeRulesRound(
          rng,
          manifest.spotit.icons,
          rules,
          idx,
          8,
          idx === 3,
        );
        expect(round.tiles).toHaveLength(8);
        const matches = round.tiles.filter((t) => t.isMatch);
        expect(matches.length).toBe(round.matchCount);
        expect(matches.length).toBeGreaterThanOrEqual(2);
        for (const t of round.tiles) {
          const inCat = CURRICULUM.categories[round.rule.category].includes(
            t.icon,
          );
          expect(t.isMatch).toBe(inCat);
        }
        expect(round.isRecall).toBe(idx === 3);
      }
    }
  });
});

describe("sticker pinch transform", () => {
  it("scales size with finger distance and clamps", async () => {
    const { pinchTransform } = await import("../sticker/pinch");
    const start = { x0: 100, y0: 100, x1: 200, y1: 100 };
    const wider = { x0: 50, y0: 100, x1: 250, y1: 100 };
    expect(pinchTransform(start, wider, 0.1, 0).size).toBeCloseTo(0.2);
    expect(pinchTransform(start, wider, 0.3, 0).size).toBe(0.32); // clamp
  });
  it("rotates with finger angle", async () => {
    const { pinchTransform } = await import("../sticker/pinch");
    const start = { x0: 100, y0: 100, x1: 200, y1: 100 };
    const turned = { x0: 100, y0: 100, x1: 100, y1: 200 }; // 90deg
    expect(pinchTransform(start, turned, 0.1, 10).rotation).toBeCloseTo(100);
  });
  it("ignores noisy start angle when fingers start too close together", async () => {
    const { pinchTransform } = await import("../sticker/pinch");
    const start = { x0: 100, y0: 100, x1: 101.414, y1: 101.414 }; // dist = 2 <= 8, 45deg
    const now = { x0: 50, y0: 100, x1: 150, y1: 100 }; // dist = 100, 0deg
    expect(pinchTransform(start, now, 0.1, 25).rotation).toBe(25);
  });
});
