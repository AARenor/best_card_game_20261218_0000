// The Assessor: the rival across the table. It plays by the same rules the player does, and it
// shows its hand before it acts: `readIntent` says what it means to do next, so the player can
// overtake its lead and spoil the pull. Its choice is drawn from the duel's seeded source, so the
// same seed always plays the same duel.

import { RULES } from './config.js';
import { scoreCase } from './rules.js';

/** How far ahead on life the Assessor is: it gets greedier when it is comfortable. */
function threshold(state) {
  const gap = state.rival.life - state.you.life;
  if (gap >= 5) return RULES.beatAhead + 1;
  if (gap >= 0) return RULES.beatAhead;
  if (gap >= -5) return RULES.beatEven;
  return RULES.beatBehind;
}

/**
 * What the Assessor means to do with its next move, for the intent panel: a pull at a stated lead,
 * or a card it is about to stage. Pure: it reads the table and nothing else.
 */
export function readIntent(state) {
  const mine = scoreCase(state.rival.case);
  const yours = scoreCase(state.you.case);
  const lead = mine.total - yours.total;
  const need = threshold(state);
  const full = state.rival.case.length >= RULES.caseMax;
  const answerable = yours.total > 0;
  if (full) return { kind: 'pull', lead, need, why: 'its case is full: it must pull' };
  if (answerable && lead >= need) return { kind: 'pull', lead, need, why: `it pulls at a lead of ${need}` };
  const card = chooseCard(state);
  if (card === null) return { kind: 'pull', lead, need, why: 'it has nothing left to stage' };
  return { kind: 'stage', lead, need, card, why: `it stages ${card.ink} ${card.value} to reach ${need}` };
}

/**
 * The card the Assessor stages: the one that raises its lead most, with a thumb on the scale for a
 * Bulwark while it already leads (so its lead survives the counter-pull) and a Gloss when its hand
 * is thin. Ties go to the lower value, to keep its big cards for a later pull.
 */
export function chooseCard(state) {
  const hand = state.rival.hand;
  if (hand.length === 0) return null;
  const yours = scoreCase(state.you.case).total;
  const base = scoreCase(state.rival.case);
  let best = null;
  let bestScore = -Infinity;
  for (const card of hand) {
    const after = scoreCase([...state.rival.case, card]);
    let score = after.total - base.total;
    if (card.ink === 'viridian' && base.total > yours) score += 1.5;
    if (card.ink === 'ultramarine' && hand.length <= 2) score += 1;
    if (card.ink === 'ochre') score += 0.5;
    score -= card.value * 0.05;
    if (score > bestScore) {
      bestScore = score;
      best = card;
    }
  }
  return best;
}

/**
 * The Assessor's move: 'pull' or 'stage' with the card. It never cheats: the pull is only taken
 * when the lead is really there and the player's case can answer it.
 */
export function decide(state) {
  const intent = readIntent(state);
  if (intent.kind === 'pull') return { kind: 'pull' };
  return { kind: 'stage', card: intent.card };
}

/** A short line the duel log keeps when the Assessor acts. */
export function intentLine(intent) {
  if (intent.kind === 'pull') return `The Assessor means to pull at a lead of ${intent.need}.`;
  return `The Assessor means to stage a card: it wants a lead of ${intent.need}.`;
}
