// One card, drawn in any of the table's poses: a big face in the hand, a small face in a case, a
// back, and a lift or tilt while it is being staged. A card always shows its value large, its ink
// as a colour and as a shape, and its role in small caps, so it reads at thumbnail size.

import { FONT, INK, PALETTE } from './config.js';
import { glyph, label, roundRect } from './draw.js';

/** The card's face: paper, an ink band, the value, the ink glyph, the role and the name. */
export function drawCard(ctx, card, x, y, w, h, options = {}) {
  const ink = INK[card.ink];
  const lift = options.lift ?? 0;
  const scale = options.scale ?? 1;
  const glow = options.glow ?? false;
  const dim = options.dim ?? false;
  const face = options.face ?? true;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2 - lift);
  ctx.scale(scale, scale);
  const left = -w / 2;
  const top = -h / 2;

  // The shadow it casts, longer as it lifts off the table.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 10 + lift * 0.7;
  ctx.shadowOffsetY = 4 + lift * 0.5;
  roundRect(ctx, left, top, w, h, w * 0.08);
  ctx.fillStyle = dim ? '#232a35' : PALETTE.paper;
  ctx.fill();
  ctx.restore();

  if (!face) {
    drawBack(ctx, left, top, w, h, ink);
    ctx.restore();
    return;
  }

  // A paper face with a fine edge, then the ink band across the top third.
  roundRect(ctx, left, top, w, h, w * 0.08);
  ctx.strokeStyle = glow ? PALETTE.gold : PALETTE.paperEdge;
  ctx.lineWidth = glow ? 2.5 : 1.2;
  ctx.stroke();

  const band = h * 0.3;
  ctx.save();
  roundRect(ctx, left, top, w, h, w * 0.08);
  ctx.clip();
  ctx.fillStyle = ink.colour;
  ctx.fillRect(left, top, w, band);
  ctx.fillStyle = ink.deep;
  ctx.fillRect(left, top + band - 3, w, 3);
  ctx.restore();

  // Value, big, top-left of the band; a small copy bottom-right, as a card's corners carry it.
  label(ctx, String(card.value), left + w * 0.1, top + band * 0.82, h * 0.23, '#ffffff', 'left', FONT.display, '700');
  label(ctx, String(card.value), left + w * 0.9, top + h * 0.96, h * 0.13, ink.colour, 'right', FONT.display, '700');

  // The ink's shape, large in the middle of the face, in its own colour at low opacity behind.
  ctx.save();
  ctx.globalAlpha = 0.2;
  glyph(ctx, ink.glyph, 0, top + band + (h - band) * 0.4, w * 0.24, ink.colour);
  ctx.restore();

  // The role in small caps, and the ink's name under it.
  label(ctx, ink.role, 0, top + band + (h - band) * 0.52, h * 0.062, ink.deep, 'center', FONT.ui, '700');
  label(ctx, ink.name, 0, top + h * 0.9, h * 0.05, ink.deep, 'center', FONT.ui, '400');

  // A Notary's mark: a small diamond at the band's right, telling a 9 or 10 apart at a glance.
  if (card.notary) {
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    const cx = left + w * 0.82;
    const cy = top + band * 0.5;
    const r = w * 0.06;
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** The back: a deep ink field, a fine double rule and the ink's glyph faint in the middle. */
function drawBack(ctx, left, top, w, h, ink) {
  roundRect(ctx, left, top, w, h, w * 0.08);
  ctx.fillStyle = '#1b2230';
  ctx.fill();
  ctx.strokeStyle = ink.deep;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  roundRect(ctx, left + w * 0.07, top + h * 0.06, w * 0.86, h * 0.88, w * 0.05);
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.save();
  ctx.globalAlpha = 0.4;
  glyph(ctx, ink.glyph, 0, 0, w * 0.2, ink.colour);
  ctx.restore();
}

/** A card's silhouette with no face, for the empty slots of a case. */
export function drawSlot(ctx, x, y, w, h, active) {
  roundRect(ctx, x, y, w, h, w * 0.08);
  ctx.fillStyle = active ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.025)';
  ctx.fill();
  ctx.setLineDash([5, 6]);
  ctx.strokeStyle = active ? 'rgba(232,196,122,0.55)' : 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.setLineDash([]);
}

/** The tiny stack a deck leaves on the table: three offset backs and a count. */
export function drawDeck(ctx, x, y, w, h, count, ink) {
  for (let i = 2; i >= 0; i -= 1) {
    const off = i * 2.5;
    roundRect(ctx, x + off, y - off, w, h, w * 0.08);
    ctx.fillStyle = i === 0 ? '#1b2230' : '#161c27';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.save();
  ctx.globalAlpha = 0.5;
  glyph(ctx, ink.glyph, x + w / 2 + 2, y + h / 2 - 2, w * 0.18, ink.colour);
  ctx.restore();
  label(ctx, String(count), x + w / 2 + 2, y + h + 18, 13, PALETTE.muted, 'center', FONT.mono);
}
