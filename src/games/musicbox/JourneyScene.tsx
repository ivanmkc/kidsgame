import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
  PointerEvent,
} from "react-native";
import { StarTrail, TapBurst } from "./StarTrail";
import { playNote, primeMusic } from "../../music";
import {
  BoxState,
  ZONE_PARALLAX_SPEEDS,
  advance,
  beatsForTap,
  harmonyOffsets,
  isSongLoopComplete,
  noteForTap,
  octaveOffset,
  pickSpawnSprite,
  spawnZone,
  startState,
} from "./logic";
import { SceneDef } from "./scenes";
import { songById } from "./logic";
import { ScrollingWorld } from "./ScrollingWorld";
import { SpawnedObject, SpawnEntry } from "./SpawnedObject";
import { VehicleSprite } from "./VehicleSprite";
import { Confetti } from "../../components/Confetti";
import { sfx } from "../../sound";
import { t } from "../../i18n";
import { Lang } from "../../lang";

interface Props {
  scene: SceneDef;
  freePlay?: boolean;
  richChords?: boolean;
  lang: Lang;
}

const SCROLL_PER_TAP = 128;
const MAX_SPAWNS = 20;

export function JourneyScene({
  scene,
  freePlay = false,
  richChords = false,
  lang,
}: Props) {
  const song = freePlay ? null : songById(scene.songId);
  const [state, setState] = useState<BoxState>(() => startState(song));
  const [celebrate, setCelebrate] = useState(0);
  const [spawns, setSpawns] = useState<SpawnEntry[]>([]);
  const spawnsRef = useRef(spawns);
  spawnsRef.current = spawns;
  const nextId = useRef(1);
  const scrollX = useRef(new Animated.Value(0)).current;
  const scrollTotal = useRef(0);
  const currentScrollX = useRef(0);
  const vehicleBounce = useRef(new Animated.Value(0)).current;
  const vehicleFlourish = useRef(new Animated.Value(0)).current;
  const vehicleIdle = useRef(new Animated.Value(0)).current;
  const [focused, setFocused] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [burst, setBurst] = useState<{
    x: number;
    y: number;
    id: number;
  } | null>(null);
  const travel = useRef(new Animated.Value(0)).current;
  const twinkle = scene.id === "twinkle";
  const flight = useMemo(
    () => (twinkle ? Animated.multiply(travel, size.w * 0.24) : undefined),
    [twinkle, travel, size.w],
  );
  const activePointers = useRef(new Set<number>());
  const stateRef = useRef(state);
  stateRef.current = state;
  const lastTapTime = useRef(0);
  const lastNoteState = useRef<BoxState | null>(null);
  const playedOffsets = useRef(new Set<number>());

  useEffect(() => {
    const id = scrollX.addListener(({ value }) => {
      currentScrollX.current = Number(value);
      // Retire clipped controls as soon as the last pixel travels offstage.
      const visible = (s: SpawnEntry) => {
        if (!size.w) return true;
        const radius = s.big ? 36 : 28;
        const x =
          s.x -
          Math.max(0, value - s.scrollAtSpawn) * ZONE_PARALLAX_SPEEDS[s.zone];
        return x + radius > 0 && x - radius < size.w && s.y - radius < size.h;
      };
      if (spawnsRef.current.some((s) => !visible(s))) {
        setSpawns((prev) => prev.filter(visible));
      }
    });
    return () => {
      scrollX.removeListener(id);
    };
  }, [scrollX, size]);

  useEffect(() => {
    const initial = startState(freePlay ? null : songById(scene.songId));
    stateRef.current = initial;
    setState(initial);
    setSpawns([]);
    setBurst(null);
    nextId.current = 1;
    travel.setValue(0);
    scrollX.setValue(0);
    scrollTotal.current = 0;
    currentScrollX.current = 0;
    activePointers.current.clear();
    lastTapTime.current = 0;
    lastNoteState.current = null;
    playedOffsets.current.clear();
    vehicleIdle.setValue(0);
    vehicleBounce.setValue(0);
    vehicleFlourish.setValue(0);
    setCelebrate(0);

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(vehicleIdle, {
          toValue: 1,
          duration: 1450,
          useNativeDriver: true,
        }),
        Animated.timing(vehicleIdle, {
          toValue: 0,
          duration: 1450,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [scene.id, freePlay]); // eslint-disable-line react-hooks/exhaustive-deps

  const reactToTap = useCallback(
    (x: number, y: number) => {
      setBurst((prev) => ({ x, y, id: (prev?.id ?? 0) + 1 }));
      vehicleBounce.setValue(0);
      Animated.spring(vehicleBounce, {
        toValue: 1,
        friction: 4,
        tension: 125,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) vehicleBounce.setValue(0);
      });
    },
    [vehicleBounce],
  );

  const doTap = useCallback(
    (x: number, y: number, fingerCount: number) => {
      primeMusic();
      const now = Date.now();
      const isGrouped = fingerCount > 1 && now - lastTapTime.current < 50;

      let s: BoxState;
      if (isGrouped && lastNoteState.current) {
        s = lastNoteState.current;
      } else {
        lastTapTime.current = now;
        s = stateRef.current;
        lastNoteState.current = s;
        playedOffsets.current.clear();
      }

      const scrollAtSpawn = currentScrollX.current;
      const yFrac = y / Math.max(1, size.h);
      const offset = octaveOffset(yFrac);
      const midi = noteForTap(s) + offset;
      const offsets = harmonyOffsets(fingerCount, midi, richChords);

      for (const h of offsets) {
        if (!playedOffsets.current.has(h)) {
          playNote(midi + h, offsets.length > 1 ? 0.7 : 1);
          playedOffsets.current.add(h);
        }
      }

      if (isGrouped) return;

      const big = beatsForTap(s) > 1;
      const nextS = advance(s);
      stateRef.current = nextS;
      setState(nextS);

      if (isSongLoopComplete(nextS)) {
        sfx.win();
        setCelebrate((c) => c + 1);
        vehicleFlourish.setValue(0);
        Animated.timing(vehicleFlourish, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }).start(({ finished }) => {
          if (finished) vehicleFlourish.setValue(0);
        });
      }

      const scrollAmount =
        fingerCount > 1 ? SCROLL_PER_TAP * 0.3 : SCROLL_PER_TAP;
      scrollTotal.current += scrollAmount;
      Animated.spring(scrollX, {
        toValue: scrollTotal.current,
        friction: 22,
        tension: 155,
        overshootClamping: true,
        useNativeDriver: true,
      }).start();

      if (twinkle) {
        // Glide out and back over two phrases without jumping at the wrap.
        Animated.timing(travel, {
          toValue: 1 - Math.abs(7 - (nextS.idx % 14)) / 7,
          duration: 310,
          useNativeDriver: true,
        }).start();
      }

      reactToTap(x, y);
      const zone = spawnZone(yFrac);
      // Settle away from the finger even in the slow sky layer. Near the
      // left edge, fly right instead. Account for queued rapid-tap travel.
      const speed = ZONE_PARALLAX_SPEEDS[zone];
      const landing = x < 122 ? x + 80 : x - Math.max(80, speed * scrollAmount);
      const endX = Math.max(42, Math.min(size.w - 42, landing));
      const endY = Math.max(46, Math.min(size.h - 40, y));
      const pool = scene.objects[zone];
      const activeKeys = spawnsRef.current.map((s) => s.spriteKey);
      const spriteKey = pickSpawnSprite(pool, nextId.current, activeKeys);
      const id = nextId.current++;
      setSpawns((prev) => [
        ...prev.slice(-(MAX_SPAWNS - 1)),
        {
          id,
          x: size.w ? endX : x,
          y: size.h ? endY : y,
          origin: size.w ? { x, y, scroll: scrollAtSpawn } : undefined,
          scrollAtSpawn: size.w ? scrollTotal.current : scrollAtSpawn,
          spriteKey,
          sceneId: scene.id,
          big,
          zone,
          midi,
        },
      ]);
    },
    [
      richChords,
      scene,
      scrollX,
      reactToTap,
      vehicleFlourish,
      size,
      travel,
      twinkle,
    ],
  );

  const onTapSpawn = useCallback(
    (entry: SpawnEntry) => {
      primeMusic();
      playNote(entry.midi, 0.5);
      const screenX = (note: SpawnEntry) =>
        note.x -
        Math.max(0, currentScrollX.current - note.scrollAtSpawn) *
          ZONE_PARALLAX_SPEEDS[note.zone];
      const x = screenX(entry);
      reactToTap(x, entry.y);
      // Prefer a vacant nearby spot, including above/below a row of notes.
      const choices = [
        [80, 0],
        [-80, 0],
        [0, -80],
        [0, 80],
        [80, -80],
        [-80, 80],
      ];
      const [dx, dy] = choices.find(
        ([dx, dy]) =>
          x + dx >= 42 &&
          x + dx <= size.w - 42 &&
          entry.y + dy >= 46 &&
          entry.y + dy <= size.h - 40 &&
          !spawnsRef.current.some(
            (other) =>
              Math.abs(screenX(other) - x - dx) < 72 &&
              Math.abs(other.y - entry.y - dy) < 72,
          ),
      ) ?? [x + 122 < size.w ? 80 : -80, 0];
      setSpawns((prev) =>
        prev.map((item) =>
          item.id !== entry.id
            ? item
            : {
                ...item,
                x: x + dx,
                y: entry.y + dy,
                scrollAtSpawn: currentScrollX.current,
                origin: undefined,
                hop: { dx, dy },
              },
        ),
      );
    },
    [reactToTap, size],
  );

  const onPointerDown = useCallback(
    (e: PointerEvent) => {
      const id = e.nativeEvent.pointerId ?? 1;
      activePointers.current.add(id);
      const fingerCount = activePointers.current.size;
      const touch = e.nativeEvent;
      const x =
        touch.offsetX ??
        (touch as unknown as { x?: number }).x ??
        (touch as unknown as { locationX?: number }).locationX ??
        size.w * (0.2 + 0.6 * Math.random());
      const y =
        touch.offsetY ??
        (touch as unknown as { y?: number }).y ??
        (touch as unknown as { locationY?: number }).locationY ??
        size.h * 0.5;
      doTap(x, y, fingerCount);
    },
    [doTap],
  );

  const onPointerUp = useCallback((e: PointerEvent) => {
    const id = e.nativeEvent.pointerId ?? 1;
    activePointers.current.delete(id);
  }, []);

  const onPointerCancel = useCallback((e: PointerEvent) => {
    const id = e.nativeEvent.pointerId ?? 1;
    activePointers.current.delete(id);
  }, []);

  const vehicleTranslateY = useMemo(
    () =>
      Animated.add(
        Animated.add(
          vehicleBounce.interpolate({
            inputRange: [0, 0.5, 1],
            outputRange: [0, -36, 0],
          }),
          vehicleIdle.interpolate({
            inputRange: [0, 0.5, 1],
            outputRange: [0, -15, 0],
          }),
        ),
        vehicleFlourish.interpolate({
          inputRange: [0, 0.5, 1],
          outputRange: [0, -42, 0],
        }),
      ),
    [vehicleBounce, vehicleIdle, vehicleFlourish],
  );

  const vehicleScale = useMemo(
    () =>
      vehicleBounce.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [1, 1.15, 1],
      }),
    [vehicleBounce],
  );

  const watchingStar = twinkle && state.idx === 0;
  const vehicleRotate = useMemo(
    () =>
      vehicleIdle.interpolate({
        inputRange: [0, 0.25, 0.5, 0.75, 1],
        outputRange: watchingStar
          ? ["-3deg", "-6deg", "-10deg", "-6deg", "-3deg"]
          : ["-2deg", "0deg", "2deg", "0deg", "-2deg"],
      }),
    [vehicleIdle, watchingStar],
  );

  const vehicleFlourishRotate = useMemo(
    () =>
      vehicleFlourish.interpolate({
        inputRange: [0, 1],
        outputRange: ["0deg", "360deg"],
      }),
    [vehicleFlourish],
  );

  return (
    <View
      style={styles.stage}
      onLayout={(e) => {
        setSize({
          w: e.nativeEvent.layout.width,
          h: e.nativeEvent.layout.height,
        });
      }}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onPointerLeave={onPointerCancel}
      testID="musicbox-stage"
      accessibilityLabel={t(lang, "musicbox.stage")}
    >
      <ScrollingWorld scrollX={scrollX} scene={scene} />

      {twinkle && (
        <StarTrail
          width={size.w}
          height={size.h}
          taps={state.idx}
          idle={vehicleIdle}
          flight={flight}
        />
      )}
      <Pressable
        style={[StyleSheet.absoluteFill, focused && styles.focused]}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        pointerEvents="none"
        accessibilityRole="button"
        accessibilityLabel={t(lang, "musicbox.play")}
        onPress={() => doTap(size.w * 0.7, size.h * 0.55, 1)}
      />
      {burst && <TapBurst key={burst.id} x={burst.x} y={burst.y} />}
      <VehicleSprite
        travel={flight}
        reaction={vehicleBounce}
        scene={scene}
        translateY={vehicleTranslateY}
        scale={vehicleScale}
        rotate={vehicleRotate}
        flourishRotate={vehicleFlourishRotate}
      />

      {spawns.map((s) => (
        <SpawnedObject
          key={s.id}
          entry={s}
          scrollX={scrollX}
          onTapSpawn={onTapSpawn}
          lang={lang}
        />
      ))}

      {celebrate > 0 ? <Confetti key={celebrate} count={24} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  focused: { borderWidth: 4, borderColor: "#ffdb58", borderRadius: 12 },
  stage: {
    flex: 1,
    overflow: "hidden",
    borderRadius: 12,
    margin: 4,
    backgroundColor: "#1B1440",
  },
});
