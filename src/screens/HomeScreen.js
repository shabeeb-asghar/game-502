// HomeScreen.js
// Start screen: enter your name, choose how many computer opponents (1–5),
// start a game, or open the score history.

import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, KeyboardAvoidingView, Platform } from 'react-native';
import Animated, {
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import PlayingCard from '../components/PlayingCard';
import PrimaryButton from '../components/PrimaryButton';
import { colors, radius } from '../theme';

const LOGO_CARDS = [
  { id: 'logo-7', rank: '7', suit: 'hearts' },
  { id: 'logo-A', rank: 'A', suit: 'spades' },
  { id: 'logo-J', rank: 'J', suit: 'diamonds' },
];

export default function HomeScreen({ initialName, initialBots, onStart, onHistory }) {
  const [name, setName] = useState(initialName || '');
  const [bots, setBots] = useState(initialBots || 3);

  // Gentle swinging animation for the logo cards
  const swing = useSharedValue(0);
  useEffect(() => {
    swing.value = withRepeat(
      withSequence(withTiming(1, { duration: 1400 }), withTiming(-1, { duration: 1400 })),
      -1,
      true
    );
  }, []);
  const leftStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-18 + swing.value * 4}deg` }, { translateX: 18 }],
  }));
  const rightStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${18 - swing.value * 4}deg` }, { translateX: -18 }],
  }));

  const start = () => onStart({ name: name.trim() || 'You', bots });

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Animated.View entering={FadeInUp.duration(600)} style={styles.logo}>
        <Animated.View style={leftStyle}>
          <PlayingCard card={LOGO_CARDS[1]} size="lg" />
        </Animated.View>
        <PlayingCard card={LOGO_CARDS[0]} size="lg" style={{ zIndex: 2, marginTop: -16 }} />
        <Animated.View style={rightStyle}>
          <PlayingCard card={LOGO_CARDS[2]} size="lg" />
        </Animated.View>
      </Animated.View>

      <Animated.Text entering={FadeInDown.delay(200)} style={styles.title}>
        502
      </Animated.Text>
      <Animated.Text entering={FadeInDown.delay(300)} style={styles.tagline}>
        Stay under 502. Outlast everyone.
      </Animated.Text>

      <Animated.View entering={FadeInDown.delay(450)} style={styles.panel}>
        <Text style={styles.label}>Your name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Enter your name"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          maxLength={14}
        />

        <Text style={styles.label}>Computer opponents</Text>
        <View style={styles.botRow}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable
              key={n}
              onPress={() => setBots(n)}
              style={[styles.botChip, bots === n && styles.botChipActive]}
            >
              <Text style={[styles.botText, bots === n && styles.botTextActive]}>{n}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.hint}>{bots + 1} players in total</Text>

        <PrimaryButton title="Start game" onPress={start} style={{ marginTop: 18 }} />
        <PrimaryButton title="Score history" variant="secondary" onPress={onHistory} style={{ marginTop: 10 }} />
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  logo: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  title: { color: colors.primary, fontSize: 64, fontWeight: '900', letterSpacing: 6 },
  tagline: { color: colors.textMuted, fontSize: 15, marginBottom: 20 },
  panel: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 20,
    width: '100%',
    maxWidth: 420,
  },
  label: { color: colors.textMuted, fontWeight: '700', marginBottom: 8, marginTop: 6 },
  input: {
    backgroundColor: colors.surfaceLight,
    color: colors.text,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 8,
  },
  botRow: { flexDirection: 'row', justifyContent: 'space-between' },
  botChip: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.border,
  },
  botChipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  botText: { color: colors.text, fontWeight: '800', fontSize: 18 },
  botTextActive: { color: colors.background },
  hint: { color: colors.textMuted, fontSize: 12, marginTop: 8, textAlign: 'center' },
});
