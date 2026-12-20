import { describe, expect, it } from 'vitest';
import { createGame, step } from '../reducer.ts';
import { avoid, cards, makeState, resolve, weapon } from '../testing/testUtils.ts';
import type { Action, GameState, LegalMove, MoveKind } from '../types.ts';
import { legalMoves } from './legal.ts';

const DUNGEON = cards('6S 7S 8S 9S');

const move = (action: Action, kind: MoveKind, roomIndex: number | null, healthChange: number): LegalMove => ({
  action,
  kind,
  roomIndex,
  healthChange,
});

const movesFor = (state: GameState, roomIndex: number) => legalMoves(state).filter((m) => m.roomIndex === roomIndex);

describe('legalMoves', () => {
  it('is empty once the game is over', () => {
    expect(legalMoves(makeState({ room: cards('2S 3D 4H 5C'), dungeon: DUNGEON, status: 'won' }))).toEqual([]);
  });

  it('describes every option in a fresh room with no weapon', () => {
    const moves = legalMoves(makeState({ room: cards('5S 3D 4H 9C'), dungeon: DUNGEON, health: 10 }));
    expect(moves).toHaveLength(5);
    expect(moves).toEqual(
      expect.arrayContaining([
        move(avoid, 'avoidRoom', null, 0),
        move(resolve(0), 'fightBarehanded', 0, -5),
        move(resolve(1), 'equipWeapon', 1, 0),
        move(resolve(2), 'drinkPotion', 2, 4),
        move(resolve(3), 'fightBarehanded', 3, -9),
      ]),
    );
  });

  describe('avoidRoom', () => {
    it('is omitted when the previous room was avoided', () => {
      const state = makeState({ room: cards('5S 3D 4H 9C'), dungeon: DUNGEON, avoidedLastRoom: true });
      expect(legalMoves(state).map((m) => m.kind)).not.toContain('avoidRoom');
    });

    it('is omitted after a card has been resolved', () => {
      const state = makeState({ room: cards('3D 4H 9C'), dungeon: DUNGEON, resolvedThisTurn: 1 });
      expect(legalMoves(state).map((m) => m.kind)).not.toContain('avoidRoom');
    });
  });

  describe('monsters', () => {
    it('offers weapon and barehanded when the weapon can fight it', () => {
      const state = makeState({ room: cards('9S 3D 4H 2H'), dungeon: DUNGEON, weapon: weapon('7D') });
      expect(movesFor(state, 0)).toEqual(
        expect.arrayContaining([
          move(resolve(0, true), 'fightWithWeapon', 0, -2),
          move(resolve(0, false), 'fightBarehanded', 0, -9),
        ]),
      );
      expect(movesFor(state, 0)).toHaveLength(2);
    });

    it('reports 0 damage when the weapon outclasses the monster', () => {
      const state = makeState({ room: cards('3S 3D 4H 2H'), dungeon: DUNGEON, weapon: weapon('7D') });
      expect(movesFor(state, 0)).toContainEqual(move(resolve(0, true), 'fightWithWeapon', 0, 0));
    });

    it('HR-1: offers only barehanded, without useWeapon, when the weapon cannot fight it', () => {
      const state = makeState({ room: cards('5S 3D 4H 2H'), dungeon: DUNGEON, weapon: weapon('7D', '5C') });
      expect(movesFor(state, 0)).toEqual([move(resolve(0), 'fightBarehanded', 0, -5)]);
    });
  });

  describe('weapons', () => {
    it('offers equip, without useWeapon, even when a weapon is already equipped', () => {
      const state = makeState({ room: cards('5S 3D 4H 2H'), dungeon: DUNGEON, weapon: weapon('7D', '9C') });
      expect(movesFor(state, 1)).toEqual([move(resolve(1), 'equipWeapon', 1, 0)]);
    });
  });

  describe('potions', () => {
    it('drinkPotion reports the healing, capped at max health', () => {
      const state = makeState({ room: cards('5S 3D 8H 2C'), dungeon: DUNGEON, health: 17 });
      expect(movesFor(state, 2)).toEqual([move(resolve(2), 'drinkPotion', 2, 3)]);
    });

    it('is still drinkPotion at full health (heals 0, uses up the turn’s potion)', () => {
      const state = makeState({ room: cards('5S 3D 8H 2C'), dungeon: DUNGEON, health: 20 });
      expect(movesFor(state, 2)).toEqual([move(resolve(2), 'drinkPotion', 2, 0)]);
    });

    it('is discardPotion once a potion has healed this turn', () => {
      const state = makeState({
        room: cards('5S 3D 8H'),
        dungeon: DUNGEON,
        health: 5,
        resolvedThisTurn: 1,
        potionUsedThisTurn: true,
      });
      expect(movesFor(state, 2)).toEqual([move(resolve(2), 'discardPotion', 2, 0)]);
    });

    it('HR-5: never offers both drink and discard for the same potion', () => {
      for (const potionUsedThisTurn of [false, true]) {
        const state = makeState({ room: cards('2H 3H 4H 5H'), dungeon: DUNGEON, health: 10, potionUsedThisTurn });
        for (const i of [0, 1, 2, 3]) {
          expect(movesFor(state, i)).toHaveLength(1);
        }
      }
    });
  });

  describe('agreement with step', () => {
    const states: [string, () => GameState][] = [
      ['a new game', () => createGame(123)],
      ['a fresh room with a weapon', () => makeState({ room: cards('9S 3D 4H 2C'), dungeon: DUNGEON, weapon: weapon('7D'), health: 12 })],
      ['a worn weapon', () => makeState({ room: cards('9S 3D 4H 2C'), dungeon: DUNGEON, weapon: weapon('7D', '5S'), health: 12 })],
      [
        'a potion already used',
        () =>
          makeState({ room: cards('9S 4H 2C'), dungeon: DUNGEON, health: 12, resolvedThisTurn: 1, potionUsedThisTurn: true }),
      ],
    ];

    it.each(states)('in %s, every move is accepted and changes health by exactly healthChange', (_, buildState) => {
      const state = buildState();
      for (const m of legalMoves(state)) {
        const result = step(state, m.action);
        if (!result.ok) expect.fail(`${JSON.stringify(m.action)} rejected: ${result.error}`);
        expect(result.state.health - state.health).toBe(m.healthChange);
      }
    });
  });
});
