// GameScreen.js
// The game table. Holds the game state, lets the human play/draw,
// runs the computer players on a timer, and shows round/game results.

import React, { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import PlayingCard, { CardBack } from '../components/PlayingCard';
import OpponentSeat from '../components/OpponentSeat';
import SuitPicker from '../components/SuitPicker';
import ResultModal from '../components/ResultModal';
import PrimaryButton from '../components/PrimaryButton';
import {
  createGame,
  startRound,
  playCard,
  drawOrAccept,
  getPlayableCards,
  drawActionLabel,
  topCard,
  PHASE,
} from '../game/engine';
import { applyBotMove, simulateRound } from '../game/bot';
import { SUIT_SYMBOL, SUIT_NAME, isRedSuit, isJack, handPoints } from '../game/deck';
import { buildGameRecord, saveGame } from '../services/historyService';
import { colors, radius } from '../theme';

const HUMAN_ID = 'p0';
const BOT_NAMES = ['Nova', 'Blaze', 'Orbit', 'Pixel', 'Echo'];
const CARD_WIDTH = 64;

function newGame(playerName, botCount) {
  return createGame([
    { name: playerName, isHuman: true },
    ...BOT_NAMES.slice(0, botCount).map((name) => ({ name, isHuman: false })),
  ]);
}

export default function GameScreen({ playerName, botCount, onExit }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [state, setState] = useState(() => newGame(playerName, botCount));
  const [jackToPlay, setJackToPlay] = useState(null); // Jack waiting for a suit choice
  const [savedTo, setSavedTo] = useState(null);
  const savedRef = useRef(false);

  const human = state.players.find((p) => p.id === HUMAN_ID);
  const current = state.players[state.currentPlayer];
  const isPlaying = state.phase === PHASE.PLAYING;
  const isMyTurn = isPlaying && current.id === HUMAN_ID;
  const playableIds = isMyTurn ? getPlayableCards(state, state.currentPlayer).map((c) => c.id) : [];
  const top = topCard(state);
  const previous = state.discardPile[state.discardPile.length - 2];

  // ---- Computer players take their turn after a short delay
  useEffect(() => {
    if (!isPlaying || current.isHuman) return;
    const delay = human.eliminated ? 450 : 950;
    const timer = setTimeout(() => setState((s) => applyBotMove(s)), delay);
    return () => clearTimeout(timer);
  }, [state]);

  // ---- Save the finished game to history once (Firebase / device)
  useEffect(() => {
    if (state.phase !== PHASE.GAME_OVER || savedRef.current) return;
    savedRef.current = true;
    saveGame(buildGameRecord(state, HUMAN_ID))
      .then(setSavedTo)
      .catch(() => setSavedTo(null));
  }, [state.phase]);

  // ---- Human actions
  const onCardPress = (card) => {
    if (!playableIds.includes(card.id)) return;
    // A Jack needs a suit choice — unless it is the last card (round ends).
    if (isJack(card) && human.hand.length > 1) {
      setJackToPlay(card);
      return;
    }
    setState(playCard(state, card.id));
  };

  const onPickSuit = (suit) => {
    setState(playCard(state, jackToPlay.id, suit));
    setJackToPlay(null);
  };

  const onDraw = () => {
    if (isMyTurn) setState(drawOrAccept(state));
  };

  const restart = () => {
    savedRef.current = false;
    setSavedTo(null);
    setState(newGame(playerName, botCount));
  };

  const confirmExit = () => {
    if (state.phase === PHASE.GAME_OVER) return onExit();
    Alert.alert('Leave game?', 'Your current game will be lost.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: onExit },
    ]);
  };

  const confirmRestart = () => {
    Alert.alert('Restart game?', 'Start a new game with the same players.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Restart', onPress: restart },
    ]);
  };

  // ---- Hand layout: overlap cards so they fit the screen width
  const handCount = human.hand.length;
  const available = width - 48; // screen padding + card borders
  let overlap = 6;
  if (handCount > 1 && handCount * CARD_WIDTH > available) {
    overlap = -Math.min((handCount * CARD_WIDTH - available) / (handCount - 1), CARD_WIDTH - 26);
  }

  // ---- Status text under the table
  let banner = null;
  if (isPlaying && state.pending) {
    const who = isMyTurn ? 'You' : current.name;
    if (state.pending.type === 'two')
      banner = `${who} must play a 2 or take ${state.pending.count} cards`;
    if (state.pending.type === 'ace') banner = `${who} must play an Ace or take 5 cards`;
    if (state.pending.type === 'skip') banner = `${who} must play an 8 or be skipped`;
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + 6, paddingBottom: insets.bottom + 8 }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={confirmExit} style={styles.headerBtn}>
          <Text style={styles.headerBtnText}>✕</Text>
        </Pressable>
        <Text style={styles.round}>Round {state.round}</Text>
        <Pressable onPress={confirmRestart} style={styles.headerBtn}>
          <Text style={styles.headerBtnText}>↻</Text>
        </Pressable>
      </View>

      {/* Opponents */}
      <View style={styles.opponents}>
        {state.players
          .filter((p) => p.id !== HUMAN_ID)
          .map((p) => (
            <OpponentSeat key={p.id} player={p} isTurn={isPlaying && current.id === p.id} />
          ))}
      </View>

      {/* Table: draw pile + discard pile */}
      <View style={styles.table}>
        <Pressable onPress={onDraw} disabled={!isMyTurn} style={styles.pile}>
          <CardBack size="lg" style={isMyTurn && styles.drawGlow} />
          <Text style={styles.pileLabel}>{state.drawPile.length} left</Text>
        </Pressable>

        <View style={styles.pile}>
          <View style={styles.discardStack}>
            {previous && (
              <View style={styles.underCard}>
                <PlayingCard card={previous} size="lg" />
              </View>
            )}
            <Animated.View key={top.id + state.discardPile.length} entering={ZoomIn.springify().damping(14)}>
              <PlayingCard card={top} size="lg" />
            </Animated.View>
          </View>
          <View style={styles.suitPill}>
            <Text style={styles.suitPillText}>
              Follow{' '}
              <Text style={{ color: isRedSuit(state.activeSuit) ? colors.cardRed : colors.text }}>
                {SUIT_SYMBOL[state.activeSuit]}
              </Text>{' '}
              {SUIT_NAME[state.activeSuit]}
            </Text>
          </View>
        </View>
      </View>

      {/* Messages */}
      <View style={styles.messages}>
        {banner && (
          <Animated.Text key={banner} entering={ZoomIn} style={styles.banner}>
            {banner}
          </Animated.Text>
        )}
        <Animated.Text key={state.message} entering={FadeIn.duration(300)} style={styles.message}>
          {state.message}
        </Animated.Text>
      </View>

      {/* Human player */}
      {human.eliminated ? (
        <View style={styles.spectator}>
          <Text style={styles.spectatorTitle}>You are out!</Text>
          <Text style={styles.spectatorText}>Watching the computer players finish the game…</Text>
          {isPlaying && (
            <PrimaryButton
              title="Finish this round now"
              variant="secondary"
              onPress={() => setState(simulateRound(state))}
              style={{ marginTop: 10 }}
            />
          )}
        </View>
      ) : (
        <View>
          <View style={styles.handHeader}>
            <Text style={[styles.turnText, isMyTurn && { color: colors.primary }]}>
              {isMyTurn ? 'Your turn' : isPlaying ? `${current.name} is playing…` : ' '}
            </Text>
            <Text style={styles.myScore}>
              {human.name} · {human.score} pts · hand {handPoints(human.hand)}
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.hand}
          >
            {human.hand.map((card, i) => (
              <Animated.View
                key={card.id}
                entering={FadeInDown.springify()}
                layout={LinearTransition.springify()}
                style={{ marginLeft: i === 0 ? 0 : overlap, zIndex: i }}
              >
                <PlayingCard
                  card={card}
                  playable={playableIds.includes(card.id)}
                  disabled={!isMyTurn}
                  onPress={() => onCardPress(card)}
                />
              </Animated.View>
            ))}
          </ScrollView>

          <PrimaryButton
            title={isMyTurn ? drawActionLabel(state) : 'Waiting…'}
            onPress={onDraw}
            disabled={!isMyTurn}
            variant={isMyTurn && state.pending ? 'danger' : 'primary'}
            style={styles.drawBtn}
          />
        </View>
      )}

      <SuitPicker visible={!!jackToPlay} onPick={onPickSuit} onCancel={() => setJackToPlay(null)} />

      <ResultModal
        state={state}
        humanId={HUMAN_ID}
        savedTo={savedTo}
        onNextRound={() => setState(startRound(state))}
        onPlayAgain={restart}
        onHome={onExit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBtnText: { color: colors.text, fontSize: 18, fontWeight: '800' },
  round: { color: colors.text, fontSize: 18, fontWeight: '800', letterSpacing: 1 },
  opponents: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 8 },
  table: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    backgroundColor: colors.surface,
    borderRadius: 120,
    marginVertical: 10,
    borderWidth: 2,
    borderColor: colors.border,
    minHeight: 190,
  },
  pile: { alignItems: 'center' },
  pileLabel: { color: colors.textMuted, marginTop: 8, fontWeight: '600' },
  drawGlow: { borderColor: colors.primary, borderWidth: 3 },
  discardStack: { width: 84, height: 120 },
  underCard: { position: 'absolute', transform: [{ rotate: '-10deg' }], opacity: 0.6 },
  suitPill: {
    marginTop: 8,
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  suitPillText: { color: colors.textMuted, fontWeight: '700', fontSize: 12 },
  messages: { minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  banner: {
    color: '#fff',
    backgroundColor: colors.danger,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: 'hidden',
    fontWeight: '800',
    marginBottom: 4,
  },
  message: { color: colors.text, textAlign: 'center', fontSize: 14 },
  handHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  turnText: { color: colors.textMuted, fontWeight: '800' },
  myScore: { color: colors.accent, fontWeight: '700', fontSize: 12 },
  hand: { paddingTop: 16, paddingBottom: 6, paddingHorizontal: 2 },
  drawBtn: { marginTop: 8 },
  spectator: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 18,
    alignItems: 'center',
  },
  spectatorTitle: { color: colors.danger, fontSize: 20, fontWeight: '900' },
  spectatorText: { color: colors.textMuted, marginTop: 4, textAlign: 'center' },
});
