// The keyboard and the mouse. One listener set, hit-tested against the same zones the painter uses,
// so a click lands where the eye says it will.
import { CARD, ZONE, handLayout } from './draw/table.js';

export function attachInput(canvas, app, view) {
  const at = (event) => {
    const box = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * view.w,
      y: ((event.clientY - box.top) / box.height) * view.h,
    };
  };

  canvas.addEventListener('pointermove', (event) => {
    const p = at(event);
    app.ui.hoverCard = cardAt(app, p);
    app.ui.hoverKey = keyAt(p);
    canvas.style.cursor = app.ui.hoverCard !== null || app.ui.hoverKey !== null ? 'pointer' : 'default';
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = at(event);
    app.audio();
    const key = keyAt(p);
    if (key !== null) {
      app.press(key);
      return;
    }
    const card = cardAt(app, p);
    if (card !== null) app.take(card);
  });

  window.addEventListener('keydown', (event) => {
    app.audio();
    if (event.key === ' ') {
      event.preventDefault();
      app.press(app.screen === 'table' ? 'end' : 'start');
    } else if (event.key === 'h' || event.key === 'H') {
      app.press('hold');
    } else if (event.key === 'Enter') {
      app.press('start');
    } else if (event.key === 'r' || event.key === 'R') {
      app.restart();
    } else if (/^[1-7]$/.test(event.key)) {
      const card = app.duel.hand[Number(event.key) - 1];
      if (card !== undefined) app.take(card.id);
    }
  });
}

function cardAt(app, p) {
  const duel = app.duel;
  if (duel === null || app.screen !== 'table') return null;
  const { startX, step, baseY } = handLayout(duel);
  for (let i = duel.hand.length - 1; i >= 0; i -= 1) {
    const x = startX + i * step;
    if (p.x >= x && p.x <= x + CARD.w && p.y >= baseY - 28 && p.y <= baseY + CARD.h) return duel.hand[i].id;
  }
  return null;
}

function keyAt(p) {
  const z = ZONE.keys;
  if (p.x < z.x || p.x > z.x + z.w) return null;
  if (p.y >= z.y + 14 && p.y <= z.y + 74) return 'end';
  if (p.y >= z.y + 84 && p.y <= z.y + 144) return 'hold';
  return null;
}
