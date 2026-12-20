import type { Card, EquippedWeapon } from '../types.ts';

/** Whether `weapon` may be used against `monster` (HR-1: strictly lower than the last monster slain). */
export function canUseWeapon(weapon: EquippedWeapon | null, monster: Card): boolean {
  throw new Error('Not implemented: canUseWeapon');
}

/** Health lost fighting `monster`. Assumes the choice is legal. */
export function damageFor(monster: Card, weapon: EquippedWeapon | null, useWeapon: boolean): number {
  throw new Error('Not implemented: damageFor');
}
