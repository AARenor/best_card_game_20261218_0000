// One seeded random source for the whole duel. Every shuffle and every choice the Assessor makes
// draws from here, so ?seed=7 always deals the same cards and a screenshot can be replayed exactly.

/** mulberry32: 32 bits of state, good enough for a card table and the same on every browser. */
export function makeRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates in place, driven by `next`, and returns the same array. */
export function shuffle(items, next) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    const swap = items[i];
    items[i] = items[j];
    items[j] = swap;
  }
  return items;
}

/** An integer in [low, high], both ends included. */
export function pick(low, high, next) {
  return low + Math.floor(next() * (high - low + 1));
}
