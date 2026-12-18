// The shell: one canvas, one fixed-step loop, and the three screens (title, table, closed book).
// The page is scaled to fit the window from a 1280x800 stage, so the same frame is drawn on any
// machine; ?shot=start|play|end|loss and ?seed=N freeze one reproducible scene for a screenshot.
import { STEP, VIEW } from './config.js';
import { PHASE, commitWeigh, createDuel, stepDuel, toggleCard } from './duel.js';
import { actionAt, attachInput, cardAt } from './input.js';
import { paintEnd, paintTitle } from './screens.js';
import { paintTable } from './table.js';
import { readSeed, readShot, stageShot } from './shots.js';
import { cue } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const search = window.location.search;
const shot = readShot(search);
const seed = readSeed(search);

/** The duel and the screen on show. A shot freezes its scene; a plain page starts on the title. */
let duel = null;
let screen = 'title';
let clock = 0;
let shake = 0;

/** Fit the stage to the window: one scale, letterboxed, with the canvas never squashed. */
function fit() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  const w = Math.round(VIEW.width * scale);
  const h = Math.round(VIEW.height * scale);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.style.left = `${Math.round((window.innerWidth - w) / 2)}px`;
  canvas.style.top = `${Math.round((window.innerHeight - h) / 2)}px`;
  const ratio = Math.min(window.devicePixelRatio ?? 1, 2);
  canvas.width = Math.round(VIEW.width * ratio);
  canvas.height = Math.round(VIEW.height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.imageSmoothingEnabled = true;
}

/** Open the book: a fresh duel for a seed, from the title or a restart key. */
function openBook() {
  duel = createDuel(seed);
  screen = 'table';
  shake = 0;
  cue('weigh');
}

/** Lay or lift one ingot of the hand, with the sound that goes with it. */
function tapCard(index) {
  const card = duel.hand[index];
  if (card === undefined) return;
  const before = duel.laid.length;
  if (toggleCard(duel, index)) cue(duel.laid.length > before ? 'lay' : 'lift');
  else cue('deny');
}

/** Weigh the pan: commit the set, shove the beam and let the weighing play out on its own. */
function weighPan() {
  const before = duel.phase;
  commitWeigh(duel);
  if (duel.phase !== before) {
    cue('weigh');
    shake = 6;
  } else {
    cue('deny');
  }
}

/** Read the input for one frame and act on it: the pointer's pick, keys 1-6, space and enter. */
function act(input) {
  if (screen === 'title') {
    if (input.keydown === 'enter' || input.keydown === 'space' || input.click) openBook();
    return;
  }
  if (screen === 'end') {
    if (input.keydown === 'enter' || input.keydown === 'space' || input.click) {
      duel = createDuel(duel.seed + 1);
      screen = 'table';
      cue('weigh');
    }
    return;
  }

  duel.hovered = input.x >= 0 ? (duel.hand[cardAt(input.x, input.y, duel.hand.length)]?.id ?? -1) : -1;

  for (const index of input.keys) tapCard(index);

  if (input.click && input.x >= 0) {
    if (actionAt(input.x, input.y)) {
      if (duel.phase === PHASE.choose) weighPan();
    } else {
      const index = cardAt(input.x, input.y, duel.hand.length);
      if (index >= 0) tapCard(index);
    }
  }

  if (input.keydown === 'space' && duel.phase === PHASE.choose) weighPan();
  if (input.keydown === 'undo' && duel.phase === PHASE.choose && duel.laid.length > 0) {
    const last = duel.laid.pop();
    duel.hovered = last.id;
    cue('lift');
  }
  if (input.keydown === 'restart') {
    duel = createDuel(duel.seed);
    cue('weigh');
  }
}

/** One frame: act, advance the fixed step, draw. Shots draw their frozen scene and nothing else. */
function frame(dt, input) {
  clock += dt;
  if (shot === '') act(input);

  if (screen === 'table' && duel !== null) {
    const event = stepDuel(duel, dt);
    if (event === 'beat') cue('beat', 0.2);
    if (event === 'bank') {
      cue('bank');
      shake = 5;
    }
    if (event === 'over') {
      screen = 'end';
      cue(duel.winner === 'you' ? 'win' : 'lose');
      shake = 9;
    }
  }

  shake = Math.max(0, shake - dt * 22);
  const jx = shake > 0 ? (Math.random() - 0.5) * shake : 0;
  const jy = shake > 0 ? (Math.random() - 0.5) * shake : 0;

  ctx.save();
  ctx.translate(jx, jy);
  if (screen === 'title') paintTitle(ctx, clock);
  else if (screen === 'end' && duel !== null) paintEnd(ctx, duel, clock);
  else if (duel !== null) paintTable(ctx, duel, clock);
  ctx.restore();
}

/** Draw one still frame for a shot, after the stage has settled. */
function paintOnce() {
  const draw = () => {
    ctx.save();
    if (screen === 'title') paintTitle(ctx, 2.4);
    else if (screen === 'end') paintEnd(ctx, duel, 1.2);
    else paintTable(ctx, duel, 1.8);
    ctx.restore();
  };
  draw();
  window.addEventListener('resize', () => {
    fit();
    draw();
  });
}

/** Boot: a shot freezes its scene; otherwise the title waits for Enter. */
function boot() {
  fit();
  if (shot !== '') {
    const staged = stageShot(shot, seed);
    screen = staged.screen;
    duel = staged.duel;
    paintOnce();
    document.body.dataset.shot = shot;
    window.assayReady = true;
    return;
  }
  const input = attachInput(canvas);
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    frame(dt, input.state);
    input.settle();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  window.assayReady = true;
}

window.addEventListener('resize', fit);
boot();
