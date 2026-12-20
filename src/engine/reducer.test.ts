import { describe, expect, it } from 'vitest';
import { MAX_HEALTH, ROOM_SIZE } from './constants.ts';
import { createGame, step } from './reducer.ts';
import { createRng, shuffle } from './rng.ts';
import { buildDeck, cardKind } from './rules/cards.ts';
import { legalMoves } from './rules/legal.ts';
import { finalScore } from './rules/scoring.ts';
import { avoid, card, cards, expectOk, makeState, play, resolve, weapon } from './testing/testUtils.ts';
import type { Card, GameState } from './types.ts';

/** Enough cards that the "final room" rules (HR-2) do not kick in. */
const DUNGEON = cards('6S 7S 8S 9S 10S');

const key = (c: Card) => `${c.rank}${c.suit}`;
const allCards = (s: GameState): Card[] => [
  ...s.dungeon,
  ...s.room,
  ...s.discard,
  ...(s.weapon ? [s.weapon.card, ...s.weapon.slain] : []),
];

describe('createGame', () => {
  it('starts at full health with nothing equipped', () => {
    const s = createGame(1);
    expect(s).toMatchObject({
      seed: 1,
      health: 20,
      weapon: null,
      discard: [],
      resolvedThisTurn: 0,
      potionUsedThisTurn: false,
      avoidedLastRoom: false,
      lastResolved: null,
      status: 'playing',
    });
  });

  it('deals a room of 4 and leaves 40 in the dungeon', () => {
    const s = createGame(1);
    expect(s.room).toHaveLength(4);
    expect(s.dungeon).toHaveLength(40);
  });

  it('uses exactly the 44-card deck', () => {
    expect(allCards(createGame(1)).map(key).sort()).toEqual(buildDeck().map(key).sort());
  });

  it('deals the room from the top of shuffle(buildDeck(), seed)', () => {
    const shuffled = shuffle(buildDeck(), 77);
    const s = createGame(77);
    expect(s.room).toEqual(shuffled.slice(0, 4));
    expect(s.dungeon).toEqual(shuffled.slice(4));
  });

  it('is deterministic for a given seed', () => {
    expect(createGame(5)).toEqual(createGame(5));
  });

  it('differs between seeds', () => {
    expect(createGame(5).dungeon).not.toEqual(createGame(6).dungeon);
  });
});

describe('step: general', () => {
  it('does not mutate the input state', () => {
    const s = makeState({ room: cards('5S 3D 4H 9C'), dungeon: DUNGEON, weapon: weapon('2D', '8C') });
    const snapshot: unknown = JSON.parse(JSON.stringify(s));
    step(s, resolve(0));
    step(s, resolve(1));
    step(s, avoid);
    expect(s).toEqual(snapshot);
  });

  it.each(['won', 'lost'] as const)('rejects every action with GAME_OVER when %s', (status) => {
    const s = makeState({ room: cards('5S 3D 4H 9C'), dungeon: DUNGEON, status });
    expect(step(s, avoid)).toEqual({ ok: false, error: 'GAME_OVER' });
    expect(step(s, resolve(0))).toEqual({ ok: false, error: 'GAME_OVER' });
  });

  it.each([-1, 4, 1.5])('rejects room index %s with INVALID_INDEX', (index) => {
    const s = makeState({ room: cards('5S 3D 4H 9C'), dungeon: DUNGEON });
    expect(step(s, resolve(index))).toEqual({ ok: false, error: 'INVALID_INDEX' });
  });
});

describe('step: avoidRoom', () => {
  it('HR-4: puts the room on the bottom of the dungeon in order, and deals a new room from the top', () => {
    const s = makeState({ room: cards('AS 2D 3H 4C'), dungeon: cards('5S 6S 7S 8S 9S 10S') });
    const next = expectOk(step(s, avoid));
    expect(next.room).toEqual(cards('5S 6S 7S 8S'));
    expect(next.dungeon).toEqual(cards('9S 10S AS 2D 3H 4C'));
    expect(next.avoidedLastRoom).toBe(true);
    expect(next.resolvedThisTurn).toBe(0);
  });

  it('rejects avoiding two rooms in a row with AVOID_TWICE', () => {
    const s = makeState({ room: cards('AS 2D 3H 4C'), dungeon: DUNGEON, avoidedLastRoom: true });
    expect(step(s, avoid)).toEqual({ ok: false, error: 'AVOID_TWICE' });
  });

  it('rejects avoiding after resolving a card with AVOID_AFTER_RESOLVE', () => {
    const s = play(makeState({ room: cards('AS 2D 3H 4C'), dungeon: DUNGEON }), resolve(1));
    expect(step(s, avoid)).toEqual({ ok: false, error: 'AVOID_AFTER_RESOLVE' });
  });

  it('HR-2: rejects avoiding a room of fewer than 4 cards with AVOID_PARTIAL_ROOM', () => {
    const s = makeState({ room: cards('2D 3H 4C'), dungeon: [] });
    expect(step(s, avoid)).toEqual({ ok: false, error: 'AVOID_PARTIAL_ROOM' });
  });

  it('other deck sizes: avoiding a full room with an empty dungeon deals the same cards back and spends the avoid', () => {
    const s = makeState({ room: cards('AS 2D 3H 4C'), dungeon: [] });
    const next = expectOk(step(s, avoid));
    expect(next.room).toEqual(cards('AS 2D 3H 4C'));
    expect(next.dungeon).toEqual([]);
    expect(next.avoidedLastRoom).toBe(true);
  });

  it('allows avoiding again after facing a room', () => {
    const s = makeState({ room: cards('2D 3H 4H 5H'), dungeon: cards('6D 7D 8D 9D 10D 2C 3C 4C') });
    const afterFacing = play(s, avoid, resolve(0), resolve(0), resolve(0));
    expect(afterFacing.avoidedLastRoom).toBe(false);
    expect(step(afterFacing, avoid).ok).toBe(true);
  });
});

describe('step: weapons', () => {
  it('equips a weapon from the room', () => {
    const s = makeState({ room: cards('5D 2S 3S 4S'), dungeon: DUNGEON });
    const next = expectOk(step(s, resolve(0)));
    expect(next.weapon).toEqual(weapon('5D'));
    expect(next.room).toEqual(cards('2S 3S 4S'));
    expect(next.resolvedThisTurn).toBe(1);
    expect(next.lastResolved).toEqual(card('5D'));
  });

  it('discards the old weapon and its slain monsters when equipping a new one', () => {
    const s = makeState({ room: cards('7D 2S 3S 4S'), dungeon: DUNGEON, weapon: weapon('3D', 'KS 9C') });
    const next = expectOk(step(s, resolve(0)));
    expect(next.weapon).toEqual(weapon('7D'));
    expect(next.discard).toEqual(expect.arrayContaining(cards('3D KS 9C')));
    expect(next.discard).toHaveLength(3);
  });

  it('ignores useWeapon when resolving a weapon card', () => {
    const s = makeState({ room: cards('7D 2S 3S 4S'), dungeon: DUNGEON });
    expect(expectOk(step(s, resolve(0, true))).weapon).toEqual(weapon('7D'));
  });
});

describe('step: potions', () => {
  it('heals by the potion value and discards it', () => {
    const s = makeState({ room: cards('5H 2S 3S 4S'), dungeon: DUNGEON, health: 10 });
    const next = expectOk(step(s, resolve(0)));
    expect(next.health).toBe(15);
    expect(next.discard).toEqual(cards('5H'));
    expect(next.potionUsedThisTurn).toBe(true);
  });

  it('caps health at 20', () => {
    const s = makeState({ room: cards('9H 2S 3S 4S'), dungeon: DUNGEON, health: 15 });
    expect(expectOk(step(s, resolve(0))).health).toBe(20);
  });

  it('discards a second potion in the same turn without healing, and counts it as resolved', () => {
    const s = makeState({ room: cards('2H 9H 3S 4S'), dungeon: DUNGEON, health: 5 });
    const next = play(s, resolve(0), resolve(0));
    expect(next.health).toBe(7);
    expect(next.discard).toEqual(expect.arrayContaining(cards('2H 9H')));
    expect(next.resolvedThisTurn).toBe(2);
  });

  it('allows a potion to heal again in the next turn', () => {
    const s = makeState({ room: cards('2H 3D 4D 5D'), dungeon: cards('9H 6D 7D 8D 10D'), health: 5 });
    const nextTurn = play(s, resolve(0), resolve(0), resolve(0));
    expect(nextTurn.potionUsedThisTurn).toBe(false);
    const potionIndex = nextTurn.room.findIndex((c) => c.suit === 'hearts');
    expect(expectOk(step(nextTurn, resolve(potionIndex))).health).toBe(16);
  });
});

describe('step: monsters', () => {
  it('barehanded with no weapon: takes full damage and discards the monster', () => {
    const s = makeState({ room: cards('9S 2H 3H 4H'), dungeon: DUNGEON });
    const next = expectOk(step(s, resolve(0)));
    expect(next.health).toBe(11);
    expect(next.discard).toEqual(cards('9S'));
    expect(next.lastResolved).toEqual(card('9S'));
  });

  it('with a weapon: takes reduced damage and stacks the monster on the weapon', () => {
    const s = makeState({ room: cards('9S 2H 3H 4H'), dungeon: DUNGEON, weapon: weapon('5D', 'JC') });
    const next = expectOk(step(s, resolve(0, true)));
    expect(next.health).toBe(16);
    expect(next.weapon).toEqual(weapon('5D', 'JC 9S'));
    expect(next.discard).toEqual([]);
  });

  it('with a weapon stronger than the monster: takes no damage', () => {
    const s = makeState({ room: cards('3C 2H 3H 4H'), dungeon: DUNGEON, weapon: weapon('8D') });
    expect(expectOk(step(s, resolve(0, true))).health).toBe(20);
  });

  it('declining a usable weapon: takes full damage and leaves the weapon untouched', () => {
    const s = makeState({ room: cards('9S 2H 3H 4H'), dungeon: DUNGEON, weapon: weapon('5D') });
    const next = expectOk(step(s, resolve(0, false)));
    expect(next.health).toBe(11);
    expect(next.weapon).toEqual(weapon('5D'));
    expect(next.discard).toEqual(cards('9S'));
  });

  it('requires an explicit choice when the weapon is usable (WEAPON_CHOICE_REQUIRED)', () => {
    const s = makeState({ room: cards('9S 2H 3H 4H'), dungeon: DUNGEON, weapon: weapon('5D') });
    expect(step(s, resolve(0))).toEqual({ ok: false, error: 'WEAPON_CHOICE_REQUIRED' });
  });

  it('rejects useWeapon with no weapon equipped (NO_WEAPON)', () => {
    const s = makeState({ room: cards('9S 2H 3H 4H'), dungeon: DUNGEON });
    expect(step(s, resolve(0, true))).toEqual({ ok: false, error: 'NO_WEAPON' });
  });

  it('HR-1: rejects using a weapon on a monster equal to its last kill (WEAPON_NOT_USABLE)', () => {
    const s = makeState({ room: cards('7S 2H 3H 4H'), dungeon: DUNGEON, weapon: weapon('5D', '7C') });
    expect(step(s, resolve(0, true))).toEqual({ ok: false, error: 'WEAPON_NOT_USABLE' });
  });

  it('fights barehanded without needing useWeapon when the weapon is not usable', () => {
    const s = makeState({ room: cards('7S 2H 3H 4H'), dungeon: DUNGEON, weapon: weapon('5D', '7C') });
    const next = expectOk(step(s, resolve(0)));
    expect(next.health).toBe(13);
    expect(next.weapon).toEqual(weapon('5D', '7C'));
  });

  it('loses the game when health reaches exactly 0', () => {
    const s = makeState({ room: cards('8S 2H 3H 4H'), dungeon: DUNGEON, health: 8 });
    const next = expectOk(step(s, resolve(0)));
    expect(next.health).toBe(0);
    expect(next.status).toBe('lost');
  });

  it('loses the game and keeps negative health when overkilled', () => {
    const s = makeState({ room: cards('KS 2H 3H 4H'), dungeon: DUNGEON, health: 5 });
    const next = expectOk(step(s, resolve(0)));
    expect(next.health).toBe(-8);
    expect(next.status).toBe('lost');
  });
});

describe('step: turn flow', () => {
  it('stays in the same room after 2 of 3 cards', () => {
    const s = makeState({ room: cards('2D 3H 4H 5H'), dungeon: DUNGEON });
    const next = play(s, resolve(0), resolve(0));
    expect(next.room).toEqual(cards('4H 5H'));
    expect(next.dungeon).toEqual(DUNGEON);
    expect(next.resolvedThisTurn).toBe(2);
  });

  it('after 3 cards, deals a new room: the leftover card first, then 3 from the dungeon', () => {
    const s = makeState({ room: cards('2D 3H 4H 5H'), dungeon: cards('6S 7S 8S 9S 10S'), potionUsedThisTurn: false });
    const next = play(s, resolve(0), resolve(0), resolve(0));
    expect(next.room).toEqual(cards('5H 6S 7S 8S'));
    expect(next.dungeon).toEqual(cards('9S 10S'));
    expect(next.resolvedThisTurn).toBe(0);
    expect(next.potionUsedThisTurn).toBe(false);
    expect(next.avoidedLastRoom).toBe(false);
  });

  it('lets the player choose which card to leave behind', () => {
    const s = makeState({ room: cards('2D 3H 4H 5H'), dungeon: DUNGEON });
    const next = play(s, resolve(3), resolve(1), resolve(1));
    expect(next.room[0]).toEqual(card('2D'));
  });
});

describe('step: final room (HR-2)', () => {
  it('other deck sizes: with a full room and an empty dungeon, the leftover card forms its own room', () => {
    const s = makeState({ room: cards('2D 3H 4H 5H'), dungeon: [] });
    const afterThree = play(s, resolve(0), resolve(0), resolve(0));
    expect(afterThree.status).toBe('playing');
    expect(afterThree.room).toEqual(cards('5H'));
    expect(afterThree.resolvedThisTurn).toBe(0);

    const done = expectOk(step(afterThree, resolve(0)));
    expect(done.status).toBe('won');
    expect(done.room).toEqual([]);
  });

  it('other deck sizes: a leftover plus a short dungeon forms a room that must be fully cleared', () => {
    const s = makeState({ room: cards('2D 3D 4D 5H'), dungeon: cards('6H 7H') });
    const lastRoom = play(s, resolve(0), resolve(0), resolve(0));
    expect(lastRoom.room).toEqual(cards('5H 6H 7H'));
    expect(lastRoom.dungeon).toEqual([]);
    expect(step(lastRoom, avoid)).toEqual({ ok: false, error: 'AVOID_PARTIAL_ROOM' });

    const done = play(lastRoom, resolve(0), resolve(0), resolve(0));
    expect(done.status).toBe('won');
  });

  it('standard ending (44 cards): the final room has 2 cards and the game is won after both, not 3', () => {
    const s = makeState({ room: cards('2D 3H'), dungeon: [] });
    expect(play(s, resolve(0), resolve(0)).status).toBe('won');
  });

  it('dying on the very last card is a loss, not a win', () => {
    const s = makeState({ room: cards('KS'), dungeon: [], health: 5 });
    expect(expectOk(step(s, resolve(0))).status).toBe('lost');
  });

  it('records the final card for the potion bonus', () => {
    const s = makeState({ room: cards('9H'), dungeon: [], health: 20 });
    expect(expectOk(step(s, resolve(0))).lastResolved).toEqual(card('9H'));
  });
});

describe('step: whole-game invariants', () => {
  /** Plays the first legal action until the game ends. */
  function autoplay(seed: number): GameState[] {
    const states = [createGame(seed)];
    for (let i = 0; i < 500; i++) {
      const current = states[states.length - 1]!;
      if (current.status !== 'playing') return states;
      const action = legalMoves(current)[0]?.action;
      if (!action) throw new Error('No legal actions while playing');
      states.push(expectOk(step(current, action)));
    }
    throw new Error('Game did not terminate');
  }

  it.each([1, 2, 3, 42, 1000])('seed %s: terminates, and every state holds exactly the 44 deck cards', (seed) => {
    const deck = buildDeck().map(key).sort();
    for (const s of autoplay(seed)) {
      expect(allCards(s).map(key).sort()).toEqual(deck);
    }
  });

  it('replaying the same seed and actions reproduces the same final state', () => {
    expect(autoplay(9).at(-1)).toEqual(autoplay(9).at(-1));
  });
});

describe('step: random playouts', () => {
  const GAMES = 300;

  /** Checks every invariant that must hold for any state reachable by playing from `deck`. */
  function checkInvariants(s: GameState, deck: string[], where: string): void {
    expect(allCards(s).map(key).sort(), `${where}: card conservation`).toEqual(deck);
    expect(s.health, `${where}: health cap`).toBeLessThanOrEqual(MAX_HEALTH);

    const slain = s.weapon?.slain ?? [];
    expect(slain.every((c) => cardKind(c) === 'monster'), `${where}: only monsters on the weapon`).toBe(true);
    expect(
      slain.every((c, i) => i === 0 || c.rank < slain[i - 1]!.rank),
      `${where}: weapon stack strictly decreasing (HR-1)`,
    ).toBe(true);

    switch (s.status) {
      case 'playing':
        expect(s.room.length, `${where}: room not empty while playing`).toBeGreaterThan(0);
        expect(s.resolvedThisTurn, `${where}: turn ends at 3 cards`).toBeLessThan(3);
        if (s.dungeon.length > 0) {
          expect(s.room.length + s.resolvedThisTurn, `${where}: room was dealt full`).toBe(ROOM_SIZE);
        }
        expect(finalScore(s), `${where}: no score while playing`).toBeNull();
        break;
      case 'won':
        expect(s.health, `${where}: alive on victory`).toBeGreaterThan(0);
        expect(s.room.length + s.dungeon.length, `${where}: everything resolved on victory`).toBe(0);
        expect(finalScore(s), `${where}: victory score`).toBeGreaterThan(0);
        break;
      case 'lost':
        expect(s.health, `${where}: dead on loss`).toBeLessThanOrEqual(0);
        expect(finalScore(s), `${where}: loss score`).toBeLessThanOrEqual(0);
        break;
    }
  }

  interface PlayoutStats {
    won: number;
    lost: number;
    /** Sizes of final Rooms (dealt with an empty Dungeon) seen across all games. */
    finalRoomSizes: Set<number>;
  }

  /**
   * Plays random legal moves until the game ends, checking invariants and every move's
   * healthChange preview at each step.
   */
  function randomPlayout(start: GameState, pick: () => number, label: string, stats: PlayoutStats): void {
    const deck = allCards(start).map(key).sort();
    let state = start;
    for (let turn = 0; turn < 500; turn++) {
      const where = `${label}, move ${turn}`;
      checkInvariants(state, deck, where);
      if (state.status !== 'playing') {
        stats[state.status]++;
        return;
      }
      if (state.dungeon.length === 0 && state.resolvedThisTurn === 0) stats.finalRoomSizes.add(state.room.length);

      const moves = legalMoves(state);
      expect(moves.length, `${where}: legal moves exist while playing`).toBeGreaterThan(0);
      for (const m of moves) {
        const result = step(state, m.action);
        if (!result.ok) expect.fail(`${where}: legal move ${JSON.stringify(m.action)} rejected: ${result.error}`);
        expect(result.state.health - state.health, `${where}: healthChange preview for ${m.kind}`).toBe(m.healthChange);
      }

      state = expectOk(step(state, moves[Math.floor(pick() * moves.length)]!.action));
    }
    throw new Error(`${label}: game did not terminate`);
  }

  const newStats = (): PlayoutStats => ({ won: 0, lost: 0, finalRoomSizes: new Set() });

  it(`${GAMES} full-deck games of random legal moves keep every invariant`, () => {
    const stats = newStats();
    for (let seed = 0; seed < GAMES; seed++) {
      randomPlayout(createGame(seed), createRng(~seed), `full deck, seed ${seed}`, stats);
    }
    expect(stats.won + stats.lost).toBe(GAMES);
    expect([...stats.finalRoomSizes].filter((n) => n !== 2), 'full-deck final rooms are always 2 cards').toEqual([]);
  });

  it(`${GAMES} random smaller-deck games reach both outcomes and every final-room size`, () => {
    const stats = newStats();
    for (let seed = 0; seed < GAMES; seed++) {
      const pick = createRng(~seed);
      const deck = shuffle(buildDeck(), seed).slice(0, 1 + Math.floor(pick() * 44));
      const start = makeState({ seed, room: deck.slice(0, ROOM_SIZE), dungeon: deck.slice(ROOM_SIZE) });
      randomPlayout(start, pick, `${deck.length}-card deck, seed ${seed}`, stats);
    }
    expect(stats.won, 'some games are won').toBeGreaterThan(0);
    expect(stats.lost, 'some games are lost').toBeGreaterThan(0);
    expect([...stats.finalRoomSizes].sort()).toEqual([1, 2, 3, 4]);
  });
});
