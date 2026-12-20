import type { Card, LegalMove, Rank, Suit } from '../engine/index.ts';

const FACE: Partial<Record<Rank, string>> = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
const SYMBOL: Record<Suit, string> = { clubs: '♣', spades: '♠', diamonds: '♦', hearts: '♥' };

export const rankLabel = (rank: Rank): string => FACE[rank] ?? String(rank);
export const suitSymbol = (suit: Suit): string => SYMBOL[suit];
export const cardLabel = (card: Card): string => `${rankLabel(card.rank)}${suitSymbol(card.suit)}`;
export const isRed = (card: Card): boolean => card.suit === 'hearts' || card.suit === 'diamonds';

/** Signed health change with a real minus sign, e.g. "−4", "+5", "±0". */
export function signed(n: number): string {
  if (n > 0) return `+${n}`;
  if (n < 0) return `−${-n}`;
  return '±0';
}

export function moveLabel(move: LegalMove): string {
  switch (move.kind) {
    case 'avoidRoom':
      return 'Avoid room';
    case 'equipWeapon':
      return 'Equip';
    case 'drinkPotion':
      return `Drink (${signed(move.healthChange)})`;
    case 'discardPotion':
      return 'Discard (already drank this room)';
    case 'fightWithWeapon':
      return `Fight with weapon (${signed(move.healthChange)})`;
    case 'fightBarehanded':
      return `Fight barehanded (${signed(move.healthChange)})`;
  }
}
