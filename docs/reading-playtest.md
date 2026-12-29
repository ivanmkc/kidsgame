# Reading games acceptance

Both beta games are available from the Words section of local and review builds. The production export in `tools/ship.sh` sets `EXPO_PUBLIC_HOLD_READING=1` so the cards and both deep links stay unavailable until audio and device sign-off.

| Check | Expected behavior |
| --- | --- |
| Menu | Choose 2, reload, then open `#/phonicsdoors` and `#/missingletter`. Both use two letters. Switch between 1, 2 and 3 without unlocking levels. |
| Parent controls | Hide one game, then both. Only visible games may open via a deep link. The count picker disappears when both are hidden. |
| Language and difficulty | Switch UI language during a round. The target, score and choice order remain stable. Spoken sound or word prompts stay in English. Change global difficulty and verify the selected count stays fixed. |
| Retry | Tap a wrong choice, then immediately tap another. Only the first choice reacts. After 400 ms the same round allows a new attempt. Replay repeats the prompt. |
| Success | A correct choice shows the completed word, awards one point and plays one reward. Repeat on all six rounds. The overlay waits for the sixth reward. Replay starts at zero. |
| Motion | Check dance, bubbles and hair rewards. Reduced motion retains the word and character for reading with no door rattle or bouncing. |
| Small screens | Check 390×844, 844×390, 768×1024 and 1024×768. Keep all three choices, replay and Home visible. |
| Audio | Test muted entry, first gesture, replay and a cache miss. Blocked audio must leave the same round playable. Listen to every prompt at the actual playback speed before enabling production. |
| Navigation | Leave during a retry and during a reward. Return with browser navigation. No old reward or speech should fire. |

## Required release checks

Record an iPad Safari pass for both games at all three lengths, including rotation, first tap audio and replay. Native audio is outside the web release. Record the English phoneme listening review separately. Enable production only after these checks pass.

## Repeat the automated checks

Serve an Expo review export under its configured `/kidsgame/` prefix. With Python Playwright and Chromium installed, run the following command against your own loopback server.

```sh
python tools/check_reading.py http://localhost:3000/kidsgame/ --output /tmp/reading-captures
```

Pass `--chromium` with a local executable path when using a system browser. The script opens a clean context, exercises parent controls and all six combinations of game and length, and captures the layouts and reward frames. It cycles through candidate answers to test retry and progression. It cannot evaluate spoken sounds.

## Review build results

Chromium 156.0.8078.79 on Linux completed all 36 challenges, the win screens and replay at lengths 1, 2 and 3 in each game. The run covered 20 rapid taps per choice, a language switch within each game, muted entry followed by unmute, replay, normal motion and reduced motion. The layout check kept Home, replay and choices inside all four viewports. Reload preserved the selected length. Hiding one or both games behaved correctly. The browser reported no uncaught page exceptions. The unshipped Expo export returned 404 for the existing service-worker registration because the shipping script installs that worker separately.

This check used an automated player and a local export. It did not validate recorded audio quality, offline behavior, iPad Safari or learning outcomes.
