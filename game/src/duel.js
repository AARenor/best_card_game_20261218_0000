// The duel state machine: rounds, pulls, holds, and the timed reveal/drain beats.
import { CLOCK, RULES, SUITS } from './config.js';
import { makeRandom } from './random.js';
import { contestPull, makeDeck } from './cards.js';

export const PHASE = { choose: 'choose', reveal: 'reveal', float: 'float', drain: 'drain', next: 'next', over: 'over' };
export const SCREEN = { title: 'title', table: 'table', end: 'end' };

const SIDE = () => ({ drops: RULES.drops, deck: [], hand: [], discard: [], laid: [] });

// Creates a fresh duel for a seed, dealing both hands and opening round one.
export function createDuel(seed) {
  const random = makeRandom(seed);
  const duel = {
    seed, random, round: 0, litSuit: SUITS[0].key, screen: SCREEN.table, phase: PHASE.choose,
    timer: 0, you: SIDE(), vane: SIDE(), selected: [], floaters: [], log: [], history: [],
    result: null, held: false, revealed: false, drained: 0, pulse: 0, pending: null, damage: 0,
  };
  duel.you.deck = makeDeck(random);
  duel.vane.deck = makeDeck(random);
  draw(duel.you, RULES.handSize);
  draw(duel.vane, 3);
  beginRound(duel);
  return duel;
}

// Draws n cards into a side, reshuffling its discard when the deck runs out.
function draw(side, n) {
  for (let i = 0; i < n; i += 1) {
    if (!side.deck.length) {
      side.deck = side.discard;
      side.discard = [];
    }
    const card = side.deck.pop();
    if (card) side.hand.push(card);
  }
}

// Opens a round: picks the lit suit, Vesper lays its lead and its hidden card.
function beginRound(duel) {
  duel.round += 1;
  duel.litSuit = SUITS[duel.random.int(SUITS.length)].key;
  duel.phase = PHASE.choose;
  duel.timer = 0;
  duel.selected = [];
  duel.held = false;
  duel.revealed = false;
  duel.drained = 0;
  duel.pending = null;
  duel.damage = 0;
  duel.you.laid = [];
  duel.vane.laid = [];
  if (duel.vane.hand.length < 3) draw(duel.vane, 3 - duel.vane.hand.length);
  duel.vane.laid = [duel.vane.hand.shift(), duel.vane.hand.shift()];
}

// Toggles one card of the player's hand in or out of the pick (at most two).
export function toggleCard(duel, cardId) {
  if (duel.phase !== PHASE.choose) return;
  const at = duel.selected.indexOf(cardId);
  if (at >= 0) duel.selected.splice(at, 1);
  else if (duel.selected.length < RULES.playMax) duel.selected.push(cardId);
  else duel.selected = [duel.selected[1], cardId];
}

// Lays the picked cards and starts the reveal beat.
export function layPull(duel) {
  if (duel.phase !== PHASE.choose || !duel.selected.length) return;
  const cards = duel.selected.map((id) => duel.you.hand.find((c) => c.id === id)).filter(Boolean);
  duel.you.hand = duel.you.hand.filter((c) => !duel.selected.includes(c.id));
  duel.you.laid = cards;
  duel.you.discard.push(...cards);
  duel.selected = [];
  resolve(duel, contestPull(cards, duel.vane.laid, duel.litSuit));
}

// Holds the round: costs a drop, draws two cards, no damage either way.
export function holdRound(duel) {
  if (duel.phase !== PHASE.choose) return;
  duel.you.drops = Math.max(0, duel.you.drops - RULES.holdCost);
  duel.held = true;
  duel.you.laid = [];
  draw(duel.you, RULES.holdDraw);
  // Holding refreshes the hand: keep the five strongest cards, discard the rest.
  duel.you.hand.sort((a, b) => b.value - a.value);
  duel.you.discard.push(...duel.you.hand.splice(RULES.handSize));
  const lit = SUITS.find((s) => s.key === duel.litSuit).name;
  say(duel, `Held the round on ${lit}. One drop spent, two cards drawn.`);
  if (duel.you.drops <= 0) {
    duel.pending = null;
    duel.damage = 0;
    duel.phase = PHASE.over;
    duel.timer = 0;
    finish(duel);
    return;
  }
  duel.phase = PHASE.reveal;
  duel.timer = 0;
}

// Stores the contest and enters the reveal beat.
function resolve(duel, contest) {
  duel.pending = contest;
  const verdict = contest.margin > 0 ? 'You take it' : contest.margin < 0 ? 'Vesper takes it' : 'Dead heat';
  say(duel, `Pull ${contest.youTotal} to ${contest.vaneTotal}. ${verdict}.`);
  duel.phase = PHASE.reveal;
  duel.timer = 0;
}

// Pushes one log line, keeping only the newest few.
function say(duel, line) {
  duel.log.push(line);
  if (duel.log.length > 3) duel.log.shift();
}

// Applies the round outcome after the drain beat: water, history, next round or the end.
function settle(duel) {
  const c = duel.pending;
  let winner = 'push';
  if (c && c.margin > 0) winner = 'you';
  else if (c && c.margin < 0) winner = 'vane';
  duel.history.push({
    round: duel.round,
    youTotal: c ? c.youTotal : 0,
    vaneTotal: c ? c.vaneTotal : 0,
    winner,
    held: duel.held,
  });
  duel.you.discard.push(...duel.vane.laid);
  duel.vane.discard.push(...duel.vane.laid);
  duel.vane.laid = [];
  draw(duel.you, Math.max(0, RULES.handSize - duel.you.hand.length));
  if (duel.you.drops <= 0 || duel.vane.drops <= 0 || duel.round >= RULES.maxRounds) {
    finish(duel);
    duel.phase = PHASE.over;
    duel.timer = 0;
    return;
  }
  beginRound(duel);
}

// Decides the duel and records the result.
function finish(duel) {
  const won = duel.vane.drops <= 0 || duel.you.drops > duel.vane.drops;
  duel.result = {
    won,
    round: duel.round,
    reason: duel.vane.drops <= 0 ? 'Vesper ran dry' : duel.you.drops <= 0 ? 'Your caravan ran dry' : 'The twelfth round closed',
  };
  say(duel, won ? 'The well is yours.' : 'The well runs dry.');
}

// Advances the timed beats by dt seconds. Only one transition per call keeps the clock readable.
export function stepDuel(duel, dt) {
  if (duel.phase === PHASE.choose) return;
  duel.timer += dt;
  duel.pulse += dt;
  for (const f of duel.floaters) f.life -= dt;
  duel.floaters = duel.floaters.filter((f) => f.life > 0);
  if (duel.phase === PHASE.reveal && duel.timer >= CLOCK.reveal) {
    duel.revealed = true;
    duel.timer = 0;
    const c = duel.pending;
    if (c && c.margin !== 0) {
      const big = Math.abs(c.margin) >= RULES.bigMargin;
      duel.damage = big ? RULES.hitBig : RULES.hit;
      duel.floaters.push({ text: `-${duel.damage}`, life: CLOCK.float, max: CLOCK.float, good: c.margin > 0 });
    } else {
      duel.damage = 0;
    }
    duel.phase = PHASE.float;
  } else if (duel.phase === PHASE.float && duel.timer >= CLOCK.float) {
    duel.timer = 0;
    duel.phase = PHASE.drain;
  } else if (duel.phase === PHASE.drain) {
    if (duel.drained < duel.damage) {
      if (duel.timer >= CLOCK.drain) {
        duel.timer -= CLOCK.drain;
        duel.drained += 1;
        const side = duel.pending && duel.pending.margin > 0 ? duel.vane : duel.you;
        side.drops = Math.max(0, side.drops - 1);
      }
    } else {
      duel.timer = 0;
      duel.phase = PHASE.next;
    }
  } else if (duel.phase === PHASE.next && duel.timer >= CLOCK.next) {
    duel.timer = 0;
    settle(duel);
  } else if (duel.phase === PHASE.over && duel.timer >= CLOCK.over) {
    duel.screen = SCREEN.end;
    duel.timer = 0;
  }
}

// Runs the duel forward by a wall time slice in fixed steps.
export function advance(duel, seconds) {
  let left = seconds;
  while (left > 0) {
    const step = Math.min(1 / 60, left);
    stepDuel(duel, step);
    left -= step;
  }
}
