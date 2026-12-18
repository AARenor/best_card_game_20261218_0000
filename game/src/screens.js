// The three screens around a duel: the title, the victory and the defeat. Each one paints a full
// 1280x800 frame of its own, so a screenshot of it is a screen the player really sees.
import { PALETTE, SUITS, VIEW } from './config.js';
import { drawCard, drawSigil, drawSuitChip, roundRect } from './cards.js';
import { wrap } from './table.js';

/** A big lantern behind the title, drawn from rings and a flame. */
function lantern(ctx, cx, cy, scale, time) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  const gradient = ctx.createRadialGradient(0, 0, 10, 0, 0, 210);
  gradient.addColorStop(0, 'rgba(255, 214, 140, 0.30)');
  gradient.addColorStop(0.5, 'rgba(120, 210, 200, 0.10)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, 210, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(232, 199, 120, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 118, 0, Math.PI * 2);
  ctx.stroke();

  // The flame inside, breathing with the clock.
  const flicker = 1 + Math.sin(time * 3.1) * 0.05 + Math.sin(time * 7.7) * 0.02;
  ctx.save();
  ctx.scale(1, flicker);
  const flame = ctx.createLinearGradient(0, -70, 0, 70);
  flame.addColorStop(0, '#ffe9b8');
  flame.addColorStop(0.55, '#ff9d42');
  flame.addColorStop(1, '#a34d06');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.bezierCurveTo(46, -30, 52, 26, 0, 62);
  ctx.bezierCurveTo(-52, 26, -46, -30, 0, -78);
  ctx.fill();
  ctx.restore();

  // Moth wings, symmetrical, faint: the garden's mark.
  ctx.fillStyle = 'rgba(232, 199, 120, 0.20)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.quadraticCurveTo(side * 96, -66, side * 104, 6);
    ctx.quadraticCurveTo(side * 72, 44, 0, 20);
    ctx.fill();
  }
  ctx.restore();
}

/** The title screen: the game's name, its promise, and the two ways in. */
export function drawTitle(ctx, time, best) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#04090b');
  sky.addColorStop(0.55, '#0a1a1b');
  sky.addColorStop(1, '#123033');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  lantern(ctx, VIEW.width / 2, 268, 1.0, time);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = 'rgba(232, 199, 120, 0.7)';
  ctx.font = '600 15px Georgia, serif';
  ctx.fillText('A D U E L   O F   L A M P L I G H T', VIEW.width / 2, 84);

  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '800 92px Georgia, "Times New Roman", serif';
  ctx.fillText('MOTHFALL', VIEW.width / 2, 470);

  ctx.fillStyle = 'rgba(232, 199, 120, 0.9)';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('Three cards to a flight. The garden goes to whoever still burns.', VIEW.width / 2, 510);

  // The four flames in a row, with their roles, so the game's grammar is on the title.
  const rowY = 588;
  SUITS.forEach((suit, i) => {
    const x = VIEW.width / 2 + (i - 1.5) * 168;
    drawSuitChip(ctx, suit.key, x, rowY, 15);
    ctx.fillStyle = PALETTE.bone;
    ctx.font = '700 13px Georgia, serif';
    ctx.fillText(suit.name, x, rowY + 32);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '600 11px Georgia, serif';
    ctx.fillText(suit.role, x, rowY + 48);
  });

  // The start plate.
  const pulse = 0.62 + 0.38 * Math.sin(time * 2.2);
  roundRect(ctx, VIEW.width / 2 - 190, 660, 380, 58, 12);
  ctx.fillStyle = `rgba(232, 199, 120, ${0.10 + pulse * 0.10})`;
  ctx.fill();
  ctx.strokeStyle = `rgba(232, 199, 120, ${0.4 + pulse * 0.45})`;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 21px Georgia, serif';
  ctx.fillText('PRESS  ENTER  TO  TAKE  A  CHAIR', VIEW.width / 2, 696);

  ctx.fillStyle = 'rgba(207, 216, 205, 0.5)';
  ctx.font = '600 12px Georgia, serif';
  ctx.fillText('Click cards or press 1–5 to choose · Space flies · P passes · Esc clears · M mutes', VIEW.width / 2, 748);

  if (best > 0) {
    ctx.fillStyle = 'rgba(232, 199, 120, 0.65)';
    ctx.font = '600 12px Georgia, serif';
    ctx.fillText(`Duels won this visit: ${best}`, VIEW.width / 2, 772);
  }
  ctx.restore();
}

/** The end screen's shared plate, with the ring of cards behind it. */
function endPlate(ctx, time, accent) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#04090b');
  sky.addColorStop(1, accent === 'win' ? '#123b34' : '#2a1116');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  const gradient = ctx.createRadialGradient(VIEW.width / 2, 300, 20, VIEW.width / 2, 300, 520);
  gradient.addColorStop(0, accent === 'win' ? 'rgba(143, 224, 138, 0.22)' : 'rgba(255, 107, 94, 0.18)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // A slow ring of petals / embers, deterministic from the clock.
  for (let i = 0; i < 18; i += 1) {
    const angle = time * (accent === 'win' ? 0.22 : -0.16) + (i / 18) * Math.PI * 2;
    const radius = 300 + Math.sin(time * 0.8 + i) * 26;
    const x = VIEW.width / 2 + Math.cos(angle) * radius;
    const y = 300 + Math.sin(angle) * radius * 0.52;
    ctx.save();
    ctx.globalAlpha = 0.22 + 0.2 * Math.sin(time * 2 + i);
    ctx.fillStyle = accent === 'win' ? PALETTE.gold : PALETTE.danger;
    ctx.beginPath();
    ctx.ellipse(x, y, 7, 3.4, angle, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** The victory screen: the garden taken, the tally, and the way back. */
export function drawVictory(ctx, state, time) {
  endPlate(ctx, time, 'win');
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText('T H E   G A R D E N   I S   Y O U R S', VIEW.width / 2, 118);

  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '800 84px Georgia, serif';
  ctx.fillText('MOTHS TO LIGHT', VIEW.width / 2, 212);

  ctx.fillStyle = 'rgba(207, 216, 205, 0.78)';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText(`${state.rivalName} folds its wings at ${Math.max(0, state.rival.life)} life.`, VIEW.width / 2, 252);

  // The flight that won it, face up, as the flourish.
  const shown = state.finalFlights.player.length > 0 ? state.finalFlights.player : state.player.hand.slice(0, 3);
  const w = 108;
  const h = 152;
  const gap = 26;
  const total = shown.length * w + (shown.length - 1) * gap;
  shown.forEach((card, i) => {
    const x = VIEW.width / 2 - total / 2 + i * (w + gap);
    const lift = Math.sin(time * 2 + i * 0.7) * 6;
    drawCard(ctx, card, x, 300 + lift, w, h, { lift: 3 });
  });
  if (shown.length === 0) {
    drawSigil(ctx, 'ember', VIEW.width / 2, 370, 96, PALETTE.gold);
  }
  if (state.lastClash !== null) {
    ctx.fillStyle = 'rgba(232, 199, 120, 0.9)';
    ctx.font = '700 13px Georgia, serif';
    ctx.fillText(`THE LAST FLIGHT — ${state.lastClash.player.power} TO ${state.lastClash.rival.power}`, VIEW.width / 2, 480);
  }

  // The tally: rounds, best flight, life left.
  const best = state.roundHistory.reduce((top, round) => Math.max(top, round.playerPower), 0);
  const stats = [
    ['ROUNDS', String(state.roundHistory.length)],
    ['BEST FLIGHT', `${best} power`],
    ['LIFE LEFT', `${Math.max(0, state.player.life)} / 20`],
  ];
  stats.forEach(([label, value], i) => {
    const x = VIEW.width / 2 + (i - 1) * 240;
    roundRect(ctx, x - 100, 500, 200, 84, 10);
    ctx.fillStyle = 'rgba(8, 20, 22, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 199, 120, 0.3)';
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 11px Georgia, serif';
    ctx.fillText(label, x, 526);
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = '800 26px Georgia, serif';
    ctx.fillText(value, x, 562);
  });

  const pulse = 0.6 + 0.4 * Math.sin(time * 2.4);
  roundRect(ctx, VIEW.width / 2 - 200, 626, 400, 56, 12);
  ctx.fillStyle = `rgba(232, 199, 120, ${0.08 + pulse * 0.1})`;
  ctx.fill();
  ctx.strokeStyle = `rgba(232, 199, 120, ${0.4 + pulse * 0.4})`;
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 19px Georgia, serif';
  ctx.fillText('PRESS  ENTER  FOR  ANOTHER  DUEL', VIEW.width / 2, 661);
  ctx.restore();
}

/** The defeat screen: the lantern out, what went wrong, and the way back. */
export function drawDefeat(ctx, state, time) {
  endPlate(ctx, time, 'loss');
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = PALETTE.danger;
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText('T H E   L A N T E R N   G O E S   O U T', VIEW.width / 2, 118);

  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '800 84px Georgia, serif';
  ctx.fillText('THE COURT HOLDS', VIEW.width / 2, 212);

  ctx.fillStyle = 'rgba(207, 216, 205, 0.78)';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText(`${state.rivalName} keeps the garden with ${Math.max(0, state.rival.life)} life to spare.`, VIEW.width / 2, 252);

  // The last round's two flights, face up, as the post-mortem.
  const result = state.lastClash;
  if (result !== null) {
    const mine = state.finalFlights.player;
    const theirs = state.finalFlights.rival;
    const drawRow = (cards, cx, y, label, color) => {
      const w = 84;
      const h = 118;
      const gap = 12;
      const total = cards.length * w + Math.max(0, cards.length - 1) * gap;
      ctx.fillStyle = color;
      ctx.font = '700 12px Georgia, serif';
      ctx.fillText(label, cx, y - 12);
      cards.forEach((card, i) => drawCard(ctx, card, cx - total / 2 + i * (w + gap), y, w, h, { dim: true }));
    };
    drawRow(theirs, VIEW.width / 2, 288, `${state.rivalName.toUpperCase()} — ${result.rival.power} POWER`, PALETTE.rose);
    drawRow(mine, VIEW.width / 2, 438, `YOU — ${result.player.power} POWER`, PALETTE.cyan);
  }

  ctx.fillStyle = 'rgba(207, 216, 205, 0.7)';
  ctx.font = '600 15px Georgia, serif';
  const lesson = result === null
    ? 'A flight wants a suit, a run, or a pair: three loose cards are only their sum.'
    : result.winner === 'rival' && result.rivalCounters
      ? 'The counter wheel beat you: lead a suit that smothers theirs.'
      : 'More power wins the flight; Thorn pierces, Dew mends, Gloom drains.';
  const lessonLines = wrap(lesson, 760, ctx);
  lessonLines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 590 + i * 22));

  // The margin that decided the last flight, so the loss has a number on it.
  if (result !== null) {
    const margin = Math.abs(result.margin);
    ctx.fillStyle = result.winner === 'player' ? PALETTE.gold : PALETTE.danger;
    ctx.font = '700 15px Georgia, serif';
    ctx.fillText(result.winner === null
      ? 'The last flight was even: neither side gave ground.'
      : `${result.winner === 'player' ? 'You' : 'The Court'} took the last flight by ${margin}.`,
      VIEW.width / 2, 590 + lessonLines.length * 22 + 6);
  }

  const pulse = 0.6 + 0.4 * Math.sin(time * 2.4);
  roundRect(ctx, VIEW.width / 2 - 200, 646, 400, 56, 12);
  ctx.fillStyle = `rgba(255, 107, 94, ${0.07 + pulse * 0.09})`;
  ctx.fill();
  ctx.strokeStyle = `rgba(255, 107, 94, ${0.35 + pulse * 0.4})`;
  ctx.stroke();
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '800 19px Georgia, serif';
  ctx.fillText('PRESS  ENTER  TO  TRY  AGAIN', VIEW.width / 2, 681);
  ctx.restore();
}
