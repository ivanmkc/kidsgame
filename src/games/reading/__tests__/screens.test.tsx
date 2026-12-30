// @vitest-environment happy-dom
import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { makeRng } from '../../../rng';
import * as sound from '../../../sound';
import { PhonicsDoorsGame } from '../../phonicsdoors/PhonicsDoorsGame';
import { MissingLetterGame } from '../../missingletter/MissingLetterGame';
import * as logic from '../logic';

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(sound, 'saySequence').mockImplementation(() => {});
  vi.spyOn(sound, 'stopNarration').mockImplementation(() => {});
  vi.spyOn(sound.sfx, 'good').mockImplementation(() => {});
  vi.spyOn(sound.sfx, 'wrong').mockImplementation(() => {});
  vi.spyOn(logic, 'makeReadingRound');
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  sound.setMuted(false);
});

it.each([
  ['door', PhonicsDoorsGame], ['letter', MissingLetterGame],
] as const)('guards input and plays the final %s reward before winning', (key, Game) => {
  render(<Game lang="ja" onHome={vi.fn()} letterCount={3} />);
  for (let step = 0; step < 6; step++) {
    const round = vi.mocked(logic.makeReadingRound).mock.results[step].value;
    expect(sound.saySequence).toHaveBeenLastCalledWith([round.prompt], undefined, 'en');
    const correct = screen.getByTestId(`${key}-${round.answerIndex}`);
    const wrong = screen.getByTestId(`${key}-${(round.answerIndex+1)%3}`);
    if (step === 0) {
      fireEvent.click(wrong);
      fireEvent.click(correct);
      expect(sound.sfx.good).not.toHaveBeenCalled();
      expect(sound.sfx.wrong).toHaveBeenCalledOnce();
      if (key === 'letter') expect(screen.getByTestId('reading-word').textContent).toBe(round.masked);
      act(() => { vi.advanceTimersByTime(400); });
      fireEvent.click(screen.getByTestId('reading-replay'));
      expect(sound.saySequence).toHaveBeenLastCalledWith([round.prompt], undefined, 'en');
      expect(logic.makeReadingRound).toHaveBeenCalledOnce();
    }
    act(() => { for (let i = 0; i < 20; i++) fireEvent.click(correct); });
    expect(sound.sfx.good).toHaveBeenCalledTimes(step + 1);
    expect(screen.getByTestId('reading-score').textContent).toContain(`${step + 1} / 6`);
    if (key === 'letter') expect(screen.getByTestId('reading-word').textContent).toBe(round.target);
    expect(screen.getByTestId('reading-reward')).toBeTruthy();
    expect(screen.queryByTestId('win-overlay')).toBeNull();
    act(() => { vi.advanceTimersByTime(2400); });
  }
  expect(screen.getByTestId('win-overlay')).toBeTruthy();
  act(() => { vi.advanceTimersByTime(2000); });
  fireEvent.click(screen.getByTestId('play-again'));
  expect(screen.getByTestId('reading-score').textContent).toContain('0 / 6');
});

it('only unmutes on a gesture and clears retry speech on exit', () => {
  sound.setMuted(true);
  const round = logic.makeReadingRound(makeRng(19), 1, 0);
  vi.mocked(logic.makeReadingRound).mockReturnValue(round);
  const view = render(<MissingLetterGame lang="en" onHome={vi.fn()} letterCount={1} />);
  expect(sound.isMuted()).toBe(true);
  expect(screen.getByTestId('reading-model').textContent).toBe(round.target);
  fireEvent.click(screen.getByText(/Turn sound on/));
  expect(sound.isMuted()).toBe(false);
  expect(screen.queryByTestId('reading-model')).toBeNull();
  expect(screen.getByTestId('reading-word').textContent).toBe('_');
  fireEvent.click(screen.getByTestId(`letter-${(round.answerIndex + 1) % 3}`));
  expect(screen.getByTestId('reading-model').textContent).toBe(round.target);
  view.unmount();
  expect(sound.stopNarration).toHaveBeenCalled();
  vi.mocked(sound.saySequence).mockClear();
  act(() => { vi.advanceTimersByTime(2500); });
  expect(sound.saySequence).not.toHaveBeenCalled();
});
