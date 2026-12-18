// The duel itself: whose move it is, what the two cases hold, what a pull deals and when the
// lanterns go out. The table draws this state and never changes it; the input and the Assessor call
// the verbs here (stage, pull, pass) and `advance` walks the beats between them.
//
// A round runs the Assessor first, then you. The Assessor stages its cards one beat at a time, so
// you watch it commit and then answer: you stage your own cards and pull if your case leads. A pull
// needs a case on both sides, deals the lead capped at six and cut by the other side's ward, and
// clears both cases, so building a huge case is a gamble the other side can pull out from under you.

import { RULES, STEP } from './config.js';
import { drawCard, fillHand } from './deck.js';
import { decide, readIntent } from './ai.js';
import { makeRandom, shuffle } from './random.js';
import { describeCase, pullDamage, scoreCase } from './rules.js';

export const PHASE = {
  TITLE: 'title',
  YOURS: 'yours',
  RIVAL: 'rival',
  PULL: 'pull',
  OVER: 'over',
};

/** A fresh duel for `seed`, dealt and waiting on the Assessor's opening move. */
export function createDuel(seed) {
  return {
    seed,
    next: makeRandom(seed ^ 0x5f3759df),
    phase: PHASE.YOURS,
    round: 1,
    turns: 0,
    you: { life: RULES.life, hand: [], case: [], deck: [], discard: [] },
    rival: { life: RULES.life, hand: [], case: [], deck: [], discard: [] },
    moves: RULES.moves,
    log: [],
    result: null,
    beat: null,
    clock: 0,
    shake: 0,
    floats: [],
    pulled: 0,
    staged: 0,
    winner: null,
    lastPull: null,
    finalCase: null,
    decisiveCase: null,
    pick: null,
  };
}

/** Deals a fresh duel: both hands filled, both cases empty, the log opened, the Assessor to move. */
export function dealDuel(state, deck) {
  state.you.deck = deck.slice();
  state.rival.deck = shuffle(deck.slice(), state.next);
  for (const who of ['you', 'rival']) {
    state[who].hand = [];
    state[who].case = [];
    state[who].discard = [];
    fillHand(state, who, RULES.handStart);
  }
  state.round = 1;
  state.turns = 0;
  pushLog(state, `Duel opened. Both ledgers stand at ${RULES.life}.`);
  pushLog(state, 'The Assessor opens: watch what it stages, then answer.');
  beginRival(state);
  return state;
}

/** Adds a line to the log, keeping the last four. */
export function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 4) state.log.shift();
}

/** True when the player may still stage a card this turn. */
export function canStage(state) {
  return state.phase === PHASE.YOURS && state.moves > 0 && state.you.case.length < RULES.caseMax;
}

/** True when the player may pull: on their move, with a case of their own and one to answer. */
export function canPull(state) {
  return state.phase === PHASE.YOURS && state.you.case.length > 0 && state.rival.case.length > 0;
}

/** Stages hand card `index` into the player's case, paying one move. */
export function stageCard(state, index) {
  if (!canStage(state)) return false;
  const card = state.you.hand[index];
  if (card === undefined) return false;
  state.you.hand.splice(index, 1);
  state.you.case.push(card);
  state.moves -= 1;
  state.staged += 1;
  if (card.ink === 'ultramarine') {
    drawCard(state, 'you');
    pushLog(state, `Gloss: the ${card.value} of Ultramarine draws you a card.`);
  } else {
    pushLog(state, `You stage the ${card.value} of ${card.ink}.`);
  }
  return true;
}

/**
 * Reads the proof: the lead between the cases is dealt as damage, cut by the other side's ward, and
 * both cases go to the discard. The pull ends the exchange, so a big case is a gamble: whoever
 * pulls first spends it, and the lead is capped, so hoarding pays only so far.
 */
function resolvePull(state, by) {
  const myCards = by === 'you' ? state.you.case : state.rival.case;
  const theirCards = by === 'you' ? state.rival.case : state.you.case;
  const mine = scoreCase(myCards);
  const theirs = scoreCase(theirCards);
  const lead = mine.total - theirs.total;
  const damage = pullDamage(lead, theirs.ward);
  const against = pullDamage(-lead, mine.ward);
  const beat = { kind: 'pull', by, lead, damage, against, mine, theirs, myCards: myCards.slice(), theirCards: theirCards.slice(), clock: 0 };
  const puller = by === 'you' ? 'you' : 'rival';
  const target = by === 'you' ? 'rival' : 'you';
  state.you.discard.push(...state.you.case);
  state.rival.discard.push(...state.rival.case);
  state.you.case = [];
  state.rival.case = [];
  state.beat = beat;
  state.phase = PHASE.PULL;
  state.lastPull = by;

  if (damage > 0) {
    state[target].life = Math.max(0, state[target].life - damage);
    state.pulled += 1;
    state.shake = 1;
    state.finalCase = { by, cards: myCards.slice(), damage };
    if (state[target].life <= 0) state.decisiveCase = myCards.slice();
    state.floats.push({ who: target, text: `-${damage}`, clock: 0, kind: 'hurt' });
    pushLog(state, `${puller === 'you' ? 'You pull' : 'The Assessor pulls'}: ${describeCase(mine)} against ${describeCase(theirs)}, lead ${lead >= 0 ? '+' : ''}${lead}, ${damage} damage to ${target === 'you' ? 'you' : 'the Assessor'}.`);
  } else if (against > 0) {
    state[puller].life = Math.max(0, state[puller].life - against);
    state.shake = 1;
    state.floats.push({ who: puller, text: `-${against}`, clock: 0, kind: 'hurt' });
    pushLog(state, `${puller === 'you' ? 'You pull' : 'The Assessor pulls'} behind: the ward answers for ${against}.`);
  } else {
    state.floats.push({ who: target, text: 'HELD', clock: 0, kind: 'held' });
    pushLog(state, `${puller === 'you' ? 'You pull' : 'The Assessor pulls'} level: no damage, both cases clear.`);
  }
  return beat;
}

/** Takes the proof on the player's move. */
export function pullProof(state) {
  if (!canPull(state)) return false;
  resolvePull(state, 'you');
  return true;
}

/** Ends the player's move without a pull, handing the table back to the Assessor. */
export function passTurn(state) {
  if (state.phase !== PHASE.YOURS) return false;
  pushLog(state, 'You hold your proof back.');
  state.beat = null;
  beginRival(state);
  return true;
}

/** Hands the turn to the Assessor, which now acts one beat at a time. */
export function beginRival(state) {
  if (checkOver(state)) return;
  state.phase = PHASE.RIVAL;
  state.moves = RULES.moves;
  state.beat = { kind: 'rival', step: 0, clock: 0, actions: RULES.moves, card: null };
}

/** One Assessor action: pull when the lead is there, else stage its chosen card. */
function rivalAct(state) {
  const action = decide(state);
  if (action.kind === 'pull') {
    resolvePull(state, 'rival');
    return;
  }
  const card = action.card;
  const at = state.rival.hand.indexOf(card);
  if (at >= 0) state.rival.hand.splice(at, 1);
  state.rival.case.push(card);
  if (card.ink === 'ultramarine') {
    drawCard(state, 'rival');
    pushLog(state, `The Assessor stages a ${card.value} of Ultramarine and draws.`);
  } else {
    pushLog(state, `The Assessor stages the ${card.value} of ${card.ink}.`);
  }
}

/** True when a lantern is out; sets the winner and the over phase. */
export function checkOver(state) {
  if (state.phase === PHASE.OVER) return true;
  if (state.you.life <= 0 || state.rival.life <= 0) {
    state.winner = state.rival.life <= 0 ? 'you' : 'rival';
    state.phase = PHASE.OVER;
    state.result = { winner: state.winner, rounds: state.round, pulled: state.pulled, staged: state.staged };
    state.beat = null;
    pushLog(state, state.winner === 'you' ? 'The Assessor\u2019s lantern goes out.' : 'Your lantern goes out.');
    return true;
  }
  if (state.round > RULES.roundLimit) {
    state.winner = state.you.life >= state.rival.life ? 'you' : 'rival';
    state.phase = PHASE.OVER;
    state.result = { winner: state.winner, rounds: state.round - 1, pulled: state.pulled, staged: state.staged };
    pushLog(state, 'The ledger closes on the round limit.');
    return true;
  }
  return false;
}

/** Walks the duel forward by `dt` seconds of fixed steps. Never reads the wall clock. */
export function advance(state, dt) {
  const steps = Math.max(1, Math.round(dt / STEP));
  for (let i = 0; i < steps; i += 1) tick(state, STEP);
}

/** One fixed step. */
function tick(state, dt) {
  state.clock += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.2);
  for (const float of state.floats) float.clock += dt;
  state.floats = state.floats.filter((float) => float.clock < 1.8);

  if (state.phase === PHASE.PULL && state.beat !== null) {
    state.beat.clock += dt;
    if (state.beat.clock >= RULES.pullHold) {
      const by = state.beat.by;
      state.beat = null;
      if (checkOver(state)) return;
      if (by === 'you') beginRival(state);
      else beginYourTurn(state);
    }
    return;
  }

  if (state.phase === PHASE.RIVAL && state.beat !== null) {
    const beat = state.beat;
    beat.clock += dt;
    if (beat.step === 0) {
      if (beat.clock >= RULES.rivalBeat) {
        rivalAct(state);
        beat.step = 1;
        beat.clock = 0;
      }
      return;
    }
    if (state.phase === PHASE.RIVAL && beat.clock >= RULES.rivalSettle) {
      beat.step = 0;
      beat.clock = 0;
      beat.actions -= 1;
      if (beat.actions <= 0) {
        pushLog(state, 'The Assessor ends its move.');
        beginYourTurn(state);
      }
    }
  }
}

/** Starts the player's move: a fresh round of moves, a full hand drawn, the round counted. */
export function beginYourTurn(state) {
  if (checkOver(state)) return;
  if (state.turns > 0) state.round += 1;
  state.turns += 1;
  state.phase = PHASE.YOURS;
  state.moves = RULES.moves;
  state.beat = null;
  state.pick = null;
  fillHand(state, 'you', RULES.handMax);
  fillHand(state, 'rival', RULES.handMax);
  pushLog(state, `Round ${state.round}. Your move.`);
}

/** The case that decided the duel: the pull that put the last lantern out, else the last pull. */
export function closingCase(state) {
  if (state.decisiveCase !== null && state.decisiveCase.length > 0) return state.decisiveCase;
  if (state.finalCase !== null && state.finalCase.cards.length > 0) return state.finalCase.cards;
  return state.you.hand.slice(0, 3);
}
