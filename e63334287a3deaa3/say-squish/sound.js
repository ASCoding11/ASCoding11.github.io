/*
 * Say Squish!: sound (window.SQSound). All of it is made here with Web Audio, no files. on(): call from a tap, or phones stay silent.
 * play(name, v): v is how loud (your own bumps are louder than other people's). music(kind or '', hurry): a small oompah band; only one phone in a room
 * plays it, or eight bands would be a beat apart.
 */
(function (G) {
  'use strict';
  var A = null, out = null, noise = null, mute = false, quiet = false, last = {}, buzz = true;
  try { mute = localStorage.getItem('saysquish:mute') === '1'; } catch (e) {}
  function on() {
    if (A) { if (A.state !== 'running') A.resume().catch(function () {}); return; } var K = G.AudioContext || G.webkitAudioContext; if (!K) return;
    try { A = new K(); } catch (e) { return; } var lim = A.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; out = A.createGain(); out.gain.value = mute ? 0 : 0.8; out.connect(lim); lim.connect(A.destination);
    noise = A.createBuffer(1, A.sampleRate, A.sampleRate); var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    document.addEventListener('visibilitychange', function () { if (document.hidden) A.suspend().catch(function () {}); else A.resume().catch(function () {}); });
  }
  function env(g, t, v, a, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function tone(type, f0, f1, v, d, at, a, to) { var t = A.currentTime + (at || 0), o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, v, a || 0.005, d); o.connect(g); g.connect(to || out); o.start(t); o.stop(t + d + 0.1); return o; }
  function hiss(type, f0, f1, q, v, d, at, a) { var t = A.currentTime + (at || 0), s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, v, a || 0.003, d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 0.4); s.stop(t + d + 0.1); }
  function wob(o, rate, depth, d) { var l = A.createOscillator(), g = A.createGain(); l.frequency.value = rate; g.gain.value = depth; l.connect(g); g.connect(o.frequency); l.start(); l.stop(A.currentTime + d + 0.2); }
  var BANK = {
    hop: function (v, r) { tone('sine', 210 * r, 520 * r, 0.2 * v, 0.16); tone('triangle', 420 * r, 900 * r, 0.05 * v, 0.1); },
    land: function (v, r) { tone('sine', 130 * r, 60, 0.22 * v, 0.1); hiss('lowpass', 700, 200, 1, 0.08 * v, 0.07); },
    bonk: function (v, r) { tone('triangle', 640 * r, 300 * r, 0.3 * v, 0.09); tone('sine', 170 * r, 70, 0.4 * v, 0.16); hiss('bandpass', 1400, 500, 2, 0.12 * v, 0.05); },
    bump: function (v, r) { tone('sine', 220 * r, 120 * r, 0.12 * v, 0.07); },
    flat: function (v, r) { var o = tone('sawtooth', 330 * r, 80 * r, 0.09 * v, 0.34); wob(o, 27, 46, 0.34); hiss('bandpass', 500, 2600, 3, 0.4 * v, 0.2); hiss('lowpass', 900, 120, 6, 0.45 * v, 0.26, 0.05); tone('sine', 140, 52, 0.4 * v, 0.2); },
    fell: function (v, r) { tone('sine', 110 * r, 45, 0.42 * v, 0.2, 0.12); hiss('lowpass', 500, 120, 1, 0.24 * v, 0.14, 0.12); },
    off: function (v, r) { var o = tone('sawtooth', 620 * r, 150 * r, 0.075 * v, 0.62, 0, 0.04), p = tone('triangle', 625 * r, 150 * r, 0.16 * v, 0.62, 0, 0.04); wob(o, 8, 24, 0.7); wob(p, 8, 24, 0.7); tone('sine', 90, 40, 0.5 * v, 0.2, 0.68); hiss('lowpass', 800, 200, 1, 0.3 * v, 0.2, 0.68); },
    board: function (v) { hiss('bandpass', 900, 500, 1.2, 0.5 * v, 0.06); hiss('lowpass', 600, 150, 1, 0.5 * v, 0.12, 0.14); tone('sine', 150, 70, 0.25 * v, 0.1, 0.14); },
    gasp: function (v) { hiss('bandpass', 500, 2200, 1.4, 0.35 * v, 0.16); tone('square', 620, 210, 0.09 * v, 0.24, 0.14); tone('sine', 160, 80, 0.2 * v, 0.12, 0.14); },     // a fan caught hanging about
    ahh: function (v) { [0, 0.32, 0.62].forEach(function (at, i) { hiss('bandpass', 700 + i * 260, 1700 + i * 520, 2.2, (0.2 + i * 0.07) * v, 0.24, at, 0.12); tone('triangle', 250 + i * 70, 330 + i * 105, 0.1 * v, 0.22, at); }); }, // three breaths in, each higher than the last
    choo: function (v) { hiss('highpass', 5200, 1400, 0.7, 0.75 * v, 0.42); hiss('lowpass', 1500, 160, 0.8, 0.8 * v, 0.34); tone('sawtooth', 520, 130, 0.16 * v, 0.26); tone('sine', 150, 48, 0.5 * v, 0.3); hiss('bandpass', 2600, 900, 1.2, 0.2 * v, 0.5, 0.2); },
    stifle: function (v) { tone('square', 900, 1500, 0.07 * v, 0.07); hiss('bandpass', 2400, 3400, 5, 0.4 * v, 0.1); tone('sine', 420, 170, 0.18 * v, 0.2, 0.09); },
    hat: function (v, r) { r = r || 1; tone('sine', 330 * r, 660 * r, 0.22 * v, 0.09); tone('triangle', 990 * r, 990 * r, 0.07 * v, 0.1, 0.06); },
    topple: function (v) { for (var i = 0; i < 4; i++) tone('triangle', 620 - i * 95, 420 - i * 70, 0.17 * v, 0.07, i * 0.055); hiss('bandpass', 1500, 500, 1.6, 0.25 * v, 0.14, 0.03); },
    quack: function (v, r) { r = r || 1; tone('sawtooth', 820 * r, 560 * r, 0.1 * v, 0.07); tone('square', 1240 * r, 860 * r, 0.05 * v, 0.06); tone('sawtooth', 760 * r, 500 * r, 0.08 * v, 0.09, 0.1); },
    spill: function (v) { for (var i = 0; i < 5; i++) { tone('sawtooth', 900 + 130 * (i * 3 % 5), 640 + 90 * (i * 3 % 5), 0.08 * v, 0.06, 0.02 + i * 0.075); } hiss('highpass', 2600, 1500, 0.8, 0.12 * v, 0.3); },
    phone: function (v, r) { tone('square', 880 * r, 880 * r, 0.05 * v, 0.06); tone('square', 1320 * r, 1320 * r, 0.05 * v, 0.09, 0.07); },
    // the big fan: it starts up, then it blows
    // a puff showing up, and the big one when the photo is taken: soft air, then a sorry two notes
    puff: function (v, r) { hiss('bandpass', 700 * r, 1500 * r, 2.2, 0.12 * v, 0.2, 0, 0.05); tone('sine', 340 * r, 520 * r, 0.09 * v, 0.14); },
    stink: function (v) { hiss('bandpass', 300, 1200, 0.9, 0.2 * v, 0.7, 0.05, 0.2); wob(tone('triangle', 260, 246, 0.14 * v, 0.28, 0.2), 9, 6, 0.28); wob(tone('triangle', 196, 150, 0.16 * v, 0.6, 0.52), 8, 8, 0.6); },
    fan: function (v) { tone('sawtooth', 38, 118, 0.07 * v, 0.75, 0, 0.12); tone('triangle', 76, 236, 0.09 * v, 0.75, 0, 0.12); hiss('bandpass', 260, 900, 1, 0.12 * v, 0.6, 0, 0.3); },
    // the ship leans over: old wood, then water along the side
    creak: function (v) { wob(tone('sawtooth', 96, 74, 0.035 * v, 0.5, 0, 0.12), 23, 12, 0.5); hiss('bandpass', 300, 620, 0.8, 0.13 * v, 1.2, 0.1, 0.4); },
    whoosh: function (v) { hiss('bandpass', 420, 1150, 0.7, 0.34 * v, 1.15, 0, 0.22); hiss('bandpass', 1500, 700, 5, 0.1 * v, 1, 0.12, 0.3); var o = tone('triangle', 236, 216, 0.05 * v, 1.2, 0, 0.05); wob(o, 17, 9, 1.2); },
    // a pie off the trolley, through the air, into a face, into another pie, onto the floor; a trolley filled again; one pinched
    pie: function (v, r) { tone('triangle', 420 * r, 840 * r, 0.2 * v, 0.09); tone('triangle', 1050 * r, 1050 * r, 0.08 * v, 0.12, 0.08); }, trip: function (v, r) { tone('triangle', 392 * r, 175 * r, 0.32 * v, 0.2); tone('sawtooth', 784 * r, 330 * r, 0.06 * v, 0.12); tone('sine', 135 * r, 58 * r, 0.42 * v, 0.18); },
      boot: function (v, r) { tone('sine', 210 * r, 92 * r, 0.5 * v, 0.2); tone('triangle', 520 * r, 200 * r, 0.16 * v, 0.09); hiss('bandpass', 1100 * r, 350 * r, 1.1, 0.25 * v, 0.07); },
      thud: function (v, r) { tone('sine', 150 * r, 62 * r, 0.45 * v, 0.24); hiss('lowpass', 700 * r, 160 * r, 0.8, 0.3 * v, 0.16); },
      throw: function (v, r) { hiss('bandpass', 500 * r, 2100 * r, 1.4, 0.45 * v, 0.22); tone('sine', 260 * r, 520 * r, 0.12 * v, 0.16); },
    pied: function (v, r) { hiss('lowpass', 2400, 260, 4, 0.75 * v, 0.24); tone('sine', 300 * r, 60, 0.4 * v, 0.2); hiss('bandpass', 700, 300, 6, 0.3 * v, 0.22, 0.16); tone('sine', 190 * r, 330 * r, 0.12 * v, 0.12, 0.26); },
    clash: function (v, r) { tone('square', 900 * r, 640 * r, 0.09 * v, 0.12); tone('triangle', 1340 * r, 1180 * r, 0.14 * v, 0.26, 0.01); hiss('lowpass', 1800, 300, 2, 0.35 * v, 0.14, 0.03); }, plop: function (v, r) { tone('sine', 210 * r, 80, 0.24 * v, 0.13); hiss('lowpass', 900, 250, 2, 0.25 * v, 0.12); },
    more: function (v) { [784, 1047].forEach(function (f, i) { tone('triangle', f, f, 0.1 * v, 0.14, i * 0.07); }); }, pinch: function (v, r) { tone('triangle', 640 * r, 320 * r, 0.18 * v, 0.1); tone('triangle', 520 * r, 1040 * r, 0.18 * v, 0.12, 0.1); },
    slice: function (v, r) { tone('sine', 480 * r, 760 * r, 0.16 * v, 0.07); tone('triangle', 960 * r, 960 * r, 0.09 * v, 0.1, 0.06); }, splat: function (v, r) { hiss('lowpass', 1400, 220, 3, 0.5 * v, 0.2); tone('sine', 240 * r, 70, 0.3 * v, 0.16); },
    bank: function (v, r) { hiss('bandpass', 700, 400, 1.5, 0.3 * v, 0.06); [659, 880].forEach(function (f, i) { tone('triangle', f, f, 0.16 * v, 0.16, 0.05 + i * 0.08); }); },
    snore: function (v, r) { hiss('bandpass', 170 * r, 330 * r, 5, 0.75 * v, 0.75, 0, 0.35); var o = tone('sawtooth', 58 * r, 74 * r, 0.06 * v, 0.7, 0, 0.35); wob(o, 23, 12, 1.2); tone('sine', 900 * r, 620 * r, 0.035 * v, 0.55, 1.15, 0.12); },
    stir: function (v, r) { hiss('bandpass', 420 * r, 240, 4, 0.8 * v, 0.2, 0, 0.03); var o = tone('sawtooth', 120 * r, 82 * r, 0.09 * v, 0.24); wob(o, 31, 20, 0.3); },
    gasp: function (v) { hiss('bandpass', 700, 3000, 1.4, 0.5 * v, 0.3, 0, 0.2); tone('triangle', 370, 392, 0.14 * v, 0.5, 0.12); tone('triangle', 523, 554, 0.14 * v, 0.5, 0.12); tone('triangle', 740, 784, 0.12 * v, 0.5, 0.12); },
    plank: function (v, r) { tone('sine', 125 * r, 52, 0.5 * v, 0.22); tone('triangle', 260 * r, 170 * r, 0.2 * v, 0.09); hiss('bandpass', 700, 300, 1.2, 0.3 * v, 0.08); },
    fling: function (v, r) { tone('sine', 240 * r, 960 * r, 0.3 * v, 0.36); tone('triangle', 480 * r, 1440 * r, 0.08 * v, 0.3); },
    meow: function (v, r) { tone('triangle', 500 * r, 760 * r, 0.17 * v, 0.12); tone('triangle', 760 * r, 420 * r, 0.17 * v, 0.3, 0.11); },
    thunk: function (v, r) { tone('sine', 190 * r, 80, 0.45 * v, 0.12); tone('triangle', 420 * r, 300 * r, 0.16 * v, 0.06); hiss('bandpass', 1100, 500, 1.4, 0.35 * v, 0.05); }, sat: function (v, r) { var o = tone('triangle', 300 * r, 520 * r, 0.2 * v, 0.24); wob(o, 19, 60, 0.3); hiss('lowpass', 900, 300, 1, 0.15 * v, 0.08); },
    dodge: function (v, r) { tone('sine', 520 * r, 1250 * r, 0.2 * v, 0.17); hiss('bandpass', 900, 2800, 1.2, 0.2 * v, 0.16, 0, 0.03); tone('triangle', 330 * r, 150 * r, 0.16 * v, 0.2, 0.16); },
    up: function (v, r) { tone('triangle', 392 * r, 588 * r, 0.2 * v, 0.12); tone('sine', 784 * r, 784 * r, 0.09 * v, 0.14, 0.09); tone('sine', 150, 90, 0.25 * v, 0.09); },
    three: function (v) { tone('square', 660, 660, 0.07 * v, 0.09); tone('sine', 660, 660, 0.18 * v, 0.12); }, one: function (v) { tone('square', 990, 990, 0.07 * v, 0.16); tone('sine', 990, 990, 0.2 * v, 0.2); },
    click: function (v) { hiss('highpass', 3200, 0, 0.7, 0.3 * v, 0.016); hiss('bandpass', 2300, 1200, 1, 0.26 * v, 0.03, 0.045); },
    snap: function (v) { hiss('highpass', 2500, 0, 0.7, 0.5 * v, 0.022); hiss('bandpass', 1800, 900, 1, 0.5 * v, 0.045, 0.07); tone('sine', 5200, 9000, 0.025 * v, 0.5, 0.05, 0.05); hiss('highpass', 5000, 2500, 0.5, 0.16 * v, 0.3); },
    order: function (v) { var o = tone('sine', 2100, 2300, 0.12 * v, 0.22); wob(o, 32, 160, 0.25); o = tone('sine', 2300, 2150, 0.12 * v, 0.3, 0.26); wob(o, 32, 160, 0.6); },
    good: function (v) { [523, 659, 784].forEach(function (f, i) { tone('triangle', f, f, 0.16 * v, 0.2, i * 0.07); }); }, star: function (v) { [784, 988, 1175, 1568].forEach(function (f, i) { tone('triangle', f, f, 0.15 * v, 0.26, i * 0.065); tone('sine', f * 2, f * 2, 0.05 * v, 0.2, i * 0.065); }); },
    bad: function (v) { var o = tone('sawtooth', 233, 185, 0.07 * v, 0.24); wob(o, 6, 6, 0.3); o = tone('sawtooth', 196, 131, 0.08 * v, 0.5, 0.25); wob(o, 6, 7, 0.9); },
    tap: function (v) { tone('sine', 420, 620, 0.14 * v, 0.06); }, join: function (v) { tone('triangle', 494, 494, 0.14 * v, 0.1); tone('triangle', 740, 740, 0.14 * v, 0.18, 0.09); },
    card: function (v) { hiss('bandpass', 1200, 3200, 0.8, 0.14 * v, 0.16, 0, 0.05); }, tick: function (v, r) { tone('square', 1200 * r, 1200 * r, 0.025 * v, 0.03); },
    win: function (v) { [[392, 0], [523, 0.14], [659, 0.28], [784, 0.42], [659, 0.62], [784, 0.74]].forEach(function (n, i) { ['triangle', 'square'].forEach(function (w, k) { tone(w, n[0], n[0], (k ? 0.035 : 0.17) * v, i === 5 ? 0.7 : 0.16, n[1], 0.01); }); tone('triangle', n[0] / 2, n[0] / 2, 0.12 * v, 0.2, n[1]); }); crowd(v, 1.6); },
    cheer: function (v) { crowd(v, 0.9); }
  };
  function crowd(v, d) { hiss('bandpass', 700, 1300, 0.8, 0.13 * v, d, 0.1, 0.25); hiss('bandpass', 1500, 2200, 1.4, 0.07 * v, d * 0.9, 0.2, 0.3); for (var i = 0; i < 9; i++) hiss('bandpass', 1200 + Math.random() * 900, 0, 2.5, 0.12 * v, 0.03, 0.15 + Math.random() * d); }
  // pitch: how much higher than usual, for a sound that climbs with you
  function play(n, v, pitch) { if (!A || mute || A.state !== 'running' || !BANK[n]) return; var t = A.currentTime, gap = n === 'fan' || n === 'whoosh' ? 0.6 : n === 'bump' || n === 'land' ? 0.07 : 0.03; if (last[n] && t - last[n] < gap) return; last[n] = t; BANK[n](v == null ? 1 : v, (0.92 + Math.random() * 0.16) * (pitch || 1)); }
  function shake(ms) { if (buzz && !mute && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} }

  // ------------------------------------------------------------------ the band: tuba on the beat, squeezebox off it, a whistled tune on top
  var ROOT = { class: 0, hide: -3, orders: 2, selfie: 5, cake: -4, stools: 4, pile: 7, pie: -2, ball: 1, scarf: -1, ducks: 4, wedding: 1, pano: 4, fans: 2, sneeze: 0, camera: 1, mirror: 4, who: 6, seesaw: 3, ice: 3, moon: -5, sea: -6, menu: 0 }, CH = [0, 0, 5, 7, 0, 9, 2, 7], TUNE = [[7, 9, 12, null, 9, 7], [4, null, 7, 4, 2, 0], [9, 12, 14, 12, 9, null], [11, null, 7, 11, 14, null], [12, null, 12, 9, 7, 4], [9, 9, null, 12, 16, null], [14, 12, 9, 6, 9, null], [11, 9, 7, null, null, null]], band = { k: '', t: 0, n: 0, g: null, fast: false, id: 0 };
  function hz(n) { return 261.6 * Math.pow(2, n / 12); }
  function bar() {
    if (!A || !band.k || A.state !== 'running') return; if (band.t < A.currentTime) band.t = A.currentTime + 0.05;
    while (band.t < A.currentTime + 0.35) {
      var beat = band.n % 4, b = Math.floor(band.n / 4) % 8, r = (ROOT[band.k] || 0) + CH[b], minor = CH[b] === 9 || CH[b] === 2, at = band.t - A.currentTime, len = 60 / (band.fast ? 184 : 138) , sad = band.k === 'hide' || band.k === 'moon' || band.k === 'cake';
      if (beat % 2 === 0) { var f = hz(r - 24 + (beat ? 7 : 0)); tone('triangle', f * 1.03, f, 0.3, 0.2, at, 0.012, band.g); tone('square', f, f, 0.03, 0.13, at, 0.012, band.g); } else [0, minor || sad ? 3 : 4, 7].forEach(function (q) { tone('square', hz(r - 12 + q), hz(r - 12 + q), 0.022, 0.07, at, 0.008, band.g); });
      if (band.k !== 'menu' || b > 3) for (var i = 0; i < 2; i++) { var m = TUNE[b][(beat * 2 + i) % 8]; if (beat < 3 && m != null && (band.n >> 5) % 2 === 0) tone('sine', hz((ROOT[band.k] || 0) + m + 12), hz((ROOT[band.k] || 0) + m + 12), 0.045, 0.15, at + i * len / 2, 0.015, band.g); }
      band.t += len; band.n++;
    }
  }
  function music(k, fast) { band.fast = !!fast; k = quiet ? '' : k || ''; if (k === band.k || !A) return; band.k = k; if (band.g) { var g = band.g; g.gain.setTargetAtTime(0, A.currentTime, 0.06); setTimeout(function () { g.disconnect(); }, 600); band.g = null; } if (!k) { clearInterval(band.id); band.id = 0; return; } band.g = A.createGain(); band.g.gain.value = 0.55; band.g.connect(out); band.t = 0; band.n = 0; if (!band.id) band.id = setInterval(bar, 90); }
  G.SQSound = { on: on, play: play, shake: shake, music: music, names: Object.keys(BANK), get muted() { return mute; }, set muted(v) { mute = !!v; try { localStorage.setItem('saysquish:mute', mute ? '1' : '0'); } catch (e) {} if (out) out.gain.value = mute ? 0 : 0.8; }, get quiet() { return quiet; }, set quiet(v) { quiet = !!v; if (quiet) music(''); }, get state() { return A ? A.state : 'off'; }, get ctx() { return A; } };
})(window);
