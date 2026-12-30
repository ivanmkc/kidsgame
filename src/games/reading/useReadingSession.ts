import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { useLearning } from '../../curriculum/learning';
import { makeRng } from '../../rng';
import { isMuted, saySequence, sfx, stopNarration } from '../../sound';
import { retryLine, winLine } from './content';
import { makeReadingRound } from './logic';
import { initialSession, readingReducer, ROUNDS } from './session';
import type { LetterCount, ReadingMode } from './types';

export function useReadingSession(count: LetterCount, mode: ReadingMode) {
  const learning = useLearning();
  const [rng] = useState(() => makeRng(Math.floor(Math.random() * 1e9)));
  const [state, dispatch] = useReducer(readingReducer, count, n => initialSession(makeReadingRound(rng, n, 0)));
  const { round, phase, solved } = state;
  const { id, target, prompt } = round;
  // Guard audio, learning and RNG before React commits a transition.
  const lock = useRef(false);
  const [retryFor, setRetryFor] = useState<number | null>(null);
  const assisted = useRef(isMuted());
  const currentId = useRef(id);

  useEffect(() => {
    if (phase === 'choosing') lock.current = false;
    if (phase === 'won') saySequence([winLine], undefined, 'en');
    if (phase !== 'retry') return;
    saySequence([retryLine, prompt], undefined, 'en');
    const timer = setTimeout(() => dispatch({ type: 'retryDone', roundId: id }), 400);
    return () => clearTimeout(timer);
  }, [phase, id, prompt]);

  useEffect(() => {
    saySequence([prompt], undefined, 'en');
    return stopNarration;
  }, [id, prompt]);

  function choose(index: number) {
    if (id !== currentId.current || phase !== 'choosing' || lock.current ||
      !Number.isInteger(index) || index < 0 || index > 2) return;
    lock.current = true;
    stopNarration();
    if (index === round.answerIndex) {
      sfx.good();
      // The length is chosen explicitly. Store practice separately from auto difficulty.
      learning.exercise(`reading-${mode}-${count}`, assisted.current);
    } else {
      assisted.current = true;
      setRetryFor(id);
      sfx.wrong();
    }
    dispatch({ type: 'choose', index, roundId: id });
  }

  function replay() {
    if (id === currentId.current && phase === 'choosing' && !lock.current) {
      saySequence([prompt], undefined, 'en');
    }
  }

  const rewardDone = useCallback(() => {
    if (phase !== 'reward' || currentId.current !== id) return;
    currentId.current++;
    assisted.current = isMuted();
    const next = solved < ROUNDS ? makeReadingRound(rng, count, id + 1, target) : undefined;
    dispatch({ type: 'rewardDone', roundId: id, next });
  }, [phase, id, solved, rng, count, target]);

  function restart() {
    stopNarration();
    assisted.current = isMuted();
    dispatch({ type: 'restart', round: makeReadingRound(rng, count, ++currentId.current, target) });
  }
  return { state, choose, replay, rewardDone, restart, showModel: retryFor === id };
}
