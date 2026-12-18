// Cards, the pull weighing rules, contest scoring and the greedy best pick.
import { RULES, SUITS } from './config.js';

// Builds the forty card deck (four suits, values one to nine) and shuffles it.
export function makeDeck(random) {
  const deck = [];
  for (const suit of SUITS) {
    for (let value = 1; value <= RULES.cardMax; value += 1) {
      deck.push({ id: suit.key + value, suit: suit.key, value });
    }
  }
  return random.shuffle(deck);
}

// Scores a set of laid cards. Pair, ladder, lit suit and MOTH draw are all separate lines.
export function weighPull(cards, litSuit, vaneCount = 2) {
  const plain = cards.reduce((sum, c) => sum + c.value, 0);
  const lines = [];
  let pair = 0;
  if (cards.length === 2 && cards[0].suit === cards[1].suit) {
    pair = RULES.pairBonus + (cards[0].suit === 'iron' ? RULES.ironPairExtra : 0);
    lines.push({ label: cards[0].suit === 'iron' ? 'IRON PAIR' : 'PAIR', value: pair });
  }
  let ladder = 0;
  if (cards.length === 2 && Math.abs(cards[0].value - cards[1].value) === 1) {
    ladder = RULES.ladderBonus;
    lines.push({ label: 'LADDER', value: ladder });
  }
  const lit = cards.filter((c) => c.suit === litSuit).length;
  const litBonus = lit * RULES.litBonus;
  if (litBonus) lines.push({ label: 'LIT ' + lit, value: litBonus });
  const moth = cards.filter((c) => c.suit === 'moth').length;
  const draw = moth * vaneCount;
  if (draw) lines.push({ label: 'MOTH READ', value: draw });
  const salt = cards.filter((c) => c.suit === 'salt').length * RULES.saltCut;
  const total = plain + pair + ladder + litBonus + draw;
  return { total, plain, lines, salt, draw, moth };
}

// Resolves a pull: the player's weighed total against Vesper's plain sum plus tithe, salt cutting it.
export function contestPull(yours, theirs, litSuit) {
  const you = weighPull(yours, litSuit, theirs.length);
  const vaneTotal = Math.max(0, theirs.reduce((sum, c) => sum + c.value, 0) + RULES.wellTithe - you.salt);
  const margin = you.total - vaneTotal;
  return { you, vane: { total: vaneTotal }, youTotal: you.total, vaneTotal, margin };
}

// The range to beat shown to the player: the lead plus the tithe, up to the lead doubled plus tithe.
export function vaneRange(lead, hasHidden) {
  const base = lead ? lead.value : 0;
  return { floor: base + RULES.wellTithe, ceiling: (hasHidden ? base * 2 : base) + RULES.wellTithe };
}

// Picks the highest scoring holdable pair (or single) from a hand for the greedy pilot.
export function bestPull(hand, litSuit) {
  let best = { cards: [], total: -1 };
  for (let i = 0; i < hand.length; i += 1) {
    for (let j = i + 1; j < hand.length; j += 1) {
      const cards = [hand[i], hand[j]];
      const { total } = weighPull(cards, litSuit);
      if (total > best.total) best = { cards, total };
    }
    const solo = weighPull([hand[i]], litSuit);
    if (solo.total > best.total) best = { cards: [hand[i]], total: solo.total };
  }
  return best.cards;
}
