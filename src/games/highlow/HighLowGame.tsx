import { prefersReducedMotion } from "../../motion";
import { PieceMark } from "../../components/PieceMark";
import { Mark } from "../../components/Storybook";
import { GALLERY } from "../../assets/images";
import { Image } from "react-native";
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
import { Lang, useLangEpoch } from "../../lang";
import { t } from "../../i18n";
import { makeRng } from "../../rng";
import { colors, fonts, shadows } from "../../theme";
import { isMuted, saySequence, sayThen, sfx, stopNarration } from "../../sound";
import { musicIsRunning, playSequence, primeMusic, stopSequence } from "../../music";
import { useWinLine } from "../winlines";
import {
  makeHighLowRound,
  roundsToWin,
  HighLowRound,
  correctAnswer,
  isCorrect,
  getInstructionalFeedback,
  nextScoreValue,
  highLowLayout,
  melodyDotOffsetY,
} from "./logic";

interface Props {
  shortSession?: boolean;
  onHome: () => void;
  difficulty: Difficulty;
  lang: Lang;
}

export function HighLowGame({ onHome, difficulty, lang, shortSession }: Props) {
  const learning = useLearning();
  const { epoch, isValid } = useLangEpoch(lang);
  const { width, height } = useWindowDimensions();
  const layout = highLowLayout(width, height);
  const birdSize = Math.max(38,Math.min(175,width*.28,height*.215));
  // A forced hint every three turns would make seven independent
  // answers in an eight-turn mastery window impossible.
  const needsExample = () => !shortSession || !learning.report("highlow")?.evidence.includes(true);
  const total = shortSession ? 3 : roundsToWin(difficulty);
  const rngRef = useRef(makeRng(Math.floor(Math.random() * 1e9)));
  const lockedRef = useRef(false);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrongTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrongPickRef = useRef<"high" | "low" | null>(null);
  const listenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const roundEpochRef = useRef(0);
  const feedbackSpeechRef = useRef<string[] | null>(null);
  const [round, setRound] = useState<HighLowRound>(() =>
    makeHighLowRound(rngRef.current, difficulty, 0),
  );
  // Show one worked example. Keep assistance sticky through replays of
  // the same pair so a previously revealed answer never counts as unaided.
  const [showContour, setShowContour] = useState(needsExample);
  const [score, setScore] = useState(0);
  const [roundIndex, setRoundIndex] = useState(0);
  const [phase, setPhase] = useState<"listen" | "pick" | "celebrate">("listen");
  const [listenNote, setListenNote] = useState<number | null>(null);
  const [wrongPick, setWrongPick] = useState<"high" | "low" | null>(null);
  const clearWrongTimer = () => {
    if (wrongTimerRef.current) {
      clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = null;
    }
    wrongPickRef.current = null;
    setWrongPick(null);
  };
  const [instructionalDirection, setInstructionalDirection] = useState<
    "high" | "low" | null
  >(null);
  const [sparkKey, setSparkKey] = useState(0);
  const [won, setWon] = useState(false);
  const winTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useWinLine(won, t(lang, "win.highlow" as never));

  useEffect(() => {
    return () => {
      roundEpochRef.current++;
      feedbackSpeechRef.current = null;
      if (listenTimerRef.current) {
        clearTimeout(listenTimerRef.current);
        listenTimerRef.current = null;
      }
      if (advanceTimerRef.current) {
        clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = null;
      }
      if (wrongTimerRef.current) {
        clearTimeout(wrongTimerRef.current);
        wrongTimerRef.current = null;
      }
      if (winTimerRef.current) {
        clearTimeout(winTimerRef.current);
        winTimerRef.current = null;
      }
      stopSequence();
      stopNarration();
    };
  }, []);

  const playRound = useCallback((r: HighLowRound) => {
    stopSequence();
    setListenNote(null);
    const epoch = roundEpochRef.current;
    const notes = [
      { m: r.noteA, b: 2 },
      { m: r.noteB, b: 2 },
    ];
    playSequence(
      notes,
      80,
      (index) => {
        if (roundEpochRef.current === epoch) {
          if (!musicIsRunning()) setShowContour(true);
          setListenNote(index);
        }
      },
      () => {
        if (roundEpochRef.current === epoch) {
          // No Web Audio support can also finish without a note callback.
          if (!musicIsRunning()) setShowContour(true);
          setInstructionalDirection(null);
          lockedRef.current = false;
          setPhase("pick");
        }
      },
    );
  }, []);

  useEffect(() => {
    if (!won) {
      setPhase("listen");
      setListenNote(null);
      listenTimerRef.current = setTimeout(() => {
        listenTimerRef.current = null;
        playRound(round);
      }, 400);
      return () => {
        if (listenTimerRef.current) {
          clearTimeout(listenTimerRef.current);
          listenTimerRef.current = null;
        }
        stopSequence();
      };
    }
  }, [round, won, playRound]);

  useEffect(() => {
    if (won) return;
    if (phase === "listen" && feedbackSpeechRef.current) {
      const feedback = feedbackSpeechRef.current;
      feedbackSpeechRef.current = null;
      const currentEpoch = roundEpochRef.current;
      sayThen(
        feedback,
        () => {
          if (roundEpochRef.current === currentEpoch && isValid()) {
            playRound(round);
          }
        },
        3000,
      );
    }
  }, [phase, won, playRound, round, isValid]);

  useEffect(() => {
    if (epoch === 0 || won) return;
    if (listenTimerRef.current) {
      clearTimeout(listenTimerRef.current);
      listenTimerRef.current = null;
    }
    stopSequence();
    stopNarration();
    const currentEpoch = ++roundEpochRef.current;
    if (
      wrongPick !== null ||
      wrongTimerRef.current !== null ||
      (phase === "listen" && instructionalDirection !== null)
    ) {
      clearWrongTimer();
      setInstructionalDirection(correctAnswer(round));
      setPhase("listen");
      setListenNote(null);
      const feedback = getInstructionalFeedback(round, lang);
      sayThen(
        feedback,
        () => {
          if (roundEpochRef.current === currentEpoch && isValid()) {
            playRound(round);
          }
        },
        3000,
      );
    } else if (phase === "listen") {
      listenTimerRef.current = setTimeout(() => {
        listenTimerRef.current = null;
        playRound(round);
      }, 400);
    }
  }, [epoch]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (won || phase !== "pick" || wrongPick !== null) return;
    saySequence([
      t(lang, "shell.highlow.sub"),
      t(lang, "music.high"),
      t(lang, "music.low"),
    ]);
  }, [phase, won, lang, wrongPick]);

  const onPick = (picked: "high" | "low") => {
    if (
      won ||
      phase !== "pick" ||
      lockedRef.current ||
      !isValid() ||
      wrongPickRef.current === picked
    )
      return;
    // Direct links can start with a suspended audio context. This tap is
    // a user gesture, unlike the timer that starts the following pair.
    if (!isMuted()) primeMusic();
    stopNarration();
    if (isCorrect(round, picked)) {
      lockedRef.current = true;
      clearWrongTimer();
      if (showContour) learning.hint();
      learning.finish();
      sfx.good();
      setSparkKey((k) => k + 1);
      const nextScore = nextScoreValue(score);
      setScore(nextScore);
      setInstructionalDirection(null);
      const nextRoundIndex = roundIndex + 1;
      setRoundIndex(nextRoundIndex);
      setPhase("celebrate");
      if (nextRoundIndex < total) {
        if (advanceTimerRef.current) {
          clearTimeout(advanceTimerRef.current);
          advanceTimerRef.current = null;
        }
        advanceTimerRef.current = setTimeout(() => {
          advanceTimerRef.current = null;
          lockedRef.current = false;
          roundEpochRef.current++;
          setPhase("listen");
          setListenNote(null);
          setShowContour(false);
          setRound(makeHighLowRound(rngRef.current, difficulty, nextRoundIndex));
        }, 1000);
      } else {
        if (winTimerRef.current) {
          clearTimeout(winTimerRef.current);
          winTimerRef.current = null;
        }
        winTimerRef.current = setTimeout(() => {
          winTimerRef.current = null;
          lockedRef.current = false;
          setWon(true);
        }, 1000);
      }
    } else {
      setShowContour(true);
      learning.miss();
      sfx.wrong();
      lockedRef.current = true;
      wrongPickRef.current = picked;
      setWrongPick(picked);
      const currentEpoch = roundEpochRef.current;
      const trueDir = correctAnswer(round);
      if (wrongTimerRef.current) {
        clearTimeout(wrongTimerRef.current);
        wrongTimerRef.current = null;
      }
      wrongTimerRef.current = setTimeout(() => {
        wrongTimerRef.current = null;
        if (roundEpochRef.current !== currentEpoch || !isValid()) return;
        wrongPickRef.current = null;
        setWrongPick(null);
        setInstructionalDirection(trueDir);
        feedbackSpeechRef.current = getInstructionalFeedback(round, lang);
        setPhase("listen");
        setListenNote(null);
      }, 500);
    }
  };

  const reset = () => {
    roundEpochRef.current++;
    feedbackSpeechRef.current = null;
    if (listenTimerRef.current) {
      clearTimeout(listenTimerRef.current);
      listenTimerRef.current = null;
    }
    if (advanceTimerRef.current) {
      clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    clearWrongTimer();
    if (winTimerRef.current) {
      clearTimeout(winTimerRef.current);
      winTimerRef.current = null;
    }
    stopSequence();
    stopNarration();
    lockedRef.current = false;
    rngRef.current = makeRng(Math.floor(Math.random() * 1e9));
    setShowContour(needsExample());
    setScore(0);
    setRoundIndex(0);
    setWon(false);
    setInstructionalDirection(null);
    setListenNote(null);
    setRound(makeHighLowRound(rngRef.current, difficulty, 0));
  };

  const replay = () => {
    if (phase === "pick") {
      stopSequence();
      stopNarration();
      if (listenTimerRef.current) {
        clearTimeout(listenTimerRef.current);
        listenTimerRef.current = null;
      }
      clearWrongTimer();
      setInstructionalDirection(null);
      setPhase("listen");
      setListenNote(null);
      playRound(round);
    }
  };

  const earPulse = useRef(new Animated.Value(1)).current;
  const pickGlow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (prefersReducedMotion()) return;
    if (phase === "listen") {
      pickGlow.setValue(0);
      Animated.loop(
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
      ).start();
    } else {
      earPulse.stopAnimation();
      earPulse.setValue(1);
      Animated.loop(
        Animated.sequence([
          Animated.timing(pickGlow, {
            toValue: 1,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pickGlow, {
            toValue: 0,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      ).start();
    }
    return () => {
      earPulse.stopAnimation();
      pickGlow.stopAnimation();
    };
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const pickScale = pickGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.98],
  });

  const visiblePitch = showContour || phase === "celebrate";
  const renderMelodyDots = (allFilled: boolean) => (
    <View nativeID="pitch-staff" style={[styles.melodyDotRow, { height: layout.melodyDotRowHeight }]}>
      {visiblePitch && (allFilled || listenNote === 1) && (
        <View pointerEvents="none" style={{
          position:"absolute", width:Math.hypot(52,40), height:4, borderRadius:2,
          backgroundColor:"#ad8ed1",
          transform:[{rotate:melodyDotOffsetY(round,0)>0 ? "-37.6deg" : "37.6deg"}],
        }}/>
      )}
      <View
        testID="melody-dot-0"
        style={[
          styles.melodyDot,
          (allFilled || (listenNote !== null && listenNote >= 0)) &&
            styles.melodyDotFilled,
          { transform: [{ translateY: visiblePitch ? melodyDotOffsetY(round, 0) : 0 }] },
        ]}
      />
      <View
        testID="melody-dot-1"
        style={[
          styles.melodyDot,
          (allFilled || (listenNote !== null && listenNote >= 1)) &&
            styles.melodyDotFilled,
          { transform: [{ translateY: visiblePitch ? melodyDotOffsetY(round, 1) : 0 }] },
        ]}
      />
    </View>
  );

  return (
    <GameShell
      title={t(lang, "shell.highlow.title" as never)}
      subtitle={t(lang, "shell.highlow.sub" as never)}
      onBack={onHome}
      lang={lang}
      right={
        <ScoreChip label={`🎵 ${score}/${total}`} testID="highlow-score" />
      }
    >
      <View style={styles.board}>
        {phase === "listen" ? (
          <View
            style={[
              styles.listenCard,
              layout.shortH && styles.listenCardShort,
              shadows.soft,
            ]}
          >
            <Animated.View style={{transform:[{scale:earPulse}]}}>
              <Mark name="music" color="#73599f" size={layout.shortH?32:58}/>
            </Animated.View>
            {instructionalDirection ? (
              <Text
                testID="highlow-instructional-direction"
                style={[
                  styles.instructionalText,
                  layout.shortH && styles.instructionalTextShort,
                  {
                    color:
                      instructionalDirection === "high" ? "#185887" : "#923D15",
                  },
                ]}
              >
                {instructionalDirection === "high" ? "↗️ " : "↘️ "}
                {t(
                  lang,
                  instructionalDirection === "high"
                    ? "music.high"
                    : "music.low",
                )}
              </Text>
            ) : null}
            {renderMelodyDots(false)}
          </View>
        ) : (
          <View
            style={{ alignItems: "center", gap: layout.gap, width: "100%" }}
          >
            <View style={styles.controls}>
              {renderMelodyDots(true)}
              <Pressable
                onPress={replay}
                testID="highlow-replay"
                accessibilityRole="button"
                accessibilityLabel={t(lang, "music.replay")}
                style={({ pressed }) => [
                  styles.replayBtn,
                  {
                    width: layout.replaySize,
                    height: layout.replaySize,
                    borderRadius: layout.replaySize / 2,
                  },
                  shadows.soft,
                  pressed && styles.pressed,
                ]}
              >
                <Mark name={isMuted()?"replay":"sound"} size={layout.replayFontSize} color="#62478d"/>
              </Pressable>
              <View>
                {!visiblePitch && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t(lang, "music.showPitch")}
                    testID="highlow-hint"
                    onPress={() => setShowContour(true)}
                    style={({ pressed }) => [
                      styles.replayBtn,
                      { width: layout.replaySize, height: layout.replaySize, borderRadius: layout.replaySize / 2 },
                      shadows.soft,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Mark name="eye" size={layout.replayFontSize}/>
                  </Pressable>
                )}
              </View>
            </View>
            <View
              testID="highlow-pick-row"
              style={[styles.pickRow, { gap: width>680&&!layout.shortH?24:layout.gap, width: "100%", maxWidth:700 }]}
            >
              <Animated.View
                style={{ flex: 1, transform: [{ scale: pickScale }] }}
              >
                <Pressable
                  onPress={() => onPick("high")}
                  testID="highlow-high"
                  accessibilityRole="button"
                  accessibilityLabel={t(lang, "music.high")}
                  style={({ pressed }) => [
                    styles.pickBtn,
                    { width: "100%" },
                    {
                      backgroundColor: "#E3EEFB",
                      borderColor: "#fffdf5",borderBottomColor:"#89b3d5",borderBottomWidth:7,
                      paddingHorizontal: layout.pickBtnPaddingHorizontal,
                      paddingVertical: layout.shortH ? layout.pickBtnPaddingVertical : 18,
                      minWidth: layout.pickBtnMinWidth,
                    },
                    layout.shortH && styles.pickBtnShort,
                    shadows.sticker,
                    wrongPick === "high" && styles.wrong,
                    pressed && styles.pressed,
                  ]}
                >
                  <Image source={GALLERY.up} accessible={false} resizeMode="contain" style={{width:birdSize,height:birdSize}}/>
                  <View style={{flexDirection:"row",alignItems:"center",gap:5}}>
                  <Text style={{fontSize:layout.pickLabelFontSize,color:"#185887",fontWeight:"900"}}>↗️</Text>
                  <Text
                    adjustsFontSizeToFit
                    numberOfLines={1}
                    style={[
                      styles.pickLabel,
                      { color: "#185887", fontSize: layout.pickLabelFontSize },
                    ]}
                  >
                    {t(lang, "music.high" as never)}
                  </Text>
                  </View>
                  {phase === "celebrate" &&
                  correctAnswer(round) === "high" &&
                  sparkKey > 0 ? (
                    <SparkleBurst trigger={sparkKey} count={5} size={14} />
                  ) : null}
                  <PieceMark retry={wrongPick === "high"} solved={phase === "celebrate" && correctAnswer(round) === "high"} />
                </Pressable>
              </Animated.View>
              <Animated.View
                style={{ flex: 1, transform: [{ scale: pickScale }] }}
              >
                <Pressable
                  onPress={() => onPick("low")}
                  testID="highlow-low"
                  accessibilityRole="button"
                  accessibilityLabel={t(lang, "music.low")}
                  style={({ pressed }) => [
                    styles.pickBtn,
                    { width: "100%" },
                    {
                      backgroundColor: "#FFF0E5",
                      borderColor: "#fffdf5",borderBottomColor:"#d59668",borderBottomWidth:7,
                      paddingHorizontal: layout.pickBtnPaddingHorizontal,
                      paddingVertical: layout.shortH ? layout.pickBtnPaddingVertical : 18,
                      minWidth: layout.pickBtnMinWidth,
                    },
                    layout.shortH && styles.pickBtnShort,
                    shadows.sticker,
                    wrongPick === "low" && styles.wrong,
                    pressed && styles.pressed,
                  ]}
                >
                  <Image source={GALLERY.down} accessible={false} resizeMode="contain" style={{width:birdSize,height:birdSize}}/>
                  <View style={{flexDirection:"row",alignItems:"center",gap:5}}>
                  <Text style={{fontSize:layout.pickLabelFontSize,color:"#923D15",fontWeight:"900"}}>↘️</Text>
                  <Text
                    adjustsFontSizeToFit
                    numberOfLines={1}
                    style={[
                      styles.pickLabel,
                      { color: "#923D15", fontSize: layout.pickLabelFontSize },
                    ]}
                  >
                    {t(lang, "music.low" as never)}
                  </Text>
                  </View>
                  {phase === "celebrate" &&
                  correctAnswer(round) === "low" &&
                  sparkKey > 0 ? (
                    <SparkleBurst trigger={sparkKey} count={5} size={14} />
                  ) : null}
                  <PieceMark retry={wrongPick === "low"} solved={phase === "celebrate" && correctAnswer(round) === "low"} />
                </Pressable>
              </Animated.View>
            </View>
          </View>
        )}
      </View>
      <WinOverlay
        visible={won}
        message={t(lang, "win.highlow" as never)}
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
    paddingHorizontal: 16,
  },
  listenCard: {
    backgroundColor: "#fffaf2",
    borderRadius: 24,
    borderWidth: 3,
    borderColor: "#fff8e9",
    paddingVertical: 32,
    paddingHorizontal: 40,
    alignItems: "center",
    gap: 12,
  },
  listenEmoji: { fontSize: 56 },
  instructionalText: {
    fontFamily: fonts.display,
    fontSize: 26,
    color: colors.ink,
  },
  melodyDotRow: {
    minWidth:130,borderRadius:36,backgroundColor:"#fffbf0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 36,
    height: 60,
  },
  melodyDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 3,
    borderColor: "#7756ad",
    backgroundColor: "transparent",
  },
  melodyDotFilled: { backgroundColor: "#7756ad" },
  controls: { flexDirection: "row", alignItems:"center",justifyContent:"center", gap:10 },
  pickRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  pickBtn: {
    borderRadius: 28,
    borderWidth: 4,
    paddingVertical: 28,
    paddingHorizontal: 16,
    alignItems: "center",
    gap: 8,
    minWidth: 130,
    ...shadows.soft,
  },
  pickEmoji: { fontSize: 56 },
  pickLabel: { fontFamily: fonts.display, fontSize: 22, textAlign: "center" },
  wrong: { borderColor: colors.red, backgroundColor: "rgba(232,86,79,0.12)" },
  pressed: { transform: [{ scale: 0.94 }] },
  replayBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  replayText: { fontSize: 36 },
  listenCardShort: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    gap: 6,
  },
  listenEmojiShort: { fontSize: 36 },
  instructionalTextShort: { fontSize: 20 },
  pickBtnShort: {
    borderRadius: 18,
    borderWidth: 3,
    gap: 4,
  },
});
