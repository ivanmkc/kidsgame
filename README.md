# Kids Game Box 🎪

Kids Game Box is an Expo collection of picture, language, number, matching,
music and story activities. The interface supports English, Japanese,
Mandarin and Cantonese. Many activities use spoken prompts for pre-readers.
Voice availability depends on the recording library and device speech support.

**Play:** https://ivanmkc.github.io/kidsgame/

## Design language

Start with [Handmade toy theatre](docs/playroom-design.md) for the interaction patterns, art direction, palette, typography, sound and review criteria shared across all 41 activities. The [implementation notes](docs/playroom-implementation.md) map these rules to the Expo components and explain how to capture and compare a playable round.

## Storybook pipeline (the new story style)

Interactive books where choices are **hotspots inside the picture**, tapping
one plays a **Veo clip of the hero doing that action**, choices carry real
consequences (comic "oopsie endings"), and every ending is bespoke to the
path taken. One command generates a whole book from a data spec:

```bash
bash tools/gen_storybook.sh <story_id>
```

Full authoring guide + quality gates: [docs/STORYBOOK_PIPELINE.md](docs/STORYBOOK_PIPELINE.md).
Agent runbook: `.claude/skills/storybook-pipeline/`.

## Games

The [playthrough report](docs/collection-playtest.md) includes the results of
five automated passes through the development catalog. Download the
[offline checklist](docs/playtest-checklist.html) and open it locally for
game-specific review tasks and exportable notes.

The [menu catalog](src/menuCards.ts) defines the selectable activities.
The [shipping script](tools/ship.sh) filters unfinished activities and scenes.
See the [collection review](docs/collection-review.md) for design decisions
and the [implementation report](docs/collection-follow-through.md) for
changes, remaining checks and instructions for building the offline review tools.

| Activity | What the child does |
|---|---|
| Spot It, Find the Difference, Hidden Objects | Search two cards, compare pictures or find a tray object in a scene. |
| Memory, concept decks | Find identical pairs or connect two representations of the same idea. |
| Puzzle, Sticker, Story | Swap tiles, decorate a scene or choose what happens next. |
| Literacy | Listen for sounds, recognize symbols, rhyme and build words. |
| Numbers | Count a group, compare two sets, complete a total or combine groups. |
| Listening | Compare pitch, tempo or phrases in three rounds or a full game. |
| Play along | Explore sounds, remember a pattern, keep a pulse or echo a rhythm. |

## How the art pipeline keeps gameplay honest

`tools/generate_assets.py` (Python, Vertex ADC — no API keys):

1. **Icons** — NBP draws stickers on a magenta backdrop; border-median chroma-key →
   trimmed transparent sprites; a vision judge confirms each subject.
2. **Scenes** — NBP generates the base illustration; every difference / hidden object
   is added by **patch-local masked inpainting**: the model only ever sees a padded
   crop around the target rect, the edit is composited back so pixels outside the
   rect are untouched — the rect *is* the tap hitbox, exactly.
3. **Verification** — pixel gates (min/max change, context-ring drift) catch
   non-edits and re-renders; a strict-min two-question vision judge (Gemini Flash)
   confirms each change is visible to a young child and naturally blended. Failed
   objects are swapped from an alternates pool and retried; scenes only ship
   complete.

The manifest (`src/assets/manifest.json`) carries scene metadata + hitboxes and is
validated by the vitest suite (bounds, overlaps, counts, files on disk).

## Develop

```bash
npm install
npm run web                       # dev server
npm test                          # vitest: game logic + manifest invariants
python3 tools/generate_assets.py  # regenerate art (resumable; --only icons,diff,hidden,ui)
python3 tools/compress_assets.py  # scenes PNG→JPEG + manifest rewrite
node tools/gen_images_ts.mjs      # regenerate the static require() map
python3 tools/shadow_confusability.py  # Shadow Match: no two icons cast the same silhouette
```

## Deploy

```bash
npx expo export --platform web    # baseUrl /kidsgame → dist/
# push dist/ (+ .nojekyll) to the gh-pages branch
```

See the [Chromium playtest and audio review](docs/browser-av.md) for real-browser findings and capture instructions.
