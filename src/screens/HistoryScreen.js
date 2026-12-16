// HistoryScreen.js
// BONUS: lists past games loaded from Firebase Firestore (or the device).
// Tap a game to see the scores of every round.

import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { loadHistory } from '../services/historyService';
import { colors, radius } from '../theme';

function formatDate(ms) {
  const d = new Date(ms);
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

function GameItem({ game, index }) {
  const [open, setOpen] = useState(false);
  const ranked = [...game.players].sort((a, b) => {
    if (a.name === game.winnerName) return -1;
    if (b.name === game.winnerName) return 1;
    return (b.eliminatedRound ?? 99) - (a.eliminatedRound ?? 99) || a.score - b.score;
  });

  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 70)}>
      <Pressable onPress={() => setOpen(!open)} style={[styles.item, game.humanWon && styles.itemWon]}>
        <View style={styles.itemTop}>
          <Text style={[styles.result, { color: game.humanWon ? colors.accent : colors.danger }]}>
            {game.humanWon ? 'WON' : 'LOST'}
          </Text>
          <Text style={styles.date}>{formatDate(game.playedAt)}</Text>
        </View>
        <Text style={styles.line}>
          Winner: <Text style={styles.bold}>{game.winnerName}</Text> · {game.rounds} rounds ·{' '}
          {game.opponents + 1} players
        </Text>
        <Text style={styles.line}>
          Your final score: <Text style={styles.bold}>{game.humanScore}</Text>
        </Text>

        {open && (
          <Animated.View entering={FadeIn} style={styles.details}>
            <Text style={styles.detailTitle}>Final scores</Text>
            {ranked.map((p, i) => (
              <Text key={p.name} style={styles.detailRow}>
                {i + 1}. {p.name}
                {p.isHuman ? ' (you)' : ''} — {p.score}
                {p.eliminatedRound ? `  (out in round ${p.eliminatedRound})` : ''}
              </Text>
            ))}
            <Text style={[styles.detailTitle, { marginTop: 10 }]}>Rounds</Text>
            {game.roundResults.map((r) => (
              <Text key={r.round} style={styles.detailRow}>
                R{r.round}: {r.winnerName}
                {r.reason === 'sevenHearts' ? ' (7♥)' : ''} —{' '}
                {r.points.map((p) => `${p.name} +${p.points}`).join(', ')}
              </Text>
            ))}
          </Animated.View>
        )}
        <Text style={styles.expand}>{open ? 'Hide details ▲' : 'Show details ▼'}</Text>
      </Pressable>
    </Animated.View>
  );
}

export default function HistoryScreen({ onBack }) {
  const insets = useSafeAreaInsets();
  const [games, setGames] = useState([]);
  const [source, setSource] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await loadHistory();
      setGames(result.games);
      setSource(result.source);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const wins = games.filter((g) => g.humanWon).length;

  return (
    <View style={[styles.container, { paddingTop: insets.top + 6, paddingBottom: insets.bottom }]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.back}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.title}>Score history</Text>
        <View style={{ width: 40 }} />
      </View>

      {source && (
        <Text style={styles.source}>
          {source === 'cloud' ? 'Synced with Firebase Firestore ☁️' : 'Stored on this device (Firebase not configured)'}
        </Text>
      )}

      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statNum}>{games.length}</Text>
          <Text style={styles.statLabel}>Games</Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statNum, { color: colors.accent }]}>{wins}</Text>
          <Text style={styles.statLabel}>Wins</Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statNum, { color: colors.danger }]}>{games.length - wins}</Text>
          <Text style={styles.statLabel}>Losses</Text>
        </View>
      </View>

      {loading && games.length === 0 ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={games}
          keyExtractor={(g) => g.id}
          renderItem={({ item, index }) => <GameItem game={item} index={index} />}
          contentContainerStyle={{ paddingBottom: 20 }}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.primary} />}
          ListEmptyComponent={
            <Text style={styles.empty}>No games yet. Finish a game and it will appear here.</Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { color: colors.text, fontSize: 28, fontWeight: '700', marginTop: -4 },
  title: { color: colors.text, fontSize: 22, fontWeight: '900' },
  source: { color: colors.textMuted, textAlign: 'center', marginTop: 8, fontSize: 12 },
  stats: { flexDirection: 'row', marginVertical: 14 },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    marginHorizontal: 4,
    borderRadius: radius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  statNum: { color: colors.primary, fontSize: 24, fontWeight: '900' },
  statLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },
  item: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 10,
    borderLeftWidth: 5,
    borderLeftColor: colors.danger,
  },
  itemWon: { borderLeftColor: colors.accent },
  itemTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  result: { fontWeight: '900', letterSpacing: 1 },
  date: { color: colors.textMuted, fontSize: 12 },
  line: { color: colors.textMuted, marginTop: 2 },
  bold: { color: colors.text, fontWeight: '800' },
  details: { marginTop: 10, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 },
  detailTitle: { color: colors.primary, fontWeight: '800', marginBottom: 4 },
  detailRow: { color: colors.text, fontSize: 13, marginBottom: 2 },
  expand: { color: colors.textMuted, fontSize: 12, marginTop: 8, textAlign: 'right' },
  empty: { color: colors.textMuted, textAlign: 'center', marginTop: 40 },
});
