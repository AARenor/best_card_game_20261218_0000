// The page's own loop: size the canvas to the window at the stage's 16:10, draw whichever screen the duel
// is on, and pass the pointer and keys to the duel. A page opened with ?shot= draws one still frame and
// stops, so a screenshot is the same picture every time.
import { STEP, VIEW } from './config.js';
import { PHASE, SCREEN, createDuel, holdRound, layPull, stepDuel, toggleCard } from './duel.js';
import { attachInput } from './input.js';
import { paintEnd, paintTitle } from './screens.js';
import { paintTable } from './table.js';
import { readSeed, readShot } from './random.js';
import { stageReveal, stageShot } from './shots.js';
import { announce, armAudio, cue } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

let duel = createDuel(readSeed(window.location.search));
let screen = SCREEN.title;
let still = '';
let last = 0;
let accumulator = 0;
let announced = '';

/** Size the canvas to the window while keeping the 16:10 stage, letterboxed on the page's dark felt. */
function fit() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  const w = Math.round(VIEW.w * scale);
  const h = Math.round(VIEW.h * scale);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.style.left = `${Math.round((window.innerWidth - w) / 2)}px`;
  canvas.style.top = `${Math.round((window.innerHeight - h) / 2)}px`;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(VIEW.w * dpr);
  canvas.height = Math.round(VIEW.h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/** Start a fresh duel from the same seed: the R key, and the ending's own restart. */
function restart() {
  duel = createDuel(readSeed(window.location.search));
  screen = SCREEN.title;
  accumulator = 0;
  cue('pick');
}

/** Pick or unpick the card at `index`, with the sound the pick makes. */
function pick(index) {
  if (screen !== SCREEN.table || duel.phase !== PHASE.choose) return;
  const card = duel.you.hand[index];
  if (card === undefined) return;
  toggleCard(duel, card.id);
  cue('pick');
}

/** Lay the picked pull, if the rules allow it. */
function lay() {
  if (screen !== SCREEN.table) {
    if (screen === SCREEN.title) {
      screen = SCREEN.table;
      cue('lay');
    }
    return;
  }
  if (layPull(duel)) cue('lay');
}

/** Hold the round: pay a drop and redraw. */
function hold() {
  if (screen !== SCREEN.table) return;
  if (holdRound(duel)) cue('pick');
}

/** The announcement a screen reader hears, one line per screen and one per round. */
function say() {
  const line = screen === SCREEN.title
    ? 'Dry Well. Press Enter to open the well.'
    : screen === SCREEN.win
      ? `The well is yours, with ${duel.you.drops} water left. Press R to play again.`
      : screen === SCREEN.lose
        ? `The well runs dry. Vesper keeps ${duel.vane.drops} water. Press R to play again.`
        : `Round ${duel.round}. Vesper shows ${duel.vane.laid[0] === undefined ? 'nothing' : `${duel.vane.laid[0].suit} ${duel.vane.laid[0].value}`}. Your water ${duel.you.drops}, its water ${duel.vane.drops}.`;
  if (line !== announced) {
    announced = line;
    announce(status, line);
  }
}

/** Draw the current screen once. */
function paint() {
  if (screen === SCREEN.title) paintTitle(ctx, readSeed(window.location.search));
  else if (screen === SCREEN.win || screen === SCREEN.lose) paintEnd(ctx, duel, screen === SCREEN.win);
  else paintTable(ctx, duel);
}

/** One animated frame: step the duel, then draw. */
function frame(now) {
  const dt = last === 0 ? 0 : Math.min(0.05, (now - last) / 1000);
  last = now;
  if (still === '') {
    accumulator += dt;
    while (accumulator >= STEP) {
      stepDuel(duel, STEP);
      accumulator -= STEP;
    }
    if (screen === SCREEN.table && duel.phase === PHASE.over) {
      screen = duel.screen;
      cue(screen === SCREEN.win ? 'win' : 'lose');
    }
  }
  paint();
  say();
  requestAnimationFrame(frame);
}

/** Boot: stage the asked-for shot if there is one, else the title, then run the loop. */
function boot() {
  fit();
  window.addEventListener('resize', fit);
  const shot = readShot(window.location.search);
  const seed = readSeed(window.location.search);
  armAudio(shot);
  if (shot === 'reveal') {
    const staged = stageReveal(seed);
    duel = staged.duel;
    screen = staged.screen;
    still = shot;
  } else if (shot !== '') {
    const staged = stageShot(shot, seed);
    duel = staged.duel;
    screen = staged.screen;
    still = shot;
  }
  attachInput(canvas, {
    hand: () => duel.you.hand,
    onPick: pick,
    onLay: lay,
    onHold: hold,
    onRestart: restart,
  });
  window.addEventListener('pointerdown', () => armAudio(still), { once: true });
  requestAnimationFrame(frame);
}

boot();
