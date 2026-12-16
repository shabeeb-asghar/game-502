// deck.js
// Everything about individual cards: building a 52-card deck, shuffling,
// card labels, special-card checks and the point value of each card.

export const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export const SUIT_SYMBOL = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
};

export const SUIT_NAME = {
  hearts: 'Hearts',
  diamonds: 'Diamonds',
  clubs: 'Clubs',
  spades: 'Spades',
};

export const isRedSuit = (suit) => suit === 'hearts' || suit === 'diamonds';

// Builds an ordered 52-card deck. Each card is a plain object so the whole
// game state can be copied and saved easily.
export function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ id: `${rank}-${suit}`, rank, suit });
    }
  }
  return deck;
}

// Fisher–Yates shuffle (returns a new array, does not change the input).
export function shuffle(cards) {
  const result = [...cards];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// ---- Special card checks ----
export const isSevenOfHearts = (card) => card.rank === '7' && card.suit === 'hearts';
export const isAceOfSpades = (card) => card.rank === 'A' && card.suit === 'spades';
export const isJack = (card) => card.rank === 'J';
export const isTwo = (card) => card.rank === '2';
export const isEight = (card) => card.rank === '8';
export const isAce = (card) => card.rank === 'A';

// A card that may NOT be used as the first card of the discard pile:
// any 2, any Jack, any Ace and the 7 of Hearts.
export const isBadStartCard = (card) =>
  isTwo(card) || isJack(card) || isAce(card) || isSevenOfHearts(card);

// Points a card is worth when it is left in a hand at the end of a round.
//  7♥ and A♠ = 100 | 2, 8, J = 30 | other Aces = 20 | 10, Q, K = 10 | others = 5
export function cardPoints(card) {
  if (isSevenOfHearts(card) || isAceOfSpades(card)) return 100;
  if (isTwo(card) || isEight(card) || isJack(card)) return 30;
  if (isAce(card)) return 20;
  if (['10', 'Q', 'K'].includes(card.rank)) return 10;
  return 5; // 3, 4, 5, 6, 9 and the other 7s
}

export const handPoints = (hand) => hand.reduce((sum, c) => sum + cardPoints(c), 0);

// Short label shown on the card face to remind the player what it does.
export function cardEffectLabel(card) {
  if (isSevenOfHearts(card)) return 'END';
  if (isAceOfSpades(card)) return '+5';
  if (isJack(card)) return 'WILD';
  if (isTwo(card)) return '+2';
  if (isEight(card)) return 'SKIP';
  return null;
}

export const cardName = (card) => `${card.rank}${SUIT_SYMBOL[card.suit]}`;
