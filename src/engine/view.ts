import type { GameState, GameView } from './types.ts';

export function toView(state: GameState): GameView {
  const { dungeon, seed: _seed, ...publicState } = state;
  return { ...publicState, dungeonCount: dungeon.length };
}
