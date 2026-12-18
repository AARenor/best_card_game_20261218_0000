// Canvas helpers the table and the screens share: rounded boxes, rules, text at a size, and the
// four ink glyphs drawn as shapes so a suit is told apart by form and not by its name.

import { FONT, PALETTE } from './config.js';

/** A rounded rectangle path, filled and/or stroked by the caller. */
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

/** Fills a rounded box and, when `stroke` is given, rules its edge. */
export function panel(ctx, x, y, w, h, fill, stroke = null, radius = 10, line = 1) {
  roundRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke !== null) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = line;
    ctx.stroke();
  }
}

/** Text at `size` pixels, in `font`, aligned from `align` and drawn at the baseline `y`. */
export function label(ctx, text, x, y, size, colour, align = 'left', font = FONT.ui, weight = '400') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
  return ctx.measureText(text).width;
}

/** Letter-spaced capitals, the table's heading style. */
export function spaced(ctx, text, x, y, size, colour, align = 'left', font = FONT.ui, weight = '700', tracking = 2) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = colour;
  ctx.textBaseline = 'alphabetic';
  const letters = [...text];
  let width = 0;
  for (const letter of letters) width += ctx.measureText(letter).width + tracking;
  width -= tracking;
  let cursor = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  ctx.textAlign = 'left';
  for (const letter of letters) {
    ctx.fillText(letter, cursor, y);
    cursor += ctx.measureText(letter).width + tracking;
  }
  return width;
}

/** A hairline rule across the table. */
export function rule(ctx, x, y, w, colour = PALETTE.rule) {
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w, 1);
}

/**
 * One of the four ink glyphs, centred at (cx, cy), `r` from centre to tip, filled in `colour`.
 * chevron, ring, diamond, square: four silhouettes, told apart at any size.
 */
export function glyph(ctx, kind, cx, cy, r, colour) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = colour;
  ctx.strokeStyle = colour;
  if (kind === 'chevron') {
    ctx.lineWidth = Math.max(2, r * 0.34);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const dy of [-r * 0.42, r * 0.32]) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, dy + r * 0.28);
      ctx.lineTo(0, dy - r * 0.28);
      ctx.lineTo(r * 0.72, dy + r * 0.28);
      ctx.stroke();
    }
  } else if (kind === 'ring') {
    ctx.lineWidth = Math.max(2, r * 0.4);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.92);
    ctx.lineTo(r * 0.78, 0);
    ctx.lineTo(0, r * 0.92);
    ctx.lineTo(-r * 0.78, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    const s = r * 0.72;
    ctx.beginPath();
    ctx.rect(-s, -s, s * 2, s * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.rect(-s * 0.34, -s * 0.34, s * 0.68, s * 0.68);
    ctx.fill();
  }
  ctx.restore();
}

/** A horizontal bar from 0 to 1, with a soft cap. */
export function bar(ctx, x, y, w, h, share, colour, back = '#1d2430') {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = back;
  ctx.fill();
  const filled = Math.max(0, Math.min(1, share)) * w;
  if (filled > 0.5) {
    roundRect(ctx, x, y, Math.max(h, filled), h, h / 2);
    ctx.fillStyle = colour;
    ctx.fill();
  }
}

/** An arrow, used beside the lead in the proof band. */
export function arrow(ctx, x, y, size, colour) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = Math.max(2, size * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + size, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + size, y);
  ctx.lineTo(x + size * 0.62, y - size * 0.26);
  ctx.lineTo(x + size * 0.62, y + size * 0.26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Wraps `text` to `width` and draws each line from `y` down, returning the next free baseline. */
export function wrap(ctx, text, x, y, width, size, colour, font = FONT.ui, weight = '400', leading = null) {
  ctx.font = `${weight} ${size}px ${font}`;
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(next).width > width && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line !== '') lines.push(line);
  const step = leading ?? size * 1.34;
  lines.forEach((entry, index) => label(ctx, entry, x, y + index * step, size, colour, 'left', font, weight));
  return y + lines.length * step;
}

/** A soft vertical gradient over the table, so the middle of the screen sits back. */
export function vignette(ctx, w, h) {
  const shade = ctx.createRadialGradient(w / 2, h * 0.52, h * 0.18, w / 2, h * 0.52, h * 0.86);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);
}
