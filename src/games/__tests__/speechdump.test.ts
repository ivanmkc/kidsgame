// Not a test: a dump harness. Vitest is the one runner with the rn->rnw
// alias, so the speech-line collector runs here, gated by KGB_DUMP=1.
import { writeFileSync } from "fs";
import { describe, expect, it } from "vitest";
import { LANGS, numberWord, HAN_NUMERALS } from "../../lang";
import { CATEGORY_TEXT } from "../../curriculum/iconCategories";
import { WORDS, wordFor } from "../../curriculum/words";
import { rulesIntroLine, rulesRecallLine } from "../rules/logic";
import { exercises } from "../../curriculum/bridges";
import { t, UIKey } from "../../i18n";
import { ANIMALS } from "../conceptmatch/logic";
import { speechLines as rules } from "../rules/logic";
import { speechLines as reading } from "../reading/logic";
import { speechLines as letters } from "../letters/logic";
import { speechLines as numbers } from "../numbers/logic";
import { speechLines as sounds } from "../sounds/logic";
import { speechLines as rhyme } from "../rhymegame/logic";
import { speechLines as count } from "../count/logic";
import { speechLines as compare } from "../compare/logic";
import { speechLines as sums } from "../sums/logic";
import { speechLines as spell } from "../spell/logic";
import { speechLines as bingo } from "../bingo/logic";
import { speechLines as musicbox } from "../musicbox/logic";
import { speechLines as carmode } from "../carmode/logic";
import { speechLines as highlow } from "../highlow/logic";
import { speechLines as bells } from "../bells/logic";
import { speechLines as echobeat } from "../echobeat/logic";
import { speechLines as steadybeat } from "../steadybeat/logic";
import { speechLines as fastslow } from "../fastslow/logic";
import { speechLines as samediff } from "../samediff/logic";
import { speechLines as listenchoose } from "../listenchoose/logic";
import { speechLines as oddone } from "../oddone/logic";
import { speechLines as winlines } from "../winlines";

describe("speech line dump", () => {
  it("collects every suite line", () => {
    const numberLines: string[] = [];
    for (const l of LANGS)
      for (let n = 1; n <= 20; n++) numberLines.push(numberWord(l.id, n).t);
    const all = [
      ...new Set([
        ...numberLines,
        ...HAN_NUMERALS,
        ...rules(),
        ...LANGS.flatMap(({ id }) => [
          t(id, "shell.balance.sub"), t(id, "balance.praise"),
          ...ANIMALS.map(animal => t(id, `sound.${animal}` as UIKey)),
          ...["numbers", "compare", "count", "letters", "bingo"].flatMap(screen =>
            exercises(screen, id).flatMap(exercise => exercise.voice)),
        ]),
        ...reading(),
        ...letters(),
        ...numbers(),
        ...sounds(),
        ...rhyme(),
        ...count(),
        ...compare(),
        ...sums(),
        ...spell(),
        ...bingo(),
        ...musicbox(),
        ...carmode(),
        ...highlow(),
        ...bells(),
        ...echobeat(),
        ...steadybeat(),
        ...fastslow(),
        ...samediff(),
        ...listenchoose(),
        ...oddone(),
        ...winlines(),
      ]),
    ].sort();
    expect(all.length).toBeGreaterThan(100);
    if (process.env.KGB_DUMP === "1") {
      writeFileSync("tools/reading_speech_lines.json", JSON.stringify(reading(), null, 1));
      // Discovery includes dynamic feedback still using browser speech.
      // Never overwrite the shipped inventory with unsynthesized candidates.
      writeFileSync("tools/speech_candidates.json", JSON.stringify(all, null, 1));
      const required = Object.fromEntries(LANGS.map(({ id }) => [id, [
        ...Object.values(CATEGORY_TEXT).flatMap(c => [t(id, c.tap), t(id, c.not)]),
        rulesIntroLine(id),
        ...Array.from({ length: 10 }, (_, i) => rulesRecallLine(i + 1, id)),
        t(id, "shell.bells.sub"),
        ...WORDS.filter(w => ["train", "grapes", "bread", "carrot", "teddy"].includes(w.icon))
          .map(w => wordFor(w, id).text),
        ...(id === "en" ? reading() : []),
      ]]));
      writeFileSync("tools/learning_speech.json", JSON.stringify(required, null, 1));
    }
  });
});

it("covers every listening and performance prompt in the localized recording job", () => {
  const keys: UIKey[] = [
    "shell.highlow.sub", "shell.bells.sub", "shell.samediff.sub",
    "shell.fastslow.sub", "shell.steadybeat.sub", "shell.echobeat.sub",
    "music.listen", "music.yourTurn", "music.high", "music.low",
    "music.fast", "music.slow", "music.same", "music.different",
  ];
  const lines = Object.fromEntries(LANGS.map(({ id }) => [id, keys.map(key => t(id, key))]));
  const expected = [highlow, fastslow, samediff, bells, steadybeat, echobeat].flatMap(collect => collect());
  expect(new Set(Object.values(lines).flat())).toEqual(new Set(expected));
  if (process.env.KGB_MUSIC_DUMP === "1") {
    const rows = LANGS.flatMap(({ id }) =>
      [...keys, "win.highlow" as const].map(key => ({ lang: id, key, text: t(id, key) })));
    writeFileSync(process.env.KGB_MUSIC_FILE!, JSON.stringify(rows, null, 2));
  }
});
