// The screenshot scenes behind ?shot=start|play|end|loss. Each one plays the real rules forward from a
// fresh duel for a fixed number of steps, steered by a simple assay pilot that lays the set banking
// the most marks, so the frame is what a real weighing looks like and the same seed always gives it.
import { RULES, STEP } from './config.js';
import { settleRound, subsets } from './cards.js';
import { PHASE, commitWeigh, createDuel, stepDuel } from './duel.js';

/** The set the pilot lays: the one that banks the most against Vane's committed pan. */
function bestSet(duel) {
  let best = [];
  let bestScore = -Infinity;
  for (const set of subsets(duel.hand, RULES.playMax)) {
    const result = settleRound(set, duel.vaneLaid, duel.doubleRound, RULES.bankCap);
    const score = result.winner === 'you' ? result.marks : result.winner === 'level' ? 0 : -result.marks;
    if (score > bestScore) {
      bestScore = score;
      best = set;
    }
  }
  return best;
}

/** The pilot's weaker cousin: it lays its lightest ingot and loses most weighings. */
function weakSet(duel) {
  const sorted = duel.hand.slice().sort((a, b) => a.value - b.value);
  return sorted.slice(0, 1);
}

/**
 * The cover's pilot: it gives the first weighing away, then answers with its best pan. The frame then
 * shows a real contest, both sides' marks on the beam, rather than a whitewash.
 */
function contestSet(duel) {
  return duel.round === 1 ? weakSet(duel) : bestSet(duel);
}

/** Step the duel until its phase is no longer `phase`, or the step budget runs out. */
function runUntil(duel, phase, budget) {
  let guard = 0;
  while (duel.phase === phase && guard < budget) {
    stepDuel(duel, STEP);
    guard += 1;
  }
  return guard;
}

/** Play whole rounds with `choose` deciding the pan, up to `rounds` rounds or the end of the duel. */
function playRounds(duel, choose, rounds) {
  let guard = 0;
  while (duel.phase !== PHASE.over && duel.round <= rounds && guard < 200000) {
    if (duel.phase === PHASE.deal) runUntil(duel, PHASE.deal, 400);
    else if (duel.phase === PHASE.intent) runUntil(duel, PHASE.intent, 2000);
    else if (duel.phase === PHASE.choose) {
      duel.laid = choose(duel);
      commitWeigh(duel);
    } else runUntil(duel, duel.phase, 400);
    guard += 1;
  }
  return guard;
}

/** Step `seconds` of the fixed clock, whatever phase the duel is in. */
function advance(duel, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) stepDuel(duel, STEP);
}

/**
 * Set the duel to the named scene and return the screen to draw over it. `start` is the title, `play`
 * a weighing three rounds in, caught at the moment the beam has settled, `end` a finished assay the
 * pilot won, `loss` one it lost.
 */
export function stageShot(name, seed) {
  const duel = createDuel(seed);
  if (name === 'play') {
    playRounds(duel, contestSet, 3);
    if (duel.phase === PHASE.over) return { screen: 'table', duel };
    runUntil(duel, PHASE.intent, 2000);
    if (duel.phase === PHASE.choose) {
      duel.laid = bestSet(duel);
      commitWeigh(duel);
    }
    // Past the beam's shove and into its settle, so the frame shows the weighing's own numbers.
    advance(duel, 1.05);
    return { screen: 'table', duel };
  }
  if (name === 'end') {
    // The cover's own contest played out, so the closing book shows two real totals, not a whitewash.
    playRounds(duel, contestSet, RULES.roundsMax);
    runUntil(duel, PHASE.over, 4000);
    return { screen: 'end', duel };
  }
  if (name === 'loss') {
    // The Assayer wins the first weighing and then runs out of weight: a real 6-to-16 defeat, so the
    // closing book has a mark on both sides of the beam.
    const weakContest = (state) => (state.round === 1 ? bestSet(state) : weakSet(state));
    playRounds(duel, weakContest, RULES.roundsMax);
    runUntil(duel, PHASE.over, 4000);
    return { screen: 'end', duel };
  }
  return { screen: 'title', duel };
}

/** The seed named in the page's query, or 1: every scene is reproducible from it. */
export function readSeed(search) {
  const found = /[?&]seed=(\d+)/.exec(search);
  const value = found === null ? 1 : Number(found[1]);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 1;
}

/** The shot named in the page's query, or '' when the page is being played for real. */
export function readShot(search) {
  const found = /[?&]shot=([a-z]+)/.exec(search);
  return found === null ? '' : found[1];
}
