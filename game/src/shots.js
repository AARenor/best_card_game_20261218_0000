// The staged scenes behind ?shot=start|play|end, and ?seed=N. Each one plays the real rules forward
// from a fresh duel with a pilot on the player's side, so the frame is what a real duel of that
// length looks like, and the same seed always gives the same frame.

import { RULES, STEP } from './config.js';
import { shuffledDeck } from './deck.js';
import { advance, closingCase, createDuel, dealDuel, PHASE, pullProof, stageCard } from './duel.js';
import { scoreCase } from './rules.js';

const PLAY_SECONDS = 22;
const END_LIMIT = 900;

/** The card the pilot stages: the one that raises its case most, keeping a Bulwark for a losing case. */
function pilotChoice(state) {
  const theirs = scoreCase(state.rival.case).total;
  const base = scoreCase(state.you.case);
  let best = -1;
  let bestScore = -Infinity;
  state.you.hand.forEach((card, index) => {
    const after = scoreCase([...state.you.case, card]);
    let score = after.total - base.total;
    if (card.ink === 'viridian' && base.total < theirs) score += 1.5;
    if (card.ink === 'ochre') score += 0.5;
    if (score > bestScore) {
      bestScore = score;
      best = index;
    }
  });
  return best;
}

/** The pilot's move: stage while it is behind, pull once it leads by the Assessor's own threshold. */
function pilotMove(state) {
  const mine = scoreCase(state.you.case).total;
  const theirs = scoreCase(state.rival.case).total;
  const full = state.you.case.length >= RULES.caseMax;
  if (full || mine - theirs >= RULES.beatAhead) {
    pullProof(state);
    return;
  }
  const index = pilotChoice(state);
  if (index >= 0 && state.moves > 0) stageCard(state, index);
  else pullProof(state);
}

/** Walks the duel forward, letting the pilot act on its own turns, for at most `limit` seconds. */
function pilotTo(state, limit, stopAtPull) {
  let seconds = 0;
  while (state.phase !== PHASE.OVER && seconds < limit) {
    if (state.phase === PHASE.YOURS) pilotMove(state);
    advance(state, STEP);
    seconds += STEP;
    if (stopAtPull && state.phase === PHASE.PULL) return state;
  }
  return state;
}

/** The staged scene's end: the case that decided it and one honest line on what happened. */
function finishEnd(state) {
  state.winCase = closingCase(state);
  state.lesson = state.result?.winner === 'you'
    ? 'You read its intent, overtook its case and pulled when its ward could not answer.'
    : 'It staged a Bulwark under its lead and pulled before your case could answer.';
  return { screen: 'over', state, clock: 2.2 };
}

/**
 * Builds the duel a shot shows and the screen to draw over it. `name` is start, play or end (any
 * other name is play); `seed` fixes the deal. The start shot is the title over a dealt duel, the
 * play shot is caught on a real turn with both cases standing, and the end shot is a finished duel.
 */
export function stageShot(name, seed) {
  const state = createDuel(seed);
  const deck = shuffledDeck(seed);
  dealDuel(state, deck);
  state.titleFan = deck.slice(0, 5);

  if (name === 'start') {
    return { screen: 'title', state, clock: 1.4 };
  }

  if (name === 'end') {
    pilotTo(state, END_LIMIT, false);
    return finishEnd(state);
  }

  // The play shot: a duel a few pulls in, caught at the instant a proof is read, so the frame shows
  // both cases standing, the lead, the damage and the life totals it has already moved.
  let seconds = 0;
  while (state.phase !== PHASE.OVER && state.pulled < 3 && seconds < PLAY_SECONDS) {
    if (state.phase === PHASE.YOURS) pilotMove(state);
    advance(state, STEP);
    seconds += STEP;
  }
  if (state.phase === PHASE.YOURS) {
    for (let i = 0; i < 2 && state.moves > 0; i += 1) {
      const index = pilotChoice(state);
      if (index >= 0) stageCard(state, index);
    }
    if (state.you.case.length > 0 && state.rival.case.length > 0) pullProof(state);
  }
  if (state.beat !== null) state.beat.clock = 0.2;
  return { screen: 'table', state, clock: 2.0 };
}
