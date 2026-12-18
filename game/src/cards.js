// The deck of the market: four trades, each numbered one to nine, and the lot a play makes.
import { SUITS, suitOf } from './config.js';
import { shuffle } from './random.js';

export const VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9];

// One deck per stall: 36 cards, shuffled from the seed so the same address deals the same duel.
export function buildDeck(rng) {
  const cards = [];
  for (const suit of SUITS) {
    for (const value of VALUES) cards.push({ id: `${suit.key}${value}`, suit: suit.key, value });
  }
  return shuffle(cards, rng);
}

// Takes n cards from a stall's draw pile, turning its discard back over when the pile runs out.
export function take(pile, n, rng) {
  const out = [];
  for (let i = 0; i < n; i += 1) {
    if (pile.draw.length === 0) pile.draw = shuffle(pile.discard, rng);
    if (pile.draw.length === 0) break;
    out.push(pile.draw.pop());
  }
  return out;
}

// What a play of one or two cards is worth: the values, plus a lot bonus for a matched trade or a
// run of neighbouring numbers. Both together is the market's best play and pays the most.
export function lotOf(cards) {
  if (cards.length === 0) return { total: 0, bonus: 0, label: 'nothing laid', suit: null, tone: 'empty' };
  if (cards.length === 1) {
    return { total: cards[0].value, bonus: 0, label: 'single lot', suit: cards[0].suit, tone: 'single' };
  }
  const [a, b] = cards;
  const matched = a.suit === b.suit;
  const run = Math.abs(a.value - b.value) === 1;
  const bonus = (matched ? 3 : 0) + (run ? 2 : 0);
  const higher = a.value >= b.value ? a : b;
  const label = matched && run ? 'matched run' : matched ? 'matched pair' : run ? 'run' : 'two lots';
  return { total: a.value + b.value + bonus, bonus, label, suit: matched ? a.suit : higher.suit, tone: 'lot' };
}

export function suitName(key) {
  const suit = suitOf(key);
  return suit === undefined ? '' : suit.name;
}
