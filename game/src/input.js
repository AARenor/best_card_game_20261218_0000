// Mouse and keyboard, read off the canvas: a click on a hand card picks it, a click on a sluice lays
// it there, Enter or the seal button seals the gate, 1 to 8 pick a card, 1-3 with a card in hand lay
// it, Backspace takes the last card back, R opens a fresh duel and Enter starts one from the title.
// The stage is scaled to the window, so every pointer position is mapped back into the 1280x800
// table before it is used.

import { VIEW } from './config.js';

/** Where the pointer sits in table coordinates, from a mouse event on `canvas`. */
export function tablePoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

/**
 * Wires the canvas to `view` and to the game's own actions. `view` holds the hovered point and the
 * pressed button; `actions` is what the screen can do from where it stands.
 */
export function bindInput(canvas, view, actions) {
  canvas.addEventListener('mousemove', (event) => {
    view.point = tablePoint(canvas, event);
    actions.hover(view.point);
  });
  canvas.addEventListener('mousedown', (event) => {
    view.point = tablePoint(canvas, event);
    view.pressed = true;
    actions.press(view.point);
  });
  canvas.addEventListener('mouseup', () => {
    view.pressed = false;
  });
  canvas.addEventListener('mouseleave', () => {
    view.point = null;
  });
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    actions.cancel();
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === ' ' || event.key === 'Enter' || event.key === 'Backspace') event.preventDefault();
    actions.key(event.key, event);
  });
}
