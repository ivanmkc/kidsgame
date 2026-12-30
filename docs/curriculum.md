# Kidsgame Curriculum

This curriculum organizes the games by learning strands and levels for ages 3-7, establishing a foundation for shared content sets and a learning path.

## How play adapts

Select the rabbit or panda on the menu to choose a local learner. **All · Auto** leaves every scene available and starts each new game at Easy. Choosing Easy, Medium or Hard overrides the automatic level. Open the grown-up settings to see independent completions, total completions and the suggested automatic level for the active learner and language.

A win always earns the celebration. A correct response after a mistake or an answer cue counts as a completion with help. When the child needs more practice, the green replay button offers it and the next game stays available. Tap the speaker on the win message to hear the options. Parental visibility settings still apply.

### Evidence and difficulty

- The game records one observation per challenge. Repeated misses on the same challenge count once. A first miss is recorded even if the child leaves. Only completed challenges enter the completion totals.
- Auto increases one level after at least seven independent responses in the last eight, ending with an independent response. It reduces one level after at most two independent responses in the last six. The new level starts on the next board or session. Explicit difficulty choices still contribute to completion totals and review, and leave the automatic level unchanged.
- Listen & Choose also expands its choices after four and eight independent responses within a session. A coached answer still moves the game toward its win.
- With help on at least one in four challenges or an outstanding review item following a supported response, the win screen recommends practice. Listen & Choose, Letters, Sounds, Rhyme, Spell, Numbers, Count and Sums can revisit specific items after two intervening completions or on the next visit. Review uses the same tier. Sums revisits a total with a fresh grouping and Rhyme revisits a sound family.
- Memory and Concept Match score recall only when the first card's partner has appeared on a prior turn. Puzzle measures swaps that place a tile, and a peek marks the next success as assisted. A hint for a specific hidden object or difference follows that target. These measures describe performance within each activity and should not be compared across games.
- Two-player and cooperative turns do not update solo evidence. Car Mode scores submitted answers only. Music Box, Sticker and Story offer a related activity on returning to the menu without scoring creative choices.

### Short practice activities

The next-game button offers optional exercises between selected games. The child can skip directly to the destination. The first task models the answer with a green cue. The cue fades for independent attempts and returns after two misses. Recent independent successes let returning learners skip the model. The speaker repeats each prompt.

| After | Practice | Destination |
|---|---|---|
| Number Hunt | Recognize one to three dots | Count |
| Count | Continue a shape pattern | Compare |
| Shape matching | Continue a shape pattern | Count |
| Compare | Match equal quantities, then complete a set of five | Number Balance |
| Number Balance | Find the missing part of a total | Sums |
| Letters in English | Blend an onset with the ending “at” and choose a picture | Spell |
| Bingo | Understand paired nouns and a short sentence | Story |

These are short introductions. The longer game designs below remain future work. New prompts use the existing speech system, including browser speech synthesis when a recorded clip is unavailable.

### Storage and validation

Progress stays on the device under `kgb.learning.v1` in browser storage or native AsyncStorage. It is separated by player slot, language and game or deck. Each record contains counters, the automatic tier, up to eight recent results and up to eight review targets. Storage failure falls back to the current session. No learner names or new analytics events are needed.

The thresholds are starting assumptions. To evaluate them, try a new profile, a returning profile and one that uses frequent hints. Compare independent responses on fresh examples and on a later visit. The counters alone cannot establish retention.

## Strands and Levels (Ages 3-7)

### 1. Early Literacy

- **Level 1 (Age 3-4):** Phonological awareness
- **Level 2 (Age 4-5):** Letter-sound
- **Level 3 (Age 5-6):** Blending
- **Level 4 (Age 6-7):** Sight words

### 2. Numeracy

- **Level 1 (Age 3-4):** Subitizing
- **Level 2 (Age 4-5):** Counting
- **Level 3 (Age 5):** Comparing
- **Level 4 (Age 5-6):** Part-whole number decomposition, set equivalence, shapes and patterns
- **Level 5 (Age 6-7):** Adding within 10

### 3. Music and Rhythm

- **Level 1 (Age 3-4):** Basic exploration
- **Level 2 (Age 5-6):** Intermediate rhythm and pitch
- **Level 3 (Age 6-7):** Advanced beats

### 4. Languages EN/JA/ZH

- **Level 1 (Age 3-7):** Core vocabulary and listening

### 5. Executive Function

- **Level 1 (Age 3-4):** Visual discrimination and attention
- **Level 2 (Age 5-6):** Working memory and cognitive flexibility
- **Level 3 (Age 6-7):** Planning and multi-step logic

## Game Mapping

### Early Literacy

- `listenchoose` - Phonological awareness (Level 1)
- `rhymegame` - Phonological awareness (Level 1)
- `sounds` - Phonological awareness (Level 1)
- `letters` - Letter-sound (Level 2)
- `spell` - Blending (Level 3)
- `bingo` (phonics mode) - Phonological awareness (Level 1)
- `story` - Sight words (Level 4)

### Numeracy

- `numbers` - Numeral recognition with a small-quantity practice activity (Level 1)
- `count` - Counting (Level 2)
- `compare` - Comparing (Level 3)
- `balance` - Part-whole number decomposition (Level 4)
- `sums` - Adding within 10 (Level 5)

### Music and Rhythm

- `bells` - Music and Rhythm (Level 1)
- `musicbox` - Music and Rhythm (Level 1)
- `samediff` - Musical phrase comparison (Level 1), bridging Music Box and High or Low
- `fastslow` - Music and Rhythm (Level 2)
- `highlow` - Music and Rhythm (Level 2)
- `steadybeat` - Music and Rhythm (Level 2)
- `echobeat` - Music and Rhythm (Level 3)

### Languages EN/JA/ZH

- `carmode` - Languages EN/JA/ZH (Level 1)
- `bingo` (name mode) - Languages EN/JA/ZH (Level 1)

### Executive Function

- `shadow` - Executive Function (Level 1)
- `sticker` - Executive Function (Level 1)
- `diff` - Executive Function (Level 1)
- `hidden` - Executive Function (Level 1)
- `oddone` - Executive Function (Level 1)
- `conceptmatch` - Executive Function (Level 2)
- `memory` - Executive Function (Level 2)
- `puzzle` - Executive Function (Level 2)
- `escape` - Executive Function (Level 3)
- `rules` - Executive Function (Level 3)
- `spotit` - Executive Function (Level 3)

## Map Gaps & New Game Specs

- **Set Equivalence Game (Numeracy - Level 4):**
  - **Spec:** A game teaching set equivalence ("equal / same") as a complementary concept to part-whole number decomposition (`balance`).
  - **Path:** Follows `balance` and leads to `sums`.

- **Number Balance Scale & Drag Mechanics (Numeracy - Level 4):**
  - **Spec:** Interactive balance scale mechanics with tilting animation and drag-and-drop apples/number weights as detailed in [Detailed Design](part-whole-design.md).
  - **Path:** Follows `balance` part-whole decomposition.

- **Shapes and Patterns Game (Numeracy - Level 4):**
  - **Spec:** A game where kids identify geometric shapes and complete visual
    patterns. [Detailed Design](shapes-patterns-design.md)
  - **Path:** Follows `compare` and leads to `sums`.

- **Word Family (Early Literacy - Level 2.5):**
  - **Spec:** Advanced Phonics: Onset-Rime & CVC Blending. [Detailed Design](word-family-design.md)
  - **Path:** Follows `letters` (Level 2: Letter-sound) and leads to `spell` (Level 3: Blending).

- **Sentence Builder (Languages EN/JA/ZH - Level 2):**
  - **Spec:** A game focusing on constructing simple sentences using vocabulary learned. The child drags word tiles into slots to build a descriptive sentence (e.g. "Dog eats apple"). [Detailed Design](sentence-builder-design.md)
  - **Path:** Follows `carmode` and leads to `story`.
