import { useCallback, useEffect, useMemo, useReducer } from 'react';
import {
  createGame,
  finalScore,
  legalMoves,
  step,
  toView,
  type Action,
  type ActionError,
  type GameState,
  type GameView,
  type LegalMove,
} from '../../engine/index.ts';

interface HookState {
  /** Every state since the game started; the last entry is current. */
  readonly history: readonly GameState[];
  readonly lastError: ActionError | null;
}

type HookAction =
  | { readonly type: 'step'; readonly action: Action }
  | { readonly type: 'undo' }
  | { readonly type: 'newGame'; readonly seed: number };

const current = (s: HookState): GameState => s.history[s.history.length - 1]!;

function reducer(s: HookState, a: HookAction): HookState {
  switch (a.type) {
    case 'step': {
      const result = step(current(s), a.action);
      if (!result.ok) return { ...s, lastError: result.error };
      return { history: [...s.history, result.state], lastError: null };
    }
    case 'undo':
      return s.history.length > 1 ? { history: s.history.slice(0, -1), lastError: null } : s;
    case 'newGame':
      return { history: [createGame(a.seed)], lastError: null };
  }
}

export const randomSeed = (): number => Math.floor(Math.random() * 2 ** 32);

export interface Scoundrel {
  /** Everything the UI may render. The Dungeon order is not included. */
  readonly view: GameView;
  /** Every legal move with its kind and health change; empty once the game is over. */
  readonly moves: readonly LegalMove[];
  /** Final score once the game is over; null while playing. */
  readonly score: number | null;
  /** The game's seed, revealed only once the game is over (it would give away the Dungeon order). */
  readonly seed: number | null;
  /** Set when the last dispatched action was rejected; cleared by the next accepted one. */
  readonly lastError: ActionError | null;
  readonly canUndo: boolean;
  readonly dispatch: (action: Action) => void;
  readonly undo: () => void;
  readonly newGame: (seed?: number) => void;
}

export function useScoundrel(initialSeed: number = randomSeed()): Scoundrel {
  const [state, send] = useReducer(reducer, initialSeed, (seed) => ({
    history: [createGame(seed)],
    lastError: null,
  }));

  const game = current(state);
  const view = useMemo(() => toView(game), [game]);
  const moves = useMemo(() => legalMoves(game), [game]);

  const dispatch = useCallback((action: Action) => send({ type: 'step', action }), []);
  const undo = useCallback(() => send({ type: 'undo' }), []);
  const newGame = useCallback((seed: number = randomSeed()) => send({ type: 'newGame', seed }), []);

  useEffect(() => {
    if (import.meta.env.DEV && state.lastError) console.warn(`Rejected action: ${state.lastError}`);
  }, [state.lastError]);

  return {
    view,
    moves,
    score: finalScore(game),
    seed: game.status === 'playing' ? null : game.seed,
    lastError: state.lastError,
    canUndo: state.history.length > 1,
    dispatch,
    undo,
    newGame,
  };
}
