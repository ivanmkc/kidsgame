import { sceneTargets } from "./sceneTargets";
import { prefersReducedMotion } from "../motion";
import React, { useRef } from "react";
import { Animated, Image, Pressable, StyleSheet, View } from "react-native";
import { Lang } from "../lang";
import { t } from "../i18n";
import { Box } from "../manifest";
import { colors, shadows } from "../theme";
import { SparkleBurst } from "./Sparkles";
interface Props {
  source: number; // require() ref
  sceneW: number; // intrinsic scene size from manifest
  sceneH: number;
  displayWidth: number;
  boxes: { id: string; box: Box }[];
  overlays?: { box: Box; source: number }[]; // patch crops composited over the base
  foundIds: string[];
  ringColors?: Record<string, string>; // per-box FoundRing color (co-op finder tint)
  hintId?: string | null; // temporarily flash this box's ring (easy mode)
  hintRegion?: Box | null; // big search-area hint: contains exactly one diff, jittered off-center
  onHit: (id: string) => void;
  onMiss: () => void;
  testIDPrefix: string;
  lang?: Lang;
  disabled?: boolean;
}

// Scene image with exact invisible hitboxes from the asset manifest.
// Found boxes get a celebratory ring; misses shake the whole frame.
export function TapScene({
  source,
  sceneW,
  sceneH,
  displayWidth,
  boxes,
  overlays,
  foundIds,
  ringColors,
  hintId,
  hintRegion,
  onHit,
  onMiss,
  testIDPrefix,
  lang = "en",
  disabled = false,
}: Props) {
  const scale = displayWidth / sceneW;
  const displayHeight = sceneH * scale;
  const shake = useRef(new Animated.Value(0)).current;

  const miss = () => {
    if (disabled) return;
    if (!prefersReducedMotion()) Animated.sequence([
      Animated.timing(shake, {
        toValue: 8,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shake, {
        toValue: -8,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shake, {
        toValue: 5,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shake, {
        toValue: 0,
        duration: 50,
        useNativeDriver: true,
      }),
    ]).start();
    onMiss();
  };

  const targets = sceneTargets(boxes, scale, displayWidth, displayHeight);

  return (
    <Animated.View nativeID="picture-frame"
      style={[
        styles.frame,
        shadows.sticker,
        {
          width: displayWidth,
          height: displayHeight,
          transform: [{ translateX: shake }],
        },
      ]}
    >
      <Image
        source={source}
        style={{ width: displayWidth, height: displayHeight }}
        resizeMode="cover"
      />
      {(overlays ?? []).map((o, i) => (
        <Image
          key={`ov${i}`}
          source={o.source}
          style={{
            position: "absolute",
            left: o.box.x * scale,
            top: o.box.y * scale,
            width: o.box.w * scale,
            height: o.box.h * scale,
          }}
          resizeMode="stretch"
        />
      ))}
      <View pointerEvents="none" style={styles.hairline} />
      {hintRegion ? (
        <View
          pointerEvents="none"
          testID={`${testIDPrefix}-hint-region`}
          style={[
            styles.hintRegion,
            {
              left: hintRegion.x * scale,
              top: hintRegion.y * scale,
              width: hintRegion.w * scale,
              height: hintRegion.h * scale,
            },
          ]}
        />
      ) : null}
      <Pressable
        style={StyleSheet.absoluteFill}
        disabled={disabled}
        onPress={miss}
        testID={`${testIDPrefix}-backdrop`}
        accessibilityLabel="scene"
      />
      {boxes.map(({ id }, index) => {
        const found = foundIds.includes(id);
        const {left, right, top, bottom, rawW, rawH, cx, cy} = targets[index];
        const w = right - left;
        const h = bottom - top;
        return (
          <Pressable
            key={id}
            testID={`${testIDPrefix}-target-${id}`}
            accessibilityRole="button"
            accessibilityLabel={t(
              lang,
              found ? "a11y.targetFound" : "a11y.target",
            )}
            // Disabled Pressables let taps through to the backdrop on web.
            // Keep the ring touchable but skip it during keyboard navigation.
            disabled={disabled}
            tabIndex={found || disabled ? -1 : 0}
            aria-pressed={found}
            accessibilityState={{selected: found, disabled}}
            onPress={() => (disabled || found ? undefined : onHit(id))}
            style={{
              position: "absolute",
              left,
              top,
              width: w,
              height: h,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {found ? (
              <View pointerEvents="none" style={{ position:"absolute", left:cx-left-rawW/2, top:cy-top-rawH/2, width: rawW, height: rawH }}>
                <FoundRing color={ringColors?.[id]} />
              </View>
            ) : hintId === id ? (
              <View pointerEvents="none" style={{ position:"absolute", left:cx-left-rawW/2, top:cy-top-rawH/2, width: rawW, height: rawH }}>
                <HintRing />
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </Animated.View>
  );
}

function FoundRing({ color }: { color?: string }) {
  const pop = useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    if (prefersReducedMotion()) { pop.setValue(1); return; }
    Animated.spring(pop, {
      toValue: 1,
      useNativeDriver: true,
      friction: 4,
    }).start();
  }, [pop]);
  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.ring,
          { borderColor: color ?? colors.green },
          {
            transform: [
              {
                scale: pop.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.3, 1],
                }),
              },
            ],
          },
        ]}
      />
      <SparkleBurst trigger="found" />
    </>
  );
}

function HintRing() {
  const pulse = useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    if (prefersReducedMotion()) { pulse.setValue(1); return; }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 450,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 450,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.hint,
        {
          opacity: pulse.interpolate({
            inputRange: [0, 1],
            outputRange: [0.25, 0.9],
          }),
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: colors.card,
    borderWidth: 5,
    borderColor: colors.card,
    shadowColor: "#8A5A3B",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 8,
  },
  hairline: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "rgba(67,48,75,0.08)",
  },
  ring: {
    flex: 1,
    borderWidth: 5,
    borderColor: colors.green,
    borderRadius: 999,
    backgroundColor: "rgba(95,191,110,0.16)",
  },
  hintRegion: {
    position: "absolute",
    borderRadius: 26,
    borderWidth: 5,
    borderColor: "rgba(255,194,75,0.95)",
    backgroundColor: "rgba(255,214,110,0.12)",
  },
  hint: {
    flex: 1,
    borderWidth: 5,
    borderColor: colors.gold,
    borderRadius: 999,
    backgroundColor: "rgba(255,194,75,0.25)",
  },
});
