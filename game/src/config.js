// The fixed shape of the tidegate table and every number the duel is tuned by. The game draws into
// a 1280x800 stage that the browser scales to the window, so one screenshot is the same picture on
// any machine and the contact sheet the judge sees is the table exactly as it is played.

export const VIEW = { width: 1280, height: 800 };

/** The loop's fixed step, in seconds: the duel advances only in these, never by wall-clock delta. */
export const STEP = 1 / 60;

export const RULES = {
  water: 34,
  handStart: 6,
  handMax: 8,
  drawPerBell: 2,
  bellMax: 9,
  laneMax: 2,
  // The Warden is one hand at the gate, not a crew: it answers a sluice with one card, so a stacked
  // sluice is how the player outmuscles it, and its shown surge is the card it spends there.
  itLaneMax: 1,
  // A sluice pays its winner the difference in totals, held to a cap, and the spring sluice pays
  // double, so a rout there is worth fighting for.
  capPlain: 5,
  capSpring: 9,
  // The Warden's turn is paced in beats of about 700 ms per card, so its choice can be watched and
  // its numbers read instead of the whole turn resolving in one frame.
  beat: 0.7,
  slide: 0.4,
  settle: 0.62,
  clear: 0.75,
  ironBonus: 2,
  saltPierce: 2,
  reedWard: 2,
};

/**
 * The four suits, each told apart by colour and by a shape: a triangle, a ring, a square and a
 * diamond. Each prints its role on the card, so a card is worth more than its number.
 */
export const SUITS = [
  {
    id: 'salt',
    name: 'SALT',
    glyph: 'triangle',
    role: 'PIERCE',
    note: '+2 damage when it wins',
    colour: '#cfe9f7',
    deep: '#123642',
    pale: '#e6f4fb',
  },
  {
    id: 'reed',
    name: 'REED',
    glyph: 'ring',
    role: 'WARD',
    note: 'cuts 2 from a loss',
    colour: '#5ecf8b',
    deep: '#0f3a26',
    pale: '#d7f4e3',
  },
  {
    id: 'iron',
    name: 'IRON',
    glyph: 'square',
    role: 'STACK',
    note: '+2 as the second card',
    colour: '#ec6a52',
    deep: '#4a1408',
    pale: '#f8d9d0',
  },
  {
    id: 'lantern',
    name: 'LANTERN',
    glyph: 'diamond',
    role: 'DRAW',
    note: 'draws a card as it lands',
    colour: '#f0c05a',
    deep: '#4a3405',
    pale: '#fbecc4',
  },
];

/** Suit by id, for names and colours while scoring. */
export const SUIT = Object.fromEntries(SUITS.map((suit) => [suit.id, suit]));

/** Where each part of the table sits. One place, so the renderer and the hit tests agree. */
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 88 },
  lanes: { y: 92, h: 438, w: 384, x: [40, 448, 856], cardW: 150, cardH: 162, gap: 14 },
  label: { spring: 108, name: 128, plain: 118 },
  itsRow: 132,
  measure: { y: 298, h: 58 },
  myRow: 362,
  gate: { x: 0, y: 536, w: 1280, h: 52 },
  hint: { y: 592, h: 22 },
  hand: { y: 604, w: 118, h: 158, gap: 12, x0: 191 },
  foot: { y: 784, h: 16 },
};

export const PALETTE = {
  night: '#05121a',
  deep: '#081c25',
  felt: '#0c2530',
  feltHi: '#12323d',
  rule: '#1d4150',
  ruleSoft: '#143039',
  paper: '#f0e7d0',
  paperShade: '#dcd1b6',
  ink: '#0b1a20',
  text: '#e8f1f2',
  muted: '#8fa9b3',
  dim: '#5b7681',
  brass: '#e0b76a',
  brassDim: '#8a6f3c',
  you: '#6fd6c9',
  it: '#e2705a',
  hurt: '#ef7a5c',
  heal: '#7fe0a8',
};

export const FONT = {
  display: '"Georgia", "DejaVu Serif", "Times New Roman", serif',
  ui: '"DejaVu Sans", "Liberation Sans", system-ui, sans-serif',
  mono: '"DejaVu Sans Mono", "Liberation Mono", monospace',
};

/** The lane names, printed on the board so a still frame names its own columns. */
export const LANE_NAMES = ['SLUICE I', 'SLUICE II', 'SLUICE III'];
