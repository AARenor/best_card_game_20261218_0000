// Mouse and keyboard, read off the canvas: a click on a hand card chooses it, STRIKE or Space plays
// it, BANK or B banks it, 1 to 6 pick a card by position, R opens a fresh duel and Enter starts
// one from the title. The stage is scaled to the window, so every pointer position is mapped back
// into the 1280x800 table before it is used.

import { VIEW } from './config.js';
import { PHASE } from './duel.js';

/** Where the pointer sits in table coordinates, from a mouse event on `canvas`. */
export function tablePoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

/**
 * Wires the canvas to `view` and to the duel's own actions. `view` holds the hovered and chosen
 * cards and the pressed button; `actions` is what the screen can do from where it stands.
 */
export function bindInput(canvas, view, actions) {
  canvas.addEventListener('mousemove', (event) => {
    view.point = tablePoint(canvas, event);
    actions.hover(view.point);
  });
  canvas.addEventListener('mousedown', (event) => {
    view.point = tablePoint(canvas, event);
    actions.press(view.point);
  });
  canvas.addEventListener('mouseup', () => {
    view.press = null;
  });
  canvas.addEventListener('mouseleave', () => {
    view.hover = -1;
    view.point = null;
  });
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    actions.cancel();
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (key === ' ' || key === 'Enter') event.preventDefault();
    actions.key(key, event);
  });
}

/** True when the duel is waiting on the player, the only time a click on a card does anything. */
export function yourTurn(state) {
  return state.phase === PHASE.YOURS;
}
