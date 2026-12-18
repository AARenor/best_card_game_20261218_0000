// The deck: forty cards, ten of each ink, numbered 1 to 10. A card knows its ink, its value and
// whether it is a Notary (a value of 9 or 10, worth one extra while it stands). Cards carry an id
// so the table can animate the same card from the hand into the case.

import { INKS } from './config.js';
import { makeRandom, shuffle } from './random.js';

/** A fresh, unshuffled deck: every ink at every value once. */
export function makeDeck() {
  const cards = [];
  for (const ink of INKS) {
    for (let value = 1; value <= 10; value += 1) {
      cards.push({ id: `${ink.id}-${value}`, ink: ink.id, value, notary: value >= 9 });
    }
  }
  return cards;
}

/** The deck shuffled from a seed, so the same seed deals the same duel. */
export function shuffledDeck(seed) {
  return shuffle(makeDeck(), makeRandom(seed));
}

/**
 * Draw one card from the top of `deck` into `hand`, reshuffling the discard back in when the deck
 * runs dry. Returns the card, or null only when both are empty.
 */
export function drawCard(state, who) {
  const side = state[who];
  if (side.deck.length === 0) {
    if (side.discard.length === 0) return null;
    side.deck = shuffle(side.discard, state.next);
    side.discard = [];
  }
  const card = side.deck.pop();
  side.hand.push(card);
  return card;
}

/** Draw until the hand holds `want` cards, or nothing is left to draw. */
export function fillHand(state, who, want) {
  let drawn = 0;
  while (state[who].hand.length < want) {
    if (drawCard(state, who) === null) break;
    drawn += 1;
  }
  return drawn;
}

/** A few cards off a fresh shuffle, for the title screen's fanned deck. */
export function sampleCards(seed, count) {
  return shuffledDeck(seed).slice(0, count);
}
