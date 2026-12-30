import { expect, test } from "vitest";
import { makeRng } from "../../rng";
import { makeBalanceRound } from "../balance/logic";
import { makeCompareRound } from "../compare/logic";
import { makeSumsRound } from "../sums/logic";

test("repeat totals change the partition, retain valid choices and preserve quantities", () => {
  const rng = makeRng(800);
  for (let i = 0; i < 100; i++) {
    const first = makeBalanceRound(rng, "hard");
    const second = makeBalanceRound(rng, "hard", first);
    expect(second.leftCount + second.rightCount).toBe(first.total);
    expect(second.answer).not.toBe(first.answer);
    expect(second.choices).toContain(second.answer);
    const sum = makeSumsRound(rng, "hard");
    const next = makeSumsRound(rng, "hard", String(sum.sum), sum);
    // 1 + 1 has no alternative split. A different total must intervene
    // before returning to the original review.
    if (sum.sum === 2) expect(next.sum).toBeGreaterThan(2);
    const retry = sum.sum === 2 ? makeSumsRound(rng, "hard", "2", next) : next;
    expect(retry.a + retry.b).toBe(sum.sum);
    if (sum.sum > 2) expect(retry.a).not.toBe(sum.a);
    if (sum.sum > 3) expect(retry.a).not.toBe(sum.b);
    expect(retry.aPositions.length).toBe(retry.a);
    expect(retry.bPositions.length).toBe(retry.b);
  }
});

test("either the smaller or larger group can have smaller objects", () => {
  const rng = makeRng(19);
  const relationships = new Set<boolean>();
  for (let i = 0; i < 80; i++) {
    const { left, right } = makeCompareRound(rng, "medium");
    relationships.add((left.count > right.count) === !!left.scale);
  }
  expect(relationships.size).toBe(2);
});
