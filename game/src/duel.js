// The duel itself: one deal, one committed plan from the Factor, the Assayer's answer, the weighing,
// and the marks it banks. Every phase advances on the fixed step, and every beat is long enough to
// watch, so the Factor's turn can be read instead of resolving in a single frame.
import { RULES } from './config.js';
import { dealDeck, settleRound } from './cards.js';
import { describePlan, planPlay, readPan, verdictLine } from './factor.js';
import { makeRandom } from './random.js';

export const PHASE = {
  deal: 'deal',
  intent: 'intent',
  choose: 'choose',
  weigh: 'weigh',
  bank: 'bank',
  over: 'over',
};

/** How long each phase holds, in seconds of the fixed step. */
const HOLD = {
  deal: 0.85,
  weigh: RULES.weighTime,
  bank: RULES.bankTime,
};

/** A fresh duel for one seed: both decks shuffled, both hands drawn, the office's marks at zero. */
export function createDuel(seed) {
  const random = makeRandom(seed);
  const duel = {
    seed,
    random,
    round: 1,
    marks: { you: 0, rival: 0 },
    phase: PHASE.deal,
    phaseTime: 0,
    hand: [],
    deck: [],
    vaneHand: [],
    vaneDeck: [],
    laid: [],
    vaneLaid: [],
    vanePlan: [],
    vaneSaid: '',
    vaneRead: '',
    result: null,
    log: [],
    roundMarks: [],
    doubleRound: false,
    revealed: 0,
    lastBank: null,
    hovered: -1,
    message: 'THE OFFICE OPENS THE BOOK',
    winner: null,
  };
  duel.deck = dealDeck(random, 100);
  duel.vaneDeck = dealDeck(random, 400);
  duel.hand = duel.deck.splice(0, RULES.handMax);
  duel.vaneHand = duel.vaneDeck.splice(0, RULES.handMax);
  duel.doubleRound = random() < 0.34;
  return duel;
}

/** True while the player may still lay or lift an ingot. */
export function canChoose(duel) {
  return duel.phase === PHASE.choose;
}

/** Lay or lift the ingot at `index` of the hand. The pan holds three, and no more. */
export function toggleCard(duel, index) {
  if (!canChoose(duel)) return false;
  const card = duel.hand[index];
  if (card === undefined) return false;
  const at = duel.laid.findIndex((held) => held.id === card.id);
  if (at >= 0) {
    duel.laid.splice(at, 1);
    return true;
  }
  if (duel.laid.length >= RULES.playMax) {
    duel.message = 'THE PAN HOLDS THREE';
    return false;
  }
  duel.laid.push(card);
  return true;
}

/** Lay the heaviest ingots the pan will hold, for the shot scenes and a hurried player. */
export function layBest(duel) {
  if (!canChoose(duel)) return;
  duel.laid = [];
  const sorted = duel.hand.slice().sort((a, b) => b.value - a.value);
  for (const card of sorted.slice(0, RULES.playMax)) duel.laid.push(card);
}

/** Commit the weighing: the pan is locked and the beam starts to move. */
export function commitWeigh(duel) {
  if (!canChoose(duel)) return;
  if (duel.laid.length === 0) {
    duel.message = 'LAY AT LEAST ONE INGOT';
    return;
  }
  duel.phase = PHASE.weigh;
  duel.phaseTime = 0;
  duel.result = settleRound(duel.laid, duel.vaneLaid, duel.doubleRound, RULES.bankCap);
  duel.message = 'THE BEAM SETTLES';
}

/** The Factor's plan for this round, committed face up before the Assayer answers it. */
function commitPlan(duel) {
  const lead = duel.marks.rival - duel.marks.you;
  duel.vanePlan = planPlay(duel.vaneHand, duel.doubleRound, RULES.bankCap, duel.random, lead);
  duel.vaneSaid = describePlan(duel.vanePlan, duel.doubleRound, RULES.bankCap);
  duel.vaneRead = readPan([]);
  duel.revealed = 0;
  duel.phase = PHASE.intent;
  duel.phaseTime = 0;
  duel.message = duel.doubleRound ? 'DOUBLE WEIGHING. VANE COMMITS' : 'FACTOR VANE COMMITS';
}

/** Take one card off the Factor's committed plan and lay it, one beat at a time. */
function layOneBeat(duel) {
  const next = duel.vanePlan[duel.revealed];
  if (next === undefined) return;
  duel.vaneLaid.push(next);
  duel.revealed += 1;
  duel.vaneRead = readPan(duel.laid);
}

/** Bank the marks the weighing earned, stamp them into the book, and open the next round. */
function bankRound(duel) {
  const result = duel.result;
  if (result === null) return;
  duel.roundMarks.push({ round: duel.round, winner: result.winner, marks: result.marks });
  if (result.winner === 'you') {
    duel.marks.you += result.marks;
    duel.lastBank = { side: 'you', marks: result.marks };
    duel.log.push(`ROUND ${duel.round}: you bank ${result.marks}.`);
  } else if (result.winner === 'rival') {
    duel.marks.rival += result.marks;
    duel.lastBank = { side: 'rival', marks: result.marks };
    duel.log.push(`ROUND ${duel.round}: Vane banks ${result.marks}.`);
  } else {
    duel.lastBank = { side: 'level', marks: 0 };
    duel.log.push(`ROUND ${duel.round}: level pans, nothing banks.`);
  }
  duel.message = result.winner === 'you'
    ? `YOU BANK ${result.marks}`
    : result.winner === 'rival' ? `VANE BANKS ${result.marks}` : 'THE BEAM HOLDS LEVEL';
  duel.vaneRead = verdictLine(result.yourTotal, result.rivalTotal);
}

/** End the duel: the higher mark takes the assay, a level book is a draw on the house's side. */
function finish(duel) {
  duel.phase = PHASE.over;
  duel.phaseTime = 0;
  if (duel.marks.you > duel.marks.rival) {
    duel.winner = 'you';
    duel.message = 'THE ASSAY IS YOURS';
  } else if (duel.marks.rival > duel.marks.you) {
    duel.winner = 'rival';
    duel.message = 'THE OFFICE CLOSES ITS BOOK';
  } else {
    duel.winner = 'rival';
    duel.message = 'LEVEL BOOKS: THE OFFICE KEEPS IT';
  }
}

/** Clear the table for the next round: both pans empty, both hands topped up from the decks. */
function nextRound(duel) {
  // Every ingot on either pan is spent: it leaves that side's hand for good, and both hands are
  // topped back up from their own decks. This is the whole economy of the duel, so a heavy pan now
  // is a light hand in the next round.
  const spent = new Set([...duel.laid.map((card) => card.id), ...duel.vaneLaid.map((card) => card.id)]);
  duel.hand = duel.hand.filter((card) => !spent.has(card.id));
  duel.vaneHand = duel.vaneHand.filter((card) => !spent.has(card.id));
  duel.laid = [];
  duel.vaneLaid = [];
  duel.vanePlan = [];
  duel.round += 1;
  const draw = (hand, deck) => {
    while (hand.length < RULES.handMax && deck.length > 0) hand.push(deck.shift());
  };
  draw(duel.hand, duel.deck);
  draw(duel.vaneHand, duel.vaneDeck);
  if (duel.hand.length === 0) duel.hand = dealDeck(duel.random, 900 + duel.round * 20);
  if (duel.vaneHand.length === 0) duel.vaneHand = dealDeck(duel.random, 960 + duel.round * 20);
  duel.doubleRound = duel.random() < 0.3;
  commitPlan(duel);
}

/**
 * Advance the duel by one fixed step. Returns an event word the shell uses for sound and shake:
 * 'beat' when the Factor lays, 'bank' when marks land, 'over' when the book closes, else ''.
 */
export function stepDuel(duel, dt) {
  if (duel.phase === PHASE.over) {
    duel.phaseTime += dt;
    return '';
  }
  duel.phaseTime += dt;
  let event = '';

  if (duel.phase === PHASE.deal) {
    if (duel.phaseTime >= HOLD.deal) commitPlan(duel);
    return '';
  }

  if (duel.phase === PHASE.intent) {
    const beats = duel.vanePlan.length * RULES.beat;
    const wanted = Math.min(duel.vanePlan.length, Math.floor(duel.phaseTime / RULES.beat) + 1);
    while (duel.revealed < wanted) {
      layOneBeat(duel);
      event = 'beat';
    }
    if (duel.phaseTime >= beats + RULES.intentHold) {
      duel.phase = PHASE.choose;
      duel.phaseTime = 0;
      duel.message = duel.laid.length === 0 ? 'ANSWER IT: LAY YOUR INGOTS' : 'THE BEAM SETTLES';
    }
    return event;
  }

  if (duel.phase === PHASE.weigh) {
    if (duel.phaseTime >= HOLD.weigh) {
      bankRound(duel);
      duel.phase = PHASE.bank;
      duel.phaseTime = 0;
      event = 'bank';
    }
    return event;
  }

  if (duel.phase === PHASE.bank) {
    if (duel.phaseTime >= HOLD.bank) {
      const done = duel.round >= RULES.roundsMax
        || duel.marks.you >= RULES.marksToWin
        || duel.marks.rival >= RULES.marksToWin;
      if (done) {
        finish(duel);
        event = 'over';
      } else {
        nextRound(duel);
      }
    }
    return event;
  }

  return event;
}

/** How far the beam is tilted, -1 (all Vane) to 1 (all you), easing toward the settled weighing. */
export function beamTilt(duel) {
  const span = 26;
  if ((duel.phase === PHASE.weigh || duel.phase === PHASE.bank) && duel.result !== null) {
    const raw = (duel.result.yourTotal - duel.result.rivalTotal) / span;
    return Math.max(-1, Math.min(1, raw));
  }
  const raw = (duel.marks.you - duel.marks.rival) / span;
  return Math.max(-1, Math.min(1, raw)) * 0.35;
}

/** The pans' live totals, for the numbers printed under them while the beam moves. */
export function panTotals(duel) {
  if (duel.result !== null && (duel.phase === PHASE.weigh || duel.phase === PHASE.bank)) {
    return { you: duel.result.yourTotal, rival: duel.result.rivalTotal, live: true };
  }
  const yourSum = duel.laid.reduce((sum, card) => sum + card.value, 0);
  const rivalSum = duel.vaneLaid.reduce((sum, card) => sum + card.value, 0);
  return { you: yourSum, rival: rivalSum, live: false };
}

/** A line for the log panel: the newest four entries, oldest first. */
export function recentLog(duel) {
  return duel.log.slice(-4);
}

/** A short word for whose decision it is now, printed in the header. */
export function turnWord(duel) {
  if (duel.phase === PHASE.over) return 'ASSAY CLOSED';
  if (duel.phase === PHASE.intent) return 'VANE COMMITS';
  if (duel.phase === PHASE.weigh || duel.phase === PHASE.bank) return 'WEIGHING';
  return 'YOUR WEIGH';
}
