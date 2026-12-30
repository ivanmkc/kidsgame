import { difficultyOf, type Difficulty, type DifficultyFilter } from "../difficulty";

const levels: Difficulty[] = ["easy", "medium", "hard"];
const windowSize = 8;
export type Progress = {
  level: Difficulty;
  evidence: boolean[];
  independent: number;
  completed: number;
  review: { item: string; due: number; level: Difficulty }[];
};

export function fresh(): Progress {
  return { level: "easy", evidence: [], completed: 0, independent: 0, review: [] };
}

export function validProgress(p: Progress): boolean {
  return !!p && levels.includes(p.level) && Array.isArray(p.evidence) &&
    p.evidence.length <= windowSize && p.evidence.every(x => typeof x === "boolean") &&
    Number.isSafeInteger(p.completed) && p.completed >= 0 &&
    Number.isSafeInteger(p.independent) && p.independent >= 0 && p.independent <= p.completed &&
    Array.isArray(p.review) && p.review.length <= windowSize &&
    p.review.every(x => x && typeof x.item === "string" &&
      levels.includes(x.level) && Number.isSafeInteger(x.due));
}

function updateLevel(p: Progress, independent: boolean) {
  p.evidence = [...p.evidence, independent].slice(-windowSize);
  const recent = p.evidence.slice(-6);
  const struggling = recent.length === 6 && recent.filter(Boolean).length <= 2;
  const ready = independent && p.evidence.length === windowSize &&
    p.evidence.filter(Boolean).length >= 7;
  const next = levels[levels.indexOf(p.level) + (struggling ? -1 : ready ? 1 : 0)];
  if (next && next !== p.level) {
    p.level = next;
    p.evidence = [];
  }
}

// Pin the board's level, even after scheduling a change. Repeated mistakes
// on one challenge supply one observation, including when the child exits.
export function session(p: Progress, filter: DifficultyFilter, save: () => void) {
  const level = difficultyOf(filter, p.level);
  const hints = new Set<string>();
  let timingErrors = 0;
  let missed = false;
  let assisted = 0;
  let solved = 0;

  function record(independent: boolean) {
    if (filter === "all" && level === p.level) updateLevel(p, independent);
  }

  function miss() {
    if (missed) return;
    missed = true;
    record(false);
    save();
  }

  function finish(item = "", correct = true, reviewable = true) {
    const independent = correct && !missed && !hints.has(item) && !hints.has("");
    if (!missed) record(independent);
    missed = false;
    hints.delete(item);
    hints.delete("");
    solved++;
    if (correct) p.completed++;
    if (independent) p.independent++;
    else assisted++;
    if (item && reviewable) {
      p.review = p.review.filter(x => x.item !== item || x.level !== level);
      if (!independent) p.review.push({ item, due: p.completed + 2, level });
      p.review = p.review.slice(-windowSize);
    }
    save();
  }

  return {
    level, active: true, miss, finish,
    timingError() { timingErrors++; },
    needsPulse() { return timingErrors >= 2; },
    hint(item = "") { hints.add(item); },
    due() {
      return p.review.find(x => x.level === level && (!solved || x.due <= p.completed))?.item;
    },
    practice() {
      return assisted > 0 && (assisted * 4 >= solved || p.review.some(x => x.level === level));
    },
    changed() { return filter === "all" && p.level !== level; },
    reset() {
      timingErrors = solved = assisted = 0;
      missed = false;
      hints.clear();
    },
  };
}
