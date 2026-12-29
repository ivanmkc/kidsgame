import React from 'react';
import { Animated, View } from 'react-native';
import { colors, darken } from '../../theme';

const palettes = ['#37cbb1', '#ff7b74', '#69afea'];

// A 100-unit puppet. Arms pivot separately from the body. The face, head and
// feet always have the same anchors, including the static and menu poses.
export function Monster({ size, index, dance, hair }: {
  size: number; index: number; dance?: Animated.Value; hair?: Animated.Value;
}) {
  const u = size / 100;
  const coat = palettes[index % palettes.length];
  const edge = darken(coat, .33);
  const oval = (x: number, y: number, w: number, h: number, backgroundColor: string) => ({
    position: 'absolute' as const, left: x*u, top: y*u, width: w*u, height: h*u,
    borderRadius: Math.max(w, h)*u/2, backgroundColor,
  });
  return <View style={{ width: size, height: size }} pointerEvents="none">
    {[-1, 1].map(side => <React.Fragment key={side}>
      <View style={{ ...oval(42 + side*17, 12, 16, 24, '#ffd16a'),
        borderTopLeftRadius: u, transform: [{ rotate: `${side*29}deg` }] }} />
      <View style={oval(38 + side*17, 78, 24, 15, edge)} />
      <Animated.View style={{
        ...oval(36 + side*32, 56, 28, 14, edge),
        transform: [{ rotate: dance ? dance.interpolate({
          inputRange: [0,.2,.35,.5,.65,.8,1],
          outputRange: [20,-60,20,-60,20,-60,20].map(d => `${d*side}deg`),
        }) : `${side*20}deg` }],
      }} />
    </React.Fragment>)}
    <View style={{ ...oval(15, 21, 70, 66, coat), borderWidth: 2*u, borderColor: edge }} />
    <View style={{ ...oval(33, 65, 34, 18, '#fff6d9'), opacity: .8 }} />
    {[-1, 1].map(side => <React.Fragment key={side}>
      <View style={oval(39+side*12, 33, 22, 22, '#fff')} />
      <View style={oval(43+side*11, 37, 14, 16, colors.ink)} />
      <View style={oval(45+side*11, 39, 5, 5, '#fff')} />
      <View style={oval(44+side*23, 54, 12, 6, '#ffadaa')} />
    </React.Fragment>)}
    <View style={{ ...oval(41, 54, 18, 8, colors.ink), borderTopLeftRadius: 2*u,
      borderTopRightRadius: 2*u, overflow: 'hidden' }}>
      <View style={oval(3, 4, 12, 7, '#ff98a0')} />
    </View>
    {hair && <Animated.View style={{
      ...oval(32, 4, 36, 25, 'transparent'),
      transform: [{ scale: hair.interpolate({ inputRange: [0,.3,.5,1], outputRange: [0,1.2,1,1] }) }],
    }}>
      {[-1,0,1].map(i => <View key={i} style={{
        ...oval(11+i*10, Math.abs(i)*3, 14, 23, i ? '#a773df' : '#6d46af'),
        transform: [{ rotate: `${i*38}deg` }],
      }} />)}
    </Animated.View>}
  </View>;
}
