import React, { useEffect } from "react";
import {
  Platform,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
} from "react-native";
import { GameShell } from "../../components/GameShell";
import { Lang, useLangEpoch } from "../../lang";
import { t, UIKey } from "../../i18n";
import { say } from "../../sound";
import { MUSICBOX_IMAGES } from "../../assets/images";
import { colors, fonts, shadows } from "../../theme";
import { Difficulty, settingsFor } from "../../difficulty";
import { SCENES, sceneById } from "./scenes";
import { SkySong } from "./SkySong";
import { JourneyScene } from "./JourneyScene";

// Sago-Mini-style music box v2: a horizontally-scrolling journey where every
// tap plays the next melody note, scrolls the world, and spawns a visual
// object. No progress bar, no win state — the melody and landscape loop
// seamlessly. The kid owns the tempo and fills the world with art.

interface Props {
  onHome: () => void;
  difficulty?: Difficulty;
  sceneId?: string;
  onPickScene: (id: string) => void;
  onBackToPicker: () => void;
  lang: Lang;
}

export function MusicBoxGame({
  onHome,
  difficulty = "medium",
  sceneId,
  onPickScene,
  onBackToPicker,
  lang,
}: Props) {
  const { isValid } = useLangEpoch(lang);
  const scene = sceneId ? sceneById(sceneId) : undefined;
  const settings = settingsFor(difficulty);

  const free = settings.musicboxFreePlay && scene?.id !== "twinkle";
  useEffect(() => {
    if (isValid()) {
      if (scene) {
        say(t(lang, free ? "musicbox.introFree" : "musicbox.intro"));
      } else {
        say(t(lang, "shell.musicbox.subPicker"));
      }
    }
  }, [lang, scene?.id, free]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!scene) {
    return (
      <GameShell
        title={t(lang, "shell.musicbox.title")}
        subtitle={t(lang, "shell.musicbox.subPicker")}
        onBack={onHome}
        lang={lang}
      >
        <ScrollView
          testID="musicbox-picker-scroll"
          style={{ flex: 1 }}
          contentContainerStyle={styles.pickerWrap}
        >
          {SCENES.map((s) => {
            const pickerSrc = MUSICBOX_IMAGES[`${s.id}/picker`];
            return (
              <Pressable
                key={s.id}
                onPress={() => onPickScene(s.id)}
                testID={`scene-pick-${s.id}`}
                accessibilityRole="button"
                accessibilityLabel={t(lang, `song.${s.songId}` as UIKey)}
                style={({ pressed }) => [
                  styles.charCard,
                  pressed && styles.charPressed,
                ]}
              >
                <Image
                  source={pickerSrc}
                  style={styles.charPortrait}
                  resizeMode="contain"
                />
                <Text style={styles.charLabel}>
                  {t(lang, `song.${s.songId}` as UIKey)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </GameShell>
    );
  }

  if (scene.id === "twinkle" && Platform.OS === "web") {
    return (
      <SkySong
        lang={lang}
        back={onBackToPicker}
        rich={settings.musicboxChords}
      />
    );
  }

  return (
    <GameShell
      title={t(lang, `song.${scene.songId}` as UIKey)}
      subtitle={t(lang, free ? "musicbox.introFree" : "musicbox.intro")}
      onBack={onBackToPicker}
      backKind="picker"
      lang={lang}
    >
      <JourneyScene
        scene={scene}
        freePlay={free}
        richChords={settings.musicboxChords}
        lang={lang}
      />
    </GameShell>
  );
}

const styles = StyleSheet.create({
  pickerWrap: {
    flexGrow: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 24,
    padding: 24,
    flexWrap: "wrap",
  },
  charCard: {
    width: 200,
    height: 260,
    borderRadius: 28,
    backgroundColor: colors.paper,
    borderWidth: 3,
    borderColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    ...shadows.lifted,
  },
  charPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.95 }],
  },
  charPortrait: {
    width: 140,
    height: 160,
  },
  charLabel: {
    fontFamily: fonts.displayMed,
    fontSize: 15,
    color: colors.inkSoft,
    textAlign: "center",
  },
});
