// The page's own loop: fit the 1280x800 stage to the window, open a duel, route mouse and keys to
// the rules, draw whichever screen is up, and honour ?shot=start|play|end&seed=N with a still frame
// of the game's own code. Nothing here is loaded from anywhere but this folder.

import { STEP, VIEW } from './config.js';
import { advance, createDuel, PHASE, pickCard, placeCard, recallCard, sealGate, yourTurn } from './duel.js';
import { bindInput } from './input.js';
import { drawEnd, drawTitle } from './screens.js';
import { drawTable, handAt, laneAt, sealAt } from './table.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

/** The live game: which screen is up, the duel, and where the pointer is. */
const game = {
  screen: 'title',
  state: createDuel(1),
  clock: 0,
  shot: null,
  view: { point: null, pressed: false },
};

/** Scales the fixed stage to the window, keeping its 16:10 shape and its crisp pixels. */
function fit() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.round(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.round(VIEW.height * scale)}px`;
}

/** Reads ?shot= and ?seed=, so a screenshot is the same frame on every machine. */
function readQuery() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') ?? '1');
  return { shot: shot === 'start' || shot === 'play' || shot === 'end' ? shot : null, seed: Number.isFinite(seed) && seed > 0 ? Math.floor(seed) : 1 };
}

/** Speaks a line for a screen reader after each bell, so the game is playable without sight of it. */
function announce(line) {
  if (status !== null) status.textContent = line;
}

/** Opens a fresh duel and shows the table. */
function openDuel(seed) {
  game.state = createDuel(seed);
  game.screen = 'table';
  game.clock = 0;
  announce(`Bell 1. Your gate holds ${game.state.you.water} water. The Warden shows ${game.state.surge === null ? 'nothing' : `a card for the middle sluice`}.`);
}

/** A click anywhere on the title or an ending: start, or start again. */
function startFrom(point) {
  if (game.screen === 'title' || game.screen === 'end') {
    openDuel(Math.floor(Math.random() * 100000) + 1);
    return true;
  }
  return false;
}

/** Lays the picked card into `lane`, if there is one and the sluice has room. */
function lay(lane) {
  if (lane === -1) return;
  if (game.state.picked === null) return;
  if (placeCard(game.state, lane)) {
    announce(`Laid in the ${lane + 1} sluice. ${game.state.you.hand.length} cards in hand.`);
  }
}

/** A click on the table: a hand card, a sluice, or the seal button. */
function press(point) {
  if (startFrom(point)) return;
  if (game.screen !== 'table') return;
  if (!yourTurn(game.state)) return;
  if (sealAt(point)) {
    if (sealGate(game.state)) announce('Gate sealed. The Warden answers.');
    return;
  }
  const card = handAt(point, game.state.you.hand.length);
  if (card !== -1) {
    pickCard(game.state, card);
    return;
  }
  lay(laneAt(point));
}

/** A key from the window: numbers, Enter, Backspace, R and Escape. */
function key(name) {
  if (name === 'Enter' || name === ' ') {
    if (game.screen === 'title') {
      openDuel(Math.floor(Math.random() * 100000) + 1);
      return;
    }
    if (game.screen === 'end') {
      openDuel(Math.floor(Math.random() * 100000) + 1);
      return;
    }
    if (sealGate(game.state)) announce('Gate sealed. The Warden answers.');
    return;
  }
  if (name === 'r' || name === 'R') {
    openDuel(Math.floor(Math.random() * 100000) + 1);
    return;
  }
  if (name === 'Escape') {
    game.state.picked = null;
    return;
  }
  if (game.screen !== 'table' || !yourTurn(game.state)) return;
  if (name === 'Backspace') {
    const lane = [2, 1, 0].find((index) => game.state.you.played[index].length > 0);
    if (lane !== undefined) recallCard(game.state, lane);
    return;
  }
  const digit = Number(name);
  if (!Number.isInteger(digit) || digit < 1 || digit > 8) return;
  // With a card picked, a digit names a sluice; with none, it picks the card of that number.
  if (game.state.picked !== null && digit <= 3) {
    lay(digit - 1);
    return;
  }
  pickCard(game.state, digit - 1);
}

/** The frame: advance the clock, draw the screen that is up, and keep the status line current. */
function frame(dt) {
  game.clock += dt;
  if (game.screen === 'table') {
    const before = game.state.you.water + game.state.it.water;
    advance(game.state, dt);
    if (game.state.phase === PHASE.OVER) {
      game.screen = 'end';
      game.clock = 0;
      announce(game.state.result !== null && game.state.result.win ? 'Victory. The gate holds.' : 'Defeat. Your gate is lost.');
      return;
    }
    const after = game.state.you.water + game.state.it.water;
    if (after !== before) announce(`Water: yours ${game.state.you.water}, the Warden ${game.state.it.water}.`);
  }
}

/** Draws the current screen. */
function draw() {
  if (game.screen === 'title') {
    drawTitle(ctx, game.state, game.clock);
    return;
  }
  if (game.screen === 'end') {
    drawEnd(ctx, game.state, game.state.result !== null && game.state.result.win, game.clock);
    return;
  }
  drawTable(ctx, game.state, game.view);
}

/** A still frame for a screenshot: staged from the same rules, then drawn once and left standing. */
function drawShot() {
  const { shot, seed } = readQuery();
  const staged = stageShot(shot ?? 'play', seed);
  game.screen = staged.screen;
  game.state = staged.state;
  game.clock = staged.clock;
  game.shot = shot ?? 'play';
  draw();
  // Two frames so the fonts and the first paint have settled before the still is taken.
  requestAnimationFrame(() => {
    draw();
    document.body.dataset.shotReady = '1';
  });
}

let last = 0;
function loop(now) {
  const dt = last === 0 ? STEP : Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game.shot === null) frame(dt);
  draw();
  requestAnimationFrame(loop);
}

fit();
window.addEventListener('resize', fit);
bindInput(canvas, game.view, { press, hover: () => {}, cancel: () => { game.state.picked = null; }, key });
// A read-only window onto the live duel, so the game can be played and checked from a script
// (headless Chrome over CDP) as well as by hand. It exposes state and nothing that changes it.
window.tidegate = () => ({
  screen: game.screen,
  phase: game.state.phase,
  bell: game.state.bell,
  water: game.state.you.water,
  itsWater: game.state.it.water,
  hand: game.state.you.hand.map((card) => `${card.suit}${card.value}`),
  picked: game.state.picked,
  lanes: game.state.you.played.map((lane) => lane.map((card) => `${card.suit}${card.value}`)),
  result: game.state.result,
});
if (readQuery().shot !== null) {
  drawShot();
} else {
  game.state.titleFan = game.state.you.hand.slice(0, 5);
  requestAnimationFrame(loop);
}
