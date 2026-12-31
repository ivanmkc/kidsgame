import React from "react";
import { Image, StyleSheet, View, useWindowDimensions } from "react-native";
import { GALLERY } from "../assets/images";

// Scenery stays behind the game throughout a round. It never receives taps.
export const rooms = {
  concert: [
    "bells",
    "echobeat",
    "steadybeat",
    "highlow",
    "fastslow",
    "samediff",
  ],
  school: [
    "letters",
    "spell",
    "sounds",
    "rhyme",
    "listenchoose",
    "missingletter",
    "phonicsdoors",
  ],
  felt: [
    "memory",
    "bingo",
    "puzzle",
    "diff",
    "sticker",
    "hidden",
    "escape",
    "spotit",
  ],
  shore: ["balance", "numbers", "sums", "count", "compare", "carmode"],
  dusk: ["shadow", "story", "musicbox"],
  meadow: ["rules", "oddone"],
};
export type Room = keyof typeof rooms;
export function roomOf(game: string): Room {
  if (game.startsWith("cm-")) return "felt";
  return (
    (Object.keys(rooms) as Room[]).find((room) => rooms[room].includes(game)) ??
    "meadow"
  );
}
export function Playroom({ game }: { game: string }) {
  const { width, height } = useWindowDimensions();
  const room = roomOf(game);
  const tall = width / height < 0.82;
  const framed = room === "school" || room === "concert" || room === "felt";
  const source = GALLERY[room + (!framed && tall ? "-tall" : "")];
  return (
    <View
      aria-hidden
      pointerEvents="none"
      nativeID={"room-" + room}
      style={StyleSheet.absoluteFill}
    >
      <Image
        accessible={false}
        source={source}
        resizeMode={framed && !tall ? "stretch" : "cover"}
        style={{ width: "100%", height: "100%" }}
      />
      <View nativeID="room-light" style={StyleSheet.absoluteFill} />
    </View>
  );
}

export function Prop({ art, size }: { art: string; size: number }) {
  return (
    <Image
      testID={"prop-" + art}
      accessible={false}
      resizeMode="contain"
      source={GALLERY[art]}
      style={{ width: size, height: size }}
    />
  );
}
