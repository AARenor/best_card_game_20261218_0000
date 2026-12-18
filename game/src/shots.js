// The four frames the kit's shots.json asks for (?shot=start|play|end|loss&seed=N), staged from the
// same rules the game runs: no frame is painted by hand, each is a real duel at a chosen moment.
import { PHASE, advance, bestLot, commit, createDuel, hold } from './duel.js';

const STEP = 16;

// Plays a duel forward to the start of a given round, taking the best lot each round.
function playTo(duel, round) {
  let guard = 0;
  while (duel.phase !== PHASE.over && duel.round < round && guard < 20000) {
    guard += 1;
    if (duel.phase === PHASE.pick) {
      const ids = bestLot(duel).cards.slice(0, 1).map((c) => c.id);
      if (!commit(duel, ids)) hold(duel);
    } else {
      advance(duel, STEP);
    }
  }
}

// The same, but to an ending: a generous player wins, a reckless one loses. Both are honest duels.
function playOut(duel, greedy) {
  let guard = 0;
  while (duel.phase !== PHASE.over && guard < 40000) {
    guard += 1;
    if (duel.phase === PHASE.pick) {
      const best = bestLot(duel);
      const ids = best.cards.slice(0, greedy ? 2 : 1).map((c) => c.id);
      if (!commit(duel, ids)) hold(duel);
    } else {
      advance(duel, STEP);
    }
  }
}

// Frames that need a longer run: play out from the seed until the wanted ending arrives, and prefer
// a duel that went deep, since a win on round three of nine reads as a short game.
function ending(seed, wantWin) {
  let best = null;
  for (let attempt = 0; attempt < 240; attempt += 1) {
    const duel = createDuel(seed + attempt * 977);
    playOut(duel, wantWin);
    if (duel.phase !== PHASE.over || duel.winner !== (wantWin ? 'you' : 'ode')) continue;
    if (best === null || duel.round > best.round) best = duel;
    if (duel.round >= 7) return duel;
  }
  if (best !== null) return best;
  const fallback = createDuel(seed);
  playOut(fallback, wantWin);
  return fallback;
}

// The live table frame: the moment the player is choosing, with two cards taken from a full hand,
// her lead face up and her press still sealed, and the round's numbers on the ribbon.
export function stageShot(kind, seed) {
  if (kind === 'start') return { screen: 'title', duel: createDuel(seed), t: 0 };
  if (kind === 'play') {
    for (let attempt = 0; attempt < 160; attempt += 1) {
      const duel = createDuel(seed + attempt * 613);
      playTo(duel, 4);
      let guard = 0;
      while (duel.phase !== PHASE.pick && duel.phase !== PHASE.over && guard < 4000) {
        guard += 1;
        advance(duel, STEP);
      }
      if (duel.phase !== PHASE.pick || duel.purse.you < 6 || duel.purse.ode < 6) continue;
      if (duel.hand.length < 5 || duel.press === null) continue;
      // Two cards taken, so the picture shows the decision being made, not only a state.
      const lot = bestLot(duel);
      duel.pick = lot.cards.map((c) => c.id);
      duel.floaters = [];
      return { screen: 'table', duel, t: 0 };
    }
    return { screen: 'table', duel: createDuel(seed), t: 0 };
  }
  const won = kind === 'end';
  return { screen: won ? 'win' : 'loss', duel: ending(seed, won), t: 0 };
}
