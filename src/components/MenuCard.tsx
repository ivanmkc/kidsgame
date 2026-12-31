import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Example } from "./Example";
import { difficultyDetail } from "../curriculum/details";
import { useLearning } from "../curriculum/learning";
import { CardDef } from "../menuCards";
import { Lang } from "../lang";
import { t } from "../i18n";
import { colors, fonts, shadows } from "../theme";
import { GALLERY } from "../assets/images";
import { Mark } from "./Storybook";

export function MenuCard({
  g,
  summary,
  lang,
  cardWidth: width,
  onNavigate,
  preview,
}: {
  g: CardDef;
  summary?: string;
  lang: Lang;
  cardWidth: number;
  onNavigate: (route: string) => void;
  preview?: React.ReactNode;
}) {
  const learning = useLearning();
  const level = learning.suggestedLevel(g.key);
  const detail =
    summary ??
    difficultyDetail(
      g.key,
      level,
      lang,
      learning.automatic ? (learning.report(g.key)?.evidence ?? []) : undefined,
    );
  const info = detail ? `${t(lang, `filter.${level}`)} · ${detail}` : "";
  const title = t(lang, `card.${g.key}.title` as const);
  const blurb = t(lang, `card.${g.key}.blurb` as const);
  const start = () => onNavigate(g.route);
  const testID = "menu-" + g.route;
  const compact = width < 218;
  return (
    <View style={{ width }}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        onPress={start}
        accessibilityLabel={`${title}${g.beta ? " " + t(lang, "badge.beta") : ""} — ${blurb}`}
        accessibilityHint={info || undefined}
        style={({ pressed }) => [
          s.card,
          shadows.sticker,
          { borderRadius: compact ? 21 : 28 },
          pressed && { transform: [{ scale: 0.965 }] },
        ]}
      >
        <View
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            height: Math.round(width * (compact ? 0.63 : 0.535)),
            borderRadius: compact ? 16 : 23,
            overflow: "hidden",
            backgroundColor: colors.blush,
          }}
        >
          {GALLERY[g.key] ? (
            <Image
              source={GALLERY[g.key]}
              resizeMode="cover"
              style={{ width: "100%", height: "100%" }}
              accessible={false}
            />
          ) : (
            preview
          )}
        </View>
        {g.beta && (
          <View style={s.beta} testID={testID + "-beta"}>
            <Text style={s.betaText}>{t(lang, "badge.beta")}</Text>
          </View>
        )}
        <View
          style={[
            s.caption,
            {
              paddingHorizontal: compact ? 5 : 11,
              minHeight: compact ? 66 : 78,
            },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text
              style={[
                s.title,
                {
                  fontSize: compact ? 16 : width < 262 ? 19 : 22,
                  lineHeight: compact ? 18 : 25,
                },
              ]}
              numberOfLines={2}
            >
              {title}
            </Text>
            {!!info && (
              <Text
                style={[s.detail, { fontSize: compact ? 11 : 14 }]}
                numberOfLines={2}
                testID={testID + "-detail"}
              >
                {info}
              </Text>
            )}
          </View>
          {!compact && (
            <View style={s.play}>
              <Mark name="play" size={18} color="white" />
            </View>
          )}
        </View>
      </Pressable>
      <Example game={g.key} lang={lang} start={start} />
    </View>
  );
}
const s = StyleSheet.create({
  card: {
    backgroundColor: "#fffdf4",
    padding: 5,
    flex: 1,
    borderBottomWidth: 4,
    borderBottomColor: "#e3d5b5",
  },
  caption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingTop: 8,
    paddingBottom: 5,
  },
  title: { color: colors.ink, fontFamily: fonts.display },
  detail: { color: colors.inkSoft, fontFamily: fonts.body, marginTop: 2 },
  play: {
    width: 39,
    height: 39,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
    backgroundColor: "#138179",
    borderBottomColor: "#0d6359",
    borderBottomWidth: 3,
  },
  beta: {
    position: "absolute",
    top: 14,
    left: 14,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: "#312953d9",
  },
  betaText: {
    color: "#fff4c4",
    fontFamily: fonts.display,
    fontSize: 11,
    letterSpacing: 0.8,
  },
});
