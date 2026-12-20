import type { Card, CardKind, Rank, Suit } from '../types.ts';

const PIP_RANKS: readonly Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10];
const ALL_RANKS: readonly Rank[] = [...PIP_RANKS, 11, 12, 13, 14];

const DECK_SUITS: readonly (readonly [Suit, readonly Rank[]])[] = [
  ['clubs', ALL_RANKS],
  ['spades', ALL_RANKS],
  ['diamonds', PIP_RANKS],
  ['hearts', PIP_RANKS],
];

/** The 44-card Scoundrel deck, unshuffled. */
export function buildDeck(): Card[] {
  return DECK_SUITS.flatMap(([suit, ranks]) => ranks.map((rank) => ({ suit, rank })));
}

export function cardKind(card: Card): CardKind {
  switch (card.suit) {
    case 'clubs':
    case 'spades':
      return 'monster';
    case 'diamonds':
      return 'weapon';
    case 'hearts':
      return 'potion';
  }
}
