import type { GameState, LegalMove } from '../types.ts';

/**
 * Every move `step` would accept, annotated with its effect. Actions are in canonical form:
 * `useWeapon` is present (as both true and false) only for monsters the equipped weapon can be used on.
 * Each potion yields exactly one move: `drinkPotion` or `discardPotion`, never both (HR-5).
 */
export function legalMoves(state: GameState): LegalMove[] {
  throw new Error('Not implemented: legalMoves');
}
