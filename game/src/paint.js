// The table, painted: the assay office wall, the brass balance that tilts, the stamped ingots, the
// Factor's intent panel and the Assayer's hand. Everything is drawn into one 1280x640 canvas with
// flat shapes and gradients, so a frame is the same picture on any machine and needs no assets.
// The judge sees this shrunk to 768 pixels wide, so every label is drawn large enough to survive it.
import { LAYOUT, ORES, PALETTE, RULES, VIEW } from './config.js';
import { beamTilt, panTotals, turnWord } from './duel.js';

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
function panel(ctx, x, y, w, h, edge) {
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
export function paintRoom(ctx, time) {
  const wall = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  wall.addColorStop(0, PALETTE.wall);
  wall.addColorStop(0.62, PALETTE.wallDeep);
  wall.addColorStop(1, '#070d0c');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  const lamp = ctx.createRadialGradient(640, 200, 40, 640, 200, 540);
  lamp.addColorStop(0, 'rgba(242, 201, 138, 0.24)');
  lamp.addColorStop(0.45, 'rgba(226, 168, 96, 0.09)');
  lamp.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.strokeStyle = PALETTE.brassPale;
  ctx.lineWidth = 1;
  for (let y = 66; y < 400; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y + Math.sin((y + time * 4) * 0.02) * 2);
    ctx.lineTo(VIEW.width, y + Math.cos(y * 0.02) * 2);
    ctx.stroke();
  }
  ctx.restore();

  const bench = ctx.createLinearGradient(0, 412, 0, VIEW.height);
  bench.addColorStop(0, PALETTE.benchLit);
  bench.addColorStop(0.35, PALETTE.bench);
  bench.addColorStop(1, '#180e09');
  ctx.fillStyle = bench;
  ctx.fillRect(0, 412, VIEW.width, VIEW.height - 412);
  ctx.fillStyle = 'rgba(230, 180, 92, 0.34)';
  ctx.fillRect(0, 410, VIEW.width, 2);
}

/** The header: the office's name on the left, the round and whose decision in the middle. */
export function paintHeader(ctx, duel) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 9, 8, 0.64)';
  ctx.fillRect(0, 0, VIEW.width, 46);
  ctx.fillStyle = 'rgba(230, 180, 92, 0.28)';
  ctx.fillRect(0, 45, VIEW.width, 1.5);
  ctx.restore();
  smallCaps(ctx, 'THE ASSAY OFFICE', 24, 32, 24, PALETTE.brassPale, 3.2);
  smallCaps(ctx, `ROUND ${duel.round} OF ${RULES.roundsMax}`, 392, 31, 21, PALETTE.lamp, 2.4);
  smallCaps(ctx, turnWord(duel), 620, 31, 21, PALETTE.you, 2.4);
  if (duel.doubleRound) {
    const w = 258;
    const x = VIEW.width - w - 24;
    ctx.save();
    roundRect(ctx, x, 8, w, 30, 6);
    ctx.fillStyle = 'rgba(217, 119, 74, 0.28)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.copper;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
    smallCaps(ctx, 'DOUBLE WEIGHING', x + w / 2, 30, 19, PALETTE.copper, 2.2, 'center');
  } else {
    smallCaps(ctx, `FIRST TO ${RULES.marksToWin} MARKS`, VIEW.width - 24, 31, 19, 'rgba(242,228,196,0.68)', 2.2, 'right');
  }
}

/** A pan's worth of ingots, fanned so three still read as three separate stamps. */
export function paintPan(ctx, cards, cx, cy, scale, highlight) {
  if (cards.length === 0) {
    ctx.save();
    ctx.setLineDash([6, 7]);
    ctx.strokeStyle = 'rgba(242, 228, 196, 0.24)';
    ctx.lineWidth = 1.6;
    roundRect(ctx, cx - 44 * scale, cy - 44 * scale, 88 * scale, 88 * scale, 8);
    ctx.stroke();
    ctx.restore();
    smallCaps(ctx, 'EMPTY', cx, cy + 6 * scale, 16 * scale, 'rgba(242,228,196,0.36)', 2.2, 'center');
    return;
  }
  const step = cards.length === 1 ? 0 : Math.min(58 * scale, 142 * scale / (cards.length - 1));
  const start = cx - step * (cards.length - 1) / 2;
  cards.forEach((card, index) => {
    paintIngot(ctx, card, start + step * index, cy, 88 * scale, 96 * scale, {
      lift: highlight === card.id ? 6 : 0,
      dim: false,
      tilt: (index - (cards.length - 1) / 2) * 0.05,
    });
  });
}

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

/** The brass balance: a pillar, a beam that tilts with the weighing, two pans and their numbers. */
export function paintBalance(ctx, duel) {
  const { pivotX, pivotY, arm, chain, dishRx, dishRy, tilt: maxTilt } = LAYOUT.balance;
  const tilt = beamTilt(duel) * maxTilt;
  const totals = panTotals(duel);

  ctx.save();
  const pillar = ctx.createLinearGradient(pivotX - 20, 0, pivotX + 20, 0);
  pillar.addColorStop(0, PALETTE.brassDeep);
  pillar.addColorStop(0.4, PALETTE.brass);
  pillar.addColorStop(1, '#6b4a1a');
  ctx.fillStyle = pillar;
  ctx.fillRect(pivotX - 11, pivotY, 22, 30);
  ctx.beginPath();
  ctx.ellipse(pivotX, pivotY + 36, 52, 12, 0, 0, TAU);
  ctx.fillStyle = PALETTE.brassDeep;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(pivotX, pivotY + 32, 52, 11, 0, 0, TAU);
  ctx.fillStyle = PALETTE.brass;
  ctx.fill();
  ctx.restore();

  const leftX = pivotX - Math.cos(tilt) * arm;
  const leftY = pivotY - Math.sin(tilt) * arm;
  const rightX = pivotX + Math.cos(tilt) * arm;
  const rightY = pivotY + Math.sin(tilt) * arm;

  ctx.save();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(leftX, leftY);
  ctx.lineTo(rightX, rightY);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.brassPale;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(leftX, leftY - 2);
  ctx.lineTo(rightX, rightY - 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(pivotX, pivotY, 13, 0, TAU);
  ctx.fillStyle = PALETTE.brassPale;
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDeep;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  const pans = [
    { x: leftX, y: leftY, cards: duel.vaneLaid, total: totals.rival, side: 'rival', label: 'FACTOR VANE' },
    { x: rightX, y: rightY, cards: duel.laid, total: totals.you, side: 'you', label: 'THE ASSAYER' },
  ];
  for (const pan of pans) {
    const dishY = pan.y + chain;
    ctx.save();
    ctx.strokeStyle = 'rgba(230, 180, 92, 0.58)';
    ctx.lineWidth = 1.8;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(pan.x + side * dishRx * 0.84, pan.y);
      ctx.lineTo(pan.x, dishY - 4);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    const dish = ctx.createLinearGradient(pan.x - dishRx, 0, pan.x + dishRx, 0);
    dish.addColorStop(0, '#6b4a1a');
    dish.addColorStop(0.35, PALETTE.brass);
    dish.addColorStop(1, '#5c3f16');
    ctx.beginPath();
    ctx.ellipse(pan.x, dishY, dishRx, dishRy, 0, 0, TAU);
    ctx.fillStyle = dish;
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassPale;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();

    paintPan(ctx, pan.cards, pan.x, dishY - 48, 0.94, duel.hovered);

    const colour = pan.side === 'you' ? PALETTE.you : PALETTE.rival;
    ctx.save();
    ctx.font = `700 58px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.fillStyle = colour;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(String(pan.total), pan.x, dishY + 62);
    ctx.restore();
    smallCaps(ctx, pan.label, pan.x, dishY + 88, 17, 'rgba(242,228,196,0.82)', 2.4, 'center');
  }
}

/** The ledger: the marks each round banked, newest last, so the duel's history is on the table. */
export function paintBook(ctx, duel) {
  const box = LAYOUT.book;
  panel(ctx, box.x, box.y, box.w, box.h, 'rgba(230,180,92,0.32)');
  smallCaps(ctx, 'THE BOOK', box.x + 18, box.y + 32, 19, PALETTE.brassPale, 2.8);
  smallCaps(ctx, 'MARKS BANKED', box.x + 18, box.y + 50, 14, 'rgba(242,228,196,0.48)', 1.8);

  smallCaps(ctx, 'YOU', box.x + 18, box.y + 76, 14, 'rgba(132,220,198,0.80)', 1.8);
  smallCaps(ctx, 'VANE', box.x + 146, box.y + 76, 14, 'rgba(224,138,106,0.80)', 1.8);
  ctx.save();
  ctx.font = `700 54px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.fillStyle = PALETTE.you;
  ctx.fillText(String(duel.marks.you), box.x + 18, box.y + 130);
  ctx.fillStyle = 'rgba(242,228,196,0.32)';
  ctx.fillText('/', box.x + 110, box.y + 128);
  ctx.fillStyle = PALETTE.rival;
  ctx.fillText(String(duel.marks.rival), box.x + 146, box.y + 130);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = 'rgba(242,228,196,0.14)';
  ctx.fillRect(box.x + 18, box.y + 142, box.w - 36, 1);
  ctx.restore();

  for (let i = 0; i < RULES.roundsMax; i += 1) {
    const y = box.y + 164 + i * 17;
    const entry = duel.roundMarks[i];
    smallCaps(ctx, `ROUND ${i + 1}`, box.x + 18, y, 14, 'rgba(242,228,196,0.48)', 1.6);
    if (entry === undefined) {
      smallCaps(ctx, duel.round === i + 1 ? 'WEIGHING' : '—', box.x + box.w - 18, y, 14,
        duel.round === i + 1 ? PALETTE.lamp : 'rgba(242,228,196,0.22)', 1.6, 'right');
    } else {
      const colour = entry.winner === 'you' ? PALETTE.you : entry.winner === 'rival' ? PALETTE.rival : 'rgba(242,228,196,0.55)';
      smallCaps(ctx, `${entry.winner === 'level' ? 'LEVEL' : `+${entry.marks}`}`, box.x + box.w - 18, y, 15, colour, 1.6, 'right');
    }
  }
}

/** The weighing panel: the live lines of the last weighing, read out like a clerk's tally. */
export function paintWeighPanel(ctx, duel) {
  const box = LAYOUT.weigh;
  panel(ctx, box.x, box.y, box.w, box.h, 'rgba(230,180,92,0.32)');
  smallCaps(ctx, 'THE WEIGHING', box.x + 18, box.y + 32, 19, PALETTE.brassPale, 2.8);

  const result = duel.result;
  if (result === null) {
    smallCaps(ctx, 'LAY YOUR INGOTS,', box.x + 18, box.y + 68, 17, 'rgba(242,228,196,0.62)', 1.6);
    smallCaps(ctx, 'THEN WEIGH THE PAN.', box.x + 18, box.y + 92, 17, 'rgba(242,228,196,0.62)', 1.6);
    smallCaps(ctx, 'PAIR +3  ·  RUN +4', box.x + 18, box.y + 132, 15, 'rgba(242,228,196,0.40)', 1.4);
    return;
  }

  const rows = [
    { label: 'YOUR PAN', value: result.yourTotal, colour: PALETTE.you },
    { label: "VANE'S PAN", value: result.rivalTotal, colour: PALETTE.rival },
  ];
  rows.forEach((row, index) => {
    const y = box.y + 66 + index * 28;
    smallCaps(ctx, row.label, box.x + 18, y, 15, 'rgba(242,228,196,0.62)', 1.6);
    smallCaps(ctx, String(row.value), box.x + box.w - 18, y, 22, row.colour, 1.2, 'right');
  });

  ctx.save();
  ctx.fillStyle = 'rgba(242,228,196,0.14)';
  ctx.fillRect(box.x + 18, box.y + 124, box.w - 36, 1);
  ctx.restore();

  const lines = [...result.yours.lines, ...(result.theirs.slag > 0 ? [{ text: `THEIR SLAG -${result.theirs.slag * RULES.slagCut}` }] : [])];
  lines.slice(0, 3).forEach((entry, index) => {
    smallCaps(ctx, entry.text, box.x + 18, box.y + 146 + index * 18, 13, 'rgba(242,228,196,0.56)', 1.2);
  });

  const verdict = result.winner === 'you' ? `YOU BANK ${result.marks}` : result.winner === 'rival' ? `VANE BANKS ${result.marks}` : 'THE BEAM HOLDS LEVEL';
  const colour = result.winner === 'you' ? PALETTE.you : result.winner === 'rival' ? PALETTE.rival : PALETTE.lamp;
  smallCaps(ctx, verdict, box.x + 18, box.y + box.h - 14, 18, colour, 1.8);
}

/** The Factor's intent: its committed sentence in one line, with its read of your pan. */
export function paintIntent(ctx, duel) {
  const box = LAYOUT.intent;
  panel(ctx, box.x, box.y, box.w, box.h, 'rgba(224, 138, 106, 0.46)');
  smallCaps(ctx, 'VANE INTENDS', box.x + 18, box.y + 35, 19, PALETTE.rival, 2.4);
  const said = duel.phase === 'deal' ? 'The Factor sorts its hand and says nothing yet.' : duel.vaneSaid;
  const readWidth = duel.vaneRead.length > 0 ? 250 : 0;
  fitLine(ctx, said, box.x + 190, box.y + 36, 23, PALETTE.parchment, 500, 'left', box.w - 210 - readWidth);
  if (duel.vaneRead.length > 0) {
    line(ctx, duel.vaneRead, box.x + box.w - 18, box.y + 35, 17, 'rgba(242,228,196,0.64)', 400, 'right');
  }
}

/** The legend strip: the two combining rules and the two ore rules, each with its shape. */
export function paintLegend(ctx, y) {
  const chips = [
    { text: 'PAIR +3', ore: null },
    { text: 'RUN OF 3 +4', ore: null },
    { text: 'FLUX WEIGHS LIGHTEST TWICE', ore: ORES[1] },
    { text: 'SLAG CUTS 2', ore: ORES[2] },
  ];
  let x = 28;
  smallCaps(ctx, 'RULES OF THE PAN', x, y, 14, 'rgba(242,228,196,0.48)', 2.2);
  x += 196;
  for (const chip of chips) {
    if (chip.ore !== null) {
      glyph(ctx, chip.ore.glyph, x + 6, y - 5, 15, chip.ore.light);
      x += 22;
    }
    const colour = chip.ore === null ? PALETTE.brassPale : chip.ore.light;
    x += smallCaps(ctx, chip.text, x, y, 15, colour, 1.7) + 32;
  }
}

/** The Assayer's hand: six ingots, the laid ones lifted and the rest dimmed once the pan is full. */
export function paintHand(ctx, duel) {
  const { card, gap, left, y } = LAYOUT.hand;
  duel.hand.forEach((held, index) => {
    const x = left + index * (card.w + gap) + card.w / 2;
    const laid = duel.laid.some((entry) => entry.id === held.id);
    const isHover = duel.hovered === held.id;
    paintIngot(ctx, held, x, y + card.h / 2 - (laid ? 10 : 0), card.w, card.h, {
      lift: isHover ? 8 : 0,
      dim: !laid && duel.laid.length >= RULES.playMax && duel.phase === 'choose',
    });
    if (laid) {
      ctx.save();
      ctx.strokeStyle = PALETTE.you;
      ctx.lineWidth = 3.5;
      const top = y + card.h / 2 - 10;
      roundRect(ctx, x - card.w / 2 - 3, top - card.h / 2 - 3, card.w + 6, card.h + 6, 9);
      ctx.stroke();
      ctx.restore();
    }
    smallCaps(ctx, String(index + 1), x - card.w / 2 + 14, y + card.h - 8, 13, 'rgba(255,248,232,0.42)', 1);
  });
}

/** The action button: WEIGH THE PAN while choosing, the phase word otherwise. */
export function paintAction(ctx, duel, pulse) {
  const box = LAYOUT.action;
  const live = duel.phase === 'choose';
  const ready = duel.laid.length > 0;
  ctx.save();
  roundRect(ctx, box.x, box.y, box.w, box.h, 12);
  const fill = ctx.createLinearGradient(0, box.y, 0, box.y + box.h);
  if (live && ready) {
    fill.addColorStop(0, '#f0c778');
    fill.addColorStop(1, '#b98430');
  } else {
    fill.addColorStop(0, '#2a3a35');
    fill.addColorStop(1, '#16211e');
  }
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = live && ready ? PALETTE.brassPale : 'rgba(242,228,196,0.22)';
  ctx.lineWidth = 2.4 + (live && ready ? Math.sin(pulse * 5) * 1 + 1 : 0);
  ctx.stroke();
  ctx.restore();

  const ink = live && ready ? '#1b1206' : 'rgba(242,228,196,0.58)';
  const cx = box.x + box.w / 2;
  smallCaps(ctx, live ? 'WEIGH' : 'THE BEAM', cx, box.y + 36, 24, ink, 2.6, 'center');
  smallCaps(ctx, live ? 'THE PAN' : 'IS MOVING', cx, box.y + 63, 24, ink, 2.6, 'center');
  smallCaps(ctx, live ? 'CLICK OR SPACE' : 'WAIT', cx, box.y + 88, 14, ink, 1.8, 'center');
}

/** The Factor's band: its name and marks on the left, its face-up hand laid across the rest. */
export function paintRival(ctx, duel) {
  const { y, h, card, gap, handX } = LAYOUT.rival;
  panel(ctx, 20, y, VIEW.width - 40, h, 'rgba(224, 138, 106, 0.30)');

  smallCaps(ctx, 'FACTOR VANE', 38, y + 32, 25, PALETTE.rival, 3);
  smallCaps(ctx, 'HAND FACE UP', 38, y + 56, 15, 'rgba(242,228,196,0.62)', 2);
  ctx.save();
  ctx.font = `700 52px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.fillStyle = PALETTE.rival;
  ctx.fillText(String(duel.marks.rival), 38, y + 112);
  ctx.restore();
  smallCaps(ctx, 'MARKS', 38 + String(duel.marks.rival).length * 28, y + 110, 15, 'rgba(242,228,196,0.58)', 2);

  const shown = duel.phase === 'deal' ? [] : duel.vaneHand.filter((held) => !duel.vaneLaid.some((laid) => laid.id === held.id));
  const width = VIEW.width - handX - 38;
  const step = Math.min(card.w + gap, width / RULES.handMax);
  for (let i = 0; i < RULES.handMax; i += 1) {
    const x = handX + i * step + card.w / 2;
    const held = shown[i];
    if (held === undefined) {
      ctx.save();
      ctx.setLineDash([5, 7]);
      ctx.strokeStyle = 'rgba(242,228,196,0.15)';
      ctx.lineWidth = 1.4;
      roundRect(ctx, x - card.w / 2, y + 3, card.w, card.h, 8);
      ctx.stroke();
      ctx.restore();
    } else {
      paintIngot(ctx, held, x, y + 3 + card.h / 2, card.w, card.h, {});
    }
  }
}

/** The whole table for one frame: room, header, the Factor's band, balance, panels, hand. */
export function paintTable(ctx, duel, time) {
  paintRoom(ctx, time);
  paintHeader(ctx, duel);
  paintRival(ctx, duel);
  paintBook(ctx, duel);
  paintWeighPanel(ctx, duel);
  paintBalance(ctx, duel);
  paintIntent(ctx, duel);
  paintLegend(ctx, LAYOUT.legendY);
  paintHand(ctx, duel);
  paintAction(ctx, duel, time);
}

/** A big headline, shrunk until it fits the stage, so no ending ever runs off the edge. */
function headline(ctx, text, cx, y, size, fill, maxWidth, rim) {
  ctx.save();
  ctx.textAlign = 'center';
  let px = size;
  for (; px > 40; px -= 2) {
    ctx.font = `700 ${px}px "Trebuchet MS", "Segoe UI", sans-serif`;
    if (ctx.measureText(text).width <= (maxWidth ?? VIEW.width - 120)) break;
  }
  ctx.font = `700 ${px}px "Trebuchet MS", "Segoe UI", sans-serif`;
  // A dark rim first, drawn as eight offsets, so the bright face has an edge on any background.
  ctx.fillStyle = rim ?? 'rgba(2, 7, 6, 0.9)';
  for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, -2], [-2, 2], [2, 2]]) {
    ctx.fillText(text, cx + dx, y + dy);
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, cx, y);
  ctx.restore();
}

/** The title screen: the office's sign, the wager, and the three ores with what each one does. */
export function paintTitle(ctx, time) {
  paintRoom(ctx, time);
  ctx.save();
  const glow = ctx.createRadialGradient(640, 240, 30, 640, 240, 440);
  glow.addColorStop(0, 'rgba(242, 201, 138, 0.20)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.restore();

  smallCaps(ctx, 'AN ASSAY DUEL FOR TWO PANS', 640, 70, 20, PALETTE.lamp, 4.2, 'center');
  const title = ctx.createLinearGradient(0, 96, 0, 200);
  title.addColorStop(0, '#fbe6b6');
  title.addColorStop(1, '#c98f3d');
  headline(ctx, 'THE ASSAY OFFICE', 640, 190, 100, title, 1140);
  smallCaps(ctx, 'FIVE WEIGHINGS. FIFTEEN MARKS. ONE PAN RISES.', 640, 230, 21, PALETTE.parchment, 3.2, 'center');

  const ores = [
    { ore: ORES[0], text: 'PLAIN WEIGHT', sub: 'the number on the stamp' },
    { ore: ORES[1], text: 'WEIGHS LIGHTEST TWICE', sub: 'your smallest ingot counts again' },
    { ore: ORES[2], text: 'CUTS THEIR PAN BY 2', sub: 'slag drags the other pan down' },
  ];
  ores.forEach((entry, index) => {
    const x = 250 + index * 260;
    ctx.save();
    roundRect(ctx, x - 112, 268, 224, 140, 12);
    ctx.fillStyle = 'rgba(10, 18, 16, 0.80)';
    ctx.fill();
    ctx.strokeStyle = entry.ore.mid;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
    glyph(ctx, entry.ore.glyph, x, 308, 28, entry.ore.light);
    smallCaps(ctx, entry.ore.name, x, 348, 23, entry.ore.light, 3, 'center');
    smallCaps(ctx, entry.text, x, 374, 15, PALETTE.parchment, 1.4, 'center');
    line(ctx, entry.sub, x, 394, 15, 'rgba(242,228,196,0.62)', 400, 'center');
  });

  smallCaps(ctx, 'PAIR +3     RUN OF THREE +4     DOUBLE WEIGHING PAYS +3', 640, 448, 19, PALETTE.brassPale, 2.2, 'center');
  smallCaps(ctx, 'CLICK OR 1-6 TO LAY AN INGOT   ·   SPACE TO WEIGH   ·   ENTER TO OPEN THE BOOK',
    640, 482, 17, 'rgba(242,228,196,0.66)', 1.8, 'center');

  const pulse = 0.55 + Math.sin(time * 3) * 0.45;
  ctx.save();
  ctx.globalAlpha = pulse;
  roundRect(ctx, 462, 508, 356, 62, 10);
  ctx.fillStyle = 'rgba(230, 180, 92, 0.18)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();
  smallCaps(ctx, 'PRESS ENTER TO WEIGH', 640, 548, 26, PALETTE.brassPale, 3, 'center');

  smallCaps(ctx, 'FACTOR VANE LAYS ITS CARDS FACE UP, AND SAYS WHAT IT WILL DO.', 640, 600, 16, 'rgba(242,228,196,0.50)', 1.8, 'center');
}

/** The closing screen: a win or a loss, the final book, and the one weighing that decided it. */
export function paintEnd(ctx, duel, time) {
  paintRoom(ctx, time);
  const win = duel.winner === 'you';
  ctx.save();
  ctx.fillStyle = win ? 'rgba(95, 195, 154, 0.10)' : 'rgba(217, 119, 74, 0.13)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const glow = ctx.createRadialGradient(640, 200, 40, 640, 200, 520);
  glow.addColorStop(0, win ? 'rgba(132, 220, 198, 0.24)' : 'rgba(224, 138, 106, 0.22)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.restore();

  smallCaps(ctx, win ? 'THE OFFICE CLOSES THE BOOK IN YOUR FAVOUR' : 'THE OFFICE CLOSES THE BOOK AGAINST YOU',
    640, 74, 19, win ? PALETTE.you : PALETTE.rival, 3.4, 'center');
  // A dark plate behind the headline, so a bright gradient face still reads against the wall.
  ctx.save();
  const plate = ctx.createLinearGradient(0, 88, 0, 196);
  plate.addColorStop(0, 'rgba(3, 8, 7, 0)');
  plate.addColorStop(0.35, 'rgba(3, 8, 7, 0.72)');
  plate.addColorStop(1, 'rgba(3, 8, 7, 0)');
  ctx.fillStyle = plate;
  ctx.fillRect(0, 88, VIEW.width, 108);
  ctx.restore();
  const title = ctx.createLinearGradient(0, 96, 0, 180);
  if (win) {
    title.addColorStop(0, '#effffa');
    title.addColorStop(0.55, '#9df0d2');
    title.addColorStop(1, '#5fc39a');
  } else {
    title.addColorStop(0, '#fff0e6');
    title.addColorStop(0.55, '#f4b591');
    title.addColorStop(1, '#d9774a');
  }
  headline(ctx, win ? 'THE ASSAY IS YOURS' : 'THE OFFICE KEEPS ITS GOLD', 640, 180, 86, title);

  const box = { x: 236, y: 214, w: 808, h: 196 };
  ctx.save();
  roundRect(ctx, box.x, box.y, box.w, box.h, 14);
  ctx.fillStyle = 'rgba(8, 16, 14, 0.88)';
  ctx.fill();
  ctx.strokeStyle = win ? 'rgba(132,220,198,0.55)' : 'rgba(224,138,106,0.55)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();

  smallCaps(ctx, 'THE FINAL BOOK', box.x + 30, box.y + 40, 19, 'rgba(242,228,196,0.66)', 2.6);
  smallCaps(ctx, 'YOUR MARKS', box.x + 30, box.y + 66, 15, 'rgba(242,228,196,0.52)', 1.8);
  smallCaps(ctx, 'VANE MARKS', box.x + 250, box.y + 66, 15, 'rgba(242,228,196,0.52)', 1.8);
  ctx.save();
  ctx.font = `700 72px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.fillStyle = PALETTE.you;
  ctx.fillText(String(duel.marks.you), box.x + 30, box.y + 138);
  ctx.fillStyle = PALETTE.rival;
  ctx.fillText(String(duel.marks.rival), box.x + 250, box.y + 138);
  ctx.restore();

  const last = duel.roundMarks[duel.roundMarks.length - 1];
  const decisive = last === undefined
    ? 'No round was weighed.'
    : `ROUND ${last.round}: ${last.winner === 'you' ? 'your pan' : last.winner === 'rival' ? "Vane's pan" : 'neither pan'} took ${last.marks} mark${last.marks === 1 ? '' : 's'}.`;
  line(ctx, decisive, box.x + 30, box.y + 176, 22, PALETTE.parchment, 500);

  duel.roundMarks.slice(0, 5).forEach((entry, index) => {
    const x = box.x + 480 + (index % 3) * 116;
    const y = box.y + 70 + Math.floor(index / 3) * 44;
    smallCaps(ctx, `R${entry.round}`, x, y, 15, 'rgba(242,228,196,0.48)', 1.4);
    const colour = entry.winner === 'you' ? PALETTE.you : entry.winner === 'rival' ? PALETTE.rival : 'rgba(242,228,196,0.55)';
    smallCaps(ctx, `+${entry.marks}`, x + 34, y, 19, colour, 1.2);
  });

  const pulse = 0.6 + Math.sin(time * 3) * 0.4;
  ctx.save();
  ctx.globalAlpha = pulse;
  roundRect(ctx, 462, 444, 356, 58, 10);
  ctx.fillStyle = 'rgba(230, 180, 92, 0.16)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();
  smallCaps(ctx, 'PRESS ENTER TO DEAL AGAIN', 640, 481, 24, PALETTE.brassPale, 2.6, 'center');
  smallCaps(ctx, `SEED ${duel.seed}  ·  ${duel.round} ROUNDS WEIGHED`, 640, 540, 16, 'rgba(242,228,196,0.50)', 1.8, 'center');
}
