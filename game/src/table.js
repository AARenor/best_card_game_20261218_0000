// The table: the top bar, the Keeper's panel and its face-up card, your own panel, the bank strip,
// the two powers, the hand, the cord key, the ledger of past bells and the Keeper's read of you.
// It also owns the hit boxes, so a click and a drawn card can never disagree, and it plays the
// table's small motions: the deal-in of a fresh hand, the slide of a played card and the snap of a
// bell that has just been decided.

import { CORDS, FONT, LAYOUT, PALETTE, RULES } from './config.js';
import { drawCard } from './card.js';
import { glyph, label, panel, rule, shade, spaced, wrap } from './draw.js';
import { intentDanger, intentLine, readYou } from './ai.js';
import { PHASE } from './duel.js';

/** Where the hand card at `index` sits on the table, in table coordinates. */
export function handBox(state, index) {
  const count = state.you.hand.length;
  const { w, h, gap, left, width } = LAYOUT.hand;
  const total = count * w + Math.max(0, count - 1) * gap;
  const startX = left + (width - total) / 2;
  return { x: startX + index * (w + gap), y: LAYOUT.hand.y, w, h };
}

/** The hand index under a table point, or -1. */
export function handAt(point, state) {
  for (let i = 0; i < state.you.hand.length; i += 1) {
    const box = handBox(state, i);
    if (point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h) return i;
  }
  return -1;
}

/** The two action buttons under the hand. */
export const BUTTONS = {
  strike: { x: 470, y: 668, w: 160, h: 46, text: 'STRIKE' },
  bank: { x: 650, y: 668, w: 160, h: 46, text: 'BANK' },
};

/** True when `point` is on one of the action buttons. */
export function buttonAt(point) {
  for (const key of ['strike', 'bank']) {
    const box = BUTTONS[key];
    if (point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h) return key;
  }
  return null;
}

/** The whole table for one frame. `view` carries the pointer, the chosen card and the shot clock. */
export function drawTable(ctx, state, view) {
  const shake = state.fx.shake > 0 ? Math.sin(state.fx.shake * 62) * state.fx.shake * 9 : 0;
  ctx.save();
  ctx.translate(shake, 0);
  drawFelt(ctx);
  drawTopBar(ctx, state);
  drawKeeperPanel(ctx, state);
  drawYourPanel(ctx, state);
  drawBankStrip(ctx, state);
  drawIntent(ctx, state);
  drawYourPlay(ctx, state, view);
  drawPowers(ctx, state);
  drawHand(ctx, state, view);
  drawKey(ctx);
  drawLedger(ctx, state);
  drawRead(ctx, state);
  drawButtons(ctx, state, view);
  drawHint(ctx, state);
  drawFoot(ctx, state);
  ctx.restore();
}

/** The table's ground: a dark felt with a faint moonlit oval, so the cards sit in a place. */
function drawFelt(ctx) {
  shade(ctx, 0, 0, 1280, 800, '#101c17', PALETTE.night);
  const glow = ctx.createRadialGradient(640, 300, 40, 640, 300, 620);
  glow.addColorStop(0, 'rgba(60,110,86,0.24)');
  glow.addColorStop(1, 'rgba(60,110,86,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1280, 800);
  ctx.strokeStyle = 'rgba(120,170,145,0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(640, 300, 566, 250, 0, 0, Math.PI * 2);
  ctx.stroke();
}

/** The wordmark, the bell counter and the Keeper's name: the strip that never moves. */
function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(6,12,10,0.72)';
  ctx.fillRect(0, 0, 1280, LAYOUT.topBar.h);
  rule(ctx, 0, LAYOUT.topBar.h, 1280, '#2c4a3c');
  label(ctx, 'BRAMBLE', 22, 31, 21, PALETTE.paper, 'left', FONT.display, '700');
  label(ctx, '& BELL', 152, 31, 21, PALETTE.gold, 'left', FONT.display, '700');
  spaced(ctx, 'A DUEL OF CORDS', 256, 30, 11, PALETTE.muted, 'left', FONT.ui, '700', 2.4);
  spaced(ctx, `BELL ${state.bell} OF ${RULES.bellMax}`, 640, 30, 14, PALETTE.paper, 'center', FONT.ui, '700', 3);
  spaced(ctx, 'THE KEEPER OF THE GROVE', 1258, 30, 11, PALETTE.keeper, 'right', FONT.ui, '700', 2);
}

/** The Keeper's panel: its root, its bar, its banked count and its hand as a fan of backs. */
function drawKeeperPanel(ctx, state) {
  const box = LAYOUT.keeper;
  panel(ctx, box.x, box.y, box.w, box.h, 'rgba(20,34,28,0.92)', '#2f4f40', 12);
  hurtRim(ctx, box, state.fx.hurt, 'keeper');
  spaced(ctx, 'THE KEEPER', box.x + 16, box.y + 26, 12, PALETTE.keeper, 'left', FONT.ui, '700', 2.4);
  label(ctx, `${state.keeper.root}`, box.x + 16, box.y + 82, 46, PALETTE.paper, 'left', FONT.display, '700');
  spaced(ctx, 'ROOT', box.x + 78, box.y + 78, 11, PALETTE.muted, 'left', FONT.ui, '700', 2);
  rootBar(ctx, box.x + 16, box.y + 94, 170, state.keeper.root, PALETTE.keeper);
  const bankText = state.keeper.bank > 0 ? `BANKED ${state.keeper.bank}` : 'NO BANK';
  spaced(ctx, bankText, box.x + 16, box.y + 130, 10, state.keeper.bank > 0 ? PALETTE.gold : PALETTE.dim, 'left', FONT.ui, '700', 1.6);
  // Its hand: a fan of backs with the count, so you can see how much it still holds.
  const count = state.keeper.hand.length;
  for (let i = 0; i < Math.min(count, 5); i += 1) {
    drawCard(ctx, { cord: 'reed', number: 0 }, box.x + 220 + i * 17, box.y + 92, 44, 64, { faceDown: true, scale: 0.5 });
  }
  label(ctx, `${count} IN HAND`, box.x + 292, box.y + 130, 10, PALETTE.muted, 'right', FONT.ui, '700');
}

/** Your own panel, the mirror of the Keeper's, in the warmer colour that marks your side. */
function drawYourPanel(ctx, state) {
  const box = LAYOUT.you;
  panel(ctx, box.x, box.y, box.w, box.h, 'rgba(22,38,33,0.94)', '#35604f', 12);
  hurtRim(ctx, box, state.fx.hurt, 'you');
  spaced(ctx, 'YOUR ROOT', box.x + 16, box.y + 26, 12, PALETTE.you, 'left', FONT.ui, '700', 2.4);
  label(ctx, `${state.you.root}`, box.x + 16, box.y + 82, 46, PALETTE.paper, 'left', FONT.display, '700');
  spaced(ctx, 'ROOT', box.x + 78, box.y + 78, 11, PALETTE.muted, 'left', FONT.ui, '700', 2);
  rootBar(ctx, box.x + 16, box.y + 94, 170, state.you.root, PALETTE.you);
  const bankText = state.you.bank > 0 ? `BANKED ${state.you.bank}` : 'NO BANK';
  spaced(ctx, bankText, box.x + 16, box.y + 130, 10, state.you.bank > 0 ? PALETTE.gold : PALETTE.dim, 'left', FONT.ui, '700', 1.6);
  spaced(ctx, `${state.you.hand.length} IN HAND`, box.x + 292, box.y + 130, 10, PALETTE.muted, 'right', FONT.ui, '700', 1.6);
}

/** A rim of the damage colour around the panel that just lost root, fading with the clash. */
function hurtRim(ctx, box, hurt, side) {
  if (hurt === null || hurt.side !== side) return;
  const life = Math.max(0, Math.min(1, hurt.life ?? 1));
  ctx.save();
  ctx.globalAlpha = life;
  ctx.strokeStyle = side === 'keeper' ? PALETTE.gold : PALETTE.hurt;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(box.x - 1, box.y - 1, box.w + 2, box.h + 2, 13);
  ctx.stroke();
  ctx.restore();
}

/** A root as a bar: the share of the opening root still standing. */
function rootBar(ctx, x, y, w, value, colour) {
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(x, y, w, 8);
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, Math.max(0, (value / RULES.root) * w), 8);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 7);
}

/** The bank strip: two slots that fill as cards are banked, and what the bank does for Stone. */
function drawBankStrip(ctx, state) {
  const box = LAYOUT.bank;
  panel(ctx, box.x, box.y, box.w, box.h, 'rgba(16,28,23,0.9)', '#2b4739', 10);
  spaced(ctx, 'BANK', box.x + 12, box.y + 22, 10, PALETTE.muted, 'left', FONT.ui, '700', 2);
  for (let i = 0; i < RULES.bankMax; i += 1) {
    const filled = i < state.you.bank;
    const x = box.x + 68 + i * 44;
    panel(ctx, x, box.y + 10, 36, 36, filled ? '#3b3520' : 'rgba(0,0,0,0.3)', filled ? PALETTE.gold : '#2b4739', 6);
    if (filled) glyph(ctx, 'square', x + 18, box.y + 28, 15, PALETTE.gold);
  }
  spaced(ctx, `STONE +${state.you.bank}`, box.x + 168, box.y + 34, 10, state.you.bank > 0 ? PALETTE.gold : PALETTE.dim, 'left', FONT.ui, '700', 1.6);
  spaced(ctx, state.bankedThisBell ? 'BANKED THIS BELL' : 'ONE BANK A BELL', box.x + 296, box.y + 20, 8, PALETTE.dim, 'right', FONT.ui, '700', 1.2);
}

/** The Keeper's face-up card, its power, and the number a card of yours has to beat. */
function drawIntent(ctx, state) {
  const box = LAYOUT.itsCard;
  const cx = box.x + box.w / 2;
  spaced(ctx, 'ITS CARD', box.x + 4, box.y - 12, 11, PALETTE.keeper, 'left', FONT.ui, '700', 2);
  if (state.intent === null) {
    panel(ctx, box.x, box.y, box.w, box.h, 'rgba(12,22,18,0.8)', '#2b4739', 10);
    label(ctx, '…', cx, box.y + box.h / 2 + 12, 40, PALETTE.dim, 'center', FONT.display, '700');
    spaced(ctx, 'CHOOSING', cx, box.y + box.h + 26, 10, PALETTE.dim, 'center', FONT.ui, '700', 2);
    return;
  }
  const flip = state.fx.flip > 0 ? state.fx.flip / RULES.flip : 0;
  const squash = 1 - Math.abs(flip - 0.5) * 0.24;
  ctx.save();
  ctx.translate(cx, box.y + box.h / 2);
  ctx.scale(squash, 1);
  drawCard(ctx, state.intent, 0, 0, box.w, box.h, { scale: 1, selected: state.intentBanked });
  ctx.restore();
  const power = intentDanger(state);
  label(ctx, `POWER ${power}`, cx, box.y + box.h + 24, 16, PALETTE.paper, 'center', FONT.ui, '700');
  // A one-line warning under its power: what a card of yours has to beat to take this bell.
  spaced(ctx, `BEAT ${power} TO TAKE IT`, cx, box.y + box.h + 42, 10, PALETTE.dim, 'center', FONT.ui, '700', 1.4);
  if (state.intentBanked) spaced(ctx, 'BANKING IT', cx, box.y + box.h + 58, 10, PALETTE.gold, 'center', FONT.ui, '700', 1.6);
}

/** Your played card for this bell, with the power it fought at. */
function drawYourPlay(ctx, state, view) {
  const box = LAYOUT.yourCard;
  const cx = box.x + box.w / 2;
  spaced(ctx, 'YOUR CARD', box.x + box.w - 4, box.y - 12, 11, PALETTE.you, 'right', FONT.ui, '700', 2);
  const card = state.yourPlay ?? (view.chosen ?? null);
  if (card === null) {
    panel(ctx, box.x, box.y, box.w, box.h, 'rgba(12,22,18,0.55)', '#2b4739', 10);
    spaced(ctx, 'CHOOSE', cx, box.y + box.h / 2 + 4, 12, PALETTE.dim, 'center', FONT.ui, '700', 2);
    spaced(ctx, 'FROM YOUR HAND', cx, box.y + box.h / 2 + 24, 9, PALETTE.dim, 'center', FONT.ui, '700', 1.6);
    return;
  }
  const played = state.yourPlay !== null;
  // The card snaps into the slot: it slides up from a little below, and settles in the first
  // tenth of a second of the clash, so a bell has weight the instant it is struck.
  const snap = played && state.fx.slide > 0 ? state.fx.slide / 0.3 : 0;
  const rise = snap * 26;
  ctx.save();
  ctx.globalAlpha = played ? 1 : 0.85;
  drawCard(ctx, card, cx, box.y + box.h / 2 + rise, box.w, box.h, {
    scale: 1,
    selected: !played,
    glow: played && state.result !== null && state.result.winner === 'you' ? PALETTE.gold : null,
  });
  ctx.restore();
  const power = card.number + (card.cord === 'stone' ? state.you.bank : 0);
  label(ctx, `POWER ${power}`, cx, box.y + box.h + 24, 16, PALETTE.paper, 'center', FONT.ui, '700');
  if (played && state.yourBanked) spaced(ctx, 'BANKED', cx, box.y + box.h + 40, 10, PALETTE.gold, 'center', FONT.ui, '700', 1.6);
}

/** The two powers, the margin and the damage: the still that explains the rules in one look. */
function drawPowers(ctx, state) {
  const box = { x: 496, y: 76, w: 288, h: 224 };
  panel(ctx, box.x, box.y, box.w, box.h, 'rgba(8,16,13,0.62)', '#2b4739', 10);
  const midX = box.x + box.w / 2;
  const result = state.result;
  const yourPower = result !== null ? result.yourPower : state.yourPlay !== null ? state.yourPlay.number + state.you.bank : null;
  const itsPower = result !== null ? result.itsPower : state.intent !== null ? state.intent.number + state.keeper.bank : null;

  spaced(ctx, 'YOUR POWER', box.x + 18, box.y + 26, 10, PALETTE.you, 'left', FONT.ui, '700', 1.8);
  spaced(ctx, 'ITS POWER', box.x + box.w - 18, box.y + 26, 10, PALETTE.keeper, 'right', FONT.ui, '700', 1.8);
  label(ctx, yourPower === null ? '—' : String(yourPower), box.x + 52, box.y + 82, 46, PALETTE.paper, 'center', FONT.display, '700');
  label(ctx, itsPower === null ? '—' : String(itsPower), box.x + box.w - 52, box.y + 82, 46, PALETTE.paper, 'center', FONT.display, '700');
  label(ctx, 'VS', midX, box.y + 78, 15, PALETTE.dim, 'center', FONT.ui, '700');

  const margin = yourPower !== null && itsPower !== null ? yourPower - itsPower : null;
  if (margin === null) {
    spaced(ctx, 'ONE CARD EACH', midX, box.y + 122, 11, PALETTE.muted, 'center', FONT.ui, '700', 2);
    spaced(ctx, 'HIGHER POWER WINS THE BELL', midX, box.y + 144, 9, PALETTE.dim, 'center', FONT.ui, '700', 1.6);
    return;
  }
  const colour = margin > 0 ? PALETTE.gold : margin < 0 ? PALETTE.hurt : PALETTE.muted;
  label(ctx, margin > 0 ? `+${margin}` : margin < 0 ? `−${Math.abs(margin)}` : '0', midX, box.y + 126, 34, colour, 'center', FONT.display, '700');
  spaced(ctx, margin > 0 ? 'YOU TAKE IT' : margin < 0 ? 'IT TAKES IT' : 'DEAD BELL', midX, box.y + 146, 10, colour, 'center', FONT.ui, '700', 2);
  if (result === null || result.winner === 'tie') {
    spaced(ctx, 'NO DAMAGE EITHER WAY', midX, box.y + 184, 11, PALETTE.muted, 'center', FONT.ui, '700', 1.8);
    return;
  }
  const toKeeper = result.winner === 'you';
  label(ctx, `−${result.damage}`, midX, box.y + 192, 30, toKeeper ? PALETTE.gold : PALETTE.hurt, 'center', FONT.display, '700');
  spaced(ctx, toKeeper ? 'TO THE KEEPER' : 'TO YOUR ROOT', midX, box.y + 210, 10, toKeeper ? PALETTE.gold : PALETTE.hurt, 'center', FONT.ui, '700', 1.8);
}

/** The clash's own sentence for the hint line under the buttons. */
function bannerLine(result) {
  if (result.winner === 'tie') return `DEAD BELL · BOTH AT ${result.yourPower} · NO DAMAGE`;
  if (result.winner === 'you') return `${result.damage} TO THE KEEPER`;
  return `${result.damage} TO YOUR ROOT`;
}

/** The hand: every card face-up, its number and cord readable, with the chosen one lifted. */
function drawHand(ctx, state, view) {
  spaced(ctx, 'YOUR HAND', 22, 452, 12, PALETTE.muted, 'left', FONT.ui, '700', 2.4);
  spaced(ctx, 'CLICK A CARD · THEN STRIKE (SPACE) OR BANK (B)', 936, 452, 10, PALETTE.dim, 'right', FONT.ui, '700', 1.6);
  state.you.hand.forEach((card, index) => {
    const box = handBox(state, index);
    const chosen = view.chosen !== null && view.chosen.id === card.id;
    // The deal-in: a card comes in from the deck's corner, one after another, and settles.
    const dealt = state.fx.deal > 0 ? Math.max(0, Math.min(1, (state.fx.deal - index * 0.05) / 0.34)) : 1;
    const ease = 1 - (1 - dealt) * (1 - dealt);
    const dx = (1 - ease) * 520;
    const dy = (1 - ease) * 240;
    drawCard(ctx, card, box.x + box.w / 2 + dx, box.y + box.h / 2 + dy, box.w, box.h, {
      scale: 1.22,
      lift: chosen ? 16 : view.hover === index ? 8 : 0,
      selected: chosen,
      dim: view.dimHand === true,
    });
  });
}

/** The cord key: four rows, each with its shape, colour, role and the rule it prints. */
function drawKey(ctx) {
  const box = LAYOUT.key;
  panel(ctx, box.x, box.y, box.w, box.h, 'rgba(14,26,21,0.9)', '#2b4739', 10);
  spaced(ctx, 'THE FOUR CORDS', box.x + 14, box.y + 24, 11, PALETTE.paper, 'left', FONT.ui, '700', 2);
  CORDS.forEach((cord, i) => {
    const y = box.y + 36 + i * 46;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(box.x + 10, y, box.w - 20, 40);
    glyph(ctx, cord.glyph, box.x + 30, y + 20, 18, cord.colour);
    label(ctx, cord.name, box.x + 48, y + 17, 12, cord.colour, 'left', FONT.ui, '700');
    label(ctx, cord.role, box.x + 48, y + 32, 9, PALETTE.paper, 'left', FONT.ui, '700');
    label(ctx, cord.help, box.x + box.w - 12, y + 24, 10, PALETTE.muted, 'right', FONT.ui, '400');
  });
}

/** The ledger: the last bells, one line each, wide enough to read without squinting. */
function drawLedger(ctx, state) {
  const box = { x: 346, y: 312, w: 588, h: 128 };
  panel(ctx, box.x, box.y, box.w, box.h, 'rgba(14,26,21,0.9)', '#2b4739', 10);
  spaced(ctx, 'THE LEDGER', box.x + 14, box.y + 24, 11, PALETTE.paper, 'left', FONT.ui, '700', 2);
  spaced(ctx, 'LATEST FIRST', box.x + box.w - 14, box.y + 24, 9, PALETTE.dim, 'right', FONT.ui, '700', 1.6);
  state.log.slice(0, 4).forEach((entry, i) => {
    const colour = entry.tone === 'you' ? PALETTE.you : entry.tone === 'keeper' ? PALETTE.keeper : PALETTE.muted;
    label(ctx, entry.text, box.x + 14, box.y + 46 + i * 21, 11, colour, 'left', FONT.ui, '400');
  });
}

/** The Keeper's read of you, then its plan for this bell in its own words. */
function drawRead(ctx, state) {
  const box = LAYOUT.read;
  panel(ctx, box.x, box.y, box.w, box.h, 'rgba(14,26,21,0.9)', '#2b4739', 10);
  spaced(ctx, 'ITS READ OF YOU', box.x + 14, box.y + 24, 11, PALETTE.keeper, 'left', FONT.ui, '700', 2);
  const read = readYou(state);
  label(ctx, String(read), box.x + 38, box.y + 78, 40, PALETTE.paper, 'center', FONT.display, '700');
  spaced(ctx, 'EXPECTED POWER', box.x + 64, box.y + 56, 10, PALETTE.muted, 'left', FONT.ui, '700', 1.6);
  const shown = state.you.spent.slice(-5).map((card) => card.number).join(' · ');
  label(ctx, shown === '' ? 'nothing shown yet' : `you showed ${shown}`, box.x + 64, box.y + 76, 11, PALETTE.paper, 'left', FONT.ui, '400');
  // What it means to do this bell, then the habit that beats it.
  rule(ctx, box.x + 14, box.y + 92, box.w - 28, '#2b4739');
  const plan = wrap(ctx, intentLine(state), box.w - 28, 11.5, FONT.ui, '400');
  plan.slice(0, 3).forEach((line, i) => label(ctx, line, box.x + 14, box.y + 112 + i * 16, 11.5, PALETTE.paper, 'left', FONT.ui, '400'));
  const tip = wrap(ctx, 'It answers the card it expects, not the card you hold.', box.w - 28, 10.5, FONT.ui, '400');
  tip.slice(0, 2).forEach((line, i) => label(ctx, line, box.x + 14, box.y + 178 + i * 14, 10.5, PALETTE.muted, 'left', FONT.ui, '400'));
}

/** The two buttons, lit only when they can do something, so the next action is never a guess. */
function drawButtons(ctx, state, view) {
  const live = state.phase === PHASE.YOURS && view.chosen !== null;
  const canBank = live && !state.bankedThisBell && state.you.bank < RULES.bankMax;
  drawButton(ctx, BUTTONS.strike, live, view.press === 'strike');
  drawButton(ctx, BUTTONS.bank, canBank, view.press === 'bank');
}

function drawButton(ctx, box, live, pressed) {
  const fill = live ? (pressed ? '#3c6a52' : '#26493a') : 'rgba(20,32,27,0.7)';
  panel(ctx, box.x, box.y, box.w, box.h, fill, live ? '#5d9a78' : '#2b4739', 8);
  spaced(ctx, box.text, box.x + box.w / 2, box.y + 29, 14, live ? PALETTE.paper : PALETTE.dim, 'center', FONT.ui, '700', 3);
}

/** The one line under the buttons: what the bell is waiting for. */
function drawHint(ctx, state) {
  const text = state.result === null ? state.hint : bannerLine(state.result);
  label(ctx, text, 640, 744, 13, PALETTE.muted, 'center', FONT.ui, '400');
}

/** The keys line and the deck counts at the foot of the table. */
function drawFoot(ctx, state) {
  spaced(ctx, 'CLICK OR 1–6 TO CHOOSE · SPACE STRIKE · B BANK · R NEW DUEL', 22, 782, 10, PALETTE.dim, 'left', FONT.ui, '700', 1.6);
  spaced(ctx, `DECK ${state.you.deck.length} · SPENT ${state.you.spent.length}`, 1258, 782, 10, PALETTE.dim, 'right', FONT.ui, '700', 1.6);
}
