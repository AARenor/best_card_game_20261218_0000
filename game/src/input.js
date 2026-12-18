// Mouse and keyboard, read once a frame into a small state the shell acts on: where the pointer is on
// the canvas in table coordinates, what it clicked this frame, and which keys went down. The page is
// scaled to the window, so the pointer is mapped back through the canvas's own rectangle.
import { LAYOUT, VIEW } from './config.js';

/** The card under a table point, or -1: the hand is the only thing a pointer can pick. */
export function cardAt(x, y, handLength) {
  const { card, gap, left, y: top } = LAYOUT.hand;
  if (y < top || y > top + card.h) return -1;
  for (let i = 0; i < handLength; i += 1) {
    const x0 = left + i * (card.w + gap);
    if (x >= x0 && x <= x0 + card.w) return i;
  }
  return -1;
}

/** True when a table point is inside the action button. */
export function actionAt(x, y) {
  const box = LAYOUT.action;
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

/** Attach the listeners and return the live input state plus a reset for the one-shot flags. */
export function attachInput(canvas) {
  const state = { x: -1, y: -1, click: false, keys: [], keydown: '' };

  const toTable = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height);
    const ox = rect.left + (rect.width - VIEW.width * scale) / 2;
    const oy = rect.top + (rect.height - VIEW.height * scale) / 2;
    return { x: (event.clientX - ox) / scale, y: (event.clientY - oy) / scale };
  };

  canvas.addEventListener('pointermove', (event) => {
    const point = toTable(event);
    state.x = point.x;
    state.y = point.y;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = toTable(event);
    state.x = point.x;
    state.y = point.y;
    state.click = true;
    canvas.setPointerCapture?.(event.pointerId);
  });

  canvas.addEventListener('pointerleave', () => {
    state.x = -1;
    state.y = -1;
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (key === ' ' || key === 'Enter' || key === 'Tab') event.preventDefault();
    if (key >= '1' && key <= '6') state.keys.push(Number(key) - 1);
    else if (key === ' ') state.keydown = 'space';
    else if (key === 'Enter') state.keydown = 'enter';
    else if (key === 'Backspace' || key === 'z' || key === 'Z') state.keydown = 'undo';
    else if (key === 'r' || key === 'R') state.keydown = 'restart';
  });

  return {
    state,
    /** Clear the one-shot flags after a frame has acted on them. */
    settle() {
      state.click = false;
      state.keys.length = 0;
      state.keydown = '';
    },
  };
}
