import React, { useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import examples from "../curriculum/examples.json";
import { colors, fonts, shadows } from "../theme";
import { isMuted, saySequence, sfx, stopNarration } from "../sound";
import { playSequence, primeMusic, SeqNote } from "../music";
import { Lang } from "../lang";
import { t } from "../i18n";

import { GUIDE_PORTRAITS } from "../assets/images";
type Game = keyof typeof examples;
const gameKey = (key: string): key is Game => Object.hasOwn(examples, key);
export function Guide({ game, size }: { game: string; size: number }) {
  if (!gameKey(game)) return null;
  return (
    <Image
      accessible={false}
      source={GUIDE_PORTRAITS[examples[game].guide]}
      style={{ width: size, height: size }}
      resizeMode="contain"
    />
  );
}

// Short listening exercises. Durations mirror the gaps in the visual examples.
const exercises: Partial<Record<Game, SeqNote[]>> = {
  highlow: [
    { m: 60, b: 2 },
    { m: 72, b: 2 },
  ],
  samediff: [
    { m: 60, b: 1 },
    { m: 64, b: 1 },
    { m: 60, b: 3 },
    { m: 60, b: 1 },
    { m: 64, b: 1 },
    { m: 67, b: 2 },
  ],
  fastslow: [1, 1, 1, 1].map((b) => ({ m: 67, b: b / 2 })),
  steadybeat: [1, 1, 1, 1].map((b) => ({ m: 67, b })),
  echobeat: [1, 2, 1].map((b) => ({ m: 67, b })),
  bells: [60, 64, 60].map((m) => ({ m, b: 1 })),
};

// Rehearsal lives outside a session. It cannot advance the skill model or
// consume a timed turn. English wordplay must not leak into a localized game.
export function Example({
  game,
  lang,
  start,
}: {
  game: string;
  lang: Lang;
  start: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<"try" | "hint" | "done">("try");
  const turn = React.useRef(0);
  const stopExercise = React.useRef<(() => void) | undefined>(undefined);
  React.useEffect(() => {
    if (!open) return;
    return () => {
      stopExercise.current?.();
      turn.current++;
      stopExercise.current = undefined;
    };
  }, [open]);
  if (!gameKey(game) || lang !== "en") return null;
  const { cue, choices, answer, lesson } = examples[game];
  const done = result === "done";
  const narrate = () => {
    if (isMuted()) return;
    stopExercise.current?.();
    const id = ++turn.current;
    const notes = exercises[game];
    if (notes) primeMusic();
    saySequence([lesson], () => {
      if (id === turn.current && notes && !isMuted())
        stopExercise.current = playSequence(notes, 100);
    });
  };
  const close = () => {
    stopNarration();
    stopExercise.current?.();
    setOpen(false);
  };
  return (
    <>
      <Pressable
        style={[s.launch, shadows.soft]}
        testID={"example-" + game}
        accessibilityRole="button"
        accessibilityLabel={
          "Try an example of " + t(lang, `card.${game}.title`)
        }
        onPress={() => {
          setOpen(true);
          setResult("try");
          narrate();
        }}
      >
        <Guide game={game} size={40} />
        <Text style={s.badge}>?</Text>
      </Pressable>
      {open && (
        <Modal transparent onRequestClose={close}>
          <ScrollView contentContainerStyle={s.backdrop}>
            <View style={s.panel} testID="example-panel">
              <View style={s.row}>
                <Text style={s.heading}>{t(lang, `card.${game}.title`)}</Text>
                <Pressable
                  style={s.close}
                  accessibilityRole="button"
                  accessibilityLabel="Close example"
                  onPress={close}
                  testID="example-close"
                >
                  <Text style={s.label}>✕</Text>
                </Pressable>
              </View>
              <View style={s.row}>
                <Guide game={game} size={76} />
                <View style={{ flex: 1 }}>
                  <Text style={s.prompt}>{lesson}</Text>
                  {!isMuted() && (
                    <Pressable
                      style={s.replay}
                      accessibilityRole="button"
                      onPress={narrate}
                    >
                      <Text style={s.label}>🔊 Hear again</Text>
                    </Pressable>
                  )}
                </View>
              </View>
              <View style={s.row}>
                {cue.map((value, i) => (
                  <View
                    key={i}
                    style={[
                      s.sample,
                      game === "highlow" && {
                        paddingBottom: i ? 28 : 0,
                        paddingTop: i ? 0 : 28,
                      },
                    ]}
                  >
                    <Text style={s.glyph}>
                      {game === "highlow" ? "●" : value}
                    </Text>
                  </View>
                ))}
              </View>
              <View style={s.row}>
                {choices.map((value, i) => (
                  <Pressable
                    key={i}
                    disabled={done}
                    accessibilityRole="button"
                    accessibilityLabel={
                      game === "highlow"
                        ? i === 0
                          ? "Lower"
                          : "Higher"
                        : value
                    }
                    testID={"example-pick-" + i}
                    style={({ pressed }) => [
                      s.choice,
                      shadows.soft,
                      pressed && { opacity: 0.7 },
                      result !== "try" && i === answer && s.focus,
                    ]}
                    onPress={() => {
                      stopNarration();
                      stopExercise.current?.();
                      if (i === answer) {
                        setResult("done");
                        sfx.good();
                      } else {
                        setResult("hint");
                        sfx.flip();
                      }
                    }}
                  >
                    <Text style={s.glyph}>{value}</Text>
                    {result !== "try" && i === answer && (
                      <Text style={s.mark}>{done ? "✓" : "☝️"}</Text>
                    )}
                  </Pressable>
                ))}
              </View>
              <Text accessibilityLiveRegion="polite" style={s.status}>
                {done
                  ? "You found it!"
                  : result === "hint"
                    ? "Try the one with the hand."
                    : "Try one. Take your time."}
              </Text>
              <Pressable
                style={s.go}
                accessibilityRole="button"
                testID="example-start"
                onPress={() => {
                  close();
                  start();
                }}
              >
                <Text style={[s.label, { color: "white" }]}>▶ Play</Text>
              </Pressable>
            </View>
          </ScrollView>
        </Modal>
      )}
    </>
  );
}
const s = StyleSheet.create({
  launch: {
    position: "absolute",
    right: 12,
    top: 46,
    width: 52,
    height: 52,
    backgroundColor: "#fff9df",
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "white",
  },
  badge: {
    position: "absolute",
    right: -5,
    bottom: -2,
    color: "white",
    backgroundColor: "#185c56",
    fontFamily: fonts.display,
    borderRadius: 12,
    width: 22,
    textAlign: "center",
  },
  backdrop: {
    backgroundColor: "#272039aa",
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 10,
  },
  panel: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: colors.bg,
    borderRadius: 26,
    padding: 16,
    gap: 10,
  },
  row: { flexDirection: "row", gap: 10, alignItems: "center" },
  heading: {
    flex: 1,
    fontFamily: fonts.display,
    fontSize: 23,
    color: colors.ink,
  },
  close: {
    width: 48,
    height: 48,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
  },
  prompt: { fontFamily: fonts.body, fontSize: 17, color: colors.ink },
  label: { fontFamily: fonts.display, fontSize: 17, color: colors.ink },
  replay: { minHeight: 48, justifyContent: "center" },
  sample: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 66,
    backgroundColor: "#ffedbf",
    borderRadius: 16,
  },
  glyph: {
    fontSize: 25,
    textAlign: "center",
    color: colors.ink,
    fontFamily: fonts.body,
  },
  choice: {
    flex: 1,
    backgroundColor: "white",
    borderRadius: 20,
    borderColor: "#b4d2d2",
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 82,
  },
  focus: { backgroundColor: "#dcfbe6", borderColor: "#24765a" },
  mark: {
    position: "absolute",
    right: 5,
    bottom: 0,
    fontSize: 19,
    color: "#155942",
  },
  status: {
    textAlign: "center",
    color: colors.ink,
    fontFamily: fonts.body,
    fontSize: 16,
  },
  go: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 54,
    backgroundColor: "#185c56",
    borderRadius: 20,
  },
});
