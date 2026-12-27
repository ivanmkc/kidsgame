import React, { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Exercise } from "../curriculum/bridges";
import { useLearning } from "../curriculum/learning";
import { saySequence, sfx, stopNarration } from "../sound";
import { colors, darken, fonts } from "../theme";
import { ChunkyButton } from "./ChunkyButton";

// Optional practice between games. Model the first example of each skill,
// then remove the cue. A second miss brings the model back for this item.
export function Practice({ rounds, next, proceed }: {
  rounds: Exercise[]; next: string; proceed: () => void;
}) {
  const learning = useLearning();
  const [index, setIndex] = useState(0);
  const [misses, setMisses] = useState(0);
  const [done, setDone] = useState(false);
  const [reverse, setReverse] = useState(() => Math.random() < .5);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const round = rounds[index];
  const model = rounds[index - 1]?.skill !== round.skill && learning.model(round.skill);
  useEffect(() => {
    saySequence(round.voice);
    return () => {
      stopNarration();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [index]);

  function pick(answer: string) {
    if (timer.current) return;
    if (answer !== round.answer) {
      sfx.wrong();
      setMisses(n => n + 1);
      saySequence(round.voice);
      return;
    }
    learning.exercise(round.skill, model || misses > 0);
    sfx.good();
    setDone(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      if (index + 1 === rounds.length) return proceed();
      setDone(false);
      setMisses(0);
      setReverse(Math.random() < .5);
      setIndex(index + 1);
    }, 850);
  }

  const choices = [round.answer, round.other];
  if (reverse) choices.reverse();
  return (
    <ScrollView style={styles.panel} contentContainerStyle={styles.content} testID="practice">
      <Pressable accessibilityRole="button" onPress={() => saySequence(round.voice)}>
        <Text style={styles.voice}>🔊 {round.voice.join(" · ")}   {index + 1}/{rounds.length}</Text>
        <Text style={styles.picture}>{round.picture}</Text>
      </Pressable>
      <View style={styles.row}>
        {choices.map(choice => {
          const cue = choice === round.answer && (model || misses >= 2 || done);
          const color = cue ? colors.green : colors.purple;
          return <ChunkyButton key={choice} label={done && cue ? "⭐" : choice}
            color={color} darkColor={darken(color)} fontSize={24} minWidth={112}
            onPress={() => pick(choice)} disabled={done} />;
        })}
      </View>
      <ChunkyButton label={"→ " + next} color={colors.gold} darkColor={darken(colors.gold)}
        disabled={done} onPress={proceed} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  panel: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 20, backgroundColor: colors.paper },
  content: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 16 },
  voice: { fontFamily: fonts.bodyReg, fontSize: 20, color: colors.ink, textAlign: "center" },
  picture: { fontFamily: fonts.display, fontSize: 32, textAlign: "center", color: colors.ink, marginTop: 12 },
  row: { flexDirection: "row", gap: 12, flexWrap: "wrap", justifyContent: "center" },
});
