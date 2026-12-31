import React, { createContext, useContext, useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Mark } from './Storybook';
import { Playroom } from './Playroom';
import { prefersReducedMotion } from '../motion';
import { FeedbackChip } from './Feedback';
import { sfx } from '../sound';
import { Lang, LANGS } from '../lang';
import { t } from '../i18n';
import { colors, fonts, shadows } from '../theme';

// App wraps the game-routing layer in a provider; GameShell consumes.
// Context (not prop-drilling) so 19 games don't have to relay a callback
// they never touch — mirrors how the home menu's own chip cycles.
export const LangContext = createContext<{
  lang: Lang;
  onCycle: () => void;
  game?: string;
} | null>(null);

interface Props {
  title: string;
  subtitle?: string;
  backKind?: 'menu' | 'picker'; // 🏠 to game menu vs ⬅️ back to level picker
  onBack: () => void;
  right?: React.ReactNode;
  children: React.ReactNode;
  /** Threaded to header FeedbackChip so the modal follows UI language. */
  lang?: Lang;
}

export function GameShell({
  title,
  subtitle,
  onBack,
  right,
  children,
  backKind = 'menu',
  lang = 'en',
}: Props) {
  const langCtx = useContext(LangContext);
  const { width, height } = useWindowDimensions();
  const small = width < 760;
  const short = height < 480;
  return (
    <View nativeID={`play-${langCtx?.game ?? "game"}`} style={styles.root}>
      <Playroom game={langCtx?.game ?? ""} />
      <View
        testID="game-banner"
        style={[
          styles.header,
          shadows.soft,
          small && { paddingHorizontal: 7, gap: 6, marginHorizontal: 7 },
          short && { marginTop: 3, paddingVertical: 3 },
        ]}
      >
        <Pressable
          onPress={() => {
            sfx.tap();
            onBack();
          }}
          style={({ pressed }) => [
            styles.back,
            backKind === 'picker' && { minWidth: 58 },
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={t(
            lang,
            backKind === 'picker' ? 'a11y.backPicker' : 'a11y.backMenu',
          )}
          testID="back-button"
        >
          <Mark
            name={backKind === 'picker' ? 'back' : 'home'}
            color="white"
            size={backKind === 'picker' ? 18 : 24}
          />
          {backKind === 'picker' ? (
            <Text style={styles.backLabel}>{t(lang, 'shell.levels')}</Text>
          ) : null}
        </Pressable>
        <View nativeID="play-title" style={[styles.titles, { minWidth: small ? 116 : 210 }]}>
          <Text
            accessibilityRole="header"
            style={[styles.title, small && { fontSize: 18, lineHeight: 21 }]}
            numberOfLines={2}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[
                styles.subtitle,
                small && { fontSize: 13, lineHeight: 16 },
              ]}
              >
              {subtitle}
            </Text>
          ) : null}
        </View>
        {(!small || short) && right ? (
          <View nativeID="play-score" style={styles.right}>{right}</View>
        ) : null}
        {langCtx ? (
          <LangCycleChip lang={langCtx.lang} onCycle={langCtx.onCycle} />
        ) : null}
        <FeedbackChip compact lang={lang} />
        {small && !short && right ? (
          <View nativeID="play-score"
            style={[styles.right, { width: '100%', justifyContent: 'center' }]}
          >
            {right}
          </View>
        ) : null}
      </View>
      {children}
    </View>
  );
}

// Compact language control. Tap cycles
// through en→ja→cmn→yue exactly like the home-menu chip.
function LangCycleChip({ lang, onCycle }: { lang: Lang; onCycle: () => void }) {
  const meta = LANGS.find((l) => l.id === lang);
  return (
    <Pressable
      onPress={onCycle}
      testID="lang-cycle"
      accessibilityRole="button"
      accessibilityLabel={t(lang, 'a11y.langCycle', {
        name: meta?.label ?? '',
      })}
      style={({ pressed }) => [styles.langChip, pressed && { opacity: 0.75 }]}
    >
      <Mark name="globe" size={19} />
      <Text style={styles.langChipText}>
        {lang === 'en' ? 'EN' : meta?.label}
      </Text>
    </Pressable>
  );
}

export function ScoreChip({
  label,
  testID,
  compact = false,
}: {
  label: string;
  testID?: string;
  compact?: boolean;
}) {
  const pulse = useRef(new Animated.Value(1)).current;
  const prev = useRef(label);
  useEffect(() => {
    if (prev.current !== label) {
      prev.current = label;
      if (prefersReducedMotion()) return;
      pulse.setValue(1.12);
      Animated.spring(pulse, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }).start();
    }
  }, [label, pulse]);
  const progress = label.match(/(\d+)\s*\/\s*(\d+)/);
  const fraction = progress
    ? Math.min(1, Number(progress[1]) / Math.max(1, Number(progress[2])))
    : 0;
  return (
    <Animated.View nativeID="round-counter" accessibilityLiveRegion="polite"
      style={[
        styles.chip,
        compact && { paddingHorizontal: 8 },
        { transform: [{ scale: pulse }] },
      ]}
    >
      {progress && !compact && (
        <View nativeID="round-track" style={styles.track}>
          <View style={[styles.fill, { width: `${fraction * 100}%` }]} />
          {Array.from({ length: Math.min(12, Number(progress[2]))-1 }, (_,i) => <View key={i} style={{position:'absolute', left:`${100*(i+1)/Math.min(12,Number(progress[2]))}%`, top:0, bottom:0, width:2, backgroundColor:'#fff3cd'}}/>)}
        </View>
      )}
      <Text style={styles.chipText} testID={testID}>
        {label}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // small bottom air: real Android Chrome overlays the URL bar over the
  // last ~10px until scroll — keep gameplay rows off the very edge
  root: { flex: 1, backgroundColor: colors.bg, paddingBottom: 10 },
  header: {
    marginTop: 12,
    marginHorizontal: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fffdf5f5',
    borderRadius: 30,
    flexWrap: 'wrap',
    gap: 12,
    rowGap: 4,
  },
  back: {
    minWidth: 48,
    minHeight: 48,
    borderRadius: 24,
    backgroundColor: '#176e66',
    borderBottomWidth: 3,
    borderBottomColor: '#13534c',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  backLabel: { fontFamily: fonts.displayMed, color: 'white', fontSize: 11 },
  pressed: { transform: [{ scale: 0.94 }] },
  titles: { flex: 1, justifyContent: 'center' },
  title: {
    fontFamily: fonts.display,
    fontSize: 24,
    lineHeight: 27,
    color: colors.ink,
  },
  subtitle: {
    fontFamily: fonts.body,
    color: colors.inkSoft,
    fontSize: 15,
    lineHeight: 20,
  },
  right: {
    flexDirection: 'row',
    gap: 8,
    maxWidth: '100%',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: '#ffedbc',
    borderRadius: 22,
  },
  chipText: {
    fontFamily: fonts.display,
    color: '#64441c',
    fontSize: 16,
    lineHeight: 20,
  },
  track: {
    width: 68,
    height: 9,
    borderRadius: 7,
    backgroundColor: '#e8ce95',
    overflow: 'hidden',
  },
  fill: { height: 9, backgroundColor: '#148779', borderRadius: 7 },
  langChip: {
    backgroundColor: '#e7f1ec',
    minWidth: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langChipText: {
    fontFamily: fonts.display,
    fontSize: 10,
    lineHeight: 12,
    color: colors.ink,
  },
});
