// SuitPicker.js
// Modal shown after the human plays a Jack, to name the next suit.

import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { SUITS, SUIT_SYMBOL, SUIT_NAME, isRedSuit } from '../game/deck';
import { colors, radius } from '../theme';

export default function SuitPicker({ visible, onPick, onCancel }) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <Animated.View entering={ZoomIn.springify()} style={styles.box}>
          <Text style={styles.title}>Choose the next suit</Text>
          <View style={styles.grid}>
            {SUITS.map((suit) => (
              <Pressable key={suit} style={styles.suit} onPress={() => onPick(suit)}>
                <Text
                  style={[styles.symbol, { color: isRedSuit(suit) ? colors.cardRed : colors.cardBlack }]}
                >
                  {SUIT_SYMBOL[suit]}
                </Text>
                <Text style={styles.suitName}>{SUIT_NAME[suit]}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={onCancel}>
            <Text style={styles.cancel}>Cancel</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5,6,20,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  box: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 20,
    width: '85%',
    maxWidth: 360,
    alignItems: 'center',
  },
  title: { color: colors.text, fontSize: 20, fontWeight: '800', marginBottom: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  suit: {
    width: 120,
    height: 100,
    margin: 6,
    backgroundColor: colors.cardFace,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbol: { fontSize: 42 },
  suitName: { color: colors.cardBlack, fontWeight: '700' },
  cancel: { color: colors.textMuted, marginTop: 14, fontWeight: '700' },
});
