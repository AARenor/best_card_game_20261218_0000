// Canvas helpers the table and the screens share: rounded boxes, rules, text at a size, and the
// four cord glyphs drawn as shapes so a suit is told apart by form and not by its name.

import { FONT, PALETTE } from './config.js';

/** A rounded rectangle path, filled and/or stroked by the caller. */
export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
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

/** Text wrapped to `maxWidth`, one array entry per line, at the given size and font. */
export function wrap(ctx, text, maxWidth, size, font = FONT.ui, weight = '400') {
  ctx.font = `${weight} ${size}px ${font}`;
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(next).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

/** One of the four cord glyphs at `size`, centred on `cx, cy`, drawn in `colour`. */
export function glyph(ctx, kind, cx, cy, size, colour) {
  const half = size / 2;
  ctx.save();
  ctx.fillStyle = colour;
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(1.5, size * 0.11);
  ctx.beginPath();
  if (kind === 'triangle') {
    ctx.moveTo(cx, cy - half);
    ctx.lineTo(cx + half * 0.92, cy + half * 0.72);
    ctx.lineTo(cx - half * 0.92, cy + half * 0.72);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'ring') {
    ctx.arc(cx, cy, half * 0.86, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, half * 0.34, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'diamond') {
    ctx.moveTo(cx, cy - half);
    ctx.lineTo(cx + half * 0.78, cy);
    ctx.lineTo(cx, cy + half);
    ctx.lineTo(cx - half * 0.78, cy);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.rect(cx - half * 0.8, cy - half * 0.8, half * 1.6, half * 1.6);
    ctx.fill();
    ctx.fillStyle = colour === '#000000' ? '#ffffff' : 'rgba(8,13,12,0.62)';
    ctx.beginPath();
    ctx.rect(cx - half * 0.34, cy - half * 0.34, half * 0.68, half * 0.68);
    ctx.fill();
  }
  ctx.restore();
}

/** A soft vertical gradient inside a rectangle, from `top` to `bottom`. */
export function shade(ctx, x, y, w, h, top, bottom) {
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
}
