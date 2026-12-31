import { PieceMark } from "../../components/PieceMark";
import { useLearning } from "../../curriculum/learning";
import React, { useRef, useState, useEffect } from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SPOTIT_ICONS, SPOTIT_SHADOWS } from "../../assets/images";
import { GameShell, ScoreChip } from "../../components/GameShell";
import { TimerRing, useElapsed } from "../../components/TimerRing";
import { SparkleBurst } from "../../components/Sparkles";
import { WinOverlay } from "../../components/WinOverlay";
import { Difficulty, settingsFor, shadowDifficulty } from "../../difficulty";
import { Lang } from "../../lang";
import { t } from "../../i18n";
import { manifest } from "../../manifest";
import { makeRng } from "../../rng";
import { colors, fonts, shadows } from "../../theme";
import { sfx, say, saySequence, stopNarration, useSay } from "../../sound";
import {
  makeShadowRound,
  shadowOptionLabel,
  shadowPrompt,
} from "./logic";

interface Props {
  onHome: () => void;
  difficulty: Difficulty;
  lang?: Lang;
}

export function ShadowGame({ onHome, difficulty, lang = "en" }: Props) {
  const learning = useLearning();
  const roundsToWin = settingsFor(difficulty).spotitRounds;
  const diff = shadowDifficulty(difficulty);
  const rngRef = useRef(makeRng(Math.floor(Math.random() * 1e9)));
  // Warm-up: the session's first round is never rotated/mirrored — a
  // pre-reader gets one easy win before mental rotation kicks in.
  const warmup = { ...diff, transform: false };
  const [round, setRound] = useState(() =>
    makeShadowRound(rngRef.current, manifest.spotit.icons, warmup),
  );
  const [score, setScore] = useState(0);
  const [trace, setTrace] = useState<typeof round | null>(null);
  const [wrong, setWrong] = useState<string | null>(null);
  const roundTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrongTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [celebrate, setCelebrate] = useState(0);
  const [timerKey, setTimerKey] = useState(0);
  const showTimer = settingsFor(difficulty).timer;
  const [prevDifficulty, setPrevDifficulty] = useState(difficulty);
  const isChanging = difficulty !== prevDifficulty;
  const won = score >= roundsToWin && !isChanging;
  useSay(shadowPrompt(lang));
  useEffect(() => stopNarration, []);
  useEffect(() => {
    return () => {
      if (roundTimeoutRef.current) clearTimeout(roundTimeoutRef.current);
      if (wrongTimeoutRef.current) clearTimeout(wrongTimeoutRef.current);
    };
  }, []);
  useEffect(() => {
    if (won) {
      saySequence([
        shadowOptionLabel(round.answer, lang),
        t(lang, "win.shadow"),
      ]);
    }
  }, [won, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const elapsed = useElapsed(showTimer && !won, timerKey);
  const roundClosedRef = useRef(false);

  useEffect(() => {
    roundClosedRef.current = false;
  }, [round]);

  const onPick = (icon: string) => {
    if (won || roundClosedRef.current) return;
    if (icon === round.answer) {
      roundClosedRef.current = true;
      learning.finish();
      sfx.good();
      setCelebrate((c) => c + 1);
      const next = score + 1;
      setScore(next);
      setWrong(null);
      if (next < roundsToWin) {
        say(shadowOptionLabel(round.answer, lang));
        if (roundTimeoutRef.current) clearTimeout(roundTimeoutRef.current);
        roundTimeoutRef.current = setTimeout(() => {
          setRound(
            makeShadowRound(
              rngRef.current,
              manifest.spotit.icons,
              diff,
              round.answer,
            ),
          );
        }, 1000);
      }
    } else {
      learning.miss();
      sfx.wrong();
      setTrace(round);
      learning.hint();
      setWrong(icon);
      if (wrongTimeoutRef.current) clearTimeout(wrongTimeoutRef.current);
      wrongTimeoutRef.current = setTimeout(() => setWrong((w) => (w === icon ? null : w)), 450);
    }
  };

  const reset = () => {
    if (roundTimeoutRef.current) clearTimeout(roundTimeoutRef.current);
    if (wrongTimeoutRef.current) clearTimeout(wrongTimeoutRef.current);
    setTimerKey((k) => k + 1);
    roundClosedRef.current = false;
    rngRef.current = makeRng(Math.floor(Math.random() * 1e9));
    setScore(0);
    setWrong(null);
    setRound(makeShadowRound(rngRef.current, manifest.spotit.icons, warmup));
  };

  useEffect(() => {
    if (isChanging) {
      setPrevDifficulty(difficulty);
      reset();
    }
  }, [difficulty, isChanging]); // eslint-disable-line react-hooks/exhaustive-deps

  const { width, height } = useWindowDimensions();
  const short = height < 480;
  const shadowSize = short
    ? Math.min(height * .4,width*.22)
    : Math.max(64,Math.min(width-100,height-340,265));
  const optionSize = Math.min(
    (Math.min(short?width-shadowSize-68:width, 640) - 32 - (diff.choices - 1) * 14) / diff.choices,
    108,
  );

  return (
    <GameShell
      title={t(lang, "shell.shadow.title")}
      subtitle={
        round.rotation !== 0 || round.mirrored
          ? t(lang, "shell.shadow.subTricky")
          : t(lang, "shell.shadow.sub")
      }
      onBack={onHome}
      lang={lang}
      right={
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {showTimer ? (
            <TimerRing
              elapsed={elapsed}
              size={44}
              stroke={5}
              showLabel
              testID="shadow-timer"
            />
          ) : null}
          <ScoreChip
            label={`🌙 ${score}/${roundsToWin}`}
            testID="shadow-score"
          />
        </View>
      }
    >
      <View style={[styles.board,short&&{flexDirection:"row"}]}>
        <View
          style={[
            styles.shadowCard,
            shadows.sticker,
            { width: shadowSize + 48, height: shadowSize + 48, borderRadius:shadowSize+48 },
          ]}
          testID={`shadow-answer-${round.answer}`}
        >
          <Image
            source={SPOTIT_SHADOWS[round.answer] ?? SPOTIT_ICONS[round.answer]}
            style={{
              width: shadowSize,
              height: shadowSize,
              transform: [
                { rotate: `${trace===round ? 0 : round.rotation}deg` },
                { scaleX: trace!==round && round.mirrored ? -1 : 1 },
              ],
            }}
            resizeMode="contain"
          />
          <SparkleBurst trigger={celebrate} count={7} />
        </View>
        <View style={[{alignItems:"center",gap:10},short&&{flex:1}]}>
        <View style={styles.options}>
          {round.options.map((icon) => (
            <Pressable
              key={icon}
              onPress={() => onPick(icon)}
              testID={`shadow-option-${icon}`}
              accessibilityLabel={shadowOptionLabel(icon, lang)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.option,
                shadows.soft,
                { width: optionSize, height: optionSize },
                wrong === icon && styles.wrong,
                pressed && styles.pressed,
              ]}
            >
              <Image
                source={trace===round ? SPOTIT_SHADOWS[icon] ?? SPOTIT_ICONS[icon] : SPOTIT_ICONS[icon]}
                style={{ width: "82%", height: "82%" }}
                resizeMode="contain"
              />
              <PieceMark retry={wrong === icon} solved={isChanging && round.answer === icon} />
            </Pressable>
          ))}
        </View>
        <Text style={styles.hint}>
          {round.rotation !== 0 || round.mirrored
            ? t(lang, "shadow.hintTricky")
            : t(lang, "shadow.hint")}
        </Text>
        </View>
      </View>
      <WinOverlay
        visible={won}
        message={t(lang, "win.shadow")}
        onNext={reset}
        nextLabel={t(lang, "overlay.nextRound")}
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
    gap: 20,
    paddingHorizontal: 16,
  },
  shadowCard: {
    backgroundColor: "#fff6cd",
    borderWidth: 7,
    borderColor: "#fffded",
    shadowColor:"#fbc669",
    alignItems: "center",
    justifyContent: "center",
  },
  options: {
    flexDirection: "row",
    gap: 14,
    flexWrap: "wrap",
    justifyContent: "center",
  },
  option: {
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: "#a59acd",
    borderBottomWidth:6,
    alignItems: "center",
    justifyContent: "center",
  },
  wrong: { borderColor: colors.red, backgroundColor: "rgba(232,86,79,0.15)" },
  pressed: { transform: [{ scale: 0.94 }] },
  hint: {
    backgroundColor:"#fffcf2",borderRadius:14,paddingVertical:5,paddingHorizontal:12,
    fontFamily: fonts.body,
    color: colors.inkSoft,
    fontSize: 14,
    textAlign: "center",
  },
});
