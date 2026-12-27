# Scaffolded learning integration

Review of the 84 open pull requests and eight open issues in [ivanmkc/kidsgame](https://github.com/ivanmkc/kidsgame) against master at `29fd737` and the local mastery changes. These are local adaptations. GitHub merge and issue states are unchanged.

## Changes by area

| Area | PRs used in whole or part | Result |
| --- | --- | --- |
| Difficulty and numeracy | #2, #768, #751, #901, #849, #735, #729 | Menu details use the player's suggested or manually selected level for supported cards. Compare leads to Number Balance, then Little Sums. Balance shows quantities and records assisted attempts. Count has a landscape layout and language tests. |
| Matching and categories | #950, #947, #928, #842, #804, #741, #718, #704, #648 | Mixed boards sample eight decks and avoid duplicate concepts. Hard supports eight animal pairs. Rule Time and Odd One Out share localized categories. Shadow sizes stay positive. |
| Literacy and listening | #793, #784, #774, #750, #738, #733, #708, #578, #116 | Letter Hunt has a captions switch. Listen and Choose retains the board across language changes. Rhyme supports replay and handles difficulty changes. Spelling and initial sounds include round and pronunciation fixes. |
| Search, stories and play | #939, #867, #848, #839, #798, #785, #754, #742, #702, #630, #611, #289 | Spot It inactivity restarts after a miss. Hard hidden scenes draw more targets. Tapping an omitted object counts as a solo miss while retaining the existing visual and spoken guidance. Story choices support replay, clean history and one-step retry. |
| Music and interaction | #945, #943, #942, #877, #777, #771, #763, #760, #759, #758, #722, #712, #678, #675 | Restored Music Box on the menu. Added input locks, progress and celebration fixes, sound priming and language-switch tests. Car Mode starts after a tap. |
| Shared systems | #926, #788, #781, #776 | Removed duplicate Bingo shout code, corrected feedback accessibility states, refreshed speech data and aligned fallback navigation with the menu. |

## Issue checks

| Issue | Findings and remaining work |
| --- | --- |
| [#14](https://github.com/ivanmkc/kidsgame/issues/14) | Localized the Rule Time instructions, recall cues and distractor feedback in English, Japanese, Mandarin and Cantonese. |
| [#15](https://github.com/ivanmkc/kidsgame/issues/15) | Little Sums switches the equation and answers together without changing the problem. Hard defaults to Han numerals outside English. |
| [#16](https://github.com/ivanmkc/kidsgame/issues/16) | Night, Sky and Deep already have positive-sized hotspots for every choice on all 11 branching pages each. Added regression tests. Box presence does not establish alignment with the artwork. |
| [#30](https://github.com/ivanmkc/kidsgame/issues/30) | Fixed the voice collector and refreshed the speech inventory. Of 32 current category prompts, only three English prompts had exact entries in the existing voice map. Audio synthesis and listening checks remain. The Google synthesis SDK was unavailable. |
| [#31](https://github.com/ivanmkc/kidsgame/issues/31) | Kept the existing Mandarin vowel distinctions. A native speaker still needs to review the rhyme assignments. |
| [#32](https://github.com/ivanmkc/kidsgame/issues/32) | Fixed the silhouette audit to handle both quote styles and stop at the end of each record. It recognizes two declared pairs. Panda and fox still reach 0.895 overlap. Replacement artwork and a repeat audit remain. |
| [#33](https://github.com/ivanmkc/kidsgame/issues/33) | Current hard mode fills smaller categories with repeats. Tested all four categories on nine-tile boards and excluded overlapping intruders. Additional sprites are needed for fully distinct boards. |
| [#34](https://github.com/ivanmkc/kidsgame/issues/34) | Knock Knock Phonics and Monster’s Missing Letter remain separate planned games with their own reading settings, English speech and animated rewards. No new reading routes or media were added. |

## Other proposals reviewed

- #789 would duplicate High Low's existing language-change narration. #797 combines prompts that currently use reusable clips. Kept the existing narration paths.
- #748, #591, #367, #357, #344, #331, #328, #323, #280, #266, #265, #258, #196, #193, #171, #146, #140, #110, #102 and #25 overlap existing behavior, test coverage or newer changes. Their older patches were not applied separately.
- #27 would delay hotspot interaction during narration. Kept immediate access pending a decision on interruption and muted play.
- #840 and #113 are independent tooling or cleanup proposals. #18–#21 concern scene packs, a separate escape game and asset pipelines. These were left outside the learning integration.
