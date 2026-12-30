import React, { ReactNode, useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { GameShell, ScoreChip } from '../../components/GameShell';
import { WinOverlay } from '../../components/WinOverlay';
import { t } from '../../i18n';
import { prefersReducedMotion } from '../../motion';
import { isMuted } from '../../sound';
import { colors, fonts } from '../../theme';
import { ReadingAudioButton } from './ReadingAudioButton';
import { ROUNDS } from './session';
import type { ReadingGameProps, ReadingMode } from './types';
import { useReadingSession } from './useReadingSession';

export type ReadingBoardProps = ReturnType<typeof useReadingSession> & {
  width: number; height: number; reducedMotion: boolean;
};

export function ReadingScreen({ lang, letterCount, onHome, mode, board }: ReadingGameProps & {
  mode: ReadingMode; board: (props: ReadingBoardProps) => ReactNode;
}) {
  const [quiet, setQuiet] = useState(isMuted);
  const controller = useReadingSession(letterCount, mode);
  const { state, replay, restart } = controller;
  const { width, height } = useWindowDimensions();
  const doors = mode === 'doors';
  const compact = height < 510 || (!doors && height < 700);
  return <GameShell lang={lang} title={t(lang, doors ? 'card.phonicsdoors.title' : 'card.missingletter.title')}
    subtitle={t(lang, quiet ? 'quiet.letters' : 'reading.english')} onBack={onHome}
    right={<ScoreChip label={`★ ${state.solved} / ${ROUNDS}`} testID="reading-score" />}>
    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: compact ? 4 : 20 }}>
      <View testID="reading-round" style={{ alignItems: 'center', gap: compact ? 8 : 22 }}>
        {!compact && !quiet && <Text style={{ color: colors.inkSoft, fontFamily: fonts.body, fontSize: 19, textAlign: 'center' }}>
          {t(lang, doors ? 'card.phonicsdoors.blurb' : 'card.missingletter.blurb')}
        </Text>}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {(quiet || controller.showModel) && <Text testID="reading-model" style={{
            fontSize: compact ? 28 : 36, fontFamily: fonts.display, color: colors.ink,
          }}>{state.round.target}</Text>}
          <ReadingAudioButton lang={lang} replay={replay} disabled={state.phase !== 'choosing'}
            muted={quiet} onEnable={() => setQuiet(false)} />
        </View>
        {board({ ...controller, width, height, reducedMotion: prefersReducedMotion() })}
      </View>
    </ScrollView>
    <WinOverlay visible={state.phase === 'won'} message={t(lang, 'reading.win')}
      lang={lang} onHome={onHome} onNext={restart} nextLabel={t(lang, 'overlay.playAgain')} />
  </GameShell>;
}
