/*
 * Music (RP.Music): one tune of our own, made in code like every other sound (js/audio.js), in three layers over the same
 * chords, so they can fade into each other at any moment:
 *   calm   a soft chord and a mandolin with plenty of air in it: sneaking, walking about, driving
 *   tense  a muted low pulse, a clock-like tick and a high held string: guards suspicious or searching
 *   fight  drums, a driving bass, short stabs and the mandolin twice as busy: guards shooting at you, or a chase
 * 6/8 at 96 beats a minute, in A minor with a B flat now and then; sixteen chords of two bars each, 40 s round.
 * The mood comes from the guards (`mood`): it rises at once and sinks only after some quiet (HOLD), so it never flickers.
 * main.js calls update() once a frame while the game runs. Notes are booked a third of a second ahead on the sound
 * card's own clock, which stands still while the game is paused (RP.Audio.hold), so the music waits with it.
 * Settings > Music (`music`, 0 to 1) is curved like Volume, so it sounds even along its length. At 0 nothing is played or worked out.
 */
(function () {
  'use strict';
  var EIGHTH = 60 / 96 / 3, CHORD = 12, AHEAD = 0.35, HOLD = [0, 6, 8], NAMES = ['calm', 'tense', 'fight'], LOUD = 2.6;
  //       calm, tense, fight layer for each mood
  var MIX = [[1, 0, 0], [0.55, 1, 0], [0.4, 0.75, 1]];
  // [bass note, chord notes] as MIDI numbers
  var AM = [45, 57, 60, 64], F = [41, 57, 60, 65], DM = [38, 57, 62, 65], E = [40, 56, 59, 64], C = [48, 55, 60, 64], BB = [46, 58, 62, 65], G = [43, 55, 59, 62];
  var CHORDS = [AM, F, DM, E, AM, C, BB, E, F, C, G, AM, DM, BB, E, E];
  // the tune over the first eight chords: [eighth, note, length in eighths]
  var TUNE = [
    [[0, 76, 3], [3, 74, 1], [4, 72, 2], [6, 71, 1], [7, 72, 1], [8, 69, 4]], [[0, 69, 2], [2, 72, 1], [3, 77, 4], [8, 76, 1], [9, 74, 1], [10, 72, 2]],
    [[0, 74, 3], [3, 77, 1], [4, 76, 2], [6, 74, 2], [8, 72, 1], [9, 74, 3]], [[0, 71, 5], [6, 68, 2], [8, 71, 1], [9, 76, 3]],
    [[0, 72, 2], [2, 74, 1], [3, 76, 4], [8, 81, 4]], [[0, 79, 3], [3, 76, 1], [4, 74, 2], [6, 72, 5]],
    [[0, 74, 2], [2, 77, 1], [3, 82, 3], [6, 81, 2], [8, 77, 1], [9, 74, 3]], [[0, 76, 4], [4, 74, 1], [5, 71, 1], [6, 68, 5]]
  ];
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  // a band on any audio clock (the game's, or a test's OfflineAudioContext): layers[0..2] are its three volumes
  function Band(ctx, dest) {
    var layers = MIX.map(function () { var g = ctx.createGain(); g.gain.value = 0; g.connect(dest); return g; }), hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = hiss.getChannelData(0), i;
    for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    function voice(l, t, len, type, f, gain, attack, cut, slide) {
      var o = ctx.createOscillator(), g = ctx.createGain(), q = ctx.createBiquadFilter(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
      q.type = 'lowpass'; q.frequency.value = cut; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0005, t + len);
      o.connect(q); q.connect(g); g.connect(layers[l]); o.start(t); o.stop(t + len + 0.03);
    }
    function pluck(l, t, note, len, gain) { voice(l, t, 0.35 + len * 0.22, 'sawtooth', hz(note), gain, 0.004, 2100); voice(l, t, 0.25 + len * 0.16, 'triangle', hz(note) * 1.004, gain * 0.9, 0.003, 5200); }        // a pair of strings, a hair apart
    function pad(l, t, note, len, gain) {
      var o = ctx.createOscillator(), g = ctx.createGain(), q = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = hz(note); o.detune.value = (note % 5) * 3 - 6; q.type = 'lowpass'; q.frequency.value = 620;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + len * 0.35); g.gain.setValueAtTime(gain, t + len * 0.75); g.gain.linearRampToValueAtTime(0, t + len * 1.15); o.connect(q); q.connect(g); g.connect(layers[l]); o.start(t); o.stop(t + len * 1.15 + 0.03);
    }
    function hit(l, t, len, type, f, gain) {
      var s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0005, t + len);
      s.connect(q); q.connect(g); g.connect(layers[l]); s.start(t, Math.random() * 0.8); s.stop(t + len + 0.02);
    }
    // everything that starts on eighth n of the tune, at time t; `on[l]`: whether layer l can be heard at all
    function step(n, t, on) {
      var c = Math.floor(n / CHORD) % CHORDS.length, k = n % CHORD, bar = k % 6, H = CHORDS[c], round = Math.floor(n / CHORD / CHORDS.length), j;
      if (on[0]) {
        if (!k) { for (j = 1; j < 4; j++) pad(0, t, H[j], CHORD * EIGHTH, 0.035); voice(0, t, 2, 'sine', hz(H[0]), 0.1, 0.03, 400); }
        // the tune every other time round; the times between, a few loose notes of the chord
        if (c < 8 && !(round % 2)) TUNE[c].forEach(function (q) { if (q[0] === k) pluck(0, t, q[1], q[2], 0.075); });
        else if (k === 0 || k === 4 || k === 6) pluck(0, t, H[1 + (k / 2 + c) % 3] + (k === 4 ? 12 : 0), 3, 0.05);
      }
      if (on[1]) {
        voice(1, t, 0.17, 'sawtooth', hz(H[0]), bar % 3 ? 0.17 : 0.27, 0.006, 720); if (bar % 3 !== 1) hit(1, t, 0.03, 'highpass', 6500, bar ? 0.03 : 0.06);
        if (!k) { pad(1, t, H[3] + 12, CHORD * EIGHTH, 0.05); pad(1, t, H[1], CHORD * EIGHTH, 0.04); }
        if (k === 11 && c % 2) voice(1, t, 0.3, 'triangle', hz(H[0] + 13), 0.06, 0.01, 900, hz(H[0] + 12));       // leans on the next chord from half a step above
      }
      if (on[2]) {
        if (bar === 0 || (bar === 4 && c % 2) || k === 11) voice(2, t, 0.2, 'sine', 125, 0.42, 0.003, 900, 42);
        if (bar === 3) { hit(2, t, 0.16, 'bandpass', 1500, 0.2); voice(2, t, 0.09, 'triangle', 190, 0.12, 0.002, 1500, 120); } hit(2, t, bar % 3 ? 0.03 : 0.06, 'highpass', 7500, bar % 3 ? 0.03 : 0.055);
        voice(2, t, 0.16, 'square', hz(H[0] + (bar === 2 || bar === 5 ? 12 : 0)), 0.075, 0.004, 900);
        if (k === 0 || k === 3 || k === 8) for (j = 1; j < 4; j++) voice(2, t, k ? 0.16 : 0.3, 'sawtooth', hz(H[j]), 0.038, 0.008, 1700);
        for (j = 0; j < 2; j++) pluck(2, t + j * EIGHTH / 2, H[1 + (k + j) % 3] + 12, 0.3, 0.016);
      }
    }
    return { layers: layers, step: step };
  }

  var M = RP.Music = { mood: 0, name: 'calm', booked: 0, Band: Band, EIGHTH: EIGHTH }, bus = null, run = null, band = null, n = 0, next = 0, quiet = 0, over = false;
  function vol() { var v = +RP.settings.music; return v > 0 ? Math.pow(Math.min(1, v), 1.5) * LOUD : 0; }
  // what the guards are up to: 0 none of them minds you, 1 suspicious or searching, 2 fighting or after you
  M.read = function () {
    var G = RP.G, AL = RP.Alert, p = G.player, m = 0, i, g; if (!p) return 0; if (RP.Cine.on) return RP.Cine.mood;
    if (AL.level > 0) m = G.time - AL.seenT < 5 ? 2 : 1;
    for (i = 0; i < G.guards.length && m < 2; i++) { g = G.guards[i]; if (!g.alive || g.pos.distanceToSquared(p.pos) > 8100) continue; if (g.state === 'combat' && g.sees) m = 2; else if (g.state === 'combat' || g.state === 'search' || g.state === 'suspicious') m = Math.max(m, 1); }
    return m;
  };
  // a mission starts (or starts over): the last one's notes go, and the tune begins again
  M.start = function () { if (run) { run.disconnect(); run = band = null; } M.mood = 0; M.name = NAMES[0]; n = 0; quiet = 0; over = false; };
  M.setVolume = function () { if (bus) bus.gain.setTargetAtTime(vol(), RP.Audio.ctx.currentTime, 0.05); };
  M.update = function (dt) {
    var A = RP.Audio, ctx = A.ctx, want, i, t; if (!A.ok) return;
    if (!vol()) { if (run) { run.disconnect(); run = band = null; } return; }
    if (!bus) { bus = ctx.createGain(); bus.gain.value = vol(); bus.connect(A.master); }
    t = ctx.currentTime; if (!band) { run = ctx.createGain(); run.connect(bus); band = Band(ctx, run); next = t + 0.12; fade(0.6); }
    want = M.read(); if (want >= M.mood) { quiet = 0; if (want > M.mood) turn(want, 0.12); } else if ((quiet += dt) > HOLD[M.mood]) { quiet = 0; turn(M.mood - 1, 1.2); }
    if (RP.G.over && !over) { over = true; run.gain.setTargetAtTime(0, t, 0.5); }
    if (next < t) { i = Math.ceil((t - next) / EIGHTH); n += i; next += i * EIGHTH; }                // a long stall: carry on where the tune would be by now
    while (next < t + AHEAD) { band.step(n, next, MIX[M.mood].map(function (v, l) { return v > 0 || band.layers[l].gain.value > 0.02; })); M.booked++; n++; next += EIGHTH; }
  };
  function turn(m, slow) { M.mood = m; M.name = NAMES[m]; fade(slow); }
  function fade(slow) { band.layers.forEach(function (g, l) { g.gain.setTargetAtTime(MIX[M.mood][l], RP.Audio.ctx.currentTime, slow); }); }
})();
