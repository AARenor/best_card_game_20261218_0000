// The Factor: the office's own hand. It weighs its heaviest set, commits it face up, and states its
// number in one plain sentence before the Assayer answers, so the threat can be read and counted.
// The decks are finite, so every heavy set it spends is one it cannot spend in a later round.
import { RULES } from './config.js';
import { settleRound, subsets, weigh } from './cards.js';

/** The pan a set would make, shape bonuses included: what the Factor tries to make as heavy as it can. */
function panOf(set) {
  return weigh(set).total;
}

/**
 * The Factor's choice: of every set of one to three ingots, the heaviest pan it can make, with a
 * small pull toward keeping weight in hand when it already leads the book. `random` breaks near-ties
 * so the same seed always commits the same plan, and `lead` is its marks minus the Assayer's.
 */
export function planPlay(hand, doubleRound, cap, random, lead) {
  const options = subsets(hand, RULES.playMax).filter((set) => set.length > 0);
  if (options.length === 0) return [];
  const guard = lead ?? 0;
  let best = [];
  let bestScore = -Infinity;
  for (const set of options) {
    const pan = panOf(set);
    const held = hand.filter((card) => !set.includes(card));
    const future = held.reduce((sum, card) => sum + card.value, 0) * (guard > 0 ? 0.18 : 0.10);
    const value = pan + future + random() * 1.2;
    if (value > bestScore) {
      bestScore = value;
      best = set;
    }
  }
  return best;
}

/** The one sentence the Factor says about its plan, printed in its intent panel before it lays. */
export function describePlan(set, doubleRound, cap) {
  if (set.length === 0) return 'The Factor weighs nothing this round.';
  const laid = weigh(set);
  const ingots = set.map((card) => `${card.value} ${card.name}`).join(' + ');
  const shape = laid.pair ? ' (PAIR)' : laid.run ? ' (RUN)' : '';
  const flux = laid.flux > 0 ? ' +FLUX' : '';
  return `VANE LAYS ${ingots}${shape}${flux}, BANKS ${Math.min(doubleRound ? cap + 3 : cap, laid.total)}`;
}

/** The number the Assayer has to beat: the Factor's pan once the weighing is settled, else its plan. */
export function targetNumber(duel) {
  if (duel.result !== null && (duel.phase === 'weigh' || duel.phase === 'bank')) return duel.result.rivalTotal;
  if (duel.vanePlan.length === 0) return 0;
  return weigh(duel.vanePlan).total;
}

/** The Factor's short read of the player's pan, printed as a taunt beside its plan. */
export function readPan(yourCards) {
  if (yourCards.length === 0) return 'Your pan is empty.';
  const laid = weigh(yourCards);
  if (laid.slag > 0) return `Your slag cuts ${laid.slag * RULES.slagCut}.`;
  if (laid.flux > 0) return 'Flux: your lightest counts twice.';
  if (laid.pair) return 'A pair. Weight from ore.';
  if (laid.run) return 'A run. The pan climbs.';
  return 'Heavy, but shapeless.';
}

/** The Factor's verdict on the weighing once both pans are down, printed after the beam settles. */
export function verdictLine(yourTotal, rivalTotal) {
  if (yourTotal === rivalTotal) return 'Level pans. Nothing banks for either of us.';
  if (rivalTotal > yourTotal) return `My pan holds by ${rivalTotal - yourTotal}.`;
  return `Your pan holds by ${yourTotal - rivalTotal}. The office notes it.`;
}

/** A one-line summary of what a weighing would do, for the live readout under the beam. */
export function previewLine(yourCards, rivalCards, doubleRound, cap) {
  if (yourCards.length === 0) return 'Lay an ingot on your pan.';
  const result = settleRound(yourCards, rivalCards, doubleRound, cap);
  if (result.winner === 'level') return 'Level pans: nothing banks.';
  if (result.winner === 'you') return `Your pan banks ${result.marks}.`;
  return `Vane's pan banks ${result.marks}.`;
}
