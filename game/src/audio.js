// audio.js — every sound is synthesized with WebAudio: soft chimes for
// shards, a wooden thunk for the staff, birdsong by day, crickets by night.

let ctx = null;
let muted = false;
let ambientTimer = 0;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { ctx = null; }
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur, gain = 0.08, freq = 900) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const amp = ctx.createGain(); amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  unlock() { ensure(); },
  step() { noise(0.05, 0.018, 500); },
  hoof() { noise(0.06, 0.05, 300); tone(90, 0.07, 'triangle', 0.05); },
  splash() { noise(0.25, 0.05, 1400); },
  swing() { noise(0.14, 0.07, 1800); },
  hit() { tone(160, 0.16, 'square', 0.06, 70); noise(0.1, 0.06, 700); },
  hurt() { tone(300, 0.22, 'sawtooth', 0.05, 140); },
  shard() { tone(880, 0.35, 'sine', 0.1); tone(1318, 0.45, 'sine', 0.09, null, 0.09); tone(1760, 0.6, 'sine', 0.06, null, 0.18); },
  quest() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, 'triangle', 0.1, null, i * 0.13)); },
  talk() { tone(660, 0.09, 'triangle', 0.05); },
  ignite() { noise(0.4, 0.09, 600); tone(196, 0.7, 'triangle', 0.08, 392); },
  beacon() { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 1.1, 'sine', 0.1, null, i * 0.16)); },
  wolf() { tone(420, 0.5, 'sawtooth', 0.025, 620); },
};

// Ambient life: birdsong in daylight, crickets after dark, called each frame.
export function ambient(dt, daylight) {
  if (muted || !ctx) return;
  ambientTimer -= dt;
  if (ambientTimer > 0) return;
  ambientTimer = 1.6 + Math.random() * 3.4;
  if (daylight > 0.45) {
    const base = 1900 + Math.random() * 900;
    tone(base, 0.12, 'sine', 0.022, base * 1.25);
    tone(base * 1.1, 0.1, 'sine', 0.018, base * 0.9, 0.16);
  } else {
    for (let i = 0; i < 4; i++) tone(4200, 0.05, 'sine', 0.012, null, i * 0.09);
  }
}
