/*
 * The score (RP.Music): our own music under what you do. Eight players over the same eight bars (tools/sound/songs.py, score()), always in
 * step with each other because they all started on the same beat, so any of them can come in or drop out at any bar:
 *   bed    held chords and a cello          keys   vibraphone, a tune with a lot of air in it      pulse  a double bass on tiptoe
 *   tick   brushes and a closed hi-hat      wire   violins that won't settle                       drums, drive, stabs  the chase
 * PLAY says who plays for each mood. `calm` out in the city is mostly silence: a minute of music now and then, as in life. A job on
 * brings the bass and the brushes; being looked for, the violins; a chase, the drums at once and the brass a little later.
 * It rises on the next beat and sinks only after some quiet (HOLD), on a bar line. In a car with the radio on it keeps still (js/radio.js).
 * Stings are played for a job done, a job lost and being caught. Settings > Music (0 to 1) is curved like Volume.
 * RP.Music.read() is what decides the mood; RP.Music.mood 0 calm, 1 tense, 2 chase; .force = 0..2 for a scene that wants its own.
 */
(function () {
  'use strict';
  var BEAT = 0.6, BAR = 2.4, HOLD = [0, 7, 9], NAMES = ['calm', 'tense', 'fight'], WHO = ['bed', 'keys', 'pulse', 'tick', 'wire', 'drums', 'drive', 'stabs'], PLAY = {
    //      bed  keys pulse tick wire drums drive stabs
    calm:  [0.9, 1,   0,    0,   0,   0,    0,    0], job: [0.7, 0.55, 0.75, 0.7, 0, 0, 0, 0], tense: [0.9, 0, 1, 1, 0.9, 0, 0, 0], fight: [0.5, 0, 0, 0.8, 0.7, 1, 1, 0], fight2: [0.5, 0, 0, 0.8, 0.8, 1, 1, 0.9], none: [0, 0, 0, 0, 0, 0, 0, 0]
  };
  var A = RP.Audio, M = RP.Music = { mood: 0, name: 'calm', playing: 'none', force: null, radio: 0, booked: 0, PLAY: PLAY }, bus = null, L = null, t0 = 0, quiet = 0, over = false, heat = 0, job = false, up = 0, clock = 20, asked = false, now = '';
  function vol() { var v = +RP.settings.music; return v > 0 ? Math.pow(Math.min(1, v), 1.5) * 1.8 : 0; }        // (the slider starts at 0.5 or so: about -24 LUFS)
  M.vol = vol;
  // what is going on: 0 nobody minds you, 1 suspicious or searching, 2 fighting or after you
  M.read = function () {
    var G = RP.G, AL = RP.Alert, p = G.player, m = 0, i, g; if (M.force != null) return M.force; if (!p) return 0;
    if (heat > 0) m = heat > 1 ? 2 : 1; if (AL && AL.level > 0) m = Math.max(m, G.time - AL.seenT < 5 ? 2 : 1); var PO = RP.Police; if (PO && PO.level > 0) m = Math.max(m, PO.seen ? 2 : 1);   // (City Patrol)
    for (i = 0; G.guards && i < G.guards.length && m < 2; i++) { g = G.guards[i]; if (!g.alive || g.pos.distanceToSquared(p.pos) > 8100) continue; if (g.state === 'combat' && g.sees) m = 2; else if (g.state === 'combat' || g.state === 'search' || g.state === 'suspicious') m = Math.max(m, 1); }
    return m;
  };
  M.start = function () { stop(0.4); M.mood = 0; M.name = NAMES[0]; quiet = 0; over = false; heat = 0; job = false; clock = 20; };
  M.setVolume = function () { if (bus) bus.gain.setTargetAtTime(vol() * (1 - M.radio), A.ctx.currentTime, 0.05); };
  M.sting = function (k) { if (!A.ok || !vol()) return; if (A.has('sting.' + k)) { out(); A.play('sting.' + k, { out: bus, gain: 0.8, vary: 0, prio: 9, wall: false }); } else A.load(['stings']); };
  function out() { if (!bus || bus.context !== A.ctx) { bus = A.ctx.createGain(); bus.gain.value = vol() * (1 - M.radio); bus.connect(A.music || A.master); L = null; } return bus; }
  function stop(k) { if (!L) return; var t = A.ctx.currentTime; L.forEach(function (l) { l.g.gain.setTargetAtTime(0, t, k); l.s.stop(t + k * 6); }); L = null; now = ''; }
  function begin() {
    out(); t0 = A.ctx.currentTime + 0.1; L = WHO.map(function (n) { var c = A.clips['score.' + n][0], s = A.ctx.createBufferSource(), g = A.ctx.createGain(); s.buffer = c.b; s.loop = true; s.loopStart = c.t + 0.12; s.loopEnd = s.loopStart + c.loop; g.gain.value = 0; s.connect(g); g.connect(bus); s.start(t0, s.loopStart); return { s: s, g: g, v: 0 }; }); now = 'none'; M.booked++;
  }
  // who plays from the next beat (or bar) on
  function play(k, grid, slow) {
    if (k === now) return; now = M.playing = k; var t = A.ctx.currentTime, at = t0 + Math.ceil((t + 0.02 - t0) / grid) * grid; PLAY[k].forEach(function (v, i) { var l = L[i]; if (l.v === v) return; l.v = v; l.g.gain.setTargetAtTime(v, at, v ? slow * 0.6 : slow); });
  }
  M.update = function (dt) {
    if (!A.ok || !A.ready) return; var on = vol(), want, k; if (!on) { stop(0.1); return; }
    out(); bus.gain.setTargetAtTime(on * (1 - M.radio), A.ctx.currentTime, M.radio ? 0.25 : 0.8);
    want = M.read(); if (want >= M.mood) { quiet = 0; if (want > M.mood) { M.mood = want; up = 0; } } else if ((quiet += dt) > HOLD[M.mood]) { quiet = 0; M.mood--; } M.name = NAMES[M.mood]; up += dt; clock += dt;
    if (RP.G.over && !over) { over = true; if (L) play('none', BEAT, 0.5); } if (over) return;
    k = M.mood === 2 ? (up > 9 ? 'fight2' : 'fight') : M.mood === 1 ? 'tense' : job ? 'job' : clock % 200 > 25 && clock % 200 < 82 ? 'calm' : 'none';      // (out in the city: 57 seconds in every 200)
    if (k === 'none' && !L) return; if (!A.has('score.bed')) { if (!asked) { asked = true; A.load(['score', 'stings']).then(function () { asked = false; }); } return; }
    if (!L) begin(); play(k, k.indexOf('fight') === 0 || k === 'tense' ? BEAT : BAR, k.indexOf('fight') === 0 ? 0.03 : k === 'none' || k === 'calm' ? 1.8 : 0.5);
  };
  if (RP.on) { RP.on('heat', function (l) { heat = +l || 0; }); RP.on('mission', function (id, st) { if (st === 'start') { job = true; over = false; A.ok && A.load(['score', 'stings']); } else if (st === 'done' || st === 'fail' || st === 'quit') { job = false; if (st !== 'quit') M.sting(st); } }); RP.on('busted', function () { M.sting('busted'); }); RP.on('wasted', function () { M.sting('fail'); }); }
})();
