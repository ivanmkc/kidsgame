# PR review and disposition

This is a review snapshot of the 84 other proposals open alongside [#951](https://github.com/ivanmkc/kidsgame/pull/951). It compares the work to `master` at `29fd737` and the learning branch at `64d17f1` plus its follow-up changes. The rows describe recommended actions, independent of live GitHub state.

For each row, check that the PR head is unchanged before acting. Retain unique regression tests and author credit. When closing equivalent proposals, cite the covering implementation and the relevant check. If a newer commit introduces a distinct change, review that change separately.

## Already covered on master (13)

These can be retired independently of #951. Current behavior and tests take precedence over patch applicability.

| PR | Evidence and action |
| --- | --- |
| [#789](https://github.com/ivanmkc/kidsgame/pull/789) | High Low already calls `saySequence` with the translated prompt and choices on a mid-pick switch. The older patch calls an unimported `say` and duplicates speech. See the pick-phase switch test. |
| [#748](https://github.com/ivanmkc/kidsgame/pull/748) | Steady Beat already sets the final win timer to 1,200 ms and cancels on unmount. The matching tests are in `SteadyBeatGame.test.tsx`. The proposed source hunk adds a second else. |
| [#367](https://github.com/ivanmkc/kidsgame/pull/367) | Same or Different guards input with `lockedRef`. The fast-tap tests cover successful choices, repeated mistakes and replay. |
| [#357](https://github.com/ivanmkc/kidsgame/pull/357) | Spell reads and writes `placedIdsRef` synchronously. Repeated tile IDs and overflow past the last character are ignored. |
| [#344](https://github.com/ivanmkc/kidsgame/pull/344) | Spell uses `useLangEpoch` and verifies that an old praise callback cannot advance the word after a language change. |
| [#331](https://github.com/ivanmkc/kidsgame/pull/331) | Memory speaks the localized card blurb only in solo play. Its picker-to-solo test checks the opening instruction. |
| [#280](https://github.com/ivanmkc/kidsgame/pull/280) | Echo Beat clears `resultTimer` in effect cleanup and stops the active sequence. The retry phase also locks drum input. |
| [#266](https://github.com/ivanmkc/kidsgame/pull/266) | Listen and Choose has synchronous input guards. Its tests cover bursts of correct taps, wrong taps, wobble and celebration. |
| [#265](https://github.com/ivanmkc/kidsgame/pull/265) | The Bells tests exercise final taps, same-tick errors, extra taps beyond the sequence and the retry delay. |
| [#171](https://github.com/ivanmkc/kidsgame/pull/171) | The Bells replay Pressable already has the button role and a localized accessible name. |
| [#146](https://github.com/ivanmkc/kidsgame/pull/146) | First Sounds sets `lockedRef` before praise. The transition and replay tests guard against double advancement. |
| [#140](https://github.com/ivanmkc/kidsgame/pull/140) | High Low already draws both pitch dots and checks `lockedRef` before scoring. See the contour and celebration lock tests. |
| [#18](https://github.com/ivanmkc/kidsgame/pull/18) | All 18 proposed hidden scene IDs, from `haunted_house` through `sky_market`, are in both `tools/gen/scenes_extra.py` and the runtime manifest. Keep the current generated scenes. |

## Covered by the learning branch (62)

Wait until #951 merges with the cited behavior and tests green. Then retire these proposals without replaying their patches. Several patches have different titles and contents.

| PR | Evidence and action |
| --- | --- |
| [#950](https://github.com/ivanmkc/kidsgame/pull/950) | The mixed Concept Match deck visits all eight sources before repeating. Its seeded tests verify distinct concepts and the Japanese language round trip. |
| [#947](https://github.com/ivanmkc/kidsgame/pull/947) | Eight animal pairs are now available. Check the hard-board size and all eight sound translations. |
| [#945](https://github.com/ivanmkc/kidsgame/pull/945) | The Music Box card is visible in `menuCards.ts` and has menu coverage. |
| [#943](https://github.com/ivanmkc/kidsgame/pull/943) | Music Box uses `musicbox.intro` in the opening state. The subtitle test covers that state. |
| [#942](https://github.com/ivanmkc/kidsgame/pull/942) | Fast or Slow locks a wrong pick immediately and releases it on replay or language change. Verify that a second pick cannot bypass feedback. |
| [#939](https://github.com/ivanmkc/kidsgame/pull/939) | Spot It restarts the inactivity delay on a wrong tap, independently of the wrong-tap count. |
| [#928](https://github.com/ivanmkc/kidsgame/pull/928) | Odd One Out disables its prompt while a completed round is locked. Tapping cannot interrupt celebration speech. |
| [#926](https://github.com/ivanmkc/kidsgame/pull/926) | Removed the unused Bingo shout helper and constant. The win overlay handles the celebration. |
| [#901](https://github.com/ivanmkc/kidsgame/pull/901) | Count uses `countLayout` to size critters and position the quiz controls on short landscape displays. |
| [#877](https://github.com/ivanmkc/kidsgame/pull/877) | Bells evaluates the note before filling its progress dot. Incorrect taps leave the last dot unfilled. |
| [#867](https://github.com/ivanmkc/kidsgame/pull/867) | Puzzle returns the trivial permutation for boards of size zero or one. Both sizes have tests. |
| [#849](https://github.com/ivanmkc/kidsgame/pull/849) | Little Sums removed the unused language epoch call. |
| [#848](https://github.com/ivanmkc/kidsgame/pull/848) | Hidden target counts are 3, 5 and 8 before scene caps and the cooperative adjustment. |
| [#842](https://github.com/ivanmkc/kidsgame/pull/842) | Concept Match resolves the deck title and spoken blurb via `DECK_TO_CARD_KEY` and includes the language epoch hook. The diff adds that hook, not a second spoken title. |
| [#839](https://github.com/ivanmkc/kidsgame/pull/839) | Sticker Magic permits a new request for the selected sticker while still excluding other pending requests. |
| [#804](https://github.com/ivanmkc/kidsgame/pull/804) | Shared categories now live at `src/curriculum/iconCategories.ts`. Rules, Odd One Out, Shadow and the silhouette audit use that source. |
| [#798](https://github.com/ivanmkc/kidsgame/pull/798) | Text-only story choices have a separate speaker action. The interaction test verifies playback without navigation. |
| [#793](https://github.com/ivanmkc/kidsgame/pull/793) | Listen and Choose stays mounted on locale change. It regenerates localized choices and preserves the active session and streak. |
| [#788](https://github.com/ivanmkc/kidsgame/pull/788) | Feedback toggles use `aria-pressed` and test their pressed states. |
| [#785](https://github.com/ivanmkc/kidsgame/pull/785) | Escape interaction coverage now exercises a mid-round language switch and stale callback behavior. |
| [#784](https://github.com/ivanmkc/kidsgame/pull/784) | The Letter Hunt in-game caption toggle has a localized accessibility label and an interaction test. |
| [#781](https://github.com/ivanmkc/kidsgame/pull/781) | The refreshed `tools/speech_candidates.json` derives from the current speech dump. The release gate checks the original inventory plus the new localized prompts. |
| [#777](https://github.com/ivanmkc/kidsgame/pull/777) | The SFX path uses primed audio elements. Keep the pool and its sound tests. Include iOS Safari playback in device QA. |
| [#776](https://github.com/ivanmkc/kidsgame/pull/776) | Empty web hashes and the native fallback both route to the menu. |
| [#774](https://github.com/ivanmkc/kidsgame/pull/774) | The same in-game caption switch is covered by #784. Preserve a single control and the localization tests. |
| [#771](https://github.com/ivanmkc/kidsgame/pull/771) | Echo Beat includes a language-switch harness that exercises stale callbacks. |
| [#768](https://github.com/ivanmkc/kidsgame/pull/768) | Number Balance is routed, has three illustrated answer choices, and records feedback in the learning session. |
| [#763](https://github.com/ivanmkc/kidsgame/pull/763) | Steady Beat resets `tapTimesRef` on round start. Its actual patch also keeps the current language in a ref during metronome playback. |
| [#760](https://github.com/ivanmkc/kidsgame/pull/760) | Same or Different retains `displayRound` until the following demo begins. The stem-height test covers the one-second celebration. |
| [#759](https://github.com/ivanmkc/kidsgame/pull/759) | Bells shows Listen during wrong-answer feedback and withholds replay until the demonstration finishes. |
| [#758](https://github.com/ivanmkc/kidsgame/pull/758) | Same or Different defers the final win state until after the last celebration. |
| [#754](https://github.com/ivanmkc/kidsgame/pull/754) | Story clears redo history on scene change and restart. The tests await the choice delay. |
| [#750](https://github.com/ivanmkc/kidsgame/pull/750) | Rhyme makes the prompt a replay button and suppresses it during locked transitions. |
| [#742](https://github.com/ivanmkc/kidsgame/pull/742) | Hidden now gives hitboxes only to checklist items. Other taps shake the scene and repeat the instruction without scoring or passing a cooperative turn. |
| [#741](https://github.com/ivanmkc/kidsgame/pull/741) | Rule Time uses localized category keys, recall instructions and tile feedback. Voice recording is tracked separately under #30. |
| [#738](https://github.com/ivanmkc/kidsgame/pull/738) | Spell rebuilds the board on a difficulty change. The regression test checks the corresponding tile state. |
| [#735](https://github.com/ivanmkc/kidsgame/pull/735) | Number Hunt stops narration on unmount and clears its lock timer. |
| [#733](https://github.com/ivanmkc/kidsgame/pull/733) | First Sounds uses `sounds.ask` in the active language and keeps reusable word clips. |
| [#729](https://github.com/ivanmkc/kidsgame/pull/729) | Count includes a language-switch harness for the count phase, quiz prompt and wrong-answer timer. |
| [#722](https://github.com/ivanmkc/kidsgame/pull/722) | Same or Different removes the unused `replayTimer` and redundant clears. |
| [#718](https://github.com/ivanmkc/kidsgame/pull/718) | Rule Time skips the narration effect during the locked transition. The intro and subsequent prompt follow the active language. |
| [#712](https://github.com/ivanmkc/kidsgame/pull/712) | The Same or Different prompt is conditional on the unlocked pick phase, preserving feedback on a language change. |
| [#708](https://github.com/ivanmkc/kidsgame/pull/708) | Rhyme compares the effective game language with the requested one before showing the fallback banner. |
| [#704](https://github.com/ivanmkc/kidsgame/pull/704) | The diff actually delays Compare victory until praise completes. Its win test covers that. Separately, Odd One Out excludes overlapping intruders as described by the title. |
| [#702](https://github.com/ivanmkc/kidsgame/pull/702) | Story’s Try Again rewinds one step. Start Over still returns to the beginning. The test exercises a two-choice path. |
| [#678](https://github.com/ivanmkc/kidsgame/pull/678) | Music Box uses cover scaling on the parallax layers. The computed-style test checks the rendered image. |
| [#675](https://github.com/ivanmkc/kidsgame/pull/675) | Car Mode requires a start tap and primes audio before the opening sequence. A test checks ordering. |
| [#648](https://github.com/ivanmkc/kidsgame/pull/648) | Shadow clamps the image size to a positive minimum on short displays. |
| [#630](https://github.com/ivanmkc/kidsgame/pull/630) | Sticker release saves the drag displacement even if a pinch interrupted it. The gesture test verifies position changes. |
| [#611](https://github.com/ivanmkc/kidsgame/pull/611) | Puzzle delegates victory speech to `useWinLine` and tests the localized win. |
| [#591](https://github.com/ivanmkc/kidsgame/pull/591) | Bells already updated the score immediately and waited 600 ms. The follow-up now speaks the first instruction, protects transitions and rejects stale narration callbacks. |
| [#578](https://github.com/ivanmkc/kidsgame/pull/578) | Rhyme rebuilds when the difficulty changes even if the effective language stays the same. |
| [#328](https://github.com/ivanmkc/kidsgame/pull/328) | Count guards old speech callbacks and completes an accepted move once on interruption. The app creates a fresh locale session. In-component prompt tests retain an unfinished quiz. |
| [#289](https://github.com/ivanmkc/kidsgame/pull/289) | Spot It Solo labels the end-of-game action Play Again. |
| [#258](https://github.com/ivanmkc/kidsgame/pull/258) | Fast or Slow fills progress dots as notes play. The dot test checks replay and new-board resets independently of the pulse effect. |
| [#196](https://github.com/ivanmkc/kidsgame/pull/196) | Odd One Out locks completed rounds and resets the lock on Play Again. The patch adds replay coverage. |
| [#193](https://github.com/ivanmkc/kidsgame/pull/193) | High Low already covers replay and the full eight-round win. The follow-up checks zero score and Home after Play Again. |
| [#116](https://github.com/ivanmkc/kidsgame/pull/116) | Curriculum words include alternate sounds for bear, bug and airplane. Airplane uses the current A token `aa` rather than O’s `ah`. |
| [#113](https://github.com/ivanmkc/kidsgame/pull/113) | Removed the unused quiz generator. Count, Compare and Sums import inset-aware sprite placement from `src/layout.ts`. All six layout tests moved with it. The quiz suite checks target selection, repeats and answer positions on real Number Hunt rounds. |
| [#110](https://github.com/ivanmkc/kidsgame/pull/110) | Mandarin gameplay separates `yu` from `u`, `ie` from `e` and `zi` from `i`. The listening-contrast test checks the partner sets. Keep #31 open for human review. |
| [#102](https://github.com/ivanmkc/kidsgame/pull/102) | Memory tests now check all three pair counts, localized labels, timer visibility and the first full move. |
| [#2](https://github.com/ivanmkc/kidsgame/pull/2) | Menu details include Shadow and Odd One Out, timer and hint markers, and a pulse that honors reduced motion. Auto follows the active learner. |

## Keep for a separate decision (9)

Each row contains a distinct design choice, tooling change or asset review. Do not mark these delivered solely because #951 ships.

| PR | Evidence and action |
| --- | --- |
| [#840](https://github.com/ivanmkc/kidsgame/pull/840) | The proposed regex change also introduces a new preferred model and a fallback loop in three Python tools. Decide model policy and validate cost, permissions and manifest provenance before adopting it. |
| [#797](https://github.com/ivanmkc/kidsgame/pull/797) | This combines the spoken question and word in Bingo and First Sounds. Compare audio quality and coverage against the reusable clips from #733 before changing the voice inventory. |
| [#751](https://github.com/ivanmkc/kidsgame/pull/751) | The missing-part game is present, but the proposed tilting scale, drag interaction and different tier ranges remain an extension. Decide whether to build them under the part-whole design. |
| [#323](https://github.com/ivanmkc/kidsgame/pull/323) | Echo Beat already uses quantized gaps and a tempo pulse. Compare its relative-tempo grading and short patterns with the proposed full-bar onset model before replacing the timing rules. |
| [#27](https://github.com/ivanmkc/kidsgame/pull/27) | The duration gate and replacement speech are included. The proposal also delays hotspots until narration completes. Test silent play, interruption, replay and speech failure with a bounded fallback before changing immediate access. |
| [#25](https://github.com/ivanmkc/kidsgame/pull/25) | This broader 十三辙 grouping joins sounds that the current listening exercise keeps separate. Ask the native reviewer on #31 to resolve the distinction before changing the corpus. |
| [#21](https://github.com/ivanmkc/kidsgame/pull/21) | The rotoscope pipeline, media, manifest and visual grading changes require a separate review. Compare with #20 and check the supplied sprite boundaries and video provenance. |
| [#20](https://github.com/ivanmkc/kidsgame/pull/20) | The resting-layer tools and clean plates overlap #21. Compare just the unique changes in `rest_layers.py` and `sync_sprite_frames.py` before accepting replacement media. |
| [#19](https://github.com/ivanmkc/kidsgame/pull/19) | Separate game proposal, reviewed by scope only. Require an original game design and cleared art before considering inclusion. |
