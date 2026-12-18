// A seeded random source, so every scene the page can be asked for (?shot=play&seed=3) deals the same
// cards in the same order, and a screenshot taken twice is the same picture twice.
export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (max) => Math.floor(next() * max),
    pick: (list) => list[Math.floor(next() * list.length)],
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}

/** The seed named in a query string, or 1: every scene is reproducible from it. */
export function readSeed(search) {
  const found = /[?&]seed=(\d+)/.exec(search);
  const value = found === null ? 1 : Number(found[1]);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 1;
}

/** The shot named in a query string, or '' when the page is being played for real. */
export function readShot(search) {
  const found = /[?&]shot=([a-z]+)/.exec(search);
  return found === null ? '' : found[1];
}
