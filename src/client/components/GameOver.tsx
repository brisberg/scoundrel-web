import type { GameStatus } from '../../engine/index.ts';

interface Props {
  status: Exclude<GameStatus, 'playing'>;
  score: number;
  seed: number;
  onNewGame: () => void;
  onReplay: (seed: number) => void;
}

export function GameOver({ status, score, seed, onNewGame, onReplay }: Props) {
  return (
    <div className="gameover" role="dialog" aria-modal="true" aria-labelledby="gameover-title">
      <div className="gameover__panel">
        <h2 id="gameover-title">{status === 'won' ? 'You escaped the dungeon!' : 'You died in the dungeon.'}</h2>
        <p className="gameover__score">Score: {score}</p>
        <p className="muted">Seed {seed}</p>
        <div className="gameover__buttons">
          <button type="button" onClick={onNewGame}>
            New game
          </button>
          <button type="button" onClick={() => onReplay(seed)}>
            Replay this seed
          </button>
        </div>
      </div>
    </div>
  );
}
