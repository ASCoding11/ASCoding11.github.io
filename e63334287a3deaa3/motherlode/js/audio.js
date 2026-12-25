/*
 * Idle Mine Tycoon sound: all made in code with Web Audio, nothing downloaded.
 *   MLAudio.start()            after the first tap or key (browsers block sound before that)
 *   MLAudio.set(sfx, music)    volumes 0..1;  MLAudio.ctx() is the AudioContext: tycoon.js (T.sound) stops it and brings it back
 *   MLAudio.play(name, x)      pick, chunk, coin, cash, buy, big, milestone, goal, trophy, hire, build, power, whoosh, wake, whistle, yawn,
 *                              click, error, welcome, and in the dig drill, bang, bit, lamp, roar; x (0..1) nudges the pitch so repeats don't sound the same
 *   MLAudio.tune(t)            the music of the mine on view: data.js tune { key, beat, minor }; it changes with the next bar
 * Music: a bouncy loop of marimba-like plucks on a pentatonic scale over a soft bass, quiet under the effects. Every mine has it in
 * its own key and at its own speed, the two darkest ones in minor.
 */
(function () {
  'use strict';
  var A = {}, ctx = null, mix, sfxBus, musBus, noiseBuf, started = false, lv = 1, pb = 1;   // lv, pb: how loud and how high the sound being played now is (mix.again)
  var vol = { sfx: 0.7, music: 0.35 };
  A.set = function (sfx, music) {
    vol.sfx = sfx; vol.music = music;
    if (ctx) mix.set(sfx, music);
  };
  A.ctx = function () { return ctx; };
  A.start = function () {
    if (started) return;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC(); } catch (e) { return; }
    started = true;
    mix = window.Tycoon.mix(ctx, { sfx: 3.4, music: 6 }); sfxBus = mix.sfx; musBus = mix.music;   // the desk all three games share (tycoon.js)
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    A.set(vol.sfx, vol.music);
    music();
  };

  function tone(type, f, t0, dur, g, bus, f2, att) {
    var o = ctx.createOscillator(), a = ctx.createGain();
    g *= lv; o.type = type; o.frequency.setValueAtTime(f * pb, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2 * pb, t0 + dur);
    a.gain.setValueAtTime(0.0001, t0); a.gain.exponentialRampToValueAtTime(g, t0 + (att || 0.005)); a.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(a); a.connect(bus || sfxBus); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(t0, dur, g, freq, q, type) {
    var s = ctx.createBufferSource(); s.buffer = noiseBuf;
    var f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
    var a = ctx.createGain(); a.gain.setValueAtTime(g * lv, t0); a.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(a); a.connect(sfxBus); s.start(t0); s.stop(t0 + dur + 0.02);
  }
  var SC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  function hz(semi) { return 523.25 * Math.pow(2, semi / 12); }

  // the work of forty miners, and what it brings in: these get quieter the faster they come. BIG: the music makes room for them
  var OFTEN = { coin: [0.045, 0.3], pick: [0.05, 0.3], chunk: [0.06, 0.3], cash: [0.08, 0.3], power: [0.1, 0.3], whoosh: [0.05, 0.2], buy: [0.05, 0.1] };
  var BIG = { big: 1, milestone: 1, goal: 1, trophy: 1, build: 1, welcome: 1, hire: 1, bang: 1, roar: 1 };
  A.play = function (name, x) {
    if (!ctx || ctx.state !== 'running') return;
    var often = OFTEN[name], v = mix.again(name, often ? often[0] : 0.02, often ? often[1] : 0); if (!v) return;
    if (often) { lv = v; pb = mix.bend; } if (BIG[name]) mix.duck();
    try { sound(name, x == null ? Math.random() : x, ctx.currentTime); } finally { lv = pb = 1; }
  };
  function sound(name, x, now) {
    switch (name) {
      case 'pick': noise(now, 0.07, 0.5, 2400 + x * 800, 3); tone('square', 1300 + x * 300, now, 0.06, 0.06); break;
      case 'chunk': noise(now, 0.12, 0.35, 500 + x * 300, 1.2); break;
      case 'coin': tone('square', hz(19 + Math.floor(x * 3)), now, 0.07, 0.07); tone('square', hz(24 + Math.floor(x * 3)), now + 0.05, 0.12, 0.07); break;
      case 'cash': tone('triangle', hz(12), now, 0.08, 0.2); tone('triangle', hz(16), now + 0.05, 0.08, 0.2); tone('triangle', hz(19), now + 0.1, 0.18, 0.22); noise(now, 0.15, 0.12, 6000, 1, 'highpass'); break;
      case 'buy': [0, 4, 7].forEach(function (s, i) { tone('square', hz(7 + s + Math.floor(x * 2)), now + i * 0.045, 0.09, 0.07); }); break;
      case 'big': [0, 4, 7, 12, 16].forEach(function (s, i) { tone('square', hz(s), now + i * 0.05, 0.12, 0.08); tone('triangle', hz(s - 12), now + i * 0.05, 0.15, 0.12); }); break;
      case 'milestone': case 'goal': case 'trophy':
        var seq = name === 'goal' ? [0, 4, 7, 12] : [0, 4, 7, 12, 7, 12, 16, 19];
        seq.forEach(function (s, i) { tone('square', hz(s), now + i * 0.07, 0.14, 0.08); tone('triangle', hz(s + 12), now + i * 0.07, 0.2, 0.09); });
        noise(now + seq.length * 0.07, 0.4, 0.08, 8000, 1, 'highpass');
        break;
      case 'hire': tone('sawtooth', 200, now, 0.25, 0.08, null, 400); [0, 7, 12].forEach(function (s, i) { tone('triangle', hz(s), now + 0.15 + i * 0.08, 0.2, 0.16); }); break;
      case 'build': noise(now, 0.5, 0.4, 200, 0.8, 'lowpass'); [0, 4, 7, 12].forEach(function (s, i) { tone('square', hz(s - 5), now + 0.3 + i * 0.07, 0.16, 0.08); }); break;
      case 'power': tone('sawtooth', 300, now, 0.35, 0.1, null, 1200); tone('square', hz(19), now + 0.25, 0.25, 0.06); break;
      case 'whoosh': noise(now, 0.3, 0.2, 900 + x * 600, 0.7); break;
      case 'click': tone('triangle', 900, now, 0.04, 0.12); break;
      case 'wake': [7, 12, 19].forEach(function (s, i) { tone('triangle', hz(s), now + i * 0.06, 0.22, 0.18); tone('sine', hz(s + 12), now + i * 0.06, 0.3, 0.06); }); tone('square', hz(24), now + 0.2, 0.18, 0.05); break;
      case 'whistle': tone('sine', 2100, now, 0.12, 0.08, null, 2500); tone('sine', 2300, now + 0.14, 0.18, 0.08, null, 1900); break;
      case 'yawn': tone('sine', 420, now, 0.5, 0.08, null, 220); break;
      case 'error': tone('square', 220, now, 0.12, 0.08); tone('square', 180, now + 0.1, 0.16, 0.08); break;
      // the dig: the drill in earth (x 0) or stone (1), a blast, a piece of bone, the lamp (warmer is higher), a creature's roar
      case 'drill': noise(now, 0.1, 0.16, 300 + x * 900, 1.4); tone('sawtooth', 70 + x * 50, now, 0.1, 0.03); break;
      case 'bang': noise(now, 0.7, 0.7, 240, 0.7, 'lowpass'); tone('sine', 120, now, 0.5, 0.3, null, 38); break;
      case 'bit': [0, 7].forEach(function (s, i) { tone('triangle', hz(s + Math.round(x * 12)), now + i * 0.07, 0.24, 0.17); tone('sine', hz(s + 12 + Math.round(x * 12)), now + i * 0.07, 0.3, 0.06); }); break;
      case 'lamp': tone('sine', 380 + x * 620, now, 0.09, 0.07); if (x > 0.9) tone('sine', 1180, now + 0.1, 0.12, 0.07); break;
      case 'brush': noise(now, 0.09, 0.05, 2600 + Math.random() * 900, 0.8); break;
      case 'roar': tone('sawtooth', 150 - x * 60, now, 0.9, 0.16, null, 60, 0.12); tone('square', 96 - x * 30, now, 0.8, 0.07, null, 44, 0.12); noise(now + 0.05, 0.8, 0.3, 420, 0.8); break;
      case 'welcome': [0, 4, 7, 11, 12, 16, 19, 24].forEach(function (s, i) { tone('triangle', hz(s), now + i * 0.06, 0.25, 0.14); }); break;
    }
  }

  // ---- music: a two-bar phrase picked from the scale, a bass on the beat. The phrase comes back (A A B A), so it is a tune and not notes at
  // random; every eight bars a new one, and every third time round the bass plays alone for four. TN: the mine's own key, speed and mood
  var CH = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], CHM = [[0, 3, 7], [-4, 0, 3], [-7, -4, 0], [-5, -2, 2]], SCM = [0, 3, 5, 7, 10, 12, 15], TN = { key: 0, beat: 0.3 };
  A.tune = function (t) { if (t) TN = t; };
  function music() {
    var t = ctx.currentTime + 0.1, bar = 0, A1, B1;
    function phrase() { for (var p = [], i = 0; i < 16; i++) p.push(Math.random() < (i % 2 ? 0.35 : 0.7) ? (i % 4 ? Math.floor(Math.random() * 7) : [0, 2, 3, 5][Math.floor(Math.random() * 4)]) + (Math.random() < 0.2 ? 100 : 0) : -1); return p; }
    function sched() {
      if (!ctx) return;
      if (t < ctx.currentTime) t = ctx.currentTime + 0.1;   // the page was busy: go on from here, not with everything it missed at once
      while (t < ctx.currentTime + 1.2) {
        if (bar % 8 === 0) { A1 = phrase(); B1 = phrase(); }
        var ph = Math.floor(bar % 8 / 2) === 2 ? B1 : A1, rest = bar % 24 >= 20;
        var beat = TN.beat, k = TN.key, ch = (TN.minor ? CHM : CH)[bar % 4];
        tone('triangle', hz(k + ch[0] - 24), t, beat * 1.8, 0.22, musBus);
        for (var b = 0; b < 8; b++) {
          var tt = t + b * beat / 2;
          var nt = ph[bar % 2 * 8 + b];
          if (nt >= 0 && !rest) {
            var n = k + (TN.minor ? SCM : SC)[nt % 100] + (nt > 99 ? 12 : 0);
            tone('sine', hz(n), tt, 0.22, 0.09, musBus);
            tone('triangle', hz(n + 12), tt, 0.08, 0.03, musBus);
          }
          if (b % 2 === 0) { tone('sine', hz(k + ch[1 + (b / 2) % 2] - 12), tt, 0.2, 0.05, musBus); }
        }
        t += beat * 4; bar++;
      }
      setTimeout(sched, 400);
    }
    sched();
  }
  window.MLAudio = A;
})();
