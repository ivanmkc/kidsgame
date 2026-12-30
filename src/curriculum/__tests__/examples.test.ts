import { describe, expect, it } from "vitest";
import { VOICE } from "../../assets/voice";
import { ALL_MENU_CARDS } from "../../menuCards";
import examples from "../examples.json";

describe("unscored practice", () => {
  it("covers the catalogue and the passenger activity", () => {
    const keys = new Set([
      ...ALL_MENU_CARDS.map((c) => c.key),
      "carmode",
      "escape",
      "phonicsdoors",
      "missingletter",
    ]);
    expect(Object.keys(examples).sort()).toEqual([...keys].sort());
  });
  for (const [key, row] of Object.entries(examples)) {
    it(key + " has a voice and two distinct choices", () => {
      expect(VOICE[row.lesson]).toMatch(/\.mp3$/);
      expect(new Set(row.choices).size).toBe(2);
      expect(row.choices[row.answer]).toBeTruthy();
      // Text-style diagonal arrows can render as missing glyphs on phones.
      expect([...row.cue, ...row.choices].join(" ")).not.toMatch(
        /[↗↘](?!\uFE0F)/,
      );
      expect(row.cue.length).toBe(2);
      expect(row.guide).toBeGreaterThanOrEqual(0);
      expect(row.guide).toBeLessThan(9);
    });
  }
});
