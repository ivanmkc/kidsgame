// @vitest-environment happy-dom
import React, { useState } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as sound from "../../../sound";
import * as music from "../../../music";
import { LangContext } from "../../../components/GameShell";
import { Lang } from "../../../lang";
import { songById } from "../logic";
import { MusicBoxGame } from "../MusicBoxGame";

vi.mock("../../assets/images", () => {
  const p = new Proxy({}, { get: () => ({ uri: "stub.png" }) });
  return {
    MUSICBOX_IMAGES: p,
    SPOTIT_ICONS: p,
    SPOTIT_SHADOWS: p,
    SCENE_IMAGES: p,
    SCENE_THUMBS: p,
    UI_IMAGES: p,
    DRESSUP_ICONS: p,
    RHYME_SPRITES: {},
  };
});

describe("MusicBoxGame rendering", () => {
  afterEach(() => {
    vi.useRealTimers();
    sound.stopNarration();
    cleanup();
    vi.restoreAllMocks();
  });

  it("passes lang down to JourneyScene when a scene is selected", () => {
    const onHome = vi.fn();
    const onPickScene = vi.fn();
    const onBackToPicker = vi.fn();

    const { unmount } = render(
      <MusicBoxGame
        onHome={onHome}
        sceneId="twinkle"
        onPickScene={onPickScene}
        onBackToPicker={onBackToPicker}
        lang="ja"
      />,
    );

    // If JourneyScene receives `lang="ja"`, the stage's aria-label will be 'ステージ'
    const stage = screen.getByLabelText("ステージ");
    expect(stage).toBeDefined();

    vi.useRealTimers();
    unmount();
  });

  it("renders instructional subtitle in scene play mode", () => {
    const onHome = vi.fn();
    const onPickScene = vi.fn();
    const onBackToPicker = vi.fn();

    const { unmount } = render(
      <MusicBoxGame
        onHome={onHome}
        sceneId="row"
        onPickScene={onPickScene}
        onBackToPicker={onBackToPicker}
        lang="en"
      />,
    );

    expect(
      screen.getByText("Tap, tap, tap anywhere to play the song!"),
    ).toBeDefined();

    vi.useRealTimers();
    unmount();
  });

  it("renders song picker inside a ScrollView allowing all songs to be reached", () => {
    const onHome = vi.fn();
    const onPickScene = vi.fn();
    const onBackToPicker = vi.fn();

    const { unmount } = render(
      <MusicBoxGame
        onHome={onHome}
        onPickScene={onPickScene}
        onBackToPicker={onBackToPicker}
        lang="en"
      />,
    );

    const scrollView = screen.getByTestId("musicbox-picker-scroll");
    expect(scrollView).toBeDefined();

    // Verify the scrollable container enables scrolling for overflow content
    expect(window.getComputedStyle(scrollView).overflowY).toBe("auto");

    const jingleCard = screen.getByTestId("scene-pick-jingle");
    expect(jingleCard).toBeDefined();
    expect(scrollView.contains(jingleCard)).toBe(true);

    fireEvent.click(jingleCard);
    expect(onPickScene).toHaveBeenCalledWith("jingle");

    vi.useRealTimers();
    unmount();
  });

  it("speaks picker prompt on mount when on song picker screen", () => {
    const saySpy = vi.spyOn(sound, "say").mockImplementation(() => {});
    const onHome = vi.fn();
    const onPickScene = vi.fn();
    const onBackToPicker = vi.fn();

    const { unmount } = render(
      <MusicBoxGame
        onHome={onHome}
        onPickScene={onPickScene}
        onBackToPicker={onBackToPicker}
        lang="en"
      />,
    );

    expect(saySpy).toHaveBeenCalledWith("Pick a song to play!");
    vi.useRealTimers();
    unmount();
  });

  it("speaks localized picker prompt for selected language", () => {
    const saySpy = vi.spyOn(sound, "say").mockImplementation(() => {});
    const onHome = vi.fn();
    const onPickScene = vi.fn();
    const onBackToPicker = vi.fn();

    const { unmount } = render(
      <MusicBoxGame
        onHome={onHome}
        onPickScene={onPickScene}
        onBackToPicker={onBackToPicker}
        lang="ja"
      />,
    );

    expect(saySpy).toHaveBeenCalledWith("うたを えらんでね！");
    vi.useRealTimers();
    unmount();
  });

  it("speaks scene intro prompt when a scene is selected", () => {
    const saySpy = vi.spyOn(sound, "say").mockImplementation(() => {});
    const onHome = vi.fn();
    const onPickScene = vi.fn();
    const onBackToPicker = vi.fn();

    const { unmount } = render(
      <MusicBoxGame
        onHome={onHome}
        sceneId="twinkle"
        onPickScene={onPickScene}
        onBackToPicker={onBackToPicker}
        lang="en"
      />,
    );

    expect(saySpy).toHaveBeenCalledWith(
      "Tap, tap, tap anywhere to play the song!",
    );
    vi.useRealTimers();
    unmount();
  });

  it("speaks picker prompt when navigating back from a scene to picker", () => {
    const saySpy = vi.spyOn(sound, "say").mockImplementation(() => {});
    const onHome = vi.fn();
    const onPickScene = vi.fn();
    const onBackToPicker = vi.fn();

    const { rerender, unmount } = render(
      <MusicBoxGame
        onHome={onHome}
        sceneId="twinkle"
        onPickScene={onPickScene}
        onBackToPicker={onBackToPicker}
        lang="en"
      />,
    );

    expect(saySpy).toHaveBeenLastCalledWith(
      "Tap, tap, tap anywhere to play the song!",
    );

    rerender(
      <MusicBoxGame
        onHome={onHome}
        sceneId={undefined}
        onPickScene={onPickScene}
        onBackToPicker={onBackToPicker}
        lang="en"
      />,
    );

    expect(saySpy).toHaveBeenLastCalledWith("Pick a song to play!");
    vi.useRealTimers();
    unmount();
  });

  it("speaks free-play intro and renders magic keys subtitle on easy difficulty", () => {
    const saySpy = vi.spyOn(sound, "say").mockImplementation(() => {});
    const onHome = vi.fn();
    const onPickScene = vi.fn();
    const onBackToPicker = vi.fn();

    const { unmount } = render(
      <MusicBoxGame
        onHome={onHome}
        difficulty="easy"
        sceneId="row"
        onPickScene={onPickScene}
        onBackToPicker={onBackToPicker}
        lang="en"
      />,
    );

    expect(saySpy).toHaveBeenCalledWith(
      "Magic keys! Every tap makes a pretty note!",
    );
    expect(
      screen.getByText("Magic keys! Every tap makes a pretty note!"),
    ).toBeDefined();

    vi.useRealTimers();
    unmount();
  });

  it("speaks localized free-play intro on easy difficulty in ja", () => {
    const saySpy = vi.spyOn(sound, "say").mockImplementation(() => {});
    const onHome = vi.fn();
    const onPickScene = vi.fn();
    const onBackToPicker = vi.fn();

    const { unmount } = render(
      <MusicBoxGame
        onHome={onHome}
        difficulty="easy"
        sceneId="row"
        onPickScene={onPickScene}
        onBackToPicker={onBackToPicker}
        lang="ja"
      />,
    );

    expect(saySpy).toHaveBeenCalledWith(
      "まほうの けんばん！ タップすると きれいなおとが なるよ！",
    );
    vi.useRealTimers();
    unmount();
  });

  it("re-speaks intro prompt when language is switched mid-session", () => {
    vi.useFakeTimers();
    const saySpy = vi.spyOn(sound, "say");
    const onHome = vi.fn();
    const onPickScene = vi.fn();
    const onBackToPicker = vi.fn();

    function TestHarness() {
      const [lang, setLang] = useState<Lang>("en");
      return (
        <LangContext.Provider
          value={{
            lang,
            onCycle: () => setLang((l) => (l === "en" ? "ja" : "en")),
          }}
        >
          <MusicBoxGame
            onHome={onHome}
            difficulty="easy"
            sceneId="row"
            onPickScene={onPickScene}
            onBackToPicker={onBackToPicker}
            lang={lang}
          />
        </LangContext.Provider>
      );
    }

    const { unmount } = render(<TestHarness />);

    expect(saySpy).toHaveBeenLastCalledWith(
      "Magic keys! Every tap makes a pretty note!",
    );
    expect(
      screen.getByText("Magic keys! Every tap makes a pretty note!"),
    ).toBeTruthy();

    fireEvent.click(screen.getByTestId("lang-cycle"));

    expect(saySpy).toHaveBeenLastCalledWith(
      "まほうの けんばん！ タップすると きれいなおとが なるよ！",
    );
    expect(
      screen.getByText(
        "まほうの けんばん！ タップすると きれいなおとが なるよ！",
      ),
    ).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(saySpy).toHaveBeenCalledTimes(2);
    expect(saySpy).toHaveBeenLastCalledWith(
      "まほうの けんばん！ タップすると きれいなおとが なるよ！",
    );
    vi.useRealTimers();
    unmount();
  });

  it("re-speaks picker prompt when language is switched on song picker screen", () => {
    vi.useFakeTimers();
    const saySpy = vi.spyOn(sound, "say");
    const stopNarrationSpy = vi.spyOn(sound, "stopNarration");
    const onHome = vi.fn();
    const onPickScene = vi.fn();
    const onBackToPicker = vi.fn();

    function TestHarness() {
      const [lang, setLang] = useState<Lang>("en");
      return (
        <LangContext.Provider
          value={{
            lang,
            onCycle: () => setLang((l) => (l === "en" ? "ja" : "en")),
          }}
        >
          <MusicBoxGame
            onHome={onHome}
            onPickScene={onPickScene}
            onBackToPicker={onBackToPicker}
            lang={lang}
          />
        </LangContext.Provider>
      );
    }

    const { unmount } = render(<TestHarness />);

    expect(saySpy).toHaveBeenLastCalledWith("Pick a song to play!");
    expect(screen.getByText("Pick a song to play!")).toBeTruthy();
    expect(stopNarrationSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("lang-cycle"));

    expect(stopNarrationSpy).toHaveBeenCalledTimes(1);
    expect(saySpy).toHaveBeenLastCalledWith("うたを えらんでね！");
    expect(screen.getByText("うたを えらんでね！")).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(saySpy).toHaveBeenCalledTimes(2);
    expect(saySpy).toHaveBeenLastCalledWith("うたを えらんでね！");
    vi.useRealTimers();
    unmount();
  });

  it("keeps the Twinkle melody on Easy across keyboard and pointer input and wraps without a pause", () => {
    const play = vi.spyOn(music, "playNote");
    const back = vi.fn();
    render(
      <MusicBoxGame
        lang="en"
        difficulty="easy"
        sceneId="twinkle"
        onBackToPicker={back}
        onPickScene={vi.fn()}
        onHome={vi.fn()}
      />,
    );
    const stage = screen.getByRole("button", { name: "Stage" });
    const notes = songById("twinkle")!.notes;
    for (let i = 0; i < notes.length; i++)
      fireEvent.keyDown(stage, { key: i % 2 ? "Enter" : " " });
    fireEvent.pointerDown(stage, { pointerId: 1, clientX: 350, clientY: 300 });
    expect(play.mock.calls.map((call) => call[0])).toEqual(
      [...notes, notes[0]].map((n) => n.m),
    );
    fireEvent.keyDown(stage, { key: "Escape" });
    expect(back).toHaveBeenCalledOnce();
  });

  it("plays pentatonic free-play notes on stage tap when difficulty is easy", () => {
    vi.useFakeTimers();
    const playNoteSpy = vi.spyOn(music, "playNote");
    const onHome = vi.fn();
    const onPickScene = vi.fn();
    const onBackToPicker = vi.fn();

    const { unmount } = render(
      <MusicBoxGame
        onHome={onHome}
        difficulty="easy"
        sceneId="row"
        onPickScene={onPickScene}
        onBackToPicker={onBackToPicker}
        lang="en"
      />,
    );

    const stage = screen.getByLabelText("Stage");
    fireEvent.pointerDown(stage, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);
    fireEvent.pointerDown(stage, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);

    expect(playNoteSpy).toHaveBeenCalledTimes(2);
    expect(playNoteSpy).toHaveBeenNthCalledWith(1, 72, 1);
    // Second note in free play is 79 (pentatonic 67 + 12), whereas standard Twinkle note 2 is 72 (60 + 12)
    expect(playNoteSpy).toHaveBeenNthCalledWith(2, 79, 1);

    vi.useRealTimers();
    unmount();
  });

  it("plays rich chord dyad on single stage tap when difficulty is hard", () => {
    vi.useFakeTimers();
    const playNoteSpy = vi.spyOn(music, "playNote");
    const onHome = vi.fn();
    const onPickScene = vi.fn();
    const onBackToPicker = vi.fn();

    const { unmount } = render(
      <MusicBoxGame
        onHome={onHome}
        difficulty="hard"
        sceneId="twinkle"
        onPickScene={onPickScene}
        onBackToPicker={onBackToPicker}
        lang="en"
      />,
    );

    const stage = screen.getByLabelText("Stage");
    fireEvent.pointerDown(stage, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);

    // Single-finger tap on hard difficulty sounds root (72) and harmony third (76) at 0.7 velocity
    expect(playNoteSpy).toHaveBeenCalledTimes(2);
    expect(playNoteSpy).toHaveBeenNthCalledWith(1, 72, 0.7, "glass");
    expect(playNoteSpy).toHaveBeenNthCalledWith(2, 76, 0.7, "glass");

    vi.useRealTimers();
    unmount();
  });

  it("plays standard melody solo note on stage tap when difficulty is medium", () => {
    vi.useFakeTimers();
    const playNoteSpy = vi.spyOn(music, "playNote");
    const onHome = vi.fn();
    const onPickScene = vi.fn();
    const onBackToPicker = vi.fn();

    const { unmount } = render(
      <MusicBoxGame
        onHome={onHome}
        difficulty="medium"
        sceneId="twinkle"
        onPickScene={onPickScene}
        onBackToPicker={onBackToPicker}
        lang="en"
      />,
    );

    const stage = screen.getByLabelText("Stage");
    fireEvent.pointerDown(stage, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);
    fireEvent.pointerDown(stage, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);

    expect(playNoteSpy).toHaveBeenCalledTimes(2);
    // Twinkle melody: both first and second notes are C (72) played as solo notes (volume 1)
    expect(playNoteSpy).toHaveBeenNthCalledWith(1, 72, 1, "glass");
    expect(playNoteSpy).toHaveBeenNthCalledWith(2, 72, 1, "glass");

    vi.useRealTimers();
    unmount();
  });
});
