// Boot: reads ?shot and ?seed, sizes the canvas to the window at the 1280x800 table's aspect,
// runs the fixed-step loop, and draws the screen the duel is in. With a shot query it draws one
// staged frame and stops, so a screenshot is the same picture every time.

import { BEST_KEY, STEP, VIEW } from './config.js';
import { shuffledDeck } from './deck.js';
import { advance, closingCase, createDuel, dealDuel, PHASE } from './duel.js';
import { bindInput } from './input.js';
import { drawDefeat, drawTitle, drawVictory } from './screens.js';
import { drawTable } from './table.js';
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
let hover = -1;
let best = readBest();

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
  dealDuel(duel, shuffledDeck(nextSeed));
  duel.titleFan = shuffledDeck(nextSeed + 1).slice(0, 5);
  screen = 'table';
  hover = -1;
  announce(`Round 1. The Assessor moves first: watch what it stages, then answer.`);
}

/** The best duel's margin, kept in this browser only. */
function readBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY) ?? '0') || 0;
  } catch {
    return 0;
  }
}

function writeBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // A browser with storage off still plays; the best is simply not kept.
  }
}

function announce(line) {
  status.textContent = line;
}

/** One frame: advance the duel while the table is up, then draw the screen it is in. */
function frame() {
  if (screen === 'table' && duel !== null) {
    advance(duel, STEP);
    if (duel.phase === PHASE.OVER) {
      screen = 'over';
      const margin = duel.you.life - duel.rival.life;
      if (duel.winner === 'you' && margin > best) {
        best = margin;
        writeBest(best);
      }
      duel.winCase = closingCase(duel);
      duel.lesson = duel.winner === 'you'
        ? 'You read its intent, overtook its case and pulled when its ward could not answer.'
        : 'It staged a Bulwark under its lead and pulled before your case could answer.';
      announce(duel.winner === 'you' ? 'You win. Press Enter for another duel.' : 'You lose. Press Enter for another duel.');
    }
  }
  clock += STEP;
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (screen === 'title' || duel === null) drawTitle(ctx, duel ?? { titleFan: [] }, clock, best);
  else if (screen === 'over') {
    if (duel.winner === 'you') drawVictory(ctx, duel, clock);
    else drawDefeat(ctx, duel, clock);
  } else drawTable(ctx, duel, hover, clock);
  requestAnimationFrame(frame);
}

/** A staged frame: one draw, no loop, so ?shot=... is a fixed picture. */
function renderShot() {
  const staged = stageShot(shot === 'start' ? 'start' : shot === 'end' ? 'end' : 'play', seed);
  duel = staged.state;
  clock = staged.clock;
  if (staged.screen === 'title') {
    drawTitle(ctx, duel, clock, 0);
    return;
  }
  if (staged.screen === 'over') {
    if (duel.winner === 'you') drawVictory(ctx, duel, clock);
    else drawDefeat(ctx, duel, clock);
    return;
  }
  drawTable(ctx, duel, -1, clock);
}

fit();
window.addEventListener('resize', fit);

if (shot !== null) {
  renderShot();
  window.addEventListener('resize', renderShot);
} else {
  bindInput(canvas, {
    start: openDuel,
    state: () => (screen === 'table' || screen === 'over' ? duel : null),
    hover: (index) => {
      hover = index;
    },
    announce,
  });
  // The title shows a dealt duel's fan behind the wordmark before anything is played.
  const first = createDuel(seed);
  dealDuel(first, shuffledDeck(seed));
  first.titleFan = shuffledDeck(seed + 1).slice(0, 5);
  duel = first;
  screen = 'title';
  announce('Counterproof. Press Enter to open the ledger.');
  requestAnimationFrame(frame);
}
