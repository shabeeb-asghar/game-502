// OpponentSeat.js
// Shows a computer player: name, number of cards, total score.
// The player whose turn it is pulses (react-native-reanimated withRepeat).

import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  cancelAnimation,
} from 'react-native-reanimated';
import { CardBack } from './PlayingCard';
import { colors, radius } from '../theme';
import { ELIMINATION_SCORE } from '../game/engine';

export default function OpponentSeat({ player, isTurn }) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (isTurn) {
      pulse.value = withRepeat(withTiming(1.08, { duration: 500 }), -1, true);
    } else {
      cancelAnimation(pulse);
      pulse.value = withTiming(1);
    }
  }, [isTurn]);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const shown = Math.min(player.hand.length, 6);

  return (
    <Animated.View
      style={[
        styles.seat,
        isTurn && styles.turn,
        player.eliminated && styles.out,
        animatedStyle,
      ]}
    >
      <Text style={styles.name} numberOfLines={1}>
        {player.name}
      </Text>
      {player.eliminated ? (
        <Text style={styles.outText}>OUT</Text>
      ) : (
        <View style={styles.cards}>
          {Array.from({ length: shown }).map((_, i) => (
            <CardBack key={i} size="sm" style={{ marginLeft: i === 0 ? 0 : -16 }} />
          ))}
          <Text style={styles.count}>{player.hand.length}</Text>
        </View>
      )}
      <Text style={[styles.score, player.score >= ELIMINATION_SCORE * 0.8 && styles.danger]}>
        {player.score} pts
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  seat: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignItems: 'center',
    minWidth: 96,
    borderWidth: 2,
    borderColor: 'transparent',
    margin: 4,
  },
  turn: { borderColor: colors.primary },
  out: { opacity: 0.4 },
  name: { color: colors.text, fontWeight: '700', fontSize: 13, maxWidth: 90 },
  cards: { flexDirection: 'row', alignItems: 'center', marginVertical: 6, height: 38 },
  count: { color: colors.textMuted, marginLeft: 6, fontWeight: '700' },
  outText: { color: colors.danger, fontWeight: '900', marginVertical: 14 },
  score: { color: colors.accent, fontSize: 12, fontWeight: '700' },
  danger: { color: colors.danger },
});
