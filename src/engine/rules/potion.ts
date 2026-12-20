import type { Card, GameState } from '../types.ts';

/** Health actually gained if `potion` were resolved now: capped at max health, 0 if a potion already healed this turn. */
export function healFor(state: GameState, potion: Card): number {
  throw new Error('Not implemented: healFor');
}
