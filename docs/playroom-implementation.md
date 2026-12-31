# Implementing the Kids Game Box design language

Use [Handmade toy theatre](playroom-design.md) when planning and reviewing a change. The guide states the design target. Existing screens can still differ. Avoid changing the whole theme to fix a single board.

## Follow an action through the project

| Question | Start here | Before merging |
| --- | --- | --- |
| What does the child tap in the menu? | [MenuCard](../src/components/MenuCard.tsx) and [menu catalog](../src/menuCards.ts) | Carry the same subject from the cover into the round. Keep the current release settings. |
| Where are exit, language and score? | [GameShell](../src/components/GameShell.tsx) | Use the common navigation and progress controls. Keep keyboard order consistent with visual order. |
| Which room and material? | [Playroom](../src/components/Playroom.tsx) and [web styling](../src/components/playroomStyles.ts) | Set scenery behind the game. Keep the image coordinate system and hit areas aligned. Verify the native fallback separately. |
| Which color and font? | [Theme](../src/theme.ts) | For body copy use `ink`, `inkSoft` and `paper`. Stage navy, warm cards and dark action teal are role-specific guide colors. They are not aliases for the default theme values. |
| How does a miss recover? | [High or Low](../src/games/highlow/HighLowGame.tsx) and [the reading screen](../src/games/reading/ReadingScreen.tsx) | Preserve the prompt and score, stop competing speech and offer one relevant cue. |
| Who owns state? | [MemoryBoard](../src/components/MemoryBoard.tsx), [TapScene](../src/components/TapScene.tsx) and the individual game | Use the game state for score, visible changes and accessible labels. Put decorative images outside the accessibility tree. |

## Review the round, including nonideal states

- Specify the learning goal, available cues, fallback activity and the nearest game in the collection. For open play specify an action, its consequence and how to start again.
- Capture the menu, first action, replay, a miss, help, a correct retry, win or voluntary exit and restart. Check loading and interrupted media. A failed asset should leave a clear retry or exit.
- Verify focus visibility, order and keyboard activation. Update the accessible state after a tap. Announce a single result, avoiding duplicate narration and private answers on hidden cards. Check an actual screen reader.
- Inspect every translated control in English, Japanese, Mandarin and Cantonese. Check all available difficulty levels. Include the longest answer, smallest target and widest spread of choices.
- Use the [full session review](full-sessions.md), [persona scenarios](personas.md), [browser audio review](browser-av.md) and [interactive checklist](playtest-checklist.html). Describe the evidence from browsers, devices, fluent listeners and children separately.
- Keep photographic or video references for generated art separate from gameplay data. Check silhouettes, source consistency, edge mattes and a reduced-motion still before registration. Follow the [story pipeline](STORYBOOK_PIPELINE.md) for story clips. Never regenerate an entire search board for a single difference.

## Example of a control

Keep the visible symbol and the sound tied to the same index. The following excerpt illustrates the pattern. The [actual instrument](../src/games/bells/BellsGame.tsx) also handles playback, feedback and layout.

```tsx
<Pressable accessibilityRole="button" accessibilityLabel={bellLabel(i, lang)}
  onPress={() => onBellTap(i)} nativeID={glowIdx === i ? "bell-lit" : undefined}>
  <Prop art={bellArt[i]} size={bellSize} />
  <Text>{BELL_MARKS[i]}</Text>
</Pressable>
```

## Capture the playable frame

Serve an exported web build locally and set `KGB_BASE` to its full application URL including the trailing slash. Use Chromium and the `playwright-core` environment described in [the browser tests](browser-av.md). The script uses a fresh browser context with English and automatic difficulty by default.

```sh
node e2e/playrooms.cjs audit_out/desktop 1280 800
node e2e/playrooms.cjs audit_out/phone 390 844
LEVEL=hard LANG_CODE=ja node e2e/playrooms.cjs audit_out/tablet 1024 768 letters numbers bingo
```

This check enters the first available scene, taps Play when present, and captures the loaded board with sound off. It checks scenery bounds and buttons outside the viewport, excluding the scrolling sticker tray. Open each image and check hierarchy and overlap yourself. Use [the persona scenarios](personas.md) to exercise actions beyond entry.

## Maintain the illustrated handbook

Edit [the guide](playroom-design.md) first. The screenshots under `docs/playroom/` show local web captures from the storybook and playroom revisions. The two phone captures show the compact layout before and after the spacing repair. Keep images free of personal data. Save screenshots in the app’s Git LFS format.

After installing the project's font packages and Pandoc 3, run the following command from the project root. The output includes the fonts, their licenses, and the referenced illustrations. It can be read offline.

```sh
python tools/render_design_guide.py Kids-Game-Box-Design-Language.html
```

Print from Chromium with A4 paper, background graphics enabled, scale 100% and browser headers and footers off. Inspect every sheet for overflow after editing. Each chapter uses a separate sheet. Check color ratios again when values change and review any source citation whose meaning changed.
