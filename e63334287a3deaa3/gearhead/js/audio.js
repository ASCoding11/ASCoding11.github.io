/* Idle Garage Tycoon sound, all made in code with Web Audio (no sound files). Nothing plays until the first key, click or
   touch (browsers require that). GH.Audio.start() on first input; engine(on, rpm, load) every frame while driving;
   sfx(name) for one-off sounds; music runs a short upbeat loop (bass, chords, hats) generated from note lists. */
(function () {
  'use strict';
  var GH = window.GH, A = GH.Audio = { ok: false, sfxVol: 0.8, musicVol: 0.45 };
  var ctx, master, sfxBus, musicBus, eng = null, noiseBuf = null;
  A.start = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(master);
    sfxBus = ctx.createGain(); sfxBus.connect(comp); musicBus = ctx.createGain(); musicBus.connect(comp);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    A.ok = true; A.setVol(A.sfxVol, A.musicVol); startMusic();
  };
  A.setVol = function (s, m) {
    A.sfxVol = s; A.musicVol = m; if (!ctx) return;
    sfxBus.gain.setTargetAtTime(s * s, ctx.currentTime, 0.05); musicBus.gain.setTargetAtTime(m * m * 0.5, ctx.currentTime, 0.1);
  };
  function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  function tone(freq, type, t, a, peak, dec, bus, slide) {
    var o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + a + dec);
    env(g, t, a, peak, dec); o.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + a + dec + 0.05);
  }
  function noise(t, dur, peak, f, q, bus, type) {
    var s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; b.type = type || 'bandpass'; b.frequency.value = f; b.Q.value = q || 1;
    env(g, t, 0.005, peak, dur); s.connect(b); b.connect(g); g.connect(bus || sfxBus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  A.sfx = function (name, x) {
    if (!ctx || ctx.state !== 'running') return;
    var t = ctx.currentTime;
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
    }
  };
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

  // ---------- music: four bars of a bright loop at 116 bpm, scheduled a little ahead
  var BPM = 116, beat = 60 / BPM, nextT = 0, step = 0, timer = null;
  var CH = [[57, 61, 64, 68], [54, 57, 61, 64], [50, 54, 57, 61], [52, 56, 59, 64]];   // A maj7, F#m7, D maj7, E
  var BASS = [45, 45, 57, 45, 42, 42, 54, 42, 38, 38, 50, 38, 40, 40, 52, 47];
  var LEAD = [76, 0, 73, 76, 78, 0, 76, 73, 71, 0, 69, 71, 73, 0, 0, 0, 76, 0, 73, 76, 80, 0, 78, 76, 74, 0, 73, 71, 69, 0, 71, 0];
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function startMusic() { nextT = ctx.currentTime + 0.2; timer = setInterval(schedule, 60); }
  function schedule() {
    if (!ctx || A.musicVol <= 0.001 || document.hidden) { nextT = ctx.currentTime + 0.1; return; }
    while (nextT < ctx.currentTime + 0.25) {
      var s8 = step % 32, bar = Math.floor(s8 / 8), t = nextT;
      if (s8 % 2 === 0) tone(hz(BASS[(s8 / 2) % 16]), 'triangle', t, 0.01, 0.35, beat * 0.9, musicBus);
      if (s8 % 8 === 0 || s8 % 8 === 3 || s8 % 8 === 6) CH[bar].forEach(function (n) { tone(hz(n), 'sawtooth', t, 0.02, 0.035, beat * 0.8, musicBus); });
      if (LEAD[s8]) tone(hz(LEAD[s8]), 'square', t, 0.01, 0.05, beat * 0.4, musicBus);
      noise(t, 0.04, s8 % 2 ? 0.06 : 0.1, 8000, 0.8, musicBus, 'highpass');
      if (s8 % 4 === 0) tone(60, 'sine', t, 0.005, 0.5, 0.18, musicBus, 40);
      if (s8 % 8 === 4) noise(t, 0.12, 0.18, 1800, 0.8, musicBus);
      nextT += beat / 2; step++;
    }
  }
})();
