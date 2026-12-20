import { MAX_HEALTH } from '../constants.ts';
import type { GameState } from '../types.ts';
import { cardKind } from './cards.ts';

/** Final score per rules §5, or null while the game is still being played. */
export function finalScore(state: GameState): number | null {
  switch (state.status) {
    case 'playing':
      return null;
    case 'won': {
      const last = state.lastResolved;
      const bonus = state.health === MAX_HEALTH && last && cardKind(last) === 'potion' ? last.rank : 0;
      return state.health + bonus;
    }
    case 'lost': {
      const unresolvedMonsters = [...state.dungeon, ...state.room].filter((c) => cardKind(c) === 'monster');
      return unresolvedMonsters.reduce((score, monster) => score - monster.rank, state.health);
    }
  }
}
