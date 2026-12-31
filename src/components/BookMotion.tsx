import { playroomStyles } from "./playroomStyles";
import React from "react";
import { Platform } from "react-native";

// Web-only typography, focus and hover treatments. All controls still use
// Pressable for touch, keyboard activation and their native pressed state.
export function BookMotion() {
  if (Platform.OS !== "web") return null;
  return React.createElement(
    "style",
    null,
    `
${playroomStyles()}
[data-testid="box-title"], [data-testid="box-title"] * {
 paint-order:stroke fill;
 -webkit-text-stroke:.105em #fff9df;
}
[data-testid="box-title"] {filter:drop-shadow(0 .045em 0 #d5bb86) drop-shadow(0 .06em .045em #203c4a33)}
[role="button"]:focus-visible,[role="switch"]:focus-visible {
 outline:3px solid #174274!important;outline-offset:3px;box-shadow:0 0 0 3px #fffdf7!important;z-index:5
}
@media (prefers-reduced-motion:no-preference) {
 @keyframes glide {0%,100%{transform:translateY(1%) rotate(-3deg)}50%{transform:translateY(-3%) rotate(2deg)}}
 [data-testid="sky-pilot"] {animation:glide 5s ease-in-out infinite}
 [data-testid="sky-balloon"] {animation:glide 7s ease-in-out infinite reverse}
 [role="button"][data-testid^="menu-"], [data-testid^="scene-pick-"], [data-testid^="shelf-"] {
   transition:transform .17s ease,filter .17s ease,background-color .17s ease;
 }
 [data-testid="game-banner"] {animation:openBook .26s ease-out}
 @keyframes openBook {from{opacity:.5;transform:translateY(-6px)}to{opacity:1;transform:translateY(0)}}
 @media(hover:hover){
   [data-testid^="menu-"][role="button"]:hover,[data-testid^="scene-pick-"]:hover {transform:translateY(-5px);filter:drop-shadow(0 8px 6px #243e4936)}
   [data-testid^="shelf-"]:hover, [data-testid^="example-"][role="button"]:hover {transform:scale(1.045)}
   [data-testid^="menu-"][role="button"]:active{transform:scale(.97)}
 }
}
`,
  );
}
