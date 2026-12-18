// The fixed shape of the table and every number the duel is tuned by. Each screen draws into a
// 1280x800 box that the browser scales to the window, so one screenshot is the same picture on any
// machine, and the contact sheet the judge sees is the table exactly as it is played.

export const VIEW = { width: 1280, height: 800 };

/** The loop's fixed step, in seconds: the duel advances only in these, never by wall-clock delta. */
export const STEP = 1 / 60;

export const RULES = {
  life: 16,
  hand: 5,
  maxPlay: 3,
  roundLimit: 12,
  edgeBonus: 3,
  damageCap: 8,
  ward: 2,
  heal: 1,
  // The Kilnmaster's cards are turned over one at a time at this pace, so its turn can be watched
  // and its damage numbers read instead of resolving in a single frame.
  stoke: 0.7,
  clashHold: 1.3,
  betweenHold: 0.45,
  overHold: 1.5,
};

/** The four suits, in the order of the wheel: each scorches, smothers, etches or quenches the next. */
export const SUITS = [
  {
    id: 'ember',
    name: 'EMBER',
    colour: '#ff7a3c',
    pale: '#ffd7b4',
    band: '#ffa268',
    ink: '#6d2408',
    deep: '#7d2a10',
    role: '+1 POWER A CARD',
    beats: 'soot',
  },
  {
    id: 'soot',
    name: 'SOOT',
    colour: '#a273e0',
    pale: '#e2d2fa',
    band: '#c3a6f0',
    ink: '#2e1854',
    deep: '#33205c',
    role: 'DRAW A CARD',
    beats: 'salt',
  },
  {
    id: 'salt',
    name: 'SALT',
    colour: '#5fc9e4',
    pale: '#d3f2fa',
    band: '#93e0f2',
    ink: '#0b3a4a',
    deep: '#144a5e',
    role: 'WARD 2 DAMAGE',
    beats: 'bone',
  },
  {
    id: 'bone',
    name: 'BONE',
    colour: '#a88f5a',
    pale: '#fdf7e8',
    band: '#f6ead0',
    ink: '#5e4a2c',
    deep: '#6a5b41',
    role: 'HEAL 1 ON A WIN',
    beats: 'ember',
  },
];

/** The printed combo table, also the list the scorer walks. */
export const COMBOS = [
  { id: 'pair', name: 'PAIR', bonus: 2, note: 'two of a value' },
  { id: 'run', name: 'RUN', bonus: 4, note: 'three in a row' },
  { id: 'triplet', name: 'TRIPLET', bonus: 6, note: 'three of a value' },
  { id: 'bond', name: 'BOND', bonus: 5, note: 'three of a suit' },
];

export const PALETTE = {
  night: '#100b08',
  ink: '#1d130c',
  paper: '#f4e8d0',
  paperShade: '#e2d2b4',
  gold: '#e9b45a',
  goldDim: '#8a6a34',
  blood: '#d24a33',
  text: '#f6ead2',
  textDim: '#b9a488',
  panel: 'rgba(18, 12, 9, 0.72)',
  panelEdge: 'rgba(233, 180, 90, 0.30)',
};

/**
 * Every rectangle the table is laid out in, so nothing is placed by eye alone: three columns (a
 * left panel column, the flights in the middle, the readings on the right) and five bands (top bar,
 * rival row, verdict strip, player row, key and log, hand).
 */
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 72 },
  rivalHand: { x: 24, y: 84, w: 300, h: 160 },
  rivalSlots: { x: 344, y: 84, w: 516, h: 160 },
  rivalPower: { x: 880, y: 84, w: 132, h: 160 },
  intent: { x: 1024, y: 84, w: 232, h: 160 },
  banner: { x: 344, y: 249, w: 516, h: 36 },
  life: { x: 24, y: 298, w: 300, h: 160 },
  playerSlots: { x: 344, y: 298, w: 516, h: 160 },
  playerPower: { x: 880, y: 298, w: 132, h: 160 },
  wheel: { x: 1024, y: 298, w: 232, h: 160 },
  log: { x: 24, y: 470, w: 300, h: 262 },
  comboKey: { x: 344, y: 466, w: 912, h: 66 },
  hand: { x: 344, y: 540, w: 912, h: 206 },
  bottomBar: { x: 0, y: 756, w: 1280, h: 44 },
};

/** Card sizes: the flight cards sit on the table, the hand cards are bigger for reading. */
export const CARDS = {
  flight: { w: 124, h: 150, gap: 10 },
  hand: { w: 150, h: 196, gap: 10 },
  rivalBack: { w: 52, h: 74, step: 32 },
};

/** The three flight slots, as left x positions, shared by both sides of the table. */
export function flightSlotX(index) {
  return LAYOUT.rivalSlots.x + index * (CARDS.flight.w + CARDS.flight.gap);
}

/** The hand slots, centred in LAYOUT.hand, as left x positions for `count` cards. */
export function handSlotX(index, count) {
  const span = count * CARDS.hand.w + Math.max(0, count - 1) * CARDS.hand.gap;
  const left = LAYOUT.hand.x + (LAYOUT.hand.w - span) / 2;
  return left + index * (CARDS.hand.w + CARDS.hand.gap);
}

/** True when `x`, `y` falls inside `rect`, for clicks on cards and buttons. */
export function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
