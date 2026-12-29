import type { Lang } from '../../lang';

export type LetterCount = 1 | 2 | 3;
export type ReadingMode = 'doors' | 'missing';
export type Triple = [string, string, string];

export interface ReadingFamily {
  id: string;
  words: readonly [string, string, string];
  varyingIndex: number;
}

export interface ReadingRound {
  id: number;
  target: string;
  options: Triple;
  answerIndex: number;
  varyingIndex: number;
  masked: string;
  letterOptions: Triple;
  prompt: string;
}

export interface ReadingGameProps {
  lang: Lang;
  letterCount: LetterCount;
  onHome: () => void;
}
