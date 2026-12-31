import {Mark} from "../../components/Storybook";
import { useLearning } from "../../curriculum/learning";
import React, { useMemo, useRef, useState, useEffect } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { GameShell, ScoreChip } from "../../components/GameShell";
import { WinOverlay } from "../../components/WinOverlay";
import { Difficulty, settingsFor } from "../../difficulty";
import { Lang } from "../../lang";
import { t } from "../../i18n";
import { ModePicker } from "../../multiplayer";
import { makeRng } from "../../rng";
import { colors } from "../../theme";
import { sfx, stopNarration, useSay } from "../../sound";
import { TimerRing, fmtTime, useElapsed } from "../../components/TimerRing";
import { DealIn, Slot, SpotCard, layoutSlots } from "./cards";
import {
  buildDeck,
  dealRound,
  computeSoloCardSize,
  orderForDifficulty,
  shouldShowSoloHintOnWrong,
  soloHintDelayMs,
} from "./logic";
import { SpotItDuel } from "./SpotItDuel";
import { useWinLine } from "../winlines";

interface Props {
  onHome: () => void;
  difficulty: Difficulty;
  seed?: number;
  twoPlayerEnabled?: boolean;
  lang?: Lang;
}

// Thin shell: mode state + ModePicker only. All gameplay hooks live inside
// SpotItSolo / SpotItDuel so hook order here never varies.
export function SpotItGame({
  onHome,
  difficulty,
  seed,
  twoPlayerEnabled,
  lang = "en",
}: Props) {
  const [mode, setMode] = useState<"solo" | "2p" | null>(
    twoPlayerEnabled ? null : "solo",
  );
  return (
    <>
      {mode === "2p" ? (
        <SpotItDuel
          key={difficulty}
          onHome={onHome}
          difficulty={difficulty}
          seed={seed}
          lang={lang}
        />
      ) : (
        <SpotItSolo
          key={difficulty}
          onHome={onHome}
          difficulty={difficulty}
          seed={seed}
          locked={mode === null}
          lang={lang}
        />
      )}
      {mode === null ? <ModePicker onPick={setMode} lang={lang} /> : null}
    </>
  );
}

function SpotItSolo({
  onHome,
  difficulty,
  seed,
  locked,
  lang,
}: {
  onHome: () => void;
  difficulty: Difficulty;
  seed?: number;
  locked: boolean;
  lang: Lang;
}) {
  const learning = useLearning();
  const order = orderForDifficulty(difficulty);
  const cardCount = order + 1;
  const deck = useMemo(() => buildDeck(order), [order]);
  const roundsToWin = settingsFor(difficulty).spotitRounds;
  const rngRef = useRef(makeRng(seed ?? Math.floor(Math.random() * 1e9)));
  const playedPairsRef = useRef<Set<string>>(new Set());
  const roundClosedRef = useRef(false);
  const [round, setRound] = useState(() => dealRound(rngRef.current, deck, playedPairsRef.current));
  const [slots, setSlots] = useState<{ top: Slot[]; bottom: Slot[] }>(() => ({
    top: layoutSlots(rngRef.current, cardCount),
    bottom: layoutSlots(rngRef.current, cardCount),
  }));
  const [score, setScore] = useState(0);
  const [matchEnd, setMatchEnd] = useState(false);
  const [wrongFlash, setWrongFlash] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [activity, setActivity] = useState(0);
  const wrongCountRef = useRef(0);
  const wrongTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const winTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [roundKey, setRoundKey] = useState(0); // retriggers the deal-in animation
  const [timerKey, setTimerKey] = useState(0);
  const won = score >= roundsToWin;
  useSay(locked ? null : t(lang, "shell.spotit.sub"));
  useWinLine(won, t(lang, "win.spotit"));
  useEffect(
    () => () => {
      stopNarration();
      if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
      if (winTimerRef.current) clearTimeout(winTimerRef.current);
    },
    [],
  );
  useEffect(() => {
    roundClosedRef.current = false;
  }, [round]);
  useEffect(() => {
    setShowHint(false);
    wrongCountRef.current = 0;
  }, [roundKey, locked, won, difficulty]);
  useEffect(() => {
    if (locked || won || showHint) return;
    const delay = soloHintDelayMs(difficulty);
    if (!Number.isFinite(delay)) return;
    const t = setTimeout(() => {
      learning.hint();
      setShowHint(true);
    }, delay);
    return () => clearTimeout(t);
  }, [roundKey, locked, won, difficulty, activity, showHint]);
  const showTimer = settingsFor(difficulty).timer;
  const elapsed = useElapsed(showTimer && !won && !locked, timerKey);
  const mmss = fmtTime(elapsed);

  const nextRound = () => {
    setRound(dealRound(rngRef.current, deck, playedPairsRef.current));
    setSlots({
      top: layoutSlots(rngRef.current, cardCount),
      bottom: layoutSlots(rngRef.current, cardCount),
    });
    setRoundKey((k) => k + 1);
  };

  const onTap = (symbol: number) => {
    if (won || locked || roundClosedRef.current || wrongFlash === symbol) return;
    if (symbol === round.answer) {
      roundClosedRef.current = true;
      if (wrongTimerRef.current) {
        clearTimeout(wrongTimerRef.current);
        wrongTimerRef.current = null;
      }
      setShowHint(false);
      wrongCountRef.current = 0;
      const next = score + 1;
      setScore(next);
      setWrongFlash(null);
      if (next < roundsToWin) {
        nextRound();
      } else {
        if (winTimerRef.current) clearTimeout(winTimerRef.current);
        winTimerRef.current = setTimeout(() => {
          setMatchEnd(true);
          winTimerRef.current = null;
        }, 900);
      }
      learning.finish();
      sfx.good();
    } else {
      setActivity(n => n + 1);
      learning.miss();
      sfx.wrong();
      setWrongFlash(symbol);
      if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = setTimeout(() => {
        setWrongFlash((w) => (w === symbol ? null : w));
        wrongTimerRef.current = null;
      }, 450);
      wrongCountRef.current += 1;
      if (shouldShowSoloHintOnWrong(wrongCountRef.current)) {
        learning.hint();
        setShowHint(true);
      }
    }
  };

  const reset = () => {
    if (wrongTimerRef.current) {
      clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = null;
    }
    if (winTimerRef.current) {
      clearTimeout(winTimerRef.current);
      winTimerRef.current = null;
    }
    rngRef.current = makeRng(Math.floor(Math.random() * 1e9));
    playedPairsRef.current.clear();
    roundClosedRef.current = false;
    setScore(0);
    setMatchEnd(false);
    setWrongFlash(null);
    setShowHint(false);
    wrongCountRef.current = 0;
    setTimerKey((k) => k + 1);
    nextRound();
  };

  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  // Two cards side by side in landscape, stacked in portrait — sized to fit.
  const cardSize = computeSoloCardSize(width, height);

  const topCard = (
    <SpotCard
      card={round.top}
      slots={slots.top}
      size={cardSize}
      onTap={onTap}
      wrongFlash={wrongFlash}
      tint={colors.teal}
      testIDPrefix="top"
      hintSymbol={showHint ? round.answer : null}
      lang={lang}
    />
  );

  return (
    <GameShell
      title={t(lang, "shell.spotit.title")}
      subtitle={t(lang, "shell.spotit.sub")}
      onBack={onHome}
      lang={lang}
      right={
        <ScoreChip label={`⭐ ${score}/${roundsToWin}`} testID="spotit-score" />
      }
    >
      <View style={[styles.board, isLandscape && styles.boardRow]}>
        {showTimer ? (
          <TimerRing
            elapsed={elapsed}
            size={cardSize + 24}
            stroke={9}
            testID="spotit-timer"
          >
            <DealIn key={`t${roundKey}`} from={-1}>
              {topCard}
            </DealIn>
          </TimerRing>
        ) : (
          <DealIn key={`t${roundKey}`} from={-1}>
            {topCard}
          </DealIn>
        )}
        <View style={{backgroundColor:colors.paper,padding:6,borderRadius:22}}><Mark name="eye" size={20}/></View>
        <DealIn key={`b${roundKey}`} from={1}>
          <SpotCard
            card={round.bottom}
            slots={slots.bottom}
            size={cardSize}
            onTap={onTap}
            wrongFlash={wrongFlash}
            tint={colors.red}
            testIDPrefix="bottom"
            hintSymbol={showHint ? round.answer : null}
            lang={lang}
          />
        </DealIn>
      </View>
      <WinOverlay
        visible={matchEnd}
        message={
          showTimer
            ? t(lang, "win.spotitTimed", { time: mmss })
            : t(lang, "win.spotit")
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
    gap: 4,
    paddingBottom: 8,
  },
  boardRow: { flexDirection: "row", gap: 10 },
  vs: { fontSize: 22 },
});
