import { Lang } from "../../lang";
import { Rng, shuffle } from "../../rng";
import { WORDS, wordFor } from '../../curriculum/content';
import { sameCategory } from "../../curriculum/iconCategories";

// Spoken prompt for Shadow Match across all four languages.
// English preserves the exact pre-rendered clip string; non-English modes
// provide localized instructions so speech fallback does not speak English.
export const SHADOW_PROMPTS: Record<Lang, string> = {
  en: "Whose shadow is that? Match it!",
  ja: "このかげは だれ？ あててみよう！",
  cmn: "这是谁的影子？配一配！",
  yue: "呢個影係邊個嘅？配一配！",
};

/**
 * Return the spoken prompt for Shadow Match in the specified language.
 */
export function shadowPrompt(lang: Lang = "en"): string {
  return SHADOW_PROMPTS[lang] ?? SHADOW_PROMPTS.en;
}

export interface ShadowRound {
  answer: string;
  options: string[]; // includes answer, shuffled
  rotation: number; // degrees applied to the shadow (mental rotation)
  mirrored: boolean;
}

export interface ShadowDifficulty {
  choices: number;
  categoryDistractors: boolean; // pick confusable same-category options
  transform: boolean; // rotate/mirror the shadow
}

// Icons whose SILHOUETTES are the same shape, so nothing in the shadow can
// tell them apart — the pig and the panda are both a round head with two
// small rounded ears, scoring 0.93 IoU against each other with no rotation
// at all, where the 99th percentile across all 930 icon pairs is 0.89. They
// are in the same category, so they would otherwise meet on every tier.
// Measured (and re-checked when the art regenerates) by
// tools/shadow_confusability.py.
export const SHADOW_TWINS: Record<string, string[]> = {
  pig: ["panda"],
  panda: ["pig"],
};

export function makeShadowRound(
  rng: Rng,
  icons: string[],
  d: ShadowDifficulty,
  previousAnswer?: string,
): ShadowRound {
  let eligibleAnswers = icons;
  if (previousAnswer) {
    const filtered = icons.filter((i) => i !== previousAnswer);
    if (filtered.length > 0) {
      eligibleAnswers = filtered;
    }
  }
  const answer = eligibleAnswers[Math.floor(rng() * eligibleAnswers.length)];
  const twins = new Set(SHADOW_TWINS[answer] ?? []);
  const eligible = (i: string) => i !== answer && !twins.has(i);
  let pool: string[];
  if (d.categoryDistractors) {
    pool = sameCategory(answer).filter((i) => eligible(i) && icons.includes(i));
    if (pool.length < d.choices - 1) {
      const needed = d.choices - 1 - pool.length;
      const backfill = shuffle(
        rng,
        icons.filter((i) => eligible(i) && !pool.includes(i)),
      ).slice(0, needed);
      pool = pool.concat(backfill);
    }
  } else {
    pool = icons.filter(eligible);
  }
  const options = shuffle(rng, [
    answer,
    ...shuffle(rng, pool).slice(0, d.choices - 1),
  ]);
  return {
    answer,
    options,
    rotation: d.transform ? Math.round((rng() - 0.5) * 2 * 70) : 0,
    mirrored: d.transform ? rng() > 0.5 : false,
  };
}

/** Localized screen-reader label for a shadow match option icon. */
export function shadowOptionLabel(icon: string, lang: Lang = "en"): string {
  const entry = WORDS.find((w) => w.icon === icon);
  if (!entry) throw new Error(`Unknown shadow icon: ${icon}`);
  return wordFor(entry, lang).text;
}
