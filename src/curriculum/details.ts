import { settingsForBingo } from "../games/bingo/logic";
import { settingsForLetters } from "../games/letters/logic";
import { settingsForSounds } from "../games/sounds/logic";
import { settingsForRhyme } from "../games/rhymegame/logic";
import { wordsPerGame } from "../games/spell/logic";
import { ROUNDS_TO_WIN } from "../games/listenchoose/logic";
import { roundsToWin as highlowRounds } from "../games/highlow/logic";
import { roundsToWin as fastslowRounds } from "../games/fastslow/logic";
import { roundsToWin as bellsRounds } from "../games/bells/logic";
import { roundsToWin as echobeatRounds } from "../games/echobeat/logic";
import { roundsToWin as steadybeatRounds } from "../games/steadybeat/logic";
import { roundsToWin as samediffRounds } from "../games/samediff/logic";
import { Difficulty, settingsFor, shadowDifficulty, oddSettings } from "../difficulty";
import { t } from "../i18n";
import { Lang } from "../lang";
import type { CardKey } from "../menuCards";
import { settingsForNumbers } from "../games/numbers/logic";
import { ConceptMatchDeck, DECK_TO_CARD_KEY, practicePairs } from "../games/conceptmatch/logic";
import { CURRICULUM } from "./content";

export function difficultyDetail(key: CardKey, level: Difficulty, lang: Lang, recent?: readonly boolean[]) {
  const settings = settingsFor(level);
  const { count, compare, balance, sums } = CURRICULUM.numbers;
  const search = (n: number, hint: boolean) =>
    t(lang, "detail.targets", { n }) + (hint ? " 💡" : "") + (settings.timer ? " ⏱" : "");
  const tiles = (n: number) => t(lang, "detail.tiles", { n });
  const rounds = (n: number) => t(lang, "detail.rounds", { n });
  const pairs = (n: number) => t(lang, "detail.pairs", { n });
  const deck = (Object.keys(DECK_TO_CARD_KEY) as ConceptMatchDeck[])
    .find(id => DECK_TO_CARD_KEY[id] === key);
  if (deck) return pairs(practicePairs(level, deck, recent));
  switch (key) {
    case "highlow": return rounds(highlowRounds(level));
    case "fastslow": return rounds(fastslowRounds(level));
    case "bells": return rounds(bellsRounds(level));
    case "echobeat": return rounds(echobeatRounds(level));
    case "steadybeat": return rounds(steadybeatRounds(level));
    case "samediff": return rounds(samediffRounds(level));
    case "bingo": {
      const { gridSize: n, mode } = settingsForBingo(level, lang);
      return `${n} × ${n}` + (mode === "phonics" ? " · " + t(lang, "activity.phonics") : "");
    }
    case "letters": return tiles(settingsForLetters(level, lang).tiles);
    case "sounds": return tiles(settingsForSounds(level).tiles);
    case "rhyme": return tiles(settingsForRhyme(level).tiles);
    case "spell": return rounds(wordsPerGame(level));
    case "listenchoose": return rounds(ROUNDS_TO_WIN);
    case "oddone": return tiles(oddSettings(level).n);
    case "shadow": {
      const { choices, transform } = shadowDifficulty(level);
      return tiles(choices) + (transform ? " ↻" : "");
    }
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
    case "spotit": return rounds(settings.spotitRounds);
    case "rules": return tiles(settings.rulesTiles);
    case "diff": return search(settings.diffDraw, settings.diffHint);
    case "hidden": return search(settings.hiddenDraw, Number.isFinite(settings.hiddenHintSecs));
    default: return "";
  }
}
