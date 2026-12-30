import { CardKey } from "../menuCards";

/**
 * Progression mapping within each curriculum strand (docs/curriculum.md).
 * Maps games to their next progression in the learning path.
 */
export const CURRICULUM_PATH: Partial<Record<CardKey, CardKey>> = {
  // Early Literacy
  listenchoose: "sounds",
  sounds: "rhyme",
  rhyme: "letters",
  letters: "spell",
  phonicsdoors: "missingletter",
  missingletter: "spell",
  spell: "bingo",
  bingo: "story",

  "cm-letters": "spell",
  "cm-picword": "spell",
  "cm-picspeak": "listenchoose",
  "cm-animals": "sounds",
  "cm-colors": "bingo",

  // Numeracy
  "cm-numdots": "numbers",
  "cm-numhan": "numbers",
  "cm-shapes": "count",
  sums: "balance",
  numbers: "compare",
  count: "numbers",
  compare: "sums",


  // Music and Rhythm
  musicbox: "highlow",
  samediff: "bells",
  highlow: "samediff",
  bells: "fastslow",
  fastslow: "steadybeat",
  steadybeat: "echobeat",

  // Languages EN/JA/ZH
  carmode: "bingo",

  // Executive Function
  sticker: "shadow",
  shadow: "diff",
  diff: "hidden",
  hidden: "oddone",
  oddone: "rules",
  "cm-mixed": "puzzle",
  memory: "cm-shapes",
  puzzle: "escape",
  rules: "cm-mixed",
  spotit: "shadow",
};
