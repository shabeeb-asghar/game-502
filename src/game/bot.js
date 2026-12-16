// bot.js
// Simple strategy for computer players. Returns the move a bot wants to make:
//   { type: 'play', cardId, suit }  or  { type: 'draw' }

import { getPlayableCards, activePlayers, playCard, drawOrAccept, PHASE } from './engine';
import { cardPoints, handPoints, isJack, isSevenOfHearts, SUITS } from './deck';

// Best suit to name with a Jack = the suit the bot holds most of.
function bestSuit(hand) {
  const counts = { hearts: 0, diamonds: 0, clubs: 0, spades: 0 };
  hand.forEach((c) => {
    if (!isJack(c)) counts[c.suit] += 1;
  });
  let best = SUITS[Math.floor(Math.random() * SUITS.length)];
  SUITS.forEach((s) => {
    if (counts[s] > counts[best]) best = s;
  });
  return best;
}

export function chooseBotMove(state) {
  const me = state.players[state.currentPlayer];
  const playable = getPlayableCards(state, state.currentPlayer);

  // Under a penalty: always answer it if possible, otherwise accept it.
  if (state.pending) {
    if (playable.length > 0) {
      const card = playable.sort((a, b) => cardPoints(b) - cardPoints(a))[0];
      return { type: 'play', cardId: card.id };
    }
    return { type: 'draw' };
  }

  if (playable.length === 0) return { type: 'draw' };

  const seven = playable.find(isSevenOfHearts);
  const normal = playable.filter((c) => !isJack(c) && !isSevenOfHearts(c));
  const jacks = playable.filter(isJack);

  // 7♥: end the round when it helps — the rest of the hand is cheap,
  // or an opponent is about to go out.
  if (seven) {
    const restPoints = handPoints(me.hand) - 100;
    const opponentClose = activePlayers(state).some(
      (p) => p.id !== me.id && p.hand.length <= 2
    );
    if (restPoints <= 40 || opponentClose || me.hand.length <= 2) {
      return { type: 'play', cardId: seven.id };
    }
  }

  // Prefer normal cards — get rid of the most expensive ones first.
  if (normal.length > 0) {
    const card = normal.sort((a, b) => cardPoints(b) - cardPoints(a))[0];
    return { type: 'play', cardId: card.id };
  }

  // Keep Jacks as a backup and use them only when nothing else fits.
  if (jacks.length > 0) {
    const rest = me.hand.filter((c) => c.id !== jacks[0].id);
    return { type: 'play', cardId: jacks[0].id, suit: bestSuit(rest) };
  }

  // Only the 7♥ is playable but holding it is not worth ending now:
  // still play it if the hand is getting large, otherwise draw.
  if (seven && me.hand.length >= 8) return { type: 'play', cardId: seven.id };
  return { type: 'draw' };
}

// Applies a bot move to the state.
export function applyBotMove(state) {
  const move = chooseBotMove(state);
  if (move.type === 'play') return playCard(state, move.cardId, move.suit);
  return drawOrAccept(state);
}

// Plays the rest of a round instantly (used when the human has been
// eliminated and taps "Skip to result").
export function simulateRound(state) {
  let s = state;
  let guard = 0;
  while (s.phase === PHASE.PLAYING && guard < 5000) {
    s = applyBotMove(s);
    guard++;
  }
  return s;
}
