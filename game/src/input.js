// Input: the mouse picks a hand card and the keys do everything else. The canvas is a fixed
// 1280x800 table scaled into the window, so a click's window position is mapped back into table
// coordinates here, and the same hit test serves the cards, the buttons and nothing else.
import { CARDS, LAYOUT, VIEW, handSlotX } from './config.js';

/** The table coordinates of a pointer event, from the canvas's own box. */
export function pointerAt(canvas, event) {
  const box = canvas.getBoundingClientRect();
  const x = ((event.clientX - box.left) / box.width) * VIEW.width;
  const y = ((event.clientY - box.top) / box.height) * VIEW.height;
  return { x, y };
}

/** The hand card under a table point, or -1: the topmost card wins, as the hand is drawn. */
export function handSlotAt(state, x, y) {
  const count = state.player.hand.length;
  for (let index = count - 1; index >= 0; index -= 1) {
    const left = handSlotX(index, count);
    if (x >= left && x <= left + CARDS.hand.w && y >= LAYOUT.hand.y - 18 && y <= LAYOUT.hand.y + CARDS.hand.h + 22) {
      return index;
    }
  }
  return -1;
}

/**
 * Wires the window's events to `app`. The app owns the state; this file only turns a key or a click
 * into one call on it, and never draws.
 */
export function bindInput(app, canvas) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (key >= '1' && key <= '9') {
      app.pickByKey(Number.parseInt(key, 10) - 1);
      event.preventDefault();
      return;
    }
    if (key === 'Enter' || key === ' ') {
      app.confirm();
      event.preventDefault();
      return;
    }
    if (key === 'Escape') {
      app.clear();
      event.preventDefault();
      return;
    }
    if (key === 'r' || key === 'R') {
      app.restart();
      event.preventDefault();
      return;
    }
    if (key === 't' || key === 'T') {
      app.toTitle();
      event.preventDefault();
      return;
    }
    if (key === 'p' || key === 'P') {
      app.togglePause();
      event.preventDefault();
    }
  });

  canvas.addEventListener('mousemove', (event) => {
    const point = pointerAt(canvas, event);
    app.hover(handSlotAt(app.state, point.x, point.y));
  });

  canvas.addEventListener('mousedown', (event) => {
    const point = pointerAt(canvas, event);
    const slot = handSlotAt(app.state, point.x, point.y);
    if (slot >= 0) {
      app.pickByKey(slot);
      return;
    }
    // A click on the table, off the hand, flies the picked cards: the whole table is the button.
    app.clickTable(point.x, point.y);
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}
