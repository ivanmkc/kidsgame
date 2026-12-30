import React from "react";
import {
  Animated,
  Image,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { MUSICBOX_IMAGES } from "../../assets/images";
import { SceneDef } from "./scenes";
import { ZONE_PARALLAX_SPEEDS } from "./logic";

const STRIP = 1280;
const layers = [
  { key: "bg", speed: ZONE_PARALLAX_SPEEDS.sky, height: "100%" },
  { key: "mid", speed: ZONE_PARALLAX_SPEEDS.mid, height: "99%" },
  { key: "fg", speed: ZONE_PARALLAX_SPEEDS.ground, height: "58%" },
] as const;

interface Props {
  scrollX: Animated.Value;
  scene: SceneDef;
}

export const ScrollingWorld = React.memo(function ScrollingWorld({
  scrollX,
  scene,
}: Props) {
  // Cover crops each panorama. Mirror alternate copies so the same cropped
  // edge meets itself. Wrap only after a complete forward/backward pair.
  const copies =
    2 + Math.max(2, Math.ceil(useWindowDimensions().width / STRIP));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {layers.map(({ key, speed, height }) => {
        const offset = Animated.modulo(
          Animated.multiply(scrollX, speed),
          STRIP * 2,
        );
        return (
          <Animated.View
            key={key}
            style={{
              position: "absolute",
              left: 0,
              bottom: 0,
              height,
              width: STRIP * copies,
              flexDirection: "row",
              transform: [{ translateX: Animated.multiply(offset, -1) }],
            }}
          >
            {Array.from({ length: copies }, (_, i) => (
              <Image
                key={i}
                source={MUSICBOX_IMAGES[`${scene.id}/${key}`]}
                style={{
                  width: STRIP,
                  height: "100%",
                  transform: [{ scaleX: i % 2 ? -1 : 1 }],
                }}
                resizeMode="cover"
              />
            ))}
          </Animated.View>
        );
      })}
    </View>
  );
});
