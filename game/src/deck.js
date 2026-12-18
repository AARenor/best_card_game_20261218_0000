// The deck: four suits of seven ranked cards and four suitless prisms, each card carrying the rank
// name printed on its face, its power and the suit that it answers on the wheel. Cards are plain
// objects; nothing here draws or scores, it only makes them and names them.
import { SUITS } from './config.js';
import { shuffle } from './random.js';

/** The rank names printed at the foot of a card, one per value from 1 to 7. */
const RANK_NAMES = {
  ember: ['Spark', 'Wick', 'Ember', 'Cinder', 'Hearth', 'Forge', 'Pyre'],
  soot: ['Smudge', 'Ash', 'Soot', 'Char', 'Smoulder', 'Shroud', 'Veil'],
  salt: ['Grain', 'Brine', 'Rime', 'Salt', 'Glaze', 'Enamel', 'Frit'],
  bone: ['Chip', 'Rib', 'Bone', 'Shell', 'Antler', 'Fossil', 'Relic'],
};

/** Every suit by its id, for lookups while scoring and drawing. */
export const SUIT_BY_ID = Object.fromEntries(SUITS.map((suit) => [suit.id, suit]));

/** The card a prism shows: a wild, worth 4, that takes any suit when a flight is scored. */
export const PRISM = {
  suit: null,
  value: 4,
  name: 'Prism',
  wild: true,
};

/** One card of a suit: its id, its suit, its value and the name printed on it. */
function suitCard(suit, value) {
  return {
    id: `${suit}-${value}`,
    suit,
    value,
    name: RANK_NAMES[suit][value - 1],
    wild: false,
  };
}

/** A fresh, unshuffled deck: 28 suit cards and 4 prisms, 32 in all. */
export function buildDeck() {
  const cards = [];
  for (const suit of SUITS) {
    for (let value = 1; value <= 7; value += 1) cards.push(suitCard(suit.id, value));
  }
  for (let index = 0; index < 4; index += 1) cards.push({ ...PRISM, id: `prism-${index}` });
  return cards;
}

/** The deck shuffled once by the seed's generator; the same seed deals the same duel. */
export function shuffledDeck(random) {
  return shuffle(random, buildDeck());
}

/** A card's colour on the table: prisms take the pale gold of cut glass. */
export function cardColour(card) {
  return card.wild ? '#ffe9b8' : SUIT_BY_ID[card.suit].colour;
}

/** The suit a card counts as for a flight, which is its own suit or, for a prism, the one asked for. */
export function suitOf(card, fallback) {
  return card.wild ? fallback : card.suit;
}

/** "Ember 5" or "Prism", for the log and the screen reader. */
export function cardLabel(card) {
  if (card.wild) return 'Prism';
  return `${SUIT_BY_ID[card.suit].name.charAt(0)}${SUIT_BY_ID[card.suit].name.slice(1).toLowerCase()} ${card.value}`;
}

/** The whole flight as one line, for the log: "Ember 5, Salt 2, Prism". */
export function flightLabel(flight) {
  if (!flight || flight.length === 0) return 'nothing';
  return flight.map(cardLabel).join(', ');
}
