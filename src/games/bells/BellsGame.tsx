import { isMuted } from "../../sound";
import { useLearning } from "../../curriculum/learning";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { GameShell, ScoreChip } from "../../components/GameShell";
import { WinOverlay } from "../../components/WinOverlay";
import { SparkleBurst } from "../../components/Sparkles";
import { Difficulty } from "../../difficulty";
import { Lang } from "../../lang";
import { t } from "../../i18n";
import { makeRng } from "../../rng";
import { colors, fonts, shadows } from "../../theme";
import { sayThen, sfx, stopNarration } from "../../sound";
import { playNote, playSequence, SeqNote, stopSequence } from "../../music";
import { useWinLine } from "../winlines";
import {
  makeBellsRound,
  roundsToWin,
  BellsRound,
  canTap,
  judgeTap,
  bellsLayout,
  bellLabel,
} from "./logic";

interface Props {
  onHome: () => void;
  difficulty: Difficulty;
  lang: Lang;
}

const BELL_MARKS=["●","▲","◆","■","★","♥","☀"];

export function BellsGame({ onHome, difficulty, lang }: Props) {
  const learning = useLearning();
  const total = roundsToWin(difficulty);
  const rngRef = useRef(makeRng(Math.floor(Math.random() * 1e9)));
  const demoTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const glowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const transitionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [round, setRound] = useState<BellsRound>(() =>
    makeBellsRound(rngRef.current, difficulty),
  );
  const [score, setScore] = useState(0);
  const [won, setWon] = useState(total === 0);
  const [phase, setPhase] = useState<"listen" | "play">("listen");
  const [glowIdx, setGlowIdx] = useState<number | null>(null);
  const [tapped, setTapped] = useState<number[]>([]);
  const tappedRef = useRef<number[]>([]);
  const [review, setReview] = useState<BellsRound | null>(null);
  const [wrongFlash, setWrongFlash] = useState(false);
  const flashingRef = useRef(false);
  const [sparkKey, setSparkKey] = useState(0);
  useWinLine(won, t(lang, "win.bells"));

  const clearDemo = useCallback(() => {
    demoTimers.current.forEach(clearTimeout);
    demoTimers.current = [];
  }, []);

  const playDemo = useCallback(
    (r: BellsRound) => {
      clearDemo();
      if (glowTimer.current) clearTimeout(glowTimer.current);
      setGlowIdx(null);
      stopSequence();
      setPhase("listen");
      const seq: SeqNote[] = r.sequence.map((bellIdx) => ({
        m: r.bells[bellIdx].midi,
        b: 1,
      }));
      playSequence(
        seq,
        85,
        (i) => {
          setGlowIdx(r.sequence[i]);
          if (glowTimer.current) clearTimeout(glowTimer.current);
          glowTimer.current = setTimeout(() => setGlowIdx(null), 500);
        },
        () => {
          setGlowIdx(null);
          setPhase("play");
        },
      );
    },
    [clearDemo],
  );

  useEffect(() => {
    return () => {
      if (transitionTimer.current) clearTimeout(transitionTimer.current);
    };
  }, []);

  useEffect(() => {
    // A language change can interrupt the intro, but never the celebration.
    if (won || transitionTimer.current !== null) return;
    let playing = true;

    setPhase("listen");
    setWrongFlash(false);
    flashingRef.current = false;
    if (glowTimer.current) clearTimeout(glowTimer.current);
    setGlowIdx(null);
    tappedRef.current = [];
    setTapped([]);

    if (score === 0) {
      sayThen([t(lang, "shell.bells.sub")], () => {
        if (playing) playDemo(round);
      });
    } else {
      playDemo(round);
    }

    return () => {
      playing = false;
      clearDemo();
      if (glowTimer.current) clearTimeout(glowTimer.current);
      stopSequence();
      stopNarration();
    };
  }, [round, lang, won]); // eslint-disable-line react-hooks/exhaustive-deps

  const onBellTap = (idx: number) => {
    if (!canTap(round, tappedRef.current, phase, won, flashingRef.current))
      return;
    playNote(round.bells[idx].midi, 0.8);
    if (glowTimer.current) clearTimeout(glowTimer.current);
    setGlowIdx(idx);
    glowTimer.current = setTimeout(() => {
      setGlowIdx(null);
      glowTimer.current = null;
    }, 250);
    const prev = tappedRef.current;
    const result = judgeTap(round, prev, idx);
    if (result !== "wrong") {
      tappedRef.current = [...prev, idx];
      setTapped(tappedRef.current);
    }
    if (result === "wrong") {
      flashingRef.current = true;
      learning.miss();
      learning.hint();
      setReview(round);
      sfx.wrong();
      setWrongFlash(true);
      demoTimers.current.push(
        setTimeout(() => {
          flashingRef.current = false;
          setWrongFlash(false);
          tappedRef.current = [];
          setTapped([]);
          playDemo(round);
        }, 800),
      );
    } else if (result === "complete") {
      learning.finish();
      sfx.good();
      setSparkKey((k) => k + 1);
      const nextScore = score + 1;
      setScore(nextScore);
      transitionTimer.current = setTimeout(() => {
        transitionTimer.current = null;
        if (nextScore < total) {
          setRound(makeBellsRound(rngRef.current, difficulty, round.sequence));
        } else {
          setWon(true);
        }
      }, 600);
    }
  };

  const replay = () => {
    if (!canTap(round, tappedRef.current, phase, won, flashingRef.current))
      return;
    tappedRef.current = [];
    setTapped([]);
    playDemo(round);
  };

  const reset = () => {
    clearDemo();
    if (glowTimer.current) clearTimeout(glowTimer.current);
    if (transitionTimer.current) clearTimeout(transitionTimer.current);
    transitionTimer.current = null;
    rngRef.current = makeRng(Math.floor(Math.random() * 1e9));
    setScore(0);
    setWon(false);
    flashingRef.current = false;
    tappedRef.current = [];
    setTapped([]);
    setWrongFlash(false);
    setSparkKey(0);
    setRound(makeBellsRound(rngRef.current, difficulty));
  };

  const { width, height } = useWindowDimensions();
  const { bellSize, gap, shortH } = bellsLayout(
    width,
    height,
    round.bells.length,
  );

  const earPulse = useRef(new Animated.Value(1)).current;
  const bellBounce = useRef(new Animated.Value(0)).current;
  const loopRef = useRef<Animated.CompositeAnimation | null>(null);
  useEffect(() => {
    if (won) return;
    if (phase === "listen") {
      bellBounce.setValue(0);
      loopRef.current = Animated.loop(
        Animated.sequence([
          Animated.timing(earPulse, {
            toValue: 1.18,
            duration: 600,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(earPulse, {
            toValue: 1,
            duration: 600,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      );
      loopRef.current.start();
    } else {
      earPulse.stopAnimation();
      earPulse.setValue(1);
      loopRef.current = Animated.loop(
        Animated.sequence([
          Animated.timing(bellBounce, {
            toValue: 1,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(bellBounce, {
            toValue: 0,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      );
      loopRef.current.start();
    }
    return () => {
      if (loopRef.current) {
        loopRef.current.stop();
        loopRef.current = null;
      }
      earPulse.stopAnimation();
      bellBounce.stopAnimation();
    };
  }, [phase, won]); // eslint-disable-line react-hooks/exhaustive-deps

  const bellScale = bellBounce.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.06],
  });

  const canReplay = canTap(round, tapped, phase, won, wrongFlash);

  const tapDots = [];
  for (let i = 0; i < round.sequence.length; i++) {
    tapDots.push(
      <View
        key={i}
        testID={`tap-dot-${i}`}
        style={[styles.tapDot, i < tapped.length && styles.tapDotFilled]}
      >
        {review === round && <Text testID={`bell-model-${i}`} style={{
          position:"absolute", top:-23, alignSelf:"center", width:20, textAlign:"center",
          color:"#172035", borderRadius:8, fontSize:14, backgroundColor:round.bells[round.sequence[i]].color,
        }}>{BELL_MARKS[round.sequence[i]]}</Text>}
      </View>,
    );
  }

  return (
    <GameShell
      title={t(lang, "shell.bells.title")}
      subtitle={t(lang, "shell.bells.sub")}
      onBack={onHome}
      lang={lang}
      right={<ScoreChip label={`🔔 ${score}/${total}`} testID="bells-score" />}
    >
      <View style={[styles.board, { gap }]}>
        {!won && (
          <>
            <View
              testID="bells-status-row"
              style={[styles.statusRow, shortH && styles.statusRowShort]}
            >
              <View
                testID="bells-status"
                style={[
                  styles.statusCard,
                  shadows.soft,
                  phase === "play" && !wrongFlash && styles.yourTurnCard,
                  wrongFlash && styles.wrongCard,
                  shortH && styles.statusCardShort,
                ]}
              >
                {phase === "listen" || wrongFlash ? (
                  <Animated.Text
                    style={[
                      styles.statusEmoji,
                      shortH && styles.statusEmojiShort,
                      { transform: [{ scale: earPulse }] },
                    ]}
                  >
                    👂
                  </Animated.Text>
                ) : (
                  <Text
                    style={[
                      styles.statusEmoji,
                      shortH && styles.statusEmojiShort,
                    ]}
                  >
                    👆
                  </Text>
                )}
                <Text
                  style={[styles.statusText, shortH && styles.statusTextShort]}
                >
                  {phase === "listen" || wrongFlash
                    ? t(lang, "music.listen")
                    : t(lang, "music.yourTurn")}
                </Text>
              </View>
              {canReplay ? (
                <Pressable
                  testID="replay-button"
                  accessibilityRole="button"
                  accessibilityLabel={t(lang, "spell.hearAgain")}
                  onPress={replay}
                  style={({ pressed }) => [
                    styles.replayBtn,
                    shadows.soft,
                    shortH && styles.replayBtnShort,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.replayText,
                      shortH && styles.replayTextShort,
                    ]}
                  >
                    {isMuted() ? "↻" : "🔊"}
                  </Text>
                </Pressable>
              ) : (
                <View
                  style={[
                    styles.replayBtn,
                    shortH && styles.replayBtnShort,
                    styles.replayHidden,
                  ]}
                  aria-hidden={true}
                />
              )}
            </View>
            <View
              testID="tap-dot-slot"
              style={[styles.tapDotSlot, shortH && styles.tapDotSlotShort]}
            >
              {phase === "play" && (
                <View
                  testID="tap-dot-row"
                  style={[styles.tapDotRow, shortH && styles.tapDotRowShort]}
                >
                  {tapDots}
                </View>
              )}
            </View>
          </>
        )}
        <View style={styles.bellRow}>
          {round.bells.map((bell, i) => (
            <Animated.View
              key={i}
              style={[
                { marginBottom: i * (bellSize * 0.2) },
                phase === "play" && !wrongFlash
                  ? { transform: [{ scale: bellScale }] }
                  : undefined,
              ]}
            >
              <Pressable
                onPress={() => onBellTap(i)}
                testID={`bell-${i}`}
                accessibilityRole="button"
                accessibilityLabel={bellLabel(i, lang)}
                style={({ pressed }) => [
                  styles.bell,
                  {
                    width: bellSize,
                    height:bellSize*1.12, borderTopLeftRadius:bellSize/2,borderTopRightRadius:bellSize/2,
                    backgroundColor: bell.color,
                    borderColor: glowIdx === i ? colors.paper : bell.color,
                    opacity: phase === "listen" && glowIdx !== i ? 0.5 : 1,
                  },
                  phase === "play" && !wrongFlash && shadows.glowGold,
                  glowIdx === i && styles.bellGlow,
                  pressed && styles.pressed,
                ]}
              >
                <View pointerEvents="none" style={{position:"absolute",top:-bellSize*.16,width:bellSize*.34,height:bellSize*.32,borderWidth:bellSize*.07,borderColor:"#ac6b2c",borderRadius:bellSize*.18,zIndex:-1}}/>
                <View pointerEvents="none" style={{position:"absolute",top:"12%",left:"18%",width:"15%",height:"24%",borderRadius:bellSize*.1,backgroundColor:"#ffffff77",transform:[{rotate:"24deg"}]}}/>
                <View style={{marginTop:bellSize*.18,backgroundColor:"#fff6d2",width:bellSize*.44,height:bellSize*.44,borderRadius:bellSize*.22,justifyContent:"center"}}>
                  <Text style={[styles.bellText, {fontSize:bellSize*.26,color:"#462e39"}]}>{BELL_MARKS[i]}</Text>
                </View>
                <View pointerEvents="none" style={{position:"absolute",bottom:-bellSize*.07,width:bellSize*.32,height:bellSize*.16,borderRadius:bellSize*.1,backgroundColor:"#834920"}}/>
                <View pointerEvents="none" style={{position:"absolute",bottom:0,width:bellSize*1.03,height:bellSize*.17,borderRadius:bellSize*.08,backgroundColor:bell.color,borderBottomWidth:bellSize*.055,borderBottomColor:"#43282755",borderTopWidth:2,borderTopColor:"#ffffff8a"}}/>
                {sparkKey > 0 && (
                  <SparkleBurst
                    trigger={`${sparkKey}-${i}`}
                    count={4}
                    size={12}
                  />
                )}
              </Pressable>
            </Animated.View>
          ))}
        </View>
      </View>
      <WinOverlay
        visible={won}
        message={t(lang, "win.bells")}
        onNext={reset}
        nextLabel={t(lang, "overlay.playAgain")}
        onHome={onHome}
        lang={lang}
      />
    </GameShell>
  );
}

const styles = StyleSheet.create({
  board: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 28,
    paddingHorizontal: 16,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 72,
    gap: 12,
  },
  statusRowShort: {
    minHeight: 48,
  },
  statusCard: {
    backgroundColor: "#F7EDDA",
    borderRadius: 18,
    borderWidth: 3,
    borderColor: colors.gold,
    paddingVertical: 10,
    paddingHorizontal: 22,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  yourTurnCard: { borderColor: colors.green, backgroundColor: "#E8F5E9" },
  wrongCard: {
    borderColor: colors.red,
    backgroundColor: "rgba(232,86,79,0.12)",
  },
  statusEmoji: { fontSize: 30 },
  statusEmojiShort: { fontSize: 24 },
  statusText: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  statusTextShort: { fontSize: 15 },
  statusCardShort: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 14,
  },
  replayBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  replayBtnShort: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  replayHidden: {
    opacity: 0,
  },
  replayText: { fontSize: 36 },
  replayTextShort: { fontSize: 24 },
  bellRow: { flexDirection: "row", gap: 14, alignItems: "flex-end",marginTop:16 },
  bell: {
    borderRadius: 20,
    borderWidth: 4,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.soft,
  },
  bellGlow: {
    shadowColor: colors.paper,
    shadowOpacity: 0.6,
    shadowRadius: 16,
  },
  bellText: { textAlign: "center" },
  pressed: { transform: [{ scale: 0.92 }] },
  tapDotSlot: {
    height: 28,
    alignItems: "center",
  },
  tapDotSlotShort: {
    height: 16,
  },
  tapDotRow: { flexDirection: "row", gap: 10, marginTop: 12 },
  tapDotRowShort: { marginTop: 0 },
  tapDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#C5693A",
    backgroundColor: "transparent",
  },
  tapDotFilled: {
    backgroundColor: "#E8874F",
  },
});
