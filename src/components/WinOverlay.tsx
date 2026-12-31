import { prefersReducedMotion } from "../motion";
import { exercises } from "../curriculum/bridges";
import { Practice } from "./Practice";
import { useLearning } from "../curriculum/learning";
import { GALLERY } from "../assets/images";

import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Lang } from "../lang";
import { t, UIKey } from "../i18n";
import { saySequence, sfx } from "../sound";
import { colors, darken, fonts, shadows } from "../theme";
import { ChunkyButton } from "./ChunkyButton";
import { Confetti } from "./Confetti";
import { routeParts, useRoute } from "../nav";
import { ALL_MENU_CARDS, CardKey } from "../menuCards";
import { CURRICULUM_PATH } from "../curriculum/path";
import { useLockdown } from "../lockdown";

interface Props {
  visible: boolean;
  message: string;
  sub?: string;
  stats?: React.ReactNode;
  onNext: () => void;
  onHome: () => void;
  nextLabel?: string;
  lang?: Lang;
}

export function WinOverlay({
  visible,
  message,
  sub,
  stats,
  onNext,
  onHome,
  nextLabel,
  lang = "en",
}: Props) {
  const { width, height } = useWindowDimensions();
  const landscape = width > height;

  const learning = useLearning();
  const practice = learning.practice();
  const { isGameHidden } = useLockdown();

  const [route, navigate] = useRoute();
  const { screen } = routeParts(route);
  const [practicing, setPracticing] = useState(false);
  const nextKey =
    screen === "echobeat" && learning.needsPulse()
      ? "steadybeat"
      : CURRICULUM_PATH[screen as CardKey];
  const candidateCard = nextKey
    ? ALL_MENU_CARDS.find((c) => c.key === nextKey)
    : undefined;
  const nextCard =
    candidateCard && !isGameHidden(candidateCard.route)
      ? candidateCard
      : undefined;

  const slideY = useRef(new Animated.Value(300)).current;
  const starAnims = [
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
  ];
  // Tap shield: a kid hammering the final answer would otherwise punch
  // through the freshly-mounted overlay onto its buttons (and beyond, into
  // the menu). Buttons arm only after the entrance settles.
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (visible) {
      sfx.win();
      setArmed(false);
      const timer = setTimeout(() => setArmed(true), 600);
      if (prefersReducedMotion()) {
        slideY.setValue(0);
        starAnims.forEach((s) => s.setValue(1));
        return () => clearTimeout(timer);
      }
      slideY.setValue(300);
      starAnims.forEach((s) => s.setValue(0));
      Animated.spring(slideY, {
        toValue: 0,
        useNativeDriver: true,
        friction: 7,
      }).start();
      Animated.stagger(
        160,
        starAnims.map((s) =>
          Animated.spring(s, {
            toValue: 1,
            useNativeDriver: true,
            friction: 3,
          }),
        ),
      ).start();
      return () => clearTimeout(timer);
    } else {
      setArmed(false);
      slideY.setValue(300);
      starAnims.forEach((s) => s.setValue(0));
    }
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  // The sheet is nested inside a game. Inert siblings at each level, never
  // the sheet itself. Restore the previous state even when leaving the route.
  useEffect(() => {
    if (!visible || practicing || typeof document === "undefined") return;
    const sheet = document.querySelector<HTMLElement>('[data-testid="win-overlay"]');
    if (!sheet) return;
    const previous = document.activeElement;
    const muted: HTMLElement[] = [];
    for (let child: HTMLElement | null = sheet; child && child.parentElement && child.parentElement !== document.body; child = child.parentElement) {
      for (const sibling of Array.from(child.parentElement.children)) {
        if (sibling instanceof HTMLElement && sibling !== child && !sibling.inert) {
          sibling.inert = true;
          muted.push(sibling);
        }
      }
    }
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    sheet.tabIndex = -1;
    sheet.focus({preventScroll:true});
    return () => {
      muted.forEach((node) => {node.inert = false;});
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({preventScroll:true});
    };
  }, [visible, practicing]);

  useEffect(() => {
    if (visible && armed && !practicing && typeof document !== "undefined") {
      document.querySelector<HTMLElement>('[data-testid="win-overlay"] [role="button"]:not([aria-disabled=true])')?.focus({preventScroll:true});
    }
  }, [visible, armed, practicing]);

  if (!visible) return null;

  const rounds = exercises(screen, lang);
  const phonics = lang === "en" && learning.suggestedLevel("bingo") === "hard";
  const nextTitle =
    nextCard?.key === "bingo" && phonics
      ? "Phonics Bingo"
      : nextCard
        ? t(lang, `card.${nextCard.key}.title` as UIKey)
        : "";
  const replayTitle = practice
    ? t(lang, "overlay.practice")
    : (nextLabel ?? t(lang, "overlay.next"));
  if (practicing && nextCard && rounds.length) {
    return (
      <Practice
        rounds={rounds}
        next={nextTitle}
        proceed={() => navigate(nextCard.route)}
      />
    );
  }

  const starSize = landscape ? 28 : 34;
  const bigStarSize = landscape ? 36 : 44;
  const msgSize = landscape ? 18 : 22;
  const btnWidth = landscape ? 170 : 200;
  const btnFont = landscape ? 16 : 18;
  const btnPad = landscape ? 10 : 12;

  return (
    <View style={styles.wrapper} accessibilityLabel={message} accessibilityViewIsModal testID="win-overlay">
      <Confetti />
      <Animated.View
        style={[
          styles.banner,
          { maxWidth: landscape ? 760 : 440 },
          shadows.lifted,
          { transform: [{ translateY: slideY }] },
        ]}
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
      >
        <View style={landscape ? styles.rowLandscape : styles.colPortrait}>
          <View style={landscape ? styles.celebRow : styles.celebColPortrait}>
            <View style={styles.starRow}>
              {starAnims.map((s, i) => (
                <Animated.View
                  key={i}
                  style={{
                    width: i === 1 ? bigStarSize : starSize,
                    height: i === 1 ? bigStarSize : starSize,
                    opacity: s,
                    transform: [
                      {
                        scale: s.interpolate({
                          inputRange: [0, 0.6, 1],
                          outputRange: [0, 1.35, 1],
                        }),
                      },
                      {
                        rotate: s.interpolate({
                          inputRange: [0, 1],
                          outputRange: [i === 1 ? "-40deg" : "40deg", "0deg"],
                        }),
                      },
                    ],
                  }}
                >
                  <Image
                    source={i === 1 ? GALLERY.trophy : GALLERY.star}
                    accessible={false}
                    resizeMode="contain"
                    style={{ width: "100%", height: "100%" }}
                  />
                </Animated.View>
              ))}
            </View>
            <View style={styles.textCol}>
              <Pressable
                disabled={!armed}
                accessibilityRole="button"
                accessibilityLabel={t(lang, "spell.hearAgain")}
                onPress={() =>
                  saySequence([
                    message,
                    replayTitle,
                    nextTitle,
                    t(lang, "overlay.allGames"),
                  ])
                }
                testID="repeat-win-options"
              >
                <Text
                  style={[styles.message, { fontSize: msgSize }]}
                  numberOfLines={3}
                >
                  {message}
                  <Text> 🔊</Text>
                </Text>
              </Pressable>
              {sub ? (
                <Text style={styles.sub} numberOfLines={1}>
                  {sub}
                </Text>
              ) : null}
            </View>
          </View>
          {stats ? <View style={styles.statsWrap}>{stats}</View> : null}
          <View style={styles.btnRow}>
            <ChunkyButton
              label={practice ? "↻ " + replayTitle : replayTitle}
              color={colors.green}
              darkColor={darken(colors.green)}
              onPress={() => {
                if (!armed) return;
                learning.reset();
                if (
                  practice ||
                  (learning.changed() && !routeParts(route).param)
                )
                  learning.replay();
                else onNext();
              }}
              testID="play-again"
              minWidth={btnWidth}
              fontSize={btnFont}
              paddingVertical={btnPad}
              disabled={!armed}
            />
            {nextCard ? (
              <ChunkyButton
                label={`${practice ? "→" : "🚀"} ${nextTitle}`}
                color="#136e6c"
                darkColor="#0e5450"
                onPress={() => {
                  if (!armed) return;
                  if (learning.active && rounds.length) setPracticing(true);
                  else navigate(nextCard.route);
                }}
                testID="next-game"
                minWidth={btnWidth}
                fontSize={btnFont}
                paddingVertical={btnPad}
                disabled={!armed}
              />
            ) : null}
            <ChunkyButton
              label={t(lang, "overlay.allGames")}
              color={colors.purple}
              darkColor={darken(colors.purple)}
              onPress={() => armed && onHome()}
              testID="win-home"
              minWidth={btnWidth}
              fontSize={btnFont}
              paddingVertical={btnPad}
              disabled={!armed}
            />
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#22374366",
    padding: 10,
  },
  banner: {
    backgroundColor: colors.paper,
    borderRadius: 32,
    width: "100%",
    maxWidth: 740,
    borderWidth: 3,
    borderBottomWidth: 6,
    borderColor: colors.gold,
    paddingTop: 16,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  colPortrait: { alignItems: "center", gap: 10 },
  rowLandscape: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 16,
  },
  celebRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  celebColPortrait: {
    flexDirection: "column",
    alignItems: "center",
    gap: 8,
  },
  starRow: { flexDirection: "row", alignItems: "flex-end", gap: 2 },
  textCol: { flexShrink: 1, maxWidth: "100%" },
  message: {
    fontFamily: fonts.display,
    color: colors.ink,
    textAlign: "center",
  },
  sub: {
    fontSize: 14,
    fontFamily: fonts.bodyReg,
    color: colors.inkSoft,
    textAlign: "center",
  },
  statsWrap: { flexDirection: "row", justifyContent: "center" },
  btnRow: {
    flexDirection: "row",
    gap: 12,
    justifyContent: "center",
    flexWrap: "wrap",
  },
});
