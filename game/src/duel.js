// The duel itself: a purse of coins each, nine rounds, and a lot laid against a lot. Every rule
// lives here as plain state, so a frame can be staged and replayed from the seed alone.
import { RULES, SUITS, suitOf } from './config.js';
import { buildDeck, lotOf, take } from './cards.js';
import { makeRng, hashSeed } from './random.js';

export const PHASE = { lead: 'lead', pick: 'pick', press: 'press', settle: 'settle', over: 'over' };

function newPile(rng) {
  const deck = buildDeck(rng);
  return { draw: deck, discard: [] };
}

export function createDuel(seed) {
  const rng = makeRng(seed === undefined ? hashSeed('saffron-1') : seed);
  const duel = {
    rng,
    round: 1,
    phase: PHASE.lead,
    timer: 0,
    purse: { you: RULES.purse, ode: RULES.purse },
    brace: { you: 0, ode: 0 },
    hand: [],
    odeHand: [],
    piles: { you: newPile(rng), ode: newPile(rng) },
    lead: null,
    press: null,
    pressShown: false,
    pick: [],
    lot: null,
    odeLot: null,
    result: null,
    log: [],
    floaters: [],
    winner: null,
    lastPlay: null,
  };
  duel.hand = take(duel.piles.you, RULES.handStart, rng);
  duel.odeHand = take(duel.piles.ode, RULES.handStart, rng);
  note(duel, 'The Marigold Stall opens. Eighteen coins each, nine rounds.');
  startRound(duel);
  return duel;
}

function note(duel, text, tone) {
  duel.log.push({ text, tone: tone || 'plain' });
  if (duel.log.length > 5) duel.log.shift();
}

// What ODE will lay: she leads a middling card face up and keeps a partner in the wings when the
// pair is worth pressing. Her lead is never her best card, so the round is a read, not a wall.
function odeChoose(duel) {
  const hand = duel.odeHand.slice().sort((a, b) => a.value - b.value);
  const low = hand[Math.floor(hand.length / 3)] || hand[0];
  const lead = low;
  let press = null;
  let best = { total: 0 };
  for (const card of hand) {
    if (card.id === lead.id) continue;
    const lot = lotOf([lead, card]);
    if (lot.total > best.total) {
      best = lot;
      press = card;
    }
  }
  // She presses when the pair is strong, and a little more often when she is behind on coins.
  const behind = duel.purse.ode <= duel.purse.you;
  const worth = press !== null && best.total >= (behind ? 11 : 13);
  return { lead, press: worth ? press : null };
}

function layCards(duel, cards) {
  for (const card of cards) {
    const at = duel.hand.findIndex((c) => c.id === card.id);
    if (at >= 0) duel.hand.splice(at, 1);
    duel.piles.you.discard.push(card);
  }
}

function layOde(duel, cards) {
  for (const card of cards) {
    if (card === null) continue;
    const at = duel.odeHand.findIndex((c) => c.id === card.id);
    if (at >= 0) duel.odeHand.splice(at, 1);
    duel.piles.ode.discard.push(card);
  }
}

export function startRound(duel) {
  duel.pick = [];
  duel.lot = null;
  duel.odeLot = null;
  duel.result = null;
  duel.pressShown = false;
  duel.held = false;
  const choice = odeChoose(duel);
  duel.lead = choice.lead;
  duel.press = choice.press;
  duel.phase = PHASE.lead;
  duel.timer = 0;
}

// The player commits one or two cards; the rival's hidden card turns over, then the lots are weighed.
export function commit(duel, ids) {
  if (duel.phase !== PHASE.pick || ids.length === 0) return false;
  const cards = ids.map((id) => duel.hand.find((c) => c.id === id)).filter((c) => c !== undefined);
  if (cards.length === 0 || cards.length > RULES.pickMax) return false;
  layCards(duel, cards);
  duel.lot = lotOf(cards);
  duel.lastPlay = cards;
  duel.phase = PHASE.press;
  duel.timer = 0;
  return true;
}

export function hold(duel) {
  if (duel.phase !== PHASE.pick) return false;
  duel.pick = [];
  duel.lot = { total: 0, bonus: 0, label: 'you hold', suit: null, tone: 'empty' };
  duel.held = true;
  duel.phase = PHASE.press;
  duel.timer = 0;
  return true;
}

// The weighing: the higher lot takes the round, the gap is the hit, and the winning trade's power fires.
function settle(duel) {
  const you = duel.lot.total;
  const odeCards = [duel.lead, duel.pressShown ? duel.press : null].filter((c) => c !== null);
  const odeLot = lotOf(odeCards);
  duel.odeLot = odeLot;

  if (duel.held) {
    let hit = RULES.holdDamage - duel.brace.you;
    duel.brace.you = 0;
    hit = Math.max(0, hit);
    duel.purse.you -= hit;
    const drawn = take(duel.piles.you, 2, duel.rng);
    duel.hand.push(...drawn);
    duel.result = { kind: 'hold', hit, text: `You hold the stall and take ${hit}. Two cards drawn.`, tone: 'ode' };
    note(duel, `Held: ${hit} coins to ODE, two cards in.`, 'ode');
    float(duel, 700, 300, `-${hit}`, 'ode');
    return;
  }

  if (you === odeLot.total) {
    duel.result = { kind: 'tie', hit: 0, text: `Level at ${you}. Neither stall pays.`, tone: 'plain' };
    note(duel, `Level at ${you}: no coins change hands.`, 'plain');
    return;
  }

  const youWin = you > odeLot.total;
  const gap = Math.min(RULES.maxHit, Math.abs(you - odeLot.total));
  const suit = suitOf(youWin ? duel.lot.suit : odeLot.suit);
  let hit = gap;
  if (suit !== null && suit.key === 'spice') hit += RULES.spiceBonus;
  const target = youWin ? 'ode' : 'you';
  const guard = duel.brace[target];
  duel.brace[target] = 0;
  hit = Math.max(0, hit - guard);
  duel.purse[target] -= hit;

  const powers = [];
  if (suit !== null && youWin) {
    if (suit.key === 'silk') {
      duel.purse.you = Math.min(RULES.purse, duel.purse.you + RULES.silkHeal);
      powers.push(`SILK heals ${RULES.silkHeal}`);
    } else if (suit.key === 'glass') {
      const drawn = take(duel.piles.you, RULES.glassDraw, duel.rng);
      duel.hand.push(...drawn);
      powers.push(`GLASS draws ${RULES.glassDraw}`);
    } else if (suit.key === 'iron') {
      duel.brace.you += RULES.brace;
      powers.push(`IRON braces ${RULES.brace}`);
    }
  }
  if (suit !== null && !youWin) {
    if (suit.key === 'silk') duel.purse.ode = Math.min(RULES.purse, duel.purse.ode + RULES.silkHeal);
    else if (suit.key === 'glass') duel.odeHand.push(...take(duel.piles.ode, RULES.glassDraw, duel.rng));
    else if (suit.key === 'iron') duel.brace.ode += RULES.brace;
  }

  duel.result = {
    kind: youWin ? 'you' : 'ode',
    hit,
    text: youWin
      ? `Your ${you} beats ${odeLot.total}: ODE pays ${hit}.`
      : `ODE's ${odeLot.total} beats your ${you}: you pay ${hit}.`,
    tone: youWin ? 'you' : 'ode',
    powers,
  };
  note(duel, `${youWin ? 'You' : 'ODE'} take the round ${Math.max(you, odeLot.total)}-${Math.min(you, odeLot.total)}${hit > 0 ? `, ${hit} coins` : ''}.`, youWin ? 'you' : 'ode');
  float(duel, youWin ? 1010 : 270, 300, youWin ? `+${hit}` : `-${hit}`, youWin ? 'you' : 'ode');
}

function float(duel, x, y, text, tone) {
  duel.floaters.push({ x, y, text, tone, life: 1 });
}

// A round's worth of beats: the lead arrives, you pick, the press turns, the lots are weighed, the
// table is swept. Each beat is long enough to watch, so the rival's turn never resolves in one frame.
export function advance(duel, dt) {
  if (duel.phase === PHASE.over) return;
  duel.timer += dt;
  for (const f of duel.floaters) f.life -= dt / 1400;
  duel.floaters = duel.floaters.filter((f) => f.life > 0);

  if (duel.phase === PHASE.lead && duel.timer >= 520) {
    duel.phase = PHASE.pick;
    duel.timer = 0;
  } else if (duel.phase === PHASE.press && duel.timer >= RULES.revealMs) {
    duel.pressShown = true;
    settle(duel);
    duel.phase = PHASE.settle;
    duel.timer = 0;
  } else if (duel.phase === PHASE.settle && duel.timer >= RULES.settleMs) {
    finishRound(duel);
  }
}

function finishRound(duel) {
  if (duel.purse.you <= 0 || duel.purse.ode <= 0) {
    duel.phase = PHASE.over;
    duel.winner = duel.purse.ode <= 0 ? 'you' : 'ode';
    note(duel, duel.winner === 'you' ? 'The Saffron Stall folds: the market is yours.' : 'The Marigold Stall is emptied.', duel.winner);
    return;
  }
  if (duel.round >= RULES.rounds) {
    duel.phase = PHASE.over;
    duel.winner = duel.purse.you > duel.purse.ode ? 'you' : 'ode';
    note(duel, `Nine rounds gone. ${duel.purse.you} to ${duel.purse.ode}.`, duel.winner);
    return;
  }
  duel.round += 1;
  duel.held = false;
  // Each stall draws back up to a full hand: laying two cards is not punished, laying the wrong two is.
  const drawn = take(duel.piles.you, Math.max(0, RULES.handSize - duel.hand.length), duel.rng);
  const odeDrawn = take(duel.piles.ode, Math.max(0, RULES.handSize - duel.odeHand.length), duel.rng);
  duel.hand.push(...drawn);
  duel.odeHand.push(...odeDrawn);
  while (duel.hand.length > RULES.handMax) duel.piles.you.discard.push(duel.hand.shift());
  while (duel.odeHand.length > RULES.handMax) duel.piles.ode.discard.push(duel.odeHand.shift());
  startRound(duel);
}

// The best lot the player can lay this round, used by the hint line and the rival's read of you.
export function bestLot(duel) {
  const hand = duel.hand;
  let best = { total: 0, cards: [], label: 'nothing' };
  for (const card of hand) {
    const lot = lotOf([card]);
    if (lot.total > best.total) best = { total: lot.total, cards: [card], label: lot.label };
  }
  for (let i = 0; i < hand.length; i += 1) {
    for (let j = i + 1; j < hand.length; j += 1) {
      const lot = lotOf([hand[i], hand[j]]);
      if (lot.total > best.total) best = { total: lot.total, cards: [hand[i], hand[j]], label: lot.label };
    }
  }
  return best;
}

// The highest total the rival's lot could still reach if it presses: the lead plus the best card a
// stall could hold. It never reads the hidden card, so the picture states a real ceiling, not a peek.
export function odeCeiling(duel) {
  if (duel.lead === null) return 0;
  const shown = lotOf([duel.lead]).total;
  if (duel.pressShown) return shown;
  const top = 9 + 3;
  return Math.max(shown, duel.lead.value + top);
}

export function suitTable() {
  return SUITS;
}
