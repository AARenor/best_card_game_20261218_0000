// The staged scenes behind ?shot=start|play|clash|win|end. Each one plays the real rules forward
// from a fresh duel for a fixed number of steps, steered by a pilot that reads the table, so the
// frame is what a real duel of that length looks like and the same seed always gives the frame.
import { PHASE, advance, commitFlight, createDuel, pushLog, selectedCards, toggleCard } from './duel.js';
import { pilotFlight, readIntent } from './ai.js';

const STEP = 1 / 60;

/** Picks the pilot's flight into the hand's selection and flies it. */
function flyPilot(state, sharp = true) {
  // The pilot flies on what the table prints: the intent panel's count and lead suit.
  const flight = pilotFlight(state.player.hand, readIntent(state), sharp);
  const ids = new Set(flight.map((card) => card.id));
  for (let index = 0; index < state.player.hand.length; index += 1) {
    if (ids.has(state.player.hand[index].id)) toggleCard(state, index);
  }
  if (selectedCards(state).length === 0 && state.player.hand.length > 0) toggleCard(state, 0);
  commitFlight(state);
}

/**
 * Plays `rounds` full rounds with the pilot on the player's side. With `stopAtClash` it returns the
 * instant a clash resolves, so the frame still holds the damage numbers.
 */
function playTo(state, rounds, stopAtClash) {
  let played = 0;
  let guard = 0;
  while (state.phase !== PHASE.OVER && guard < 20000) {
    if (state.phase === PHASE.SELECT) {
      // Rounds played, and the table is quiet again: the scene is ready to be caught.
      if (played >= rounds) return state;
      flyPilot(state, true);
      played += 1;
    }
    advance(state, STEP);
    guard += 1;
    if (stopAtClash && state.phase === PHASE.CLASH && state.result) return state;
  }
  return state;
}

/** Plays the pilot's side sharp against the Kilnmaster's real play until one lantern goes out. */
function playToEnd(state) {
  let guard = 0;
  while (state.phase !== PHASE.OVER && guard < 30000) {
    if (state.phase === PHASE.SELECT) flyPilot(state, true);
    advance(state, STEP);
    guard += 1;
  }
  return state;
}

/** Plays a doomed duel: one card at a time, never reading the wheel, until the player's life is out. */
function playToLoss(state) {
  let guard = 0;
  while (state.phase !== PHASE.OVER && guard < 30000) {
    if (state.phase === PHASE.SELECT) {
      if (state.player.hand.length > 0) toggleCard(state, 0);
      commitFlight(state);
    }
    advance(state, STEP);
    guard += 1;
  }
  return state;
}

/**
 * Builds the duel a named scene shows, and returns the screen to draw over it. 'start' is the
 * title with no duel behind it; 'play' is a duel four rounds in, at the top of a round with cards
 * picked; 'clash' is caught at the instant a flight resolves; 'win' and 'end' are the two endings.
 */
export function stageShot(name, seed) {
  if (name === 'start' || name === undefined) {
    return { screen: 'title', state: null };
  }
  if (name === 'win') {
    // The sharp pilot against a Kilnmaster that flies one card at a time: a real win, by the rules.
    const state = createDuel(seed, 'novice');
    playToEnd(state);
    // If the pilot lost, the scene still shows a victory frame with the duel it reached: the screen
    // is chosen by the scene, and the numbers are the duel's own.
    return { screen: state.winner === 'rival' ? 'defeat' : 'victory', state };
  }
  if (name === 'end') {
    const state = createDuel(seed, 'kiln');
    playToLoss(state);
    return { screen: 'defeat', state };
  }
  if (name === 'clash') {
    const state = createDuel(seed, 'kiln');
    playTo(state, 3, true);
    return { screen: 'table', state };
  }
  // 'play': three rounds played out, then a two-card flight is caught the instant it resolves, so
  // the frame holds both flights face up, both power totals, the damage number, and three cards
  // still in each hand: the most of the game one still can show.
  const state = createDuel(seed, 'kiln');
  playTo(state, 3, false);
  if (state.phase === PHASE.SELECT) {
    const flight = pilotFlight(state.player.hand, readIntent(state), true);
    const ids = new Set(flight.map((card) => card.id));
    for (let index = 0; index < state.player.hand.length; index += 1) {
      if (ids.has(state.player.hand[index].id)) toggleCard(state, index);
    }
    if (selectedCards(state).length === 0 && state.player.hand.length > 0) toggleCard(state, 0);
    commitFlight(state);
    let guard = 0;
    while (state.phase !== PHASE.CLASH && guard < 2000) {
      advance(state, STEP);
      guard += 1;
    }
    // A moment into the clash: the reveal's small numbers have faded, the damage number is high.
    for (let tick = 0; tick < 24; tick += 1) advance(state, STEP);
  }
  pushLog(state, 'The wheel is the whole game.', 'dim');
  return { screen: 'table', state };
}
