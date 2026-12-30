import { Platform } from "react-native";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { difficultyOf, type DifficultyFilter } from "../difficulty";
import { fresh, Progress, session, validProgress } from "./mastery";

const KEY = "kgb.learning.v1";
type Book = { player: number; skills: Record<string, Progress> };
const idlePractice = {
  automatic: false,
  report: (_game: string): Progress | undefined => undefined,
  model: (_skill: string) => true,
  exercise: (_skill: string, _assisted: boolean) => {},
};
const idle: ReturnType<typeof session> = {
  active: false, level: "easy",
  finish() {}, miss() {}, hint() {}, reset() {}, timingError() {},
  changed: () => false, practice: () => false, needsPulse: () => false, due: () => undefined,
};
export const Learning = createContext({ ...idlePractice, ...idle, replay: () => {}, suggestedLevel: (_game: string) => idle.level });
export const useLearning = () => useContext(Learning);

function decode(raw: string | null): Book {
  try {
    const data = JSON.parse(raw || "{}");
    return {
      player: data?.player === 1 ? 1 : 0,
      skills: Object.fromEntries(Object.entries<Progress>(data?.skills ?? {})
        .filter(([, value]) => validProgress(value))),
    };
  } catch {
    return { player: 0, skills: {} };
  }
}

function loadWeb() {
  try { return decode(window.localStorage.getItem(KEY)); }
  catch { return decode(null); }
}

function persist(book: Book) {
  const data = JSON.stringify(book);
  if (Platform.OS === "web") {
    try { window.localStorage.setItem(KEY, data); } catch { /* session only */ }
  } else {
    void AsyncStorage.setItem(KEY, data).catch(() => {});
  }
}

export function useBook(route: string, screen: string, lang: string, filter: DifficultyFilter) {
  const [book, setBook] = useState<Book | null>(() => Platform.OS === "web" ? loadWeb() : null);
  const [revision, restart] = useState(0);
  useEffect(() => {
    if (Platform.OS === "web") return;
    let live = true;
    AsyncStorage.getItem(KEY).catch(() => null).then(raw => {
      if (live) setBook(decode(raw));
    });
    return () => { live = false; };
  }, []);
  const id = [book?.player, lang, screen].join("/");
  const keepRound = ["listenchoose", "phonicsdoors", "missingletter"].includes(screen);
  const key = [book?.player, keepRound ? "" : lang, filter, route, revision].join("/");
  const learning = useMemo(() => {
    if (!book) return { ...idle, replay: () => {} };
    const progress = book.skills[id] ?? fresh();
    const game = session(progress, filter, () => {
      book.skills[id] = progress;
      persist(book);
    });
    return { ...game, replay: () => restart(n => n + 1) };
  }, [book, key, id]);
  function switchPlayer() {
    if (!book) return;
    const next = { ...book, player: 1 - book.player };
    setBook(next);
    persist(next);
  }
  const report = (game: string) => book?.skills[[book.player, lang, game].join("/")];
  const suggestedLevel = (game: string) => difficultyOf(filter, report(game)?.level);
  const skillKey = (skill: string) => [book?.player, lang, "practice", skill].join("/");
  function model(skill: string) {
    return !book?.skills[skillKey(skill)]?.evidence.slice(-2).includes(true);
  }
  function exercise(skill: string, assisted: boolean) {
    if (!book) return;
    const progress = book.skills[skillKey(skill)] ??= fresh();
    const step = session(progress, "all", () => persist(book));
    if (assisted) step.hint();
    step.finish();
  }
  return { learning: { ...learning, automatic: filter === "all", suggestedLevel, model, exercise, report }, key, player: book?.player ?? 0, ready: !!book, switchPlayer };
}
