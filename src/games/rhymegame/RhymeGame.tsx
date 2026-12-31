import { PieceMark } from "../../components/PieceMark";
import { isMuted } from "../../sound";
import { useLearning } from "../../curriculum/learning";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import {
  RHYME_SPRITES as RHYME_ICONS,
  SPOTIT_ICONS,
} from "../../assets/images";
import { GameShell, ScoreChip } from "../../components/GameShell";
import { TimerRing, useElapsed } from "../../components/TimerRing";
import { WinOverlay } from "../../components/WinOverlay";
import { Difficulty, settingsFor } from "../../difficulty";
import { Lang, useLangEpoch } from "../../lang";
import { t } from "../../i18n";
import { manifest } from "../../manifest";
import { makeRng } from "../../rng";
import { colors, fonts, shadows } from "../../theme";
import { sayThen, saySequence, sfx, stopNarration } from "../../sound";
import { useWinLine } from "../winlines";
import {
  RhymeRound,
  availableEntries,
  canPlay,
  effectiveLang,
  makeRhymeRound,
  playableFamilies,
  rhymeLayout,
  settingsForRhyme,
} from "./logic";

interface Props {
  onHome: () => void;
  difficulty: Difficulty;
  lang: Lang;
}

// Rhyme Time. EN plays the English rhyme pool; JA/CMN/YUE build native
// final-sound families (see logic.ts + words.ts). A non-EN mode with a
// thin pool (<3 families) falls back to EN silently. Tolerates a half-
// populated RHYME_ICONS atlas (uses only families with ≥2 icons).
export function RhymeGame({ onHome, difficulty, lang }: Props) {
  const learning = useLearning();
  const iconsList = manifest.spotit.icons;
  // Memoise so React sees a stable identity across renders — otherwise
  // useEffect below would re-fire every render and re-narrate the prompt.
  const gameLang = useMemo(
    () => effectiveLang(lang, iconsList),
    [lang, iconsList],
  );
  const entries = useMemo(
    () => availableEntries(gameLang, iconsList),
    [gameLang, iconsList],
  );
  const families = useMemo(() => playableFamilies(entries), [entries]);
  const familyCount = Object.keys(families).length;
  const { rounds: roundsToWin, tiles: tileCount } = settingsForRhyme(
    difficulty,
    familyCount,
  );
  const playable = canPlay(entries);
  const showComingSoonBanner = gameLang !== lang;

  const rngRef = useRef(makeRng(Math.floor(Math.random() * 1e9)));
  const lockedRef = useRef(false);
  const wrongTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const historyRef = useRef<string[]>([]);
  const prevLangRef = useRef(gameLang);
  const prevDiffRef = useRef(difficulty);
  const [roundIdx, setRoundIdx] = useState(0);
  const [round, setRound] = useState<RhymeRound | null>(() => {
    if (!playable) return null;
    const r = makeRhymeRound(rngRef.current, entries, tileCount, gameLang, [], learning.due());
    historyRef.current = [r.target.rhymeKey];
    return r;
  });
  const [review,setReview] = useState<RhymeRound|null>(null);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [correctIdx, setCorrectIdx] = useState<number | null>(null);
  const [timerKey, setTimerKey] = useState(0);
  const showTimer = settingsFor(difficulty).timer;
  const won = playable && roundIdx >= roundsToWin;
  useWinLine(won, t(lang, "win.rhyme"));
  const { isValid } = useLangEpoch(gameLang);
  useEffect(() => {
    return () => {
      stopNarration();
      if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
    };
  }, []);
  useEffect(() => {
    if (prevLangRef.current === gameLang && prevDiffRef.current === difficulty) return;
    prevLangRef.current = gameLang;
    prevDiffRef.current = difficulty;
    if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
    setWrongIdx(null);
    setCorrectIdx(null);
    lockedRef.current = false;
    historyRef.current = [];
    if (playable) {
      const r = makeRhymeRound(
        rngRef.current,
        entries,
        tileCount,
        gameLang,
        historyRef.current,
      );
      historyRef.current.push(r.target.rhymeKey);
      setRound(r);
    } else {
      setRound(null);
    }
  }, [gameLang, difficulty]); // eslint-disable-line react-hooks/exhaustive-deps
  const elapsed = useElapsed(showTimer && !won && playable, timerKey);
  const { width, height } = useWindowDimensions();

  useEffect(() => {
    if (round && !won) saySequence(round.promptLines);
  }, [round, won]); // eslint-disable-line react-hooks/exhaustive-deps

  const onTile = (i: number) => {
    if (won || !round || lockedRef.current) return;
    if (round.tiles[i].isAnswer) {
      if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
      setWrongIdx(null);
      setCorrectIdx(i);
      lockedRef.current = true;
      learning.finish(round.target.rhymeKey);
      sfx.good();
      const nextIdx = roundIdx + 1;
      sayThen(round.confirmLines, () => {
        if (!isValid()) return;
        lockedRef.current = false;
        setCorrectIdx(null);
        setRoundIdx(nextIdx);
        if (nextIdx < roundsToWin) {
          const r = makeRhymeRound(
            rngRef.current,
            entries,
            tileCount,
            gameLang,
            historyRef.current,
            learning.due(),
          );
          historyRef.current.push(r.target.rhymeKey);
          setRound(r);
        }
      });
    } else {
      if (wrongIdx !== null) return;
      learning.miss();
      setReview(round);
      learning.hint();
      sfx.wrong();
      setWrongIdx(i);
      if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = setTimeout(() => {
        if (!isValid()) return;
        setWrongIdx((w) => (w === i ? null : w));
      }, 450);
      saySequence([round.tiles[i].word, ...round.promptLines]);
    }
  };

  const reset = () => {
    if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
    lockedRef.current = false;
    setTimerKey((k) => k + 1);
    rngRef.current = makeRng(Math.floor(Math.random() * 1e9));
    setRoundIdx(0);
    historyRef.current = [];
    if (playable) {
      const r = makeRhymeRound(
        rngRef.current,
        entries,
        tileCount,
        gameLang,
        historyRef.current,
      );
      historyRef.current.push(r.target.rhymeKey);
      setRound(r);
    } else {
      setRound(null);
    }
    setWrongIdx(null);
    setCorrectIdx(null);
  };

  const cols = tileCount;
  const gap = 14;
  const { tile, promptIcon, shortH } = rhymeLayout(width, height, cols);

  const iconFor = (icon: string, bucket: "spotit" | "rhyme") =>
    bucket === "rhyme" ? RHYME_ICONS[icon] : SPOTIT_ICONS[icon];

  return (
    <GameShell
      title={t(lang, "shell.rhyme.title")}
      subtitle={t(lang, "shell.rhyme.sub")}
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
              testID="rhyme-timer"
            />
          ) : null}
          <ScoreChip
            label={`🎵 ${Math.min(roundIdx, roundsToWin)}/${roundsToWin}`}
            testID="rhyme-score"
          />
        </View>
      }
    >
      <View style={[styles.board, shortH && styles.boardShort]}>
        {!playable ? (
          <View style={[styles.banner, shadows.soft]} testID="rhyme-empty">
            <Text style={styles.bannerText}>{t(lang, "rhyme.comingSoon")}</Text>
          </View>
        ) : (
          <>
            {showComingSoonBanner ? (
              <View
                style={[styles.banner, shadows.soft]}
                testID="rhyme-fewer-banner"
              >
                <Text style={styles.bannerText}>
                  {t(lang, "rhyme.comingSoon")}
                </Text>
              </View>
            ) : null}
            {round ? (
              <>
                <Pressable
                  disabled={won}
                  onPress={() => {
                    if (won || lockedRef.current) return;
                    if(isMuted()){ learning.hint();setReview(round);return; }
                    saySequence(round.promptLines);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={isMuted()?round.displayPrompt:t(lang, "spell.hearAgain")}
                  style={({ pressed }) => [
                    styles.prompt,
                    shadows.soft,
                    shortH && styles.promptShort,
                    pressed && styles.pressed,
                  ]}
                  testID={`rhyme-prompt-${round.target.icon}`}
                >
                  <Image
                    testID="rhyme-prompt-image"
                    source={iconFor(round.target.icon, round.target.bucket)}
                    style={{ width: promptIcon, height: promptIcon }}
                    resizeMode="contain"
                  />
                  <Text
                    style={[
                      styles.promptText,
                      shortH && styles.promptTextShort,
                    ]}
                  >
                    {round.displayPrompt}
                  </Text>
                  {round.caption ? (
                    <Text style={styles.caption}>{round.caption}</Text>
                  ) : null}
                  <Text style={styles.speakerHint}>
                    {isMuted()?"👀":t(lang, "spell.hearAgain")}
                  </Text>
                </Pressable>
                <View
                  style={[
                    styles.grid,
                    { width: cols * tile + (cols - 1) * gap, gap },
                  ]}
                >
                  {round.tiles.map((t, i) => (
                    <Pressable
                      key={`${roundIdx}-${i}-${t.icon}`}
                      onPress={() => onTile(i)}
                      testID={`rhyme-tile-${i}`}
                      accessibilityLabel={t.word || t.icon}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.tile,
                        shadows.soft,
                        { width: tile, height: tile },
                        wrongIdx === i && styles.wrong,
                        correctIdx === i && styles.correct,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Image
                        source={iconFor(t.icon, t.bucket)}
                        style={{ width: "80%", height: "80%" }}
                        resizeMode="contain"
                      />
                      {review===round && <View style={{position:"absolute",bottom:1,flexDirection:"row",backgroundColor:"#fff4d0",paddingHorizontal:6,borderRadius:8}}>
                        <Text testID="review-link" style={{fontSize:17,color:"#154638"}}>{t.isAnswer?"★":"○"}</Text>
                        <Text style={{fontFamily:fonts.body,color:colors.ink}}>{t.word}</Text>
                      </View>}
                      <PieceMark retry={wrongIdx === i} solved={correctIdx === i} />
                    </Pressable>
                  ))}
                </View>
              </>
            ) : null}
          </>
        )}
      </View>
      <WinOverlay
        visible={won}
        message={t(lang, "win.rhyme")}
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
  boardShort: { gap: 8 },
  prompt: {
    backgroundColor: "#F7EDDA",
    borderRadius: 20,
    borderWidth: 3,
    borderColor: colors.gold,
    paddingVertical: 12,
    paddingHorizontal: 22,
    alignItems: "center",
    maxWidth: 560,
    gap: 8,
  },
  promptShort: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    gap: 4,
  },
  promptText: {
    fontFamily: fonts.display,
    fontSize: 20,
    color: colors.ink,
    textAlign: "center",
  },
  promptTextShort: { fontSize: 17 },
  caption: {
    fontFamily: fonts.bodyReg,
    fontSize: 13,
    color: colors.inkSoft,
    marginTop: 2,
  },
  speakerHint: {
    fontFamily: fonts.bodyReg,
    fontSize: 12,
    color: colors.inkSoft,
  },
  banner: {
    backgroundColor: colors.blush,
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 18,
  },
  bannerText: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.ink,
    textAlign: "center",
  },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center" },
  tile: {
    backgroundColor: colors.card,
    borderRadius: 22,
    borderWidth: 3,
    borderColor: colors.blush,
    alignItems: "center",
    justifyContent: "center",
  },
  wrong: { borderColor: colors.red, backgroundColor: "rgba(232,86,79,0.15)" },
  correct: {
    borderColor: colors.green,
    backgroundColor: "rgba(95,191,110,0.15)",
  },
  pressed: { transform: [{ scale: 0.94 }] },
});
