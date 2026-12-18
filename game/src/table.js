// The table: the one screen a player spends the duel on. A deep felt stage holds a dark rival band, a
// bright intent card, the arena where the two pulls meet, the actions, five big cards in your hand and
// the legend that explains the four trades — every number sized to survive a shrink to a thumbnail.
import { FONT, LAYOUT, PALETTE, RIVAL, RULES, SUIT_BY_KEY, SUITS, VIEW } from './config.js';
import { vaneRange, weighPull } from './cards.js';
import { PHASE } from './duel.js';
import { cardBack, cardFace, dropRow, floater, key, label, panel, roundRect, stamp, write } from './brushes.js';

/** The felt under everything: a deep well-green stage with a lamp's pool of light and a soft vignette. */
function paintFelt(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, PALETTE.feltLight);
  g.addColorStop(0.45, PALETTE.felt);
  g.addColorStop(1, '#0E2022');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 1;
  for (let y = 0; y < VIEW.h; y += 6) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 40) {
      const wob = Math.sin((x + y * 3) * 0.012) * 2.2;
      if (x === 0) ctx.moveTo(x, y + wob);
      else ctx.lineTo(x, y + wob);
    }
    ctx.stroke();
  }
  ctx.restore();

  const v = ctx.createRadialGradient(VIEW.w * 0.5, VIEW.h * 0.46, 240, VIEW.w * 0.5, VIEW.h * 0.5, 820);
  v.addColorStop(0, 'rgba(63,182,203,0.10)');
  v.addColorStop(0.55, 'rgba(10,30,32,0.05)');
  v.addColorStop(1, 'rgba(4,14,16,0.55)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

/** The table's own surface: a lighter felt panel a shade above the stage, for the pieces to sit on. */
function feltPanel(ctx, x, y, w, h, r) {
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = PALETTE.well;
  ctx.fill();
  ctx.strokeStyle = PALETTE.feltEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** The header: the game's name, the lit trade, the round, and both decks' counts. */
function paintHeader(ctx, duel) {
  const y = LAYOUT.header.y;
  write(ctx, 'DRY WELL', 34, y + 28, 30, PALETTE.sand, { weight: '700', font: FONT.display, spacing: 3 });
  write(ctx, 'a duel for the last water', 34, y + 46, 14, 'rgba(234,219,184,0.62)', { weight: '600', spacing: 0.6 });

  const lit = SUIT_BY_KEY[duel.litSuit] ?? SUITS[0];
  roundRect(ctx, 470, y - 2, 240, 40, 20);
  ctx.fillStyle = 'rgba(251,243,225,0.10)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(251,243,225,0.22)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  write(ctx, 'LIT', 492, y + 24, 15, 'rgba(234,219,184,0.72)', { weight: '800', spacing: 1.6 });
  write(ctx, lit.glyph, 542, y + 25, 22, lit.color, { weight: '700', baseline: 'middle' });
  write(ctx, lit.name, 566, y + 24, 17, lit.color, { weight: '800', spacing: 1.4 });
  write(ctx, '+2 a card', 650, y + 23, 13, 'rgba(234,219,184,0.7)', { weight: '700' });

  roundRect(ctx, 728, y - 2, 214, 40, 20);
  ctx.fillStyle = 'rgba(251,243,225,0.10)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(251,243,225,0.22)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  write(ctx, 'ROUND', 750, y + 24, 15, 'rgba(234,219,184,0.72)', { weight: '800', spacing: 1.6 });
  write(ctx, `${duel.round}`, 822, y + 27, 24, PALETTE.sand, { weight: '800', font: FONT.display });
  write(ctx, `/ ${RULES.maxRounds}`, 848, y + 24, 16, 'rgba(234,219,184,0.6)', { weight: '700' });

  roundRect(ctx, 960, y - 2, 286, 40, 20);
  ctx.fillStyle = 'rgba(251,243,225,0.10)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(251,243,225,0.22)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  write(ctx, 'YOUR DECK', 980, y + 24, 14, 'rgba(234,219,184,0.72)', { weight: '800', spacing: 1.2 });
  write(ctx, `${duel.you.deck.length}`, 1092, y + 25, 19, PALETTE.sand, { weight: '800', font: FONT.mono });
  write(ctx, 'DISCARD', 1124, y + 24, 14, 'rgba(234,219,184,0.72)', { weight: '800', spacing: 1.2 });
  write(ctx, `${duel.you.discard.length}`, 1210, y + 25, 19, PALETTE.sand, { weight: '800', font: FONT.mono });
}

/** Vane's band: who it is, how much water it has left, what it holds, and the shape of its plan. */
function paintRival(ctx, duel) {
  const r = LAYOUT.rival;
  feltPanel(ctx, r.x, r.y, r.w, r.h, 14);

  // Its mark: a dry-well sigil, drawn rather than borrowed from anywhere.
  ctx.save();
  ctx.translate(r.x + 76, r.y + 58);
  ctx.strokeStyle = 'rgba(224,168,46,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.water;
  for (let i = 0; i < 4; i += 1) {
    const a = (Math.PI / 2) * i + Math.PI / 4;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 28, Math.sin(a) * 28, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  write(ctx, RIVAL.name, r.x + 128, r.y + 44, 30, PALETTE.sand, { weight: '700', font: FONT.display, spacing: 2 });
  write(ctx, RIVAL.title, r.x + 128, r.y + 66, 15, 'rgba(234,219,184,0.62)', { weight: '600' });

  dropRow(ctx, r.x + 138, r.y + 100, duel.vane.drops, RULES.drops, 7.4, duel.pulse);
  write(ctx, String(duel.vane.drops), r.x + 132, r.y + 150, 54, PALETTE.water, {
    weight: '800', font: FONT.display, align: 'right', baseline: 'middle',
  });
  write(ctx, 'WATER', r.x + 142, r.y + 150, 15, 'rgba(234,219,184,0.7)', { weight: '800', spacing: 1.6, baseline: 'middle' });

  stamp(ctx, `${duel.vane.hand.length} IN HAND`, r.x + 232, r.y + 150, 13, PALETTE.brass, PALETTE.well);
  stamp(ctx, `${duel.vane.deck.length} DECK`, r.x + 352, r.y + 150, 13, 'rgba(251,243,225,0.16)', PALETTE.sand);
}

/**
 * The intent panel: Vane's commitment written as one sentence with a number in it — the card it shows,
 * the card it keeps in the wings, and the number the player has to beat. This is the read the duel is
 * about, so it is the largest text on the table after the life totals.
 */
function paintIntent(ctx, duel) {
  const p = LAYOUT.intent;
  panel(ctx, p.x, p.y, p.w, p.h, 14, PALETTE.paper, PALETTE.paperEdge);
  label(ctx, 'VESPER COMMITS', p.x + 22, p.y + 30, 14, PALETTE.inkSoft);

  const shown = duel.vane.laid[0];
  const hidden = duel.vane.laid[1];
  const { floor, ceiling } = vaneRange(shown === undefined ? 0 : shown.value, hidden !== undefined);
  const picked = duel.you.hand.filter((c) => duel.selected.includes(c.id));
  const read = picked.some((c) => c.suit === 'moth');
  const exact = read && hidden !== undefined ? shown.value + hidden.value + RULES.wellTithe : null;

  if (shown === undefined) {
    write(ctx, 'Vesper has nothing to lay.', p.x + 22, p.y + 78, 26, PALETTE.ink, { weight: '700', font: FONT.display });
  } else {
    const suit = SUIT_BY_KEY[shown.suit] ?? SUITS[0];
    const head = `${suit.name} ${shown.value}`;
    write(ctx, suit.glyph, p.x + 22, p.y + 80, 26, suit.color, { weight: '700', baseline: 'middle' });
    write(ctx, head, p.x + 54, p.y + 82, 36, suit.color, { weight: '800', font: FONT.display });
    ctx.save();
    ctx.font = `800 36px ${FONT.display}`;
    const headW = ctx.measureText(head).width;
    ctx.restore();
    write(ctx, 'leads', p.x + 60 + headW, p.y + 78, 16, PALETTE.inkSoft, { weight: '700' });
    write(ctx, hidden === undefined ? 'and holds nothing back' : '+ 1 card in the wings', p.x + 24, p.y + 116, 19, PALETTE.ink, { weight: '700' });
    write(ctx, `the well tithes it +${RULES.wellTithe}`, p.x + 24, p.y + 146, 15, PALETTE.inkSoft, { weight: '600' });
  }

  // The number to beat: a range the shown lead sets and its hidden partner fills, or the exact pair once a
  // MOTH in the player's pull has read the wings.
  roundRect(ctx, p.x + 316, p.y + 40, 258, 118, 12);
  ctx.fillStyle = PALETTE.well;
  ctx.fill();
  write(ctx, read ? 'MOTH READ IT' : 'BEAT ITS PULL', p.x + 338, p.y + 70, 13.5, 'rgba(234,219,184,0.85)', { weight: '800', spacing: 2 });
  const range = exact !== null ? `${exact}` : hidden !== undefined ? `${floor}–${ceiling}` : `${floor}`;
  write(ctx, range, p.x + 338, p.y + 134, 58, PALETTE.sand, { weight: '800', font: FONT.display });
  write(ctx, read ? 'exactly' : hidden !== undefined ? 'lead, and its hidden card' : 'nothing held back', p.x + 338, p.y + 154, 12.5, 'rgba(234,219,184,0.72)', { weight: '600' });

  // What answers it: the player's own read, one line, updated as they pick cards.
  if (picked.length > 0 && shown !== undefined) {
    const mine = weighPull(picked, duel.litSuit).total;
    const good = exact !== null ? mine > exact : mine > floor;
    const sure = exact !== null ? mine > exact : mine > ceiling;
    const verdict = sure ? 'wins whatever it holds' : good ? `beats the ${floor}, may lose the pair` : `${(exact ?? floor) - mine} short`;
    write(ctx, `YOUR PULL ${mine}: ${verdict}`, p.x + 24, p.y + 158, 16, sure ? PALETTE.waterDeep : good ? PALETTE.brassDeep : PALETTE.rust, {
      weight: '800',
    });
  } else {
    write(ctx, 'Pick two cards, or hold for fresh ones.', p.x + 24, p.y + 158, 15, PALETTE.inkFaint, { weight: '600' });
  }
}

/** One pull's slot: a card's frame, or the empty outline the player fills. */
function paintSlot(ctx, x, y, card, opts = {}) {
  const s = LAYOUT.slot;
  if (card === undefined) {
    ctx.save();
    roundRect(ctx, x, y, s.w, s.h, 9);
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = 'rgba(234,219,184,0.30)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    if (opts.hint) write(ctx, opts.hint, x + s.w / 2, y + s.h / 2 + 5, 13, 'rgba(234,219,184,0.42)', { weight: '700', align: 'center', spacing: 1 });
    return;
  }
  if (opts.back) cardBack(ctx, x, y, s.w, s.h);
  else cardFace(ctx, card, x, y, s.w, s.h, { power: false });
}

/** The arena: your two slots on the left, Vane's two on the right, and the margin between them. */
function paintArena(ctx, duel) {
  const a = LAYOUT.arena;
  feltPanel(ctx, a.x, a.y, a.w, a.h, 14);

  label(ctx, 'YOUR PULL', LAYOUT.yours.x, a.y + 26, 14, 'rgba(234,219,184,0.7)');
  label(ctx, 'VESPER PULL', LAYOUT.theirs.x, a.y + 26, 14, 'rgba(234,219,184,0.7)');

  // While the round is the player's to choose, the picked cards sit in their slots already, so the arena
  // shows the pull being built rather than two empty outlines.
  const choosing = duel.phase === PHASE.choose;
  const you = choosing ? duel.you.hand.filter((c) => duel.selected.includes(c.id)) : duel.you.laid;
  for (let i = 0; i < RULES.playMax; i += 1) {
    paintSlot(ctx, LAYOUT.yours.x + i * (LAYOUT.slot.w + 14), LAYOUT.slot.y, you[i], { hint: i === 0 ? 'LAY HERE' : '' });
  }
  const theirs = duel.vane.laid;
  const showBack = !duel.revealed;
  for (let i = 0; i < RULES.playMax; i += 1) {
    paintSlot(ctx, LAYOUT.theirs.x + i * (LAYOUT.slot.w + 14), LAYOUT.slot.y, theirs[i], { back: i > 0 && showBack });
  }

  const cx = 700;
  const outcome = duel.result ?? null;
  if (outcome !== null) {
    write(ctx, String(outcome.youTotal), cx - 34, a.y + 118, 64, PALETTE.water, { weight: '800', font: FONT.display, align: 'right', baseline: 'middle' });
    write(ctx, String(outcome.vaneTotal), cx + 34, a.y + 118, 64, PALETTE.rust, { weight: '800', font: FONT.display, align: 'left', baseline: 'middle' });
    write(ctx, 'VS', cx, a.y + 96, 15, 'rgba(234,219,184,0.5)', { weight: '800', align: 'center', spacing: 2 });
    const margin = outcome.youTotal - outcome.vaneTotal;
    const text = margin === 0 ? 'LEVEL' : margin > 0 ? `+${margin}` : `${margin}`;
    stamp(ctx, text, cx - (margin === 0 ? 34 : 26), a.y + 168, 15, margin >= 0 ? PALETTE.water : PALETTE.rust, PALETTE.well);
  } else if (you.length > 0) {
    // A live read of the pull being built: its weight against the floor Vesper showed and the ceiling its
    // hidden card cannot pass.
    const mine = weighPull(you, duel.litSuit).total;
    const { floor, ceiling } = vaneRange(theirs[0] === undefined ? 0 : theirs[0].value, theirs.length > 1);
    const range = floor === ceiling ? `${floor}` : `${floor}–${ceiling}`;
    write(ctx, String(mine), cx - 34, a.y + 118, 64, PALETTE.water, { weight: '800', font: FONT.display, align: 'right', baseline: 'middle' });
    write(ctx, range, cx + 34, a.y + 118, 46, PALETTE.rust, { weight: '800', font: FONT.display, align: 'left', baseline: 'middle' });
    write(ctx, 'VS', cx, a.y + 96, 15, 'rgba(234,219,184,0.5)', { weight: '800', align: 'center', spacing: 2 });
    const verdict = mine > ceiling ? 'WINS EITHER WAY' : mine > floor ? 'BEATS THE FLOOR' : 'LOSES THE FLOOR';
    stamp(ctx, verdict, cx - 52, a.y + 168, 13, mine > floor ? PALETTE.water : PALETTE.rust, PALETTE.well);
  } else {
    write(ctx, 'VS', cx, a.y + 110, 26, 'rgba(234,219,184,0.45)', { weight: '800', align: 'center', spacing: 3 });
    write(ctx, 'both pulls, face to face', cx, a.y + 140, 12.5, 'rgba(234,219,184,0.45)', { weight: '600', align: 'center' });
  }

  for (const f of duel.floaters) {
    const x = f.side === 'you' ? LAYOUT.yours.x + 60 : LAYOUT.theirs.x + 60;
    floater(ctx, x, LAYOUT.slot.y + 20, f.text, f.kind, f.life);
  }
}

/** The two actions, with the keys that also do them. */
function paintActions(ctx, duel) {
  const a = LAYOUT.actions;
  const canLay = duel.phase === PHASE.choose && duel.selected.length > 0;
  const canHold = duel.phase === PHASE.choose && duel.you.drops > RULES.holdCost;

  roundRect(ctx, a.x, a.y, 320, a.h, 10);
  ctx.fillStyle = canLay ? PALETTE.brass : 'rgba(251,243,225,0.10)';
  ctx.fill();
  write(ctx, 'LAY THE PULL', a.x + 26, a.y + 32, 20, canLay ? PALETTE.well : 'rgba(234,219,184,0.42)', { weight: '800', spacing: 1.4 });
  write(ctx, duel.selected.length === 0 ? 'pick up to two cards' : `${duel.selected.length} card${duel.selected.length > 1 ? 's' : ''} ready`, a.x + 26, a.y + 46, 12.5, canLay ? 'rgba(18,60,58,0.72)' : 'rgba(234,219,184,0.32)', { weight: '600' });
  key(ctx, 'ENTER', a.x + 232, a.y + 30, 13);

  roundRect(ctx, a.x + 340, a.y, 300, a.h, 10);
  ctx.fillStyle = 'rgba(251,243,225,0.10)';
  ctx.fill();
  ctx.strokeStyle = canHold ? 'rgba(63,182,203,0.6)' : 'rgba(234,219,184,0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();
  write(ctx, 'HOLD', a.x + 366, a.y + 32, 20, canHold ? PALETTE.sand : 'rgba(234,219,184,0.42)', { weight: '800', spacing: 1.4 });
  write(ctx, 'pay 1 water, draw 2', a.x + 366, a.y + 46, 12.5, 'rgba(234,219,184,0.6)', { weight: '600' });
  key(ctx, 'SPACE', a.x + 548, a.y + 30, 13);
}

/** The five cards in hand, each selectable, with its number large enough to read at a glance. */
function paintHand(ctx, duel) {
  const h = LAYOUT.hand;
  label(ctx, 'YOUR HAND', h.x, h.y - 12, 13, 'rgba(234,219,184,0.7)');
  const live = duel.phase === PHASE.choose;
  for (let i = 0; i < duel.you.hand.length; i += 1) {
    const card = duel.you.hand[i];
    const x = h.x + i * (h.cardW + h.gap);
    const selected = duel.selected.includes(card.id);
    cardFace(ctx, card, x, h.y, h.cardW, h.cardH, { selected, lift: selected ? 16 : 0, dim: live ? 1 : 0.55 });
  }
}

/** The legend: the four trades, their shapes and powers, and the two ways to combine them. */
function paintLegend(ctx, duel) {
  const l = LAYOUT.legend;
  feltPanel(ctx, l.x, l.y, l.w, l.h, 12);
  label(ctx, 'THE FOUR TRADES', l.x + 18, l.y + 26, 13, 'rgba(234,219,184,0.7)');
  for (let i = 0; i < SUITS.length; i += 1) {
    const suit = SUITS[i];
    const y = l.y + 50 + i * 26;
    const lit = suit.key === duel.litSuit;
    if (lit) {
      roundRect(ctx, l.x + 12, y - 17, l.w - 24, 24, 6);
      ctx.fillStyle = 'rgba(224,168,46,0.20)';
      ctx.fill();
    }
    write(ctx, suit.glyph, l.x + 24, y, 16, suit.color, { weight: '700', baseline: 'middle' });
    write(ctx, suit.name, l.x + 42, y, 14, suit.color, { weight: '800', spacing: 0.8, baseline: 'middle' });
    write(ctx, suit.power, l.x + 104, y, 12.5, 'rgba(234,219,184,0.72)', { weight: '600', baseline: 'middle' });
  }
  ctx.beginPath();
  ctx.moveTo(l.x + 16, l.y + 158);
  ctx.lineTo(l.x + l.w - 16, l.y + 158);
  ctx.strokeStyle = 'rgba(234,219,184,0.20)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  label(ctx, 'TWO WAYS TO COMBINE', l.x + 18, l.y + 180, 12, 'rgba(234,219,184,0.7)');
  write(ctx, 'PAIR', l.x + 18, l.y + 200, 13, PALETTE.sand, { weight: '800' });
  write(ctx, 'two of one trade: +3 (+5 iron)', l.x + 66, l.y + 200, 12, 'rgba(234,219,184,0.72)', { weight: '600' });
  write(ctx, 'LADDER', l.x + 18, l.y + 218, 13, PALETTE.sand, { weight: '800' });
  write(ctx, 'values that touch: +2', l.x + 82, l.y + 218, 12, 'rgba(234,219,184,0.72)', { weight: '600' });
}

/** The one-line log at the foot: what just happened, in the game's own words. */
function paintLog(ctx, duel) {
  const l = LAYOUT.log;
  const line = duel.log[duel.log.length - 1] ?? '';
  write(ctx, line, l.x, l.y + 14, 14, 'rgba(234,219,184,0.75)', { weight: '600' });
  write(ctx, 'CLICK A CARD · ENTER TO LAY · SPACE TO HOLD · R TO RESTART', l.x + l.w, l.y + 14, 11.5, 'rgba(234,219,184,0.42)', {
    weight: '700', align: 'right', spacing: 0.8,
  });
}

/** Everything the table is made of, in the order it stacks. */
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
