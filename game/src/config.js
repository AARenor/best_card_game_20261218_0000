// MOTHFALL: the numbers and colours the whole game is tuned by. Nothing here draws or decides; the
// table reads the palette, the duel reads the rules, and every magic number lives in this one file.

export const VIEW = { width: 1280, height: 800 };

/** The four flames of the garden, each with a role printed on its card. */
export const SUITS = [
  {
    key: 'ember',
    name: 'Ember',
    glyph: 'triangle',
    color: '#ff9d42',
    deep: '#a34d06',
    ink: '#3a1b03',
    role: '+2 power',
    short: 'raw force',
  },
  {
    key: 'thorn',
    name: 'Thorn',
    glyph: 'diamond',
    color: '#f0618f',
    deep: '#9c2b52',
    ink: '#3b0c1e',
    role: 'pierce +1',
    short: 'cuts deeper',
  },
  {
    key: 'dew',
    name: 'Dew',
    glyph: 'circle',
    color: '#5fd8e0',
    deep: '#1e7c88',
    ink: '#062b30',
    role: 'heal 2',
    short: 'mends you',
  },
  {
    key: 'gloom',
    name: 'Gloom',
    glyph: 'square',
    color: '#a58cf5',
    deep: '#5b46a8',
    ink: '#1c123d',
    role: 'drain 2',
    short: 'dims their next flight',
  },
];

export const SUIT_BY_KEY = Object.fromEntries(SUITS.map((suit) => [suit.key, suit]));

/** Which flame smothers which: Ember > Gloom > Dew > Thorn > Ember. */
export const COUNTER = { ember: 'gloom', gloom: 'dew', dew: 'thorn', thorn: 'ember' };

export const RULES = {
  life: 20,
  handSize: 5,
  maxPlay: 3,
  deckValues: 6,
  damageCap: 8,
  clashDamage: 2,
  counterBonus: 3,
  readBonus: 2,
  runBonus: 5,
  broodBonus: 3,
  twinsBonus: 4,
  swarmMultiplier: 2,
  dewHeal: 2,
  gloomDrain: 2,
  drainCap: 4,
  thornPierce: 1,
  passDamage: 2,
  passDraw: 2,
  rivalBeatMs: 700,
  roundLimit: 14,
};

export const PALETTE = {
  night: '#070d0f',
  nightLift: '#0d1a1c',
  moss: '#12262a',
  mossLift: '#1b3a3c',
  table: '#0f2124',
  tableEdge: '#2a4f4c',
  parchment: '#f6eeda',
  parchmentDim: '#e2d5b8',
  ink: '#1b1a16',
  gold: '#e8c778',
  goldDeep: '#a8842f',
  cyan: '#7fe6ea',
  rose: '#f0618f',
  bone: '#cfd8cd',
  dim: '#7f918c',
  danger: '#ff6b5e',
  good: '#8fe08a',
};

export const LAYOUT = {
  topBar: { x: 0, y: 0, w: VIEW.width, h: 96 },
  leftPanel: { x: 12, y: 104, w: 240, h: 688 },
  rivalHand: { x: 264, y: 100, w: 720, h: 78 },
  rivalFlight: { x: 264, y: 180, w: 720, h: 152 },
  clashStrip: { x: 264, y: 334, w: 720, h: 40 },
  prompt: { x: 264, y: 378, w: 720, h: 26 },
  playerFlight: { x: 264, y: 408, w: 720, h: 152 },
  playerHand: { x: 264, y: 562, w: 720, h: 232 },
  intent: { x: 996, y: 104, w: 272, h: 212 },
  key: { x: 996, y: 326, w: 272, h: 466 },
  card: { w: 126, h: 176 },
  handCard: { w: 132, h: 182 },
  smallCard: { w: 66, h: 92 },
  flightCard: { w: 120, h: 144 },
};
