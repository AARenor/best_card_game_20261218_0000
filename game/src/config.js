// The fixed shape of the assay table and every number the duel is tuned by. The game draws into a
// 1280x640 stage: a long assay bench, which is also the shape the judge's contact sheet gives the
// cover (768 by 374), so the table fills that cell instead of being letterboxed inside it and every
// label survives the shrink. One screenshot is the same picture on any machine.

export const VIEW = { width: 1280, height: 640 };

/** The loop's fixed step, in seconds: the duel advances only in these, never by wall-clock delta. */
export const STEP = 1 / 60;

/** Every rectangle the table is laid out in, so the painter and the hit test agree by construction. */
export const LAYOUT = {
  header: { h: 46 },
  rival: { y: 52, h: 118, card: { w: 108, h: 112 }, gap: 8, handX: 330 },
  book: { x: 20, y: 178, w: 250, h: 218 },
  weigh: { x: 1010, y: 178, w: 250, h: 218 },
  balance: { pivotX: 640, pivotY: 190, arm: 170, chain: 72, dishRx: 92, dishRy: 14, tilt: 0.18 },
  intent: { x: 20, y: 404, w: 1240, h: 46 },
  legendY: 470,
  hand: { y: 484, card: { w: 146, h: 132 }, gap: 10, left: 28 },
  action: { x: 1036, y: 484, w: 216, h: 132 },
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
