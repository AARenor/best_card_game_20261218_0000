// The table screen: felt, header, rival panel, intent read, arena, actions, hand and legend.
import { FONT, LAYOUT, PALETTE, RIVAL, RULES, SUITS, SUIT_BY_KEY, VIEW } from './config.js';
import { PHASE } from './duel.js';
import { weighPull, vaneRange } from './cards.js';
import {
  cardBack, cardFace, drop, dropRow, floater, key, label, panel, roundRect, stamp, write,
} from './brushes.js';

// Deep felt with grain and a vignette.
export function paintFelt(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, PALETTE.feltTop);
  g.addColorStop(0.55, PALETTE.feltMid);
  g.addColorStop(1, PALETTE.feltLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  ctx.save();
  ctx.globalAlpha = 0.045;
  ctx.strokeStyle = PALETTE.brass;
  for (let i = 0; i < 220; i += 1) {
    const x = (i * 977) % VIEW.w;
    const y = (i * 613) % VIEW.h;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 30 + (i % 7) * 9, y + ((i % 5) - 2) * 2);
    ctx.stroke();
  }
  ctx.restore();

  const v = ctx.createRadialGradient(VIEW.w / 2, VIEW.h * 0.45, 180, VIEW.w / 2, VIEW.h * 0.45, 760);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

// Inset felt panel used for the arena and other recessed plates.
export function feltPanel(ctx, x, y, w, h, radius = 12) {
  panel(ctx, x, y, w, h, PALETTE.inset, PALETTE.insetEdge, radius, 1.5);
  ctx.save();
  roundRect(ctx, x + 3, y + 3, w - 6, h - 6, radius - 3);
  ctx.clip();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(0,0,0,0.28)');
  g.addColorStop(1, 'rgba(0,0,0,0.05)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

// Title, lit suit pill, round pill and deck counts.
export function paintHeader(ctx, duel) {
  const lit = SUIT_BY_KEY[duel.litSuit];
  write(ctx, 'DRY WELL', 26, 54, { font: FONT.display, size: 30, colour: PALETTE.light, weight: '700', spacing: 3 });
  write(ctx, 'a card duel at an empty well', 26 + 176, 52, { size: 12, colour: PALETTE.dim, spacing: 0.6 });

  const pills = [];
  pills.push({ w: 214, draw: (x, y, w, h) => {
    write(ctx, lit.glyph, x + 14, y + h / 2, { size: 22, colour: lit.colour, baseline: 'middle' });
    write(ctx, lit.name, x + 42, y + h / 2 - 1, { size: 15, colour: PALETTE.light, baseline: 'middle', weight: '700', spacing: 1 });
    write(ctx, '+2 a card', x + w - 14, y + h / 2, { size: 12, colour: lit.colour, align: 'right', baseline: 'middle' });
  } });
  pills.push({ w: 168, draw: (x, y, w, h) => {
    label(ctx, 'ROUND', x + 14, y + h / 2 - 6, PALETTE.dim, 11);
    write(ctx, `${duel.round}`, x + 14, y + h / 2 + 12, { size: 16, colour: PALETTE.light, weight: '700' });
    write(ctx, `/ ${RULES.maxRounds}`, x + w - 14, y + h / 2 + 12, { size: 13, colour: PALETTE.dim, align: 'right' });
  } });
  pills.push({ w: 214, draw: (x, y, w, h) => {
    label(ctx, 'YOUR DECK', x + 14, y + h / 2 - 6, PALETTE.dim, 11);
    write(ctx, `${duel.you.deck.length}`, x + 14, y + h / 2 + 12, { size: 16, colour: PALETTE.light, weight: '700' });
    label(ctx, 'DISCARD', x + w - 14, y + h / 2 - 6, PALETTE.dim, 11, 'right');
    write(ctx, `${duel.you.discard.length}`, x + w - 14, y + h / 2 + 12, { size: 16, colour: PALETTE.light, align: 'right', weight: '700' });
  } });

  let x = VIEW.w - 24;
  for (let i = pills.length - 1; i >= 0; i -= 1) {
    const p = pills[i];
    x -= p.w;
    panel(ctx, x, 20, p.w, 42, 'rgba(18,60,58,0.72)', PALETTE.darkEdge, 21, 1);
    p.draw(x, 20, p.w, 42);
    x -= 10;
  }
}

// Vesper's dark panel: sigil, name, subtitle, drops, water numeral and counts.
export function paintRival(ctx, duel) {
  const { x, y, w, h } = LAYOUT.rival;
  panel(ctx, x, y, w, h, PALETTE.dark, PALETTE.darkEdge, 12, 1.5);

  const cx = x + 46;
  const cy = y + 52;
  ctx.save();
  ctx.strokeStyle = 'rgba(224,168,46,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 30, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22);
    ctx.lineTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34);
    ctx.stroke();
  }
  ctx.restore();
  drop(ctx, cx, cy, 12, true, 'rgba(63,182,203,0.9)');

  write(ctx, RIVAL.name, x + 92, y + 40, { font: FONT.display, size: 26, colour: PALETTE.light, weight: '700', spacing: 3 });
  write(ctx, RIVAL.subtitle, x + 92, y + 60, { size: 12, colour: PALETTE.dim });

  const chips = [
    { t: 'HAND', v: duel.vane.hand.length + duel.vane.laid.length },
    { t: 'DECK', v: duel.vane.deck.length },
  ];
  chips.forEach((c, i) => {
    const cw = 84;
    const cxp = x + w - 14 - cw - i * (cw + 8);
    panel(ctx, cxp, y + 20, cw, 34, 'rgba(0,0,0,0.22)', 'rgba(46,85,81,0.9)', 6, 1);
    label(ctx, c.t, cxp + 8, y + 32, PALETTE.dim, 10);
    write(ctx, `${c.v}`, cxp + cw - 8, y + 46, { size: 15, colour: PALETTE.light, align: 'right', weight: '700' });
  });

  label(ctx, 'WATER', x + 26, y + 112, PALETTE.dim, 11);
  write(ctx, String(duel.vane.drops), x + 24, y + 158, { font: FONT.display, size: 54, colour: PALETTE.water, weight: '700' });
  dropRow(ctx, x + 118, y + 142, duel.vane.drops, RULES.drops, 7, 19, PALETTE.water);
  write(ctx, duel.vane.drops === 0 ? 'bone dry' : `${duel.vane.drops} drops left`, x + 118, y + 162, { size: 11, colour: PALETTE.dim });
}

// Paper intent panel: the lead, the wings, the range, and a live read of the pick.
export function paintIntent(ctx, duel) {
  const { x, y, w, h } = LAYOUT.intent;
  panel(ctx, x, y, w, h, PALETTE.paper, PALETTE.paperEdge, 12, 1.5);
  label(ctx, 'VESPER COMMITS', x + 22, y + 28, PALETTE.secondary, 11);

  const lead = duel.vane.laid[0];
  const suit = lead ? SUIT_BY_KEY[lead.suit] : SUITS[0];
  if (lead) {
    write(ctx, suit.glyph, x + 22, y + 88, { size: 40, colour: suit.colour, baseline: 'middle' });
    write(ctx, `${suit.name} ${lead.value}`, x + 66, y + 88, { font: FONT.display, size: 36, colour: PALETTE.ink, baseline: 'middle', weight: '700' });
  }
  write(ctx, '+ 1 card in the wings', x + 22, y + 118, { size: 13, colour: PALETTE.secondary });

  const picked = duel.selected.map((id) => duel.you.hand.find((c) => c.id === id)).filter(Boolean);
  const mothRead = picked.some((c) => c.suit === 'moth');
  const range = vaneRange(lead, true);
  const exact = lead ? lead.value + duel.vane.laid[1].value + RULES.wellTithe : 0;

  const px = x + 300;
  const pw = w - 322;
  panel(ctx, px, y + 14, pw, 86, PALETTE.inset, PALETTE.insetEdge, 8, 1.5);
  label(ctx, mothRead ? 'EXACT, READ BY MOTH' : 'RANGE TO BEAT', px + 18, y + 36, PALETTE.dim, 11);
  const big = mothRead ? `${exact}` : `${range.floor} – ${range.ceiling}`;
  write(ctx, big, px + 18, y + 84, { font: FONT.display, size: 52, colour: mothRead ? PALETTE.gold : PALETTE.light, weight: '700' });
  write(ctx, mothRead ? 'lead + wings + tithe' : 'lead + 4  up to  lead × 2 + 4', px + pw - 18, y + 84, { size: 12, colour: PALETTE.dim, align: 'right' });

  let read = 'No cards picked. The well waits on you.';
  if (picked.length) {
    const { total } = weighPull(picked, duel.litSuit, 2);
    if (mothRead) read = `Your pick reads ${total}. The wings are open: ${exact} to beat.`;
    else if (total >= range.ceiling) read = `Your pick reads ${total}. Above the ceiling, only a wide wing beats it.`;
    else if (total > range.floor) read = `Your pick reads ${total}. Inside the range, the wings decide it.`;
    else read = `Your pick reads ${total}. Short of the floor of ${range.floor}.`;
  }
  write(ctx, read, x + 22, y + 152, { size: 13, colour: PALETTE.ink });
  write(ctx, `lit: ${SUIT_BY_KEY[duel.litSuit].name} · +2 a card`, x + w - 22, y + 152, { size: 11, colour: PALETTE.secondary, align: 'right' });
}

// One arena card slot, either a face, a back or an empty dashed plate.
export function paintSlot(ctx, x, y, w, h, card, opts = {}) {
  const { hidden = false, empty = false, labelText = '' } = opts;
  if (empty) {
    ctx.save();
    roundRect(ctx, x, y, w, h, 9);
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(234,219,184,0.18)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
    if (labelText) write(ctx, labelText, x + w / 2, y + h / 2, { size: 11, colour: 'rgba(234,219,184,0.3)', align: 'center', baseline: 'middle' });
    return;
  }
  if (hidden) cardBack(ctx, x, y, w, h);
  else cardFace(ctx, card, x, y, w, h, { power: true });
}

// The arena: both sides' slots, the two totals and the verdict stamp.
export function paintArena(ctx, duel) {
  const { x, y, w, h } = LAYOUT.arena;
  feltPanel(ctx, x, y, w, h);
  const sw = LAYOUT.slot.w;
  const sh = LAYOUT.slot.h;
  const sy = y + 44;

  label(ctx, 'YOUR PULL', x + 36, y + 30, PALETTE.dim, 11);
  const picked = duel.selected.map((id) => duel.you.hand.find((c) => c.id === id)).filter(Boolean);
  const shown = duel.you.laid.length ? duel.you.laid : picked;
  for (let i = 0; i < 2; i += 1) {
    const sx = x + 36 + i * (sw + 12);
    if (shown[i]) paintSlot(ctx, sx, sy, sw, sh, shown[i], {});
    else paintSlot(ctx, sx, sy, sw, sh, null, { empty: true, labelText: 'OPEN' });
  }

  label(ctx, 'VESPER', x + w - 36, y + 30, PALETTE.dim, 11, 'right');
  for (let i = 0; i < 2; i += 1) {
    const sx = x + w - 36 - (2 - i) * (sw + 12) + 12;
    const card = duel.vane.laid[i];
    const hidden = i === 1 && !duel.revealed;
    if (!card) paintSlot(ctx, sx, sy, sw, sh, null, { empty: true, labelText: 'OPEN' });
    else paintSlot(ctx, sx, sy, sw, sh, card, { hidden });
  }

  const youTotal = shown.length ? weighPull(shown, duel.litSuit, 2).total : 0;
  const contest = duel.pending;
  const vaneTotal = contest ? contest.vaneTotal : null;
  write(ctx, String(youTotal), x + 400, y + 122, { font: FONT.display, size: 64, colour: PALETTE.gold, align: 'center', baseline: 'middle', weight: '700' });
  write(ctx, String(vaneTotal === null ? '?' : vaneTotal), x + w - 400, y + 122, { font: FONT.display, size: 64, colour: PALETTE.water, align: 'center', baseline: 'middle', weight: '700' });
  label(ctx, 'YOU', x + 400, y + 158, PALETTE.dim, 11, 'center');
  label(ctx, 'VESPER', x + w - 400, y + 158, PALETTE.dim, 11, 'center');

  let verdict = 'THE WELL WAITS';
  if (duel.held) verdict = 'ROUND HELD';
  else if (contest) {
    if (contest.margin > 0) verdict = 'YOU TAKE IT';
    else if (contest.margin < 0) verdict = 'VESPER TAKES IT';
    else verdict = 'DEAD HEAT';
  }
  const colour = contest && contest.margin > 0 ? PALETTE.gold : contest && contest.margin < 0 ? PALETTE.blood : PALETTE.dim;
  stamp(ctx, verdict, x + w / 2, y + 138, colour, -0.04, 14);

  for (const f of duel.floaters) {
    const fx = f.good ? x + w - 400 : x + 400;
    floater(ctx, f, fx, y + 96);
  }
}

// The two action buttons with their keycaps.
export function paintActions(ctx, duel) {
  const ready = duel.phase === PHASE.choose;
  const canLay = ready && duel.selected.length > 0;
  const buttons = [
    { r: LAYOUT.lay, title: 'LAY THE PULL', cap: 'ENTER', hot: canLay, sub: `${duel.selected.length} of ${RULES.playMax} picked` },
    { r: LAYOUT.hold, title: 'HOLD', cap: 'SPACE', hot: ready, sub: `costs ${RULES.holdCost} water, draws ${RULES.holdDraw}` },
  ];
  for (const b of buttons) {
    const { x, y, w, h } = b.r;
    panel(ctx, x, y, w, h, b.hot ? PALETTE.gold : 'rgba(18,60,58,0.6)', b.hot ? '#F0C766' : PALETTE.darkEdge, 8, 1.5);
    const ink = b.hot ? '#20261F' : 'rgba(234,219,184,0.42)';
    write(ctx, b.title, x + 18, y + 27, { size: 16, colour: ink, weight: '700', spacing: 1.4 });
    write(ctx, b.sub, x + 18, y + 44, { size: 11, colour: b.hot ? 'rgba(32,38,31,0.7)' : PALETTE.dim });
    const kw = ctx.measureText(b.cap).width;
    ctx.save();
    ctx.font = `700 11px ${FONT.mono}`;
    const capW = ctx.measureText(b.cap).width + 12;
    ctx.restore();
    key(ctx, b.cap, x + w - capW - 14, y + h / 2 - 2);
    void kw;
  }
  write(ctx, 'Click a card to pick it, click again to drop it.', LAYOUT.hold.x + LAYOUT.hold.w + 24, LAYOUT.actions.y + 34, { size: 12, colour: PALETTE.dim });
}

// The five card hand, lifted when picked.
export function paintHand(ctx, duel) {
  const { x, y, cardW, cardH, gap } = LAYOUT.hand;
  label(ctx, 'YOUR HAND', x, y - 12, PALETTE.dim, 11);
  write(ctx, `${duel.you.hand.length} cards`, x + 96, y - 12, { size: 11, colour: 'rgba(234,219,184,0.4)' });
  duel.you.hand.slice(0, 5).forEach((card, i) => {
    const cx = x + i * (cardW + gap);
    const picked = duel.selected.includes(card.id);
    cardFace(ctx, card, cx, y, cardW, cardH, {
      selected: picked, lifted: picked ? 14 : 0, dim: duel.phase !== PHASE.choose && !picked, power: true,
    });
    write(ctx, String(i + 1), cx + cardW / 2, y + cardH + 16, { size: 11, colour: 'rgba(234,219,184,0.35)', align: 'center' });
  });
}

// The legend: four suits, the pair line and the ladder line.
export function paintLegend(ctx, duel) {
  const { x, y, w, h } = LAYOUT.legend;
  panel(ctx, x, y, w, h, 'rgba(9,26,27,0.62)', PALETTE.darkEdge, 10, 1.5);
  label(ctx, 'THE FOUR SUITS', x + 16, y + 24, PALETTE.dim, 11);
  SUITS.forEach((s, i) => {
    const ry = y + 50 + i * 28;
    write(ctx, s.glyph, x + 20, ry, { size: 16, colour: s.colour, baseline: 'middle' });
    write(ctx, s.name, x + 44, ry, { size: 13, colour: PALETTE.light, baseline: 'middle', weight: '600', spacing: 1.2 });
    write(ctx, s.power, x + w - 16, ry, { size: 11, colour: PALETTE.dim, align: 'right', baseline: 'middle' });
  });
  ctx.save();
  ctx.strokeStyle = 'rgba(234,219,184,0.12)';
  ctx.beginPath();
  ctx.moveTo(x + 16, y + 168);
  ctx.lineTo(x + w - 16, y + 168);
  ctx.stroke();
  ctx.restore();
  write(ctx, 'PAIR', x + 16, y + 188, { size: 12, colour: PALETTE.gold, weight: '700', spacing: 1.2 });
  write(ctx, 'same suit pays +3, IRON +5', x + 66, y + 188, { size: 11, colour: PALETTE.dim });
  write(ctx, 'LADDER', x + 16, y + 208, { size: 12, colour: PALETTE.gold, weight: '700', spacing: 1.2 });
  write(ctx, 'values one apart pays +2', x + 78, y + 208, { size: 11, colour: PALETTE.dim });
}

// The single line log at the foot of the table.
export function paintLog(ctx, duel) {
  const line = duel.log[duel.log.length - 1] || 'The well is dry. Vesper waits with two cards.';
  write(ctx, line, LAYOUT.log.x, LAYOUT.log.y, { size: 12, colour: 'rgba(234,219,184,0.55)' });
  write(ctx, 'DRY WELL · 12 rounds · 10 drops', VIEW.w - 24, LAYOUT.log.y, { size: 11, colour: 'rgba(234,219,184,0.28)', align: 'right' });
}

// Paints the whole table for the current duel state.
export function paintTable(ctx, duel) {
  paintFelt(ctx);
  paintHeader(ctx, duel);
  paintRival(ctx, duel);
  paintIntent(ctx, duel);
  paintArena(ctx, duel);
  paintActions(ctx, duel);
  paintHand(ctx, duel);
  paintLegend(ctx, duel);
  paintLog(ctx, duel);
}
