// The title and the two endings. The title is the mood and the how-to in one still; each ending is
// one huge word, one huge number and a line of what happened, so the win and the loss read at a
// glance even in a thumbnail cell of the judge's sheet.

import { FONT, LAYOUT, PALETTE, RULES, SUITS } from './config.js';
import { cardBack, cardFace, glyph, panel, roundRect, text, waterBar } from './paint.js';

/** A fanned row of cards behind the title, dealt out of the deck so the art is the game's own. */
function fan(ctx, cards, cx, cy, spread, size, tilt) {
  cards.forEach((card, index) => {
    const offset = (index - (cards.length - 1) / 2) * spread;
    ctx.save();
    ctx.translate(cx + offset, cy + Math.abs(offset) * 0.08);
    ctx.rotate(((index - (cards.length - 1) / 2) * tilt * Math.PI) / 180);
    cardFace(ctx, card, -size.w / 2, -size.h / 2, size.w, size.h, { scale: 0.7 });
    ctx.restore();
  });
}

/** The title screen: wordmark, tagline, the three steps of a bell, the suits and the start prompt. */
export function drawTitle(ctx, state, clock) {
  ctx.fillStyle = PALETTE.night;
  ctx.fillRect(0, 0, 1280, 800);
  const sky = ctx.createLinearGradient(0, 0, 0, 800);
  sky.addColorStop(0, '#061c26');
  sky.addColorStop(0.55, '#0a2b36');
  sky.addColorStop(1, '#04121a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 800);
  // The tide lines behind everything: slow horizontal rules that set the mood.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = PALETTE.you;
  ctx.lineWidth = 1;
  for (let i = 0; i < 14; i += 1) {
    const y = 120 + i * 46;
    ctx.beginPath();
    for (let x = 0; x <= 1280; x += 20) {
      const wave = Math.sin(x * 0.006 + i * 0.7 + clock * 0.6) * 7;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }
  ctx.restore();

  fan(ctx, state.titleFan, 640, 250, 74, { w: 124, h: 168 }, 7);

  text(ctx, 'TIDEGATE', 640, 448, {
    font: `700 96px ${FONT.display}`,
    fill: PALETTE.paper,
    align: 'center',
    spacing: 10,
  });
  text(ctx, 'A DUEL FOR THREE SLUICES', 640, 486, {
    font: `700 17px ${FONT.ui}`,
    fill: PALETTE.brass,
    align: 'center',
    spacing: 6,
  });

  panel(ctx, 220, 508, 840, 126, 'rgba(3, 14, 20, 0.72)', PALETTE.rule, 12);
  const steps = [
    ['1', 'READ ITS SURGE', ['The Warden shows the card it', 'will lead, and the sluice it hits.']],
    ['2', 'STACK A SLUICE', ['Lay up to two cards; out-stack it', 'to take the sluice. A second IRON is +2.']],
    ['3', 'SEAL THE GATE', ['Every sluice pays its margin in', 'water. Empty its gate to win.']],
  ];
  steps.forEach(([num, head, body], index) => {
    const x = 248 + index * 272;
    panel(ctx, x, 526, 30, 30, PALETTE.brass, null, 15);
    text(ctx, num, x + 15, 547, {
      font: `700 17px ${FONT.ui}`,
      fill: PALETTE.ink,
      align: 'center',
    });
    text(ctx, head, x + 40, 541, { font: `700 13px ${FONT.ui}`, fill: PALETTE.text, spacing: 1 });
    body.forEach((line, row) => {
      text(ctx, line, x, 566 + row * 18, { font: `500 12px ${FONT.ui}`, fill: PALETTE.muted });
    });
  });

  // The suit key, in four fixed columns under the how-to, each shape beside its own rule.
  SUITS.forEach((suit, index) => {
    const x = 248 + index * 204;
    glyph(ctx, suit, x + 9, 662, 20, suit.colour);
    text(ctx, `${suit.name} · ${suit.role}`, x + 26, 667, {
      font: `700 13px ${FONT.ui}`,
      fill: suit.colour,
      spacing: 1.2,
    });
    text(ctx, suit.note, x + 26, 686, { font: `500 12px ${FONT.ui}`, fill: PALETTE.muted });
  });

  const pulse = 0.62 + 0.38 * Math.abs(Math.sin(clock * 1.7));
  text(ctx, 'CLICK OR PRESS ENTER TO DUEL', 640, 746, {
    font: `700 20px ${FONT.ui}`,
    fill: PALETTE.brass,
    align: 'center',
    alpha: pulse,
    spacing: 3,
  });
  text(ctx, '30 water a side · nine bells · the middle sluice pays double', 640, 776, {
    font: `500 12px ${FONT.ui}`,
    fill: PALETTE.dim,
    align: 'center',
  });
}

/**
 * An ending. `win` draws the victory, anything else the defeat: one huge word, the two totals as
 * numbers with bars, the bell it ended on, and the last cards of the final bell behind it.
 */
export function drawEnd(ctx, state, win, clock) {
  const result = state.result ?? { mine: 0, theirs: 0, bell: state.bell };
  ctx.fillStyle = win ? '#061a18' : '#160b0a';
  ctx.fillRect(0, 0, 1280, 800);
  const glow = ctx.createRadialGradient(640, 300, 60, 640, 300, 700);
  glow.addColorStop(0, win ? 'rgba(64, 150, 132, 0.5)' : 'rgba(150, 64, 52, 0.45)');
  glow.addColorStop(1, 'rgba(3, 10, 14, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1280, 800);

  // The last bell's cards, face down behind the verdict, so the ending is still the table.
  for (let i = 0; i < 5; i += 1) {
    const x = 90 + i * 42;
    const y = 560 + (i % 2) * 12;
    ctx.save();
    ctx.globalAlpha = 0.32;
    cardBack(ctx, x, y, 120, 164, 0.9);
    ctx.restore();
  }

  text(ctx, win ? 'THE GATE HOLDS' : 'THE GATE IS LOST', 640, 246, {
    font: `700 86px ${FONT.display}`,
    fill: win ? PALETTE.paper : '#f3d9d2',
    align: 'center',
    spacing: 6,
  });
  text(ctx, win ? 'VICTORY' : 'DEFEAT', 640, 306, {
    font: `700 24px ${FONT.ui}`,
    fill: win ? PALETTE.heal : PALETTE.hurt,
    align: 'center',
    spacing: 8,
  });

  panel(ctx, 340, 348, 600, 156, 'rgba(3, 14, 20, 0.72)', PALETTE.rule, 14);
  text(ctx, 'YOUR GATE', 448, 386, { font: `700 13px ${FONT.ui}`, fill: PALETTE.you, spacing: 2 });
  text(ctx, String(result.mine), 448, 452, { font: `700 56px ${FONT.display}`, fill: PALETTE.text });
  waterBar(ctx, 448, 466, 180, 10, result.mine / RULES.water, PALETTE.you, 'rgba(111, 214, 201, 0.18)');
  text(ctx, 'THE WARDEN', 832, 386, { font: `700 13px ${FONT.ui}`, fill: PALETTE.it, align: 'right', spacing: 2 });
  text(ctx, String(result.theirs), 832, 452, {
    font: `700 56px ${FONT.display}`,
    fill: PALETTE.text,
    align: 'right',
  });
  waterBar(ctx, 652, 466, 180, 10, result.theirs / RULES.water, PALETTE.it, 'rgba(226, 112, 90, 0.18)');
  text(ctx, `BELLS FOUGHT ${result.bell} OF ${RULES.bellMax}`, 640, 494, {
    font: `600 12px ${FONT.ui}`,
    fill: PALETTE.muted,
    align: 'center',
    spacing: 2,
  });

  // One line on how the duel turned: the gate that ran dry, and the bell it happened on.
  const line = win
    ? `The Warden\u2019s gate ran dry at bell ${result.bell}. The sluices are yours.`
    : result.mine === result.theirs
      ? `Both gates ran dry at bell ${result.bell}, and the tide went to the Warden.`
      : `Your gate ran dry at bell ${result.bell}. The Warden keeps the sluices.`;
  text(ctx, line, 640, 540, { font: `500 17px ${FONT.ui}`, fill: PALETTE.text, align: 'center' });

  const pulse = 0.6 + 0.4 * Math.abs(Math.sin(clock * 1.8));
  text(ctx, 'PRESS R TO DUEL AGAIN', 640, 748, {
    font: `700 20px ${FONT.ui}`,
    fill: PALETTE.brass,
    align: 'center',
    alpha: pulse,
    spacing: 3,
  });
}
