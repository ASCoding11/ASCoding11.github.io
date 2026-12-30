/*
 * Idle Woodshop Tycoon sound, all made in code with Web Audio (no files). Starts on the first click or key (browsers need one).
 * Two volumes, sound effects and music, and one mute over both. The music is a bouncy loop: a soft pad and a plucked tune on a major pentatonic
 * scale, a new phrase picked each time so it never repeats exactly. Birds and wind play under it. tycoon.js (T.sound) stops it while the
 * page is away and brings it back; nothing is lined up meanwhile (live), so it never comes back as a burst of old sounds.
 * The little pops: pop(n) when something lands on your stack (higher as it grows), drop() when it goes into a machine,
 * jingle(n) for each coin of a payout (climbing), whoosh() for things flying, tick(k) while cash runs into a pad, till()
 * for a sale, tada() when a pad builds something, fanfare() for a new area or wood, legacy() for a new camp.
 */
(function () {
  'use strict';
  var HW = window.HW = window.HW || {};
  var ctx = null, sfx = null, mus = null, amb = null, noiseBuf = null, sfxV = 0.8, musV = 0.45, sawNode = null, born = 0, mix = null, muted = false, lv = 1, pb = 1;   // lv, pb: how loud and how high the sound being played now is (mix.again)
  function now() { return ctx.currentTime; }
  function init() {
    if (ctx) return;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC(); } catch (e) { return; }
    mix = window.Tycoon.mix(ctx, { sfx: 1.35, music: 2.3, amb: 0.5 }); sfx = mix.sfx; mus = mix.music; amb = mix.amb; mix.set(sfxV, musV); if (muted) mix.mute(true);   // the desk all three games share (tycoon.js)
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    startMusic(); startAmbience(); born = Date.now();
  }
  // it plays now, or is just waking up from the very first tap
  function live() { return !!ctx && (ctx.state === 'running' || Date.now() - born < 1500); }
  function env(g, t, a, peak, dec) { peak *= lv; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  function noise(dest, t, dur, type, freq, q, peak, a) {
    var s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    var f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq || 1000; f.Q.value = q || 1;
    var g = ctx.createGain(); env(g, t, a || 0.003, peak, dur);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random()); s.stop(t + dur + 0.1);
    return f;
  }
  function tone(dest, t, freq, dur, type, peak, a, glide) {
    var o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(freq * pb, t); if (glide) o.frequency.exponentialRampToValueAtTime(glide * pb, t + dur);
    var g = ctx.createGain(); env(g, t, a || 0.005, peak, dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.1);
  }
  var A = HW.Audio = {
    init: init,
    ready: function () { return !!ctx; },
    ctx: function () { return ctx; },
    setSfx: function (v) { sfxV = v; if (mix) mix.set(sfxV, musV); },
    setMusic: function (v) { musV = v; if (mix) mix.set(sfxV, musV); },
    setMute: function (m) { muted = !!m; if (mix) mix.mute(muted); },
    // an axe in wood: a dull knock and a woody crack; a distance (0 = here) makes far chops quieter
    chop: function (far) {
      if (!live()) return; var t = now(), v = 1 / (1 + (far || 0) * 0.15);
      tone(sfx, t, 140 + Math.random() * 30, 0.12, 'triangle', 0.5 * v, 0.002, 70);
      noise(sfx, t, 0.09, 'bandpass', 1800 + Math.random() * 600, 2.5, 0.35 * v);
    },
    // a chainsaw: a buzz that runs while held (on/off)
    saw: function (on) {
      if (!ctx) return;
      if (on && !sawNode && live()) {
        var o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.value = 92; o2.type = 'square'; o2.frequency.value = 184.5; f.type = 'lowpass'; f.frequency.value = 1400; g.gain.value = 0;
        lfo.frequency.value = 22; lg.gain.value = 9; lfo.connect(lg); lg.connect(o.frequency);
        o.connect(f); o2.connect(f); f.connect(g); g.connect(sfx); o.start(); o2.start(); lfo.start();
        g.gain.setTargetAtTime(0.12, now(), 0.05);
        sawNode = { o: o, o2: o2, g: g, lfo: lfo };
      } else if (!on && sawNode) {
        var n = sawNode; sawNode = null; n.g.gain.setTargetAtTime(0, now(), 0.06);
        setTimeout(function () { try { n.o.stop(); n.o2.stop(); n.lfo.stop(); } catch (e) {} }, 400);
      }
    },
    sawBite: function () { if (sawNode) { sawNode.o.frequency.setTargetAtTime(70, now(), 0.02); sawNode.o.frequency.setTargetAtTime(92, now() + 0.12, 0.05); } },
    knock: function () { if (!live()) return; var t = now(); tone(sfx, t, 420 + Math.random() * 40, 0.06, 'triangle', 0.3, 0.002, 210); noise(sfx, t, 0.04, 'bandpass', 2600, 3, 0.2); },   // a hammer on a nail
    creak: function () {
      if (!live()) return; var t = now();
      var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(80, t); o.frequency.linearRampToValueAtTime(55, t + 0.9);
      f.type = 'bandpass'; f.frequency.value = 600; f.Q.value = 6; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
      o.connect(f); f.connect(g); g.connect(sfx); o.start(t); o.stop(t + 1.1);
      noise(sfx, t + 0.15, 0.25, 'highpass', 2500, 1, 0.12);
    },
    // a tree hitting the ground: low thump, rumble and a leafy rustle; bigger trees are deeper
    thud: function (size, far) {
      if (!live()) return; var t = now(), v = 1 / (1 + (far || 0) * 0.08), s = Math.min(2, (size || 6) / 6);
      tone(sfx, t, 70 / Math.sqrt(s), 0.5 * s, 'sine', 0.8 * v, 0.004, 35 / s);
      noise(sfx, t, 0.6 * s, 'lowpass', 300, 0.7, 0.5 * v, 0.01);
      noise(sfx, t + 0.02, 0.8, 'bandpass', 3500, 0.8, 0.12 * v, 0.05);
    },
    coin: function (big) { if (!live()) return; var t = now(); tone(sfx, t, 1318, 0.18, 'triangle', 0.18); tone(sfx, t + 0.07, 1760, big ? 0.4 : 0.22, 'triangle', 0.16); },
    buy: function () { if (!live()) return; var t = now(); tone(sfx, t, 523, 0.08, 'square', 0.06); tone(sfx, t + 0.05, 784, 0.12, 'triangle', 0.12); },
    pick: function () { if (!live()) return; var t = now(); tone(sfx, t, 220, 0.08, 'triangle', 0.25, 0.003, 160); noise(sfx, t, 0.06, 'bandpass', 900, 2, 0.15); },
    deny: function () { if (!live()) return; tone(sfx, now(), 180, 0.15, 'square', 0.05, 0.005, 140); },
    milestone: function () { if (!live()) return; var t = now(); [523, 659, 784, 1046].forEach(function (f, i) { tone(sfx, t + i * 0.09, f, 0.35, 'triangle', 0.16); }); },
    build: function () { if (!live()) return; var t = now(); for (var i = 0; i < 4; i++) { tone(sfx, t + i * 0.12, 160 + i * 10, 0.08, 'triangle', 0.3, 0.002, 90); noise(sfx, t + i * 0.12, 0.06, 'bandpass', 1500, 2, 0.15); } },
    ui: function () { if (!live()) return; tone(sfx, now(), 660, 0.05, 'sine', 0.06); },
    rare: function () { if (!live()) return; var t = now(); [784, 988, 1175, 1568, 1976].forEach(function (f, i) { tone(sfx, t + i * 0.07, f, 0.5, 'sine', 0.12); }); },
    pop: function (n) { if (!live()) return; var t = now(), f = 420 * Math.pow(2, Math.min(24, n || 0) / 24); tone(sfx, t, f, 0.07, 'triangle', 0.16, 0.002, f * 1.5); },
    // a present from the river boat, touched (gifts.js): each has its own little sound
    toy: function (id) {
      if (!live()) return; var t = now();
      function run(notes, gap, dur, type, v) { notes.forEach(function (f, i) { tone(sfx, t + i * gap, f, dur, type, v); }); }
      switch (id) {
        case 'bell': [0, 0.22, 0.44].forEach(function (d) { tone(sfx, t + d, 988, 0.7, 'triangle', 0.16); tone(sfx, t + d, 2217, 0.4, 'sine', 0.06); }); break;
        case 'drum': [0, 0.16, 0.32, 0.4].forEach(function (d) { tone(sfx, t + d, 150, 0.22, 'sine', 0.5, 0.002, 60); noise(sfx, t + d, 0.05, 'lowpass', 700, 1, 0.2); }); break;
        case 'chimes': run([523, 587, 659, 784, 880, 1046, 1175], 0.09, 0.9, 'sine', 0.13); break;
        case 'hens': [0, 0.13, 0.3].forEach(function (d) { tone(sfx, t + d, 620, 0.07, 'square', 0.045, 0.005, 880); }); break;
        case 'sheep': tone(sfx, t, 330, 0.5, 'sawtooth', 0.05, 0.03, 285); tone(sfx, t + 0.6, 262, 0.45, 'sawtooth', 0.04, 0.03, 230); break;
        case 'engine': run([659, 494, 659, 494], 0.18, 0.17, 'square', 0.05); break;
        case 'light': tone(sfx, t, 147, 0.9, 'sawtooth', 0.07, 0.06); tone(sfx, t, 220, 0.9, 'sine', 0.1, 0.06); break;
        case 'owl': tone(sfx, t, 440, 0.18, 'sine', 0.22, 0.03, 400); tone(sfx, t + 0.28, 415, 0.4, 'sine', 0.22, 0.04, 360); break;
        case 'fount': [0, 0.08, 0.17].forEach(function (d) { noise(sfx, t + d, 0.2, 'bandpass', 2400, 1, 0.1, 0.02); }); break;
        case 'row': case 'sail': A.creak(); break;
        case 'balloon': A.whoosh(); break;
        case 'band': run([523, 659, 784, 659, 784, 1046], 0.11, 0.25, 'triangle', 0.15); break;
        default: run([659, 988], 0.07, 0.14, 'triangle', 0.16);
      }
    },
    horn: function () { if (!live()) return; var t = now(); [0, 0.34].forEach(function (d, i) { tone(sfx, t + d, 196, i ? 0.6 : 0.22, 'sawtooth', 0.06, 0.03); tone(sfx, t + d, 294, i ? 0.6 : 0.22, 'triangle', 0.12, 0.03); }); },
    drop: function () { if (!live()) return; var t = now(); tone(sfx, t, 300, 0.06, 'triangle', 0.14, 0.002, 180); noise(sfx, t, 0.04, 'bandpass', 1200, 2, 0.08); },
    jingle: function (n) { if (!live()) return; var t = now(), f = 1046 * Math.pow(2, Math.min(18, n || 0) / 12); tone(sfx, t, f, 0.12, 'triangle', 0.1); tone(sfx, t + 0.04, f * 1.5, 0.16, 'sine', 0.07); },
    whoosh: function () { if (!live()) return; var t = now(), f = noise(sfx, t, 0.22, 'bandpass', 600, 1.5, 0.12, 0.05); f.frequency.exponentialRampToValueAtTime(2400, t + 0.2); },
    tada: function () { if (!live()) return; var t = now(); [523, 659, 784, 1046, 1318].forEach(function (f, i) { tone(sfx, t + i * 0.07, f, 0.4, 'triangle', 0.15); tone(sfx, t + i * 0.07, f * 2, 0.25, 'sine', 0.04); }); noise(sfx, t + 0.3, 0.5, 'highpass', 5000, 0.5, 0.06, 0.01); },
    // a helper woken up: a bright two-note "hup!" and a little sparkle
    wake: function () { if (!live()) return; var t = now(); tone(sfx, t, 587, 0.08, 'square', 0.07); tone(sfx, t + 0.07, 880, 0.18, 'triangle', 0.16); tone(sfx, t + 0.14, 1318, 0.2, 'sine', 0.08); },
    // a helper dozing off: a slow falling snore
    snore: function () { if (!live()) return; var t = now(); tone(sfx, t, 140, 0.5, 'sawtooth', 0.025, 0.15, 95); noise(sfx, t, 0.45, 'lowpass', 500, 1, 0.04, 0.15); },
    full: function () { if (!live()) return; var t = now(); tone(sfx, t, 392, 0.09, 'square', 0.05); tone(sfx, t + 0.1, 330, 0.12, 'square', 0.05); },
    // cash running into a pad: a soft tick that climbs as the pad fills (k: 0..1)
    tick: function (k) { if (!live()) return; var t = now(), f = 520 * Math.pow(2, Math.max(0, Math.min(1, k || 0))); tone(sfx, t, f, 0.05, 'triangle', 0.07, 0.002, f * 1.2); },
    // a sale rung up at the counter: a bright little "ka-ching"; a distance makes it quieter
    till: function (far) { if (!live()) return; var t = now(), v = 1 / (1 + (far || 0) * 0.2); noise(sfx, t, 0.03, 'highpass', 4000, 1, 0.1 * v); tone(sfx, t + 0.03, 1568, 0.1, 'triangle', 0.1 * v); tone(sfx, t + 0.1, 2093, 0.3, 'triangle', 0.11 * v); tone(sfx, t + 0.1, 3136, 0.25, 'sine', 0.04 * v); },
    // something big opened (a new area, a new wood): a rising run that lands on a wide chord
    fanfare: function () {
      if (!live()) return; var t = now();
      [392, 523, 659, 784].forEach(function (f, i) { tone(sfx, t + i * 0.09, f, 0.22, 'triangle', 0.15); });
      [523, 659, 784, 1046, 1318].forEach(function (f) { tone(sfx, t + 0.4, f, 0.9, 'triangle', 0.1); tone(sfx, t + 0.4, f * 2, 0.6, 'sine', 0.025); });
      noise(sfx, t + 0.4, 0.8, 'highpass', 5000, 0.5, 0.07, 0.01); tone(sfx, t + 0.4, 131, 0.7, 'sine', 0.3, 0.01, 98);
    },
    // a new camp (Legacy): a long shimmer climbing two octaves, then a warm chord
    legacy: function () {
      if (!live()) return; var t = now();
      for (var i = 0; i < 12; i++) tone(sfx, t + i * 0.06, 392 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][i] / 12), 0.5, 'sine', 0.09);
      [392, 494, 587, 784, 988].forEach(function (f) { tone(sfx, t + 0.85, f, 1.6, 'triangle', 0.09); });
      var f = noise(sfx, t, 0.9, 'bandpass', 800, 1.2, 0.1, 0.3); f.frequency.exponentialRampToValueAtTime(6000, t + 0.85);
      tone(sfx, t + 0.85, 98, 1.2, 'sine', 0.3, 0.02, 65);
    }
  };

  // the crew's work, and what it brings in, comes nonstop later on: these get quieter the faster they come (your own chops, close by, hardly).
  // BIG: the music makes room for them
  var OFTEN = { chop: [0.05, 0.3], thud: [0.12, 0.3], till: [0.08, 0.3], coin: [0.05, 0.2], knock: [0.05, 0.15], drop: [0.03, 0.08], jingle: [0.025, 0.04] };
  Object.keys(OFTEN).forEach(function (k) {
    var play = A[k], o = OFTEN[k];
    A[k] = function (x, far) { if (!live()) return; var own = k === 'chop' && !x, v = mix.again(own ? 'mine' : k, o[0], own ? 0.05 : o[1]); if (!v) return; lv = v; pb = mix.bend; try { play(x, far); } finally { lv = pb = 1; } };
  });
  ['milestone', 'rare', 'tada', 'fanfare', 'legacy'].forEach(function (k) { var play = A[k]; A[k] = function () { if (live()) mix.duck(); play.apply(A, arguments); }; });

  // ---- music: a soft pad that drifts between four chords, and a plucked tune over it
  var SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19];          // major pentatonic, two octaves
  var CHORDS = [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]];
  function midi(n) { return 220 * Math.pow(2, (n - 57 + 60 - 60) / 12); }
  function startMusic() {
    var bar = 0, next = now() + 0.5, beat = 0.42;
    function pad(t, chord, dur) {
      chord.forEach(function (n) {
        var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
        o.type = 'triangle'; o.frequency.value = midi(48 + n); o.detune.value = (Math.random() - 0.5) * 8;
        f.type = 'lowpass'; f.frequency.value = 1100;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 1.2); g.gain.setValueAtTime(0.05, t + dur - 1.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(f); f.connect(g); g.connect(mus); o.start(t); o.stop(t + dur + 0.1);
      });
    }
    function pluck(t, n, v) {
      var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = midi(60 + n);
      var o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = midi(72 + n);
      var g2 = ctx.createGain(); g2.gain.value = 0.25;
      env(g, t, 0.006, v, 1.2); o.connect(g); o2.connect(g2); g2.connect(g); g.connect(mus); o.start(t); o2.start(t); o.stop(t + 1.4); o2.stop(t + 1.4);
    }
    (function sched() {
      if (!ctx) return;
      while (next < now() + 2) {
        var ch = CHORDS[bar % 4]; pad(next, ch, beat * 8 + 0.6);
        // a phrase: a few notes on the beat, some rests
        var pos = Math.floor(Math.random() * 4);
        for (var b = 0; b < 8; b++) {
          if (Math.random() < (b % 2 ? 0.4 : 0.75)) { pos = Math.max(0, Math.min(SCALE.length - 1, pos + Math.floor(Math.random() * 5) - 2)); pluck(next + b * beat + (Math.random() < 0.2 ? beat / 2 : 0), SCALE[pos] + (ch[0] > 4 ? -5 : 0), 0.06 + Math.random() * 0.03); }
        }
        next += beat * 8; bar++;
      }
      setTimeout(sched, 600);
    })();
  }
  // ---- ambience: a soft wind and now and then a bird
  function startAmbience() {
    var s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380; var g = ctx.createGain(); g.gain.value = 0.12;
    var lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.08; lg.gain.value = 0.07; lfo.connect(lg); lg.connect(g.gain); lfo.start();
    s.connect(f); f.connect(g); g.connect(amb); s.start();
    (function bird() {
      if (!ctx) return;
      var t = now() + 0.1, n = 2 + Math.floor(Math.random() * 4), base = 2600 + Math.random() * 1400;
      if (live()) for (var i = 0; i < n; i++) tone(amb, t + i * 0.13, base * (1 + Math.random() * 0.1), 0.09, 'sine', 0.06, 0.01, base * 1.35);
      setTimeout(bird, 3000 + Math.random() * 7000);
    })();
  }
})();
