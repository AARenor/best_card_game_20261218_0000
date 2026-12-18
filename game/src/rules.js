// The rules of a clash, kept apart from the table that draws it: what a flight is worth, which
// suit answers which on the wheel, what each suit's printed role does, and how a margin becomes
// damage. Every function here is pure, so the same two flights always give the same numbers and a
// screenshot can be replayed from a seed.
import { COMBOS, RULES, SUITS } from './config.js';

/** The wheel as a lookup: each suit's id maps to the id of the suit it beats. */
const BEATS = Object.fromEntries(SUITS.map((suit) => [suit.id, suit.beats]));

/** Suit by id, for names and colours while scoring. */
const SUIT = Object.fromEntries(SUITS.map((suit) => [suit.id, suit]));

/** True when suit `a` scorches, smothers, etches or quenches suit `b` on the wheel. */
export function beats(a, b) {
  return a !== null && b !== null && BEATS[a] === b;
}

/** The suit a flight leads with: the most cards of one suit, prisms standing aside; a tie goes to
 *  the suit holding the highest card. Null when every card is a prism. */
export function leadSuit(flight) {
  const tally = new Map();
  for (const card of flight) {
    if (card.wild) continue;
    const entry = tally.get(card.suit) ?? { count: 0, top: 0 };
    entry.count += 1;
    entry.top = Math.max(entry.top, card.value);
    tally.set(card.suit, entry);
  }
  let best = null;
  let bestEntry = null;
  for (const [suit, entry] of tally) {
    if (bestEntry === null || entry.count > bestEntry.count || (entry.count === bestEntry.count && entry.top > bestEntry.top)) {
      best = suit;
      bestEntry = entry;
    }
  }
  return best;
}

/** How many cards of a suit a flight holds; a prism answers to the flight's lead suit, so a wild
 *  card can complete a bond of three. */
export function suitCount(flight, suit) {
  const lead = leadSuit(flight);
  let count = 0;
  for (const card of flight) {
    if (card.suit === suit) count += 1;
    else if (card.wild && lead === suit) count += 1;
  }
  return count;
}

/** The combos a flight holds, in the printed table's order: pair, run, triplet, bond. */
export function combos(flight) {
  const found = [];
  if (flight.length < 2) return found;
  const values = flight.map((card) => card.value).sort((a, b) => a - b);
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  const highest = Math.max(...counts.values());
  if (highest >= 2) found.push(COMBOS[0]);
  if (values.length === 3 && values[0] + 1 === values[1] && values[1] + 1 === values[2]) found.push(COMBOS[1]);
  if (highest >= 3) found.push(COMBOS[2]);
  const lead = leadSuit(flight);
  if (lead !== null && suitCount(flight, lead) >= 3) found.push(COMBOS[3]);
  return found;
}

/**
 * A flight's power, with every part of it named so the table can print the sum:
 * the cards' values, one more for each ember card, the combos, and three for leading with a suit
 * that beats the other flight's lead. A flight with no cards is worth nothing.
 */
export function scoreFlight(flight, rivalLead = null) {
  let values = 0;
  let ember = 0;
  let soot = 0;
  let salt = 0;
  let bone = 0;
  for (const card of flight) {
    values += card.value;
    if (card.suit === 'ember') ember += 1;
    else if (card.suit === 'soot') soot += 1;
    else if (card.suit === 'salt') salt += 1;
    else if (card.suit === 'bone') bone += 1;
  }
  const held = combos(flight);
  const comboBonus = held.reduce((sum, combo) => sum + combo.bonus, 0);
  const lead = leadSuit(flight);
  const edgeBonus = beats(lead, rivalLead) ? RULES.edgeBonus : 0;
  return {
    values,
    ember,
    soot,
    salt,
    bone,
    comboBonus,
    edgeBonus,
    combos: held,
    lead,
    power: values + ember + comboBonus + edgeBonus,
  };
}

/** A flight with a printed name for each part of its power, for the panel under the cards. */
export function powerParts(score) {
  const parts = [`${score.values} cards`];
  if (score.ember > 0) parts.push(`+${score.ember} ember`);
  if (score.comboBonus > 0) parts.push(`+${score.comboBonus} ${score.combos.map((combo) => combo.name).join(' ')}`);
  if (score.edgeBonus > 0) parts.push(`+${score.edgeBonus} wheel`);
  return parts.join(' ');
}

/**
 * Resolve two flights against each other. The higher power wins the clash and the margin is the
 * damage, capped at eight and cut by two for each salt card in the flight that takes it. The winner
 * then takes its suits' printed roles: a card for each soot card, a life for each bone card.
 * Returns the whole account of the round so the table can animate it and the log can print it.
 */
export function clash(playerFlight, rivalFlight) {
  const player = scoreFlight(playerFlight, leadSuit(rivalFlight));
  const rival = scoreFlight(rivalFlight, leadSuit(playerFlight));
  const winner = player.power > rival.power ? 'player' : rival.power > player.power ? 'rival' : 'tie';
  const margin = Math.abs(player.power - rival.power);
  const raw = Math.min(RULES.damageCap, margin);
  const guard = winner === 'rival' ? player.salt : winner === 'player' ? rival.salt : 0;
  const ward = Math.min(raw, guard * RULES.ward);
  const damage = winner === 'tie' ? 0 : raw - ward;
  const victor = winner === 'player' ? player : winner === 'rival' ? rival : null;
  return {
    player,
    rival,
    winner,
    margin,
    raw,
    ward,
    damage,
    draws: victor === null ? 0 : victor.soot,
    heals: victor === null ? 0 : victor.bone,
    playerLead: player.lead,
    rivalLead: rival.lead,
  };
}

/** The one-line verdict the banner prints, from a resolved clash, in plain prose. */
export function verdictLine(result) {
  if (result.winner === 'tie') return `DEAD HEAT AT ${result.player.power} — no damage either way`;
  const you = result.winner === 'player';
  const who = you ? 'YOU WIN' : 'THE KILNMASTER WINS';
  const hurt = you ? 'the Kilnmaster' : 'you';
  const verb = you ? 'takes' : 'take';
  const ward = result.ward > 0 ? `, ${result.ward} cut by salt` : '';
  return `${who} BY ${result.margin} — ${hurt} ${verb} ${result.damage}${ward}`;
}

/** The roles a flight takes after a win, as short lines for the log. */
export function roleLines(result) {
  const lines = [];
  if (result.winner === 'tie') return lines;
  const you = result.winner === 'player';
  const who = you ? 'You' : 'The Kilnmaster';
  if (result.draws > 0) lines.push(`${who} ${you ? 'draw' : 'draws'} ${result.draws} for the soot`);
  if (result.heals > 0) lines.push(`${who} ${you ? 'knit' : 'knits'} back ${result.heals} on the bone`);
  return lines;
}

/** The suit's printed name, for a panel that names the rival's lead. */
export function suitName(id) {
  return id === null ? 'NO SUIT' : SUIT[id].name;
}
