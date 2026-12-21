// audio.js — tiny WebAudio sound effects, synthesized, no audio files.
'use strict';

let audioCtx = null;

function ensureAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(freq, startIn, dur, type, gain) {
  if (G.muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const t0 = ctx.currentTime + startIn;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(gain || 0.12, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(startIn, dur, gain, filterFreq) {
  if (G.muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const t0 = ctx.currentTime + startIn;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq || 900;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain || 0.15, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}

const sfx = {
  click() { tone(660, 0, 0.06, 'triangle', 0.06); },
  examine() { tone(440, 0, 0.09, 'sine', 0.05); tone(554, 0.07, 0.1, 'sine', 0.04); },
  keyBeep() { tone(1180, 0, 0.07, 'square', 0.035); },
  buzz() { tone(140, 0, 0.32, 'sawtooth', 0.09); tone(147, 0, 0.32, 'sawtooth', 0.07); },
  chime() { [659, 831, 988, 1319].forEach((f, i) => tone(f, i * 0.09, 0.34, 'sine', 0.1)); },
  clunk() { noiseBurst(0, 0.16, 0.22, 500); tone(96, 0, 0.2, 'sine', 0.16); },
  ratchet() { for (let i = 0; i < 4; i++) noiseBurst(i * 0.055, 0.04, 0.1, 2600); },
  pickup() { tone(784, 0, 0.1, 'triangle', 0.09); tone(1175, 0.08, 0.16, 'triangle', 0.09); },
  unlock() { noiseBurst(0, 0.07, 0.16, 3200); tone(523, 0.1, 0.14, 'triangle', 0.1); tone(1047, 0.2, 0.3, 'sine', 0.1); },
  creak() {
    if (G.muted) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(90, t0);
    osc.frequency.linearRampToValueAtTime(170, t0 + 0.7);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(0.045, t0 + 0.25);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.85);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.9);
  },
  tick() { noiseBurst(0, 0.03, 0.05, 4200); },
};
