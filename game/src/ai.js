// The Kilnmaster's mind: it looks at every flight it could make from its hand, scores each with the
// same rules the player's side uses, and takes the best. It commits to that flight at the start of
// the round, before the player picks, so the intent panel can print the truth and the player can
// answer it. Two moods are kept for the screenshots: 'kiln' is the real rival, 'novice' flies one
// card at a time so a staged defeat reads as a duel rather than a walkover.
import { RULES } from './config.js';
import { combos, leadSuit, scoreFlight } from './rules.js';

/** Every flight of one to `maxPlay` cards a hand can make, as arrays of cards. */
export function flights(hand, maxPlay) {
  const out = [];
  const walk = (start, picked) => {
    if (picked.length > 0) out.push(picked.slice());
    if (picked.length === maxPlay) return;
    for (let index = start; index < hand.length; index += 1) {
      picked.push(hand[index]);
      walk(index + 1, picked);
      picked.pop();
    }
  };
  walk(0, []);
  return out;
}

/** What a flight is worth to the rival: its power, its combos, and how badly it hurts a flight the
 *  player is likely to lead. `guess` is the lead suit the rival expects across the table. */
function worth(flight, guess) {
  const score = scoreFlight(flight, guess);
  const held = combos(flight).length;
  let value = score.power + held * 1.5;
  // A flight that answers the expected lead is worth more than its raw power: the wheel is +3.
  if (score.edgeBonus > 0) value += 2;
  // Salt in hand is worth keeping for the ward, so a flight heavy in salt is a little less tempting.
  value -= score.salt * 0.4;
  return value;
}

/** The suit the rival expects the player to lead: the one most common in the player's hand, which
 *  the rival may glance at (it is face up on the table). Null when the hand is all prisms. */
export function expectedLead(hand) {
  const tally = new Map();
  for (const card of hand) {
    if (card.wild) continue;
    tally.set(card.suit, (tally.get(card.suit) ?? 0) + 1);
  }
  let best = null;
  let bestCount = 0;
  for (const [suit, count] of tally) {
    if (count > bestCount) {
      best = suit;
      bestCount = count;
    }
  }
  return best;
}

/**
 * The rival's committed flight for this round, and the sentence the intent panel prints. It is
 * chosen once, at the top of the round, and revealed a card at a time while the player watches.
 */
export function chooseFlight(rivalHand, playerHand, mood = 'kiln') {
  const options = flights(rivalHand, RULES.maxPlay);
  if (options.length === 0) return { flight: [], reason: 'The Kilnmaster has nothing to fly.' };
  if (mood === 'novice') {
    const singles = options.filter((flight) => flight.length === 1);
    const flight = singles.reduce((best, one) => (one[0].value > best[0].value ? one : best), singles[0]);
    return { flight, reason: 'The Kilnmaster will fly one card, and it looks like the heaviest.' };
  }
  const guess = expectedLead(playerHand);
  let best = options[0];
  let bestValue = -Infinity;
  for (const flight of options) {
    const value = worth(flight, guess);
    if (value > bestValue) {
      bestValue = value;
      best = flight;
    }
  }
  // When two flights are close, the one that answers the player's likeliest lead is the read.
  const answer = best.find((card) => !card.wild && scoreFlight([card], guess).edgeBonus > 0);
  const lead = scoreFlight(best).lead;
  const count = best.length;
  const words = count === 1 ? 'one card' : `${count} cards`;
  let reason = `The Kilnmaster will fly ${words}${lead === null ? ', all prism' : `, leading ${lead.toUpperCase()}`}.`;
  if (answer) reason += ' It means to answer what you hold.';
  else if (guess !== null) reason += ` It expects ${guess.toUpperCase()} across the table.`;
  return { flight: best, reason };
}

/**
 * A flight's worth to the player's side, priced from what the intent panel actually prints: the
 * number of cards across the table and the suit it will lead. A sharp pilot buys the wheel edge,
 * the shape bonuses and the salt it will need; a blind one only counts card values.
 */
export function playerWorth(flight, guess, sharp) {
  if (flight.length === 0) return -Infinity;
  const score = scoreFlight(flight, guess ? guess.lead : null);
  if (!sharp) return score.values + score.ember;
  // The rival's flight is worth roughly this much; a flight that beats it by more is worth more.
  const expected = guess ? guess.power : 12;
  const margin = score.power - expected;
  let value = margin * 2.2 + score.power * 0.35;
  if (score.edgeBonus > 0) value += 3;
  value += score.comboBonus * 0.8;
  // Salt pays only when the flight is going to lose, so it is worth a little on any flight.
  value += score.salt * 1.6;
  value += score.bone * 0.9;
  value += score.soot * 0.6;
  return value;
}

/** What the intent panel tells the player: how many cards it will fly and the suit it will lead. */
export function readIntent(state) {
  const flight = state.intent ? state.intent.flight : [];
  return { lead: leadOf(flight), power: flight.length > 0 ? scoreFlight(flight).power : 0, count: flight.length };
}

/** A flight's lead suit, imported lazily to keep this file's own list of imports small. */
function leadOf(flight) {
  return leadSuit(flight);
}

/** The player-side pilot's choice: the flight worth most against the lead the panel prints. */
export function pilotFlight(playerHand, guess, sharp = true) {
  const options = flights(playerHand, RULES.maxPlay);
  if (options.length === 0) return [];
  let best = options[0];
  let bestValue = -Infinity;
  for (const flight of options) {
    const value = playerWorth(flight, guess, sharp);
    if (value > bestValue) {
      bestValue = value;
      best = flight;
    }
  }
  return best;
}
