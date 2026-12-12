// audio.js — tiny WebAudio synth: footsteps, shard chimes, portal hums.
// No audio files; everything is oscillators shaped by envelopes.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const env = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  env.gain.setValueAtTime(gain, t);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(env).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function playStep() { tone(140 + Math.random() * 40, 0.07, 'triangle', 0.035, 90); }
export function playBump() { tone(82, 0.12, 'sine', 0.09, 55); }
export function playShard() {
  tone(880, 0.22, 'sine', 0.08);
  setTimeout(() => tone(1318, 0.34, 'sine', 0.07), 90);
  setTimeout(() => tone(1760, 0.4, 'sine', 0.045), 190);
}
export function playThorn() { tone(220, 0.2, 'sawtooth', 0.05, 110); }
export function playPortal() { tone(330, 0.5, 'sine', 0.07, 990); }
export function playPulse() { tone(520, 0.6, 'sine', 0.05, 1560); }
export function playChalk() { tone(1200, 0.06, 'square', 0.02, 700); }
export function playUnlock() {
  [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.07), i * 110));
}
export function playWin() {
  [392, 523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'triangle', 0.08), i * 130));
}
export function playBrazier() { tone(196, 0.4, 'triangle', 0.06, 392); }
