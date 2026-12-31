import { GALLERY } from "../assets/images";
import { LangContext } from "./GameShell";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Image,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
  useWindowDimensions,
} from "react-native";
import { prefersReducedMotion } from "../motion";
import { colors, shadows } from "../theme";
import { SparkleBurst } from "./Sparkles";

function tint(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

export interface FlipCardProps {
  size: number;
  up: boolean;
  matched?: boolean;
  ownerColor?: string;
  onFlip: () => void;
  renderCardFace: (size: number) => React.ReactNode;
  accessibilityLabel: string;
  testID?: string;
  sparkleTrigger?: string | number;
}

// Each deck has a single reverse so its design never gives away a pair.
const deckDesigns: Record<string, [string, string]> = {
  "cm-animals": ["hare", "#126b67"],
  "cm-picword": ["book", "#42619a"],
  "cm-letters": ["owl", "#793a65"],
  "cm-numdots": ["star", "#217397"],
  "cm-numhan": ["turtle", "#b74a32"],
  "cm-mixed": ["pilot", "#274c75"],
  "cm-colors": ["balloon", "#6d4499"],
  "cm-shapes": ["heart", "#326473"],
  "cm-picspeak": ["up", "#34507e"],
};

function CardBack({ size }: { size: number }) {
  const game = React.useContext(LangContext)?.game;
  const design = game && deckDesigns[game];
  const radius = Math.min(size * 0.12, 15);
  if (!design)
    return (
      <Image
        testID="deck-reverse"
        source={GALLERY.reward}
        accessible={false}
        resizeMode="cover"
        style={{ width: "100%", height: "100%", borderRadius: radius }}
      />
    );
  return (
    <View
      style={{
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: design[1],
        borderRadius: radius,
      }}
    >
      <Image accessible={false} source={GALLERY.velvet} resizeMode="stretch" style={{ ...StyleSheet.absoluteFill, width:"100%", height:"100%", borderRadius: radius, opacity: 0.48 }} />
      <View
        style={{
          position: "absolute",
          top: 4,
          bottom: 4,
          left: 4,
          right: 4,
          borderRadius: radius * 0.8,
          borderColor: "#fff5bf",
          borderStyle: "dashed",
          borderWidth: 1.5,
        }}
      />
      <Image
        testID="deck-reverse"
        source={GALLERY[design[0]]}
        accessible={false}
        resizeMode="contain"
        style={{ width: "77%", height: "76%" }}
      />
    </View>
  );
}

export function FlipCard({
  size,
  up,
  matched = false,
  ownerColor,
  onFlip,
  renderCardFace,
  testID,
  accessibilityLabel,
  sparkleTrigger,
}: FlipCardProps) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (prefersReducedMotion()) {
      t.setValue(up ? 1 : 0);
      return;
    }
    Animated.spring(t, {
      toValue: up ? 1 : 0,
      useNativeDriver: true,
      friction: 7,
    }).start();
  }, [up, t]);

  const frontRot = t.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });
  const backRot = t.interpolate({
    inputRange: [0, 1],
    outputRange: ["180deg", "360deg"],
  });

  return (
    <Pressable
      onPress={onFlip}
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      aria-pressed={up} accessibilityState={{ disabled: up || matched, selected: up }}
      disabled={up || matched}
      style={{ width: size, height: size * 1.15 }}
    >
      <Animated.View
        aria-hidden
        style={[
          styles.face,
          styles.faceDown,
          shadows.soft,
          { transform: [{ perspective: 700 }, { rotateY: frontRot }] },
        ]}
      >
        <CardBack size={size} />
      </Animated.View>
      <Animated.View
        aria-hidden={!up}
        style={[
          styles.face,
          styles.faceUp,
          shadows.soft,
          matched && styles.faceMatched,
          matched && ownerColor
            ? {
                borderColor: ownerColor,
                backgroundColor: tint(ownerColor, 0.12),
              }
            : null,
          { transform: [{ perspective: 700 }, { rotateY: backRot }] },
        ]}
      >
        {renderCardFace(size)}
        {matched && (
          <Text
            style={{
              position: "absolute",
              top: 1,
              left: 4,
              color: "#146547",
              fontSize: 18,
            }}
          >
            ✓
          </Text>
        )}
        {matched ? (
          <SparkleBurst trigger={sparkleTrigger ?? 1} count={5} size={13} />
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

export interface MemoryBoardProps {
  cardCount: number;
  extraPaddingW?: number;
  extraPaddingH?: number;
  children: (cardSize: number) => React.ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function MemoryBoard({
  cardCount,
  extraPaddingW = 0,
  extraPaddingH = 64,
  children,
  style,
  testID,
}: MemoryBoardProps) {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const count = Math.max(1, cardCount);
  const cols = isLandscape
    ? Math.max(1, Math.ceil(count / 2))
    : count <= 8
      ? 2
      : count <= 12
        ? 3
        : 4;
  const rows = Math.ceil(count / cols);
  const gap = width >= 850 && count<=8 ? 18 : 12;
  const availW = Math.min(width - 32, 1100) - extraPaddingW;
  const availH = height - 84 - extraPaddingH;
  const cardW = Math.max(
    0,
    Math.min(
      (availW - (cols - 1) * gap) / cols,
      (availH - (rows - 1) * gap) / rows / 1.15,
      width >= 850 && height >= 680 ? 222 : 150,
    ),
  );

  return (
    <View
      testID={testID}
      style={[
        styles.board,
        { width: cols * cardW + (cols - 1) * gap, gap },
        style,
      ]}
    >
      {children(cardW)}
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
  },
  face: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backfaceVisibility: "hidden",
  },
  faceDown: {
    backgroundColor: "#fff7db",
    padding: 4,
    borderBottomWidth: 4,
    borderBottomColor: "#e0b971",
  },
  faceUp: {
    backgroundColor: colors.card,
    borderWidth: 3,
    borderColor: colors.teal,
  },
  faceMatched: {
    borderColor: colors.green,
    backgroundColor: "#eaf8dc",
  },
});
