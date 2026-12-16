// engine.js
// The complete rules of 502 as PURE functions.
// Each function receives the current game state and returns a NEW state
// (it never mutates the old one). The UI only calls these functions,
// so all game logic lives in this one file.

import {
  createDeck,
  shuffle,
  isBadStartCard,
  isSevenOfHearts,
  isAceOfSpades,
  isJack,
  isTwo,
  isEight,
  isAce,
  handPoints,
  cardName,
  SUIT_NAME,
} from './deck';

export const ELIMINATION_SCORE = 502;
export const CARDS_PER_PLAYER = 7;

// Phases of the game
export const PHASE = {
  PLAYING: 'playing',
  ROUND_OVER: 'roundOver',
  GAME_OVER: 'gameOver',
};

// Deep copy of the state (cards and players are plain objects).
const clone = (state) => JSON.parse(JSON.stringify(state));

// ---------------------------------------------------------------------------
// Game creation
// ---------------------------------------------------------------------------

// playerConfigs: [{ name, isHuman }]
export function createGame(playerConfigs) {
  const players = playerConfigs.map((p, index) => ({
    id: `p${index}`,
    name: p.name,
    isHuman: !!p.isHuman,
    hand: [],
    score: 0,
    eliminated: false,
    eliminatedRound: null,
  }));

  const state = {
    players,
    drawPile: [],
    discardPile: [],
    activeSuit: null, // suit that must be followed (changes when a Jack is played)
    currentPlayer: 0,
    pending: null, // { type: 'two' | 'ace' | 'skip', count }
    phase: PHASE.PLAYING,
    round: 0,
    roundStarter: 0, // round 1: the first player who joined (the human) starts
    roundWinnerId: null,
    roundEndReason: null,
    roundHistory: [],
    gameWinnerId: null,
    message: '',
    lastAction: null, // { playerId, type: 'play' | 'draw' | 'skip', card }
    passStreak: 0, // safety counter for the (very rare) "nobody can play or draw" case
  };

  return startRound(state);
}

// Deals a new round: 7 cards each, flip a valid start card.
export function startRound(prevState) {
  const state = clone(prevState);
  state.round += 1;
  state.phase = PHASE.PLAYING;
  state.pending = null;
  state.roundWinnerId = null;
  state.roundEndReason = null;
  state.passStreak = 0;
  state.lastAction = null;

  let deck = shuffle(createDeck());

  // Deal 7 cards to each player still in the game
  state.players.forEach((p) => {
    p.hand = [];
  });
  for (let i = 0; i < CARDS_PER_PLAYER; i++) {
    state.players.forEach((p) => {
      if (!p.eliminated) p.hand.push(deck.pop());
    });
  }

  // Flip the starting card. A 2, Jack, any Ace or the 7♥ is put back
  // into the deck (shuffled) and another card is flipped.
  let startCard = deck.pop();
  while (isBadStartCard(startCard)) {
    deck.push(startCard);
    deck = shuffle(deck);
    startCard = deck.pop();
  }

  state.drawPile = deck;
  state.discardPile = [startCard];
  state.activeSuit = startCard.suit;

  // Make sure the starter is still in the game
  state.currentPlayer = state.players[state.roundStarter].eliminated
    ? nextActiveIndex(state, state.roundStarter)
    : state.roundStarter;

  state.message = `Round ${state.round} — ${state.players[state.currentPlayer].name} starts.`;
  return state;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export const topCard = (state) => state.discardPile[state.discardPile.length - 1];

export const activePlayers = (state) => state.players.filter((p) => !p.eliminated);

// Index of the next player (fixed direction) who is not eliminated.
export function nextActiveIndex(state, fromIndex) {
  const n = state.players.length;
  for (let step = 1; step <= n; step++) {
    const idx = (fromIndex + step) % n;
    if (!state.players[idx].eliminated) return idx;
  }
  return fromIndex;
}

// Draws up to `count` cards into a player's hand. If the draw pile runs out,
// every discard except the top card is shuffled to make a new draw pile.
// Returns how many cards were actually drawn.
function drawCards(state, playerIndex, count) {
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (state.drawPile.length === 0) {
      const top = state.discardPile.pop();
      state.drawPile = shuffle(state.discardPile);
      state.discardPile = [top];
    }
    if (state.drawPile.length === 0) break; // every card is in someone's hand
    state.players[playerIndex].hand.push(state.drawPile.pop());
    drawn++;
  }
  return drawn;
}

// ---------------------------------------------------------------------------
// Rules: which cards can be played
// ---------------------------------------------------------------------------

export function canPlayCard(state, card) {
  if (state.phase !== PHASE.PLAYING) return false;

  // Penalties come first: only the matching card type can answer them.
  if (state.pending) {
    if (state.pending.type === 'two') return isTwo(card);
    if (state.pending.type === 'ace') return isAce(card);
    if (state.pending.type === 'skip') return isEight(card);
  }

  // Jack and 7♥ are wild — playable on any card.
  if (isJack(card) || isSevenOfHearts(card)) return true;

  // Otherwise match the suit (or the suit named by a Jack) or the value.
  // (On the 9♣ any Club or any 9 can be played — this rule covers it.)
  const top = topCard(state);
  return card.suit === state.activeSuit || card.rank === top.rank;
}

export function getPlayableCards(state, playerIndex) {
  const player = state.players[playerIndex];
  return player.hand.filter((c) => canPlayCard(state, c));
}

// Text for the "draw" button of the current player.
export function drawActionLabel(state) {
  if (!state.pending) return 'Draw a card';
  if (state.pending.type === 'skip') return 'Accept skip';
  return `Take ${state.pending.count} cards`;
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

// The current player plays a card. `chosenSuit` is required for a Jack
// (unless it is the player's last card).
export function playCard(prevState, cardId, chosenSuit) {
  const state = clone(prevState);
  const playerIndex = state.currentPlayer;
  const player = state.players[playerIndex];
  const cardIndex = player.hand.findIndex((c) => c.id === cardId);
  if (cardIndex === -1) return prevState;

  const card = player.hand[cardIndex];
  if (!canPlayCard(state, card)) return prevState;

  // Move the card from the hand to the discard pile
  player.hand.splice(cardIndex, 1);
  state.discardPile.push(card);
  state.passStreak = 0;
  state.lastAction = { playerId: player.id, type: 'play', card };

  const previousPending = state.pending;

  // --- 7 of Hearts: ends the round immediately, this player wins.
  if (isSevenOfHearts(card)) {
    state.message = `${player.name} played the 7♥ and ended the round!`;
    return endRound(state, playerIndex, 'sevenHearts');
  }

  // --- Work out the new penalty created by this card
  let newPending = null;
  if (isTwo(card)) {
    const prev = previousPending && previousPending.type === 'two' ? previousPending.count : 0;
    newPending = { type: 'two', count: prev + 2 };
  } else if (isAceOfSpades(card) || (isAce(card) && previousPending?.type === 'ace')) {
    // A♠ forces 5. Another Ace passes the penalty on — it stays at 5.
    newPending = { type: 'ace', count: 5 };
  } else if (isEight(card)) {
    newPending = { type: 'skip', count: 0 };
  }

  // --- Last card played: the round ends.
  // If it was a 2 or an Ace penalty, the next player must still draw it.
  if (player.hand.length === 0) {
    let msg = `${player.name} played ${cardName(card)} — their last card!`;
    if (newPending && newPending.type !== 'skip') {
      const victimIndex = nextActiveIndex(state, playerIndex);
      const drawn = drawCards(state, victimIndex, newPending.count);
      msg += ` ${state.players[victimIndex].name} draws ${drawn}.`;
    }
    state.message = msg;
    state.pending = null;
    return endRound(state, playerIndex, 'emptyHand');
  }

  // --- Normal play: update suit, penalty and message
  state.pending = newPending;
  if (isJack(card)) {
    state.activeSuit = chosenSuit || card.suit;
    state.message = `${player.name} played ${cardName(card)} and chose ${SUIT_NAME[state.activeSuit]}.`;
  } else {
    state.activeSuit = card.suit;
    if (newPending?.type === 'two') {
      state.message = `${player.name} played ${cardName(card)} — next player draws ${newPending.count}!`;
    } else if (newPending?.type === 'ace') {
      state.message = `${player.name} played ${cardName(card)} — next player draws 5!`;
    } else if (newPending?.type === 'skip') {
      state.message = `${player.name} played ${cardName(card)} — next player is skipped!`;
    } else {
      state.message = `${player.name} played ${cardName(card)}.`;
    }
  }

  state.currentPlayer = nextActiveIndex(state, playerIndex);
  return state;
}

// The current player draws a card, or accepts the pending penalty.
// Drawing always ends the turn (a drawn card can be played next turn).
export function drawOrAccept(prevState) {
  const state = clone(prevState);
  if (state.phase !== PHASE.PLAYING) return prevState;
  const playerIndex = state.currentPlayer;
  const player = state.players[playerIndex];

  if (state.pending?.type === 'skip') {
    state.message = `${player.name} is skipped.`;
    state.lastAction = { playerId: player.id, type: 'skip' };
    state.passStreak = 0;
  } else if (state.pending) {
    const drawn = drawCards(state, playerIndex, state.pending.count);
    state.message = `${player.name} takes ${drawn} card${drawn === 1 ? '' : 's'}.`;
    state.lastAction = { playerId: player.id, type: 'draw', count: drawn };
    state.passStreak = 0;
  } else {
    const drawn = drawCards(state, playerIndex, 1);
    if (drawn === 0) {
      state.message = `${player.name} cannot draw (no cards left) and passes.`;
      state.passStreak += 1;
    } else {
      state.message = `${player.name} draws a card.`;
      state.passStreak = 0;
    }
    state.lastAction = { playerId: player.id, type: 'draw', count: drawn };
  }
  state.pending = null;

  // Safety net (not covered by the official rules): if every player in a row
  // could neither draw nor chose to play, end the round — fewest points wins.
  if (state.passStreak >= activePlayers(state).length * 2) {
    let best = playerIndex;
    state.players.forEach((p, i) => {
      if (!p.eliminated && handPoints(p.hand) < handPoints(state.players[best].hand)) best = i;
    });
    state.message = 'No cards left to draw — round ends. Fewest points wins.';
    return endRound(state, best, 'stalemate');
  }

  state.currentPlayer = nextActiveIndex(state, playerIndex);
  return state;
}

// ---------------------------------------------------------------------------
// End of round: scoring and elimination
// ---------------------------------------------------------------------------

function endRound(state, winnerIndex, reason) {
  const winner = state.players[winnerIndex];
  state.roundWinnerId = winner.id;
  state.roundEndReason = reason;
  state.pending = null;

  // Count the cards left in every active hand and add to the totals
  const points = [];
  state.players.forEach((p) => {
    if (p.eliminated) return;
    const pts = handPoints(p.hand);
    p.score += pts;
    points.push({ id: p.id, name: p.name, points: pts, total: p.score });
  });

  // --- Elimination check
  const active = activePlayers(state);
  const over = active.filter((p) => p.score >= ELIMINATION_SCORE);
  let gameWinner = null;
  let eliminatedNow = [];

  if (over.length === active.length) {
    // Everyone crossed 502 in the same round — lowest total wins.
    gameWinner = [...active].sort((a, b) => a.score - b.score)[0];
    eliminatedNow = active.filter((p) => p.id !== gameWinner.id);
  } else {
    // The round winner is never eliminated in the round they win.
    eliminatedNow = over.filter((p) => p.id !== winner.id);
  }

  eliminatedNow.forEach((p) => {
    p.eliminated = true;
    p.eliminatedRound = state.round;
  });

  const remaining = activePlayers(state);
  if (!gameWinner && remaining.length === 1) gameWinner = remaining[0];

  state.roundHistory.push({
    round: state.round,
    winnerId: winner.id,
    winnerName: winner.name,
    reason,
    points,
    eliminated: eliminatedNow.map((p) => p.name),
  });

  // Next round starts with the player with the fewest points this round
  // (ties go to the round winner, then seat order).
  const stillIn = points.filter((r) => !state.players.find((p) => p.id === r.id).eliminated);
  let starter = winner.eliminated ? null : winner.id;
  let fewest = starter ? points.find((r) => r.id === starter).points : Infinity;
  stillIn.forEach((r) => {
    if (r.points < fewest) {
      fewest = r.points;
      starter = r.id;
    }
  });
  if (starter) state.roundStarter = state.players.findIndex((p) => p.id === starter);

  if (gameWinner) {
    state.gameWinnerId = gameWinner.id;
    state.phase = PHASE.GAME_OVER;
  } else {
    state.phase = PHASE.ROUND_OVER;
  }
  return state;
}

// Final ranking for the game-over screen: winner first, then by
// how long players survived, then by lowest score.
export function finalStandings(state) {
  return [...state.players].sort((a, b) => {
    if (a.id === state.gameWinnerId) return -1;
    if (b.id === state.gameWinnerId) return 1;
    const ra = a.eliminatedRound ?? Infinity;
    const rb = b.eliminatedRound ?? Infinity;
    if (ra !== rb) return rb - ra;
    return a.score - b.score;
  });
}
