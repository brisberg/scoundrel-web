import { describe, expect, it } from 'vitest';
import { card } from '../testing/testUtils.ts';
import type { Card, CardKind } from '../types.ts';
import { buildDeck, cardKind } from './cards.ts';

const key = (c: Card) => `${c.rank}${c.suit}`;
const ranksOf = (deck: Card[], suit: Card['suit']) =>
  deck.filter((c) => c.suit === suit).map((c) => c.rank).sort((a, b) => a - b);

describe('buildDeck', () => {
  it('has 44 cards', () => {
    expect(buildDeck()).toHaveLength(44);
  });

  it('has no duplicates', () => {
    expect(new Set(buildDeck().map(key)).size).toBe(44);
  });

  it('has clubs and spades 2 through ace', () => {
    const all = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
    expect(ranksOf(buildDeck(), 'clubs')).toEqual(all);
    expect(ranksOf(buildDeck(), 'spades')).toEqual(all);
  });

  it('has diamonds and hearts 2 through 10 only (no red face cards or red aces)', () => {
    const pips = [2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect(ranksOf(buildDeck(), 'diamonds')).toEqual(pips);
    expect(ranksOf(buildDeck(), 'hearts')).toEqual(pips);
  });

  it('returns a fresh array each call', () => {
    expect(buildDeck()).not.toBe(buildDeck());
  });
});

describe('cardKind', () => {
  it.each([
    ['5C', 'monster'],
    ['AS', 'monster'],
    ['7D', 'weapon'],
    ['10H', 'potion'],
  ] as const)('%s is a %s', (code, kind: CardKind) => {
    expect(cardKind(card(code))).toBe(kind);
  });
});
