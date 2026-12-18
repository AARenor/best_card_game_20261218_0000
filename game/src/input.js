// Input: the mouse picks cards, the keyboard does everything else. It only reports what happened
// (which hand slot was clicked, which key) and the game decides what that means; nothing here
// touches the duel.
import { VIEW } from './config.js';
import { handLayout } from './table.js';

/** The hand slot under a point in view space, or -1. Read from the same layout that is painted. */
export function handSlotAt(state, x, y) {
  const slots = handLayout(state);
  for (let i = slots.length - 1; i >= 0; i -= 1) {
    const slot = slots[i];
    const y0 = slot.y - 14;
    if (x >= slot.x && x <= slot.x + slot.w && y >= y0 && y <= slot.y + slot.h) return i;
  }
  return -1;
}

/**
 * Wires the canvas to a `handlers` object: `click(x, y)`, `key(name)`, `move(x, y)` and `leave()`.
 * The canvas is 1280x800 in its own space and CSS-scaled to the window, so every event is mapped
 * back through its bounding rect.
 */
export function bindInput(canvas, handlers) {
  const toView = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  };
  canvas.addEventListener('click', (event) => {
    const point = toView(event);
    handlers.click(point.x, point.y);
  });
  canvas.addEventListener('mousemove', (event) => {
    const point = toView(event);
    handlers.move(point.x, point.y);
  });
  canvas.addEventListener('mouseleave', () => handlers.leave());
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const name = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (handlers.key(name, event)) event.preventDefault();
  });
}
