import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Animated, Image, Pressable, StyleSheet } from "react-native";
import { MUSICBOX_IMAGES } from "../../assets/images";
import { t } from "../../i18n";
import { Lang } from "../../lang";
import { ZONE_PARALLAX_SPEEDS, type SpawnZone } from "./logic";

export interface SpawnEntry {
  id: number;
  x: number;
  y: number;
  scrollAtSpawn: number;
  hop?: { dx: number; dy: number };
  origin?: { x: number; y: number; scroll: number };
  spriteKey: string;
  sceneId: string;
  big: boolean;
  zone: SpawnZone;
  midi: number;
}

interface Props {
  entry: SpawnEntry;
  scrollX: Animated.Value;
  onTapSpawn?: (entry: SpawnEntry) => void;
  lang: Lang;
}

const BASE_SIZE = 56;
const BIG_SIZE = 72;

const IDLE_CONFIGS: Record<SpawnZone, { dy: number; dur: number }> = {
  sky: { dy: 6, dur: 2200 },
  mid: { dy: 4, dur: 2600 },
  ground: { dy: 3, dur: 3000 },
};

export const SpawnedObject = React.memo(function SpawnedObject({
  entry,
  scrollX,
  onTapSpawn,
  lang,
}: Props) {
  const [ready, setReady] = useState(!entry.origin);
  const hopIn = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!entry.hop) return;
    hopIn.setValue(0);
    const hop = Animated.timing(hopIn, {
      toValue: 1,
      duration: 220,
      useNativeDriver: true,
    });
    hop.start();
    return () => hop.stop();
  }, [entry.hop, hopIn]);

  const spawnIn = useRef(new Animated.Value(0)).current;
  const idle = useRef(new Animated.Value(0)).current;
  const wiggle = useRef(new Animated.Value(0)).current;
  const src = MUSICBOX_IMAGES[`${entry.sceneId}/${entry.spriteKey}`];
  const size = entry.big ? BIG_SIZE : BASE_SIZE;
  const cfg = IDLE_CONFIGS[entry.zone];

  useEffect(() => {
    const enableReplay = setTimeout(() => setReady(true), 320);
    const springAnim = Animated.spring(spawnIn, {
      toValue: 1,
      friction: 5,
      tension: 60,
      useNativeDriver: true,
    });

    const loopAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(idle, {
          toValue: 1,
          duration: cfg.dur,
          useNativeDriver: true,
        }),
        Animated.timing(idle, {
          toValue: 0,
          duration: cfg.dur,
          useNativeDriver: true,
        }),
      ]),
    );

    springAnim.start(({ finished }) => {
      if (finished) {
        loopAnim.start();
      }
    });

    return () => {
      clearTimeout(enableReplay);
      springAnim.stop();
      loopAnim.stop();
    };
  }, [spawnIn, idle, cfg.dur]);

  const speed = ZONE_PARALLAX_SPEEDS[entry.zone];
  const worldTranslateX = useMemo(() => {
    const { origin, scrollAtSpawn, x } = entry;
    if (!origin || origin.scroll >= scrollAtSpawn) {
      return Animated.multiply(
        Animated.add(Animated.multiply(scrollX, -1), scrollAtSpawn),
        speed,
      );
    }
    return scrollX.interpolate({
      inputRange: [origin.scroll, scrollAtSpawn, scrollAtSpawn + 100],
      outputRange: [origin.x - x, 0, -100 * speed],
    });
  }, [scrollX, entry, speed]);

  const handlePress = useCallback(() => {
    wiggle.setValue(0);
    Animated.spring(wiggle, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        wiggle.setValue(0);
      }
    });
    onTapSpawn?.(entry);
  }, [entry, onTapSpawn, wiggle]);

  return (
    <Animated.View
      pointerEvents={ready ? "auto" : "none"}
      onPointerDown={(e) => e.stopPropagation()}
      style={[
        styles.spawn,
        {
          left: entry.x - size / 2,
          top: entry.y - size / 2,
          width: size,
          height: size,
          opacity: spawnIn.interpolate({
            inputRange: [0, 0.3, 1],
            outputRange: [0, 1, 1],
          }),
          transform: [
            {
              translateX: entry.hop
                ? Animated.add(
                    worldTranslateX,
                    hopIn.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-entry.hop.dx, 0],
                    }),
                  )
                : worldTranslateX,
            },
            {
              translateY: hopIn.interpolate({
                inputRange: [0, 1],
                outputRange: [-(entry.hop?.dy ?? 0), 0],
              }),
            },
            {
              scaleY: wiggle.interpolate({
                inputRange: [0, 0.25, 0.5, 0.75, 1],
                outputRange: [1, 0.7, 1, 0.7, 1],
                extrapolate: "clamp",
              }),
            },
            {
              scale: Animated.add(
                spawnIn.interpolate({
                  inputRange: [0, 0.5, 1],
                  outputRange: [0.2, 1.15, 1],
                }),
                wiggle.interpolate({
                  inputRange: [0, 0.5, 1],
                  outputRange: [0, 0.15, 0],
                }),
              ),
            },
            {
              translateY: Animated.add(
                wiggle.interpolate({
                  inputRange: [0, 0.45, 1],
                  outputRange: [0, -36, 0],
                }),
                idle.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -cfg.dy],
                }),
              ),
            },
            {
              rotate: Animated.add(
                idle.interpolate({
                  inputRange: [0, 0.5, 1],
                  outputRange: [
                    0,
                    entry.zone === "ground" ? 3 : 0,
                    entry.zone === "ground" ? -3 : 0,
                  ],
                }),
                wiggle.interpolate({
                  inputRange: [0, 0.25, 0.5, 0.75, 1],
                  outputRange: [0, -8, 8, -4, 0],
                }),
              ).interpolate({
                inputRange: [-15, 15],
                outputRange: ["-15deg", "15deg"],
              }),
            },
          ],
        },
      ]}
    >
      <Pressable
        onPress={handlePress}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={t(lang, "musicbox.note") + " " + entry.id}
      >
        <Image
          source={src}
          style={{ width: size, height: size }}
          resizeMode="contain"
        />
      </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  spawn: {
    position: "absolute",
    zIndex: 10,
  },
});
