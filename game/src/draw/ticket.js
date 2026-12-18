// One card, drawn as a paper ticket of the market: a huge numeral, the trade mark by colour and
// shape, and the trade's name. Faces are readable at a third of their size, which is the shrink
// the judge sees; the back is a stamped seal that never shows what it hides.
import { INK, PAPER, SUITS } from '../config.js';
import { display, fillRound, label, roundRect, strokeRound, tradeMark } from './felt.js';

export function cardFace(ctx, card, x, y, w, h, opts) {
  const o = opts || {};
  const suit = SUITS.find((s) => s.key === card.suit);
  const colour = suit === undefined ? INK : suit.colour;
  const pale = suit === undefined ? '#EEE4D2' : suit.pale;
  const lift = o.lift || 0;
  const top = y - lift;

  ctx.save();
  ctx.shadowColor = 'rgba(60, 34, 12, 0.38)';
  ctx.shadowBlur = 12 + lift * 0.6;
  ctx.shadowOffsetY = 6 + lift * 0.5;
  fillRound(ctx, x, top, w, h, 11, PAPER);
  ctx.restore();

  // The trade's own colour runs down the card's spine, so a hand is read by colour alone.
  ctx.save();
  roundRect(ctx, x, top, w, h, 11);
  ctx.clip();
  ctx.fillStyle = pale;
  ctx.fillRect(x, top, w, h);
  ctx.fillStyle = colour;
  ctx.fillRect(x, top, w * 0.16, h);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(x + w * 0.16, top, 2, h);
  ctx.restore();

  strokeRound(ctx, x + 1.5, top + 1.5, w - 3, h - 3, 10, INK, 2.5);

  const value = String(card.value);
  display(ctx, value, x + w * 0.58, top + h * 0.55, Math.round(h * 0.46), colour, 'center');
  tradeMark(ctx, card.suit, x + w * 0.58, top + h * 0.74, Math.round(w * 0.14), colour);
  label(ctx, suit === undefined ? '' : suit.name, x + w * 0.58, top + h * 0.90, Math.round(w * 0.11), INK, 'center');

  if (o.selected) {
    strokeRound(ctx, x - 3, top - 3, w + 6, h + 6, 13, '#D8451C', 4);
  }
  if (o.dim) {
    ctx.save();
    roundRect(ctx, x, top, w, h, 11);
    ctx.fillStyle = 'rgba(255, 249, 236, 0.55)';
    ctx.fill();
    ctx.restore();
  }
}

// The face-down card: the same paper, a wax seal, and a question mark when the rival may still press.
export function cardBack(ctx, x, y, w, h, opts) {
  const o = opts || {};
  const lift = o.lift || 0;
  const top = y - lift;
  ctx.save();
  ctx.shadowColor = 'rgba(60, 34, 12, 0.38)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 6;
  fillRound(ctx, x, top, w, h, 11, '#8E2A2A');
  ctx.restore();
  ctx.save();
  roundRect(ctx, x, top, w, h, 11);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255, 240, 220, 0.22)';
  ctx.lineWidth = 2;
  for (let i = -h; i < w; i += 14) {
    ctx.beginPath();
    ctx.moveTo(x + i, top);
    ctx.lineTo(x + i + h, top + h);
    ctx.stroke();
  }
  ctx.restore();
  strokeRound(ctx, x + 1.5, top + 1.5, w - 3, h - 3, 10, INK, 2.5);
  strokeRound(ctx, x + 7, top + 7, w - 14, h - 14, 7, 'rgba(255, 240, 220, 0.55)', 2);
  display(ctx, o.mark || '?', x + w / 2, top + h * 0.66, Math.round(h * 0.44), '#FFE9C9', 'center');
}

// A card laid small in the legend: enough to show colour and mark.
export function cardStub(ctx, suitKey, x, y, w, h) {
  const suit = SUITS.find((s) => s.key === suitKey);
  fillRound(ctx, x, y, w, h, 6, suit.pale);
  strokeRound(ctx, x + 1, y + 1, w - 2, h - 2, 5, suit.colour, 2);
  tradeMark(ctx, suitKey, x + w / 2, y + h / 2, Math.min(w, h) * 0.3, suit.colour);
}
