import React, { useEffect, useRef } from "react";
import { Animated, Image, StyleSheet, Text, View } from "react-native";
import { MUSICBOX_IMAGES } from "../../assets/images";

// A dipper, in fractions of the stage. The seventh light closes the bowl.
const stars = [
  [0.32, 0.19],
  [0.41, 0.12],
  [0.49, 0.14],
  [0.57, 0.21],
  [0.65, 0.3],
  [0.77, 0.24],
  [0.8, 0.1],
];
const links = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6],
  [6, 3],
];

type TrailProps = {
  width: number;
  height: number;
  taps: number;
  idle: Animated.Value;
  flight?: Animated.AnimatedMultiplication<number>;
};

export function StarTrail({ width, height, taps, idle, flight }: TrailProps) {
  const count = taps ? ((taps - 1) % stars.length) + 1 : 0;
  const phrase = Math.floor(Math.max(0, taps - 1) / stars.length);
  const size = Math.min(40, width * 0.068, height * 0.095);
  const pulse = idle.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 1.45, 1],
  });
  return (
    <View
      pointerEvents="none"
      accessible={false}
      aria-hidden
      style={StyleSheet.absoluteFill}
    >
      {count === 7 &&
        links.map(([from, to]) => {
          const [x, y] = stars[from];
          const dx = (stars[to][0] - x) * width;
          const dy = (stars[to][1] - y) * height;
          const length = Math.hypot(dx, dy);
          return (
            <View
              key={from}
              testID="star-link"
              style={{
                position: "absolute",
                height: 3,
                width: length,
                backgroundColor: "#ffeb99",
                left: x * width + (dx - length) / 2,
                top: y * height + dy / 2,
                transform: [{ rotate: Math.atan2(dy, dx) + "rad" }],
              }}
            />
          );
        })}
      {stars.map(([x, y], i) => {
        const next = i === count;
        const lit = i < count;
        return (
          <Animated.View
            key={i}
            testID={lit ? "lit-star" : "waiting-star"}
            style={{
              position: "absolute",
              left: x * width - size / 2,
              top: y * height - size / 2,
              width: size,
              height: size,
              alignItems: "center",
              justifyContent: "center",
              transform: [{ scale: next ? pulse : lit ? 1 : 0.32 }],
            }}
          >
            <Text
              style={{
                fontSize: size,
                lineHeight: size * 1.2,
                color: lit ? "#ffda57" : "#fffbea",
                textShadowColor: "#ffb534",
                textShadowRadius: next || lit ? 12 : 3,
              }}
            >
              ★
            </Text>
          </Animated.View>
        );
      })}
      {Array.from({ length: Math.min(phrase, 3) }, (_, i) => (
        <Animated.View
          key={i}
          testID="flight-bird"
          style={{
            position: "absolute",
            left: width * (0.09 + 0.07 * i),
            top: height * (0.21 - 0.06 * i),
            transform: [
              { translateX: flight ?? 0 },
              {
                translateY: idle.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-12, 12],
                }),
              },
              {
                scaleY: idle.interpolate({
                  inputRange: [0, 0.25, 0.5, 0.75, 1],
                  outputRange: [1, 0.68, 1, 0.68, 1],
                }),
              },
            ],
          }}
        >
          <Image
            source={MUSICBOX_IMAGES["twinkle/obj_mid_bird"]}
            style={{
              width: size * 1.6,
              height: size * 1.6,
              transform: [{ scaleX: -1 }],
            }}
          />
        </Animated.View>
      ))}
    </View>
  );
}

export function TapBurst({ x, y }: { x: number; y: number }) {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 450,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [progress]);
  return (
    <Animated.View
      pointerEvents="none"
      aria-hidden
      style={{
        position: "absolute",
        left: x,
        top: y,
        zIndex: 15,
        opacity: progress.interpolate({
          inputRange: [0, 0.45, 1],
          outputRange: [1, 1, 0],
        }),
      }}
    >
      {Array.from({ length: 8 }, (_, i) => (
        <Animated.Text
          key={i}
          style={{
            position: "absolute",
            left: -11,
            top: -15,
            fontSize: 24,
            lineHeight: 30,
            color: i % 2 ? "#fff" : "#ffdd52",
            textShadowColor: "#d68722",
            textShadowRadius: 4,
            transform: [
              { rotate: i * 45 + "deg" },
              {
                translateY: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [12, i % 2 ? 55 : 80],
                }),
              },
            ],
          }}
        >
          ✦
        </Animated.Text>
      ))}
    </Animated.View>
  );
}
