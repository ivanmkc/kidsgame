import { describe, expect, it } from "vitest";
import { ALL_MENU_CARDS, CardKey } from "../../menuCards";
import { CURRICULUM_PATH } from "../path";

describe("CURRICULUM_PATH", () => {
  it("maps early literacy strand progressions", () => {
    expect(CURRICULUM_PATH["listenchoose"]).toBe("sounds");
    expect(CURRICULUM_PATH["sounds"]).toBe("rhyme");
    expect(CURRICULUM_PATH["rhyme"]).toBe("letters");
    expect(CURRICULUM_PATH["letters"]).toBe("spell");
    expect(CURRICULUM_PATH["spell"]).toBe("bingo");
    expect(CURRICULUM_PATH["bingo"]).toBe("story");
  });

  it("maps numeracy strand progressions", () => {
    expect(CURRICULUM_PATH["numbers"]).toBe("compare");
    expect(CURRICULUM_PATH["count"]).toBe("numbers");
    expect(CURRICULUM_PATH["compare"]).toBe("sums");
    expect(CURRICULUM_PATH["sums"]).toBe("balance");
  });

  it("maps music strand progressions", () => {
    expect(CURRICULUM_PATH["musicbox"]).toBe("highlow");
    expect(CURRICULUM_PATH["samediff"]).toBe("bells");
    expect(CURRICULUM_PATH["highlow"]).toBe("samediff");
    expect(CURRICULUM_PATH["bells"]).toBe("fastslow");
    expect(CURRICULUM_PATH["fastslow"]).toBe("steadybeat");
    expect(CURRICULUM_PATH["steadybeat"]).toBe("echobeat");
  });

  it("maps languages strand progressions", () => {
    expect(CURRICULUM_PATH["carmode"]).toBe("bingo");
  });

  it("maps executive function strand progressions", () => {
    expect(CURRICULUM_PATH["sticker"]).toBe("shadow");
    expect(CURRICULUM_PATH["shadow"]).toBe("diff");
    expect(CURRICULUM_PATH["diff"]).toBe("hidden");
    expect(CURRICULUM_PATH["hidden"]).toBe("oddone");
    expect(CURRICULUM_PATH["oddone"]).toBe("rules");
    expect(CURRICULUM_PATH["cm-mixed"]).toBe("puzzle");
    expect(CURRICULUM_PATH["memory"]).toBe("cm-shapes");
    expect(CURRICULUM_PATH["puzzle"]).toBe("escape");
    expect(CURRICULUM_PATH["rules"]).toBe("cm-mixed");
  });

  it("contains only destinations that resolve to existing menu cards or shipped cards", () => {
    const cardKeys = new Set(ALL_MENU_CARDS.map((c) => c.key));
    for (const [fromKey, toKey] of Object.entries(CURRICULUM_PATH)) {
      expect(fromKey).toBeTruthy();
      expect(toKey).toBeTruthy();
      if (toKey !== "escape") {
        expect(cardKeys.has(toKey as CardKey)).toBe(true);
      }
    }
  });

  it("contains no circular progression chains", () => {
    for (const startKey of Object.keys(CURRICULUM_PATH) as CardKey[]) {
      const visited = new Set<CardKey>();
      let current: CardKey | undefined = startKey;
      while (current) {
        expect(visited.has(current)).toBe(false);
        visited.add(current);
        current = CURRICULUM_PATH[current];
      }
    }
  });
});
