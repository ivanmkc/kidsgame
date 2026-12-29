# Scaffolded learning integration

Review of the 84 open pull requests and eight open issues in [ivanmkc/kidsgame](https://github.com/ivanmkc/kidsgame) against master at `29fd737` and the local mastery changes. These are local adaptations. GitHub merge and issue states are unchanged.

See the [per-PR review](pr-wrap-up.md) for follow-up changes and closure recommendations.

## Changes by area

| Area | PRs used in whole or part | Result |
| --- | --- | --- |
| Difficulty and numeracy | #2, #768, #751, #901, #849, #735, #729 | Menu details use the player's suggested or manually selected level for supported cards. Compare leads to Number Balance, then Little Sums. Balance shows quantities and records assisted attempts. Count has a landscape layout and language tests. |
| Matching and categories | #950, #947, #928, #842, #804, #741, #718, #704, #648 | Mixed boards sample eight decks and avoid duplicate concepts. Hard supports eight animal pairs. Rule Time and Odd One Out share localized categories. Shadow sizes stay positive. |
| Literacy and listening | #793, #784, #774, #750, #738, #733, #708, #578, #116 | Letter Hunt has a captions switch. Listen and Choose retains the board across language changes. Rhyme supports replay and handles difficulty changes. Spelling and initial sounds include round and pronunciation fixes. |
| Search, stories and play | #939, #867, #848, #839, #798, #785, #754, #742, #702, #630, #611, #289 | Spot It inactivity restarts after a miss. Hard hidden scenes draw more targets. Tapping an omitted object now triggers a backdrop shake and spoken guidance. Solo play records one miss. Story choices support replay, clean history and one-step retry. |
| Music and interaction | #945, #943, #942, #877, #777, #771, #763, #760, #759, #758, #722, #712, #678, #675 | Restored Music Box on the menu. Added input locks, progress and celebration fixes, sound priming and language-switch tests. Car Mode starts after a tap. |
| Shared systems | #926, #788, #781, #776 | Removed duplicate Bingo shout code, corrected feedback accessibility states, refreshed speech data and aligned fallback navigation with the menu. |

## Issue checks

| Issue | Findings and remaining work |
| --- | --- |
| [#14](https://github.com/ivanmkc/kidsgame/issues/14) | Localized the Rule Time instructions, recall cues and distractor feedback in English, Japanese, Mandarin and Cantonese. |
| [#15](https://github.com/ivanmkc/kidsgame/issues/15) | Little Sums switches the equation and answers together without changing the problem. Hard defaults to Han numerals outside English. |
| [#16](https://github.com/ivanmkc/kidsgame/issues/16) | Night, Sky and Deep already have positive-sized hotspots for every choice on all 11 branching pages each. Added regression tests. Reviewed all 33 overlays against the artwork and moved four misaligned targets in Night and Sky. |
| [#30](https://github.com/ivanmkc/kidsgame/issues/30) | Added missing clips for all category prompts and replaced both sung instructions with speech. Added duration checks and regression tests for locale-specific mappings. See [voice credits](../public/voice-credits.txt). |
| [#31](https://github.com/ivanmkc/kidsgame/issues/31) | Excluded plausible alternate rhymes from distractors. [Review notes](mandarin-rhymes.md) cover 31 words in 12 groups. Native listening review is outstanding. |
| [#32](https://github.com/ivanmkc/kidsgame/issues/32) | Replaced ambiguous silhouettes. All 1,260 comparisons fall below 0.85 with no exceptions. |
| [#33](https://github.com/ivanmkc/kidsgame/issues/33) | Added five illustrated words and translations. Food and things can now fill eight distinct positions alongside the existing animal group. Nature retains repeats. |
| [#34](https://github.com/ivanmkc/kidsgame/issues/34) | Both games are playable in preview. See [assets](reading-assets.md) and [playtest](reading-playtest.md) for the animated rewards, phonics checks and production hold. |

## Speech coverage and release checks

The original release inventory in `tools/speech_lines.json` remains identical to master. The same release check now also requires exact language mappings and files for `tools/learning_speech.json`. That file covers the new reading prompts, localized categories, Rule Time, bells and five new vocabulary entries. Story and escape checks remain mandatory.

The full discovery dump, `tools/speech_candidates.json`, also contains dynamic comparison sentences, spelled words, praise, and other text that can still use browser speech. The audit found 898 distinct candidates without a recording in any language. Browser speech can be unavailable on some devices. Use `python tools/verify_story_audio.py --list-pending` for the backlog. The generator reads that queue. After listening checks, add approved lines with their actual language to the required inventory using the speech dump harness. Run the dump and verify again before shipping.
