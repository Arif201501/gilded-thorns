// audio-synth.js — every sound is synthesised live with WebAudio: card flips,
// snaps, sword hits, heals, combo chimes and win/loss flourishes. No audio files.

let ctx = null;
let muted = false;
let unlocked = false; // browsers require a user gesture before audio may start
window.addEventListener('pointerdown', () => { unlocked = true; ensureCtx(); }, { once: false });
window.addEventListener('keydown', () => { unlocked = true; ensureCtx(); }, { once: false });

function ensureCtx() {
  if (!unlocked) return null;
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) { muted = value; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, { type = 'sine', gain = 0.12, slide = 0, delay = 0 } = {}) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, { gain = 0.08, delay = 0, lowpass = 1800 } = {}) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource(); src.buffer = buffer;
  const filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = lowpass;
  const amp = ac.createGain(); amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  flip()   { noise(0.09, { gain: 0.05, lowpass: 3200 }); tone(620, 0.07, { type: 'triangle', gain: 0.04, slide: 240 }); },
  deal()   { noise(0.07, { gain: 0.045, lowpass: 2600 }); },
  play()   { tone(196, 0.14, { type: 'triangle', gain: 0.14 }); noise(0.08, { gain: 0.06, lowpass: 900 }); tone(392, 0.1, { gain: 0.06, delay: 0.03 }); },
  select() { tone(880, 0.06, { type: 'triangle', gain: 0.05 }); },
  attack() { noise(0.16, { gain: 0.1, lowpass: 4200 }); tone(1400, 0.14, { type: 'sawtooth', gain: 0.035, slide: -1100 }); },
  hit()    { tone(110, 0.18, { type: 'square', gain: 0.1, slide: -50 }); noise(0.12, { gain: 0.09, lowpass: 700 }); },
  death()  { tone(320, 0.35, { type: 'triangle', gain: 0.1, slide: -240 }); noise(0.25, { gain: 0.05, lowpass: 500 }); },
  heal()   { [523, 659, 784].forEach((f, i) => tone(f, 0.22, { gain: 0.07, delay: i * 0.07 })); },
  freeze() { tone(1560, 0.3, { type: 'sine', gain: 0.07, slide: -700 }); noise(0.2, { gain: 0.04, lowpass: 6000 }); },
  combo()  { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.2, { type: 'triangle', gain: 0.09, delay: i * 0.06 })); },
  spell()  { tone(440, 0.3, { type: 'sine', gain: 0.08, slide: 660 }); noise(0.25, { gain: 0.04, lowpass: 2400 }); },
  error()  { tone(160, 0.14, { type: 'square', gain: 0.06 }); tone(140, 0.16, { type: 'square', gain: 0.06, delay: 0.1 }); },
  turn()   { tone(392, 0.12, { type: 'triangle', gain: 0.08 }); tone(587, 0.16, { type: 'triangle', gain: 0.08, delay: 0.09 }); },
  win()    { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.34, { type: 'triangle', gain: 0.11, delay: i * 0.13 })); },
  lose()   { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.42, { type: 'triangle', gain: 0.1, delay: i * 0.2 })); },
};
