// The duel: a plain state object plus the moves that change it. Every change is a function that takes
// the state and returns nothing, so the same calls run the real game, the AI's practice games and the
// staged screenshots. Timed steps (the Court's flight landing one card at a time) are driven by
// `advance`, which the render loop calls with the elapsed seconds.
import { RULES, SUIT_BY_KEY, SUITS } from './config.js';
import { drawCard, refillHand, shuffledDeck } from './deck.js';
import { chooseFlight, intentLine, rivalFor } from './ai.js';
import { clash, clashWords, combos, gloomDrain, scoreFlight, suitCount } from './rules.js';

/** The Court's names: one is drawn for each duel, and it is the only thing a seed changes about it. */
export const COURT_NAMES = [
  'Vesper Quill',
  'Lady Hesper Moth',
  'The Pale Antler',
  'Sable Wren',
  'The Ninth Lantern',
  'Aunt Hollow',
  'The Gilded Grub',
  'Widow Siskin',
];

export const PHASE = {
  TITLE: 'title',
  PICK: 'pick',
  RIVAL_THINK: 'rival-think',
  RIVAL_FLY: 'rival-fly',
  CLASH: 'clash',
  SETTLE: 'settle',
  OVER: 'over',
};

/** A fresh duel for `seed`, with both hands dealt and the Court's name drawn. */
export function createDuel(seed) {
  const state = {
    seed,
    random: null,
    player: { life: RULES.life, deck: [], hand: [], discard: [], flight: [] },
    rival: { life: RULES.life, deck: [], hand: [], discard: [], flight: [] },
    round: 1,
    phase: PHASE.PICK,
    selected: [],
    hover: -1,
    rivalName: COURT_NAMES[0],
    intent: '',
    log: [],
    result: null,
    winner: null,
    clock: 0,
    phaseClock: 0,
    beatIndex: 0,
    beats: [],
    floats: [],
    shake: 0,
    flash: 0,
    lastClash: null,
    roundHistory: [],
    readHoard: null,
    readHoardSize: 0,
    finalFlights: { player: [], rival: [] },
  };
  state.roundLimit = RULES.roundLimit;
  // The generator is kept on the state so every later draw, shuffle and beat is reproducible.
  const random = createSeeded(seed);
  state.random = random;
  state.rivalName = rivalFor(random, COURT_NAMES);
  state.player.deck = shuffledDeck(random);
  state.rival.deck = shuffledDeck(random);
  refillHand(state, 'player');
  refillHand(state, 'rival');
  state.intent = intentLine(chooseFlight(state, random));
  state.log.push({ text: `Round 1: ${state.rivalName} takes the far chair.`, tone: 'plain' });
  state.log.push({ text: `Your flight must beat the Court's. Click cards, then press Space.`, tone: 'plain' });
  return state;
}

/** mulberry32 again, so duel.js keeps its own copy without importing the module's helper twice. */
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

/** Adds a line to the duel log, keeping the last handful. */
export function logLine(state, text, tone = 'plain') {
  state.log.push({ text, tone });
  if (state.log.length > 40) state.log.shift();
}

/**
 * The suit the Court is hoarding: the most common suit in its hand, or null when it holds none or
 * every suit once. The intent panel names it, and a flight that leads the suit smothering it takes
 * the read bonus, so this one function ties the panel, the AI's plan and the clash's scoring to the
 * same fact.
 */
export function hoardSuitOf(state) {
  const counts = new Map();
  for (const card of state.rival.hand) counts.set(card.suit, (counts.get(card.suit) ?? 0) + 1);
  let best = null;
  let bestCount = 1;
  for (const [suit, count] of counts) {
    if (count > bestCount) {
      best = suit;
      bestCount = count;
    }
  }
  return best;
}

/** A floating number that rises and fades over the table, for damage and healing. */
export function floatNumber(state, x, y, text, color, big = false) {
  state.floats.push({ x, y, text, color, life: big ? 1.8 : 1.5, age: 0, big });
}

/** Toggles a card in the player's selection, keeping at most `maxPlay`. */
export function toggleCard(state, index) {
  if (state.phase !== PHASE.PICK) return;
  const card = state.player.hand[index];
  if (card === undefined) return;
  const at = state.selected.indexOf(card.id);
  if (at >= 0) state.selected.splice(at, 1);
  else if (state.selected.length < RULES.maxPlay) state.selected.push(card.id);
}

/** The cards the player has selected, in hand order. */
export function selectedCards(state) {
  return state.player.hand.filter((card) => state.selected.includes(card.id));
}

/** The power the player's current selection would fly with, for the live readout. */
export function selectionReadout(state) {
  const cards = selectedCards(state);
  if (cards.length === 0) return { power: 0, parts: [], combos: [] };
  const score = scoreFlight(cards, 0);
  return { power: score.power, parts: score.parts, combos: combos(cards) };
}

/** Passes the round: two cards drawn and two life given up for the tempo. */
export function passRound(state) {
  if (state.phase !== PHASE.PICK) return;
  state.player.life -= RULES.passDamage;
  state.selected = [];
  refillHand(state, 'player');
  const extra = Math.min(RULES.passDraw, state.player.hand.length);
  logLine(state, `You pass. The Court takes ${RULES.passDamage} life for the tempo.`, 'bad');
  floatNumber(state, 470, 250, `-${RULES.passDamage}`, '#ff6b5e');
  // The Court still flies: a pass is not a free round.
  beginRivalFlight(state);
}

/** Locks in the player's selection and starts the Court's turn. */
export function commitFlight(state) {
  if (state.phase !== PHASE.PICK) return;
  const cards = selectedCards(state);
  if (cards.length === 0) return;
  // What the Court was holding when the flight was locked in: the panel keeps saying this through
  // the round, so a still of the clash still shows the read the player made.
  state.readHoard = hoardSuitOf(state);
  state.readHoardSize = state.rival.hand.length;
  state.player.flight = cards;
  state.player.hand = state.player.hand.filter((card) => !state.selected.includes(card.id));
  state.selected = [];
  // The hand is drawn back up as the flight leaves it, so a round is never fought with a bare hand.
  refillHand(state, 'player');
  state.phase = PHASE.RIVAL_THINK;
  state.phaseClock = 0;
  state.intent = intentLine(chooseFlight(state, state.random));
  logLine(state, `You commit ${cards.length} card${cards.length === 1 ? '' : 's'} for ${scoreFlight(cards).power} power.`, 'good');
}

/** The Court's turn: think, then land one card every RULES.rivalBeatMs milliseconds. */
function beginRivalFlight(state) {
  state.phase = PHASE.RIVAL_THINK;
  state.phaseClock = 0;
  state.intent = intentLine(chooseFlight(state, state.random));
}

/** Builds the Court's flight and the beats that land it one card at a time. */
function planRivalFlight(state) {
  const cards = chooseFlight(state, state.random);
  state.rival.flight = cards;
  state.rival.hand = state.rival.hand.filter((card) => !cards.includes(card));
  state.beats = cards.map((card) => ({ card, shown: false, power: 0 }));
  state.beatIndex = 0;
  state.phase = PHASE.RIVAL_FLY;
  state.phaseClock = 0;
  const made = combos(cards).map((combo) => combo.label);
  const line = cards.length === 0
    ? `${state.rivalName} holds its wings and passes.`
    : `${state.rivalName} flies ${cards.map((card) => `${SUIT_BY_KEY[card.suit].name} ${card.value}`).join(', ')}${made.length > 0 ? ` (${made.join(', ')})` : ''}.`;
  logLine(state, line, 'rival');
  if (cards.length === 0) resolveRound(state);
}

/** One card of the Court's flight lands, with its number over the table. */
function landBeat(state) {
  const beat = state.beats[state.beatIndex];
  if (beat === undefined) return;
  beat.shown = true;
  const landed = state.beats.slice(0, state.beatIndex + 1).map((entry) => entry.card);
  const power = scoreFlight(landed).power;
  const gained = power - (state.beatIndex === 0 ? 0 : scoreFlight(state.beats.slice(0, state.beatIndex).map((entry) => entry.card)).power);
  beat.power = power;
  state.beatIndex += 1;
  const x = 640 + (state.beatIndex - 1) * 96 - ((state.beats.length - 1) * 96) / 2;
  floatNumber(state, x, 300, `+${gained}`, SUIT_BY_KEY[beat.card.suit].color);
  state.clock += 0;
}

/** Compares both flights, applies the damage and sets the next phase. */
export function resolveRound(state) {
  const playerCards = state.player.flight;
  const rivalCards = state.rival.flight;
  const result = clash(playerCards, rivalCards, state.readHoard ?? hoardSuitOf(state));
  state.lastClash = result;
  state.phase = PHASE.CLASH;
  state.phaseClock = 0;
  state.flash = 1;

  if (result.playerReadsHoard) {
    floatNumber(state, 470, 500, `READ +${RULES.readBonus}`, '#e8c778');
    logLine(state, `You read the Court's hoard: +${RULES.readBonus} power.`, 'good');
  }

  if (result.winner === 'player') {
    const dealt = Math.min(result.damage, state.rival.life);
    state.rival.life -= dealt;
    state.shake = 1;
    floatNumber(state, 640, 372, `COURT -${dealt}`, '#ff8a6a', true);
    logLine(state, clashWords(result), 'good');
  } else if (result.winner === 'rival') {
    const dealt = Math.min(result.damage, state.player.life);
    state.player.life -= dealt;
    state.shake = 1;
    floatNumber(state, 640, 600, `YOU -${dealt}`, '#ff6b5e', true);
    logLine(state, clashWords(result), 'bad');
  } else {
    state.player.life -= RULES.clashDamage;
    state.rival.life -= RULES.clashDamage;
    floatNumber(state, 640, 460, `-${RULES.clashDamage} EACH`, '#e8c778', true);
    logLine(state, `${clashWords(result)} Both flights give ${RULES.clashDamage} life.`, 'plain');
  }

  if (result.playerHeal > 0) {
    state.player.life = Math.min(RULES.life, state.player.life + result.playerHeal);
    floatNumber(state, 400, 430, `+${result.playerHeal}`, '#8fe08a');
    logLine(state, `Two Dew cards mend you for ${result.playerHeal}.`, 'good');
  }
  if (result.rivalHeal > 0) {
    state.rival.life = Math.min(RULES.life, state.rival.life + result.rivalHeal);
    floatNumber(state, 880, 200, `+${result.rivalHeal}`, '#8fe08a');
    logLine(state, `Two Dew cards mend the Court for ${result.rivalHeal}.`, 'bad');
  }

  state.roundHistory.push({
    round: state.round,
    playerPower: result.player.power,
    rivalPower: result.rival.power,
    winner: result.winner,
  });
}

/** Clears the table for the next round, or ends the duel when a life total is gone. */
export function settleRound(state) {
  const { player, rival } = state;
  // The flights are kept for the end screen before the table is cleared.
  state.finalFlights = { player: player.flight.slice(), rival: rival.flight.slice() };
  player.discard.push(...player.flight);
  rival.discard.push(...rival.flight);
  player.flight = [];
  rival.flight = [];
  state.beats = [];
  state.beatIndex = 0;

  if (rival.life <= 0 || player.life <= 0) {
    state.phase = PHASE.OVER;
    state.phaseClock = 0;
    state.winner = player.life <= 0 && rival.life <= 0 ? 'draw' : rival.life <= 0 ? 'player' : 'rival';
    if (state.winner === 'player') {
      logLine(state, `${state.rivalName} folds its wings. The garden is yours.`, 'good');
    } else if (state.winner === 'rival') {
      logLine(state, `Your lantern gutters out. ${state.rivalName} takes the garden.`, 'bad');
    } else {
      logLine(state, `Both lanterns go dark together. A draw, and the Court will not accept it.`, 'plain');
    }
    return;
  }

  state.round += 1;
  if (state.round > RULES.roundLimit) {
    state.phase = PHASE.OVER;
    state.phaseClock = 0;
    state.winner = player.life === rival.life ? 'draw' : player.life > rival.life ? 'player' : 'rival';
    logLine(state, `The lamps burn down. ${state.winner === 'player' ? 'You hold more light.' : state.winner === 'rival' ? 'The Court holds more light.' : 'Equal light: a draw.'}`, state.winner === 'player' ? 'good' : 'bad');
    return;
  }

  refillHand(state, 'player');
  refillHand(state, 'rival');
  state.phase = PHASE.PICK;
  state.phaseClock = 0;
  state.intent = intentLine(chooseFlight(state, state.random));
  logLine(state, `Round ${state.round}. The lamps are trimmed; choose your flight.`, 'plain');
}

/**
 * Advances the duel's clock by `dt` seconds: this is where the Court's ~700 ms beats, the clash
 * pause and the settle pause live. Pure with respect to `dt` order, so a screenshot can run it
 * forward as many steps as it likes.
 */
export function advance(state, dt) {
  state.clock += dt;
  state.phaseClock += dt;
  for (const entry of state.floats) entry.age += dt;
  state.floats = state.floats.filter((entry) => entry.age < entry.life);
  state.shake = Math.max(0, state.shake - dt * 2.6);
  state.flash = Math.max(0, state.flash - dt * 2.2);

  switch (state.phase) {
    case PHASE.RIVAL_THINK:
      if (state.phaseClock >= RULES.rivalBeatMs / 1000) planRivalFlight(state);
      break;
    case PHASE.RIVAL_FLY:
      if (state.phaseClock >= RULES.rivalBeatMs / 1000) {
        state.phaseClock = 0;
        landBeat(state);
        if (state.beatIndex >= state.beats.length) resolveRound(state);
      }
      break;
    case PHASE.CLASH:
      if (state.phaseClock >= 0.9) {
        state.phase = PHASE.SETTLE;
        state.phaseClock = 0;
      }
      break;
    case PHASE.SETTLE:
      if (state.phaseClock >= 0.7) settleRound(state);
      break;
    default:
      break;
  }
}
