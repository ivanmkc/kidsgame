import { Platform } from 'react-native';
import type { LetterCount } from './types';

const key = 'kgb.reading.letters.v1';

export function parseLetterCount(raw: string | null): LetterCount {
  return raw === '2' ? 2 : raw === '3' ? 3 : 1;
}

export function loadReadingLetterCount(): LetterCount {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return 1;
  try { return parseLetterCount(window.localStorage.getItem(key)); }
  catch { return 1; }
}

export function saveReadingLetterCount(value: LetterCount) {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try { window.localStorage.setItem(key, String(value)); }
  catch { /* The menu keeps the choice in memory for this session. */ }
}
