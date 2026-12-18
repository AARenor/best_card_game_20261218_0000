// The rules of a flight, pure and testable: what a set of cards is worth, what the clash costs, and
// how a round lands. Nothing here draws or waits; duel.js runs the clock and table.js shows it.
import { COUNTER, RULES, SUIT_BY_KEY, SUITS } from './config.js';

/** The suit most of a flight belongs to; ties go to the suit of its highest card. */
export function dominantSuit(cards) {
  if (cards.length === 0) return null;
  const counts = new Map();
  for (const card of cards) counts.set(card.suit, (counts.get(card.suit) ?? 0) + 1);
  let best = null;
  let bestCount = -1;
  for (const suit of SUITS) {
    const count = counts.get(suit.key) ?? 0;
    if (count > bestCount) {
      best = suit.key;
      bestCount = count;
    }
  }
  if (bestCount === 1) {
    const highest = cards.reduce((top, card) => (card.value > top.value ? card : top), cards[0]);
    return highest.suit;
  }
  return best;
}

/** How many cards of `suit` the flight holds. */
export function suitCount(cards, suit) {
  return cards.reduce((total, card) => total + (card.suit === suit ? 1 : 0), 0);
}

/**
 * The combinations a flight makes, each named for the table's key: a Brood (three of one suit), a
 * Run (three values in a row) and Twins (two cards of one value). A flight may make several.
 */
export function combos(cards) {
  const found = [];
  if (cards.length === 0) return found;
  for (const suit of SUITS) {
    if (suitCount(cards, suit.key) >= 3) found.push({ key: 'brood', label: 'Brood', bonus: RULES.broodBonus, suit: suit.key });
  }
  const values = [...new Set(cards.map((card) => card.value))].sort((a, b) => a - b);
  for (let i = 0; i + 2 < values.length; i += 1) {
    if (values[i + 1] === values[i] + 1 && values[i + 2] === values[i] + 2) {
      found.push({ key: 'run', label: 'Run', bonus: RULES.runBonus, suit: null });
      break;
    }
  }
  const seen = new Map();
  for (const card of cards) seen.set(card.value, (seen.get(card.value) ?? 0) + 1);
  for (const [value, count] of seen) {
    if (count >= 2) found.push({ key: 'twins', label: `Twins ${value}`, bonus: RULES.twinsBonus, suit: null });
  }
  return found;
}

/**
 * A flight's power and the parts it is made of, so the table can print the sum instead of a bare
 * number. `drained` is how much the rival's Gloom takes off: it is applied here, before the clash.
 */
export function scoreFlight(cards, drained = 0) {
  const parts = [];
  let power = 0;
  for (const card of cards) {
    power += card.value;
    parts.push({ label: `${SUIT_BY_KEY[card.suit].name} ${card.value}`, value: card.value, suit: card.suit });
  }
  const embers = suitCount(cards, 'ember');
  if (embers > 0) {
    const bonus = Math.min(embers * 2, 6);
    power += bonus;
    parts.push({ label: `Ember force x${embers}`, value: bonus, suit: 'ember' });
  }
  for (const combo of combos(cards)) {
    power += combo.bonus;
    parts.push({ label: combo.label, value: combo.bonus, suit: combo.suit });
  }
  if (drained > 0) {
    power -= drained;
    parts.push({ label: `Gloom drain`, value: -drained, suit: 'gloom' });
  }
  return { power: Math.max(0, power), parts, drained };
}

/** How much Gloom the flight's rival takes off it: two per Gloom card, four at most. */
export function gloomDrain(cards) {
  return Math.min(suitCount(cards, 'gloom') * RULES.gloomDrain, RULES.drainCap);
}

/**
 * The clash of two flights: which one wins, by how much, and what each side suffers. Damage is one
 * point per point of margin, so a narrow win stings and a wide one decides a duel; Thorn adds its
 * pierce to the winner's blow.
 */
/**
 * The clash of two flights: which one wins, by how much, and what each side suffers. Damage is one
 * point per point of margin, so a narrow win stings and a wide one decides a duel; Thorn adds its
 * pierce to the winner's blow.
 *
 * `read` is what the player is told about the Court's hand (its intent panel names the suit it
 * hoards). A flight that leads the suit smothering the Court's hoard is the answer the panel asks
 * for, and it takes a bigger counter bonus than the wheel's ordinary +3: reading the Court and
 * answering it is the game's central decision, so it is worth more than a lucky sum.
 */
export function clash(playerCards, rivalCards, hoardSuit = null) {
  const playerDrain = gloomDrain(rivalCards);
  const rivalDrain = gloomDrain(playerCards);
  const player = scoreFlight(playerCards, playerDrain);
  const rival = scoreFlight(rivalCards, rivalDrain);

  const playerSuit = dominantSuit(playerCards);
  const rivalSuit = dominantSuit(rivalCards);
  const playerCounters = playerSuit !== null && rivalSuit !== null && COUNTER[playerSuit] === rivalSuit;
  const rivalCounters = playerSuit !== null && rivalSuit !== null && COUNTER[rivalSuit] === playerSuit;
  // Leading the suit that smothers the Court's hoard: the read the intent panel is offering.
  const playerReadsHoard = hoardSuit !== null && playerSuit !== null && COUNTER[playerSuit] === hoardSuit;
  if (playerCounters) player.power += RULES.counterBonus;
  if (rivalCounters) rival.power += RULES.counterBonus;
  if (playerReadsHoard && !playerCounters) player.power += RULES.readBonus;

  const margin = player.power - rival.power;
  const winner = margin > 0 ? 'player' : margin < 0 ? 'rival' : null;
  const base = Math.min(RULES.damageCap, Math.max(1, Math.abs(margin)));
  const pierce = winner === null ? 0 : Math.min(3, suitCount(winner === 'player' ? playerCards : rivalCards, 'thorn'));
  const damage = winner === null ? 0 : Math.min(RULES.damageCap + 3, base + pierce);

  // Dew mends only the side that lost the flight: two Dew cards are a consolation, not a stacking
  // heal, so a duel cannot be nursed along forever by holding Dew.
  const mend = (cards, side) => {
    if (suitCount(cards, 'dew') < 2) return 0;
    if (winner === side) return 0;
    return RULES.dewHeal;
  };

  return {
    player,
    rival,
    playerSuit,
    rivalSuit,
    playerCounters,
    rivalCounters,
    playerReadsHoard,
    winner,
    margin,
    damage,
    playerHeal: mend(playerCards, 'player'),
    rivalHeal: mend(rivalCards, 'rival'),
  };
}

/** A short sentence naming why a clash went the way it did, for the duel log. */
export function clashWords(result) {
  if (result.winner === null) return `Even at ${result.player.power}: neither flight gives ground.`;
  const won = result.winner === 'player' ? 'You' : 'The Court';
  const by = result.winner === 'player' ? result.rival.power : result.player.power;
  const margin = Math.abs(result.margin);
  const reason = result.winner === 'player'
    ? result.playerCounters ? 'the counter wheel turns your way' : 'your flight carries the heavier sum'
    : result.rivalCounters ? 'the counter wheel turns against you' : 'their flight carries the heavier sum';
  return `${won} break through ${result.winner === 'player' ? result.player.power : result.rival.power} to ${by} (+${margin}): ${reason}.`;
}
