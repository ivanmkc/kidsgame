import { randInt, Rng, shuffle } from '../../rng';
import { FAMILIES, promptFor, retryLine, winLine } from './content';
import type { LetterCount, ReadingRound, Triple } from './types';

const targets = Array.from(new Set(FAMILIES.flatMap(f => f.words)));

export function makeReadingRound(
  rng: Rng, count: LetterCount, id: number, avoidTarget?: string,
): ReadingRound {
  // Draw the word first, so a word in several families gets no extra weight.
  const pool = targets.filter(w => w.length === count && w !== avoidTarget);
  const target = pool[randInt(rng, pool.length)];
  const families = FAMILIES.filter(f => f.words.includes(target));
  const { words, varyingIndex } = families[randInt(rng, families.length)];
  const options = shuffle(rng, [...words]) as Triple;
  return {
    id, target, options, varyingIndex, answerIndex: options.indexOf(target),
    masked: target.slice(0, varyingIndex) + '_' + target.slice(varyingIndex + 1),
    letterOptions: options.map(w => w[varyingIndex]) as Triple,
    prompt: promptFor(target),
  };
}

export function speechLines() {
  return [...targets.map(promptFor), retryLine, winLine].sort();
}
