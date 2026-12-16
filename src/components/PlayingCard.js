// PlayingCard.js
// Draws one card (face up or face down).
// Animations (react-native-reanimated):
//  - playable cards lift up with a spring
//  - pressing a card shrinks it slightly

import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { SUIT_SYMBOL, isRedSuit, cardEffectLabel } from '../game/deck';
import { colors, radius } from '../theme';

const SIZES = {
  sm: { w: 26, h: 38 },
  md: { w: 64, h: 92 },
  lg: { w: 84, h: 120 },
};

export function CardBack({ size = 'md', style }) {
  const { w, h } = SIZES[size];
  return (
    <View style={[styles.card, styles.back, { width: w, height: h }, style]}>
      <View style={[styles.backInner, { borderRadius: size === 'sm' ? 3 : radius.sm }]}>
        {size !== 'sm' && <Text style={styles.backText}>502</Text>}
      </View>
    </View>
  );
}

export default function PlayingCard({ card, size = 'md', playable = false, onPress, disabled, style }) {
  const { w, h } = SIZES[size];
  const lift = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    lift.value = withSpring(playable ? -12 : 0, { damping: 12 });
  }, [playable]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.value }, { scale: scale.value }],
  }));

  const color = isRedSuit(card.suit) ? colors.cardRed : colors.cardBlack;
  const symbol = SUIT_SYMBOL[card.suit];
  const effect = cardEffectLabel(card);
  const big = size === 'lg';

  return (
    <Animated.View style={[animatedStyle, style]}>
      <Pressable
        disabled={disabled || !onPress}
        onPress={onPress}
        onPressIn={() => (scale.value = withSpring(0.92))}
        onPressOut={() => (scale.value = withSpring(1))}
      >
        <View
          style={[
            styles.card,
            { width: w, height: h },
            playable && styles.playable,
            disabled && !playable && styles.dimmed,
          ]}
        >
          <Text style={[styles.corner, { color, fontSize: big ? 18 : 14 }]}>
            {card.rank}
            {'\n'}
            {symbol}
          </Text>
          <Text style={[styles.center, { color, fontSize: big ? 40 : 30 }]}>{symbol}</Text>
          {effect && (
            <View style={[styles.badge, effect === 'END' || effect === '+5' ? styles.badgeHot : null]}>
              <Text style={styles.badgeText}>{effect}</Text>
            </View>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.cardFace,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: '#E9E0CC',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  playable: {
    borderColor: colors.accent,
    borderWidth: 3,
  },
  dimmed: {
    opacity: 0.55,
  },
  corner: {
    position: 'absolute',
    top: 3,
    left: 5,
    fontWeight: '800',
    lineHeight: 16,
    textAlign: 'center',
  },
  center: {
    fontWeight: '700',
  },
  badge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: colors.cardBack,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 5,
  },
  badgeHot: {
    backgroundColor: colors.danger,
  },
  badgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '800',
  },
  back: {
    backgroundColor: colors.cardBack,
    borderColor: colors.cardBackDark,
    padding: 3,
  },
  backInner: {
    flex: 1,
    alignSelf: 'stretch',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '900',
    fontSize: 16,
    transform: [{ rotate: '-20deg' }],
  },
});
