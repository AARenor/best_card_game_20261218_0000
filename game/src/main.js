// Boot and the one loop. The canvas is a fixed 1280x800 table scaled to fit the window; the duel
// advances in fixed 1/60 s steps and the table is painted from the state every frame.
//
// ?seed=N fixes the deal and the Kilnmaster's choices, so a duel is reproducible.
// ?shot=start|play|clash|win|end stages that scene instead of running the loop, paints it, and sets
// window.__shotReady, which is what the screenshot script waits for.
import { LAYOUT, PALETTE, STEP, VIEW, inside } from './config.js';
import { PHASE, advance, clearSelection, commitFlight, createDuel, pushLog, selectedCards, spokenLine, toggleCard } from './duel.js';
import { bindInput } from './input.js';
import { readTable } from './preview.js';
import { drawTable } from './table.js';
import { drawDefeat, drawPause, drawTitle, drawVictory } from './screens.js';
import { stageShot } from './shots.js';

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
  paused: false,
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
  window.__cinderglass = { screen: app.screen, phase: app.state?.phase ?? null, winner: app.state?.winner ?? null };
  if (app.screen === 'title' || app.state === null) {
    drawTitle(ctx, app.time, app.wins);
    return;
  }
  const state = app.state;
  readTable(state);
  if (app.screen === 'victory') {
    drawVictory(ctx, state, app.time);
    return;
  }
  if (app.screen === 'defeat') {
    drawDefeat(ctx, state, app.time);
    return;
  }
  drawTable(ctx, state, app.time);
  if (app.paused) drawPause(ctx, state);
}

/** Starts a fresh duel on the table. */
function startDuel() {
  app.state = createDuel(Math.floor(Math.random() * 4294967296));
  app.screen = 'table';
  app.paused = false;
  app.time = 0;
  say(spokenLine(app.state));
}

/** The title's Enter, and the end screens' Enter. */
function confirm() {
  if (app.screen === 'title' || app.screen === 'victory' || app.screen === 'defeat') {
    startDuel();
    return;
  }
  if (app.state === null) return;
  if (app.state.phase === PHASE.SELECT) {
    const cards = selectedCards(app.state);
    commitFlight(app.state);
    say(cards.length === 0 ? 'You hold and draw one.' : `You fly ${cards.length} cards.`);
    return;
  }
  if (app.state.phase === PHASE.OVER) {
    if (app.state.winner === 'player') app.screen = 'victory';
    else if (app.state.winner === 'rival') app.screen = 'defeat';
    else startDuel();
  }
}

app.pickByKey = (index) => {
  if (app.screen !== 'table' || app.state === null || app.paused) return;
  if (app.state.phase !== PHASE.SELECT) return;
  if (index >= app.state.player.hand.length) return;
  toggleCard(app.state, index);
  const picked = selectedCards(app.state);
  say(picked.length === 0 ? 'Nothing picked.' : `${picked.length} cards picked.`);
};

app.clear = () => {
  if (app.state === null) return;
  if (app.state.phase === PHASE.SELECT) clearSelection(app.state);
};

app.confirm = () => {
  if (app.paused) return;
  confirm();
};

app.restart = () => {
  startDuel();
};

app.toTitle = () => {
  app.screen = 'title';
  app.state = null;
};

app.togglePause = () => {
  if (app.screen !== 'table') return;
  app.paused = !app.paused;
};

app.hover = (slot) => {
  app.hover = slot;
};

/** A click off the hand flies the picked cards; on a quiet table it does nothing. */
app.clickTable = (x, y) => {
  if (app.screen !== 'table' || app.state === null || app.paused) return;
  if (app.state.phase === PHASE.SELECT && selectedCards(app.state).length > 0) {
    // A click on the table, or on the power panel, flies the flight: the whole table is the button.
    const panel = LAYOUT.playerPower;
    const anywhere = !inside(LAYOUT.hand, x, y);
    if (anywhere || inside(panel, x, y)) commitFlight(app.state);
    return;
  }
  if (app.state.phase === PHASE.OVER) confirm();
};

bindInput(app, canvas);

// The staged scenes: one paint, then the flag the screenshot script waits on.
if (shot !== null) {
  const staged = stageShot(shot, seed);
  app.screen = staged.screen;
  app.state = staged.state;
  app.time = shot === 'start' ? 1.4 : 2.2;
  if (app.state) readTable(app.state);
  paint();
  paint();
  window.__shotReady = true;
} else {
  let last = performance.now();
  let accumulator = 0;
  const frame = (now) => {
    const delta = Math.min(0.25, (now - last) / 1000);
    last = now;
    app.time += delta;
    if (app.screen === 'table' && app.state !== null && !app.paused) {
      accumulator += delta;
      let guard = 0;
      while (accumulator >= STEP && guard < 8) {
        const before = app.state.phase;
        advance(app.state, STEP);
        accumulator -= STEP;
        guard += 1;
        if (before !== PHASE.SELECT && app.state.phase === PHASE.SELECT) say(spokenLine(app.state));
        if (before !== PHASE.OVER && app.state.phase === PHASE.OVER) say(spokenLine(app.state));
      }
      if (app.state.phase === PHASE.OVER && app.screen === 'table') {
        // Let the last numbers fade before the ending takes the table.
        if (app.state.timer > 1.5) {
          app.screen = app.state.winner === 'player' ? 'victory' : app.state.winner === 'rival' ? 'defeat' : 'title';
          if (app.screen === 'victory') app.wins += 1;
        }
      }
    }
    paint();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/** A hint of the palette on the body, so the letterbox is the table's own dark, never white. */
document.body.style.background = PALETTE.night;
