import type { Action, GameState } from '../types.ts';

/**
 * Every action `step` would accept, in canonical form: `useWeapon` is present (as both
 * true and false) only for monsters the equipped weapon can be used on.
 */
export function legalActions(state: GameState): Action[] {
  throw new Error('Not implemented: legalActions');
}
