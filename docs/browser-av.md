# Kids Game Box browser and audio review

> For the latest 41-game browser review, see the [full-session field guide](full-sessions.md). This page records an earlier pass.

## What changed

Chromium played the public menu games and Car Mode on GitHub Pages. The local Expo exports covered all 41 games including Escape, Knock Knock Phonics and Monster’s Missing Letter. Word Family was a placeholder. The browser test covers a representative sequence inside each game, including misses, matching pairs, replay, stage taps and a story transition. The separate collection simulation still covers completion and restart.

* **A success sound did not prove the prompt played.** The public fox and fish matches produced a chime without the expected spoken clue. Listen and Choose could request a plain noun such as “panda” while the recording used “Panda!”. The branch tries exact keys first, preserves language tags and resolves vocabulary variants. English Bingo can use the noun when the longer prompt is absent.
* **60 supplemental English clips** cover concept deck instructions, animal calls, colors, shapes, vocabulary, game introductions and listening games. They use the existing Kokoro af_heart workflow. Voice data and the generator input are both updated. An audio cue is a spoken imitation for Animal Sounds.
* **Readability.** Car Mode's pale flash obscured white text. Word Builder guide letters, Number Balance numerals and listening-game labels were faint. The new colors increase contrast. Story Path now exposes labeled actions beneath the illustrated hotspots. Both routes use the same action and media transition.
* **Learning.** Same or Different now shows completed rounds like High or Low and Fast or Slow. Misses and assistance still go to the learning model. Little Sums interleaves another total when the only partition would repeat 1 + 1.
* **Network.** The hard-coded event endpoint returned HTTP 404 during the public run. Analytics now stays off unless the build sets `EXPO_PUBLIC_ANALYTICS_URL` to a working collector. This does not repair the remote service.

## Verification

* The browser report pairs 41 branch samples with the 38 available public comparisons. The primary samples each include an opening frame, a touch interaction, a response frame and recorded browser output. The acorn transition includes a decoded video frame.
* The original unit-test attempt under concurrent browser and voice generation load exceeded default timeouts. Targeted reruns used longer timeouts. The recording-aware timing fixtures in Same or Different and Echo Beat are confined to unit tests. Browser captures use normal media playback.
* The MP3 checks decoded all 60 added files at 24 kHz. The new clips range from 0.83 to 2.60 seconds. Listen to short cues in context. A waveform match is evidence of playback and cannot establish pronunciation quality.

## Repeat the browser test

Use Linux with Chromium, PulseAudio, Git LFS, Node and the project dependencies. Restore the media before exporting. A Git LFS pointer in place of a PNG can stop Metro. A pointer in place of an MP3 can silently break playback.

```sh
git lfs pull
npm ci
npm install --prefix /tmp/kgb-qa playwright-core@1.66.1
export NODE_PATH=/tmp/kgb-qa/node_modules
npx expo export -p web --output-dir /tmp/kgb-site/kidsgame
python3 -m http.server 8791 --bind 127.0.0.1 --directory /tmp/kgb-site
```

In another terminal, point NODE_PATH at the same dependency directory. Use a dedicated output sink to avoid capturing any other applications or microphones.

```sh
export NODE_PATH=/tmp/kgb-qa/node_modules
module=$(pactl load-module module-null-sink sink_name=kgbqa rate=48000)
PULSE_SINK=kgbqa node e2e/av.cjs /tmp/kgb-capture
pactl unload-module "$module"
```

Pass one or more route names after the directory to select games. Set CHROMIUM for a different binary, KGB_BASE for a different build with a trailing slash, and W and H for the CSS viewport. Use a fresh directory per run. The script uses real touchscreen events with hit testing, checks image decoding and logs HTTP failures. It captures real browser output even when CPU contention makes playback uneven. To listen to a raw file, run `ffplay -f s16le -ar 24000 -ch_layout mono /tmp/kgb-capture/highlow.raw`.

Check the two screenshots, action log, and sound together. For Story Path, inspect the intermediate frame and video position as well. A signal peak alone cannot distinguish speech from an effect. The attached review also compares short waveform fragments from recorded files with the PulseAudio capture. The evidence covers Chromium in English on a 390 × 844 touch viewport. No physical-device, child, screen reader or human pronunciation scores are implied.

## Per-game notes

The observations below combine public samples, branch checks and prompts for future reviewers. The paired captures are in the accompanying browser report.

### spotit

Two ringed boards keep the pictures legible. The deployed miss played a short effect while the instruction was silent. The new lookup restores the recorded instruction despite its exclamation mark.

### diff

The two farm views keep the same scale. The call to find changes and success sound both registered. Check that an edge difference can be reached without hitting the neighboring picture.

### hidden

The target strip stays visible while searching the jungle. A correct tap advanced the counter. Check the smallest partly hidden animal with a finger.

### memory

A matched pair remains exposed. Check whether the flip sound stays distinct from the success cue on quick second taps.

### puzzle

Peek and two tile selections exercised both the complete picture and its cut edges. Check that returning from peek preserves the selected piece.

### shadow

The silhouette dominates the choices, so the art carries the puzzle. A miss produced a distinct sound. Check the closest two silhouettes without color.

### oddone

The spoken category changes with the board. The odd tile advanced the count. Check that children can explain the grouping without relying on picture size.

### rules

The instruction banner is visible above the tiles. One correct object updates the within-round count. Compare that count with the persistent round counter.

### sticker

Added the invitation to decorate. The category and tray occupy most of the lower screen. Selecting a dress and tapping the farm exercised placement. Check the stage after scrolling the tray.

### story

The public scene relied on glowing regions. New labeled buttons expose the same choices. The captured acorn video decoded between two illustrated pages. Check both the hotspot and text route.

### bingo

The public grapes round had an effect without its spoken target. The branch can use the recorded noun when a full instruction is missing. Compare the displayed noun with the audio.

### cm-shapes

The backs conceal both halves of the relationship. The public triangle and object match had no spoken shape in the recording. Added shape cues and a spoken goal.

### cm-animals

The public fox pair produced a success sound without its animal call. Added recorded calls for the eight-animal deck, reusing existing clips where available. Check the sound card before revealing its partner.

### cm-mixed

Different card types share a consistent grid. A spoken introduction now sets up the switch between matching rules. Check the first card after a rule change.

### musicbox

Five stage taps produced note output as the balloon moved. The picker now has a recorded English invitation. Listen for an attack per tap and space for the previous note to decay. This sample covers one journey.

### escape

The chest and pillow produced different sounds and prompted a search for the key. Check that the item is distinguishable at its smaller tray size.

### phonicsdoors

The initial door, correction and repeated prompt produced actual audio. Check the consonant against the visible letters, especially visually similar ones.

### missingletter

The blank is separate from the three possible letters. A miss produced a correction followed by a replay. Check the blank after the monster moves.

### letters

The public instruction named W and repeated after the selection. The branch adds the opening cue before Play. Check whether the second prompt is still audible after an immediate retry.

### sounds

The public English board combined a consonant cue with three pictures. Check the isolated sound by ear alongside the caption. Automatic transcription is unreliable for phonemes.

### rhyme

The public snake prompt paired an illustration with spoken language. Check that the child can identify the rhyme with the labels hidden.

### spell

The public guide letters were washed out. The new purple letters stay distinct from the gold tiles. Check the change from a dotted slot to a confirmed letter.

### listenchoose

The public selection could play only an effect on a browser without a device voice. Case and punctuation variants now resolve to recorded words. Compare first play and speaker replay.

### cm-picword

Both faces need the same spoken vocabulary. The branch now finds capitalized recordings for plain nouns. Check a new picture before the printed word is visible.

### cm-picspeak

A speaker symbol alone cannot identify the card. The updated sample includes real recorded vocabulary. Compare the two faces by ear with captions off.

### cm-colors

The swatch and word share one identity. Added spoken color names. Check that a color name stays intelligible over the match sound.

### cm-letters

Capital and lowercase partners use the same letter name. Exclamation-marked recordings now work for single letters. Check an easily confused pair.

### count

Tapping two objects produced number clips. Added the opening instruction before the count. Check the relationship between each spoken count and the object that changed state.

### numbers

The numeral and speaker sit together above the answer tiles. Check that the next number is spoken only after the confirmation.

### compare

A correct plate moved the round forward. The packed side remained legible. Check another board where the winning group has smaller individual icons.

### balance

The first miss played only an effect. Added the missing spoken instruction. White numerals against teal were faint. Dark numerals now distinguish each option above its small icon row. Check the smallest grouping on a compact phone.

### sums

The branch showed two distinct groups beside the equation. Repeated 1 + 1 reviews now require an intervening total. Inspect the cues as the new group arrives.

### cm-numdots

The dot pattern and numeral share a number recording. Check that the timbre stays consistent across the two card types.

### cm-numhan

The public match showed 四 alongside 4. Check for missing glyphs on other operating systems and confirm the spoken number with both faces visible.

### highlow

The public sample produced pitched tones. The branch uses darker directional labels and recorded English guidance. Check that the second tone finishes before any narration.

### bells

The bells sit at different heights. Replay and a bell tap produced sound. Check for a clear boundary between the demonstration and the first answer.

### echobeat

The drum changes from a faded listening state to an active target. Check the recorded beat and tap sounds separately. Automated tap timing cannot rate a child’s rhythm.

### steadybeat

The pulsing heart and progress dots separate demonstration from response. Check whether the beat remains clear after consecutive taps.

### fastslow

The rabbit and turtle provide a second cue alongside the labels. Stronger contrast and recorded instructions support the tempo comparison.

### samediff

Two rows show the phrase contours. The corrected progress chip counts completed rounds after help. Independent performance still belongs in the learning record.

### carmode

The public flash placed white text over a pale disc. The branch uses dark text. The tap and timed prompt are audible. Treat a timed reveal separately from an answer.
