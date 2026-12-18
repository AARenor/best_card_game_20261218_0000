// The Moth Court's mind: it looks at every set of cards it could fly, scores each with the same rules
// the player plays by, and picks the best. It is not perfect (it reads no more than two rounds ahead
// and it keeps one card back when its hand is thin), which is what makes it beatable.
import { RULES, SUIT_BY_KEY, SUITS } from './config.js';
import { clash, combos, gloomDrain, scoreFlight, suitCount } from './rules.js';

/** Every combination of at most `maxPlay` cards from `hand`, by index. */
export function flights(hand, maxPlay) {
  const out = [];
  const walk = (start, chosen) => {
    if (chosen.length > 0) out.push(chosen.slice());
    if (chosen.length === maxPlay) return;
    for (let i = start; i < hand.length; i += 1) {
      chosen.push(hand[i]);
      walk(i + 1, chosen);
      chosen.pop();
    }
  };
  walk(0, []);
  return out;
}

/** What the rival thinks the player is likely to fly, from the player's hand as it can see it. */
function guessPlayerFlight(state) {
  const hand = state.player.hand;
  if (hand.length === 0) return [];
  let best = [];
  let bestPower = -1;
  for (const flight of flights(hand, RULES.maxPlay)) {
    const power = scoreFlight(flight).power;
    if (power > bestPower) {
      bestPower = power;
      best = flight;
    }
  }
  return best;
}

/**
 * Picks the rival's flight: the one that wins the clash by the most and, where two tie, the one that
 * keeps the better cards in hand for the next round. `bluff` makes it occasionally hold back.
 */
export function chooseFlight(state, random) {
  const hand = state.rival.hand;
  if (hand.length === 0) return [];
  const guess = guessPlayerFlight(state);
  let best = [];
  let bestScore = -Infinity;
  for (const flight of flights(hand, RULES.maxPlay)) {
    const result = clash(guess, flight);
    const power = result.rival.power;
    const damage = result.winner === 'rival' ? result.damage : 0;
    const taken = result.winner === 'player' ? result.damage : 0;
    let score = power * 0.35 + damage * 3 - taken * 2.2;
    // A flight that leaves the hand strong next round is worth a little more.
    const left = hand.filter((card) => !flight.includes(card));
    score += left.reduce((sum, card) => sum + card.value, 0) * 0.12;
    if (flight.length < RULES.maxPlay) score += 1.2;
    // Favour a flight that answers the suit it expects, and one that drains.
    if (result.rivalCounters) score += 2.5;
    if (result.rivalCounters && !result.playerCounters) score += 1.5;
    score += gloomDrain(flight) * 0.2;
    if (state.rival.life <= 6) score += damage * 1.4;
    if (score > bestScore) {
      bestScore = score;
      best = flight;
    }
  }
  // A thin hand is kept back: the Court sometimes flies one card fewer than it could.
  if (best.length === RULES.maxPlay && hand.length <= RULES.maxPlay && random() < 0.3) {
    const shorter = flights(hand, RULES.maxPlay).filter((flight) => flight.length === RULES.maxPlay - 1);
    if (shorter.length > 0) {
      let pick = shorter[0];
      let pickScore = -Infinity;
      for (const flight of shorter) {
        const score = scoreFlight(flight).power;
        if (score > pickScore) {
          pickScore = score;
          pick = flight;
        }
      }
      best = pick;
    }
  }
  return best;
}

/** The one line the Court says before it flies, naming what it means to do. */
export function intentLine(cards) {
  if (cards.length === 0) return 'The Court holds its wings.';
  const suit = cards.reduce((counts, card) => {
    counts[card.suit] = (counts[card.suit] ?? 0) + 1;
    return counts;
  }, {});
  const top = Object.entries(suit).sort((a, b) => b[1] - a[1])[0];
  const named = SUIT_BY_KEY[top[0]];
  const made = combos(cards).map((combo) => combo.label);
  const lead = cards.length === 1 ? 'a single' : `a flight of ${cards.length}`;
  const tag = made.length > 0 ? ` (${made.join(', ')})` : '';
  return `The Court gathers ${lead} ${named.name}${tag}.`;
}

/** The Court's name and temperament for a given duel, drawn from the seed. */
export function rivalFor(random, names) {
  const index = Math.floor(random() * names.length);
  return names[index];
}

/** What suit the Court seems to be hoarding, for its intent panel's little chart. */
export function suitTally(cards) {
  return SUITS.map((suit) => ({ suit: suit.key, count: suitCount(cards, suit.key) }));
}
