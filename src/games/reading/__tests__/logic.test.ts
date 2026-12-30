import { expect, it } from 'vitest';
import { makeRng } from '../../../rng';
import { FAMILIES } from '../content';
import { makeReadingRound, speechLines } from '../logic';

it('uses distinct, one-substitution families and covers every prompt', () => {
  expect(new Set(FAMILIES.map(f => f.id)).size).toBe(FAMILIES.length);
  for (const { words, varyingIndex } of FAMILIES) {
    expect(new Set(words).size).toBe(3);
    for (const word of words) {
      expect(word).toMatch(/^[a-z]{1,3}$/);
      expect(word.length).toBe(words[0].length);
      expect(word[varyingIndex]).toBeTruthy();
      expect(word.slice(0, varyingIndex) + word.slice(varyingIndex + 1))
        .toBe(words[0].slice(0, varyingIndex) + words[0].slice(varyingIndex + 1));
    }
  }
  expect(new Set(speechLines()).size).toBe(39);
});

it.each([1, 2, 3] as const)('builds repeatable rounds of length %i', count => {
  const rng = makeRng(617), replay = makeRng(617);
  const positions = new Set(), blanks = new Set(), seen = new Set();
  let previous: string | undefined;
  for (let id = 0; id < 200; id++) {
    const r = makeReadingRound(rng, count, id, previous);
    expect(r).toEqual(makeReadingRound(replay, count, id, previous));
    expect(r.id).toBe(id);
    expect(r.target).not.toBe(previous);
    expect(r.target).toHaveLength(count);
    expect(r.options[r.answerIndex]).toBe(r.target);
    expect(r.masked.split('_')).toHaveLength(2);
    expect(new Set(r.letterOptions).size).toBe(3);
    expect(r.letterOptions.map(c => r.masked.replace('_', c))).toEqual(r.options);
    expect(speechLines()).toContain(r.prompt);
    seen.add(r.target);
    positions.add(r.answerIndex);
    blanks.add(r.varyingIndex);
    previous = r.target;
  }
  expect(positions.size).toBe(3);
  expect(blanks.size).toBe(count);
  expect(seen.size).toBe([9,5,23][count - 1]);
});
