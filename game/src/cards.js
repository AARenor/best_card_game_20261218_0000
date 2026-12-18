// The ingots themselves: how a deck is stamped, what a laid set weighs, and how the weighing reads
// back to the table as a list of lines a player can follow ("PAIR OF ORE +3", "SLAG CUTS 2").
import { ORES, RULES } from './config.js';
import { shuffle } from './random.js';

/** One stamped ingot: an ore, a weight 1..7 and an id so the painter can track it across frames. */
export function makeCard(ore, value, id) {
  const meta = ORES.find((entry) => entry.id === ore) ?? ORES[0];
  return { id, ore: meta.id, name: meta.name, value, glyph: meta.glyph, light: meta.light, mid: meta.mid, deep: meta.deep };
}

/** The sixteen-ingot recipe both sides shuffle, stamped with running ids from `first`. */
export function buildDeck(first) {
  const cards = [];
  let id = first;
  for (const [ore, value] of RULES.deck) {
    cards.push(makeCard(ore, value, id));
    id += 1;
  }
  return cards;
}

/** A shuffled deck for one side, from the duel's seeded generator. */
export function dealDeck(random, first) {
  return shuffle(random, buildDeck(first));
}

/** True when three or more values sit next to each other, whatever their ore. */
function isRun(values) {
  if (values.length < 2) return false;
  const sorted = values.slice().sort((a, b) => a - b);
  for (let i = 1; i < sorted.length; i += 1) {
    if (sorted[i] !== sorted[i - 1] + 1) return false;
  }
  return sorted.length >= 3;
}

/** The ore that appears most often in a set, and how often, for the pair rule. */
function mostOre(cards) {
  const counts = new Map();
  for (const card of cards) counts.set(card.ore, (counts.get(card.ore) ?? 0) + 1);
  let best = { ore: '', count: 0 };
  for (const [ore, count] of counts) if (count > best.count) best = { ore, count };
  return best;
}

/**
 * What a laid set weighs, before the other pan's slag: the sum of the ingots, the pair bonus when two
 * share an ore, the run bonus when three sit next to each other, and one extra weigh of your lightest
 * ingot for every FLUX in the set. `lines` is what the table prints under the pans.
 */
export function weigh(cards) {
  const lines = [];
  let total = 0;
  for (const card of cards) total += card.value;
  lines.push({ text: `INGOTS ${cards.map((card) => card.value).join(' + ')}`, add: cards.reduce((sum, card) => sum + card.value, 0) });

  const pair = mostOre(cards);
  if (pair.count >= 2) {
    total += RULES.pairBonus;
    lines.push({ text: `PAIR OF ${pair.ore.toUpperCase()} +${RULES.pairBonus}`, add: RULES.pairBonus });
  }

  const values = cards.map((card) => card.value);
  if (isRun(values)) {
    total += RULES.runBonus;
    lines.push({ text: `RUN OF ${values.length} +${RULES.runBonus}`, add: RULES.runBonus });
  }

  const flux = cards.filter((card) => card.ore === 'flux').length;
  if (flux > 0) {
    const lightest = Math.min(...values);
    total += lightest * flux;
    lines.push({ text: `FLUX RE-WEIGHS ${lightest} x${flux} +${lightest * flux}`, add: lightest * flux });
  }

  const slag = cards.filter((card) => card.ore === 'slag').length;
  return { total, lines, pair: pair.count >= 2, run: isRun(values), flux, slag };
}

/**
 * The whole round: both pans weighed, each side's slag cutting the other's pan, and the marks the
 * heavier pan banks. A level weighing banks nothing for anyone.
 */
export function settleRound(youCards, rivalCards, doubleRound, cap) {
  const yours = weigh(youCards);
  const theirs = weigh(rivalCards);
  const yourTotal = Math.max(0, yours.total - RULES.slagCut * theirs.slag);
  const rivalTotal = Math.max(0, theirs.total - RULES.slagCut * yours.slag);
  const capNow = doubleRound ? cap + 3 : cap;
  const gap = Math.abs(yourTotal - rivalTotal);
  const marks = gap === 0 ? 0 : Math.min(capNow, Math.max(1, gap));
  return {
    yours,
    theirs,
    yourTotal,
    rivalTotal,
    marks,
    winner: gap === 0 ? 'level' : yourTotal > rivalTotal ? 'you' : 'rival',
    capNow,
  };
}

/** Every subset of `cards` of size 1..max, as arrays, cheapest first: the Factor's search space. */
export function subsets(cards, max) {
  const out = [];
  const walk = (start, chosen) => {
    if (chosen.length > 0) out.push(chosen.slice());
    if (chosen.length >= max) return;
    for (let i = start; i < cards.length; i += 1) {
      chosen.push(cards[i]);
      walk(i + 1, chosen);
      chosen.pop();
    }
  };
  walk(0, []);
  return out;
}

/** True when a set of ids is inside the hand (used to keep a plan honest after a draw). */
export function idsInHand(ids, hand) {
  return ids.every((id) => hand.some((card) => card.id === id));
}
