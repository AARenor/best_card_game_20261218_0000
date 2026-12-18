// The staged scenes behind ?shot=start|play|win|end. Each one plays the real rules forward from a
// fresh duel for a fixed number of steps, steered by a simple pilot, so the frame is what a real
// duel of that length looks like and the same seed always gives the same frame.
import { RULES } from './config.js';
import { PHASE, advance, commitFlight, createDuel, hoardSuitOf } from './duel.js';
import { clash, combos, scoreFlight } from './rules.js';
import { flights } from './ai.js';

const STEP = 1 / 60;

/** Every flight the player could make, scored by the same rules the Court uses. */
function playerFlights(state) {
  return flights(state.player.hand, RULES.maxPlay);
}

/**
 * A pilot that plays the player's side, in one of three moods. `sharp` reads the Court's hand and
 * takes the flight that wins by the most (a player who has learned the wheel); `greedy` takes its
 * own heaviest flight and never looks across the table; `novice` flies one card at a time, which is
 * how a first duel is lost.
 */
function pilotFlight(state, mood) {
  const options = playerFlights(state);
  if (options.length === 0) return [];
  let best = options[0];
  let bestScore = -Infinity;
  for (const flight of options) {
    let score;
    if (mood === 'novice') {
      if (flight.length !== 1) continue;
      score = scoreFlight(flight).power;
    } else if (mood === 'sharp') {
      // The sharp pilot reads the Court's hoard exactly as the intent panel prints it.
      const result = clash(flight, state.rival.hand, hoardSuitOf(state));
      score = (result.winner === 'player' ? result.damage * 4 : -result.damage * 3) + result.player.power * 0.4;
      score += combos(flight).length * 2;
      if (result.playerReadsHoard) score += 3;
    } else {
      score = scoreFlight(flight).power + combos(flight).length;
    }
    if (score > bestScore) {
      bestScore = score;
      best = flight;
    }
  }
  return best;
}

/** Chooses the pilot's cards in the hand and commits them. */
function playRound(state, mood) {
  const flight = pilotFlight(state, mood);
  state.selected = flight.map((card) => card.id);
  if (state.selected.length === 0) return;
  commitFlight(state);
}

/** Runs `advance` until the phase changes out of the set `from`, or `limit` seconds pass. */
function runUntil(state, done, limit) {
  let spent = 0;
  while (!done(state) && spent < limit) {
    advance(state, STEP);
    spent += STEP;
  }
  return spent;
}

/** Plays whole rounds with `mood` on the player's side until the duel ends or `rounds` are done. */
function playRounds(state, rounds, mood) {
  let played = 0;
  while (played < rounds && state.phase !== PHASE.OVER) {
    if (state.phase === PHASE.PICK) {
      playRound(state, mood);
      played += 1;
    }
    advance(state, STEP);
  }
  // Let any clash and settle finish so the next round is clean.
  runUntil(state, (s) => s.phase === PHASE.PICK || s.phase === PHASE.OVER, 6);
}

/** Plays a whole duel with `mood` on the player's side, up to the round limit. */
function playDuel(state, mood) {
  let guard = 0;
  while (state.phase !== PHASE.OVER && guard < 20000) {
    if (state.phase === PHASE.PICK) playRound(state, mood);
    advance(state, STEP);
    guard += 1;
  }
  // Run the end screen's entrance animation a little so the flourish is visible.
  for (let i = 0; i < 90; i += 1) advance(state, STEP);
  return state;
}

/**
 * Stages the named scene and returns the duel state to draw. `start` is the title (no duel at all),
 * `play` a mid-duel table with both flights on it, `win` and `end` a finished duel.
 */
export function stageShot(name, seed) {
  if (name === 'start') return { screen: 'title', state: null };
  if (name === 'play') {
    const state = createDuel(seed);
    playRounds(state, 2, 'sharp');
    // Now at the start of round 3: choose a flight, commit it, and let the Court land its own so
    // both sides' cards are on the table when the frame is taken.
    if (state.phase === PHASE.PICK) {
      playRound(state, 'sharp');
      runUntil(state, (s) => s.phase === PHASE.CLASH, 8);
      // Just after the clash lands: the damage number is at its biggest and the margin is printed.
      runUntil(state, (s) => s.phaseClock > 0.36, 2);
    }
    return { screen: 'play', state };
  }
  if (name === 'win') return { screen: 'win', state: playDuel(createDuel(seed), 'sharp') };
  // `end` and anything unknown: a defeat, played out with the novice pilot.
  return { screen: 'end', state: playDuel(createDuel(seed), 'novice') };
}
