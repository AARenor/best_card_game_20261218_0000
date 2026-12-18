// A small seeded generator (mulberry32) so a seed always deals the same duel, and the shot scenes
// and the game itself agree on every draw. Nothing here touches Math.random.

/** Returns a function giving the next float in [0, 1) from a 32-bit integer seed. */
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

/** An integer in [low, high], both ends included. */
export function pick(random, low, high) {
  return low + Math.floor(random() * (high - low + 1));
}

/** Fisher-Yates on a copy, driven by the seeded generator. */
export function shuffle(random, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const swap = out[i];
    out[i] = out[j];
    out[j] = swap;
  }
  return out;
}

/** Eases a 0..1 progress for the animations: fast out, soft in. */
export function ease(t) {
  const c = Math.min(1, Math.max(0, t));
  return 1 - (1 - c) * (1 - c) * (1 - c);
}

/** A number that climbs from 0 to 1 over `seconds`, for one-shot flourishes. */
export function ramp(seconds, duration) {
  return Math.min(1, Math.max(0, seconds / duration));
}
