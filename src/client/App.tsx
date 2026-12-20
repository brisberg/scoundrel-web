import { GameOver } from './components/GameOver.tsx';
import { Room } from './components/Room.tsx';
import { StatusBar } from './components/StatusBar.tsx';
import { WeaponPanel } from './components/WeaponPanel.tsx';
import { useScoundrel } from './hooks/useScoundrel.ts';

/** `?seed=N` starts a specific game (for replays, testing, and sharing). */
function seedFromUrl(): number | undefined {
  const raw = new URLSearchParams(window.location.search).get('seed');
  const seed = raw === null ? NaN : Number(raw);
  return Number.isInteger(seed) && seed >= 0 ? seed : undefined;
}

export function App() {
  const game = useScoundrel(seedFromUrl());
  const { view, moves } = game;

  return (
    <main className="app">
      <header className="app__header">
        <h1>Scoundrel</h1>
        <div className="app__controls">
          <button type="button" onClick={game.undo} disabled={!game.canUndo}>
            Undo
          </button>
          <button type="button" onClick={() => game.newGame()}>
            New game
          </button>
        </div>
      </header>

      <StatusBar view={view} />

      <Room
        room={view.room}
        moves={moves}
        resolvedThisTurn={view.resolvedThisTurn}
        finalRoom={view.dungeonCount === 0}
        onMove={game.dispatch}
      />

      <WeaponPanel weapon={view.weapon} active={moves.some((m) => m.kind === 'fightWithWeapon')} />

      {view.status !== 'playing' && game.score !== null && game.seed !== null && (
        <GameOver
          status={view.status}
          score={game.score}
          seed={game.seed}
          onNewGame={() => game.newGame()}
          onReplay={game.newGame}
        />
      )}
    </main>
  );
}
