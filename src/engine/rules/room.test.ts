import { describe, expect, it } from 'vitest';
import { cards, makeState } from '../testing/testUtils.ts';
import { canAvoidRoom } from './room.ts';

const FULL_ROOM = cards('2S 3D 4H 5C');
const DUNGEON = cards('6S 7S 8S 9S');

describe('canAvoidRoom', () => {
  it('allows avoiding an untouched full room', () => {
    expect(canAvoidRoom(makeState({ room: FULL_ROOM, dungeon: DUNGEON }))).toBe(true);
  });

  it('forbids avoiding two rooms in a row', () => {
    expect(canAvoidRoom(makeState({ room: FULL_ROOM, dungeon: DUNGEON, avoidedLastRoom: true }))).toBe(false);
  });

  it('forbids avoiding once a card in the room has been resolved', () => {
    expect(
      canAvoidRoom(makeState({ room: cards('3D 4H 5C'), dungeon: DUNGEON, resolvedThisTurn: 1 })),
    ).toBe(false);
  });

  it('HR-2: forbids avoiding a room with fewer than 4 cards', () => {
    expect(canAvoidRoom(makeState({ room: cards('3D 4H 5C'), dungeon: [] }))).toBe(false);
  });

  it('forbids avoiding once the game is over', () => {
    expect(canAvoidRoom(makeState({ room: FULL_ROOM, dungeon: DUNGEON, status: 'lost', health: 0 }))).toBe(false);
  });
});
