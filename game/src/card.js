// One card, drawn the same way in the hand, on the table and on the title fan: a paper face with a
// corner number, the cord's colour as a band and its glyph as a shape, the cord's name and the one
// word of its role. `scale` is 1 for a table card and 1.22 for a card in hand. Everything printed on
// the band is in the cord's pale ink and everything on the paper in its deep one, so each line has
// real contrast and reads when the judge's sheet shrinks it.

import { CORD, FONT, PALETTE } from './config.js';
import { glyph, label, panel, roundRect } from './draw.js';

/** The card's face, centred on `x, y`, `w` by `h` pixels, at `scale` for the type. */
export function drawCard(ctx, card, x, y, w, h, options = {}) {
  const { scale = 1, faceDown = false, glow = null, dim = false, lift = 0, selected = false } = options;
  const cord = CORD[card.cord];
  const px = x - w / 2;
  const py = y - h / 2 - lift;
  ctx.save();
  if (dim) ctx.globalAlpha = 0.62;

  // The shadow under the card, and a gold rim when it is chosen.
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  roundRect(ctx, px + 2, py + 5 + lift * 0.4, w, h, 9 * scale);
  ctx.fill();

  if (faceDown) {
    panel(ctx, px, py, w, h, PALETTE.feltLight, PALETTE.rule, 9 * scale, 1.5);
    const inner = Math.min(w, h) * 0.3;
    ctx.strokeStyle = 'rgba(143,161,150,0.5)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, px + w * 0.12, py + h * 0.1, w * 0.76, h * 0.8, 7 * scale);
    ctx.stroke();
    glyph(ctx, 'ring', x, y, inner, 'rgba(143,161,150,0.55)');
    ctx.restore();
    return;
  }

  // Paper face, with the cord's deep colour as a band across the top of the card.
  panel(ctx, px, py, w, h, PALETTE.paper, PALETTE.paperEdge, 9 * scale, 1.5);
  ctx.save();
  roundRect(ctx, px, py, w, h, 9 * scale);
  ctx.clip();
  ctx.fillStyle = cord.deep;
  ctx.fillRect(px, py, w, h * 0.46);
  ctx.fillStyle = cord.colour;
  ctx.fillRect(px, py + h * 0.46, w, 3 * scale);
  ctx.restore();

  // The number, big, in the cord's pale ink on the band.
  label(ctx, String(card.number), x, py + h * 0.3, Math.round(36 * scale), cord.pale, 'center', FONT.display, '700');
  // The cord's name across the band's foot, with its shape beside it.
  glyph(ctx, cord.glyph, px + w * 0.18, py + h * 0.4, 12 * scale, cord.pale);
  label(ctx, cord.name, px + w * 0.33, py + h * 0.43, Math.round(10.5 * scale), cord.pale, 'left', FONT.ui, '700');

  // The role word, printed on the paper, and a rule over it.
  const roleY = py + h * 0.7;
  ctx.fillStyle = PALETTE.paperShade;
  ctx.fillRect(px + w * 0.1, roleY - h * 0.1, w * 0.8, 1);
  label(ctx, cord.role, x, roleY, Math.round(13 * scale), cord.deep, 'center', FONT.ui, '700');
  label(ctx, cord.note, x, roleY + h * 0.13, Math.round(8.5 * scale), '#6c6350', 'center', FONT.ui, '400');

  // A selected card wears a gold rim; a card in the clash wears the colour of what it did.
  if (selected) {
    roundRect(ctx, px - 2, py - 2, w + 4, h + 4, 11 * scale);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  if (glow !== null) {
    roundRect(ctx, px - 2, py - 2, w + 4, h + 4, 11 * scale);
    ctx.strokeStyle = glow;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

/** A card's back, for the Keeper's hand and the deck piles. */
export function drawBack(ctx, x, y, w, h, scale = 1) {
  drawCard(ctx, { cord: 'reed', number: 0 }, x, y, w, h, { faceDown: true, scale });
}
