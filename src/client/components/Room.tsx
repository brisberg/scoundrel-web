import type { Action, Card, LegalMove } from '../../engine/index.ts';
import { cardLabel, moveLabel } from '../cardText.ts';
import { CardFace } from './CardFace.tsx';

interface Props {
  room: readonly Card[];
  moves: readonly LegalMove[];
  resolvedThisTurn: number;
  finalRoom: boolean;
  onMove: (action: Action) => void;
}

export function Room({ room, moves, resolvedThisTurn, finalRoom, onMove }: Props) {
  const avoid = moves.find((m) => m.kind === 'avoidRoom');

  return (
    <section className="room">
      <header className="room__header">
        <h2>Room</h2>
        <span className="muted">
          {finalRoom ? 'Final room: resolve every card' : `Resolved ${resolvedThisTurn} of 3`}
        </span>
        <button type="button" disabled={!avoid} onClick={() => avoid && onMove(avoid.action)}>
          Avoid room
        </button>
      </header>
      <div className="room__cards">
        {room.map((card, index) => {
          const cardMoves = moves.filter((m) => m.roomIndex === index);
          return (
            <div key={cardLabel(card)} className="room__slot">
              <CardFace card={card} highlight={cardMoves.some((m) => m.kind === 'fightWithWeapon')} />
              <div className="room__actions">
                {cardMoves.map((m) => (
                  <button
                    key={m.kind}
                    type="button"
                    className={`move move--${m.kind}`}
                    onClick={() => onMove(m.action)}
                  >
                    {moveLabel(m)}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
