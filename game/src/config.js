// Static tuning for DRY WELL: view, clock, rules, palette, suits and layout.
export const VIEW = { w: 1280, h: 800 };
export const STEP = 1 / 60;

export const RULES = {
  drops: 10, handSize: 5, maxRounds: 12, playMax: 2,
  pairBonus: 3, ironPairExtra: 2, ladderBonus: 2, saltCut: 2, litBonus: 2,
  wellTithe: 4, hit: 2, hitBig: 3, bigMargin: 6, holdCost: 1, holdDraw: 2, cardMax: 9,
};

export const CLOCK = { reveal: 0.7, float: 0.95, drain: 0.34, next: 0.45, over: 1.0 };

export const PALETTE = {
  page: '#0B1416',
  feltTop: '#20403F', feltMid: '#152A2C', feltLow: '#0E2022',
  dark: '#123C3A', darkEdge: '#2E5551',
  inset: '#0C2224', insetEdge: '#2A504B',
  paper: '#FBF3E1', paperEdge: '#DCC7A0', ink: '#243038', secondary: '#55636B',
  light: '#EADBB8', dim: '#8C9C96', gold: '#E0A82E', brass: '#B08A46', blood: '#C9503C',
  water: '#7CCBDD', waterDeep: '#2F7F96',
};

export const SUITS = [
  { key: 'iron', name: 'IRON', glyph: '▲', colour: '#D2553A', deep: '#8E3524', power: 'a pair pays +5' },
  { key: 'reed', name: 'REED', glyph: '●', colour: '#3E9C63', deep: '#256B43', power: 'lit pays +2 a card' },
  { key: 'moth', name: 'MOTH', glyph: '✦', colour: '#E0A82E', deep: '#9C6E17', power: 'reads the wings, +2' },
  { key: 'salt', name: 'SALT', glyph: '◆', colour: '#3FB6CB', deep: '#257B8B', power: 'cuts 2 off Vesper' },
];
export const SUIT_BY_KEY = Object.fromEntries(SUITS.map((s) => [s.key, s]));

export const RIVAL = { name: 'VESPER', subtitle: 'Caravan of the Dry Well' };

export const LAYOUT = {
  header: { y: 18, h: 46 },
  rival: { x: 24, y: 74, w: 446, h: 172 },
  intent: { x: 486, y: 74, w: 770, h: 172 },
  arena: { x: 24, y: 254, w: 1232, h: 208 },
  actions: { y: 470, h: 56 },
  lay: { x: 24, y: 470, w: 300, h: 56 },
  hold: { x: 336, y: 470, w: 200, h: 56 },
  hand: { x: 24, y: 538, w: 850, cardW: 162, cardH: 222, gap: 10 },
  legend: { x: 890, y: 538, w: 366, h: 222 },
  log: { x: 24, y: 782 },
  slot: { w: 100, h: 136 },
};

export const FONT = {
  display: '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif',
  ui: '"Helvetica Neue", Helvetica, Arial, sans-serif',
  mono: '"DejaVu Sans Mono", Menlo, monospace',
};
