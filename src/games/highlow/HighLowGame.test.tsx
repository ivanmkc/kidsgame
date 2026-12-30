// @vitest-environment happy-dom
import { Learning, useLearning } from "../../curriculum/learning";
import { fresh, session } from "../../curriculum/mastery";
import React, { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { LangContext } from "../../components/GameShell";
import { Lang } from "../../lang";
import { t } from "../../i18n";
import * as music from "../../music";
import * as sound from "../../sound";
import { sfx } from "../../sound";
import * as highLowLogic from "./logic";
import { HighLowGame } from "./HighLowGame";

function setViewport(width: number, height: number) {
  Object.defineProperty(window, "innerWidth", {
    value: width,
    configurable: true,
  });
  Object.defineProperty(window, "innerHeight", {
    value: height,
    configurable: true,
  });
  Object.defineProperty(document.documentElement, "clientWidth", {
    value: width,
    configurable: true,
  });
  Object.defineProperty(document.documentElement, "clientHeight", {
    value: height,
    configurable: true,
  });
  if (window.visualViewport) {
    Object.defineProperty(window.visualViewport, "width", {
      value: width,
      configurable: true,
    });
    Object.defineProperty(window.visualViewport, "height", {
      value: height,
      configurable: true,
    });
  }
  window.dispatchEvent(new Event("resize"));
}

describe("HighLowGame UI", () => {
  afterEach(() => {
    cleanup();
    setViewport(1024, 768);
    vi.restoreAllMocks();
  });

  it("renders two melody dots during listen phase", () => {
    render(<HighLowGame onHome={() => {}} difficulty="easy" lang="en" />);
    expect(screen.getByTestId("melody-dot-0")).toBeDefined();
    expect(screen.getByTestId("melody-dot-1")).toBeDefined();
  });

  it("fills dots sequentially as notes play and transitions to pick phase", () => {
    vi.useFakeTimers();
    let onNoteCb: ((index: number) => void) | undefined;
    let onDoneCb: (() => void) | undefined;

    vi.spyOn(music, "playSequence").mockImplementation(
      (_notes, _bpm, onNote, onDone) => {
        onNoteCb = onNote;
        onDoneCb = onDone;
        return () => {};
      },
    );

    render(<HighLowGame onHome={() => {}} difficulty="easy" lang="en" />);

    // Advance past initial 400ms delay to start playback
    act(() => {
      vi.advanceTimersByTime(400);
    });

    const dot0 = screen.getByTestId("melody-dot-0");
    const dot1 = screen.getByTestId("melody-dot-1");

    // Before note callback: neither dot is filled
    const emptyClass = dot0.className;
    expect(dot1.className).toBe(emptyClass);

    // Note 0 begins playing: dot 0 fills, dot 1 remains empty
    act(() => {
      onNoteCb?.(0);
    });
    const dot0AfterNote0 = screen.getByTestId("melody-dot-0");
    const dot1AfterNote0 = screen.getByTestId("melody-dot-1");
    const filledClass = dot0AfterNote0.className;
    expect(filledClass).not.toBe(emptyClass);
    expect(dot1AfterNote0.className).toBe(emptyClass);

    // Note 1 begins playing: both dots are filled
    act(() => {
      onNoteCb?.(1);
    });
    const dot0AfterNote1 = screen.getByTestId("melody-dot-0");
    const dot1AfterNote1 = screen.getByTestId("melody-dot-1");
    expect(dot0AfterNote1.className).toBe(filledClass);
    expect(dot1AfterNote1.className).toBe(filledClass);

    // Sequence finishes: transitions to pick phase
    act(() => {
      onDoneCb?.();
    });

    expect(screen.getByTestId("melody-dot-0")).toBeDefined();
    expect(screen.getByTestId("melody-dot-1")).toBeDefined();
    expect(screen.getByTestId("highlow-high")).toBeDefined();
    expect(screen.getByTestId("highlow-low")).toBeDefined();

    // Replay returns to listen phase and resets melody dots to empty
    fireEvent.click(screen.getByTestId("highlow-replay"));
    const replayedDot0 = screen.getByTestId("melody-dot-0");
    const replayedDot1 = screen.getByTestId("melody-dot-1");
    expect(replayedDot0.className).toBe(emptyClass);
    expect(replayedDot1.className).toBe(emptyClass);

    vi.useRealTimers();
  });

  it("handles player picks and score updates", () => {
    vi.useFakeTimers();
    let onDoneCb: (() => void) | undefined;
    vi.spyOn(music, "playSequence").mockImplementation(
      (_notes, _bpm, _onNote, onDone) => {
        onDoneCb = onDone;
        return () => {};
      },
    );

    render(<HighLowGame onHome={() => {}} difficulty="easy" lang="en" />);

    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    const highBtn = screen.getByTestId("highlow-high");
    const lowBtn = screen.getByTestId("highlow-low");
    expect(highBtn).toBeDefined();
    expect(lowBtn).toBeDefined();

    fireEvent.click(highBtn);

    act(() => {
      vi.advanceTimersByTime(500);
    });

    vi.useRealTimers();
  });

  it("scaffolds listening intervals across session rounds on Easy (12 semitones for round 1, 9 semitones for round 5)", () => {
    vi.useFakeTimers();
    let capturedNotes: { m: number; b: number }[] = [];
    let onDoneCb: (() => void) | undefined;
    const makeRoundSpy = vi.spyOn(highLowLogic, "makeHighLowRound");

    vi.spyOn(music, "playSequence").mockImplementation(
      (notes, _bpm, _onNote, onDone) => {
        capturedNotes = notes as { m: number; b: number }[];
        onDoneCb = onDone;
        return () => {};
      },
    );

    render(<HighLowGame onHome={() => {}} difficulty="easy" lang="en" />);

    // Round 1: index 0. Initial interval should be 12 semitones.
    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    expect(makeRoundSpy).toHaveBeenLastCalledWith(
      expect.any(Function),
      "easy",
      0,
    );
    expect(Math.abs(capturedNotes[1].m - capturedNotes[0].m)).toBe(12);

    // Play through rounds 1 to 4 to reach round 5 (index 4)
    for (let r = 0; r < 4; r++) {
      const isHigh = capturedNotes[1].m > capturedNotes[0].m;
      const correctBtn = screen.getByTestId(
        isHigh ? "highlow-high" : "highlow-low",
      );
      fireEvent.click(correctBtn);
      act(() => {
        vi.advanceTimersByTime(1000); // celebration delay
      });
      act(() => {
        vi.advanceTimersByTime(400); // listen delay
        onDoneCb?.();
      });
    }

    // Round 5: index 4. Interval should scaffold down to 9 semitones.
    expect(makeRoundSpy).toHaveBeenLastCalledWith(
      expect.any(Function),
      "easy",
      4,
    );
    expect(Math.abs(capturedNotes[1].m - capturedNotes[0].m)).toBe(9);

    vi.useRealTimers();
  });

  it("delays transition to listen phase by 1000ms after a correct pick, keeping buttons mounted and locking input", () => {
    vi.useFakeTimers();
    let capturedNotes: { m: number; b: number }[] = [];
    let onDoneCb: (() => void) | undefined;

    const playSpy = vi
      .spyOn(music, "playSequence")
      .mockImplementation((notes, _bpm, _onNote, onDone) => {
        capturedNotes = notes as { m: number; b: number }[];
        onDoneCb = onDone;
        return () => {};
      });

    render(<HighLowGame onHome={() => {}} difficulty="easy" lang="en" />);

    // Advance initial 400ms delay to start playback
    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    expect(playSpy).toHaveBeenCalledTimes(1);

    const isHigh = capturedNotes[1].m > capturedNotes[0].m;
    const correctBtn = screen.getByTestId(
      isHigh ? "highlow-high" : "highlow-low",
    );
    const wrongBtn = screen.getByTestId(
      isHigh ? "highlow-low" : "highlow-high",
    );

    // Tap correct answer
    fireEvent.click(correctBtn);

    // Pick buttons remain mounted immediately and score updates
    expect(screen.queryByTestId("highlow-high")).not.toBeNull();
    expect(screen.queryByTestId("highlow-low")).not.toBeNull();
    expect(screen.queryByTestId("melody-dot-0")).not.toBeNull();
    expect(screen.getByTestId("highlow-score").textContent).toContain("1/");

    // Halfway through celebration delay (500ms): buttons still mounted
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.queryByTestId("highlow-high")).not.toBeNull();
    expect(screen.queryByTestId("highlow-low")).not.toBeNull();
    expect(screen.queryByTestId("melody-dot-0")).not.toBeNull();

    // Tapping during celebration delay is locked / ignored
    fireEvent.click(wrongBtn);
    fireEvent.click(screen.getByTestId("highlow-replay"));
    expect(screen.getByTestId("highlow-score").textContent).toContain("1/");

    // At 1000ms: celebration ends and transitions back to listen phase
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.queryByTestId("highlow-high")).toBeNull();
    expect(screen.queryByTestId("highlow-low")).toBeNull();
    expect(screen.getByTestId("melody-dot-0")).not.toBeNull();

    // Next round audio plays after 400ms delay
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(playSpy).toHaveBeenCalledTimes(2);

    vi.useRealTimers();
  });

  it("does not show celebration sparkles before a pick or on wrong buttons across rounds", () => {
    vi.useFakeTimers();
    let onDoneCb: (() => void) | undefined;
    let latestNotes: { m: number; b: number }[] = [];
    vi.spyOn(music, "playSequence").mockImplementation(
      (notes, _bpm, _onNote, onDone) => {
        latestNotes = notes;
        onDoneCb = onDone;
        return () => {};
      },
    );

    render(<HighLowGame onHome={() => {}} difficulty="easy" lang="en" />);

    // Advance through the initial listen phase so pick buttons appear
    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    const highBtn = screen.getByTestId("highlow-high");
    const lowBtn = screen.getByTestId("highlow-low");

    // Before any user tap, neither button should contain celebration sparkles
    expect(within(highBtn).queryAllByText(/✨|⭐/)).toHaveLength(0);
    expect(within(lowBtn).queryAllByText(/✨|⭐/)).toHaveLength(0);

    const isHigh = latestNotes[1].m > latestNotes[0].m;
    const wrongBtn = isHigh ? lowBtn : highBtn;

    // Tap the wrong button first: still no celebration sparkles
    fireEvent.click(wrongBtn);
    expect(within(highBtn).queryAllByText(/✨|⭐/)).toHaveLength(0);
    expect(within(lowBtn).queryAllByText(/✨|⭐/)).toHaveLength(0);

    // Advance wrong timer (500ms) to trigger listen phase, instructional feedback, and replay
    act(() => {
      vi.advanceTimersByTime(500);
      vi.advanceTimersByTime(3000);
      onDoneCb?.();
    });

    // Tap the correct button: only the correct button shows celebration sparkles
    const correctBtn = screen.getByTestId(
      isHigh ? "highlow-high" : "highlow-low",
    );
    const wrongBtnAgain = screen.getByTestId(
      isHigh ? "highlow-low" : "highlow-high",
    );
    fireEvent.click(correctBtn);
    expect(within(correctBtn).queryAllByText(/✨|⭐/).length).toBeGreaterThan(
      0,
    );
    expect(within(wrongBtnAgain).queryAllByText(/✨|⭐/)).toHaveLength(0);

    // Advance through celebration (1000ms) and next round listen phase (400ms)
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    // In round 2 before any tap, neither button should show celebration sparkles
    const round2HighBtn = screen.getByTestId("highlow-high");
    const round2LowBtn = screen.getByTestId("highlow-low");
    expect(within(round2HighBtn).queryAllByText(/✨|⭐/)).toHaveLength(0);
    expect(within(round2LowBtn).queryAllByText(/✨|⭐/)).toHaveLength(0);

    vi.useRealTimers();
  });

  it("locks input immediately upon wrong pick preventing bypass of feedback", () => {
    vi.useFakeTimers();
    let latestNotes: music.SeqNote[] = [];
    let onDoneCb: (() => void) | undefined;
    vi.spyOn(music, "playSequence").mockImplementation(
      (notes, _bpm, _onNote, onDone) => {
        latestNotes = notes;
        onDoneCb = onDone;
        return () => {};
      },
    );
    const wrongSpy = vi.spyOn(sfx, "wrong");
    const goodSpy = vi.spyOn(sfx, "good");

    render(<HighLowGame onHome={() => {}} difficulty="easy" lang="en" />);

    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    const isHigh = latestNotes[1].m > latestNotes[0].m;
    const correctBtn = screen.getByTestId(
      isHigh ? "highlow-high" : "highlow-low",
    );
    const wrongBtn = screen.getByTestId(
      isHigh ? "highlow-low" : "highlow-high",
    );

    // Tap wrong button
    fireEvent.click(wrongBtn);
    expect(wrongSpy).toHaveBeenCalledTimes(1);

    // Repeated tap on the same wrong button is ignored
    fireEvent.click(wrongBtn);
    expect(wrongSpy).toHaveBeenCalledTimes(1);

    // Tapping correct button during 500ms error window is ignored (locked)
    fireEvent.click(correctBtn);
    expect(goodSpy).not.toHaveBeenCalled();
    expect(screen.getByTestId("highlow-score").textContent).toBe("🎵 0/8");

    // Advance past 500ms wrong flash, sayThen, and replay
    act(() => {
      vi.advanceTimersByTime(500);
      vi.advanceTimersByTime(3000);
      onDoneCb?.();
    });

    // Tapping correct button now succeeds
    fireEvent.click(correctBtn);
    expect(goodSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("highlow-score").textContent).toBe("🎵 1/8");

    vi.useRealTimers();
  });

  it("triggers instructional visual cue, spoken feedback, and note sequence replay after 500ms wrong flash", () => {
    vi.useFakeTimers();
    let latestNotes: music.SeqNote[] = [];
    let onDoneCb: (() => void) | undefined;
    const playSpy = vi
      .spyOn(music, "playSequence")
      .mockImplementation((notes, _bpm, _onNote, onDone) => {
        latestNotes = notes;
        onDoneCb = onDone;
        return () => {};
      });
    const sayThenSpy = vi.spyOn(sound, "sayThen");

    render(<HighLowGame onHome={() => {}} difficulty="easy" lang="en" />);

    // Round 1 start
    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });
    expect(playSpy).toHaveBeenCalledTimes(1);

    const isHigh = latestNotes[1].m > latestNotes[0].m;
    const wrongBtn = screen.getByTestId(
      isHigh ? "highlow-low" : "highlow-high",
    );
    const expectedDirection = isHigh ? "Higher" : "Lower";

    // Click wrong direction
    fireEvent.click(wrongBtn);

    // Buttons still visible during 500ms flash
    expect(screen.queryByTestId("highlow-high")).not.toBeNull();

    // Advance 500ms wrong timer to enter listen phase
    act(() => {
      vi.advanceTimersByTime(500);
    });

    // Instructional speech feedback is triggered
    expect(sayThenSpy).toHaveBeenCalledWith(
      [expectedDirection, "Listen..."],
      expect.any(Function),
      3000,
    );

    // Instructional visual cue is rendered
    const cue = screen.getByTestId("highlow-instructional-direction");
    expect(cue.textContent).toContain(expectedDirection);

    // Sequence replays after speech
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(playSpy).toHaveBeenCalledTimes(2);

    // Sequence finishes, returning to pick phase
    act(() => {
      onDoneCb?.();
    });

    // Pick phase restored, instructional cue removed, buttons ready
    expect(screen.queryByTestId("highlow-instructional-direction")).toBeNull();
    expect(screen.getByTestId("highlow-high")).toBeDefined();
    expect(screen.getByTestId("highlow-low")).toBeDefined();

    vi.useRealTimers();
  });

  it("stops narration and does not re-trigger saySequence during wrong pick error flash", () => {
    vi.useFakeTimers();
    let onDoneCb: (() => void) | undefined;
    vi.spyOn(music, "playSequence").mockImplementation(
      (_notes, _bpm, _onNote, onDone) => {
        onDoneCb = onDone;
        return () => {};
      },
    );
    const saySeqSpy = vi.spyOn(sound, "saySequence");
    const stopNarrationSpy = vi.spyOn(sound, "stopNarration");
    vi.spyOn(highLowLogic, "makeHighLowRound").mockReturnValue({
      noteA: 60,
      noteB: 72, // ascending -> correctAnswer is "high"
    });

    render(<HighLowGame onHome={noop} difficulty="easy" lang="en" />);

    // Advance to pick phase
    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    expect(saySeqSpy).toHaveBeenCalledTimes(1);
    saySeqSpy.mockClear();
    stopNarrationSpy.mockClear();

    // Pick wrong answer ("low")
    fireEvent.click(screen.getByTestId("highlow-low"));

    expect(stopNarrationSpy).toHaveBeenCalledTimes(1);
    // saySequence must NOT be re-triggered during wrong-pick error flash
    expect(saySeqSpy).not.toHaveBeenCalled();

    // Advance 200ms into the 500ms flash
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(saySeqSpy).not.toHaveBeenCalled();

    vi.useRealTimers();
  });

  it("stops narration on replay and speaks prompt and choices again after replay completes", () => {
    vi.useFakeTimers();
    let onDoneCb: (() => void) | undefined;
    vi.spyOn(music, "playSequence").mockImplementation(
      (_notes, _bpm, _onNote, onDone) => {
        onDoneCb = onDone;
        return () => {};
      },
    );
    const saySeqSpy = vi.spyOn(sound, "saySequence");
    const stopNarrationSpy = vi.spyOn(sound, "stopNarration");

    render(<HighLowGame onHome={noop} difficulty="easy" lang="en" />);

    // Advance to pick phase
    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    expect(saySeqSpy).toHaveBeenCalledTimes(1);
    saySeqSpy.mockClear();
    stopNarrationSpy.mockClear();

    // Click replay button in pick phase
    fireEvent.click(screen.getByTestId("highlow-replay"));

    expect(stopNarrationSpy).toHaveBeenCalledTimes(1);
    expect(saySeqSpy).not.toHaveBeenCalled();

    // Melody finishes replaying
    act(() => {
      onDoneCb?.();
    });

    // Re-enters pick phase and speaks prompt and choices again
    expect(saySeqSpy).toHaveBeenCalledTimes(1);
    expect(saySeqSpy).toHaveBeenCalledWith([
      "Was the second note higher or lower?",
      "Higher",
      "Lower",
    ]);

    vi.useRealTimers();
  });

  it("awards score progression when round is completed on second attempt after wrong answer and hint", () => {
    vi.useFakeTimers();
    let latestNotes: music.SeqNote[] = [];
    let onDoneCb: (() => void) | undefined;
    vi.spyOn(music, "playSequence").mockImplementation(
      (notes, _bpm, _onNote, onDone) => {
        latestNotes = notes;
        onDoneCb = onDone;
        return () => {};
      },
    );
    const goodSpy = vi.spyOn(sfx, "good");

    render(<HighLowGame onHome={() => {}} difficulty="easy" lang="en" />);

    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    const isHigh = latestNotes[1].m > latestNotes[0].m;
    const wrongBtn = screen.getByTestId(
      isHigh ? "highlow-low" : "highlow-high",
    );

    // Make a wrong pick on first try
    fireEvent.click(wrongBtn);

    // Advance past wrong flash, sayThen, and replay
    act(() => {
      vi.advanceTimersByTime(500);
      vi.advanceTimersByTime(3000);
      onDoneCb?.();
    });

    // Tap the correct button on the second try
    const correctBtnAgain = screen.getByTestId(
      isHigh ? "highlow-high" : "highlow-low",
    );
    fireEvent.click(correctBtnAgain);

    // Celebration happens, and score increments on fallback!
    expect(goodSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("highlow-score").textContent).toBe("🎵 1/8");

    // Advance celebration to load round 2
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    // In round 2, pick correctly on first try
    const isHighR2 = latestNotes[1].m > latestNotes[0].m;
    const correctBtnR2 = screen.getByTestId(
      isHighR2 ? "highlow-high" : "highlow-low",
    );
    fireEvent.click(correctBtnR2);

    // Score now increments to 2/8
    expect(screen.getByTestId("highlow-score").textContent).toBe("🎵 2/8");

    vi.useRealTimers();
  });

  it("awards credit for guided corrections across all rounds so child finishes with 8/8 score", () => {
    vi.useFakeTimers();
    let latestNotes: music.SeqNote[] = [];
    let onDoneCb: (() => void) | undefined;
    vi.spyOn(music, "playSequence").mockImplementation(
      (notes, _bpm, _onNote, onDone) => {
        latestNotes = notes;
        onDoneCb = onDone;
        return () => {};
      },
    );
    const wrongSpy = vi.spyOn(sfx, "wrong");
    const sayThenSpy = vi.spyOn(sound, "sayThen");

    render(<HighLowGame onHome={() => {}} difficulty="easy" lang="en" />);

    for (let roundIdx = 0; roundIdx < 8; roundIdx++) {
      act(() => {
        vi.advanceTimersByTime(400);
        onDoneCb?.();
      });

      const isHigh = latestNotes[1].m > latestNotes[0].m;
      const wrongBtn = screen.getByTestId(
        isHigh ? "highlow-low" : "highlow-high",
      );

      wrongSpy.mockClear();
      sayThenSpy.mockClear();

      // Tap wrong button first
      fireEvent.click(wrongBtn);
      expect(wrongSpy).toHaveBeenCalledTimes(1);

      // Advance 500ms wrong flash + 3000ms sayThen cap + sequence replay
      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(sayThenSpy).toHaveBeenCalledWith(
        [isHigh ? "Higher" : "Lower", "Listen..."],
        expect.any(Function),
        3000,
      );
      act(() => {
        vi.advanceTimersByTime(3000);
        onDoneCb?.();
      });

      // Tap correct button on second try
      const correctBtnAfterReplay = screen.getByTestId(
        isHigh ? "highlow-high" : "highlow-low",
      );
      fireEvent.click(correctBtnAfterReplay);

      // Score increments for guided correction
      expect(screen.getByTestId("highlow-score").textContent).toBe(
        `🎵 ${roundIdx + 1}/8`,
      );

      // Advance celebration
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    }

    // WinOverlay is displayed and final score is full 8/8
    expect(screen.getByTestId("win-overlay")).toBeTruthy();
    expect(screen.getByTestId("highlow-score").textContent).toBe("🎵 8/8");

    vi.useRealTimers();
  });

  it("delays WinOverlay mount on final winning round by 1000ms celebration", () => {
    vi.useFakeTimers();
    let lastNotes: music.SeqNote[] = [];
    let onDoneCb: (() => void) | undefined;
    vi.spyOn(music, "playSequence").mockImplementation(
      (notes, _bpm, _onNote, onDone) => {
        lastNotes = notes;
        onDoneCb = onDone;
        return () => {};
      },
    );
    const goodSpy = vi.spyOn(sfx, "good");
    const winSpy = vi.spyOn(sfx, "win");

    const onHome = vi.fn();
    render(<HighLowGame onHome={onHome} difficulty="easy" lang="en" />);

    // Play 7 rounds to reach the final round (easy requires 8 rounds)
    for (let i = 0; i < 7; i++) {
      act(() => {
        vi.advanceTimersByTime(400);
        onDoneCb?.();
      });
      const answer = lastNotes[1].m > lastNotes[0].m ? "high" : "low";
      const btn = screen.getByTestId(
        answer === "high" ? "highlow-high" : "highlow-low",
      );
      fireEvent.click(btn);
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    }

    // Round 8: listen phase finishes, buttons ready
    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });
    const finalAnswer = lastNotes[1].m > lastNotes[0].m ? "high" : "low";
    const winningBtn = screen.getByTestId(
      finalAnswer === "high" ? "highlow-high" : "highlow-low",
    );

    expect(screen.queryByTestId("win-overlay")).toBeNull();
    goodSpy.mockClear();
    winSpy.mockClear();

    // Tap winning answer
    fireEvent.click(winningBtn);

    // Immediate tick: sfx.good fires, celebration is active, but WinOverlay is deferred
    expect(goodSpy).toHaveBeenCalledTimes(1);
    expect(winSpy).not.toHaveBeenCalled();
    expect(screen.queryByTestId("highlow-high")).not.toBeNull();
    expect(screen.queryByTestId("highlow-low")).not.toBeNull();
    expect(screen.queryByTestId("win-overlay")).toBeNull();

    // Taps during celebration are ignored
    fireEvent.click(winningBtn);
    expect(goodSpy).toHaveBeenCalledTimes(1);

    // At 999ms: WinOverlay is still not mounted
    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(winSpy).not.toHaveBeenCalled();
    expect(screen.queryByTestId("win-overlay")).toBeNull();

    // At 1000ms: WinOverlay mounts and sfx.win fires
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(winSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("win-overlay")).toBeTruthy();

    // WinOverlay buttons arm after 600ms
    act(() => {
      vi.advanceTimersByTime(600);
    });

    // Reset via play-again hides WinOverlay and returns to listen phase
    fireEvent.click(screen.getByTestId("play-again"));
    expect(screen.queryByTestId("win-overlay")).toBeNull();
    expect(screen.getByTestId("melody-dot-0")).toBeDefined();

    expect(screen.getByTestId("highlow-score").textContent).toContain("0/8");
    fireEvent.click(screen.getByTestId("back-button"));
    expect(onHome).toHaveBeenCalledTimes(1);

    vi.useRealTimers();
  });

  it("renders responsive pick row and buttons fitting mobile portrait viewport (< 430px)", () => {
    vi.useFakeTimers();
    setViewport(390, 844);
    let onDoneCb: (() => void) | undefined;
    vi.spyOn(music, "playSequence").mockImplementation(
      (_notes, _bpm, _onNote, onDone) => {
        onDoneCb = onDone;
        return () => {};
      },
    );

    render(<HighLowGame onHome={() => {}} difficulty="easy" lang="en" />);

    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    const highBtn = screen.getByTestId("highlow-high");
    const lowBtn = screen.getByTestId("highlow-low");
    const replayBtn = screen.getByTestId("highlow-replay");
    const pickRow = screen.getByTestId("highlow-pick-row");

    expect(highBtn.style.minWidth).toBe("96px");
    expect(lowBtn.style.minWidth).toBe("96px");
    expect(replayBtn.style.width).toBe("56px");
    expect(replayBtn.style.height).toBe("56px");
    expect(pickRow.style.gap).toBe("10px");
    // Verify the replay button is in its own row above the pick row
    expect(within(pickRow).queryByTestId("highlow-replay")).toBeNull();

    vi.useRealTimers();
  });

  it("renders responsive pick row and buttons fitting compact mobile landscape viewports", () => {
    vi.useFakeTimers();
    setViewport(568, 320);
    let onDoneCb: (() => void) | undefined;
    vi.spyOn(music, "playSequence").mockImplementation(
      (_notes, _bpm, _onNote, onDone) => {
        onDoneCb = onDone;
        return () => {};
      },
    );

    const { unmount } = render(
      <HighLowGame onHome={() => {}} difficulty="easy" lang="en" />,
    );

    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    const highBtn = screen.getByTestId("highlow-high");
    const lowBtn = screen.getByTestId("highlow-low");
    const replayBtn = screen.getByTestId("highlow-replay");
    const pickRow = screen.getByTestId("highlow-pick-row");

    expect(highBtn.style.paddingTop).toBe("8px");
    expect(highBtn.style.paddingBottom).toBe("8px");
    expect(highBtn.style.paddingLeft).toBe("12px");
    expect(highBtn.style.paddingRight).toBe("12px");
    expect(highBtn.style.minWidth).toBe("96px");
    expect(lowBtn.style.paddingTop).toBe("8px");
    expect(lowBtn.style.paddingBottom).toBe("8px");
    expect(lowBtn.style.paddingLeft).toBe("12px");
    expect(lowBtn.style.paddingRight).toBe("12px");
    expect(lowBtn.style.minWidth).toBe("96px");
    expect(replayBtn.style.width).toBe("44px");
    expect(replayBtn.style.height).toBe("44px");
    expect(pickRow.style.gap).toBe("6px");
    expect(within(pickRow).queryByTestId("highlow-replay")).toBeNull();

    unmount();

    // 740x360 compact landscape
    setViewport(740, 360);
    render(<HighLowGame onHome={() => {}} difficulty="easy" lang="en" />);
    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    const highBtn360 = screen.getByTestId("highlow-high");
    const replayBtn360 = screen.getByTestId("highlow-replay");
    const pickRow360 = screen.getByTestId("highlow-pick-row");

    expect(highBtn360.style.paddingTop).toBe("10px");
    expect(highBtn360.style.paddingBottom).toBe("10px");
    expect(highBtn360.style.paddingLeft).toBe("16px");
    expect(highBtn360.style.paddingRight).toBe("16px");
    expect(highBtn360.style.minWidth).toBe("110px");
    expect(replayBtn360.style.width).toBe("48px");
    expect(replayBtn360.style.height).toBe("48px");
    expect(pickRow360.style.gap).toBe("8px");

    vi.useRealTimers();
  });

  it("renders compact listenCard with instructional feedback during guided corrections in landscape", () => {
    vi.useFakeTimers();
    setViewport(568, 320);
    let onDoneCb: (() => void) | undefined;
    vi.spyOn(music, "playSequence").mockImplementation(
      (_notes, _bpm, _onNote, onDone) => {
        onDoneCb = onDone;
        return () => {};
      },
    );

    render(<HighLowGame onHome={() => {}} difficulty="easy" lang="en" />);

    // In listen phase initially
    expect(screen.getByTestId("melody-dot-0")).toBeDefined();
    expect(screen.getByTestId("melody-dot-1")).toBeDefined();

    // Advance to pick phase
    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    // Make an incorrect pick to trigger instructional feedback
    const dots = screen.getAllByTestId(/melody-dot-[01]/);
    const dot0 = dots[0];
    const isNote0Higher =
      dot0.style.transform?.includes("translateY(-20px)") ||
      dot0.style.transform?.includes("-20");
    // If note 0 is higher, note 1 is lower, so answer is "low"; picking "high" is wrong
    const wrongChoice = isNote0Higher ? "high" : "low";

    fireEvent.click(screen.getByTestId(`highlow-${wrongChoice}`));

    // Advance 500ms flash timer to re-enter listen phase with instructional feedback
    act(() => {
      vi.advanceTimersByTime(500);
    });

    const directionEl = screen.getByTestId("highlow-instructional-direction");
    expect(directionEl).toBeDefined();

    vi.useRealTimers();
  });
});

const noop = () => {};

function LangHarness({ initialLang = "en" }: { initialLang?: Lang }) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const cycleLang = () => {
    setLang((l) =>
      l === "en" ? "ja" : l === "ja" ? "cmn" : l === "cmn" ? "yue" : "en",
    );
  };
  return (
    <LangContext.Provider value={{ lang, onCycle: cycleLang }}>
      <HighLowGame onHome={noop} difficulty="easy" lang={lang} />
    </LangContext.Provider>
  );
}

describe("HighLowGame language switch safety", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("switches language mid-round and updates labels without resetting state or firing stale timers", () => {
    vi.useFakeTimers();
    let lastNotes: music.SeqNote[] = [];
    let onDoneCb: (() => void) | undefined;
    vi.spyOn(music, "playSequence").mockImplementation(
      (notes, _bpm, _onNote, onDone) => {
        lastNotes = notes;
        onDoneCb = onDone;
        return () => {};
      },
    );

    render(<LangHarness initialLang="en" />);

    // Advance to pick phase
    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    const highBtn = screen.getByTestId("highlow-high");
    expect(highBtn.textContent).toContain(t("en", "music.high" as never));
    const scoreChip = screen.getByTestId("highlow-score");
    const initialScore = scoreChip.textContent;

    // Cycle language
    const langBtn = screen.getByTestId("lang-cycle");
    fireEvent.click(langBtn);

    // Labels should update to Japanese
    expect(highBtn.textContent).toContain(t("ja", "music.high" as never));

    // Score should not reset
    expect(screen.getByTestId("highlow-score").textContent).toBe(initialScore);

    // Advance timers to ensure no stale timeouts trigger
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    // Score is still the same, we are still in pick phase
    expect(screen.getByTestId("highlow-score").textContent).toBe(initialScore);
    expect(screen.getByTestId("highlow-high")).toBeDefined();

    const isHigh = lastNotes[1].m > lastNotes[0].m;
    const correctBtn = screen.getByTestId(
      isHigh ? "highlow-high" : "highlow-low",
    );
    fireEvent.click(correctBtn);

    // Check score updated
    expect(screen.getByTestId("highlow-score").textContent).not.toBe(
      initialScore,
    );
  });

  it("cancels stale instructional feedback speech and speaks in new language when language switches mid-feedback", () => {
    vi.useFakeTimers();
    let onDoneCb: (() => void) | undefined;
    vi.spyOn(music, "playSequence").mockImplementation(
      (_notes, _bpm, _onNote, onDone) => {
        onDoneCb = onDone;
        return () => {};
      },
    );
    const sayThenSpy = vi.spyOn(sound, "sayThen");
    const stopNarrationSpy = vi.spyOn(sound, "stopNarration");
    vi.spyOn(highLowLogic, "makeHighLowRound").mockReturnValue({
      noteA: 60,
      noteB: 72, // ascending -> correctAnswer is "high"
    });

    render(<LangHarness initialLang="en" />);

    // Complete initial melody listen
    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    // Tap wrong answer ("low")
    const lowBtn = screen.getByTestId("highlow-low");
    fireEvent.click(lowBtn);

    // Advance 500ms to trigger wrong feedback in English
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(sayThenSpy).toHaveBeenCalledWith(
      ["Higher", "Listen..."],
      expect.any(Function),
      3000,
    );
    expect(
      screen.getByTestId("highlow-instructional-direction").textContent,
    ).toContain("Higher");

    sayThenSpy.mockClear();
    stopNarrationSpy.mockClear();

    // Cycle language to Japanese while instructional speech is active
    const langBtn = screen.getByTestId("lang-cycle");
    act(() => {
      fireEvent.click(langBtn);
    });

    // Stale speech stopped immediately
    expect(stopNarrationSpy).toHaveBeenCalled();

    // Re-speaks instructional feedback in Japanese
    expect(sayThenSpy).toHaveBeenCalledWith(
      ["たかくなった", "きいてね…"],
      expect.any(Function),
      3000,
    );
    expect(
      screen.getByTestId("highlow-instructional-direction").textContent,
    ).toContain("たかくなった");

    // Advance 3000ms for Japanese speech to finish
    act(() => {
      vi.advanceTimersByTime(3000);
    });

    // Notes sequence finishes
    act(() => {
      onDoneCb?.();
    });

    // Pick phase restored with Japanese labels and unlocked input
    const highBtn = screen.getByTestId("highlow-high");
    expect(highBtn.textContent).toContain("たかくなった");
    expect(screen.queryByTestId("highlow-instructional-direction")).toBeNull();

    // Player can now tap the correct answer in Japanese
    fireEvent.click(highBtn);
    expect(screen.getByTestId("highlow-score").textContent).toContain("1/8");
  });

  it("cancels pending wrong delay timer and speaks instructional feedback in new language when language switches during error flash", () => {
    vi.useFakeTimers();
    let onDoneCb: (() => void) | undefined;
    vi.spyOn(music, "playSequence").mockImplementation(
      (_notes, _bpm, _onNote, onDone) => {
        onDoneCb = onDone;
        return () => {};
      },
    );
    const saySeqSpy = vi.spyOn(sound, "saySequence");
    const sayThenSpy = vi.spyOn(sound, "sayThen");
    vi.spyOn(highLowLogic, "makeHighLowRound").mockReturnValue({
      noteA: 72,
      noteB: 60, // descending -> correctAnswer is "low"
    });

    render(<LangHarness initialLang="en" />);

    // Complete initial melody listen
    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    expect(saySeqSpy).toHaveBeenCalledWith([
      "Was the second note higher or lower?",
      "Higher",
      "Lower",
    ]);
    saySeqSpy.mockClear();
    sayThenSpy.mockClear();

    // Tap wrong answer ("high")
    const highBtn = screen.getByTestId("highlow-high");
    fireEvent.click(highBtn);

    // Advance only 200ms into the 500ms error flash
    act(() => {
      vi.advanceTimersByTime(200);
    });

    expect(sayThenSpy).not.toHaveBeenCalled();

    // Switch language to Japanese mid-flash
    const langBtn = screen.getByTestId("lang-cycle");
    act(() => {
      fireEvent.click(langBtn);
    });

    // Instructional feedback starts in Japanese, NOT English
    expect(sayThenSpy).toHaveBeenCalledWith(
      ["ひくくなった", "きいてね…"],
      expect.any(Function),
      3000,
    );
    expect(sayThenSpy).not.toHaveBeenCalledWith(
      ["Lower", "Listen..."],
      expect.any(Function),
      expect.any(Number),
    );
    expect(saySeqSpy).not.toHaveBeenCalled();
  });

  it("stops playing sequence and restarts melody cleanly when language switches mid-listen", () => {
    vi.useFakeTimers();
    let onDoneCb: (() => void) | undefined;
    const playSpy = vi
      .spyOn(music, "playSequence")
      .mockImplementation((_notes, _bpm, _onNote, onDone) => {
        onDoneCb = onDone;
        return () => {};
      });
    const stopSeqSpy = vi.spyOn(music, "stopSequence");

    render(<LangHarness initialLang="en" />);

    // Advance 400ms to start playback
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(playSpy).toHaveBeenCalledTimes(1);

    stopSeqSpy.mockClear();

    // Switch language while sequence is playing
    const langBtn = screen.getByTestId("lang-cycle");
    act(() => {
      fireEvent.click(langBtn);
    });

    expect(stopSeqSpy).toHaveBeenCalled();

    // After 400ms restart delay, melody plays again
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(playSpy).toHaveBeenCalledTimes(2);

    // Sequence finishes and transitions to pick phase with Japanese buttons
    act(() => {
      onDoneCb?.();
    });
    expect(screen.getByTestId("highlow-high").textContent).toContain(
      "たかくなった",
    );
    expect(screen.getByTestId("highlow-low").textContent).toContain(
      "ひくくなった",
    );
  });

  it("does not re-enter instructional feedback when switching language in subsequent rounds after an earlier wrong pick", () => {
    vi.useFakeTimers();
    let onDoneCb: (() => void) | undefined;
    vi.spyOn(music, "playSequence").mockImplementation(
      (_notes, _bpm, _onNote, onDone) => {
        onDoneCb = onDone;
        return () => {};
      },
    );
    const sayThenSpy = vi.spyOn(sound, "sayThen");
    let roundCount = 0;
    vi.spyOn(highLowLogic, "makeHighLowRound").mockImplementation(() => {
      roundCount++;
      return roundCount === 1
        ? { noteA: 60, noteB: 72 } // round 1: ascending -> "high"
        : { noteA: 72, noteB: 60 }; // round 2: descending -> "low"
    });

    render(<LangHarness initialLang="en" />);

    // Round 1 start: complete initial melody listen
    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    // Make an incorrect pick on Round 1
    const lowBtnR1 = screen.getByTestId("highlow-low");
    fireEvent.click(lowBtnR1);

    // Error flash delay fires and instructional feedback plays
    act(() => {
      vi.advanceTimersByTime(500);
      vi.advanceTimersByTime(3000);
      onDoneCb?.();
    });

    // Now complete Round 1 with the correct pick
    const highBtnR1 = screen.getByTestId("highlow-high");
    fireEvent.click(highBtnR1);

    // Advance celebration (1000ms) to load Round 2
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    // Round 2 start: complete melody playback and reach pick phase
    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    expect(screen.getByTestId("highlow-high")).toBeDefined();
    sayThenSpy.mockClear();

    // In Round 2 pick phase, switch language to Japanese
    const langBtn = screen.getByTestId("lang-cycle");
    act(() => {
      fireEvent.click(langBtn);
    });

    // Language switch must NOT re-enter instructional feedback
    expect(sayThenSpy).not.toHaveBeenCalled();
    expect(screen.queryByTestId("highlow-instructional-direction")).toBeNull();

    // Round 2 remains in pick phase with updated Japanese labels
    const highBtnR2 = screen.getByTestId("highlow-high");
    const lowBtnR2 = screen.getByTestId("highlow-low");
    expect(highBtnR2.textContent).toContain("たかくなった");
    expect(lowBtnR2.textContent).toContain("ひくくなった");
  });

  it("speaks prompt and choices in new language when language switches during pick phase without cancelling new speech", () => {
    vi.useFakeTimers();
    let onDoneCb: (() => void) | undefined;
    vi.spyOn(music, "playSequence").mockImplementation(
      (_notes, _bpm, _onNote, onDone) => {
        onDoneCb = onDone;
        return () => {};
      },
    );
    const saySeqSpy = vi.spyOn(sound, "saySequence");
    const stopNarrationSpy = vi.spyOn(sound, "stopNarration");

    render(<LangHarness initialLang="en" />);

    // Advance to pick phase
    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    expect(saySeqSpy).toHaveBeenCalledWith([
      "Was the second note higher or lower?",
      "Higher",
      "Lower",
    ]);

    saySeqSpy.mockClear();
    stopNarrationSpy.mockClear();

    // Cycle language to Japanese mid-round in pick phase
    const langBtn = screen.getByTestId("lang-cycle");
    act(() => {
      fireEvent.click(langBtn);
    });

    // stopNarration must precede saySequence so the new language narration is not cancelled
    expect(stopNarrationSpy).toHaveBeenCalled();
    expect(saySeqSpy).toHaveBeenCalledWith([
      t("ja", "shell.highlow.sub" as never),
      t("ja", "music.high" as never),
      t("ja", "music.low" as never),
    ]);

    const stopOrder = stopNarrationSpy.mock.invocationCallOrder[0];
    const sayOrder = saySeqSpy.mock.invocationCallOrder[0];
    expect(stopOrder).toBeLessThan(sayOrder);
  });
});

describe("HighLowGame melodic contour and relative direction", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("renders directional indicators (↗️ / ↘️) and relative labels without bird/bear metaphors", () => {
    vi.useFakeTimers();
    let onDoneCb: (() => void) | undefined;
    vi.spyOn(music, "playSequence").mockImplementation(
      (_notes, _bpm, _onNote, onDone) => {
        onDoneCb = onDone;
        return () => {};
      },
    );

    const { rerender } = render(
      <HighLowGame onHome={noop} difficulty="easy" lang="en" />,
    );

    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    const highBtn = screen.getByTestId("highlow-high");
    const lowBtn = screen.getByTestId("highlow-low");

    expect(highBtn.textContent).toContain("↗️");
    expect(highBtn.textContent).toContain("Higher");
    expect(highBtn.textContent).not.toContain("🐦");

    expect(lowBtn.textContent).toContain("↘️");
    expect(lowBtn.textContent).toContain("Lower");
    expect(lowBtn.textContent).not.toContain("🐻");

    // Japanese prompt and labels
    rerender(<HighLowGame onHome={noop} difficulty="easy" lang="ja" />);

    expect(
      screen.getByText("にばんめの おとは たかくなった？ ひくくなった？"),
    ).toBeDefined();
    expect(highBtn.textContent).toContain("たかくなった");
    expect(lowBtn.textContent).toContain("ひくくなった");
  });

  it("scores descending high soprano notes as Lower (↘️) and provides directional feedback", () => {
    vi.useFakeTimers();
    let onDoneCb: (() => void) | undefined;
    vi.spyOn(music, "playSequence").mockImplementation(
      (_notes, _bpm, _onNote, onDone) => {
        onDoneCb = onDone;
        return () => {};
      },
    );
    const sayThenSpy = vi.spyOn(sound, "sayThen");
    vi.spyOn(highLowLogic, "makeHighLowRound").mockReturnValue({
      noteA: 69, // A4 (440Hz)
      noteB: 66, // F#4 (370Hz) - descended
    });

    render(<HighLowGame onHome={noop} difficulty="easy" lang="en" />);

    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    // Child taps Higher (highlow-high), which is wrong because note descended
    fireEvent.click(screen.getByTestId("highlow-high"));

    act(() => {
      vi.advanceTimersByTime(500);
    });

    // Instructional cue and speech indicate melodic contour Lower (↘️), not bear
    const cue = screen.getByTestId("highlow-instructional-direction");
    expect(cue.textContent).toContain("↘️");
    expect(cue.textContent).toContain("Lower");
    expect(cue.textContent).not.toContain("🐻");
    expect(sayThenSpy).toHaveBeenCalledWith(
      ["Lower", "Listen..."],
      expect.any(Function),
      3000,
    );

    act(() => {
      vi.advanceTimersByTime(3000);
      onDoneCb?.();
    });

    // Second try: child taps Lower (highlow-low) -> round succeeds
    fireEvent.click(screen.getByTestId("highlow-low"));
    expect(screen.queryByTestId("highlow-instructional-direction")).toBeNull();
  });

  it("scores ascending low bass notes as Higher (↗️) and provides directional feedback in Japanese", () => {
    vi.useFakeTimers();
    let onDoneCb: (() => void) | undefined;
    vi.spyOn(music, "playSequence").mockImplementation(
      (_notes, _bpm, _onNote, onDone) => {
        onDoneCb = onDone;
        return () => {};
      },
    );
    const sayThenSpy = vi.spyOn(sound, "sayThen");
    vi.spyOn(highLowLogic, "makeHighLowRound").mockReturnValue({
      noteA: 54, // F#3 (185Hz)
      noteB: 61, // C#4 (277Hz) - ascended
    });

    render(<HighLowGame onHome={noop} difficulty="easy" lang="ja" />);

    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    // Child taps low, which is wrong because note ascended
    fireEvent.click(screen.getByTestId("highlow-low"));

    act(() => {
      vi.advanceTimersByTime(500);
    });

    // Instructional cue and speech indicate melodic contour Higher (↗️ たかくなった)
    const cue = screen.getByTestId("highlow-instructional-direction");
    expect(cue.textContent).toContain("↗️");
    expect(cue.textContent).toContain("たかくなった");
    expect(cue.textContent).not.toContain("🐦");
    expect(sayThenSpy).toHaveBeenCalledWith(
      ["たかくなった", "きいてね…"],
      expect.any(Function),
      3000,
    );
  });
});

describe("HighLowGame accessibility", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('renders pick and replay buttons with accessibilityRole="button" and localized labels in English', () => {
    vi.useFakeTimers();
    let onDoneCb: (() => void) | undefined;
    vi.spyOn(music, "playSequence").mockImplementation(
      (_notes, _bpm, _onNote, onDone) => {
        onDoneCb = onDone;
        return () => {};
      },
    );

    render(<HighLowGame onHome={noop} difficulty="easy" lang="en" />);

    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    const highBtn = screen.getByTestId("highlow-high");
    expect(highBtn.getAttribute("role")).toBe("button");
    expect(highBtn.getAttribute("aria-label")).toBe("Higher");

    const lowBtn = screen.getByTestId("highlow-low");
    expect(lowBtn.getAttribute("role")).toBe("button");
    expect(lowBtn.getAttribute("aria-label")).toBe("Lower");

    const replayBtn = screen.getByTestId("highlow-replay");
    expect(replayBtn.getAttribute("role")).toBe("button");
    expect(replayBtn.getAttribute("aria-label")).toBe("Replay");
  });

  it("renders localized accessibility labels in Japanese", () => {
    vi.useFakeTimers();
    let onDoneCb: (() => void) | undefined;
    vi.spyOn(music, "playSequence").mockImplementation(
      (_notes, _bpm, _onNote, onDone) => {
        onDoneCb = onDone;
        return () => {};
      },
    );

    render(<HighLowGame onHome={noop} difficulty="easy" lang="ja" />);

    act(() => {
      vi.advanceTimersByTime(400);
      onDoneCb?.();
    });

    const highBtn = screen.getByTestId("highlow-high");
    expect(highBtn.getAttribute("role")).toBe("button");
    expect(highBtn.getAttribute("aria-label")).toBe("たかくなった");

    const lowBtn = screen.getByTestId("highlow-low");
    expect(lowBtn.getAttribute("role")).toBe("button");
    expect(lowBtn.getAttribute("aria-label")).toBe("ひくくなった");

    const replayBtn = screen.getByTestId("highlow-replay");
    expect(replayBtn.getAttribute("role")).toBe("button");
    expect(replayBtn.getAttribute("aria-label")).toBe("もういちどきく");
  });

  describe("HighLowGame pitch visual cues (R3 accessibility)", () => {
    it("renders ascending pitch contour with lower first dot and higher second dot", () => {
      vi.spyOn(highLowLogic, "makeHighLowRound").mockReturnValue({
        noteA: 60,
        noteB: 72,
      });

      render(<HighLowGame onHome={noop} difficulty="easy" lang="en" />);

      const dot0 = screen.getByTestId("melody-dot-0") as HTMLElement;
      const dot1 = screen.getByTestId("melody-dot-1") as HTMLElement;

      expect(dot0.style.transform).toBe("translateY(20px)");
      expect(dot1.style.transform).toBe("translateY(-20px)");
    });

    it("renders descending pitch contour with higher first dot and lower second dot", () => {
      vi.spyOn(highLowLogic, "makeHighLowRound").mockReturnValue({
        noteA: 72,
        noteB: 60,
      });

      render(<HighLowGame onHome={noop} difficulty="easy" lang="en" />);

      const dot0 = screen.getByTestId("melody-dot-0") as HTMLElement;
      const dot1 = screen.getByTestId("melody-dot-1") as HTMLElement;

      expect(dot0.style.transform).toBe("translateY(-20px)");
      expect(dot1.style.transform).toBe("translateY(20px)");
    });

    it("allows a child playing with muted sound to judge pitch correctly via dot positions", () => {
      vi.useFakeTimers();
      const goodSpy = vi.spyOn(sfx, "good");
      let onDoneCb: (() => void) | undefined;
      vi.spyOn(music, "playSequence").mockImplementation(
        (_notes, _bpm, _onNote, onDone) => {
          onDoneCb = onDone;
          return () => {};
        },
      );

      // Round where second note is higher
      vi.spyOn(highLowLogic, "makeHighLowRound").mockReturnValue({
        noteA: 55,
        noteB: 67,
      });

      render(<HighLowGame onHome={noop} difficulty="easy" lang="en" />);

      // During playback, observe vertical positions of the melody dots
      const dot0 = screen.getByTestId("melody-dot-0") as HTMLElement;
      const dot1 = screen.getByTestId("melody-dot-1") as HTMLElement;
      expect(dot0.style.transform).toBe("translateY(20px)");
      expect(dot1.style.transform).toBe("translateY(-20px)");

      // Playback completes and pick phase starts
      act(() => {
        vi.advanceTimersByTime(400);
        onDoneCb?.();
      });

      // Child selects "Higher" based on dot 1 being vertically higher
      fireEvent.click(screen.getByTestId("highlow-high"));
      expect(goodSpy).toHaveBeenCalledTimes(1);

      vi.useRealTimers();
    });

    it("speaks round prompt and choices with saySequence and retains melody dot pitch contour during pick phase", () => {
      vi.useFakeTimers();
      let onDoneCb: (() => void) | undefined;
      vi.spyOn(music, "playSequence").mockImplementation(
        (_notes, _bpm, _onNote, onDone) => {
          onDoneCb = onDone;
          return () => {};
        },
      );
      const saySeqSpy = vi.spyOn(sound, "saySequence");
      vi.spyOn(highLowLogic, "makeHighLowRound").mockReturnValue({
        noteA: 60,
        noteB: 72,
      });

      render(<HighLowGame onHome={noop} difficulty="easy" lang="en" />);

      // Advance through initial listen delay
      act(() => {
        vi.advanceTimersByTime(400);
        onDoneCb?.();
      });

      // Spoke round prompt and choices upon entering pick phase
      expect(saySeqSpy).toHaveBeenCalledWith([
        "Was the second note higher or lower?",
        "Higher",
        "Lower",
      ]);

      // Visual melody dot pitch contour is retained alongside pick buttons
      const dot0 = screen.getByTestId("melody-dot-0") as HTMLElement;
      const dot1 = screen.getByTestId("melody-dot-1") as HTMLElement;
      expect(dot0).toBeDefined();
      expect(dot1).toBeDefined();
      expect(dot0.style.transform).toBe("translateY(20px)");
      expect(dot1.style.transform).toBe("translateY(-20px)");
      expect(screen.getByTestId("highlow-high")).toBeDefined();
      expect(screen.getByTestId("highlow-low")).toBeDefined();

      vi.useRealTimers();
    });

    it("calls stopNarration on pick to prevent prompt audio from overlapping celebration and next round", () => {
      vi.useFakeTimers();
      let onDoneCb: (() => void) | undefined;
      vi.spyOn(music, "playSequence").mockImplementation(
        (_notes, _bpm, _onNote, onDone) => {
          onDoneCb = onDone;
          return () => {};
        },
      );
      const stopNarrationSpy = vi.spyOn(sound, "stopNarration");
      vi.spyOn(highLowLogic, "makeHighLowRound").mockReturnValue({
        noteA: 60,
        noteB: 72,
      });

      render(<HighLowGame onHome={noop} difficulty="easy" lang="en" />);

      act(() => {
        vi.advanceTimersByTime(400);
        onDoneCb?.();
      });

      stopNarrationSpy.mockClear();

      const highBtn = screen.getByTestId("highlow-high");
      act(() => {
        fireEvent.click(highBtn);
      });

      expect(stopNarrationSpy).toHaveBeenCalledTimes(1);

      vi.useRealTimers();
    });

    it("clears wrong pick lockout when replay is tapped mid-flash so tapping the wrong button again gives sfx.wrong", () => {
      vi.useFakeTimers();
      let onDoneCb: (() => void) | undefined;
      vi.spyOn(music, "playSequence").mockImplementation(
        (_notes, _bpm, _onNote, onDone) => {
          onDoneCb = onDone;
          return () => {};
        },
      );
      const wrongSpy = vi.spyOn(sfx, "wrong");
      vi.spyOn(highLowLogic, "makeHighLowRound").mockReturnValue({
        noteA: 60,
        noteB: 72,
      });

      render(<HighLowGame onHome={noop} difficulty="easy" lang="en" />);

      act(() => {
        vi.advanceTimersByTime(400);
        onDoneCb?.();
      });

      wrongSpy.mockClear();

      const lowBtn = screen.getByTestId("highlow-low");
      fireEvent.click(lowBtn);
      expect(wrongSpy).toHaveBeenCalledTimes(1);

      act(() => {
        vi.advanceTimersByTime(200);
      });
      const replayBtn = screen.getByTestId("highlow-replay");
      fireEvent.click(replayBtn);

      act(() => {
        onDoneCb?.();
      });

      const lowBtnAfterReplay = screen.getByTestId("highlow-low");
      fireEvent.click(lowBtnAfterReplay);
      expect(wrongSpy).toHaveBeenCalledTimes(2);

      vi.useRealTimers();
    });

    it("clears wrong pick lockout when language switches mid-flash so tapping the wrong button again gives sfx.wrong", () => {
      vi.useFakeTimers();
      let onDoneCb: (() => void) | undefined;
      vi.spyOn(music, "playSequence").mockImplementation(
        (_notes, _bpm, _onNote, onDone) => {
          onDoneCb = onDone;
          return () => {};
        },
      );
      let sayThenCb: (() => void) | undefined;
      vi.spyOn(sound, "sayThen").mockImplementation((_lines, cb) => {
        sayThenCb = cb;
      });
      const wrongSpy = vi.spyOn(sfx, "wrong");
      vi.spyOn(highLowLogic, "makeHighLowRound").mockReturnValue({
        noteA: 60,
        noteB: 72,
      });

      render(<LangHarness initialLang="en" />);

      act(() => {
        vi.advanceTimersByTime(400);
        onDoneCb?.();
      });

      wrongSpy.mockClear();

      const lowBtn = screen.getByTestId("highlow-low");
      fireEvent.click(lowBtn);
      expect(wrongSpy).toHaveBeenCalledTimes(1);

      act(() => {
        vi.advanceTimersByTime(200);
      });
      fireEvent.click(screen.getByTestId("lang-cycle"));

      act(() => {
        sayThenCb?.();
        onDoneCb?.();
      });

      const lowBtnAfterLang = screen.getByTestId("highlow-low");
      fireEvent.click(lowBtnAfterLang);
      expect(wrongSpy).toHaveBeenCalledTimes(2);

      vi.useRealTimers();
    });
  });
});

describe("guided and independent pitch turns", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("allows returning sampler players to reach seven independent turns in eight", () => {
    vi.useFakeTimers();
    vi.spyOn(music, "musicIsRunning").mockReturnValue(true);
    vi.spyOn(highLowLogic, "makeHighLowRound").mockImplementation(() => ({ noteA: 72, noteB: 60 }));
    vi.spyOn(music, "playSequence").mockImplementation((_, __, note, done) => {
      note?.(0);
      done?.();
      return () => {};
    });
    const progress = fresh();
    function TestGame() {
      const defaults = useLearning();
      const [practice] = React.useState(() => session(progress, "all", () => {}));
      return (
        <Learning.Provider value={{ ...defaults, ...practice, report: () => progress }}>
          <HighLowGame shortSession onHome={() => {}} difficulty="easy" lang="en" />
        </Learning.Provider>
      );
    }
    for (let visit = 0; visit < 3; visit++) {
      const view = render(<TestGame />);
      for (let i = 0; i < (visit === 2 ? 2 : 3); i++) {
        if (i > 0) act(() => vi.advanceTimersByTime(1000));
        act(() => vi.advanceTimersByTime(400));
        fireEvent.click(screen.getByTestId("highlow-low"));
      }
      view.unmount();
    }
    expect(progress.independent).toBe(7);
    expect(progress.level).toBe("medium");
  });

  it.each([true, false])("tracks help separately when playback is running: %s", running => {
    vi.useFakeTimers();
    vi.spyOn(music, "musicIsRunning").mockReturnValue(running);
    vi.spyOn(highLowLogic, "makeHighLowRound").mockImplementation(() => ({ noteA: 72, noteB: 60 }));
    vi.spyOn(music, "playSequence").mockImplementation((_, __, note, done) => {
      note?.(0);
      note?.(1);
      done?.();
      return () => {};
    });
    const progress = fresh();
    const practice = session(progress, "all", () => {});
    function TestGame() {
      const defaults = useLearning();
      return (
        <Learning.Provider value={{...defaults, ...practice}}>
          <HighLowGame onHome={() => {}} difficulty="easy" lang="en" />
        </Learning.Provider>
      );
    }
    render(<TestGame />);
    const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
    const dot = () => screen.getByTestId("melody-dot-0").style.transform;
    const answer = () => fireEvent.click(screen.getByTestId("highlow-low"));
    wait(400);
    expect(dot()).toBe("translateY(-20px)");
    answer();
    expect(progress.completed).toBe(1);
    expect(progress.independent).toBe(0);
    wait(1000);
    expect(dot()).toBe("translateY(0px)");
    wait(400);
    expect(dot()).toBe(running ? "translateY(0px)" : "translateY(-20px)");
    answer();
    expect(progress.independent).toBe(running ? 1 : 0);
    wait(1000);
    wait(400);
    if (running) fireEvent.click(screen.getByTestId("highlow-hint"));
    fireEvent.click(screen.getByTestId("highlow-replay"));
    expect(dot()).toBe("translateY(-20px)");
    answer();
    expect(progress.completed).toBe(3);
    expect(progress.independent).toBe(running ? 1 : 0);
  });
});
