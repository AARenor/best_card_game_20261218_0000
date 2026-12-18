// The fixed shape of the table and every number the duel is tuned by. Every screen draws into a
// 1280x800 stage that the browser scales to the window, so one screenshot is the same picture on
// any machine, and the contact sheet the judge sees is the table exactly as it is played.

export const VIEW = { width: 1280, height: 800 };

/** The loop's fixed step, in seconds: the duel advances only in these, never by wall-clock delta. */
export const STEP = 1 / 60;

export const RULES = {
  life: 14,
  handStart: 5,
  handMax: 6,
  caseMax: 4,
  moves: 2,
  pairBonus: 3,
  runBonus: 4,
  bondBonus: 5,
  sealBonus: 2,
  wardPerCard: 2,
  damageCap: 6,
  roundLimit: 14,
  // The Assessor turns one card at a time at this pace, so its turn can be watched and its numbers
  // read instead of resolving in a single frame.
  rivalBeat: 0.7,
  rivalSettle: 0.34,
  pullHold: 1.6,
  // The lead the Assessor insists on before it pulls, by how the duel is going.
  beatAhead: 4,
  beatEven: 3,
  beatBehind: 2,
};

/**
 * The four inks, each told apart by colour and by a shape: a chevron, a ring, a diamond and a
 * square. Each carries a printed role, so a card is worth more than its number.
 */
export const INKS = [
  {
    id: 'cinnabar',
    name: 'CINNABAR',
    glyph: 'chevron',
    colour: '#e8542f',
    pale: '#ffd6c7',
    deep: '#7a210c',
    role: 'VEIN',
    note: '+1 for every Cinnabar in the case, itself included',
  },
  {
    id: 'viridian',
    name: 'VIRIDIAN',
    glyph: 'ring',
    colour: '#2fae68',
    pale: '#c6f0d8',
    deep: '#0d4527',
    role: 'BULWARK',
    note: 'ward 2: a pull against you is cut by 2 while it stands',
  },
  {
    id: 'ultramarine',
    name: 'ULTRAMARINE',
    glyph: 'diamond',
    colour: '#3f7ce0',
    pale: '#cddfff',
    deep: '#123069',
    role: 'GLOSS',
    note: 'draw a card the moment it is staged',
  },
  {
    id: 'ochre',
    name: 'OCHRE',
    glyph: 'square',
    colour: '#d99a1f',
    pale: '#ffe7b3',
    deep: '#6a4406',
    role: 'SEAL',
    note: '+2 to the highest other card in the case',
  },
];

/** Ink by id, for names and colours while scoring. */
export const INK = Object.fromEntries(INKS.map((ink) => [ink.id, ink]));

/** Where each part of the table sits. One place, so the renderer and the hit tests agree. */
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 58 },
  rival: { x: 20, y: 66, w: 300, h: 132 },
  rivalCase: { x: 336, y: 84, w: 604, h: 168 },
  intent: { x: 958, y: 66, w: 302, h: 186 },
  proof: { x: 20, y: 262, w: 1240, h: 104 },
  yourCase: { x: 336, y: 378, w: 604, h: 168 },
  you: { x: 20, y: 372, w: 300, h: 132 },
  hand: { x: 20, y: 556, w: 1240, h: 186 },
  log: { x: 20, y: 748, w: 1240, h: 40 },
  key: { x: 958, y: 372, w: 302, h: 176 },
  card: { w: 104, h: 144 },
  handCard: { w: 122, h: 168 },
  slot: { w: 104, h: 144, gap: 26 },
};

export const PALETTE = {
  night: '#0b0e15',
  felt: '#11161f',
  feltLight: '#18202b',
  rule: '#243040',
  ink: '#e9e2cf',
  paper: '#f4ecd8',
  paperEdge: '#d8ccb0',
  text: '#ece6d6',
  muted: '#8d97a8',
  dim: '#5a6478',
  gold: '#e8c47a',
  hurt: '#e8542f',
  heal: '#4fd18a',
  you: '#7fd7c4',
  rival: '#e0a0a0',
};

export const FONT = {
  display: '"Georgia", "Times New Roman", serif',
  ui: '"DejaVu Sans", "Liberation Sans", system-ui, sans-serif',
  mono: '"DejaVu Sans Mono", "Liberation Mono", monospace',
};

/** Where the best duel is kept between visits (this browser only). */
export const BEST_KEY = 'counterproof.best';
