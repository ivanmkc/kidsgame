import { PieceMark } from "../../components/PieceMark";
import { useLearning } from '../../curriculum/learning';
import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SPOTIT_ICONS } from '../../assets/images';
import { GameShell, ScoreChip } from '../../components/GameShell';
import { TimerRing, useElapsed } from '../../components/TimerRing';
import { WinOverlay } from '../../components/WinOverlay';
import { Difficulty, settingsFor } from '../../difficulty';
import { Lang, numberWord, useLangEpoch } from '../../lang';
import { t } from '../../i18n';
import { makeRng } from '../../rng';
import { colors, fonts, shadows } from '../../theme';
import { say, sayThen, sfx } from '../../sound';
import { useWinLine } from '../winlines';
import { BalanceRound, balanceSettings, makeBalanceRound } from './logic';

interface Props {
  onHome: () => void;
  difficulty: Difficulty;
  lang: Lang;
}

export function BalanceGame({ onHome, difficulty, lang }: Props) {
  const learning = useLearning();
  const { isValid } = useLangEpoch(lang);
  const { rounds: roundsToWin } = balanceSettings(difficulty);
  const rngRef = useRef(makeRng(Math.floor(Math.random() * 1e9)));
  const [round, setRound] = useState<BalanceRound>(() =>
    makeBalanceRound(rngRef.current, difficulty),
  );
  const [score, setScore] = useState(0);
  const [wrongPick, setWrongPick] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const lockedRef = useRef(false);
  const [timerKey, setTimerKey] = useState(0);
  const showTimer = settingsFor(difficulty).timer;
  const [won, setWon] = useState(false);
  useWinLine(won, t(lang, 'win.balance'));
  const elapsed = useElapsed(showTimer && !won, timerKey);
  const wrongPickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrongVoiceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (wrongPickTimer.current) clearTimeout(wrongPickTimer.current);
    if (wrongVoiceTimer.current) clearTimeout(wrongVoiceTimer.current);
  };

  useEffect(
    () => () => {
      if (wrongPickTimer.current) clearTimeout(wrongPickTimer.current);
      if (wrongVoiceTimer.current) clearTimeout(wrongVoiceTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (won) return;
    say(t(lang, 'shell.balance.sub'));
  }, [round, lang, won]);

  const pickAnswer = (v: number) => {
    if (won || lockedRef.current || revealed) return;
    if (v === round.answer) {
      lockedRef.current = true;
      setRevealed(true);
      clearTimers();
      learning.finish();
      sfx.good();
      const nextScore = score + 1;
      setScore(nextScore);
      sayThen([numberWord(lang, round.answer).t, t(lang, 'balance.praise')], () => {
        if (!isValid()) return;
        lockedRef.current = false;
        setRevealed(false);
        if (nextScore < roundsToWin) {
          // Follow the first example with a different split of the same total.
          setRound(makeBalanceRound(rngRef.current, difficulty, nextScore === 1 ? round : undefined));
          setWrongPick(null);
        } else {
          setWon(true);
        }
      });
    } else {
      lockedRef.current = true;
      learning.miss();
      sfx.wrong();
      setWrongPick(v);
      if (wrongPickTimer.current) clearTimeout(wrongPickTimer.current);
      wrongPickTimer.current = setTimeout(() => {
        lockedRef.current = false;
        setWrongPick(null);
      }, 450);
      if (wrongVoiceTimer.current) clearTimeout(wrongVoiceTimer.current);
      wrongVoiceTimer.current = setTimeout(() => {
        if (!isValid()) return;
        say(t(lang, 'shell.balance.sub'));
      }, 500);
    }
  };

  const reset = () => {
    lockedRef.current = false;
    setRevealed(false);
    setTimerKey((k) => k + 1);
    rngRef.current = makeRng(Math.floor(Math.random() * 1e9));
    setRound(makeBalanceRound(rngRef.current, difficulty));
    setScore(0);
    setWrongPick(null);
    setWon(false);
  };

  const iconSource = SPOTIT_ICONS[round.icon as keyof typeof SPOTIT_ICONS] || SPOTIT_ICONS.apple;

  const { height, width } = useWindowDimensions();
  const compact = height < 500 || width < 380;
  const isLeftMissing = round.missingSide === 'left';
  const isRightMissing = round.missingSide === 'right';

  return (
    <GameShell
      title={t(lang, 'shell.balance.title')}
      subtitle={t(lang, 'shell.balance.sub')}
      onBack={onHome}
      lang={lang}
      right={
        <View style={styles.headerRight}>
          {showTimer && <TimerRing elapsed={elapsed} size={46} stroke={5} showLabel />}
          <ScoreChip label={`${score} / ${roundsToWin}`} />
        </View>
      }
    >
      <ScrollView contentContainerStyle={[styles.container, compact && {gap: 10, paddingVertical: 8}]}>
        <View nativeID="whole" style={[styles.wholeBox, shadows.sticker, compact && {padding: 6}]}>
          <Text testID="balance-total" style={styles.wholeLabel}>
            {t(lang, 'shell.balance.title')}: {round.total}
          </Text>
          <View style={styles.itemsRow}>
            {Array.from({ length: round.total }).map((_, i) => (
              <Image key={i} source={iconSource} style={[styles.iconStyle, compact && {width: 26, height: 26},wrongPick!==null && i>=(isLeftMissing?round.rightCount:round.leftCount) && {backgroundColor:"#ffe39b",borderRadius:10}]} />
            ))}
          </View>
        </View>

        <View nativeID="parts" style={styles.partsRow}>
          <View style={[styles.partBox, shadows.soft, compact && {padding: 6, minHeight: 76}]}>
            <Text testID="balance-left" style={isLeftMissing && !revealed ? styles.questionMark : styles.partLabel}>
              {isLeftMissing && !revealed ? '?' : round.leftCount}
            </Text>
            {isLeftMissing && !revealed ? null : (
              <View style={styles.itemsRowSmall}>
                {Array.from({ length: round.leftCount }).map((_, i) => (
                  <Image key={i} source={iconSource} style={[styles.iconSmallStyle, compact && {width: 21, height: 21}]} />
                ))}
              </View>
            )}
          </View>

          <View style={[styles.partBox, shadows.soft, compact && {padding: 6, minHeight: 76}]}>
            <Text testID="balance-right" style={isRightMissing && !revealed ? styles.questionMark : styles.partLabel}>
              {isRightMissing && !revealed ? '?' : round.rightCount}
            </Text>
            {isRightMissing && !revealed ? null : (
              <View style={styles.itemsRowSmall}>
                {Array.from({ length: round.rightCount }).map((_, i) => (
                  <Image key={i} source={iconSource} style={[styles.iconSmallStyle, compact && {width: 21, height: 21}]} />
                ))}
              </View>
            )}
          </View>
        </View>

        <View style={styles.choicesRow}>
          {round.choices.map((val) => {
            const isWrong = wrongPick === val;
            return (
              <Pressable
                key={val}
                accessibilityRole="button"
                accessibilityLabel={numberWord(lang, val).t}
                testID={`choice-${val}`}
                onPress={() => pickAnswer(val)}
                style={({ pressed }) => [
                  styles.choiceButton,
                  isWrong && styles.choiceWrong,
                  shadows.sticker,
                  pressed && { transform: [{ scale: 0.95 }] },
                ]}
              >
                <View style={styles.choiceInner}>
                  <Text style={styles.choiceText}>{val}</Text>
                  <View style={styles.itemsRowTiny}>
                    {Array.from({ length: val }).map((_, i) => (
                      <Image key={i} source={iconSource} style={styles.iconTinyStyle} />
                    ))}
                  </View>
                </View>
                <PieceMark retry={isWrong} solved={revealed && val === round.answer} />
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <WinOverlay
        visible={won}
        message={t(lang, 'win.balance')}
        onNext={reset}
        onHome={onHome}
        lang={lang}
      />
    </GameShell>
  );
}

const styles = StyleSheet.create({
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  container: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    gap: 20,
  },
  wholeBox: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.blush,
    width: '100%',
    maxWidth: 400,
  },
  wholeLabel: {
    fontFamily: fonts.displayMed,
    fontSize: 20,
    color: colors.ink,
    marginBottom: 8,
  },
  itemsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  iconStyle: {
    width: 40,
    height: 40,
    resizeMode: 'contain',
  },
  partsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    width: '100%',
    maxWidth: 400,
  },
  partBox: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.blush,
    minHeight: 100,
    justifyContent: 'center',
  },
  partLabel: {
    fontFamily: fonts.displayMed,
    fontSize: 16,
    color: colors.ink,
    marginBottom: 4,
  },
  questionMark: {
    fontFamily: fonts.display,
    fontSize: 36,
    color: colors.teal,
  },
  itemsRowSmall: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 4,
  },
  iconSmallStyle: {
    width: 28,
    height: 28,
    resizeMode: 'contain',
  },
  choicesRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginTop: 0,
  },
  choiceButton: {
    backgroundColor: "#c1f0eb",
    borderRadius: 20,
    width: 84,
    minHeight: 84,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  choiceWrong: {
    backgroundColor: colors.blush,
  },
  choiceInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  choiceText: {
    fontFamily: fonts.display,
    fontSize: 22,
    color: '#241A32',
    minWidth: 34,
    textAlign: "center",
  },
  itemsRowTiny: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 2,
    maxWidth: 72,
  },
  iconTinyStyle: {
    width: 16,
    height: 16,
    resizeMode: 'contain',
  },
});
