import type { ReadingRound } from './types';

export const ROUNDS = 6;
export interface ReadingSession {
  round: ReadingRound;
  solved: number;
  phase: 'choosing' | 'retry' | 'reward' | 'won';
  wrongIndex: number | null;
}

type ReadingAction =
  | { type: 'choose'; roundId: number; index: number }
  | { type: 'retryDone'; roundId: number }
  | { type: 'rewardDone'; roundId: number; next?: ReadingRound }
  | { type: 'restart'; round: ReadingRound };

export function initialSession(round: ReadingRound): ReadingSession {
  return { round, solved: 0, phase: 'choosing', wrongIndex: null };
}

export function readingReducer(s: ReadingSession, a: ReadingAction): ReadingSession {
  if (a.type === 'restart') return a.round.id > s.round.id ? initialSession(a.round) : s;
  if (a.roundId !== s.round.id) return s;
  switch (a.type) {
    case 'choose':
      if (s.phase !== 'choosing' || !Number.isInteger(a.index) || a.index < 0 || a.index > 2) return s;
      return a.index === s.round.answerIndex
        ? { ...s, solved: s.solved + 1, phase: 'reward' }
        : { ...s, wrongIndex: a.index, phase: 'retry' };
    case 'retryDone':
      return s.phase === 'retry' ? { ...s, wrongIndex: null, phase: 'choosing' } : s;
    case 'rewardDone':
      if (s.phase !== 'reward') return s;
      if (s.solved === ROUNDS) return { ...s, phase: 'won' };
      if (!a.next || a.next.id <= s.round.id) return s;
      return { ...s, phase: 'choosing', round: a.next };
  }
}
