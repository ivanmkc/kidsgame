# 41-game playroom review

[Design guide](playroom-design.md) · [Implementation notes](playroom-implementation.md) · [Browser tests](browser-av.md)

## TLDR

All 41 activities reached a defined endpoint and restarted in automated Chromium sessions on the full web export from `a307bfb` after the fixes. Thirty-seven used a win screen. Story Path used an ending, Car Mode used a pack, Music Box used a 43-tap sequence and Sticker Party used placement, undo and replacement.

This count is separate from the public catalog. The public menu offers 37 games. Car Mode is link-only. Two reading betas await human phoneme and iPad Safari checks. Little Escapes is held for artwork review. The review export retains all 41.

### Release checks

- [GitHub Pages deployment](https://github.com/ivanmkc/kidsgame/actions/runs/52978162011) served `a307bfb-1798726121`. Chromium opened the 37 menu games and [Car Mode](https://ivanmkc.github.io/kidsgame/#/carmode). The 41 complete playthroughs used the full local export.
- Live [High or Low](https://ivanmkc.github.io/kidsgame/#/highlow) advanced to 1/8 on a touch. The moving bird required a coordinate tap after the test runner timed out waiting for it to stay still. Live High or Low, Count With Me and Word Builder also produced sound.
- On the sampled 320 × 568 hard rounds, the shortest side of a Word Builder key increased from 28 to 53 CSS pixels. The smallest Spot It! symbol went from 33 to 44, Count With Me animals from 38 to 44, and the Little Escapes pen from 42 to 44. Deals varied between captures.
- The initial Echo Beat repeat timed out. The test used the drum animation container, which remains visible through playback. Waiting on the actual button’s enabled state allowed the script to follow each demo with a response.
- TypeScript passed. All 2,665 tests passed across 162 files. The other checks below include evidence from intermediate revisions.

## What changed in each game

The actions below follow the guide's test of a toy, a gesture and a consequence. Success uses a star, selection a check, and retry a curved arrow. These symbols supplement game-specific cues. Common changes include legible action colors, a double keyboard outline, polite progress updates and a win dialog that prevents input reaching the board. Reduced motion keeps a functional beat or revealed state while dropping decorative movement.

| Activity | What the player does | Correction and review focus |
| --- | --- | --- |
| Spot It! (`spotit`) | Turn the two discs into one visual search. | Re-dealt crowded rings in short rows with separate hit areas. Check the common icon near both rims. On a small two-player table use at most four symbols per disc. |
| Shadow Match (`shadow`) | Match an outline without depending on color. | A missed silhouette now gets a curved arrow. A solved object gets a star while the outline remains available for comparison. |
| Hidden Objects (`hidden`) | Move from a sample to its location. | Keep touch padding inside the scene and split it between neighbors. Ring the original detail, then remove it from the keyboard sequence. |
| Find the Difference (`diff`) | Compare corresponding places in the two pictures. | The farm duck and rabbit had competing touch areas. Keep the ring aligned to the art, independent of the padded target. Found differences become inactive on both sides. |
| Picture Puzzle (`puzzle`) | Swap two pieces without dragging. | Show a corner check on the first tile even after focus moves. Keep the separate numbered swap help. Test deselection as well as swapping. |
| Memory Match (`memory`) | Recall the two matching images. | Conceal face content from accessibility APIs until the flip. The replay now reads the revealed name. The old replay compared the identical card backs. |
| Shape Match (`cm-shapes`) | Connect a geometric outline and a familiar object. | Keep the shape and its matching object off the reverse. Check the partner aid after a flip. The switch now conveys its on or off state. |
| Colors & Words (`cm-colors`) | Connect a swatch to its written name. | Give pale swatches a dark edge and budget text width for the color name. Offer the optional partner symbol for a second cue. |
| Letter Match (`cm-letters`) | Connect uppercase and lowercase forms. | Keep large single glyphs and conceal the case before a flip. A pressed state now distinguishes revealed cards from available ones. |
| Number Dots (`cm-numdots`) | Relate a numeral to a set of dots. | Keep the dots concealed until the flip. Make the alternate pair cue available without changing the count or the face-down artwork. |
| Han Numbers (`cm-numhan`) | Connect Han numerals with Arabic digits. | Reserve full character width for Han glyphs. Preserve the same interaction for a two-digit numeral and its partner. |
| Animal Sounds (`cm-animals`) | Pair an animal with its sound. | Keep the quiet picture substitute on the revealed side. A closed card no longer exposes its nested animal name. Give replay at least 44 pixels. |
| Picture & Audio (`cm-picspeak`) | Connect a spoken name to its picture. | Fit optional captions to the card and report their toggle state. Check a face-up audio prompt and quiet-mode image independently. |
| Picture & Word (`cm-picword`) | Match print to a recognizable image. | Budget long words by glyph width on small cards. The deck keeps a uniform reverse and offers an optional partner symbol. |
| Mixed Match (`cm-mixed`) | Change matching rules across one deck. | Expose the state of the shared symbol aid. The symbol appears on revealed cards only. Check distinct pairings before replay. |
| Listen and Choose (`listenchoose`) | Choose the picture named by the voice. | Mark a miss on the picture and show a star on the correct choice. Expose caption state before play and in the round. |
| Letter Hunt (`letters`) | Identify the requested letter on a wooden block. | Carry the retry mark and result on the block. Keep the prompt stationary. Report the caption setting when the child returns. |
| Knock Knock Phonics (`phonicsdoors`) | Choose a letter by its sound. | Distinguish a wrong door from the opening door with symbols. Keep the answer locked during the reveal. Remains a reading beta. |
| Monster’s Missing Letter (`missingletter`) | Fill the missing position in the word. | Mark the submitted letter, keeping the gap visible through a miss. The monster reaction belongs to the solved word. Remains a reading beta. |
| First Sounds (`sounds`) | Choose a word by its initial sound. | Use a replay arrow on a missed picture and a star on a match. Compare a new word after the assisted example. |
| Word Builder (`spell`) | Build a word from a rack of letters. | The hard phone rack had 28 px keys. Balance long sets across rows and leave the consumed spaces intact. Keep the cue short and mark the mistaken key. |
| Rhyme Time (`rhyme`) | Find a word with the same ending sound. | Keep the model and picture choices in view. Add separate retry and success symbols, including during silent picture practice. |
| Story Path (`story`) | Choose a branch and return to the story. | Give picture choices a 44 px floor. Stop the looping highlight when the choice leaves the screen and keep it still with reduced motion. |
| Picture Bingo (`bingo`) | Locate the called picture among distractors. | A wrong square gets a retry symbol. A marked square reports its state and cannot be scored twice. |
| Odd One Out (`oddone`) | Explain why one item is different. | Keep a wrong guess distinct from the eventual star. Leave the comparison cue beside the animals or objects until the child can try again. |
| Rule Time! (`rules`) | Find all items in a category, then recall it. | Shorten the heading. Retain a check on each found object before a miss, even if focus has moved. The replay skips already found tiles. |
| Count With Me (`count`) | Count each animal exactly once. | The compact ten-item tray had 38 px pieces. Increase the minimum, reduce placement jitter and mark the submitted total on the final choice. |
| Number Hunt (`numbers`) | Connect the spoken quantity to a numeral. | Retain the model and equal size of the number tiles. Indicate a miss and a correct choice without relying on red and green. |
| More or Less (`compare`) | Select the set with more or fewer objects. | Mark the chosen plate directly. Show the star only when the winning side is locked. Preserve the side-by-side comparison. |
| Little Sums (`sums`) | Combine the two sets and name the total. | Attach feedback to the chosen numeral. Keep the incoming objects and equation available to explain a retry. |
| Number Balance (`balance`) | Derive a missing part from the whole. | Shrink the trays on short screens to keep answers above the fold. Add room around digits, restore the timer label and use dark numbers on pale blue. |
| High or Low (`highlow`) | Distinguish the second pitch from the first. | Keep bird buttons separate even at the largest pulse in landscape. Disable the decorative pulse for reduced motion. Mark each attempted direction. |
| Fast or Slow (`fastslow`) | Compare the spacing of note attacks. | Keep tempo cues distinct from button animation. Stop decorative pulsing for reduced motion. Mark the attempted animal on a miss and the chosen speed on success. |
| Same or Different (`samediff`) | Compare two short sound patterns. | Keep the paired contours independent of decorative motion. Use a persistent result through feedback on the actual response. |
| Melody Bells (`bells`) | Copy the sequence of lit instruments. | Stop idle bounce in reduced motion. Preserve the individual bell lights, symbols and replay sequence so the cue still has meaning without motion. |
| Echo Beat (`echobeat`) | Copy the intervals between drum taps. | Timestamp the tap before starting its audio. Mark retry or success on the drum. Keep the beat model active with reduced motion. |
| Steady Beat (`steadybeat`) | Stay in time for a full sequence. | Remove the decorative listening pulse in reduced motion while preserving the playable beat and contrasting accents. Check the result and next round. |
| Music Box (`musicbox`) | Advance the song with a touch or key. | Add a focusable note control, separate its pointer event from the stage and shorten the on-screen instruction. Keep the recorded introduction and free-play mode. |
| Sticker Party (`sticker`) | Place, undo and replace two objects. | Show the active tray with a check clear of the label. Report its state and keep the pending effect still for reduced motion. |
| Little Escapes (`escape`) | Find and use items to free the puppy. | The pen was 42 px wide. Expand small targets about the artwork and allow the quiet mission to wrap. Check the inventory and next room. Art review remains open. |
| Car Mode (`carmode`) | Respond to sound prompts, then choose another pack. | Keep the steering wheel still in reduced motion. Mark the active pack independently of color. This remains a direct-link activity. |

## Evidence and limits

- **Playthroughs** used the web export and Chromium’s emulated touchscreen. The reader script used English, the default level, a 390 × 844 viewport and the game mute setting. Navigation and selected solutions can use control identifiers, partner hints and a walkthrough. These runs check interaction and recovery. They cannot measure unaided learning.
- **Pictures only** masked words and numbers, muted the game and tapped off-center in each game. This second pass checked entry and early responses. It did not repeat every ending.
- **Phone layouts** sampled English at 320 × 568 and Cantonese at 844 × 390 on Hard. Both passes checked for clipped text and controls, undersized buttons and covered centers. Scrolling trays and all later deals require separate review. Counting targets are bounded by cell size to avoid collisions. Image targets share their padding at scene edges.
- **Sound on** used a dedicated PulseAudio monitor. Every activity produced a measurable signal. The Story Path check also saw a decoded 1280 px video. Captures show that playback occurred. They cannot certify pronunciation, phone speaker quality or every transition.
- **Keyboard** used Space and Enter under reduced motion. Tests distinguished focus from a selected puzzle tile, checked that the Music Box note advances only once per input and completed Shape Match through replay and Home. The partner cue now uses a toggle button because the previous web switch ignored Space.
- **Repeat checks** covered card recognition, Rule Time selection, word rack sizing, count spacing and repeat taps on found targets. A disabled React Native Web Pressable can pass an extra tap to the backdrop. Keep the found ring in pointer hit testing and remove it from the tab order.
- **Remaining human checks** include native devices, physical touch comfort, assistive technology, listening in each language, and actual children and caregivers. The rounds sampled here do not exhaust every random seed, level, scene or language.

## Collection fit and next observations

These are proposed follow-ups for players and reviewers. The [guide’s child ratings](playroom-design.md#score-the-observation) remain unverified. The nine matching decks share one interaction, with a separate relationship to learn in each. Keep them together as variations. The three release holds remain in place.

| Game | Compare with | Distinction and follow-up |
| --- | --- | --- |
| Spot It! | Find the Difference | Look for one repeated object across unrelated arrangements. Change the size and location of the next common object. |
| Shadow Match | Shape Match | The boundary of this particular object matters. Try two animals with similar profiles. |
| Hidden Objects | Picture Bingo | The object is part of a scene. Ask for a new object at the edge of the picture. |
| Find the Difference | Spot It! | The pictures share a layout. See whether the child compares the same location on each side after a miss. |
| Picture Puzzle | Memory Match | The pieces remain visible. Try a swap that repairs a continuous edge through the picture. |
| Memory Match | Mixed Match | Pairs are identical. Check recall of a location after another pair has been revealed. |
| Shape Match | Shadow Match | The toy and its geometric form can differ in detail. Try another example of the same shape. |
| Colors & Words | Picture & Word | The label names a color. Check recognition when position changes and the partner mark is off. |
| Letter Match | Letter Hunt | Both forms of one letter must match. Try a letter whose two forms look different. |
| Number Dots | Count With Me | The child connects quantity to a digit from memory. Ask for the same quantity with a new dot arrangement. |
| Han Numbers | Number Dots | Two writing systems encode the same value. Try a new digit with the partner mark off. |
| Animal Sounds | Picture & Audio | An animal call is the clue. Ask for the animal again after the card positions change. |
| Picture & Audio | Listen and Choose | Remember where the spoken word came from. Compare performance with the pictures in view. |
| Picture & Word | Picture & Audio | The word remains visible on the flipped card. Check a second word without the optional pairing mark. |
| Mixed Match | Memory Match | The relationship can change between pairs. Check whether the player can switch from a shape to a quantity. |
| Listen and Choose | Picture & Audio | All choices stay visible for a spoken request. Change the order and replay the word once. |
| Letter Hunt | Letter Match | Find a single requested symbol among distractors. Use another letter and change the target position. |
| Knock Knock Phonics | Letter Hunt | The intended cue is a phoneme. Ask a fluent speaker to flag any added vowel or use of a letter name. |
| Monster’s Missing Letter | Word Builder | A partial word gives context. Check that a second picture and spoken word admit only the intended completion. |
| First Sounds | Rhyme Time | The initial sound matters. Compare two new words with the same onset but different endings. |
| Word Builder | Monster’s Missing Letter | The player constructs the whole sequence. Try a repeated letter and watch which spaces stay available. |
| Rhyme Time | First Sounds | Compare the word endings aloud. Try a new pair with different initial sounds. |
| Story Path | Little Escapes | A choice changes the narrative. Replay the scene and follow the other branch. |
| Picture Bingo | Listen and Choose | Marks persist across calls. Try a second request and check that the first mark survives. |
| Odd One Out | Rule Time! | The one exception matters. Ask a reader to describe how the remaining items go together. |
| Rule Time! | Odd One Out | Select several members and recall the category. Change the rule while reusing one familiar item. |
| Count With Me | Number Dots | One mark should correspond to one animal. Start at the opposite edge and check the total again. |
| Number Hunt | Count With Me | Recognize a numeral from its spoken name. Shuffle the choices before asking again. |
| More or Less | Little Sums | The relation between sets matters. Try two close quantities and vary the space they occupy. |
| Little Sums | Number Balance | The total is unknown. Swap the two groups and ask what stayed the same. |
| Number Balance | Little Sums | One part of a known total is missing. Change the visible part and see which answer restores balance. |
| High or Low | Fast or Slow | Pitch changes. Keep the beat steady and ask for the opposite direction on the next pair. |
| Fast or Slow | High or Low | The gaps between attacks change. Hold pitch steady while reversing the tempo order. |
| Same or Different | High or Low | The whole pattern matters. Try a pair that changes only at the end. |
| Melody Bells | Echo Beat | The order of the instruments matters. Repeat a sequence with one bell changed. |
| Echo Beat | Steady Beat | The child reproduces a rhythm. Try one longer pause while keeping the tap count constant. |
| Steady Beat | Echo Beat | Continue a regular pulse. Check whether missing one beat allows a return on the next beat. |
| Music Box | Melody Bells | Each tap advances free play. Pause and resume without scoring or restarting the tune. |
| Sticker Party | Picture Puzzle | The player chooses the composition. Undo a second placement and check that the first object stays put. |
| Little Escapes | Story Path | A discovered item changes what the player can do. Try the locked object before and after finding the key. |
| Car Mode | Listen and Choose | The whole surface accepts a tap. Ask a seated passenger to follow a new prompt without looking. |

## Reproduce

Use a full development export with the media checked out. Set `KGB_BASE` to its URL ending in `/kidsgame/`. The browser scripts use `playwright-core` and Chromium. [Audio setup](browser-av.md) explains the monitor. The long reader journey can also be split into groups by route.

```sh
routes=$(node -p "Object.keys(require('./src/curriculum/examples.json')).join(' ')")
GOAL=1 node e2e/personas.cjs audit_out/rounds reader $routes
DIRECT=1 node e2e/personas.cjs audit_out/rounds pictures
node e2e/handbook.cjs audit_out/keyboard
LEVEL=hard node e2e/playrooms.cjs audit_out/phone 320 568
LEVEL=hard LANG_CODE=yue node e2e/playrooms.cjs audit_out/wide 844 390
node e2e/av.cjs audit_out/sound
```
