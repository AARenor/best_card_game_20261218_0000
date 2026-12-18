// The pointer and the keys: a click finds the card under it or the action it lands on, and the three
// keys do what the control line says. Coordinates are the stage's, whatever size the window is.
import { LAYOUT, RULES, VIEW } from './config.js';

/** The card under a stage point, or -1: the hand is the only row of cards a click can pick. */
export function cardAt(x, y, hand) {
  const h = LAYOUT.hand;
  for (let i = 0; i < hand.length; i += 1) {
    const cx = h.x + i * (h.cardW + h.gap);
    if (x >= cx && x <= cx + h.cardW && y >= h.y - 20 && y <= h.y + h.cardH) return i;
  }
  return -1;
}

/** Which action a stage point lands on: 'lay', 'hold' or ''. */
export function actionAt(x, y) {
  const a = LAYOUT.actions;
  if (y < a.y - 6 || y > a.y + a.h + 6) return '';
  if (x >= a.x && x <= a.x + 320) return 'lay';
  if (x >= a.x + 340 && x <= a.x + 640) return 'hold';
  return '';
}

/**
 * Attach the pointer and the keys to a canvas. `handlers` gets onPick(index), onLay(), onHold() and
 * onRestart(); the canvas is sized by `fit`, so the stage point is the same on every window.
 */
export function attachInput(canvas, handlers) {
  const toStage = (event) => {
    const box = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * VIEW.w,
      y: ((event.clientY - box.top) / box.height) * VIEW.h,
    };
  };
  canvas.addEventListener('pointerdown', (event) => {
    const point = toStage(event);
    const action = actionAt(point.x, point.y);
    if (action === 'lay') handlers.onLay();
    else if (action === 'hold') handlers.onHold();
    else {
      const index = cardAt(point.x, point.y, handlers.hand());
      if (index >= 0) handlers.onPick(index);
    }
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handlers.onLay();
    } else if (event.key === ' ') {
      event.preventDefault();
      handlers.onHold();
    } else if (event.key === 'r' || event.key === 'R') {
      handlers.onRestart();
    } else if (/^[1-9]$/.test(event.key)) {
      const index = Number(event.key) - 1;
      if (index < RULES.handSize) handlers.onPick(index);
    }
  });
}
