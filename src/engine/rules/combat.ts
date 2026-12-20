import type { Card, EquippedWeapon } from '../types.ts';

/** Whether `weapon` may be used against `monster` (HR-1: strictly lower than the last monster slain). */
export function canUseWeapon(weapon: EquippedWeapon | null, monster: Card): boolean {
  if (!weapon) return false;
  const lastSlain = weapon.slain.at(-1);
  return lastSlain === undefined || monster.rank < lastSlain.rank;
}

/** Health lost fighting `monster`. Assumes the choice is legal. */
export function damageFor(monster: Card, weapon: EquippedWeapon | null, useWeapon: boolean): number {
  if (useWeapon && weapon) return Math.max(0, monster.rank - weapon.card.rank);
  return monster.rank;
}
