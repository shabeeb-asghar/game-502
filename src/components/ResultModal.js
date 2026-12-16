// ResultModal.js
// Shown at the end of every round (round points + totals) and at the end
// of the game (final standings + Play Again / Home).

import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, SlideInDown } from 'react-native-reanimated';
import PrimaryButton from './PrimaryButton';
import { colors, radius } from '../theme';
import { PHASE, ELIMINATION_SCORE, finalStandings } from '../game/engine';

const REASON_TEXT = {
  emptyHand: 'went out',
  sevenHearts: 'played the 7♥',
  stalemate: 'had the fewest points (no cards left to draw)',
};

export default function ResultModal({ state, humanId, savedTo, onNextRound, onPlayAgain, onHome }) {
  const visible = state.phase === PHASE.ROUND_OVER || state.phase === PHASE.GAME_OVER;
  if (!visible) return null;

  const isGameOver = state.phase === PHASE.GAME_OVER;
  const last = state.roundHistory[state.roundHistory.length - 1];
  const winner = state.players.find((p) => p.id === state.gameWinnerId);
  const humanWon = isGameOver && state.gameWinnerId === humanId;

  return (
    <Modal transparent visible animationType="fade">
      <View style={styles.backdrop}>
        <Animated.View entering={SlideInDown.springify().damping(16)} style={styles.sheet}>
          {isGameOver ? (
            <>
              <Text style={styles.emoji}>{humanWon ? '🏆' : '🃏'}</Text>
              <Text style={styles.title}>{humanWon ? 'You win the game!' : `${winner.name} wins!`}</Text>
              <Text style={styles.subtitle}>
                Game finished after {state.round} round{state.round === 1 ? '' : 's'}
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.title}>Round {last.round} over</Text>
              <Text style={styles.subtitle}>
                {last.winnerName} {REASON_TEXT[last.reason]}
              </Text>
            </>
          )}

          <ScrollView style={{ maxHeight: 320, alignSelf: 'stretch' }}>
            <View style={styles.headerRow}>
              <Text style={[styles.cell, styles.nameCell, styles.head]}>Player</Text>
              {!isGameOver && <Text style={[styles.cell, styles.head]}>Round</Text>}
              <Text style={[styles.cell, styles.head]}>Total</Text>
            </View>

            {(isGameOver ? finalStandings(state) : state.players).map((p, i) => {
              const roundPts = last.points.find((r) => r.id === p.id);
              const justOut = last.eliminated.includes(p.name);
              return (
                <Animated.View
                  key={p.id}
                  entering={FadeInDown.delay(150 + i * 90)}
                  style={[styles.row, p.id === humanId && styles.meRow]}
                >
                  <Text style={[styles.cell, styles.nameCell]} numberOfLines={1}>
                    {isGameOver ? `${i + 1}. ` : ''}
                    {p.name}
                    {p.id === last.winnerId && !isGameOver ? ' ★' : ''}
                  </Text>
                  {!isGameOver && (
                    <Text style={styles.cell}>{roundPts ? `+${roundPts.points}` : '—'}</Text>
                  )}
                  <Text
                    style={[styles.cell, p.score >= ELIMINATION_SCORE && { color: colors.danger }]}
                  >
                    {p.score}
                  </Text>
                  {justOut && <Text style={styles.outTag}>OUT</Text>}
                  {!justOut && p.eliminated && !isGameOver && <Text style={styles.outTagDim}>out</Text>}
                </Animated.View>
              );
            })}
          </ScrollView>

          {isGameOver ? (
            <>
              {savedTo && (
                <Text style={styles.saved}>
                  {savedTo === 'cloud' ? 'Saved to Firebase history ☁️' : 'Saved to history on this device'}
                </Text>
              )}
              <PrimaryButton title="Play again" onPress={onPlayAgain} style={styles.btn} />
              <PrimaryButton title="Home" variant="secondary" onPress={onHome} style={styles.btn} />
            </>
          ) : (
            <PrimaryButton title={`Start round ${state.round + 1}`} onPress={onNextRound} style={styles.btn} />
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(5,6,20,0.8)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: 22,
    paddingBottom: 34,
    alignItems: 'center',
  },
  emoji: { fontSize: 48 },
  title: { color: colors.text, fontSize: 24, fontWeight: '900', textAlign: 'center' },
  subtitle: { color: colors.textMuted, marginTop: 4, marginBottom: 14, textAlign: 'center' },
  headerRow: { flexDirection: 'row', paddingHorizontal: 10, marginBottom: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceLight,
    borderRadius: radius.sm,
    paddingVertical: 10,
    paddingHorizontal: 10,
    marginBottom: 6,
  },
  meRow: { borderWidth: 1.5, borderColor: colors.primary },
  cell: { color: colors.text, width: 64, textAlign: 'right', fontWeight: '700' },
  nameCell: { flex: 1, textAlign: 'left' },
  head: { color: colors.textMuted, fontSize: 12 },
  outTag: {
    color: '#fff',
    backgroundColor: colors.danger,
    fontSize: 10,
    fontWeight: '900',
    paddingHorizontal: 5,
    borderRadius: 4,
    marginLeft: 6,
    overflow: 'hidden',
  },
  outTagDim: { color: colors.textMuted, fontSize: 10, marginLeft: 6 },
  saved: { color: colors.accent, marginTop: 10, fontWeight: '600' },
  btn: { alignSelf: 'stretch', marginTop: 10 },
});
