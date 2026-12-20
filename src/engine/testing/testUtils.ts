import { expect } from 'vitest';
import { step } from '../reducer.ts';
import type { Action, Card, GameState, Rank, StepResult, Suit } from '../types.ts';

const SUITS: Record<string, Suit> = { C: 'clubs', S: 'spades', D: 'diamonds', H: 'hearts' };
const FACES: Record<string, Rank> = { J: 11, Q: 12, K: 13, A: 14 };

/** Parses a card code such as `'5S'`, `'10D'`, `'KC'`, `'7H'`. */
export function card(code: string): Card {
  const suit = SUITS[code.slice(-1)];
  const rankText = code.slice(0, -1);
  const rank = FACES[rankText] ?? (Number(rankText) as Rank);
  if (!suit || !(rank >= 2 && rank <= 14)) throw new Error(`Bad card code: ${code}`);
  return { suit, rank };
}

/** Parses a space-separated list of card codes. Empty string gives an empty list. */
export function cards(codes: string): Card[] {
  return codes.trim() === '' ? [] : codes.trim().split(/\s+/).map(card);
}

export function weapon(code: string, slain = ''): GameState['weapon'] {
  return { card: card(code), slain: cards(slain) };
}

/** Builds a mid-game state. Defaults: full health, start of a fresh turn, empty zones. */
export function makeState(overrides: Partial<GameState> = {}): GameState {
  return {
    seed: 0,
    dungeon: [],
    room: [],
    weapon: null,
    discard: [],
    health: 20,
    resolvedThisTurn: 0,
    potionUsedThisTurn: false,
    avoidedLastRoom: false,
    lastResolved: null,
    status: 'playing',
    ...overrides,
  };
}

export function expectOk(result: StepResult): GameState {
  if (!result.ok) expect.fail(`Expected ok, got error ${result.error}`);
  return result.state;
}

/** Applies actions in order, failing the test if any is rejected. */
export function play(state: GameState, ...actions: Action[]): GameState {
  return actions.reduce((s, a) => expectOk(step(s, a)), state);
}

export const resolve = (index: number, useWeapon?: boolean): Action =>
  useWeapon === undefined ? { type: 'resolveCard', index } : { type: 'resolveCard', index, useWeapon };

export const avoid: Action = { type: 'avoidRoom' };
