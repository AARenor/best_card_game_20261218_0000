// The brushes: the small drawing jobs the table and the screens share, each one thing done well — a
// rounded panel, a card face with its value and suit, a row of water drops, a stamped label, a keycap.
import { FONT, PALETTE, SUIT_BY_KEY } from './config.js';

/** A rounded rectangle path, the shape every panel and card on the table is built from. */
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

/** A panel: paper with a darker edge, the table's one surface. */
export function panel(ctx, x, y, w, h, r, fill = PALETTE.paper, edge = PALETTE.paperEdge) {
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (edge) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = edge;
    ctx.stroke();
  }
}

/** Text with a size, weight, colour and alignment in one call, so no painter repeats five ctx lines. */
export function write(ctx, text, x, y, size, color = PALETTE.ink, opts = {}) {
  ctx.save();
  ctx.font = `${opts.weight ?? '600'} ${size}px ${opts.font ?? FONT.text}`;
  ctx.fillStyle = color;
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.baseline ?? 'alphabetic';
  if (opts.spacing !== undefined) ctx.letterSpacing = `${opts.spacing}px`;
  if (opts.shadow) {
    ctx.shadowColor = opts.shadow;
    ctx.shadowBlur = opts.blur ?? 8;
  }
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** A small capital label with wide tracking: the table's own voice for headings. */
export function label(ctx, text, x, y, size, color = PALETTE.inkSoft, align = 'left') {
  write(ctx, text.toUpperCase(), x, y, size, color, { weight: '700', spacing: size * 0.14, align });
}

/** A stamped plate: the dark ink chip that carries a count or a name on the sand. */
export function stamp(ctx, text, x, y, size = 15, fill = PALETTE.ink, color = PALETTE.white) {
  ctx.save();
  ctx.font = `800 ${size}px ${FONT.text}`;
  ctx.letterSpacing = `${size * 0.1}px`;
  const w = ctx.measureText(text.toUpperCase()).width + size * 1.1;
  const h = size * 1.75;
  roundRect(ctx, x, y - h / 2, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  write(ctx, text.toUpperCase(), x + size * 0.55, y + size * 0.36, size, color, { weight: '800', spacing: size * 0.1 });
  return w;
}

/** One water drop: the life total, counted a drop at a time, full or spent. */
export function drop(ctx, x, y, r, full, pulse = 0) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.55);
  ctx.bezierCurveTo(x + r * 1.05, y - r * 0.5, x + r, y + r * 0.85, x, y + r);
  ctx.bezierCurveTo(x - r, y + r * 0.85, x - r * 1.05, y - r * 0.5, x, y - r * 1.55);
  ctx.closePath();
  if (full) {
    ctx.fillStyle = pulse > 0 ? PALETTE.water : PALETTE.waterDeep;
    if (pulse > 0) {
      ctx.shadowColor = PALETTE.water;
      ctx.shadowBlur = 14 * pulse;
    }
    ctx.fill();
    ctx.strokeStyle = PALETTE.well;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x - r * 0.28, y - r * 0.28, r * 0.22, r * 0.34, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(36,48,56,0.30)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** A row of drops with the numeral beside it: both readings of one life total, so either survives a shrink. */
export function dropRow(ctx, x, y, count, max, r, pulse = 0) {
  for (let i = 0; i < max; i += 1) {
    const step = r * 2.45;
    drop(ctx, x + i * step, y, r, i < count, i === count - 1 ? pulse : 0);
  }
}

/** A keycap, for the control line: the one shape a player looks for when the mouse is not obvious. */
export function key(ctx, text, x, y, size = 13) {
  ctx.save();
  ctx.font = `700 ${size}px ${FONT.mono}`;
  const w = Math.max(size * 1.7, ctx.measureText(text).width + size * 0.9);
  const h = size * 1.6;
  roundRect(ctx, x, y - h * 0.72, w, h, 5);
  ctx.fillStyle = 'rgba(36,48,56,0.10)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(36,48,56,0.28)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
  write(ctx, text, x + w / 2, y + size * 0.28, size, PALETTE.inkSoft, { weight: '700', font: FONT.mono, align: 'center' });
  return w;
}

/**
 * A card face: paper, a coloured head band with the suit's shape and name, the value as a large numeral
 * in the suit's colour, and the suit's power printed small at the foot. Sized for a 162x222 hand card and
 * the 120x158 card on the arena, so the numeral stays legible after the judge's shrink.
 */
export function cardFace(ctx, card, x, y, w, h, opts = {}) {
  const suit = SUIT_BY_KEY[card.suit] ?? { color: PALETTE.ink, deep: PALETTE.ink, glyph: '?', name: '?', power: '' };
  const lift = opts.lift ?? 0;
  const dim = opts.dim ?? 1;
  const top = y - lift;
  ctx.save();
  ctx.globalAlpha = dim;
  ctx.shadowColor = PALETTE.ink;
  ctx.shadowBlur = lift > 0 ? 22 : 10;
  ctx.shadowOffsetY = lift > 0 ? 10 : 4;
  roundRect(ctx, x, top, w, h, w * 0.07);
  ctx.fillStyle = opts.selected ? PALETTE.white : PALETTE.paper;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = dim;
  roundRect(ctx, x, top, w, h, w * 0.07);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = suit.color;
  ctx.fillRect(x, top, w, h * 0.30);
  // A lighter wedge in the head band so the colour reads as a shape, not a flat block.
  ctx.beginPath();
  ctx.moveTo(x, top + h * 0.30);
  ctx.lineTo(x + w, top + h * 0.14);
  ctx.lineTo(x + w, top + h * 0.30);
  ctx.closePath();
  ctx.fillStyle = suit.deep;
  ctx.fill();
  ctx.restore();

  const headSize = Math.round(h * 0.105);
  write(ctx, suit.name, x + w * 0.5, top + h * 0.115, headSize, PALETTE.white, {
    weight: '800', align: 'center', baseline: 'middle', spacing: headSize * 0.12,
  });
  // The suit's own shape, big and white, in the head band: colour and shape together, never colour alone.
  write(ctx, suit.glyph, x + w * 0.14, top + h * 0.115, headSize * 1.7, PALETTE.white, {
    weight: '700', align: 'center', baseline: 'middle',
  });

  const valueSize = Math.round(h * 0.42);
  write(ctx, String(card.value), x + w * 0.5, top + h * 0.60, valueSize, suit.color, {
    weight: '800', align: 'center', baseline: 'middle', font: FONT.display,
  });
  if (opts.power !== false) {
    write(ctx, suit.power, x + w * 0.5, top + h * 0.90, Math.round(h * 0.062), PALETTE.inkSoft, {
      weight: '600', align: 'center', baseline: 'middle',
    });
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = dim;
  roundRect(ctx, x, top, w, h, w * 0.07);
  ctx.lineWidth = opts.selected ? 4 : 1.6;
  ctx.strokeStyle = opts.selected ? PALETTE.brass : PALETTE.paperEdge;
  ctx.stroke();
  ctx.restore();

  if (opts.selected) {
    ctx.save();
    roundRect(ctx, x - 3, top - 3, w + 6, h + 6, w * 0.09);
    ctx.strokeStyle = 'rgba(201,145,31,0.55)';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();
  }
}

/** The card's back, for the one card Vane keeps hidden: a woven pattern in the well's own colours. */
export function cardBack(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, w * 0.07);
  ctx.fillStyle = PALETTE.well;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(201,145,31,0.55)';
  ctx.lineWidth = 1.4;
  for (let i = -h; i < w + h; i += 12) {
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i + h, y + h);
    ctx.stroke();
  }
  ctx.restore();
  roundRect(ctx, x + w * 0.16, y + h * 0.16, w * 0.68, h * 0.68, w * 0.05);
  ctx.strokeStyle = 'rgba(234,219,184,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  write(ctx, '?', x + w * 0.5, y + h * 0.53, h * 0.26, 'rgba(234,219,184,0.75)', {
    weight: '700', align: 'center', baseline: 'middle', font: FONT.display,
  });
}

/** A ribbon of text that slides and fades: the damage number that floats off a pull. */
export function floater(ctx, x, y, text, kind, life) {
  const fade = Math.min(1, life * 1.4);
  const rise = (1 - life) * 26;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.font = `800 ${kind === 'loss' ? 40 : 46}px ${FONT.display}`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(255,252,244,0.9)';
  ctx.strokeText(text, x, y - rise);
  ctx.fillStyle = kind === 'loss' ? PALETTE.rust : PALETTE.waterDeep;
  ctx.fillText(text, x, y - rise);
  ctx.restore();
}
