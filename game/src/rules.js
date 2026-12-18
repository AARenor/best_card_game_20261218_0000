// The rules of a bell, as pure functions: what a card is worth, how two cards clash, and how much
// damage the winner deals. Nothing here touches the screen or the clock, so the same numbers are
// used by the Keeper's own search, by the pilot that stages the screenshots and by the table.

import { RULES } from './config.js';

/** The power a card prints, plus the bonus a Stone card takes from the cards its owner has banked. */
export function cardPower(card, banked = 0) {
  if (card === null || card === undefined) return 0;
  const bonus = card.cord === 'stone' ? banked * RULES.stonePerBank : 0;
  return card.number + bonus;
}

/** The damage a winning card deals before the loser's Ward is counted. */
export function strikeDamage(winnerCard, margin) {
  const pierce = winnerCard !== null && winnerCard.cord === 'thorn' ? RULES.pierce : 0;
  return Math.min(RULES.damageCap, margin + pierce);
}

/** The damage a losing card's Ward cuts off, never below zero. */
export function wardCut(loserCard) {
  return loserCard !== null && loserCard !== undefined && loserCard.cord === 'reed' ? RULES.ward : 0;
}

/**
 * One bell, resolved. `you` and `it` are the two cards (null when that side banked or passed), and
 * `banks` is how many cards each side has banked. The result names the winner, the margin, the
 * damage dealt and the two powers, so the table can print the same numbers the rules used.
 */
export function clashBell(you, it, banks) {
  const yourPower = cardPower(you, banks.you);
  const itsPower = cardPower(it, banks.keeper);
  const margin = Math.abs(yourPower - itsPower);
  const winner = yourPower > itsPower ? 'you' : itsPower > yourPower ? 'keeper' : 'tie';
  if (winner === 'tie') {
    return { winner, margin: 0, damage: 0, yourPower, itsPower, pierced: false, warded: false };
  }
  const winnerCard = winner === 'you' ? you : it;
  const loserCard = winner === 'you' ? it : you;
  const pierced = winnerCard !== null && winnerCard.cord === 'thorn';
  const cut = wardCut(loserCard);
  const raw = strikeDamage(winnerCard, margin);
  const damage = Math.max(0, raw - cut);
  return { winner, margin, damage, yourPower, itsPower, pierced, warded: cut > 0 };
}

/** True when the bell's damage ends the duel for `side`'s opponent. */
export function isLethal(damage, targetRoot) {
  return damage >= targetRoot;
}

/** The next side to act: the player always opens a bell, the Keeper always answers it. */
export function bellNumber(state) {
  return state.bell;
}

/** How the duel stands, in the one line the banner prints above the two cards. */
export function standLine(result, youName, itName) {
  if (result.winner === 'tie') return `DEAD BELL · ${youName} AND ${itName} MATCH AT ${result.yourPower}`;
  if (result.winner === 'you') {
    return `YOUR ${youName} ${result.yourPower} BEATS ${itName} ${result.itsPower} · ${result.damage} TO THE KEEPER`;
  }
  return `ITS ${itName} ${result.itsPower} BEATS ${youName} ${result.yourPower} · ${result.damage} TO YOUR ROOT`;
}
