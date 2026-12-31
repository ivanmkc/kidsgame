import { PieceMark } from "../../components/PieceMark";
import { GALLERY } from "../../assets/images";
import {Image as Cover} from "react-native";
import { useLearning } from "../../curriculum/learning";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { GameShell, ScoreChip } from "../../components/GameShell";
import { SparkleBurst } from "../../components/Sparkles";
import { TimerRing, useElapsed } from "../../components/TimerRing";
import { WinOverlay } from "../../components/WinOverlay";
import { Difficulty, settingsFor } from "../../difficulty";
import { Lang, useLangEpoch } from "../../lang";
import { t } from "../../i18n";
import { makeRng } from "../../rng";
import { colors, fonts, shadows } from "../../theme";
import { isMuted, say, sfx, stopNarration, useSay } from "../../sound";
import {
  LetterRound,
  lettersLayout,
  makeLetterRound,
  settingsForLetters,
  shouldShowGlyph,
} from "./logic";
import { useWinLine } from "../winlines";

interface Props {
  onHome: () => void;
  difficulty: Difficulty;
  lang: Lang;
}

const SUCCESS_DELAY_MS = 600;

// Letter Hunt: spoken letter (or kana / phonics sound) → tap the matching
// tile. Pre-readers play entirely by ear; the tile is a huge Baloo glyph.
export function LettersGame({ onHome, difficulty, lang }: Props) {
  const learning = useLearning();
  useLangEpoch(lang);
  const {
    rounds: roundsToWin,
    tiles: tileCount,
    tier,
  } = settingsForLetters(difficulty, lang);
  const rngRef = useRef(makeRng(Math.floor(Math.random() * 1e9)));
  const lockedRef = useRef(false);
  const wrongIdxRef = useRef<number | null>(null);
  const errorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [started, setStarted] = useState(false);
  const [captions, setCaptions] = useState(isMuted);
  const [misses, setMisses] = useState(0);

  const [roundIdx, setRoundIdx] = useState(0);
  const [round, setRound] = useState<LetterRound>(() =>
    makeLetterRound(rngRef.current, tier, tileCount, undefined, lang, learning.due()),
  );
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [correctIdx, setCorrectIdx] = useState<number | null>(null);
  const [isFinishing, setIsFinishing] = useState(false);
  const [timerKey, setTimerKey] = useState(0);
  const [prevDifficulty, setPrevDifficulty] = useState(difficulty);
  if (difficulty !== prevDifficulty) {
    setPrevDifficulty(difficulty);
    setRoundIdx(0);
    setTimerKey((k) => k + 1);
  }
  const showTimer = settingsFor(difficulty).timer && started;
  const won = roundIdx >= roundsToWin;
  useWinLine(
    won && !isFinishing,
    t(lang, tier === "kana" ? "win.lettersKana" : "win.letters"),
  );
  useSay(!started ? t(lang, captions ? "shell.letters.match" : "card.letters.blurb") : null);
  const elapsed = useElapsed(showTimer && !won && !isFinishing, timerKey);
  const { width, height } = useWindowDimensions();

  // Lang switch: rebuild the live round so prompt/caption re-skin immediately.
  const langMounted = useRef(false);
  const clearWrongTimer = () => {
    if (errorTimerRef.current) {
      clearTimeout(errorTimerRef.current);
      errorTimerRef.current = null;
    }
    wrongIdxRef.current = null;
    setWrongIdx(null);
  };
  useEffect(() => {
    if (!langMounted.current) {
      langMounted.current = true;
      return;
    }
    clearWrongTimer();
    if (successTimerRef.current) {
      clearTimeout(successTimerRef.current);
      successTimerRef.current = null;
    }
    lockedRef.current = false;
    setRound(makeLetterRound(rngRef.current, tier, tileCount, undefined, lang, learning.due()));
    setCaptions(isMuted());
    setMisses(0);
    setCorrectIdx(null);
    setIsFinishing(false);
  }, [difficulty, lang, tier, tileCount]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(
    () => () => {
      stopNarration();
      if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
    },
    [],
  );

  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!started) return;
    if (won || isFinishing) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      pulse.setValue(1);
    };
  }, [pulse, started, won, isFinishing]);

  useEffect(() => {
    lockedRef.current = false;
    clearWrongTimer();
  }, [round]);

  // Speak on EVERY round — keyed on the round object, not the text, so a
  // repeated target still gets read aloud.
  useEffect(() => {
    if (started && !won && !isFinishing) say(round.promptLine);
  }, [round, won, isFinishing, started]); // eslint-disable-line react-hooks/exhaustive-deps

  const onTile = (i: number) => {
    if (
      !started ||
      won ||
      isFinishing ||
      lockedRef.current ||
      wrongIdxRef.current === i
    )
      return;
    if (round.tiles[i].isAnswer) {
      lockedRef.current = true;
      clearWrongTimer();
      if (shouldShowGlyph(misses, captions)) learning.hint();
      learning.finish(round.targetKey.toUpperCase());
      sfx.good();
      setCorrectIdx(i);
      if (errorTimerRef.current) {
        clearTimeout(errorTimerRef.current);
        errorTimerRef.current = null;
      }
      const next = roundIdx + 1;
      if (next >= roundsToWin) {
        setIsFinishing(true);
      }
      setRoundIdx(next);
      successTimerRef.current = setTimeout(() => {
        lockedRef.current = false;
        successTimerRef.current = null;
        setMisses(0);
        setCorrectIdx(null);
        setIsFinishing(false);
        if (next < roundsToWin) {
          setRound(
            makeLetterRound(
              rngRef.current,
              tier,
              tileCount,
              round.targetKey,
              lang,
              learning.due(),
            ),
          );
        }
      }, SUCCESS_DELAY_MS);
    } else {
      learning.miss();
      sfx.wrong();
      wrongIdxRef.current = i;
      setWrongIdx(i);
      setMisses((m) => m + 1);
      if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
      errorTimerRef.current = setTimeout(() => {
        wrongIdxRef.current = null;
        setWrongIdx((w) => (w === i ? null : w));
        errorTimerRef.current = null;
      }, 450);
      say(round.promptLine); // Repeat once per distinct choice.
    }
  };

  const reset = () => {
    if (successTimerRef.current) {
      clearTimeout(successTimerRef.current);
      successTimerRef.current = null;
    }
    if (errorTimerRef.current) {
      clearTimeout(errorTimerRef.current);
      errorTimerRef.current = null;
    }
    lockedRef.current = false;
    clearWrongTimer();
    setTimerKey((k) => k + 1);
    rngRef.current = makeRng(Math.floor(Math.random() * 1e9));
    setRoundIdx(0);
    setMisses(0);
    setRound(makeLetterRound(rngRef.current, tier, tileCount, undefined, lang, learning.due()));
    setCorrectIdx(null);
    setIsFinishing(false);
  };

  const {
    cols,
    tile,
    tileGap,
    boardGap,
    speakerSize,
    speakerIconSize,
    shortH,
  } = lettersLayout(width, height, tileCount);

  const chipEmoji = tier === "kana" ? "🈶" : tier === "sound" ? "👂" : "🔤";
  const title =
    tier === "kana"
      ? t(lang, "shell.letters.titleKana")
      : t(lang, "shell.letters.title");

  return (
    <GameShell
      title={title}
      subtitle={
        captions ? t(lang, "shell.letters.match") : tier === "sound"
          ? t(lang, "shell.letters.subSound")
          : t(lang, "shell.letters.subTap")
      }
      onBack={onHome}
      lang={lang}
      right={
        started ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            {showTimer ? (
              <TimerRing
                elapsed={elapsed}
                size={44}
                stroke={5}
                showLabel
                testID="letters-timer"
              />
            ) : null}
            <ScoreChip
              label={`${chipEmoji} ${Math.min(roundIdx, roundsToWin)}/${roundsToWin}`}
              testID="letters-score"
            />
          </View>
        ) : undefined
      }
    >
      <View
        style={[styles.board, { gap: boardGap }, shortH && styles.boardShort]}
      >
        {!started ? (
          <View style={[styles.startScreen, shortH && styles.startScreenShort]}>
            {height>600&&<Cover source={GALLERY.letters} style={{width:"100%",height:Math.min(height*.22,190),borderRadius:22}} resizeMode="cover" accessible={false}/>}
            <Text style={[styles.startTitle, shortH && styles.startTitleShort]}>
              {title}
            </Text>
            <Text style={[styles.startBlurb, shortH && styles.startBlurbShort]}>
              {t(lang, captions ? "shell.letters.match" : "card.letters.blurb")}
            </Text>
            <Pressable
              onPress={() => setStarted(true)}
              testID="play-button"
              accessibilityRole="button"
              accessibilityLabel={t(lang, "listenchoose.play")}
              style={({ pressed }) => [
                styles.playButton,
                shortH && styles.playButtonShort,
                shadows.soft,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.playButtonText,
                  shortH && styles.playButtonTextShort,
                ]}
              >
                <Text>▶ </Text>{t(lang, "listenchoose.play")}
              </Text>
            </Pressable>
            {!isMuted() && <Pressable
              onPress={() => setCaptions(c => !c)}
              testID="captions-toggle" aria-pressed={captions}
              accessibilityRole="button"
              accessibilityLabel={`${t(lang, "listenchoose.captions")}: ${t(lang, captions ? "listenchoose.on" : "listenchoose.off")}`}
              style={({ pressed }) => [
                styles.captionsToggle,
                shortH && styles.captionsToggleShort,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.captionsToggleText,
                  shortH && styles.captionsToggleTextShort,
                ]}
              >
                💬 {t(lang, "listenchoose.captions")}:{" "}
                {t(lang, captions ? "listenchoose.on" : "listenchoose.off")}
              </Text>
            </Pressable>}
          </View>
        ) : (
          <>
            <View
              style={[
                styles.prompt,
                shadows.soft,
                shortH && styles.promptShort,
              ]}
              testID={`letters-prompt-${round.targetKey}`}
            >
              {!isMuted() && <Pressable
                onPress={() => {
                  if (!won && !isFinishing) say(round.promptLine);
                }}
                disabled={won || isFinishing}
                testID="speaker-button"
                accessibilityRole="button"
                accessibilityLabel={t(lang, "spell.hearAgain")}
                style={({ pressed }) => [
                  styles.speakerButton,
                  {
                    width: speakerSize,
                    height: speakerSize,
                    borderRadius: speakerSize / 2,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Animated.Text
                  style={[
                    styles.speakerIcon,
                    { fontSize: speakerIconSize },
                    { transform: [{ scale: pulse }] },
                  ]}
                >
                  🔊
                </Animated.Text>
              </Pressable>}
              {shouldShowGlyph(misses, captions) && (
                <View style={styles.promptGlyphContainer}>
                  <Text
                    style={[
                      styles.promptGlyph,
                      shortH && styles.promptGlyphShort,
                    ]}
                    testID="letters-glyph"
                  >
                    {round.targetDisplay}
                  </Text>
                  {round.romanCaption ? (
                    <Text style={styles.caption}>{round.romanCaption}</Text>
                  ) : null}
                </View>
              )}
              {!isMuted() && <Pressable
                onPress={() => setCaptions((c) => !c)}
                disabled={won || isFinishing}
                testID="captions-toggle" aria-pressed={captions}
                accessibilityRole="button"
                accessibilityLabel={`${t(lang, "listenchoose.captions")}: ${t(lang, captions ? "listenchoose.on" : "listenchoose.off")}`}
                hitSlop={12}
                style={({ pressed }) => [
                  styles.captionsToggleMini,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.captionsToggleMiniText}>
                  💬 {t(lang, "listenchoose.captions")}:{" "}
                  {t(lang, captions ? "listenchoose.on" : "listenchoose.off")}
                </Text>
              </Pressable>}
            </View>
            <View
              style={[
                styles.grid,
                { width: cols * tile + (cols - 1) * tileGap, gap: tileGap },
              ]}
            >
              {round.tiles.map((t, i) => (
                <Pressable
                  key={`${round.targetKey}-${i}-${t.key}`}
                  onPress={() => onTile(i)}
                  testID={`letters-tile-${i}`}
                  accessibilityState={{selected:correctIdx===i, disabled:wrongIdx===i}} disabled={wrongIdx===i}
                  accessibilityLabel={t.label}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.tile,
                    shadows.soft,
                    shortH && styles.tileShort,
                    { width: tile, height: tile },
                    wrongIdx === i && styles.wrong,
                    correctIdx === i && styles.correct,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[styles.glyph, { fontSize: Math.round(tile * 0.5) }]}
                  >
                    {t.label}
                  </Text>
                  {correctIdx === i ? (
                    <SparkleBurst trigger={correctIdx} />
                  ) : null}
                  <PieceMark retry={wrongIdx === i} solved={correctIdx === i} />
                </Pressable>
              ))}
            </View>
          </>
        )}
      </View>
      <WinOverlay
        visible={won && !isFinishing}
        message={
          tier === "kana" ? t(lang, "win.lettersKana") : t(lang, "win.letters")
        }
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
    gap: 16,
    paddingHorizontal: 16,
  },
  startScreen:{width:"100%",maxWidth:396,padding:16,borderRadius:32,backgroundColor:colors.paper,alignItems:"center",gap:10,...shadows.sticker,
  },
  startTitle: {
    fontFamily: fonts.display,
    fontSize: 32,
    color: colors.ink,
    textAlign: "center",
  },
  startBlurb: {
    fontFamily: fonts.bodyReg,
    fontSize: 18,
    color: colors.inkSoft,
    textAlign: "center",
    maxWidth: 400,
  },
  playButton: {
    minWidth:"76%",borderBottomWidth:4,borderBottomColor:"#125b53",
    backgroundColor: colors.teal,
    borderRadius: 24,
    paddingVertical: 14,
    paddingHorizontal: 36,
    alignItems: "center",
  },
  playButtonText: {
    fontFamily: fonts.display,
    fontSize: 22,
    color: "#FFF",
  },
  captionsToggle: {
    minHeight: 44,
    justifyContent: "center",
    backgroundColor: colors.paper,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: colors.gold,
  },
  captionsToggleText: {
    fontFamily: fonts.body,
    fontSize: 18,
    color: colors.inkSoft,
  },
  captionsToggleMini: {
    minHeight: 44,
    justifyContent: "center",
    backgroundColor: colors.paper,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.blush,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  captionsToggleMiniText: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.inkSoft,
  },
  prompt: {
    backgroundColor: "#F7EDDA",
    borderRadius: 18,
    borderWidth: 3,
    borderColor: colors.gold,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: "center",
    flexDirection: "row",
    gap: 14,
    maxWidth: 520,
  },
  speakerButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.card,
    borderWidth: 3,
    borderColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  speakerIcon: {
    fontSize: 36,
  },
  promptGlyphContainer: {
    alignItems: "center",
  },
  promptGlyph: {
    fontFamily: fonts.display,
    fontSize: 32,
    color: colors.ink,
    textAlign: "center",
  },
  caption: {
    fontFamily: fonts.bodyReg,
    fontSize: 13,
    color: colors.inkSoft,
    marginTop: 2,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center" },
  tile: {
    backgroundColor: colors.paper,
    borderRadius: 14,
    borderWidth: 5,
    borderBottomWidth: 8,
    borderColor: "#d08442",
    alignItems: "center",
    justifyContent: "center",
  },
  glyph: {
    fontFamily: fonts.display,
    color: "#613c26",
    includeFontPadding: false,
  },
  wrong: { borderColor: colors.red, backgroundColor: "#ffdccd" },
  correct: {
    borderColor: colors.teal,
    backgroundColor: "#dbf5ce",
  },
  pressed: { transform: [{ scale: 0.94 }] },
  boardShort: {
    paddingHorizontal: 10,
  },
  startScreenShort: {
    gap: 12,
  },
  startTitleShort: {
    fontSize: 32,
  },
  startBlurbShort: {
    fontSize: 18,
  },
  playButtonShort: {
    paddingVertical: 10,
    paddingHorizontal: 28,
  },
  playButtonTextShort: {
    fontSize: 18,
  },
  captionsToggleShort: {
    paddingVertical: 8,
    paddingHorizontal: 18,
  },
  captionsToggleTextShort: {
    fontSize: 15,
  },
  promptShort: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    gap: 12,
  },
  promptGlyphShort: {
    fontSize: 24,
  },
  tileShort: {
    borderRadius: 14,
  },
});
