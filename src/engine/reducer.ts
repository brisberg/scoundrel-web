import { CARDS_PER_TURN, MAX_HEALTH, ROOM_SIZE } from './constants.ts';
import { shuffle } from './rng.ts';
import { buildDeck, cardKind } from './rules/cards.ts';
import { canUseWeapon, damageFor } from './rules/combat.ts';
import { healFor } from './rules/potion.ts';
import { avoidError } from './rules/room.ts';
import type { Action, ActionError, Card, GameState, StepResult } from './types.ts';

export { MAX_HEALTH };

const ok = (state: GameState): StepResult => ({ ok: true, state });
const fail = (error: ActionError): StepResult => ({ ok: false, error });

/** Starts a new turn: tops the Room up to ROOM_SIZE from the Dungeon and resets per-turn flags. */
function dealRoom(state: GameState): GameState {
  const needed = Math.max(0, ROOM_SIZE - state.room.length);
  return {
    ...state,
    room: [...state.room, ...state.dungeon.slice(0, needed)],
    dungeon: state.dungeon.slice(needed),
    resolvedThisTurn: 0,
    potionUsedThisTurn: false,
  };
}

/** Shuffles a fresh deck with `seed` and deals the first Room. */
export function createGame(seed: number): GameState {
  return dealRoom({
    seed,
    dungeon: shuffle(buildDeck(), seed),
    room: [],
    weapon: null,
    discard: [],
    health: MAX_HEALTH,
    resolvedThisTurn: 0,
    potionUsedThisTurn: false,
    avoidedLastRoom: false,
    lastResolved: null,
    status: 'playing',
  });
}

function avoidRoom(state: GameState): StepResult {
  const error = avoidError(state);
  if (error) return fail(error);
  return ok(
    dealRoom({
      ...state,
      dungeon: [...state.dungeon, ...state.room],
      room: [],
      avoidedLastRoom: true,
    }),
  );
}

/** Applies the effect of `card` to `state` (which already has the card removed from the Room). */
function applyCard(state: GameState, card: Card, useWeapon: boolean | undefined): StepResult {
  switch (cardKind(card)) {
    case 'weapon': {
      const oldWeapon = state.weapon ? [state.weapon.card, ...state.weapon.slain] : [];
      return ok({ ...state, weapon: { card, slain: [] }, discard: [...state.discard, ...oldWeapon] });
    }
    case 'potion':
      return ok({
        ...state,
        health: state.health + healFor(state, card),
        potionUsedThisTurn: true,
        discard: [...state.discard, card],
      });
    case 'monster': {
      const usable = canUseWeapon(state.weapon, card);
      if (useWeapon === true && !state.weapon) return fail('NO_WEAPON');
      if (useWeapon === true && !usable) return fail('WEAPON_NOT_USABLE');
      if (useWeapon === undefined && usable) return fail('WEAPON_CHOICE_REQUIRED');

      if (useWeapon && state.weapon) {
        return ok({
          ...state,
          health: state.health - damageFor(card, state.weapon, true),
          weapon: { ...state.weapon, slain: [...state.weapon.slain, card] },
        });
      }
      return ok({
        ...state,
        health: state.health - damageFor(card, state.weapon, false),
        discard: [...state.discard, card],
      });
    }
  }
}

/** Checks for the end of the game, then the end of the turn (rules §3.3, §4). */
function afterResolve(state: GameState): GameState {
  if (state.health <= 0) return { ...state, status: 'lost' };
  if (state.room.length === 0 && state.dungeon.length === 0) return { ...state, status: 'won' };
  if (state.resolvedThisTurn >= CARDS_PER_TURN || state.room.length === 0) {
    return dealRoom({ ...state, avoidedLastRoom: false });
  }
  return state;
}

function resolveCard(state: GameState, index: number, useWeapon: boolean | undefined): StepResult {
  const card = Number.isInteger(index) ? state.room[index] : undefined;
  if (!card) return fail('INVALID_INDEX');

  const result = applyCard(
    {
      ...state,
      room: state.room.filter((_, i) => i !== index),
      resolvedThisTurn: state.resolvedThisTurn + 1,
      lastResolved: card,
    },
    card,
    useWeapon,
  );
  return result.ok ? ok(afterResolve(result.state)) : result;
}

/** Pure transition. Never mutates `state`; never throws on illegal actions. */
export function step(state: GameState, action: Action): StepResult {
  if (state.status !== 'playing') return fail('GAME_OVER');
  switch (action.type) {
    case 'avoidRoom':
      return avoidRoom(state);
    case 'resolveCard':
      return resolveCard(state, action.index, action.useWeapon);
  }
}
