import { Difficulty, settingsFor } from "../difficulty";
import { t } from "../i18n";
import { Lang } from "../lang";
import type { CardKey } from "../menuCards";
import { settingsForNumbers } from "../games/numbers/logic";
import { ConceptMatchDeck, DECK_TO_CARD_KEY, pairsForDifficulty } from "../games/conceptmatch/logic";
import { CURRICULUM } from "./content";

export function difficultyDetail(key: CardKey, level: Difficulty, lang: Lang) {
  const settings = settingsFor(level);
  const { count, compare, balance, sums } = CURRICULUM.numbers;
  const pairs = (n: number) => t(lang, "detail.pairs", { n });
  const deck = (Object.keys(DECK_TO_CARD_KEY) as ConceptMatchDeck[])
    .find(id => DECK_TO_CARD_KEY[id] === key);
  if (deck) return pairs(pairsForDifficulty(level, deck));
  switch (key) {
    case "memory": return pairs(settings.memoryPairs);
    case "puzzle": return `${settings.puzzleCols} × ${settings.puzzleRows}`;
    case "numbers": {
      const { min, max } = settingsForNumbers(level, lang);
      return `${min}–${max}`;
    }
    case "count": return `${count[level].min}–${count[level].max}`;
    case "compare": return compare[level].range.join("–");
    case "balance": return `3–${balance[level].maxTotal}`;
    case "sums": return `2–${sums[level].maxSum}`;
    case "spotit": return t(lang, "detail.rounds", { n: settings.spotitRounds });
    case "rules": return t(lang, "detail.tiles", { n: settings.rulesTiles });
    case "diff": return t(lang, "detail.targets", { n: settings.diffDraw });
    case "hidden": return t(lang, "detail.targets", { n: settings.hiddenDraw });
    default: return "";
  }
}
