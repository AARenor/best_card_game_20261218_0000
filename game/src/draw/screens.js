// The title, the win and the loss: three screens that are the same market at three moments, so the
// contact sheet reads as one game from the first cell to the last.
import { BRASS, INK, INK_SOFT, PAPER, RIVAL, RULES, SUITS, TRIM, VIEW, YOU } from '../config.js';
import { cardBack, cardFace, cardStub } from './ticket.js';
import { display, fillRound, label, panel, paintCloth, strokeRound, tradeMark } from './felt.js';
import { wrap } from './table.js';

export function paintTitle(ctx, t) {
  paintCloth(ctx, VIEW.w, VIEW.h);
  ctx.save();
  ctx.fillStyle = 'rgba(60, 34, 12, 0.92)';
  ctx.fillRect(0, 0, VIEW.w, 96);
  ctx.fillStyle = BRASS;
  ctx.fillRect(0, 92, VIEW.w, 4);
  ctx.restore();
  display(ctx, 'THE SAFFRON LOT', 40, 70, 50, '#FFF3D8');
  label(ctx, 'a card duel at the night market', 700, 64, 20, '#E9CFA4', 'left', 400);

  // The premise, in two lines big enough to read in the small cells.
  display(ctx, 'Eighteen coins each. Nine rounds.', 60, 184, 34, INK);
  wrap(
    ctx,
    'Two spice stalls face across one board. Lay a lot of one or two cards; the higher lot takes the round and the gap is paid in coins. Spend a trade to win and its power fires.',
    60, 228, 520, 30, 22, INK, 400,
  );

  // Three sample cards fanned on the table, so the cover's own idiom is on the title too.
  const samples = [
    { suit: 'spice', value: 8 },
    { suit: 'glass', value: 5 },
    { suit: 'iron', value: 3 },
  ];
  samples.forEach((card, i) => {
    cardFace(ctx, card, 84 + i * 118, 430 + (i === 1 ? -18 : 0), 132, 184, {});
  });
  cardBack(ctx, 500, 470, 132, 184, { mark: '?' });

  // The four trades, each with its shape and its power.
  panel(ctx, 700, 130, 540, 520, '#FFF9EC');
  label(ctx, 'THE FOUR TRADES', 724, 166, 16, INK_SOFT);
  SUITS.forEach((suit, i) => {
    const y = 186 + i * 92;
    fillRound(ctx, 720, y, 500, 80, 10, suit.pale);
    strokeRound(ctx, 721, y + 1, 498, 78, 9, suit.colour, 2);
    cardStub(ctx, suit.key, 732, y + 14, 38, 52);
    label(ctx, suit.name, 786, y + 34, 26, suit.colour);
    label(ctx, suit.power, 786, y + 60, 17, INK);
    label(ctx, suit.line, 944, y + 60, 14, INK_SOFT, 'left', 400);
  });

  const pulse = 0.62 + 0.38 * Math.abs(Math.sin(t / 620));
  ctx.save();
  ctx.globalAlpha = pulse;
  fillRound(ctx, 60, 664, 470, 72, 12, TRIM);
  ctx.restore();
  strokeRound(ctx, 60, 664, 470, 72, 12, INK, 3);
  label(ctx, 'PRESS SPACE TO OPEN THE STALLS', 295, 708, 24, '#FFF3D8', 'center');
  label(ctx, 'keyboard and mouse · no network · one duel, about two minutes', 60, 776, 15, INK_SOFT, 'left', 400);
  label(ctx, `You are ${YOU.name} of ${YOU.stall}. She is ${RIVAL.name} of ${RIVAL.stall}.`, 1210, 776, 15, INK_SOFT, 'right', 400);
}

export function paintWin(ctx, duel, t) {
  paintEnding(ctx, duel, t, true);
}

export function paintLoss(ctx, duel, t) {
  paintEnding(ctx, duel, t, false);
}

function paintEnding(ctx, duel, t, won) {
  paintCloth(ctx, VIEW.w, VIEW.h);
  ctx.save();
  ctx.fillStyle = won ? 'rgba(28, 74, 52, 0.93)' : 'rgba(78, 26, 22, 0.93)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.restore();

  // The hand that decided it, laid in a fan across the top: the same tickets the table deals.
  const fan = duel.hand.slice(0, 5);
  const fanW = 96;
  const gap = 92;
  const totalW = fanW + (fan.length - 1) * gap;
  fan.forEach((card, i) => {
    const mid = (fan.length - 1) / 2;
    cardFace(ctx, card, 640 - totalW / 2 + i * gap, 44 + Math.abs(i - mid) * 10, fanW, 132, {});
  });

  const head = won ? 'THE MARKET IS YOURS' : 'THE STALL IS EMPTIED';
  display(ctx, head, 640, 236, 52, '#FFF3D8', 'center');
  label(
    ctx,
    won ? `${RIVAL.name} folds with ${Math.max(0, duel.purse.ode)} coins left` : `${RIVAL.name} keeps ${duel.purse.ode} coins to your ${Math.max(0, duel.purse.you)}`,
    640, 276, 24, '#F3DDB8', 'center', 400,
  );

  // The final purse, both sides, as numerals: the outcome is a number you can count.
  panel(ctx, 380, 300, 520, 190, '#FFF9EC');
  display(ctx, String(Math.max(0, duel.purse.you)), 470, 408, 76, '#1F6B4A', 'center');
  label(ctx, 'YOUR COINS', 470, 442, 16, INK_SOFT, 'center');
  display(ctx, String(Math.max(0, duel.purse.ode)), 810, 408, 76, '#8E2A2A', 'center');
  label(ctx, 'HER COINS', 810, 442, 16, INK_SOFT, 'center');
  display(ctx, 'vs', 640, 388, 32, INK, 'center');
  label(ctx, `after ${duel.round} of ${RULES.rounds} rounds`, 640, 474, 15, INK_SOFT, 'center', 400);

  const last = duel.log[duel.log.length - 1];
  wrap(ctx, last === undefined ? '' : last.text, 400, 528, 480, 26, 20, INK, 400);

  const pulse = 0.62 + 0.38 * Math.abs(Math.sin(t / 620));
  ctx.save();
  ctx.globalAlpha = pulse;
  fillRound(ctx, 440, 588, 400, 68, 12, won ? '#1F6B4A' : TRIM);
  ctx.restore();
  strokeRound(ctx, 440, 588, 400, 68, 12, INK, 3);
  label(ctx, won ? 'PRESS SPACE FOR A REMATCH' : 'PRESS SPACE TO TRY AGAIN', 640, 630, 23, '#FFF3D8', 'center');
  label(
    ctx,
    won ? 'Nine rounds, eighteen coins, and the Saffron Stall went home light.' : 'She read your lots. Take the trade she cannot answer.',
    640, 706, 17, '#F3DDB8', 'center', 400,
  );
}
