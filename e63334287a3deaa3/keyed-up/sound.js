/*
 * Keyed Up: the sounds, all made with Web Audio. window.KUSound.
 *   key(ch)  err()  count(n)  go()  word()  finish(place)  ui()  mute(bool)  unlock()
 * A browser only lets sound start from a tap or a key press: call unlock() from one. Everything is safe to call before that.
 * Keys are a "thock": a low knock, the click of the stem and a short rush of noise from the case, never quite the same twice.
 */
(function () {
'use strict';
let ctx = null, out = null, noise = null, muted = false, lastKey = -1;

function build() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try { ctx = new AC(); } catch (e) { return null; }
  const squash = ctx.createDynamicsCompressor();
  squash.threshold.value = -14; squash.knee.value = 8; squash.ratio.value = 6; squash.attack.value = 0.002; squash.release.value = 0.12;
  out = ctx.createGain(); out.gain.value = muted ? 0 : 0.7;
  out.connect(squash); squash.connect(ctx.destination);
  noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}
// the context to play on, or null: muted, not there, or not yet allowed to start
function live() {
  if (muted || !ctx) return null;
  if (ctx.state !== 'running') { ctx.resume().catch(() => {}); if (ctx.state !== 'running' && ctx.state !== 'suspended') return null; }
  return ctx.state === 'running' ? ctx : null;
}
const rand = (a, b) => a + Math.random() * (b - a);

// a gain that jumps up and dies away
function env(t, peak, decay, attack) {
  const g = ctx.createGain(), a = attack || 0.002;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + decay);
  g.connect(out);
  return g;
}
function tone(t, type, f0, f1, peak, decay, attack) {
  const o = ctx.createOscillator(), g = env(t, peak, decay, attack);
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + decay * 0.8);
  o.connect(g); o.start(t); o.stop(t + decay + 0.05);
  o.onended = () => g.disconnect();
}
function hiss(t, type, freq, q, peak, decay, to) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = env(t, peak, decay, 0.001);
  s.buffer = noise;
  f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + decay);
  s.connect(f); f.connect(g);
  s.start(t, rand(0, 0.3), decay + 0.05);
  s.onended = () => { f.disconnect(); g.disconnect(); };
}
// a typewriter bell: partials that don't quite agree, and ring
function bell(t, f, peak, long) {
  for (const [mult, loud, len] of [[1, 1, 1], [2.76, 0.45, 0.6], [5.4, 0.22, 0.35], [8.9, 0.08, 0.2]]) tone(t, 'sine', f * mult, f * mult, peak * loud, long * len, 0.001);
  hiss(t, 'highpass', 5000, 0.7, peak * 0.5, 0.012);
}

const api = {
  unlock() {
    if (!build()) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  },
  mute(on) {
    muted = !!on;
    if (out) out.gain.setTargetAtTime(muted ? 0 : 0.7, ctx.currentTime, 0.01);
  },
  key(ch) {
    if (!live()) return;
    const t = ctx.currentTime;
    if (t - lastKey < 0.018) return; // a swipe or a predicted word arrives all at once
    lastKey = t;
    const big = ch === ' ', p = (big ? 0.68 : 1) * rand(0.92, 1.09), v = rand(0.85, 1.05);
    tone(t, 'sine', 230 * p, 96 * p, 0.85 * v, big ? 0.075 : 0.05);                 // the knock
    hiss(t, 'bandpass', 1150 * p, 1.4, 0.75 * v, big ? 0.045 : 0.03);             // the case
    hiss(t, 'highpass', 4200, 0.8, 0.22 * v * rand(0.6, 1.2), 0.009);             // the stem
    hiss(t + rand(0.05, 0.075), 'bandpass', 2100 * p, 2.2, 0.12 * v, 0.014);      // and back up
  },
  err() {
    if (!live()) return;
    const t = ctx.currentTime;
    tone(t, 'sine', 120, 52, 0.75, 0.17, 0.004);
    tone(t, 'triangle', 176, 88, 0.2, 0.12, 0.004);
    hiss(t, 'lowpass', 420, 0.8, 0.5, 0.09);
  },
  word() { // a soft tick as the car bobs
    if (!live()) return;
    const t = ctx.currentTime + 0.012, f = rand(820, 900);
    tone(t, 'triangle', f, f * 1.5, 0.07, 0.07, 0.006);
  },
  count(n) {
    if (!live()) return;
    const t = ctx.currentTime, f = n <= 1 ? 494 : 440;
    tone(t, 'sine', f, f, 0.32, 0.16, 0.004);
    tone(t, 'triangle', f * 2, f * 2, 0.08, 0.09, 0.004);
    hiss(t, 'bandpass', 1500, 2, 0.2, 0.02);
  },
  go() {
    if (!live()) return;
    const t = ctx.currentTime;
    for (const [f, d] of [[880, 0], [1109, 0.015], [1319, 0.03]]) tone(t + d, 'triangle', f, f, 0.2, 0.42, 0.006);
    hiss(t, 'bandpass', 700, 1.2, 0.18, 0.28, 3200); // and they're off
  },
  finish(place) {
    if (!live()) return;
    const t = ctx.currentTime;
    hiss(t, 'bandpass', 1800, 3, 0.25, 0.03);
    bell(t + 0.02, 1568, 0.32, 1.5);
    if (place === 1) { // the winner gets two more rings and a little rise
      bell(t + 0.2, 1568, 0.22, 1.2);
      [523, 659, 784, 1047].forEach((f, i) => tone(t + 0.34 + i * 0.09, 'triangle', f, f, 0.2, 0.3, 0.006));
    } else if (place === 2 || place === 3) {
      [523, 659, 784].forEach((f, i) => tone(t + 0.3 + i * 0.09, 'triangle', f, f, 0.14, 0.24, 0.006));
    }
  },
  ui() {
    if (!live()) return;
    const t = ctx.currentTime;
    tone(t, 'sine', 320, 180, 0.22, 0.035);
    hiss(t, 'bandpass', 2400, 1.6, 0.2, 0.018);
  },
};
window.KUSound = api;
})();
