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

// Reserve exclusions for silhouette pairs at or above 0.85 IoU, measured by
// tools/shadow_confusability.py. The full-body sprites need no exclusions.
export const SHADOW_TWINS: Record<string, string[]> = {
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
