// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { loadReadingLetterCount, parseLetterCount, saveReadingLetterCount } from '../settings';

it('accepts only exact saved values', () => {
  for (const invalid of [null, '', '1', '4', 'NaN', '2letters', ' 2']) {
    expect(parseLetterCount(invalid)).toBe(1);
  }
  for (const value of [1, 2, 3] as const) {
    saveReadingLetterCount(value);
    expect(loadReadingLetterCount()).toBe(value);
  }
});

it('keeps working if browser storage is unavailable', () => {
  const storage = vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw new Error('unavailable');
  });
  try {
    expect(loadReadingLetterCount()).toBe(1);
    expect(() => saveReadingLetterCount(2)).not.toThrow();
  } finally {
    storage.mockRestore();
  }
});
