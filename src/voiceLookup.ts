import { VOICE } from './assets/voice';

/** Prefer exact recordings. Some vocabulary packs use “Goat!” where
 * the game asks for “goat”. Keep letter names and language tags distinct. */
export function voiceClip(text: string, lang: string): string | undefined {
  const lookup = (key: string) => Object.hasOwn(VOICE, key) ? VOICE[key] : undefined;
  if (lang !== 'en') {
    const local = lookup(lang + '|' + text);
    if (local) return local;
    const word = text.replace(/[！!]$/, '');
    const alt = lookup(lang + '|' + word) ?? lookup(lang + '|' + word + '！');
    if (alt) return alt;
  }
  const exact = lookup(text);
  if (exact || lang !== 'en') return exact;
  const base = text.replace(/!$/, '');
  const emphatic = lookup(base + '!') ?? lookup(base);
  if (emphatic) return emphatic;
  // A few bingo objects have only a standalone noun recording.
  const noun = base.replace(/^Find the /, '');
  if (!/^[a-zA-Z]{2,}( [a-zA-Z]+)?$/.test(noun)) return;
  const lower = noun.toLowerCase();
  const title = lower.charAt(0).toUpperCase() + lower.slice(1);
  return lookup(lower) ?? lookup(title + '!') ?? lookup(title);
}
