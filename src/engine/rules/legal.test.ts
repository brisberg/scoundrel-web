import { describe, expect, it } from 'vitest';
import { createGame, step } from '../reducer.ts';
import { avoid, cards, makeState, resolve, weapon } from '../testing/testUtils.ts';
import { legalActions } from './legal.ts';

const DUNGEON = cards('6S 7S 8S 9S');

describe('legalActions', () => {
  it('is empty once the game is over', () => {
    expect(legalActions(makeState({ room: cards('2S 3D 4H 5C'), dungeon: DUNGEON, status: 'won' }))).toEqual([]);
  });

  it('offers avoid plus one plain resolve per card when no weapon is equipped', () => {
    const actions = legalActions(makeState({ room: cards('5S 3D 4H 9C'), dungeon: DUNGEON }));
    expect(actions).toHaveLength(5);
    expect(actions).toEqual(expect.arrayContaining([avoid, resolve(0), resolve(1), resolve(2), resolve(3)]));
  });

  it('omits avoid when the previous room was avoided', () => {
    const actions = legalActions(makeState({ room: cards('5S 3D 4H 9C'), dungeon: DUNGEON, avoidedLastRoom: true }));
    expect(actions).not.toContainEqual(avoid);
  });

  it('omits avoid after a card has been resolved', () => {
    const actions = legalActions(makeState({ room: cards('3D 4H 9C'), dungeon: DUNGEON, resolvedThisTurn: 1 }));
    expect(actions).not.toContainEqual(avoid);
  });

  it('offers both weapon and barehanded for a monster the weapon can fight', () => {
    const actions = legalActions(makeState({ room: cards('5S 3D 4H 2H'), dungeon: DUNGEON, weapon: weapon('7D') }));
    expect(actions).toContainEqual(resolve(0, true));
    expect(actions).toContainEqual(resolve(0, false));
    expect(actions).not.toContainEqual(resolve(0));
  });

  it('offers only a plain resolve for a monster the weapon cannot fight (HR-1)', () => {
    const actions = legalActions(
      makeState({ room: cards('5S 3D 4H 2H'), dungeon: DUNGEON, weapon: weapon('7D', '5C') }),
    );
    expect(actions).toContainEqual(resolve(0));
    expect(actions).not.toContainEqual(resolve(0, true));
    expect(actions).not.toContainEqual(resolve(0, false));
  });

  it('never offers useWeapon for weapons or potions', () => {
    const actions = legalActions(makeState({ room: cards('5S 3D 4H 2H'), dungeon: DUNGEON, weapon: weapon('7D') }));
    for (const i of [1, 2, 3]) {
      expect(actions).toContainEqual(resolve(i));
      expect(actions).not.toContainEqual(resolve(i, true));
    }
  });

  it('only offers actions that step accepts', () => {
    const state = createGame(123);
    for (const action of legalActions(state)) {
      expect(step(state, action).ok).toBe(true);
    }
  });
});
