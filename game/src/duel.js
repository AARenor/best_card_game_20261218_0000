// The duel itself: a bell-by-bell clash in which the Keeper turns its card face-up before you pick
// yours, so every bell is a decision you can read. One card each, one clash, damage to the loser's
// root. This file holds the state and its clock; the rules are in rules.js and the mind is in ai.js.

import { RULES, STEP } from './config.js';
import { drawCards, shuffledDeck } from './deck.js';
import { clashBell } from './rules.js';

export const PHASE = {
  KEEPER: 'keeper',
  INTENT: 'intent',
  YOURS: 'yours',
  CLASH: 'clash',
  SETTLE: 'settle',
  OVER: 'over',
};

/** How long a struck card takes to snap into its slot, in seconds. */
const SLIDE = 0.3;

/** A fresh duel for `seed`: both roots full, both hands dealt, the Keeper holding the first move. */
export function createDuel(seed) {
  const deck = shuffledDeck(seed);
  const youDeck = deck.splice(0, 20);
  const keeperDeck = deck.splice(0, 20);
  const state = {
    seed,
    bell: 1,
    phase: PHASE.KEEPER,
    clock: RULES.beat,
    you: { root: RULES.root, hand: [], bank: 0, deck: youDeck, spent: [] },
    keeper: { root: RULES.root, hand: [], bank: 0, deck: keeperDeck, spent: [] },
    intent: null,
    intentBanked: false,
    yourPlay: null,
    yourBanked: false,
    bankedThisBell: false,
    result: null,
    winner: null,
    reason: null,
    log: [],
    fx: { shake: 0, flip: 0, slide: 0, deal: 0, hurt: null },
    titleFan: deck.slice(0, 5),
    hint: 'Click a card, then STRIKE it or BANK it.',
  };
  state.you.hand = drawCards(state.you.deck, RULES.handStart);
  state.keeper.hand = drawCards(state.keeper.deck, RULES.handStart);
  state.fx.deal = 0.62;
  return state;
}

/** One line in the duel's own log, newest first, kept to what fits on the table. */
function note(state, text, tone = 'plain') {
  state.log.unshift({ text, tone });
  if (state.log.length > 6) state.log.pop();
}

/** Draws for a side, up to the hand cap. Twenty cards a side is more than fourteen bells can use. */
function draw(state, side, count = 1) {
  const owner = state[side];
  for (let i = 0; i < count; i += 1) {
    if (owner.hand.length >= RULES.handMax) continue;
    const card = owner.deck.shift();
    if (card !== undefined) owner.hand.push(card);
  }
}

/** The player strikes with `card`: it leaves the hand, its cord acts, and the bell resolves. */
export function strike(state, card) {
  if (state.phase !== PHASE.YOURS) return false;
  const index = state.you.hand.findIndex((held) => held.id === card.id);
  if (index < 0) return false;
  state.you.hand.splice(index, 1);
  state.you.spent.push(card);
  state.yourPlay = card;
  state.yourBanked = false;
  if (card.cord === 'lantern') draw(state, 'you', RULES.draw);
  resolve(state);
  return true;
}

/**
 * The player banks `card` instead: it still fights this bell at its printed number, but its cord is
 * silenced and the bank rises, which every Stone card reads. One bank a bell, two in a duel.
 */
export function bank(state, card) {
  if (state.phase !== PHASE.YOURS) return false;
  if (state.bankedThisBell || state.you.bank >= RULES.bankMax) return false;
  const index = state.you.hand.findIndex((held) => held.id === card.id);
  if (index < 0) return false;
  state.you.hand.splice(index, 1);
  state.you.spent.push(card);
  state.you.bank += 1;
  state.bankedThisBell = true;
  state.yourPlay = card;
  state.yourBanked = true;
  note(state, `You bank ${card.number}: its cord is silent, and your Stone cards read +${state.you.bank}.`, 'you');
  resolve(state);
  return true;
}

/** The Keeper's answer to your card, resolved with the same rules your own card is. */
function resolve(state) {
  const result = clashBell(state.yourPlay, state.intent, {
    you: state.yourBanked ? state.you.bank - 1 : state.you.bank,
    keeper: state.intentBanked ? state.keeper.bank - 1 : state.keeper.bank,
  });
  state.result = result;
  if (result.winner === 'you') {
    state.keeper.root = Math.max(0, state.keeper.root - result.damage);
    state.fx.hurt = { side: 'keeper', amount: result.damage, life: 1 };
  } else if (result.winner === 'keeper') {
    state.you.root = Math.max(0, state.you.root - result.damage);
    state.fx.hurt = { side: 'you', amount: result.damage, life: 1 };
    state.fx.shake = 0.35;
  }
  state.phase = PHASE.CLASH;
  state.clock = RULES.clash;
  state.fx.flip = RULES.flip;
  state.fx.slide = SLIDE;
  note(state, describe(result), result.winner === 'you' ? 'you' : result.winner === 'keeper' ? 'keeper' : 'plain');
}

/** The clash's one line, as the log and the screen reader both say it. */
function describe(result) {
  if (result.winner === 'tie') return `Dead bell at ${result.yourPower}: no damage either way.`;
  const pierce = result.pierced ? ' (pierce +2)' : '';
  const ward = result.warded ? ' (ward −2)' : '';
  if (result.winner === 'you') return `Your ${result.yourPower} beats its ${result.itsPower}: ${result.damage} to the Keeper${pierce}${ward}.`;
  return `Its ${result.itsPower} beats your ${result.yourPower}: ${result.damage} to your root${pierce}${ward}.`;
}

/** The Keeper commits its move for this bell: a card, and whether it banks it. */
export function setIntent(state, card, banked) {
  const owner = state.keeper;
  if (card !== null) {
    const index = owner.hand.findIndex((held) => held.id === card.id);
    if (index >= 0) owner.hand.splice(index, 1);
    owner.spent.push(card);
    if (banked) owner.bank += 1;
    if (card.cord === 'lantern' && !banked) draw(state, 'keeper', RULES.draw);
  }
  state.intent = card;
  state.intentBanked = banked && card !== null;
}

/** Starts the next bell: both sides draw, the Keeper thinks again. */
function nextBell(state) {
  if (state.keeper.root <= 0) {
    endDuel(state, 'you', 'root');
    return;
  }
  if (state.you.root <= 0) {
    endDuel(state, 'keeper', 'root');
    return;
  }
  if (state.bell >= RULES.bellMax) {
    if (state.you.root > state.keeper.root) endDuel(state, 'you', 'bells');
    else endDuel(state, 'keeper', 'bells');
    return;
  }
  state.bell += 1;
  state.intent = null;
  state.intentBanked = false;
  state.yourPlay = null;
  state.yourBanked = false;
  state.bankedThisBell = false;
  state.result = null;
  state.fx.hurt = null;
  draw(state, 'you', 1);
  draw(state, 'keeper', 1);
  state.phase = PHASE.KEEPER;
  state.clock = RULES.beat;
}

/** Ends the duel with a winner and the reason, for the closing screen's one honest line. */
function endDuel(state, winner, reason) {
  state.phase = PHASE.OVER;
  state.clock = 0;
  state.winner = winner;
  state.reason = reason;
  state.hint = winner === 'you' ? 'Press R to duel again.' : 'Press R to take the grove back.';
  note(state, winner === 'you' ? 'The Keeper\'s root gives way.' : 'Your root gives way.', winner === 'you' ? 'you' : 'keeper');
}

/**
 * Steps the duel by one fixed step: the Keeper's beat, the flip of its card, the clash's own beat and
 * the settle between bells. Called with `choose` (the Keeper's mind) so the duel stays testable.
 */
export function advance(state, dt, choose) {
  state.fx.shake = Math.max(0, state.fx.shake - dt);
  state.fx.flip = Math.max(0, state.fx.flip - dt);
  state.fx.slide = Math.max(0, state.fx.slide - dt);
  state.fx.deal = Math.max(0, state.fx.deal - dt);
  if (state.fx.hurt !== null) state.fx.hurt.life = Math.max(0, state.fx.hurt.life - dt / RULES.clash);
  if (state.phase === PHASE.OVER) return state;
  state.clock -= dt;
  if (state.clock > 0) return state;

  if (state.phase === PHASE.KEEPER) {
    const move = choose(state);
    setIntent(state, move.card, move.bank);
    state.phase = PHASE.INTENT;
    state.clock = RULES.flip;
    return state;
  }
  if (state.phase === PHASE.INTENT) {
    state.phase = PHASE.YOURS;
    state.clock = 0;
    state.hint = state.intentBanked
      ? 'It banks: no cord, only its number. Answer it.'
      : 'Its card is up. Click a card, then STRIKE it or BANK it.';
    return state;
  }
  if (state.phase === PHASE.CLASH) {
    state.phase = PHASE.SETTLE;
    state.clock = RULES.settle;
    return state;
  }
  if (state.phase === PHASE.SETTLE) {
    nextBell(state);
    return state;
  }
  return state;
}

/** Runs the clock forward `seconds`, for the staged screenshots only. */
export function advanceBy(state, seconds, choose) {
  let left = seconds;
  while (left > 0 && state.phase !== PHASE.OVER) {
    advance(state, STEP, choose);
    left -= STEP;
  }
  return state;
}
