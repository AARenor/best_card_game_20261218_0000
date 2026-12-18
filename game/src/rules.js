// The rules of a case, kept apart from the table that draws it: what a card is worth, what each
// ink's printed role adds, which combinations pay, and how a lead becomes damage. Every function
// here is pure, so the same two cases always give the same numbers and a screenshot replays from a
// seed. A case is the row of up to four cards a side has staged.

import { INK, INKS, RULES } from './config.js';

/** The printed combinations, in the order the table lists them. */
export const COMBOS = [
  { id: 'pair', name: 'PAIR', bonus: RULES.pairBonus, note: 'two cards of one value' },
  { id: 'run', name: 'RUN', bonus: RULES.runBonus, note: 'three values in a row' },
  { id: 'bond', name: 'BOND', bonus: RULES.bondBonus, note: 'three cards of one ink' },
];

/**
 * A case scored part by part, so the table can print the sum: each card's value and what its ink
 * adds, then the combinations. `ward` is the damage this case cuts from a pull against its side.
 */
export function scoreCase(cards) {
  const parts = cards.map((card) => ({ id: card.id, ink: card.ink, base: card.value, bonus: 0, marks: [] }));
  const tally = { cinnabar: 0, viridian: 0, ultramarine: 0, ochre: 0 };
  for (const card of cards) tally[card.ink] += 1;

  // VEIN: every Cinnabar gains 1 for each Cinnabar in the case, itself included.
  for (const part of parts) {
    if (part.ink === 'cinnabar') {
      part.bonus += tally.cinnabar;
      part.marks.push('vein');
    }
  }
  // SEAL: every Ochre gives 2 to the highest other card in the case.
  for (const part of parts) {
    if (part.ink !== 'ochre') continue;
    let best = null;
    for (const other of parts) {
      if (other === part) continue;
      if (best === null || other.base + other.bonus > best.base + best.bonus) best = other;
    }
    if (best !== null) {
      best.bonus += RULES.sealBonus;
      best.marks.push('seal');
    }
  }

  const combos = combosOf(cards);
  const cardTotal = parts.reduce((sum, part) => sum + part.base + part.bonus, 0);
  const comboTotal = combos.reduce((sum, combo) => sum + combo.bonus, 0);
  return {
    total: cardTotal + comboTotal,
    cardTotal,
    comboTotal,
    parts,
    combos,
    ward: tally.viridian * RULES.wardPerCard,
    inks: tally,
  };
}

/** Which of the printed combinations a case holds, each at most once. */
export function combosOf(cards) {
  const found = [];
  if (cards.length < 2) return found;
  const values = cards.map((card) => card.value).sort((a, b) => a - b);
  const seen = new Map();
  for (const value of values) seen.set(value, (seen.get(value) ?? 0) + 1);
  if ([...seen.values()].some((count) => count >= 2)) found.push(COMBOS[0]);
  if (hasRun(values)) found.push(COMBOS[1]);
  const inks = new Map();
  for (const card of cards) inks.set(card.ink, (inks.get(card.ink) ?? 0) + 1);
  if ([...inks.values()].some((count) => count >= 3)) found.push(COMBOS[2]);
  return found;
}

/** True when three of the values are consecutive, ignoring repeats. */
function hasRun(values) {
  const distinct = [...new Set(values)];
  for (let i = 0; i + 2 < distinct.length; i += 1) {
    if (distinct[i] + 1 === distinct[i + 1] && distinct[i + 1] + 1 === distinct[i + 2]) return true;
  }
  return false;
}

/** What a pull would deal: the lead, never under nothing, never over the cap, cut by the target's ward. */
export function pullDamage(lead, ward) {
  const raw = Math.min(Math.max(lead, 0), RULES.damageCap);
  return Math.max(0, raw - ward);
}

/** The lead of one case over another: positive means the first is ahead. */
export function leadOf(caseScore, otherScore) {
  return caseScore.total - otherScore.total;
}

/** The ink a card is printed in, for names and colours. */
export function inkOf(card) {
  return INK[card.ink];
}

/** A one-line name for a case, for the log: its total and the combinations it holds. */
export function describeCase(score) {
  if (score.combos.length === 0) return `${score.total}`;
  return `${score.total} (${score.combos.map((combo) => combo.name).join(' + ')})`;
}

/** Every ink with its role, for the key the table prints. */
export function inkKey() {
  return INKS.map((ink) => ({ id: ink.id, name: ink.name, role: ink.role, note: ink.note }));
}
