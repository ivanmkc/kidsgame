# Kids Game Box · Implementation report

> For the latest 41-game browser review, see the [full-session field guide](full-sessions.md). This page records an earlier pass.

## TL;DR

**Keep the working games. Group the nine matching decks, split music by task and leave the unfinished Word Family card out.** The branch adds separate guided and independent listening, a three-round option, a gentler step up for matching, varied number practice, sticker undo and a way past failed story videos. It preserves game IDs, per-player records, direct links, manual difficulty and parental filters.

**Release status** — Implementation branch only. There is no deployment here. The original [collection review](collection-review.md) remains a snapshot of the earlier build. The changes below are engineering decisions. Their effect on children still needs observation.

**Verification** — 2,610 tests passed across 158 files. TypeScript and Git whitespace checks passed. The test environment uses stubbed images. Separate asset checks used real files. The offline lab passed simulated checks for scaled taps, repeat counting, sticker undo, video controls, water transfer and rotation. Browser control was unavailable, so these checks do not certify the deployed page or its rendering.

**Open items** — 52 dedicated music recordings are missing, the Escape art gate is red, and no physical device, live browser, child study or proficient-speaker review has been completed. The branch uses the existing language-specific speech fallback and keeps Escape out of the default shipping build. No production art or movies were replaced.

## What changed for each activity

“Retain” means the reviewed behavior already exists. It does not imply a child passed the proposed acceptance test. “Trial” identifies a design change whose effect should be measured. All 40 development cards have a route mount test in src/__tests__/app.test.tsx. Release gates reduce the shipping set.

| Game or route | Implementation or disposition | Remaining acceptance check |
|---|---|---|
| Spot It | Retain simultaneous search and the duel. | At the smallest scale compare both players’ ability to identify the shared symbol. |
| Find the Difference | Validate all 90 patches against actual bases. Supply a blind review page per scene. | Check neighboring details and seams. A pixel change alone can be meaningless. |
| Hidden Objects | Verify 230 target rectangles and tray files. Supply randomized tap tests with saved observations. | Compare edge taps in portrait and landscape with the actual game’s padding. |
| Memory | Retain recall scoring only when the partner has been seen. | Check occlusion with real fingers and a second player. |
| Puzzle | After Peek, point to an out-of-place piece and then its destination. Peek counts as help. The player can choose a different swap. | Check that the second cue teaches an unaided swap next time. |
| Shadow | Run all reachable pair comparisons. Include fish and butterfly in the rotation trial. | Retest that near-tie with children before excluding a pair. |
| Odd One Out | Keep exclusion reasoning separate from following an instruction. | A second reviewer should try to justify a different exception. |
| Rules | Retain category-based acceptance and localized recall. | Listen for plausible alternative interpretations of each category. |
| Stickers | One-step Undo restores a placed, moved, rotated, resized, removed or cleared sticker scene, including its previous magic backdrop. Ignore late network results. | Confirm the intended pose after pinching and Undo on a touch screen. Undo is local to this scene. |
| Story | Add Skip, reduced-motion handling and recovery after 3.5 seconds without advancing video. Keep the intended destination on error. | Compare binocular possession and timing using the Acorn trial. |
| Bingo | Mark the hard English board as letter sounds next to its dimensions. Retain other languages’ named-object boards. | Try visually similar calls across a full board. |
| Little Escapes | Hold. The continuity checker reports missing references, plate and sprite defects. | Restore and review all four rooms before any release change. |
| Car Mode | Keep hidden in the menu while preserving the existing route. | Observe an eyes-free start, response, recovery and end. |
| Letters | Use a letter search preview, including kana for Japanese. | Distinguish spoken names from initial sounds. |
| Sounds | Use a dedicated listening and picture cue. Retain English onset work and localized word selection. | Verify names with speakers of each locale. |
| Rhyme | Retain corrected Mandarin finals and run language tests. | Check endings aloud with a proficient listener. |
| Word Family | Withdraw the unimplemented card from selection and settings. Preserve translations. | Reopen only with its own playable construction task and route test. |
| Spell | Show letter assembly. Retain whole-word building. | Check repeated-letter placement and correction on touch screens. |
| Listen and Choose | Distinguish immediate choice from delayed matching. Supply a separate pour/hold action trial. | Try a second container without narration revealing the answer. |
| Phonics Doors | Preserve the release gate and direct development tests. | Compare with Sounds before promotion. |
| Missing Letter | Preserve the same gate and saved word length. | Compare partial completion with Spell for beginners. |
| Numbers | Show numerals instead of unrelated pictures. | Shuffle symbols and retest recognition with fresh quantities. |
| Count | Show the numeral and a corresponding group. Keep the one-count-per-object rule. | Test a rapid repeated tap and simultaneous fingers. |
| Compare | Give each plate its own preview. Vary sprite scale independently of correctness above Easy, constrained by available space. | Observe whether children still use coverage as a shortcut. |
| Balance | Follow the first total with a different split on the same missing side. | Ask for both decompositions using unfamiliar objects. |
| Sums | After correcting a miss, revisit the same total on the next available round with new groups when possible. | For 3 only reversal is possible. For 2 only 1 + 1 is possible. |
| Music Box | Retain expressive play. Suggest Same or Different next. | Listen to the first tap after resuming on phones. |
| High or Low | Show the first pitch shape, level subsequent dots, reveal help on request, error or missing sound. Count assisted success separately. | Compare unfamiliar pairs after a delay and log help separately. |
| Bells | Use a dedicated bell preview. Keep demonstration and input phases. | Confirm replays preserve the target after resuming. |
| Fast or Slow | Suppress the pulse and progress cues on independent turns. Help replays with visual rhythm. | Duration can still be a clue. Test actual speaker timing. |
| Same or Different | Use the music path. Show actual contours for teaching and restore them on help or feedback. Keep independent tracks level. | Verify the two examples and pause are clear with device speech. |
| Steady Beat | Group with performance games, keep pulse practice distinct. | Measure hardware latency separately from drift. |
| Echo Beat | Keep the existing separate count and timing feedback. | Test correct tap count at the wrong rhythm on real hardware. |
| cm-numdots | Vary dot layout on replay. Keep the group inside its card. | Check recognition in an unfamiliar arrangement. |
| cm-numhan | Use a numeral and its Han equivalent on the card. | Verify script naming in context. |
| cm-shapes | Retain the 2, 3, 4 pair limits. Show shape to object association. | Check the outline on new everyday examples. |
| cm-animals | Group with matching and allow replay of exposed audio. | Compare similar calls through a phone speaker. |
| cm-picword | Distinguish print association from spelling. | Verify picture and printed term agree in each language. |
| cm-picspeak | Replay a face-up audio card without flipping a new card or counting another move. | Compare retention against immediate choice. |
| cm-colors | Use color samples on the menu. Keep color vocabulary separate from Bingo. | Test color discrimination and spoken labels. |
| cm-letters | Show upper and lowercase together. Vary the Latin font on replay. | Check confusing letter shapes after the font change. |
| cm-mixed | Keep the mixed deck and its own progress. | Check unique partners and ambiguity across categories. |

## Decisions to verify

- **Matching.** A labeled section groups decks without adding a navigation step. Automatic Medium starts with four pairs on decks normally offering six. Three independent successes among the last four recall observations unlock the larger board. The size is pinned during play. Explicit manual choices and smaller decks keep their limits.
- **Listening.** Full sessions remain the default. The short setting covers the three discrimination games and resets on player switch. After an independent result in the current evidence window, returning short sessions can start unaided. Otherwise fixed demonstrations would make seven independent answers out of eight unreachable. A device reporting a running audio context cannot prove the speaker is audible. Keep the visual help button.
- **Narration.** Existing localized praise replaces claims of perfect hearing or accuracy. Missing or failed recordings can use device speech. Speech errors can advance a queue, timed-out queues are discarded and unavailable Web Audio keeps visual timing. Device speech quality and language support vary.
- **Artwork.** The review lab uses the Unicorn Meadow butterfly because an authored removal patch provides a real empty background. The Candy Shop stool has no corresponding verified clean plate. The trial uses pixel differences, so inspect edges before reuse. The pour/hold schematic and existing Acorn movie are comparison material. No new model output or production-quality cutout is claimed.

## Reproduce the evidence

Use the project’s normal dependency installation, Git LFS assets, Python with Pillow and NumPy, and FFmpeg. The scene pack is optional. Extract the zip and open index.html. Each scene saves an anonymous JSON file on demand. Its rectangles represent authored bounds and do not simulate native hit slop.

```sh
npm test -- --maxWorkers=4 --testTimeout=30000 --reporter=dot
node_modules/.bin/tsc --noEmit
python tools/check_pool_pixels.py
python tools/shadow_confusability.py
python tools/review_lab.py Game-asset-lab.html Scene-review.zip
python tools/voice_review.py Voice-review.html
python tools/gen_voice.py --check-music
python tools/verify_escape_chain.py
```

**Asset results.** All 90 differences clear the project pixel thresholds. The 21 difference and 38 hidden scene images match declared dimensions. The check verifies 90 patch sizes and 230 hidden tray files and bounds. None of 1,260 ordered silhouette comparisons reached 0.85. Fish and butterfly reached 0.848. These are technical checks. The blind review pages collect the missing human judgments.

**Voice review.** The offline page includes all 56 prompt texts plus four shared completion lines, eight actual recordings and a device-speech comparison. Save ratings before closing the tab. All eight MP3s decoded in FFmpeg. The Mandarin completion clip had one decoded sample at 1.065 times full scale. At the 0.85 runtime gain that would be 0.905 if the player preserves floating-point samples. Check the actual device for distortion. No source clip or gain was changed.

| Locale | Bells duration and peak | Shared praise duration and peak |
|---|---|---|
| English | 2.21 s, −1.2 dBFS | 1.78 s, −1.9 dBFS |
| Japanese | 3.10 s, −1.1 dBFS | 2.62 s, −2.1 dBFS |
| Mandarin | 2.52 s, −1.1 dBFS | 2.18 s, 0.0 dBFS |
| Cantonese | 2.26 s, −1.1 dBFS | 2.18 s, −1.8 dBFS |

**Recording gap.** The coverage command compares 14 prompts and a shared completion line per locale with the current voice index and file paths. Four Bells entries and all four completion lines match. The other 52 lack dedicated recordings. Index coverage does not test audio decoding. With project Google credentials, python tools/gen_voice.py --music-only targets missing prompts using the existing Leda workflow. The job checks duration before merging entries. No provider credentials were available here. Audition pronunciation and the transition into the next question in all four languages before releasing any new recordings.

**Escape gap.** The repository lacks several original and intermediate before-scene references for Toy Room, Dragon Cave, Pirate Cove and Rocket Pad. The current checks also flag the pirate net and rocket slot sprite coverage, a pirate net frame drop, and clean-plate problems on the haystack, net, pelican, panel and slot. The later model-assisted duplicate check could not run. Leave the existing release exclusion intact. Never infer visual continuity from a route mounting.

**Field checks.** On 320 × 568, 568 × 320 and tablet, try first launch, a miss, five replays, language switch, background and return, exit and restart. Repeat on Safari and Chrome with device speakers, headphones, mute and unavailable speech. Check onset against visible response, investigate discrepancies above 100 ms and measure rhythm separately. With consent, record independent starts, adult interventions, subsequent unaided accuracy and voluntary return. Compare first tasks in counterbalanced order. Preserve raw counts and avoid personal identifiers.
