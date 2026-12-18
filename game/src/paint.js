// The brushes: rounded panels, printed type, water bars and the card face itself. Everything the
// table and the screens draw is built from these, so a card looks the same in the hand, in a
// sluice and on the title screen, and the suit glyphs are drawn as paths so they stay crisp at any
// size and are told apart by shape as well as by colour.

import { FONT, PALETTE, SUIT } from './config.js';

/** A rounded rectangle path, the one shape every panel and card is made of. */
export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** Fills a rounded panel with an optional hairline border. */
export function panel(ctx, x, y, w, h, fill, border, radius = 10, line = 1) {
  roundRect(ctx, x, y, w, h, radius);
  if (fill !== null) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (border !== null) {
    ctx.strokeStyle = border;
    ctx.lineWidth = line;
    ctx.stroke();
  }
}

/** Text with one call: font, colour, alignment and an optional letter-spaced label. */
export function text(ctx, value, x, y, options = {}) {
  const {
    font = `600 16px ${FONT.ui}`,
    fill = PALETTE.text,
    align = 'left',
    baseline = 'alphabetic',
    alpha = 1,
    spacing = 0,
    maxWidth = 0,
  } = options;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = font;
  ctx.fillStyle = fill;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  // `maxWidth` squeezes a long line into the room it has instead of letting it run over its
  // neighbour: the duel log uses it, since a log line can be any length.
  const fit = maxWidth > 0 ? [maxWidth] : [];
  if (spacing === 0) {
    ctx.fillText(value, x, y, ...fit);
  } else {
    ctx.letterSpacing = `${spacing}px`;
    ctx.fillText(value, x, y, ...fit);
    ctx.letterSpacing = '0px';
  }
  ctx.restore();
}

/** A horizontal bar with a filled share, used for both water totals. */
export function waterBar(ctx, x, y, w, h, share, colour, back) {
  panel(ctx, x, y, w, h, back, null, h / 2);
  const filled = Math.max(0, Math.min(1, share));
  if (filled > 0) {
    panel(ctx, x, y, Math.max(h, w * filled), h, colour, null, h / 2);
  }
}

/** The suit glyph as a path: triangle, ring, square and diamond, each in its suit's colour. */
export function glyph(ctx, suit, cx, cy, size, colour) {
  const half = size / 2;
  ctx.save();
  ctx.fillStyle = colour;
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(2, size * 0.16);
  ctx.beginPath();
  if (suit.glyph === 'triangle') {
    ctx.moveTo(cx, cy - half);
    ctx.lineTo(cx + half * 0.92, cy + half * 0.7);
    ctx.lineTo(cx - half * 0.92, cy + half * 0.7);
    ctx.closePath();
    ctx.fill();
  } else if (suit.glyph === 'ring') {
    ctx.arc(cx, cy, half * 0.78, 0, Math.PI * 2);
    ctx.stroke();
  } else if (suit.glyph === 'square') {
    ctx.rect(cx - half * 0.78, cy - half * 0.78, half * 1.56, half * 1.56);
    ctx.fill();
  } else {
    ctx.moveTo(cx, cy - half);
    ctx.lineTo(cx + half * 0.8, cy);
    ctx.lineTo(cx, cy + half);
    ctx.lineTo(cx - half * 0.8, cy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * One card, face up: a paper body in the suit's pale tint, a deep suit band across the top with the
 * glyph and the suit name, the value huge in the middle, and the printed role along the bottom.
 * `scale` shrinks the type with the card so a small card is still the same design.
 */
export function cardFace(ctx, card, x, y, w, h, options = {}) {
  const { alpha = 1, highlight = 0, dim = 0, tag = null, scale = 1 } = options;
  const suit = SUIT[card.suit];
  const radius = Math.max(6, w * 0.09);
  ctx.save();
  ctx.globalAlpha = alpha;
  // The drop shadow is what makes a card sit on the felt instead of in it.
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 10 * scale;
  ctx.shadowOffsetY = 4 * scale;
  panel(ctx, x, y, w, h, PALETTE.paper, null, radius);
  ctx.shadowColor = 'transparent';
  // The suit band.
  const bandH = h * 0.28;
  ctx.save();
  roundRect(ctx, x, y, w, h, radius);
  ctx.clip();
  ctx.fillStyle = suit.deep;
  ctx.fillRect(x, y, w, bandH);
  ctx.fillStyle = suit.colour;
  ctx.fillRect(x, y + bandH - Math.max(2, h * 0.018), w, Math.max(2, h * 0.018));
  // The value, huge, on the paper.
  text(ctx, String(card.value), x + w / 2, y + h * 0.7, {
    font: `700 ${Math.round(h * 0.34)}px ${FONT.display}`,
    fill: PALETTE.ink,
    align: 'center',
  });
  // The suit name in the band, beside its glyph.
  const glyphSize = Math.max(10, h * 0.12);
  glyph(ctx, suit, x + w * 0.2, y + bandH * 0.52, glyphSize, suit.colour);
  text(ctx, suit.name, x + w * 0.36, y + bandH * 0.62, {
    font: `700 ${Math.round(h * 0.088)}px ${FONT.ui}`,
    fill: suit.colour,
    spacing: 1,
  });
  // The printed role along the foot, so a card is worth more than its number.
  text(ctx, suit.role, x + w / 2, y + h * 0.93, {
    font: `600 ${Math.round(h * 0.078)}px ${FONT.ui}`,
    fill: suit.deep,
    align: 'center',
    spacing: 1.4,
    alpha: 0.85,
  });
  ctx.restore();
  if (highlight > 0) {
    roundRect(ctx, x - 2, y - 2, w + 4, h + 4, radius + 2);
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 2 + highlight * 3;
    ctx.stroke();
  }
  if (dim > 0) {
    roundRect(ctx, x, y, w, h, radius);
    ctx.fillStyle = `rgba(5, 18, 26, ${dim * 0.6})`;
    ctx.fill();
  }
  panel(ctx, x, y, w, h, null, 'rgba(10, 26, 32, 0.55)', radius, 1.2);
  if (tag !== null) {
    const tw = Math.max(52, w * 0.52);
    panel(ctx, x + w - tw - 4, y - 11 * scale, tw, 20 * scale, PALETTE.brass, null, 5);
    text(ctx, tag, x + w - tw / 2 - 4, y + 3 * scale, {
      font: `700 ${Math.round(12 * scale)}px ${FONT.ui}`,
      fill: PALETTE.ink,
      align: 'center',
      spacing: 1.2,
    });
  }
  ctx.restore();
}

/** The back of a card: the Warden's own mark, so an unplayed card is still part of the design. */
export function cardBack(ctx, x, y, w, h, scale = 1) {
  const radius = Math.max(4, w * 0.14);
  ctx.save();
  panel(ctx, x, y, w, h, '#0a2b36', null, radius);
  ctx.save();
  roundRect(ctx, x, y, w, h, radius);
  ctx.clip();
  ctx.strokeStyle = 'rgba(224, 183, 106, 0.22)';
  ctx.lineWidth = 1;
  for (let i = -h; i < w; i += 14 * scale) {
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i + h, y + h);
    ctx.stroke();
  }
  ctx.restore();
  panel(ctx, x + w * 0.16, y + h * 0.16, w * 0.68, h * 0.68, null, 'rgba(224, 183, 106, 0.5)', radius * 0.6);
  ctx.restore();
}
