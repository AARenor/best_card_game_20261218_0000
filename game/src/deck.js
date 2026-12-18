// The deck: forty cards, ten of each cord, numbered 1 to 10. A card is its cord and its number,
// and nothing else, so every card in hand can be read at a glance and its worth worked out from the
// cord key on the table. Cards are plain objects; the deck deals them from a seeded shuffle.

import { CORDS } from './config.js';
import { pick, shuffle } from './random.js';

/** One card: a cord id, a number 1 to 10, and an id that is unique inside a duel. */
let nextId = 1;

export function makeCard(cord, number) {
  const card = { id: nextId, cord, number };
  nextId += 1;
  return card;
}

/** The full deck, in cord order, before it is shuffled. */
export function fullDeck() {
  const cards = [];
  for (const cord of CORDS) {
    for (let number = 1; number <= 10; number += 1) cards.push(makeCard(cord.id, number));
  }
  return cards;
}

/** A deck shuffled from `seed`, with its card ids reset so the same seed deals identical cards. */
export function shuffledDeck(seed) {
  nextId = 1;
  return shuffle(fullDeck(), makeRandomFor(seed));
}

/** The deck's own random source, so a seeded deal does not disturb the Keeper's stream. */
function makeRandomFor(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Draws the top `count` cards, or as many as are left. */
export function drawCards(deck, count) {
  return deck.splice(0, count);
}

/** A short name for a card, as the log and the screen reader use it: "THORN 7". */
export function cardName(card) {
  const cord = CORDS.find((entry) => entry.id === card.cord);
  return `${cord ? cord.name : card.cord} ${card.number}`;
}

/** The power a card prints, before any bonus a cord grants it. */
export function basePower(card) {
  return card.number;
}

/** A card dealt at random from a cord, for the Keeper's own draws when its deck runs dry. */
export function randomCard(next) {
  const cord = CORDS[pick(0, CORDS.length - 1, next)];
  return makeCard(cord.id, pick(1, 10, next));
}
