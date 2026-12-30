import { expect, test } from "vitest";
import { practicePairs, pairsForDifficulty } from "./logic";

test("automatic practice expands after three independent rounds and contracts after help", () => {
  expect(practicePairs("medium", "letters", [])).toBe(4);
  expect(practicePairs("medium", "letters", [true, true, false, true])).toBe(6);
  expect(practicePairs("medium", "letters", [true, true, false, true, false])).toBe(4);
  expect(practicePairs("medium", "letters")).toBe(6);
  expect(practicePairs("hard", "letters", [])).toBe(8);
  expect(practicePairs("medium", "shapes-objects", [])).toBe(pairsForDifficulty("medium", "shapes-objects"));
});
