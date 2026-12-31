import { useLearning } from "../../curriculum/learning";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useWindowDimensions, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { SHAPE_ICONS, SPOTIT_ICONS, RHYME_SPRITES } from "../../assets/images";
import { GameShell, ScoreChip } from "../../components/GameShell";
import { FlipCard, MemoryBoard } from "../../components/MemoryBoard";
import { WinOverlay } from "../../components/WinOverlay";
import { useMemoryLogic } from "../../components/useMemoryLogic";
import { t, UIKey } from "../../i18n";
import { Lang, useLangEpoch } from "../../lang";
import { makeRng } from "../../rng";
import { isMuted, say, sfx, useSay } from "../../sound";
import { colors, fonts } from "../../theme";
import { Difficulty } from "../../difficulty";
import {
  ConceptMatchCard,
  ConceptMatchDeck,
  DECK_TO_CARD_KEY,
  buildBoard,
  hasCaptionableCards,
  isMatch,
  practicePairs,
  updateBoardLang,
} from "./logic";

export interface ConceptMatchGameProps {
  deck?: ConceptMatchDeck;
  onHome?: () => void;
  lang?: Lang;
  pairs?: number;
  difficulty?: Difficulty;
}

export function ConceptMatchGame({
  deck = "letters",
  onHome,
  lang = "en",
  pairs,
  difficulty = "medium",
}: ConceptMatchGameProps) {
  const learning = useLearning();
  const cardKey = (deck && DECK_TO_CARD_KEY[deck]) ?? "memory";
  // Pin the board while evidence updates. A successful flip must never
  // rebuild the board under the child's fingers.
  const activePairs = React.useMemo(() => pairs ?? practicePairs(difficulty, deck,
    learning.automatic ? learning.report(cardKey)?.evidence ?? [] : undefined
  ), [pairs, difficulty, deck, learning.automatic]);
  const groupSimilar = difficulty !== "easy";

  useLangEpoch(lang);

  const [symbols, setSymbols] = useState(false);
  const {width}=useWindowDimensions();
  const compact=width<460;
  const [captions, setCaptions] = useState(isMuted);
  const [roundKey, setRoundKey] = useState(0);
  const [board, setBoard] = useState<ConceptMatchCard[]>(() =>
    buildBoard(
      makeRng(Math.floor(Math.random() * 1e9)),
      deck,
      lang,
      activePairs,
      undefined,
      groupSimilar,
    ),
  );

  const { faceUp, matched, moves, lockRef, onFlip, reset, won, matchedPairs } =
    useMemoryLogic({
      board,
      isMatch,
      onRecall: correct => {
        if (symbols || ((captions || isMuted()) && hasCaptionableCards(board))) learning.hint();
        learning.finish("", correct);
      },
      onMatch: () => {
        sfx.good();
      },
    });

  useSay(won ? null : t(lang, `card.${cardKey}.blurb` as UIKey));

  const prevDeck = useRef(deck);
  const prevPairs = useRef(activePairs);
  const prevLang = useRef(lang);
  const prevDifficulty = useRef(difficulty);

  useEffect(() => {
    const deckChanged = prevDeck.current !== deck;
    const pairsChanged = prevPairs.current !== activePairs;
    const langChanged = prevLang.current !== lang;
    const difficultyChanged = prevDifficulty.current !== difficulty;

    prevDeck.current = deck;
    prevPairs.current = activePairs;
    prevLang.current = lang;
    prevDifficulty.current = difficulty;

    if (deckChanged || pairsChanged || difficultyChanged) {
      setBoard(
        buildBoard(
          makeRng(Math.floor(Math.random() * 1e9)),
          deck,
          lang,
          activePairs,
          undefined,
          groupSimilar,
        ),
      );
      reset();
      return;
    }

    if (langChanged) {
      const newBoard = updateBoardLang(board, deck, lang);
      if (newBoard) {
        setBoard(newBoard);
      } else {
        setBoard(
          buildBoard(
            makeRng(Math.floor(Math.random() * 1e9)),
            deck,
            lang,
            activePairs,
            undefined,
            groupSimilar,
          ),
        );
        reset();
      }
    }
  }, [deck, lang, activePairs, difficulty, groupSimilar, reset, board]);

  useEffect(() => {
    if (won) {
      say(t(lang, "win.memory"));
    }
  }, [won, lang]);

  const resetGame = useCallback(() => {
    if (learning.automatic && pairs === undefined &&
        practicePairs(difficulty, deck, learning.report(cardKey)?.evidence ?? []) !== activePairs) {
      learning.replay();
      return;
    }
    setRoundKey((k) => k + 1);
    setBoard(
      buildBoard(
        makeRng(Math.floor(Math.random() * 1e9)),
        deck,
        lang,
        activePairs,
        undefined,
        groupSimilar,
      ),
    );
    reset();
  }, [deck, lang, activePairs, groupSimilar, reset, difficulty, learning, pairs, cardKey]);

  const handleFlip = useCallback(
    (card: ConceptMatchCard) => {
      if (lockRef.current || won) return;
      if (faceUp.length >= 2) return;
      if (faceUp.includes(card.key) || matched.includes(card.key)) return;
      say(card.speech);
      onFlip(card);
    },
    [faceUp, matched, lockRef, onFlip, won],
  );

  const audible = board.find(c => c.display.type === "audio" && faceUp.includes(c.key));
  const pairIds = [...new Set(board.map(c => c.conceptId))];
  const totalPairs = Math.floor(board.length / 2);

  return (
    <GameShell
      title={t(lang, `card.${cardKey}.title` as UIKey)}
      subtitle={t(lang, "shell.memory.sub", { n: totalPairs })}
      onBack={onHome ?? (() => {})}
      lang={lang}
      right={
        <View style={[styles.headerRight,compact&&{gap:5}]}>
          <Pressable accessibilityRole="button" accessibilityState={{selected:symbols}}
            accessibilityLabel={{en:"Show partner symbols",ja:"ペアのしるし",cmn:"配对标记",yue:"配對標記"}[lang]}
            testID="pair-symbols" aria-pressed={symbols} style={[styles.captionsToggle,{minHeight:44,justifyContent:"center",backgroundColor:symbols?"#bbefd9":"white"}]}
            onPress={()=>{learning.hint();setSymbols(v=>!v)}}>
            <View style={{flexDirection:"row",gap:4,alignItems:"center"}}>
              {[0,1].map(n=><View key={n} style={{backgroundColor:"#246e74",borderRadius:4,width:16,height:21,alignItems:"center",justifyContent:"center"}}>
                <Text style={{color:"#fff0b0",fontSize:12}}>◆</Text></View>)}
              <Text style={{fontSize:16,color:"#154659"}}>{symbols?"✓":"+"}</Text>
            </View>
          </Pressable>
          {audible && !won && !isMuted() && (
            <Pressable testID="concept-replay" accessibilityRole="button"
              accessibilityLabel={t(lang, "spell.hearAgain")}
              onPress={() => say(audible.speech)}
              style={{ padding: 10, minWidth: 44, minHeight: 44 }}>
              <Text style={{ fontSize: 22 }}>🔊</Text>
            </Pressable>
          )}
          {hasCaptionableCards(board) && (
            <Pressable
              onPress={() => setCaptions((c) => !c)}
              testID="captions-toggle"
              accessibilityRole="button"
              accessibilityLabel={t(lang, "listenchoose.captions")}
              aria-pressed={captions} accessibilityState={{ selected:captions}}
              style={({ pressed }) => [
                styles.captionsToggle,
                pressed && { opacity: 0.6 },
              ]}
            >
              <Text style={styles.captionsToggleText}>
                💬 {compact?"":t(lang, "listenchoose.captions")+": "}
                {t(lang, captions ? "listenchoose.on" : "listenchoose.off")}
              </Text>
            </Pressable>
          )}
          <ScoreChip
            label={`🧠 ${matchedPairs}/${totalPairs}`}
            testID="concept-score" compact={compact}
          />
        </View>
      }
    >
      <View style={styles.boardWrap}>
        <MemoryBoard cardCount={board.length} testID="concept-board">
          {(cardW) =>
            board.map((card) => {
              const isUp =
                faceUp.includes(card.key) || matched.includes(card.key);
              const isMatched = matched.includes(card.key);
              return (
                <FlipCard
                  key={`${roundKey}-${card.key}`}
                  size={cardW}
                  up={isUp}
                  matched={isMatched}
                  onFlip={() => handleFlip(card)}
                  accessibilityLabel={
                    isUp ? card.speech : t(lang, "memory.cardFaceDown")
                  }
                  testID={`concept-card-${card.key}`}
                  sparkleTrigger={card.conceptId}
                  renderCardFace={() => <>
                    {renderCardFace(card, cardW, captions, roundKey)}
                    {symbols && isUp && <Text testID="pair-symbol" style={{position:"absolute",right:2,bottom:2,
                      fontSize:Math.max(15,cardW*0.19),color:"#183647",backgroundColor:"#fff3bd",borderRadius:8,paddingHorizontal:4}}>
                      {Array.from("◆♥▲●★☀♣♫⚓☂✿✈☾♟⚑☃")[pairIds.indexOf(card.conceptId)]}
                    </Text>}
                  </>}
                />
              );
            })
          }
        </MemoryBoard>
        <Text style={styles.moves} testID="concept-moves">
          {t(lang, "memory.moves", { n: moves })}
        </Text>
      </View>
      <WinOverlay
        visible={won}
        message={t(lang, "win.memory")}
        lang={lang}
        onNext={resetGame}
        nextLabel={t(lang, "overlay.nextRound")}
        onHome={onHome ?? (() => {})}
      />
    </GameShell>
  );
}

// RN Web ignores adjustsFontSizeToFit. Budget for full-width glyphs too.
function captionSize(text: string, size: number, fraction: number, max: number) {
  const em = Array.from(text).reduce((sum, c) => sum + (/[a-z0-9]/.test(c) ? 0.64 : 1), 0);
  return Math.min(size * fraction, max, (size - 10) / Math.max(1, em));
}

function renderCardFace(
  card: ConceptMatchCard,
  size: number,
  captions: boolean,
  roundKey: number,
) {
  const { display } = card;
  switch (display.type) {
    case "text":
      return (
        <Text
          testID={`card-text-${card.key}`}
          style={[
            styles.cardText,
            {
              ...(roundKey % 2 && display.text.length === 1 && /[A-Za-z]/.test(display.text)
                ? { fontFamily: fonts.bodyReg } : {}),
              fontSize:
                display.text.length <= 2
                  ? size * 0.42
                  : captionSize(display.text, size, 0.22, 24),
            },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {display.text}
        </Text>
      );
    case "icon": {
      const iconSource =
        SPOTIT_ICONS[display.icon] ??
        (SHAPE_ICONS as Record<string, number>)[display.icon] ??
        RHYME_SPRITES[display.icon];
      if (!iconSource) {
        throw new Error(`Missing icon asset for concept: ${display.icon}`);
      }
      return (
        <Image
          testID={`card-icon-${card.key}`}
          source={iconSource}
          style={styles.cardImage}
          resizeMode="contain"
        />
      );
    }
    case "color":
      return (
        <View
          testID={`card-color-${card.key}`}
          style={[
            styles.colorSwatch,
            {
              backgroundColor: display.color, borderWidth: 2, borderColor: "#223754",
              width: size * 0.62,
              height: size * 0.62,
              borderRadius: size * 0.16,
            },
          ]}
        />
      );
    case "audio": {
      const visualText = captions ? card.speech : null;
      return (
        <View testID={`card-audio-${card.key}`} style={styles.audioWrap}>
          {isMuted() ? (
            <Image testID={`audio-model-${card.key}`}
              source={SPOTIT_ICONS[card.conceptId] ?? RHYME_SPRITES[card.conceptId]}
              accessibilityLabel={card.speech} resizeMode="contain"
              style={{ width: size * 0.52, height: size * 0.52 }} />
          ) : <Text style={{ fontSize: size * 0.32 }}>🔊</Text>}
          {visualText ? (
            <Text
              testID={`card-audio-text-${card.key}`}
              style={[
                styles.audioText,
                { fontSize: captionSize(visualText, size, 0.18, 22) },
              ]}
              numberOfLines={1}
            >
              {visualText}
            </Text>
          ) : null}
        </View>
      );
    }
    case "dots": {
      const dotSize = Math.min(size * 0.16, 16);
      const gap = Math.min(6, size * 0.05);
      const cols = roundKey % 2 && display.count <= 6 ? 2 : 3;
      return (
        <View testID={`card-dots-${card.key}`} style={[styles.dotsWrap, { gap, width: cols * (dotSize + gap) }]}>
          {Array.from({ length: display.count }, (_, i) => (
            <View
              key={i}
              testID={`card-dot-${card.key}-${i}`}
              style={[
                styles.dot,
                {
                  width: dotSize,
                  height: dotSize,
                  borderRadius: dotSize / 2,
                },
              ]}
            />
          ))}
        </View>
      );
    }
  }
}

const styles = StyleSheet.create({
  captionsToggle: {
    minHeight: 44,
    backgroundColor: "rgba(255,255,255,0.6)",
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  captionsToggleText: {
    fontFamily: fonts.bodyReg,
    color: colors.ink,
    fontSize: 14,
  },
  boardWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardImage: {
    width: "78%",
    height: "78%",
  },
  cardText: {
    fontFamily: fonts.display,
    color: colors.ink,
    textAlign: "center",
    paddingHorizontal: 4,
  },
  colorSwatch: {
    borderWidth: 2,
    borderColor: "rgba(0, 0, 0, 0.12)",
  },
  audioWrap: {
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 4,
  },
  audioText: {
    fontFamily: fonts.display,
    color: colors.ink,
    textAlign: "center",
  },
  dotsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    width: "80%",
    gap: 6,
  },
  dot: {
    backgroundColor: colors.teal,
  },
  moves: {
    textAlign: "center",
    fontFamily: fonts.bodyReg,
    color: colors.inkSoft,
    fontSize: 15,
    backgroundColor:"#fffdf2",paddingHorizontal:12,paddingVertical:3,marginTop:4,borderRadius:14,
  },
});
