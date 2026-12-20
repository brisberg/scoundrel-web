import { describe, expect, it } from 'vitest';
import { card, cards, makeState, weapon } from '../testing/testUtils.ts';
import { finalScore } from './scoring.ts';

describe('finalScore', () => {
  it('is null while the game is in progress', () => {
    expect(finalScore(makeState({ room: cards('5S'), status: 'playing' }))).toBeNull();
  });

  describe('on victory', () => {
    it('is remaining health', () => {
      expect(finalScore(makeState({ status: 'won', health: 14, lastResolved: card('9S') }))).toBe(14);
    });

    it('adds the last potion value when health is exactly 20', () => {
      expect(finalScore(makeState({ status: 'won', health: 20, lastResolved: card('6H') }))).toBe(26);
    });

    it('gives no bonus at 20 health if the last card was not a potion', () => {
      expect(finalScore(makeState({ status: 'won', health: 20, lastResolved: card('6D') }))).toBe(20);
    });

    it('gives no bonus below 20 health even if the last card was a potion', () => {
      expect(finalScore(makeState({ status: 'won', health: 19, lastResolved: card('6H') }))).toBe(19);
    });
  });

  describe('on death', () => {
    it('subtracts unresolved monster values in the dungeon from health', () => {
      const state = makeState({ status: 'lost', health: -3, dungeon: cards('5S KC') });
      expect(finalScore(state)).toBe(-3 - 5 - 13);
    });

    it('ignores weapons and potions left in the dungeon', () => {
      const state = makeState({ status: 'lost', health: 0, dungeon: cards('5S 9D 10H') });
      expect(finalScore(state)).toBe(-5);
    });

    it('HR-3: also subtracts monsters left in the current room', () => {
      const state = makeState({ status: 'lost', health: -1, room: cards('AS 4H'), dungeon: cards('2C') });
      expect(finalScore(state)).toBe(-1 - 14 - 2);
    });

    it('does not subtract monsters already slain or discarded', () => {
      const state = makeState({
        status: 'lost',
        health: -2,
        weapon: weapon('5D', 'QS'),
        discard: cards('KC'),
      });
      expect(finalScore(state)).toBe(-2);
    });
  });
});
