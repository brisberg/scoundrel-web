import { MAX_HEALTH, type GameView } from '../../engine/index.ts';

interface Props {
  view: GameView;
}

export function StatusBar({ view }: Props) {
  const healthPct = Math.max(0, Math.min(100, (view.health / MAX_HEALTH) * 100));
  return (
    <section className="status">
      <div className="status__health" aria-label={`Health ${view.health} of ${MAX_HEALTH}`}>
        <span className="status__label">Health</span>
        <div className="healthbar">
          <div className="healthbar__fill" style={{ width: `${healthPct}%` }} />
          <span className="healthbar__text">
            {view.health} / {MAX_HEALTH}
          </span>
        </div>
      </div>
      <div className="status__stat">
        <span className="status__label">Dungeon</span>
        <span className="status__value">{view.dungeonCount}</span>
      </div>
      <div className="status__stat">
        <span className="status__label">Discard</span>
        <span className="status__value">{view.discard.length}</span>
      </div>
    </section>
  );
}
