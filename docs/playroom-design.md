# Kids Game Box design language

[Implementation notes and review commands](playroom-implementation.md)

## Handmade toy theatre

**One toy, one action, one visible consequence.** Before an adult reads the instructions, a child should be able to point to what they can try. After one tap, they should be able to see what changed.

![High or Low uses two birds to show rising and falling pitch.](playroom/highlow.jpg)
![Letter Hunt uses carved wooden blocks on a chalkboard.](playroom/letters.jpg)

### What stays the same

Carry one recognizable toy from menu cover to round. Keep the way out, replay, progress, focus and feedback predictable. A raised piece invites a touch. A recess shows a destination. A mark on the piece shows what happened. Let the child leave and return without a penalty.

### What each game owns

Choose a subject, material, setting and response that explain its action. A bell rings. A tile turns. A bead joins a counted set. An open story can invite exploration without a score. Share the controls and their meanings across the collection. Give the toys their own character.

> **Start a design review** by filling in this sentence. “The child will ___ by touching ___. They will know it worked because ___.” For Count With Me, the child counts by touching each animal. Each animal gets one order mark and the bead string advances once.

Plan first for a pre-reader playing beside a caregiver. For toddlers, start with untimed exploration, one modeled gesture and a pause to respond. This guide covers all 41 activities. The recommendations apply to new work and revisions. The screenshots show specific web builds. They illustrate selected decisions and do not certify the rest of a screen. [Evidence and limits](#evidence-and-limits) explains which rules come from standards, research and professional practice.

## What gets attention

**Make the first action easier to find than the score.** A useful scene tells the child where to look and which objects belong together. Use proximity, scale and contrast to establish that order. [E3, E4](#evidence-and-limits)

![Earlier Melody Bells board with small geometric bells on pale scenery.](playroom/earlier-bells.jpg)
![Revised Melody Bells board with distinct enamel instruments on a stage.](playroom/bells.jpg)

| Look for | Earlier board | Preferred direction |
| --- | --- | --- |
| First glance | Small bells compete with detailed clouds. | Three large silhouettes share a quiet band of blue. |
| Meaning | The outline hints at a generic control. | A loop, flared rim and clapper identify a bell. |
| Teaching cue | The small marks are hard to compare at a glance. | The bell that sounds lights up. Its mark survives a color change. |
| Next action | The cue sits far above the playable bells. | Keep replay near the cue and keep the instruments in place. |

### Compose in three layers

1. **Setting.** Paint the edges. Keep the active area still and low detail. Never place a painted lookalike inside a counting tray.
2. **Play.** Give peer choices equal visual weight. Put the model next to its choices, with a larger gap between groups than within a group.
3. **Feedback.** Change the object before changing the whole screen. Reserve a full celebration for the end of a sequence.

> **Review at thumbnail size.** Cover the words. Ask someone unfamiliar with the board to point to the toy, the action and the way out. If the score wins their attention, shrink its visual weight before adding another cue.

## How to draw the toys

**Start with the silhouette.** The toy should be recognizable at the smallest offered size, in grayscale, before texture or sparkle is added. These production choices apply professional guidance on coherent geometry, clear purpose and optical alignment. [E4, E5, E6](#evidence-and-limits)

![Enamel, a hanging loop and a visible clapper.](../assets/game/gallery/bell-red.png)
![A bird whose whole pose points upward.](../assets/game/gallery/up.png)
![A stitched heart with a soft contour.](../assets/game/gallery/heart.png)

| Decision | House direction | Reject or revise |
| --- | --- | --- |
| Shape | One dominant mass and one or two identifying details. At 48 px the bell still has a lip and a clapper. | Thin detail carries the whole meaning. |
| Viewpoint | Face the child. Keep horizon, eye line and apparent size consistent within a set. Use overhead views for flat boards. | One answer alone gets a close-up or theatrical tilt. |
| Light | Use a warm key from upper left, soft reflected color below and a tight floor shadow. Keep the shadow attached. | Competing light directions or a halo on every option. |
| Material | Give enamel a narrow highlight, wood a broad bevel, cloth a seam and paper a thin edge. One material per object. | The same glossy bevel on a cloud, a slot and a button. |
| Character | Show intent through pose and gaze. Vary people, families and settings with care. Check local meaning with a speaker. | A mascot points at the right answer or a stereotype identifies a group. |

### Handoff from artist to developer

Draw utility icons on a shared 24-unit square with a 2-unit rounded stroke. Center the visible mass by eye. Keep symbols simple enough to distinguish at a glance.

Deliver a transparent cutout, a neutral pose, any needed state variants and a placement anchor. Start at twice the largest displayed dimension. Check edges on light and dark backgrounds. Supply text, numerals, pitch, counts and target positions separately for the app to draw. Reject an attractive render if it changes the answer.

## Six settings for 41 activities

**Choose the room by what the child does.** Keep its material and lighting consistent between a game’s cover, first round and reward. Setting names describe art direction. They are separate from the menu categories.

![A deck on blue felt.](playroom/cm-shapes.jpg)
![Two sets compared on the shore.](playroom/compare.jpg)
![A silhouette held against the moon.](playroom/shadow.jpg)

| Setting | Activities | Distinctive rule |
| --- | --- | --- |
| Concert · 6 | High or Low, Fast or Slow, Same or Different, Melody Bells, Echo Beat, Steady Beat | Let sound drive the one moving object. Keep the curtains still. |
| Schoolroom · 7 | Letter Hunt, Word Builder, First Sounds, Rhyme Time, Listen and Choose, Knock Knock Phonics, Monster’s Missing Letter | Ink and wood carry the symbols. Keep the same glyph in the model and the response. |
| Felt table · 17 | Memory Match, the nine concept decks, Picture Bingo, Spot It!, Picture Puzzle, Hidden Objects, Find the Difference, Sticker Party, Little Escapes | Identical backs within a deck. Detailed search pictures can fill the board. Place clues outside the searchable art. |
| Shore · 6 | Count With Me, Number Hunt, Little Sums, Number Balance, More or Less, Car Mode | Separate sets with tray edges. Vary density across examples so area alone cannot predict quantity. Car Mode keeps one large response surface. |
| Meadow · 2 | Odd One Out, Rule Time! | Group the examples like specimens. Keep the rule visible and give the odd item no special frame. |
| Dusk · 3 | Shadow Match, Story Path, Music Box | Backlight silhouettes. Keep narrative choices clear of faces. Let music move the scene without competing prompts. |

The nine decks cover shapes, colors and words, letters, number dots, Han numbers, animal sounds, pictures with audio, pictures with words and mixed pairs. A new relationship can justify a separate learning task. A change of costume can be a variation within a game.

## Color and type

**Choose a color by its job.** These contrast ratios are calculated for the two opaque sRGB colors shown. Recheck actual text over imagery, gradients, opacity and every interaction state. [E7](#evidence-and-limits)

| Role | Foreground | Surface | Ratio |
| --- | --- | --- | --- |
| Body ink on paper | `#203C4A` | `#FFFDF7` | 11.43∶1 |
| Secondary instructions | `#495F6A` | `#FFFDF7` | 6.60∶1 |
| Stage ink on warm card | `#143958` | `#FFF4D9` | 10.93∶1 |
| Brass on stage navy | `#FFDE80` | `#143958` | 9.12∶1 |
| Home or back | `#FFFFFF` | `#126364` | 7.01∶1 |
| Lettering on gold | `#203C4A` | `#FFC24B` | 7.23∶1 |

**Catch a common mistake.** White on theme teal `#15867B` measures **4.44∶1**. White on gold measures **1.61∶1**. Both miss the normal-text AA threshold. Use the darker teal above for a white label or use ink on gold. Color can reinforce an answer when a shape or label carries the same information.

### Type at reading distance

| Role | House starting range in CSS pixels | Use |
| --- | --- | --- |
| Title | Baloo 2 ExtraBold, 18–30 | Name the activity. Allow two lines. |
| Prompt and answer | Baloo 2 SemiBold, 18–24 | One concrete verb. Keep whole words visible. |
| Supporting text | Nunito Bold or SemiBold, 14–18 | Use roughly 1.3× line height. Keep instructions out of tiny labels. |
| Learning glyph | 36–72 with room for marks | Show the complete character. Check confusable forms at actual size. |

Use a native-script fallback with full coverage for kana and Han characters. Match the apparent height and weight. The ranges are starting points. If a translation wraps, give it more space or shorten the copy with a fluent reviewer.

## What a touch means

**Give the same gesture the same result across the box.** Preserve large, stable controls for hands that miss the center. Offer a way to complete a drag by tapping. [E5, E7, E8](#evidence-and-limits)

![A search scene with a separate target tray.](playroom/hidden.jpg)
![A word model, recessed letter slots and a raised tile bank.](playroom/spell.jpg)

| Element | Looks like | Responds like |
| --- | --- | --- |
| Home or Levels | A single familiar symbol at the leading edge of the header | Leave in one action. Levels returns to the scene list. Stop old speech and timers. |
| Replay | A speaker for audio or a circular arrow for a visual demonstration, beside the model | Restart the same cue. Preserve score and selections. Give it a precise accessible name. |
| Model | A flat sample, picture or phrase above or beside choices | If it can speak, show a speaker affordance. A static example stays still. |
| Piece and slot | Raised object and recessed destination | Select then place. Offer drag as a shortcut. Show where a rejected piece returns. |
| Progress | A small filled track with discrete steps | Advance once per accepted action. Give assistive technology a meaningful value. Leave it out of open play. |

**House touch targets.** Start with 64–96 CSS px for main answers, 44 × 44 for utility controls and 8–16 px clear separation. Measure the hit area including extra padding. Never let two invisible hit areas overlap. Dense scenes can offer zoom, a larger alternative or a smaller set.

> **Try it.** Touch the edge, slide off, release, then tap twice quickly. A canceled action should leave the round intact. An ordinary answer scores once. A rhythm game preserves two intentional beats. Test keyboard activation and visible focus separately from touch.

## One control in four states

**Give depth, focus and selection different meanings.** A raised face invites touch. A double outline shows where keyboard input will go. A check stays on the selected piece until the child changes it. Focus can move away while the choice remains. [E4, E6, E7](#evidence-and-limits)

![Wood letter block material before a live glyph is applied.](../assets/game/gallery/maple.jpg)

### Build the control

| Part | House starting value | Why it matters |
| --- | --- | --- |
| Space | Use a 4 px step. Start with 8–12 px between pieces and 20–24 px between groups. | A child can see which answers belong to the same model. |
| Edge | Start with a 16 px corner on an 80 px block. Keep silhouettes such as bells and birds intact. | A block looks solid. Giving every object the same frame obscures its shape. |
| Depth | A 4 px lower edge and one soft shadow at rest. Move the face down 2 px on press. | The finger gets feedback while the hit area stays put. |
| Focus | Use a 3 px navy outer ring with a 3 px paper separator. Leave space around the first and last item. | The indicator stays visible beside light and dark surfaces. Inspect actual contrast and clipping. |
| Selection | Add a persistent corner check and announce selected state. Reserve a separate cue for a correct answer. | The child can tell “I chose this” from “I solved it.” |

### Test the difference

In the HTML guide, Tab to the block. Select it with Space or Enter. Tab away. The check should stay. Return and change the choice. Repeat by touch with sound off. For a button that submits immediately, show contact and the result without a lingering selected state.

> **Exception for matching cards.** A face-down card must conceal its identity. Use the same reverse, shadow, accessible name pattern and hover effect throughout a deck. Reveal the learning symbol only after the flip.

## Feedback that teaches

**Name the thing the child just discovered.** NAEYC recommends specific feedback and support that fades as a skill develops. Here that means moving from a replay to a cue to a demonstration, then offering a fresh example. [E1, E2](#evidence-and-limits)

![1. The second dot is higher.](playroom/highlow-cue.jpg)
![2. A miss brings back the rising contour.](playroom/highlow-error.jpg)
![3. A correct retry advances the counter.](playroom/highlow-recovery.jpg)

In this muted round, the player tries Lower, then Higher. The score advances to one. This shows visual matching. Test pitch by playing a fresh pair before showing the line.

| State | Show on the object | Voice or label example |
| --- | --- | --- |
| Ready | Demonstrate a sample. Leave the real choices equally prominent. | “Listen to both notes.” |
| Listening | Light the sounding source. Mark when the response opens. | “Your turn.” |
| Pressed or selected | Compress on contact. Keep a ring or check after a persistent selection. | “First tile selected.” |
| Miss | Keep the problem and earned progress. Replay the relevant difference once. | “Hear how the second note goes up?” |
| Help | Add a cue, then model the step if requested. Record assisted success separately. | “Follow the dots.” |
| Success | Mark the correct piece and show the relation before advancing. | “The second note was higher.” |
| Finish | Offer repeat, another activity and exit without a countdown. | “Play again?” |

A tap on empty background should never cost an attempt. Record copied answers as guided practice.

## Words, languages and access

**Decide what the player needs to know before asking for an answer.** A non-reader may understand speech. A reader may play without sound. Choose the right cue for the skill. [E1, E5, E8](#evidence-and-limits)

![Japanese Letter Hunt uses a full kana model and a dense grid.](playroom/kana.jpg)
![Story Path puts narration below the picture and actions beneath it.](playroom/story.jpg)

| Review profile | Provide | What to check |
| --- | --- | --- |
| Listener | Spoken cue, recognizable pictures, replay within reach | Hide print. Can the child tell when to act? |
| Pictures only | Visible model, gesture or change on the object | Mute sound and cover print. A listening-only task needs an explicitly different practice activity. |
| Emerging reader | One familiar word or short phrase paired with a model | Try a new example. Was the answer copied from the picture? |
| Reader | Concise text, optional narration and independent replay | Can the player recover from a miss without repeating the whole lesson? |
| Reduced motion or limited dexterity | Static end states, generous targets and tap alternatives | Turn motion off. Complete a round without dragging or using two fingers. |

### Write the action the child can take

Prefer “Tap each duck once” to “Complete the counting activity.” After a miss, “Two ducks still need a turn” tells the child where to look. For a story choice, “Cross the bridge” predicts the action more clearly than “Continue.”

Check English, Japanese, Mandarin and Cantonese on the board. Verify kana marks, simplified and traditional characters and line breaks. Ask a fluent speaker to compare the display with the recording. Label English-only phonics.

Name controls for screen readers, such as “Bell two, triangle.” Hide card identities until they turn. If a description gives away the answer, offer a clearly labeled parallel task.

## Sound, motion and video

**The lesson gets the clearest channel.** The order below is a mixing and timing recommendation for this collection. Respect device volume, mute, interruptions and reduced motion. [E5, E7, E8](#evidence-and-limits)

![The listener signals a demonstration.](../assets/game/gallery/listener.png)
![A drum is both an instrument and a touch target.](../assets/game/gallery/drum.png)
![A musical note identifies a sound cue.](../assets/game/gallery/notes.png)

| Moment | Preferred treatment | Failure to listen or look for |
| --- | --- | --- |
| Prompt | Play speech or the teaching sound alone. Pause competing music. Light its source. | A chime masks a first consonant or a pulse suggests a false beat. |
| Replay | Stop the old cue and restart cleanly. Keep input ready for the right phase. | Two voices overlap or the previous screen keeps speaking. |
| Touch | Show contact immediately. Use one short sound when helpful. | Every decoration reacts or the effect sounds louder than the word. |
| Success | Finish the last phoneme or note first. Confirm the changed object. | Confetti hides a correct answer or the next cue begins under applause. |

### Timing for prototypes

Try 80–140 ms for press and release, 150–250 ms for placing a piece and 350–600 ms for a small success effect. These are house starting ranges for decorative movement. Musical timing follows the audio clock. Leave enough time to inspect the answer and offer replay. Reduced motion keeps the state change without travel, shaking or repeated pulses.

### Production checks

- Listen on a phone speaker and headphones at one fixed volume. Compare adjacent languages, wrong and correct responses, tails, noise, abrupt edits, clipping and perceived loudness. Log a timestamp and the device.
- Use generated video for a short, skippable character response. Compare the first and last stills with the board. Reject drifting faces, new objects, moving targets or a visible jump on return. Supply a still fallback.
- Keep answer geometry, countable objects and text under app control. Preserve quiet play. A visual rhythm exercise and an auditory rhythm exercise need distinct evidence.

## Fit the board to the child

**Keep the action and the exit in reach.** Artwork can crop at the edges. Answer choices, labels, focus rings and touch regions must stay usable. [E5, E7, E8](#evidence-and-limits)

![Before. Same or Different cuts off the answers on a 320 × 568 phone.](playroom/clipped.jpg)
![After. Both pitch traces, replay and the two answers fit.](playroom/compact.jpg)

**Small-phone repair.** Same or Different lost its answer labels at 320 × 568. Hiding a decorative note and reducing vertical padding preserved the musical comparison and both choices. Try these changes in order.

1. Remove decorative flourishes and empty margins. Keep the instructional cue, replay and progress.
2. Move the model beside the choices when the screen is wide. Reflow the header before shrinking the letters. Keep a logical reading and focus order.
3. Reduce simultaneous choices or paginate a tray when targets would become too small. A child should see the entire question and its responses together.
4. Resize touch regions with the image. Tap the smallest object near each edge after rotating. Check browser bars, safe areas and zoom.

| View to inspect | Failure to catch |
| --- | --- |
| 320 × 568 and 390 × 844 | Last answer below the fold, clipped marks, overlapping taps |
| 844 × 390 | Header consumes the play area or covers replay |
| 1024 × 768 | Dense grid collides with the model at the hardest level |
| 1280 × 800 | Tiny islands of controls. Start near 50–80% of available width or 60–85% of height for a multi-piece board. |

These are test sizes and layout heuristics. A full scene or a lone drum needs a different composition. Test at least one physical touch device before claiming hand comfort.

## Review a playable round

**Record what happened, what it means and the smallest change that would help.** Use a fresh example to separate copying from understanding. Keep the session voluntary. With real children, obtain caregiver consent, avoid recording identifying details and stop if the child disengages.

| Check | Evidence to collect | Revise when |
| --- | --- | --- |
| First use | First intentional tap and any adult prompt | The player taps decoration or waits for reading help. |
| Learning | A new example after the guided one | Position, size or color predicts the answer. |
| Touch and recovery | Edge tap, cancel, double tap, miss and retry | State jumps, a miss erases work or a second tap scores twice. |
| Art and fit | Thumbnail, hardest grid and smallest phone | A background object resembles an answer or an option clips. |
| Sound and movement | Replay recording, mute and reduced-motion run | Speech overlaps or meaning disappears. |
| Language and access | Longest label, focus path, spoken and visible state | A glyph is cut off, a hidden answer leaks or exit is unreachable. |
| Collection | Compare the nearest game and name the different skill | Both use the same relation, response and feedback. |

### Score the observation

For each check, record **0** when blocked, **1** when adult intervention is needed, **2** when an in-game cue enables success and **3** when independent success repeats on a new example. Use **unverified** for missing evidence and **N/A** for irrelevant checks. For art, audio and technical checks use **pass, revise or unverified**. A screenshot cannot earn a child score.

**Keep** a distinctive working loop. **Improve** a specific weakness. **Consolidate** duplicate loops into variations. **Hold** when play is blocked or an essential lesson is wrong or unverified. **Remove** only after accounting for lost skills, saved progress and links. A high average cannot excuse an unreachable exit or a wrong spoken answer.

> **Example record** · Same or Different, English, 320 × 568, opening choice. Both labels ended below the viewport. Remove the decorative note and repeat with two traces visible. Layout passed the repeat check. Physical comfort remains unverified.

## Evidence and limits

**How to read this guide.** The sources below inform design decisions. The six rooms, materials, dimensions, timing ranges and scoring rubric are Kids Game Box recommendations. They have not been validated as universal toddler requirements.

### Child development and learning

**E1 · [NAEYC, Teaching to Enhance Each Child’s Development and Learning](https://www.naeyc.org/resources/position-statements/dap/enhance-development)**<br>
Sections E.7 and F describe specific feedback, nonverbal and home-language support, and gradually withdrawing help. We adapt teaching practice to the sequence of hints in a game.

**E2 · [UNICEF, RITEC game design cards](https://www.unicef.org/childrightsandbusiness/reports/ritec-game-design-features-childrens-well-being-card-deck)**<br>
Use autonomy and competence to evaluate choice, manageable challenges and recovery. This is a broad child well-being framework.

**E3 · [Eng, Godwin and Fisher, 2020](https://www.nature.com/articles/s41539-020-00073-5)**<br>
In a study of 60 first- and second-graders, irrelevant illustration details competed with text and impaired comprehension. This supports testing simpler reading areas. The study concerned storybooks and older children. Its findings cannot establish the ideal amount of scenery for a toddler game.

### Art and interaction practice

**E4 · [Kelley Gordon, Nielsen Norman Group](https://www.nngroup.com/articles/principles-visual-design/) and [IBM Design Language, Illustration](https://www.ibm.com/design/language/illustration/overview/)**<br>
Use hierarchy, grouping, contrast, balanced composition, consistent geometry and purposeful illustration. The toy aesthetic is our choice.

**E5 · Apple Human Interface Guidelines**<br>
[Games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games), [motion](https://developer.apple.com/design/human-interface-guidelines/motion) and [audio](https://developer.apple.com/design/human-interface-guidelines/playing-audio) inform control spacing, adaptable layouts, optional motion and device audio behavior.

**E6 · [Apple, Icons](https://developer.apple.com/design/human-interface-guidelines/icons)**<br>
Match visual weight, detail and optical centering across utility symbols. Illustrated toys can have richer surfaces.

### Accessibility

**E7 · [W3C, WCAG 2.2](https://www.w3.org/TR/WCAG22/)**<br>
AA includes 4.5∶1 for normal text and 3∶1 for large text under 1.4.3, plus 3∶1 for required non-text information under 1.4.11, subject to exceptions. Check color independence (1.4.1), keyboard (2.1.1), visible focus (2.4.7), cancellation (2.5.2) and dragging alternatives (2.5.7). Target size is 24 × 24 CSS px at AA (2.5.8) and 44 × 44 at AAA (2.5.5), both with exceptions. Our house sizes are more generous. These checks alone cannot establish conformance.

**E8 · [Game Accessibility Guidelines, Basic](https://gameaccessibilityguidelines.com/basic/)**<br>
Use well-spaced controls, simple inputs and alternatives to color-only or sound-only information. Test speech, effects and music independently.
