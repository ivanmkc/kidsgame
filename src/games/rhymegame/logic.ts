// Rhyme Time — language-native sound matching. EN plays the classic
// English rhyme pool (og/at/ake…); JA/CMN/YUE build their OWN families
// off the final mora / pinyin final / Jyutping final in words.ts. Each
// language falls back to EN if it can't muster ≥3 icon-backed families
// (kids never get a two-family game). Round = target icon + spoken ask,
// plus 3 icon tiles: exactly ONE from the target's family, 2 distractors.
import { Lang } from '../../lang';
import { t } from '../../i18n';
import { manifest } from '../../manifest';
import { Rng, shuffle } from '../../rng';
import { RHYME_SPRITES } from '../../assets/images';
import { RHYME_WORDS, WORDS, WordEntry, wordFor } from '../../curriculum/content';

export interface RhymeEntry {
  icon: string;
  en: string;           // canonical English label (for logging / EN prompts)
  word: string;         // spoken/displayed word (native for non-EN)
  roman: string;        // parent romanization ('' for EN)
  rhymeKey: string;
  bucket: 'spotit' | 'rhyme'; // which sprite atlas holds the icon
  nameTwins?: string[];
}

export interface RhymeTile {
  key: string;
  icon: string;
  bucket: 'spotit' | 'rhyme';
  isAnswer: boolean;
  word: string;
}

export interface RhymeRound {
  target: RhymeEntry;
  tiles: RhymeTile[];
  answerIdx: number;
  displayPrompt: string;   // shown on the prompt card
  caption?: string;        // parent-facing romanization (non-EN)
  promptLines: string[];   // spoken via saySequence
  confirmLines: string[];  // spoken after a correct tap (celebration)
}

function hasRhymeIcon(icon: string): boolean {
  return Object.prototype.hasOwnProperty.call(RHYME_SPRITES, icon);
}

function rhymeKeyFor(w: WordEntry, lang: Lang): string | undefined {
  if (lang === 'en') return w.rhymeKey;
  if (lang === 'ja') return w.jaRhyme;
  if (lang === 'cmn') return w.cmnRhyme;
  return w.yueRhyme; // yue
}

/** Icon-backed entries for the language's rhyme pool. RHYME_WORDS are
 *  EN-only (no localised translations exist) — non-EN pools draw solely
 *  from WORDS entries whose per-lang rhyme key is set. */
export function availableEntries(lang: Lang, spotitIcons: string[]): RhymeEntry[] {
  const spotitSet = new Set(spotitIcons);
  const out: RhymeEntry[] = [];
  for (const w of WORDS) {
    const key = rhymeKeyFor(w, lang);
    if (!key || !spotitSet.has(w.icon)) continue;
    const loc = wordFor(w, lang);
    out.push({
      icon: w.icon, en: w.en,
      word: lang === 'en' ? w.en : loc.text,
      roman: lang === 'en' ? '' : loc.roman,
      rhymeKey: key, bucket: 'spotit',
      nameTwins: w.nameTwins,
    });
  }
  if (lang === 'en') {
    for (const w of RHYME_WORDS) {
      if (!hasRhymeIcon(w.icon)) continue;
      out.push({
        icon: w.icon, en: w.en, word: w.en, roman: '',
        rhymeKey: w.rhymeKey, bucket: 'rhyme',
      });
    }
  }
  return out;
}

/** Rhyme families with at least 2 icons on disk — a family with just one
 *  icon has no possible partner, so it's not playable at all. */
export function playableFamilies(entries: RhymeEntry[]): Record<string, RhymeEntry[]> {
  const buckets: Record<string, RhymeEntry[]> = {};
  for (const e of entries) (buckets[e.rhymeKey] ??= []).push(e);
  const out: Record<string, RhymeEntry[]> = {};
  for (const [k, v] of Object.entries(buckets)) if (v.length >= 2) out[k] = v;
  return out;
}

export function canPlay(entries: RhymeEntry[]): boolean {
  // Need one target's family (≥2 icons) AND at least one other family for
  // distractors — otherwise every tile shares the target's rhyme.
  return Object.keys(playableFamilies(entries)).length >= 2;
}

/** A non-EN pool with fewer than 3 icon-backed families would leave kids
 *  with 2 or fewer possible targets — a thin, repetitive game. Fall back
 *  to the EN pool for that mode instead (never crash, never a thin game).
 *  EN itself always stays EN. */
export function effectiveLang(lang: Lang, spotitIcons: string[]): Lang {
  if (lang === 'en') return 'en';
  const entries = availableEntries(lang, spotitIcons);
  return Object.keys(playableFamilies(entries)).length >= 3 ? lang : 'en';
}

/** Rounds scale with difficulty — 8 for easy, 10 for medium, 12 for hard.
 *  Tiles scale from 3 to 5 across tiers. */
export function settingsForRhyme(
  difficulty: 'easy' | 'medium' | 'hard', _familyCount?: number,
): { rounds: number; tiles: number } {
  if (difficulty === 'easy') return { rounds: 8, tiles: 3 };
  if (difficulty === 'hard') return { rounds: 12, tiles: 5 };
  return { rounds: 10, tiles: 4 };
}

export interface RhymeLayout {
  tile: number;
  promptIcon: number;
  shortH: boolean;
}

/** Sizing rules for Rhyme Time: on short (mobile landscape) viewports,
 *  prioritize answer tiles (80-100px) so picture art remains recognizable,
 *  while shrinking prompt card padding and icon. */
export function rhymeLayout(
  width: number,
  height: number,
  tileCount = 3,
): RhymeLayout {
  const shortH = height < 480;
  const cols = tileCount;
  const gap = 14;
  const maxTileByWidth = (Math.min(width - 32, 620) - (cols - 1) * gap) / cols;

  if (shortH) {
    const maxLandscape = Math.min(100, Math.max(80, Math.floor((height - 84) * 0.3)));
    const tile = Math.max(44, Math.min(maxTileByWidth, maxLandscape));
    const promptIcon = Math.max(48, Math.min(68, height - 84 - tile - 136));
    return { tile, promptIcon, shortH };
  }

  const tile = Math.max(44, Math.min(maxTileByWidth, height - 84 - 260, 160));
  const promptIcon = Math.max(56, Math.min(110, height - 84 - tile * 1.2 - 150));
  return { tile, promptIcon, shortH };
}

function upperEN(s: string): string { return s.toUpperCase(); }

function buildLines(lang: Lang, target: RhymeEntry, correct: RhymeEntry): {
  promptLines: string[]; displayPrompt: string; caption?: string; confirmLines: string[];
} {
  if (lang === 'en') {
    const tU = upperEN(target.en);
    const cU = upperEN(correct.en);
    const line = t(lang, 'rhyme.ask', { word: tU });
    return {
      promptLines: [line], displayPrompt: line,
      confirmLines: [`${tU}... ${cU}!`, t(lang, 'rhyme.confirm')],
    };
  }
  const ask = t(lang, 'rhyme.ask');
  // Two-clip prompt: fixed ask + target word (reuses per-word clips that
  // the Sounds pipeline already renders — no new TTS work per target).
  const promptLines = [ask, target.word];
  const displayPrompt = `${ask} ${target.word}`;
  let confirmLines: string[];
  if (lang === 'ja') confirmLines = [`${target.word}、${correct.word}！${t(lang, 'rhyme.confirm')}`];
  else if (lang === 'cmn') confirmLines = [`${target.word}，${correct.word}！${t(lang, 'rhyme.confirm')}`];
  else confirmLines = [`${target.word}，${correct.word}！${t(lang, 'rhyme.confirm')}`]; // yue
  return { promptLines, displayPrompt, caption: target.roman || undefined, confirmLines };
}

// Exact-final answers coexist with broader traditional rhyme groups (十三辙).
// Never mark a plausible partner within one of those groups as a wrong answer.
const broadFinal: Record<string, string> = {
  i: '一七', zi: '一七', yu: '一七', ou: '由求', iu: '由求',
};

export function makeRhymeRound(
  rng: Rng, entries: RhymeEntry[], tileCount: number, lang: Lang, usedFamilies: string[] = [], review?: string,
): RhymeRound {
  const families = playableFamilies(entries);
  const familyKeys = Object.keys(families);
  if (familyKeys.length < 2) {
    throw new Error('Not enough rhyme families to build a round');
  }

  let availableKeys = familyKeys.filter((k) => !usedFamilies.includes(k));
  if (availableKeys.length === 0) {
    const lastUsed = usedFamilies[usedFamilies.length - 1];
    usedFamilies.length = 0; // Clear so history tracks a fresh pass
    if (lastUsed) {
      availableKeys = familyKeys.filter((k) => k !== lastUsed);
      usedFamilies.push(lastUsed);
    }
    if (availableKeys.length === 0) availableKeys = familyKeys;
  }

  // Pick a family, then a target from it.
  const targetFamily = familyKeys.find(k => k === review) ?? availableKeys[Math.floor(rng() * availableKeys.length)];
  const familyMembers = families[targetFamily];
  const target = familyMembers[Math.floor(rng() * familyMembers.length)];

  // Correct: any DIFFERENT icon in the same family.
  const sameFamily = shuffle(rng, familyMembers.filter((e) => e.icon !== target.icon));
  const correct = sameFamily[0];

  // Distractors: (tileCount - 1) icons from OTHER families. Prefer one
  // per family for variety, then backfill from the same pools if we ran
  // out of family variety.
  const needed = tileCount - 1; // total tiles − 1 correct = distractors (target lives in the prompt card)
  const otherFamilyKeys = shuffle(rng, familyKeys.filter(k =>
    k !== targetFamily && (lang !== 'cmn' || !broadFinal[targetFamily] ||
      broadFinal[k] !== broadFinal[targetFamily])
  ));
  const distractors: RhymeEntry[] = [];
  const takenIcons = new Set<string>([target.icon, correct.icon]);
  for (const t of target.nameTwins ?? []) takenIcons.add(t);
  for (const t of correct.nameTwins ?? []) takenIcons.add(t);

  for (const k of otherFamilyKeys) {
    if (distractors.length >= needed) break;
    const pool = shuffle(rng, families[k]).filter(
      (e) => !takenIcons.has(e.icon) && !(e.nameTwins ?? []).some((t) => takenIcons.has(t))
    );
    if (!pool.length) continue;
    const chosen = pool[0];
    distractors.push(chosen);
    takenIcons.add(chosen.icon);
    for (const t of chosen.nameTwins ?? []) takenIcons.add(t);
  }
  if (distractors.length < needed) {
    const backfill = shuffle(rng, otherFamilyKeys.flatMap((k) => families[k]))
      .filter((e) => !takenIcons.has(e.icon) && !(e.nameTwins ?? []).some((t) => takenIcons.has(t)));
    for (const e of backfill) {
      if (distractors.length >= needed) break;
      distractors.push(e);
      takenIcons.add(e.icon);
      for (const t of e.nameTwins ?? []) takenIcons.add(t);
    }
  }

  // The target itself lives in the prompt card, NOT in the tiles — tiles
  // are the correct-family partner + distinct other-family distractors.
  const tileEntries = shuffle(rng, [correct, ...distractors]).slice(0, tileCount);
  const tiles: RhymeTile[] = tileEntries.map((e) => ({
    key: e.icon, icon: e.icon, bucket: e.bucket, isAnswer: e.icon === correct.icon, word: e.word,
  }));

  const { promptLines, displayPrompt, caption, confirmLines } = buildLines(lang, target, correct);
  return {
    target, tiles,
    answerIdx: tiles.findIndex((t) => t.isAnswer),
    displayPrompt, caption, promptLines, confirmLines,
  };
}

// Every string a Rhyme round could ever speak, across all four language
// modes and their icon-backed rhyme families. Enumerating pair lines for
// every ordered pair inside each family keeps the TTS pipeline byte-exact
// regardless of which member is picked. A non-EN pool that would fall
// back to EN contributes no lines (it plays the EN prompts, already
// enumerated). Defaults to the shipped sprite atlas so the TTS-dump tool
// can call it without threading manifest through.
export function speechLines(spotitIcons: string[] = manifest.spotit.icons): string[] {
  const s = new Set<string>();
  for (const lang of ['en', 'ja', 'cmn', 'yue'] as const) {
    const entries = availableEntries(lang, spotitIcons);
    const families = playableFamilies(entries);
    if (lang !== 'en' && Object.keys(families).length < 3) continue;
    
    // Every entry in a playable family can appear as a distractor tile,
    // so its word will be spoken if the child taps it wrongly.
    for (const entry of entries) {
      if (families[entry.rhymeKey]) s.add(entry.word);
    }
    
    for (const family of Object.values(families)) {
      for (const target of family) {
        for (const correct of family) {
          if (correct.icon === target.icon) continue;
          const built = buildLines(lang, target, correct);
          for (const line of built.promptLines) if (line) s.add(line);
          for (const line of built.confirmLines) s.add(line);
        }
      }
    }
  }
  return [...s];
}
