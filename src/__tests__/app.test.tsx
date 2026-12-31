// @vitest-environment happy-dom
import { renderToString } from "react-dom/server";
import React from "react";
import { useLockdown } from "../lockdown";
import { act, fireEvent, renderHook, render, screen, cleanup } from "@testing-library/react";
import { MenuCard } from "../components/MenuCard";
import { ALL_MENU_CARDS, CardDef } from "../menuCards";
import { afterEach, expect, test, vi } from "vitest";

vi.mock("expo-font", () => ({
  useFonts: () => [true, null],
}));

vi.mock("../analytics", () => ({
  track: vi.fn(),
}));

vi.mock("../sound", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../sound")>();
  return {
    ...actual,
    say: vi.fn(),
  };
});

vi.stubGlobal(
  "fetch",
  vi.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({}),
  }),
);

// Load the full asset registry once, after installing the browser stubs.
// This keeps module loading outside the first routing test's timeout.
const { default: App } = await import("../../App");

test("MenuCard shows beta badge only for beta cards", () => {
  const betaCard: CardDef = {
    route: "highlow",
    color: "#5DA9E8",
    key: "highlow",
    preview: "music",
    beta: true,
  };
  const normalCard: CardDef = {
    route: "spotit",
    color: "#E85D75",
    key: "spotit",
    preview: "icons0",
  };

  const onNavigate = vi.fn();

  const betaHtml = renderToString(
    <MenuCard
      g={betaCard}
      lang="en"
      cardWidth={100}
      onNavigate={onNavigate}
      preview={<div>preview</div>}
    />,
  );
  expect(betaHtml).toContain('data-testid="menu-highlow-beta"');
  expect(betaHtml).toContain("BETA");
  expect(betaHtml).toContain(
    'aria-label="High or Low BETA — Was the second note higher or lower?"',
  );

  const jaBetaHtml = renderToString(
    <MenuCard
      g={betaCard}
      lang="ja"
      cardWidth={100}
      onNavigate={onNavigate}
      preview={<div>preview</div>}
    />,
  );
  expect(jaBetaHtml).toContain("ベータ");
  expect(jaBetaHtml).toContain(
    'aria-label="たかい ひくい ベータ — にばんめの おとは たかくなった？ ひくくなった？"',
  );

  const normalHtml = renderToString(
    <MenuCard
      g={normalCard}
      lang="en"
      cardWidth={100}
      onNavigate={onNavigate}
      preview={<div>preview</div>}
    />,
  );
  expect(normalHtml).not.toContain('data-testid="menu-spotit-beta"');
  expect(normalHtml).toContain(
    'aria-label="Spot It! — Find the matching picture on both cards"',
  );
});

afterEach(() => {
  cleanup();
  window.location.hash = "";
  window.localStorage.clear();
});

test.each([
  ["cm-numdots"],
  ["cm-numhan"],
  ["cm-shapes"],
  ["cm-animals"],
  ["cm-picword"],
  ["cm-picspeak"],
  ["cm-colors"],
  ["cm-letters"],
  ["cm-mixed"],
])(
  "App routes to ConceptMatchGame for %s",
  async (route) => {
    window.location.hash = `#/${route}`;
    render(<App />);
    expect(screen.getByTestId("concept-board")).toBeTruthy();
  },
  15000,
);

test("App passes difficulty filter to CarModeGame", async () => {
  window.localStorage.setItem("kgb.filter.v1", "easy");
  window.location.hash = "#/carmode";
  render(<App />);
  expect(screen.getByTestId("carmode-score").textContent).toContain("1/3");
}, 15000);
test("App routes to BalanceGame for balance", async () => {
  window.location.hash = "#/balance";
  render(<App />);
  expect(screen.getByText("Number Balance")).toBeTruthy();
});

test.each(["phonicsdoors", "missingletter"])("opens %s with the saved reading length", route => {
  window.localStorage.setItem("kgb.reading.letters.v1", "2");
  window.localStorage.setItem("kgb.filter.v1", "hard");
  window.location.hash = `#/${route}`;
  render(<App />);
  const word = screen.getByTestId(route === "phonicsdoors" ? "door-0" : "reading-word");
  expect(word.textContent).toHaveLength(2);
  expect(screen.getByTestId("reading-score").textContent).toContain("0 / 6");
});

test("hidden reading games cannot open via a deep link or expose the length control", () => {
  const { result } = renderHook(useLockdown);
  act(() => result.current.setHiddenGames(["phonicsdoors", "missingletter"]));
  window.location.hash = "#/phonicsdoors";
  render(<App />);
  expect(screen.getByTestId("menu-letters")).toBeTruthy();
  expect(screen.queryByTestId("reading-round")).toBeNull();
  expect(screen.queryByTestId("reading-count-1")).toBeNull();
  expect(screen.queryByTestId("menu-missingletter")).toBeNull();
  expect(screen.queryByTestId("menu-phonicsdoors")).toBeNull();
  act(() => result.current.setHiddenGames(["phonicsdoors"]));
  expect(screen.getByTestId("reading-count-1")).toBeTruthy();
  expect(screen.getByTestId("menu-missingletter")).toBeTruthy();
  act(() => result.current.setHiddenGames([]));
});

test.each(ALL_MENU_CARDS.map(card => card.route))(
  "advertised route %s opens a game instead of falling back to the menu",
  route => {
    window.location.hash = `#/${route}`;
    const { container } = render(<App />);
    expect(screen.queryByTestId("menu-letters")).toBeNull();
    expect(container.textContent?.trim()).toBeTruthy();
  },
);

test("unimplemented Word Family links return safely to the menu", () => {
  window.location.hash = "#/wordfamily";
  render(<App />);
  expect(screen.getByTestId("menu-letters")).toBeTruthy();
  expect(screen.queryByTestId("menu-wordfamily")).toBeNull();
});

test.each(["highlow", "fastslow", "samediff"])("offers a three-turn %s game", route => {
  window.location.hash = "#/";
  render(<App />);
  fireEvent.click(screen.getByTestId("listen-short"));
  fireEvent.click(screen.getByTestId("menu-" + route));
  expect(screen.getByTestId(route + "-score").textContent).toContain("0/3");
});

test("category shortcuts filter games and survive a round trip home", () => {
  window.location.hash = "#/";
  render(<App />);
  fireEvent.click(screen.getByTestId("shelf-numbers"));
  expect(screen.queryByTestId("menu-spotit")).toBeNull();
  fireEvent.click(screen.getByTestId("menu-numbers"));
  fireEvent.click(screen.getByTestId("back-button"));
  expect(screen.getByTestId("shelf-numbers").getAttribute("aria-pressed")).toBe("true");
  expect(screen.queryByTestId("menu-spotit")).toBeNull();
  fireEvent.click(screen.getByTestId("shelf-all"));
  expect(screen.getByTestId("menu-spotit")).toBeTruthy();
});
