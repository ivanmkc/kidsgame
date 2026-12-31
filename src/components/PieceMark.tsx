import React from "react";
import { View } from "react-native";
import { Mark } from "./Storybook";

// A pressed answer gets a result. Only a persistent selection gets a check.
// Keep the symbol outside text flow so the toy never shifts under a finger.
export function PieceMark({retry, solved, chosen, corner}: {
  corner?: boolean;
  retry?: boolean;
  solved?: boolean;
  chosen?: boolean;
}) {
  if (!retry && !solved && !chosen) return null;
  return (
    <View pointerEvents="none" aria-hidden style={{
      position: "absolute", top: corner ? -6 : 1, right: corner ? -6 : 1, zIndex: 4,
      alignItems: "center", justifyContent: "center",
      width: 24, height: 24, borderRadius: 12, borderWidth: 2,
      borderColor: "#fffdf7", backgroundColor: retry ? "#963d20" : solved ? "#126364" : "#174274",
    }}>
      <Mark name={retry ? "replay" : solved ? "star" : "check"} color="#fffdf7" size={16} />
    </View>
  );
}
