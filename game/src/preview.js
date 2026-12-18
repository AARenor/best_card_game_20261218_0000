// The live reading of the table: what each side's flight is worth right now, the combo key's lit
// rows, and the one-line summary of the player's pick. Computed fresh each frame from the state, so
// a panel never prints a number the rules would not give.
import { COMBOS, RULES } from './config.js';
import { PHASE, rivalFlight, selectedCards } from './duel.js';
import { leadSuit, scoreFlight, suitName } from './rules.js';

/** One flight as the power panel prints it: the total, and the parts it is made of. */
function reading(flight, otherLead) {
  const score = scoreFlight(flight, otherLead);
  const parts = [`${score.values} from values`];
  if (score.ember > 0) parts.push(`+${score.ember} ember`);
  if (score.comboBonus > 0) parts.push(`+${score.comboBonus} shape`);
  if (score.edgeBonus > 0) parts.push(`+${score.edgeBonus} wheel`);
  return {
    cards: flight.length,
    power: score.power,
    parts,
    comboIds: score.combos.map((combo) => combo.id),
    lead: score.lead,
  };
}

/** The one-sentence price of the picked flight, for the bar under the table. */
function summary(flight, otherLead) {
  if (flight.length === 0) return '';
  const score = scoreFlight(flight, otherLead);
  const bits = [`${score.power} power`];
  if (score.combos.length > 0) bits.push(score.combos.map((combo) => combo.name.toLowerCase()).join(' + '));
  if (score.edgeBonus > 0) bits.push(`${suitName(score.lead)} answers its lead`);
  return bits.join(' · ');
}

/** Attaches the per-frame readings the table draws: both flights' worth and the combo key's rows. */
export function readTable(state) {
  const rivalNow = state.phase === PHASE.SELECT || state.phase === PHASE.REVEAL ? rivalFlight(state) : state.rival.played;
  const playerNow = state.phase === PHASE.SELECT ? selectedCards(state) : state.player.played;
  const rivalLead = leadSuit(rivalNow);
  const playerLead = leadSuit(playerNow);
  state.livePlayerScore = reading(playerNow, rivalLead);
  state.liveRivalScore = reading(rivalNow, playerLead);
  const playerRows = state.livePlayerScore.comboIds;
  // Once both flights are face up, the key lights the shapes either side is holding.
  const shown = state.phase === PHASE.SELECT || state.phase === PHASE.REVEAL
    ? playerRows
    : COMBOS.filter((combo) => playerRows.includes(combo.id) || state.liveRivalScore.comboIds.includes(combo.id)).map((combo) => combo.id);
  state.liveCombo = {
    cards: Math.max(state.livePlayerScore.cards, state.liveRivalScore.cards),
    comboIds: shown,
    summary: summary(playerNow, rivalLead),
  };
  return state;
}

/** The most a flight of three cards can be worth, for the title screen's teaser. */
export const MAX_FLIGHT = RULES.maxPlay * 7 + RULES.maxPlay + COMBOS[2].bonus + COMBOS[3].bonus + RULES.edgeBonus;
