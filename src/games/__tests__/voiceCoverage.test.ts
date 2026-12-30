import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { VOICE } from "../../assets/voice";
import { CATEGORY_TEXT } from "../../curriculum/iconCategories";
import { t } from "../../i18n";
import { LANGS, type Lang } from "../../lang";
import { speechLines as reading } from "../reading/logic";
import { rulesIntroLine, rulesRecallLine } from "../rules/logic";

function checkClip(lang: Lang, text: string) {
  // Match say() but insist on a locale-specific recording, even if English exists.
  const spoken = text.replace(/[\u{FE0E}\u{FE0F}\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/gu, "").trim();
  const key = lang === "en" ? spoken : `${lang}|${spoken}`;
  expect(VOICE[key], key).toMatch(/^[0-9a-f]{16}\.mp3$/);
  expect(existsSync(`public/voice/${VOICE[key]}`), key).toBe(true);
}

for (const { id } of LANGS) {
  it(`ships category, recall, bell and pitch completion prompts for ${id}`, () => {
    for (const { tap, not } of Object.values(CATEGORY_TEXT)) {
      checkClip(id, t(id, tap));
      checkClip(id, t(id, not));
    }
    checkClip(id, rulesIntroLine(id));
    for (let n = 1; n <= 10; n++) checkClip(id, rulesRecallLine(n, id));
    checkClip(id, t(id, "shell.bells.sub"));
    checkClip(id, t(id, "win.highlow"));
  });
}

it("ships English phonics, word prompts and both lullaby choices", () => {
  for (const line of [...reading(), "Sing the lullaby", "Sing the lullaby together"]) {
    checkClip("en", line);
  }
});
