# Kids Game Box · Handmade toy theatre

**Show one toy, one action and one visible consequence.** A child should be able to point to the object that makes something happen before an adult reads the instructions. Use a picture book for the setting and real toy materials for things the child can touch.

![Red enamel bell](../assets/game/gallery/bell-red.png)
![Blue songbird](../assets/game/gallery/up.png)

## Where the direction comes from

Use [UNICEF’s RITEC Design Toolbox](https://www.unicef.org/childrightsandbusiness/workstreams/responsible-technology/online-gaming/ritec-design-toolbox) and its [game design cards](https://www.unicef.org/childrightsandbusiness/reports/ritec-game-design-features-childrens-well-being-card-deck) as the review guide. Look specifically for agency, a manageable challenge, and feedback that lets a child see what they have learned. Give the child control over replay, pace and leaving. Preserve a successful step through a mistake.

[Apple’s game design guidance](https://developer.apple.com/design/human-interface-guidelines/designing-for-games) informs learning through play and legibility. The [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/basic/) inform spacing, alternative cues and simple input. [Sago Mini School](https://sagomini.com/school/) is a useful example of play-led preschool activities. Keep our own characters, art and interactions.

RITEC is a broader child well-being framework. The theatre, visual recipes, numbers and release checks below are Kids Game Box design decisions.

## Art direction

**At arm’s length** the subject should read as a recognizable toy. **Up close** the child should see where to touch it. Use rounded silhouettes, a highlight from above, reflected color underneath and a small contact shadow. Keep cues on the object. Reserve decorative detail for the edges. Backgrounds stay still while a child listens, counts or searches.

| Setting | Play pieces | Give the scene a purpose |
| --- | --- | --- |
| Concert stage | Enamel bells, drum, paired birds, hare and turtle | A note lights its source. Two matching birds mean same. The child can hear the phrase again. |
| Schoolroom | Honey maple letters, hinged doors, illustrated word cards | Use the same glyph for the model and its movable piece. Distinguish the recessed slot from the raised block. |
| Felt table | Cloth-backed decks, bingo punches, puzzle frames, sticker sheets | Card backs are identical within a deck. A shadow under the piece signals that it can move. |
| Shore | Counting trays, beads and number tokens | A tap advances one bead. Keep sets equally spaced so an area difference cannot answer a quantity question. |
| Meadow | Picture specimens and field notes | Separate the rule from the examples. Give all choices the same visual weight. |
| Dusk | Moon silhouettes, open picture books, musical journeys | Let the illustration lead. Keep narration and controls on quiet, contrasting surfaces. |

| Role | Color | Use |
| --- | --- | --- |
| Ink | `#143958` | Dark text, recessed counters |
| Paper | `#FFF4D9` | Quiet reading surface |
| Brass | `#FFDE80` | Highlights on dark surfaces |
| Teal | `#126364` | Navigation and outlines |
| Wood | `#B56B36` | Lit edges and contact shadows |

Use the existing rounded display face for names and short answers. Use the body face for instructions. Preserve full script-specific glyphs. Keep ink on paper or paper on a dark field. Avoid text across busy art. Target 4.5∶1 text contrast and 3∶1 for essential non-text outlines. Measure the lowest-contrast state, including disabled and highlighted examples.

## Draw the actual round first

1. Sketch the action at 390 × 844. Test again at 320 × 568, 844 × 390, 1024 × 768 and 1280 × 800. Leave room for browser bars. On desktop aim for a board spanning 50–80% of the available width or 60–85% of its height. A lone instrument can be smaller if its cue is close.
2. Keep a single home or levels action, short instruction and progress cue in the same positions. Use at least 44 × 44 CSS pixels for controls. Aim for 64–96 for toddler answers and 8–16 between adjacent targets. Keep full-scene hit regions in the image coordinate space.
3. Demonstrate the first step by lighting or moving the playable object. Try the opening round with sound off, then hide the words. Any necessary cue that disappears needs a second channel. A listening exercise can offer picture practice. Report the skill actually tested.
4. Test a wrong pick, a double tap, replay, a correct answer and exit during feedback. A miss should retain earned progress and show a specific next action. A win should show the relation learned before the next round starts.
5. Run the longest translation and largest board. Check keyboard focus, slower input, sound-off cues and reduced motion. Never crop a final choice to fit a decorative frame.

## Review anchors

Score each dimension from 0 to 3. **0** blocks play, **1** requires adult explanation, **2** works independently with a cue, **3** transfers to a new example. Mark unobserved behavior **unverified**. Record device, language, setting, action, response and evidence.

| Dimension | Weak example | Strong example |
| --- | --- | --- |
| Learning | Higher is always the left answer | The child hears a new interval and can trace its direction |
| First play | A paragraph explains a blank board | The first bell rings, glows and waits for imitation |
| Toddler UX | A drag fails silently near the slot | A tap alternative or forgiving drop finishes the action |
| Art | A music symbol inside a generic panel | An enamel bell on a lit stage with its own shape mark |
| Motion | All props bounce during the cue | One bell responds. Reduced motion keeps its highlight |
| Audio | Success chime covers the next syllable | Replay restarts cleanly. Speech stays intelligible on a phone speaker |
| Polish | A wrong answer makes the deck jump | The same piece stays under the finger while feedback plays |
| Collection | A second deck differs only by costume | The deck changes the relation, such as spoken word to picture |

Listen with headphones and the device speaker at the same volume. Check onset, tails, replay overlap, clipping, distracting level changes, voice consistency and timing against the visual cue. Have a fluent speaker verify pronunciation. Capture the actual interaction and sound. Automated runs cannot supply listener ratings.

**Keep** a distinctive, understandable loop. **Improve** one with a specific failed check. **Consolidate** two games that teach the same relation with the same input and feedback. **Hold** a release for a blocked task or an unverified essential pronunciation or scene. **Remove** only after confirming that the skill, saved progress and old links have a home.

## Artwork and implementation

Generate prop sheets with a shared light source, material, camera angle and transparent silhouette. Inspect each cutout at its smallest size. Put letters, numbers and answer marks in React so translation and correctness stay testable. Use image or video models for alternate environments and short reactions. Keep countable objects, geometry and hit targets deterministic. Check the first and last frame, object continuity, timing and a still alternative before shipping a loop.

```tsx
<Pressable accessibilityRole="button" accessibilityLabel={bellLabel(i, lang)}
  onPress={() => onBellTap(i)} nativeID={glowIdx === i ? "bell-lit" : undefined}>
  <Prop art={bellArt[i]} size={bellSize} />
  <Text>{BELL_MARKS[i]}</Text>
</Pressable>
```

Start with the game component for the control, state and accessible name. Set its environment in [Playroom](../src/components/Playroom.tsx). Use [web styles](../src/components/playroomStyles.ts) for material, depth and responsive finishing. Verify the released web export with a real browser. Compare the first playable frame, a miss and a success against the previous version at the same size.

## Capture the playable frame

Serve an exported web build locally and set `KGB_BASE` to its full application URL including the trailing slash. Use Chromium and the `playwright-core` environment described in [the browser tests](browser-av.md). The script uses a fresh browser context with English and automatic difficulty by default.

```sh
node e2e/playrooms.cjs audit_out/desktop 1280 800
node e2e/playrooms.cjs audit_out/phone 390 844
LEVEL=hard LANG_CODE=ja node e2e/playrooms.cjs audit_out/tablet 1024 768 letters numbers bingo
```

This check enters the first available scene, taps Play when present, and captures the loaded board with sound off. It checks scenery bounds and buttons outside the viewport, excluding the scrolling sticker tray. Open each image and check hierarchy and overlap yourself. Use [the persona scenarios](personas.md) to exercise actions beyond entry.
