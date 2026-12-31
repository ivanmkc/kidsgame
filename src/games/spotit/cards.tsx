import { prefersReducedMotion } from "../../motion";
import { PieceMark } from "../../components/PieceMark";
import React, { useEffect, useRef } from 'react';
import { Animated, Image, Pressable, StyleSheet, View } from 'react-native';
import { SPOTIT_ICONS } from '../../assets/images';
import { SparkleBurst } from '../../components/Sparkles';
import { manifest } from '../../manifest';
import { Rng } from '../../rng';
import { colors, shadows } from '../../theme';
import { Lang } from '../../lang';
import { Card, symbolLabel } from './logic';

// Classic Dobble layout: one icon in the middle, five in a ring, each with
// its own size + tilt so cards feel hand-scattered.
export interface Slot {
  cx: number;
  cy: number;
  size: number;
  rot: number;
}

export function layoutSlots(rng: Rng, count = 6): Slot[] {
  if (count <= 0) return [];
  const slots: Slot[] = [{ cx: 0.5, cy: 0.5, size: 0.24 + rng() * 0.06, rot: (rng() - 0.5) * 50 }];
  const ringCount = count - 1;
  const startAngle = rng() * Math.PI * 2;
  for (let i = 0; i < ringCount; i++) {
    const a = startAngle + (i * Math.PI * 2) / ringCount;
    const r = 0.285 + rng() * 0.03;
    slots.push({
      cx: 0.5 + Math.cos(a) * r,
      cy: 0.5 + Math.sin(a) * r,
      size: 0.18 + rng() * 0.07,
      rot: (rng() - 0.5) * 60,
    });
  }
  return slots;
}

export function DealIn({ from, children }: { from: number; children: React.ReactNode }) {
  const t = useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    if (prefersReducedMotion()) { t.setValue(1); return; }
    Animated.spring(t, { toValue: 1, friction: 7, useNativeDriver: true }).start();
  }, [t]);
  return (
    <Animated.View
      style={{
        opacity: t,
        transform: [
          { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [from * 60, 0] }) },
          { rotate: t.interpolate({ inputRange: [0, 1], outputRange: [`${from * 7}deg`, '0deg'] }) },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

// The full ring is too tight on a phone. Keep the random symbol order
// and tilt but deal in short rows when the centre would crowd its peers.
export function dealSlots(slots: Slot[], diameter: number) {
  const inner = diameter - 10;
  const compact = inner < 268;
  const positions = slots.map(({ cx, cy, rot, size }, i) => {
    const rows = Math.ceil(slots.length / 2);
    const single = slots.length % 2 && i === slots.length - 1;
    return {
      x: compact ? inner / 2 + (single ? 0 : i % 2 ? 1 : -1) * Math.max(26, inner * 0.165) : cx * inner,
      y: compact ? inner / 2 + (Math.floor(i/2) - (rows - 1)/2) * Math.max(52, inner * 0.315) : cy * inner,
      rot, ideal: compact ? inner * 0.28 : size * inner,
    };
  });
  return positions.map(({ x, y, ideal, rot }, i) => {
    const nearest = Math.min(...positions.map((p, j) =>
      i === j ? Infinity : Math.max(Math.abs(p.x-x), Math.abs(p.y-y))));
    const side = Math.max(44, Math.floor(Math.min(ideal, nearest - 8)));
    return {left: x - side/2, top: y - side/2, size: side, rot};
  });
}

export function SpotCard({
  card, slots, size, onTap, wrongFlash, tint, testIDPrefix, disabled, hintSymbol, lang = 'en',
}: {
  card: Card;
  slots: Slot[];
  size: number;
  onTap: (s: number) => void;
  wrongFlash: number | null;
  tint: string;
  testIDPrefix: string;
  disabled?: boolean;
  hintSymbol?: number | null;
  lang?: Lang;
}) {
  const placements = dealSlots(slots, size);
  return (
    <View nativeID={`disc-${testIDPrefix}`} style={[styles.card, shadows.sticker, { width: size, height: size, borderRadius: size / 2, borderColor: tint }]}>
      <View pointerEvents="none" style={{position:"absolute",top:4,left:4,right:4,bottom:4,borderRadius:size/2,borderWidth:2,borderStyle:"dashed",borderColor:tint,opacity:.5}}/>
      {card.map((sym, i) => {
        const slot = placements[i];
        return (
          <SymbolButton
            key={sym}
            iconName={manifest.spotit.icons[sym]}
            wrong={wrongFlash === sym}
            onTap={() => onTap(sym)}
            testID={`${testIDPrefix}-symbol-${sym}`}
            left={slot.left}
            top={slot.top}
            size={slot.size}
            rot={slot.rot}
            disabled={disabled}
            hinted={hintSymbol === sym}
            lang={lang}
          />
        );
      })}
    </View>
  );
}

export function SymbolButton({
  iconName, wrong, onTap, testID, left, top, size, rot, disabled, hinted, lang = 'en',
}: {
  iconName: string;
  wrong: boolean;
  onTap: () => void;
  testID: string;
  left: number;
  top: number;
  size: number;
  rot: number;
  disabled?: boolean;
  hinted?: boolean;
  lang?: Lang;
}) {
  const pad = Math.max(0, 44 - size) / 2;
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!hinted || prefersReducedMotion()) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.18, duration: 380, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 380, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => { loop.stop(); scale.setValue(1); };
  }, [hinted, scale]);
  const press = () => {
    if (!prefersReducedMotion()) Animated.sequence([
      Animated.timing(scale, { toValue: 0.8, duration: 70, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 4 }),
    ]).start();
    onTap();
  };
  return (
    <Pressable
      onPress={press}
      disabled={disabled}
      testID={testID}
      hitSlop={pad}
      accessibilityLabel={symbolLabel(iconName, lang)}
      accessibilityRole="button"
      style={{ position: 'absolute', left, top, width: size, height: size }}
    >
      <Animated.View
        style={[
          styles.symbol,
          hinted && {borderWidth: 3, borderColor: "#126364"},
          wrong && styles.wrong,
          { transform: [{ scale }, { rotate: `${rot}deg` }] },
        ]}
      >
        <Image source={SPOTIT_ICONS[iconName]} style={{ position: 'absolute', top: '9%', left: '9%', width: '82%', height: '82%' }} resizeMode="contain" />
        {hinted ? <SparkleBurst trigger={`hint-${iconName}`} count={5} size={12} /> : null}
      </Animated.View>
      <PieceMark retry={wrong} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.paper,
    borderWidth: 5,
  },
  symbol: { flex: 1, borderRadius: 999 },
  wrong: { backgroundColor: 'rgba(232,86,79,0.35)' },
});
