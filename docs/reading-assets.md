# Reading rewards and voices

## Character source

The reading design references external animation samples. No corresponding master stills or clips were present in this checkout. The app uses a locally drawn character with independent arm pivots, a shared set of normalized facial anchors and three coat colors in `src/games/reading/Monster.tsx`. The dance, rising bubbles and sprouting hair run on React Native Animated. Reduced motion shows the same character in a static pose. These rewards require no new image files, video files or network access.

Three door rewards also use the existing cat, frog and rabbit illustrations via `SPOTIT_ICONS`. These are the same art assets used in other games. No browser-based media was generated or downloaded for this implementation.

## Spoken prompts

The authoritative prompt list is `tools/reading_speech_lines.json`. Run `KGB_DUMP=1 npx vitest run src/games/__tests__/speechdump.test.ts` after corpus changes. The set includes nine individual sounds, five short words, 23 three-letter words, a retry and a final celebration. The UI can change language independently of the English prompts. The replay control explicitly enables sound only after a user gesture.

Listen at the app's playback rate. Check each consonant for added vowels or a spoken letter name, each word for natural pronunciation rather than spelling, and all clips for cutoffs or silence. A successful lookup does not establish correct pronunciation. Keep the production hold until the listening review and iPad Safari playtest pass.

## Preview inventory

All 39 MP3s use local Kokoro English speech. See [voice credits](../public/voice-credits.txt). The first isolated sounds sometimes included speech artifacts. Replacement takes use a separate “Listen” cue and short, edited samples from ball, dog, leaf, moon, nose, pop, sun and top. The sustained sounds use repeated segments. A first listening pass at 1.15× checked for missing prompts and obvious extra syllables. In particular, verify that the short stops are distinct and that “on” has a clean ending before enabling production.

| Prompt | File under public/voice | Seconds | Bytes |
| --- | --- | ---: | ---: |
| Find the word am. | 20f52c49867d56c6.mp3 | 1.63 | 11732 |
| Find the word an. | 6f015969aaafacd6.mp3 | 1.73 | 13148 |
| Find the word at. | da584e2d966a3373.mp3 | 1.63 | 12308 |
| Find the word bag. | f47ffbf147ecbd36.mp3 | 1.68 | 11972 |
| Find the word bat. | 764bfc39fc48b15e.mp3 | 1.63 | 12284 |
| Find the word bet. | 6558fc9a543ab58d.mp3 | 1.73 | 12524 |
| Find the word bin. | bbe5dd4744487292.mp3 | 1.73 | 12212 |
| Find the word bit. | a116f33fa8c760a2.mp3 | 1.66 | 12212 |
| Find the word bun. | 25d54f882f664898.mp3 | 1.66 | 11636 |
| Find the word can. | 2b9248ab5e7a3da7.mp3 | 1.68 | 12260 |
| Find the word cap. | c27c9237e06d1a6b.mp3 | 1.63 | 11708 |
| Find the word cat. | 76c09ce236081461.mp3 | 1.66 | 12380 |
| Find the word cot. | d008774217f202a3.mp3 | 1.70 | 12428 |
| Find the word cut. | f59a4f3a4abbcd79.mp3 | 1.66 | 12212 |
| Find the word fun. | 3c5fe3041e1b4d16.mp3 | 1.75 | 12260 |
| Find the word hat. | aaf2f9f0d8d181be.mp3 | 1.63 | 11660 |
| Find the word hit. | ccf36dd3191e0876.mp3 | 1.66 | 11996 |
| Find the word hot. | 1658993517574d9d.mp3 | 1.73 | 13076 |
| Find the word in. | f01798c623367e17.mp3 | 1.63 | 11708 |
| Find the word mat. | 2ba942f7813ad3d2.mp3 | 1.56 | 12476 |
| Find the word on. | 60adb4af3cf7a7b9.mp3 | 1.68 | 12596 |
| Find the word pin. | d80c9ef5ec02df72.mp3 | 1.66 | 11852 |
| Find the word rag. | c07746183f09bc50.mp3 | 1.68 | 12788 |
| Find the word rat. | 33283252a29f8ab8.mp3 | 1.66 | 12308 |
| Find the word sat. | 73dc233a3fc19036.mp3 | 1.68 | 12284 |
| Find the word sun. | d6a39f707c0f08bc.mp3 | 1.68 | 11804 |
| Find the word tag. | 9cd84b20555771d6.mp3 | 1.70 | 11948 |
| Find the word tin. | b2697cd856a555c1.mp3 | 1.70 | 11660 |
| Listen again! | 27afb2313881cc1e.mp3 | 1.39 | 9524 |
| Listen: b. | 91270d240bcca914.mp3 | 1.25 | 7484 |
| Listen: d. | 9672b3e536959ee6.mp3 | 1.25 | 7652 |
| Listen: fff. | 030b5746b2ad2123.mp3 | 1.61 | 10220 |
| Listen: lll. | 204cc130016ee963.mp3 | 1.51 | 9116 |
| Listen: mmm. | a72bd17f0c89fad3.mp3 | 1.61 | 9860 |
| Listen: nnn. | e8a7970f8ecea3a3.mp3 | 1.61 | 9932 |
| Listen: p. | 8e34104cc772616b.mp3 | 1.27 | 7772 |
| Listen: sss. | 72eb7192a0e84aa6.mp3 | 1.61 | 10868 |
| Listen: t. | 52f421e6ebac106d.mp3 | 1.30 | 8468 |
| You found six friends! | 5bd19c2405499944.mp3 | 1.78 | 13436 |

Total audio size for the two games is 445,764 bytes. No additional video files are required.
