// The table itself: the header, the Factor's face-up band, the book of marks, the weighing tally, the
// brass balance with its two pans, the intent line, the rules strip and the Assayer's hand. Each band
// is one function, so the table reads as the pieces it is made of.
import { LAYOUT, ORES, PALETTE, RULES, VIEW } from './config.js';
import { beamTilt, panTotals, turnWord } from './duel.js';
import { fitLine, glyph, line, panel, paintRoom, smallCaps } from './brushes.js';
import { targetNumber } from './factor.js';
import { paintIngot, paintPan } from './ingots.js';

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
    ctx.fillStyle = 'rgba(217, 119, 74, 0.28)';
    ctx.strokeStyle = PALETTE.copper;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.rect(x, 8, w, 30);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    smallCaps(ctx, 'DOUBLE WEIGHING', x + w / 2, 30, 19, PALETTE.copper, 2.2, 'center');
  } else {
    smallCaps(ctx, `FIRST TO ${RULES.marksToWin} MARKS`, VIEW.width - 24, 31, 19, 'rgba(242,228,196,0.68)', 2.2, 'right');
  }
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
      ctx.strokeRect(x - card.w / 2, y + 3, card.w, card.h);
      ctx.restore();
    } else {
      paintIngot(ctx, held, x, y + 3 + card.h / 2, card.w, card.h, {});
    }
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
  ctx.ellipse(pivotX, pivotY + 36, 52, 12, 0, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.brassDeep;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(pivotX, pivotY + 32, 52, 11, 0, 0, Math.PI * 2);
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
  ctx.arc(pivotX, pivotY, 13, 0, Math.PI * 2);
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
    ctx.ellipse(pan.x, dishY, dishRx, dishRy, 0, 0, Math.PI * 2);
    ctx.fillStyle = dish;
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassPale;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();

    paintPan(ctx, pan.cards, pan.x, dishY - 52, 1.0, duel.hovered);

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

/** The Factor's intent: its committed sentence in one line, with its read of your pan. */
export function paintIntent(ctx, duel) {
  const box = LAYOUT.intent;
  panel(ctx, box.x, box.y, box.w, box.h, 'rgba(224, 138, 106, 0.46)');

  // The number to beat, set as large as the strip allows: the one figure a player must read.
  const target = targetNumber(duel);
  ctx.save();
  ctx.font = `700 34px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.fillStyle = PALETTE.rival;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'right';
  ctx.fillText(String(target), box.x + 96, box.y + 42);
  ctx.restore();
  smallCaps(ctx, 'TO BEAT', box.x + 108, box.y + 40, 16, 'rgba(255,236,206,0.92)', 1.6);

  const said = duel.phase === 'deal' ? 'The Factor sorts its hand and says nothing yet.' : duel.vaneSaid;
  const readWidth = duel.vaneRead.length > 0 ? 268 : 0;
  fitLine(ctx, said, box.x + 196, box.y + 38, 26, PALETTE.parchment, 500, 'left', box.w - 216 - readWidth);
  if (duel.vaneRead.length > 0) {
    line(ctx, duel.vaneRead, box.x + box.w - 18, box.y + 37, 17, 'rgba(242,228,196,0.70)', 400, 'right');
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
      ctx.strokeRect(x - card.w / 2 - 3, top - card.h / 2 - 3, card.w + 6, card.h + 6);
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
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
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

/** The whole table for one frame: room, header, the Factor's band, balance, panels, hand. */
export function paintTable(ctx, duel, time) {
  paintRoom(ctx, time, VIEW);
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
