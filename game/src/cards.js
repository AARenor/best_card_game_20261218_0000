// The deck, and the arithmetic of a sluice: what a stack of cards is worth, what a won sluice
// deals, and which suit bends those numbers. Every rule the cards print is applied here and
// nowhere else, so the board, the Warden and the still frames all count the same way.

import { RULES, SUITS } from './config.js';
import { shuffle } from './random.js';

/** The values a deck holds, per suit: a low, a middle and a high card, twice over. */
const VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** A fresh 36-card tide deck: every suit at every value, shuffled by the duel's own random. */
export function makeDeck(next) {
  const cards = [];
  for (const suit of SUITS) {
    for (const value of VALUES) {
      cards.push({ id: `${suit.id}-${value}`, suit: suit.id, value });
    }
  }
  return shuffle(cards, next);
}

/** The top `count` cards of a deck, drawn in order; the deck is shortened in place. */
export function drawCards(deck, count) {
  return deck.splice(0, count);
}

/**
 * What a stack is worth. The printed values add up, and an IRON card placed as the second card of
 * its sluice reads 2 higher: that is the whole stack rule, and it is why a sluice can be won with
 * two small cards instead of one big one.
 */
export function stackPower(cards) {
  let power = 0;
  cards.forEach((card, index) => {
    power += card.value;
    if (card.suit === 'iron' && index > 0) power += RULES.ironBonus;
  });
  return power;
}

/** True when the stack holds a card of `suit`. */
export function holds(cards, suit) {
  return cards.some((card) => card.suit === suit);
}

/** The damage a sluice would deal if it settled now: a preview the board prints before the clash. */
export function settleLane(mine, theirs, spring) {
  const you = stackPower(mine);
  const it = stackPower(theirs);
  const cap = spring ? RULES.capSpring : RULES.capPlain;
  if (mine.length === 0 && theirs.length === 0) {
    return { you, it, spring, winner: 'none', damage: 0, youTake: 0 };
  }
  if (you === it) return { you, it, spring, winner: 'tie', damage: 0, youTake: 0 };
  if (you > it) {
    const pierce = holds(mine, 'salt') ? RULES.saltPierce : 0;
    const ward = holds(theirs, 'reed') ? RULES.reedWard : 0;
    const damage = Math.max(0, Math.min(you - it + pierce, cap) - ward);
    return { you, it, spring, winner: 'you', damage, youTake: 0 };
  }
  const pierce = holds(theirs, 'salt') ? RULES.saltPierce : 0;
  const ward = holds(mine, 'reed') ? RULES.reedWard : 0;
  const youTake = Math.max(0, Math.min(it - you + pierce, cap) - ward);
  return { you, it, spring, winner: 'it', damage: 0, youTake };
}
