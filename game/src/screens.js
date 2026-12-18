// The three screens around a duel: the title, the victory and the defeat. Each one is drawn into
// the same 1280x800 stage as the table, so the contact sheet shows one game and not three styles.

import { FONT, INK, INKS, LAYOUT, PALETTE, RULES } from './config.js';
import { drawCard } from './card.js';
import { bar, glyph, label, panel, rule, spaced, wrap } from './draw.js';
import { drawTable } from './table.js';

/** The title: wordmark and rules on the left, a fanned hand of four inks on the right. */
export function drawTitle(ctx, state, clock, best) {
  drawBackdrop(ctx);
  const fan = state.titleFan ?? [];

  // A wide plate behind the wordmark so it reads over the table's grid.
  const glow = ctx.createRadialGradient(430, 300, 40, 430, 300, 460);
  glow.addColorStop(0, 'rgba(30,42,58,0.9)');
  glow.addColorStop(1, 'rgba(11,14,21,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 60, 900, 560);

  spaced(ctx, 'A CARD DUEL OF LEDGERS', 88, 148, 13, PALETTE.gold, 'left', FONT.ui, '700', 5);
  spaced(ctx, 'COUNTER', 84, 240, 76, PALETTE.paper, 'left', FONT.display, '700', 10);
  spaced(ctx, 'PROOF', 84, 318, 76, PALETTE.gold, 'left', FONT.display, '700', 10);
  rule(ctx, 88, 340, 560, 'rgba(232,196,122,0.4)');
  label(ctx, 'Two ledgers. Four inks. Only one proof.', 88, 374, 17, PALETTE.text, 'left', FONT.ui);

  // The four inks as shapes with their roles, so the suits are on the title screen too.
  INKS.forEach((ink, index) => {
    const y = 424 + index * 32;
    glyph(ctx, ink.glyph, 100, y - 4, 11, ink.colour);
    label(ctx, ink.role, 126, y, 13, ink.pale, 'left', FONT.ui, '700');
    label(ctx, ink.note, 224, y, 12, PALETTE.muted, 'left', FONT.ui);
  });

  panel(ctx, 84, 566, 588, 108, 'rgba(9,12,18,0.85)', 'rgba(232,196,122,0.3)', 12);
  label(ctx, 'Stage up to two cards, then pull the proof:', 108, 598, 15, PALETTE.text, 'left', FONT.ui);
  label(ctx, 'the lead between the two cases is dealt as damage.', 108, 620, 15, PALETTE.text, 'left', FONT.ui);
  label(ctx, 'CLICK A CARD  ·  SPACE PULLS  ·  P PASSES', 108, 648, 11, PALETTE.gold, 'left', FONT.mono, '700');
  label(ctx, 'The Assessor stages first and shows its intent.', 108, 666, 11, PALETTE.dim, 'left', FONT.mono);

  const pulse = 0.62 + Math.sin(clock * 3) * 0.38;
  ctx.save();
  ctx.globalAlpha = pulse;
  spaced(ctx, 'PRESS ENTER TO OPEN THE LEDGER', 88, 726, 17, PALETTE.gold, 'left', FONT.ui, '700', 3);
  ctx.restore();

  // The fan: five cards of the dealt hand, spread and tilted so each one reads.
  const baseX = 900;
  const baseY = 470;
  fan.forEach((card, index) => {
    const off = index - (fan.length - 1) / 2;
    const angle = (off * 9 * Math.PI) / 180;
    const x = baseX + off * 92;
    const y = baseY + Math.abs(off) * 16 + Math.sin(clock * 1.1 + index * 0.8) * 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    drawCard(ctx, card, -70, -94, 140, 188, {});
    ctx.restore();
  });
  spaced(ctx, 'YOUR HAND', baseX, 640, 11, PALETTE.muted, 'center', FONT.ui, '700', 3);
  label(ctx, 'each ink plays differently', baseX, 662, 12, PALETTE.dim, 'center', FONT.ui);

  if (best > 0) label(ctx, `best duel: ${best} life left`, 1260, 786, 12, PALETTE.dim, 'right', FONT.mono);
  label(ctx, 'a make.fun entry', 20, 786, 12, PALETTE.dim, 'left', FONT.mono);
}

/**
 * The verdict screen, shared by the win and the loss so the two read as one game: the table under
 * it, then a lit plate carrying the word, both ledgers with their bars, the tally and the case that
 * decided it. `won` picks the colours, the words and the last case shown.
 */
export function drawVerdict(ctx, state, clock, won) {
  const cx = 640;
  const colour = won ? PALETTE.you : PALETTE.rival;
  const result = state.result ?? { rounds: state.round, pulled: state.pulled, staged: state.staged };

  drawTable(ctx, state, -1, clock);
  ctx.fillStyle = 'rgba(8,11,17,0.78)';
  ctx.fillRect(0, 58, 1280, 690);

  // The plate: a deep lit field with a gilt edge, so it reads as the table's own ledger page.
  const px = 190;
  const py = 88;
  const pw = 900;
  const ph = 642;
  const field = ctx.createLinearGradient(0, py, 0, py + ph);
  field.addColorStop(0, won ? '#2b4048' : '#3a2a2c');
  field.addColorStop(0.45, '#1a2430');
  field.addColorStop(1, '#10161f');
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 14;
  panel(ctx, px, py, pw, ph, '#0f141c', won ? 'rgba(232,196,122,0.75)' : 'rgba(200,170,165,0.6)', 12, 2.4);
  ctx.restore();
  ctx.save();
  roundRectPath(ctx, px + 2, py + 2, pw - 4, ph - 4, 10);
  ctx.clip();
  ctx.fillStyle = field;
  ctx.fillRect(px, py, pw, ph);
  const halo = ctx.createRadialGradient(cx, py + 150, 20, cx, py + 150, 460);
  halo.addColorStop(0, won ? 'rgba(127,215,196,0.22)' : 'rgba(232,84,47,0.18)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(px, py, pw, ph);
  ctx.restore();
  burst(ctx, cx, py + 120, clock, colour);

  spaced(ctx, won ? 'THE LEDGER IS SEALED' : 'THE LEDGER CLOSES', cx, py + 44, 12, won ? PALETTE.gold : PALETTE.muted, 'center', FONT.ui, '700', 5);
  spaced(ctx, won ? 'YOU WIN' : 'YOU LOSE', cx, py + 122, 74, won ? PALETTE.paper : '#d9b6aa', 'center', FONT.display, '700', 8);
  label(ctx, won ? 'The Assessor\u2019s lantern goes out.' : 'Your lantern goes out. The Assessor keeps the ledger.', cx, py + 158, 16, colour, 'center', FONT.ui);

  // Both ledgers, side by side: a name, a big number and a bar, as the table draws them.
  const lw = 386;
  panel(ctx, cx - lw - 14, py + 184, lw, 96, 'rgba(255,255,255,0.05)', 'rgba(127,215,196,0.3)', 9, 1.2);
  label(ctx, 'YOUR LEDGER', cx - lw + 10, py + 208, 11, PALETTE.you, 'left', FONT.ui, '700');
  label(ctx, String(state.you.life), cx - 30, py + 250, 40, PALETTE.paper, 'right', FONT.display, '700');
  bar(ctx, cx - lw + 10, py + 258, lw - 40, 8, state.you.life / RULES.life, PALETTE.you);

  panel(ctx, cx + 14, py + 184, lw, 96, 'rgba(255,255,255,0.05)', 'rgba(224,160,160,0.3)', 9, 1.2);
  label(ctx, 'THE ASSESSOR', cx + 38, py + 208, 11, PALETTE.rival, 'left', FONT.ui, '700');
  label(ctx, String(state.rival.life), cx + lw - 10, py + 250, 40, PALETTE.paper, 'right', FONT.display, '700');
  bar(ctx, cx + 38, py + 258, lw - 40, 8, state.rival.life / RULES.life, PALETTE.rival);

  const tally = `${result.rounds} ROUNDS  ·  ${result.pulled} PROOFS PULLED  ·  ${state.staged} CARDS STAGED`;
  label(ctx, tally, cx, py + 308, 12, PALETTE.muted, 'center', FONT.mono, '700');

  // The case that decided it, laid out as the last word.
  const last = state.winCase ?? [];
  if (last.length > 0) {
    spaced(ctx, won ? 'THE CASE THAT SEALED IT' : 'THE CASE THAT BEAT YOU', cx, py + 342, 10, won ? PALETTE.gold : PALETTE.rival, 'center', FONT.mono, '700', 2);
    const w = 96;
    const gap = 14;
    const total = last.length * w + (last.length - 1) * gap;
    last.forEach((card, index) => {
      drawCard(ctx, card, cx - total / 2 + index * (w + gap), py + 356, w, 132, { lift: won ? Math.sin(clock * 2 + index) * 3 : 0 });
    });
  }

  const lesson = state.lesson ?? (won ? 'You read its intent and pulled when its ward could not answer.' : 'It pulled before your case could answer.');
  wrap(ctx, lesson, cx, py + 528, 700, 15, PALETTE.text, FONT.ui, '400', 22);
  prompt(ctx, 'ENTER  ·  duel again', clock);
}

/** A rounded rectangle path, so the plate's field can be clipped to it. */
function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** The victory: the ledger sealed and the case that did it. */
export function drawVictory(ctx, state, clock) {
  drawVerdict(ctx, state, clock, true);
}

/** The defeat: the ledger closed, the same tally, and one honest line on what beat you. */
export function drawDefeat(ctx, state, clock) {
  drawVerdict(ctx, state, clock, false);
}

/** The dark ground the title screen sits on, with a faint ledger grid and a warm rim. */
function drawBackdrop(ctx) {
  ctx.fillStyle = PALETTE.night;
  ctx.fillRect(0, 0, 1280, 800);
  const glow = ctx.createRadialGradient(640, 320, 60, 640, 320, 760);
  glow.addColorStop(0, '#1a2330');
  glow.addColorStop(0.6, '#111722');
  glow.addColorStop(1, '#080a10');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1280, 800);
  ctx.strokeStyle = 'rgba(120,150,180,0.05)';
  for (let y = 0; y < 800; y += 34) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(1280, y + 0.5);
    ctx.stroke();
  }
}

/** A ring of ink strokes, turning slowly, behind the verdict. */
function burst(ctx, cx, cy, clock, colour) {
  const count = 28;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + clock * 0.16;
    const near = 150 + (i % 3) * 16;
    const far = near + 60 + Math.sin(clock * 1.7 + i) * 22;
    ctx.strokeStyle = colour;
    ctx.globalAlpha = 0.09 + (i % 4) * 0.03;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * near, cy + Math.sin(angle) * near);
    ctx.lineTo(cx + Math.cos(angle) * far, cy + Math.sin(angle) * far);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** The pulsing prompt at the foot of a screen. */
function prompt(ctx, text, clock) {
  const pulse = 0.6 + Math.sin(clock * 3) * 0.4;
  ctx.save();
  ctx.globalAlpha = pulse;
  spaced(ctx, text, 640, 776, 15, PALETTE.gold, 'center', FONT.ui, '700', 3);
  ctx.restore();
}
