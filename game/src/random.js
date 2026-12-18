// A seeded random source, so every frame the harness asks for is the same frame twice, and the
// ?seed= in the address decides the shuffle and the rival's choices.
export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

// mulberry32: small, fast, and good enough to deal a card table.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const swap = out[i];
    out[i] = out[j];
    out[j] = swap;
  }
  return out;
}

// ?seed=7 or ?seed=market; a missing seed falls back to the day's number, so a plain open still deals.
export function readSeed(search) {
  const raw = new URLSearchParams(search).get('seed');
  if (raw === null || raw === '') return hashSeed('saffron-1');
  const asNumber = Number(raw);
  return Number.isFinite(asNumber) && asNumber > 0 ? Math.floor(asNumber) : hashSeed(raw);
}

// ?shot=start|play|end|loss: the four frames the kit's shots.json asks for.
export function readShot(search) {
  const raw = new URLSearchParams(search).get('shot');
  return raw === 'start' || raw === 'play' || raw === 'end' || raw === 'loss' ? raw : null;
}
