/* Motion Lab: every sound is made here from noise and simple tones, so there is nothing to download. */
(function () {
  'use strict';
  var L = window.Lab = window.Lab || {}, A = null, out, noise, on = true, S = L.sound = {};
  function ready() { if (A) return A; var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; A = new AC(); var c = A.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 5; out = A.createGain(); out.gain.value = 0.55; out.connect(c); c.connect(A.destination); noise = A.createBuffer(1, A.sampleRate, A.sampleRate); var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return A; }
  S.wake = function () { if (on && ready() && A.state === 'suspended') A.resume(); };
  S.set = function (v) { on = v; if (v) S.wake(); }; S.isOn = function () { return on; };
  function live() { return on && A && A.state === 'running'; }
  function hiss(type, f0, f1, q, gain, up, down, wait) { var t = A.currentTime + (wait || 0), s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + up + down); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + up); g.gain.exponentialRampToValueAtTime(0.0001, t + up + down); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + up + down + 0.02); }
  function tone(type, f0, f1, gain, down, wait) { var t = A.currentTime + (wait || 0), o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + down * 0.8); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + down); o.connect(g); g.connect(out); o.start(t); o.stop(t + down + 0.02); }
  S.step = function (f) { if (!live()) return; f = Math.max(0.12, Math.min(1.2, f)); hiss('bandpass', 420 + Math.random() * 260, 190, 0.9, 0.2 * f, 0.003, 0.05 + 0.03 * f); tone('sine', 105 + Math.random() * 14, 52, 0.26 * f, 0.07); };
  S.whoosh = function (v) { if (!live()) return; v = Math.max(0.3, Math.min(2, v)); hiss('bandpass', 380 * v, 1500 * v, 1.3, 0.13 * v, 0.07 / v, 0.11 / v); };
  S.hit = function (f) { if (!live()) return; f = Math.max(0.3, Math.min(1.8, f)); hiss('lowpass', 3400, 320, 0.7, 0.5 * f, 0.002, 0.06); hiss('bandpass', 950, 240, 1.2, 0.36 * f, 0.002, 0.12); tone('sine', 165, 44, 0.62 * f, 0.17); };
  S.land = function (f) { if (!live()) return; f = Math.max(0.15, Math.min(2, f)); tone('sine', 98, 32, 0.52 * f, 0.15 + 0.08 * f); hiss('lowpass', 900, 130, 0.7, 0.36 * f, 0.004, 0.1 + 0.08 * f); };
  S.jump = function () { if (!live()) return; hiss('bandpass', 300, 900, 0.9, 0.12, 0.03, 0.09); };
  S.boing = function (f) { if (!live()) return; tone('triangle', 190 * f, 420 * f, 0.1, 0.16); };
  S.click = function () { if (!live()) return; hiss('highpass', 2600, 3400, 1, 0.05, 0.001, 0.014); };
})();
