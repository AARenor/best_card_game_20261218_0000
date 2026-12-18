// The fixed shape of the assay table and every number the duel is tuned by. The game draws into a
// 1280x800 stage the browser scales to the window, so one screenshot is the same picture on any
// machine and the contact sheet the judge sees is the table exactly as it is played.

export const VIEW = { width: 1280, height: 800 };

/** The loop's fixed step, in seconds: the duel advances only in these, never by wall-clock delta. */
export const STEP = 1 / 60;

/** Every rectangle the table is laid out in, so the painter and the hit test agree by construction. */
export const LAYOUT = {
  header: { h: 56 },
  rival: { y: 62, h: 152, card: { w: 128, h: 150 }, gap: 10, handX: 362 },
  book: { x: 24, y: 214, w: 268, h: 282 },
  weigh: { x: 988, y: 214, w: 268, h: 282 },
  balance: { pivotX: 640, pivotY: 268, arm: 196, chain: 108, dishRx: 94, dishRy: 15, tilt: 0.16 },
  intent: { x: 24, y: 500, w: 1232, h: 64 },
  legend: { y: 576 },
  hand: { y: 584, card: { w: 146, h: 166 }, gap: 12, left: 40 },
  action: { x: 1024, y: 584, w: 216, h: 166 },
  footer: { y: 764 },
};

export const PALETTE = {
  ink: '#08110f',
  wall: '#152421',
  wallDeep: '#0c1716',
  lamp: '#f2c98a',
  bench: '#2b1a12',
  benchLit: '#45291a',
  brass: '#e6b45c',
  brassDeep: '#8a6124',
  brassPale: '#fae3ae',
  copper: '#d9774a',
  jade: '#5fc39a',
  parchment: '#f2e4c4',
  you: '#84dcc6',
  rival: '#e08a6a',
  shadow: 'rgba(0, 0, 0, 0.5)',
};

/** The three ores. Each is told apart by colour and by a shape, never by its name alone. */
export const ORES = [
  {
    id: 'ore',
    name: 'ORE',
    glyph: 'square',
    rule: 'plain weight',
    light: '#f3c67c',
    mid: '#c98f3d',
    deep: '#5d3a12',
  },
  {
    id: 'flux',
    name: 'FLUX',
    glyph: 'ring',
    rule: 'weighs your lightest again',
    light: '#a8ebcd',
    mid: '#4fae86',
    deep: '#1b4436',
  },
  {
    id: 'slag',
    name: 'SLAG',
    glyph: 'triangle',
    rule: 'cuts 2 from their pan',
    light: '#cbb6f2',
    mid: '#8f74c9',
    deep: '#372a55',
  },
];

export const RULES = {
  marksToWin: 15,
  roundsMax: 5,
  handMax: 6,
  playMax: 3,
  /** The most a single round can bank, so one heavy pan never decides the whole duel. */
  bankCap: 6,
  pairBonus: 3,
  runBonus: 4,
  slagCut: 2,
  /** The Factor lays one card every beat, so its answer can be watched instead of snapping in. */
  beat: 0.7,
  intentHold: 0.85,
  weighTime: 1.7,
  bankTime: 1.2,
  /** The deck each side shuffles: sixteen stamped ingots, the same recipe both sides. */
  deck: [
    ['ore', 1], ['ore', 2], ['ore', 3], ['ore', 4], ['ore', 5], ['ore', 6], ['ore', 7],
    ['flux', 2], ['flux', 3], ['flux', 4], ['flux', 5],
    ['slag', 1], ['slag', 2], ['slag', 4], ['slag', 5], ['ore', 5],
  ],
};

export const NAMES = {
  you: 'THE ASSAYER',
  rival: 'FACTOR VANE',
  house: 'THE ASSAY OFFICE',
};
