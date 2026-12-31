import { GALLERY } from "../assets/images";
import { rooms } from "./Playroom";

// Metro resolves image imports to URLs on web. On native the same assets
// are used by the underlying Image components, without these CSS effects.
function art(key: string) {
  const asset = GALLERY[key] as unknown as { uri?: string };
  return asset?.uri ? `url("${asset.uri}")` : "none";
}

export function playroomStyles() {
  const portrait = Object.values(rooms)
    .flat()
    .concat(Object.keys(GALLERY).filter((k) => k.startsWith("cm-")))
    .map((k) => `#play-${k} { --portrait: ${art(k)} }`)
    .join("\n");

  return `
${portrait}
[id^=play-] { --lift: 0 4px 0 #b56b36,0 7px 0 #552f27,0 13px 16px #10173060 }
#room-light {background: radial-gradient(ellipse,transparent 40%,#10112936)}
#room-dusk #room-light {background:linear-gradient(#1b2855a8, #3e347567, #152453bf)}
:is(#room-shore,#room-meadow) #room-light {background: radial-gradient(ellipse,#fff9d045,#3069761a 55%,#14304570)}
#room-school #room-light {background:radial-gradient(ellipse,#06322f35,transparent 65%)}
[data-testid=game-banner] {
 background:transparent!important; box-shadow:none!important;
 border:none!important; padding-inline:0!important; align-self:stretch;
}
#play-title {align-items:flex-start}
#play-title > * {
 color:#fffbe8!important; text-shadow:0 2px 1px #14283d,0 0 7px #152236;
}
#play-title > :first-child {color:#ffde80!important}
[data-testid=game-banner]:is(#room-shore + *, #room-meadow + *),
#room-dusk + [data-testid=game-banner] {
 background:#133951e8!important; padding-inline:10px!important;
 box-shadow:0 4px 0 #13263955!important;
}
#play-score {gap:8px}
#round-counter {
 background:linear-gradient(#fffcde,#ffdb85)!important;
 box-shadow:0 3px 0 #c27b32,0 5px 7px #14173255!important;
 min-height:34px;
}
#round-track {box-shadow:inset 0 2px 2px #5a230e55}
[data-testid=back-button],[data-testid=lang-cycle],[data-testid=game-banner] [role=button] {
 box-shadow:inset 0 0 0 2px #fff8d8ad,0 3px 0 #86491e,0 6px 8px #18233c55!important;
}
[data-testid=back-button] {background:linear-gradient(#20a092,#126364)!important}
@media(min-width:960px) and (min-height:660px) {
 [data-testid=game-banner] {margin-inline:26px!important;gap:16px!important;}
 #play-title {padding-left:84px;min-height:60px}
 #play-title::before {
   content:"";position:absolute;left:4px;top:50%;width:64px;height:64px;
   transform:translateY(-50%) rotate(-6deg);border-radius:50%;
   background:#ffde80 var(--portrait) center/cover; border:3px solid #ffe39b;
   box-shadow:0 3px 1px #844524,0 7px 9px #0a18374a;
 }
 #play-title > :first-child {font-size:29px!important; line-height:32px!important}
 #play-title > :nth-child(2) {font-size:17px!important;line-height:21px!important}
 [data-testid=back-button] {min-height:56px!important;min-width:56px!important;border-radius:50%!important}
}
@media(max-height:560px),(max-width:759px){
 [data-testid=game-banner] {padding-block:4px!important; margin-top:5px!important}
}
@media(prefers-reduced-motion:no-preference) and (hover:hover){
 [id^=play-] [role=button]:not([aria-disabled=true]) {transition:translate .14s,filter .14s}
 [id^=play-] [role=button]:not([aria-disabled=true]):hover{filter:brightness(1.06)}
 [id^=play-] [role=button]:not([aria-disabled=true]):active{translate:0 3px}
}

/* Instrument stage. The spotlight and the pulse follow the audio state. */
#beat-cue, [data-testid=samediff-listen-card], [data-testid=bells-status-row]>:first-child {
 box-shadow:inset 0 0 0 2px #fff5cc,var(--lift)!important;
 background-image:linear-gradient(#ffffff4d,transparent 65%)!important;
}
#play-bells [data-testid^=bell-][role=button] {filter:drop-shadow(0 10px 5px #110f32aa)}
#play-bells #bell-lit[role=button] {filter:brightness(1.23) drop-shadow(0 0 6px white) drop-shadow(0 0 20px #ffc638)}
#beat-cue, [data-testid=bells-status-row] {margin-bottom:6px}
[data-testid^=tap-dot-]:not([data-testid=tap-dot-slot]):not([data-testid=tap-dot-row]){outline:2px solid #fff7d0}
[data-testid=echobeat-drum],[data-testid=steadybeat-circle] {
 background-image:radial-gradient(#fff3b452,transparent 63%,#4c133a25)!important;
 box-shadow:0 0 0 5px #ffdda5,0 0 0 10px #b65c36,0 0 0 12px #ffc270,0 21px 20px #160c388f!important;
}
:is([data-testid=echobeat-drum],[data-testid=steadybeat-circle]) [role=img] {filter:drop-shadow(0 5px 3px #4c122349)}
#pitch-staff,[data-testid^=melody-notes-] {
 background-image:repeating-linear-gradient(transparent 0 8px,#50689730 8px 9px)!important;
}
:is([data-testid=highlow-high],[data-testid=fastslow-slow]){
 background-image:radial-gradient(ellipse at 50% 58%,#ffffffb0,transparent 52%),linear-gradient(#80d4f9,#efffff 72%,#c2effa 73%)!important;
}
:is([data-testid=highlow-low],[data-testid=fastslow-fast]){
 background-image:radial-gradient(ellipse at 50% 58%,#ffffffb0,transparent 55%),linear-gradient(#ffc58b,#fff3dc 72%,#ffdb9c 73%)!important;
}
:is([data-testid=highlow-high],[data-testid=highlow-low],[data-testid=fastslow-fast],[data-testid=fastslow-slow],[data-testid=samediff-same],[data-testid=samediff-diff]) {
 box-shadow:inset 0 0 0 3px #fffbea,var(--lift)!important;border-radius:45% 45% 16% 16% / 26% 26% 14% 14%!important;
}
:is([data-testid=highlow-pick-row],[data-testid=fastslow-pick-row],[data-testid=samediff-pick-container]) [role=img] {
 filter:drop-shadow(0 3px 0 #fff8e4) drop-shadow(0 6px 4px #4626154d)
}
[data-testid$="-replay"][role=button] {box-shadow:0 3px 0 #c68241,0 6px 8px #14172652!important}
#driver {background-color:transparent!important;border-color:transparent!important;box-shadow:none!important;filter:drop-shadow(0 13px 9px #14263660)}
[data-testid=carmode-caption] {box-shadow:var(--lift)}
[data-testid=musicbox-stage] {border-radius:22px;box-shadow:0 0 0 4px #ffdca0,0 0 0 7px #88451a}
[data-testid=musicbox-progress] {background:linear-gradient(#46dac0,#137b81)!important;box-shadow:inset 0 2px #fff8}

/* Letterpress. Keep the pressed and correction states on top of the grain. */
:is([data-testid^=letters-tile-],[data-testid^=spell-tile-],#play-missingletter [data-testid^=letter-]) {
 background-image:${art("maple")}!important; background-size:100% 100%!important;
 background-blend-mode:multiply;box-shadow:var(--lift)!important;
}
:is([data-testid^=letters-tile-],[data-testid^=spell-tile-],#play-missingletter [data-testid^=letter-]) > div {
 text-shadow:0 2px 0 #ffedaa;
}
[data-testid^=spell-slot-]{box-shadow:inset 0 4px 6px #67381640,0 2px 1px #fff8!important}
:is([data-testid^=letters-prompt-],[data-testid^=numbers-prompt-],[data-testid^=sounds-prompt-],[data-testid^=rhyme-prompt-]:not([role=img]),[data-testid^=spell-word-],[data-testid=bingo-prompt],[data-testid^=oddone-question-],[data-testid^=rules-rule-]) {
 background-image:${art("paper")}!important;background-size:100% 100%!important;box-shadow:var(--lift)!important;
}
[data-testid^=door-][role=button] {background-image:repeating-linear-gradient(90deg,#fff1 0 17%,#1d0f211a 17% 18%)!important;
 box-shadow:inset 0 0 0 4px #fff3b691,inset 0 0 25px #391b2166,var(--lift)!important}
[data-testid=listenchoose-model] {filter:drop-shadow(0 3px 0 white) drop-shadow(0 6px 4px #09111e80)}
#play-listenchoose [data-testid=listenchoose-caption] {color:#fff7d8!important;text-shadow:0 2px #063630}
:is([data-testid^=sounds-tile-],[data-testid^=rhyme-tile-],#play-listenchoose [data-testid^=choice-],[data-testid^=oddone-item-],[data-testid^=rules-tile-],[data-testid^=shadow-option-],[data-testid^=bingo-cell-])[role=button] {
 background-image:linear-gradient(150deg,#fff8,transparent 50%,#ffc87322)!important;
 box-shadow:inset 0 0 0 3px #fffef0,inset 0 0 0 4px #d3aa6c85,0 4px #d5ae76,0 6px #704227,0 10px 12px #10182b56!important;
}
:is(#play-letters,#play-sounds,#play-rhyme,#play-listenchoose,#play-spell) [role=button] [role=img] {filter:drop-shadow(0 3px 1px #46312533)}

/* Games at the felt table */
:is([data-testid^=memory-card-],[data-testid^=concept-card-]) {
 border-radius:18px;box-shadow:0 3px 0 #f7dea1,0 6px 0 #955936,0 11px 10px #08133d80;
}
[id^=play-cm-] [data-testid=deck-reverse] {
 background:radial-gradient(ellipse closest-side,#fff4bf90,transparent);
 filter:drop-shadow(0 4px 0 #2e184857);
}
:is([data-testid=memory-moves],[data-testid=concept-moves]) {background-color:#143958!important;color:#fff5d4!important;box-shadow:inset 0 0 0 2px #ffe6af}
[id^=disc-] {
 background:radial-gradient(#fffef5 50%,#fff1c8 96%)!important;
 box-shadow:inset 0 0 0 3px #fffbf0,var(--lift)!important;
}
[id^=disc-] [role=img] {filter:drop-shadow(0 3px #fffcf2) drop-shadow(0 4px 2px #42181f44)}
[data-testid^=shadow-answer-] {box-shadow:inset 0 0 26px #ffa83788,0 0 0 5px #ffedaf,0 0 48px #ffdb88!important}
[data-testid=bingo-grid] {background:#095953;box-shadow:0 0 0 8px #095953,0 0 0 12px #ffce80,0 0 0 16px #834b22,0 18px 24px #111a3480;border-radius:10px}
[data-testid=rules-progress]{background:#fff8e8;border-radius:12px;padding-inline:10px}

/* Counting by the sea */
:is([data-testid^=count-stage-],[data-testid^=sums-stage-],[data-testid^=compare-plate-][role=button]){
 background-image:radial-gradient(ellipse at 50% 45%,#fffdf5ae 25%,#ffdc8f66 93%),repeating-radial-gradient(ellipse at 0% 120%,#ffdb8f22 0 9px,transparent 9px 16px)!important;
 box-shadow:inset 0 0 16px #cb972f57,0 0 0 4px #fff7df,0 0 0 8px #2a8a99,0 5px 0 9px #235672,0 15px 22px #162c4066!important;
}
:is([data-testid^=count-choice-],[data-testid^=sums-choice-],[data-testid^=numbers-tile-],#play-balance [data-testid^=choice-]) {
 border-radius:35%!important;
 background-image:linear-gradient(160deg,#ffffff45,transparent 57%,#59afd333)!important;
 box-shadow:inset 0 0 0 3px #fff9d9, inset 0 0 0 5px #46a7b480,0 5px 0 #3297a5,0 8px 0 #174d66,0 13px 12px #1e34435c!important;
}
[data-testid=sums-equation],[data-testid^=compare-prompt-],#whole {box-shadow:inset 0 0 0 2px #fff0b3,var(--lift)!important}
#whole {background:#fff3d2!important}
#parts>div {box-shadow:0 3px 0 #61afbd,0 5px 0 #205b67!important}
#parts::before {
 content:"+";position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:1;
 font:bold 26px/32px sans-serif;color:white;background:#0c7071;border:3px solid #fff2ce;
 width:32px;height:32px;text-align:center;border-radius:50%;pointer-events:none;
}
#bead-string {background:linear-gradient(transparent 42%,#b37342 42% 58%,transparent 58%)}
#bead-string>* {box-shadow:inset 1px 2px 2px #fff9}
@media(max-height:620px){#bead-string {display:none}}

/* Picture book, sticker album and search games. Keep frames outside
   the photo to preserve every pixel of the coordinate system. */
#picture-frame,[data-testid=story-frame],[data-testid=sticker-stage]{
 box-shadow:0 0 0 3px #ffedb4,0 0 0 6px #bf763d,0 4px 0 7px #603421,0 14px 22px #13173588!important;
}
[data-testid=diff-slots]{background:#ffe3a4!important;border-radius:28px;padding:4px}
:is([data-testid=puzzle-peek],[data-testid=escape-hint],[data-testid=sticker-clear]) {background-image:linear-gradient(#fff5,transparent)!important}
[data-testid=hidden-checklist] {
 background:#162e4fb5!important;box-shadow:inset 0 0 0 2px #ffe39faa!important;border-radius:18px;
}
[data-testid^=sticker-tab-] {box-shadow:inset 0 0 0 2px #ffebaf,0 3px 0 #905539!important}
[data-testid^=sticker-tray-][role=button] {box-shadow:0 3px 0 #ffbf7d,0 6px 8px #15163255!important}
[data-testid^=story-text-] {background:#fff4d9;color:#352943!important;padding:6px 16px;border-radius:15px;box-shadow:0 3px #cca068}
[data-testid^=story-choice-][role=button] {box-shadow:inset 0 0 0 2px #ffc66c,var(--lift)!important}

/* Only enlarge boards that use ordinary layout and taps. Scene games
   and drag targets retain their own measured coordinate space. */
@media (min-width:960px) and (min-height:690px) {
 :is(#play-letters,#play-numbers,#play-rules,#play-sounds,#play-rhyme,#play-fastslow,#play-oddone,#play-balance,#play-listenchoose,#play-bingo) > [data-testid=game-banner]+div:not(:has([data-testid=play-button])) {zoom:1.35}
 :is(#play-spell,#play-highlow,#play-shadow,#play-compare,#play-phonicsdoors,#play-missingletter) > [data-testid=game-banner]+div {zoom:1.14}
 #beat-cue,[data-testid=bells-status-row] {zoom:1.3}
}
@media (min-width:1160px) and (min-height:780px){
 :is(#play-rules,#play-listenchoose,#play-fastslow,#play-letters,#play-sounds,#play-balance) > [data-testid=game-banner]+div:not(:has([data-testid=play-button])) {zoom:1.58}
}

/* Guard the title over detailed top edges and allow dense rounds headroom. */
:is(#room-concert,#room-school,#room-felt) + [data-testid=game-banner] {
 background:linear-gradient(100deg,#091f35bd, #101f352b 75%, #0c20388a)!important;
 padding-inline:8px!important;
}
[data-testid=escape-tray] {background:#fff2d0!important;box-shadow:var(--lift)!important}
[data-testid=escape-tray] > div:first-child:not([role]) {color:#19334d!important}
:is([data-testid=echobeat-drum],[data-testid=steadybeat-circle]) {margin-block:10px}
#pitch-staff {box-shadow:0 3px 0 #eba966}
@media(min-width:960px) and (min-height:690px) {
 #play-samediff [data-testid=samediff-board] {flex-direction:row!important;gap:32px!important;zoom:1.32}
 #play-samediff [data-testid=samediff-listen-card] {align-self:center}
 #play-highlow [data-testid=highlow-pick-row] {gap:24px!important;margin-top:12px}
 #play-fastslow [data-testid=fastslow-pick-row] {gap:18px!important}
 :is(#play-letters,#play-numbers,#play-bingo,#play-rules,#play-listenchoose,#play-sounds) > [data-testid=game-banner]+div:has(:is([data-testid=letters-tile-6],[data-testid=numbers-tile-6],[data-testid=bingo-cell-9],[data-testid^=rules-tile-6],[data-testid=choice-3],[data-testid=sounds-tile-3])) {zoom:1}
}
@media(max-width:759px) {
 #round-counter {min-height:28px}
 #play-title > :nth-child(2) {font-size:13px!important;line-height:16px!important}
 [data-testid=game-banner] {border-radius:18px!important}
}
@media(max-height:500px) {
 [data-testid=game-banner] {margin-top:0!important;padding-block:2px!important}
 [data-testid=game-banner] #play-title > :nth-child(2) {line-height:15px!important}
 :is([data-testid=echobeat-drum],[data-testid=steadybeat-circle]) {margin-block:0;box-shadow:0 0 0 3px #ffdda5,0 4px 10px #160c388f!important}
}
/* Small portrait phones still need both full pitch traces. Omit the
   decorative note and tighten the margins around the replay action. */
@media(max-height:720px) and (orientation:portrait) {
 [data-testid=samediff-listen-card]>:first-child {display:none!important}
 [data-testid=samediff-listen-card] {padding:10px 14px!important;margin-bottom:12px}
 [data-testid=samediff-pick-container] {gap:10px!important}
 :is([data-testid=samediff-replay],[data-testid=samediff-hint]) {width:52px!important;height:52px!important}
 :is([data-testid=samediff-same],[data-testid=samediff-diff]) {padding:8px 4px!important;gap:2px!important}
}
`;
}
