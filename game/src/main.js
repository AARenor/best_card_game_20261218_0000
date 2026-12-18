// Boot, fixed step loop, canvas fitting and the keyboard and pointer handlers.
import { STEP, VIEW } from './config.js';
import { SCREEN, advance, createDuel, holdRound, layPull, toggleCard } from './duel.js';
import { readSeed, readShot } from './random.js';
import { attachInput } from './input.js';
import { armAudio, announce, cue } from './audio.js';
import { paintTable } from './table.js';
import { paintEnd, paintTitle } from './screens.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.querySelector('[role="status"]');
const params = new URLSearchParams(location.search);
const seed = readSeed(location.search);
const shot = readShot(location.search);

const app = { duel: null, screen: SCREEN.title, seed, shot, last: 0, acc: 0, reported: false };

// Sizes the canvas buffer to the window at 16:10 and scales the context to match.
function fit() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  const cssW = Math.max(320, Math.round(VIEW.w * scale));
  const cssH = Math.round(cssW * (VIEW.h / VIEW.w));
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  canvas.width = Math.round(VIEW.w * dpr);
  canvas.height = Math.round(VIEW.h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// Starts a fresh duel on the table.
function restart() {
  app.duel = createDuel(app.seed);
  app.screen = SCREEN.table;
  say('A fresh duel. Ten drops each, twelve rounds.');
  cue('drop');
  paint();
}

// Opens the well from the title screen.
function open() {
  if (app.screen === SCREEN.end) restart();
  else if (app.screen === SCREEN.title) restart();
}

// Picks or unpicks a card in hand.
function pick(id) {
  if (app.screen !== SCREEN.table || !app.duel) return;
  toggleCard(app.duel, id);
  cue('pick');
  paint();
}

// Lays the picked cards.
function lay() {
  if (app.screen !== SCREEN.table || !app.duel) return;
  if (app.duel.phase !== 'choose' || !app.duel.selected.length) return;
  layPull(app.duel);
  cue('lay');
  paint();
}

// Holds the round.
function hold() {
  if (app.screen !== SCREEN.table || !app.duel) return;
  if (app.duel.phase !== 'choose') return;
  holdRound(app.duel);
  cue('hold');
  paint();
}

// Writes the newest log line to the live region.
function say(text) {
  announce(status, text);
}

// Paints the current screen.
function paint() {
  if (app.screen === SCREEN.title) paintTitle(ctx, app.seed);
  else if (app.screen === SCREEN.end && app.duel) paintEnd(ctx, app.duel, app.duel.result ? app.duel.result.won : false);
  else if (app.duel) paintTable(ctx, app.duel);
  if (app.duel && app.screen === SCREEN.table) {
    const line = app.duel.log[app.duel.log.length - 1];
    if (line) say(line);
  }
}

// One animation frame: advance the duel in fixed steps, then paint.
function frame(now) {
  const dt = app.last ? Math.min(0.1, (now - app.last) / 1000) : 0;
  app.last = now;
  if (app.shot) {
    paint();
    return;
  }
  if (app.duel && app.screen === SCREEN.table) {
    const before = app.duel.screen;
    app.acc += dt;
    while (app.acc >= STEP) {
      advance(app.duel, STEP);
      app.acc -= STEP;
    }
    if (app.duel.phase === 'over' && app.duel.screen === SCREEN.end) {
      app.screen = SCREEN.end;
      if (!app.reported) {
        app.reported = true;
        cue(app.duel.result && app.duel.result.won ? 'win' : 'lose');
        say(app.duel.result && app.duel.result.won ? 'The well is yours. Press R to play again.' : 'The well runs dry. Press R to play again.');
      }
    } else if (before !== app.duel.screen) {
      app.screen = app.duel.screen;
    }
  }
  paint();
  requestAnimationFrame(frame);
}

// Stages a shot when asked, otherwise opens the title, then starts the loop.
function boot() {
  fit();
  window.addEventListener('resize', fit);
  armAudio(shot);
  if (shot) {
    const staged = stageShot(shot, seed);
    app.duel = staged.duel;
    app.screen = staged.screen;
    app.seed = staged.duel.seed;
    paint();
    return;
  }
  app.screen = SCREEN.title;
  attachInput(canvas, {
    pick, lay, hold, open, restart,
    hand: () => (app.duel ? app.duel.you.hand : []),
  });
  say('DRY WELL. Press Enter to open the well.');
  paint();
  requestAnimationFrame(frame);
}

void params;
boot();
