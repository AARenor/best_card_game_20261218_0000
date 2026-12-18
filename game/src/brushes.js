// The brushes: the handful of primitives every other painter draws with, so a panel, a letterspaced
// label and a glyph are one call each and no painter has to know how a rounded corner is built.

const TAU = Math.PI * 2;

/** A rounded rectangle path, the one shape every panel on the table is built from. */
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

/** Letterspaced capitals, the office's own hand: small text that still reads at thumbnail size. */
export function smallCaps(ctx, text, x, y, size, colour, spacing, align) {
  ctx.save();
  ctx.font = `600 ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.fillStyle = colour;
  ctx.textBaseline = 'alphabetic';
  const gap = spacing ?? Math.max(1, size * 0.14);
  const width = ctx.measureText(text).width + gap * Math.max(0, text.length - 1);
  let cursor = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  ctx.textAlign = 'left';
  for (const letter of text) {
    ctx.fillText(letter, cursor, y);
    cursor += ctx.measureText(letter).width + gap;
  }
  ctx.restore();
  return width;
}

/** A measured line of ordinary text, used where the sentence itself is the point. */
export function line(ctx, text, x, y, size, colour, weight, align) {
  ctx.save();
  ctx.font = `${weight ?? 500} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.fillStyle = colour;
  ctx.textAlign = align ?? 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** A sentence shrunk until it fits `maxWidth`, so a long hand never runs into the panel's edge. */
export function fitLine(ctx, text, x, y, size, colour, weight, align, maxWidth) {
  ctx.save();
  let px = size;
  for (; px > 10; px -= 0.5) {
    ctx.font = `${weight ?? 500} ${px}px "Trebuchet MS", "Segoe UI", sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) break;
  }
  ctx.font = `${weight ?? 500} ${px}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.fillStyle = colour;
  ctx.textAlign = align ?? 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** The ore's shape: a square, a ring or a triangle, drawn in the ore's own light colour. */
export function glyph(ctx, kind, x, y, size, colour) {
  ctx.save();
  ctx.fillStyle = colour;
  ctx.strokeStyle = colour;
  const half = size / 2;
  if (kind === 'square') {
    ctx.fillRect(x - half, y - half, size, size);
  } else if (kind === 'ring') {
    ctx.lineWidth = Math.max(2, size * 0.26);
    ctx.beginPath();
    ctx.arc(x, y, half - ctx.lineWidth / 2, 0, TAU);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(x, y - half);
    ctx.lineTo(x + half, y + half);
    ctx.lineTo(x - half, y + half);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** A dark panelled card on the wall, the container every block of the table sits in. */
export function panel(ctx, x, y, w, h, edge) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = 'rgba(8, 16, 14, 0.84)';
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

/** The wall behind everything: a lamp-lit assay office, its bench, and the grain of old plaster. */
export function paintRoom(ctx, time, view) {
  const wall = ctx.createLinearGradient(0, 0, 0, view.height);
  wall.addColorStop(0, '#152421');
  wall.addColorStop(0.62, '#0c1716');
  wall.addColorStop(1, '#070d0c');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, view.width, view.height);

  const lamp = ctx.createRadialGradient(640, 200, 40, 640, 200, 540);
  lamp.addColorStop(0, 'rgba(242, 201, 138, 0.24)');
  lamp.addColorStop(0.45, 'rgba(226, 168, 96, 0.09)');
  lamp.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(0, 0, view.width, view.height);

  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.strokeStyle = '#fae3ae';
  ctx.lineWidth = 1;
  for (let y = 66; y < 400; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y + Math.sin((y + time * 4) * 0.02) * 2);
    ctx.lineTo(view.width, y + Math.cos(y * 0.02) * 2);
    ctx.stroke();
  }
  ctx.restore();

  const bench = ctx.createLinearGradient(0, 412, 0, view.height);
  bench.addColorStop(0, '#45291a');
  bench.addColorStop(0.35, '#2b1a12');
  bench.addColorStop(1, '#180e09');
  ctx.fillStyle = bench;
  ctx.fillRect(0, 412, view.width, view.height - 412);
  ctx.fillStyle = 'rgba(230, 180, 92, 0.34)';
  ctx.fillRect(0, 410, view.width, 2);
}
