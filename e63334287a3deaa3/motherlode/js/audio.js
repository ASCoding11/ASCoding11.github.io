/*
 * Motherlode sound: everything made in code with Web Audio, nothing downloaded.
 *   MLAudio.start()             after the first tap or key (browsers block sound before that)
 *   MLAudio.set(sfx, music)     volumes 0..1 (saved by game.js in the save's settings)
 *   MLAudio.depth(d)            0 at the surface .. 1 deep: crossfades birds-and-wind with the low rumble of the mine
 *   MLAudio.play(name, x)       one-shot effects: pick, clank, bell, cash, buy, milestone, rare, dig, click, goal, hire,
 *                               ability, error; x (0..1) nudges the pitch so repeats don't sound identical
 * Music: a slow loop of plucked chords over a soft bass, a few notes picked at random from a pentatonic scale each bar.
 */
(function () {
  'use strict';
  var A = {}, ctx = null, master, sfxBus, musBus, ambBus, surfAmb, deepAmb, noiseBuf;
  var vol = { sfx: 0.7, music: 0.4 }, started = false, last = {};

  function db(v) { return v <= 0 ? 0 : v * v; }   // a gentler slider curve
  A.set = function (sfx, music) {
    vol.sfx = sfx; vol.music = music;
    if (!ctx) return;
    sfxBus.gain.setTargetAtTime(db(sfx), ctx.currentTime, 0.05);
    ambBus.gain.setTargetAtTime(db(sfx) * 0.6, ctx.currentTime, 0.2);
    musBus.gain.setTargetAtTime(db(music) * 0.5, ctx.currentTime, 0.2);
  };

  A.start = function () {
    if (started) { if (ctx && ctx.state === 'suspended') ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC(); } catch (e) { return; }
    started = true;
    master = ctx.createGain(); master.gain.value = 0.9;
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    sfxBus = ctx.createGain(); musBus = ctx.createGain(); ambBus = ctx.createGain();
    sfxBus.connect(master); musBus.connect(master); ambBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // ambience: wind on the surface, a low rumble and drips underground
    surfAmb = ctx.createGain(); deepAmb = ctx.createGain(); surfAmb.gain.value = 1; deepAmb.gain.value = 0;
    surfAmb.connect(ambBus); deepAmb.connect(ambBus);
    var wind = loopNoise(); var wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 500; wf.Q.value = 0.6;
    var wg = ctx.createGain(); wg.gain.value = 0.05; wind.connect(wf); wf.connect(wg); wg.connect(surfAmb);
    var lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.09; lg.gain.value = 260; lfo.connect(lg); lg.connect(wf.frequency); lfo.start();
    var rum = loopNoise(); var rf = ctx.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 120;
    var rg = ctx.createGain(); rg.gain.value = 0.16; rum.connect(rf); rf.connect(rg); rg.connect(deepAmb);
    A.set(vol.sfx, vol.music);
    setInterval(ambientTick, 1200);
    musicLoop();
  };
  function loopNoise() { var s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.start(); return s; }

  var depthNow = 0;
  A.depth = function (d) {
    if (!ctx) return; d = Math.max(0, Math.min(1, d));
    if (Math.abs(d - depthNow) < 0.02) return; depthNow = d;
    surfAmb.gain.setTargetAtTime(1 - d, ctx.currentTime, 0.4);
    deepAmb.gain.setTargetAtTime(d, ctx.currentTime, 0.4);
  };
  function ambientTick() {
    if (!ctx || ctx.state !== 'running' || document.hidden) return;
    if (depthNow < 0.5 && Math.random() < 0.35) bird(); else if (depthNow > 0.4 && Math.random() < 0.3) drip();
  }
  function bird() {
    var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), f = 2200 + Math.random() * 1600;
    o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.4, t + 0.08); o.frequency.exponentialRampToValueAtTime(f * 0.9, t + 0.16);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03 * (1 - depthNow), t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g); g.connect(ambBus); o.start(t); o.stop(t + 0.22);
  }
  function drip() {
    var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), f = 900 + Math.random() * 700;
    o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.2, t + 0.05);
    g.gain.setValueAtTime(0.05 * depthNow, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g); g.connect(ambBus); o.start(t); o.stop(t + 0.14);
  }

  // ---- one-shots ----
  function tone(type, f, t, dur, gain, bus, glideTo) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(t, dur, gain, freq, q, type) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  var FX = {
    pick: function (t, x) { tone('triangle', 1800 + x * 500, t, 0.07, 0.05); noise(t, 0.05, 0.08, 3000, 2); },
    dig: function (t) { noise(t, 0.6, 0.25, 140, 0.7, 'lowpass'); noise(t + 0.05, 0.3, 0.06, 900, 1); },
    clank: function (t) { tone('square', 140, t, 0.12, 0.04); noise(t, 0.1, 0.1, 1200, 3); tone('triangle', 620, t + 0.02, 0.2, 0.03); },
    bell: function (t) { tone('sine', 1320, t, 0.6, 0.05); tone('sine', 1980, t, 0.35, 0.02); },
    cash: function (t, x) { var f = 1400 + x * 300; tone('square', f, t, 0.06, 0.035); tone('square', f * 1.5, t + 0.06, 0.12, 0.035); noise(t, 0.08, 0.04, 6000, 1, 'highpass'); },
    buy: function (t) { tone('triangle', 660, t, 0.08, 0.06); tone('triangle', 990, t + 0.06, 0.12, 0.05); },
    milestone: function (t) { [523, 659, 784, 1047].forEach(function (f, i) { tone('triangle', f, t + i * 0.09, 0.35, 0.06); }); },
    rare: function (t) { [1568, 2093, 2637, 3136, 2637].forEach(function (f, i) { tone('sine', f, t + i * 0.07, 0.4, 0.04); }); },
    goal: function (t) { tone('triangle', 784, t, 0.18, 0.05); tone('triangle', 1175, t + 0.12, 0.3, 0.05); },
    hire: function (t) { tone('sine', 440, t, 0.15, 0.05); tone('sine', 660, t + 0.08, 0.25, 0.05); },
    ability: function (t) { tone('sawtooth', 220, t, 0.4, 0.03, null, 880); tone('triangle', 880, t + 0.3, 0.3, 0.05); },
    click: function (t) { tone('triangle', 900, t, 0.04, 0.035); },
    error: function (t) { tone('square', 200, t, 0.12, 0.03); tone('square', 150, t + 0.1, 0.15, 0.03); }
  };
  A.play = function (name, x) {
    if (!ctx || ctx.state !== 'running' || !FX[name] || vol.sfx <= 0) return;
    var now = ctx.currentTime;
    if (last[name] && now - last[name] < 0.05) return;   // never stack the same sound in one frame
    last[name] = now;
    FX[name](now + 0.005, x == null ? Math.random() : x);
  };

  // ---- music ----
  var SCALE = [0, 2, 4, 7, 9], CHORDS = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]];
  function hz(semi) { return 220 * Math.pow(2, semi / 12); }
  function pluck(f, t, dur, g) {
    var o = ctx.createOscillator(), o2 = ctx.createOscillator(), gn = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 2.003;
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(500, t + dur);
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(g, t + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp); o2.connect(lp); lp.connect(gn); gn.connect(musBus); o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  var bar = 0;
  function musicLoop() {
    if (!ctx) return;
    var beat = 0.62, t0 = ctx.currentTime + 0.1;
    if (vol.music > 0 && ctx.state === 'running' && !document.hidden) {
      var ch = CHORDS[bar % CHORDS.length];
      pluck(hz(ch[0] - 12), t0, beat * 3.5, 0.09);                  // bass
      pluck(hz(ch[0] - 12), t0 + beat * 2, beat * 1.8, 0.06);
      ch.forEach(function (s, i) { pluck(hz(s), t0 + i * 0.03, beat * 3, 0.03); });   // soft chord
      for (var k = 0; k < 4; k++) if (Math.random() < 0.55) {
        var n = SCALE[Math.floor(Math.random() * SCALE.length)] + 12 * (Math.random() < 0.3 ? 2 : 1);
        pluck(hz(n), t0 + k * beat + (Math.random() < 0.3 ? beat / 2 : 0), beat * 1.4, 0.035);
      }
      bar++;
    }
    setTimeout(musicLoop, beat * 4 * 1000);
  }

  window.MLAudio = A;
})();
