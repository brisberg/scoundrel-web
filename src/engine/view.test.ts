import { describe, expect, it } from 'vitest';
import { cards, makeState, weapon } from './testing/testUtils.ts';
import { toView } from './view.ts';

describe('toView', () => {
  const state = makeState({
    seed: 1234,
    dungeon: cards('6S 7S 8S'),
    room: cards('2D 3H 4H 5H'),
    weapon: weapon('5D', '9C'),
    discard: cards('2S'),
    health: 13,
  });

  it('hides the dungeon order and the seed', () => {
    const view = toView(state);
    expect(view).not.toHaveProperty('dungeon');
    expect(view).not.toHaveProperty('seed');
  });

  it('exposes the dungeon count', () => {
    expect(toView(state).dungeonCount).toBe(3);
  });

  it('passes all public state through unchanged', () => {
    const { dungeon: _dungeon, seed: _seed, ...publicState } = state;
    expect(toView(state)).toEqual({ ...publicState, dungeonCount: 3 });
  });
});
