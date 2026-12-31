// @vitest-environment happy-dom
import React from "react";
import { act, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import * as music from "../../music";
import * as sound from "../../sound";
import { BellsGame } from "./BellsGame";

let capturedReset: (() => void) | null = null;
vi.mock("../../components/WinOverlay", () => ({
  WinOverlay: (props: { onNext?: () => void }) => {
    capturedReset = props.onNext ?? null;
    return null;
  },
}));

describe("Melody Bells", () => {
  it("unmounts during listen phase and cancels demo timers", () => {
    vi.useFakeTimers();
    const sayThenSpy = vi.spyOn(sound, "sayThen").mockImplementation((_texts, done) => done());
    let notesPlayed = 0;
    let mockCancel: (() => void) | null = null;
    const playSequenceSpy = vi
      .spyOn(music, "playSequence")
      .mockImplementation((notes, bpm, onNote, onDone) => {
        let time = 0;
        const timers: ReturnType<typeof setTimeout>[] = [];
        for (let i = 0; i < notes.length; i++) {
          timers.push(
            setTimeout(() => {
              notesPlayed++;
              onNote?.(i);
            }, time),
          );
          time += ((notes[i].b * 60) / bpm) * 1000;
        }
        timers.push(setTimeout(() => onDone?.(), time));
        mockCancel = () => {
          timers.forEach(clearTimeout);
        };
        return mockCancel;
      });
    const stopSequenceSpy = vi
      .spyOn(music, "stopSequence")
      .mockImplementation(() => {
        if (mockCancel) {
          mockCancel();
          mockCancel = null;
        }
      });

    try {
      const { unmount } = render(
        React.createElement(BellsGame, {
          onHome: () => {},
          difficulty: "hard",
          lang: "en",
        }),
      );

      // Calling reset invokes clearDemo and restarts round
      act(() => {
        expect(capturedReset).toBeTypeOf("function");
        capturedReset?.();
      });

      // After 500ms, note 1 (at 0ms) has played, but note 2 (at ~706ms) has not.
      act(() => {
        vi.advanceTimersByTime(500);
      });
      // We played 1 note in this demo
      expect(notesPlayed).toBe(1);

      // Unmount mid-demo during the listen phase (before note 2 plays at ~706ms)
      unmount();

      // Advance timers well beyond the remaining demo duration
      act(() => {
        vi.advanceTimersByTime(5000);
      });

      // No further notes should have played
      expect(notesPlayed).toBe(1);
    } finally {
      sayThenSpy.mockRestore();
      playSequenceSpy.mockRestore();
      stopSequenceSpy.mockRestore();
      vi.useRealTimers();
    }
  });
});
