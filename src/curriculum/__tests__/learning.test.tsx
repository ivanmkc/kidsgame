// @vitest-environment happy-dom
import React from "react";
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Learning, useBook } from "../learning";
import { WinOverlay } from "../../components/WinOverlay";
import { Practice } from "../../components/Practice";
import { exercises } from "../bridges";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.location.hash = "";
  vi.useRealTimers();
});

it("persists the next level and isolates player, language and deck", () => {
  const play = ({ route, lang }: { route: string; lang: string }) =>
    useBook(route, route, lang, "all");
  const props = { route: "cm-picword", lang: "en" };
  const { result, rerender, unmount } = renderHook(play, { initialProps: props });
  for (let i = 0; i < 8; i++) result.current.learning.finish();
  expect(result.current.learning.level).toBe("easy");
  act(() => result.current.learning.replay());
  expect(result.current.learning.level).toBe("medium");
  rerender({ ...props, lang: "ja" });
  expect(result.current.learning.level).toBe("easy");
  rerender({ ...props, route: "cm-shapes" });
  expect(result.current.learning.level).toBe("easy");
  rerender(props);
  act(() => result.current.switchPlayer());
  expect(result.current.learning.level).toBe("easy");
  unmount();
  const restored = renderHook(play, { initialProps: props });
  expect(restored.result.current.player).toBe(1);
  act(() => restored.result.current.switchPlayer());
  expect(restored.result.current.learning.level).toBe("medium");
  expect(restored.result.current.learning.report(props.route)?.independent).toBe(8);
});

it("recovers from invalid storage", () => {
  localStorage.setItem("kgb.learning.v1", "{oops");
  const { result } = renderHook(() => useBook("count", "count", "en", "all"));
  expect(result.current.learning.level).toBe("easy");
});

it("offers practice after help while leaving the next game accessible", () => {
  vi.useFakeTimers();
  window.location.hash = "#/compare";
  const { result } = renderHook(() => useBook("compare", "compare", "en", "all"));
  const { learning } = result.current;
  learning.miss();
  learning.finish();
  render(<Learning.Provider value={learning}>
    <WinOverlay visible message="Yay!" onHome={() => {}} onNext={() => {}} />
  </Learning.Provider>);
  expect(screen.getByTestId("play-again").textContent).toContain("Practice");
  act(() => vi.advanceTimersByTime(650));
  fireEvent.click(screen.getByTestId("next-game"));
  expect(screen.getByTestId("practice")).toBeTruthy();
  expect(screen.getByText(/→/)).toBeTruthy();
});

it("counts a demonstration and a corrected answer separately from independent practice", () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => useBook("numbers", "numbers", "en", "all"));
  const { learning } = result.current;
  const proceed = vi.fn();
  render(<Learning.Provider value={learning}>
    <Practice rounds={exercises("numbers", "en")} next="Count" proceed={proceed} />
  </Learning.Provider>);
  for (const n of ["1", "2", "3"]) {
    if (n === "2") fireEvent.click(screen.getByText("3"));
    fireEvent.click(screen.getByText(n));
    act(() => vi.advanceTimersByTime(900));
  }
  expect(proceed).toHaveBeenCalledOnce();
  expect(learning.report("practice/quantity")).toMatchObject({ completed: 3, independent: 1 });
});
