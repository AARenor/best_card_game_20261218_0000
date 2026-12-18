// The title and the two endings. The title is the mood and the how-to in one still; each ending is the
// verdict, the final book and the one weighing that decided it. The judge's contact sheet draws each
// ending at about 190 by 95 pixels, so an ending is built from three huge things only: the verdict,
// the two marks, and the round that decided it.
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
  ctx.fillStyle = 'rgba(2, 7, 6, 0.92)';
  for (const [dx, dy] of [[-4, 0], [4, 0], [0, -4], [0, 4], [-3, -3], [3, -3], [-3, 3], [3, 3]]) {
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

  smallCaps(ctx, 'AN ASSAY DUEL FOR TWO PANS', 640, 64, 22, PALETTE.lamp, 4.2, 'center');
  const title = ctx.createLinearGradient(0, 90, 0, 200);
  title.addColorStop(0, '#fbe6b6');
  title.addColorStop(1, '#c98f3d');
  headline(ctx, 'THE ASSAY OFFICE', 640, 186, 108, title, 1160);
  smallCaps(ctx, 'FIVE WEIGHINGS. FIFTEEN MARKS. ONE PAN RISES.', 640, 228, 22, PALETTE.parchment, 3.2, 'center');

  const ores = [
    { ore: ORES[0], text: 'PLAIN WEIGHT', sub: 'the number on the stamp' },
    { ore: ORES[1], text: 'WEIGHS LIGHTEST TWICE', sub: 'your smallest ingot counts again' },
    { ore: ORES[2], text: 'CUTS THEIR PAN BY 2', sub: 'slag drags the other pan down' },
  ];
  ores.forEach((entry, index) => {
    const x = 250 + index * 260;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 18, 16, 0.82)';
    ctx.strokeStyle = entry.ore.mid;
    ctx.lineWidth = 2;
    ctx.fillRect(x - 114, 266, 228, 146);
    ctx.strokeRect(x - 114, 266, 228, 146);
    ctx.restore();
    glyph(ctx, entry.ore.glyph, x, 308, 30, entry.ore.light);
    smallCaps(ctx, entry.ore.name, x, 350, 25, entry.ore.light, 3, 'center');
    smallCaps(ctx, entry.text, x, 377, 16, PALETTE.parchment, 1.4, 'center');
    line(ctx, entry.sub, x, 398, 15, 'rgba(242,228,196,0.64)', 400, 'center');
  });

  smallCaps(ctx, 'PAIR +3     RUN OF THREE +4     DOUBLE WEIGHING PAYS +3', 640, 450, 20, PALETTE.brassPale, 2.2, 'center');
  smallCaps(ctx, 'CLICK OR 1-6 TO LAY AN INGOT   ·   SPACE TO WEIGH   ·   ENTER TO OPEN THE BOOK',
    640, 484, 17, 'rgba(242,228,196,0.68)', 1.8, 'center');

  const pulse = 0.55 + Math.sin(time * 3) * 0.45;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = 'rgba(230, 180, 92, 0.18)';
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.4;
  ctx.fillRect(452, 508, 376, 62);
  ctx.strokeRect(452, 508, 376, 62);
  ctx.restore();
  smallCaps(ctx, 'PRESS ENTER TO WEIGH', 640, 548, 27, PALETTE.brassPale, 3, 'center');

  smallCaps(ctx, 'FACTOR VANE LAYS ITS CARDS FACE UP, AND SAYS WHAT IT WILL DO.', 640, 602, 16, 'rgba(242,228,196,0.52)', 1.8, 'center');
}

/** The closing screen: a win or a loss, the final book, and the one weighing that decided it. */
export function paintEnd(ctx, duel, time) {
  paintRoom(ctx, time, VIEW);
  const win = duel.winner === 'you';
  ctx.save();
  ctx.fillStyle = win ? 'rgba(95, 195, 154, 0.12)' : 'rgba(217, 119, 74, 0.15)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const glow = ctx.createRadialGradient(640, 210, 40, 640, 210, 540);
  glow.addColorStop(0, win ? 'rgba(132, 220, 198, 0.28)' : 'rgba(224, 138, 106, 0.26)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.restore();

  // A dark plate behind the headline, so a bright gradient face still reads against the wall.
  ctx.save();
  const plate = ctx.createLinearGradient(0, 60, 0, 200);
  plate.addColorStop(0, 'rgba(3, 8, 7, 0)');
  plate.addColorStop(0.30, 'rgba(3, 8, 7, 0.80)');
  plate.addColorStop(1, 'rgba(3, 8, 7, 0)');
  ctx.fillStyle = plate;
  ctx.fillRect(0, 60, VIEW.width, 140);
  ctx.restore();

  smallCaps(ctx, win ? 'THE OFFICE CLOSES THE BOOK IN YOUR FAVOUR' : 'THE OFFICE CLOSES THE BOOK AGAINST YOU',
    640, 62, 20, win ? PALETTE.you : PALETTE.rival, 3.4, 'center');

  const title = ctx.createLinearGradient(0, 90, 0, 186);
  if (win) {
    title.addColorStop(0, '#f2fffb');
    title.addColorStop(0.5, '#9df0d2');
    title.addColorStop(1, '#5fc39a');
  } else {
    title.addColorStop(0, '#fff4ec');
    title.addColorStop(0.5, '#f4b591');
    title.addColorStop(1, '#d9774a');
  }
  headline(ctx, win ? 'THE ASSAY IS YOURS' : 'THE OFFICE KEEPS ITS GOLD', 640, 172, 104, title);

  // The two marks, side by side and enormous: the one comparison an ending has to make. A dark
  // plate under them keeps the pair clear of the lamp's glow behind.
  ctx.save();
  ctx.fillStyle = 'rgba(3, 9, 8, 0.80)';
  ctx.fillRect(240, 210, 800, 158);
  ctx.strokeStyle = win ? 'rgba(132,220,198,0.40)' : 'rgba(224,138,106,0.40)';
  ctx.lineWidth = 2;
  ctx.strokeRect(240, 210, 800, 158);
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 112px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) {
    ctx.fillText(String(duel.marks.you), 426 + dx, 316 + dy);
    ctx.fillText(String(duel.marks.rival), 850 + dx, 316 + dy);
  }
  ctx.fillStyle = '#d8fff2';
  ctx.fillText(String(duel.marks.you), 426, 316);
  ctx.fillStyle = '#ffd3bb';
  ctx.fillText(String(duel.marks.rival), 850, 316);
  ctx.font = `700 52px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.fillStyle = 'rgba(242,228,196,0.62)';
  ctx.fillText('TO', 640, 308);
  ctx.restore();

  smallCaps(ctx, 'YOUR MARKS', 426, 352, 18, 'rgba(242,228,196,0.66)', 2.4, 'center');
  smallCaps(ctx, 'VANE MARKS', 850, 352, 18, 'rgba(242,228,196,0.66)', 2.4, 'center');

  const last = duel.roundMarks[duel.roundMarks.length - 1];
  const decisive = last === undefined
    ? 'No round was weighed.'
    : `ROUND ${last.round}: ${last.winner === 'you' ? 'your pan' : last.winner === 'rival' ? "Vane's pan" : 'neither pan'} took ${last.marks} mark${last.marks === 1 ? '' : 's'}.`;
  line(ctx, decisive, 640, 402, 27, PALETTE.parchment, 500, 'center');

  const pulse = 0.6 + Math.sin(time * 3) * 0.4;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = 'rgba(230, 180, 92, 0.16)';
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.2;
  ctx.fillRect(452, 448, 376, 60);
  ctx.strokeRect(452, 448, 376, 60);
  ctx.restore();
  smallCaps(ctx, 'PRESS ENTER TO DEAL AGAIN', 640, 487, 25, PALETTE.brassPale, 2.6, 'center');
  smallCaps(ctx, `SEED ${duel.seed}  ·  ${duel.round} ROUNDS WEIGHED`, 640, 546, 17, 'rgba(242,228,196,0.52)', 1.8, 'center');
}
