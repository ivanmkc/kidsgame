import type { ReadingFamily, Triple } from './types';

function family(varyingIndex: number, ...words: Triple): ReadingFamily {
  return { id: words.join('-'), varyingIndex, words };
}

export const FAMILIES = [
  family(0, 'm', 's', 't'),
  family(0, 'f', 'n', 'p'),
  family(0, 'b', 'd', 'l'),
  family(1, 'am', 'an', 'at'),
  family(0, 'an', 'in', 'on'),
  family(2, 'cat', 'cap', 'can'),
  family(1, 'cat', 'cot', 'cut'),
  family(1, 'bat', 'bet', 'bit'),
  family(1, 'hat', 'hit', 'hot'),
  family(0, 'bat', 'cat', 'hat'),
  family(0, 'mat', 'rat', 'sat'),
  family(0, 'bin', 'pin', 'tin'),
  family(0, 'bag', 'rag', 'tag'),
  family(0, 'bun', 'fun', 'sun'),
];

const PHONEMES: Record<string, string> = {
  m: 'mmm', s: 'sss', t: 't', f: 'fff', n: 'nnn', p: 'p', b: 'b', d: 'd', l: 'lll',
};
export const retryLine = 'Listen again!';
export const winLine = 'You found six friends!';
export function promptFor(target: string) {
  return target.length === 1 ? `Listen: ${PHONEMES[target]}.` : `Find the word ${target}.`;
}
