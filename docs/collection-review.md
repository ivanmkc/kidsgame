# Kids Game Box | Collection review

> For the latest 41-game browser review, see the [full-session field guide](full-sessions.md). This page records an earlier pass.

[Implementation report and outstanding checks](collection-follow-through.md)

## TL;DR

**Fix the dead Word Family entry first. Keep the six music activities and make them easier to tell apart. Give High or Low a real listening turn after its visual example.** The best immediate investment is helping children reach the right activity and knowing what their success means. Preserve saved progress, links, creative play and parental controls. No evidence here justifies deleting a working game.

- P0 · Word Family is advertised but has no game screen. Hold its card until it can launch. Keep the localization work.
- P1 · The slope of the two High or Low dots gives away every answer. Teach with the slope, offer a hint and keep muted play accessible. Separate supported success from independent listening.
- P1 · Verify prompt delivery. Only 4 of 24 sampled music subtitle/locale combinations had matching dedicated recordings, all Bells. Keep an accessible way through silent rounds.
- P2 · Six music cards have one identical preview. Put a recognizable action on each. Route musical phrase comparison toward pitch and sticker play toward visual matching.
- Next production trial · Extract one prop from an existing scene, then test removal, counting and sticker placement. Keep production art unchanged until validation.

## Scope and confidence

Snapshot [2a1086f](https://github.com/ivanmkc/kidsgame/tree/2a1086f95b324256badd2a4f7e88812bb79e5579). The catalog declares 41 cards with development gates open, including nine concept decks, two conditional reading entries, one conditional escape entry and the Word Family stub. Car Mode adds a hidden route. These 42 decisions cover the source catalog. The ship script can exclude rooms, scenes and reading routes. The README's 19-game headline is a poor inventory.

Evidence includes code, authored translations, existing test cases, asset metadata, five decoded MP3s, two actual thumbnails and six frames of one movie. Browser control failed at startup. No live deployment, device listening, native-language panel or child observation was available. Art observations cover the samples only. NT means untested. No invented enjoyment, mastery, pronunciation or latency scores. This report estimates **design quality / collection value** in broad ranges on a ten-point scale from source evidence. They are triage judgments, separate from the weighted post-playtest scores in the companion checklist. For unavailable activities, quality is NT. 0–2 broken, 3–4 major weakness, 5–6 functional, 7–8 strong, 9–10 exemplary. A high value estimate indicates a hard-to-replace contribution. It does not establish learning outcomes.

## Evidence and action register

### P0 · A beta card returns to the menu

At this snapshot, src/menuCards.ts lists wordfamily. src/components/MenuCard.tsx navigates to the route. App.tsx excludes it from KNOWN and has no corresponding game component. An unknown hash resolves back to the menu. The four-language test in src/__tests__/menuCards.test.tsx verifies copy only. Remove this entry from selectable and parental lists until implemented. Preserve the translation fixtures. Test that all offered routes leave the menu and that unknown links safely return home.

### P1 · High or Low measures more than hearing

In src/games/highlow/logic.ts, the sign of noteB minus noteA determines correctness. Easy starts at an octave and narrows to nine semitones. Medium steps 7 → 5 → 4 and hard uses 3. These are meaningful differences. HighLowGame.tsx renders opposite 20-pixel vertical offsets even before the first sound. A child can follow the shape to the matching arrow. The corrective replay is useful, and the current session logic already records misses. The remaining problem is a correct first tap made with an always-visible clue.

1. Open a fresh Easy session. Preserve an initial visible example. The 400 ms delay plus two two-beat sounds at 80 BPM plus a 50 ms scheduling offset gives a nominal 3.45 s before the prompt. This is a code estimate.
2. On a fresh independent turn compare both directions before and during playback. Both dots should share a baseline until a hint, feedback or completion. A plain replay should repeat the same pair.
3. Keep a large visual help control for a device with volume down. Automatically support muted or unavailable audio. Keep visual help through a retry. A supported answer earns progress without being credited as independent pitch identification.
4. Capture a missed answer and a correct answer after help. “Great ears! You heard every note!” is too strong for a silent run. Prefer a completion line such as “You finished all the rounds!” with a verified recording in each locale.
5. Compare unfamiliar pairs after a later visit and report unaided accuracy, replay rate and help use separately. With two choices, a few lucky taps are weak evidence.

The app already adapts future sessions in src/curriculum/mastery.ts. The board pins its difficulty. Automatic progression uses a recent evidence window, including support. Check that a visual-only player can still choose levels and is never forced to hear audio.

### P1 · Audio and localization

Compared exact localized strings for shell.{highlow,bells,echobeat,steadybeat,fastslow,samediff}.sub with src/assets/voice.ts for en, cmn, yue and ja. Only Bells had four dedicated hits. All 12 combinations of music.listen, music.high and music.low lacked dedicated entries. All four win.highlow lines had entries. The subtitle check measures recording coverage, not how often those strings are spoken. src/sound.ts uses browser speech synthesis on a miss and may stay silent if unavailable. An index hit does not verify delivery.

| Decoded source | Duration | Mean dBFS | Peak dBFS |
|---|---:|---:|---:|
| Tap | 0.05 s | −16.1 | −0.7 |
| Wrong | 0.13 s | −16.4 | −1.3 |
| Good | 0.34 s | −11.4 | −0.9 |
| Bells English prompt | 2.21 s | −16.9 | −1.2 |
| High or Low English win | 4.25 s | −15.4 | −0.1 |

FFmpeg volumedetect on the repository files. Voice IDs 57ccc6b47fb29251 and d708add1cd5d00cc. Short-clip mean levels are sensitive to silence. Runtime gains differ and narration uses 1.15×. These are neither LUFS nor listening safety measurements. Audition the success-to-question transition before changing gain. Verify iOS Safari and Android Chrome, low-volume speaker and headphones, direct link, five rapid replays, mid-error language change, background/resume and exit. Reject stale speech, clipped educational words and silent impossible turns. Measure first visible change minus sound onset. Investigate over 100 ms on ordinary cues and over 200 ms urgently. Rhythm timing needs a separate device-latency test.

### P2 · Choice, art and navigation

src/components/MenuPreviews.tsx shows the same notes, bell, drum and heart for six activities. Four generic preview keys also reuse picture-game illustrations for many letter and number tasks. A testable first change is distinct music silhouettes. Compare two unlabeled cards at real phone size and record wrong turns. Next, use quantities for Count, two baskets for Compare and a missing part for Balance. Preserve direct routes even when grouping.

Same or Different compares musical phrases. It already appears under music but src/curriculum/path.ts places it between Sticker and Shadow. Try Music Box → Same or Different → High or Low → Bells and Sticker → Shadow. Preserve manual exploration and verify no cycles or hidden destinations.

## Decisions by activity

Each row gives the route, provisional design/value bands, closest overlap, decision and the next test. The first phrase after the decision identifies the distinguishing task. Test proposals are hypotheses. Source anchors are src/games/{route} except rhymegame, shared conceptmatch and the menu-only stub.

### Observation, reasoning and creative play

| Route | Design / value | Neighbor | Decision and next acceptance check |
|---|---|---|---|
| spotit | 7–8 / 7–8 | memory | Keep simultaneous search. Check shared symbols at the smallest scale and in two-player mode. |
| diff | 7–8 / 7–8 | hidden | Keep change detection. Blind-review every edited region and reject unintended changes outside masks. |
| hidden | 7–8 / 7–8 | diff | Improve target search. Check the tray against crowded scenes and edge taps after rotation. |
| memory | 7–8 / 7–8 | cm-mixed | Keep identical-pair recall. Check pair visibility before classifying a recall error. |
| puzzle | 7–8 / 9–10 | memory | Keep spatial reconstruction. Demonstrate a two-tile swap and verify the peek counts as help. |
| shadow | 5–6 / 7–8 | cm-shapes | Improve silhouette recognition. Inspect hardest mirrored and rotated silhouettes in monochrome. |
| oddone | 7–8 / 7–8 | rules | Keep exclusion reasoning. Ask a second reviewer to propose another defensible exception. |
| rules | 7–8 / 7–8 | oddone | Keep rule-following. Test that every member of a spoken category is accepted. |
| sticker | 7–8 / 9–10 | story | Expand open-ended creation. Confirm undo and replay preserve intentional work. |
| story | 7–8 / 9–10 | escape | Expand choice consequences. Check the final frame against the next hotspot and test video failure. |
| bingo | 5–6 / 7–8 | listenchoose | Keep board search if players track earlier calls. Test duplicate-looking targets. |
| escape | NT / 7–8 | story | Hold release until room continuity passes. Check a removed prop never remains baked into the background. |
| carmode | NT / 7–8 | bingo | Keep hidden during rework. Verify a screen-free turn end to end with no glance required. |

### Language and literacy

| Route | Design / value | Neighbor | Decision and next acceptance check |
|---|---|---|---|
| letters | 7–8 / 7–8 | sounds | Keep symbol recognition. Check letter name versus sound instructions and Japanese kana prompts. |
| sounds | 7–8 / 7–8 | listenchoose | Differentiate English onset work from localized whole-word matching. Check picture names with native speakers. |
| rhyme | 5–6 / 7–8 | sounds | Keep ending-sound discrimination. Recheck the Mandarin finals flagged in the older clarity audit with a proficient speaker. |
| wordfamily | 0–2 / NT | rhyme | Withdraw the card. Reintroduce only with a playable word-construction task and route test. |
| spell | 7–8 / 7–8 | missingletter | Keep whole-word construction. Verify repeated letters can be placed and corrected. |
| listenchoose | 7–8 / 9–10 | cm-picspeak | Keep immediate comprehension. Try verb pairs with unfamiliar props and no board-memory demand. |
| phonicsdoors | NT / 5–6 | sounds | Incubate behind existing release gate. Compare phoneme identification against Sounds before promoting. |
| missingletter | NT / 5–6 | spell | Test as guided spelling practice. Keep independent access if partial completion helps beginners. |

### Numbers

| Route | Design / value | Neighbor | Decision and next acceptance check |
|---|---|---|---|
| numbers | 7–8 / 7–8 | cm-numdots | Keep numeral recognition. Recheck with shuffled symbols and fresh quantities. |
| count | 7–8 / 9–10 | numbers | Keep one-to-one counting. A rapid second tap on a counted object must never create another item. |
| compare | 7–8 / 7–8 | count | Keep relative quantity. Vary spacing and object size so occupied area cannot reliably decide. |
| balance | 7–8 / 9–10 | sums | Keep missing-part reasoning. Demonstrate two different ways to make the same total. |
| sums | 7–8 / 7–8 | balance | Keep combining groups. Retry the same total with a different decomposition. |

### Music

| Route | Design / value | Neighbor | Decision and next acceptance check |
|---|---|---|---|
| musicbox | 7–8 / 9–10 | bells | Keep expressive play. Verify taps produce immediate notes after resume and a natural ending. |
| highlow | 3–4 / 7–8 | fastslow | Improve pitch assessment. Preserve guided and silent paths, hide predictive slope on independent trials. |
| bells | 7–8 / 7–8 | musicbox | Keep melodic recall. Clearly separate demonstration from input and repeat the same target. |
| fastslow | 5–6 / 7–8 | highlow | Group listening activities. Test tempo without giving away speed through the picture alone. |
| samediff | 5–6 / 7–8 | highlow | Reposition phrase comparison. Ensure the gap and labels clarify which two examples to compare. |
| steadybeat | 5–6 / 7–8 | echobeat | Keep pulse maintenance. Check drift and device delay separately from pacing skill. |
| echobeat | 7–8 / 7–8 | steadybeat | Keep rhythm reproduction. Distinguish correct tap count with inaccurate timing from a missing tap. |

### Concept decks

Share the engine and consider a family picker while keeping curriculum deep links, parental controls and per-deck records. Test with the same two tasks before adding a navigation layer.

| Route | Design / value | Neighbor | Decision and next acceptance check |
|---|---|---|---|
| cm-numdots | 7–8 / 7–8 | numbers | Group numeral–quantity association. Vary dot arrangement. |
| cm-numhan | 5–6 / 7–8 | cm-numdots | Keep a specialized numeral representation. Verify script names and language context. |
| cm-shapes | 7–8 / 7–8 | shadow | Group shape transfer. Try unfamiliar everyday objects with an unambiguous outline. |
| cm-animals | 5–6 / 7–8 | listenchoose | Group sound association. Test similar calls on a phone speaker. |
| cm-picword | 5–6 / 7–8 | spell | Keep early reading association. Check that picture naming matches the displayed word. |
| cm-picspeak | 5–6 / 5–6 | listenchoose | Retain if delayed recall adds value. Replay without revealing other cards. |
| cm-colors | 5–6 / 5–6 | bingo | Group color vocabulary. Check distinguishability and localized color names. |
| cm-letters | 5–6 / 5–6 | letters | Group letter pairs. Test a fresh font after practice. |
| cm-mixed | 7–8 / 7–8 | memory | Keep as advanced switching. Verify exactly one valid partner per card across categories. |

## Art and motion evidence

The development manifest has 21 difference scenes, 38 hidden scenes, 48 stories and four escape rooms. Shipping filters narrow this set. Samples below are source assets. Their small size is useful for a menu recognition test.

![Unicorn scene with river, rainbow, butterfly and wand](../assets/game/diff/unicorn_base_thumb.jpg)

The rainbow and pale river separate large regions. The bluebird near the right fence and small butterfly at lower left are better candidates for precise difference testing than the thin diagonal wand. Check touch tolerance around transparent areas and scale down before accepting regenerated props.

![Candy shop thumbnail with repeated jars and bright awning](../assets/game/hidden/candyshop_thumb.jpg)

The awning and red stool make memorable landmarks. The many near-identical glass jars increase search difficulty. Use a distinctive silhouette in beginner trays and ask a second reviewer to identify every plausible match at phone size.

[Acorn action clip](../public/story-video/acorn_a_0.mp4) · Six sampled frames show the puppy crossing from pumpkin to binoculars. The leaf pile and basket remain recognizable. Check when the object leaves the ground and whether the next actionable scene preserves possession. Six frames cannot establish continuity between samples.

## Portfolio decisions and newer production options

**Worked comparison.** For High or Low against Fast or Slow, illustrative similarities on 0–4 are 1,3,4,4,2,3,3,3,4 across objective, cognition, action, audience, content, interface, theme, progression, context. Weights 25,15,20,10,5,5,10,5,5 yield 70%. That warrants shared presentation. Pitch and tempo need separate records. A counting reskin at 96.25% could become a content choice. Car Mode warrants independent access if it delivers effective eyes-free interaction. The larger opportunity is fewer competing choices with the same number of distinct skills. Verify a picker reduces wrong selections before grouping the nine decks.

1. **Cutouts.** The project already generates art. [Layer decomposition and object segmentation](https://ai.google.dev/gemini-api/docs/image-generation) can reduce manual cutting and repainting. Extract the stool from the shop, inspect its restored background, then toggle it in code. Reject ghost pixels, unrelated changes, doubled targets and stale hitboxes after resize. Compare accepted assets per production hour against a manual cutout.
2. **Story continuity.** The [existing pipeline](STORYBOOK_PIPELINE.md) starts a silent clip on a scene and crossfades. [Endpoint-guided video](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/video/generate-videos-from-first-and-last-frames) could end on the approved next frame. Try one binocular transition. Compare seams, altered props, time to next tap and bytes. Always allow a direct jump to the ending still. Confirm model access before spending.
3. **Verb learning.** Show “pour” versus “hold” with identical props and background, then test a different container. Keep existing pictures if clips delay the answer without improving transfer. Keep localized voice separate and reject unintended generated audio.
4. **Musical motion.** Reuse a neutral listening pose across up and down. Drive educational timing from code. Test the bird concept only if the child can still answer from audio on a fresh pair. A decorative movie earns no educational credit.

## Verification and release plan

Record a build, language, age band, viewport and input device. Capture one cold start, one miss, one replay, a language switch, exit and restart. On compact phones test 320 × 568 and 568 × 320 plus tablet. Aim for 64 logical pixel primary controls and immediate visible feedback within 100 ms. Record physical-device exceptions. Run each locale with proficient listeners. Require zero advertised dead routes, impossible turns, wrong educational answers or unsafe exits. Verify parents can still hide suggested games.

With consent, compare the same first two tasks in counterbalanced order. Track time to deliberate first tap, adult interventions, independent second round, later transfer and voluntary return. Proposed pilot criterion is 8/10 independent starts. Report raw counts and uncertainty. Use only anonymized notes. Keep creative activities free of accuracy scoring. No child validation is claimed here.

**Evidence trail.** See [prior question audit](question-clarity-audit.md), [historical music review](musicgames-ux-audit.md), [curriculum](curriculum.md), [routing](../App.tsx), [catalog](../src/menuCards.ts), [mastery](../src/curriculum/mastery.ts), [playback](../src/sound.ts) and [High or Low](../src/games/highlow/HighLowGame.tsx). Historical issues are retest prompts. A passing happy-dom test uses stub images and does not certify the artwork, actual audio output or child experience.

## Appendix · Compare the actual difficulty ranges

These are English menu details obtained by calling difficultyDetail at each tier with the image registry stubbed. A dash means the menu omits a tier detail. The first neighbor is the closest comparison in the decision table. The others are useful controls for skill, interaction or context. Open the linked name to inspect the game source.

**Where to look first**

- Most concept decks move from two to six pairs. That triples the number of cards in one step. Pilot a four-pair bridge for children who stall and compare turns to first match. Shape Match already steps from two to three to four.
- Picture Bingo changes from 4 × 4 named objects to 3 × 3 phonics in English. Other languages move to 5 × 5 named objects. Label the type of challenge alongside the board size.
- High or Low, Fast or Slow and Same or Different each use 8, 10 and 12 rounds. Pilot a shorter listening sampler without removing direct access to the full exercises.
- The written curriculum spans ages 3–7. Use ages 2–3 as a separate assisted discovery cohort. Keep older children’s reading and rhythm challenges available.

| Activity | Easy | Medium | Hard | Three comparisons |
|---|---|---|---|---|
| [Spot It!](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/spotit) | 10 rounds | 12 rounds | 14 rounds | Memory Match, Hidden Objects, Rule Time! |
| [Find the Difference](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/diff) | Find 3 💡 | Find 4 ⏱ | Find 4 ⏱ | Hidden Objects, Spot It!, Shadow Match |
| [Hidden Objects](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/hidden) | Find 3 💡 | Find 5 💡 ⏱ | Find 8 ⏱ | Find the Difference, Spot It!, Little Escapes |
| [Memory Match](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/memory) | 4 pairs | 6 pairs | 8 pairs | Mixed Match, Animal Sounds, Picture Puzzle |
| [Picture Puzzle](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/puzzle) | 3 × 2 | 3 × 3 | 4 × 3 | Memory Match, Find the Difference, Shadow Match |
| [Shadow Match](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/shadow) | 3 tiles | 4 tiles ↻ | 5 tiles ↻ | Shape Match, Odd One Out, Find the Difference |
| [Odd One Out](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/oddone) | 4 tiles | 6 tiles | 9 tiles | Rule Time!, Shadow Match, Mixed Match |
| [Rule Time!](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/rules) | 6 tiles | 8 tiles | 9 tiles | Odd One Out, Memory Match, Picture Bingo |
| [Sticker Party](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/sticker) | — | — | — | Story Path, Picture Puzzle, Music Box |
| [Story Path](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/story) | — | — | — | Little Escapes, Listen and Choose, Car Mode |
| [Picture Bingo](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/bingo) | 3 × 3 | 4 × 4 | 3 × 3 | Listen and Choose, Picture & Audio, Car Mode |
| [Little Escapes](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/escape) | — | — | — | Story Path, Hidden Objects, Picture Puzzle |
| [Car Mode](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/carmode) | hidden | hidden | hidden | Picture Bingo, Listen and Choose, Story Path |
| [Letter Hunt](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/letters) | 6 tiles | 8 tiles | 8 tiles | First Sounds, Letter Match, Word Builder |
| [First Sounds](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/sounds) | 3 tiles | 4 tiles | 6 tiles | Listen and Choose, Rhyme Time, Knock Knock Phonics |
| [Rhyme Time](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/rhymegame) | 3 tiles | 4 tiles | 5 tiles | First Sounds, Word Family, Knock Knock Phonics |
| [Word Family](https://github.com/ivanmkc/kidsgame/blob/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/menuCards.ts) | held | held | held | Rhyme Time, Word Builder, Monster’s Missing Letter |
| [Word Builder](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/spell) | 4 rounds | 5 rounds | 6 rounds | Monster’s Missing Letter, Letter Hunt, Picture & Word |
| [Listen and Choose](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/listenchoose) | 12 rounds | 12 rounds | 12 rounds | Picture & Audio, First Sounds, Picture Bingo |
| [Knock Knock Phonics](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/phonicsdoors) | — | — | — | First Sounds, Letter Hunt, Monster’s Missing Letter |
| [Monster’s Missing Letter](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/missingletter) | — | — | — | Word Builder, Knock Knock Phonics, Word Family |
| [Number Hunt](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/numbers) | 0–5 | 0–9 | 0–20 | Number Dots, Count With Me, Han Numbers |
| [Count With Me](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/count) | 1–5 | 4–8 | 6–10 | Number Hunt, Number Dots, More or Less |
| [More or Less](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/compare) | 1–7 | 1–9 | 3–10 | Count With Me, Number Balance, Number Hunt |
| [Number Balance](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/balance) | 3–5 | 3–7 | 3–10 | Little Sums, More or Less, Count With Me |
| [Little Sums](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/sums) | 2–5 | 2–7 | 2–10 | Number Balance, Count With Me, More or Less |
| [Music Box](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/musicbox) | — | — | — | Melody Bells, Steady Beat, Sticker Party |
| [High or Low](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/highlow) | 8 rounds | 10 rounds | 12 rounds | Fast or Slow, Same or Different, Melody Bells |
| [Melody Bells](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/bells) | 5 rounds | 6 rounds | 8 rounds | Music Box, High or Low, Echo Beat |
| [Fast or Slow](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/fastslow) | 8 rounds | 10 rounds | 12 rounds | High or Low, Same or Different, Steady Beat |
| [Same or Different](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/samediff) | 8 rounds | 10 rounds | 12 rounds | High or Low, Fast or Slow, Memory Match |
| [Steady Beat](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/steadybeat) | 4 rounds | 5 rounds | 6 rounds | Echo Beat, Music Box, Fast or Slow |
| [Echo Beat](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/echobeat) | 6 rounds | 8 rounds | 10 rounds | Steady Beat, Melody Bells, Music Box |
| [Number Dots](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/conceptmatch) | 2 pairs | 6 pairs | 8 pairs | Number Hunt, Count With Me, Han Numbers |
| [Han Numbers](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/conceptmatch) | 2 pairs | 6 pairs | 8 pairs | Number Dots, Number Hunt, Picture & Word |
| [Shape Match](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/conceptmatch) | 2 pairs | 3 pairs | 4 pairs | Shadow Match, Picture Puzzle, Odd One Out |
| [Animal Sounds](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/conceptmatch) | 2 pairs | 6 pairs | 8 pairs | Listen and Choose, Picture & Audio, Memory Match |
| [Picture & Word](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/conceptmatch) | 2 pairs | 6 pairs | 8 pairs | Word Builder, Listen and Choose, Picture & Audio |
| [Picture & Audio](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/conceptmatch) | 2 pairs | 6 pairs | 8 pairs | Listen and Choose, Picture & Word, Picture Bingo |
| [Colors & Words](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/conceptmatch) | 2 pairs | 6 pairs | 8 pairs | Picture Bingo, Picture & Word, Mixed Match |
| [Letter Match](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/conceptmatch) | 2 pairs | 6 pairs | 8 pairs | Letter Hunt, First Sounds, Memory Match |
| [Mixed Match](https://github.com/ivanmkc/kidsgame/tree/b060bf66b7b211f178cfd76450e14d8ab2aa5d87/src/games/conceptmatch) | 2 pairs | 6 pairs | 8 pairs | Memory Match, Rule Time!, Colors & Words |
