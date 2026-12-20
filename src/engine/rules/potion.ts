import { MAX_HEALTH } from '../constants.ts';
import type { Card, GameState } from '../types.ts';

/** Health actually gained if `potion` were resolved now: capped at max health, 0 if a potion already healed this turn. */
export function healFor(state: GameState, potion: Card): number {
  if (state.potionUsedThisTurn) return 0;
  return Math.max(0, Math.min(potion.rank, MAX_HEALTH - state.health));
}
