// Visual categories for the sticker icons — used to pick distractors
// that are genuinely confusable (an animal among animals, not among cars).
export const ICON_CATEGORIES: Record<string, string[]> = {
  animals: [
    'dog', 'cat', 'lion', 'frog', 'panda', 'fox', 'monkey', 'pig',
    'rabbit', 'koala', 'unicorn', 'octopus', 'crab', 'fish', 'butterfly', 'ladybug',
  ],
  nature: ['blossom', 'sunflower', 'rainbow', 'star'],
  food: ['apple', 'banana', 'strawberry', 'pizza', 'icecream', 'grapes', 'carrot', 'bread'],
  things: ['balloon', 'car', 'plane', 'rocket', 'soccer', 'gift', 'train', 'teddy'],
};

import { UIKey } from '../i18n';

// One home for how each category is worded to kids — Rule Time's "tap"
// labels and Odd One Out's "which is not" questions must describe the same
// membership, so they live next to it.
// `not` stores the i18n key so Odd One Out renders via t(lang, key).
export const CATEGORY_TEXT: Record<string, { tap: UIKey; not: UIKey }> = {
  animals: {
    tap: 'rules.tap.animals',
    not: 'oddone.not.animals',
  },
  nature: {
    tap: 'rules.tap.nature',
    not: 'oddone.not.nature',
  },
  food: {
    tap: 'rules.tap.food',
    not: 'oddone.not.food',
  },
  things: {
    // The present is a member too, so both wordings name it — "NOT a toy
    // or vehicle" made the gift a second right answer in Odd One Out, and
    // an untappable match in Rule Time.
    tap: 'rules.tap.things',
    not: 'oddone.not.things',
  },
};

// Categories a kid could reasonably confuse — icons from these must not be
// used as "does not match" fillers against the key (animals are nature too,
// and edible animals like fish/crab/octopus read as food).
export const CATEGORY_CONFLICTS: Record<string, string[]> = {
  nature: ['animals'],
  food: ['animals'],
};

// A toy bear can reasonably be identified as an animal by a young child.
export function ambiguousFiller(category: string, icon: string): boolean {
  return category === 'animals' && icon === 'teddy';
}

export function categoryOf(icon: string): string {
  for (const [cat, members] of Object.entries(ICON_CATEGORIES)) {
    if (members.includes(icon)) return cat;
  }
  return 'things';
}

export function sameCategory(icon: string): string[] {
  return ICON_CATEGORIES[categoryOf(icon)] ?? [];
}
