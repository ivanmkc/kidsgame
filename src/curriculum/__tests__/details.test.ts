import { describe, expect, it } from "vitest";
import { difficultyDetail } from "../details";

describe("menu difficulty details", () => {
  it("reflects the chosen level and deck capacity", () => {
    expect(difficultyDetail("memory", "easy", "en")).toBe("4 pairs");
    expect(difficultyDetail("memory", "hard", "en")).toBe("8 pairs");
    expect(difficultyDetail("cm-animals", "hard", "en")).toBe("8 pairs");
    expect(difficultyDetail("puzzle", "hard", "en")).toBe("4 × 3");
    expect(difficultyDetail("balance", "medium", "en")).toBe("3–7");
  });
  it("uses the live search, music and literacy settings", () => {
    expect(difficultyDetail("shadow", "easy", "en")).toBe("3 tiles");
    expect(difficultyDetail("shadow", "hard", "en")).toBe("5 tiles ↻");
    expect(difficultyDetail("oddone", "hard", "en")).toBe("9 tiles");
    expect(difficultyDetail("diff", "easy", "en")).toBe("Find 3 💡");
    expect(difficultyDetail("hidden", "hard", "en")).toBe("Find 8 ⏱");
    expect(difficultyDetail("bells", "medium", "en")).toBe("6 rounds");
    expect(difficultyDetail("letters", "hard", "ja")).toContain("12");
  });
  it("respects locale and skips free play", () => {
    expect(difficultyDetail("numbers", "easy", "ja")).toBe("1–5");
    expect(difficultyDetail("memory", "easy", "cmn")).toBe("4 对");
    expect(difficultyDetail("sticker", "hard", "en")).toBe("");
    expect(difficultyDetail("story", "easy", "en")).toBe("");
  });
});
