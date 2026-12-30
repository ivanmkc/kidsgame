import React from 'react';
import { View } from 'react-native';
import { ReadingBoardProps, ReadingScreen } from '../reading/ReadingScreen';
import { ReadingReward } from '../reading/ReadingReward';
import type { ReadingGameProps } from '../reading/types';
import { DoorChoice } from './DoorChoice';

function doors({ state, choose, rewardDone, width, height, reducedMotion }: ReadingBoardProps) {
  const { round, phase, wrongIndex } = state;
  const doorWidth = Math.max(88, Math.min(208, (width - 40) / 3, (height - 165) / 1.45));
  const doorHeight = doorWidth * 1.45;
  return <View style={{ flexDirection: 'row', gap: 10 }}>
    {round.options.map((word, index) => {
      const open = phase === 'reward' && index === round.answerIndex;
      return <DoorChoice key={`${round.id}-${index}`} label={word}
        width={doorWidth} height={doorHeight} reducedMotion={reducedMotion}
        state={open ? 'open' : wrongIndex === index ? 'wrong' : 'closed'}
        index={index} onPress={() => choose(index)} disabled={phase !== 'choosing'}>
        {open && <ReadingReward key={round.id} door roundId={round.id} size={doorWidth*.86}
          onComplete={rewardDone} reducedMotion={reducedMotion} />}
      </DoorChoice>;
    })}
  </View>;
}

export function PhonicsDoorsGame(props: ReadingGameProps) {
  return <ReadingScreen {...props} mode="doors" board={doors} />;
}
