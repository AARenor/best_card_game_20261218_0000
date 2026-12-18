// The title and the two endings. The title is the mood and the how-to in one still; each ending is the
// verdict, the final book and the one weighing that decided it, so a still of either says what
// happened without a word of explanation.
import { ORES, PALETTE, VIEW } from './config.js';
import { glyph, line, paintRoom, smallCaps } from './brushes.js';

/** A big headline, shrunk until it fits the stage, with a dark rim so it reads on any wall. */
function headline(ctx, text, cx, y, size, fill, maxWidth) {
  ctx.save();
  ctx.textAlign = 'center';
  let px = size;
  for (; px > 40; px -= 2) {
    ctx.font = `700 ${px}px "Trebuchet MS", "Segoe UI", sans-serif`;
    if (ctx.measureText(text).width <= (maxWidth ?? VIEW.width - 120)) break;
  }
  ctx.font = `700 ${px}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.fillStyle = 'rgba(2, 7, 6, 0.9)';
  for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, -2], [-2, 2], [2, 2]]) {
    ctx.fillText(text, cx + dx, y + dy);
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, cx, y);
  ctx.restore();
}

/** The title screen: the office's sign, the wager, and the three ores with what each one does. */
export function paintTitle(ctx, time) {
  paintRoom(ctx, time, VIEW);
  ctx.save();
  const glow = ctx.createRadialGradient(640, 240, 30, 640, 240, 440);
  glow.addColorStop(0, 'rgba(242, 201, 138, 0.20)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.restore();

  smallCaps(ctx, 'AN ASSAY DUEL FOR TWO PANS', 640, 70, 20, PALETTE.lamp, 4.2, 'center');
  const title = ctx.createLinearGradient(0, 96, 0, 200);
  title.addColorStop(0, '#fbe6b6');
  title.addColorStop(1, '#c98f3d');
  headline(ctx, 'THE ASSAY OFFICE', 640, 190, 100, title, 1140);
  smallCaps(ctx, 'FIVE WEIGHINGS. FIFTEEN MARKS. ONE PAN RISES.', 640, 230, 21, PALETTE.parchment, 3.2, 'center');

  const ores = [
    { ore: ORES[0], text: 'PLAIN WEIGHT', sub: 'the number on the stamp' },
    { ore: ORES[1], text: 'WEIGHS LIGHTEST TWICE', sub: 'your smallest ingot counts again' },
    { ore: ORES[2], text: 'CUTS THEIR PAN BY 2', sub: 'slag drags the other pan down' },
  ];
  ores.forEach((entry, index) => {
    const x = 250 + index * 260;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 18, 16, 0.80)';
    ctx.strokeStyle = entry.ore.mid;
    ctx.lineWidth = 1.8;
    ctx.fillRect(x - 112, 268, 224, 140);
    ctx.strokeRect(x - 112, 268, 224, 140);
    ctx.restore();
    glyph(ctx, entry.ore.glyph, x, 308, 28, entry.ore.light);
    smallCaps(ctx, entry.ore.name, x, 348, 23, entry.ore.light, 3, 'center');
    smallCaps(ctx, entry.text, x, 374, 15, PALETTE.parchment, 1.4, 'center');
    line(ctx, entry.sub, x, 394, 15, 'rgba(242,228,196,0.62)', 400, 'center');
  });

  smallCaps(ctx, 'PAIR +3     RUN OF THREE +4     DOUBLE WEIGHING PAYS +3', 640, 448, 19, PALETTE.brassPale, 2.2, 'center');
  smallCaps(ctx, 'CLICK OR 1-6 TO LAY AN INGOT   ·   SPACE TO WEIGH   ·   ENTER TO OPEN THE BOOK',
    640, 482, 17, 'rgba(242,228,196,0.66)', 1.8, 'center');

  const pulse = 0.55 + Math.sin(time * 3) * 0.45;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = 'rgba(230, 180, 92, 0.18)';
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.4;
  ctx.fillRect(462, 508, 356, 62);
  ctx.strokeRect(462, 508, 356, 62);
  ctx.restore();
  smallCaps(ctx, 'PRESS ENTER TO WEIGH', 640, 548, 26, PALETTE.brassPale, 3, 'center');

  smallCaps(ctx, 'FACTOR VANE LAYS ITS CARDS FACE UP, AND SAYS WHAT IT WILL DO.', 640, 600, 16, 'rgba(242,228,196,0.50)', 1.8, 'center');
}

/** The closing screen: a win or a loss, the final book, and the one weighing that decided it. */
export function paintEnd(ctx, duel, time) {
  paintRoom(ctx, time, VIEW);
  const win = duel.winner === 'you';
  ctx.save();
  ctx.fillStyle = win ? 'rgba(95, 195, 154, 0.10)' : 'rgba(217, 119, 74, 0.13)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const glow = ctx.createRadialGradient(640, 200, 40, 640, 200, 520);
  glow.addColorStop(0, win ? 'rgba(132, 220, 198, 0.24)' : 'rgba(224, 138, 106, 0.22)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.restore();

  smallCaps(ctx, win ? 'THE OFFICE CLOSES THE BOOK IN YOUR FAVOUR' : 'THE OFFICE CLOSES THE BOOK AGAINST YOU',
    640, 74, 19, win ? PALETTE.you : PALETTE.rival, 3.4, 'center');

  // A dark plate behind the headline, so a bright gradient face still reads against the wall.
  ctx.save();
  const plate = ctx.createLinearGradient(0, 88, 0, 196);
  plate.addColorStop(0, 'rgba(3, 8, 7, 0)');
  plate.addColorStop(0.35, 'rgba(3, 8, 7, 0.72)');
  plate.addColorStop(1, 'rgba(3, 8, 7, 0)');
  ctx.fillStyle = plate;
  ctx.fillRect(0, 88, VIEW.width, 108);
  ctx.restore();

  const title = ctx.createLinearGradient(0, 96, 0, 180);
  if (win) {
    title.addColorStop(0, '#effffa');
    title.addColorStop(0.55, '#9df0d2');
    title.addColorStop(1, '#5fc39a');
  } else {
    title.addColorStop(0, '#fff0e6');
    title.addColorStop(0.55, '#f4b591');
    title.addColorStop(1, '#d9774a');
  }
  headline(ctx, win ? 'THE ASSAY IS YOURS' : 'THE OFFICE KEEPS ITS GOLD', 640, 180, 86, title);

  const box = { x: 236, y: 214, w: 808, h: 196 };
  ctx.save();
  ctx.fillStyle = 'rgba(8, 16, 14, 0.88)';
  ctx.strokeStyle = win ? 'rgba(132,220,198,0.55)' : 'rgba(224,138,106,0.55)';
  ctx.lineWidth = 2.2;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.strokeRect(box.x, box.y, box.w, box.h);
  ctx.restore();

  smallCaps(ctx, 'THE FINAL BOOK', box.x + 30, box.y + 40, 19, 'rgba(242,228,196,0.66)', 2.6);
  smallCaps(ctx, 'YOUR MARKS', box.x + 30, box.y + 66, 15, 'rgba(242,228,196,0.52)', 1.8);
  smallCaps(ctx, 'VANE MARKS', box.x + 250, box.y + 66, 15, 'rgba(242,228,196,0.52)', 1.8);
  ctx.save();
  ctx.font = `700 72px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.fillStyle = PALETTE.you;
  ctx.fillText(String(duel.marks.you), box.x + 30, box.y + 138);
  ctx.fillStyle = PALETTE.rival;
  ctx.fillText(String(duel.marks.rival), box.x + 250, box.y + 138);
  ctx.restore();

  const last = duel.roundMarks[duel.roundMarks.length - 1];
  const decisive = last === undefined
    ? 'No round was weighed.'
    : `ROUND ${last.round}: ${last.winner === 'you' ? 'your pan' : last.winner === 'rival' ? "Vane's pan" : 'neither pan'} took ${last.marks} mark${last.marks === 1 ? '' : 's'}.`;
  line(ctx, decisive, box.x + 30, box.y + 176, 22, PALETTE.parchment, 500);

  duel.roundMarks.slice(0, 5).forEach((entry, index) => {
    const x = box.x + 480 + (index % 3) * 116;
    const y = box.y + 70 + Math.floor(index / 3) * 44;
    smallCaps(ctx, `R${entry.round}`, x, y, 15, 'rgba(242,228,196,0.48)', 1.4);
    const colour = entry.winner === 'you' ? PALETTE.you : entry.winner === 'rival' ? PALETTE.rival : 'rgba(242,228,196,0.55)';
    smallCaps(ctx, `+${entry.marks}`, x + 34, y, 19, colour, 1.2);
  });

  const pulse = 0.6 + Math.sin(time * 3) * 0.4;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = 'rgba(230, 180, 92, 0.16)';
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.2;
  ctx.fillRect(462, 444, 356, 58);
  ctx.strokeRect(462, 444, 356, 58);
  ctx.restore();
  smallCaps(ctx, 'PRESS ENTER TO DEAL AGAIN', 640, 481, 24, PALETTE.brassPale, 2.6, 'center');
  smallCaps(ctx, `SEED ${duel.seed}  ·  ${duel.round} ROUNDS WEIGHED`, 640, 540, 16, 'rgba(242,228,196,0.50)', 1.8, 'center');
}
