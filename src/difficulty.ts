import { Platform } from 'react-native';

export type Difficulty = 'easy' | 'medium' | 'hard';
/** Menu filter: 'all' shows every level and adapts play to the current learner. */
export type DifficultyFilter = 'all' | Difficulty;

const KEY = 'kgb.filter.v1';
const LEGACY_KEY = 'kgb.difficulty.v1';

export function loadFilter(): DifficultyFilter {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const v = window.localStorage?.getItem(KEY) ?? window.localStorage?.getItem(LEGACY_KEY);
      if (v === 'all' || v === 'easy' || v === 'medium' || v === 'hard') return v;
    } catch {
      return 'all';
    }
  }
  return 'all';
}

export function saveFilter(f: DifficultyFilter): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try { window.localStorage.setItem(KEY, f); } catch { /* non-fatal */ }
  }
}

/** A manual level takes precedence over the learner's suggested level. */
export function difficultyOf(f: DifficultyFilter, suggested: Difficulty = 'easy'): Difficulty {
  return f === 'all' ? suggested : f;
}

export interface DifficultySettings {
  spotitRounds: number;
  memoryPairs: number;
  puzzleCols: number;
  puzzleRows: number;
  diffHint: boolean; // easy players get a 💡 button that flashes one answer
  diffDraw: number;   // differences drawn per play from the scene pool
  hiddenDraw: number; // targets drawn per play from the scene pool
  hiddenHintSecs: number; // gentle inactivity auto-hint delay in secs (Infinity = disabled)
  timer: boolean;    // easy mode is pressure-free: no visible timer
  rulesRounds: number;
  rulesTiles: number;
  rulesRecallFrom: number; // round index where memory-check rounds may start (Infinity = never)
  duelWins: number;     // Spot-It duel: stars to win the match
  duelHintSecs: number; // Spot-It duel: sparkle hint delay for a kid trailing by >=2
  musicboxFreePlay: boolean; // toddler free-play: pentatonic magic keys where every tap sounds melodious
  musicboxChords: boolean;   // older kids: multi-voice chord harmonies layered with melody
}

export const DIFFICULTIES: Record<Difficulty, DifficultySettings> = {
  easy: {
    spotitRounds: 10, memoryPairs: 4,
    puzzleCols: 3, puzzleRows: 2,
    diffHint: true, timer: false,
    diffDraw: 3, hiddenDraw: 3,
    hiddenHintSecs: 15,
    rulesRounds: 10, rulesTiles: 6, rulesRecallFrom: Infinity,
    duelWins: 3, duelHintSecs: 3,
    musicboxFreePlay: true, musicboxChords: false,
  },
  medium: {
    spotitRounds: 12, memoryPairs: 6,
    puzzleCols: 3, puzzleRows: 3,
    diffHint: false, timer: true,
    diffDraw: 4, hiddenDraw: 5,
    hiddenHintSecs: 15,
    rulesRounds: 10, rulesTiles: 8, rulesRecallFrom: 6,
    duelWins: 5, duelHintSecs: 4,
    musicboxFreePlay: false, musicboxChords: false,
  },
  hard: {
    spotitRounds: 14, memoryPairs: 8,
    puzzleCols: 4, puzzleRows: 3,
    diffHint: false, timer: true,
    diffDraw: 4, hiddenDraw: 8,
    hiddenHintSecs: Infinity,
    rulesRounds: 10, rulesTiles: 9, rulesRecallFrom: 3,
    duelWins: 7, duelHintSecs: 5,
    musicboxFreePlay: false, musicboxChords: true,
  },
};

export function settingsFor(d: Difficulty | undefined): DifficultySettings {
  return DIFFICULTIES[d ?? 'medium'];
}

export const FILTERS: { id: DifficultyFilter; emoji: string }[] = [
  { id: 'all', emoji: '🎨' },
  { id: 'easy', emoji: '😊' },
  { id: 'medium', emoji: '🌟' },
  { id: 'hard', emoji: '🔥' },
];

export function inFilter(level: Difficulty | undefined, f: DifficultyFilter): boolean {
  return f === 'all' || !level || level === f;
}

const LEVEL_ORDER = { easy: 0, medium: 1, hard: 2 } as const;

/** Sort scenes for the Next button: gentler levels first, harder later. */
export function byLevel<T extends { level?: Difficulty }>(scenes: T[]): T[] {
  return [...scenes].sort((a, b) => LEVEL_ORDER[a.level ?? 'medium'] - LEVEL_ORDER[b.level ?? 'medium']);
}

/** Next-scene progression: gentlest levels first, wrap around. */
export function nextSceneId<T extends { id: string; level?: Difficulty }>(
  all: T[], visible: T[], currentId: string,
): string {
  const pool = byLevel(visible.some((s) => s.id === currentId) ? visible : all);
  const ids = pool.map((s) => s.id);
  if (ids.length === 0) {
    throw new Error('nextSceneId called with empty pool');
  }
  return ids[(ids.indexOf(currentId) + 1) % ids.length];
}

export function nextFilter(f: DifficultyFilter): DifficultyFilter {
  const order = FILTERS.map((x) => x.id);
  return order[(order.indexOf(f) + 1) % order.length];
}

export function oddSettings(d: Difficulty): { n: number } {
  // "which one does not belong?" — always categorical; harder = more items
  if (d === "hard") return { n: 9 };
  if (d === "medium") return { n: 6 };
  return { n: 4 };
}

export function shadowDifficulty(d: Difficulty) {
  // medium+ turns on mental rotation and confusable same-category options
  if (d === "hard")
    return { choices: 5, categoryDistractors: true, transform: true };
  if (d === "medium")
    return { choices: 4, categoryDistractors: true, transform: true };
  return { choices: 3, categoryDistractors: false, transform: false };
}
