// The small sounds the duel makes, synthesised on the page's own WebAudio: no files, no network. A card
// set down, a pull that wins, a drop spilled, the well closing. Silent until the first click, as browsers
// require, and silent when the page is opened for a screenshot.
import { PALETTE } from './config.js';

let audio = null;
let enabled = true;

/** Open the audio context on the first real gesture; a page opened with ?shot= never makes a sound. */
export function armAudio(stage) {
  if (stage !== '') {
    enabled = false;
    return;
  }
  if (audio !== null) return;
  const Ctx = window.AudioContext ?? window.webkitAudioContext;
  if (Ctx === undefined) return;
  audio = new Ctx();
}

/** One short tone with an envelope: the only instrument the game has. */
function tone(freq, duration, gain = 0.06, type = 'triangle', delay = 0) {
  if (audio === null || !enabled) return;
  const start = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(amp).connect(audio.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

/** The named cue: 'pick', 'lay', 'win', 'lose', 'drop', 'end', 'over'. */
export function cue(name) {
  if (name === 'pick') tone(520, 0.07, 0.03, 'sine');
  else if (name === 'lay') {
    tone(300, 0.10, 0.05, 'triangle');
    tone(450, 0.12, 0.035, 'sine', 0.04);
  } else if (name === 'win') {
    tone(392, 0.16, 0.06, 'triangle');
    tone(523, 0.18, 0.05, 'triangle', 0.09);
    tone(659, 0.24, 0.045, 'sine', 0.18);
  } else if (name === 'lose') {
    tone(220, 0.20, 0.06, 'sawtooth');
    tone(165, 0.26, 0.05, 'triangle', 0.10);
  } else if (name === 'drop') tone(700, 0.05, 0.025, 'sine');
  else if (name === 'over') {
    tone(523, 0.20, 0.05, 'triangle');
    tone(392, 0.24, 0.05, 'triangle', 0.12);
    tone(261, 0.40, 0.05, 'sine', 0.26);
  }
}

/** A quiet caption for the status line, so a screen reader hears the same beats a player sees. */
export function announce(node, text) {
  if (node !== null && node !== undefined) node.textContent = text;
}

/** The one colour the sound's name suggests, used by the table's pulse. */
export const SPILL = PALETTE.water;
