import type { GameState, LegalMove } from '../types.ts';
import { cardKind } from './cards.ts';
import { canUseWeapon, damageFor } from './combat.ts';
import { healFor } from './potion.ts';
import { canAvoidRoom } from './room.ts';

/** Negates damage without producing -0. */
const loss = (damage: number) => (damage === 0 ? 0 : -damage);

/**
 * Every move `step` would accept, annotated with its effect. Actions are in canonical form:
 * `useWeapon` is present (as both true and false) only for monsters the equipped weapon can be used on.
 * Each potion yields exactly one move: `drinkPotion` or `discardPotion`, never both (HR-5).
 */
export function legalMoves(state: GameState): LegalMove[] {
  if (state.status !== 'playing') return [];

  const moves: LegalMove[] = [];
  if (canAvoidRoom(state)) {
    moves.push({ action: { type: 'avoidRoom' }, kind: 'avoidRoom', roomIndex: null, healthChange: 0 });
  }

  state.room.forEach((card, index) => {
    switch (cardKind(card)) {
      case 'weapon':
        moves.push({ action: { type: 'resolveCard', index }, kind: 'equipWeapon', roomIndex: index, healthChange: 0 });
        break;
      case 'potion':
        moves.push({
          action: { type: 'resolveCard', index },
          kind: state.potionUsedThisTurn ? 'discardPotion' : 'drinkPotion',
          roomIndex: index,
          healthChange: healFor(state, card),
        });
        break;
      case 'monster':
        if (canUseWeapon(state.weapon, card)) {
          moves.push({
            action: { type: 'resolveCard', index, useWeapon: true },
            kind: 'fightWithWeapon',
            roomIndex: index,
            healthChange: loss(damageFor(card, state.weapon, true)),
          });
          moves.push({
            action: { type: 'resolveCard', index, useWeapon: false },
            kind: 'fightBarehanded',
            roomIndex: index,
            healthChange: loss(damageFor(card, state.weapon, false)),
          });
        } else {
          moves.push({
            action: { type: 'resolveCard', index },
            kind: 'fightBarehanded',
            roomIndex: index,
            healthChange: loss(damageFor(card, null, false)),
          });
        }
        break;
    }
  });
  return moves;
}
