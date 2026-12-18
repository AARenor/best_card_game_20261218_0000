// The deck, and the one rule that turns cards into a pull: what a set of cards weighs once the suits
// have had their say. Every card is a suit and a value from one to nine, and a pull is the values added
// up plus the bonuses the suits print on the table's legend.
import { RULES, SUITS } from './config.js';

/** A fresh deck: each of the four suits once per value, so forty cards, shuffled from the seed. */
export function makeDeck(random) {
  const deck = [];
  for (const suit of SUITS) {
    for (let value = 1; value <= RULES.cardMax; value += 1) deck.push({ suit: suit.key, value });
  }
  return random.shuffle(deck);
}

/** A short name for a card the log can print: "IRON 7". */
export function cardName(card) {
  const suit = SUITS.find((s) => s.key === card.suit);
  return `${suit === undefined ? '?' : suit.name} ${card.value}`;
}

/**
 * What a pull weighs: the plain sum, the pairs, the ladder, the lit trade and the salt that eats the
 * other pull. The bonuses come back as lines, so the table can print the reason under the total instead
 * of a bare number the player has to reverse-engineer.
 */
export function weighPull(cards, litSuit) {
  const lines = [];
  let plain = 0;
  for (const card of cards) plain += card.value;
  let total = plain;
  if (cards.length === 0) return { total: 0, plain: 0, lines, salt: 0, draw: 0, moth: 0 };

  const bySuit = new Map();
  for (const card of cards) bySuit.set(card.suit, (bySuit.get(card.suit) ?? 0) + 1);

  // A matched pair of one suit: the smallest combination, and the one a new player finds first.
  for (const [suit, count] of bySuit) {
    if (count >= 2) {
      const pair = suit === 'iron' ? RULES.pairBonus + RULES.ironPairExtra : RULES.pairBonus;
      total += pair;
      lines.push({ label: `${suit.toUpperCase()} pair`, amount: pair });
    }
  }

  // A ladder: two cards whose values touch. It pays whatever their suits are, so it is the combination
  // that crosses the colour line.
  const values = cards.map((c) => c.value).sort((a, b) => a - b);
  for (let i = 1; i < values.length; i += 1) {
    if (values[i] - values[i - 1] === 1) {
      total += RULES.ladderBonus;
      lines.push({ label: 'ladder', amount: RULES.ladderBonus });
      break;
    }
  }

  // The lit suit: the well names one suit a round, and every card of it pays.
  if (litSuit !== undefined) {
    const lit = cards.filter((c) => c.suit === litSuit).length;
    if (lit > 0) {
      total += lit * RULES.litBonus;
      lines.push({ label: `lit ${litSuit.toUpperCase()}`, amount: lit * RULES.litBonus });
    }
  }

  const salt = cards.filter((c) => c.suit === 'salt').length * RULES.saltCut;
  const draw = cards.filter((c) => c.suit === 'reed').length;
  const moth = cards.filter((c) => c.suit === 'moth').length;
  return { total, plain, lines, salt, draw, moth };
}

/**
 * The two pulls against each other. Vesper's pull is the two cards it laid, added up, plus the well's own
 * tithe of two — it drinks from the well, so its number is simple and learnable: the lead it shows, the
 * card in the wings, and two. The player's pull counts everything the legend prints: the pair, the ladder,
 * the lit trade, SALT eating Vesper's total and MOTH reading its wings. Those extra trades are the only way
 * past a heavier-looking pull, which is what makes a hand a decision.
 */
export function contestPull(yours, theirs, litSuit) {
  const you = weighPull(yours, litSuit);
  const vane = weighPull(theirs, litSuit);
  const youTotal = you.total + you.moth * theirs.length - vane.salt;
  const vaneTotal = vane.plain + RULES.wellTithe - you.salt;
  return { you, vane, youTotal, vaneTotal, margin: youTotal - vaneTotal };
}

/** The floor and ceiling of Vesper's pull, from the lead it shows: what the player has to beat. */
export function vaneRange(lead, hasHidden) {
  const floor = lead + RULES.wellTithe;
  const ceiling = hasHidden ? lead * 2 + RULES.wellTithe : floor;
  return { floor, ceiling };
}

/** The best pull the player can make from their hand: what the hint line reads out before a choice. */
export function bestPull(hand, litSuit) {
  let best = { cards: [], total: 0 };
  for (let i = 0; i < hand.length; i += 1) {
    for (let j = i + 1; j < hand.length; j += 1) {
      const cards = [hand[i], hand[j]];
      const weighed = weighPull(cards, litSuit);
      if (weighed.total > best.total) best = { cards, total: weighed.total };
    }
    const single = weighPull([hand[i]], litSuit);
    if (single.total > best.total) best = { cards: [hand[i]], total: single.total };
  }
  return best;
}
