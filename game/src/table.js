// The table itself: the night garden behind everything, the two chairs, the flight lines, the life
// bars and the panels around the edges. It reads a duel state and paints it; it decides nothing.
// Card positions come from `handLayout`, which the input layer uses too, so what is drawn is
// exactly what is clickable.
import { COUNTER, LAYOUT, PALETTE, RULES, SUIT_BY_KEY, SUITS, VIEW } from './config.js';
import { drawCard, drawCardBack, drawSigil, drawSuitChip, roundRect } from './cards.js';
import { PHASE, hoardSuitOf, selectionReadout } from './duel.js';
import { flights } from './ai.js';
import { clash } from './rules.js';

/** A soft radial glow, used for lanterns and for the win flourish. */
function glow(ctx, cx, cy, radius, color, alpha) {
  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The night garden: a dark sky, a moon, reeds at the edges and drifting motes. */
export function drawBackdrop(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#050b0d');
  sky.addColorStop(0.45, '#0a1819');
  sky.addColorStop(1, '#0e2224');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  glow(ctx, 640, 470, 620, 'rgba(60, 140, 130, 0.20)', 1);
  glow(ctx, 1120, 120, 260, 'rgba(160, 220, 200, 0.10)', 1);
  glow(ctx, 120, 720, 300, 'rgba(232, 199, 120, 0.08)', 1);

  // A faint lattice of stems behind the table, so the dark is never empty.
  ctx.save();
  ctx.strokeStyle = 'rgba(120, 190, 170, 0.06)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i += 1) {
    const x = 40 + i * 92;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.height);
    ctx.quadraticCurveTo(x + 30, 480, x - 18, 300 - (i % 3) * 40);
    ctx.stroke();
  }
  ctx.restore();

  // Motes drifting up the garden, deterministic from the clock.
  for (let i = 0; i < 26; i += 1) {
    const phase = (time * 0.05 + i * 0.37) % 1;
    const x = ((i * 137) % VIEW.width) + Math.sin(time * 0.6 + i) * 14;
    const y = VIEW.height - phase * VIEW.height;
    const alpha = 0.10 + 0.14 * Math.sin(phase * Math.PI);
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + (i % 3) * 0.6, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(190, 240, 220, ${alpha})`;
    ctx.fill();
  }
}

/** A panel: dark slate with a gold hairline and a title bar. */
export function drawPanel(ctx, rect, title) {
  ctx.save();
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fillStyle = 'rgba(9, 22, 24, 0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 199, 120, 0.26)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  if (title) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(title.toUpperCase(), rect.x + 16, rect.y + 25);
    ctx.strokeStyle = 'rgba(232, 199, 120, 0.22)';
    ctx.beginPath();
    ctx.moveTo(rect.x + 14, rect.y + 34);
    ctx.lineTo(rect.x + rect.w - 14, rect.y + 34);
    ctx.stroke();
  }
  ctx.restore();
}

/** A life bar: the number big, the bar under it, both in the owner's colour. */
function lifeBar(ctx, x, y, w, life, label, align, color) {
  const ratio = Math.max(0, Math.min(1, life / 20));
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = align;
  ctx.fillStyle = PALETTE.bone;
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText(label.toUpperCase(), x, y - 12);
  ctx.fillStyle = color;
  ctx.font = '800 42px Georgia, serif';
  ctx.fillText(String(Math.max(0, life)), x, y + 28);
  const numberWidth = ctx.measureText('20').width;
  ctx.font = '700 15px Georgia, serif';
  ctx.fillStyle = PALETTE.dim;
  const suffixX = align === 'right' ? x - numberWidth - 8 : x + numberWidth + 8;
  ctx.fillText('/ 20', suffixX, y + 28);

  const barX = align === 'right' ? x - w : x;
  roundRect(ctx, barX, y + 40, w, 10, 5);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.fill();
  const fillW = Math.max(0, (w - 2) * ratio);
  if (fillW > 1) {
    roundRect(ctx, align === 'right' ? barX + w - 1 - fillW : barX + 1, y + 41, fillW, 8, 4);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

/** The top bar: both lanterns, the round, and the Court's name. */
export function drawTopBar(ctx, state) {
  const bar = LAYOUT.topBar;
  ctx.save();
  const gradient = ctx.createLinearGradient(0, 0, 0, bar.h);
  gradient.addColorStop(0, 'rgba(8, 20, 22, 0.97)');
  gradient.addColorStop(1, 'rgba(8, 20, 22, 0.74)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, bar.h);
  ctx.strokeStyle = 'rgba(232, 199, 120, 0.32)';
  ctx.beginPath();
  ctx.moveTo(0, bar.h - 0.5);
  ctx.lineTo(VIEW.width, bar.h - 0.5);
  ctx.stroke();

  lifeBar(ctx, 34, 44, 196, state.player.life, 'Your lantern', 'left', PALETTE.cyan);
  lifeBar(ctx, VIEW.width - 34, 44, 196, state.rival.life, state.rivalName, 'right', PALETTE.rose);

  // The round badge in the middle, on its own little plate.
  const cx = VIEW.width / 2;
  roundRect(ctx, cx - 64, 12, 128, 78, 10);
  ctx.fillStyle = 'rgba(232, 199, 120, 0.10)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 199, 120, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '700 12px Georgia, serif';
  ctx.fillText('ROUND', cx, 36);
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '800 38px Georgia, serif';
  ctx.fillText(String(state.round), cx, 74);
  ctx.font = '600 11px Georgia, serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(`of ${state.roundLimit}`, cx, 88);
  ctx.restore();
}

/** The Court's hand: a fan of sealed backs, with its count spelled out beside them. */
export function drawRivalHand(ctx, state) {
  const area = LAYOUT.rivalHand;
  const cards = state.rival.hand;
  const w = 44;
  const h = 62;
  const reserved = 250;
  const gap = cards.length > 1 ? Math.min(26, (area.w - reserved - w) / (cards.length - 1)) : 0;
  const total = cards.length > 0 ? w + gap * (cards.length - 1) : 0;
  const startX = area.x + 20 + (area.w - reserved - total) / 2;
  const y = area.y + 14;
  ctx.save();
  ctx.fillStyle = PALETTE.rose;
  ctx.font = '700 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('THE COURT HOLDS', area.x + 14, area.y + 22);
  for (let i = 0; i < cards.length; i += 1) {
    drawCardBack(ctx, startX + i * gap, y, w, h, { alpha: 0.96 });
  }
  // Its deck and discard, small, at the right end of the row.
  const pileX = area.x + area.w - 196;
  drawCardBack(ctx, pileX, y + 2, w, h, { alpha: 0.8 });
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '600 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${cards.length} in hand`, pileX + w / 2, y + h + 12);
  ctx.textAlign = 'left';
  ctx.fillText(`Deck ${state.rival.deck.length}`, pileX + 58, y + 26);
  ctx.fillText(`Spent ${state.rival.discard.length}`, pileX + 58, y + 46);
  ctx.restore();
}

/** A row of cards centred in an area, with a caption above it. */
function flightRow(ctx, cards, area, caption, opts = {}) {
  const layout = LAYOUT.flightCard;
  const n = Math.max(1, cards.length);
  const gap = 14;
  const total = cards.length * layout.w + (n - 1) * gap;
  const startX = area.x + (area.w - total) / 2;
  const y = area.y + 8;
  ctx.save();
  ctx.fillStyle = opts.captionColor ?? PALETTE.dim;
  ctx.font = '700 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(caption, area.x + 16, area.y + 20);
  if (cards.length === 0) {
    ctx.strokeStyle = 'rgba(232, 199, 120, 0.18)';
    ctx.setLineDash([6, 8]);
    roundRect(ctx, area.x + 16, area.y + 28, area.w - 32, area.h - 40, 10);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(207, 216, 205, 0.34)';
    ctx.font = 'italic 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(opts.empty ?? '', area.x + area.w / 2, area.y + area.h / 2 + 12);
  }
  for (let i = 0; i < cards.length; i += 1) {
    drawCard(ctx, cards[i], startX + i * (layout.w + gap), y, layout.w, layout.h, opts.cardOpts ?? {});
  }
  ctx.restore();
}

/** The Court's flight: cards flip up one beat at a time as they land. */
export function drawRivalFlight(ctx, state) {
  const area = LAYOUT.rivalFlight;
  const layout = LAYOUT.flightCard;
  const landing = state.phase === PHASE.RIVAL_FLY;
  const shown = landing ? state.beats.filter((beat) => beat.shown).map((beat) => beat.card) : state.rival.flight;
  const placeholders = landing ? Math.max(0, state.beats.length - shown.length) : 0;
  const count = shown.length + placeholders;
  const gap = 14;
  const total = count * layout.w + Math.max(0, count - 1) * gap;
  const startX = area.x + (area.w - total) / 2;
  const y = area.y + 8;

  ctx.save();
  ctx.fillStyle = PALETTE.rose;
  ctx.font = '700 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`${state.rivalName.toUpperCase()} FLIES`, area.x + 16, area.y + 20);

  if (count === 0) {
    ctx.strokeStyle = 'rgba(240, 97, 143, 0.18)';
    ctx.setLineDash([6, 8]);
    roundRect(ctx, area.x + 16, area.y + 28, area.w - 32, area.h - 40, 10);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(207, 216, 205, 0.3)';
    ctx.font = 'italic 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('the Court has not flown yet', area.x + area.w / 2, area.y + area.h / 2 + 12);
  }
  for (let i = 0; i < shown.length; i += 1) {
    // A landing card slides up and settles: its newest beat is lifted by the beat's own clock.
    const newest = landing && i === shown.length - 1;
    const t = newest ? Math.min(1, state.phaseClock / (RULES.rivalBeatMs / 1000)) : 1;
    const lift = newest ? (1 - t) * 26 : 0;
    drawCard(ctx, shown[i], startX + i * (layout.w + gap), y + lift, layout.w, layout.h, { alpha: newest ? 0.45 + 0.55 * t : 1 });
  }
  for (let i = 0; i < placeholders; i += 1) {
    drawCardBack(ctx, startX + (shown.length + i) * (layout.w + gap), y, layout.w, layout.h, { alpha: 0.5 });
  }

  // The Court's running total at the right end of the row, once it has flown anything.
  if (shown.length > 0) {
    const power = landing ? state.beats[Math.max(0, shown.length - 1)].power : (state.lastClash?.rival.power ?? 0);
    ctx.fillStyle = PALETTE.rose;
    ctx.font = '800 26px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(String(power), area.x + area.w - 20, area.y + 52);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '700 10px Georgia, serif';
    ctx.fillText('POWER', area.x + area.w - 20, area.y + 68);
  }
  ctx.restore();
}

/** The clash strip between the two flights: the two powers and the margin. */
export function drawClashStrip(ctx, state) {
  const area = LAYOUT.clashStrip;
  const readout = selectionReadout(state);
  const mine = state.player.flight.length > 0 ? (state.lastClash?.player.power ?? readout.power) : readout.power;
  const theirs = state.rival.flight.length > 0 ? (state.lastClash?.rival.power ?? 0) : 0;
  const settled = state.phase === PHASE.CLASH || state.phase === PHASE.SETTLE || state.phase === PHASE.OVER;

  ctx.save();
  roundRect(ctx, area.x + 8, area.y + 3, area.w - 16, area.h - 6, 9);
  ctx.fillStyle = 'rgba(4, 11, 12, 0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 199, 120, 0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '800 24px Georgia, serif';
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText(String(mine), area.x + 28, area.y + area.h / 2);
  ctx.font = '700 11px Georgia, serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('YOU', area.x + 28 + ctx.measureText('00').width + 44, area.y + area.h / 2);

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.rose;
  ctx.font = '800 24px Georgia, serif';
  ctx.fillText(String(theirs), area.x + area.w - 28, area.y + area.h / 2);
  ctx.font = '700 11px Georgia, serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('COURT', area.x + area.w - 28 - 44, area.y + area.h / 2);

  // The counter wheel, small, in the middle of the strip: it is the rule that decides a close clash,
  // so it belongs on the table rather than only in the side key.
  const wheelX = area.x + area.w / 2;
  const wheelY = area.y + area.h / 2;
  if (settled && state.lastClash !== null) {
    const result = state.lastClash;
    const text = result.winner === 'player' ? `+${result.margin}` : result.winner === 'rival' ? `-${Math.abs(result.margin)}` : 'EVEN';
    ctx.textAlign = 'center';
    ctx.fillStyle = result.winner === 'player' ? PALETTE.good : result.winner === 'rival' ? PALETTE.danger : PALETTE.gold;
    ctx.font = '800 22px Georgia, serif';
    ctx.fillText(text, wheelX, wheelY - 2);
    ctx.font = '700 9px Georgia, serif';
    ctx.fillStyle = 'rgba(207, 216, 205, 0.55)';
    ctx.fillText('MARGIN', wheelX, wheelY + 14);
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(232, 199, 120, 0.75)';
    ctx.font = '700 13px Georgia, serif';
    ctx.fillText('THE  CLASH', wheelX, wheelY);
  }
  ctx.restore();
}

/** The player's flight: the cards committed this round. */
export function drawPlayerFlight(ctx, state) {
  flightRow(ctx, state.player.flight, LAYOUT.playerFlight, 'YOUR FLIGHT', {
    captionColor: PALETTE.cyan,
    empty: 'pick up to three cards below, then press Space to fly them',
  });
  // While the pick is open, the best flight in hand is named at the row's right edge: the game's
  // rules are solvable, and a player who wants the answer can see what it is worth before flying.
  if (state.phase !== PHASE.PICK) return;
  const best = bestFlight(state);
  if (best === null) return;
  const area = LAYOUT.playerFlight;
  ctx.save();
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(232, 199, 120, 0.9)';
  ctx.font = '700 11px Georgia, serif';
  ctx.fillText('BEST IN HAND', area.x + area.w - 16, area.y + 18);
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '800 15px Georgia, serif';
  ctx.fillText(`${best.power} power`, area.x + area.w - 16, area.y + 36);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '600 10px Georgia, serif';
  ctx.fillText(best.names, area.x + area.w - 16, area.y + 50);
  ctx.restore();
}

/**
 * The strongest flight the player could make right now, scored by the same rules the Court uses:
 * the highest power, and among equals the one that reads the Court's hoard. Null when the hand is
 * empty. It is a hint, never an action: nothing here changes the duel.
 */
export function bestFlight(state) {
  if (state.player.hand.length === 0) return null;
  const hoard = state.readHoard ?? hoardSuitOf(state);
  let best = null;
  let bestPower = -1;
  for (const flight of flights(state.player.hand, RULES.maxPlay)) {
    const result = clash(flight, state.rival.hand, hoard);
    const power = result.player.power;
    if (power > bestPower) {
      bestPower = power;
      best = { power, names: flight.map((card) => `${SUIT_BY_KEY[card.suit].name} ${card.value}`).join(' · ') };
    }
  }
  return best;
}

/**
 * Where every hand card sits, and the order they are painted in. Shared with input.js so the card
 * under the pointer is the card that is chosen.
 */
export function handLayout(state) {
  const area = LAYOUT.playerHand;
  const cards = state.player.hand;
  const layout = LAYOUT.handCard;
  // Five cards never overlap: every value and suit must be readable in a still frame.
  const gap = cards.length > 1 ? Math.min(layout.w + 12, (area.w - 24 - layout.w) / (cards.length - 1)) : 0;
  const total = cards.length > 0 ? layout.w + gap * (cards.length - 1) : 0;
  const startX = area.x + (area.w - total) / 2;
  const baseY = area.y + 24;
  return cards.map((card, i) => {
    const chosen = state.selected.includes(card.id);
    const arc = Math.sin(((i + 0.5) / Math.max(1, cards.length)) * Math.PI) * 5;
    return {
      card,
      index: i,
      x: startX + i * gap,
      y: baseY - (chosen ? 16 : 0) - arc,
      w: layout.w,
      h: layout.h,
      chosen,
    };
  });
}

/** The player's hand: cards laid in a shallow arc, lifted on hover and outlined when chosen. */
export function drawHand(ctx, state, hover) {
  const area = LAYOUT.playerHand;
  const slots = handLayout(state);
  ctx.save();
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '700 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('YOUR HAND', area.x + 16, area.y + 20);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '600 12px Georgia, serif';
  ctx.fillText(`Deck ${state.player.deck.length}   ·   Spent ${state.player.discard.length}`, area.x + area.w - 16, area.y + 20);

  for (const slot of slots) {
    const lift = slot.chosen ? 22 : hover === slot.index ? 14 : 0;
    const y = slot.y - (hover === slot.index && !slot.chosen ? 14 : 0);
    drawCard(ctx, slot.card, slot.x, y, slot.w, slot.h, { selected: slot.chosen, lift: lift / 4 });
    if (slot.chosen) {
      const badgeY = y - 10;
      ctx.beginPath();
      ctx.arc(slot.x + slot.w / 2, badgeY, 12, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.gold;
      ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '800 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(state.selected.indexOf(slot.card.id) + 1), slot.x + slot.w / 2, badgeY + 1);
    }
  }
  ctx.restore();
}

/** The Court's intent panel: what it means to do, and how much of each suit it is holding. */
export function drawIntentPanel(ctx, state) {
  const area = LAYOUT.intent;
  drawPanel(ctx, area, 'The Court intends');
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '600 15px Georgia, serif';
  const lines = wrap(state.intent, 240, ctx);
  lines.slice(0, 3).forEach((line, i) => ctx.fillText(line, area.x + 16, area.y + 58 + i * 19));

  // What its flight will cost you: the threat, named in the player's terms.
  const threat = threatLine(state);
  if (threat !== '') {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 10px Georgia, serif';
    ctx.fillText('READ IT', area.x + 16, area.y + 124);
    ctx.fillStyle = PALETTE.bone;
    ctx.font = '600 12px Georgia, serif';
    wrap(threat, 240, ctx).slice(0, 2).forEach((line, i) => ctx.fillText(line, area.x + 16, area.y + 141 + i * 15));
  }

  // Its suit tally, as four chips in a row with the count beside each: compact and readable.
  const tally = SUITS.map((suit) => ({ suit: suit.key, count: state.rival.hand.filter((card) => card.suit === suit.key).length }));
  tally.forEach((entry, i) => {
    const x = area.x + 26 + i * 62;
    const y = area.y + 188;
    drawSuitChip(ctx, entry.suit, x, y, 8);
    ctx.fillStyle = entry.count > 0 ? PALETTE.parchment : PALETTE.dim;
    ctx.font = '800 13px Georgia, serif';
    ctx.fillText(String(entry.count), x + 14, y + 5);
  });
  ctx.restore();
}

/**
 * The one sentence that makes the Court's plan counterable: which suit it hoards, which of your
 * suits smothers it, and what answering that is worth. The panel, the clash and the Court's own
 * plan all read the same fact (`hoardSuitOf`), so what it says is what it will do.
 */
export function threatLine(state) {
  // At the pick the panel reads the Court's live hand; through the clash it keeps the read frozen at
  // the moment the flight was locked in, so the still shows the decision the player made.
  const hoard = state.readHoard ?? hoardSuitOf(state);
  const size = state.readHoard !== null ? state.readHoardSize : state.rival.hand.length;
  if (size === 0) return '';
  if (hoard === null) return `Its hand is thin: ${size} cards left.`;
  const hoardSuit = SUIT_BY_KEY[hoard];
  const answer = SUITS.find((entry) => COUNTER[entry.key] === hoard);
  return `It hoards ${hoardSuit.name}; lead ${answer?.name ?? 'wide'} to smother it (+${RULES.readBonus} power).`;
}

/** The key panel: the four suits, the counter wheel, and the combos, all printable at a glance. */
export function drawKeyPanel(ctx) {
  const area = LAYOUT.key;
  drawPanel(ctx, area, 'The garden key');
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // The four flames with their role.
  SUITS.forEach((suit, i) => {
    const y = area.y + 58 + i * 36;
    drawSuitChip(ctx, suit.key, area.x + 28, y - 4, 12);
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = '700 14px Georgia, serif';
    ctx.fillText(suit.name, area.x + 48, y);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '600 11px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(suit.role, area.x + area.w - 16, y);
    ctx.textAlign = 'left';
  });

  ctx.strokeStyle = 'rgba(232, 199, 120, 0.18)';
  ctx.beginPath();
  ctx.moveTo(area.x + 14, area.y + 202);
  ctx.lineTo(area.x + area.w - 14, area.y + 202);
  ctx.stroke();

  // The counter wheel: four chips in a diamond with the ring between them.
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 11px Georgia, serif';
  ctx.fillText('COUNTER WHEEL', area.x + 16, area.y + 222);
  const cx = area.x + area.w / 2;
  const cy = area.y + 264;
  const ring = [['ember', -1, -1], ['gloom', 1, -1], ['dew', 1, 1], ['thorn', -1, 1]];
  ctx.strokeStyle = 'rgba(232, 199, 120, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 32, 0, Math.PI * 2);
  ctx.stroke();
  for (const [key, dx, dy] of ring) drawSuitChip(ctx, key, cx + dx * 32, cy + dy * 25, 13);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '600 10px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Ember > Gloom > Dew > Thorn > Ember', cx, cy + 60);
  ctx.fillText('the winner takes +3 power', cx, cy + 74);

  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(232, 199, 120, 0.18)';
  ctx.beginPath();
  ctx.moveTo(area.x + 14, area.y + 346);
  ctx.lineTo(area.x + area.w - 14, area.y + 346);
  ctx.stroke();

  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 11px Georgia, serif';
  ctx.fillText('COMBOS', area.x + 16, area.y + 368);
  const comboList = [
    ['Brood', 'three of one suit', '+3'],
    ['Run', 'three values in a row', '+5'],
    ['Twins', 'two cards of a value', '+4'],
  ];
  comboList.forEach(([name, how, bonus], i) => {
    const y = area.y + 388 + i * 17;
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = '700 12px Georgia, serif';
    ctx.fillText(name, area.x + 16, y);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '600 11px Georgia, serif';
    ctx.fillText(how, area.x + 72, y);
    ctx.fillStyle = PALETTE.gold;
    ctx.textAlign = 'right';
    ctx.fillText(bonus, area.x + area.w - 16, y);
    ctx.textAlign = 'left';
  });

  // The read: the one rule that rewards watching the Court rather than counting your own sum.
  ctx.strokeStyle = 'rgba(232, 199, 120, 0.18)';
  ctx.beginPath();
  ctx.moveTo(area.x + 14, area.y + 432);
  ctx.lineTo(area.x + area.w - 14, area.y + 432);
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 11px Georgia, serif';
  ctx.fillText('THE READ', area.x + 16, area.y + 452);
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '600 12px Georgia, serif';
  wrap('Lead the suit that smothers the Court\'s hoard for +2 power.', area.w - 32, ctx)
    .slice(0, 3)
    .forEach((line, i) => ctx.fillText(line, area.x + 16, area.y + 470 + i * 16));
  ctx.restore();
}

/** The duel log on the left: the last few lines, newest at the bottom. */
export function drawLog(ctx, state) {
  const area = LAYOUT.leftPanel;
  drawPanel(ctx, area, 'Duel log');
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const lines = [];
  for (const entry of state.log) {
    const weight = entry.tone === 'good' || entry.tone === 'bad' || entry.tone === 'rival' ? 700 : 600;
    const font = `${weight} 12px Georgia, serif`;
    ctx.font = font;
    const wrapped = wrap(entry.text, area.w - 32, ctx);
    for (const line of wrapped) lines.push({ line, tone: entry.tone, font });
  }
  const shown = lines.slice(-21);
  shown.forEach((entry, i) => {
    const color = entry.tone === 'good' ? PALETTE.good : entry.tone === 'bad' ? PALETTE.danger : entry.tone === 'rival' ? PALETTE.rose : PALETTE.bone;
    ctx.font = entry.font;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.45 + 0.55 * ((i + 1) / shown.length);
    ctx.fillText(entry.line, area.x + 16, area.y + 58 + i * 30);
  });
  ctx.restore();
}

/** Wraps `text` to `width` in the context's current font. */
export function wrap(text, width, ctx) {
  const words = String(text).split(/\s+/).filter(Boolean);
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
  return lines;
}

/** The floating numbers: damage, healing, the Court's landing power. */
export function drawFloats(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const entry of state.floats) {
    const t = entry.age / entry.life;
    const alpha = t < 0.15 ? t / 0.15 : 1 - Math.max(0, (t - 0.55) / 0.45);
    const rise = 26 + t * 34;
    const big = entry.big === true;
    const size = big ? (t < 0.2 ? 54 + (0.2 - t) * 80 : 54) : (t < 0.2 ? 30 + (0.2 - t) * 60 : 28);
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = `800 ${size}px Georgia, serif`;
    if (big) {
      // A plate behind the clash's number, so it reads even at thumbnail size.
      const w = ctx.measureText(entry.text).width + 34;
      roundRect(ctx, entry.x - w / 2, entry.y - rise - size * 0.72, w, size * 1.24, size * 0.28);
      ctx.fillStyle = 'rgba(6, 12, 13, 0.82)';
      ctx.fill();
      ctx.strokeStyle = entry.color;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillText(entry.text, entry.x + 2, entry.y - rise + 2);
    ctx.fillStyle = entry.color;
    ctx.fillText(entry.text, entry.x, entry.y - rise);
  }
  ctx.restore();
}

/** The turn prompt just under the clash strip: what the player should do next. */
export function drawPrompt(ctx, state) {
  const area = LAYOUT.prompt;
  let text = '';
  let color = PALETTE.gold;
  if (state.phase === PHASE.PICK) {
    const readout = selectionReadout(state);
    text = state.selected.length === 0
      ? 'Choose up to 3 cards — or press P to pass'
      : `${state.selected.length} chosen · ${readout.power} power — Space to fly · Esc to clear`;
  } else if (state.phase === PHASE.RIVAL_THINK) {
    text = `${state.rivalName} is choosing…`;
    color = PALETTE.rose;
  } else if (state.phase === PHASE.RIVAL_FLY) {
    text = `${state.rivalName} lands its flight…`;
    color = PALETTE.rose;
  } else if (state.phase === PHASE.CLASH) {
    const result = state.lastClash;
    text = result === null || result === undefined
      ? 'The flights clash.'
      : result.winner === 'player'
        ? `The flights clash. You win the round by ${result.margin}.`
        : result.winner === 'rival'
          ? `The flights clash. ${state.rivalName} wins the round by ${Math.abs(result.margin)}.`
          : 'The flights clash. The round is even.';
    color = PALETTE.parchment;
  } else if (state.phase === PHASE.SETTLE) {
    text = 'The table is cleared.';
    color = PALETTE.dim;
  }
  if (text === '') return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 15px Georgia, serif';
  const w = ctx.measureText(text).width + 40;
  roundRect(ctx, VIEW.width / 2 - w / 2, area.y, w, area.h, 13);
  ctx.fillStyle = 'rgba(7, 17, 19, 0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 199, 120, 0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW.width / 2, area.y + area.h / 2 + 1);
  ctx.restore();
}

/** The selected cards' sum, printed at the hand's right edge. */
export function drawSelectionMath(ctx, state) {
  const readout = selectionReadout(state);
  if (state.selected.length === 0) return;
  const area = LAYOUT.playerHand;
  const x = area.x + area.w - 4;
  const y = area.y + 96;
  ctx.save();
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '800 34px Georgia, serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`${readout.power}`, x, y);
  ctx.font = '700 11px Georgia, serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('POWER', x, y + 15);
  ctx.restore();
}
