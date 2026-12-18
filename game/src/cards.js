// The card itself: a rounded parchment tile with a big value, a suit sigil drawn as a vector shape
// (never a font glyph, so it is identical everywhere), the suit's role printed at the foot, and a
// wax seal on the back. Everything here takes a context and a rect; nothing reads the duel.
import { PALETTE, SUIT_BY_KEY } from './config.js';

/** A rounded rectangle path, the one shape every panel and card is built from. */
export function roundRect(ctx, x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The four suit sigils, drawn inside a box of `size` centred on (cx, cy). */
export function drawSigil(ctx, suitKey, cx, cy, size, color) {
  const half = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, size * 0.12);
  ctx.lineJoin = 'round';
  if (suitKey === 'ember') {
    // A flame: a triangle with a notched base, so it reads as fire at any size.
    ctx.beginPath();
    ctx.moveTo(0, -half);
    ctx.lineTo(half * 0.9, half * 0.7);
    ctx.lineTo(0, half * 0.34);
    ctx.lineTo(-half * 0.9, half * 0.7);
    ctx.closePath();
    ctx.fill();
  } else if (suitKey === 'thorn') {
    // A thorn: a diamond, the shape of a cut.
    ctx.beginPath();
    ctx.moveTo(0, -half);
    ctx.lineTo(half * 0.62, 0);
    ctx.lineTo(0, half);
    ctx.lineTo(-half * 0.62, 0);
    ctx.closePath();
    ctx.fill();
  } else if (suitKey === 'dew') {
    // A drop: a circle with a point at the top.
    ctx.beginPath();
    ctx.arc(0, half * 0.28, half * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -half);
    ctx.lineTo(half * 0.46, half * 0.16);
    ctx.lineTo(-half * 0.46, half * 0.16);
    ctx.closePath();
    ctx.fill();
  } else {
    // Gloom: a hollow square, the lantern gone out.
    ctx.beginPath();
    ctx.rect(-half * 0.8, -half * 0.8, half * 1.6, half * 1.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.rect(-half * 0.26, -half * 0.26, half * 0.52, half * 0.52);
    ctx.fill();
  }
  ctx.restore();
}

/** The wax seal on a card's back: a ring with the garden's moth mark. */
export function drawSeal(ctx, cx, cy, radius) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#1d3a3b';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = PALETTE.goldDeep;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.55, cy + radius * 0.1);
  ctx.quadraticCurveTo(cx, cy - radius * 0.8, cx + radius * 0.55, cy + radius * 0.1);
  ctx.quadraticCurveTo(cx, cy + radius * 0.55, cx - radius * 0.55, cy + radius * 0.1);
  ctx.fillStyle = PALETTE.gold;
  ctx.fill();
  ctx.restore();
}

/**
 * A face-up card at (x, y) of size (w, h): parchment, a colour band across the top, the value big
 * in the top-left, the sigil centred, the suit's name and role at the foot. `opts` may carry `lift`
 * (a raised shadow), `dim` (a card not in play), `selected`, and `alpha`.
 */
export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const suit = SUIT_BY_KEY[card.suit];
  const radius = Math.max(6, w * 0.08);
  const lift = opts.lift ?? 0;
  ctx.save();
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

  // Shadow: deeper as the card lifts off the table.
  ctx.save();
  ctx.shadowColor = `rgba(0, 0, 0, ${0.45 + lift * 0.04})`;
  ctx.shadowBlur = 10 + lift * 3;
  ctx.shadowOffsetY = 4 + lift;
  roundRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = PALETTE.parchment;
  ctx.fill();
  ctx.restore();

  // The parchment's own edge, then everything that belongs on the face, clipped to the tile.
  roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, radius);
  ctx.strokeStyle = opts.selected ? PALETTE.gold : 'rgba(60, 50, 30, 0.55)';
  ctx.lineWidth = opts.selected ? 3 : 1.2;
  ctx.stroke();

  ctx.save();
  roundRect(ctx, x, y, w, h, radius);
  ctx.clip();

  const band = Math.max(13, h * 0.125);
  ctx.fillStyle = suit.color;
  ctx.fillRect(x, y, w, band);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.fillRect(x, y + band - 2.5, w, 2.5);
  // The suit's name in the band, centred: colour and word together.
  ctx.fillStyle = suit.ink;
  ctx.font = `800 ${Math.max(8, Math.round(h * 0.08))}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(suit.name.toUpperCase(), x + w / 2, y + band / 2 + 0.5);

  // The value, huge and near-black: at thumbnail size this is the number the eye must catch.
  const valueSize = Math.round(h * 0.33);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `800 ${valueSize}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(String(card.value), x + w * 0.08, y + band + valueSize * 0.84);

  // The sigil, large, to the right of the value: shape first, colour second.
  const sigilSize = Math.min(w * 0.42, h * 0.3);
  drawSigil(ctx, card.suit, x + w * 0.72, y + band + sigilSize * 0.66, sigilSize, suit.deep);

  // The role at the foot, in a tinted strip so it never fights the art.
  const foot = Math.max(15, h * 0.145);
  ctx.fillStyle = 'rgba(27, 26, 22, 0.12)';
  ctx.fillRect(x, y + h - foot, w, foot);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `700 ${Math.max(8, Math.round(h * 0.085))}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(suit.role, x + w / 2, y + h - foot / 2 + 0.5);
  ctx.restore();

  if (opts.dim) {
    ctx.save();
    roundRect(ctx, x, y, w, h, radius);
    ctx.fillStyle = 'rgba(7, 13, 15, 0.5)';
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** The back of a card: the Court's own, sealed and unreadable. */
export function drawCardBack(ctx, x, y, w, h, opts = {}) {
  const radius = Math.max(6, w * 0.08);
  ctx.save();
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  roundRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = '#12292b';
  ctx.fill();
  ctx.restore();

  roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, radius);
  ctx.strokeStyle = PALETTE.goldDeep;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.save();
  roundRect(ctx, x, y, w, h, radius);
  ctx.clip();
  ctx.strokeStyle = 'rgba(232, 199, 120, 0.16)';
  ctx.lineWidth = 1;
  const step = Math.max(10, w * 0.18);
  for (let i = -h; i < w + h; i += step) {
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i + h, y + h);
    ctx.stroke();
  }
  ctx.restore();

  drawSeal(ctx, x + w / 2, y + h / 2, Math.min(w, h) * 0.24);
  ctx.restore();
}

/** A small coloured dot with a suit sigil inside it, for legends and tallies. */
export function drawSuitChip(ctx, suitKey, cx, cy, radius) {
  const suit = SUIT_BY_KEY[suitKey];
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = suit.color;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = suit.deep;
  ctx.stroke();
  drawSigil(ctx, suitKey, cx, cy, radius * 1.05, suit.ink);
  ctx.restore();
}
