// The Warden's mind. It reads the player's last bell, commits its whole answer face up before the
// player lays a card, and then plays exactly what it showed, one card per beat. Nothing is hidden
// and nothing is re-decided after the gate seals: the player's turn is a puzzle against a plan they
// can see, which is what makes the Warden counterable rather than lucky. It has four postures and
// names the one it is taking, so the counter is a choice and not a guess.

import { RULES, SUIT } from './config.js';
import { stackPower } from './cards.js';

/** The card the Warden would most like to lead with: its biggest, or an IRON card to stack. */
function leadCard(hand) {
  const scored = hand.map((card) => {
    let score = card.value;
    if (card.suit === 'iron') score += RULES.ironBonus;
    if (card.suit === 'salt') score += RULES.saltPierce;
    return { card, score };
  });
  scored.sort((a, b) => b.score - a.score || a.card.value - b.card.value);
  return scored.length > 0 ? scored[0].card : null;
}

/** The sluice the player committed most to last bell, or the spring when it was level. */
function hotLane(state) {
  let best = 1;
  let most = -1;
  for (const lane of [0, 1, 2]) {
    const power = stackPower(state.you.played[lane]);
    if (power > most) {
      most = power;
      best = lane;
    }
  }
  return best;
}

/**
 * The bell's plan: `{ posture, cards }`, with `cards` a list of `{ lane, card }` committed in order
 * and shown to the player as ghost cards in the sluices they will land in, under the name of the
 * posture it is taking.
 *
 * - SPRING PRESS stacks both cards in the middle sluice, which pays double: give it up and it costs
 *   up to nine water, so the player must answer it there.
 * - SPLIT TIDE covers both outer sluices and leaves the spring open: the player can take the double
 *   sluice cheaply, but only by leaving an outer one to the Warden.
 * - COVER answers the sluice the player hit hardest last bell, and holds the spring with one card.
 * - HELD TIDE spends one card and keeps its hand deep, so the player can win the rest of the board
 *   cheaply and the Warden can afford a big bell later.
 */
export function planBell(state) {
  const hand = state.it.hand.slice();
  const plan = [];
  const lanes = [[], [], []];
  for (const lane of [0, 1, 2]) lanes[lane].push(...state.it.played[lane]);

  const take = (card, lane) => {
    if (card === undefined) return false;
    const index = hand.indexOf(card);
    if (index === -1) return false;
    if (lanes[lane].length >= RULES.laneMax) return false;
    hand.splice(index, 1);
    lanes[lane].push(card);
    plan.push({ lane, card });
    return true;
  };

  const roll = state.next();
  let posture;
  if (roll < 0.32) posture = 'SPRING PRESS';
  else if (roll < 0.62) posture = 'SPLIT TIDE';
  else if (roll < 0.9) posture = 'COVER';
  else posture = 'HELD TIDE';

  const byValue = hand.slice().sort((a, b) => b.value - a.value);
  const best = byValue[0];
  const second = byValue[1];

  if (posture === 'SPRING PRESS') {
    take(best, 1);
    take(second, 1);
  } else if (posture === 'SPLIT TIDE') {
    take(best, 0);
    take(second, 2);
  } else if (posture === 'HELD TIDE') {
    take(best, 1);
  } else {
    const lane = hotLane(state);
    take(leadCard(hand), 1);
    take(second, lane === 1 ? 0 : lane);
  }
  if (plan.length === 0) take(best, 1);
  return { posture, cards: plan };
}

/** A one-line read of the Warden's plan, for the panel that keeps the opponent legible. */
export function planLine(state) {
  if (state.plan === null || state.plan.cards.length === 0) return 'The Warden holds its hand.';
  const lanes = ['the first sluice', 'the middle sluice', 'the third sluice'];
  return state.plan.cards
    .map((entry) => `${SUIT[entry.card.suit].name} ${entry.card.value} in ${lanes[entry.lane]}`)
    .join(', ');
}

/** The posture's own line, printed beside its name so the counter is spelled out. */
export function postureNote(posture) {
  if (posture === 'SPRING PRESS') return 'it doubles down on the spring';
  if (posture === 'SPLIT TIDE') return 'it spreads wide, and the spring stands open';
  if (posture === 'HELD TIDE') return 'it holds one card back, and the spring is lightly held';
  return 'it answers where you struck';
}
