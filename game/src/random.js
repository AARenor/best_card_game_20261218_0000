// A small seeded generator (mulberry32), so ?seed=N replays a whole duel: the same deck order, the
// same rival flights, the same damage numbers, frame for frame, in the shots and in play.

/** Returns a function giving the next float in [0, 1) from a 32-bit integer seed. */
export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [low, high], both ends included. */
export function between(random, low, high) {
  return low + Math.floor(random() * (high - low + 1));
}

/** Fisher-Yates in place, driven by `random`. */
export function shuffle(random, items) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const swap = items[i];
    items[i] = items[j];
    items[j] = swap;
  }
  return items;
}

/** Picks one item from a list with equal chance. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}
