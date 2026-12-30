# Kids Game Box · Playthrough report

> For the latest 41-game browser review, see the [full-session field guide](full-sessions.md). This page records an earlier pass.

## TL;DR

**205 automated sessions reached their endpoint, restarted and returned home.** This covers all 40 development menu cards and the hidden Car Mode route. Every game has a new [reviewer checklist](playtest-checklist.html) entry with an observed result, a follow-up test, passing and failing examples, and a place for reviewer notes. Open the downloaded HTML locally to use the controls.

**Prioritize the meaning of scores, the variety of actual questions and the skill taught in each language.** A successful session proves that the tested path can finish. The scripts used answer keys. None of these results measure a child’s accuracy, comprehension or enjoyment.

The live browser failed to start. These runs used the React application from implementation commit b0cfd8c with happy-dom, fake timers, stubbed images, simulated speech callbacks and silent audio. They do not verify the deployed build, artwork, video seams, true timing, pronunciation, screen-reader behavior or touch comfort. Sound strings below describe requests. No listener ratings or child scores are assigned.

## What the second pass changed

| Finding | Evidence | Review decision |
|---|---|---|
| Identical-looking scores differ | After one miss and correction, High or Low and Fast or Slow read 8/8. Same or Different read 7/8 in all five passes across the four language settings. | Label solved rounds and unaided first attempts separately. Check the counter and praise together before interpreting progress. |
| Repetition can hide behind visual variety | At seed 17, Little Sums presented 1 + 1 in all five rounds. At 431 the set included 1 + 2, 1 + 3, 2 + 2 and 3 + 2. Several taps during entry animation did not advance the score. | Log operands and input readiness. Two samples identify a possible issue, not a prevalence estimate. |
| Shortcuts deserve a second board | Seven won five of six Compare rounds in the first set, then never won in the second. In Bells, the same final position appeared five times in the first session and four times in the second. | Repeat before calling a pattern systematic. Probe an unfamiliar example before claiming transfer. |
| Translations can change the learning objective | First Sounds requested “Which one starts with fff?” in English. Other runs requested “哪一个是？” then “青蛙”, “邊個係？” then “青蛙” and “どれかな？” then “かえる”. Letter Hunt changed to kana. | Describe the tested objective for each locale. An English onset task and recognition of a named frog need different evidence. |
| Two gated activities share a path | The opening prompts and response positions aligned in Knock Knock Phonics and Monster’s Missing Letter under matched seeds. Both retained English target prompts in localized sessions. | Test whether the missing word context adds a useful intermediate step. Do not merge on this evidence alone. |
| Completion can be passive | Car Mode reached the end after one start tap and three timed reveals. | Verify an eyes-free child response separately. Retain the hidden route during evaluation. |

## Scope and method

Each pass used Easy, one player and fresh storage for each game. The English passes used reproducible random seeds 17 and 431. Japanese, Mandarin and Cantonese used 17. These represent five functional passes per route, not five different children. Language settings can share content. No claims extend to harder levels, every scene or multiplayer.

The driver opened each card through the actual menu, except Car Mode by direct link. It used game-generated round information and rendered controls to make choices. It intentionally made mistakes on many paths, tried replays or assistance where relevant, checked the win overlay in 37 games and restarted. For Story it followed one Acorn branch to an ending and restarted. Sticker used place, clear, undo and reopen. Music Box used 16 spaced pointer gestures and re-entry. Car Mode completed its timed pack and opened another session. Every route had to return to the menu. In-game timestamps are simulated. Text dumps can include offscreen or visually hidden content.

**Availability.** The three gated cards are Little Escapes and the two reading prototypes. Car Mode has no menu card. No attempt was made to activate the unimplemented Word Family stub. No release gates were changed. A development route passing this check does not clear the separate Escape art failures.

## Game-by-game changes

The result column uses the first English run. Counters are reproduced as progress observations. For each follow-up, the interactive guide provides both a pass example and a reason to flag the game.

| Game | Result | Reflection | New review task |
|---|---|---|---|
| [Spot It!](playtest-checklist.html#spotit) | Displayed 10/10 | A miss kept the score at zero. Ten matches still produced 10/10. That number measures completed matches. | Miss once, then find the shared picture on the opposite card. Count attempts and completions separately. |
| [Find the Difference](playtest-checklist.html#diff) | Displayed 3/3 | A background tap and three Farm regions led to a win. Region IDs alone cannot establish whether an edit is visible. | Hide the answer map. Find each change at phone scale, then tap the same location on each picture. |
| [Hidden Objects](playtest-checklist.html#hidden) | Displayed 3/3 | The Jungle tray led to three finds after a backdrop tap. The checklist needs to cover tray-to-scene transfer. | Find the smallest object, rotate, then tap its edge and a nearby lookalike. |
| [Memory Match](playtest-checklist.html#memory) | Displayed 4/4 | An intentional mismatch preceded four successful pairs. The first two flips can be pure exploration. | Separate first exposure from a return to a previously visible partner. Cover one card with a thumb during the test. |
| [Picture Puzzle](playtest-checklist.html#puzzle) | Solved in 4 swaps | Peek exposed the example before the board was solved. Completing the swap does not demonstrate transfer. | Use Peek, follow both numbered taps, then solve a different swap without help. |
| [Shadow Match](playtest-checklist.html#shadow) | Displayed 10/10 | A wrong silhouette choice was recoverable over ten rounds. Automated selection bypassed visual ambiguity. | Compare fish and butterfly flat, mirrored and rotated at the smallest offered size. Ask which outline detail distinguishes them. |
| [Odd One Out](playtest-checklist.html#oddone) | Displayed 10/10 | One prompt asked which picture was NOT an animal. Missing the negation reverses the task. | Replay at low volume. Ask a second reviewer to describe a different defensible exception before revealing the answer. |
| [Rule Time!](playtest-checklist.html#rules) | Displayed 10/10 | The board required several valid selections under a single instruction, unlike Odd One Out. | Tap a nonmember, then every valid member in reverse order. Repeat the first valid tap. |
| [Sticker Party](playtest-checklist.html#sticker) | 2 stickers restored | Two dresses disappeared on Clear and returned on Undo. Reopening the farm started with a blank scene. | Place two items, move one, clear, undo and reopen. Record what survives each step. |
| [Story Path](playtest-checklist.html#story) | Cozy burrow ending | The Acorn path reached the cozy burrow after Skip and a simulated stall. Restart returned to the opening. | Take one branch normally, with Skip, and after a stalled clip. Compare the final prop, narration and next active choice. |
| [Picture Bingo](playtest-checklist.html#bingo) | Line at 5 marks | A miss repeated the same call. The first completed line ended play before all nine cells were marked. | Miss the first call, repeat an already marked cell, then finish a line. Check which event triggers the win. |
| [Shape Match](playtest-checklist.html#cm-shapes) | Displayed 2/2 | Shape and object cards both spoke the shape name. A shared label can solve the pair without recognizing its outline. | After a spoken match, offer an unfamiliar object with the same outline and no spoken shape label. |
| [Animal Sounds](playtest-checklist.html#cm-animals) | Displayed 2/2 | The pig and rabbit cards requested spoken sound words. Replaying the exposed card did not require a new flip. | Replay the first call before finding its partner. Compare a spoken imitation with a real call on a small speaker. |
| [Mixed Match](playtest-checklist.html#cm-mixed) | Displayed 2/2 | One board combined a shape association and a numeral association. Success on one rule can obscure failure on the other. | Log the first attempt after each change of relation. Look for a plausible cross-category partner. |
| [Music Box](playtest-checklist.html#musicbox) | 16 taps in free play | Sixteen spaced pointer gestures produced note requests in free play. The session has no required ending. | Tap slowly, quickly, then with two fingers. Pause, leave and re-enter. Count attacks separately from decorative effects. |
| [Little Escapes](playtest-checklist.html#escape) | Puppy freed | The development room needed separate reveal and collect actions. Tapping the chest before finding the key gave a clue. | Try the locked chest, reveal and collect the key, use it, collect the bone and finish. Compare every before and after image. |
| [Knock Knock Phonics](playtest-checklist.html#phonicsdoors) | Displayed 6 / 6 | The gated door task used the same opening sound and retry wording as Missing Letter in the seeded comparison. | Present the same sound in both games. Record whether the player uses the whole word, one letter or location. |
| [Monster’s Missing Letter](playtest-checklist.html#missingletter) | Displayed 6 / 6 | Six partial-word problems were recoverable after a miss. The completion count cannot establish whole-word spelling. | After a correct insertion, remove the remaining letters and try constructing the word in Word Builder. |
| [Letter Hunt](playtest-checklist.html#letters) | Displayed 8/8 | A separate Play control and caption switch come before the first scored tile. | Start without reading. Turn captions on then off and replay the same target. Repeat with Japanese kana. |
| [First Sounds](playtest-checklist.html#sounds) | Displayed 8/8 | The English retry repeated an onset, then named the correct picture. Hearing the answer and hearing a phoneme are different tasks. | Record the first sound, retry and confirmation. Switch language and identify whether the target is a sound or a whole word. |
| [Rhyme Time](playtest-checklist.html#rhyme) | Displayed 8/8 | The incorrect picture was named before the rhyme prompt repeated. A distractor can become the most recent spoken word. | Replay after a wrong selection. Ask a fluent reviewer to say both endings and identify the original target. |
| [Word Builder](playtest-checklist.html#spell) | Displayed 4/4 | A wrong letter triggered a spelling sequence before the word was finished. That is substantial help. | Record the first incorrect tile and the amount of the answer spoken. Retry a word with repeated letters. |
| [Listen and Choose](playtest-checklist.html#listenchoose) | Displayed 12 / 12 | A wrong picture and a correction still led to a full 12-item run. The counter can be mistaken for an uninterrupted streak. | Miss, request replay, then correct. Compare total solved, consecutive unaided answers and the next difficulty. |
| [Picture & Word](playtest-checklist.html#cm-picword) | Displayed 2/2 | Grapes and fox each triggered the same spoken name on both halves. A spoken match can mask weak print recognition. | Match with narration, then offer a new printed label without the spoken name. Keep pictures visible. |
| [Picture & Audio](playtest-checklist.html#cm-picspeak) | Displayed 2/2 | Replaying an exposed grapes or fox card repeated the word before the picture match. Immediate choice has no delay like this. | Replay an exposed sound, turn it down with a mismatch and return to its position after another flip. |
| [Colors & Words](playtest-checklist.html#cm-colors) | Displayed 2/2 | Pink and purple shared one small board. A text log cannot establish whether two actual swatches are distinguishable. | Dim the screen, compare the closest pair and check the spoken word against the swatch in each locale. |
| [Letter Match](playtest-checklist.html#cm-letters) | Displayed 2/2 | The X/x and Y/y pairs were followed by a fresh board on replay. Some case pairs are almost scaled copies. | Compare a near-identical case pair with a structurally different one, then change the typeface. |
| [Count With Me](playtest-checklist.html#count) | Displayed 5/5 | A second tap on the first counted object did not produce a third count in a two-object round. A wrong total was recoverable. | Double-tap the first object and use two fingers on the last. Compare spoken ordinals, badges and final quantity. |
| [Number Hunt](playtest-checklist.html#numbers) | Displayed 8/8 | The opening target was zero and a miss was followed by the same prompt. Later rounds switched to a question mark. | Test zero both as the first target and after the demonstration. Replay before choosing. |
| [More or Less](playtest-checklist.html#compare) | Displayed 6/6 | The first explanation named seven and four. Five winning plates contained seven in this run, so a single strategy might appear to work. | Tabulate winning quantities, side, item size and density across two runs. Include a smaller-looking group with more objects. |
| [Number Balance](playtest-checklist.html#balance) | Displayed 5 / 5 | The first total stayed at three while the missing amount changed from two to one. This is a reversal, the only other positive split. | Repeat with a total of five or more and the blank on the same side. Ask for another partition. |
| [Little Sums](playtest-checklist.html#sums) | Displayed 5/5 | All five questions in the first run were 1 + 1 despite changing choices. Early taps during the incoming group also had no effect. | Log operands as well as shuffled options for two sessions. Tap during arrival, then immediately after the final arrival. |
| [Number Dots](playtest-checklist.html#cm-numdots) | Displayed 2/2 | The first board paired three and eight with numerals. Matching a familiar dot pattern can bypass counting. | Rearrange the same quantity and offer a second pattern with similar occupied area. |
| [Han Numbers](playtest-checklist.html#cm-numhan) | Displayed 2/2 | Five and ten each produced identical English speech across the Han and Arabic versions. | Show each representation without the paired voice, then repeat after a language switch. |
| [High or Low](playtest-checklist.html#highlow) | Displayed 8/8 | A replay and one deliberately wrong direction still led to 8/8. With unavailable sound the visual route was necessary. | Run the same pair with sound, with help, and muted. Record first choice, eventual solution and assistance separately. |
| [Melody Bells](playtest-checklist.html#bells) | Displayed 5/5 | The five easy responses alternated two patterns. Replay returned to the input phase. A fixed final position can become a shortcut. | Log the last button touched across two sessions. Interrupt the demonstration and replay before responding. |
| [Echo Beat](playtest-checklist.html#echobeat) | Displayed 6/6 | Six reproduced rhythms finished successfully using generated intervals. Accurate tap count alone cannot establish rhythm learning. | Try one fewer tap, then exactly the right count with incorrect spacing. Compare both corrections. |
| [Steady Beat](playtest-checklist.html#steadybeat) | Displayed 4/4 | Four rounds of eight timed taps passed against a synthetic clock. Perfect test timing says little about device delay. | Compare equally spaced taps shifted late by a fixed amount with taps that progressively slow down. |
| [Fast or Slow](playtest-checklist.html#fastslow) | Displayed 8/8 | A corrected answer still contributed to 8/8. Visual timing supported the silent session. | Test replay, then compare fresh examples with different durations. Cover the pulse on the independent turn. |
| [Same or Different](playtest-checklist.html#samediff) | Displayed 7/8 | One wrong choice followed by correction produced 7/8 at completion. The other listening games showed 8/8 under the same condition. | Apply one identical error pattern in all three games. Ask a reviewer to explain the counter before and after completion. |
| [Car Mode](playtest-checklist.html#carmode) | 3 timed reveals | The hidden route reached All done after the start tap and three timed reveals, without any further input. That is session completion only. | Turn the screen away, stay silent for one prompt and answer the next. Check how a new pack is selected. |

## Reproduce

From the repository root with development dependencies installed, run the opt-in suite. Choose a fresh trace filename for each pass. For a shipping build, the catalog can be smaller. The suite depends on the development fixtures for the named scenes.

```sh
KGB_TRACE=english.json node_modules/.bin/vitest run --config vitest.playthrough.config.ts
KGB_SEED=431 KGB_TRACE=second.json node_modules/.bin/vitest run --config vitest.playthrough.config.ts
for locale in ja cmn yue
do
  KGB_LANG=$locale KGB_TRACE="$locale.json" node_modules/.bin/vitest run --config vitest.playthrough.config.ts
done
```

The trace captures control IDs, selected text and the latest requested narration at checkpoints. It is not a recording. The included offline guide keeps reviewer notes in memory and exports them as text. Use anonymized observations. Do not transfer the automated outcomes into human ratings.
