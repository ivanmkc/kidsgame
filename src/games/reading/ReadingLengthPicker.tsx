import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Lang } from '../../lang';
import { t } from '../../i18n';
import { colors, fonts } from '../../theme';
import type { LetterCount } from './types';

export function ReadingLengthPicker({
  value,
  onChange,
  lang,
}: {
  value: LetterCount;
  onChange: (n: LetterCount) => void;
  lang: Lang;
}) {
  return (
    <View
      style={{
        alignItems: 'center',
        gap: 6,
        maxWidth: 460,
        marginTop: 14,
        padding: 9,
        backgroundColor: colors.paper,
        borderRadius: 24,
      }}
    >
      <View
        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}
      >
        <Text style={{ fontFamily: fonts.displayMed, color: colors.ink, fontSize: 19 }}>
          {t(lang, 'reading.length')}
        </Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {([1, 2, 3] as const).map((n) => (
            <Pressable
              key={n}
              testID={`reading-count-${n}`}
              accessibilityRole="button"
              aria-pressed={value === n} accessibilityState={{ selected: value === n }}
              accessibilityLabel={`${t(lang, 'reading.length')} ${n}`}
              onPress={() => onChange(n)}
              style={{
                width: 46,
                height: 46,
                borderRadius: 18,
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: value === n ? colors.ink : colors.card,
              }}
            >
              <Text
                style={{ fontFamily: fonts.display, fontSize: 21, color: value === n ? colors.card : colors.ink }}
              >
                {n}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <Text style={{ fontFamily: fonts.body, color: colors.inkSoft, textAlign: 'center' }}>
        {t(lang, 'reading.scope')}
      </Text>
    </View>
  );
}
