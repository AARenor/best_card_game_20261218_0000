// The brushes: the table's cloth, its panels, coins, pips and the four trade marks. Every colour
// comes from config.js, so the whole table can be re-lit from one file.
import { BRASS, CLOTH, CLOTH_DEEP, INK, INK_SOFT, PAPER, SUITS } from '../config.js';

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

export function fillRound(ctx, x, y, w, h, r, fill) {
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function strokeRound(ctx, x, y, w, h, r, stroke, width) {
  roundRect(ctx, x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
}

// A paper panel with an ink edge and a soft drop, the table's one container.
export function panel(ctx, x, y, w, h, fill) {
  ctx.save();
  ctx.shadowColor = 'rgba(60, 34, 12, 0.30)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  fillRound(ctx, x, y, w, h, 14, fill || PAPER);
  ctx.restore();
  strokeRound(ctx, x + 1.5, y + 1.5, w - 3, h - 3, 12.5, INK, 3);
}

export function label(ctx, text, x, y, size, colour, align, weight) {
  ctx.font = `${weight || 700} ${size}px "DejaVu Sans", "Liberation Sans", sans-serif`;
  ctx.fillStyle = colour || INK;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

export function display(ctx, text, x, y, size, colour, align) {
  ctx.font = `800 ${size}px Georgia, "DejaVu Serif", serif`;
  ctx.fillStyle = colour || INK;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

// The market cloth: warm canvas, a woven grain and a darker edge, so the paper panels sit on cloth.
export function paintCloth(ctx, w, h) {
  const grad = ctx.createRadialGradient(w * 0.45, h * 0.38, 80, w * 0.5, h * 0.5, w * 0.78);
  grad.addColorStop(0, '#FDF0D2');
  grad.addColorStop(0.55, CLOTH);
  grad.addColorStop(1, CLOTH_DEEP);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.globalAlpha = 0.10;
  ctx.strokeStyle = '#8C5A22';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 7) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 7) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(70, 40, 14, 0.55)';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);
  ctx.strokeStyle = 'rgba(255, 250, 235, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.restore();
}

// The four trade marks, each a different silhouette as well as a different colour.
export function tradeMark(ctx, key, x, y, r, colour) {
  const suit = SUITS.find((s) => s.key === key);
  const ink = colour || (suit === undefined ? INK : suit.colour);
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1.5, r * 0.12);
  ctx.beginPath();
  if (key === 'spice') {
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.75, -r * 0.35, r * 0.55, r * 0.45, 0, r);
    ctx.bezierCurveTo(-r * 0.55, r * 0.45, -r * 0.75, -r * 0.35, 0, -r);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 249, 236, 0.85)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.28, r * 0.16, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'silk') {
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.52, r * 0.36, r * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(Math.PI / 2);
    }
    ctx.fillStyle = '#FFF9EC';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'glass') {
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 249, 236, 0.9)';
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.3);
    ctx.lineTo(r * 0.5, r * 0.3);
    ctx.moveTo(r * 0.45, -r * 0.45);
    ctx.lineTo(-r * 0.2, r * 0.6);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-r, -r);
    ctx.lineTo(r, -r);
    ctx.lineTo(r, r);
    ctx.lineTo(-r, r);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 249, 236, 0.9)';
    ctx.lineWidth = Math.max(2, r * 0.18);
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, 0);
    ctx.lineTo(r * 0.45, 0);
    ctx.moveTo(0, -r * 0.45);
    ctx.lineTo(0, r * 0.45);
    ctx.stroke();
  }
  ctx.restore();
}

// A coin of the market, the purse's unit.
export function coin(ctx, x, y, r, bright) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = bright ? '#F2B431' : '#E3C489';
  ctx.fill();
  ctx.strokeStyle = bright ? '#8A5A05' : '#A9884F';
  ctx.lineWidth = Math.max(1.5, r * 0.18);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.52, 0, Math.PI * 2);
  ctx.strokeStyle = bright ? 'rgba(255, 246, 214, 0.85)' : 'rgba(255, 250, 235, 0.55)';
  ctx.lineWidth = Math.max(1, r * 0.14);
  ctx.stroke();
  ctx.restore();
}

// A row of coins that is also the count: ten to a row, a spent one left as a ring.
export function coinRow(ctx, x, y, total, max, r, gap) {
  for (let i = 0; i < max; i += 1) {
    const cx = x + i * (r * 2 + gap);
    if (i < total) coin(ctx, cx, y, r, true);
    else {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, y, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(90, 62, 30, 0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }
}

export function chip(ctx, text, x, y, w, h, fill, ink) {
  fillRound(ctx, x, y, w, h, h / 2, fill || BRASS);
  label(ctx, text, x + w / 2, y + h / 2 + 5, 15, ink || '#FFF9EC', 'center');
}

export { INK, INK_SOFT, PAPER, BRASS };
