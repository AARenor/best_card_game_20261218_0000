// The duel itself: a plain object of state and a fixed-step advance, so the whole table can be
// replayed from a seed and a screenshot taken at any step. A round runs select -> reveal -> clash ->
// between. The Kilnmaster commits to its flight when the player commits, and that flight is turned
// over one card at a time, so its turn is watched rather than resolved in a frame.
import { CARDS, LAYOUT, RULES, flightSlotX } from './config.js';
import { chooseFlight } from './ai.js';
import { flightLabel, shuffledDeck } from './deck.js';
import { clash, roleLines, verdictLine } from './rules.js';

export const PHASE = {
  SELECT: 'select',
  REVEAL: 'reveal',
  CLASH: 'clash',
  BETWEEN: 'between',
  OVER: 'over',
};

/** Names the table prints, fixed for the whole duel. */
export const NAMES = { player: 'YOU', rival: 'THE KILNMASTER' };

/** A fresh duel from a seed: two hands of five, both decks shuffled by the same generator. */
export function createDuel(seed, mood = 'kiln') {
  const random = createSeeded(seed);
  const deck = shuffledDeck(random);
  const state = {
    seed,
    mood,
    random,
    deck,
    discard: [],
    player: { hand: [], life: RULES.life, played: [] },
    rival: { hand: [], life: RULES.life, played: [] },
    round: 1,
    phase: PHASE.SELECT,
    timer: 0,
    selected: [],
    revealed: 0,
    pending: [],
    intent: null,
    result: null,
    banner: null,
    log: [],
    floats: [],
    shake: 0,
    winner: null,
    rounds: 0,
  };
  for (let index = 0; index < RULES.hand; index += 1) {
    state.player.hand.push(state.deck.pop());
    state.rival.hand.push(state.deck.pop());
  }
  // The rival's opening read, printed before the player's first pick.
  state.intent = chooseFlight(state.rival.hand, state.player.hand, mood);
  pushLog(state, `ROUND 1 — ${NAMES.rival} is thinking.`, 'dim');
  return state;
}

/** The seeded generator, kept on the state so a replay takes the same deck. */
function createSeeded(seed) {
  let value = (seed >>> 0) || 0x9e3779b9;
  return function next() {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Draws `count` cards into a side's hand, reshuffling the discard when the deck runs dry. */
export function draw(state, side, count) {
  const who = state[side];
  for (let index = 0; index < count; index += 1) {
    if (state.deck.length === 0) {
      if (state.discard.length === 0) return;
      state.deck = state.discard;
      state.discard = [];
      for (let i = state.deck.length - 1; i > 0; i -= 1) {
        const j = Math.floor(state.random() * (i + 1));
        const swap = state.deck[i];
        state.deck[i] = state.deck[j];
        state.deck[j] = swap;
      }
    }
    who.hand.push(state.deck.pop());
  }
}

/** Adds a line to the duel log, newest first, keeping the last six. */
export function pushLog(state, text, tone = 'plain') {
  state.log.unshift({ text, tone });
  if (state.log.length > 6) state.log.pop();
}

/** Adds a rising number to the table, at a point in table coordinates. */
export function addFloat(state, x, y, text, colour, size = 30) {
  state.floats.push({ x, y, text, colour, size, age: 0, life: 1.5 });
}

/** True when the card at `index` is picked for this round's flight. */
export function isSelected(state, index) {
  return state.selected.includes(index);
}

/** Picks or unpicks a hand card; at most three can be held for one flight. */
export function toggleCard(state, index) {
  if (state.phase !== PHASE.SELECT) return false;
  if (index < 0 || index >= state.player.hand.length) return false;
  const at = state.selected.indexOf(index);
  if (at >= 0) {
    state.selected.splice(at, 1);
    return true;
  }
  if (state.selected.length >= RULES.maxPlay) return false;
  state.selected.push(index);
  state.selected.sort((a, b) => a - b);
  return true;
}

/** Clears the picked cards. */
export function clearSelection(state) {
  state.selected = [];
}

/** The picked cards, in hand order, as card objects. */
export function selectedCards(state) {
  return state.selected.map((index) => state.player.hand[index]).filter(Boolean);
}

/**
 * Flies the picked cards (or holds, with none picked, for one extra card). Moves the cards out of
 * the hand into the flight, commits the Kilnmaster's answer and starts the reveal.
 */
export function commitFlight(state, flight) {
  if (state.phase !== PHASE.SELECT) return false;
  const cards = flight ?? selectedCards(state);
  if (cards.length === 0 && state.player.hand.length === 0) return false;
  const chosen = new Set(cards.map((card) => card.id));
  state.player.hand = state.player.hand.filter((card) => !chosen.has(card.id));
  state.player.played = cards;
  state.selected = [];
  state.revealed = 0;
  state.result = null;
  state.phase = PHASE.REVEAL;
  state.timer = 0;

  // The Kilnmaster answers now, and its cards leave its hand for the table.
  const answer = state.intent ? state.intent.flight.slice() : [];
  const answered = new Set(answer.map((card) => card.id));
  state.rival.hand = state.rival.hand.filter((card) => !answered.has(card.id));
  state.pending = answer;
  state.rival.played = [];

  if (cards.length === 0) {
    pushLog(state, 'You hold your hand and draw one more.', 'dim');
    draw(state, 'player', 1);
  } else {
    pushLog(state, `You fly ${flightLabel(cards)}.`, 'player');
  }
  // Both hands fill back up at once, so the table always shows a full hand beside the flights.
  draw(state, 'player', Math.max(0, RULES.hand - state.player.hand.length));
  draw(state, 'rival', Math.max(0, RULES.hand - state.rival.hand.length));
  return true;
}

/** The rival's committed flight for this round, as chosen when the player committed. */
export function rivalFlight(state) {
  if (state.pending.length > 0) return state.pending;
  if (state.rival.played.length > 0) return state.rival.played;
  return state.intent ? state.intent.flight : [];
}

/** Resolves the clash: damage, the ward, the roles, the numbers and the log line. */
function resolveClash(state) {
  const player = state.player.played;
  const rival = state.rival.played;
  const result = clash(player, rival);
  state.result = result;
  state.banner = verdictLine(result);
  state.rounds += 1;
  const playerTop = LAYOUT.playerSlots.y + 6;
  const rivalTop = LAYOUT.rivalSlots.y + 6;

  if (result.winner === 'player') {
    state.rival.life = Math.max(0, state.rival.life - result.damage);
    addFloat(state, LAYOUT.rivalSlots.x + LAYOUT.rivalSlots.w / 2, rivalTop + 60, `-${result.damage}`, '#ff5a3c', 52);
    addFloat(state, LAYOUT.rivalSlots.x + LAYOUT.rivalSlots.w / 2, rivalTop + 108, `${result.player.power} v ${result.rival.power}`, '#f6ead2', 22);
    state.shake = 0.45;
    pushLog(state, `The Kilnmaster takes ${result.damage} (${result.player.power} to ${result.rival.power}).`, 'rival');
  } else if (result.winner === 'rival') {
    state.player.life = Math.max(0, state.player.life - result.damage);
    addFloat(state, LAYOUT.playerSlots.x + LAYOUT.playerSlots.w / 2, playerTop + 66, `-${result.damage}`, '#ff5a3c', 52);
    addFloat(state, LAYOUT.playerSlots.x + LAYOUT.playerSlots.w / 2, playerTop + 114, `${result.player.power} v ${result.rival.power}`, '#f6ead2', 22);
    state.shake = 0.55;
    pushLog(state, `You take ${result.damage} (${result.player.power} to ${result.rival.power}).`, 'rival');
  } else {
    addFloat(state, LAYOUT.banner.x + LAYOUT.banner.w / 2, LAYOUT.banner.y + 60, 'DEAD HEAT', '#e9b45a', 34);
    state.shake = 0.2;
    pushLog(state, `Dead heat at ${result.player.power}.`, 'dim');
  }
  if (result.ward > 0) {
    // The ward is printed on the flight that was cut, under its cards, never over a card face.
    const target = result.winner === 'rival' ? LAYOUT.playerSlots : LAYOUT.rivalSlots;
    addFloat(state, target.x + 70, target.y + CARDS.flight.h + 16, `WARD ${result.ward}`, '#5fc9e4', 22);
  }
  if (result.winner === 'player') {
    draw(state, 'player', result.draws);
    state.player.life = Math.min(RULES.life, state.player.life + result.heals);
  }
  if (result.winner === 'rival') {
    draw(state, 'rival', result.draws);
    state.rival.life = Math.min(RULES.life, state.rival.life + result.heals);
  }
  for (const line of roleLines(result)) pushLog(state, line, 'dim');
}

/** Opens the next round: both played flights go to the discard, both hands draw two. */
function openRound(state) {
  state.discard.push(...state.player.played, ...state.rival.played);
  state.player.played = [];
  state.rival.played = [];
  state.pending = [];
  state.round += 1;
  if (state.round > RULES.roundLimit) {
    state.phase = PHASE.OVER;
    state.timer = 0;
    state.winner = state.player.life > state.rival.life ? 'player' : state.rival.life > state.player.life ? 'rival' : 'tie';
    state.banner = state.winner === 'player' ? 'THE KILN GOES COLD' : state.winner === 'rival' ? 'THE KILN TAKES YOU' : 'THE KILN WAITS';
    pushLog(state, `Round limit reached at ${state.player.life} to ${state.rival.life}.`, 'dim');
    return;
  }
  // Both sides draw back up to a full hand: the duel is about which cards you fly, not how many
  // you happen to be holding, and a hand that never refills makes every late round a formality.
  draw(state, 'player', Math.max(0, RULES.hand - state.player.hand.length));
  draw(state, 'rival', Math.max(0, RULES.hand - state.rival.hand.length));
  state.intent = chooseFlight(state.rival.hand, state.player.hand, state.mood);
  state.result = null;
  state.banner = null;
  state.selected = [];
  state.revealed = 0;
  state.phase = PHASE.SELECT;
  state.timer = 0;
  pushLog(state, `ROUND ${state.round} — ${NAMES.rival} is thinking.`, 'dim');
}

/** Ends the duel on a life total of zero. */
function checkOver(state) {
  if (state.player.life <= 0 || state.rival.life <= 0) {
    state.phase = PHASE.OVER;
    state.timer = 0;
    state.winner = state.player.life <= 0 ? 'rival' : 'player';
    state.banner = state.winner === 'player' ? 'THE KILN GOES COLD' : 'THE KILN TAKES YOU';
    pushLog(state, state.winner === 'player' ? "The Kilnmaster's glass cracks." : 'Your lantern goes out.', state.winner === 'player' ? 'player' : 'rival');
    return true;
  }
  return false;
}

/**
 * Advances the duel by `dt` seconds. Nothing here reads the wall clock, so the same seed and the
 * same number of steps always give the same table.
 */
export function advance(state, dt) {
  ageFloats(state, dt);
  state.shake = Math.max(0, state.shake - dt);
  if (state.phase === PHASE.SELECT) return;
  state.timer += dt;
  if (state.phase === PHASE.OVER) return;

  if (state.phase === PHASE.REVEAL) {
    const flight = state.pending;
    const due = Math.min(flight.length, Math.floor(state.timer / RULES.stoke) + 1);
    while (state.revealed < due) {
      state.revealed += 1;
      const card = flight[state.revealed - 1];
      state.rival.played.push(card);
      const x = flightSlotX(state.revealed - 1) + CARDS.flight.w / 2;
      addFloat(state, x, LAYOUT.rivalSlots.y + 34, `+${card.value + (card.suit === 'ember' ? 1 : 0)}`, '#ffd7b4', 30);
    }
    if (state.revealed >= flight.length && state.timer >= flight.length * RULES.stoke) {
      state.phase = PHASE.CLASH;
      state.timer = 0;
      resolveClash(state);
      checkOver(state);
    }
    return;
  }

  if (state.phase === PHASE.CLASH) {
    if (state.timer >= RULES.clashHold) {
      state.phase = PHASE.BETWEEN;
      state.timer = 0;
    }
    return;
  }

  if (state.phase === PHASE.BETWEEN) {
    if (state.timer >= RULES.betweenHold) openRound(state);
  }
}

/** Ages every floating number, dropping the ones that have faded. */
function ageFloats(state, dt) {
  for (const float of state.floats) float.age += dt;
  state.floats = state.floats.filter((float) => float.age < float.life);
}

/** Steps the duel forward until `seconds` have passed, for the staged screenshot scenes. */
export function run(state, seconds) {
  const steps = Math.round(seconds / (1 / 60));
  for (let index = 0; index < steps; index += 1) advance(state, 1 / 60);
  return state;
}

/** The line the screen reader announces after a round. */
export function spokenLine(state) {
  if (state.phase === PHASE.OVER) {
    return state.winner === 'player' ? 'You win. The kiln goes cold.' : 'You lose. The kiln takes you.';
  }
  if (state.phase === PHASE.SELECT) {
    return `Round ${state.round}. You have ${state.player.life} life, the Kilnmaster ${state.rival.life}. Pick up to three cards.`;
  }
  if (state.phase === PHASE.CLASH || state.phase === PHASE.BETWEEN) return state.banner ?? '';
  return `${NAMES.rival} reveals ${state.revealed} of ${state.pending.length}.`;
}
