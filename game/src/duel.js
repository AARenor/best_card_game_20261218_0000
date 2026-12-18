// The duel itself: a bell-by-bell contest for three sluices. The Warden commits its whole answer
// face up before the player acts; the player stacks cards into the sluices and seals the gate; then
// the Warden lays its committed cards one beat apart, so its turn can be watched, and every sluice
// settles and pays its margin in water. Nothing here draws: this module is the rules and the clock,
// and the table draws whatever state says.

import { RULES, SUIT } from './config.js';
import { drawCards, makeDeck, settleLane, stackPower } from './cards.js';
import { makeRandom } from './random.js';
import { planBell, planLine } from './warden.js';

export const PHASE = {
  YOURS: 'yours',
  WARDEN: 'warden',
  SETTLE: 'settle',
  OVER: 'over',
};

/** A fresh duel for `seed`, dealt and waiting on the player's first bell. */
export function createDuel(seed) {
  const next = makeRandom(seed);
  const state = {
    seed,
    next,
    bell: 1,
    phase: PHASE.YOURS,
    you: { water: RULES.water, hand: [], played: [[], [], []], deck: makeDeck(next) },
    it: { water: RULES.water, hand: [], played: [[], [], []], deck: makeDeck(next) },
    picked: null,
    plan: [],
    posture: 'COVER',
    bellDamage: { you: 0, it: 0 },
    result: null,
    log: [],
    floats: [],
    t: 0,
    queue: [],
    fx: { slide: 0, settle: 0, shake: 0, deal: 0 },
  };
  dealBell(state);
  return state;
}

/**
 * Deals both hands for the bell and commits the Warden's plan for it, face up. The first bell opens
 * with a full hand; every later bell draws its two, which is what makes a big hand a choice about
 * what to keep rather than a trickle.
 */
export function dealBell(state) {
  const draw = state.bell === 1 ? RULES.handStart : RULES.drawPerBell;
  state.you.hand.push(...drawCards(state.you.deck, draw));
  state.it.hand.push(...drawCards(state.it.deck, draw));
  if (state.you.hand.length > RULES.handMax) state.you.hand.length = RULES.handMax;
  if (state.it.hand.length > RULES.handMax) state.it.hand.length = RULES.handMax;
  state.plan = planBell(state);
  state.posture = state.plan.posture;
  state.fx.deal = 1;
  push(state, `Bell ${state.bell}. ${planLine(state)}`);
}

/** The card name as the board and the log print it. */
export function cardName(card) {
  if (card === null || card === undefined) return 'nothing';
  return `${SUIT[card.suit].name} ${card.value}`;
}

/** The sluice name, for the log and the announce line. */
export function laneName(lane) {
  return ['the first sluice', 'the middle sluice', 'the third sluice'][lane];
}

/** Adds one line to the duel log, keeping the last four. */
function push(state, line) {
  state.log.push(line);
  if (state.log.length > 4) state.log.shift();
}

/** Queues `fn` to run after `delay` seconds of duel time. */
function later(state, delay, fn) {
  state.queue.push({ at: state.t + delay, fn });
}

/** A floating number over a sluice: the damage a card or a settled sluice dealt. */
function float(state, lane, value, kind) {
  state.floats.push({ lane, text: value, kind, life: 1.5 });
}

/** How much room a sluice has left for the player's cards. */
export function roomFor(state, lane) {
  return RULES.laneMax - state.you.played[lane].length;
}

/** Picks a hand card by its index; picking the same one again puts it back down. */
export function pickCard(state, index) {
  if (state.phase !== PHASE.YOURS) return false;
  if (index < 0 || index >= state.you.hand.length) return false;
  state.picked = state.picked === index ? null : index;
  return true;
}

/**
 * Lays the picked card into `lane`. A LANTERN card draws a replacement as it lands, which is the
 * one rule that pays for itself in the same bell.
 */
export function placeCard(state, lane) {
  if (state.phase !== PHASE.YOURS) return false;
  if (state.picked === null) return false;
  if (roomFor(state, lane) <= 0) return false;
  const [card] = state.you.hand.splice(state.picked, 1);
  state.you.played[lane].push(card);
  state.picked = null;
  state.fx.slide = 1;
  if (card.suit === 'lantern') {
    const [bonus] = drawCards(state.you.deck, 1);
    if (bonus !== undefined) {
      state.you.hand.push(bonus);
      push(state, `${cardName(card)} lands in ${laneName(lane)} and draws ${cardName(bonus)}.`);
    }
  }
  return true;
}

/** Takes the last card back out of a sluice, so a mislaid card costs nothing but the click. */
export function recallCard(state, lane) {
  if (state.phase !== PHASE.YOURS) return false;
  const card = state.you.played[lane].pop();
  if (card === undefined) return false;
  state.you.hand.push(card);
  state.fx.slide = 1;
  return true;
}

/** True when the player has laid at least one card and may seal the gate. */
export function canSeal(state) {
  return state.phase === PHASE.YOURS && state.you.played.some((lane) => lane.length > 0);
}

/**
 * Seals the gate: the player's stacks are fixed, and the Warden lays the plan it committed, one card
 * per beat, each with its own number, so the turn is a sequence to read and not a single frame.
 */
export function sealGate(state) {
  if (!canSeal(state)) return false;
  state.picked = null;
  state.phase = PHASE.WARDEN;
  push(state, 'You seal the gate.');
  const plays = state.plan.cards;
  plays.forEach((play, index) => {
    later(state, RULES.beat * (index + 1), () => {
      state.it.played[play.lane].push(play.card);
      state.fx.slide = 1;
      float(state, play.lane, `+${stackPower(state.it.played[play.lane])}`, 'it');
      push(state, `The Warden lays ${cardName(play.card)} in ${laneName(play.lane)}.`);
      if (index === plays.length - 1) later(state, RULES.beat, () => beginSettle(state));
    });
  });
  if (plays.length === 0) later(state, RULES.beat, () => beginSettle(state));
  return true;
}

/** Starts the settle: each sluice resolves in turn, with its damage number over the losing side. */
function beginSettle(state) {
  state.phase = PHASE.SETTLE;
  [0, 1, 2].forEach((lane, index) => {
    later(state, RULES.settle * (index + 1), () => resolveLane(state, lane));
  });
  later(state, RULES.settle * 4, () => endBell(state));
}

/** Settles one sluice: the higher stack takes water from the other, and the board says how much. */
function resolveLane(state, lane) {
  const result = settleLane(state.you.played[lane], state.it.played[lane], lane === 1);
  state.fx.settle = 1;
  if (result.winner === 'you' && result.damage > 0) {
    state.it.water = Math.max(0, state.it.water - result.damage);
    state.bellDamage.you += result.damage;
    float(state, lane, `${result.damage}`, 'hit');
    state.fx.shake = 1;
    push(state, `Your ${result.you} beats its ${result.it}: ${result.damage} water off the Warden.`);
  } else if (result.winner === 'it' && result.youTake > 0) {
    state.you.water = Math.max(0, state.you.water - result.youTake);
    state.bellDamage.it += result.youTake;
    float(state, lane, `${result.youTake}`, 'hurt');
    state.fx.shake = 1;
    push(state, `Its ${result.it} beats your ${result.you}: ${result.youTake} water from your gate.`);
  } else if (result.winner === 'tie') {
    push(state, `Both hold ${result.you} in ${laneName(lane)}: the sluice stands level.`);
  }
}

/** Ends the bell: clears the sluices, checks the water, and deals the next bell or the result. */
function endBell(state) {
  state.you.played = [[], [], []];
  state.it.played = [[], [], []];
  state.plan = [];
  if (state.you.water <= 0 || state.it.water <= 0 || state.bell >= RULES.bellMax) {
    finish(state);
    return;
  }
  state.bell += 1;
  state.phase = PHASE.YOURS;
  state.bellDamage = { you: 0, it: 0 };
  dealBell(state);
}

/**
 * Decides the duel and holds the result the end screen reads. Both gates can run dry in the same
 * bell: then the side that took more water off the other that bell wins it, and an exact tie goes
 * to the Warden, which is holding its own gate.
 */
function finish(state) {
  state.phase = PHASE.OVER;
  const mine = state.you.water;
  const theirs = state.it.water;
  const swing = state.bellDamage.you - state.bellDamage.it;
  const win = mine > theirs || (mine === theirs && swing > 0);
  state.result = { win, draw: false, mine, theirs, bell: state.bell, swing };
  push(state, win ? 'The Warden\u2019s gate is dry.' : 'Your gate is lost.');
}

/**
 * Runs the clock forward by `dt` seconds: due beats fire, floating numbers age, and the small
 * motions decay. The rules never read the wall clock, so the same seed always ends the same way.
 */
export function advance(state, dt) {
  state.t += dt;
  const due = state.queue.filter((item) => item.at <= state.t);
  state.queue = state.queue.filter((item) => item.at > state.t);
  for (const item of due) item.fn();
  state.fx.slide = Math.max(0, state.fx.slide - dt * 2.6);
  state.fx.settle = Math.max(0, state.fx.settle - dt * 1.7);
  state.fx.shake = Math.max(0, state.fx.shake - dt * 2.2);
  state.fx.deal = Math.max(0, state.fx.deal - dt * 1.8);
  state.floats = state.floats.filter((item) => {
    item.life -= dt;
    return item.life > 0;
  });
}

/** True when the duel is waiting on the player, the only time a click on a card does anything. */
export function yourTurn(state) {
  return state.phase === PHASE.YOURS;
}
