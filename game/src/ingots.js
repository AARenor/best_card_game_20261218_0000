// The stamped ingot itself: a bevelled trapezoid with a huge cream weight, its ore's name along the
// crown and its ore's shape at the foot. One function draws it at any size, so a card in the hand, a
// card on a pan and a card in the Factor's band are the same object at three scales.
import { smallCaps, glyph } from './brushes.js';

/** One stamped ingot: a bevelled trapezoid, a huge weight, its ore's name and its ore's shape. */
export function paintIngot(ctx, card, cx, cy, w, h, opts) {
  const lift = opts?.lift ?? 0;
  const dim = opts?.dim ?? false;
  const tilt = opts?.tilt ?? 0;
  const top = h * 0.13;
  ctx.save();
  ctx.translate(cx, cy - lift);
  ctx.rotate(tilt);
  ctx.globalAlpha = dim ? 0.45 : 1;

  ctx.save();
  ctx.translate(3, 6);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.moveTo(-w / 2 + top, -h / 2);
  ctx.lineTo(w / 2 - top, -h / 2);
  ctx.lineTo(w / 2, h / 2);
  ctx.lineTo(-w / 2, h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // The stamped face: the ore's mid tone at the crown, its deep tone and then near-black at the
  // foot, so a cream numeral laid over it keeps its contrast all the way down the card.
  const body = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  body.addColorStop(0, card.mid);
  body.addColorStop(0.34, card.deep);
  body.addColorStop(1, '#0e1512');
  ctx.beginPath();
  ctx.moveTo(-w / 2 + top, -h / 2);
  ctx.lineTo(w / 2 - top, -h / 2);
  ctx.lineTo(w / 2, h / 2);
  ctx.lineTo(-w / 2, h / 2);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = card.light;
  ctx.lineWidth = Math.max(2, w * 0.019);
  ctx.stroke();

  // The top bevel: one bright strip along the crown, the light catching the stamped edge.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.moveTo(-w / 2 + top, -h / 2);
  ctx.lineTo(w / 2 - top, -h / 2);
  ctx.lineTo(w / 2 - top * 0.4, -h / 2 + h * 0.11);
  ctx.lineTo(-w / 2 + top * 0.4, -h / 2 + h * 0.11);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  smallCaps(ctx, card.name, 0, -h / 2 + h * 0.22, Math.max(11, Math.min(w * 0.145, h * 0.16)), card.light, Math.max(1, w * 0.024), 'center');

  ctx.save();
  ctx.font = `700 ${Math.round(Math.min(w * 0.72, h * 0.66))}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillText(String(card.value), 2, h * 0.11 + 3);
  ctx.fillStyle = 'rgba(255, 248, 232, 0.98)';
  ctx.fillText(String(card.value), 0, h * 0.11);
  ctx.restore();

  glyph(ctx, card.glyph, -w * 0.31, h * 0.29, Math.max(10, w * 0.14), card.light);
  ctx.restore();
}

/** A pan's worth of ingots, fanned so three still read as three separate stamps. */
export function paintPan(ctx, cards, cx, cy, scale, highlight) {
  if (cards.length === 0) {
    ctx.save();
    ctx.setLineDash([6, 7]);
    ctx.strokeStyle = 'rgba(242, 228, 196, 0.24)';
    ctx.lineWidth = 1.6;
    const half = 44 * scale;
    ctx.strokeRect(cx - half, cy - half, half * 2, half * 2);
    ctx.restore();
    smallCaps(ctx, 'EMPTY', cx, cy + 6 * scale, 16 * scale, 'rgba(242,228,196,0.36)', 2.2, 'center');
    return;
  }
  // Wide enough spacing that each stamp's numeral stays whole: three ingots across a pan never
  // cover each other's weight, which is the one thing a pan has to say.
  const step = cards.length === 1 ? 0 : Math.min(70 * scale, 168 * scale / (cards.length - 1));
  const start = cx - step * (cards.length - 1) / 2;
  cards.forEach((card, index) => {
    paintIngot(ctx, card, start + step * index, cy, 86 * scale, 100 * scale, {
      lift: highlight === card.id ? 6 : 0,
      dim: false,
      tilt: (index - (cards.length - 1) / 2) * 0.035,
    });
  });
}
