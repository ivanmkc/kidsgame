import { describe, expect, it } from 'vitest';
import { makeOddOneRound } from '../logic';
import { makeRng } from '../../../rng';
import { CURRICULUM } from '../../../curriculum/content';

describe('makeOddOneRound', () => {
  it('uses every category on a nine-tile hard board', () => {
    const rng = makeRng(42);
    const icons = Object.values(CURRICULUM.categories).flat();
    const seen = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const round = makeOddOneRound(rng, icons, 9);
      seen.add(round.baseCategory);
      if (round.baseCategory === 'animals') expect(round.odd).not.toBe('teddy');
      if (round.baseCategory !== 'nature') {
        expect(new Set(round.items).size).toBe(9);
      }
      expect(round.items).toHaveLength(9);
      expect(round.items.filter(icon => !CURRICULUM.categories[round.baseCategory].includes(icon))).toEqual([round.odd]);
    }
    expect(seen).toEqual(new Set(Object.keys(CURRICULUM.categories)));
  });

  it('does not pick an intruder that is also in the base category', () => {
    // Mock the categories to have an overlap
    const originalCategories = CURRICULUM.categories;
    CURRICULUM.categories = {
      fruit: ['apple', 'banana'],
      food: ['apple', 'pizza'],
    };

    try {
      const badRng = () => 0;

      const icons = ['apple', 'banana', 'pizza'];
      const round = makeOddOneRound(badRng, icons, 3);

      expect(round.baseCategory).toBe('fruit');
      expect(round.oddCategory).toBe('food');
      expect(round.odd).toBe('pizza'); // Should not be 'apple'
    } finally {
      CURRICULUM.categories = originalCategories;
    }
  });
});
