// The stage size, the palette, the four trades and the numbers that tune the duel.
export const VIEW = { w: 1280, h: 800 };

export const INK = '#2B1A10';
export const INK_SOFT = '#6B5140';
export const PAPER = '#FFF9EC';
export const CLOTH = '#F2DFBC';
export const CLOTH_DEEP = '#E2C695';
export const TRIM = '#B4401C';
export const BRASS = '#C98A16';

// Each trade is a colour and a silhouette, so a card is told apart without reading it.
export const SUITS = [
  { key: 'spice', name: 'SPICE', colour: '#C0491A', pale: '#F8DCC6', shape: 'flame', power: '+2 DAMAGE', line: 'wins: the hit lands 2 harder' },
  { key: 'silk', name: 'SILK', colour: '#9B2C60', pale: '#F4D6E4', shape: 'petal', power: 'HEAL 2', line: 'wins: you take 2 coins back' },
  { key: 'glass', name: 'GLASS', colour: '#16696F', pale: '#CFE8E7', shape: 'facet', power: 'DRAW 2', line: 'wins: draw 2 more cards' },
  { key: 'iron', name: 'IRON', colour: '#3C4A61', pale: '#D8DEE8', shape: 'rivet', power: 'BRACE 3', line: 'wins: the next hit is 3 lighter' },
];

export const RULES = {
  purse: 18,
  rounds: 9,
  handStart: 5,
  handMax: 7,
  drawEachRound: 1,
  handSize: 5,
  holdDamage: 2,
  brace: 3,
  spiceBonus: 1,
  silkHeal: 2,
  glassDraw: 2,
  maxHit: 6,
  pickMax: 2,
  revealMs: 700,
  settleMs: 1400,
  nextMs: 2500,
};

export const RIVAL = { name: 'MISTRESS ODE', stall: 'the Saffron Stall' };
export const YOU = { name: 'YOU', stall: 'the Marigold Stall' };

export function suitOf(key) {
  return SUITS.find((s) => s.key === key);
}
