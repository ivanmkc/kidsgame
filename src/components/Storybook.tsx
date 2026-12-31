import React from "react";
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { GALLERY } from "../assets/images";
import { colors, fonts, shadows } from "../theme";
import { Lang } from "../lang";
import { t } from "../i18n";

const paths = {
  star: "M12 2l3.2 6.5L22 10l-5 5 1 7-6-3.5L6 22l1-7-5-5 6.8-1.5Z",
  all: "M4 3h6v7H3V4z M15 3h5l1 1v6h-7V4z M3 14h7v7H4l-1-1z M14 14h7v6l-1 1h-6z",
  explore:
    "M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0 M16.5 7.5l-3 6-6 3 3-6z",
  words: "M12 6Q7 2 2 4v15q5-2 10 1 5-3 10-1V4q-5-2-10 2v14",
  numbers: "M10 3 6 21M18 3l-4 18M4 9h17M3 15h17",
  pairs: "M6 17H4L2 5l10-2 .6 3M8 9l12-1 1 12-12 1z M12 14l2-2 2.4 1.7-2 2.3z",
  music:
    "M9 17V6l12-3v13M9 10l12-3 M9 17a3.4 2.8 0 1 1-6.8 1 3.4 2.8 0 1 1 6.8-1M21 16a3.4 2.8 0 1 1-6.8 1 3.4 2.8 0 1 1 6.8-1",
  home: "M2 11 12 3 22 11M5 9v12h5v-7h4v7h5V9",
  back: "M11 5 4 12l7 7M5 12h15",
  play: "M7 4Q5 3 5 6v12q0 3 2 2l13-7q2-1 0-2Z",
  sound: "M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 5q6 7 0 14",
  mute: "M3 9h4l5-4v14l-5-4H3zM16 10l5 5M16 15l5-5",
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20",
  chat: "M4 17Q2 14 2 11a10 9 0 1 1 10 9l-3-.5L3 21zM8 11h.1M12 11h.1M16 11h.1",
  players:
    "M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M2 20q0-6 7-6t7 6M16 4q6 3 0 7M18 14q4 1 4 6",
  level: "M4 19v-5M12 19V9M20 19V4",
  help: "M7 8a5 5 0 1 1 8 4l-3 2v1M12 19.5v.3",
  check: "M4 12l5 5L20 6",
  up: "M5 19 19 5M6 5h13v13",
  down: "M5 5l14 14M6 19h13V6",
  replay: "M4 11a8 8 0 1 1 1 6M4 5v6h6",
  eye: "M2 12Q12 -3 22 12 12 27 2 12 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
};
const fallback = {
  star: "★",
  all: "▦",
  explore: "◎",
  words: "ABC",
  numbers: "#",
  pairs: "♦",
  music: "♫",
  home: "⌂",
  back: "←",
  play: "▶",
  sound: "🔊",
  mute: "🔇",
  globe: "🌐",
  chat: "💬",
  players: "👥",
  level: "▟",
  help: "?",
  check: "✓",
  up: "↗",
  down: "↘",
  replay: "↻",
  eye: "👁",
};
export type SymbolName = keyof typeof paths;
export function Mark({
  name,
  size = 22,
  color = colors.ink,
}: {
  name: SymbolName;
  size?: number;
  color?: string;
}) {
  if (Platform.OS !== "web")
    return (
      <Text accessible={false} style={{ fontSize: size, color }}>
        {fallback[name]}
      </Text>
    );
  return React.createElement(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      "aria-hidden": true,
      focusable: false,
      style: { flexShrink: 0 },
    },
    React.createElement("path", {
      d: paths[name],
      stroke: color,
      strokeWidth:
        name === "help" || name === "level"
          ? 3
          : name === "up" || name === "down"
            ? 3.6
            : 2.1,
      fill: ["play", "all"].includes(name) ? color : "none",
      strokeLinecap: "round",
      strokeLinejoin: "round",
    }),
  );
}
export function worldFor(game = "") {
  if (
    [
      "highlow",
      "samediff",
      "fastslow",
      "bells",
      "echobeat",
      "steadybeat",
      "musicbox",
      "story",
      "shadow",
    ].includes(game)
  )
    return "dusk";
  if (
    [
      "count",
      "compare",
      "sums",
      "numbers",
      "balance",
      "cm-numhan",
      "cm-numdots",
      "puzzle",
      "carmode",
    ].includes(game)
  )
    return "shore";
  if (
    game.startsWith("cm-") ||
    [
      "memory",
      "letters",
      "spell",
      "sounds",
      "rhyme",
      "listenchoose",
      "phonicsdoors",
      "missingletter",
    ].includes(game)
  )
    return "grove";
  return "meadow";
}

export function Scenery({
  game,
  menu = false,
}: {
  game?: string;
  menu?: boolean;
}) {
  const { height, width } = useWindowDimensions();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} aria-hidden>
      <Image
        source={GALLERY[worldFor(game) + (width / height < 0.8 ? "-tall" : "")]}
        accessible={false}
        resizeMode="cover"
        style={{ width: "100%", height: "100%" }}
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: menu
              ? "rgba(255,252,225,.14)"
              : "rgba(255,252,234,.24)",
          },
        ]}
      />
    </View>
  );
}

const shelves = {
  all: ["All games", "ぜんぶ", "全部", "全部"],
  explore: ["Explore", "あそぶ", "探索", "探索"],
  words: ["Words", "ことば", "文字", "文字"],
  numbers: ["Numbers", "かず", "数字", "數字"],
  pairs: ["Pairs", "ペア", "配对", "配對"],
  music: ["Music", "おんがく", "音乐", "音樂"],
};
export type Shelf = keyof typeof shelves;
const hues = {
  all: "#116e67",
  explore: "#c7582b",
  words: "#a04c82",
  numbers: "#346dac",
  pairs: "#28794d",
  music: "#7653a9",
};
export function ShelfTabs({
  lang,
  visible,
  value,
  onChange,
}: {
  lang: Lang;
  visible: Record<Shelf, boolean>;
  value: Shelf;
  onChange: (s: Shelf) => void;
}) {
  const { width } = useWindowDimensions();
  const slim = width < 760;
  return (
    <View
      style={[
        s.tabs,
        shadows.soft,
        slim && { padding: 3, gap: 0, borderRadius: 21, width: "100%" },
      ]}
    >
      {(Object.keys(shelves) as Shelf[])
        .filter((k) => visible[k])
        .map((k) => {
          const label = shelves[k][{ en: 0, ja: 1, cmn: 2, yue: 3 }[lang]],
            selected = value === k;
          const color = selected ? "#fff" : hues[k];
          return (
            <Pressable
              key={k}
              testID={"shelf-" + k}
              accessibilityRole="button"
              accessibilityLabel={label}
              {...(Platform.OS === "web" ? { "aria-pressed": selected } : { accessibilityState: { selected } })}
              onPress={() => onChange(k)}
              style={({ pressed }) => [
                s.tab,
                slim && {
                  flex: 1,
                  flexDirection: "column",
                  paddingHorizontal: 0,
                  gap: 3,
                  height: 54,
                  borderRadius: 18,
                },
                selected && { backgroundColor: hues[k] },
                pressed && { opacity: 0.7 },
              ]}
            >
              <Mark name={k} color={color} size={slim ? 21 : 19} />
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: fonts.display,
                  fontSize: slim ? (width < 375 ? 10 : 12) : 17,
                  color: selected ? "white" : colors.ink,
                }}
              >
                {slim && k === "all" && lang === "en" ? "All" : label}
              </Text>
            </Pressable>
          );
        })}
    </View>
  );
}
export function Masthead({ lang }: { lang: Lang }) {
  const { width } = useWindowDimensions();
  const small = width < 760;
  const size = Math.min(
    84,
    width * (lang === "ja" ? 0.068 : small ? 0.093 : 0.078),
  );
  const height = Math.round(size * 1.87);
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        height,
        width: "100%",
        gap: small ? 3 : 20,
      }}
    >
      <Image
        source={GALLERY.pilot}
        testID="sky-pilot"
        style={{ width: height * 0.85, height: height * 0.85 }}
        resizeMode="contain"
        accessible={false}
      />
      <Text
        accessibilityRole="header"
        style={{
          fontFamily: fonts.display,
          fontSize: size,
          letterSpacing: -size * 0.035,
          color: "#14515a",
          textAlign: "center",
          flexShrink: 1,
        }}
        testID="box-title"
      >
        {lang === "en" ? (
          <>
            Kids <Text style={{ color: "#dc5439" }}>Game</Text>{" "}
            <Text style={{ color: "#2363a0" }}>Box</Text>
          </>
        ) : (
          t(lang, "menu.heading")
        )}
      </Text>
      <Image
        source={GALLERY.balloon}
        testID="sky-balloon"
        style={{ width: height * 0.78, height: height * 0.93 }}
        resizeMode="contain"
        accessible={false}
      />
    </View>
  );
}
export const s = StyleSheet.create({
  tabs: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fffbee",
    padding: 6,
    borderRadius: 34,
    gap: 2,
  },
  tab: {
    height: 46,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 26,
  },
  tool: {
    minWidth: 44,
    minHeight: 44,
    backgroundColor: "#fffdf5",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    borderRadius: 24,
    gap: 6,
    paddingHorizontal: 12,
  },
  toolText: { fontFamily: fonts.display, fontSize: 15, color: colors.ink },
});
