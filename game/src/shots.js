// The four scenes the page can be asked for with ?shot=start|play|end|loss&seed=N. Each one plays the real
// rules forward from a fresh duel with a simple pilot at the cards, then parks the duel on the frame the
// screenshot should catch, so the picture is a real render of the game and the same seed gives the same
// picture every time.
import { RULES, SUIT_BY_KEY, SUITS } from './config.js';
import { contestPull, weighPull } from './cards.js';
import { PHASE, SCREEN, advance, createDuel, holdRound, layPull, toggleCard } from './duel.js';

/** The card the pilot would add to its pull to gain the most against Vane's committed cards. */
function bestCard(duel, picked) {
  let best = null;
  let bestTotal = -Infinity;
  for (const card of duel.you.hand) {
    if (picked.some((c) => c.id === card.id)) continue;
    const cards = [...picked, card];
    const outcome = contestPull(cards, duel.vane.laid, duel.litSuit);
    if (outcome.youTotal > bestTotal) {
      bestTotal = outcome.youTotal;
      best = card;
    }
  }
  return best;
}

/** Play one round: pick up to two cards by their gain, then lay them. */
function playRound(duel) {
  let guard = 0;
  while (duel.phase !== PHASE.choose && duel.phase !== PHASE.over && guard < 20000) {
    advance(duel, 1 / 60);
    guard += 1;
  }
  if (duel.phase === PHASE.over) return;
  const picked = [];
  for (let i = 0; i < RULES.playMax; i += 1) {
    const card = bestCard(duel, picked);
    if (card === null) break;
    const before = contestPull(picked, duel.vane.laid, duel.litSuit).youTotal;
    const after = contestPull([...picked, card], duel.vane.laid, duel.litSuit).youTotal;
    if (i > 0 && after - before < 3) break;
    picked.push(card);
    toggleCard(duel, card.id);
  }
  if (picked.length === 0) toggleCard(duel, duel.you.hand[0].id);
  layPull(duel);
  guard = 0;
  while (duel.phase !== PHASE.choose && duel.phase !== PHASE.over && guard < 20000) {
    advance(duel, 1 / 60);
    guard += 1;
  }
}

/**
 * The loss screen's own duel: the same pilot that wins the cover, but it gives every third round away by
 * holding — a real defeat over many rounds, with a round strip worth reading. Seeds are walked until the
 * pilot actually loses, so the screen is a defeat and never a lucky win.
 */
function stageLoss(seed) {
  for (let offset = 0; offset < 40; offset += 1) {
    const duel = createDuel(seed + offset);
    playRounds(duel, playWeakRound, RULES.maxRounds);
    if (duel.phase !== PHASE.over) advance(duel, 6);
    if (duel.screen === SCREEN.lose && duel.history.length >= 5) return { screen: SCREEN.lose, duel, shot: 'loss' };
  }
  const duel = createDuel(seed);
  playRounds(duel, playWeakRound, RULES.maxRounds);
  if (duel.phase !== PHASE.over) advance(duel, 6);
  return { screen: SCREEN.lose, duel, shot: 'loss' };
}

/** The round the loss pilot plays: hold every third round, and lay its best pull the rest. */
function playWeakRound(duel) {
  let guard = 0;
  while (duel.phase !== PHASE.choose && duel.phase !== PHASE.over && guard < 20000) {
    advance(duel, 1 / 60);
    guard += 1;
  }
  if (duel.phase === PHASE.over) return;
  if (duel.round % 3 === 1) {
    holdRound(duel);
  } else {
    const picked = [];
    for (let i = 0; i < RULES.playMax; i += 1) {
      const card = bestCard(duel, picked);
      if (card === null) break;
      picked.push(card);
      toggleCard(duel, card.id);
    }
    if (picked.length === 0) toggleCard(duel, duel.you.hand[0].id);
    layPull(duel);
  }
  guard = 0;
  while (duel.phase !== PHASE.choose && duel.phase !== PHASE.over && guard < 20000) {
    advance(duel, 1 / 60);
    guard += 1;
  }
}

/** Run whole rounds with `play` deciding the pull, up to `rounds` of them. */
function playRounds(duel, play, rounds) {
  let guard = 0;
  while (duel.phase !== PHASE.over && duel.round <= rounds && guard < 60) {
    play(duel);
    guard += 1;
  }
}

/** A staged frame: which screen to draw, and the duel whose numbers it shows. */
export function stageShot(name, seed) {
  const duel = createDuel(seed);
  if (name === 'play') {
    playRounds(duel, playRound, 4);
    if (duel.phase === PHASE.over) return { screen: SCREEN.table, duel, shot: name };
    // Leave the round at the player's choice with two cards already picked, so the frame shows a
    // decision in progress: a chosen pull, the margin it would win by, and the intent to beat.
    const picked = [];
    for (let i = 0; i < RULES.playMax; i += 1) {
      const card = bestCard(duel, picked);
      if (card === null) break;
      picked.push(card);
      toggleCard(duel, card.id);
    }
    return { screen: SCREEN.table, duel, shot: name };
  }
  if (name === 'end') {
    playRounds(duel, playRound, RULES.maxRounds);
    if (duel.phase !== PHASE.over) advance(duel, 6);
    return { screen: duel.screen === SCREEN.lose ? SCREEN.lose : SCREEN.win, duel, shot: name };
  }
  if (name === 'loss') return stageLoss(seed);
  return { screen: SCREEN.title, duel, shot: 'start' };
}

/** A frame caught mid-rival-turn, for the second screenshot: Vane's hidden card just turned over. */
export function stageReveal(seed) {
  const duel = createDuel(seed);
  playRounds(duel, playRound, 3);
  if (duel.phase === PHASE.over) return { screen: SCREEN.table, duel, shot: 'reveal' };
  const card = duel.you.hand.slice().sort((a, b) => b.value - a.value)[0];
  toggleCard(duel, card.id);
  layPull(duel);
  advance(duel, 0.9);
  return { screen: SCREEN.table, duel, shot: 'reveal' };
}

/** The suit a staged table is lit by, so a shot's legend highlight is the one its cards were weighed in. */
export function litSuitOf(duel) {
  return SUIT_BY_KEY[duel.litSuit] ?? SUITS[0];
}
