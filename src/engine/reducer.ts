import type { Action, GameState, StepResult } from './types.ts';

export const MAX_HEALTH = 20;

/** Shuffles a fresh deck with `seed` and deals the first Room. */
export function createGame(seed: number): GameState {
  throw new Error('Not implemented: createGame');
}

/** Pure transition. Never mutates `state`; never throws on illegal actions. */
export function step(state: GameState, action: Action): StepResult {
  throw new Error('Not implemented: step');
}
