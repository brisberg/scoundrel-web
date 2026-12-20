import type { GameState } from '../types.ts';

/** Final score per rules §5, or null while the game is still being played. */
export function finalScore(state: GameState): number | null {
  throw new Error('Not implemented: finalScore');
}
