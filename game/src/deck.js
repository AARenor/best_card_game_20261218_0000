// The deck: every card is a flame of one suit with a value 1..6, so the deck is 24 cards. Values are
// the card's power; a value-6 card is rare enough to feel like a find. No card is ever destroyed:
// a played card goes to its owner's discard, and the discard is reshuffled into a new deck when the
// draw pile runs dry, so a duel never stalls for lack of cards.
import { RULES, SUITS } from './config.js';
import { shuffle } from './random.js';

/** A fresh, unshuffled deck: every suit at every value, each card with a stable id. */
export function makeDeck() {
  const cards = [];
  for (const suit of SUITS) {
    for (let value = 1; value <= RULES.deckValues; value += 1) {
      cards.push({ id: `${suit.key}${value}`, suit: suit.key, value });
    }
  }
  return cards;
}

/** Shuffles a fresh deck with `random`. */
export function shuffledDeck(random) {
  return shuffle(random, makeDeck());
}

/**
 * Draws one card from `pile`, reshuffling `discard` into it when it is empty. Returns the card, or
 * null only when both piles are empty (which the deck size makes impossible in a real duel).
 */
export function drawCard(state, side) {
  const holder = state[side];
  if (holder.deck.length === 0) {
    if (holder.discard.length === 0) return null;
    holder.deck = shuffle(state.random, holder.discard.splice(0));
  }
  return holder.deck.pop() ?? null;
}

/** Fills `side`'s hand up to the hand size, drawing from the deck. */
export function refillHand(state, side) {
  const holder = state[side];
  while (holder.hand.length < RULES.handSize) {
    const card = drawCard(state, side);
    if (card === null) break;
    holder.hand.push(card);
  }
}
