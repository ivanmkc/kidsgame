# Kids Game Box full-session field guide

The menu card opens the game. Its illustrated question mark opens a short English rehearsal. Tap a distractor for a hint, then tap the marked choice. Closing or starting a game discards the rehearsal. No rehearsal response updates learner records. The passenger activity has a separate launch screen. Keep it out of the main menu.

## How to rate a session

Use the same starting level for the first two profiles. Make one mistake, recover, finish the set and start again. Swap the side of the first choice on a fresh run. Ask for an explanation or demonstration on a new problem. Mark the first intervention and whether the player needed it again. Score each dimension separately.

| Score | Learning and interaction | Picture, motion and sound |
| --- | --- | --- |
| 0 | No usable cue, a dead end or no safe recovery | Missing asset or no equivalent prompt |
| 1 | Needs someone to take over | Misleading art, clipped word or obstructed target |
| 2 | Needs the example, retry cue or a reminder | Usable only with replay, caption or motion support |
| 3 | Independent finish and repeat | Clear and synchronized through the session |
| 4 | Demonstrated transfer to an unfamiliar problem | Remains clear across small screens, devices and languages |

A blank means unobserved. A win does not award these scores automatically. Test sound on and off. Check small hands on a physical device, try a screen reader, and ask a proficient speaker to review names and pronunciation. These observations require people. Record elapsed time, help, refusals and mis-taps without attributing emotions.

## Questions to answer for each game

| Dimension | Signs of a good experience | Record a problem when |
| --- | --- | --- |
| First play | A player can tell what to try before help. Time the first meaningful interaction. | An adult must read the title, find the start button or demonstrate every round. |
| Teaching | A missed choice prompts a useful comparison. Test the skill again without the hint. | Feedback gives the next answer away and the game treats the win as independent. |
| Motor access | Try a thumb near each edge of the target, then a rapid double tap. Check 48 × 48 CSS pixels on the small phone. | A second tap affects the next board, triggers exit or selects a neighbor. |
| Nonreaders | Cover words and numerals. Test speech and then silence. Note when a skill genuinely depends on language. | A mystery icon, blank glyph or silent speaker is the only prompt. |
| Audio | Play on a phone speaker and headphones. Check speech through a miss, a quick replay, mute and exit. | Speech clips, starts twice, drowns a note, pronounces the wrong sound or continues after leaving. |
| Art and polish | Inspect a still at actual scale and again in grayscale. Compare the scene, answer, hint and thumbnail. | Only hue distinguishes answers, a border hides the object or a decorative sprite suggests a false target. |
| Motion and stability | Try reduced motion, re-entry, interrupted playback and restart. Inspect first and last frames. | A jump at a cut looks like a new turn, a stale answer remains or the next screen never accepts input. |
| Accessibility | Trace keyboard focus and screen-reader names through a mistake and recovery. Check selection and disabled state. | A covered answer is exposed, feedback is silent, or closing the dialog loses focus. |
| Collection | Give the activity a predecessor, a follow-up and one distinct skill. | Another card uses the same material, interaction and learning goal with no useful progression. |

## Decision rules

Keep a game with a distinct learning action. Group related activities if the only difference is the material. Consolidate identical tasks when the learner still has access to each skill and progress record. Remove a dead card until its activity works. Hold experimental content behind its existing release gate until validated. The nine pair decks now follow the identical-picture game and use one interaction. Mixed relations come last. Both sound decks become supported picture practice when muted. Do not interpret that as independent listening.

## Art and video

The guides use one transparent nine-cell illustration sheet with consistent lighting, outline weight and palette. Reuse the same character for related tasks. At 32 pixels, a recognizable silhouette matters more than fur detail. Use a source sheet for new poses and compare each pose with the approved original. Keep text, exact quantities, tap bounds and timing in the app. Image models can change the count or move an object even with a reference.

For a new story action, use approved page images as the first and last frame references. Check character markings, gaze and prop position at both cuts. Review the last-to-first transition of an ending separately from action transitions. Keep the still page available for reduced motion and failed playback. Hold a generated clip if it moves a target, changes a counted quantity or narrates over the app. Existing story media stays in place.

## Browser reproduction

Use the exported Expo web tree and PulseAudio setup in [persona instructions](personas.md). Use one monitor per active Chromium instance. Leave capacity for real-time beat input. Do not share output directories between retries with the same profile and game.

```sh
export KGB_BASE=http://127.0.0.1:8817/kidsgame/
export PULSE_SINK=red
node e2e/examples.cjs /tmp/examples
GOAL=1 node e2e/personas.cjs /tmp/attempt1 reader count sums balance
GOAL=1 DIRECT=1 node e2e/personas.cjs /tmp/attempt2 pictures rules shadow
GOAL=1 DIRECT=1 node e2e/personas.cjs /tmp/attempt3 beginner numbers letters
GOAL=1 DIRECT=1 END_CLIP=1 node e2e/personas.cjs /tmp/attempt4 listener story carmode
GOAL=1 DIRECT=1 PITCH_AUDIO=1 node e2e/personas.cjs /tmp/attempt5 listener highlow
```

With PULSE_SINK set, the example check also captures the practice mix. PITCH_AUDIO uses Python and NumPy to compare frequencies from the output monitor after tapping replay. It rejects indistinct pairs and never reads the answer key. END_CLIP waits for the natural ending and taps replay. The rhythm check follows changes in beat contrast. Record the use of a replay as assistance.

The listener and pictures profiles mask words and digits. The quiet beginner keeps single letters and numbers at 320 × 568. Reader uses text with audio muted. Default runs enter via the menu. DIRECT uses registered routes for follow-up checks. The driver can locate controls and read the rendered DOM. This is a functional test with constrained cues. It does not simulate independent navigation or a child's understanding. Puzzle uses tile metadata, Hidden and Diff use target geometry and Escape uses a walkthrough. Mark those as assisted. Only compare memory symbols after turning over a card. For open-ended activities, verify undo and replacement, a sequence of music interactions or a story ending, then re-enter.

## Per-game checks

### spotit

- **Fit** — Keep as an entry game, then remove color in Shadow Match.
- **Teaching** — Match identity across changes of size and angle. Point to the second copy before picking.
- **First practice** — Look at both groups. Find the picture in both.
- **Touch and recovery** — Accept either circle. Ignore another tap on the same flashing mistake so it cannot buy a hint.
- **Art and motion** — Rotated objects need a readable silhouette. Keep the rings clear of the star burst.
- **Sound** — One soft miss per attempt. No vocabulary prerequisite.

### shadow

- **Fit** — Keep for shape recognition between Spot It and scene comparison.
- **Teaching** — Trace the outer edge before naming the object. Try a new pose without help.
- **First practice** — Follow the ears and the tail. Match the outline.
- **Touch and recovery** — A miss puts the options into silhouette and straightens the model. Record that as help.
- **Art and motion** — The ear gap separates the rabbit from the butterfly. A nearest-pixel guess can miss this distinction.
- **Sound** — Name the match after selection. Keep the outline available without speech.

### hidden

- **Fit** — Keep the single-scene search distinct from Diff.
- **Teaching** — Use a thumbnail as a search target in a busy scene. Try finding a second one without a clue.
- **First practice** — Look at the little picture. Find it in the big scene.
- **Touch and recovery** — On supported solo boards, tapping an unfinished thumbnail toggles its ring. Preserve the harder search and shared turns.
- **Art and motion** — The thumbnail and full scene must agree in scale-independent details. A ring cannot be the only readable version.
- **Sound** — Use the check mark to confirm discovery when muted. Avoid speaking every remaining item.

### diff

- **Fit** — Keep for change detection. Align its scene picker with Hidden.
- **Teaching** — Compare corresponding regions from one edge. Let a child point to the change on either image.
- **First practice** — Look along each row. Tap the part that changed.
- **Touch and recovery** — Two misses bring the help button forward on eligible levels. Leave the big region hint optional.
- **Art and motion** — Compare the farm at actual phone size. The hint region should narrow the search without covering the edit.
- **Sound** — Separate a miss sound from the discovery chime. Either image should give the same feedback.

### puzzle

- **Fit** — Keep for spatial planning before Escape.
- **Teaching** — Predict the result of a swap. Compare the finished picture with the current placement.
- **First practice** — Tap two pieces to swap them. Put the sun first.
- **Touch and recovery** — Peek models the first swap. Selected state now follows the first tile. Tap it again to cancel.
- **Art and motion** — The seam should disappear on a correct join. Preview the original before moving pieces.
- **Sound** — Keep swap feedback short enough to hear the next pick. The picture carries the solution.

### memory

- **Fit** — Place first in Matching, before relationship decks.
- **Teaching** — Find identical pictures and retain one unseen location across a mismatch.
- **First practice** — Turn two cards over. Remember where the pear was.
- **Touch and recovery** — Only exposed cards are selectable as known faces. Matched cards show a tick. Reduced motion skips rotation.
- **Art and motion** — Keep a common card back and stable positions. Use ticks alongside color to mark completed pairs.
- **Sound** — Flip, name and success can overlap. Reduce effects under the name and check the recorded peak.

### cm-shapes

- **Fit** — Keep after Memory and before the label decks.
- **Teaching** — Link an object to its outline. Say why a ball and a circle belong together.
- **First practice** — Trace the shape of the ball. Find its shape partner.
- **Touch and recovery** — Switch on partner marks for a demonstration, then try two different objects without them.
- **Art and motion** — Keep the abstract outline distinct from the object. Use small marks that leave the contour intact.
- **Sound** — The object name and the shape name teach different words. Wait between flips.

### cm-colors

- **Fit** — Keep as a word relation inside Matching.
- **Teaching** — Connect the swatch to a written color, then read the word without the swatch.
- **First practice** — Say blue. Find the word for that color.
- **Touch and recovery** — Face-up marks allow supported pair finding. A mark-only win cannot establish word recognition.
- **Art and motion** — A swatch needs a boundary against white. Use the text and shape cue as alternatives to hue.
- **Sound** — Listen to the color name before matching. Do not use the voice to test silent reading.

### cm-letters

- **Fit** — Keep after Letter Hunt, then offer spelling.
- **Teaching** — Relate lowercase and capital forms. Compare b and d separately after the pair.
- **First practice** — Pair a big B with a little b. Check which way it faces.
- **Touch and recovery** — Allow assisted matching on a new alphabet. Conceal the helper on turned cards.
- **Art and motion** — Keep ascenders, bowls and baselines distinct. Different cases must remain legible beside the mark.
- **Sound** — Use the letter name for this task. Leave phoneme work to Doors.

### cm-numdots

- **Fit** — Keep near Count and Numbers. This deck adds memory load.
- **Teaching** — Count dots once, then find the corresponding numeral.
- **First practice** — Count each dot once. Match the number.
- **Touch and recovery** — Hold one face up while counting. Use a second exposure to test recall.
- **Art and motion** — Space dots so they cannot look like a single connected shape.
- **Sound** — Name the amount once. The pattern and digit support quiet play.

### cm-numhan

- **Fit** — Keep as an optional script bridge. Do not require it for addition.
- **Teaching** — Relate two scripts for one number. Ask the learner to show the same quantity with fingers.
- **First practice** — Three dots. Find the number with three lines.
- **Touch and recovery** — Pair marks are a bridge for unfamiliar characters. Remove them before assessing script knowledge.
- **Art and motion** — Preserve horizontal strokes and their spacing at small sizes.
- **Sound** — The same spoken number should correspond to both forms. Check locale pronunciation separately.

### cm-animals

- **Fit** — Keep paired with Picture and Voice. Quiet versions overlap with Memory.
- **Teaching** — Associate a call and an animal. Reverse which card is heard first.
- **First practice** — A cow says moo. Match the animal to its call.
- **Touch and recovery** — Use the sound card replay while exposed. Quiet mode shows an animal instead.
- **Art and motion** — A small animal picture on the quiet face prevents a blank speaker card.
- **Sound** — The vocalization and the animal name must remain distinguishable. Check the actual reveal recording.

### cm-picspeak

- **Fit** — Group with animal calls. Direct vocabulary practice belongs in Listen and Choose.
- **Teaching** — Link a spoken noun to a picture. Try recalling the noun after both cards close.
- **First practice** — Listen for pear. Pair the voice with the picture.
- **Touch and recovery** — Use the replay or visual partner marks when stuck. Hide the marks on the next board.
- **Art and motion** — Keep the sound face visually different from a printed word. Expose the quiet model only as support.
- **Sound** — Listen through the noun before choosing. Captions change the skill being assessed.

### cm-picword

- **Fit** — Keep as the printed-word step before spelling.
- **Teaching** — Relate the written noun to its referent. Distinguish words that differ at the end.
- **First practice** — Read to the end. Which word says cat?
- **Touch and recovery** — A supported pair can precede reading. Repeat without marks to see whether the word is recognized.
- **Art and motion** — Leave enough room for final letters and avoid wrapping short words.
- **Sound** — Speech can model decoding. Check a separate silent reading attempt.

### cm-mixed

- **Fit** — Place last among decks, then move to multi-step picture planning.
- **Teaching** — Switch between kinds of relationships without changing the pairing rule.
- **First practice** — Look for partners that mean the same thing. Try two.
- **Touch and recovery** — Save for players familiar with individual decks. Use marks for an unfamiliar relationship.
- **Art and motion** — Keep fronts distinct across symbols, color and text. Shared backs avoid position clues.
- **Sound** — Pause on each face when names are unfamiliar.

### listenchoose

- **Fit** — Keep as introductory vocabulary. Bingo adds a larger visual search.
- **Teaching** — Identify a spoken object among distractors. Increase the choice count after success.
- **First practice** — Find the apple. Listen again if you need to.
- **Touch and recovery** — After a wrong pick, name that object and repeat the target. Retry without losing the set.
- **Art and motion** — Use the dedicated vocabulary art for cap and cup. Check four pictures for accidental lookalikes.
- **Sound** — The contrast needs both words in order. The quiet picture is a matching exercise.

### letters

- **Fit** — Keep separate from sounds and case pairing.
- **Teaching** — Find one named glyph among distractors. Ask for another example in a different position.
- **First practice** — Find J. Look for the hook at the bottom.
- **Touch and recovery** — Temporarily disable a wobbling tile. Keep other choices live and allow the glyph model.
- **Art and motion** — Check hooks and stems at narrow width. Make selection distinct from the wobble.
- **Sound** — Repeat the name once per choice. Captions permit a silent match.

### phonicsdoors

- **Fit** — Continue to Missing Letter.
- **Teaching** — Use a sound to select a letter. Try a new sound without the written model.
- **First practice** — Moon starts with the sound of M. Open that door.
- **Touch and recovery** — Show the model after an error. Reset the support on the next prompt with sound on.
- **Art and motion** — Keep three doors visible and the model close to replay.
- **Sound** — Listen to the initial cue and retry. Hearing the letter name alone would change the lesson.

### missingletter

- **Fit** — Keep between Doors and Word Builder.
- **Teaching** — Complete the missing position inside a word. Ask for the whole word afterward.
- **First practice** — Say cat slowly. Which letter goes in the middle?
- **Touch and recovery** — A wrong attempt makes the model available for the retry. Keep the same blank.
- **Art and motion** — Check the blank and the model together. All letters should fit before the fold.
- **Sound** — Hear the unbroken word, then use the model if needed.

### sounds

- **Fit** — Keep for onset work. Rhyme shifts attention to the end.
- **Teaching** — Compare initial sounds. Name the mistaken picture before comparing it with the requested beginning.
- **First practice** — Moon and mouse start the same way. Find mouse.
- **Touch and recovery** — After a miss, show names and comparison marks. The eye control offers help when muted.
- **Art and motion** — Place labels along the lower edge. Check that small images still show their distinguishing feature.
- **Sound** — A wrong choice now plays its own name before the prompt. Check consonants with a proficient speaker.

### spell

- **Fit** — Keep as production practice after recognition.
- **Teaching** — Assemble an ordered sequence. Model the first word and fade help on later words.
- **First practice** — Build dog from left to right. Add the last letter.
- **Touch and recovery** — Tapping the model in quiet play supplies the next letter. Repeated letters consume separate tiles.
- **Art and motion** — Filled slots and ghost letters need different contrast. Preserve the picture while choosing.
- **Sound** — Spell aloud on request. In quiet play show the model in place of a listening instruction.

### rhyme

- **Fit** — Keep as a complement to First Sounds.
- **Teaching** — Compare the end of each word, including a pair with different beginnings.
- **First practice** — Cat and bat end the same way. Find bat.
- **Touch and recovery** — Names and symbols remain after a miss. Turn to a fresh round to assess listening.
- **Art and motion** — Keep reference and alternatives separated. Captions should not replace the reference picture.
- **Sound** — The reference and alternative need comparable delivery. Spelling alone cannot settle a rhyme.

### story

- **Fit** — Keep for shared reading. A completed path covers one ending.
- **Teaching** — Choose a path, predict its consequence, and retell it before restarting.
- **First practice** — Choose a path through the trees. Try the water next time.
- **Touch and recovery** — Allow a clip skip and a return to the book. Check an alternate branch on the second run.
- **Art and motion** — Hide a failed ending movie to reveal the illustrated page. Respect reduced motion.
- **Sound** — Keep the video muted behind narration. Check whether a long line survives a page change.

### bingo

- **Fit** — Keep after small-set vocabulary practice.
- **Teaching** — Search a larger grid and complete a line. Point out the two marked neighbors.
- **First practice** — Find the pear to finish the line.
- **Touch and recovery** — A miss adds a model until the call changes. Completed cells are marked selected and disabled.
- **Art and motion** — Keep the token visible under the marking. The line should read as a whole.
- **Sound** — Listen to the call before revealing the model. Record a helped call separately.

### oddone

- **Fit** — Continue to Rules, which changes the classification task.
- **Teaching** — Identify the category shared by three items. Accept a plausible alternative explanation in discussion.
- **First practice** — Three are fruits. Which one is a vegetable?
- **Touch and recovery** — A missed choice exposes category marks and names. Use a fresh set to test classification.
- **Art and motion** — Make marks consistent within the group. Preserve the outline of the odd item.
- **Sound** — Read the exception word clearly. Prompt replay becomes a visual help action in quiet mode.

### rules

- **Fit** — Keep after Odd One Out and before mixed relationships.
- **Teaching** — Apply one category to multiple objects, then notice a rule change.
- **First practice** — The rule changed from fruit to animals. Find an animal.
- **Touch and recovery** — Show comparison marks after a mistake. Expose selected state so finished items are distinguishable.
- **Art and motion** — Use a stable grid and visible progress. Do not let bursts hide remaining candidates.
- **Sound** — Name an incorrect object. Leave time for the reminder before another rule.

### count

- **Fit** — Start numeracy here, then offer Number Hunt.
- **Teaching** — Touch each item once and choose the cardinal total. Repeat in reverse order.
- **First practice** — Point to each chick once. How many are there?
- **Touch and recovery** — Shorten the scene on compact screens. Number badges help prevent double counting.
- **Art and motion** — Show small dot sets on easy choices. Check bottom clearance at 320 pixels wide.
- **Sound** — Drop the replay hint when muted. Count aloud with the taps when sound is available.

### numbers

- **Fit** — Follow Count and precede Compare.
- **Teaching** — Recognize one quantity symbol, then find it among similar numerals.
- **First practice** — Find three. Look for two open curves.
- **Touch and recovery** — Visual assistance after repeated mistakes is now recorded as help.
- **Art and motion** — Keep the requested numeral separate from the choices and retain script selection.
- **Sound** — Use the number name for independent play and a displayed model for quiet matching.

### compare

- **Fit** — Offer Sums after comparison.
- **Teaching** — Distinguish more from fewer even when the larger group switches sides.
- **First practice** — Look for more. Which group has more dots?
- **Touch and recovery** — A miss restores the directional dot model. Avoid relying on left or right alone.
- **Art and motion** — The two model groups must visibly differ in count. Check for misleading object size.
- **Sound** — Repeat the direction after the miss. Silent play uses the change in quantity.

### sums

- **Fit** — Teach forward addition before a missing part.
- **Teaching** — Combine two groups. Recount across the join rather than starting again at one.
- **First practice** — Two dots and one more. Count them all together.
- **Touch and recovery** — Small dot sets support easy choices. Keep touch counting available during the equation.
- **Art and motion** — Use two distinct incoming groups and a stable answer row.
- **Sound** — Leave room for the completed equation before the next question.

### balance

- **Fit** — Keep as the inverse problem after Sums.
- **Teaching** — Work backward from a whole to a missing addend. Rebuild the whole with objects.
- **First practice** — Start with one. How many more make three?
- **Touch and recovery** — A wrong guess highlights the remaining part of the top row. Keep the known part visible.
- **Art and motion** — Separate the whole from the two parts. Check that both sides can be missing.
- **Sound** — Speak the amount on success. Keep picture tokens available in silence.

### highlow

- **Fit** — Start pitch comparison here, before entire phrases.
- **Teaching** — Compare the direction between pitches. Then try without the contour.
- **First practice** — The second sound goes up. Follow it with your finger.
- **Touch and recovery** — Choose an arrow after both sounds. The mute replay control now indicates a visual repeat.
- **Art and motion** — Use clear vertical displacement and arrow direction. Keep ascent independent of color.
- **Sound** — Separate the two tones and avoid a sound effect over the second tone. A silent win measures contour reading.

### fastslow

- **Fit** — Bridge listening and Steady Beat.
- **Teaching** — Compare pulse intervals. Use the animal only after hearing or seeing the pace.
- **First practice** — The beats are close together. Find the fast animal.
- **Touch and recovery** — Replay as a visual sequence in quiet mode. Try a slower pattern after a quick one.
- **Art and motion** — Keep the rabbit and turtle distinguishable while preserving visible pulse timing.
- **Sound** — Measure successive pulses. Pitch height is irrelevant to this task.

### samediff

- **Fit** — Keep after High or Low, before Bells.
- **Teaching** — Hold one phrase in memory and compare through the final note.
- **First practice** — Check the last note. Do both tunes go the same way?
- **Touch and recovery** — Offer a visual replay. Ask which position changed before trying a new pair.
- **Art and motion** — Compare the stem heights at the same horizontal positions.
- **Sound** — Keep the gap between phrases audible. Do not count contour matching as pitch discrimination.

### bells

- **Fit** — Keep as active recall after phrase comparison.
- **Teaching** — Remember an ordered sequence and reproduce it on the bells.
- **First practice** — Red, then yellow. Which bell comes next?
- **Touch and recovery** — After a miss, pair sequence markers with bell shapes and colors. Fade the guide on the next round.
- **Art and motion** — Shapes supplement color. Confirm repeated identical notes remain separate.
- **Sound** — Listen through the demo. A supported sequence tests order and motor planning.

### echobeat

- **Fit** — Keep after Steady Beat and return to pulse practice when needed.
- **Teaching** — Copy the gaps as well as the number of hits. Model a pause explicitly.
- **First practice** — Two taps, a pause, then one more. Copy the gap.
- **Touch and recovery** — Space the response markers according to the demonstrated intervals. Retry a timing error at a slower pace.
- **Art and motion** — Long and short gaps should differ visibly on the same row.
- **Sound** — Check the actual intervals. Distinguish a missing tap from a timing miss.

### steadybeat

- **Fit** — Introduce before Echo Beat.
- **Teaching** — Maintain an even pulse through the response window.
- **First practice** — Keep the spaces even. Tap with each pulse.
- **Touch and recovery** — A visible beat count now follows the same deadlines used to judge taps. Retry after drift.
- **Art and motion** — Keep the count centered on the heart so eyes can stay on the target.
- **Sound** — Check a series of taps against the pulse. Device latency still needs physical testing.

### musicbox

- **Fit** — Keep as creative play. Offer High or Low next.
- **Teaching** — Explore how tap height changes the sound. Repeat a pattern in a different band.
- **First practice** — Tap to change the scene. Watch for night.
- **Touch and recovery** — Allow free exploration, leave and re-enter. Guided songs have a loop progress bar.
- **Art and motion** — Keep the stage clear of controls and progress away from the vehicle.
- **Sound** — Use sound for pitch exploration. A muted scene tests only visual cause and effect.

### sticker

- **Fit** — Keep as creative composition. Offer Shadow Match for an outline challenge.
- **Teaching** — Make a scene, undo one addition and replace it with another.
- **First practice** — Choose a fish sticker. Place it in the water.
- **Touch and recovery** — Expand the undo tap area. Confirm a replacement still works after an empty scene.
- **Art and motion** — Preserve sticker edges against the background. Keep undo away from Clear.
- **Sound** — Separate placement feedback from the next spoken sticker name.

### escape

- **Fit** — Keep in development. A first-room walkthrough cannot clear the art gate.
- **Teaching** — Discover an item, infer its use and try the sequence in order.
- **First practice** — Choose the key. Try it on the lock.
- **Touch and recovery** — Add a requested clue alongside idle guidance. Record the clue as assistance.
- **Art and motion** — Preserve tray visibility as room objects change. Check the lightbulb before each step.
- **Sound** — Display the room problem for quiet readers. Retain narration on demand.

### carmode

- **Fit** — Keep separate from the visible menu. For passengers and shared play.
- **Teaching** — Hear a question, respond in the gap, and wait for the reveal.
- **First practice** — Listen for the fruit. Choose the pear before the answer.
- **Touch and recovery** — Expose the current prompt and response phase in the accessible name. Announce caption changes politely.
- **Art and motion** — Give listening, response and reveal distinct icons. One large target supports eyes-free use.
- **Sound** — Test the first pack from start to pack selection. A tap in the gap alone cannot prove a correct spoken answer.
