// The duel itself: two caravans, ten drops of water each, twelve rounds at a dry well. Vane commits two
// cards a round, one face up and one hidden, and the player answers with up to two of their own or holds
// to redraw. Every rival beat runs on a clock so its turn is watched, not resolved in a single frame.
import { CLOCK, RULES, SUITS } from './config.js';
import { contestPull, makeDeck, weighPull } from './cards.js';
import { makeRandom } from './random.js';

export const PHASE = {
  choose: 'choose',
  reveal: 'reveal',
  flip: 'flip',
  float: 'float',
  drain: 'drain',
  next: 'next',
  over: 'over',
};

export const SCREEN = { title: 'title', table: 'table', win: 'win', lose: 'lose' };

let uid = 0;
const stamp = (card) => ({ ...card, id: (uid += 1) });

/** Deal `count` cards off a side's deck, reshuffling its discard in when the deck runs dry. */
function draw(state, count, random) {
  const drawn = [];
  for (let i = 0; i < count; i += 1) {
    if (state.deck.length === 0) {
      if (state.discard.length === 0) break;
      state.deck = random.shuffle(state.discard);
      state.discard = [];
    }
    drawn.push(stamp(state.deck.pop()));
  }
  state.hand.push(...drawn);
  return drawn;
}

/** The suit the well lights this round: every card of it pays two more. */
function lightSuit(random, last) {
  let pick = random.pick(SUITS).key;
  if (pick === last) pick = random.pick(SUITS).key;
  return pick;
}

/**
 * Vesper's commitment: it shows its strongest card and keeps its next in the wings, so the player knows
 * the floor exactly and the ceiling by inference. It counts plain weight plus the lit trade and a pair of
 * one suit, and it never uses the ladder, SALT or MOTH — those three are the player's alone, which is what
 * makes a held round and a cross-suit ladder the way past a heavier-looking pull.
 */
function vaneCommit(duel) {
  const order = duel.vane.hand.slice().sort((a, b) => b.value - a.value || a.suit.localeCompare(b.suit));
  let best = order.slice(0, 2);
  let bestTotal = -1;
  for (let i = 0; i < duel.vane.hand.length; i += 1) {
    for (let j = i + 1; j < duel.vane.hand.length; j += 1) {
      const pair = [duel.vane.hand[i], duel.vane.hand[j]];
      const total = pair[0].value + pair[1].value + (pair[0].suit === pair[1].suit ? RULES.pairBonus : 0)
        + pair.filter((c) => c.suit === duel.litSuit).length * RULES.litBonus;
      if (total > bestTotal) {
        bestTotal = total;
        best = pair;
      }
    }
  }
  const laid = best.slice().sort((a, b) => b.value - a.value);
  for (const card of laid) {
    duel.vane.hand = duel.vane.hand.filter((c) => c.id !== card.id);
  }
  duel.vane.laid = laid;
  return laid;
}

/** A fresh duel, dealt from `seed`, sitting in the player's first choice. */
export function createDuel(seed) {
  const random = makeRandom(seed);
  const duel = {
    seed,
    random,
    round: 1,
    litSuit: lightSuit(random, undefined),
    screen: SCREEN.table,
    phase: PHASE.choose,
    timer: 0,
    you: { drops: RULES.drops, deck: makeDeck(random), hand: [], discard: [], laid: [] },
    vane: { drops: RULES.drops, deck: makeDeck(random), hand: [], discard: [], laid: [] },
    selected: [],
    floaters: [],
    log: [],
    history: [],
    result: null,
    held: false,
    revealed: false,
    drained: 0,
    pulse: 0,
  };
  draw(duel.you, RULES.handSize, random);
  draw(duel.vane, RULES.handSize, random);
  vaneCommit(duel);
  duel.log.push(`Round 1. The well lights ${duel.litSuit.toUpperCase()}.`);
  return duel;
}

/** Add a card to the pull, or take it out again. Never more than the rule allows. */
export function toggleCard(duel, cardId) {
  if (duel.phase !== PHASE.choose) return;
  const already = duel.selected.indexOf(cardId);
  if (already >= 0) {
    duel.selected.splice(already, 1);
    return;
  }
  if (duel.selected.length >= RULES.playMax) duel.selected.shift();
  duel.selected.push(cardId);
}

/** The cards the player has picked, in hand order. */
export function selectedCards(duel) {
  return duel.you.hand.filter((c) => duel.selected.includes(c.id));
}

/** Lay the picked cards: the duel moves to the reveal and Vane's turn begins on its clock. */
export function layPull(duel) {
  if (duel.phase !== PHASE.choose) return false;
  const cards = selectedCards(duel);
  if (cards.length === 0) return false;
  duel.you.laid = cards;
  duel.you.hand = duel.you.hand.filter((c) => !duel.selected.includes(c.id));
  duel.selected = [];
  duel.held = false;
  duel.phase = PHASE.reveal;
  duel.timer = 0;
  duel.log.push(`You lay ${cards.map((c) => `${c.suit.toUpperCase()} ${c.value}`).join(' and ')}.`);
  return true;
}

/** Hold the round: pay a drop, throw nothing, and draw two. Vane keeps its commitment for the next round. */
export function holdRound(duel) {
  if (duel.phase !== PHASE.choose) return false;
  if (duel.you.drops <= RULES.holdCost) return false;
  duel.you.drops -= RULES.holdCost;
  duel.you.laid = [];
  duel.selected = [];
  duel.held = true;
  const drawn = draw(duel.you, RULES.holdDraw, duel.random);
  duel.floaters.push({ side: 'you', text: `−${RULES.holdCost}`, life: 1.4, kind: 'loss' });
  duel.log.push(`You hold and draw ${drawn.length}.`);
  duel.phase = PHASE.reveal;
  duel.timer = 0;
  return true;
}

/** One pull against the other, once both sides have laid. */
function settle(duel) {
  const outcome = contestPull(duel.you.laid, duel.vane.laid, duel.litSuit);
  duel.result = outcome;
  const lost = duel.held ? 0 : outcome.margin < 0 ? (outcome.margin <= -RULES.bigMargin ? RULES.hitBig : RULES.hit) : 0;
  const won = duel.held ? 0 : outcome.margin > 0 ? (outcome.margin >= RULES.bigMargin ? RULES.hitBig : RULES.hit) : 0;
  duel.result.vaneLost = won;
  duel.result.youLost = lost;
  duel.history.push({ round: duel.round, you: outcome.youTotal, vane: outcome.vaneTotal, held: duel.held });
  if (duel.held) {
    duel.log.push('Held: no pull, no damage, two fresh cards.');
  } else if (outcome.margin > 0) {
    duel.log.push(`Your ${outcome.youTotal} beats ${outcome.vaneTotal}: Vane spills ${won}.`);
  } else if (outcome.margin < 0) {
    duel.log.push(`Vane's ${outcome.vaneTotal} beats your ${outcome.youTotal}: you spill ${lost}.`);
  } else {
    duel.log.push(`Level at ${outcome.youTotal}. Nobody drinks.`);
  }
}

/** Move the drawn damage into the water, a drop at a time, so the bulbs go out one by one. */
function drainStep(duel) {
  const target = duel.result === null ? 0 : duel.result.vaneLost;
  const take = duel.result === null ? 0 : duel.result.youLost;
  if (duel.drained < target) {
    duel.vane.drops = Math.max(0, duel.vane.drops - 1);
    duel.drained += 1;
    duel.pulse = 1;
  } else if (duel.drained - target < take) {
    duel.you.drops = Math.max(0, duel.you.drops - 1);
    duel.drained += 1;
    duel.pulse = 1;
  }
}

/** Refill both hands to five and light the next suit, or close the duel. */
function nextRound(duel) {
  duel.vane.discard.push(...duel.vane.laid);
  duel.you.discard.push(...duel.you.laid);
  duel.vane.laid = [];
  duel.you.laid = [];
  if (duel.you.drops <= 0 || duel.vane.drops <= 0 || duel.round >= RULES.maxRounds) {
    duel.phase = PHASE.over;
    duel.timer = 0;
    duel.screen = duel.vane.drops <= 0 && duel.you.drops > 0 ? SCREEN.win
      : duel.you.drops <= 0 && duel.vane.drops > 0 ? SCREEN.lose
        : duel.you.drops >= duel.vane.drops ? SCREEN.win : SCREEN.lose;
    return;
  }
  duel.round += 1;
  duel.litSuit = lightSuit(duel.random, duel.litSuit);
  draw(duel.you, Math.max(0, RULES.handSize - duel.you.hand.length), duel.random);
  draw(duel.vane, Math.max(0, RULES.handSize - duel.vane.hand.length), duel.random);
  vaneCommit(duel);
  duel.revealed = false;
  duel.drained = 0;
  duel.result = null;
  duel.held = false;
  duel.phase = PHASE.choose;
  duel.timer = 0;
  duel.log.push(`Round ${duel.round}. The well lights ${duel.litSuit.toUpperCase()}.`);
}

/** Step the duel by `dt` seconds of the fixed clock. Every phase has its own beat. */
export function stepDuel(duel, dt) {
  duel.pulse = Math.max(0, duel.pulse - dt * 2.2);
  for (const floater of duel.floaters) floater.life -= dt;
  duel.floaters = duel.floaters.filter((f) => f.life > 0);
  if (duel.phase === PHASE.choose || duel.phase === PHASE.over) return;

  duel.timer += dt;
  if (duel.phase === PHASE.reveal) {
    if (duel.timer >= CLOCK.reveal) {
      duel.revealed = true;
      settle(duel);
      duel.phase = PHASE.flip;
      duel.timer = 0;
      if (duel.result.youLost > 0) duel.floaters.push({ side: 'you', text: `−${duel.result.youLost}`, life: 1.6, kind: 'loss' });
      if (duel.result.vaneLost > 0) duel.floaters.push({ side: 'vane', text: `−${duel.result.vaneLost}`, life: 1.6, kind: 'win' });
    }
  } else if (duel.phase === PHASE.flip) {
    if (duel.timer >= CLOCK.flip) {
      duel.phase = PHASE.float;
      duel.timer = 0;
    }
  } else if (duel.phase === PHASE.float) {
    if (duel.timer >= CLOCK.float) {
      duel.phase = PHASE.drain;
      duel.timer = 0;
    }
  } else if (duel.phase === PHASE.drain) {
    drainStep(duel);
    if (duel.timer >= CLOCK.drain) {
      duel.phase = PHASE.next;
      duel.timer = 0;
    }
  } else if (duel.phase === PHASE.next) {
    if (duel.timer >= CLOCK.next) nextRound(duel);
  } else if (duel.phase === PHASE.over) {
    if (duel.timer >= CLOCK.over) duel.timer = CLOCK.over;
  }
}

/** Run the duel forward `seconds` of the fixed clock, whatever phase it is in. */
export function advance(duel, seconds) {
  const steps = Math.round(seconds / (1 / 60));
  for (let i = 0; i < steps; i += 1) stepDuel(duel, 1 / 60);
}
