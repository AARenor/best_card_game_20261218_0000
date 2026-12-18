// The small printed panels beside the table: the combo key a flight's shape is worth. Kept apart
// from table.js so the table file stays a layout and this file stays the rules made visible.
import { COMBOS, PALETTE } from './config.js';
import { heading, label, panel, roundRect } from './cards.js';

/**
 * The combo key: a wide strip with one cell per combo, its bonus and what it is, and every cell the
 * flights on the table are holding lit up, so depth is visible in a still frame and the number on a
 * card has a reason.
 */
export function comboKey(ctx, rect, live) {
  panel(ctx, rect);
  heading(ctx, rect.x + 14, rect.y + 22, 'FLIGHT SHAPES');
  const held = new Set(live ? live.comboIds : []);
  const cellW = (rect.w - 168) / COMBOS.length;
  COMBOS.forEach((combo, index) => {
    const x = rect.x + 154 + index * cellW;
    const on = held.has(combo.id);
    if (on) {
      roundRect(ctx, x - 6, rect.y + 10, cellW - 6, rect.h - 20, 6);
      ctx.fillStyle = 'rgba(233, 180, 90, 0.20)';
      ctx.fill();
    }
    label(ctx, x, rect.y + 30, combo.name, { size: 12, weight: 700, colour: on ? PALETTE.gold : PALETTE.text });
    label(ctx, x, rect.y + 46, combo.note, { size: 10, colour: on ? PALETTE.text : PALETTE.textDim });
    label(ctx, x, rect.y + 62, `+${combo.bonus} POWER`, { size: 10.5, weight: 700, colour: on ? PALETTE.gold : PALETTE.goldDim });
  });
  label(ctx, rect.x + 14, rect.y + 44, 'A PRISM COUNTS', { size: 9.5, colour: PALETTE.textDim });
  label(ctx, rect.x + 14, rect.y + 58, 'AS ANY SUIT', { size: 9.5, colour: PALETTE.textDim });
}
