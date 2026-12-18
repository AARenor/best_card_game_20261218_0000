// Mouse and keyboard, read off the canvas: a click on a hand card stages it, a click on the pull
// button or Space pulls the proof, P passes, and Enter opens or reopens a duel. The stage is scaled
// to the window, so every pointer position is mapped back into the 1280x800 table before it is used.

import { LAYOUT, VIEW } from './config.js';
import { canPull, canStage, passTurn, pullProof, stageCard, PHASE } from './duel.js';

/** Where the pointer sits in table coordinates, from a mouse event on `canvas`. */
export function tablePoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

/** The hand index under a table point, or -1. */
export function handAt(point, state) {
  const box = LAYOUT.hand;
  const { w, h } = LAYOUT.handCard;
  const count = state.you.hand.length;
  const gap = count > 5 ? 12 : 18;
  const total = count * w + Math.max(0, count - 1) * gap;
  const startX = box.x + (box.w - total) / 2;
  if (point.y < box.y + 26 - 16 || point.y > box.y + 26 + h) return -1;
  for (let i = 0; i < count; i += 1) {
    const x = startX + i * (w + gap);
    if (point.x >= x && point.x <= x + w) return i;
  }
  return -1;
}

/** True when a table point is on the pull button. */
export function onPullButton(point) {
  const box = LAYOUT.proof;
  const bx = box.x + box.w - 250;
  const by = box.y + 24;
  return point.x >= bx && point.x <= bx + 226 && point.y >= by && point.y <= by + 56;
}

/**
 * Wires the canvas to a `hooks` object: `start()` opens a duel from the title, `state()` returns
 * the live duel, `hover(index)` records the hand card under the mouse, and `announce(line)` speaks
 * the turn. Returns nothing; the loop calls it once at boot.
 */
export function bindInput(canvas, hooks) {
  canvas.addEventListener('mousemove', (event) => {
    const point = tablePoint(canvas, event);
    const state = hooks.state();
    if (state === null) return;
    const index = state.phase === PHASE.YOURS ? handAt(point, state) : -1;
    hooks.hover(index);
    canvas.style.cursor = index >= 0 && canStage(state) ? 'pointer' : onPullButton(point) && canPull(state) ? 'pointer' : 'default';
  });

  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    const state = hooks.state();
    if (state === null) return;
    const point = tablePoint(canvas, event);
    if (state.phase === PHASE.OVER || state.phase === PHASE.TITLE) {
      hooks.start();
      return;
    }
    if (onPullButton(point) && canPull(state)) {
      pullProof(state);
      hooks.announce('You pull the proof.');
      return;
    }
    const index = handAt(point, state);
    if (index >= 0 && canStage(state)) {
      const card = state.you.hand[index];
      stageCard(state, index);
      hooks.hover(-1);
      hooks.announce(`Staged the ${card.value} of ${card.ink}.`);
    }
  });

  window.addEventListener('keydown', (event) => {
    const state = hooks.state();
    if (event.key === 'Enter') {
      if (state === null || state.phase === PHASE.TITLE || state.phase === PHASE.OVER) hooks.start();
      event.preventDefault();
      return;
    }
    if (state === null) return;
    if (state.phase === PHASE.OVER || state.phase === PHASE.TITLE) return;
    if (event.code === 'Space') {
      if (canPull(state)) {
        pullProof(state);
        hooks.announce('You pull the proof.');
      }
      event.preventDefault();
    } else if (event.key === 'p' || event.key === 'P') {
      if (state.phase === PHASE.YOURS) {
        passTurn(state);
        hooks.announce('You pass the move to the Assessor.');
      }
    } else if (event.key >= '1' && event.key <= '6') {
      const index = Number(event.key) - 1;
      if (index < state.you.hand.length && canStage(state)) {
        const card = state.you.hand[index];
        stageCard(state, index);
        hooks.announce(`Staged the ${card.value} of ${card.ink}.`);
      }
    }
  });
}
