import { cardKind, type Card } from '../../engine/index.ts';
import { cardLabel, isRed, rankLabel, suitSymbol } from '../cardText.ts';

const KIND_LABEL = { monster: 'Monster', weapon: 'Weapon', potion: 'Potion' } as const;

interface Props {
  card: Card;
  highlight?: boolean;
  small?: boolean;
}

export function CardFace({ card, highlight = false, small = false }: Props) {
  const kind = cardKind(card);
  const classes = ['card', `card--${kind}`, isRed(card) ? 'card--red' : 'card--black'];
  if (highlight) classes.push('card--highlight');
  if (small) classes.push('card--small');

  return (
    <div className={classes.join(' ')} aria-label={`${cardLabel(card)} ${KIND_LABEL[kind]}`}>
      <span className="card__corner">
        {rankLabel(card.rank)}
        {suitSymbol(card.suit)}
      </span>
      {!small && (
        <>
          <span className="card__pip">{suitSymbol(card.suit)}</span>
          <span className="card__kind">
            {KIND_LABEL[kind]} {card.rank}
          </span>
        </>
      )}
    </div>
  );
}
