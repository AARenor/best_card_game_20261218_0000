// The staged scenes behind ?shot=start|play|end, and ?seed=N. Each one plays the real rules forward
// from a fresh duel with a pilot on the player's side, so the frame is what a real duel of that
// length looks like, and the same seed always gives the same frame.

import { RULES, STEP } from './config.js';
import { advance, createDuel, PHASE, bank, strike } from './duel.js';
import { chooseMove } from './ai.js';
import { cardPower } from './rules.js';

const PLAY_SECONDS = 26;
const END_LIMIT = 900;

/** The card the pilot strikes with: the cheapest one that beats the Keeper's card, else its biggest. */
function pilotChoice(state) {
  const itPower = state.intent === null ? 0 : cardPower(state.intent, state.keeper.bank);
  const ranked = state.you.hand
    .map((card) => ({ card, power: cardPower(card, state.you.bank) }))
    .sort((a, b) => a.power - b.power);
  const enough = ranked.find((entry) => entry.power > itPower);
  if (enough !== undefined) return enough.card;
  return ranked.length > 0 ? ranked[ranked.length - 1].card : null;
}

/** The pilot's move: strike the card that wins this bell, or bank a Stone when the bell is lost. */
function pilotMove(state) {
  const card = pilotChoice(state);
  if (card === null) return;
  const itPower = state.intent === null ? 0 : cardPower(state.intent, state.keeper.bank);
  const power = cardPower(card, state.you.bank);
  const canBank = !state.bankedThisBell && state.you.bank < RULES.bankMax;
  if (canBank && power <= itPower && card.cord === 'stone') {
    bank(state, card);
    return;
  }
  strike(state, card);
}

/** Walks the duel forward, letting the pilot act on its own turns, for at most `limit` seconds. */
function pilotTo(state, limit, stop) {
  let seconds = 0;
  while (state.phase !== PHASE.OVER && seconds < limit) {
    if (state.phase === PHASE.YOURS) pilotMove(state);
    advance(state, STEP, chooseMove);
    seconds += STEP;
    if (stop !== null && stop(state)) return state;
  }
  return state;
}

/**
 * Builds the duel a shot shows and the screen to draw over it. `name` is start, play or end (any
 * other name is play); `seed` fixes the deal. The start shot is the title over a dealt duel, the
 * play shot is caught on a real turn with both cards standing, and the end shot is a finished duel.
 */
export function stageShot(name, seed) {
  const state = createDuel(seed);
  state.titleFan = state.you.hand.slice(0, 5);

  if (name === 'start') {
    return { screen: 'title', state, clock: 1.4 };
  }

  if (name === 'end') {
    pilotTo(state, END_LIMIT, null);
    return { screen: 'over', state, clock: 2.2 };
  }

  // The play shot: a duel a few bells in, caught with its card face-up and your answer on the table,
  // so the frame shows both powers, the margin and the damage the last bell did.
  pilotTo(state, PLAY_SECONDS, (live) => live.bell >= 4 && live.phase === PHASE.YOURS && live.you.bank > 0);
  if (state.phase === PHASE.YOURS) {
    const card = pilotChoice(state);
    if (card !== null) strike(state, card);
  }
  if (state.phase === PHASE.CLASH) state.clock = 0.42;
  // Both cards stand still and flat in a still frame: the flip, the slide and the shake are motion,
  // not pose, so a screenshot catches the table settled.
  state.fx.flip = 0;
  state.fx.shake = 0;
  state.fx.slide = 0;
  state.fx.deal = 0;
  return { screen: 'table', state, clock: 2.0 };
}
