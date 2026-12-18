// The office's voice: a few struck-brass tones made with the Web Audio API at run time, so the game
// ships no sound file. Every cue is short, quiet and optional: a browser that blocks audio simply
// plays silently, and nothing in the rules waits on it.
let context = null;

/** The shared audio context, made on the first cue (browsers want a gesture before one starts). */
function audio() {
  if (context !== null) return context;
  const Ctor = window.AudioContext ?? window.webkitAudioContext;
  if (Ctor === undefined) return null;
  try {
    context = new Ctor();
  } catch {
    context = null;
  }
  return context;
}

/** One struck tone: a triangle wave through a fast decay, panned by `place` in -1..1. */
function strike(freq, seconds, gain, place) {
  const ctx = audio();
  if (ctx === null) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const pan = ctx.createStereoPanner?.() ?? null;
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.86), now + seconds);
  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.exponentialRampToValueAtTime(gain, now + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  if (pan !== null) {
    pan.pan.setValueAtTime(place, now);
    osc.connect(amp).connect(pan).connect(ctx.destination);
  } else {
    osc.connect(amp).connect(ctx.destination);
  }
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

/** The cue words the shell sends, each one a different weight of brass. */
export function cue(name, place) {
  const pan = place ?? 0;
  if (name === 'lay') strike(392, 0.20, 0.10, pan);
  else if (name === 'lift') strike(294, 0.16, 0.07, pan);
  else if (name === 'beat') strike(523, 0.18, 0.05, pan);
  else if (name === 'weigh') strike(196, 0.44, 0.11, pan);
  else if (name === 'bank') {
    strike(330, 0.26, 0.10, pan);
    strike(495, 0.34, 0.06, pan);
  } else if (name === 'win') {
    strike(392, 0.30, 0.10, -0.3);
    strike(523, 0.34, 0.09, 0.1);
    strike(659, 0.52, 0.08, 0.3);
  } else if (name === 'lose') {
    strike(233, 0.44, 0.10, -0.2);
    strike(175, 0.66, 0.09, 0.2);
  } else if (name === 'deny') strike(147, 0.14, 0.07, 0);
}
