// Boot: reads ?shot and ?seed, sizes the canvas to the window at the 1280x800 table's aspect, runs
// the fixed-step loop, and draws the screen the duel is in. With a shot query it draws one staged
// frame and stops, so a screenshot is the same picture every time.

import { BEST_KEY, STEP, VIEW } from './config.js';
import { advance, bank, createDuel, PHASE, strike } from './duel.js';
import { chooseMove, intentLine } from './ai.js';
import { bindInput } from './input.js';
import { drawEnd, drawTitle, startHit } from './screens.js';
import { buttonAt, drawTable, handAt } from './table.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

let duel = null;
let screen = 'title';
let clock = 0;
let best = readBest();

/** What the pointer is doing: where it is, which hand card it is over, and which is chosen. */
const view = { point: null, hover: -1, chosen: null, press: null, clock: 0 };

/** Fits the canvas to the window at the table's aspect, drawing in table pixels. */
function fit() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  const w = Math.round(VIEW.width * scale);
  const h = Math.round(VIEW.height * scale);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.style.left = `${Math.round((window.innerWidth - w) / 2)}px`;
  canvas.style.top = `${Math.round((window.innerHeight - h) / 2)}px`;
}

/** A fresh duel for the next seed in the sequence: the table always deals a new one. */
function openDuel() {
  const nextSeed = ((duel?.seed ?? seed) * 7 + 13) >>> 0 || 1;
  duel = createDuel(nextSeed);
  duel.titleFan = duel.you.hand.slice(0, 5);
  screen = 'table';
  view.chosen = null;
  view.hover = -1;
  announce(`Bell 1. The Keeper turns its card first: read it, then choose yours.`);
}

/** The best duel's margin, kept in this browser only. */
function readBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY) ?? '0') || 0;
  } catch {
    return 0;
  }
}

/** Saves the margin of a won duel, if it beats the last one. */
function saveBest(margin) {
  if (margin <= best) return;
  best = margin;
  try {
    window.localStorage.setItem(BEST_KEY, String(margin));
  } catch {
    // A browser with storage off still plays; the record just is not kept.
  }
}

/** Says a line aloud for a screen reader, and nowhere else. */
function announce(text) {
  if (status !== null) status.textContent = text;
}

/** The chosen card, if the hand still holds it. */
function chosenCard() {
  if (view.chosen === null || duel === null) return null;
  return duel.you.hand.find((card) => card.id === view.chosen.id) ?? null;
}

/** Plays the chosen card as a strike, when the duel is waiting on the player. */
function doStrike() {
  const card = chosenCard();
  if (card === null || duel.phase !== PHASE.YOURS) return;
  if (strike(duel, card)) {
    view.chosen = null;
    announce(bannerText());
  }
}

/** Plays the chosen card as a bank, when a bank is still open this bell. */
function doBank() {
  const card = chosenCard();
  if (card === null || duel.phase !== PHASE.YOURS) return;
  if (bank(duel, card)) {
    view.chosen = null;
    announce(bannerText());
  }
}

/** What the duel's own state says, for the reader and the page's status line. */
function bannerText() {
  if (duel.result === null) return duel.hint;
  if (duel.result.winner === 'tie') return `Dead bell at ${duel.result.yourPower}.`;
  if (duel.result.winner === 'you') return `${duel.result.damage} to the Keeper.`;
  return `${duel.result.damage} to your root.`;
}

/** A click anywhere on the table: a card, a button, or nothing. */
function press(point) {
  if (screen === 'title') {
    if (startHit(point)) openDuel();
    return;
  }
  if (screen === 'over') {
    openDuel();
    return;
  }
  if (duel.phase !== PHASE.YOURS) return;
  const button = buttonAt(point);
  if (button === 'strike') {
    view.press = 'strike';
    doStrike();
    return;
  }
  if (button === 'bank') {
    view.press = 'bank';
    doBank();
    return;
  }
  const index = handAt(point, duel);
  if (index >= 0) {
    view.chosen = duel.you.hand[index];
    announce(`Chosen ${view.chosen.cord} ${view.chosen.number}. Space strikes, B banks.`);
  }
}

/** The pointer moving: the hand card under it lifts, and the buttons stay honest. */
function hover(point) {
  if (screen !== 'table' || duel === null) {
    view.hover = -1;
    return;
  }
  view.hover = duel.phase === PHASE.YOURS ? handAt(point, duel) : -1;
  canvas.style.cursor = view.hover >= 0 || buttonAt(point) !== null ? 'pointer' : 'default';
}

/** A key from the window: the duel's whole keyboard control. */
function key(name) {
  if (screen === 'title' || screen === 'over') {
    if (name === 'Enter' || name === 'r' || name === 'R' || name === ' ') openDuel();
    return;
  }
  if (name === 'r' || name === 'R') {
    openDuel();
    return;
  }
  if (duel.phase !== PHASE.YOURS) return;
  if (name >= '1' && name <= '6') {
    const index = Number(name) - 1;
    if (index < duel.you.hand.length) {
      view.chosen = duel.you.hand[index];
      announce(`Chosen ${view.chosen.cord} ${view.chosen.number}. Space strikes, B banks.`);
    }
    return;
  }
  if (name === ' ' || name === 'Enter') doStrike();
  if (name === 'b' || name === 'B') doBank();
  if (name === 'Escape') view.chosen = null;
}

/** One frame: the clock, the Keeper's beats, then the screen the duel is in. */
function frame(dt) {
  view.clock += dt;
  clock += dt;
  if (duel !== null) {
    if (screen === 'table') {
      const before = duel.bell;
      advance(duel, dt, chooseMove);
      if (duel.phase === PHASE.OVER) {
        screen = 'over';
        clock = 0;
        if (duel.winner === 'you') saveBest(duel.you.root - duel.keeper.root);
        announce(duel.winner === 'you' ? 'The grove is yours.' : 'The grove closes.');
      } else if (duel.bell !== before) {
        view.chosen = null;
        announce(`Bell ${duel.bell}. ${intentLine(duel)}`);
      }
    } else if (screen === 'over') {
      duel.clock = clock;
    }
  }
  if (screen === 'title') drawTitle(ctx, duel, view);
  else if (screen === 'over') drawEnd(ctx, duel, duel.winner === 'you');
  else drawTable(ctx, duel, view);
  document.body.dataset.screen = screen;
}

/** The loop: a fixed step of 1/60 s, so the duel runs the same on every machine. */
let last = performance.now();
let carry = 0;
function loop(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  carry += elapsed;
  while (carry >= STEP) {
    frame(STEP);
    carry -= STEP;
  }
  window.requestAnimationFrame(loop);
}

/** Draws the staged frame behind a shot query once, at full size, and stops the loop. */
function drawShot() {
  const staged = stageShot(shot === 'start' ? 'start' : shot === 'end' ? 'end' : 'play', seed);
  duel = staged.state;
  screen = staged.screen;
  clock = staged.clock;
  if (screen === 'table') {
    view.chosen = duel.yourPlay;
    drawTable(ctx, duel, view);
  } else if (screen === 'over') {
    duel.clock = 2.2;
    drawEnd(ctx, duel, duel.winner === 'you');
  } else {
    view.clock = 1.4;
    drawTitle(ctx, duel, view);
  }
  document.body.dataset.shotReady = '1';
}

fit();
window.addEventListener('resize', fit);
duel = createDuel(seed);
duel.titleFan = duel.you.hand.slice(0, 5);
bindInput(canvas, view, { press, hover, key, cancel: () => { view.chosen = null; } });

if (shot !== null) {
  drawShot();
} else {
  window.requestAnimationFrame(loop);
}
