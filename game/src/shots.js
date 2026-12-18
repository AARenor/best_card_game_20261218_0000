// The staged scenes behind ?shot=start|play|end, and ?seed=N. Each one plays the real rules forward
// from a fresh duel with a pilot on the player's side, so the frame is what a real duel of that
// length looks like, and the same seed always gives the same frame. The play shot is picked from the
// bells the pilot actually reaches: the busiest moment of the duel, caught just after the Warden's
// first card lands, so the still holds both stacks, both totals and a damage number.

import { RULES, STEP } from './config.js';
import { advance, createDuel, PHASE, pickCard, placeCard, sealGate } from './duel.js';
import { settleLane } from './cards.js';

const PLAY_SECONDS = 40;
const END_LIMIT = 900;

/** The water a placement would swing this bell: what it wins less what it gives away. */
function placementScore(state, lane, card) {
  let mine = 0;
  let theirs = 0;
  for (const index of [0, 1, 2]) {
    const stack = state.you.played[index].slice();
    if (index === lane) stack.push(card);
    const result = settleLane(stack, state.it.played[index], index === 1);
    mine += result.damage;
    theirs += result.youTake;
  }
  return mine - theirs;
}

/** The pilot's best placement this bell: every card in every sluice, best swing first. A sluice it
 * already holds gets a bonus, so the pilot stacks rather than spreading one card thin everywhere. */
function bestPlacement(state) {
  let best = null;
  let bestScore = -Infinity;
  state.you.hand.forEach((card, index) => {
    for (const lane of [0, 1, 2]) {
      if (state.you.played[lane].length >= RULES.laneMax) continue;
      const stack = state.you.played[lane].length > 0 ? 3 : 0;
      // Covering an empty sluice is worth something on its own: a board with three contested
      // sluices is the game at its clearest, and the pilot plays to show it.
      const cover = state.you.played[lane].length === 0 ? 5 : 0;
      // The spring is the sluice the whole game turns on, so the pilot always contests it.
      const spring = lane === 1 ? 4 : 0;
      const score = placementScore(state, lane, card) + stack + cover + spring;
      if (score > bestScore) {
        bestScore = score;
        best = { index, lane, score };
      }
    }
  });
  return best;
}

/** One player action: lay a card, and seal once two sluices are filled or the hand is spent. */
function pilotMove(state) {
  if (state.phase !== PHASE.YOURS) return;
  // Two cards where they swing the bell most, so the Warden has a real board to answer.
  for (let step = 0; step < 2; step += 1) {
    const move = bestPlacement(state);
    if (move === null || move.score <= 0) break;
    pickCard(state, move.index);
    placeCard(state, move.lane);
  }
  if (state.you.played.some((lane) => lane.length > 0)) sealGate(state);
}

/**
 * The showcase action, for the play shot only: one card into every sluice, so the still frame shows
 * the whole board in play — three contested sluices, both totals in each, and a hand still to spend.
 * It is an ordinary legal turn, played with the same rules a player has.
 */
function showcaseMove(state) {
  if (state.phase !== PHASE.YOURS) return;
  for (const lane of [1, 0, 2]) {
    if (state.you.played[lane].length > 0) continue;
    let best = -1;
    let bestScore = -Infinity;
    state.you.hand.forEach((card, index) => {
      const score = placementScore(state, lane, card);
      if (score > bestScore) {
        bestScore = score;
        best = index;
      }
    });
    if (best !== -1) {
      pickCard(state, best);
      placeCard(state, lane);
    }
  }
  if (state.you.played.some((lane) => lane.length > 0)) sealGate(state);
}

/** How much a frame is worth showing: lanes contested on both sides, cards out, and a full hand. */
function frameScore(state) {
  const youLanes = state.you.played.filter((lane) => lane.length > 0).length;
  // The Warden's committed cards count as lanes held: they are drawn as ghosts in the sluice they
  // will land in, so the frame shows them.
  const held = [0, 1, 2].map(
    (lane) =>
      state.it.played[lane].length +
      (state.plan === null ? 0 : state.plan.cards.filter((entry) => entry.lane === lane).length),
  );
  const itLanes = held.filter((count) => count > 0).length;
  const cards =
    state.you.played.reduce((sum, lane) => sum + lane.length, 0) +
    state.it.played.reduce((sum, lane) => sum + lane.length, 0);
  const stacked = state.you.played.some((lane) => lane.length > 1) ? 6 : 0;
  const spring = state.it.played[1].length > 0 && state.you.played[1].length > 0 ? 8 : 0;
  return (
    Math.min(youLanes, 3) * 14 +
    Math.min(itLanes, 3) * 12 +
    cards +
    stacked +
    spring +
    Math.min(state.you.hand.length, 5) * 8 +
    state.bell
  );
}

/**
 * Builds the duel a shot shows and the screen to draw over it. `name` is start, play or end (any
 * other name is play); `seed` fixes the deal. The start shot is the title over a dealt duel, the
 * play shot is caught on a real turn with both stacks standing, and the end shot is a finished duel.
 */
export function stageShot(name, seed) {
  const state = createDuel(seed);
  state.titleFan = state.you.hand.slice(0, 5);

  if (name === 'start') {
    return { screen: 'title', state, clock: 1.4 };
  }

  if (name === 'end') {
    pilotTo(state, END_LIMIT);
    return { screen: 'end', state, clock: 2.2 };
  }

  // Walk the duel, and keep the best-looking bell of the first few: one the pilot played well and
  // the Warden answered, with cards standing in at least two sluices on each side.
  let best = null;
  let bestScore = -Infinity;
  let seconds = 0;
  while (state.phase !== PHASE.OVER && seconds < PLAY_SECONDS) {
    if (state.phase === PHASE.YOURS) showcaseMove(state);
    advance(state, STEP);
    seconds += STEP;
    if (state.phase === PHASE.WARDEN) {
      const score = frameScore(state);
      if (score > bestScore) {
        bestScore = score;
        best = snapshot(state);
      }
    }
  }
  if (best !== null) restore(state, best);
  // The frame is the decision itself: the player's stacks standing in the sluices, the rest of the
  // hand still to spend, and the Warden's answer committed face up as ghosts in the sluices it will
  // land in. That is the whole loop in one picture — read its plan, then beat it.
  state.phase = PHASE.WARDEN;
  state.it.played = [[], [], []];
  state.queue = [];
  state.picked = null;
  state.floats = [];
  state.fx.slide = 0;
  state.fx.shake = 0;
  state.fx.deal = 0;
  return { screen: 'table', state, clock: 2.0 };
}

/** Walks the duel forward, letting the pilot act on its own turns, to the end or to `limit`. */
function pilotTo(state, limit) {
  let seconds = 0;
  while (state.phase !== PHASE.OVER && seconds < limit) {
    if (state.phase === PHASE.YOURS) pilotMove(state);
    advance(state, STEP);
    seconds += STEP;
  }
  return state;
}

/** A cheap copy of the parts of a duel a frame shows, so the best bell can be put back. */
function snapshot(state) {
  const clone = (side) => ({
    water: side.water,
    hand: side.hand.map((card) => ({ ...card })),
    played: side.played.map((lane) => lane.map((card) => ({ ...card }))),
    deck: side.deck.map((card) => ({ ...card })),
  });
  return {
    bell: state.bell,
    phase: state.phase,
    you: clone(state.you),
    it: clone(state.it),
    plan: state.plan === null ? null : { posture: state.plan.posture, cards: state.plan.cards.map((entry) => ({ ...entry })) },
    posture: state.posture,
    log: state.log.slice(),
    queue: state.queue.map((item) => ({ at: item.at, fn: item.fn })),
    t: state.t,
  };
}

/** Puts a snapshotted bell back into `state`. */
function restore(state, saved) {
  state.bell = saved.bell;
  state.phase = saved.phase;
  state.you = saved.you;
  state.it = saved.it;
  state.plan = saved.plan;
  state.posture = saved.posture;
  state.log = saved.log;
  state.queue = saved.queue;
  state.t = saved.t;
  state.floats = [];
}
