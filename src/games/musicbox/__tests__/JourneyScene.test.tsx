// @vitest-environment happy-dom
import React from "react";
import {
  render,
  screen,
  cleanup,
  fireEvent,
  act,
} from "@testing-library/react";
import { Animated } from "react-native";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SCENES } from "../scenes";
import { JourneyScene } from "../JourneyScene";
import { ScrollingWorld } from "../ScrollingWorld";
import { SpawnedObject, SpawnEntry } from "../SpawnedObject";
import * as music from "../../../music";
import { sfx } from "../../../sound";

vi.mock("../../assets/images", () => {
  const p = new Proxy({}, { get: () => ({ uri: "stub.png" }) });
  return {
    GALLERY: p,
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

describe("JourneyScene accessibility", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders stage as a container with accessibility label and not a button", () => {
    const { unmount } = render(<JourneyScene scene={SCENES[0]} lang="en" />);
    const stage = screen.getByLabelText("Stage");

    expect(stage).toBeDefined();
    expect(screen.queryByRole("button", { name: "Stage" })).toBeNull();
    unmount();
  });

  it("spawns an object on tap, which receives the lang prop", () => {
    const { unmount } = render(<JourneyScene scene={SCENES[0]} lang="ja" />);

    const stage = screen.getByLabelText("ステージ");
    fireEvent.pointerDown(stage, {
      pointerId: 1,
      clientX: 100,
      clientY: 100,
    });

    const note = screen.getByRole("button", { name: "おんぷ" });
    expect(note).toBeDefined();

    unmount();
  });

  it("handles multi-touch without premature scroll penalty and registers second touch while holding", () => {
    const playNoteSpy = vi.spyOn(music, "playNote");
    const springSpy = vi.spyOn(Animated, "spring");

    const { unmount } = render(<JourneyScene scene={SCENES[0]} lang="en" />);
    const stage = screen.getByLabelText("Stage");

    // Initial single-finger touch down: should get full scroll (48) with 1 note played at full velocity (1)
    fireEvent.pointerDown(stage, {
      pointerId: 1,
      clientX: 100,
      clientY: 100,
    });

    expect(springSpy).toHaveBeenCalled();
    const firstScrollConfig = springSpy.mock.calls[0][1];
    expect(firstScrollConfig.toValue).toBe(48);
    expect(playNoteSpy).toHaveBeenCalledTimes(1);
    expect(playNoteSpy).toHaveBeenLastCalledWith(expect.any(Number), 1);

    expect(screen.getAllByRole("button", { name: "Music note" })).toHaveLength(
      1,
    );

    // Second finger touches while first finger is held: fires onPointerDown with active pointers = 2
    fireEvent.pointerDown(stage, {
      pointerId: 2,
      clientX: 200,
      clientY: 100,
    });

    const scrollSpringCalls = springSpy.mock.calls.filter(
      (c) => c[1].friction === 14 && c[1].tension === 50,
    );
    // Since the second touch is instantaneous (no timer advance), it groups and doesn't scroll again
    expect(scrollSpringCalls).toHaveLength(1);
    expect(scrollSpringCalls[0][1].toValue).toBe(48);

    // Initial tap played 1 note at velocity 1; second tap adds the harmony note for the same chord
    expect(playNoteSpy).toHaveBeenCalledTimes(2);
    expect(playNoteSpy).toHaveBeenNthCalledWith(1, expect.any(Number), 1);
    expect(playNoteSpy).toHaveBeenNthCalledWith(2, expect.any(Number), 0.7);

    // No second object spawned for the grouped tap
    expect(screen.getAllByRole("button", { name: "Music note" })).toHaveLength(
      1,
    );

    unmount();
  });

  it("registers mouse click on stage in web build, playing a note and spawning an object", () => {
    const playNoteSpy = vi.spyOn(music, "playNote");
    const { unmount } = render(<JourneyScene scene={SCENES[0]} lang="en" />);
    const stage = screen.getByLabelText("Stage");

    fireEvent.pointerDown(stage, {
      pointerId: 1,
      pointerType: "mouse",
      clientX: 100,
      clientY: 100,
    });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);

    expect(playNoteSpy).toHaveBeenCalledTimes(1);
    expect(playNoteSpy).toHaveBeenCalledWith(expect.any(Number), 1);
    expect(screen.getAllByRole("button", { name: "Music note" })).toHaveLength(
      1,
    );

    unmount();
  });

  it("tapping a spawned note does not advance song index, scroll, or spawn new objects", () => {
    // SCENES[1] is 'row': notes are [60, 60, 60, 62, 64, ...]
    const rowScene = SCENES[1];
    const playNoteSpy = vi.spyOn(music, "playNote");
    const springSpy = vi.spyOn(Animated, "spring");

    const { unmount } = render(<JourneyScene scene={rowScene} lang="en" />);
    const stage = screen.getByLabelText("Stage");

    // Three stage taps: play notes 0, 1, 2 (all 60) and spawn 3 objects; next note is 62
    fireEvent.pointerDown(stage, { pointerId: 1 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);
    fireEvent.pointerDown(stage, { pointerId: 1 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);
    fireEvent.pointerDown(stage, { pointerId: 1 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);

    expect(playNoteSpy).toHaveBeenCalledTimes(3);
    expect(playNoteSpy).toHaveBeenNthCalledWith(1, 72, 1);
    expect(playNoteSpy).toHaveBeenNthCalledWith(2, 72, 1);
    expect(playNoteSpy).toHaveBeenNthCalledWith(3, 72, 1);
    expect(screen.getAllByRole("button", { name: "Music note" })).toHaveLength(
      3,
    );

    const scrollCallsBefore = springSpy.mock.calls.filter(
      (c) => c[1].friction === 14 && c[1].tension === 50,
    ).length;
    expect(scrollCallsBefore).toBe(3);

    // Tap one of the spawned notes with pointer and click
    const notes = screen.getAllByRole("button", { name: "Music note" });
    fireEvent.pointerDown(notes[0], { pointerId: 2 });
    fireEvent.click(notes[0]);

    // Spawned note tap plays the note sounded when it was spawned (72) rather than previewing next unplayed note (62)
    expect(playNoteSpy).toHaveBeenLastCalledWith(72, 0.5);

    // Spawn count should still be 3 (no new objects spawned)
    expect(screen.getAllByRole("button", { name: "Music note" })).toHaveLength(
      3,
    );

    // Scroll spring calls count should stay the same (no scroll occurred)
    const scrollCallsAfter = springSpy.mock.calls.filter(
      (c) => c[1].friction === 14 && c[1].tension === 50,
    ).length;
    expect(scrollCallsAfter).toBe(scrollCallsBefore);

    // Next stage tap: plays note 3 (62 + 12 = 74) at full velocity, verifying song index was not advanced by note tap
    fireEvent.pointerDown(stage, { pointerId: 1 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);
    expect(playNoteSpy).toHaveBeenLastCalledWith(74, 1);
    expect(screen.getAllByRole("button", { name: "Music note" })).toHaveLength(
      4,
    );

    unmount();
  });

  it("tapping a spawned object replays its spawn note instead of previewing the unplayed song note", () => {
    // Twinkle notes: note 0 is C (60), note 1 is C (60), note 2 is G (67)
    const twinkleScene = SCENES[0];
    const playNoteSpy = vi.spyOn(music, "playNote");

    const { unmount } = render(<JourneyScene scene={twinkleScene} lang="en" />);
    const stage = screen.getByLabelText("Stage");

    // Tap stage twice: plays notes 0 and 1 (both 60 + 12 = 72 at top default yFrac)
    fireEvent.pointerDown(stage, { pointerId: 1 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);
    fireEvent.pointerDown(stage, { pointerId: 1 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);

    expect(playNoteSpy).toHaveBeenNthCalledWith(1, 72, 1);
    expect(playNoteSpy).toHaveBeenNthCalledWith(2, 72, 1);

    const notes = screen.getAllByRole("button", { name: "Music note" });
    expect(notes).toHaveLength(2);

    // Tap first spawned object (spawned on note 0). Plays note 0 (72) at 0.5 volume, NOT unplayed note 2 (67 or 79)
    fireEvent.click(notes[0]);
    expect(playNoteSpy).toHaveBeenLastCalledWith(72, 0.5);

    // Tapping stage now plays note 2 (67 + 12 = 79) at full volume without melodic repetition
    fireEvent.pointerDown(stage, { pointerId: 1 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);
    expect(playNoteSpy).toHaveBeenLastCalledWith(79, 1);

    unmount();
  });

  it("renders spawned object with button role and accessibility label", () => {
    const onTapSpawn = vi.fn();
    const entry: SpawnEntry = {
      id: 1,
      x: 50,
      y: 50,
      scrollAtSpawn: 0,
      spriteKey: "obj_sky_star",
      sceneId: "twinkle",
      big: false,
      zone: "sky",
      midi: 60,
    };
    const scrollX = new Animated.Value(0);

    const { unmount } = render(
      <SpawnedObject
        entry={entry}
        scrollX={scrollX}
        onTapSpawn={onTapSpawn}
        lang="en"
      />,
    );

    const button = screen.getByRole("button", { name: "Music note" });
    expect(button).toBeDefined();
    expect(button.getAttribute("aria-label")).toBe("Music note");

    fireEvent.click(button);
    expect(onTapSpawn).toHaveBeenCalledWith(entry);

    unmount();
  });

  it("spawns objects directly at touch coordinate without offset initially and during in-flight scrolling", () => {
    let capturedScrollX: Animated.Value | null = null;
    vi.spyOn(Animated, "spring").mockImplementation((value, config) => {
      if (config.friction === 14 && config.tension === 50) {
        capturedScrollX = value as Animated.Value;
      }
      return {
        start: vi.fn(),
        stop: vi.fn(),
        reset: vi.fn(),
      } as unknown as Animated.CompositeAnimation;
    });

    const { unmount } = render(<JourneyScene scene={SCENES[0]} lang="en" />);
    const stage = screen.getByLabelText("Stage");

    const getVisualCenterX = (button: HTMLElement) => {
      const parent = button.parentElement as HTMLElement;
      const left = parseFloat(parent.style.left);
      const width = parseFloat(parent.style.width);
      const match = parent.style.transform.match(
        /translateX\((-?\d+(?:\.\d+)?)px\)/,
      );
      const translateX = match ? parseFloat(match[1]) : 0;
      return left + width / 2 + translateX;
    };

    // Tap 1: initial tap at x=200 while scrollX is 0
    fireEvent.pointerDown(stage, {
      pointerId: 1,
      offsetX: 200,
      offsetY: 150,
    });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);

    const notes1 = screen.getAllByRole("button", { name: "Music note" });
    expect(notes1).toHaveLength(1);
    expect(getVisualCenterX(notes1[0])).toBe(200);

    // Simulate scrollX animating in-flight to 16px before Tap 2
    expect(capturedScrollX).not.toBeNull();
    capturedScrollX!.setValue(16);

    // Tap 2 at x=200 while scrollX is in-flight at 16px
    fireEvent.pointerDown(stage, {
      pointerId: 2,
      offsetX: 200,
      offsetY: 150,
    });
    fireEvent.pointerUp(stage, { pointerId: 2 });
    vi.advanceTimersByTime(100);

    const notes2 = screen.getAllByRole("button", { name: "Music note" });
    expect(notes2).toHaveLength(2);
    expect(getVisualCenterX(notes2[1])).toBe(200);
    expect(getVisualCenterX(notes2[0])).toBe(184);

    // Simulate scrollX animating in-flight to 32px before Tap 3
    capturedScrollX!.setValue(32);

    // Tap 3 at x=200 while scrollX is in-flight at 32px
    fireEvent.pointerDown(stage, {
      pointerId: 3,
      offsetX: 200,
      offsetY: 150,
    });
    fireEvent.pointerUp(stage, { pointerId: 3 });
    vi.advanceTimersByTime(100);

    const notes3 = screen.getAllByRole("button", { name: "Music note" });
    expect(notes3).toHaveLength(3);
    expect(getVisualCenterX(notes3[2])).toBe(200);
    expect(getVisualCenterX(notes3[1])).toBe(184);
    expect(getVisualCenterX(notes3[0])).toBe(168);

    unmount();
  });

  it("wraps parallax layers modulo 1280 during extended play so scenery never scrolls off-screen", () => {
    // At scrollX = 3840 (80 taps * 48px), without modulo the foreground would scroll to
    // translateX(-3840px), completely past the 2560px container into an empty void.
    const scrollX = new Animated.Value(3840);
    const { container, unmount } = render(
      <ScrollingWorld scrollX={scrollX} scene={SCENES[0]} />,
    );

    const root = container.firstChild as HTMLElement;
    expect(root).toBeDefined();

    // Three parallax layers: bg, mid, fg
    const layers = Array.from(root.children) as HTMLElement[];
    expect(layers).toHaveLength(3);

    // bg: (3840 * 0.2) % 1280 = 768 -> translateX(-768px)
    expect(layers[0].style.transform).toBe("translateX(-768px)");
    // mid: (3840 * 0.5) % 1280 = 640 -> translateX(-640px)
    expect(layers[1].style.transform).toBe("translateX(-640px)");
    // fg: 3840 % 1280 = 0 -> translateX(-0px) or translateX(0px)
    expect(layers[2].style.transform).toMatch(/^translateX\(-?0px\)$/);

    unmount();

    // After 300 taps (scrollX = 14400), background sky would be at -2880px without modulo
    // and scrolled completely off the 2560px container into an empty void.
    const extendedScrollX = new Animated.Value(14400);
    const { container: extContainer, unmount: extUnmount } = render(
      <ScrollingWorld scrollX={extendedScrollX} scene={SCENES[0]} />,
    );
    const extLayers = Array.from(
      (extContainer.firstChild as HTMLElement).children,
    ) as HTMLElement[];
    // bg: (14400 * 0.2) % 1280 = 2880 % 1280 = 320 -> translateX(-320px)
    expect(extLayers[0].style.transform).toBe("translateX(-320px)");
    // mid: (14400 * 0.5) % 1280 = 7200 % 1280 = 800 -> translateX(-800px)
    expect(extLayers[1].style.transform).toBe("translateX(-800px)");
    // fg: 14400 % 1280 = 320 -> translateX(-320px)
    expect(extLayers[2].style.transform).toBe("translateX(-320px)");

    extUnmount();
  });

  it("renders three image strips per layer spanning 3840px to prevent gaps on wide screens", () => {
    const scrollX = new Animated.Value(1279);
    const { container, unmount } = render(
      <ScrollingWorld scrollX={scrollX} scene={SCENES[0]} />,
    );

    const root = container.firstChild as HTMLElement;
    const layers = Array.from(root.children) as HTMLElement[];
    expect(layers).toHaveLength(3);

    for (const layer of layers) {
      expect(layer.style.width).toBe("3840px");
      expect(layer.children).toHaveLength(3);
    }

    // Right before wrap on 1x layer (translateX = -1279px), layer span extends to 2561px,
    // comfortably covering an iPad Pro 12.9" (1366px) or any viewport up to 2560px.
    const fgLayer = layers[2];
    expect(fgLayer.style.transform).toBe("translateX(-1279px)");
    const fgWidth = parseFloat(fgLayer.style.width);
    const rightmostPixel = fgWidth - 1279;
    expect(rightmostPixel).toBeGreaterThanOrEqual(1366);

    unmount();
  });

  it("plays diatonic harmony on multi-touch without chromatic sharps", () => {
    // Twinkle notes: 0: C(60), 1: C(60), 2: G(67), 3: G(67), 4: A(69), 5: A(69)
    const playNoteSpy = vi.spyOn(music, "playNote");
    const { unmount } = render(<JourneyScene scene={SCENES[0]} lang="en" />);
    const stage = screen.getByLabelText("Stage");

    // Advance 4 notes (0..3) with single taps
    for (let i = 1; i <= 4; i++) {
      fireEvent.pointerDown(stage, {
        pointerId: i,
        clientX: 100,
        clientY: 100,
      });
      fireEvent.pointerUp(stage, { pointerId: i });
      vi.advanceTimersByTime(100);
    }

    playNoteSpy.mockClear();

    // 2-finger tap: hold finger 10, then touch finger 11 (active count = 2 on note 5: A)
    fireEvent.pointerDown(stage, {
      pointerId: 10,
      clientX: 100,
      clientY: 100,
    });
    fireEvent.pointerDown(stage, {
      pointerId: 11,
      clientX: 200,
      clientY: 100,
    });

    // Note 5 is A (69 + 12 = 81 in top third). Diatonic minor third above A is C (84), not C# (85).
    expect(playNoteSpy).toHaveBeenNthCalledWith(1, 81, 1);
    expect(playNoteSpy).toHaveBeenNthCalledWith(2, 84, 0.7);
    expect(playNoteSpy).toHaveBeenCalledTimes(2);

    unmount();
  });

  it("freePlay mode plays pentatonic scale without song melody constraints", () => {
    const playNoteSpy = vi.spyOn(music, "playNote");
    const { unmount } = render(
      <JourneyScene scene={SCENES[0]} freePlay={true} lang="en" />,
    );
    const stage = screen.getByLabelText("Stage");

    fireEvent.pointerDown(stage, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);
    fireEvent.pointerDown(stage, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);

    expect(playNoteSpy).toHaveBeenCalledTimes(2);
    // Tap 1: pentatonic 60 + 12 = 72
    expect(playNoteSpy).toHaveBeenNthCalledWith(1, 72, 1);
    // Tap 2: free play plays PENTATONIC[3] (67 + 12 = 79), differing from Twinkle's note 1 (72)
    expect(playNoteSpy).toHaveBeenNthCalledWith(2, 79, 1);

    unmount();
  });

  it("richChords mode sounds harmonic chord on single-finger tap", () => {
    const playNoteSpy = vi.spyOn(music, "playNote");
    const { unmount } = render(
      <JourneyScene scene={SCENES[0]} richChords={true} lang="en" />,
    );
    const stage = screen.getByLabelText("Stage");

    fireEvent.pointerDown(stage, { pointerId: 1, clientX: 100, clientY: 100 });
    expect(playNoteSpy).toHaveBeenCalledTimes(2);
    expect(playNoteSpy).toHaveBeenNthCalledWith(1, 72, 0.7);
    expect(playNoteSpy).toHaveBeenNthCalledWith(2, 76, 0.7);

    unmount();
  });

  it("groups simultaneous multi-touch taps into a single chord without advancing state multiple times", () => {
    // SCENES[1] is 'row': notes are [60, 60, 60, 62, 64, 64, 62, ...]
    const rowScene = SCENES[1];
    const playNoteSpy = vi.spyOn(music, "playNote");

    const { unmount } = render(<JourneyScene scene={rowScene} lang="en" />);
    const stage = screen.getByLabelText("Stage");

    // Advance 2 notes with single taps first: plays note 0 (60) and note 1 (60)
    fireEvent.pointerDown(stage, { pointerId: 1 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);
    fireEvent.pointerDown(stage, { pointerId: 1 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);
    playNoteSpy.mockClear();

    // Now at note 2 (60). Next notes in Row are: note 2 = 60, note 3 = 62, note 4 = 64.
    // Tap with 3 fingers simultaneously in a single event batch before render:
    act(() => {
      fireEvent.pointerDown(stage, { pointerId: 1 });
      fireEvent.pointerDown(stage, { pointerId: 2 });
      fireEvent.pointerDown(stage, { pointerId: 3 });
    });

    const simultaneousMidis = playNoteSpy.mock.calls.map((call) => call[0]);
    expect(simultaneousMidis).toEqual([72, 76, 79]);

    // 2 initial taps + 1 grouped tap = 3 spawned objects
    expect(screen.getAllByRole("button", { name: "Music note" })).toHaveLength(
      3,
    );

    // Release all 3 fingers
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);
    fireEvent.pointerUp(stage, { pointerId: 2 });
    vi.advanceTimersByTime(100);
    fireEvent.pointerUp(stage, { pointerId: 3 });
    vi.advanceTimersByTime(100);

    playNoteSpy.mockClear();

    // Follow-up single tap: plays note 3 (62 + 12 = 74) because state only advanced 1 step
    fireEvent.pointerDown(stage, { pointerId: 1 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);
    expect(playNoteSpy).toHaveBeenCalledTimes(1);
    expect(playNoteSpy).toHaveBeenLastCalledWith(74, 1);

    // Subsequent single tap: plays note 4 (64 + 12 = 76)
    fireEvent.pointerDown(stage, { pointerId: 1 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);
    expect(playNoteSpy).toHaveBeenCalledTimes(2);
    expect(playNoteSpy).toHaveBeenLastCalledWith(76, 1);

    unmount();
  });

  it("does not leak pointer when dragging off stage", () => {
    const playNoteSpy = vi.spyOn(music, "playNote");
    const { unmount } = render(<JourneyScene scene={SCENES[0]} lang="en" />);
    const stage = screen.getByLabelText("Stage");

    // Touch down on stage
    fireEvent.pointerDown(stage, { pointerId: 1, clientX: 100, clientY: 100 });
    // Drag off stage and release (which fires pointerOut on the stage, but maybe no pointerUp if not captured)
    fireEvent.pointerLeave(stage, { pointerId: 1, clientX: -10, clientY: 100 });

    playNoteSpy.mockClear();

    vi.advanceTimersByTime(100);

    // Now tap again with a different pointerId (or same, but let's say different)
    fireEvent.pointerDown(stage, { pointerId: 2, clientX: 100, clientY: 100 });

    // It should just play ONE note at velocity 1 (not a chord at velocity 0.7)
    expect(playNoteSpy).toHaveBeenCalledTimes(1);
    expect(playNoteSpy).toHaveBeenLastCalledWith(expect.any(Number), 1);

    unmount();
  });

  it("resets vehicle idle and bounce animation values to 0 on scene re-initialization", () => {
    const timingSpy = vi.spyOn(Animated, "timing");
    const springSpy = vi.spyOn(Animated, "spring");

    const { rerender, unmount } = render(
      <JourneyScene scene={SCENES[0]} freePlay={false} lang="en" />,
    );

    expect(timingSpy).toHaveBeenCalled();
    const capturedIdle = timingSpy.mock.calls[0][0] as Animated.Value;

    const stage = screen.getByLabelText("Stage");
    fireEvent.pointerDown(stage, { pointerId: 1 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);

    const bounceCall = springSpy.mock.calls.find((c) => c[1].friction === 4);
    expect(bounceCall).toBeDefined();
    const capturedBounce = bounceCall![0] as Animated.Value;

    // Simulate in-flight animation values
    capturedIdle.setValue(0.75);
    capturedBounce.setValue(0.5);

    const getVal = (v: Animated.Value): number =>
      (v as unknown as { _value: number })._value;
    expect(getVal(capturedIdle)).toBe(0.75);
    expect(getVal(capturedBounce)).toBe(0.5);

    // Re-initialize scene by toggling freePlay without unmounting
    rerender(<JourneyScene scene={SCENES[0]} freePlay={true} lang="en" />);

    expect(getVal(capturedIdle)).toBe(0);
    expect(getVal(capturedBounce)).toBe(0);

    unmount();
  });

  it("does not reset vehicleBounce to 0 when spring is interrupted ({ finished: false })", () => {
    let bounceAnimCallback:
      ((result: { finished: boolean }) => void) | undefined;
    let bounceValue: Animated.Value | undefined;

    const originalSpring = Animated.spring;
    vi.spyOn(Animated, "spring").mockImplementation((value, config) => {
      const anim = originalSpring(value, config);
      if (config.friction === 4) {
        bounceValue = value as Animated.Value;
        const originalStart = anim.start.bind(anim);
        anim.start = (cb?: (result: { finished: boolean }) => void) => {
          bounceAnimCallback = cb;
          return originalStart(cb);
        };
      }
      return anim;
    });

    const { unmount } = render(<JourneyScene scene={SCENES[0]} lang="en" />);
    const stage = screen.getByLabelText("Stage");

    fireEvent.pointerDown(stage, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);

    expect(bounceValue).toBeDefined();
    expect(bounceAnimCallback).toBeDefined();

    const setValueSpy = vi.spyOn(bounceValue!, "setValue");

    // Interrupted completion callback (e.g. from rapid second tap)
    bounceAnimCallback!({ finished: false });
    expect(setValueSpy).not.toHaveBeenCalled();

    // Normal completion callback
    bounceAnimCallback!({ finished: true });
    expect(setValueSpy).toHaveBeenCalledWith(0);

    unmount();
  });

  it("celebrates song melody loop completion with chime, confetti, and vehicle flourish", () => {
    const winSpy = vi.spyOn(sfx, "win");
    const timingSpy = vi.spyOn(Animated, "timing");

    const { unmount } = render(<JourneyScene scene={SCENES[0]} lang="en" />);
    const stage = screen.getByLabelText("Stage");

    // Twinkle has 42 notes. Taps 1 to 41 are intermediate notes.
    for (let i = 1; i <= 41; i++) {
      fireEvent.pointerDown(stage, { pointerId: 1 });
      fireEvent.pointerUp(stage, { pointerId: 1 });
      vi.advanceTimersByTime(100);
    }

    expect(winSpy).not.toHaveBeenCalled();
    expect(screen.queryAllByText("🎉")).toHaveLength(0);

    // Tap 42 completes the song melody loop
    fireEvent.pointerDown(stage, { pointerId: 1 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);

    expect(winSpy).toHaveBeenCalledTimes(1);
    expect(screen.queryAllByText("🎉").length).toBeGreaterThan(0);

    const flourishCall = timingSpy.mock.calls.find(
      (c) => c[1]?.duration === 900,
    );
    expect(flourishCall).toBeDefined();

    // Tap 43 begins loop 2 seamlessly without double-celebrating
    fireEvent.pointerDown(stage, { pointerId: 1 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.advanceTimersByTime(100);

    expect(winSpy).toHaveBeenCalledTimes(1);

    unmount();
  });

  it("does not celebrate song loop in free play mode", () => {
    const winSpy = vi.spyOn(sfx, "win");

    const { unmount } = render(
      <JourneyScene scene={SCENES[0]} freePlay={true} lang="en" />,
    );
    const stage = screen.getByLabelText("Stage");

    // Tap 42 times in free play mode
    for (let i = 1; i <= 42; i++) {
      fireEvent.pointerDown(stage, { pointerId: 1 });
      fireEvent.pointerUp(stage, { pointerId: 1 });
      vi.advanceTimersByTime(100);
    }

    expect(winSpy).not.toHaveBeenCalled();
    expect(screen.queryAllByText("🎉")).toHaveLength(0);

    unmount();
  });

  it("does not reset vehicleFlourish to 0 when flourish animation is interrupted ({ finished: false })", () => {
    let flourishCallback: ((result: { finished: boolean }) => void) | undefined;
    let flourishValue: Animated.Value | undefined;

    const originalTiming = Animated.timing;
    vi.spyOn(Animated, "timing").mockImplementation((value, config) => {
      const anim = originalTiming(value, config);
      if (config.duration === 900) {
        flourishValue = value as Animated.Value;
        const originalStart = anim.start.bind(anim);
        anim.start = (cb?: (result: { finished: boolean }) => void) => {
          flourishCallback = cb;
          return originalStart(cb);
        };
      }
      return anim;
    });

    const { unmount } = render(<JourneyScene scene={SCENES[0]} lang="en" />);
    const stage = screen.getByLabelText("Stage");

    // Tap 42 times to trigger flourish
    for (let i = 1; i <= 42; i++) {
      fireEvent.pointerDown(stage, { pointerId: 1 });
      fireEvent.pointerUp(stage, { pointerId: 1 });
      vi.advanceTimersByTime(100);
    }

    expect(flourishValue).toBeDefined();
    expect(flourishCallback).toBeDefined();

    const setValueSpy = vi.spyOn(flourishValue!, "setValue");

    // Interrupted completion callback
    flourishCallback!({ finished: false });
    expect(setValueSpy).not.toHaveBeenCalled();

    // Normal completion callback
    flourishCallback!({ finished: true });
    expect(setValueSpy).toHaveBeenCalledWith(0);

    unmount();
  });

  it("advances melody once and plays triad on simultaneous 3-finger tap", () => {
    vi.useFakeTimers();
    const playNoteSpy = vi.spyOn(music, "playNote");
    const { unmount } = render(<JourneyScene scene={SCENES[0]} lang="en" />);
    const stage = screen.getByLabelText("Stage");

    act(() => {
      fireEvent.pointerDown(stage, {
        pointerId: 1,
        offsetX: 100,
        offsetY: 100,
      });
      fireEvent.pointerDown(stage, {
        pointerId: 2,
        offsetX: 110,
        offsetY: 110,
      });
      fireEvent.pointerDown(stage, {
        pointerId: 3,
        offsetX: 120,
        offsetY: 120,
      });
    });

    expect(playNoteSpy).toHaveBeenCalledTimes(3);

    act(() => {
      fireEvent.pointerDown(stage, {
        pointerId: 4,
        offsetX: 100,
        offsetY: 100,
      });
    });

    vi.useRealTimers();
    unmount();
  });
});
