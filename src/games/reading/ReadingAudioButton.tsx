import React, { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { Lang } from '../../lang';
import { t } from '../../i18n';
import { isMuted, setMuted } from '../../sound';
import { colors, fonts, shadows } from '../../theme';

export function ReadingAudioButton({ lang, replay, disabled }: {
  lang: Lang; replay: () => void; disabled: boolean;
}) {
  const [muted, update] = useState(isMuted);
  const label = t(lang, muted ? 'reading.unmute' : 'reading.again');
  return <Pressable accessibilityRole="button" accessibilityLabel={label} testID="reading-replay"
    disabled={disabled} style={[shadows.soft, {
      alignSelf: 'center', justifyContent: 'center', minHeight: 50, borderRadius: 28,
      backgroundColor: muted ? colors.gold : colors.card, paddingHorizontal: 24, opacity: disabled ? .55 : 1,
    }]}
    onPress={() => {
      if (muted) { setMuted(false); update(false); }
      replay();
    }}>
    <Text style={{ fontFamily: fonts.displayMed, fontSize: 20, color: colors.ink }}>🔊 {label}</Text>
  </Pressable>;
}
