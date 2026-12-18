// One place for every number the duel and its table are built from: the stage, the rules, the four
// trade-suits with their colours and powers, the clock each rival beat is measured in, and the layout
// the painter and the pointer both read so a click always lands on the card it looks like.
export const VIEW = { w: 1280, h: 800 };

// The simulation runs on a fixed step, so a shot staged from a seed lands on the same frame every time.
export const STEP = 1 / 60;

export const RULES = {
  drops: 10,        // water, drawn as ten drops a side: the life total, and countable at a glance
  handSize: 5,
  maxRounds: 12,
  playMax: 2,       // cards you may lay in one pull
  pairBonus: 3,
  ladderBonus: 2,
  ironPairExtra: 2,
  saltCut: 2,       // SALT takes two off the other caravan's pull
  litBonus: 2,      // the lit suit pays two a card this round
  wellTithe: 4,     // Vesper's own edge: the well gives it four on every pull, and the intent panel says so
  hit: 2,           // drops a lost pull costs
  hitBig: 3,        // ... and a pull lost by six or more
  bigMargin: 6,
  holdCost: 1,      // what a held round costs in water
  holdDraw: 2,
  cardMax: 9,
};

// Every beat the rival takes is about 700 ms a unit, so its turn can be watched instead of resolving
// in one frame: think, reveal, flip, float the damage, drain the drops.
export const CLOCK = {
  deal: 0.5,
  think: 0.7,
  reveal: 0.7,
  flip: 0.7,
  float: 0.95,
  drain: 0.34,
  next: 0.45,
  over: 1.0,
};

export const PALETTE = {
  sand: '#EADBB8',
  sandDeep: '#DCC79C',
  paper: '#FBF3E1',
  paperEdge: '#DCC7A0',
  ink: '#243038',
  inkSoft: '#55636B',
  inkFaint: '#93998F',
  well: '#123C3A',
  wellLight: '#1C5751',
  felt: '#152A2C',
  feltLight: '#20403F',
  feltEdge: '#2E5551',
  water: '#3FB6CB',
  waterDeep: '#1E7C8C',
  brass: '#E0A82E',
  brassDeep: '#8A5F0A',
  rust: '#D2553A',
  white: '#FFFCF4',
};

// Four suits, each told apart by colour, by a shape and by a one-line power, never by its name alone.
// The colours are picked to hold apart on the dark felt and to stay distinct in greyscale.
export const SUITS = [
  { key: 'iron', name: 'IRON', glyph: '▲', color: '#D2553A', deep: '#8C2E1B', power: 'two IRON pay +5' },
  { key: 'reed', name: 'REED', glyph: '●', color: '#3E9C63', deep: '#1E5C37', power: 'draws you a card' },
  { key: 'moth', name: 'MOTH', glyph: '✦', color: '#E0A82E', deep: '#8A5F0A', power: 'reads their wings' },
  { key: 'salt', name: 'SALT', glyph: '◆', color: '#3FB6CB', deep: '#1E7C8C', power: 'cuts their pull by 2' },
];

export const SUIT_BY_KEY = Object.fromEntries(SUITS.map((s) => [s.key, s]));

export const RIVAL = {
  name: 'VESPER',
  title: 'Caravan of the Dry Well',
  lines: {
    think: ['weighs the load', 'counts its skins', 'watches the road', 'sets a card down'],
    win: ['takes the well', 'drinks first', 'moves the rope'],
    lose: ['gives ground', 'spills a skin', 'falls back'],
  },
};

// The 1280x800 stage, in one table: the rival's band, its intent, the arena where pulls are laid,
// the two actions, the five cards in your hand and the legend beside them.
export const LAYOUT = {
  header: { x: 34, y: 22, w: 1212, h: 40 },
  rival: { x: 34, y: 70, w: 604, h: 176 },
  intent: { x: 650, y: 70, w: 596, h: 176 },
  arena: { x: 34, y: 258, w: 1212, h: 196 },
  slot: { w: 120, h: 158, y: 278 },
  yours: { x: 250 },
  theirs: { x: 910 },
  actions: { x: 34, y: 468, w: 700, h: 52 },
  hand: { x: 34, y: 536, cardW: 162, cardH: 222, gap: 15 },
  legend: { x: 946, y: 536, w: 300, h: 222 },
  log: { x: 34, y: 768, w: 1212, h: 24 },
};

export const FONT = {
  display: '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif',
  text: '"Helvetica Neue", Helvetica, Arial, sans-serif',
  mono: '"DejaVu Sans Mono", Menlo, Consolas, monospace',
};
