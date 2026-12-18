// Boot: one canvas, one fixed step, and the four screens. The duel's rules live in duel.js; this
// file only wires keys, the loop and the painters together.
import { VIEW } from './config.js';
import { PHASE, advance, bestLot, commit, createDuel, hold } from './duel.js';
import { readSeed, readShot } from './random.js';
import { attachInput } from './input.js';
import { announce, armAudio, cue } from './audio.js';
import { paintTable } from './draw/table.js';
import { paintLoss, paintTitle, paintWin } from './draw/screens.js';
import { stageShot } from './shots.js';

const STEP = 1000 / 60;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.querySelector('[role="status"]');
const seed = readSeed(location.search);
const shot = readShot(location.search);

const app = {
  duel: createDuel(seed),
  screen: 'title',
  t: 0,
  last: 0,
  acc: 0,
  ui: { hoverCard: null, hoverKey: null, leadLift: 0 },
  audio: armAudio,
  take,
  press,
  restart,
};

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

function restart() {
  app.duel = createDuel(seed + Math.floor(app.t / 1000));
  app.screen = 'table';
  app.ui.leadLift = 22;
  say('A fresh duel: eighteen coins each, nine rounds.');
  cue('deal');
}

// A card is taken into the pick, or out of it again; two at most.
function take(id) {
  if (app.screen !== 'table' || app.duel.phase !== PHASE.pick) return;
  const duel = app.duel;
  const at = duel.pick.indexOf(id);
  if (at >= 0) duel.pick.splice(at, 1);
  else if (duel.pick.length < 2) duel.pick.push(id);
  else duel.pick = [duel.pick[1], id];
  cue('take');
  say(duel.pick.length === 0 ? 'Nothing taken.' : `${duel.pick.length} card taken.`);
}

// The one button that matters: lay the picked cards, or, with none, take the best lot on the table.
function press(what) {
  if (what === 'start') {
    if (app.screen === 'title' || app.screen === 'win' || app.screen === 'loss') restart();
    return;
  }
  if (app.screen !== 'table') return;
  const duel = app.duel;
  if (duel.phase !== PHASE.pick) return;
  if (what === 'hold') {
    if (hold(duel)) {
      cue('coin');
      say('You hold the stall and take two.');
    }
    return;
  }
  if (what === 'end') {
    const ids = duel.pick.length > 0 ? duel.pick.slice() : bestLot(duel).cards.slice(0, 1).map((c) => c.id);
    if (commit(duel, ids)) {
      cue('deal');
      say('Your lot is laid.');
    }
  }
}

function say(text) {
  announce(status, text);
}

function paint() {
  if (app.screen === 'title') paintTitle(ctx, app.t);
  else if (app.screen === 'table') paintTable(ctx, app.duel, app.ui);
  else if (app.screen === 'win') paintWin(ctx, app.duel, app.t);
  else paintLoss(ctx, app.duel, app.t);
}

function frame(now) {
  const dt = app.last === 0 ? STEP : Math.min(50, now - app.last);
  app.last = now;
  app.t += dt;
  app.ui.leadLift = Math.max(0, app.ui.leadLift - dt * 0.05);
  if (app.screen === 'table') {
    const was = app.duel.phase;
    advance(app.duel, dt);
    if (was !== PHASE.over && app.duel.phase === PHASE.over) {
      app.screen = app.duel.winner === 'you' ? 'win' : 'loss';
      cue(app.duel.winner === 'you' ? 'win' : 'lose');
      say(app.duel.winner === 'you' ? 'The market is yours.' : 'The stall is emptied.');
    }
    if (was === PHASE.pick && app.duel.phase !== PHASE.pick) app.ui.leadLift = 18;
  }
  paint();
  requestAnimationFrame(frame);
}

// A staged frame is drawn once, at once, and then held still for the camera.
if (shot !== null) {
  const staged = stageShot(shot, seed);
  app.screen = staged.screen;
  app.duel = staged.duel;
  app.t = 1400;
  fit();
  paint();
  window.addEventListener('resize', () => {
    fit();
    paint();
  });
} else {
  fit();
  attachInput(canvas, app, VIEW);
  window.addEventListener('resize', fit);
  requestAnimationFrame(frame);
}
