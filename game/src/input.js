// Hit testing for cards and buttons, plus pointer and key wiring.
import { LAYOUT, VIEW } from './config.js';

// Returns the hand card under a point, or null.
export function cardAt(x, y, hand) {
  const { cardW, cardH, gap } = LAYOUT.hand;
  for (let i = 0; i < Math.min(hand.length, 5); i += 1) {
    const cx = LAYOUT.hand.x + i * (cardW + gap);
    if (x >= cx && x <= cx + cardW && y >= LAYOUT.hand.y - 16 && y <= LAYOUT.hand.y + cardH) return hand[i];
  }
  return null;
}

// Returns 'lay' or 'hold' for a point on the action row, otherwise null.
export function actionAt(x, y) {
  const hit = (r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  if (hit(LAYOUT.lay)) return 'lay';
  if (hit(LAYOUT.hold)) return 'hold';
  return null;
}

// Converts a pointer event to canvas coordinates using the CSS size.
function pointTo(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.w,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.h,
  };
}

// Attaches pointer and keyboard handlers. handlers: {pick, lay, hold, open, restart, say}.
export function attachInput(canvas, handlers) {
  canvas.addEventListener('pointerdown', (event) => {
    const p = pointTo(event, canvas);
    const action = actionAt(p.x, p.y);
    if (action === 'lay') { handlers.lay(); return; }
    if (action === 'hold') { handlers.hold(); return; }
    const card = handlers.hand ? cardAt(p.x, p.y, handlers.hand()) : null;
    if (card) handlers.pick(card.id);
  });

  window.addEventListener('keydown', (event) => {
    const k = event.key;
    if (k === 'Enter') {
      event.preventDefault();
      handlers.open();
    } else if (k === ' ') {
      event.preventDefault();
      handlers.hold();
    } else if (k === 'r' || k === 'R') {
      handlers.restart();
    } else if (/^[1-5]$/.test(k)) {
      const hand = handlers.hand ? handlers.hand() : [];
      const card = hand[Number(k) - 1];
      if (card) handlers.pick(card.id);
    }
  });
}
