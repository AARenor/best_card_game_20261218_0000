// The table: the top bar with both water totals and the Warden's hand, the three sluices with its
// stack above and yours below, the numbers between them, its committed cards sitting as ghosts in
// the sluice they will land in, the gate row, and the hand along the bottom. It draws only what the
// duel state says, and it also answers where the pointer is, so a click and a card cannot disagree.

import { FONT, LANE_NAMES, LAYOUT, PALETTE, RULES, SUITS } from './config.js';
import { settleLane } from './cards.js';
import { PHASE } from './duel.js';
import { postureNote } from './warden.js';
import { cardBack, cardFace, glyph, panel, roundRect, text, waterBar } from './paint.js';

/** The card size in a sluice, from the layout, so the hit test and the drawing share one source. */
const CARD = { w: LAYOUT.lanes.cardW, h: LAYOUT.lanes.cardH, gap: LAYOUT.lanes.gap };

/** Where a sluice's stack sits, given how many cards it holds: centred in its column. */
function stackX(lane, count) {
  const span = count * CARD.w + (count - 1) * CARD.gap;
  return LAYOUT.lanes.x[lane] + (LAYOUT.lanes.w - span) / 2;
}

/** The cards the Warden has committed to `lane` but not yet laid, in the order it will lay them. */
function planned(state, lane) {
  if (state.plan === null || state.phase === PHASE.SETTLE) return [];
  const entries = state.plan.cards.filter((entry) => entry.lane === lane).map((entry) => entry.card);
  // The cards already on the table are the front of the plan, so only the rest are still ghosts.
  return entries.slice(state.it.played[lane].length);
}

/** One water total: the big number, then the cap it is out of, on the same baseline. */
function drawTotal(ctx, x, y, water) {
  text(ctx, String(water), x, y, { font: `700 32px ${FONT.display}`, fill: PALETTE.text });
  const width = ctx.measureText(String(water)).width;
  text(ctx, `/${RULES.water}`, x + width + 8, y, {
    font: `600 15px ${FONT.ui}`,
    fill: PALETTE.muted,
  });
}

/** The Warden's hand, face down: its size is public, its cards are not, and both are on the table. */
function drawItsHand(ctx, state) {
  const x = 906;
  const count = state.it.hand.length;
  text(ctx, `ITS HAND \u00b7 ${count}`, x, 34, {
    font: `700 12px ${FONT.ui}`,
    fill: PALETTE.it,
    spacing: 2,
  });
  for (let i = 0; i < Math.min(count, 7); i += 1) {
    ctx.save();
    ctx.globalAlpha = 0.92;
    cardBack(ctx, x + i * 24, 44, 20, 32, 0.4);
    ctx.restore();
  }
  if (count === 0) {
    text(ctx, 'empty', x, 66, { font: `500 13px ${FONT.ui}`, fill: PALETTE.dim });
  }
}

/** The top bar: the title mark, both water totals as numbers and bars, its hand, and the bell. */
function drawTopBar(ctx, state) {
  const bar = LAYOUT.topBar;
  ctx.fillStyle = 'rgba(3, 12, 18, 0.92)';
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  ctx.fillStyle = PALETTE.brassDim;
  ctx.fillRect(bar.x, bar.y + bar.h - 2, bar.w, 2);

  text(ctx, 'TIDEGATE', 40, 40, { font: `700 30px ${FONT.display}`, fill: PALETTE.paper, spacing: 3 });
  text(ctx, 'A DUEL FOR THREE SLUICES', 41, 66, {
    font: `600 12px ${FONT.ui}`,
    fill: PALETTE.brass,
    spacing: 2.4,
  });

  // Your water, then the Warden's, each a number, its cap and a bar.
  text(ctx, 'YOUR GATE', 376, 34, { font: `700 12px ${FONT.ui}`, fill: PALETTE.you, spacing: 2 });
  drawTotal(ctx, 376, 68, state.you.water);
  waterBar(ctx, 376, 76, 230, 8, state.you.water / RULES.water, PALETTE.you, 'rgba(111, 214, 201, 0.16)');

  text(ctx, 'THE WARDEN', 650, 34, { font: `700 12px ${FONT.ui}`, fill: PALETTE.it, spacing: 2 });
  drawTotal(ctx, 650, 68, state.it.water);
  waterBar(ctx, 650, 76, 230, 8, state.it.water / RULES.water, PALETTE.it, 'rgba(226, 112, 90, 0.16)');

  drawItsHand(ctx, state);

  text(ctx, `BELL ${state.bell} / ${RULES.bellMax}`, 1240, 44, {
    font: `700 16px ${FONT.ui}`,
    fill: PALETTE.brass,
    align: 'right',
    spacing: 1.6,
  });
}

/** One sluice: its name, the Warden's stack and committed ghosts, the two totals, and your stack. */
function drawLane(ctx, state, lane) {
  const x = LAYOUT.lanes.x[lane];
  const w = LAYOUT.lanes.w;
  const spring = lane === 1;
  const base = spring ? 'rgba(20, 62, 74, 0.72)' : 'rgba(13, 40, 50, 0.62)';
  panel(ctx, x, LAYOUT.lanes.y + 4, w, LAYOUT.lanes.h, base, spring ? PALETTE.brassDim : PALETTE.rule, 14, spring ? 2 : 1);
  if (spring) {
    text(ctx, 'SPRING \u00b7 PAYS DOUBLE', x + w / 2, LAYOUT.label.spring, {
      font: `700 11px ${FONT.ui}`,
      fill: PALETTE.brass,
      align: 'center',
      spacing: 1.8,
    });
  }
  text(ctx, LANE_NAMES[lane], x + w / 2, spring ? LAYOUT.label.name : LAYOUT.label.plain, {
    font: `700 13px ${FONT.ui}`,
    fill: spring ? PALETTE.brass : PALETTE.muted,
    align: 'center',
    spacing: 2.2,
  });

  const mine = state.you.played[lane];
  const theirs = state.it.played[lane];
  const ghosts = planned(state, lane);
  const committed = ghosts.length > 0;
  // A sluice the player is winning right now glows at its edge, so the board reads at a glance
  // without reading a single number.
  const result = settleLane(mine, [...theirs, ...ghosts], spring);
  if (result.winner === 'you' || result.winner === 'it') {
    ctx.save();
    roundRect(ctx, x + 2, LAYOUT.lanes.y + 6, w - 4, LAYOUT.lanes.h - 4, 13);
    ctx.strokeStyle = result.winner === 'you' ? 'rgba(111, 214, 201, 0.5)' : 'rgba(226, 112, 90, 0.42)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  if (committed) {
    text(ctx, 'COMMITTED', x + w - 14, spring ? LAYOUT.label.name : LAYOUT.label.plain, {
      font: `700 10px ${FONT.ui}`,
      fill: PALETTE.brass,
      align: 'right',
      spacing: 1.4,
    });
  }
  const total = theirs.length + ghosts.length;

  // The Warden's side, face up: its cards are on the table, so its side is never a mystery. The ones
  // it has not laid yet are drawn as ghosts in the sluice they are committed to.
  if (total === 0) {
    text(ctx, 'nothing committed', x + w / 2, LAYOUT.itsRow + 74, {
      font: `500 14px ${FONT.ui}`,
      fill: PALETTE.dim,
      align: 'center',
    });
  }
  const ix = stackX(lane, Math.max(total, 1));
  theirs.forEach((card, index) => {
    cardFace(ctx, card, ix + index * (CARD.w + CARD.gap), LAYOUT.itsRow, CARD.w, CARD.h, {
      tag: index > 0 && card.suit === 'iron' ? `+${RULES.ironBonus}` : null,
    });
  });
  // A committed card is drawn as a ghost with a dashed brass edge: it is on the table, it is not
  // played yet, and the difference is visible without a word.
  ghosts.forEach((card, index) => {
    const gx = ix + (theirs.length + index) * (CARD.w + CARD.gap);
    cardFace(ctx, card, gx, LAYOUT.itsRow, CARD.w, CARD.h, { alpha: 0.88 });
    ctx.save();
    ctx.setLineDash([7, 5]);
    roundRect(ctx, gx - 3, LAYOUT.itsRow - 3, CARD.w + 6, CARD.h + 6, CARD.w * 0.11);
    ctx.strokeStyle = 'rgba(224, 183, 106, 0.95)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  });

  // The measure: what each side holds or will hold, and the number the sluice is worth right now.
  const measureY = LAYOUT.measure.y;
  panel(ctx, x + 16, measureY, w - 32, LAYOUT.measure.h, 'rgba(4, 16, 22, 0.75)', PALETTE.ruleSoft, 10);
  text(ctx, String(result.it), x + 58, measureY + 44, {
    font: `700 32px ${FONT.display}`,
    fill: PALETTE.it,
    align: 'center',
  });
  text(ctx, String(result.you), x + w - 58, measureY + 44, {
    font: `700 32px ${FONT.display}`,
    fill: PALETTE.you,
    align: 'center',
  });
  text(ctx, 'VS', x + w / 2, measureY + 30, {
    font: `700 12px ${FONT.ui}`,
    fill: PALETTE.dim,
    align: 'center',
    spacing: 2,
  });
  if (result.winner === 'you' && result.damage > 0) {
    text(ctx, `+${result.damage}`, x + w / 2, measureY + 54, {
      font: `700 21px ${FONT.ui}`,
      fill: PALETTE.you,
      align: 'center',
    });
  } else if (result.winner === 'it' && result.youTake > 0) {
    text(ctx, `-${result.youTake}`, x + w / 2, measureY + 54, {
      font: `700 21px ${FONT.ui}`,
      fill: PALETTE.hurt,
      align: 'center',
    });
  } else {
    text(ctx, result.winner === 'tie' ? 'level' : 'open', x + w / 2, measureY + 52, {
      font: `600 15px ${FONT.ui}`,
      fill: PALETTE.muted,
      align: 'center',
    });
  }

  // Your stack, with the room left shown as empty slots so the limit is visible.
  const mx = stackX(lane, RULES.laneMax);
  for (let slot = 0; slot < RULES.laneMax; slot += 1) {
    const card = mine[slot];
    const cx = mx + slot * (CARD.w + CARD.gap);
    if (card === undefined) {
      ctx.save();
      ctx.setLineDash([6, 6]);
      roundRect(ctx, cx, LAYOUT.myRow, CARD.w, CARD.h, CARD.w * 0.09);
      ctx.strokeStyle = 'rgba(143, 169, 179, 0.32)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
      text(ctx, 'lay here', cx + CARD.w / 2, LAYOUT.myRow + CARD.h / 2 + 5, {
        font: `500 12px ${FONT.ui}`,
        fill: PALETTE.dim,
        align: 'center',
      });
    } else {
      cardFace(ctx, card, cx, LAYOUT.myRow, CARD.w, CARD.h, {
        tag: slot > 0 && card.suit === 'iron' ? `+${RULES.ironBonus}` : null,
      });
    }
  }
}

/** The damage numbers that rise and fade over a sluice. */
function drawFloats(ctx, state) {
  for (const item of state.floats) {
    const x = LAYOUT.lanes.x[item.lane] + LAYOUT.lanes.w / 2;
    const rise = (1.5 - item.life) * 46;
    const y = LAYOUT.measure.y + 20 - rise;
    const alpha = Math.min(1, item.life * 1.4);
    const fill = item.kind === 'hurt' ? PALETTE.hurt : item.kind === 'it' ? PALETTE.it : PALETTE.you;
    text(ctx, item.text, x, y, {
      font: `700 ${item.kind === 'hit' || item.kind === 'hurt' ? 46 : 30}px ${FONT.display}`,
      fill,
      align: 'center',
      alpha,
    });
  }
}

/** The gate row: the seal button, the Warden's posture and plan, and the last line of the duel log. */
function drawGate(ctx, state) {
  const row = LAYOUT.gate;
  ctx.fillStyle = 'rgba(4, 16, 22, 0.8)';
  ctx.fillRect(row.x, row.y, row.w, row.h);
  ctx.fillStyle = PALETTE.ruleSoft;
  ctx.fillRect(row.x, row.y, row.w, 1);

  // The gate button says what the bell is waiting for: a card, a seal, or the Warden's answer.
  const open = state.phase === PHASE.YOURS;
  const armed = open && state.you.played.some((lane) => lane.length > 0);
  const label = armed ? 'SEAL THE GATE  \u23ce' : open ? 'LAY A CARD FIRST' : 'THE WARDEN ANSWERS';
  const bx = 40;
  const by = row.y + 6;
  panel(ctx, bx, by, 260, 40, armed ? PALETTE.brass : 'rgba(224, 183, 106, 0.12)', null, 8);
  text(ctx, label, bx + 130, by + 26, {
    font: `700 15px ${FONT.ui}`,
    fill: armed ? PALETTE.ink : PALETTE.brassDim,
    align: 'center',
    spacing: 1.4,
  });
  text(ctx, 'click a card then a sluice', 320, row.y + 32, {
    font: `500 13px ${FONT.ui}`,
    fill: PALETTE.muted,
    maxWidth: 300,
  });

  // The Warden's posture, named, with what it means: the counter is a choice, not a guess.
  const posture = state.posture ?? 'COVER';
  text(ctx, `THE WARDEN \u00b7 ${posture}`, 664, row.y + 22, {
    font: `700 13px ${FONT.ui}`,
    fill: PALETTE.it,
    spacing: 1.6,
  });
  text(ctx, postureNote(posture), 664, row.y + 41, {
    maxWidth: 400,
    font: `500 13px ${FONT.ui}`,
    fill: PALETTE.muted,
  });
  const line = state.log[state.log.length - 1] ?? '';
  text(ctx, line, 1240, row.y + 32, {
    font: `500 13px ${FONT.ui}`,
    fill: PALETTE.text,
    align: 'right',
    maxWidth: 520,
  });
}

/** The hand along the bottom: the player's cards, the picked one lifted, the count beside it. */
function drawHand(ctx, state) {
  const hand = state.you.hand;
  text(ctx, 'YOUR HAND', 40, LAYOUT.hint.y + 14, {
    font: `700 12px ${FONT.ui}`,
    fill: PALETTE.you,
    spacing: 2.2,
  });
  text(ctx, `${hand.length} cards \u00b7 ${state.you.deck.length} in the deck`, 168, LAYOUT.hint.y + 14, {
    font: `500 12px ${FONT.ui}`,
    fill: PALETTE.muted,
  });
  // The hand is centred on the table, so a short hand sits in the middle of the frame and a full
  // one runs to both rails.
  const card = { w: LAYOUT.hand.w, h: LAYOUT.hand.h };
  const stride = card.w + LAYOUT.hand.gap;
  const span = Math.max(1, hand.length) * stride - LAYOUT.hand.gap;
  const x0 = Math.round((1280 - span) / 2);
  hand.forEach((held, index) => {
    const x = x0 + index * stride;
    const picked = state.picked === index;
    const lift = picked ? 18 : 0;
    cardFace(ctx, held, x, LAYOUT.hand.y - lift, card.w, card.h, {
      highlight: picked ? 1 : 0,
      dim: state.phase === PHASE.SETTLE || state.phase === PHASE.OVER ? 0.3 : 0,
      tag: `${index + 1}`,
    });
  });
  if (hand.length === 0) {
    text(ctx, 'your hand is empty: the sluices must stand as they are', 640, LAYOUT.hand.y + 60, {
      font: `600 16px ${FONT.ui}`,
      fill: PALETTE.dim,
      align: 'center',
    });
  }
}

/** The suit key, printed under the hand: each suit, its shape, its colour and its role. */
function drawKey(ctx, state) {
  const y = LAYOUT.foot.y + 3;
  text(ctx, 'THE FOUR WATERS', 40, y + 2, {
    font: `700 10px ${FONT.ui}`,
    fill: PALETTE.dim,
    spacing: 1.8,
  });
  // Fixed columns, so the suit name and its rule can never run into each other.
  SUITS.forEach((suit, index) => {
    const x = 178 + index * 272;
    glyph(ctx, suit, x + 7, y - 1, 11, suit.colour);
    text(ctx, suit.name, x + 19, y + 2, {
      font: `700 11px ${FONT.ui}`,
      fill: suit.colour,
      spacing: 0.8,
    });
    text(ctx, suit.note, x + 80, y + 2, {
      font: `500 11px ${FONT.ui}`,
      fill: PALETTE.muted,
    });
  });
}

/** Everything the table is, drawn once per frame from the duel state. */
export function drawTable(ctx, state, view) {
  ctx.fillStyle = PALETTE.night;
  ctx.fillRect(0, 0, 1280, 800);
  // The felt: a soft pool of light behind the sluices, so the middle of the frame is not empty.
  const glow = ctx.createRadialGradient(640, 300, 40, 640, 300, 620);
  glow.addColorStop(0, 'rgba(28, 78, 92, 0.55)');
  glow.addColorStop(1, 'rgba(5, 18, 26, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 92, 1280, 428);
  for (let i = 0; i < 3; i += 1) drawLane(ctx, state, i);
  drawTopBar(ctx, state);
  drawGate(ctx, state);
  drawHand(ctx, state);
  drawKey(ctx, state);
  drawFloats(ctx, state);
  if (state.fx.shake > 0) {
    ctx.fillStyle = `rgba(239, 122, 92, ${state.fx.shake * 0.1})`;
    ctx.fillRect(0, 0, 1280, 800);
  }
  if (view.point !== null) drawCursor(ctx, view.point, state);
}

/** A small brass ring where the pointer is, so the mouse is part of the picture. */
function drawCursor(ctx, point, state) {
  const lane = laneAt(point);
  if (lane === -1 || state.phase !== PHASE.YOURS) return;
  const x = LAYOUT.lanes.x[lane];
  roundRect(ctx, x + 4, LAYOUT.myRow - 4, LAYOUT.lanes.w - 8, LAYOUT.lanes.cardH + 8, 14);
  ctx.strokeStyle = 'rgba(224, 183, 106, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** Which sluice a table point falls in, or -1. */
export function laneAt(point) {
  if (point.y < LAYOUT.lanes.y || point.y > LAYOUT.lanes.y + LAYOUT.lanes.h) return -1;
  for (let lane = 0; lane < 3; lane += 1) {
    const x = LAYOUT.lanes.x[lane];
    if (point.x >= x && point.x <= x + LAYOUT.lanes.w) return lane;
  }
  return -1;
}

/** Which hand card a table point falls on, or -1. */
export function handAt(point, count) {
  if (point.y < LAYOUT.hand.y - 24) return -1;
  const stride = LAYOUT.hand.w + LAYOUT.hand.gap;
  const span = Math.max(1, count) * stride - LAYOUT.hand.gap;
  const x0 = Math.round((1280 - span) / 2);
  const index = Math.floor((point.x - x0) / stride);
  if (index < 0 || index >= count) return -1;
  const x = x0 + index * stride;
  if (point.x > x + LAYOUT.hand.w) return -1;
  return index;
}

/** True when the seal button was pressed. */
export function sealAt(point) {
  return point.x >= 40 && point.x <= 300 && point.y >= LAYOUT.gate.y + 6 && point.y <= LAYOUT.gate.y + 46;
}
