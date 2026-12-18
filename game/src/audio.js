// A small market band: a struck bell for a coin paid, a low knock for a lot lost. Built on the
// browser's own oscillator, so the game loads no sound file and asks the network for nothing.
let ctx = null;
let ready = false;

export function armAudio() {
  if (ready) {
    if (ctx !== null && ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (AudioCtor === undefined) return;
  ctx = new AudioCtor();
  ready = true;
}

function tone(freq, length, gain, type) {
  if (ctx === null) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type || 'triangle';
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(0.0001, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + length + 0.02);
}

export function cue(name) {
  if (ctx === null) return;
  if (name === 'deal') tone(660, 0.09, 0.05, 'square');
  else if (name === 'take') tone(880, 0.07, 0.05, 'triangle');
  else if (name === 'win') {
    tone(523, 0.16, 0.07);
    setTimeout(() => tone(784, 0.22, 0.07), 90);
  } else if (name === 'lose') {
    tone(196, 0.28, 0.07, 'sawtooth');
  } else if (name === 'coin') tone(1046, 0.08, 0.04, 'sine');
}

// A screen reader's running commentary, so the duel is not only a picture.
export function announce(node, text) {
  if (node !== null) node.textContent = text;
}
