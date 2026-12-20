import { describe, expect, it } from 'vitest';
import { createRng, shuffle } from './rng.ts';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

describe('createRng', () => {
  it('produces the same sequence for the same seed', () => {
    const a = createRng(42);
    const b = createRng(42);
    expect(range(20).map(() => a())).toEqual(range(20).map(() => b()));
  });

  it('produces different sequences for different seeds', () => {
    const a = createRng(1);
    const b = createRng(2);
    expect(range(20).map(() => a())).not.toEqual(range(20).map(() => b()));
  });

  it('yields floats in [0, 1)', () => {
    const rng = createRng(7);
    for (let i = 0; i < 1000; i++) {
      const x = rng();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
});

describe('shuffle', () => {
  it('returns a permutation of the input', () => {
    const input = range(44);
    expect([...shuffle(input, 3)].sort((x, y) => x - y)).toEqual(input);
  });

  it('is deterministic for a given seed', () => {
    expect(shuffle(range(44), 99)).toEqual(shuffle(range(44), 99));
  });

  it('gives different orders for different seeds', () => {
    expect(shuffle(range(44), 1)).not.toEqual(shuffle(range(44), 2));
  });

  it('actually reorders the input', () => {
    expect(shuffle(range(44), 5)).not.toEqual(range(44));
  });

  it('does not mutate the input', () => {
    const input = range(10);
    shuffle(input, 1);
    expect(input).toEqual(range(10));
  });

  it('handles an empty array', () => {
    expect(shuffle([], 1)).toEqual([]);
  });
});
