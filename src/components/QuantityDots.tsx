import React from 'react';
import { StyleSheet, View } from 'react-native';

// Preserve the numeral as the sole accessible label. A break after five
// lets a learner recognize six as a group of five and one more.
export function QuantityDots({ value }: { value: number }) {
  if (value <= 0 || value > 10) return null;
  return (
    <View pointerEvents="none" aria-hidden style={styles.row}>
      {Array.from({ length: value }, (_, i) => (
        <View key={i} style={[styles.dot, i === 5 && styles.break]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { position: 'absolute', bottom: 6, flexDirection: 'row', gap: 2 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#185c56' },
  break: { marginLeft: 3 },
});
