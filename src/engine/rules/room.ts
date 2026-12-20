import { ROOM_SIZE } from '../constants.ts';
import type { ActionError, GameState } from '../types.ts';

/** Why the current Room cannot be avoided, or null if it can. */
export function avoidError(state: GameState): ActionError | null {
  if (state.status !== 'playing') return 'GAME_OVER';
  if (state.avoidedLastRoom) return 'AVOID_TWICE';
  if (state.resolvedThisTurn > 0) return 'AVOID_AFTER_RESOLVE';
  if (state.room.length < ROOM_SIZE) return 'AVOID_PARTIAL_ROOM';
  return null;
}

export function canAvoidRoom(state: GameState): boolean {
  return avoidError(state) === null;
}
