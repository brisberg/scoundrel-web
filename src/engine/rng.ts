/** Returns a deterministic PRNG yielding floats in [0, 1). */
export function createRng(seed: number): () => number {
  throw new Error('Not implemented: createRng');
}

/** Returns a new, shuffled copy of `items` (Fisher–Yates). Never mutates the input. */
export function shuffle<T>(items: readonly T[], seed: number): T[] {
  throw new Error('Not implemented: shuffle');
}
