import { PieceMark } from "../../components/PieceMark";
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Monster } from '../reading/Monster';
import { ReadingReward } from '../reading/ReadingReward';
import { ReadingBoardProps, ReadingScreen } from '../reading/ReadingScreen';
import type { ReadingGameProps } from '../reading/types';
import { colors, fonts, shadows } from '../../theme';

function Letters({ state, choose, rewardDone, height, width, reducedMotion }: ReadingBoardProps) {
  const { phase, round, wrongIndex } = state;
  const solved = phase === 'reward' || phase === 'won';
  const progress = useRef(new Animated.Value(0)).current;
  const compact = height < 700;
  const horizontal = height < 510 && width >= 430;
  const size = Math.max(90, Math.min(compact ? 108 : 235, height*.30, width*.58));
  const cell = compact ? 52 : 76;
  useEffect(() => {
    if (!solved || reducedMotion) { progress.setValue(1); return; }
    progress.setValue(0);
    const animation = Animated.timing(progress, { toValue: 1, duration: 180, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [progress, solved, reducedMotion]);

  return <View style={{ flexDirection: horizontal ? 'row' : 'column', alignItems: 'center', gap: compact ? 14 : 6 }}>
    {phase === 'reward'
      ? <ReadingReward key={round.id} roundId={round.id} size={size} reducedMotion={reducedMotion} onComplete={rewardDone} />
      : <Monster index={round.id % 3} size={size} />}
    <View style={{ alignItems: 'center', gap: compact ? 14 : 30 }}>
      <View testID="reading-word" style={styles.row}>
        {[...(solved ? round.target : round.masked)].map((letter, i) => (
          <Animated.Text key={i} style={[styles.cell, { width: cell, fontSize: cell*.8, lineHeight: cell*1.25 },
            i === round.varyingIndex && {
              color: solved ? '#257856' : colors.purple,
              opacity: progress, transform: [{ scale: progress }],
            }]}>{letter}</Animated.Text>
        ))}
      </View>
      <View style={styles.row}>
        {round.letterOptions.map((letter, i) => (
          <Pressable key={i} testID={`letter-${i}`} accessibilityRole="button" accessibilityLabel={letter}
            disabled={phase !== 'choosing'} onPress={() => choose(i)}
            style={({ pressed }) => [styles.choice, shadows.sticker, {
              width: cell+14, height: cell+12, opacity: pressed ? .75 : 1,
              backgroundColor: wrongIndex === i ? colors.blush :
                solved && i === round.answerIndex ? '#a4ecc0' : colors.gold,
            }]}>
            <Text style={{ color: colors.ink, fontSize: cell*.72, fontFamily: fonts.display }}>{letter}</Text>
          <PieceMark retry={wrongIndex === i} solved={solved && i === round.answerIndex} />
          </Pressable>
        ))}
      </View>
    </View>
  </View>;
}

export function MissingLetterGame(props: ReadingGameProps) {
  return <ReadingScreen {...props} mode="missing" board={props => <Letters {...props} />} />;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  cell: { borderRadius: 15, backgroundColor: colors.card, color: colors.ink,
    fontFamily: fonts.display, textAlign: 'center' },
  choice: { alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
});
