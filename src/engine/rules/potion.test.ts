import { describe, expect, it } from 'vitest';
import { card, makeState } from '../testing/testUtils.ts';
import { healFor } from './potion.ts';

describe('healFor', () => {
  it('heals the full potion value when below max', () => {
    expect(healFor(makeState({ health: 10 }), card('5H'))).toBe(5);
  });

  it('caps healing at max health (20)', () => {
    expect(healFor(makeState({ health: 17 }), card('8H'))).toBe(3);
  });

  it('heals nothing at full health', () => {
    expect(healFor(makeState({ health: 20 }), card('8H'))).toBe(0);
  });

  it('heals nothing if a potion already healed this turn', () => {
    expect(healFor(makeState({ health: 5, potionUsedThisTurn: true }), card('8H'))).toBe(0);
  });
});
