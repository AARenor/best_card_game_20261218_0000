// Staged still frames: a real duel state for each named shot, never faked numbers.
import { PHASE, SCREEN, advance, createDuel, holdRound, layPull, toggleCard } from './duel.js';
import { bestPull, weighPull } from './cards.js';

// Lays the strongest pull the hand can make.
function layBest(duel) {
  const cards = bestPull(duel.you.hand, duel.litSuit);
  if (!cards.length) return false;
  duel.selected = [];
  for (const c of cards) toggleCard(duel, c.id);
  layPull(duel);
  return true;
}

// Lays the weakest pair the hand can make, so the pilot really loses ground.
function layWorst(duel) {
  let worst = null;
  let worstTotal = Infinity;
  for (let i = 0; i < duel.you.hand.length; i += 1) {
    for (let j = i + 1; j < duel.you.hand.length; j += 1) {
      const cards = [duel.you.hand[i], duel.you.hand[j]];
      const { total } = weighPull(cards, duel.litSuit);
      if (total < worstTotal) { worstTotal = total; worst = cards; }
    }
  }
  if (!worst) return false;
  duel.selected = [];
  for (const c of worst) toggleCard(duel, c.id);
  layPull(duel);
  return true;
}

// Plays a duel to its end. holdEvery holds that round of every cycle; weak picks the worst pull.
function playOut(duel, { holdEvery = 0, weak = false } = {}) {
  let guard = 0;
  while (duel.screen !== SCREEN.end && guard < 2000) {
    guard += 1;
    if (duel.phase !== PHASE.choose) {
      advance(duel, 0.05);
      continue;
    }
    if (holdEvery && duel.round % holdEvery === 0) holdRound(duel);
    else if (!(weak ? layWorst(duel) : layBest(duel))) holdRound(duel);
    advance(duel, 0.05);
  }
  advance(duel, 2);
  return duel;
}

// Runs the duel forward by whole rounds until the player's turn of the given round.
function playRounds(duel, rounds) {
  let guard = 0;
  while (duel.round < rounds && duel.screen !== SCREEN.end && guard < 600) {
    guard += 1;
    if (duel.phase !== PHASE.choose) {
      advance(duel, 0.05);
      continue;
    }
    layBest(duel);
    advance(duel, 0.05);
  }
  advance(duel, 2);
  return duel;
}

// Builds the staged state for a shot name. Returns {screen, duel, shot}.
export function stageShot(name, seed) {
  if (name === 'start') {
    return { screen: SCREEN.title, duel: createDuel(seed), shot: name };
  }

  if (name === 'play') {
    const duel = createDuel(seed);
    playRounds(duel, 5);
    duel.screen = SCREEN.table;
    duel.selected = [];
    for (const c of bestPull(duel.you.hand, duel.litSuit).slice(0, 2)) toggleCard(duel, c.id);
    return { screen: SCREEN.table, duel, shot: name };
  }

  if (name === 'end') {
    for (let s = seed; s < seed + 40; s += 1) {
      const duel = playOut(createDuel(s));
      if (duel.result && duel.result.won) return { screen: SCREEN.end, duel, shot: name };
    }
    return { screen: SCREEN.end, duel: playOut(createDuel(seed)), shot: name };
  }

  if (name === 'loss') {
    for (let s = seed; s < seed + 600; s += 1) {
      const duel = playOut(createDuel(s), { holdEvery: 3, weak: true });
      if (duel.result && !duel.result.won && duel.result.round >= 5) {
        return { screen: SCREEN.end, duel, shot: name };
      }
    }
    return { screen: SCREEN.end, duel: playOut(createDuel(seed), { holdEvery: 3, weak: true }), shot: name };
  }

  return { screen: SCREEN.title, duel: createDuel(seed), shot: 'start' };
}
