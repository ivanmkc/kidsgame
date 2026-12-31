import { PieceMark } from "../../components/PieceMark";
import { useLearning } from "../../curriculum/learning";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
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
import { Confetti } from "../../components/Confetti";
import { GameShell, ScoreChip } from "../../components/GameShell";
import { SparkleBurst } from "../../components/Sparkles";
import { WinOverlay } from "../../components/WinOverlay";
import { Difficulty } from "../../difficulty";
import { Lang, useLangEpoch } from "../../lang";
import { t } from "../../i18n";
import { makeRng } from "../../rng";
import { isMuted, say, sayThen, saySequence, sfx } from "../../sound";
import { colors, darken, fonts, shadows } from "../../theme";
import { useWinLine } from "../winlines";
import {
  SpellRound,
  SpellTile,
  charLine,
  decoyAlphabetFor,
  decoysFor,
  linesForWord,
  makeRound,
  pickGameWords,
  wordPool,
} from "./logic";

interface Props {
  onHome: () => void;
  difficulty: Difficulty;
  lang: Lang; // en → English letters; ja → kana; cmn/yue → hanzi
}

// Some words come from the rhyme pack — cover both maps in one lookup.
function iconFor(icon: string): number | undefined {
  return SPOTIT_ICONS[icon] ?? RHYME_ICONS[icon];
}

export function SpellGame({ onHome, difficulty, lang }: Props) {
  const learning = useLearning();
  const { isValid } = useLangEpoch(lang);
  // All hooks unconditionally at the top — no early returns.
  const rngRef = useRef(makeRng(Math.floor(Math.random() * 1e9)));
  const pool = useMemo(() => wordPool(lang, SPOTIT_ICONS, RHYME_ICONS), [lang]);
  const alphabet = useMemo(() => decoyAlphabetFor(lang, pool), [lang, pool]);
  const decoys = decoysFor(difficulty);

  const [gameKey, setGameKey] = useState(0); // bump on Play Again
  const gameWordsRef = useRef(pickGameWords(rngRef.current, pool, difficulty));
  const [showLetter, setShowLetter] = useState(false);
  const [wordIdx, setWordIdx] = useState(0);
  const [round, setRound] = useState<SpellRound>(() =>
    makeRound(rngRef.current, gameWordsRef.current[0], decoys, alphabet),
  );
  const [placedIds, setPlacedIds] = useState<number[]>([]); // tile ids in slot order
  const placedIdsRef = useRef<number[]>([]);
  const [wrongId, setWrongId] = useState<number | null>(null);
  const wrongIdRef = useRef<number | null>(null);
  const wrongTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [celebrate, setCelebrate] = useState(0);

  // Lang switch: rebuild the word list and current round from the new pool.
  const langMounted = useRef(false);
  useEffect(() => {
    if (!langMounted.current) {
      langMounted.current = true;
      return;
    }

    // Evaluate won state early for the early return
    const wordCount = gameWordsRef.current.length;
    const isWon = wordCount > 0 && wordIdx >= wordCount;
    if (isWon) return;

    if (wrongTimer.current) clearTimeout(wrongTimer.current);
    wrongTimer.current = null;
    wrongIdRef.current = null;
    setWrongId(null);
    setCelebrate(0);
    gameWordsRef.current = pickGameWords(rngRef.current, pool, difficulty);
    setShowLetter(false);
    setWordIdx(0);
    placedIdsRef.current = [];
    setPlacedIds([]);
    setRound(
      makeRound(rngRef.current, gameWordsRef.current[0], decoys, alphabet),
    );
    setGameKey((k) => k + 1);
  }, [lang, difficulty]); // eslint-disable-line react-hooks/exhaustive-deps

  const wordCount = gameWordsRef.current.length;
  const won = wordCount > 0 && wordIdx >= wordCount;
  useWinLine(won, t(lang, "win.spell", { n: wordCount }));

  // Model once. Later rounds offer the spelling on request.
  useEffect(() => {
    if (won) return;
    const { ask, spell } = linesForWord(round.word);
    saySequence(wordIdx === 0 ? [ask, spell] : [ask]);
  }, [round, won]);

  useEffect(
    () => () => {
      if (wrongTimer.current) clearTimeout(wrongTimer.current);
    },
    [],
  );

  const onTile = (tile: SpellTile) => {
    if (!isValid()) return;
    const placed = placedIdsRef.current;
    if (won || placed.includes(tile.id)) return;
    if (placed.length >= round.chars.length) return; // guarded during the 1s advance delay
    if (wrongIdRef.current === tile.id) return; // ignore hammering on the active wrong tile

    const expected = round.chars[placed.length];
    if (tile.char === expected) {
      if (wrongTimer.current) {
        clearTimeout(wrongTimer.current);
        wrongTimer.current = null;
      }
      wrongIdRef.current = null;
      setWrongId(null);

      setShowLetter(false);
      sfx.good();
      const nextPlaced = [...placed, tile.id];
      placedIdsRef.current = nextPlaced;
      setPlacedIds(nextPlaced);
      if (nextPlaced.length === round.chars.length) {
        if (wordIdx > 0) learning.finish(round.word.icon);
        setCelebrate((c) => c + 1);
        const { done } = linesForWord(round.word);
        sayThen([charLine(expected, round.word.lang), done], () => {
          if (!isValid()) return;
          const nextI = wordIdx + 1;
          if (nextI < wordCount) {
            const review = learning.due();
            const target = pool.find(word => word.icon === review);
            if (target) gameWordsRef.current[nextI] = target;
            setRound(
              makeRound(
                rngRef.current,
                gameWordsRef.current[nextI],
                decoys,
                alphabet,
              ),
            );
            placedIdsRef.current = [];
            setPlacedIds([]);
          }
          setWordIdx(nextI);
        });
      } else {
        say(charLine(expected, round.word.lang));
      }
    } else {
      if (wordIdx > 0) learning.miss();
      setShowLetter(true);
      sfx.wrong();
      wrongIdRef.current = tile.id;
      setWrongId(tile.id);
      if (wrongTimer.current) clearTimeout(wrongTimer.current);
      wrongTimer.current = setTimeout(() => {
        if (!isValid()) return;
        if (wrongIdRef.current === tile.id) {
          wrongIdRef.current = null;
        }
        setWrongId((w) => (w === tile.id ? null : w));
        wrongTimer.current = null;
      }, 500);
      // Re-speak the whole word slowly so the kid can try again with the cue.
      say(linesForWord(round.word).spell);
    }
  };

  const reset = () => {
    if (wrongTimer.current) clearTimeout(wrongTimer.current);
    wrongTimer.current = null;
    wrongIdRef.current = null;
    setWrongId(null);
    rngRef.current = makeRng(Math.floor(Math.random() * 1e9));
    gameWordsRef.current = pickGameWords(rngRef.current, pool, difficulty);
    setShowLetter(false);
    setWordIdx(0);
    placedIdsRef.current = [];
    setPlacedIds([]);
    setRound(
      makeRound(rngRef.current, gameWordsRef.current[0], decoys, alphabet),
    );
    setGameKey((k) => k + 1);
  };

  const { width, height } = useWindowDimensions();
  const slotCount = round.chars.length;
  const tileCount = round.tiles.length;
  const slot = Math.max(
    24,
    Math.min(
      (Math.min(width - 32, 560) - (slotCount - 1) * 10) / slotCount,
      68,
      height * 0.15,
    ),
  );
  // Keep a balanced second row instead of shrinking a long word into keycaps.
  const rackWidth = Math.min(width - 40, 620);
  const rows = Math.ceil(tileCount / Math.max(1, Math.floor((rackWidth + 10) / 58)));
  const columns = Math.ceil(tileCount / rows);
  const tileSize = Math.max(44, Math.floor(Math.min(
    (rackWidth + 10) / columns - 10, 74, height * (rows > 1 ? 0.095 : 0.16)
  )));
  const shortH = height < 480;
  const bigIcon = Math.max(
    56,
    Math.min(
      width * 0.4,
      height - 84 - slot * 1.15 - rows * (tileSize * 1.15 + 10) - (shortH ? 130 : 190),
      220,
    ),
  );

  const placedChars = placedIds.map(
    (id) => round.tiles.find((t) => t.id === id)?.char ?? "",
  );

  return (
    <GameShell
      title={t(lang, "shell.spell.title")}
      subtitle={t(lang, "shell.spell.sub")}
      onBack={onHome}
      lang={lang}
      right={
        <ScoreChip
          label={`🔤 ${Math.min(wordIdx, wordCount)}/${wordCount}`}
          testID="spell-score"
        />
      }
    >
      <View style={[styles.board, shortH && { gap: 10 }]} key={gameKey}>
        <Pressable
          disabled={won || placedIds.length === round.chars.length}
          onPress={() => {
            sfx.tap();
            if (wordIdx > 0) learning.hint();
            if (isMuted()) setShowLetter(true);
            saySequence([
              linesForWord(round.word).ask,
              linesForWord(round.word).spell,
            ]);
          }}
          accessibilityLabel={isMuted()?round.word.text:t(lang, "spell.hearAgain")}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.iconCard,
            shadows.soft,
            pressed && styles.pressed,
          ]}
          testID={`spell-word-${round.word.icon}`}
        >
          {iconFor(round.word.icon) ? (
            <Image
              source={iconFor(round.word.icon)}
              style={{ width: bigIcon, height: bigIcon }}
              resizeMode="contain"
            />
          ) : (
            <Text style={styles.iconFallback}>{round.word.text}</Text>
          )}
          {round.word.roman ? (
            <Text style={styles.romanCaption}>{round.word.roman}</Text>
          ) : null}
          {shortH ? null : (
            <Text style={styles.speakerHint}>{isMuted()?round.word.text:t(lang, "spell.hearAgain")}</Text>
          )}
        </Pressable>

        <View style={[styles.slotRow, { gap: 10 }]}>
          {round.chars.map((_, i) => {
            const filledChar = placedChars[i];
            const done = !!filledChar;
            const active = !won && i === placedChars.length;
            const guided = wordIdx === 0 || (active && showLetter) ||
              (difficulty === "easy" && i < round.chars.length - 1) ||
              (difficulty === "medium" && i === 0);
            return (
              <View
                key={i}
                testID={`spell-slot-${i}`}
                style={[
                  styles.slot,
                  shadows.soft,
                  { width: slot, height: slot * 1.15 },
                  active && styles.slotActive,
                  done && styles.slotDone,
                ]}
              >
                {done ? (
                  <Text style={ [styles.slotText, {fontSize: Math.min(30,slot * .72)}]}>{filledChar}</Text>
                ) : (
                  <Text style={styles.slotGhost}>{guided ? round.chars[i] : ""}</Text>
                )}
                {done ? (
                  <SparkleBurst
                    trigger={`${gameKey}-${wordIdx}-${i}`}
                    count={4}
                    size={11}
                  />
                ) : null}
              </View>
            );
          })}
        </View>

        <View style={[styles.tileRow, { gap: 10, width: columns * (tileSize + 10) - 10 }]}>
          {round.tiles.map((tile) => {
            const consumed = placedIds.includes(tile.id);
            return (
              <LetterTile
                key={`${gameKey}-${wordIdx}-${tile.id}`}
                tile={tile}
                size={tileSize}
                consumed={consumed}
                wobble={wrongId === tile.id}
                onPress={() => onTile(tile)}
              />
            );
          })}
        </View>
      </View>
      {celebrate ? <Confetti key={celebrate} count={22} /> : null}
      <WinOverlay
        visible={won}
        message={t(lang, "win.spell", { n: wordCount })}
        onNext={reset}
        nextLabel={t(lang, "overlay.playAgain")}
        onHome={onHome}
        lang={lang}
      />
    </GameShell>
  );
}

function LetterTile({
  tile,
  size,
  consumed,
  wobble,
  onPress,
}: {
  tile: SpellTile;
  size: number;
  consumed: boolean;
  wobble: boolean;
  onPress: () => void;
}) {
  const shake = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const fontSize = Math.min(32, Math.round(size * 0.55));
  const borderRadius = Math.min(16, Math.round(size * 0.22));
  useEffect(() => {
    if (!wobble) return;
    shake.setValue(0);
    Animated.sequence([
      Animated.timing(shake, {
        toValue: 1,
        duration: 60,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
      Animated.timing(shake, {
        toValue: -1,
        duration: 80,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
      Animated.timing(shake, {
        toValue: 1,
        duration: 80,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
      Animated.timing(shake, {
        toValue: 0,
        duration: 60,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ]).start();
  }, [wobble, shake]);
  useEffect(() => {
    Animated.spring(fade, {
      toValue: consumed ? 0 : 1,
      friction: 6,
      useNativeDriver: true,
    }).start();
  }, [consumed, fade]);
  const rotate = shake.interpolate({
    inputRange: [-1, 1],
    outputRange: ["-9deg", "9deg"],
  });
  return (
    <Animated.View
      style={{
        opacity: fade,
        transform: [
          {
            scale: fade.interpolate({
              inputRange: [0, 1],
              outputRange: [0.3, 1],
            }),
          },
          { rotate },
        ],
      }}
      pointerEvents={consumed ? "none" : "auto"}
    >
      <Pressable
        onPress={onPress}
        testID={`spell-tile-${tile.id}`}
        accessibilityLabel={tile.char}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.tile,
          shadows.soft,
          { width: size, height: size * 1.15, borderRadius },
          pressed && styles.pressed,
        ]}
      >
        <Text style={[styles.tileText, { fontSize }]}>{tile.char}</Text>
        <PieceMark retry={wobble} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  board: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
    paddingHorizontal: 16,
    minHeight: 0,
    overflow: "hidden",
  },
  iconCard: {
    backgroundColor: colors.card,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: colors.blush,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    gap: 4,
  },
  iconFallback: { fontFamily: fonts.display, fontSize: 40, color: colors.ink },
  romanCaption: {
    fontFamily: fonts.bodyReg,
    fontSize: 13,
    color: colors.inkSoft,
    letterSpacing: 0.5,
  },
  speakerHint: {
    fontFamily: fonts.bodyReg,
    fontSize: 12,
    color: colors.inkSoft,
  },
  slotRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center" },
  slot: {
    backgroundColor: colors.paper,
    borderRadius: 14,
    borderWidth: 3,
    borderStyle: "dashed",
    borderColor: colors.purple,
    alignItems: "center",
    justifyContent: "center",
  },
  slotActive: {
    borderStyle: "solid",
    borderColor: colors.gold,
    backgroundColor: "#FFF9EC",
    ...shadows.glowGold,
  },
  slotDone: {
    borderStyle: "solid",
    borderColor: colors.green,
    backgroundColor: "rgba(95,191,110,0.14)",
  },
  slotText: { fontFamily: fonts.display, fontSize: 30, color: colors.ink },
  slotGhost: {
    fontFamily: fonts.display,
    fontSize: 30,
    color: "#725695",
  },
  tileRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center" },
  tile: {
    backgroundColor: colors.gold,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: darken(colors.gold, 0.2),
    alignItems: "center",
    justifyContent: "center",
  },
  tileText: { fontFamily: fonts.display, fontSize: 32, color: colors.ink },
  pressed: { opacity: 0.75, transform: [{ scale: 0.94 }] },
});
