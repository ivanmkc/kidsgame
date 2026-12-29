import { expect, it } from 'vitest';
import { makeRng } from '../../../rng';
import { makeReadingRound } from '../logic';
import { initialSession, readingReducer } from '../session';

const rng = makeRng(78);
const round = makeReadingRound(rng, 3, 0);
const choose = { type: 'choose', index: round.answerIndex, roundId: 0 } as const;

it('accepts a single answer, rejects stale events and advances exactly once', () => {
  const init = initialSession(round);
  for (const index of [NaN, -1, 3, 1.1]) {
    expect(readingReducer(init, { ...choose, index })).toBe(init);
  }
  const retry = readingReducer(init, { ...choose, index: (round.answerIndex + 1) % 3 });
  expect(retry.phase).toBe('retry');
  expect(readingReducer(retry, choose)).toBe(retry);
  const nextTry = readingReducer(retry, { type: 'retryDone', roundId: 0 });
  expect(nextTry).toEqual(init);
  const reward = readingReducer(nextTry, choose);
  expect(reward.solved).toBe(1);
  expect(reward.phase).toBe('reward');
  expect(readingReducer(reward, choose)).toBe(reward);
  const done = { type: 'rewardDone', roundId: 0, next: makeReadingRound(rng, 3, 1) } as const;
  const next = readingReducer(reward, done);
  expect(next.phase).toBe('choosing');
  expect(readingReducer(next, done)).toBe(next);
  expect(readingReducer(next, choose)).toBe(next);
});

it('keeps the sixth reward visible until completion and starts fresh on replay', () => {
  const reward = readingReducer({ ...initialSession(round), solved: 5 }, choose);
  expect(reward.phase).toBe('reward');
  const won = readingReducer(reward, { type: 'rewardDone', roundId: 0 });
  expect(won.phase).toBe('won');
  expect(readingReducer(won, choose)).toBe(won);
  const next = makeReadingRound(rng, 3, 1);
  expect(readingReducer(won, { type: 'restart', round: next })).toEqual(initialSession(next));
});
