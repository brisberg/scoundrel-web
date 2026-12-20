import { describe, expect, it } from 'vitest';
import { card, weapon } from '../testing/testUtils.ts';
import { canUseWeapon, damageFor } from './combat.ts';

describe('canUseWeapon', () => {
  it('is false with no weapon equipped', () => {
    expect(canUseWeapon(null, card('5S'))).toBe(false);
  });

  it('allows a fresh weapon against any monster, even an ace', () => {
    expect(canUseWeapon(weapon('2D'), card('AS'))).toBe(true);
  });

  it('allows a monster strictly lower than the last one slain', () => {
    expect(canUseWeapon(weapon('5D', '7S'), card('6C'))).toBe(true);
  });

  it('HR-1: forbids a monster equal to the last one slain', () => {
    expect(canUseWeapon(weapon('5D', '7S'), card('7C'))).toBe(false);
  });

  it('forbids a monster higher than the last one slain', () => {
    expect(canUseWeapon(weapon('5D', '7S'), card('8C'))).toBe(false);
  });

  it('compares against the most recent kill, not the first', () => {
    const w = weapon('5D', 'KS 9C');
    expect(canUseWeapon(w, card('8S'))).toBe(true);
    expect(canUseWeapon(w, card('10S'))).toBe(false);
  });
});

describe('damageFor', () => {
  it('barehanded takes the full monster value', () => {
    expect(damageFor(card('QS'), null, false)).toBe(12);
  });

  it('declining an equipped weapon takes the full monster value', () => {
    expect(damageFor(card('9S'), weapon('5D'), false)).toBe(9);
  });

  it('with a weapon takes monster minus weapon', () => {
    expect(damageFor(card('9S'), weapon('5D'), true)).toBe(4);
  });

  it('with a weapon equal to the monster takes 0', () => {
    expect(damageFor(card('5S'), weapon('5D'), true)).toBe(0);
  });

  it('with a weapon stronger than the monster takes 0, never negative', () => {
    expect(damageFor(card('3C'), weapon('9D'), true)).toBe(0);
  });
});
