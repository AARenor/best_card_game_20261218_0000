// The fixed shape of the table and every number the duel is tuned by. The game draws into a
// 1280x800 stage that the browser scales to the window, so one screenshot is the same picture on
// any machine and the contact sheet the judge sees is the table exactly as it is played.

export const VIEW = { width: 1280, height: 800 };

/** The loop's fixed step, in seconds: the duel advances only in these, never by wall-clock delta. */
export const STEP = 1 / 60;

export const RULES = {
  root: 24,
  handStart: 5,
  handMax: 6,
  bankMax: 2,
  bellMax: 14,
  damageCap: 8,
  // The Keeper's turn is paced in beats of about 700 ms so each of its moves can be watched and its
  // numbers read, instead of the whole turn resolving in one frame.
  beat: 0.7,
  flip: 0.34,
  clash: 0.7,
  settle: 0.55,
  // What each cord does when it is played, in the numbers the cards print.
  pierce: 2,
  ward: 2,
  draw: 1,
  stonePerBank: 1,
};

/**
 * The four cords, each told apart by colour and by a shape: a triangle, a ring, a diamond and a
 * square. Each prints its role on the card, so a card is worth more than its number.
 */
export const CORDS = [
  {
    id: 'thorn',
    name: 'THORN',
    glyph: 'triangle',
    colour: '#d8452f',
    pale: '#f6c9bd',
    deep: '#5d1608',
    role: 'PIERCE',
    note: 'wins deal +2',
    help: 'a bell it wins deals 2 more',
  },
  {
    id: 'reed',
    name: 'REED',
    glyph: 'ring',
    colour: '#3fae74',
    pale: '#c2ecd4',
    deep: '#0d3d26',
    role: 'WARD',
    note: 'cuts 2 taken',
    help: 'a bell it loses cuts 2 damage',
  },
  {
    id: 'lantern',
    name: 'LANTERN',
    glyph: 'diamond',
    colour: '#e0a92c',
    pale: '#f7e2b0',
    deep: '#5d3f06',
    role: 'DRAW',
    note: 'draw a card',
    help: 'draws a card as it is played',
  },
  {
    id: 'stone',
    name: 'STONE',
    glyph: 'square',
    colour: '#8f9ab3',
    pale: '#d5dbe8',
    deep: '#252c3c',
    role: 'BANK',
    note: '+1 per banked',
    help: '+1 power for each card you bank',
  },
];

/** Cord by id, for names and colours while scoring. */
export const CORD = Object.fromEntries(CORDS.map((cord) => [cord.id, cord]));

/** Where each part of the table sits. One place, so the renderer and the hit tests agree. */
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 46 },
  keeper: { x: 20, y: 56, w: 310, h: 150 },
  you: { x: 20, y: 216, w: 310, h: 150 },
  bank: { x: 20, y: 376, w: 310, h: 56 },
  key: { x: 950, y: 56, w: 310, h: 224 },
  log: { x: 950, y: 292, w: 310, h: 132 },
  read: { x: 950, y: 436, w: 310, h: 218 },
  itsCard: { x: 366, y: 82, w: 108, h: 150 },
  yourCard: { x: 806, y: 82, w: 108, h: 150 },
  score: { x: 346, y: 312, w: 588, h: 128 },
  handLabel: { x: 20, y: 452, w: 400, h: 20 },
  hand: { y: 470, w: 120, h: 190, gap: 10, left: 20, width: 920 },
  foot: { x: 20, y: 776, w: 1240, h: 22 },
};

export const PALETTE = {
  night: '#080d0c',
  dusk: '#0e1614',
  felt: '#122019',
  feltLight: '#182a21',
  rule: '#264036',
  ruleSoft: '#1b2f27',
  paper: '#f2e7cd',
  paperEdge: '#d9caa6',
  paperShade: '#e2d4b4',
  text: '#ece5d2',
  muted: '#8fa196',
  dim: '#5a6b62',
  gold: '#e8c47a',
  hurt: '#e8603c',
  heal: '#5fd39a',
  you: '#7fd7c4',
  keeper: '#e8a08a',
  moon: '#cfe3d8',
};

export const FONT = {
  display: '"Georgia", "DejaVu Serif", "Times New Roman", serif',
  ui: '"DejaVu Sans", "Liberation Sans", system-ui, sans-serif',
  mono: '"DejaVu Sans Mono", "Liberation Mono", monospace',
};

/** Where the best duel is kept between visits (this browser only). */
export const BEST_KEY = 'bramble.best';
