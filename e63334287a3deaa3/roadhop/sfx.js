/*
 * Road Rascals: every sound, made in code with Web Audio (window.RHSound). No recordings and no borrowed tunes: the music
 * is a small band (bass, plucks, shaker) that makes up its own phrases from a seed and a scale for each world.
 * Two volumes: effects and music, each on or off. Nothing plays before the first press (browsers don't allow it).
 */
(function () {
  'use strict';
  var A = null, out, fxG, muG, noiseBuf, on = { fx: true, mu: true }, last = {}, brush = null, rain = null;
  function boot() {
    if (A) { if (A.state === 'suspended') A.resume(); return; }
    var K = window.AudioContext || window.webkitAudioContext; if (!K) return;
    A = new K(); out = A.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; out.connect(A.destination);
    fxG = A.createGain(); muG = A.createGain(); fxG.gain.value = on.fx ? 0.75 : 0; muG.gain.value = on.mu ? 0.22 : 0; fxG.connect(out); muG.connect(out);
    noiseBuf = A.createBuffer(1, A.sampleRate, A.sampleRate); var d = noiseBuf.getChannelData(0), i; for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    var s = A.createBufferSource(), f = A.createBiquadFilter(); s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.6; brush = A.createGain(); brush.gain.value = 0; s.connect(f); f.connect(brush); brush.connect(fxG); s.start();
  }
  function tone(f0, f1, dur, type, vol, at, dest) {
    if (!A) return; var t = A.currentTime + (at || 0), o = A.createOscillator(), g = A.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); g.connect(dest || fxG); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, freq, q, vol, at, type, f1, dest) {
    if (!A) return; var t = A.currentTime + (at || 0), s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = type || 'bandpass'; f.frequency.setValueAtTime(freq, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q || 1;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(f); f.connect(g); g.connect(dest || fxG); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  function soon(k, gap) { if (!A) return true; var t = A.currentTime; if (last[k] && t - last[k] < gap) return true; last[k] = t; return false; }

  var step = 0;
  var S = {
    boot: boot, get ready() { return !!A; },
    set: function (fx, mu) { on.fx = fx; on.mu = mu; if (A) { fxG.gain.setTargetAtTime(fx ? 0.75 : 0, A.currentTime, 0.03); muG.gain.setTargetAtTime(mu ? 0.22 : 0, A.currentTime, 0.1); } },
    hush: function (h) { if (A) { fxG.gain.setTargetAtTime(h || !on.fx ? 0 : 0.75, A.currentTime, 0.03); muG.gain.setTargetAtTime(h || !on.mu ? 0 : 0.22, A.currentTime, 0.05); } },
    // a hop in the character's own voice; it climbs a little as you keep going
    hop: function (v, dir, vol) {
      if (!A) return; vol = vol || 1; var up = dir === 0 ? 1 + (step++ % 4) * 0.045 : dir === 2 ? 0.82 : 0.95, f = v[0] * up, k = v[2]; if (dir !== 0) step = 0;
      tone(f, f * 1.7, 0.09, v[1], 0.16 * vol); noise(0.05, 900, 0.8, 0.1 * vol, 0, 'lowpass');
      if (k === 'honk') tone(f * 1.2, f * 0.9, 0.16, 'sawtooth', 0.13 * vol, 0.01); else if (k === 'crunch') noise(0.09, 3200, 0.7, 0.2 * vol, 0.02, 'highpass'); else if (k === 'squeak') tone(f * 1.5, f * 2.3, 0.1, 'sine', 0.14 * vol, 0.02);
      else if (k === 'tick') { tone(2200, 1800, 0.02, 'square', 0.05 * vol); tone(1700, 1500, 0.02, 'square', 0.05 * vol, 0.06); } else if (k === 'hoot') tone(f * 0.8, f * 0.7, 0.18, 'sine', 0.16 * vol, 0.04); else if (k === 'boing') tone(f * 0.7, f * 2.1, 0.2, 'sine', 0.16 * vol);
      else if (k === 'chime') { tone(f * 2, f * 2, 0.4, 'sine', 0.07 * vol); tone(f * 3, f * 3, 0.3, 'sine', 0.04 * vol, 0.03); } else if (k === 'spook') tone(f * 3, f * 2.6, 0.25, 'sine', 0.07 * vol); else if (k === 'disco') tone([196, 233, 262, 294][step % 4], 0, 0.14, 'sawtooth', 0.08 * vol); else if (k === 'space') tone(f * 1.4, f * 0.7, 0.3, 'sine', 0.07 * vol, 0.03);
    },
    land: function (k) { if (k === 'wood') tone(190, 120, 0.07, 'triangle', 0.16); else if (k === 'ice') noise(0.12, 4200, 2, 0.06, 0, 'bandpass', 2600); else if (k === 'metal') tone(520, 380, 0.05, 'square', 0.04); else noise(0.05, 380, 0.7, 0.12, 0, 'lowpass'); },
    bump: function () { tone(150, 90, 0.08, 'square', 0.1); },
    coin: function (v) { tone(988, 988, 0.07, 'square', 0.06); tone(v > 1 ? 1568 : 1319, 0, 0.2, 'square', 0.06, 0.06); if (v > 1) tone(1976, 0, 0.3, 'square', 0.05, 0.13); },
    fly: function () { tone(220, 1300, 0.4, 'sawtooth', 0.09); noise(0.4, 700, 0.8, 0.14, 0, 'bandpass', 3000); },
    close: function () { if (!soon('close', 0.25)) { tone(1200, 1700, 0.09, 'sine', 0.08); noise(0.2, 1400, 0.8, 0.14, 0, 'bandpass', 500); } },
    honk: function (len, d) { if (soon('honk', 0.7)) return; var f = len > 3 ? 175 : 330, v = Math.max(0.03, 0.12 - d * 0.02); tone(f, 0, 0.22, 'sawtooth', v); tone(f * 1.26, 0, 0.22, 'sawtooth', v); },
    bell: function (v) { if (soon('bell', 0.24)) return; tone(1050, 1040, 0.16, 'triangle', 0.14 * v); tone(1580, 1570, 0.1, 'sine', 0.06 * v); },
    train: function (v) { if (soon('train', 1)) return; noise(1.1, 300, 0.5, 0.5 * v, 0, 'lowpass', 120); tone(311, 305, 0.6, 'sawtooth', 0.1 * v); tone(392, 385, 0.6, 'sawtooth', 0.08 * v); },
    brush: function (v) { if (A) brush.gain.setTargetAtTime(v * 0.3 * (0.75 + 0.25 * Math.sin(A.currentTime * 18)), A.currentTime, 0.05); },
    shove: function () { tone(260, 90, 0.14, 'square', 0.14); noise(0.1, 1200, 0.8, 0.2); },
    die: function (k, w) {
      if (k === 'car') { noise(0.14, 500, 0.7, 0.5, 0, 'lowpass'); tone(300, 60, 0.3, 'triangle', 0.3); tone(740, 220, 0.35, 'sine', 0.12, 0.05); }
      else if (k === 'bonk') { tone(210, 130, 0.09, 'square', 0.25); [0, 1, 2, 3].forEach(function (i) { tone(1400 + i * 190, 0, 0.09, 'sine', 0.06, 0.25 + i * 0.09); }); }
      else if (k === 'train') { noise(0.3, 260, 0.6, 0.7, 0, 'lowpass'); tone(280, 1900, 0.9, 'sine', 0.16, 0.05); }
      else if (k === 'splash') { if (w === 4) { tone(500, 1500, 1.1, 'sine', 0.12); tone(740, 1900, 1.1, 'sine', 0.06, 0.1); } else { noise(0.4, 900, 0.6, 0.45, 0, 'bandpass', 300); [0, 1, 2].forEach(function (i) { tone(280 + i * 90, 620 + i * 100, 0.1, 'sine', 0.13, 0.35 + i * 0.12); }); if (w === 1) tone(2600, 3400, 0.3, 'triangle', 0.08, 0.5); } }
      else if (k === 'sand') { tone(240, 60, 0.8, 'sine', 0.25); noise(0.7, 600, 0.6, 0.2, 0, 'lowpass', 150); tone(180, 340, 0.09, 'sine', 0.2, 0.75); }
      else if (k === 'sweep') { noise(0.5, 1800, 0.6, 0.35); tone(160, 700, 0.4, 'sawtooth', 0.1); tone(523, 0, 0.1, 'square', 0.08, 0.75); tone(784, 0, 0.18, 'square', 0.08, 0.85); }
      else { tone(700, 180, 0.7, 'sine', 0.18); }
    },
    ui: function () { tone(620, 760, 0.05, 'triangle', 0.1); },
    no: function () { tone(200, 150, 0.14, 'square', 0.08); },
    tick: function (go) { tone(go ? 1046 : 523, 0, go ? 0.35 : 0.1, 'square', 0.1); },
    win: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, 0, 0.24, 'triangle', 0.16, i * 0.09); tone(f / 2, 0, 0.24, 'square', 0.04, i * 0.09); }); },
    world: function () { [392, 523, 659].forEach(function (f, i) { tone(f, 0, 0.3, 'triangle', 0.1, i * 0.07); }); },
    best: function () { [784, 988, 1175].forEach(function (f, i) { tone(f, 0, 0.16, 'square', 0.06, i * 0.07); }); }
  };

  // ---------------- Music ----------------
  // root note, scale, beats a minute, and the lead's sound for each world
  var BAND = [{ r: 48, s: [0, 2, 4, 7, 9], b: 118, l: 'triangle' }, { r: 53, s: [0, 2, 4, 7, 11], b: 104, l: 'sine' }, { r: 45, s: [0, 3, 5, 7, 10], b: 110, l: 'sawtooth' }, { r: 43, s: [0, 2, 3, 7, 9], b: 94, l: 'sine' }, { r: 50, s: [0, 2, 5, 7, 9], b: 124, l: 'square' }];
  var world = 0, next = 0, beat = 0, tune = [], bass = [], rnd = Math.random;
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function write() {        // eight bars: a two-bar idea, an answer, then both again with a twist
    var B = BAND[world], a = [], i, n = 2; function idea() { var o = []; for (var i = 0; i < 16; i++) { if (rnd() < (i % 4 ? 0.42 : 0.8)) { n = Math.max(0, Math.min(8, n + Math.round((rnd() - 0.5) * 4))); o.push(n); } else o.push(-1); } return o; }
    var p = idea(), q = idea(), p2 = p.slice(); for (i = 12; i < 16; i++) p2[i] = rnd() < 0.6 ? Math.floor(rnd() * 8) : -1; tune = p.concat(q, p, p2); bass = []; var ch = [0, 3, 1, 4, 0, 3, 2, 0]; for (i = 0; i < 64; i++) { var c = B.s[ch[i >> 3] % 5]; bass.push(i % 8 === 0 ? c : i % 8 === 3 || i % 8 === 6 ? c + (rnd() < 0.5 ? 0 : 7) : -99); }
  }
  setInterval(function () {
    if (!A || A.state !== 'running' || !on.mu || document.hidden) { next = 0; return; }
    var B = BAND[world], len = 30 / B.b, t = A.currentTime; if (next < t) next = t + 0.05; if (!tune.length) write();
    while (next < t + 0.25) {
      var i = beat % 64, n = tune[i], at = next - t;
      if (n >= 0) { var m = B.r + 24 + B.s[n % 5] + 12 * Math.floor(n / 5); tone(hz(m), 0, 0.26, B.l, B.l === 'sawtooth' || B.l === 'square' ? 0.09 : 0.24, at, muG); }
      if (bass[i] > -99) tone(hz(B.r - 0 + bass[i] - 12), 0, 0.3, 'triangle', 0.42, at, muG);
      noise(0.03, 6500, 1, i % 2 ? 0.05 : 0.09, at, 'highpass', 0, muG); if (i % 8 === 4) noise(0.08, 1700, 0.8, 0.16, at, 'bandpass', 0, muG);
      beat++; next += len; if (beat % 128 === 0) write();
    }
  }, 60);
  S.music = function (w) { if (w !== world || !tune.length) { world = w; tune = []; beat = 0; } };
  window.RHSound = S;
})();
