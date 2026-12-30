// @vitest-environment happy-dom
import React from "react";
import {
  render,
  screen,
  fireEvent,
  act,
  cleanup,
} from "@testing-library/react";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import * as sound from "../../../sound";
import { sfx } from "../../../sound";
import { buildGameSections, WORD_CARDS } from "../../../menuCards";
import { LangContext } from "../../../components/GameShell";
import { type Lang } from "../../../lang";
import { ListenChooseGame } from "../ListenChooseGame";
import { LEVEL_1_WORDS, LEVEL_2_WORDS, LEVEL_3_WORDS, Word } from "../data";
import {
  PressableProps,
  ScrollViewProps,
  StyleSheet,
  ViewProps,
} from "react-native";
import { colors } from "../../../theme";
import { t } from "../../../i18n";

type FakePressableProps = Partial<PressableProps>;
type FakeViewProps = Partial<ViewProps>;
const capturedPressableMap: Record<string, FakePressableProps[]> = {};
const capturedViewMap: Record<string, FakeViewProps[]> = {};
const capturedScrollViewProps: ScrollViewProps[] = [];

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

// Exercise the speech synthesis fallback even for lines with recorded audio.
vi.mock("../../../voiceLookup", () => ({ voiceClip: () => undefined }));

vi.mock("react-native", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  const ActualPressable =
    actual.Pressable as React.ComponentType<FakePressableProps>;
  const ActualScrollView =
    actual.ScrollView as React.ComponentType<ScrollViewProps>;
  const ActualView = actual.View as React.ComponentType<FakeViewProps>;
  return {
    ...actual,
    View: (props: FakeViewProps) => {
      if (typeof props.testID === "string") {
        if (!capturedViewMap[props.testID]) capturedViewMap[props.testID] = [];
        capturedViewMap[props.testID].push(props);
      }
      return React.createElement(ActualView, props);
    },
    Pressable: (props: FakePressableProps) => {
      if (typeof props.testID === "string") {
        if (!capturedPressableMap[props.testID])
          capturedPressableMap[props.testID] = [];
        capturedPressableMap[props.testID].push(props);
      }
      return React.createElement(ActualPressable, props);
    },
    ScrollView: (props: ScrollViewProps) => {
      capturedScrollViewProps.push(props);
      return React.createElement(ActualScrollView, props);
    },
  };
});

describe("ListenChooseGame", () => {
  it("starts with 4 choices when difficulty is hard", () => {
    const onHome = vi.fn();
    render(<ListenChooseGame onHome={onHome} difficulty="hard" />);
    fireEvent.click(screen.getByText("Play"));

    // Level 3 should have 4 choices
    const choicesContainer = screen.getByTestId("choice-0").parentElement!;
    expect(choicesContainer.children.length).toBe(4);
  });
  beforeEach(() => {
    for (const key in capturedPressableMap) {
      delete capturedPressableMap[key];
    }
    for (const key in capturedViewMap) {
      delete capturedViewMap[key];
    }
    capturedScrollViewProps.length = 0;
    vi.restoreAllMocks();
    vi.spyOn(sound, "sayThen").mockImplementation((_text, cb) => {
      if (cb) cb();
    });
    vi.spyOn(sound, "say").mockImplementation(() => {});
    vi.spyOn(sfx, "good").mockImplementation(() => {});
    vi.spyOn(sfx, "wrong").mockImplementation(() => {});
    vi.spyOn(sfx, "tap").mockImplementation(() => {});
    vi.useFakeTimers();
  });

  afterEach(() => {
    act(() => {
      vi.runOnlyPendingTimers();
    });
    vi.useRealTimers();
    vi.restoreAllMocks();
    cleanup();
    setViewport(1024, 768);
  });

  function getRoundChoices(): {
    targetBtn: HTMLElement;
    distractorBtn: HTMLElement;
    targetWord: Word;
    distractorWord: Word;
  } {
    const targetText = vi.mocked(sound.sayThen).mock.lastCall?.[0]?.[0];
    const allWords = [...LEVEL_1_WORDS, ...LEVEL_2_WORDS, ...LEVEL_3_WORDS];
    const targetWord = allWords.find(
      (w) =>
        w.en === targetText ||
        w.ja === targetText ||
        w.cmn === targetText ||
        w.yue === targetText,
    )!;
    const visibleWords = allWords.filter((w) =>
      screen.queryByTestId(`choice-${w.icon}`),
    );
    const distractorWord = visibleWords.find(
      (w) => w.icon !== targetWord.icon,
    )!;
    return {
      targetBtn: screen.getByTestId(`choice-${targetWord.icon}`),
      distractorBtn: screen.getByTestId(`choice-${distractorWord.icon}`),
      targetWord,
      distractorWord,
    };
  }

  it("appears in the Word Games section of the main menu catalogue", () => {
    const card = WORD_CARDS.find((c) => c.route === "listenchoose");
    expect(card).toBeDefined();
    expect(card?.key).toBe("listenchoose");

    const sections = buildGameSections("en");
    const wordSection = sections.find((s) => s.title === "Word Games");
    expect(wordSection).toBeDefined();
    const gameEntry = wordSection?.games.find((g) => g.id === "listenchoose");
    expect(gameEntry).toBeDefined();
    expect(gameEntry?.label).toBe("Listen and Choose");
  });

  it("keeps a visual target after the quiet player hides captions", () => {
    vi.spyOn(sound, "isMuted").mockReturnValue(true);
    render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));
    expect(screen.getByTestId("listenchoose-caption")).toBeTruthy();
    fireEvent.click(screen.getByTestId("captions-toggle"));
    expect(screen.queryByTestId("listenchoose-caption")).toBeNull();
    expect(screen.getByTestId("listenchoose-model")).toBeTruthy();
    expect(screen.queryByTestId("speaker-button")).toBeNull();
  });

  it("renders start screen initially and starts round 1 on Play", () => {
    const onHome = vi.fn();
    render(<ListenChooseGame onHome={onHome} lang="en" />);

    // Start Screen with title and Play button
    expect(
      screen.getAllByText("Listen and Choose").length,
    ).toBeGreaterThanOrEqual(1);
    const playBtn = screen.getByTestId("play-button");
    expect(playBtn).toBeTruthy();
    expect(screen.getByText("Play")).toBeTruthy();

    // Round screen elements should not be visible yet
    expect(screen.queryByTestId("speaker-button")).toBeNull();

    // Tap Play button
    fireEvent.click(playBtn);

    // Audio triggers with the target word
    expect(sound.sayThen).toHaveBeenCalled();
    const targetText = vi.mocked(sound.sayThen).mock.calls[0][0][0];
    expect(typeof targetText).toBe("string");

    // Round screen elements are now visible
    expect(screen.getByTestId("speaker-button")).toBeTruthy();
    const { targetBtn, distractorBtn, targetWord, distractorWord } =
      getRoundChoices();
    expect(targetBtn).toBeTruthy();
    expect(distractorBtn).toBeTruthy();
    expect(targetBtn.getAttribute("aria-label")).toBe(targetWord.en);
    expect(distractorBtn.getAttribute("aria-label")).toBe(distractorWord.en);
    expect(screen.queryByText(distractorWord.en)).toBeNull();
  });

  it("replays target word when Big Speaker button is tapped", () => {
    render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    const spokenTarget = vi.mocked(sound.sayThen).mock.lastCall?.[0]?.[0];
    vi.mocked(sound.sayThen).mockClear();

    const speakerBtn = screen.getByTestId("speaker-button");
    fireEvent.click(speakerBtn);

    expect(sound.sayThen).toHaveBeenCalledWith(
      [spokenTarget],
      expect.any(Function),
    );
  });

  it("handles wrong picks by wobbling, replaying without penalty, and highlighting after 2 misses", () => {
    render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    const { targetBtn, distractorBtn, targetWord, distractorWord } = getRoundChoices();
    vi.mocked(sound.sayThen).mockClear();

    // First wrong pick
    fireEvent.click(distractorBtn);

    expect(sfx.wrong).toHaveBeenCalledTimes(1);
    expect(sound.sayThen).toHaveBeenCalledWith(
      [distractorWord.en, targetWord.en],
      expect.any(Function),
    );
    expect(screen.getByTestId("listenchoose-streak").textContent).toBe(
      "⭐ 0 / 12",
    );
    expect(targetBtn.getAttribute("aria-selected")).toBe("false");

    // Advance timer past wobble duration
    act(() => {
      vi.advanceTimersByTime(500);
    });

    // Second wrong pick
    fireEvent.click(distractorBtn);

    expect(sfx.wrong).toHaveBeenCalledTimes(2);
    expect(targetBtn.getAttribute("aria-selected")).toBe("true");
  });

  it("maintains streak on wrong guess while playing wrong sound effect", () => {
    render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    const { targetBtn } = getRoundChoices();
    fireEvent.click(targetBtn);

    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(screen.getByTestId("listenchoose-streak").textContent).toBe(
      "⭐ 1 / 12",
    );

    const nextChoices = getRoundChoices();
    fireEvent.click(nextChoices.distractorBtn);

    expect(sfx.wrong).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("listenchoose-streak").textContent).toBe(
      "⭐ 1 / 12",
    );
  });

  it("handles correct pick by playing good sfx, celebrating, incrementing streak, and advancing", () => {
    render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    const { targetBtn, targetWord } = getRoundChoices();
    vi.mocked(sound.sayThen).mockClear();

    expect(screen.getByTestId("listenchoose-streak").textContent).toBe(
      "⭐ 0 / 12",
    );

    // Click correct answer
    fireEvent.click(targetBtn);

    expect(sfx.good).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("celebration")).toBeTruthy();
    expect(sound.sayThen).not.toHaveBeenCalled();

    // Advance past celebration animation (800ms)
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(screen.getByTestId("listenchoose-streak").textContent).toBe(
      "⭐ 1 / 12",
    );

    // Next round loaded: sayThen is called with the next target word
    expect(sound.sayThen).toHaveBeenCalled();
    const newTarget = vi.mocked(sound.sayThen).mock.lastCall?.[0]?.[0];
    expect(newTarget).not.toBe(targetWord.en);
  });

  it("provides on-card visual feedback (green border and background) when the correct choice is tapped", () => {
    render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    const { targetBtn, targetWord } = getRoundChoices();
    expect(targetBtn.getAttribute("aria-selected")).toBe("false");

    fireEvent.click(targetBtn);

    expect(targetBtn.getAttribute("aria-selected")).toBe("true");
    const captures = capturedPressableMap[`choice-${targetWord.icon}`];
    expect(captures).toBeDefined();
    const lastCapture = captures[captures.length - 1];
    const rawStyle =
      typeof lastCapture.style === "function"
        ? lastCapture.style({ pressed: false })
        : lastCapture.style;
    const resolved = StyleSheet.flatten(rawStyle);
    expect(resolved.borderColor).toBe(colors.green);
    expect(resolved.backgroundColor).toBe("#F0FFF4");
  });

  it("rapidly tapping the correct choice 3 times fires the correct logic and sound once", () => {
    render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    const { targetBtn } = getRoundChoices();
    vi.mocked(sound.sayThen).mockClear();

    // Fast repeated tapping in the same event turn before state update commits
    act(() => {
      fireEvent.click(targetBtn);
      fireEvent.click(targetBtn);
      fireEvent.click(targetBtn);
    });

    expect(sfx.good).toHaveBeenCalledTimes(1);

    // Advance past celebration animation (800ms)
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(screen.getByTestId("listenchoose-streak").textContent).toBe(
      "⭐ 1 / 12",
    );
    // Exactly one round transition and speech happened
    expect(sound.sayThen).toHaveBeenCalledTimes(1);
  });

  it("rapidly tapping an incorrect choice triggers the wobble animation state change once", () => {
    render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    const { distractorBtn, distractorWord } = getRoundChoices();
    vi.mocked(sound.sayThen).mockClear();

    // Rapid tapping on wrong choice in the same event turn
    act(() => {
      fireEvent.click(distractorBtn);
      fireEvent.click(distractorBtn);
      fireEvent.click(distractorBtn);
    });

    const captures = capturedPressableMap[`choice-${distractorWord.icon}`];
    expect(captures).toBeDefined();
    const wobbleCaptures = captures.filter((capture) => {
      const styleProp = capture.style;
      const rawStyle =
        typeof styleProp === "function"
          ? styleProp({ pressed: false })
          : styleProp;
      const resolved = StyleSheet.flatten(rawStyle);
      return resolved.borderColor === colors.red;
    });
    expect(wobbleCaptures.length).toBe(1);

    expect(sound.sayThen).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("listenchoose-streak").textContent).toBe(
      "⭐ 0 / 12",
    );
  });

  it("ignores rapid repeat taps during celebration animation", () => {
    render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    const { targetBtn } = getRoundChoices();
    fireEvent.click(targetBtn);

    expect(sfx.good).toHaveBeenCalledTimes(1);

    // Rapid second tap while celebrate is true
    fireEvent.click(targetBtn);
    expect(sfx.good).toHaveBeenCalledTimes(1);
  });

  it("ignores rapid repeat taps during wobble animation", () => {
    render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    const { distractorBtn } = getRoundChoices();
    vi.mocked(sound.sayThen).mockClear();
    fireEvent.click(distractorBtn);

    expect(sound.sayThen).toHaveBeenCalledTimes(1);
    expect(sfx.wrong).toHaveBeenCalledTimes(1);

    // Rapid second tap while wobble is active
    fireEvent.click(distractorBtn);
    expect(sound.sayThen).toHaveBeenCalledTimes(1);
    expect(sfx.wrong).toHaveBeenCalledTimes(1);
  });

  it("allows immediate tap of correct choice after wrong guess while ignoring repeated wrong taps", () => {
    render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    const { targetBtn, distractorBtn } = getRoundChoices();

    // Tap wrong choice
    fireEvent.click(distractorBtn);
    expect(sfx.wrong).toHaveBeenCalledTimes(1);

    // Immediately tapping the same wrong choice again is ignored
    fireEvent.click(distractorBtn);
    expect(sfx.wrong).toHaveBeenCalledTimes(1);

    // Immediately tap correct choice: succeeds without waiting for 450ms lockout
    fireEvent.click(targetBtn);
    expect(sfx.good).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("celebration")).toBeTruthy();
  });

  it("clears wrong pick lockout when replay is tapped during wobble so tapping the wrong choice again gives sfx.wrong", () => {
    render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    const { distractorBtn } = getRoundChoices();
    vi.mocked(sfx.wrong).mockClear();

    fireEvent.click(distractorBtn);
    expect(sfx.wrong).toHaveBeenCalledTimes(1);

    fireEvent.click(distractorBtn);
    expect(sfx.wrong).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId("speaker-button"));

    fireEvent.click(distractorBtn);
    expect(sfx.wrong).toHaveBeenCalledTimes(2);
  });

  it("cleans up celebration timer on unmount without speaking next word", () => {
    const { unmount } = render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    const { targetBtn } = getRoundChoices();
    vi.mocked(sound.sayThen).mockClear();

    fireEvent.click(targetBtn);
    expect(sfx.good).toHaveBeenCalledTimes(1);

    // Unmount while celebration timer is still pending
    unmount();

    // Advance timers past 800ms
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    // Next round audio should not be spoken after unmount
    expect(sound.sayThen).not.toHaveBeenCalled();
  });

  it("supports captions toggle, defaults to OFF to test auditory discrimination, and translates ON/OFF", () => {
    const { unmount } = render(<ListenChooseGame onHome={vi.fn()} lang="en" />);

    const captionsToggle = screen.getByTestId("captions-toggle");
    // Captions default to OFF so auditory listening is tested
    expect(captionsToggle.textContent).toContain("OFF");

    fireEvent.click(screen.getByTestId("play-button"));
    // Spoken word caption is omitted by default
    expect(screen.queryByTestId("listenchoose-caption")).toBeNull();
    const { targetWord, distractorWord } = getRoundChoices();
    // Choice cards omit text by default so early readers cannot bypass listening
    expect(screen.queryByText(distractorWord.en)).toBeNull();

    // Toggle ON during gameplay
    const gameToggle = screen.getByTestId("captions-toggle");
    expect(gameToggle.textContent).toContain("OFF");
    fireEvent.click(gameToggle);
    expect(gameToggle.textContent).toContain("ON");
    const spokenTarget = vi.mocked(sound.sayThen).mock.lastCall?.[0]?.[0];
    expect(screen.getByTestId("listenchoose-caption").textContent).toBe(
      spokenTarget,
    );
    expect(screen.getAllByText(targetWord.en).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(distractorWord.en)).toBeTruthy();

    // Toggle back OFF during gameplay
    fireEvent.click(gameToggle);
    expect(gameToggle.textContent).toContain("OFF");
    expect(screen.queryByTestId("listenchoose-caption")).toBeNull();
    expect(screen.queryByText(distractorWord.en)).toBeNull();
    unmount();

    // Verify toggling ON on start screen preserves caption into round
    const preToggle = render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("captions-toggle"));
    expect(screen.getByTestId("captions-toggle").textContent).toContain("ON");
    fireEvent.click(screen.getByTestId("play-button"));
    expect(screen.getByTestId("listenchoose-caption")).toBeTruthy();
    const preChoices = getRoundChoices();
    expect(screen.getByText(preChoices.distractorWord.en)).toBeTruthy();
    preToggle.unmount();

    // Verify non-English (Japanese) localization of toggle (defaults to オフ)
    render(<ListenChooseGame onHome={vi.fn()} lang="ja" />);
    const jaToggle = screen.getByTestId("captions-toggle");
    expect(jaToggle.textContent).toContain("オフ");
    fireEvent.click(jaToggle);
    expect(jaToggle.textContent).toContain("オン");

    // Verify hitSlop is applied to the toggles
    const captures = capturedPressableMap["captions-toggle"];
    expect(captures).toBeDefined();
    captures.forEach((props) => {
      expect(props.hitSlop).toBe(12);
    });
  });

  it("omits written labels on choice cards by default to preserve auditory discrimination, rendering them only when captions is enabled", () => {
    render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    const { targetWord, distractorWord } = getRoundChoices();
    expect(screen.queryByText(targetWord.en)).toBeNull();
    expect(screen.queryByText(distractorWord.en)).toBeNull();

    // Enable captions: choice cards render written labels under pictures
    fireEvent.click(screen.getByTestId("captions-toggle"));
    expect(screen.getAllByText(targetWord.en).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(distractorWord.en)).toBeTruthy();

    // Disable captions: choice cards hide written labels again
    fireEvent.click(screen.getByTestId("captions-toggle"));
    expect(screen.queryByText(targetWord.en)).toBeNull();
    expect(screen.queryByText(distractorWord.en)).toBeNull();
  });

  it("filters out untranslated words in non-English play", () => {
    render(<ListenChooseGame onHome={vi.fn()} lang="ja" />);
    fireEvent.click(screen.getByTestId("play-button"));

    // Play 25 rounds to reach level 3
    for (let i = 0; i < 25; i++) {
      const targetText = vi.mocked(sound.sayThen).mock.lastCall?.[0]?.[0];
      expect(targetText).toBeTruthy();

      // Check all choices on screen
      // choice elements have testID like 'choice-cat', 'choice-bat'
      // the label text is inside a Text component inside the ChoiceCard
      // So we can query for the Text component or check textContent of choice elements
      const choiceElements = screen.queryAllByTestId(/^choice-[^0-9]/);
      let correctBtn: HTMLElement | undefined;
      for (const el of choiceElements) {
        const label = el.getAttribute("aria-label");
        if (label) {
          // The word must be a valid Japanese translation, not an English fallback (which would be [a-z]+)
          expect(label).not.toMatch(/^[a-z]+$/i);
          if (label === targetText) {
            correctBtn = el;
          }
        }
      }

      // Click the correct choice
      expect(correctBtn).toBeDefined();
      fireEvent.click(correctBtn!);

      // Advance past celebration animation (800ms)
      act(() => {
        vi.advanceTimersByTime(800);
      });
    }
  }, 15000);

  it("wins the game and shows WinOverlay when streak reaches 12", () => {
    vi.useFakeTimers();
    render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    for (let i = 0; i < 12; i++) {
      const { targetBtn } = getRoundChoices();
      fireEvent.click(targetBtn);
      act(() => {
        vi.advanceTimersByTime(800);
      });
    }

    expect(screen.getByTestId("win-overlay")).toBeDefined();
  });

  it("resets and speaks next word in chosen language when Play Again is tapped", () => {
    vi.useFakeTimers();
    render(<ListenChooseGame onHome={vi.fn()} lang="ja" />);
    fireEvent.click(screen.getByTestId("play-button"));

    // Complete 12 rounds to reach win overlay
    for (let i = 0; i < 12; i++) {
      const targetText = vi.mocked(sound.sayThen).mock.lastCall?.[0]?.[0];
      const correctBtn = screen.getByRole("button", { name: targetText! });
      fireEvent.click(correctBtn);
      act(() => {
        vi.advanceTimersByTime(800);
      });
    }

    expect(screen.getByTestId("win-overlay")).toBeDefined();

    // Arm WinOverlay buttons (600ms)
    act(() => {
      vi.advanceTimersByTime(600);
    });

    vi.mocked(sound.sayThen).mockClear();
    expect(screen.getByTestId("play-again").textContent).toBe(
      t("ja", "overlay.playAgain"),
    );
    fireEvent.click(screen.getByTestId("play-again"));

    // Spoke new target word in Japanese
    expect(sound.sayThen).toHaveBeenCalledTimes(1);
    const spokenWord = vi.mocked(sound.sayThen).mock.lastCall?.[0]?.[0];
    expect(spokenWord).not.toMatch(/^[a-z]+$/i);
  }, 15000);
  it("renders a ScrollView for the board to allow scrolling on compact viewports", () => {
    render(<ListenChooseGame onHome={vi.fn()} />);
    const props = capturedScrollViewProps.find(
      (p) => p.testID === "listenchoose-scrollview",
    );
    expect(props).toBeDefined();
    expect(props!.style).toEqual({ flex: 1 });
    expect(props!.contentContainerStyle).toHaveProperty("flexGrow", 1);
  });

  it("renders choice cards with high-contrast dark borders and 4px width", () => {
    render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    const { targetWord, distractorWord } = getRoundChoices();
    for (const icon of [targetWord.icon, distractorWord.icon]) {
      const captures = capturedPressableMap[`choice-${icon}`];
      expect(captures).toBeDefined();
      const styleProp = captures[0]?.style;
      const rawStyle =
        typeof styleProp === "function"
          ? styleProp({ pressed: false })
          : styleProp;
      const resolved = StyleSheet.flatten(rawStyle);
      expect(resolved.borderColor).toBe(colors.ink);
      expect(resolved.borderWidth).toBe(4);
    }
  });

  it("preserves active game, streak, and speaks new language when language switches mid-round", () => {
    const onHome = vi.fn();
    const { rerender } = render(<ListenChooseGame onHome={onHome} lang="en" />);

    // Start round 1
    fireEvent.click(screen.getByTestId("play-button"));

    // Round 1 is active: speaker button is present
    expect(screen.getByTestId("speaker-button")).toBeTruthy();
    expect(sound.sayThen).toHaveBeenCalled();

    // Complete round 1 correctly to build streak to 1
    const { targetBtn } = getRoundChoices();
    fireEvent.click(targetBtn);
    act(() => {
      vi.advanceTimersByTime(800);
    });
    expect(screen.getByTestId("listenchoose-streak").textContent).toContain(
      "⭐ 1 / 12",
    );

    vi.mocked(sound.sayThen).mockClear();

    // Switch language mid-round to Japanese
    rerender(<ListenChooseGame onHome={onHome} lang="ja" />);

    // Active game remains on screen: speaker button is present, play button is not shown
    expect(screen.getByTestId("speaker-button")).toBeTruthy();
    expect(screen.queryByTestId("play-button")).toBeNull();
    // Streak progress is preserved
    expect(screen.getByTestId("listenchoose-streak").textContent).toContain(
      "⭐ 1 / 12",
    );

    // Target word is re-spoken in Japanese
    expect(sound.sayThen).toHaveBeenCalledTimes(1);
    const spokenWord = vi.mocked(sound.sayThen).mock.lastCall?.[0]?.[0];
    expect(spokenWord).not.toMatch(/^[a-z]+$/i);

    // Advancing timers does not trigger any old-language speech
    vi.mocked(sound.sayThen).mockClear();
    act(() => {
      vi.runAllTimers();
    });
    expect(sound.sayThen).not.toHaveBeenCalled();
    expect(screen.getByTestId("speaker-button")).toBeTruthy();
  });

  it("cancels pending celebration timer, stays in active game, and preserves streak when language switches mid-celebration", () => {
    const onHome = vi.fn();
    const { rerender } = render(<ListenChooseGame onHome={onHome} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    // Pick correct answer to trigger celebration
    const { targetBtn } = getRoundChoices();
    fireEvent.click(targetBtn);

    expect(screen.getByTestId("celebration")).toBeTruthy();
    vi.mocked(sound.sayThen).mockClear();

    // Switch language while celebrate timer (800ms) is pending
    rerender(<ListenChooseGame onHome={onHome} lang="ja" />);

    // Celebration overlay is gone and game stays active
    expect(screen.queryByTestId("celebration")).toBeNull();
    expect(screen.getByTestId("speaker-button")).toBeTruthy();
    expect(screen.queryByTestId("play-button")).toBeNull();
    expect(screen.getByTestId("listenchoose-streak").textContent).toContain(
      "⭐ 0 / 12",
    );

    // Advance past celebration timer duration
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    // Old celebration callback does not double-advance; game remains active
    expect(screen.getByTestId("speaker-button")).toBeTruthy();
    expect(screen.queryByTestId("play-button")).toBeNull();
  });

  it("cancels pending wobble timer and stays in active game when language switches mid-wobble", () => {
    const onHome = vi.fn();
    const { rerender } = render(<ListenChooseGame onHome={onHome} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    const { distractorBtn } = getRoundChoices();
    fireEvent.click(distractorBtn);

    vi.mocked(sound.sayThen).mockClear();

    // Switch language while wobble timer (450ms) is pending
    rerender(<ListenChooseGame onHome={onHome} lang="ja" />);

    expect(screen.getByTestId("speaker-button")).toBeTruthy();
    expect(screen.queryByTestId("play-button")).toBeNull();
    expect(sound.sayThen).toHaveBeenCalledTimes(1);

    // Advance past wobble timer duration
    act(() => {
      vi.advanceTimersByTime(600);
    });

    // Wobble callback discarded, game remains active
    expect(screen.getByTestId("speaker-button")).toBeTruthy();
  });

  it("preserves active game and streak when language is cycled via in-game header button", () => {
    function Harness() {
      const [lang, setLang] = React.useState<Lang>("en");
      return (
        <LangContext.Provider
          value={{
            lang,
            onCycle: () => setLang((l) => (l === "en" ? "ja" : "en")),
          }}
        >
          <ListenChooseGame onHome={vi.fn()} lang={lang} />
        </LangContext.Provider>
      );
    }

    render(<Harness />);
    fireEvent.click(screen.getByTestId("play-button"));
    expect(screen.getByTestId("speaker-button")).toBeTruthy();

    // Answer round 1 to build streak
    const { targetBtn } = getRoundChoices();
    fireEvent.click(targetBtn);
    act(() => {
      vi.advanceTimersByTime(800);
    });
    expect(screen.getByTestId("listenchoose-streak").textContent).toContain(
      "⭐ 1 / 12",
    );

    vi.mocked(sound.sayThen).mockClear();

    // Cycle language via header chip
    fireEvent.click(screen.getByTestId("lang-cycle"));

    // Game stays active, streak is preserved, play-button is NOT shown
    expect(screen.getByTestId("speaker-button")).toBeTruthy();
    expect(screen.queryByTestId("play-button")).toBeNull();
    expect(screen.getByTestId("listenchoose-streak").textContent).toContain(
      "⭐ 1 / 12",
    );

    // Re-speaks target word in Japanese
    expect(sound.sayThen).toHaveBeenCalledTimes(1);
    const spokenWord = vi.mocked(sound.sayThen).mock.lastCall?.[0]?.[0];
    expect(spokenWord).not.toMatch(/^[a-z]+$/i);

    act(() => {
      vi.runAllTimers();
    });

    // Next correct guess in Japanese advances streak to 2
    const jaChoices = getRoundChoices();
    fireEvent.click(jaChoices.targetBtn);
    act(() => {
      vi.advanceTimersByTime(800);
    });
    expect(screen.getByTestId("listenchoose-streak").textContent).toContain(
      "⭐ 2 / 12",
    );
  });

  it("adapts layout on mobile landscape viewports (844x390) so choices fit without clipping", () => {
    setViewport(844, 390);
    render(<ListenChooseGame onHome={vi.fn()} />);
    fireEvent.click(screen.getByTestId("play-button"));

    // Speaker button should be scaled down to 56x56
    const speakerCaptures = capturedPressableMap["speaker-button"];
    expect(speakerCaptures).toBeDefined();
    const speakerStyle = StyleSheet.flatten(
      typeof speakerCaptures[0]?.style === "function"
        ? speakerCaptures[0]?.style({ pressed: false })
        : speakerCaptures[0]?.style,
    );
    expect(speakerStyle.width).toBe(56);
    expect(speakerStyle.height).toBe(56);

    // Choice cards should be scaled down to 120px height
    const { targetBtn, distractorBtn, targetWord, distractorWord } =
      getRoundChoices();
    for (const icon of [targetWord.icon, distractorWord.icon]) {
      const cardCaptures = capturedPressableMap[`choice-${icon}`];
      expect(cardCaptures).toBeDefined();
      const cardStyle = StyleSheet.flatten(
        typeof cardCaptures[0]?.style === "function"
          ? cardCaptures[0]?.style({ pressed: false })
          : cardCaptures[0]?.style,
      );
      expect(cardStyle.height).toBe(120);
      expect(cardStyle.width).toBeLessThanOrEqual(120);
    }

    // Choice cards fit and are accessible
    expect(targetBtn).toBeTruthy();
    expect(distractorBtn).toBeTruthy();
    expect(targetBtn.getAttribute("aria-label")).toBe(targetWord.en);
    expect(distractorBtn.getAttribute("aria-label")).toBe(distractorWord.en);

    // With captions enabled, labels render in compact landscape typography
    fireEvent.click(screen.getByTestId("captions-toggle"));
    expect(screen.getAllByText(targetWord.en).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(distractorWord.en)).toBeTruthy();
  });

  it("uses standard larger sizing on portrait viewports (390x844)", () => {
    setViewport(390, 844);
    render(<ListenChooseGame onHome={vi.fn()} />);
    fireEvent.click(screen.getByTestId("play-button"));

    // Speaker button is full 88x88 size
    const speakerCaptures = capturedPressableMap["speaker-button"];
    const speakerStyle = StyleSheet.flatten(
      typeof speakerCaptures[0]?.style === "function"
        ? speakerCaptures[0]?.style({ pressed: false })
        : speakerCaptures[0]?.style,
    );
    expect(speakerStyle.width).toBe(88);
    expect(speakerStyle.height).toBe(88);

    // Choice cards are full 150x170 size
    const { targetWord, distractorWord } = getRoundChoices();
    for (const icon of [targetWord.icon, distractorWord.icon]) {
      const cardCaptures = capturedPressableMap[`choice-${icon}`];
      const cardStyle = StyleSheet.flatten(
        typeof cardCaptures[0]?.style === "function"
          ? cardCaptures[0]?.style({ pressed: false })
          : cardCaptures[0]?.style,
      );
      expect(cardStyle.width).toBe(150);
      expect(cardStyle.height).toBe(170);
    }
  });

  it("stops narration audio on unmount to prevent leaks", () => {
    vi.spyOn(sound, "stopNarration").mockImplementation(() => {});
    const { unmount } = render(<ListenChooseGame onHome={vi.fn()} />);
    unmount();
    expect(sound.stopNarration).toHaveBeenCalled();
  });

  it("speaks localized instructions on the start screen", () => {
    const speakSpy = vi.fn();
    (window as unknown as { speechSynthesis: unknown }).speechSynthesis = {
      speak: speakSpy,
      cancel: vi.fn(),
    };
    (
      window as unknown as { SpeechSynthesisUtterance: unknown }
    ).SpeechSynthesisUtterance = class {
      text: string;
      constructor(text: string) {
        this.text = text;
      }
    };

    const onHome = vi.fn();
    const { rerender } = render(<ListenChooseGame onHome={onHome} lang="en" />);

    // Start screen announces English blurb
    expect(speakSpy).toHaveBeenCalledWith(
      expect.objectContaining({ text: t("en", "card.listenchoose.blurb") }),
    );

    // Switching language on start screen updates spoken blurb
    speakSpy.mockClear();
    rerender(<ListenChooseGame onHome={onHome} lang="ja" />);
    expect(speakSpy).toHaveBeenCalledWith(
      expect.objectContaining({ text: t("ja", "card.listenchoose.blurb") }),
    );

    speakSpy.mockClear();
    rerender(<ListenChooseGame onHome={onHome} lang="cmn" />);
    expect(speakSpy).toHaveBeenCalledWith(
      expect.objectContaining({ text: t("cmn", "card.listenchoose.blurb") }),
    );

    speakSpy.mockClear();
    rerender(<ListenChooseGame onHome={onHome} lang="yue" />);
    expect(speakSpy).toHaveBeenCalledWith(
      expect.objectContaining({ text: t("yue", "card.listenchoose.blurb") }),
    );
  });

  it("scales the speaker button down while actively speaking", () => {
    let capturedCb: (() => void) | null = null;
    const sayThenSpy = vi
      .spyOn(sound, "sayThen")
      .mockImplementation((_text, cb) => {
        if (cb) capturedCb = cb;
      });
    const onHome = vi.fn();
    render(<ListenChooseGame onHome={onHome} />);

    fireEvent.click(screen.getByTestId("play-button"));

    const captured = capturedPressableMap["speaker-button"];
    const latestCaptured = captured[captured.length - 1];
    const styleFunction = latestCaptured.style as (state: {
      pressed: boolean;
    }) => any;
    const evaluatedStyle = styleFunction({ pressed: false });
    const flattenedStyle = StyleSheet.flatten(evaluatedStyle);

    expect(flattenedStyle.transform).toEqual([{ scale: 0.94 }]);

    expect(capturedCb).not.toBeNull();
    act(() => {
      capturedCb!();
    });

    const capturedAfter = capturedPressableMap["speaker-button"];
    const latestCapturedAfter = capturedAfter[capturedAfter.length - 1];
    const styleFunctionAfter = latestCapturedAfter.style as (state: {
      pressed: boolean;
    }) => any;
    const evaluatedStyleAfter = styleFunctionAfter({ pressed: false });
    const flattenedStyleAfter = StyleSheet.flatten(evaluatedStyleAfter);

    expect(flattenedStyleAfter.transform).toBeUndefined();
    sayThenSpy.mockRestore();
  });

  it("disables speaker replay button during celebration transition to prevent stale audio overlap", () => {
    render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    const { targetBtn } = getRoundChoices();
    vi.mocked(sound.sayThen).mockClear();

    // Tap correct choice to trigger celebration
    fireEvent.click(targetBtn);
    expect(screen.getByTestId("celebration")).toBeTruthy();

    const speakerCaptures = capturedPressableMap["speaker-button"];
    const celebrationSpeakerProps = speakerCaptures[speakerCaptures.length - 1];
    expect(celebrationSpeakerProps?.disabled).toBe(true);

    // Tap speaker button during celebration delay
    const speakerBtn = screen.getByTestId("speaker-button");
    fireEvent.click(speakerBtn);

    // Should not trigger replay of the previous round's word
    expect(sound.sayThen).not.toHaveBeenCalled();

    // Advance past celebration animation (800ms)
    act(() => {
      vi.advanceTimersByTime(800);
    });

    // New round started and spoke new target word once
    expect(sound.sayThen).toHaveBeenCalledTimes(1);

    const postTransitionCaptures = capturedPressableMap["speaker-button"];
    const activeSpeakerProps =
      postTransitionCaptures[postTransitionCaptures.length - 1];
    expect(activeSpeakerProps?.disabled).toBeFalsy();
  });

  it("disables speaker replay button when game is won", () => {
    render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    for (let i = 0; i < 12; i++) {
      const { targetBtn } = getRoundChoices();
      fireEvent.click(targetBtn);
      act(() => {
        vi.advanceTimersByTime(800);
      });
    }

    expect(screen.getByTestId("win-overlay")).toBeDefined();
    const speakerCaptures = capturedPressableMap["speaker-button"];
    const winSpeakerProps = speakerCaptures[speakerCaptures.length - 1];
    expect(winSpeakerProps?.disabled).toBe(true);

    vi.mocked(sound.sayThen).mockClear();
    fireEvent.click(screen.getByTestId("speaker-button"));
    expect(sound.sayThen).not.toHaveBeenCalled();
  });

  it("sets pointerEvents none as a prop on celebration overlay so touches pass through on native", () => {
    render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    const { targetBtn } = getRoundChoices();
    fireEvent.click(targetBtn);

    expect(screen.getByTestId("celebration")).toBeTruthy();
    const celebrationCaptures = capturedViewMap["celebration"];
    expect(celebrationCaptures).toBeDefined();
    expect(celebrationCaptures?.[0]?.pointerEvents).toBe("none");
    expect(celebrationCaptures?.[0]?.style).toEqual(StyleSheet.absoluteFill);
  });

  it("disables choice cards when game is won and ignores further picks on victory screen", () => {
    render(<ListenChooseGame onHome={vi.fn()} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    for (let i = 0; i < 12; i++) {
      const { targetBtn } = getRoundChoices();
      fireEvent.click(targetBtn);
      act(() => {
        vi.advanceTimersByTime(800);
      });
    }

    expect(screen.getByTestId("win-overlay")).toBeDefined();
    expect(screen.getByTestId("listenchoose-streak").textContent).toContain(
      "12 / 12",
    );

    const { targetBtn, distractorBtn, targetWord, distractorWord } =
      getRoundChoices();

    const targetCaptures = capturedPressableMap[`choice-${targetWord.icon}`];
    const distractorCaptures =
      capturedPressableMap[`choice-${distractorWord.icon}`];
    expect(targetCaptures[targetCaptures.length - 1]?.disabled).toBe(true);
    expect(distractorCaptures[distractorCaptures.length - 1]?.disabled).toBe(
      true,
    );

    vi.mocked(sfx.wrong).mockClear();
    vi.mocked(sfx.good).mockClear();
    vi.mocked(sound.sayThen).mockClear();

    // Tapping distractor card on victory screen should be ignored
    fireEvent.click(distractorBtn);
    expect(sfx.wrong).not.toHaveBeenCalled();
    expect(sound.sayThen).not.toHaveBeenCalled();

    // Tapping target card on victory screen should be ignored
    fireEvent.click(targetBtn);
    expect(sfx.good).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(800);
    });
    expect(screen.getByTestId("listenchoose-streak").textContent).toContain(
      "12 / 12",
    );

    // Arm WinOverlay buttons (600ms)
    act(() => {
      vi.advanceTimersByTime(600);
    });

    // Play again should re-enable choice cards
    fireEvent.click(screen.getByTestId("play-again"));
    const newRoundChoices = getRoundChoices();
    const newTargetCaptures =
      capturedPressableMap[`choice-${newRoundChoices.targetWord.icon}`];
    expect(
      newTargetCaptures[newTargetCaptures.length - 1]?.disabled,
    ).toBeFalsy();
  });

  it("preserves start screen when language switches before starting", () => {
    const onHome = vi.fn();
    const { rerender } = render(<ListenChooseGame onHome={onHome} lang="en" />);

    expect(screen.getByTestId("play-button")).toBeTruthy();
    expect(screen.queryByTestId("speaker-button")).toBeNull();

    rerender(<ListenChooseGame onHome={onHome} lang="ja" />);

    // Remains on start screen with localized Play button
    expect(screen.getByTestId("play-button")).toBeTruthy();
    expect(screen.getByText("あそぶ")).toBeTruthy();
    expect(screen.queryByTestId("speaker-button")).toBeNull();

    // Clicking Play starts round 1 in Japanese
    vi.mocked(sound.sayThen).mockClear();
    fireEvent.click(screen.getByTestId("play-button"));

    expect(screen.getByTestId("speaker-button")).toBeTruthy();
    expect(sound.sayThen).toHaveBeenCalledTimes(1);
    const spokenWord = vi.mocked(sound.sayThen).mock.lastCall?.[0]?.[0];
    expect(spokenWord).not.toMatch(/^[a-z]+$/i);
  });

  it("preserves win overlay and streak when language switches after winning", () => {
    const onHome = vi.fn();
    const { rerender } = render(<ListenChooseGame onHome={onHome} lang="en" />);
    fireEvent.click(screen.getByTestId("play-button"));

    // Advance 12 rounds to trigger win
    for (let round = 1; round <= 12; round++) {
      const { targetBtn } = getRoundChoices();
      fireEvent.click(targetBtn);
      act(() => {
        vi.advanceTimersByTime(800);
      });
    }

    expect(screen.getByText(t("en", "win.soundsWords"))).toBeTruthy();
    expect(screen.getByTestId("listenchoose-streak").textContent).toContain(
      "⭐ 12 / 12",
    );

    vi.mocked(sound.sayThen).mockClear();

    // Switch language to Japanese while on win overlay
    rerender(<ListenChooseGame onHome={onHome} lang="ja" />);

    // Win overlay stays visible, streak remains 12, no round word spoken
    expect(screen.getByText(t("ja", "win.soundsWords"))).toBeTruthy();
    expect(screen.getByTestId("listenchoose-streak").textContent).toContain(
      "⭐ 12 / 12",
    );
    expect(sound.sayThen).not.toHaveBeenCalled();
  });
});
