import React from "react";
import { Animated, Image, StyleSheet } from "react-native";
import { MUSICBOX_IMAGES } from "../../assets/images";
import { SceneDef } from "./scenes";

interface Props {
  scene: SceneDef;
  reaction?: Animated.Value;
  travel?: Animated.AnimatedMultiplication<number>;
  translateY:
    Animated.AnimatedInterpolation<number> | Animated.AnimatedAddition<number>;
  scale: Animated.AnimatedInterpolation<number>;
  rotate?: Animated.AnimatedInterpolation<string>;
  flourishRotate?: Animated.AnimatedInterpolation<string>;
}

const VEHICLE_SIZE = 160;

export function VehicleSprite({
  scene,
  travel,
  reaction,
  translateY,
  scale,
  rotate,
  flourishRotate,
}: Props) {
  const src = MUSICBOX_IMAGES[`${scene.id}/vehicle`];
  const topPct = `${scene.vehicleY * 100}%`;

  const transforms: unknown[] = [
    {
      translateY:
        translateY as unknown as Animated.AnimatedInterpolation<number>,
    },
    ...(travel ? [{ translateX: travel }] : []),
    { scale },
  ];
  if (rotate) transforms.push({ rotate });
  if (flourishRotate) transforms.push({ rotate: flourishRotate });

  return (
    <Animated.View
      style={
        [
          styles.vehicle,
          {
            top: topPct as unknown as number,
            transform: transforms,
          },
        ] as unknown as Animated.WithAnimatedObject<
          import("react-native").ViewStyle
        >[]
      }
      pointerEvents="none"
      testID="musicbox-vehicle"
    >
      <Image source={src} style={styles.sprite} resizeMode="contain" />
      {travel && reaction && (
        <Animated.Text
          aria-hidden
          style={{
            position: "absolute",
            left: 108,
            top: 72,
            fontSize: 27,
            color: "#ff7390",
            textShadowColor: "#fff",
            textShadowRadius: 5,
            opacity: reaction.interpolate({
              inputRange: [0, 0.3, 0.8, 1],
              outputRange: [0, 1, 1, 0],
              extrapolate: "clamp",
            }),
            transform: [
              {
                translateY: reaction.interpolate({
                  inputRange: [0, 1],
                  outputRange: [12, -25],
                }),
              },
            ],
          }}
        >
          ♥
        </Animated.Text>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  vehicle: {
    position: "absolute",
    left: "12%" as unknown as number,
    zIndex: 5,
    alignItems: "center",
  },
  sprite: {
    width: VEHICLE_SIZE,
    height: VEHICLE_SIZE,
  },
});
