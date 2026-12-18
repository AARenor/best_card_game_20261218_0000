// Boot and the one loop. The canvas is a fixed 1280x800 table scaled to fit the window; the duel
// advances in fixed 1/60 s steps and the table is painted from the state every frame.
//
// ?seed=N fixes the deal, the Court's name and every shuffle, so a duel is reproducible.
// ?shot=start|play|win|end stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady, which is what the screenshot script waits for.
import { LAYOUT, VIEW } from './config.js';
import { PHASE, advance, commitFlight, createDuel, passRound, selectedCards, toggleCard } from './duel.js';
import { bindInput, handSlotAt } from './input.js';
import { drawBackdrop, drawClashStrip, drawFloats, drawHand, drawIntentPanel, drawKeyPanel, drawLog, drawPlayerFlight, drawPrompt, drawRivalFlight, drawRivalHand, drawSelectionMath, drawTopBar } from './table.js';
import { drawDefeat, drawTitle, drawVictory } from './screens.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.2;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

/** Fits the fixed table into the window, keeping its 16:10 shape and centring it. */
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.round(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.round(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const app = {
  screen: 'title',
  state: null,
  seed,
  time: 0,
  hover: -1,
  wins: 0,
  muted: false,
};

/** Announces a line to a screen reader, and nothing else. */
function say(text) {
  if (status) status.textContent = text;
}

/** Paints the whole table for the current state and screen. */
function paint() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // A small read-only mirror of the screen for tooling and for anyone poking at the page: it never
  // feeds back into the game.
  window.__mothfall = { screen: app.screen, phase: app.state?.phase ?? null, winner: app.state?.winner ?? null };
  if (app.screen === 'title' || app.state === null) {
    drawTitle(ctx, app.time, app.wins);
    return;
  }
  const state = app.state;
  const shake = state.shake * state.shake * 7;
  ctx.save();
  if (shake > 0.2) ctx.translate((Math.sin(state.clock * 71) * shake), (Math.cos(state.clock * 63) * shake * 0.6));
  drawBackdrop(ctx, app.time);
  drawTopBar(ctx, state);
  drawRivalHand(ctx, state);
  drawRivalFlight(ctx, state);
  drawClashStrip(ctx, state);
  drawPlayerFlight(ctx, state);
  drawPrompt(ctx, state);
  drawHand(ctx, state, app.hover);
  drawSelectionMath(ctx, state);
  drawIntentPanel(ctx, state);
  drawKeyPanel(ctx, state);
  drawLog(ctx, state);
  drawFloats(ctx, state);
  ctx.restore();

  if (state.phase === PHASE.OVER) {
    if (state.winner === 'player') drawVictory(ctx, state, app.time);
    else if (state.winner === 'rival') drawDefeat(ctx, state, app.time);
    else drawDefeat(ctx, state, app.time);
  }
}

/** Starts a duel from the title. */
function startDuel() {
  app.state = createDuel(seed + app.wins * 977);
  app.screen = 'play';
  app.hover = -1;
  say('A duel begins. Choose up to three cards and press Space.');
}

/** The click handler: a hand card, or the start plate on the end screens. */
function click(x, y) {
  if (app.screen === 'title') {
    if (y > 640) startDuel();
    return;
  }
  if (app.state === null) return;
  if (app.state.phase === PHASE.OVER) {
    if (y > 610) restart();
    return;
  }
  const slot = handSlotAt(app.state, x, y);
  if (slot >= 0) {
    toggleCard(app.state, slot);
    say(`${app.state.selected.length} cards chosen.`);
    return;
  }
  // Below the hand is the pass strip, so a mouse-only player can give up the round.
  if (app.state.phase === PHASE.PICK && y > 780) {
    passRound(app.state);
    say('You pass the round.');
  }
}

/** Back to a fresh duel after a win or a loss, and counts the win. */
function restart() {
  if (app.state !== null && app.state.winner === 'player') app.wins += 1;
  app.state = createDuel(seed + (app.wins + 1) * 977);
  app.screen = 'play';
  say('Another duel. Choose your flight.');
}

/** The key handler. Returns true when it consumed the key. */
function key(name) {
  if (app.screen === 'title') {
    if (name === 'Enter' || name === ' ') {
      startDuel();
      return true;
    }
    return false;
  }
  if (app.state === null) return false;
  if (app.state.phase === PHASE.OVER) {
    if (name === 'Enter' || name === ' ') {
      restart();
      return true;
    }
    return false;
  }
  if (name >= '1' && name <= '5') {
    toggleCard(app.state, Number(name) - 1);
    return true;
  }
  if (name === ' ') {
    commitFlight(app.state);
    return true;
  }
  if (name === 'p') {
    passRound(app.state);
    return true;
  }
  if (name === 'Escape') {
    app.state.selected = [];
    return true;
  }
  if (name === 'm') {
    app.muted = !app.muted;
    say(app.muted ? 'Sound off.' : 'Sound on.');
    return true;
  }
  return false;
}

bindInput(canvas, {
  click,
  key,
  move(x, y) {
    if (app.state === null || app.state.phase !== PHASE.PICK) {
      app.hover = -1;
      return;
    }
    app.hover = handSlotAt(app.state, x, y);
    canvas.style.cursor = app.hover >= 0 ? 'pointer' : 'default';
  },
  leave() {
    app.hover = -1;
  },
});

/** The staged screenshot path: paint the scene twice, then say it is ready. */
function runShot(name) {
  const scene = stageShot(name, seed);
  app.screen = scene.screen;
  app.state = scene.state;
  app.time = 1.6;
  let painted = 0;
  function frame() {
    paint();
    painted += 1;
    if (painted < 2) requestAnimationFrame(frame);
    else window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

/** The play loop: advance the duel in fixed steps, then paint. */
function runGame() {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    app.time += elapsed;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      if (app.state !== null && app.screen === 'play') advance(app.state, STEP);
      accumulator -= STEP;
    }
    paint();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
