// The Keeper's mind: it commits a card face-up before you choose, so its turn is a promise you can
// answer. It reads the powers you have spent, expects your next card to look like them, and spends
// the cheapest card that beats that expectation. When it is comfortably ahead it banks a Stone and
// lets the bank grow; when it is behind it spends its biggest card.

import { RULES } from './config.js';
import { cardPower } from './rules.js';

/** What the Keeper expects your next card to be worth: the mean of the powers you have played. */
export function readYou(state) {
  const played = state.you.spent.map((card) => cardPower(card, 0));
  if (played.length === 0) return 5;
  const total = played.reduce((sum, value) => sum + value, 0);
  return Math.max(2, Math.min(10, Math.round(total / played.length)));
}

/** Every card in the Keeper's hand, strongest last, with the power it would fight at. */
function ranked(state) {
  return state.keeper.hand
    .map((card) => ({ card, power: cardPower(card, state.keeper.bank) }))
    .sort((a, b) => a.power - b.power);
}

/**
 * The Keeper's move for this bell: `{card, bank}`. It never looks at your hand, only at what you
 * have shown it and at the two roots, so a good read of its habits is a real advantage.
 */
export function chooseMove(state) {
  const hand = ranked(state);
  if (hand.length === 0) return { card: null, bank: false };
  const expect = readYou(state);
  const behind = state.keeper.root < state.you.root;
  const ahead = state.keeper.root - state.you.root >= 8;
  const canBank = state.keeper.bank < RULES.bankMax;

  // Behind, it wants the bell badly: the strongest card it holds, no banking.
  if (behind && state.keeper.root <= 10) {
    const best = hand[hand.length - 1];
    return { card: best.card, bank: false };
  }

  // Comfortably ahead, it banks its weakest Stone to make every later Stone bigger, if it has one.
  if (ahead && canBank) {
    const stone = hand.find((entry) => entry.card.cord === 'stone');
    if (stone !== undefined && stone.power <= expect) return { card: stone.card, bank: true };
  }

  // Otherwise: the cheapest card that beats your expected card by a clear margin.
  const enough = hand.find((entry) => entry.power > expect);
  if (enough !== undefined) return { card: enough.card, bank: false };

  // Nothing beats you: it throws its weakest card and keeps the strong ones for a bell it can win.
  const weakest = hand[0];
  return { card: weakest.card, bank: false };
}

/**
 * The one line the intent panel prints under its card, so its plan is readable before you answer.
 * It says what the card it has shown does, and what it read in you, never what it holds.
 */
export function intentLine(state) {
  if (state.intent === null) return 'The Keeper is choosing.';
  const expect = readYou(state);
  if (state.intentBanked) return `It banks a Stone: ${state.keeper.bank} banked, +1 to every Stone it holds.`;
  if (state.intent.cord === 'thorn') return `It means to pierce: a win here deals ${RULES.pierce} more.`;
  if (state.intent.cord === 'reed') return `It means to ward: a loss here costs you ${RULES.ward} less.`;
  if (state.intent.cord === 'lantern') return 'It means to draw: its hand grows after this bell.';
  return `It reads you at about ${expect}.`;
}

/**
 * What the Keeper's own face-up card is worth to you as a warning: the power it fights at, and
 * whether beating it needs a big card. The table prints this beside its card so a bell can be read
 * at a glance instead of counted.
 */
export function intentDanger(state) {
  if (state.intent === null) return 0;
  return cardPower(state.intent, state.keeper.bank);
}
