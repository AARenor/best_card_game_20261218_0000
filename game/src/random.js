// Seeded pseudo random helpers and URL flag readers.
export function makeRandom(seed) {
  // mulberry32: small deterministic generator, same seed gives the same duel.
  let a = (seed >>> 0) || 1;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (n) => Math.floor(next() * n),
    pick: (list) => list[Math.floor(next() * list.length)],
    shuffle(list) {
      for (let i = list.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    },
  };
}

// Reads ?seed=N, defaulting to 42.
export function readSeed(search) {
  const raw = new URLSearchParams(search || '').get('seed');
  const n = Number.parseInt(raw ?? '', 10);
  return Number.isFinite(n) ? n : 42;
}

// Reads ?shot=start|play|end|loss, otherwise null.
export function readShot(search) {
  const raw = new URLSearchParams(search || '').get('shot');
  return ['start', 'play', 'end', 'loss'].includes(raw) ? raw : null;
}
