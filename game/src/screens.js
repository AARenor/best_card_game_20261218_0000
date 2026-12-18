// The three screens around the table: the title over a fan of dealt cards, the victory with the
// Keeper's root broken, and the defeat with yours. Each one carries the same wordmark and a total,
// so a single frame says what the game is and how it ended, even in a thumbnail.

import { CORDS, FONT, PALETTE, RULES } from './config.js';
import { drawCard } from './card.js';
import { glyph, label, panel, shade, spaced, wrap } from './draw.js';

/** The wordmark, drawn at `y` and centred on `cx`, at `size` pixels. */
export function wordmark(ctx, cx, y, size) {
  ctx.font = `700 ${size}px ${FONT.display}`;
  const a = 'BRAMBLE';
  const b = ' & BELL';
  const wa = ctx.measureText(a).width;
  const wb = ctx.measureText(b).width;
  const left = cx - (wa + wb) / 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText(a, left, y);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(b, left + wa, y);
}

/** A fan of five cards, each at its own angle, as if dealt onto the table. */
function fan(ctx, cards, cx, cy, spread) {
  cards.forEach((card, i) => {
    const angle = (i - (cards.length - 1) / 2) * spread;
    ctx.save();
    ctx.translate(cx + (i - (cards.length - 1) / 2) * 104, cy + Math.abs(i - (cards.length - 1) / 2) * 12);
    ctx.rotate(angle);
    drawCard(ctx, card, 0, 0, 132, 184, { scale: 1.3 });
    ctx.restore();
  });
}

/** The title: wordmark, tagline, how to play in three lines, the cord key, and the prompt. */
export function drawTitle(ctx, state, view) {
  shade(ctx, 0, 0, 1280, 800, '#101f19', '#060b09');
  const glow = ctx.createRadialGradient(640, 250, 30, 640, 250, 520);
  glow.addColorStop(0, 'rgba(70,120,94,0.3)');
  glow.addColorStop(1, 'rgba(70,120,94,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1280, 800);

  fan(ctx, state.titleFan, 640, 262, 0.13);

  wordmark(ctx, 640, 494, 66);
  spaced(ctx, 'A DUEL OF CORDS', 640, 522, 13, PALETTE.gold, 'center', FONT.ui, '700', 5);
  const tagline = 'The Keeper of the Grove turns its card face-up before you choose. One card each, one clash, and the higher power takes the bell.';
  wrap(ctx, tagline, 760, 15, FONT.ui, '400').forEach((line, i) => {
    label(ctx, line, 640, 556 + i * 22, 15, PALETTE.muted, 'center', FONT.ui, '400');
  });

  // Three short rules, in a row, so the loop is readable before the first click.
  const steps = [
    ['1', 'READ ITS CARD', 'Its power and its cord are up before you pick.'],
    ['2', 'CHOOSE YOURS', 'Click a card, then STRIKE it, or BANK it for a bigger Stone later.'],
    ['3', 'TAKE THE BELL', 'Higher power wins it; pierce adds 2, ward cuts 2. Break its root.'],
  ];
  steps.forEach(([num, head, body], i) => {
    const x = 200 + i * 300;
    panel(ctx, x, 620, 272, 88, 'rgba(18,32,26,0.9)', '#2b4739', 10);
    label(ctx, num, x + 22, 662, 26, PALETTE.gold, 'center', FONT.display, '700');
    spaced(ctx, head, x + 42, 646, 10, PALETTE.paper, 'left', FONT.ui, '700', 1.8);
    wrap(ctx, body, 216, 10.5, FONT.ui, '400').slice(0, 2).forEach((line, j) => {
      label(ctx, line, x + 42, 664 + j * 14, 10.5, PALETTE.muted, 'left', FONT.ui, '400');
    });
  });

  // The prompt, pulsing, with the four cord shapes beside it as a last look at the suits.
  const pulse = 0.62 + 0.38 * Math.abs(Math.sin((view.clock ?? 0) * 2.2));
  ctx.save();
  ctx.globalAlpha = pulse;
  spaced(ctx, 'CLICK OR PRESS ENTER TO DUEL', 640, 744, 15, PALETTE.paper, 'center', FONT.ui, '700', 3.4);
  ctx.restore();
  CORDS.forEach((cord, i) => glyph(ctx, cord.glyph, 574 + i * 44, 768, 15, cord.colour));
}

/** The closing screen: a win or a loss, the two cards that ended it, and the two roots. */
export function drawEnd(ctx, state, won) {
  shade(ctx, 0, 0, 1280, 800, won ? '#1b3a2a' : '#3d211a', '#080d0b');
  const glow = ctx.createRadialGradient(640, 330, 40, 640, 330, 640);
  glow.addColorStop(0, won ? 'rgba(120,190,140,0.4)' : 'rgba(200,96,64,0.36)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1280, 800);

  const band = won ? PALETTE.gold : PALETTE.hurt;
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, 1280, 6);
  ctx.fillRect(0, 794, 1280, 6);

  // A top strip: the wordmark on the left, the verdict word on the right, the bell count between.
  wordmark(ctx, 214, 62, 30);
  spaced(ctx, 'THE LAST BELL', 640, 60, 12, PALETTE.muted, 'center', FONT.ui, '700', 3);
  spaced(ctx, won ? 'VICTORY' : 'DEFEAT', 1066, 62, 22, band, 'right', FONT.ui, '700', 5);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(20, 82, 1240, 1);

  // The two cards that ended it, big, with what each fought at.
  const last = state.you.spent[state.you.spent.length - 1] ?? null;
  const its = state.keeper.spent[state.keeper.spent.length - 1] ?? null;
  if (last !== null && its !== null) {
    drawCard(ctx, last, 466, 214, 158, 216, { scale: 1.42, glow: won ? PALETTE.gold : null });
    drawCard(ctx, its, 814, 214, 158, 216, { scale: 1.42, glow: won ? null : PALETTE.hurt });
    label(ctx, `YOUR ${state.result ? state.result.yourPower : last.number}`, 466, 348, 20, PALETTE.you, 'center', FONT.ui, '700');
    label(ctx, `ITS ${state.result ? state.result.itsPower : its.number}`, 814, 348, 20, PALETTE.keeper, 'center', FONT.ui, '700');
    label(ctx, 'vs', 640, 218, 22, PALETTE.muted, 'center', FONT.display, '700');
    spaced(ctx, won ? 'YOUR CARD TOOK IT' : 'ITS CARD TOOK IT', 640, 252, 11, band, 'center', FONT.ui, '700', 2.4);
  }

  // The verdict, named plainly so a thumbnail says win or loss at once.
  panel(ctx, 640 - 104, 380, 208, 42, won ? 'rgba(232,196,122,0.16)' : 'rgba(232,96,60,0.2)', band, 21, 2);
  spaced(ctx, won ? 'VICTORY' : 'DEFEAT', 640, 408, 19, band, 'center', FONT.ui, '700', 5.5);

  const verdict = won ? 'THE GROVE IS YOURS' : 'THE GROVE CLOSES';
  label(ctx, verdict, 640, 486, 52, PALETTE.paper, 'center', FONT.display, '700');
  const lastBell = `the last bell, ${RULES.bellMax}`;
  const reason = won
    ? state.reason === 'bells'
      ? `You held the higher root at ${lastBell}, ${state.you.root} to ${state.keeper.root}.`
      : `The Keeper's root broke at bell ${state.bell}, with ${state.you.root} of yours still standing.`
    : state.reason === 'bells'
      ? `It held the higher root at ${lastBell}, ${state.keeper.root} to ${state.you.root}.`
      : `Your root broke at bell ${state.bell}, with ${state.keeper.root} of the Keeper's still standing.`;
  wrap(ctx, reason, 800, 17, FONT.ui, '400').forEach((line, i) => {
    label(ctx, line, 640, 522 + i * 25, 17, PALETTE.paper, 'center', FONT.ui, '400');
  });

  // The two totals, side by side, as the closing frame's proof of the score.
  panel(ctx, 340, 572, 280, 92, 'rgba(18,32,26,0.94)', '#3d6152', 10);
  panel(ctx, 660, 572, 280, 92, 'rgba(18,32,26,0.94)', '#3d6152', 10);
  spaced(ctx, 'YOUR ROOT', 480, 598, 11, PALETTE.you, 'center', FONT.ui, '700', 2.4);
  spaced(ctx, 'ITS ROOT', 800, 598, 11, PALETTE.keeper, 'center', FONT.ui, '700', 2.4);
  label(ctx, String(state.you.root), 480, 650, 44, PALETTE.paper, 'center', FONT.display, '700');
  label(ctx, String(state.keeper.root), 800, 650, 44, PALETTE.paper, 'center', FONT.display, '700');

  spaced(ctx, `BELLS FOUGHT ${state.bell} · ROOTS FROM ${RULES.root}`, 640, 698, 10, PALETTE.muted, 'center', FONT.ui, '700', 2);
  const pulse = 0.6 + 0.4 * Math.abs(Math.sin((state.clock ?? 0) * 2 + 0.6));
  ctx.save();
  ctx.globalAlpha = pulse;
  spaced(ctx, won ? 'PRESS R TO DUEL AGAIN' : 'PRESS R TO TAKE THE GROVE BACK', 640, 752, 15, PALETTE.paper, 'center', FONT.ui, '700', 3.2);
  ctx.restore();
  CORDS.forEach((cord, i) => glyph(ctx, cord.glyph, 574 + i * 44, 776, 14, cord.colour));
}

/** Where the title's start prompt can be clicked. */
export const START_BOX = { x: 380, y: 716, w: 520, h: 64 };

/** True when a click on the title starts the duel. */
export function startHit(point) {
  return point.x >= START_BOX.x && point.x <= START_BOX.x + START_BOX.w
    && point.y >= START_BOX.y && point.y <= START_BOX.y + START_BOX.h;
}
