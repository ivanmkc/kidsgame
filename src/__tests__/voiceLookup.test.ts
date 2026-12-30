import { expect, it } from 'vitest';
import { VOICE } from '../assets/voice';
import { voiceClip } from '../voiceLookup';

it('uses the actual vocabulary clips on browsers without speech synthesis', () => {
  for (const [text, key] of [
    ['goat', 'Goat!'], ['panda', 'Panda!'], ['Find the grapes!', 'grapes'],
    ['Find the apple!', 'Find the apple!'],
    ['Tap the picture that is on BOTH cards', 'Tap the picture that is on BOTH cards!'],
  ]) {
    expect(VOICE[key]).toBeTruthy();
    expect(voiceClip(text, 'en')).toBe(VOICE[key]);
  }
  expect(voiceClip('goat', 'ja')).not.toBe(VOICE['Goat!']);
  expect(voiceClip('constructor', 'en')).toBeUndefined();
});
