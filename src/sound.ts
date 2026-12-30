import { Platform } from 'react-native';

// Public-domain SFX (Kenney, CC0 — see public/sfx/CREDITS.txt) served as
// static files next to the app. Every trigger is a user gesture, so
// browser autoplay policy is satisfied. Native builds no-op (the web app
// is the shipped surface).

const KEY = 'kgb.sound.v1';
let muted = false;
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  try {
    muted = window.localStorage?.getItem(KEY) === 'muted';
  } catch {
    muted = false;
  }
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(m: boolean): void {
  muted = m;
  if (m) {
    stopNarration();
    sfxPool?.forEach(node => node.pause?.());
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try { window.localStorage.setItem(KEY, m ? 'muted' : 'on'); } catch { /* non-fatal */ }
  }
}

type Name = 'tap' | 'good' | 'wrong' | 'flip' | 'win' | 'boing' | 'thunder';

// SFX pool: iOS Safari blocks un-primed audio elements from playing outside
// a user gesture. We pre-create a fixed pool of HTMLAudioElements, prime them
// with silent audio on the first user gesture alongside narration, and cycle
// through them. Idle elements are preferred so rapid taps overlap.
const SFX_POOL_SIZE = 6;
let sfxPool: HTMLAudioElement[] | null = null;
let sfxIndex = 0;

function getSfxPool(): HTMLAudioElement[] {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.Audio) return [];
  if (!sfxPool) {
    sfxPool = [];
    for (let i = 0; i < SFX_POOL_SIZE; i++) {
      const a = new window.Audio();
      a.preload = 'auto';
      sfxPool.push(a);
    }
  }
  return sfxPool;
}

if (Platform.OS === 'web' && typeof window !== 'undefined' && window.Audio) {
  getSfxPool();
}

function play(name: Name, volume = 0.5): void {
  if (muted || Platform.OS !== 'web' || typeof window === 'undefined' || !window.Audio) return;
  try {
    const pool = getSfxPool();
    if (!pool.length) return;
    const node = pool[sfxIndex];
    sfxIndex = (sfxIndex + 1) % pool.length;
    const src = `sfx/${name}.mp3`;
    if (!node.src.endsWith(src)) {
      node.src = src;
    } else {
      node.currentTime = 0;
    }
    // Reserve headroom for simultaneous speech, card flips and match feedback.
    node.volume = volume * (narration?.paused === false ? 0.55 : 0.85);
    void node.play()?.catch?.(() => { /* pre-gesture play: ignore */ });
  } catch {
    return;
  }
}

export const sfx = {
  tap(): void { play('tap', 0.35); },
  good(): void { play('good', 0.5); },
  wrong(volume = 0.28): void { play('wrong', volume); },
  flip(): void { play('flip', 0.35); },
  win(): void { play('win', 0.6); },
  boing(volume = 0.6): void { play('boing', volume); },
  thunder(): void { play('thunder', 0.45); },
};

import { voiceClip } from './voiceLookup';

// Active speech language for pre-rendered clip lookup. Mandarin and
// Cantonese share written forms ('一' reads yi vs jat), so non-English
// clips are keyed 'lang|text'; English stays keyed by plain text.
let speechLang = 'en';
export function setSpeechLang(l: string): void { speechLang = l; }

// SINGLETON narration element. iOS Safari only lets play() succeed when
// the element has been unlocked by a play() inside a real user gesture.
// We prime a SHARED element on the first gesture and swap .src for every
// subsequent line — later async play()s (from useEffects) then work even
// though they don't happen inside a gesture themselves.
let narration: HTMLAudioElement | null = null;
let fadeTimer: ReturnType<typeof setTimeout> | null = null;

function getNarration(): HTMLAudioElement | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.Audio) return null;
  if (!narration) {
    narration = new window.Audio();
    narration.preload = 'auto';
    narration.volume = 0.76;
    // Clips were synthesized at a gentle read-aloud pace; kids process
    // fine and slow drags — one global knob brings it to natural speed
    // (pitch is preserved by default in modern browsers).
    narration.playbackRate = 1.15;
    // A tiny debug hook (e2e tests count 'playing' events) — free to keep
    // in production, easier than re-wiring instrumentation each debug pass.
    narration.addEventListener('playing', () => {
      const src = narration?.currentSrc ?? '';
      if (src.startsWith('data:')) return; // the silent unlock prime is not narration
      const w = window as unknown as { __kgbAudioDebug?: { playing: number; lastSrc: string } };
      const d = w.__kgbAudioDebug ?? (w.__kgbAudioDebug = { playing: 0, lastSrc: '' });
      d.playing += 1;
      d.lastSrc = src;
    });
  }
  return narration;
}

// Browsers block audio before the first user gesture, so a deep link's
// opening narration would die silently. Remember what we tried to say and
// replay it the moment the kid first touches the screen.
let audioUnlocked = false;
interface PendingNarration {
  language?: string;
  texts: string[];
  onDone?: () => void;
}
let pendingNarration: PendingNarration | null = null;

// 44-byte silent WAV (mono, 8kHz, 0 samples). Loading a real (empty) src
// during the first gesture unlocks the singleton on iOS Safari — after
// that, .src can be swapped and .play() called from anywhere.
const SILENT_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

function primeUnlock(): void {
  const a = getNarration();
  if (!a) return;
  try {
    a.src = SILENT_WAV;
    const p = a.play();
    if (p && typeof p.then === 'function') p.catch(() => { /* fine */ });
  } catch { /* fine */ }
  for (const s of getSfxPool()) {
    try {
      s.src = SILENT_WAV;
      const p = s.play();
      if (p && typeof p.then === 'function') p.catch(() => { /* fine */ });
    } catch {
      continue;
    }
  }
}

if (Platform.OS === 'web' && typeof window !== 'undefined') {
  const onFirstGesture = () => {
    window.removeEventListener('pointerdown', onFirstGesture, true);
    window.removeEventListener('touchstart', onFirstGesture, true);
    window.removeEventListener('keydown', onFirstGesture, true);
    if (audioUnlocked) return;
    audioUnlocked = true;
    // Unlock the singleton element WHILE we're inside the gesture. From
    // now on, .play() from a useEffect works even on iOS Safari.
    primeUnlock();
    if (pendingNarration) {
      const p = pendingNarration;
      pendingNarration = null;
      // Delay one frame so the prime play settles first — some browsers
      // interrupt the just-primed play if we re-set .src within the same
      // task, and swallow the second play() as well. Token-guarded: if the
      // same gesture also navigates (tap the back button, tap a hotspot),
      // the intervening stopNarration/say bumps the token and this stale
      // queue must NOT speak on the wrong screen.
      const t = ++currentToken;
      setTimeout(() => { if (t === currentToken) playSequence(p.texts, p.onDone, p.language); }, 0);
    }
  };
  window.addEventListener('pointerdown', onFirstGesture, true);
  window.addEventListener('touchstart', onFirstGesture, true);
  window.addEventListener('keydown', onFirstGesture, true);
}

// A monotonically-increasing token for say/saySequence calls. Because the
// same singleton element is reused across lines, we can't rely on element
// identity to tell a sequence continuation from a superseding call — we
// tag each call and skip stale continuations.
let currentToken = 0;
let activeSayThen: (() => void) | null = null;

function cancelPendingSayThen(): void {
  if (activeSayThen) {
    const fn = activeSayThen;
    activeSayThen = null;
    fn();
  }
}

function fadeStop(a: HTMLAudioElement): void {
  if (fadeTimer) { clearTimeout(fadeTimer); fadeTimer = null; }
  const step = () => {
    if (a.volume > 0.08) {
      a.volume = Math.max(0, a.volume - 0.12);
      fadeTimer = setTimeout(step, 30);
    } else {
      try { a.pause(); } catch { /* ok */ }
      fadeTimer = null;
    }
  };
  step();
}

/** Fade the current narration out fast (~250ms) — screen switches must
 *  not carry a voice from the previous game. Bump the token so any
 *  in-flight sequence continuation stops chaining. */
export function stopNarration(): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  cancelPendingSayThen();
  currentToken++;
  pendingNarration = null;
  try { window.speechSynthesis?.cancel(); } catch { /* ok */ }
  const a = narration;
  if (!a || a.paused) return;
  fadeStop(a);
}

function playClip(text: string, token: number, onEnded?: () => void, language = speechLang): void {
  if (muted || Platform.OS !== 'web' || typeof window === 'undefined') return;
  const spoken = text.replace(/[\u{FE0E}\u{FE0F}\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/gu, '').trim();
  const clip = voiceClip(spoken, language);
  let finished = false;
  const finish = () => {
    if (finished || token !== currentToken) return;
    finished = true;
    onEnded?.();
  };
  let triedSpeech = false;
  const fallback = () => {
    if (finished || triedSpeech || muted || token !== currentToken) return;
    triedSpeech = true;
    try {
      if (!window.speechSynthesis) { setTimeout(finish, 0); return; }
      const u = new SpeechSynthesisUtterance(spoken);
      u.lang = language === 'ja' ? 'ja-JP' : language === 'cmn' ? 'zh-CN' : language === 'yue' ? 'zh-HK' : 'en-US';
      u.pitch = 1.12;
      u.rate = 1;
      u.onstart = () => {
        if (token !== currentToken) return;
        audioUnlocked = true;
        if (pendingNarration?.texts[0] === text) pendingNarration = null;
      };
      u.onend = u.onerror = finish;
      window.speechSynthesis.speak(u);
    } catch { setTimeout(finish, 0); }
  };
  try {
    window.speechSynthesis?.cancel();
    if (fadeTimer) { clearTimeout(fadeTimer); fadeTimer = null; }
    const a = getNarration();
    if (a) {
      // Whatever plays next (clip OR Web Speech), the previous clip must
      // stop — the fallback path double-played over leftover audio before.
      a.onended = a.onerror = null;
      try { a.pause(); } catch { /* ok */ }
    }
    if (clip && a) {
      // Reuse the singleton: swap .src (already unlocked by the first
      // gesture) instead of new Audio() (which would need unlocking again).
      a.volume = 0.76;
      a.onerror = fallback;
      a.src = `voice/${clip}`;
      a.playbackRate = 1.15;
      a.onended = finish;
      const p = a.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (token !== currentToken) return;
          audioUnlocked = true;
          if (pendingNarration?.texts[0] === text) pendingNarration = null;
        }).catch(error => {
          // Autoplay denial before the first gesture is handled by unlock.
          if (error?.name !== 'NotAllowedError' || audioUnlocked) fallback();
        });
      }
      return;
    }
  } catch { /* Try device speech below. */ }
  fallback();
}

function playSequence(texts: string[], onDone?: () => void, language?: string): void {
  const rest = texts.filter(Boolean);
  if (!rest.length) { onDone?.(); return; }
  currentToken++;
  const myToken = currentToken;
  const step = (i: number) => {
    if (myToken !== currentToken) return;
    if (i >= rest.length) { onDone?.(); return; }
    playClip(rest[i], myToken, () => step(i + 1), language);
  };
  step(0);
}

/** Speak several lines in order (story text, then the spoken choice menu).
 *  Any new say()/saySequence()/stopNarration() supersedes the queue. */
export function saySequence(texts: string[], onDone?: () => void, language?: string): void {
  cancelPendingSayThen();
  const rest = texts.filter(Boolean);
  if (!rest.length) { onDone?.(); return; }
  if (!audioUnlocked && Platform.OS === 'web' && typeof window !== 'undefined' && !muted) {
    pendingNarration = { texts: rest.slice(), onDone, language };
  }
  playSequence(rest, onDone, language);
}

/** Speak lines, then run `done` exactly once — for round advances that
 *  must WAIT for the celebration to finish (a fixed timeout races the
 *  speech and the next round's prompt cuts it off). Guards: muted or
 *  non-web fires after a short beat; a hard cap fires even if the clip
 *  stalls or the sequence is superseded mid-way. */
export function sayThen(texts: string[], done: () => void, capMs = 9000): void {
  let fired = false;
  let cap: ReturnType<typeof setTimeout> | undefined;
  const fire = () => {
    if (!fired) {
      fired = true;
      if (cap !== undefined) clearTimeout(cap);
      activeSayThen = null;
      done();
    }
  };
  cancelPendingSayThen();
  if (muted || Platform.OS !== 'web' || typeof window === 'undefined') {
    cap = setTimeout(fire, 600);
    activeSayThen = fire;
    return;
  }
  cap = setTimeout(() => {
    // A stalled line must not restart over the next question on a
    // delayed media event or the first gesture after a deep link.
    if (activeSayThen !== fire) return;
    activeSayThen = null;
    stopNarration();
    fire();
  }, capMs);
  saySequence(texts, fire);
  if (!fired) {
    activeSayThen = fire;
  }
}

/** Read instructions aloud for pre-readers. Pre-rendered SoTA clips
 *  (Gemini TTS, generated offline) play when available; Web Speech only
 *  covers strings that slipped the generator. */
export function say(text: string, sequence?: string[]): void {
  if (muted || Platform.OS !== 'web' || typeof window === 'undefined') return;
  cancelPendingSayThen();
  currentToken++;
  if (!audioUnlocked) pendingNarration = { texts: sequence ?? [text] };
  playClip(text, currentToken);
}

import React from 'react';

/** Speak `text` whenever it changes; pass null to stay silent. One home
 *  for the narration concern (mute, cadence, future voice tuning). */
export function useSay(text: string | null): void {
  React.useEffect(() => {
    if (text) say(text);
  }, [text]);
}
