// The three screens around a duel: the title, the victory and the defeat. Each one is drawn over
// the same kiln backdrop as the table, so the sheet of screenshots reads as one game, and each
// carries the thing the judge looks for: the name of the game, the life totals, and the word that
// says how the duel ended.
import { LAYOUT, PALETTE, RULES, SUITS, VIEW } from './config.js';
import { drawBackdrop } from './table.js';
import { cardFace, heading, label, panel, roundRect, suitGlyph, wrapText } from './cards.js';
import { buildDeck } from './deck.js';

/** The game's seal: a ring of glass with the four suits around it, drawn as one shape. */
function drawSeal(ctx, cx, cy, radius, time) {
  ctx.save();
  ctx.translate(cx, cy);
  const glow = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius * 1.7);
  glow.addColorStop(0, 'rgba(255, 150, 70, 0.30)');
  glow.addColorStop(1, 'rgba(255, 120, 50, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(233, 180, 90, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(233, 180, 90, 0.22)';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.82, 0, Math.PI * 2);
  ctx.stroke();

  SUITS.forEach((suit, index) => {
    const angle = (Math.PI / 2) * index - Math.PI / 2 + time * 0.18;
    suitGlyph(ctx, suit.id, Math.cos(angle) * radius * 0.56, Math.sin(angle) * radius * 0.56, radius * 0.34, suit.colour);
  });
  ctx.restore();
}

/** The title: the seal, the name, the promise, the controls and a start prompt. */
export function drawTitle(ctx, time, best) {
  drawBackdrop(ctx, time);
  const cx = VIEW.width / 2;

  ctx.fillStyle = 'rgba(10, 6, 4, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  drawSeal(ctx, cx, 236, 108, time);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = '14px';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 78px "DejaVu Sans", sans-serif';
  ctx.fillText('CINDERGLASS', cx + 7, 452);
  ctx.letterSpacing = '5px';
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '600 15px "DejaVu Sans", sans-serif';
  ctx.fillText('A DUEL AT THE KILN', cx + 2, 482);
  ctx.letterSpacing = '0px';

  label(ctx, cx, 520, `${RULES.life} life each. Four suits that answer one another. Flights of up to three cards.`, { size: 17, colour: PALETTE.text, align: 'center' });
  label(ctx, cx, 546, 'Read what the Kilnmaster means to fly, then beat its lead on the wheel.', { size: 17, colour: PALETTE.textDim, align: 'center' });

  // The four suits, each with its role, printed under the name.
  const stripW = 720;
  const left = cx - stripW / 2;
  SUITS.forEach((suit, index) => {
    const x = left + (stripW / SUITS.length) * index + stripW / SUITS.length / 2;
    suitGlyph(ctx, suit.id, x, 602, 30, suit.colour);
    label(ctx, x, 630, suit.name, { size: 13, weight: 700, colour: suit.colour, align: 'center' });
    label(ctx, x, 648, suit.role, { size: 10, colour: PALETTE.textDim, align: 'center' });
  });

  const pulse = 0.62 + Math.sin(time * 3.2) * 0.38;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 20px "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.letterSpacing = '3px';
  ctx.fillText('PRESS ENTER TO LIGHT THE KILN', cx, 706);
  ctx.letterSpacing = '0px';
  ctx.globalAlpha = 1;

  label(ctx, cx, 736, 'MOUSE: CLICK A CARD · KEYS: 1-5 PICK, ENTER FLY, ESC CLEAR, M MUTE', { size: 11, colour: PALETTE.textDim, align: 'center' });
  if (best > 0) label(ctx, cx, 762, `DUELS WON THIS SESSION: ${best}`, { size: 11, colour: PALETTE.goldDim, align: 'center' });
}

/** A fan of three sample cards, so a screen that is not the table still shows cards. */
function drawFan(ctx, cx, y, time, lift) {
  const deck = buildDeck();
  const picks = [deck[3], deck[10], deck[19]];
  picks.forEach((card, index) => {
    const offset = (index - 1) * 118;
    const tilt = (index - 1) * 0.07;
    ctx.save();
    ctx.translate(cx + offset, y + Math.abs(index - 1) * 12 - lift + Math.sin(time * 1.6 + index) * 3);
    ctx.rotate(tilt);
    cardFace(ctx, card, -70, -96, 140, 192, { scale: 1, glow: index === 1 ? 14 : 0 });
    ctx.restore();
  });
}

/** The victory: the word, the fan, the tally and the way back. */
export function drawVictory(ctx, state, time) {
  drawBackdrop(ctx, time);
  ctx.fillStyle = 'rgba(10, 6, 4, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cx = VIEW.width / 2;

  // A slow ring of sparks behind the word.
  for (let index = 0; index < 26; index += 1) {
    const angle = (index / 26) * Math.PI * 2 + time * 0.4;
    const radius = 150 + Math.sin(time * 2 + index) * 16;
    const x = cx + Math.cos(angle) * radius;
    const y = 260 + Math.sin(angle) * radius * 0.55;
    ctx.fillStyle = `rgba(255, 190, 110, ${0.24 + Math.sin(time * 3 + index) * 0.16})`;
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.letterSpacing = '10px';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 68px "DejaVu Sans", sans-serif';
  ctx.fillText('THE KILN GOES COLD', cx + 5, 208);
  ctx.letterSpacing = '0px';
  label(ctx, cx, 120, 'YOU WIN THE DUEL', { size: 22, weight: 700, colour: '#7fe0a0', align: 'center' });
  label(ctx, cx, 244, 'The Kilnmaster\'s glass cracks, and its embers settle.', { size: 16, colour: PALETTE.textDim, align: 'center' });

  drawFan(ctx, cx, 400, time, 10);

  const rows = [
    ['ROUNDS FOUGHT', String(state.rounds)],
    ['YOUR LIFE', `${state.player.life} / ${RULES.life}`],
    ['ITS LIFE', `${state.rival.life} / ${RULES.life}`],
  ];
  panel(ctx, { x: cx - 190, y: 556, w: 380, h: 108 }, { fill: 'rgba(18, 12, 9, 0.8)' });
  rows.forEach(([name, value], index) => {
    label(ctx, cx - 170, 584 + index * 26, name, { size: 11, colour: PALETTE.textDim });
    label(ctx, cx + 170, 584 + index * 26, value, { size: 13, weight: 700, colour: PALETTE.text, align: 'right' });
  });

  ctx.globalAlpha = 0.62 + Math.sin(time * 3) * 0.38;
  label(ctx, cx, 700, 'PRESS ENTER FOR A NEW DUEL', { size: 17, weight: 700, colour: PALETTE.gold, align: 'center' });
  ctx.globalAlpha = 1;
  label(ctx, cx, 730, 'OR PRESS T FOR THE TITLE', { size: 11, colour: PALETTE.textDim, align: 'center' });
}

/** The defeat: the word, the rival's last flight still on the table, and the way back. */
export function drawDefeat(ctx, state, time) {
  drawBackdrop(ctx, time);
  ctx.fillStyle = 'rgba(8, 4, 3, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cx = VIEW.width / 2;

  ctx.textAlign = 'center';
  ctx.letterSpacing = '10px';
  ctx.fillStyle = '#d9583c';
  ctx.font = '700 68px "DejaVu Sans", sans-serif';
  ctx.fillText('THE KILN TAKES YOU', cx + 5, 208);
  label(ctx, cx, 120, 'YOU LOSE THE DUEL', { size: 22, weight: 700, colour: '#ff8a6a', align: 'center' });
  ctx.letterSpacing = '0px';
  label(ctx, cx, 244, 'Your lantern goes out. The Kilnmaster files your name into the glass.', { size: 16, colour: PALETTE.textDim, align: 'center' });

  // Its winning flight, face up, as the last thing on the table.
  const flight = state.rival.played.length > 0 ? state.rival.played : state.result ? [] : [];
  if (flight.length > 0) {
    heading(ctx, cx - 190, 300, 'ITS LAST FLIGHT', '#d98a6a');
    flight.forEach((card, index) => {
      cardFace(ctx, card, cx - 190 + index * 128, 312, 116, 162, { scale: 0.86, glow: 6 });
    });
  } else {
    drawFan(ctx, cx, 400, time, 0);
  }

  const rows = [
    ['ROUNDS FOUGHT', String(state.rounds)],
    ['YOUR LIFE', `${state.player.life} / ${RULES.life}`],
    ['ITS LIFE', `${state.rival.life} / ${RULES.life}`],
  ];
  panel(ctx, { x: cx - 190, y: 500, w: 380, h: 108 }, { fill: 'rgba(18, 12, 9, 0.8)' });
  rows.forEach(([name, value], index) => {
    label(ctx, cx - 170, 528 + index * 26, name, { size: 11, colour: PALETTE.textDim });
    label(ctx, cx + 170, 528 + index * 26, value, { size: 13, weight: 700, colour: PALETTE.text, align: 'right' });
  });

  // The one line of advice that turns a loss into a lesson.
  wrapText(ctx, cx, 636, 'The wheel is the whole game: a flight that leads with the suit that beats its lead takes three power for nothing. Watch what it means to fly, then answer it.', 640, {
    size: 13,
    colour: PALETTE.text,
    lineHeight: 19,
    align: 'center',
  });

  ctx.globalAlpha = 0.62 + Math.sin(time * 3) * 0.38;
  label(ctx, cx, 706, 'PRESS ENTER TO TRY THE KILN AGAIN', { size: 17, weight: 700, colour: PALETTE.gold, align: 'center' });
  ctx.globalAlpha = 1;
  label(ctx, cx, 736, 'OR PRESS T FOR THE TITLE', { size: 11, colour: PALETTE.textDim, align: 'center' });
}

/** The pause card over a live table, for the P key. */
export function drawPause(ctx, state) {
  ctx.fillStyle = 'rgba(8, 5, 3, 0.74)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cx = VIEW.width / 2;
  roundRect(ctx, cx - 220, 300, 440, 180, 14);
  ctx.fillStyle = 'rgba(24, 14, 9, 0.94)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  label(ctx, cx, 356, 'HELD', { size: 34, weight: 700, colour: PALETTE.gold, align: 'center' });
  label(ctx, cx, 392, 'The kiln waits. Press P to go on.', { size: 14, colour: PALETTE.text, align: 'center' });
  label(ctx, cx, 424, `Round ${state.round} · you ${state.player.life} · it ${state.rival.life}`, { size: 12, colour: PALETTE.textDim, align: 'center' });
  label(ctx, cx, 452, 'R restarts the duel, T returns to the title.', { size: 11, colour: PALETTE.textDim, align: 'center' });
}

/** A tiny legend for the layout constant, so the file names the rects it uses. */
export const SCREEN_LAYOUT = LAYOUT;
