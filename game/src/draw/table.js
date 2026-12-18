// The table itself: the two stalls' panels, the rival's plate, the weighing ribbon, your plate,
// the hand row and the legend column. Layout only, one zone per function.
import { BRASS, INK, INK_SOFT, PAPER, RIVAL, RULES, SUITS, TRIM, YOU, VIEW } from '../config.js';
import { PHASE, bestLot, odeCeiling } from '../duel.js';
import { lotOf } from '../cards.js';
import { cardBack, cardFace, cardStub } from './ticket.js';
import { chip, coinRow, display, fillRound, label, panel, paintCloth, strokeRound, tradeMark } from './felt.js';

export const ZONE = {
  rival: { x: 16, y: 78, w: 268, h: 214 },
  mine: { x: 16, y: 304, w: 268, h: 214 },
  log: { x: 16, y: 530, w: 268, h: 256 },
  plate: { x: 296, y: 78, w: 720, h: 178 },
  ribbon: { x: 296, y: 268, w: 720, h: 58 },
  mine2: { x: 296, y: 338, w: 720, h: 136 },
  hand: { x: 296, y: 486, w: 720, h: 300 },
  legend: { x: 1028, y: 78, w: 236, h: 470 },
  keys: { x: 1028, y: 560, w: 236, h: 226 },
};

export const CARD = { w: 132, h: 182 };
const LOT_CARD = { w: 104, h: 142 };

// The whole frame: cloth, title strip, then every panel over it.
export function paintTable(ctx, duel, ui) {
  paintCloth(ctx, VIEW.w, VIEW.h);
  paintTitleStrip(ctx, duel);
  paintStall(ctx, ZONE.rival, RIVAL, duel.purse.ode, duel, 'ode', ui);
  paintStall(ctx, ZONE.mine, YOU, duel.purse.you, duel, 'you', ui);
  paintRivalPlate(ctx, duel, ui);
  paintRibbon(ctx, duel, ui);
  paintMyPlate(ctx, duel, ui);
  paintHand(ctx, duel, ui);
  paintLegend(ctx);
  paintKeys(ctx, duel, ui);
  paintLog(ctx, duel);
  paintFloaters(ctx, duel);
}

function paintTitleStrip(ctx, duel) {
  ctx.save();
  ctx.fillStyle = 'rgba(60, 34, 12, 0.92)';
  ctx.fillRect(0, 0, VIEW.w, 66);
  ctx.fillStyle = BRASS;
  ctx.fillRect(0, 62, VIEW.w, 4);
  ctx.restore();
  display(ctx, 'THE SAFFRON LOT', 24, 46, 32, '#FFF3D8');
  label(ctx, 'a card duel at the night market', 372, 44, 17, '#E9CFA4', 'left', 400);

  fillRound(ctx, VIEW.w - 244, 14, 220, 38, 19, '#3B2314');
  strokeRound(ctx, VIEW.w - 244, 14, 220, 38, 19, BRASS, 2);
  label(ctx, `ROUND ${duel.round} OF ${RULES.rounds}`, VIEW.w - 134, 40, 20, '#FFE9BC', 'center');
}

// One stall's panel: whose it is, the purse as a numeral and a row of coins, and what it holds. The
// rival's hand is drawn as its backs, so the table shows both hands and not only yours.
function paintStall(ctx, z, who, purse, duel, side, ui) {
  panel(ctx, z.x, z.y, z.w, z.h, side === 'ode' ? '#FBE6D2' : '#FFF6E2');
  const isOde = side === 'ode';
  label(ctx, isOde ? 'RIVAL STALL' : 'YOUR STALL', z.x + 16, z.y + 24, 13, INK_SOFT);
  display(ctx, who.name, z.x + 16, z.y + 52, isOde ? 23 : 25, INK);
  label(ctx, who.stall, z.x + 16, z.y + 72, 15, INK_SOFT, 'left', 400);

  display(ctx, String(purse), z.x + 16, z.y + 124, 44, isOde ? '#8E2A2A' : '#1F6B4A');
  label(ctx, 'COINS LEFT', z.x + 18, z.y + 144, 12, INK_SOFT);
  coinRow(ctx, z.x + 108, z.y + 108, Math.min(purse, 9), 9, 5, 1);
  coinRow(ctx, z.x + 108, z.y + 124, Math.max(0, Math.min(purse - 9, 9)), 9, 5, 1);

  const hand = isOde ? duel.odeHand : duel.hand;
  const pile = isOde ? duel.piles.ode : duel.piles.you;
  label(ctx, `HAND ${hand.length}`, z.x + 16, z.y + 176, 15, INK);
  label(ctx, `DECK ${pile.draw.length}`, z.x + 100, z.y + 176, 15, INK);
  label(ctx, `DISCARD ${pile.discard.length}`, z.x + 182, z.y + 176, 15, INK);
  const brace = duel.brace[side];
  label(ctx, brace > 0 ? `BRACE ${brace}` : 'NO BRACE', z.x + 16, z.y + 196, 14, brace > 0 ? '#1F6B4A' : INK_SOFT, 'left', 400);

  if (isOde) {
    // Her hand, face down: a small vertical fan of seals at the panel's right, one per card she holds.
    hand.slice(0, 5).forEach((card, i) => {
      cardBack(ctx, z.x + z.w - 34, z.y + 90 + i * 7, 22, 32, { mark: ' ' });
    });
  } else {
    // Your draw pile, as a stack with its count on it.
    fillRound(ctx, z.x + z.w - 42, z.y + 96, 28, 38, 4, '#E2C695');
    strokeRound(ctx, z.x + z.w - 42, z.y + 96, 28, 38, 4, INK_SOFT, 1.5);
    label(ctx, String(pile.draw.length), z.x + z.w - 28, z.y + 121, 15, INK, 'center');
  }
}

// The rival's plate: her lead face up, her press face down, the lot total, and one sentence of intent.
function paintRivalPlate(ctx, duel, ui) {
  const z = ZONE.plate;
  panel(ctx, z.x, z.y, z.w, z.h, '#F7E3CB');
  label(ctx, 'MISTRESS ODE LAYS', z.x + 18, z.y + 26, 14, INK_SOFT);

  const cw = LOT_CARD.w;
  const ch = LOT_CARD.h;
  const top = z.y + 16;
  const card2X = z.x + z.w - 18 - cw;
  const card1X = card2X - cw - 16;
  const discX = card1X - 16 - 96;

  if (duel.lead !== null) {
    cardFace(ctx, duel.lead, card1X, top, cw, ch, { lift: ui.leadLift });
    if (duel.press !== null) {
      if (duel.pressShown) cardFace(ctx, duel.press, card2X, top, cw, ch, { lift: 4 });
      else cardBack(ctx, card2X, top, cw, ch, { lift: 4 });
    } else {
      label(ctx, 'no press', card2X + cw / 2, top + ch / 2 + 5, 13, INK_SOFT, 'center', 400);
    }
    const shownTotal = duel.pressShown || duel.press === null ? null : odeCeiling(duel);
    paintTotalDisc(ctx, discX, top + ch / 2, shownTotal === null ? lotShown(duel) : duel.lead.value, shownTotal === null ? 'LOT' : 'UP TO');
  }

  // The sentence of intent, with its number: what the player is answering this round.
  label(ctx, 'INTENT', z.x + 18, z.y + 54, 13, INK_SOFT);
  wrap(ctx, intentLine(duel), z.x + 18, z.y + 80, discX - z.x - 40, 24, 20, INK, 700);
  const best = bestLot(duel);
  label(
    ctx,
    duel.phase === PHASE.pick ? `Best lot you hold: ${best.total} (${best.label})` : 'Lay a lot to answer it.',
    z.x + 18, z.y + 158, 15, INK_SOFT, 'left', 400,
  );
}

function lotShown(duel) {
  if (duel.odeLot !== null && duel.odeLot !== undefined) return duel.odeLot.total;
  const press = duel.pressShown && duel.press !== null ? duel.press.value : 0;
  return duel.lead.value + press;
}

// A big disc with a number in it: the plate's one figure.
function paintTotalDisc(ctx, x, y, total, caption) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + 48, y, 48, 0, Math.PI * 2);
  ctx.fillStyle = '#FFF9EC';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  label(ctx, caption, x + 48, y - 28, 13, INK_SOFT, 'center');
  display(ctx, String(total), x + 48, y + 28, 48, INK, 'center');
}

// The weighing: your lot against hers, and who pays what. The one line the picture must carry.
function paintRibbon(ctx, duel, ui) {
  const z = ZONE.ribbon;
  const picked = duel.pick.map((id) => duel.hand.find((c) => c.id === id)).filter((c) => c !== undefined);
  const prospective = duel.lot === null ? lotOf(picked) : duel.lot;
  const you = prospective.total;
  const ode = duel.pressShown ? lotShown(duel) : null;
  fillRound(ctx, z.x, z.y, z.w, z.h, 10, '#3B2314');
  strokeRound(ctx, z.x, z.y, z.w, z.h, 10, BRASS, 2);
  label(ctx, 'YOUR LOT', z.x + 20, z.y + 15, 11, '#E0C69C');
  display(ctx, String(you), z.x + 20, z.y + 52, 30, '#FFE9BC');
  label(ctx, 'vs', z.x + 148, z.y + 42, 18, '#E0C69C', 'center', 400);
  label(ctx, 'ODE LOT', z.x + 176, z.y + 15, 11, '#E0C69C');
  display(ctx, ode === null ? '--' : String(ode), z.x + 176, z.y + 52, 30, '#FFE9BC');
  if (duel.result !== null) {
    const tone = duel.result.tone === 'you' ? '#8CE0A8' : duel.result.tone === 'ode' ? '#FFA9A0' : '#FFE9BC';
    label(ctx, duel.result.text, z.x + z.w - 16, z.y + 38, 19, tone, 'right');
  } else if (duel.phase === PHASE.pick) {
    const line = picked.length === 0 ? 'Take 1 or 2 cards, then END ROUND' : `${prospective.label.toUpperCase()} FOR ${you}: END ROUND TO LAY IT`;
    label(ctx, line, z.x + z.w - 16, z.y + 38, 17, picked.length === 0 ? '#E0C69C' : '#8CE0A8', 'right', 700);
  } else {
    label(ctx, 'Her press is still face down...', z.x + z.w - 16, z.y + 38, 17, '#E0C69C', 'right', 400);
  }
}

// Your plate: the cards you laid and what they came to.
function paintMyPlate(ctx, duel, ui) {
  const z = ZONE.mine2;
  panel(ctx, z.x, z.y, z.w, z.h, '#FFF3DC');
  label(ctx, 'YOUR LOT', z.x + z.w - 18, z.y + 24, 14, INK_SOFT, 'right');
  const cards = duel.lastPlay !== null && duel.phase !== PHASE.pick ? duel.lastPlay : [];
  if (cards.length === 0) {
    label(ctx, duel.phase === PHASE.pick ? 'Take one or two cards from your hand below, then end the round.' : 'The plate is swept for the next round.', z.x + 18, z.y + 82, 18, INK_SOFT, 'left', 400);
  } else {
    cards.forEach((card, i) => {
      cardFace(ctx, card, z.x + 18 + i * (LOT_CARD.w + 14), z.y + 6, LOT_CARD.w, LOT_CARD.h - 12, {});
    });
    const total = duel.lot === null ? 0 : duel.lot.total;
    const discX = z.x + 18 + cards.length * (LOT_CARD.w + 14) + 12;
    paintTotalDisc(ctx, discX, z.y + 72, total, duel.lot === null ? 'LOT' : duel.lot.label.toUpperCase());
    if (duel.lot !== null && duel.lot.bonus > 0) {
      label(ctx, `+${duel.lot.bonus} from the lot`, discX + 110, z.y + 78, 15, TRIM);
    }
  }
}

// The hand: one row of paper tickets, the pick lifted, the whole row dealt with a small stagger.
export function handLayout(duel) {
  const z = ZONE.hand;
  const n = duel.hand.length;
  const step = n <= 1 ? CARD.w : Math.min(118, (z.w - 40 - CARD.w) / (n - 1));
  const totalW = CARD.w + step * Math.max(0, n - 1);
  return { startX: z.x + (z.w - totalW) / 2, step, baseY: z.y + 64 };
}

function paintHand(ctx, duel, ui) {
  const z = ZONE.hand;
  const { startX, step, baseY } = handLayout(duel);
  label(ctx, 'YOUR HAND', z.x + 4, z.y + 22, 14, INK_SOFT);
  if (duel.phase === PHASE.pick) {
    label(ctx, 'keys 1-7 take a card · SPACE lays the lot · H holds', z.x + z.w - 4, z.y + 22, 13, INK_SOFT, 'right', 400);
  }
  duel.hand.forEach((card, i) => {
    const picked = duel.pick.includes(card.id);
    const hover = ui.hoverCard === card.id;
    cardFace(ctx, card, startX + i * step, baseY, CARD.w, CARD.h, {
      lift: picked ? 24 : hover ? 12 : 0,
      selected: picked,
      dim: duel.phase !== PHASE.pick && !picked,
    });
    label(ctx, String(i + 1), startX + i * step + CARD.w / 2, baseY + CARD.h + 22, 14, INK_SOFT, 'center', 400);
  });
}

// The legend: four trades with their power and the lots that pay a bonus. Rules read from the picture.
function paintLegend(ctx) {
  const z = ZONE.legend;
  panel(ctx, z.x, z.y, z.w, z.h, '#FFF9EC');
  label(ctx, 'THE FOUR TRADES', z.x + 14, z.y + 24, 14, INK_SOFT);
  SUITS.forEach((suit, i) => {
    const y = z.y + 38 + i * 66;
    fillRound(ctx, z.x + 10, y, z.w - 20, 58, 8, suit.pale);
    strokeRound(ctx, z.x + 11, y + 1, z.w - 22, 56, 7, suit.colour, 2);
    cardStub(ctx, suit.key, z.x + 18, y + 9, 26, 40);
    label(ctx, suit.name, z.x + 52, y + 24, 18, suit.colour);
    label(ctx, suit.power, z.x + 52, y + 44, 14, INK);
  });
  label(ctx, 'LOTS', z.x + 14, z.y + 312, 14, INK_SOFT);
  label(ctx, 'matched trade  +3', z.x + 14, z.y + 336, 15, INK);
  label(ctx, 'neighbouring numbers  +2', z.x + 14, z.y + 358, 15, INK);
  label(ctx, 'both together  +5', z.x + 14, z.y + 380, 15, TRIM);
  label(ctx, 'Gap between lots is the hit,', z.x + 14, z.y + 410, 13, INK_SOFT, 'left', 400);
  label(ctx, '6 at most. A level round pays none.', z.x + 14, z.y + 428, 13, INK_SOFT, 'left', 400);
  label(ctx, 'SPICE hits 1 harder. IRON braces 3.', z.x + 14, z.y + 450, 13, INK_SOFT, 'left', 400);
}

// The key column: the two buttons, and what each one does, big enough to click.
function paintKeys(ctx, duel, ui) {
  const z = ZONE.keys;
  panel(ctx, z.x, z.y, z.w, z.h, '#FBE6D2');
  button(ctx, z.x + 12, z.y + 14, z.w - 24, 60, 'END ROUND', 'lay your lot', ui.hoverKey === 'end', duel.phase === PHASE.pick);
  button(ctx, z.x + 12, z.y + 84, z.w - 24, 60, 'HOLD', 'take 2, draw 2', ui.hoverKey === 'hold', duel.phase === PHASE.pick);
  label(ctx, 'KEYS', z.x + 14, z.y + 172, 13, INK_SOFT);
  label(ctx, '1-7 take a card', z.x + 14, z.y + 194, 14, INK);
  label(ctx, 'SPACE  end round', z.x + 14, z.y + 214, 14, INK);
}

function button(ctx, x, y, w, h, title, sub, hover, live) {
  fillRound(ctx, x, y, w, h, 10, live ? (hover ? '#D8451C' : '#B4401C') : '#C9B49B');
  strokeRound(ctx, x, y, w, h, 10, INK, 2.5);
  label(ctx, title, x + w / 2, y + 30, 22, '#FFF3D8', 'center');
  label(ctx, sub, x + w / 2, y + 50, 13, '#FFE0C4', 'center', 400);
}

// The market log: the last four rounds in plain words.
function paintLog(ctx, duel) {
  const z = ZONE.log;
  panel(ctx, z.x, z.y, z.w, z.h, '#FFF6E2');
  label(ctx, 'THE MARKET TALKED', z.x + 14, z.y + 24, 13, INK_SOFT);
  duel.log.slice(-4).forEach((line, i) => {
    const colour = line.tone === 'you' ? '#1F6B4A' : line.tone === 'ode' ? '#8E2A2A' : INK;
    wrap(ctx, line.text, z.x + 14, z.y + 48 + i * 50, z.w - 26, 19, 13, colour, 400);
  });
}

function paintFloaters(ctx, duel) {
  for (const f of duel.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.life * 1.6);
    display(ctx, f.text, f.x, f.y - (1 - f.life) * 40, 54, f.tone === 'you' ? '#1F6B4A' : '#B02525', 'center');
    ctx.restore();
  }
}

// One sentence, with a number in it, naming what ODE is doing and what answers it.
export function intentLine(duel) {
  if (duel.lead === null) return 'The stall is quiet.';
  const suit = SUITS.find((s) => s.key === duel.lead.suit);
  const shown = duel.lead.value;
  if (duel.pressShown) {
    return `ODE shows ${shown} and presses: her lot is ${lotShown(duel)}.`;
  }
  if (duel.press !== null) {
    return `ODE leads ${shown} and keeps a card in the wings: her lot is ${shown} or up to ${odeCeiling(duel)}.`;
  }
  return `ODE leads a single ${suit.name} ${shown}: beat ${shown} and the gap is yours.`;
}

// A small word-wrapping helper, so every line of prose on the table stays inside its panel.
export function wrap(ctx, text, x, y, maxW, lineH, size, colour, weight) {
  ctx.font = `${weight || 400} ${size}px "DejaVu Sans", "Liberation Sans", sans-serif`;
  ctx.fillStyle = colour || INK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const words = text.split(' ');
  let line = '';
  let at = y;
  for (const word of words) {
    const next = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(next).width > maxW && line !== '') {
      ctx.fillText(line, x, at);
      at += lineH;
      line = word;
    } else {
      line = next;
    }
  }
  if (line !== '') ctx.fillText(line, x, at);
  return at;
}

export { PAPER, tradeMark, chip };
