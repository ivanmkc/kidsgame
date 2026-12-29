import React, { useEffect, useRef } from 'react';
import { Animated, Image, View } from 'react-native';
import { SPOTIT_ICONS } from '../../assets/images';
import { colors } from '../../theme';
import { Monster } from './Monster';

const animals = ['cat', 'frog', 'rabbit'] as const;
const kinds = ['dance', 'bubbles', 'hair'] as const;
const doors = [3, 4, 0, 5, 1, 2];
export const REWARD_MS = 1600;

export function ReadingReward({ roundId, size, reducedMotion, onComplete, door = false }: {
  roundId: number; size: number; reducedMotion: boolean; onComplete: () => void; door?: boolean;
}) {
  const progress = useRef(new Animated.Value(0)).current;
  const kind = kinds[roundId % 3];
  const character = door ? doors[roundId % 6] : roundId % 3;
  useEffect(() => {
    let live = true;
    const finish = () => {
      if (!live) return;
      live = false;
      onComplete();
    };
    const delay = door && !reducedMotion ? 300 : 0;
    const animation = Animated.timing(progress, {
      toValue: 1, duration: reducedMotion ? 150 : REWARD_MS,
      useNativeDriver: true, delay,
    });
    // Some renderers complete synchronously. Give the word its full reading
    // time even then, and advance on the deadline if the callback is lost.
    let elapsed = false;
    let completed = reducedMotion;
    const hold = setTimeout(() => {
      elapsed = true;
      if (completed) finish();
    }, REWARD_MS + delay);
    const deadline = setTimeout(finish, 2000 + delay);
    animation.start(({ finished }) => {
      if (!finished) return;
      completed = true;
      if (elapsed) finish();
    });
    return () => {
      live = false;
      clearTimeout(hold);
      clearTimeout(deadline);
      animation.stop();
    };
  }, [progress, reducedMotion, door, onComplete]);

  const animate = !reducedMotion;
  const dance = animate && kind === 'dance';
  const inputRange = [0,.18,.31,.47,.61,.79,1];
  const unit = size / 100;
  const lift = progress.interpolate({ inputRange, outputRange: [0,-7,0,-9,0,-7,0].map(y => y*unit) });
  const turn = progress.interpolate({ inputRange, outputRange: ['0deg','-8deg','0deg','8deg','0deg','-8deg','0deg'] });
  const squash = progress.interpolate({ inputRange, outputRange: [1,1.03,.94,1.04,.94,1.03,1] });
  return <View testID="reading-reward" style={{ width: size, height: size }} pointerEvents="none">
    <Animated.View style={{
      opacity: reducedMotion ? progress : 1,
      transform: dance ? [{ translateY: lift }, { rotate: turn }, { scaleY: squash }]
        : animate && kind === 'hair' ? [{ rotate: turn }] : [],
    }}>
      {character < 3
        ? <Monster index={character} size={size} dance={dance ? progress : undefined}
            hair={kind === 'hair' && animate ? progress : undefined} />
        : <Image source={SPOTIT_ICONS[animals[character-3]]} style={{ width: size, height: size }} resizeMode="contain" />}
    </Animated.View>
    {animate && kind === 'bubbles' && [-24,12,28,-10,4].map((dx, i) => {
      const start = .095*i;
      const times = [start, start+.12, start+.37, start+.58];
      const d = (9 + i*2)*unit;
      return <Animated.View key={dx} style={{
        position: 'absolute', left: size/2 - d/2, top: size*.54, width: d, height: d,
        borderRadius: d/2, borderWidth: 2, borderColor: colors.card, backgroundColor: '#80ceefaa',
        opacity: progress.interpolate({ inputRange: times, outputRange: [0,1,1,0], extrapolate: 'clamp' }),
        transform: [
          { translateX: progress.interpolate({ inputRange: times, outputRange: [0,dx*.5,dx,dx*.7].map(x=>x*unit) }) },
          { translateY: progress.interpolate({ inputRange: times, outputRange: [0,-15,-35,-55].map(y=>y*unit) }) },
        ],
      }} />;
    })}
  </View>;
}
