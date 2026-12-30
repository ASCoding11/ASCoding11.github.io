/* Idle Garage Tycoon sound, all made in code with Web Audio (no sound files). Nothing plays until the first key, click or
   touch (browsers require that). GH.Audio.start() on first input; tycoon.js (T.sound) stops it all while the page is away and brings it back; engine(on, rpm, load) every frame while driving;
   sfx(name) for one-off sounds; the music is three short loops (bass, chords, tune, drums) written out as note lists: two take turns in
   the garage, the third plays while you drive (A.drive). */
(function () {
  'use strict';
  var GH = window.GH, A = GH.Audio = { ok: false, sfxVol: 0.8, musicVol: 0.45 };
  var ctx, mix, sfxBus, musicBus, eng = null, noiseBuf = null, lv = 1, pb = 1;   // lv, pb: how loud and how high the sound being played now is (mix.again)
  A.ctx = function () { return ctx; };
  A.start = function () {
    if (ctx) return;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC(); } catch (e) { return; }
    mix = window.Tycoon.mix(ctx, { sfx: 1.6, music: 2 }); sfxBus = mix.sfx; musicBus = mix.music;   // the desk all three games share (tycoon.js)
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    A.ok = true; A.setVol(A.sfxVol, A.musicVol); startMusic();
  };
  A.setVol = function (s, m) {
    A.sfxVol = s; A.musicVol = m; if (ctx) mix.set(s, m);
  };
  function env(g, t, a, peak, dec) { peak *= lv; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  function tone(freq, type, t, a, peak, dec, bus, slide) {
    var o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq * pb, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide * pb, t + a + dec);
    env(g, t, a, peak, dec); o.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + a + dec + 0.05);
  }
  function noise(t, dur, peak, f, q, bus, type) {
    var s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; b.type = type || 'bandpass'; b.frequency.value = f; b.Q.value = q || 1;
    env(g, t, 0.005, peak, dur); s.connect(b); b.connect(g); g.connect(bus || sfxBus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  // what the staff earn comes in nonstop later on: these get quieter the faster they come. BIG: the music makes room for them
  var OFTEN = { cash: [0.08, 0.3], till: [0.1, 0.3], done: [0.06, 0.2], pop: [0.04, 0.1], tink: [0.03, 0.05], cp: [0.05, 0.05] };
  var BIG = { build: 1, win: 1, level: 1, fanfare: 1, gift: 1, lucky: 1 };
  A.sfx = function (name, x) {
    if (!ctx || ctx.state !== 'running') return;
    var often = OFTEN[name], v = mix.again(name, often ? often[0] : 0.015, often ? often[1] : 0); if (!v) return;
    if (often) { lv = v; pb = mix.bend; } if (BIG[name]) mix.duck();
    try { sound(name, x, ctx.currentTime); } finally { lv = pb = 1; }
  };
  function sound(name, x, t) {
    switch (name) {
      case 'cash': tone(1318, 'triangle', t, 0.005, 0.25, 0.18); tone(1760, 'triangle', t + 0.07, 0.005, 0.25, 0.3); break;
      case 'till': for (var i = 0; i < 4; i++) tone(1046 + i * 262, 'triangle', t + i * 0.05, 0.005, 0.2, 0.2); noise(t, 0.12, 0.2, 5000, 2); break;
      case 'build': tone(110, 'sine', t, 0.01, 0.6, 0.4, null, 55); noise(t, 0.35, 0.35, 400, 0.7, null, 'lowpass'); [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 'triangle', t + 0.15 + i * 0.08, 0.01, 0.22, 0.35); }); break;
      case 'deny': tone(220, 'square', t, 0.005, 0.12, 0.12); tone(180, 'square', t + 0.1, 0.005, 0.12, 0.16); break;
      case 'wrench': noise(t, 0.06, 0.25, 2400 + Math.random() * 800, 6); tone(880 + Math.random() * 200, 'square', t, 0.002, 0.05, 0.05); break;
      case 'spray': noise(t, 0.25, 0.12, 6000, 0.6, null, 'highpass'); break;
      case 'done': [659, 784, 988].forEach(function (f, i) { tone(f, 'triangle', t + i * 0.07, 0.005, 0.2, 0.25); }); break;
      case 'beep': tone(x === 0 ? 1320 : 660, 'square', t, 0.005, 0.18, x === 0 ? 0.5 : 0.18); break;
      case 'cp': tone(1046, 'triangle', t, 0.005, 0.2, 0.12); tone(1568, 'triangle', t + 0.06, 0.005, 0.2, 0.2); break;
      case 'win': [523, 659, 784, 1046, 1318].forEach(function (f, i) { tone(f, 'triangle', t + i * 0.09, 0.01, 0.22, 0.4); }); break;
      case 'thud': noise(t, 0.25, Math.min(0.8, 0.2 + (x || 0) * 0.05), 180, 0.8, null, 'lowpass'); tone(70, 'sine', t, 0.005, 0.4, 0.2); break;
      case 'door': noise(t, 0.08, 0.3, 900, 2); tone(140, 'sine', t, 0.005, 0.3, 0.1); break;
      case 'click': tone(1200, 'triangle', t, 0.002, 0.12, 0.05); break;
      case 'level': [392, 523, 659, 784, 1046].forEach(function (f, i) { tone(f, 'sawtooth', t + i * 0.06, 0.01, 0.1, 0.4); }); break;
      case 'step': noise(t, 0.05, 0.05, 900, 1.5); break;
      case 'jump': tone(300, 'sine', t, 0.01, 0.12, 0.15, null, 600); break;
      // the rush: a coin that rises in pitch with the combo (x = 0, 1, 2 ...), a fanfare for new buildings
      case 'coin': var cf = 988 * Math.pow(2, Math.min(14, x || 0) / 12); tone(cf, 'square', t, 0.003, 0.09, 0.06); tone(cf * 1.335, 'square', t + 0.06, 0.003, 0.1, 0.22); break;
      case 'tink': tone(1568 * (1 + Math.random() * 0.25), 'triangle', t, 0.002, 0.07, 0.08); break;
      case 'fanfare': [[523, 0], [659, 0.1], [784, 0.2], [1046, 0.32], [784, 0.46], [1046, 0.56]].forEach(function (n) { tone(n[0], 'square', t + n[1], 0.01, 0.08, n[1] > 0.5 ? 0.7 : 0.16); tone(n[0] / 2, 'triangle', t + n[1], 0.01, 0.18, n[1] > 0.5 ? 0.7 : 0.16); }); noise(t + 0.56, 0.5, 0.18, 7000, 0.5, null, 'highpass'); break;
      case 'pop': tone(420, 'sine', t, 0.005, 0.3, 0.12, null, 900); break;
      case 'gift': [784, 988, 1175, 1568, 1976].forEach(function (f, i) { tone(f, 'triangle', t + i * 0.045, 0.004, 0.18, 0.2); }); noise(t, 0.2, 0.15, 6000, 1); break;
      case 'lucky': [1046, 1318, 1568, 2093, 1568, 2093, 2637].forEach(function (f, i) { tone(f, 'triangle', t + i * 0.06, 0.004, 0.18, 0.25); }); break;
      case 'tick': tone(1318, 'triangle', t, 0.003, 0.2, 0.1); tone(1976, 'triangle', t + 0.08, 0.003, 0.22, 0.3); break;
      case 'whoosh': noise(t, 0.4, 0.2, 900, 0.6, null, 'bandpass'); break;
      // the old barn: a wire brush, a polishing pad, a mallet on a dent (x: how many in time, or less than 0), a part clicking home, a starter cord (x: which pull), a ratchet
      // that climbs as it tightens (x 0..1), a needle through leather (x 0..1 along the seam), and a hen that wants to be left alone
      case 'scrape': noise(t, 0.13, 0.10 + 0.12 * (x || 0), 2600 + Math.random() * 1400, 1.6); noise(t, 0.09, 0.05, 5200, 3); break;
      case 'buff': noise(t, 0.16, 0.09, 1100 + Math.random() * 300, 1.2); tone(1760 + (x || 0) * 500, 'sine', t, 0.02, 0.025, 0.12); break;
      case 'bong': var bf = 196 * Math.pow(2, (x || 0) * 2 / 12); tone(bf, 'triangle', t, 0.002, 0.34, 0.32); tone(bf * 2.76, 'sine', t, 0.002, 0.12, 0.2); noise(t, 0.04, 0.3, 700, 1); break;
      case 'pull': noise(t, 0.22, 0.25, 1400, 1.4); [0, 0.09, 0.2].slice(0, x || 1).forEach(function (d) { tone(70 + Math.random() * 20, 'sawtooth', t + 0.1 + d, 0.01, 0.3, 0.12, null, 45); }); break;
      case 'clunk': tone(150, 'square', t, 0.002, 0.16, 0.07, null, 90); noise(t, 0.05, 0.4, 1500, 2); tone(620, 'triangle', t + 0.03, 0.002, 0.14, 0.1); break;
      case 'ratchet': noise(t, 0.025, 0.3, 3200, 5); tone(420 + (x || 0) * 520, 'square', t, 0.001, 0.06, 0.03); break;
      case 'stitch': tone(740 + (x || 0) * 500, 'triangle', t, 0.002, 0.12, 0.05); noise(t, 0.03, 0.09, 4200, 3); break;
      case 'hen': [0, 0.1, 0.19, 0.34].forEach(function (d, i) { tone(i === 3 ? 620 : 480, 'sawtooth', t + d, 0.008, 0.09, i === 3 ? 0.2 : 0.06, null, i === 3 ? 900 : 380); }); break;
    }
  }
  // the engine: two detuned saws through a low-pass, pitch and brightness follow the revs
  A.engine = function (on, rpm, load, kind) {
    if (!ctx) return;
    var t = ctx.currentTime;
    if (on && !eng) {
      eng = { g: ctx.createGain(), f: ctx.createBiquadFilter(), o1: ctx.createOscillator(), o2: ctx.createOscillator(), sub: ctx.createOscillator() };
      eng.o1.type = 'sawtooth'; eng.o2.type = 'sawtooth'; eng.sub.type = 'triangle'; eng.f.type = 'lowpass'; eng.f.Q.value = 2.5;
      eng.g.gain.value = 0.0001; [eng.o1, eng.o2, eng.sub].forEach(function (o) { o.connect(eng.f); o.start(); }); eng.f.connect(eng.g); eng.g.connect(sfxBus);
      eng.base = kind || 1;
    }
    if (!eng) return;
    if (!on) { eng.g.gain.setTargetAtTime(0.0001, t, 0.08); var e = eng; eng = null; setTimeout(function () { try { e.o1.stop(); e.o2.stop(); e.sub.stop(); } catch (x) {} }, 500); return; }
    var f = (38 + rpm * 150) * (kind || 1);
    eng.o1.frequency.setTargetAtTime(f, t, 0.03); eng.o2.frequency.setTargetAtTime(f * 1.007, t, 0.03); eng.sub.frequency.setTargetAtTime(f / 2, t, 0.03);
    eng.f.frequency.setTargetAtTime(300 + rpm * 1500 + load * 900, t, 0.05);
    eng.g.gain.setTargetAtTime(0.05 + 0.07 * load + 0.04 * rpm, t, 0.05);
  };
  A.skid = function (amt) {
    if (!ctx) return;
    if (!A._sk && amt > 0.1) { var s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = 'bandpass'; b.frequency.value = 1600; b.Q.value = 3; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(sfxBus); s.start(); A._sk = { s: s, g: g }; }
    if (A._sk) A._sk.g.gain.setTargetAtTime(Math.min(0.2, amt * 0.05), ctx.currentTime, 0.05);
  };

  /* ---------- music, scheduled a little ahead. A loop: bpm; ch: a chord a bar; bass: a note a beat; lead: a note every half beat (0: rest);
     at: the half beats its chords fall on; kick, snare: theirs; turns: how many times round before the other one. MIDI note numbers. */
  var LOOPS = [
    { name: 'open for business', bpm: 116, turns: 4, at: [0, 3, 6], kick: [0, 4], snare: [4],   // A maj7, F#m7, D maj7, E
      ch: [[57, 61, 64, 68], [54, 57, 61, 64], [50, 54, 57, 61], [52, 56, 59, 64]],
      bass: [45, 45, 57, 45, 42, 42, 54, 42, 38, 38, 50, 38, 40, 40, 52, 47],
      lead: [76, 0, 73, 76, 78, 0, 76, 73, 71, 0, 69, 71, 73, 0, 0, 0, 76, 0, 73, 76, 80, 0, 78, 76, 74, 0, 73, 71, 69, 0, 71, 0] },
    { name: 'coffee break', bpm: 98, turns: 2, at: [0, 5], kick: [0, 3], snare: [4],   // D maj7, B m7, G maj7, A, F#m7, B m7, G maj7, A7: slower, with room in it
      ch: [[50, 54, 57, 61], [47, 50, 54, 57], [55, 59, 62, 66], [57, 61, 64], [54, 57, 61, 64], [47, 50, 54, 57], [55, 59, 62, 66], [57, 61, 64, 67]],
      bass: [38, 0, 45, 38, 35, 0, 42, 35, 43, 0, 38, 43, 45, 0, 40, 45, 42, 0, 49, 42, 35, 0, 42, 35, 43, 0, 38, 43, 45, 43, 40, 37],
      lead: [0, 0, 69, 0, 74, 0, 73, 69, 66, 0, 0, 0, 0, 0, 0, 0, 0, 0, 71, 0, 74, 0, 78, 74, 76, 0, 0, 73, 0, 0, 0, 0,
        0, 0, 69, 0, 73, 0, 76, 73, 74, 0, 71, 0, 66, 0, 0, 0, 0, 0, 67, 71, 74, 0, 71, 0, 73, 0, 0, 76, 0, 0, 0, 0] },
    { name: 'open road', bpm: 132, turns: 1, at: [0, 2, 3, 5, 6], kick: [0, 2, 4, 6], snare: [2, 6],   // E m, C, G, D, then E m, C, D, D: quicker, a beat under every step
      ch: [[52, 55, 59], [48, 52, 55], [55, 59, 62], [50, 54, 57], [52, 55, 59], [48, 52, 55], [50, 54, 57], [50, 54, 57]],
      bass: [40, 40, 52, 40, 36, 36, 48, 36, 43, 43, 55, 43, 38, 38, 50, 38, 40, 40, 52, 40, 36, 36, 48, 36, 38, 38, 50, 38, 38, 50, 42, 38],
      lead: [76, 0, 79, 76, 0, 74, 71, 0, 72, 0, 76, 72, 0, 71, 67, 0, 74, 0, 79, 74, 0, 71, 74, 0, 78, 0, 74, 69, 0, 0, 0, 0,
        83, 0, 79, 76, 0, 79, 83, 0, 84, 0, 79, 76, 0, 72, 76, 0, 78, 0, 81, 78, 0, 74, 78, 0, 81, 0, 0, 78, 74, 0, 0, 0] }
  ];
  var DRIVING = 2, nextT = 0, timer = null, on = 0, step = 0, turn = 0, home = 0, road = false;
  A.LOOPS = LOOPS;
  A.drive = function (d) { road = !!d; };
  // which loop the next half beat belongs to. They change over on a bar line, never in the middle of one
  A.nextStep = function () {
    if (step % 8 === 0) {
      if (step >= LOOPS[on].lead.length) { step = 0; if (++turn >= LOOPS[on].turns && on !== DRIVING) { turn = 0; home = 1 - home; } }
      var want = road ? DRIVING : home; if (want !== on) { on = want; step = turn = 0; }
    }
    return { m: LOOPS[on], loop: on, s: step++ };
  };
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function startMusic() { nextT = ctx.currentTime + 0.2; timer = setInterval(schedule, 60); }
  function schedule() {
    if (!ctx || A.musicVol <= 0.001 || document.hidden) { nextT = ctx.currentTime + 0.1; return; }
    while (nextT < ctx.currentTime + 0.25) {
      var q = A.nextStep(), m = q.m, s8 = q.s, h = s8 % 8, bar = Math.floor(s8 / 8), beat = 60 / m.bpm, t = nextT, b = m.bass[s8 / 2];
      if (s8 % 2 === 0 && b) tone(hz(b), 'triangle', t, 0.01, 0.35, beat * 0.9, musicBus);
      if (m.at.indexOf(h) >= 0) m.ch[bar].forEach(function (n) { tone(hz(n), 'sawtooth', t, 0.02, 0.035, beat * 0.8, musicBus); });
      if (m.lead[s8]) tone(hz(m.lead[s8]), 'square', t, 0.01, 0.05, beat * 0.4, musicBus);
      noise(t, 0.04, s8 % 2 ? 0.06 : 0.1, 8000, 0.8, musicBus, 'highpass');
      if (m.kick.indexOf(h) >= 0) tone(60, 'sine', t, 0.005, 0.5, 0.18, musicBus, 40);
      if (m.snare.indexOf(h) >= 0) noise(t, 0.12, 0.18, 1800, 0.8, musicBus);
      nextT += beat / 2;
    }
  }
})();
