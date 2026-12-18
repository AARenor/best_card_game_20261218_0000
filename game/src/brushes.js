// Canvas drawing primitives: panels, text, stamps, water drops, keycaps and cards.
import { FONT, PALETTE, SUIT_BY_KEY } from './config.js';

// Rounded rectangle path, radius in px.
export function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

// Filled and edged panel.
export function panel(ctx, x, y, w, h, fill, edge, radius = 10, lineWidth = 1.5) {
  roundRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (edge) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = edge;
    ctx.stroke();
  }
}

// One call text writer: font, size, colour, alignment, spacing and an optional shadow.
export function write(ctx, text, x, y, opts = {}) {
  const {
    font = FONT.ui, size = 14, colour = PALETTE.light, align = 'left',
    baseline = 'alphabetic', spacing = 0, shadow = null, weight = '400', alpha = 1,
  } = opts;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (shadow) {
    ctx.shadowColor = shadow.colour || 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = shadow.blur ?? 6;
    ctx.shadowOffsetY = shadow.y ?? 2;
  }
  if (spacing && 'letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  ctx.fillText(text, x, y);
  ctx.restore();
}

// Small caps label used for headers and footers.
export function label(ctx, text, x, y, colour = PALETTE.dim, size = 12, align = 'left') {
  write(ctx, text.toUpperCase(), x, y, { size, colour, align, spacing: 1.6, weight: '600' });
}

// Rubber stamp: boxed, tilted, slightly transparent caps.
export function stamp(ctx, text, x, y, colour = PALETTE.blood, angle = -0.05, size = 15) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = 0.92;
  ctx.font = `700 ${size}px ${FONT.ui}`;
  const w = ctx.measureText(text).width + size * 1.4;
  roundRect(ctx, -w / 2, -size * 1.05, w, size * 2.0, 5);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = colour;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

// Water drop shape; spent drops are hollow and dim.
export function drop(ctx, x, y, size, full = true, colour = PALETTE.water) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.bezierCurveTo(x + size * 0.86, y - size * 0.15, x + size * 0.62, y + size * 0.72, x, y + size * 0.72);
  ctx.bezierCurveTo(x - size * 0.62, y + size * 0.72, x - size * 0.86, y - size * 0.15, x, y - size);
  ctx.closePath();
  if (full) {
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(234,219,184,0.28)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.restore();
}

// A row of ten drops, filled from the left.
export function dropRow(ctx, x, y, drops, total, size = 7, gap = 19, colour = PALETTE.water) {
  for (let i = 0; i < total; i += 1) {
    drop(ctx, x + i * gap, y, size, i < drops, colour);
  }
}

// Keycap with a single key name.
export function key(ctx, text, x, y, size = 11) {
  ctx.save();
  ctx.font = `700 ${size}px ${FONT.mono}`;
  const w = ctx.measureText(text).width + size * 1.1;
  const h = size * 1.85;
  panel(ctx, x, y - h / 2, w, h, '#20302F', 'rgba(234,219,184,0.42)', 4, 1);
  write(ctx, text, x + w / 2, y + 0.5, { font: FONT.mono, size, colour: PALETTE.light, align: 'center', baseline: 'middle', weight: '700' });
  ctx.restore();
  return w;
}

// A full paper card face with head band, big value and optional power line.
export function cardFace(ctx, card, x, y, w, h, opts = {}) {
  const { selected = false, lifted = 0, dim = false, power = false } = opts;
  const suit = SUIT_BY_KEY[card.suit];
  const top = y - lifted;
  ctx.save();
  ctx.globalAlpha = dim ? 0.45 : 1;
  if (selected) {
    ctx.shadowColor = 'rgba(224,168,46,0.75)';
    ctx.shadowBlur = 18;
  } else {
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
  }
  panel(ctx, x, top, w, h, PALETTE.paper, selected ? PALETTE.gold : PALETTE.paperEdge, 9, selected ? 2.5 : 1.5);
  ctx.restore();

  const band = h * 0.23;
  ctx.save();
  roundRect(ctx, x, top, w, band, 9);
  ctx.clip();
  ctx.fillStyle = suit.colour;
  ctx.fillRect(x, top, w, band);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 1, top + band);
  ctx.lineTo(x + w - 1, top + band);
  ctx.stroke();
  ctx.restore();

  write(ctx, suit.name, x + 12, top + band * 0.66, { size: Math.max(11, w * 0.082), colour: '#FBF3E1', weight: '700', spacing: 1.4 });
  write(ctx, suit.glyph, x + w - 12, top + band * 0.7, { size: Math.max(13, w * 0.13), colour: '#FBF3E1', align: 'right', baseline: 'middle' });

  write(ctx, String(card.value), x + w / 2, top + h * 0.66, {
    font: FONT.display, size: Math.min(h * 0.42, 92), colour: PALETTE.ink, align: 'center', baseline: 'middle', weight: '700',
  });

  if (power) {
    write(ctx, suit.power, x + w / 2, top + h - 14, { size: 11, colour: PALETTE.secondary, align: 'center' });
  }
  if (selected) {
    write(ctx, 'IN THE PULL', x + w / 2, top + band + 16, { size: 11, colour: suit.deep, align: 'center', weight: '700', spacing: 1.2 });
  }
}

// Card back: dark plate with the well mark.
export function cardBack(ctx, x, y, w, h) {
  panel(ctx, x, y, w, h, '#123C3A', PALETTE.darkEdge, 9, 1.5);
  ctx.save();
  roundRect(ctx, x + 7, y + 7, w - 14, h - 14, 6);
  ctx.strokeStyle = 'rgba(224,168,46,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
  write(ctx, '?', x + w / 2, y + h / 2 - 6, { font: FONT.display, size: Math.min(h * 0.42, 72), colour: 'rgba(224,168,46,0.7)', align: 'center', baseline: 'middle' });
  label(ctx, 'IN THE WINGS', x + w / 2, y + h - 14, 'rgba(234,219,184,0.5)', 11, 'center');
}

// Rising, fading damage number.
export function floater(ctx, f, x, y) {
  const t = 1 - f.life / f.max;
  const alpha = Math.max(0, 1 - t * t);
  write(ctx, f.text, x, y - t * 46, {
    font: FONT.display, size: 40, colour: f.good ? PALETTE.gold : PALETTE.blood,
    align: 'center', baseline: 'middle', alpha, shadow: { colour: 'rgba(0,0,0,0.6)', blur: 10 },
  });
}
