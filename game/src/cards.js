// The drawing primitives the table and the screens share: rounded panels, the four suit glyphs as
// vector shapes (so a suit is told apart by shape as well as colour, never by text alone), a card
// face with its big value and its printed name, a card back, and the small text helpers.
import { CARDS, PALETTE, SUITS } from './config.js';
import { SUIT_BY_ID } from './deck.js';

/** A rounded rectangle path, filled and stroked by the caller. */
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

/** A dark panel with a gold edge: the table's one container shape. */
export function panel(ctx, rect, { fill = PALETTE.panel, edge = PALETTE.panelEdge, radius = 10, line = 1 } = {}) {
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = line;
    ctx.stroke();
  }
}

/** A small caps heading inside a panel, with a rule under it. */
export function heading(ctx, x, y, text, colour = PALETTE.gold, size = 13) {
  ctx.font = `600 ${size}px "DejaVu Sans", sans-serif`;
  ctx.fillStyle = colour;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = '2px';
  ctx.fillText(text, x, y);
  ctx.letterSpacing = '0px';
}

/** Body text, one line, aligned as asked. */
export function label(ctx, x, y, text, { size = 14, colour = PALETTE.text, align = 'left', weight = 400 } = {}) {
  ctx.font = `${weight} ${size}px "DejaVu Sans", sans-serif`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

/** A line of text wrapped to `width`, returning the y it ended at. */
export function wrapText(ctx, x, y, text, width, { size = 13, colour = PALETTE.text, weight = 400, lineHeight = 18, align = 'left' } = {}) {
  ctx.font = `${weight} ${size}px "DejaVu Sans", sans-serif`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  const words = text.split(' ');
  let line = '';
  let cursor = y;
  for (const word of words) {
    const next = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(next).width > width && line !== '') {
      ctx.fillText(line, x, cursor);
      cursor += lineHeight;
      line = word;
    } else {
      line = next;
    }
  }
  if (line !== '') ctx.fillText(line, x, cursor);
  return cursor + lineHeight;
}

/** One suit's glyph, drawn centred on (cx, cy) at `size` across: flame, hex, diamond or ring. */
export function suitGlyph(ctx, suitId, cx, cy, size, colour) {
  const half = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = colour;
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(2, size * 0.11);
  ctx.beginPath();
  if (suitId === 'ember') {
    // A flame: a teardrop with a notched waist.
    ctx.moveTo(0, -half);
    ctx.bezierCurveTo(half * 0.75, -half * 0.2, half * 0.62, half, 0, half);
    ctx.bezierCurveTo(-half * 0.62, half, -half * 0.75, -half * 0.2, 0, -half);
    ctx.fill();
    ctx.fillStyle = 'rgba(20, 10, 6, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, -half * 0.1);
    ctx.bezierCurveTo(half * 0.34, half * 0.3, half * 0.24, half * 0.86, 0, half * 0.9);
    ctx.bezierCurveTo(-half * 0.24, half * 0.86, -half * 0.34, half * 0.3, 0, -half * 0.1);
    ctx.fill();
  } else if (suitId === 'soot') {
    // A hexagon, flat top.
    for (let index = 0; index < 6; index += 1) {
      const angle = (Math.PI / 3) * index - Math.PI / 2;
      const px = Math.cos(angle) * half;
      const py = Math.sin(angle) * half;
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(12, 8, 18, 0.6)';
    ctx.beginPath();
    ctx.arc(0, 0, half * 0.36, 0, Math.PI * 2);
    ctx.fill();
  } else if (suitId === 'salt') {
    // A diamond with a bar across it.
    ctx.moveTo(0, -half);
    ctx.lineTo(half * 0.72, 0);
    ctx.lineTo(0, half);
    ctx.lineTo(-half * 0.72, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(8, 30, 40, 0.6)';
    ctx.beginPath();
    ctx.moveTo(-half * 0.42, 0);
    ctx.lineTo(half * 0.42, 0);
    ctx.stroke();
  } else {
    // A bone ring: an open circle with a notch, so it is not the hex's shape.
    ctx.arc(0, 0, half * 0.82, Math.PI * 0.18, Math.PI * 1.82);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -half * 0.82, size * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The suit's glyph at a small size, used inline in lists. */
export function suitDot(ctx, suitId, x, y, size = 14) {
  suitGlyph(ctx, suitId, x + size / 2, y, size, SUIT_BY_ID[suitId].colour);
}

/**
 * A card face, built to be read at thumbnail size: a coloured head band carrying the value huge in
 * white, the suit glyph in the body, and the printed name and the suit's role at the foot. `scale`
 * is 1 for a hand card and about 0.86 for a flight card on the table. `picked` lifts the frame to
 * gold, `glow` lights the card from behind.
 */
export function cardFace(ctx, card, x, y, w, h, { scale = 1, picked = false, dim = false, glow = 0 } = {}) {
  const suit = card.wild ? null : SUIT_BY_ID[card.suit];
  // `band` is the bright colour of the card's head, `ink` the dark colour that reads on both the
  // band and the paper: every value and every printed word is drawn in ink, never in the pale
  // colour, so a card is legible at thumbnail size whatever its suit.
  // The head band is the suit's deep colour and the value on it is near-white, which is the one
  // pairing that stays legible on all four suits at thumbnail size; the pale colour is the glyph.
  const band = card.wild ? '#8a6320' : suit.deep;
  const ink = card.wild ? '#8a6320' : suit.deep;
  const onBand = '#fff6e6';
  const colour = card.wild ? '#d8a63c' : suit.colour;
  const deep = card.wild ? '#5a3f12' : suit.ink;
  const radius = Math.max(7, 11 * scale);
  const headH = h * 0.28;
  ctx.save();
  if (glow > 0) {
    ctx.shadowColor = colour;
    ctx.shadowBlur = glow;
  }
  roundRect(ctx, x, y, w, h, radius);
  const stock = ctx.createLinearGradient(x, y, x, y + h);
  stock.addColorStop(0, dim ? '#b9ab93' : PALETTE.paper);
  stock.addColorStop(1, dim ? '#93866f' : PALETTE.paperShade);
  ctx.fillStyle = stock;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = picked ? PALETTE.gold : deep;
  ctx.lineWidth = picked ? 3.5 : 1.5;
  ctx.stroke();

  // The head band in the suit's colour, with the value on it in white.
  ctx.save();
  roundRect(ctx, x, y, w, h, radius);
  ctx.clip();
  ctx.fillStyle = band;
  ctx.fillRect(x, y, w, headH);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fillRect(x, y + headH - 2, w, 2);
  // The suit's glyph, small, in the band's right corner.
  suitGlyph(ctx, card.wild ? 'salt' : card.suit, x + w - headH * 0.54, y + headH / 2, headH * 0.6, suit ? suit.pale : '#ffe9b8');
  // The value, as big as the band holds.
  ctx.fillStyle = onBand;
  ctx.font = `700 ${Math.round(headH * 0.98)}px "DejaVu Sans", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(card.value), x + headH * 0.2, y + headH * 0.56);
  ctx.restore();

  // The suit's glyph in the body, large, on the paper.
  suitGlyph(ctx, card.wild ? 'salt' : card.suit, x + w / 2, y + headH + (h - headH) * 0.42, Math.min(w * 0.5, (h - headH) * 0.56), colour);

  // The printed rank name, and the suit's role under it.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = deep;
  ctx.font = `700 ${Math.round(13.5 * scale)}px "DejaVu Sans", sans-serif`;
  ctx.fillText(card.name.toUpperCase(), x + w / 2, y + h - 22 * scale);
  ctx.fillStyle = 'rgba(30, 20, 12, 0.7)';
  ctx.font = `600 ${Math.round(8.6 * scale)}px "DejaVu Sans", sans-serif`;
  ctx.fillText(card.wild ? 'ANY SUIT, WORTH 4' : suit.role, x + w / 2, y + h - 8 * scale);
  ctx.restore();
}

/** The back of a card: the kiln's seal on dark glass, for the Kilnmaster's unplayed hand. */
export function cardBack(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 6);
  const stock = ctx.createLinearGradient(x, y, x, y + h);
  stock.addColorStop(0, '#3a1f12');
  stock.addColorStop(1, '#20100a');
  ctx.fillStyle = stock;
  ctx.fill();
  ctx.strokeStyle = 'rgba(233, 180, 90, 0.5)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.strokeStyle = 'rgba(233, 180, 90, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, Math.min(w, h) * 0.24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  for (let index = 0; index < 4; index += 1) {
    const angle = (Math.PI / 2) * index + Math.PI / 4;
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * Math.min(w, h) * 0.36, Math.sin(angle) * Math.min(w, h) * 0.36);
  }
  ctx.stroke();
  ctx.restore();
}

/** The empty flight socket: a dashed slot on the table, numbered, so the layout reads at a glance. */
export function emptySlot(ctx, x, y, w, h, index, tone = 'rgba(233, 180, 90, 0.16)') {
  roundRect(ctx, x, y, w, h, 10);
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = tone;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(233, 180, 90, 0.28)';
  ctx.font = '600 13px "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(index + 1), x + w / 2, y + h / 2);
}

/** A horizontal bar, for life and for power, filled to `share` (0..1). */
export function bar(ctx, x, y, w, h, share, colour, track = 'rgba(255, 255, 255, 0.10)') {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = track;
  ctx.fill();
  const filled = Math.max(0, Math.min(1, share));
  if (filled > 0) {
    roundRect(ctx, x, y, Math.max(h, w * filled), h, h / 2);
    ctx.fillStyle = colour;
    ctx.fill();
  }
}

/** Card width for the hand, so the table and the input hit-testing agree. */
export const HAND_CARD = CARDS.hand;

/** The four suits, re-exported for a screen that lists them. */
export const SUIT_LIST = SUITS;
