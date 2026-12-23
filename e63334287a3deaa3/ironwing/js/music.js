/* WWII: Ironwing music: quiet, and played by code (Web Audio, no sound files); both tunes were written for this game.
   'sea' is a slow hymn in D for strings, harp and horn: it plays in the menus, and without the harp on the way home, once
   the last thing to do is to land. 'orders' is darker, in B minor over a soft drum: it plays under the films. In the
   fight there is no music: you hear the engine, the guns and the radio. Pausing, or losing the picture, stops it.
   66 beats a minute, four beats to a bar, counted in eighths. Notes are booked a third of a second ahead on the sound card's own
   clock. Settings > Music (`music`, 0 to 1) is its own volume; it also goes through Volume and Mute (audio.js), and
   whenever any of the three makes it silent nothing is played or worked out. There is no sound at all before the first
   tap or key: audio.js makes its context then, and not earlier. */
(function () {
  'use strict';
  const EIGHTH = 60 / 66 / 2, BAR = 8, AHEAD = 0.35, LOUD = 2, hz = n => 440 * Math.pow(2, (n - 69) / 12);
  // chords: [bass, three notes], as MIDI numbers
  const D = [38, 57, 62, 66], Dl = [42, 57, 62, 66], G = [43, 59, 62, 67], Gd = [38, 59, 62, 67], Gb = [47, 59, 62, 67], Bm = [35, 59, 62, 66], A = [45, 57, 61, 64], As = [45, 57, 62, 64], Em = [40, 59, 64, 67], Fm = [42, 57, 61, 66], C = [36, 60, 64, 67], E = [40, 56, 59, 64], F7 = [42, 58, 61, 64];
  // the hymn: four bars to begin, then the tune, sixteen bars, [eighth, note, length in eighths]; then the chords alone
  const INTRO = [D, Gd, D, As], ROUND = [D, Gd, Bm, A, G, Dl, Em, A, Bm, Fm, G, Dl, C, Gb, As, D];
  const TUNE = [
    [[0, 62, 3], [3, 64, 1], [4, 66, 4]], [[0, 67, 2], [2, 66, 2], [4, 62, 4]], [[0, 66, 3], [3, 69, 1], [4, 71, 4]], [[0, 69, 6], [6, 64, 2]],
    [[0, 67, 3], [3, 71, 1], [4, 74, 4]], [[0, 73, 2], [2, 69, 2], [4, 66, 4]], [[0, 67, 2], [2, 66, 2], [4, 64, 2], [6, 62, 2]], [[0, 64, 8]],
    [[0, 71, 3], [3, 73, 1], [4, 74, 4]], [[0, 73, 2], [2, 69, 6]], [[0, 71, 3], [3, 69, 1], [4, 67, 4]], [[0, 69, 2], [2, 66, 6]],
    [[0, 67, 3], [3, 64, 1], [4, 72, 4]], [[0, 71, 2], [2, 67, 2], [4, 62, 4]], [[0, 64, 3], [3, 66, 1], [4, 67, 2], [6, 64, 2]], [[0, 62, 8]]
  ];
  // under the films: eight bars, with two calls of the horn
  const NIGHT = [Bm, G, Em, F7, Bm, Dl, E, F7], CALLS = { 1: [[4, 59, 1], [5, 62, 3]], 3: [[0, 61, 6]], 5: [[4, 62, 1], [5, 66, 3]], 6: [[0, 64, 6]] };
  // the scenes: which tune, where it starts (bar), and how loud its bed (strings and bass), harp, horn and drum are
  const SCENES = {
    menu: { song: 'sea', bar: 0, mix: [1, 1, 0.8, 0] }, home: { song: 'sea', bar: 4, mix: [1.1, 0, 1, 0] },
    film: { song: 'orders', bar: 0, mix: [1, 0, 0.75, 1] }, lost: { song: 'sea', bar: 20, mix: [0.8, 0, 0, 0] }
  };

  // players on any audio clock (the game's, or a test's OfflineAudioContext)
  function Band(ctx, dest) {
    const lay = [0, 1, 2, 3].map(() => { const g = ctx.createGain(); g.gain.value = 0; g.connect(dest); return g; });
    function voice(l, t, len, notes, cut, gain, attack, release) {      // notes: [wave, frequency, share] sounding as one
      const g = ctx.createGain(), q = ctx.createBiquadFilter(), end = t + len; q.type = 'lowpass'; q.Q.value = 0.5; q.frequency.setValueAtTime(cut * 0.55, t); q.frequency.linearRampToValueAtTime(cut, t + attack);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.setValueAtTime(gain, Math.max(t + attack, end - release * 0.4)); g.gain.linearRampToValueAtTime(0, end + release * 0.6);
      for (const [type, f, share] of notes) { const o = ctx.createOscillator(), s = ctx.createGain(); o.type = type; o.frequency.value = f; s.gain.value = share; o.connect(s); s.connect(q); o.start(t); o.stop(end + release * 0.6 + 0.03); }
      q.connect(g); g.connect(lay[l]);
    }
    const strings = (t, n, len, gain) => voice(0, t, len, [['sawtooth', hz(n) * 0.9975, 0.5], ['sawtooth', hz(n) * 1.0025, 0.5]], 760, gain, Math.min(1.1, len * 0.35), 1.4);
    const bass = (t, n, len, gain) => voice(0, t, len, [['sine', hz(n), 0.7], ['triangle', hz(n + 12), 0.4]], 420, gain, 0.25, 0.9);
    const horn = (t, n, len, gain) => voice(2, t, len, [['triangle', hz(n), 0.75], ['sawtooth', hz(n) * 1.0015, 0.3]], 1050, gain, 0.12, 0.35);
    function harp(t, n, gain) {
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), h = ctx.createGain(); o.type = 'triangle'; o.frequency.value = hz(n); o2.frequency.value = hz(n + 12); h.gain.value = 0.35;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0004, t + 1.7); o.connect(g); o2.connect(h); h.connect(g); g.connect(lay[1]); for (const x of [o, o2]) { x.start(t); x.stop(t + 1.75); }
    }
    function drum(t, gain) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(58, t + 0.12);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0004, t + 0.7); o.connect(g); g.connect(lay[3]); o.start(t); o.stop(t + 0.75);
    }
    // everything that begins on eighth n of a tune, at time t; on[l]: whether layer l can be heard at all
    function step(song, n, t, on) {
      const bar = Math.floor(n / BAR), k = n % BAR, len = BAR * EIGHTH;
      if (song === 'orders') {
        const c = NIGHT[bar % 8]; if (!k && on[0]) { bass(t, c[0], len, 0.09); for (let j = 1; j < 4; j++) strings(t, c[j] - (j > 1 ? 12 : 0), len, 0.03); }
        if (on[3] && (k === 0 || k === 5 || (k === 7 && bar % 4 === 3))) drum(t, k ? 0.1 : 0.17);
        if (on[2] && bar > 1) for (const [at, note, l] of CALLS[bar % 8] || []) if (at === k) horn(t, note, l * EIGHTH, 0.05);
        return;
      }
      const at = bar < 4 ? -1 : (bar - 4) % 32, c = at < 0 ? INTRO[bar] : ROUND[at % 16];
      if (!k && on[0]) { bass(t, c[0], len, 0.085); for (let j = 1; j < 4; j++) strings(t, c[j], len, 0.03); }
      if (on[1] && k % 2 === 0) harp(t, [c[1], c[2], c[3], c[2]][k / 2] + 12, k ? 0.028 : 0.036);
      if (on[2] && at >= 0 && at < 16) for (const [e, note, l] of TUNE[at]) if (e === k) horn(t, note, l * EIGHTH * 0.96, 0.06);
    }
    return { lay, step };
  }

  // what should be playing now
  function scene() {
    const s = IW.state && IW.state(), M = IW.mission;
    if (s === 'menu') return 'menu'; if (s === 'film') return 'film'; if (s === 'results') return M.failed ? 'lost' : 'menu';
    return s === 'play' && !M.failed && (M.finished || M.objs.some(o => o.id === 'land' && o.state === 'active')) ? 'home' : null;
  }
  const M = IW.music = { scene: null, booked: 0, Band, SCENES, EIGHTH }; let bus = null, run = null, band = null, song = null, n = 0, next = 0;
  const vol = M.vol = () => IW.S.mute || !(IW.S.vol > 0) ? 0 : Math.pow(IW.S.music, 1.5) * LOUD;
  function stop(slow) { if (!run) return; const r = run; r.gain.setTargetAtTime(0, IW.audio.ctx.currentTime, slow); setTimeout(() => r.disconnect(), slow * 6000); run = band = song = null; M.scene = null; }
  M.frame = function () {
    const ctx = IW.audio.ctx; if (!ctx || ctx.state !== 'running') return;
    const v = vol(), want = v ? scene() : null, S = SCENES[want]; if (!S) { stop(v ? 0.35 : 0.03); return; }
    const t = ctx.currentTime; if (!bus) { bus = ctx.createGain(); bus.gain.value = v; bus.connect(IW.audio.master); M.set = v; } if (M.set !== v) { M.set = v; bus.gain.setTargetAtTime(v, t, 0.05); }
    if (S.song !== song || !run) { stop(0.5); song = S.song; run = ctx.createGain(); run.connect(bus); band = Band(ctx, run); n = S.bar * BAR; next = t + 0.25; }
    if (M.scene !== want) { M.scene = want; band.lay.forEach((g, l) => g.gain.setTargetAtTime(S.mix[l], t, 0.7)); }
    if (next < t) { const late = Math.ceil((t - next) / EIGHTH); n += late; next += late * EIGHTH; }      // after a stall: go on where the tune would be by now
    while (next < t + AHEAD) { band.step(song, n, next, S.mix); M.booked++; n++; next += EIGHTH; }
  };
})();
