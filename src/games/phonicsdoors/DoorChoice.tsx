import { PieceMark } from "../../components/PieceMark";
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, darken, fonts, shadows } from '../../theme';

const wood = ['#25a69d', '#df7956', '#9271d2'];
interface Props {
  label: string;
  index: number;
  width: number;
  height: number;
  state: 'closed' | 'wrong' | 'open';
  disabled: boolean;
  reducedMotion: boolean;
  onPress: () => void;
  children?: React.ReactNode;
}

export function DoorChoice({ label, index, state, disabled, onPress, width, height, reducedMotion, children }: Props) {
  const progress = useRef(new Animated.Value(0)).current;
  const open = state === 'open';
  const wrong = state === 'wrong';
  const color = wood[index];
  useEffect(() => {
    progress.setValue(0);
    if (state === 'closed') return;
    if (reducedMotion) { progress.setValue(1); return; }
    const anim = Animated.timing(progress, {
      toValue: 1, duration: open ? 300 : 250, useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [state, open, reducedMotion, progress]);

  return <Animated.View style={wrong && !reducedMotion && {
    transform: [{ translateX: progress.interpolate({
      inputRange: [0,.2,.4,.6,.8,1], outputRange: [0,-4,4,-4,4,0],
    }) }],
  }}>
    <Pressable testID={`door-${index}`} accessibilityLabel={label} accessibilityRole="button"
      onPress={onPress} disabled={disabled}
      style={[styles.frame, shadows.sticker, {
        width, height, borderTopLeftRadius: width/2, borderTopRightRadius: width/2,
        borderColor: wrong ? colors.red : darken(color, .35),
      }]}>
      {children}
      {[-1,1].map(side => <Animated.View key={side} style={[styles.panel, {
        backgroundColor: color, left: side < 0 ? 0 : '50%',
        transform: [{ translateX: open ? progress.interpolate({
          inputRange: [0,1], outputRange: [0,side*width/2],
        }) : 0 }],
      }]}>
        <View style={[styles.knob, side < 0 ? { right: 4 } : { left: 4 }]} />
      </Animated.View>)}
      <Text style={[styles.plaque, { fontSize: Math.min(46, width / 3, height / 4) },
        open && { fontSize: Math.min(24, height / 6), bottom: 2 }]}>{label}</Text>
    <PieceMark retry={wrong} solved={open} />
    </Pressable>
  </Animated.View>;
}

const styles = StyleSheet.create({
  frame: { backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center',
    borderRadius: 12, borderWidth: 5, overflow: 'hidden' },
  panel: { position: 'absolute', width: '50%', height: '100%', top: 0,
    borderWidth: 1, borderColor: '#ffffff66' },
  knob: { position: 'absolute', bottom: '15%', width: 13, height: 13, borderRadius: 7,
    backgroundColor: colors.gold, borderWidth: 2, borderColor: '#995f21' },
  plaque: { position: 'absolute', textAlign: 'center', backgroundColor: colors.paper,
    color: colors.ink, fontFamily: fonts.display, width: '90%', borderRadius: 12 },
});
