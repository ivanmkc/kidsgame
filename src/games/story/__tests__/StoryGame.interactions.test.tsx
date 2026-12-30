// @vitest-environment happy-dom
import React from 'react';
import { Animated } from 'react-native';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as sound from '../../../sound';
import { sfx } from '../../../sound';
import { manifest, Story } from '../../../manifest';
import { LangContext } from '../../../components/GameShell';
import { Lang } from '../../../lang';
import { StoryGame } from '../StoryGame';

describe('StoryGame ScareSpot interactions', () => {
  const initialStoryCount = manifest.stories?.length ?? 0;
  const noop = () => {};

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(sound, 'say').mockImplementation(() => {});
    vi.spyOn(sound, 'saySequence').mockImplementation(() => {});
    vi.spyOn(sfx, 'tap').mockImplementation(() => {});
    vi.spyOn(sfx, 'boing').mockImplementation(() => {});
    vi.spyOn(sfx, 'thunder').mockImplementation(() => {});
    vi.useFakeTimers();
  });

  afterEach(() => {
    act(() => {
      vi.runOnlyPendingTimers();
    });
    vi.useRealTimers();
    cleanup();
    if (manifest.stories && manifest.stories.length > initialStoryCount) {
      manifest.stories.splice(initialStoryCount);
    }
  });

  it.each(['skip', 'error', 'stall', 'ended', 'reduce'])('finishes an action on %s', mode => {
    if (mode === 'reduce') vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
    render(<StoryGame sceneId="acorn" onHome={noop} onPickScene={noop} onBackToPicker={noop} />);
    fireEvent.click(screen.getByTestId('story-choice-a'));
    if (mode !== 'reduce') {
      const video = screen.getByTestId('story-clip').querySelector('video')!;
      if (mode === 'skip') fireEvent.click(screen.getByTestId('story-skip'));
      else if (mode === 'stall') act(() => vi.advanceTimersByTime(3501));
      else fireEvent(video, new Event(mode));
    }
    expect(screen.queryByTestId('story-clip')).toBeNull();
    expect(screen.getByTestId('story-text-a')).toBeTruthy();
  });

  it('rapid taps on ScareSpot only trigger sound and voice once', () => {
    const sfxThunderSpy = vi.spyOn(sfx, 'thunder');
    const saySpy = vi.spyOn(sound, 'say');

    const scareStory: Story = {
      id: 'test-scare-hammer',
      title: 'Scare Story Hammer',
      nodes: {
        start: {
          image: 'story/luna_start.jpg',
          text: 'Look closely...',
          scare: {
            x: 10,
            y: 20,
            w: 80,
            h: 90,
            pop: 'story/luna_start_c0.png',
            sting: 'thunder',
            reveal: 'It is a friendly ghost!',
            delay: 300,
          },
        },
      },
    };
    manifest.stories?.push(scareStory);

    render(<StoryGame sceneId="test-scare-hammer" onHome={noop} onPickScene={noop} onBackToPicker={noop} lang="en" />);

    const scareSpot = screen.getByTestId('story-scare');
    expect(scareSpot).toBeDefined();

    // Rapidly tap the scare spot three times
    fireEvent.click(scareSpot);
    fireEvent.click(scareSpot);
    fireEvent.click(scareSpot);

    // Sound effect should only fire once
    expect(sfxThunderSpy).toHaveBeenCalledOnce();

    // Advance timers through reveal delay
    act(() => {
      vi.advanceTimersByTime(300);
    });

    // Voice should be queued once
    expect(saySpy).toHaveBeenCalledWith('It is a friendly ghost!');

    // Advance any remaining animation frames
    act(() => {
      vi.advanceTimersByTime(500);
    });

    // After animation and reveal finish, tapping again triggers it
    fireEvent.click(scareSpot);
    expect(sfxThunderSpy).toHaveBeenCalledTimes(2);
  });

  it('ignores taps while spring animation is running even if delay is 0', () => {
    let finishSpring: (() => void) | null = null;
    vi.spyOn(Animated, 'spring').mockImplementation(() => ({
      start: (cb) => {
        finishSpring = () => cb?.({ finished: true });
      },
      stop: () => {},
      reset: () => {},
    }));

    const sfxBoingSpy = vi.spyOn(sfx, 'boing');
    const saySpy = vi.spyOn(sound, 'say');

    const zeroDelayStory: Story = {
      id: 'test-scare-zero-delay',
      title: 'Zero Delay Story',
      nodes: {
        start: {
          image: 'story/luna_start.jpg',
          text: 'Look closely...',
          scare: {
            x: 10,
            y: 20,
            w: 80,
            h: 90,
            pop: 'story/luna_start_c0.png',
            sting: 'boing',
            reveal: 'Instant reveal!',
            delay: 0,
          },
        },
      },
    };
    manifest.stories?.push(zeroDelayStory);

    render(
      <StoryGame sceneId="test-scare-zero-delay" onHome={noop} onPickScene={noop} onBackToPicker={noop} lang="en" />,
    );

    const scareSpot = screen.getByTestId('story-scare');

    fireEvent.click(scareSpot);
    expect(sfxBoingSpy).toHaveBeenCalledOnce();

    // Fire timer for delay 0 so revealTimer is cleared
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(saySpy).toHaveBeenCalledWith('Instant reveal!');

    // Tap while spring animation is still running: should be ignored
    fireEvent.click(scareSpot);
    expect(sfxBoingSpy).toHaveBeenCalledOnce();

    // Now complete the spring animation
    act(() => {
      finishSpring?.();
    });

    // Re-tapping now works
    fireEvent.click(scareSpot);
    expect(sfxBoingSpy).toHaveBeenCalledTimes(2);
  });

  it('plays the new language scare reveal speech when language is switched mid-scare', () => {
    const saySpy = vi.spyOn(sound, 'say');

    const scareStory: Story = {
      id: 'test-scare-lang-switch',
      title: 'Scare Story Lang Switch',
      nodes: {
        start: {
          image: 'story/luna_start.jpg',
          text: 'Look closely...',
          t: {
            ja: 'よく みてね...',
          },
          scare: {
            x: 10,
            y: 20,
            w: 80,
            h: 90,
            pop: 'story/luna_start_c0.png',
            sting: 'thunder',
            reveal: 'It is a friendly ghost!',
            t: {
              ja: 'やさしい おばけ だよ！',
            },
            delay: 300,
          },
        },
      },
    };
    manifest.stories?.push(scareStory);

    function Harness() {
      const [lang, setLang] = React.useState<Lang>('en');
      return (
        <LangContext.Provider
          value={{
            lang,
            onCycle: () => setLang((l) => (l === 'en' ? 'ja' : 'en')),
          }}
        >
          <StoryGame
            sceneId="test-scare-lang-switch"
            onHome={noop}
            onPickScene={noop}
            onBackToPicker={noop}
            lang={lang}
          />
        </LangContext.Provider>
      );
    }

    render(<Harness />);

    const scareSpot = screen.getByTestId('story-scare');
    fireEvent.click(scareSpot);

    // Visual pop should appear
    expect(screen.getByTestId('story-scare-pop')).toBeTruthy();

    // Switch language before reveal delay elapses
    fireEvent.click(screen.getByTestId('lang-cycle'));

    // Advance time to allow reveal timer to fire
    act(() => {
      vi.advanceTimersByTime(300);
    });

    // Mid-game language switch should play the new language text
    expect(saySpy).toHaveBeenCalledWith('やさしい おばけ だよ！');

    // UI safely reflects the new language
    expect(screen.getByTestId('story-text-start').textContent).toBe('よく みてね...');
    expect(screen.getByTestId('story-scare-pop')).toBeTruthy();
  });
});

describe('StoryGame choice navigation and redo history', () => {
  const initialStoryCount = manifest.stories?.length ?? 0;
  const noop = () => {};

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(sound, 'say').mockImplementation(() => {});
    vi.spyOn(sound, 'saySequence').mockImplementation(() => {});
    vi.spyOn(sfx, 'tap').mockImplementation(() => {});
    vi.useFakeTimers();
  });

  afterEach(() => {
    act(() => {
      vi.runOnlyPendingTimers();
    });
    vi.useRealTimers();
    cleanup();
    if (manifest.stories && manifest.stories.length > initialStoryCount) {
      manifest.stories.splice(initialStoryCount);
    }
  });

  it('clears redo stack when selecting a button choice after going back', () => {
    const testStory: Story = {
      id: 'test-button-redo-story',
      title: 'Button Redo Story',
      nodes: {
        start: {
          image: 'story/luna_start.jpg',
          text: 'Where shall we go?',
          choices: [
            { label: 'Forest', next: 'forest' },
            { label: 'Castle', next: 'castle' },
          ],
        },
        forest: {
          image: 'story/luna_start.jpg',
          text: 'In the deep forest',
          choices: [],
        },
        castle: {
          image: 'story/luna_start.jpg',
          text: 'At the castle gate',
          choices: [],
        },
      },
    };
    manifest.stories?.push(testStory);

    render(
      <StoryGame
        sceneId="test-button-redo-story"
        onHome={noop}
        onPickScene={noop}
        onBackToPicker={noop}
        lang="en"
      />,
    );

    // 1. Advance to forest
    fireEvent.click(screen.getByTestId('story-choice-forest'));
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByTestId('story-text-forest')).toBeDefined();

    // 2. Go back with ArrowLeft
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByTestId('story-text-start')).toBeDefined();

    // 3. Choose castle instead
    fireEvent.click(screen.getByTestId('story-choice-castle'));
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByTestId('story-text-castle')).toBeDefined();

    // 4. Press ArrowRight (redo) - should not jump back to forest
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByTestId('story-text-castle')).toBeDefined();
    expect(screen.queryByTestId('story-text-forest')).toBeNull();
  });

  it('clears redo stack when selecting an icon tile choice after going back', () => {
    const testIconStory: Story = {
      id: 'test-icon-redo-story',
      title: 'Icon Redo Story',
      nodes: {
        start: {
          image: 'story/luna_start.jpg',
          text: 'Pick an item',
          choices: [
            { label: 'Apple', next: 'apple', icon: 'story/luna_start_c0.png' },
            { label: 'Berry', next: 'berry', icon: 'story/luna_start_c1.png' },
          ],
        },
        apple: {
          image: 'story/luna_start.jpg',
          text: 'You chose the apple',
          choices: [],
        },
        berry: {
          image: 'story/luna_start.jpg',
          text: 'You chose the berry',
          choices: [],
        },
      },
    };
    manifest.stories?.push(testIconStory);

    render(
      <StoryGame
        sceneId="test-icon-redo-story"
        onHome={noop}
        onPickScene={noop}
        onBackToPicker={noop}
        lang="en"
      />,
    );

    // 1. Advance to apple
    fireEvent.click(screen.getByTestId('story-choice-apple'));
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByTestId('story-text-apple')).toBeDefined();

    // 2. Go back with ArrowLeft
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByTestId('story-text-start')).toBeDefined();

    // 3. Choose berry instead
    fireEvent.click(screen.getByTestId('story-choice-berry'));
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByTestId('story-text-berry')).toBeDefined();

    // 4. Press ArrowRight (redo) - should not jump back to apple
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByTestId('story-text-berry')).toBeDefined();
    expect(screen.queryByTestId('story-text-apple')).toBeNull();
  });

  it('try again rewinds one step instead of resetting the story', () => {
    const testStory: Story = {
      id: 'test-try-again',
      title: 'Try Again Story',
      nodes: {
        start: {
          image: 'story/luna_start.jpg',
          text: 'Beginning',
          choices: [{ label: 'Go Left', next: 'middle' }],
        },
        middle: {
          image: 'story/luna_start.jpg',
          text: 'Middle',
          choices: [{ label: 'Bad Path', next: 'bad_end' }],
        },
        bad_end: {
          image: 'story/luna_start.jpg',
          text: 'Dead end',
          bad: true,
          choices: [],
        },
      },
    };
    manifest.stories?.push(testStory);

    render(<StoryGame sceneId="test-try-again" onHome={noop} onPickScene={noop} onBackToPicker={noop} lang="en" />);

    // 1. Advance to middle
    fireEvent.click(screen.getByTestId('story-choice-middle'));
    act(() => { vi.advanceTimersByTime(400); });
    expect(screen.getByTestId('story-text-middle')).toBeDefined();

    // 2. Advance to bad end
    fireEvent.click(screen.getByTestId('story-choice-bad_end'));
    act(() => { vi.advanceTimersByTime(400); });
    expect(screen.getByTestId('story-text-bad_end')).toBeDefined();

    // 3. Tap Try again
    fireEvent.click(screen.getByTestId('story-try-again'));

    // 4. Should be back at middle, not start
    expect(screen.getByTestId('story-text-middle')).toBeDefined();
    expect(screen.queryByTestId('story-text-start')).toBeNull();
  });

  it('clears redo stack when switching to a different story scene', () => {
    const testStoryA: Story = {
      id: 'test-switch-redo-story-a',
      title: 'Switch Redo Story A',
      nodes: {
        start: {
          image: 'story/luna_start.jpg',
          text: 'Story A Start',
          choices: [{ label: 'Forest A', next: 'forest-a' }],
        },
        'forest-a': {
          image: 'story/luna_start.jpg',
          text: 'Story A Forest',
          choices: [],
        },
      },
    };
    const testStoryB: Story = {
      id: 'test-switch-redo-story-b',
      title: 'Switch Redo Story B',
      nodes: {
        start: {
          image: 'story/luna_start.jpg',
          text: 'Story B Start',
          choices: [{ label: 'Castle B', next: 'castle-b' }],
        },
        'forest-a': {
          image: 'story/luna_start.jpg',
          text: 'Story B Imposter Node',
          choices: [],
        },
        'castle-b': {
          image: 'story/luna_start.jpg',
          text: 'Story B Castle',
          choices: [],
        },
      },
    };
    manifest.stories?.push(testStoryA, testStoryB);

    const { rerender } = render(
      <StoryGame
        sceneId="test-switch-redo-story-a"
        onHome={noop}
        onPickScene={noop}
        onBackToPicker={noop}
        lang="en"
      />,
    );

    // 1. Advance to forest-a in story A
    fireEvent.click(screen.getByTestId('story-choice-forest-a'));
    act(() => { vi.advanceTimersByTime(400); });
    expect(screen.getByTestId('story-text-forest-a')).toBeDefined();

    // 2. Go back with ArrowLeft, pushing forest-a onto redo stack
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByTestId('story-text-start')).toBeDefined();

    // 3. Switch to story B
    rerender(
      <StoryGame
        sceneId="test-switch-redo-story-b"
        onHome={noop}
        onPickScene={noop}
        onBackToPicker={noop}
        lang="en"
      />,
    );
    expect(screen.getByText('Story B Start')).toBeDefined();

    // 4. Press ArrowRight (redo) - should not pop forest-a from previous story
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText('Story B Start')).toBeDefined();
    expect(screen.queryByTestId('story-text-forest-a')).toBeNull();
  });

  it('clears redo stack when restarting story via read again button', () => {
    const sfxWinSpy = vi.spyOn(sfx, 'win').mockReturnValue();
    const testRestartStory: Story = {
      id: 'test-restart-redo-story',
      title: 'Restart Redo Story',
      nodes: {
        start: {
          image: 'story/luna_start.jpg',
          text: 'Restart Story Start',
          choices: [{ label: 'End Choice', next: 'ending' }],
        },
        ending: {
          image: 'story/luna_start.jpg',
          text: 'The End of Restart Story',
          choices: [{ label: 'Extra Choice', next: 'extra' }],
        },
        extra: {
          image: 'story/luna_start.jpg',
          text: 'Extra Node',
          choices: [],
        },
      },
    };
    manifest.stories?.push(testRestartStory);

    const { rerender } = render(
      <StoryGame
        sceneId="test-restart-redo-story"
        onHome={noop}
        onPickScene={noop}
        onBackToPicker={noop}
        lang="en"
      />,
    );

    // 1. Advance to ending, then to extra
    fireEvent.click(screen.getByTestId('story-choice-ending'));
    act(() => { vi.advanceTimersByTime(400); });
    expect(screen.getByTestId('story-text-ending')).toBeDefined();
    act(() => {
      vi.advanceTimersByTime(400);
    });
    fireEvent.click(screen.getByTestId('story-choice-extra'));
    act(() => { vi.advanceTimersByTime(400); });
    expect(screen.getByTestId('story-text-extra')).toBeDefined();

    // 2. Go back with ArrowLeft to ending, pushing 'extra' onto redo stack
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByTestId('story-text-ending')).toBeDefined();

    // 3. Make ending a terminal node and re-render with same sceneId (no scene change)
    testRestartStory.nodes.ending.choices = [];
    rerender(
      <StoryGame
        sceneId="test-restart-redo-story"
        onHome={noop}
        onPickScene={noop}
        onBackToPicker={noop}
        lang="en"
      />,
    );

    // 4. Click read again (story-restart)
    const restartBtn = screen.getByTestId('story-restart');
    fireEvent.click(restartBtn);
    expect(sfxWinSpy).toHaveBeenCalledOnce();
    expect(screen.getByTestId('story-text-start')).toBeDefined();

    // 5. Press ArrowRight (redo) - should remain on start and not jump to extra
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByTestId('story-text-start')).toBeDefined();
    expect(screen.queryByTestId('story-text-extra')).toBeNull();
  });

  it('ignores rapid double taps on standard button choices to prevent skipping scenes', () => {
    const testRapidStory: Story = {
      id: 'test-rapid-tap',
      title: 'Rapid Tap Story',
      nodes: {
        start: {
          image: 'story/luna_start.jpg',
          text: 'Where shall we go?',
          choices: [{ label: 'Forest', next: 'forest' }],
        },
        forest: {
          image: 'story/luna_start.jpg',
          text: 'In the deep forest',
          choices: [{ label: 'Castle', next: 'castle' }],
        },
        castle: {
          image: 'story/luna_start.jpg',
          text: 'At the castle gate',
          choices: [],
        },
      },
    };
    manifest.stories?.push(testRapidStory);

    render(
      <StoryGame
        sceneId="test-rapid-tap"
        onHome={noop}
        onPickScene={noop}
        onBackToPicker={noop}
        lang="en"
      />,
    );

    // Rapid double-tap on the choice button
    fireEvent.click(screen.getByTestId('story-choice-forest'));
    fireEvent.click(screen.getByTestId('story-choice-forest'));

    // During the delay, the scene has not advanced yet
    expect(screen.queryByTestId('story-text-forest')).toBeNull();
    expect(screen.getByTestId('story-text-start')).toBeDefined();

    // Advance past the delay
    act(() => {
      vi.advanceTimersByTime(400);
    });

    // Ensure we are only on the first chosen scene, not skipped to the second
    expect(screen.getByTestId('story-text-forest')).toBeDefined();
    expect(screen.queryByTestId('story-text-castle')).toBeNull();
  });

  it('delays advance in pickChoice so spoken choice confirmation plays before next scene narration', () => {
    const saySpy = vi.spyOn(sound, 'say');
    const saySeqSpy = vi.spyOn(sound, 'saySequence');

    const testStory: Story = {
      id: 'test-speech-delay',
      title: 'Speech Delay Story',
      nodes: {
        start: {
          image: 'story/luna_start.jpg',
          text: 'Where shall we go?',
          choices: [{ label: 'Climb the anemone cluster', next: 'anemone' }],
        },
        anemone: {
          image: 'story/luna_start.jpg',
          text: 'The anemones are soft and warm.',
          choices: [],
        },
      },
    };
    manifest.stories?.push(testStory);

    render(
      <StoryGame
        sceneId="test-speech-delay"
        onHome={noop}
        onPickScene={noop}
        onBackToPicker={noop}
        lang="en"
      />,
    );

    // Initial scene spoken
    expect(saySeqSpy).toHaveBeenCalledWith(['Where shall we go?', 'What should happen next?', 'Climb the anemone cluster']);
    expect(saySpy).not.toHaveBeenCalled();

    // Click choice
    fireEvent.click(screen.getByTestId('story-choice-anemone'));

    // Spoken choice confirmation fires immediately
    expect(saySpy).toHaveBeenCalledWith('Climb the anemone cluster');
    // But next scene narration has NOT fired yet, and screen has not changed
    expect(saySeqSpy).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('story-text-anemone')).toBeNull();

    // After 400ms delay, next scene advances and speaks its narration
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByTestId('story-text-anemone')).toBeDefined();
    expect(saySeqSpy).toHaveBeenCalledTimes(2);
    expect(saySeqSpy).toHaveBeenLastCalledWith(['The anemones are soft and warm.']);
  });

  it('cancels pending choice advance if user navigates back during delay', () => {
    const testStory: Story = {
      id: 'test-cancel-delay',
      title: 'Cancel Delay Story',
      nodes: {
        start: {
          image: 'story/luna_start.jpg',
          text: 'Start node',
          choices: [{ label: 'Go to A', next: 'nodeA' }],
        },
        nodeA: {
          image: 'story/luna_start.jpg',
          text: 'Node A',
          choices: [{ label: 'Go to B', next: 'nodeB' }],
        },
        nodeB: {
          image: 'story/luna_start.jpg',
          text: 'Node B',
          choices: [],
        },
      },
    };
    manifest.stories?.push(testStory);

    render(
      <StoryGame
        sceneId="test-cancel-delay"
        onHome={noop}
        onPickScene={noop}
        onBackToPicker={noop}
        lang="en"
      />,
    );

    // Advance to nodeA
    fireEvent.click(screen.getByTestId('story-choice-nodeA'));
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByTestId('story-text-nodeA')).toBeDefined();

    // Tap choice to go to nodeB, but navigate back before 400ms
    fireEvent.click(screen.getByTestId('story-choice-nodeB'));
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByTestId('story-text-start')).toBeDefined();

    // Even after 400ms, it should stay at start, not jump to nodeB
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByTestId('story-text-start')).toBeDefined();
    expect(screen.queryByTestId('story-text-nodeB')).toBeNull();
  });

  it('resets animating state when user navigates back during delay on the start page with empty history', () => {
    const testStory: Story = {
      id: 'test-cancel-start-delay',
      title: 'Cancel Start Delay Story',
      nodes: {
        start: {
          image: 'story/luna_start.jpg',
          text: 'Start node',
          choices: [
            { label: 'Option 1', next: 'opt1' },
            { label: 'Option 2', next: 'opt2' },
          ],
        },
        opt1: {
          image: 'story/luna_start.jpg',
          text: 'Option 1 text',
          choices: [],
        },
        opt2: {
          image: 'story/luna_start.jpg',
          text: 'Option 2 text',
          choices: [],
        },
      },
    };
    manifest.stories?.push(testStory);

    render(
      <StoryGame
        sceneId="test-cancel-start-delay"
        onHome={noop}
        onPickScene={noop}
        onBackToPicker={noop}
        lang="en"
      />,
    );

    // Tap Option 1 on the start page (hist is empty)
    fireEvent.click(screen.getByTestId('story-choice-opt1'));

    // Navigate back while pickTimer is running (hist.pop() is undefined)
    fireEvent.keyDown(window, { key: 'ArrowLeft' });

    // Since hist was empty, we are still on the start node
    expect(screen.getByTestId('story-text-start')).toBeDefined();

    // After timer would have fired, we are still on start node
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByTestId('story-text-start')).toBeDefined();
    expect(screen.queryByTestId('story-text-opt1')).toBeNull();

    // Verify game is not bricked: tapping Option 2 works and advances
    fireEvent.click(screen.getByTestId('story-choice-opt2'));
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByTestId('story-text-opt2')).toBeDefined();
  });

  it('shows pressing the speaker button calls say without advancing the story', () => {
    const saySpy = vi.spyOn(sound, 'say');
    const testSpeakerStory: Story = {
      id: 'test-speaker-button',
      title: 'Speaker Button Story',
      nodes: {
        start: {
          image: 'story/luna_start.jpg',
          text: 'Where shall we go?',
          choices: [
            { label: 'Forest', next: 'forest' },
            { label: 'Castle', next: 'castle' },
          ],
        },
        forest: {
          image: 'story/luna_start.jpg',
          text: 'In the deep forest',
          choices: [],
        },
        castle: {
          image: 'story/luna_start.jpg',
          text: 'In the grand castle',
          choices: [],
        },
      },
    };
    manifest.stories?.push(testSpeakerStory);

    render(
      <StoryGame
        sceneId="test-speaker-button"
        onHome={noop}
        onPickScene={noop}
        onBackToPicker={noop}
        lang="en"
      />,
    );

    // Click speaker button for Forest
    fireEvent.click(screen.getByTestId('story-choice-say-forest'));

    // Should call say('Forest')
    expect(saySpy).toHaveBeenCalledWith('Forest');

    // Should not advance story
    expect(screen.queryByTestId('story-text-start')).not.toBeNull();

    // Still shows choices
    expect(screen.queryByTestId('story-choice-forest')).not.toBeNull();
  });
});
