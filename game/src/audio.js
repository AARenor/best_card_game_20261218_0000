// Synthesised WebAudio cues and a silent screen reader announcer.
let ctx = null;
let armed = false;

// Creates the audio context on the first real gesture; a staged shot stays silent.
export function armAudio(shot) {
  if (shot) { armed = false; return; }
  if (ctx) { armed = true; return; }
  const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Ctor) return;
  ctx = new Ctor();
  armed = true;
}

// Plays a short synthesised tone for a named cue. Silent before arming.
export function cue(name) {
  if (!armed || !ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  const tones = {
    pick: [{ f: 520, d: 0.07, t: 'triangle', g: 0.05 }],
    drop: [{ f: 300, d: 0.12, t: 'sine', g: 0.05 }],
    lay: [{ f: 400, d: 0.08, t: 'square', g: 0.03 }, { f: 620, d: 0.1, t: 'triangle', g: 0.04 }],
    win: [{ f: 560, d: 0.12, t: 'triangle', g: 0.05 }, { f: 740, d: 0.14, t: 'triangle', g: 0.05 }, { f: 980, d: 0.2, t: 'triangle', g: 0.04 }],
    lose: [{ f: 340, d: 0.16, t: 'sine', g: 0.05 }, { f: 220, d: 0.26, t: 'sine', g: 0.05 }],
    hold: [{ f: 240, d: 0.14, t: 'sine', g: 0.04 }],
  };
  const seq = tones[name] || tones.pick;
  let at = ctx.currentTime;
  for (const n of seq) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = n.t;
    osc.frequency.setValueAtTime(n.f, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(n.g, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + n.d);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + n.d + 0.02);
    at += n.d * 0.8;
  }
}

// Writes a line into the visually hidden live region.
export function announce(node, text) {
  if (node) node.textContent = text;
}
