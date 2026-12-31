// @vitest-environment happy-dom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  render,
  screen,
  fireEvent,
  act,
  cleanup,
} from "@testing-library/react";
import * as sound from "../../../sound";
import { t, UIKey } from "../../../i18n";
import { ConceptMatchGame } from "../ConceptMatchGame";
import { LangContext } from "../../../components/GameShell";
import * as logic from "../logic";

// Exercise the speech synthesis fallback even for lines with recorded audio.
vi.mock("../../../voiceLookup", () => ({ voiceClip: () => undefined }));

vi.mock("../../../sound", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../../sound")>();
  return {
    ...actual,
    say: vi.fn(),
    stopNarration: vi.fn(),
    sfx: {
      ...actual.sfx,
      good: vi.fn(),
      wrong: vi.fn(),
      win: vi.fn(),
      tap: vi.fn(),
    },
  };
});

vi.mock("../../../assets/images", () => {
  const spotitProxy = new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === "nonexistent-icon" || prop === "sun") return undefined;
        return { uri: "stub.png" };
      },
    },
  );
  const shapesProxy = new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === "nonexistent-icon" || prop === "sun") return undefined;
        return { uri: "stub.png" };
      },
    },
  );
  const rhymeProxy = new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === "nonexistent-icon") return undefined;
        return { uri: "rhyme-stub.png" };
      },
    },
  );
  return {
    GALLERY: spotitProxy,
    SPOTIT_ICONS: spotitProxy,
    SHAPE_ICONS: shapesProxy,
    RHYME_SPRITES: rhymeProxy,
  };
});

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
  window.dispatchEvent(new Event("resize"));
}

describe("ConceptMatchGame", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setViewport(800, 600);
    vi.clearAllMocks();
  });

  afterEach(() => {
    act(() => {
      vi.runOnlyPendingTimers();
    });
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("renders a board of face-down cards and simulates a full round", async () => {
    const fixedBoard: logic.ConceptMatchCard[] = [
      {
        key: "A-upper",
        conceptId: "A",
        display: { type: "text", text: "A" },
        speech: "A",
      },
      {
        key: "B-upper",
        conceptId: "B",
        display: { type: "text", text: "B" },
        speech: "B",
      },
      {
        key: "A-lower",
        conceptId: "A",
        display: { type: "text", text: "a" },
        speech: "A",
      },
      {
        key: "B-lower",
        conceptId: "B",
        display: { type: "text", text: "b" },
        speech: "B",
      },
    ];
    vi.spyOn(logic, "buildBoard").mockReturnValue(fixedBoard);

    const onHome = vi.fn();
    render(<ConceptMatchGame deck="letters" pairs={2} onHome={onHome} />);

    // 4 cards rendered, all face down initially
    const cards = screen
      .getAllByRole("button")
      .filter((el) =>
        el.getAttribute("data-testid")?.startsWith("concept-card-"),
      );
    expect(cards).toHaveLength(4);

    for (const card of cards) {
      expect(card.getAttribute("aria-label")).toBe("face-down card");
    }
    expect(screen.getByTestId("concept-score").textContent).toContain("0/2");
    expect(screen.getByTestId("concept-moves").textContent).toContain("0");

    // Tap first card (A-upper)
    const cardAUpper = screen.getByTestId("concept-card-A-upper");
    await act(async () => {
      fireEvent.click(cardAUpper);
    });
    expect(sound.say).toHaveBeenCalledWith("A");
    expect(cardAUpper.getAttribute("aria-label")).toBe("A");

    // Tap mismatched card (B-upper)
    const cardBUpper = screen.getByTestId("concept-card-B-upper");
    await act(async () => {
      fireEvent.click(cardBUpper);
    });
    expect(sound.say).toHaveBeenCalledWith("B");
    expect(screen.getByTestId("concept-moves").textContent).toContain("1");

    // Cards should flip back face-down after 750ms mismatch timeout
    act(() => {
      vi.advanceTimersByTime(750);
    });
    expect(cardAUpper.getAttribute("aria-label")).toBe("face-down card");
    expect(cardBUpper.getAttribute("aria-label")).toBe("face-down card");

    // Match first pair: A-upper and A-lower
    await act(async () => {
      fireEvent.click(screen.getByTestId("concept-card-A-upper"));
    });
    const cardALower = screen.getByTestId("concept-card-A-lower");
    await act(async () => {
      fireEvent.click(cardALower);
    });

    expect(sound.sfx.good).toHaveBeenCalled();
    expect(screen.getByTestId("concept-score").textContent).toContain("1/2");
    expect(cardAUpper.getAttribute("aria-label")).toBe("A");
    expect(cardALower.getAttribute("aria-label")).toBe("A");

    // Match second pair: B-upper and B-lower to win
    await act(async () => {
      fireEvent.click(screen.getByTestId("concept-card-B-upper"));
    });
    const cardBLower = screen.getByTestId("concept-card-B-lower");
    await act(async () => {
      fireEvent.click(cardBLower);
    });

    expect(sound.sfx.good).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId("concept-score").textContent).toContain("2/2");
    expect(sound.say).toHaveBeenCalledWith(t("en", "win.memory"));

    // Advance 700ms for WinOverlay entrance animation
    act(() => {
      vi.advanceTimersByTime(700);
    });

    // WinOverlay appears
    expect(screen.getByTestId("win-overlay")).toBeDefined();
    const playAgainBtn = screen.getByTestId("play-again");
    expect(playAgainBtn).toBeDefined();

    // Click Play Again (resetGame)
    await act(async () => {
      fireEvent.click(playAgainBtn);
    });

    // Cards should be reset to fresh face-down instances
    const resetCards = screen
      .getAllByRole("button")
      .filter((el) =>
        el.getAttribute("data-testid")?.startsWith("concept-card-"),
      );
    expect(resetCards).toHaveLength(4);
    for (const card of resetCards) {
      expect(card.getAttribute("aria-label")).toBe("face-down card");
    }
  });

  it("renders card faces for all supported display types: text, icon, color, audio, and dots", async () => {
    const multiTypeBoard: logic.ConceptMatchCard[] = [
      {
        key: "c-text",
        conceptId: "text-id",
        display: { type: "text", text: "Elephant" },
        speech: "elephant",
      },
      {
        key: "c-icon",
        conceptId: "text-id",
        display: { type: "icon", icon: "dog" },
        speech: "dog",
      },
      {
        key: "c-color",
        conceptId: "color-id",
        display: { type: "color", color: "#E53935" },
        speech: "red",
      },
      {
        key: "c-audio",
        conceptId: "color-id",
        display: { type: "audio" },
        speech: "woof",
      },
      {
        key: "c-dots",
        conceptId: "dots-id",
        display: { type: "dots", count: 3 },
        speech: "three",
      },
      {
        key: "c-dots-match",
        conceptId: "dots-id",
        display: { type: "text", text: "3" },
        speech: "three",
      },
    ];
    vi.spyOn(logic, "buildBoard").mockReturnValue(multiTypeBoard);

    render(<ConceptMatchGame deck="picture-word" pairs={3} />);

    // Verify all card faces exist in the DOM
    expect(screen.getByTestId("card-text-c-text")).toBeDefined();
    expect(screen.getByTestId("card-text-c-text").textContent).toBe("Elephant");

    expect(screen.getByTestId("card-icon-c-icon")).toBeDefined();

    const colorCard = screen.getByTestId("card-color-c-color");
    expect(colorCard).toBeDefined();

    const audioCard = screen.getByTestId("card-audio-c-audio");
    expect(audioCard).toBeDefined();

    const dotsCard = screen.getByTestId("card-dots-c-dots");
    expect(dotsCard).toBeDefined();
    expect(screen.getByTestId("card-dot-c-dots-0")).toBeDefined();
    expect(screen.getByTestId("card-dot-c-dots-1")).toBeDefined();
    expect(screen.getByTestId("card-dot-c-dots-2")).toBeDefined();
  });

  it("renders audio card face with speech fallback only when captions are ON to satisfy R3", () => {
    const audioBoard: logic.ConceptMatchCard[] = [
      {
        key: "apple-audio",
        conceptId: "apple",
        display: { type: "audio" },
        speech: "apple",
      },
      {
        key: "icon-apple",
        conceptId: "apple",
        display: { type: "icon", icon: "apple" },
        speech: "apple",
      },
    ];
    vi.spyOn(logic, "buildBoard").mockReturnValue(audioBoard);

    render(<ConceptMatchGame deck="picture-spoken" pairs={1} />);

    expect(screen.getByTestId("card-audio-apple-audio")).toBeDefined();
    // Should be blank by default to not ruin the audio memory challenge
    expect(screen.queryByTestId("card-audio-text-apple-audio")).toBeNull();

    expect(screen.queryByTestId("concept-replay")).toBeNull();
    fireEvent.click(screen.getByTestId("concept-card-apple-audio"));
    vi.mocked(sound.say).mockClear();
    fireEvent.click(screen.getByTestId("concept-replay"));
    expect(sound.say).toHaveBeenCalledWith("apple");
    expect(screen.getByTestId("concept-moves").textContent).toContain("0");

    // Toggle captions on to satisfy R3
    fireEvent.click(screen.getByTestId("captions-toggle"));

    expect(
      screen.getByTestId("card-audio-text-apple-audio").textContent,
    ).toBe("apple");
  });

  it("does not render captions toggle for decks without captionable audio cards", () => {
    const { rerender } = render(
      <ConceptMatchGame deck="shapes-objects" pairs={2} />,
    );
    expect(screen.queryByTestId("captions-toggle")).toBeNull();

    rerender(<ConceptMatchGame deck="letters" pairs={2} />);
    expect(screen.queryByTestId("captions-toggle")).toBeNull();

    rerender(<ConceptMatchGame deck="color-word" pairs={2} />);
    expect(screen.queryByTestId("captions-toggle")).toBeNull();
  });

  it("throws an error if icon asset is missing from asset maps", () => {
    const invalidBoard: logic.ConceptMatchCard[] = [
      {
        key: "missing-icon-card",
        conceptId: "missing-concept",
        display: { type: "icon", icon: "nonexistent-icon" },
        speech: "missing",
      },
    ];
    vi.spyOn(logic, "buildBoard").mockReturnValue(invalidBoard);

    expect(() =>
      render(<ConceptMatchGame deck="picture-word" pairs={1} />),
    ).toThrow("Missing icon asset for concept: nonexistent-icon");
  });

  it("localizes face-down cards and speech in non-English mode", async () => {
    const jpBoard: logic.ConceptMatchCard[] = [
      {
        key: "neko-icon",
        conceptId: "cat",
        display: { type: "icon", icon: "cat" },
        speech: "ねこ",
      },
      {
        key: "neko-word",
        conceptId: "cat",
        display: { type: "text", text: "ねこ" },
        speech: "ねこ",
      },
    ];
    vi.spyOn(logic, "buildBoard").mockReturnValue(jpBoard);

    render(<ConceptMatchGame deck="picture-word" lang="ja" pairs={1} />);

    const card = screen.getByTestId("concept-card-neko-icon");
    expect(card.getAttribute("aria-label")).toBe(
      t("ja", "memory.cardFaceDown"),
    );

    await act(async () => {
      fireEvent.click(card);
    });
    expect(sound.say).toHaveBeenCalledWith("ねこ");
    expect(card.getAttribute("aria-label")).toBe("ねこ");
  });

  it("speaks opening blurb instruction before the child acts to satisfy R6", () => {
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

    render(<ConceptMatchGame deck="letters" lang="ja" pairs={1} />);

    expect(speakSpy).toHaveBeenCalledWith(
      expect.objectContaining({ text: t("ja", "card.cm-letters.blurb") }),
    );
  });

  it("ignores clicks on already face-up, matched, or locked cards", async () => {
    const board: logic.ConceptMatchCard[] = [
      {
        key: "A-1",
        conceptId: "A",
        display: { type: "text", text: "A" },
        speech: "A",
      },
      {
        key: "B-1",
        conceptId: "B",
        display: { type: "text", text: "B" },
        speech: "B",
      },
      {
        key: "C-1",
        conceptId: "C",
        display: { type: "text", text: "C" },
        speech: "C",
      },
      {
        key: "A-2",
        conceptId: "A",
        display: { type: "text", text: "a" },
        speech: "A",
      },
    ];
    vi.spyOn(logic, "buildBoard").mockReturnValue(board);

    render(<ConceptMatchGame deck="letters" pairs={2} />);
    vi.mocked(sound.say).mockClear();

    const cardA1 = screen.getByTestId("concept-card-A-1");
    await act(async () => {
      fireEvent.click(cardA1);
    });
    expect(sound.say).toHaveBeenCalledTimes(1);
    expect(sound.say).toHaveBeenCalledWith("A");

    // Clicking already face-up card should not say again
    await act(async () => {
      fireEvent.click(cardA1);
    });
    expect(sound.say).toHaveBeenCalledTimes(1);

    // Click B-1 to mismatch
    const cardB1 = screen.getByTestId("concept-card-B-1");
    await act(async () => {
      fireEvent.click(cardB1);
    });
    expect(sound.say).toHaveBeenCalledTimes(2);

    // Board is locked during mismatch timeout; clicking C-1 should do nothing
    const cardC1 = screen.getByTestId("concept-card-C-1");
    await act(async () => {
      fireEvent.click(cardC1);
    });
    expect(sound.say).toHaveBeenCalledTimes(2);
    expect(cardC1.getAttribute("aria-label")).toBe("face-down card");

    // Advance timer past mismatch
    act(() => {
      vi.advanceTimersByTime(750);
    });

    // Now clicking works again
    await act(async () => {
      fireEvent.click(cardC1);
    });
    expect(sound.say).toHaveBeenCalledTimes(3);
    expect(sound.say).toHaveBeenCalledWith("C");
  });

  it("calls onHome when back button or win-home button is pressed", async () => {
    const onHome = vi.fn();
    const board: logic.ConceptMatchCard[] = [
      {
        key: "A-1",
        conceptId: "A",
        display: { type: "text", text: "A" },
        speech: "A",
      },
      {
        key: "A-2",
        conceptId: "A",
        display: { type: "text", text: "a" },
        speech: "A",
      },
    ];
    vi.spyOn(logic, "buildBoard").mockReturnValue(board);

    render(<ConceptMatchGame deck="letters" pairs={1} onHome={onHome} />);

    // Click back button in GameShell
    const backBtn = screen.getByTestId("back-button");
    fireEvent.click(backBtn);
    expect(onHome).toHaveBeenCalledTimes(1);

    // Complete the pair
    await act(async () => {
      fireEvent.click(screen.getByTestId("concept-card-A-1"));
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("concept-card-A-2"));
    });

    act(() => {
      vi.advanceTimersByTime(700);
    });

    const winHomeBtn = screen.getByTestId("win-home");
    await act(async () => {
      fireEvent.click(winHomeBtn);
    });
    expect(onHome).toHaveBeenCalledTimes(2);
  });

  it("updates board when deck prop changes", () => {
    const spy = vi.spyOn(logic, "buildBoard");

    const { rerender } = render(<ConceptMatchGame deck="letters" pairs={2} />);
    expect(spy).toHaveBeenCalledWith(
      expect.anything(),
      "letters",
      "en",
      2,
      undefined,
      true,
    );

    rerender(<ConceptMatchGame deck="color-word" pairs={2} />);
    expect(spy).toHaveBeenCalledWith(
      expect.anything(),
      "color-word",
      "en",
      2,
      undefined,
      true,
    );
  });

  it("preserves active round progress and updates card text/speech when lang changes mid-game (G5)", async () => {
    const board: logic.ConceptMatchCard[] = [
      {
        key: "red-color",
        conceptId: "red",
        display: { type: "color", color: "#E53935" },
        speech: "red",
      },
      {
        key: "red-word",
        conceptId: "red",
        display: { type: "text", text: "red" },
        speech: "red",
      },
      {
        key: "blue-color",
        conceptId: "blue",
        display: { type: "color", color: "#1E88E5" },
        speech: "blue",
      },
      {
        key: "blue-word",
        conceptId: "blue",
        display: { type: "text", text: "blue" },
        speech: "blue",
      },
    ];
    const spy = vi.spyOn(logic, "buildBoard").mockReturnValue(board);

    const { rerender } = render(
      <ConceptMatchGame deck="color-word" pairs={2} lang="en" />,
    );
    expect(spy).toHaveBeenCalledTimes(1);

    // Match first pair
    await act(async () => {
      fireEvent.click(screen.getByTestId("concept-card-red-color"));
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("concept-card-red-word"));
    });
    expect(screen.getByTestId("concept-score").textContent).toContain("1/2");

    // Clear sound.say mock before lang switch
    vi.mocked(sound.say).mockClear();

    // Language switch mid-game
    rerender(<ConceptMatchGame deck="color-word" pairs={2} lang="ja" />);

    // Board must NOT rebuild, progress must be preserved
    expect(spy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("concept-score").textContent).toContain("1/2");

    // Cards should now display and speak Japanese
    expect(screen.getByTestId("card-text-red-word").textContent).toBe("あか");
    expect(screen.getByTestId("card-text-blue-word").textContent).toBe("あお");
    expect(
      screen.getByTestId("concept-card-red-word").getAttribute("aria-label"),
    ).toBe("あか");

    // Tapping the unmatched blue card speaks Japanese
    await act(async () => {
      fireEvent.click(screen.getByTestId("concept-card-blue-word"));
    });
    expect(sound.say).toHaveBeenCalledWith("あお");
  });

  it("replays win narration and does not speak starting blurb when language switches on win screen (G5)", async () => {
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

    const board: logic.ConceptMatchCard[] = [
      {
        key: "A-1",
        conceptId: "A",
        display: { type: "text", text: "A" },
        speech: "A",
      },
      {
        key: "A-2",
        conceptId: "A",
        display: { type: "text", text: "a" },
        speech: "A",
      },
    ];
    vi.spyOn(logic, "buildBoard").mockReturnValue(board);

    const { rerender } = render(
      <ConceptMatchGame deck="letters" pairs={1} lang="en" />,
    );

    // Initial render speaks the opening blurb
    expect(speakSpy).toHaveBeenCalledWith(
      expect.objectContaining({ text: t("en", "card.cm-letters.blurb") }),
    );
    speakSpy.mockClear();

    // Complete the pair to win
    await act(async () => {
      fireEvent.click(screen.getByTestId("concept-card-A-1"));
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("concept-card-A-2"));
    });

    expect(sound.say).toHaveBeenCalledWith(t("en", "win.memory"));
    vi.mocked(sound.say).mockClear();

    // Switch language while win screen is active
    rerender(<ConceptMatchGame deck="letters" pairs={1} lang="ja" />);

    // Starting blurb must NOT be spoken on win screen
    expect(speakSpy).not.toHaveBeenCalledWith(
      expect.objectContaining({ text: t("ja", "card.cm-letters.blurb") }),
    );
    // Win message must replay in the new language
    expect(sound.say).toHaveBeenCalledWith(t("ja", "win.memory"));
  });

  it("renders a mixed deck game board and allows flipping cards", async () => {
    const mixedBoard: logic.ConceptMatchCard[] = [
      {
        key: "A-upper",
        conceptId: "A",
        display: { type: "text", text: "A" },
        speech: "A",
      },
      {
        key: "A-lower",
        conceptId: "A",
        display: { type: "text", text: "a" },
        speech: "A",
      },
      {
        key: "red-color",
        conceptId: "red",
        display: { type: "color", color: "#E53935" },
        speech: "red",
      },
      {
        key: "red-word",
        conceptId: "red",
        display: { type: "text", text: "red" },
        speech: "red",
      },
    ];
    vi.spyOn(logic, "buildBoard").mockReturnValue(mixedBoard);

    render(<ConceptMatchGame deck="mixed" pairs={2} lang="en" />);

    expect(screen.getByTestId("concept-board")).toBeDefined();
    expect(screen.getByTestId("concept-card-A-upper")).toBeDefined();
    expect(screen.getByTestId("concept-card-red-color")).toBeDefined();

    await act(async () => {
      fireEvent.click(screen.getByTestId("concept-card-red-color"));
    });
    expect(sound.say).toHaveBeenCalledWith("red");
    expect(screen.getByTestId("card-color-red-color")).toBeDefined();
  });

  it("adjusts pair count based on difficulty prop (2 for easy, 6 for medium, 8 for hard)", () => {
    const buildBoardSpy = vi.spyOn(logic, "buildBoard");
    const { rerender } = render(
      <ConceptMatchGame deck="letters" difficulty="easy" lang="en" />,
    );
    expect(buildBoardSpy).toHaveBeenCalledWith(
      expect.anything(),
      "letters",
      "en",
      2,
      undefined,
      false,
    );

    rerender(<ConceptMatchGame deck="letters" difficulty="medium" lang="en" />);
    expect(buildBoardSpy).toHaveBeenCalledWith(
      expect.anything(),
      "letters",
      "en",
      6,
      undefined,
      true,
    );

    rerender(<ConceptMatchGame deck="letters" difficulty="hard" lang="en" />);
    expect(buildBoardSpy).toHaveBeenCalledWith(
      expect.anything(),
      "letters",
      "en",
      8,
      undefined,
      true,
    );
  });

  it("caps card and pair counts for shapes-objects (2 for easy, 3 for medium, 4 for hard)", () => {
    const { rerender } = render(
      <ConceptMatchGame deck="shapes-objects" difficulty="easy" lang="en" />,
    );
    let cards = screen
      .getAllByRole("button")
      .filter((el) =>
        el.getAttribute("data-testid")?.startsWith("concept-card-"),
      );
    expect(cards).toHaveLength(4);
    expect(screen.getByTestId("concept-score").textContent).toContain("0/2");
    expect(screen.getByText("Find all 2 pairs")).toBeDefined();

    rerender(
      <ConceptMatchGame deck="shapes-objects" difficulty="medium" lang="en" />,
    );
    cards = screen
      .getAllByRole("button")
      .filter((el) =>
        el.getAttribute("data-testid")?.startsWith("concept-card-"),
      );
    expect(cards).toHaveLength(6);
    expect(screen.getByTestId("concept-score").textContent).toContain("0/3");
    expect(screen.getByText("Find all 3 pairs")).toBeDefined();

    rerender(
      <ConceptMatchGame deck="shapes-objects" difficulty="hard" lang="en" />,
    );
    cards = screen
      .getAllByRole("button")
      .filter((el) =>
        el.getAttribute("data-testid")?.startsWith("concept-card-"),
      );
    expect(cards).toHaveLength(8);
    expect(screen.getByTestId("concept-score").textContent).toContain("0/4");
    expect(screen.getByText("Find all 4 pairs")).toBeDefined();
  });

  it("caps card and pair counts for animals-sounds (2 for easy, 6 for medium, 8 for hard)", () => {
    const { rerender } = render(
      <ConceptMatchGame deck="animals-sounds" difficulty="easy" lang="en" />,
    );
    let cards = screen
      .getAllByRole("button")
      .filter((el) =>
        el.getAttribute("data-testid")?.startsWith("concept-card-"),
      );
    expect(cards).toHaveLength(4);
    expect(screen.getByTestId("concept-score").textContent).toContain("0/2");
    expect(screen.getByText("Find all 2 pairs")).toBeDefined();

    rerender(
      <ConceptMatchGame deck="animals-sounds" difficulty="medium" lang="en" />,
    );
    cards = screen
      .getAllByRole("button")
      .filter((el) =>
        el.getAttribute("data-testid")?.startsWith("concept-card-"),
      );
    expect(cards).toHaveLength(12);
    expect(screen.getByTestId("concept-score").textContent).toContain("0/6");
    expect(screen.getByText("Find all 6 pairs")).toBeDefined();

    rerender(
      <ConceptMatchGame deck="animals-sounds" difficulty="hard" lang="en" />,
    );
    cards = screen
      .getAllByRole("button")
      .filter((el) =>
        el.getAttribute("data-testid")?.startsWith("concept-card-"),
      );
    expect(cards).toHaveLength(16);
    expect(screen.getByTestId("concept-score").textContent).toContain("0/8");
    expect(screen.getByText("Find all 8 pairs")).toBeDefined();
  });

  it("renders a 4x4 grid (16 cards, 8 pairs) for mixed deck on hard difficulty", () => {
    render(<ConceptMatchGame deck="mixed" difficulty="hard" lang="en" />);
    const cards = screen
      .getAllByRole("button")
      .filter((el) =>
        el.getAttribute("data-testid")?.startsWith("concept-card-"),
      );
    expect(cards).toHaveLength(16);
    expect(screen.getByTestId("concept-score").textContent).toContain("0/8");
    expect(screen.getByText("Find all 8 pairs")).toBeDefined();
  });

  it("renders deck-specific shell title and speaks deck-specific instruction for each concept deck", () => {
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

    const decks: logic.ConceptMatchDeck[] = [
      "letters",
      "picture-word",
      "picture-spoken",
      "color-word",
      "numerals-han",
      "numerals-dots",
      "shapes-objects",
      "animals-sounds",
      "mixed",
    ];

    for (const deck of decks) {
      speakSpy.mockClear();
      const cardKey = logic.DECK_TO_CARD_KEY[deck];
      const expectedTitle = t("en", `card.${cardKey}.title` as UIKey);
      const expectedBlurb = t("en", `card.${cardKey}.blurb` as UIKey);

      const { unmount } = render(
        <ConceptMatchGame deck={deck} pairs={2} lang="en" />,
      );

      expect(screen.getByText(expectedTitle)).toBeDefined();
      expect(speakSpy).toHaveBeenCalledWith(
        expect.objectContaining({ text: expectedBlurb }),
      );
      unmount();
    }
  });

  it("updates shell title and spoken blurb when deck prop changes dynamically", () => {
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

    const { rerender } = render(
      <ConceptMatchGame deck="animals-sounds" pairs={2} lang="en" />,
    );

    expect(screen.getByText(t("en", "card.cm-animals.title"))).toBeDefined();
    expect(speakSpy).toHaveBeenCalledWith(
      expect.objectContaining({ text: t("en", "card.cm-animals.blurb") }),
    );

    speakSpy.mockClear();
    rerender(<ConceptMatchGame deck="shapes-objects" pairs={2} lang="en" />);

    expect(screen.getByText(t("en", "card.cm-shapes.title"))).toBeDefined();
    expect(speakSpy).toHaveBeenCalledWith(
      expect.objectContaining({ text: t("en", "card.cm-shapes.blurb") }),
    );
  });

  it("falls back to generic memory title and blurb when deck is unmapped", () => {
    vi.spyOn(logic, "buildBoard").mockReturnValue([]);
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

    render(
      <ConceptMatchGame
        deck={"unsupported-deck" as unknown as logic.ConceptMatchDeck}
        pairs={2}
        lang="en"
      />,
    );

    expect(screen.getByText(t("en", "card.memory.title"))).toBeDefined();
    expect(speakSpy).toHaveBeenCalledWith(
      expect.objectContaining({ text: t("en", "card.memory.blurb") }),
    );
  });

  it("passes groupSimilar false when resetting on easy difficulty", async () => {
    const board: logic.ConceptMatchCard[] = [
      {
        key: "A-upper",
        conceptId: "A",
        display: { type: "text", text: "A" },
        speech: "A",
      },
      {
        key: "A-lower",
        conceptId: "A",
        display: { type: "text", text: "a" },
        speech: "A",
      },
    ];
    const buildBoardSpy = vi.spyOn(logic, "buildBoard").mockReturnValue(board);
    render(<ConceptMatchGame deck="letters" difficulty="easy" pairs={1} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("concept-card-A-upper"));
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("concept-card-A-lower"));
    });

    act(() => {
      vi.advanceTimersByTime(700);
    });

    const playAgainBtn = screen.getByTestId("play-again");
    await act(async () => {
      fireEvent.click(playAgainBtn);
    });

    expect(buildBoardSpy).toHaveBeenLastCalledWith(
      expect.anything(),
      "letters",
      "en",
      1,
      undefined,
      false,
    );
  });

  it("resolves icon source from RHYME_SPRITES when not present in SPOTIT_ICONS or SHAPE_ICONS", () => {
    const rhymeBoard: logic.ConceptMatchCard[] = [
      {
        key: "sun-icon",
        conceptId: "sun",
        display: { type: "icon", icon: "sun" },
        speech: "sun",
      },
      {
        key: "sun-word",
        conceptId: "sun",
        display: { type: "text", text: "sun" },
        speech: "sun",
      },
    ];
    vi.spyOn(logic, "buildBoard").mockReturnValue(rhymeBoard);

    render(<ConceptMatchGame deck="picture-word" pairs={1} />);

    const img = screen.getByTestId("card-icon-sun-icon");
    expect(img).toBeDefined();
    expect(img.innerHTML).toContain("rhyme-stub.png");
  });

  it("rebuilds the board and resets progress on mid-game language switch if concepts are unsupported", async () => {
    // Force the board to have an English-only rhyme word
    const mockBoard: logic.ConceptMatchCard[] = [
      {
        key: "dog-word",
        conceptId: "dog",
        display: { type: "text", text: "dog" },
        speech: "dog",
      },
      {
        key: "dog-icon",
        conceptId: "dog",
        display: { type: "icon", icon: "dog" },
        speech: "dog",
      },
    ];
    vi.spyOn(logic, "buildBoard").mockReturnValueOnce(mockBoard);
    // updateBoardLang returns null when a translation is missing
    vi.spyOn(logic, "updateBoardLang").mockReturnValueOnce(null);

    const { rerender } = render(
      <ConceptMatchGame
        deck="picture-word"
        lang="en"
        difficulty="easy"
        pairs={1}
      />,
    );

    // Switch language to 'ja' where 'sun' is unsupported (missing translation)
    await act(async () => {
      rerender(
        <ConceptMatchGame
          deck="picture-word"
          lang="ja"
          difficulty="easy"
          pairs={1}
        />,
      );
    });

    // Should call buildBoard again because of the unsupported concept
    expect(vi.mocked(logic.buildBoard)).toHaveBeenCalledTimes(2);
  });

  it("stops narration when lang is switched mid-round, preserving state (G5)", async () => {
    function Wrapper() {
      const [lang, setLang] = React.useState<"en" | "ja">("en");
      return (
        <LangContext.Provider value={{ lang, onCycle: () => setLang("ja") }}>
          <ConceptMatchGame onHome={() => {}} difficulty="easy" lang={lang} deck="letters" />
        </LangContext.Provider>
      );
    }
    render(<Wrapper />);

    const cards = screen.getAllByRole("button").filter((el) =>
      el.getAttribute("data-testid")?.startsWith("concept-card-"),
    );
    const firstCard = cards[0];

    await act(async () => {
      fireEvent.click(firstCard);
    });

    expect(sound.say).toHaveBeenCalled();
    vi.mocked(sound.stopNarration).mockClear();
    const scoreBefore = screen.getByTestId("concept-score").textContent;
    expect(firstCard.getAttribute("aria-label")).not.toBe("face-down card");

    const switchBtn = screen.getByTestId("lang-cycle");
    await act(async () => {
      fireEvent.click(switchBtn);
    });

    expect(sound.stopNarration).toHaveBeenCalled();
    expect(screen.getByTestId("concept-score").textContent).toBe(scoreBefore);
    expect(firstCard.getAttribute("aria-label")).not.toBe("face-down card");
  });
});
