// The table: every panel of a duel drawn from the state, in one place, so the still the judge sees
// and the frames a player watches come from the same code. The order is back to front: the kiln
// backdrop, the top bar, the rival's hand and its intent, both flights with their power, the wheel,
// the life panel and its log, the hand, the combo key, and the floats over it all.
import { CARDS, LAYOUT, PALETTE, RULES, SUITS, VIEW, flightSlotX, handSlotX } from './config.js';
import { PHASE, NAMES, isSelected, rivalFlight } from './duel.js';
import { cardBack, cardFace, emptySlot, heading, label, panel, roundRect, suitGlyph, wrapText } from './cards.js';
import { comboKey } from './panels.js';

/** The kiln's glow and the table's grain: a still backdrop, drawn every frame. */
export function drawBackdrop(ctx, time) {
  const sky = ctx.createRadialGradient(VIEW.width * 0.5, VIEW.height * 0.42, 60, VIEW.width * 0.5, VIEW.height * 0.5, 820);
  sky.addColorStop(0, '#3a1c0c');
  sky.addColorStop(0.45, '#1e110a');
  sky.addColorStop(1, '#0a0705');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // The kiln mouth: a low glow behind the middle of the table, breathing slowly.
  const glow = ctx.createRadialGradient(VIEW.width * 0.5, 330, 10, VIEW.width * 0.5, 330, 320);
  glow.addColorStop(0, `rgba(255, 140, 60, ${0.18 + Math.sin(time * 1.7) * 0.03})`);
  glow.addColorStop(1, 'rgba(255, 110, 40, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(280, 40, 720, 600);

  // The glass table's edge: a wide, faint ellipse under the cards.
  ctx.strokeStyle = 'rgba(233, 180, 90, 0.10)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(VIEW.width / 2, 470, 520, 250, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Embers drifting up, a slow field of specks; seeded by position only, so it never changes a frame.
  ctx.fillStyle = 'rgba(255, 168, 90, 0.28)';
  for (let index = 0; index < 42; index += 1) {
    const base = index * 137.5;
    const x = (base * 3.1) % VIEW.width;
    const y = VIEW.height - ((base * 1.7 + time * (18 + (index % 5) * 9)) % VIEW.height);
    const size = 1 + (index % 3) * 0.7;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The bar across the top: the game's name, the round, and the two life totals as numbers. */
export function drawTopBar(ctx, state) {
  const rect = LAYOUT.topBar;
  ctx.fillStyle = 'rgba(10, 6, 4, 0.86)';
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.fillStyle = 'rgba(233, 180, 90, 0.34)';
  ctx.fillRect(rect.x, rect.y + rect.h - 1, rect.w, 1);

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 26px "DejaVu Sans", sans-serif';
  ctx.letterSpacing = '6px';
  ctx.fillText('CINDERGLASS', 26, 34);
  ctx.letterSpacing = '2px';
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '600 11px "DejaVu Sans", sans-serif';
  ctx.fillText('A DUEL AT THE KILN', 27, 53);
  ctx.letterSpacing = '0px';

  // The round, centred, with a pip for each round of the limit.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 15px "DejaVu Sans", sans-serif';
  const roundText = state.phase === PHASE.OVER ? 'DUEL OVER' : `ROUND ${state.round} OF ${RULES.roundLimit}`;
  ctx.fillText(roundText, VIEW.width / 2, 32);
  const pips = RULES.roundLimit;
  const startX = VIEW.width / 2 - (pips * 11) / 2;
  for (let index = 0; index < pips; index += 1) {
    const on = index < state.rounds;
    ctx.beginPath();
    ctx.arc(startX + index * 11 + 5, 48, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = on ? PALETTE.gold : 'rgba(246, 234, 210, 0.20)';
    ctx.fill();
  }

  // Life totals, right: the player's first, the rival's beside it, both big.
  const showLife = (x, name, life, align) => {
    ctx.textAlign = align;
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '600 11px "DejaVu Sans", sans-serif';
    ctx.letterSpacing = '1.6px';
    ctx.fillText(name, x, 28);
    ctx.letterSpacing = '0px';
    ctx.fillStyle = life <= 6 ? '#ff6b4a' : PALETTE.text;
    ctx.font = '700 30px "DejaVu Sans", sans-serif';
    ctx.fillText(String(life), x, 60);
  };
  showLife(1060, 'YOU', state.player.life, 'right');
  showLife(1250, NAMES.rival, state.rival.life, 'right');
  ctx.fillStyle = 'rgba(233, 180, 90, 0.30)';
  ctx.fillRect(1090, 16, 1, 44);
}

/** The rival's hand: face-down backs fanned with its count, and the deck beside it. */
export function drawRivalHand(ctx, state) {
  const rect = LAYOUT.rivalHand;
  panel(ctx, rect);
  heading(ctx, rect.x + 14, rect.y + 24, 'KILNMASTER HAND');
  const count = state.rival.hand.length;
  const left = rect.x + 16;
  const top = rect.y + 38;
  for (let index = 0; index < count; index += 1) {
    cardBack(ctx, left + index * CARDS.rivalBack.step, top, CARDS.rivalBack.w, CARDS.rivalBack.h);
  }
  if (count === 0) label(ctx, left, top + 44, 'empty', { size: 12, colour: PALETTE.textDim });
  label(ctx, rect.x + 14, rect.y + rect.h - 14, `${count} in hand · deck ${state.deck.length}`, { size: 11, colour: PALETTE.textDim });
}

/** A flight on the table: three sockets, the played cards, and the power total beside them. */
export function drawFlight(ctx, state, side) {
  const isPlayer = side === 'player';
  const slots = isPlayer ? LAYOUT.playerSlots : LAYOUT.rivalSlots;
  const powerRect = isPlayer ? LAYOUT.playerPower : LAYOUT.rivalPower;
  const who = state[side];
  const played = who.played;

  heading(ctx, slots.x, slots.y - (isPlayer ? 3 : 10), isPlayer ? 'YOUR FLIGHT' : 'ITS FLIGHT', isPlayer ? PALETTE.gold : '#d98a6a');
  for (let index = 0; index < RULES.maxPlay; index += 1) {
    const x = flightSlotX(index);
    if (index < played.length) {
      cardFace(ctx, played[index], x, slots.y + 4, CARDS.flight.w, CARDS.flight.h, { scale: 0.86, glow: 8 });
    } else {
      emptySlot(ctx, x, slots.y + 4, CARDS.flight.w, CARDS.flight.h, index);
    }
  }

  // The power total, with the parts it is made of, so the number is never unexplained.
  panel(ctx, powerRect, { fill: 'rgba(24, 14, 9, 0.8)' });
  heading(ctx, powerRect.x + 12, powerRect.y + 24, 'POWER');
  const score = isPlayer ? state.livePlayerScore : state.liveRivalScore;
  const shown = score && score.cards > 0 ? score : null;
  ctx.textAlign = 'left';
  ctx.fillStyle = isPlayer ? PALETTE.text : '#f0cdb8';
  ctx.font = '700 46px "DejaVu Sans", sans-serif';
  ctx.fillText(String(shown ? shown.power : 0), powerRect.x + 12, powerRect.y + 76);
  const parts = shown ? shown.parts : ['nothing flown yet'];
  let cursor = powerRect.y + 98;
  for (const part of parts.slice(0, 4)) {
    label(ctx, powerRect.x + 12, cursor, part, { size: 10, colour: PALETTE.textDim });
    cursor += 14;
  }
  if (isPlayer && state.phase === PHASE.SELECT && state.selected.length > 0) {
    label(ctx, powerRect.x + 12, powerRect.y + powerRect.h - 10, 'PRESS ENTER', { size: 9.5, colour: PALETTE.gold });
  }
}

/** The rival's intent: what it will fly, how many cards, and the sentence it says. */
export function drawIntent(ctx, state) {
  const rect = LAYOUT.intent;
  panel(ctx, rect, { fill: 'rgba(40, 16, 10, 0.82)', edge: 'rgba(217, 138, 106, 0.45)' });
  heading(ctx, rect.x + 12, rect.y + 24, 'ITS INTENT', '#e8a07a');

  if (state.phase === PHASE.SELECT || state.phase === PHASE.REVEAL) {
    const flight = rivalFlight(state);
    const lead = flight.length > 0 ? flight.reduce((best, card) => (card.value > best.value ? card : best), flight[0]) : null;
    label(ctx, rect.x + 12, rect.y + 56, `${flight.length} CARD${flight.length === 1 ? '' : 'S'}`, { size: 20, weight: 700, colour: PALETTE.text });
    if (lead) {
      const suit = SUITS.find((entry) => entry.id === lead.suit);
      if (suit) suitGlyph(ctx, suit.id, rect.x + 118, rect.y + 50, 20, suit.colour);
      label(ctx, rect.x + 134, rect.y + 56, lead.wild ? 'PRISM' : suit.name, { size: 13, weight: 700, colour: suit ? suit.colour : PALETTE.gold });
    }
    wrapText(ctx, rect.x + 12, rect.y + 82, state.intent ? state.intent.reason : '', rect.w - 24, { size: 11.5, colour: '#f0d2c0', lineHeight: 15 });
  } else if (state.result) {
    // Once the flights are face up, the panel stops promising and reports: what it led with, what
    // you led with, and whether the wheel paid either side.
    const result = state.result;
    const rivalLead = result.rivalLead === null ? 'NO SUIT' : result.rivalLead.toUpperCase();
    label(ctx, rect.x + 12, rect.y + 56, `${result.rival.power} POWER`, { size: 20, weight: 700, colour: '#f0cdb8' });
    label(ctx, rect.x + 12, rect.y + 78, `IT LED ${rivalLead}`, { size: 11, weight: 700, colour: '#e8a07a' });
    const youLead = result.playerLead === null ? 'NO SUIT' : result.playerLead.toUpperCase();
    label(ctx, rect.x + 12, rect.y + 94, `YOU LED ${youLead}`, { size: 11, weight: 700, colour: PALETTE.gold });
    const edge = result.player.edgeBonus > 0 ? 'The wheel paid you.' : result.rival.edgeBonus > 0 ? 'The wheel paid it.' : 'Neither lead paid.';
    label(ctx, rect.x + 12, rect.y + 112, edge, { size: 10.5, colour: PALETTE.textDim });
  }
  // Its deck and discard, so the resource is visible.
  label(ctx, rect.x + 12, rect.y + rect.h - 12, `DECK ${state.deck.length} · SPENT ${state.discard.length}`, { size: 9.5, colour: PALETTE.textDim });
}

/** The wheel: which suit answers which, and the four printed roles, as one picture. */
export function drawWheel(ctx, state) {
  const rect = LAYOUT.wheel;
  panel(ctx, rect);
  heading(ctx, rect.x + 12, rect.y + 22, 'THE WHEEL');
  // The wheel itself, small, at the top left of the panel: four glyphs round a ring, +3 in the hub.
  const cx = rect.x + 46;
  const cy = rect.y + 72;
  const radius = 26;
  SUITS.forEach((suit, index) => {
    const angle = (Math.PI / 2) * index - Math.PI / 2;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    suitGlyph(ctx, suit.id, x, y, 18, suit.colour);
    const nextAngle = angle + Math.PI / 2;
    const nx = cx + Math.cos(nextAngle) * radius;
    const ny = cy + Math.sin(nextAngle) * radius;
    ctx.strokeStyle = 'rgba(233, 180, 90, 0.28)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x + (nx - x) * 0.32, y + (ny - y) * 0.32);
    ctx.lineTo(nx + (x - nx) * 0.32, ny + (y - ny) * 0.32);
    ctx.stroke();
  });
  label(ctx, cx, cy + 4, '+3', { size: 13, weight: 700, colour: PALETTE.gold, align: 'center' });
  label(ctx, cx, cy + 40, 'THE LEAD', { size: 8.5, colour: PALETTE.textDim, align: 'center' });

  // The roles, one line each, down the right of the wheel.
  let cursor = rect.y + 44;
  for (const suit of SUITS) {
    suitGlyph(ctx, suit.id, rect.x + 110, cursor - 4, 12, suit.colour);
    label(ctx, rect.x + 122, cursor, suit.name, { size: 10, weight: 700, colour: suit.colour });
    label(ctx, rect.x + 122, cursor + 13, suit.role, { size: 9, colour: PALETTE.textDim });
    cursor += 29;
  }
}

/** The combo key: the printed table of what a flight's shape is worth. */
export function drawComboKey(ctx, state) {
  comboKey(ctx, LAYOUT.comboKey, state.liveCombo);
}

/** The player's life, its bar, its guard, and the Kilnmaster's life under it. */
export function drawLifePanel(ctx, state) {
  const rect = LAYOUT.life;
  panel(ctx, rect);
  heading(ctx, rect.x + 14, rect.y + 24, 'YOUR LANTERN');
  ctx.textAlign = 'left';
  ctx.fillStyle = state.player.life <= 6 ? '#ff6b4a' : PALETTE.text;
  ctx.font = '700 42px "DejaVu Sans", sans-serif';
  ctx.fillText(String(state.player.life), rect.x + 14, rect.y + 72);
  label(ctx, rect.x + 62, rect.y + 72, `/ ${RULES.life} LIFE`, { size: 12, colour: PALETTE.textDim });
  const guard = state.player.played.filter((card) => card.suit === 'salt').length * RULES.ward;
  label(ctx, rect.x + rect.w - 14, rect.y + 72, guard > 0 ? `WARD ${guard}` : 'NO WARD', { size: 11, weight: 700, colour: guard > 0 ? '#5fc9e4' : PALETTE.textDim, align: 'right' });
  const barY = rect.y + 88;
  roundRect(ctx, rect.x + 14, barY, rect.w - 28, 12, 6);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.fill();
  const share = Math.max(0, state.player.life / RULES.life);
  roundRect(ctx, rect.x + 14, barY, Math.max(12, (rect.w - 28) * share), 12, 6);
  ctx.fillStyle = state.player.life <= 6 ? '#d24a33' : '#e9b45a';
  ctx.fill();

  // The Kilnmaster's life, so both totals are in one panel as well as in the top bar.
  label(ctx, rect.x + 14, rect.y + 126, 'THE KILNMASTER', { size: 11, colour: PALETTE.textDim });
  label(ctx, rect.x + rect.w - 14, rect.y + 126, `${state.rival.life} / ${RULES.life}`, { size: 14, weight: 700, colour: '#f0cdb8', align: 'right' });
  const rivalBar = rect.y + 136;
  roundRect(ctx, rect.x + 14, rivalBar, rect.w - 28, 8, 4);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.fill();
  roundRect(ctx, rect.x + 14, rivalBar, Math.max(10, (rect.w - 28) * Math.max(0, state.rival.life / RULES.life)), 8, 4);
  ctx.fillStyle = '#d9583c';
  ctx.fill();
}

/** The duel log, its own panel beside the hand so no line ever runs under a card. */
export function drawLog(ctx, state) {
  const rect = LAYOUT.log;
  panel(ctx, rect);
  heading(ctx, rect.x + 14, rect.y + 24, 'THE KILN REMEMBERS', PALETTE.goldDim, 12);
  let cursor = rect.y + 48;
  for (const entry of state.log.slice(0, 6)) {
    const colour = entry.tone === 'player' ? '#ffd7b4' : entry.tone === 'rival' ? '#ff9b7a' : PALETTE.textDim;
    cursor = wrapText(ctx, rect.x + 14, cursor, entry.text, rect.w - 28, { size: 11.5, colour, lineHeight: 15 });
  }
}

/** The player's hand: the big readable cards, picked ones lifted and glowing. */
export function drawHand(ctx, state) {
  const hand = state.player.hand;
  const count = hand.length;
  if (count === 0) {
    label(ctx, LAYOUT.hand.x + LAYOUT.hand.w / 2, LAYOUT.hand.y + 60, 'Your hand is empty.', { size: 14, colour: PALETTE.textDim, align: 'center' });
    return;
  }
  hand.forEach((card, index) => {
    const x = handSlotX(index, count);
    const picked = isSelected(state, index);
    const y = LAYOUT.hand.y + (picked ? -12 : 0);
    cardFace(ctx, card, x, y, CARDS.hand.w, CARDS.hand.h, { scale: 1, picked, glow: picked ? 22 : 0 });
    // The key that picks it, printed on a small tab under the card.
    ctx.fillStyle = picked ? PALETTE.gold : 'rgba(0, 0, 0, 0.5)';
    roundRect(ctx, x + CARDS.hand.w / 2 - 10, y + CARDS.hand.h + 2, 20, 16, 4);
    ctx.fill();
    ctx.fillStyle = picked ? '#1a1008' : PALETTE.textDim;
    ctx.font = '700 10px "DejaVu Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(index + 1), x + CARDS.hand.w / 2, y + CARDS.hand.h + 10);
  });
}

/** The verdict strip between the two flights: what the last clash did, in one line. */
export function drawBanner(ctx, state) {
  const rect = LAYOUT.banner;
  if (!state.banner) {
    label(ctx, rect.x + rect.w / 2, rect.y + 26, 'FLY UP TO THREE CARDS — THE HIGHER POWER TAKES THE DIFFERENCE', { size: 11, colour: 'rgba(185, 164, 136, 0.7)', align: 'center' });
    return;
  }
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
  ctx.fillStyle = state.result && state.result.winner === 'player' ? 'rgba(233, 180, 90, 0.20)' : 'rgba(217, 88, 60, 0.20)';
  ctx.fill();
  ctx.strokeStyle = state.result && state.result.winner === 'player' ? 'rgba(233, 180, 90, 0.6)' : 'rgba(217, 88, 60, 0.6)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  label(ctx, rect.x + rect.w / 2, rect.y + 23, state.banner, {
    size: 14,
    weight: 700,
    colour: PALETTE.text,
    align: 'center',
  });
}

/** The bottom bar: the controls, the picked flight and the prompt for what to do next. */
export function drawBottomBar(ctx, state) {
  const rect = LAYOUT.bottomBar;
  ctx.fillStyle = 'rgba(10, 6, 4, 0.9)';
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.fillStyle = 'rgba(233, 180, 90, 0.28)';
  ctx.fillRect(rect.x, rect.y, rect.w, 1);

  let prompt;
  let tone = PALETTE.text;
  if (state.phase === PHASE.SELECT) {
    const picked = state.selected.length;
    prompt = picked === 0
      ? 'CLICK A CARD OR PRESS 1-5 — ENTER HOLDS AND DRAWS ONE'
      : `${picked} CARD${picked === 1 ? '' : 'S'} PICKED — ENTER FLIES THEM · ESC CLEARS`;
    tone = picked === 0 ? PALETTE.textDim : PALETTE.gold;
  } else if (state.phase === PHASE.REVEAL) {
    prompt = 'THE KILNMASTER TURNS ITS FLIGHT OVER, ONE CARD AT A TIME';
    tone = '#e8a07a';
  } else if (state.phase === PHASE.CLASH || state.phase === PHASE.BETWEEN) {
    prompt = state.banner ?? '';
    tone = PALETTE.gold;
  } else {
    prompt = 'PRESS ENTER TO DUEL AGAIN';
    tone = PALETTE.gold;
  }
  ctx.textAlign = 'left';
  ctx.font = '700 12px "DejaVu Sans", sans-serif';
  ctx.fillStyle = tone;
  ctx.letterSpacing = '1.4px';
  ctx.fillText(prompt, 26, rect.y + 27);
  ctx.letterSpacing = '0px';

  // The picked flight's worth, at the right, so the decision has a number while it is made.
  if (state.phase === PHASE.SELECT && state.selected.length > 0) {
    const live = state.livePlayerScore;
    label(ctx, VIEW.width - 26, rect.y + 20, `THIS FLIGHT: ${live ? live.power : 0} POWER`, { size: 12, weight: 700, colour: PALETTE.gold, align: 'right' });
    label(ctx, VIEW.width - 26, rect.y + 35, state.liveCombo ? state.liveCombo.summary : '', { size: 9.5, colour: PALETTE.textDim, align: 'right' });
  } else {
    label(ctx, VIEW.width - 26, rect.y + 27, 'CLICK CARD · ENTER FLY · ESC CLEAR · R RESTART', { size: 10.5, colour: PALETTE.textDim, align: 'right' });
  }
}

/** The floating numbers: damage, power, wards, rising and fading over the table. */
export function drawFloats(ctx, state) {
  for (const float of state.floats) {
    const t = float.age / float.life;
    const rise = 26 * t;
    const alpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${float.size}px "DejaVu Sans", sans-serif`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(10, 6, 4, 0.86)';
    ctx.strokeText(float.text, float.x, float.y - rise);
    ctx.fillStyle = float.colour;
    ctx.fillText(float.text, float.x, float.y - rise);
    ctx.restore();
  }
}

/** The whole table for one frame: everything above, in order, with the clash's shake applied. */
export function drawTable(ctx, state, time) {
  ctx.save();
  if (state.shake > 0) {
    const power = state.shake * 12;
    ctx.translate(Math.sin(time * 90) * power, Math.cos(time * 70) * power * 0.6);
  }
  drawBackdrop(ctx, time);
  drawTopBar(ctx, state);
  drawRivalHand(ctx, state);
  drawFlight(ctx, state, 'rival');
  drawIntent(ctx, state);
  drawBanner(ctx, state);
  drawFlight(ctx, state, 'player');
  drawWheel(ctx, state);
  drawLifePanel(ctx, state);
  drawLog(ctx, state);
  drawComboKey(ctx, state);
  drawHand(ctx, state);
  drawBottomBar(ctx, state);
  drawFloats(ctx, state);
  ctx.restore();
}
