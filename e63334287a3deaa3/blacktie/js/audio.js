/*
 * Sound (RP.Audio). Every effect is made ahead of time from recordings by the tools in tools/sfx (see the README there) and
 * shipped in three MP3s in assets/sfx: own (your own guns, in stereo), hi (what is near) and lo (loops, and what comes from
 * far off, at half the rate). They are fetched and decoded behind the title and played straight out of the decoded files;
 * sfx.json says where each variant of each sound lies. A sound that hasn't arrived yet is simply not heard.
 *
 *   MIX      how loud each sound is played, how far it carries, what gives way to what when there are too many
 *   voices   source, low-pass (air, walls), gain, panner, and a share to the echo of the place you stand in
 *   place    open, street, room or hall: found a few times a second by feeling for walls and a roof around you
 *   frame    called once a frame while playing: engines, footsteps, the sea and the insects, whatever goes on by itself
 *
 *   effects --+-- your ears (dulled by a near blast, or when badly hurt) -- trim, compressor, soft clip -- volume
 *   ambience -+  (it and the music duck under your own shots and blasts)
 *   music ----+  js/music.js plays into RP.Audio.master
 *   interface --------------------------------------- past the ears ----/
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, A = RP.Audio = { ok: false, place: 'open' };
  var ctx = null, held = true, lite = false, MAX = 40, bus = {}, TAB = {}, notes = {}, loops = {}, voices = [], frameNo = 0;
  var L = new T.Vector3(), F = new T.Vector3(0, 0, 1), _u = new T.Vector3(), _p = new T.Vector3(), _q = new T.Vector3();     // L: where you listen from, F: which way you face
  var FILES = 'assets/sfx/', VERSION = '1', NONE = {};

  // ------------------------------------------------------------------ the mix
  /* mix(how, {name: loudness}). how: prio (who gives way: 0 first), jit (pitch, give or take), ref (m: as loud as it gets
   * inside that), roll (how fast it falls beyond), lpd (m by which the air has taken half its brightness), max (m: not played
   * beyond), rev (share sent to the echo), sos (arrives as late as sound does), bus. Without ref it isn't placed: it is you. */
  var MIX = {};
  function mix(how, list) { for (var n in list) { var s = MIX[n] = { prio: 1, jit: 0.04, roll: 1, lpd: 40, max: 100, rev: 0, bus: 'fx' }, k; for (k in how) s[k] = how[k]; s.vol = list[n]; } }
  mix({ prio: 3, jit: 0.018, rev: 0.12 }, { 'own.pistol': 0.86, 'own.revolver': 1.2, 'own.smg': 0.72, 'own.rifle': 1, 'own.rifle2': 1.12, 'own.shotgun': 1.26, 'own.shotgun2': 1.38, 'own.sniper': 1.4, 'own.mg': 1, 'own.quiet': 0.42, 'own.gl': 0.85, 'own.rl': 1.25 });
  mix({ prio: 2, jit: 0.02 }, { 'tail.open': 0.5, 'tail.street': 0.5, 'tail.room': 0.5, 'tail.hall': 0.5 });
  mix({ prio: 2, jit: 0.03, ref: 7, lpd: 34, max: 170, rev: 0.3, sos: true }, { 'gun.pistol': 0.86, 'gun.revolver': 1.2, 'gun.smg': 0.72, 'gun.rifle': 1, 'gun.rifle2': 1.12, 'gun.sniper': 1.4, 'gun.mg': 1, 'gun.gl': 0.85 });
  mix({ prio: 2, jit: 0.03, ref: 9, lpd: 36, max: 200, rev: 0.3, sos: true }, { 'gun.shotgun': 1.26, 'gun.shotgun2': 1.38, 'gun.rl': 1.25 });
  mix({ prio: 2, jit: 0.03, ref: 3, lpd: 20, max: 40, rev: 0.2 }, { 'gun.quiet': 0.42 });
  mix({ prio: 1, jit: 0.03, ref: 34, lpd: 130, max: 330, sos: true }, { 'far.light': 0.9, 'far.rifle': 0.9, 'far.heavy': 0.9 });
  mix({ prio: 1, jit: 0.03, ref: 16, lpd: 90, max: 200, sos: true }, { 'echo.open': 0.4, 'echo.street': 0.4, 'echo.hall': 0.4 });
  mix({ prio: 1, jit: 0.03, ref: 6, lpd: 60, max: 60 }, { 'echo.room': 0.4 });
  mix({ prio: 2, ref: 2, lpd: 18, max: 26, rev: 0.12 }, { dry: 0.45, magOut: 0.5, magIn: 0.6, slide: 0.6, bolt: 0.65, shell: 0.5, pump: 0.75, open: 0.55, close: 0.6, pin: 0.5, holster: 0.4, clink: 0.45 });
  mix({ prio: 0, ref: 2, lpd: 14, max: 12, rev: 0.12 }, { brass: 0.28 });
  mix({ prio: 0, jit: 0.08, ref: 2, lpd: 12, max: 12 }, { rustle: 0.16 });
  mix({ prio: 1, jit: 0.06, ref: 3.5, max: 95, rev: 0.3 }, { 'hit.stone': 0.55, 'hit.plaster': 0.5, 'hit.metal': 0.6, 'hit.car': 0.6, 'hit.wood': 0.55, 'hit.dirt': 0.5, 'hit.sand': 0.45, 'hit.cloth': 0.35, 'hit.leaf': 0.35, 'hit.water': 0.5, 'hit.glass': 0.5, rico: 0.32 });
  mix({ prio: 2, jit: 0.06, ref: 3.5, max: 60, rev: 0.2 }, { 'hit.flesh': 0.6 });
  mix({ prio: 2, jit: 0.05, ref: 6, lpd: 60, max: 120, rev: 0.3 }, { glass: 0.8 });
  mix({ prio: 2, jit: 0.08, ref: 2.2, max: 30 }, { whiz: 0.7 });
  mix({ prio: 2, jit: 0.05, ref: 3, lpd: 30, max: 40, rev: 0.2 }, { punch: 0.7, 'punch.hard': 0.9, block: 0.6, slash: 0.6, swing: 0.35, fall: 0.7, thud: 0.8 });
  mix({ prio: 3, jit: 0.05 }, { ouch: 0.55, mine: 0.4, 'mine.down': 0.55 });
  mix({ prio: 2, jit: 0.02, ref: 4.5, lpd: 45, max: 70, rev: 0.35 }, { hurt: 0.6, down: 0.7, shout: 0.85 });
  mix({ prio: 1, jit: 0.05, ref: 7, lpd: 50, max: 90, rev: 0.35 }, { 'scream.w': 0.36, 'scream.m': 0.42 });
  mix({ prio: 0, jit: 0.05, ref: 2.4, lpd: 26, max: 34, rev: 0.22 }, { 'step.stone': 0.4, 'step.boot': 0.5, 'step.wood': 0.45, 'step.earth': 0.42, 'step.grass': 0.36, 'step.gravel': 0.4, 'step.metal': 0.42, 'step.water': 0.45, 'step.cloth': 0.24 });
  mix({ prio: 3, ref: 11, lpd: 70, max: 420, rev: 0.3, sos: true }, { boom: 3.6 });
  mix({ prio: 2, ref: 50, lpd: 200, max: 700, sos: true }, { 'boom.far': 2 });
  mix({ prio: 2, ref: 4, lpd: 40, max: 60, rev: 0.2 }, { puff: 0.6 });
  mix({ prio: 2, ref: 4, lpd: 60, max: 160 }, { motor: 0.5 });
  mix({ prio: 3, jit: 0, bus: 'ui' }, { ring: 0.2, 'ui.tick': 0.16, 'ui.ok': 0.24, 'ui.hit': 0.32, 'ui.head': 0.38, 'ui.kill': 0.42, 'ui.alert': 0.42, 'ui.objective': 0.3, 'radio.on': 0.2, 'radio.off': 0.2 });
  mix({ prio: 3, jit: 0, ref: 70, roll: 0.5, lpd: 400, max: 400 }, { 'ui.glint': 0.26 });
  mix({ prio: 2, jit: 0, ref: 5, roll: 1.1, lpd: 45, max: 90, rev: 0.1 }, { 'eng.city': 0.5, 'eng.spider': 0.5, 'eng.berlina': 0.5, 'eng.boat': 0.5, squeal: 0.42, scrub: 0.5, wash: 0.4 });
  mix({ prio: 2, jit: 0 }, { road: 0.34, rush: 0.32 });
  mix({ prio: 3, jit: 0, ref: 40, lpd: 160, max: 500, rev: 0.1 }, { rotor: 1.7 });
  mix({ prio: 2, jit: 0, ref: 14, lpd: 140, max: 260, rev: 0.2 }, { alarm: 0.4 });
  mix({ prio: 1, jit: 0.01, ref: 7, lpd: 90, max: 130, rev: 0.4 }, { 'horn.city': 0.5, 'horn.spider': 0.5, 'horn.berlina': 0.5 });
  mix({ prio: 2, ref: 6, lpd: 50, max: 110, rev: 0.25 }, { crash: 0.95, bump: 0.6, 'door.open': 0.4, 'door.shut': 0.55, starter: 0.45, splash: 0.75, stroke: 0.34 });
  mix({ prio: 0, jit: 0, bus: 'amb' }, { 'bed.sea': 0.3, 'bed.wind': 0.3, 'bed.cicada': 0.3, 'bed.cicada2': 0.3, 'bed.cricket': 0.3 });
  mix({ prio: 0, jit: 0, ref: 14, roll: 0.8, lpd: 90, max: 160, bus: 'amb' }, { 'bed.surf': 0.5, 'bed.harbour': 0.5, 'bed.party': 0.6 });
  mix({ prio: 0, jit: 0.04, ref: 34, lpd: 200, max: 600, rev: 0.1, bus: 'amb' }, { bell: 0.4, swift: 0.22, gull: 0.24 });
  A.MIX = MIX;

  // ------------------------------------------------------------------ switching on, holding, volume
  // the ear's own softness at the top: nothing goes past CEIL, however much happens at once
  function soft() { var n = 2049, c = new Float32Array(n), CEIL = 0.89; for (var i = 0; i < n; i++) c[i] = CEIL * Math.tanh((i / 1024 - 1) * 3 / CEIL); return c; }
  function gain(v, to) { var g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  function lowpass(f, to) { var b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.Q.value = 0.5; b.frequency.value = f; if (to) b.connect(to); return b; }
  // silence while the game is paused, on the title and in a hidden tab (main.js `sound`): the whole context stands still
  A.hold = function (on) { held = !!on; if (!A.ok) return; if (held) ctx.suspend(); else ctx.resume(); };      // (asked for whatever the state says: it changes a moment after it is told to)
  A.init = function () {
    if (A.ok) { if (ctx.state !== 'running' && !held) ctx.resume(); A.load(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { return; }
    A.ctx = ctx; lite = !!(RP.touch || RP.R.qname === 'low'); if (lite) MAX = 24;
    var v = RP.settings.volume;
    bus.vol = gain(v * v, ctx.destination);                                    // squared: the slider then sounds even along its length
    var clip = ctx.createWaveShaper(), comp = ctx.createDynamicsCompressor(), trim; clip.curve = soft(); clip.connect(bus.vol);
    comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.18;
    comp.connect(gain(0.5, clip)); trim = gain(0.4, comp);
    bus.ears = lowpass(20000, trim); bus.ui = gain(1, trim);
    bus.fx = gain(1, bus.ears); bus.air = lowpass(20000, bus.ears); bus.amb = gain(1, bus.air); bus.music = gain(1, bus.ears);
    A.master = gain(MUSIC, bus.music);
    bus.send = gain(1); echoes();
    A.ok = true; A.load(); A.hold(held);
  };
  var MUSIC = 1;
  A.setVolume = function (v) { if (bus.vol) bus.vol.gain.setTargetAtTime(v * v, ctx.currentTime, 0.02); if (v > 0 && A.wanted) A.load(); };

  // ------------------------------------------------------------------ fetching and decoding
  // A click at a known moment opens every file: how late it comes out is what this browser's decoder has put in front.
  function decode(data, rate) {
    var C = window.OfflineAudioContext || window.webkitOfflineAudioContext, c;
    try { c = new C(1, 1, rate); } catch (e) { c = new C(1, 1, 44100); }       // (some take no rate below 44100)
    return new Promise(function (yes, no) { var p = c.decodeAudioData(data, yes, no); if (p && p.then) p.then(yes, no); });
  }
  function lay(buf, list, mark, loop) {
    var n = Math.min(buf.length, Math.round(buf.sampleRate * 0.5)), a = new Float32Array(n), i, at = 0, top = 0, k; buf.copyFromChannel(a, 0);
    for (i = 0; i < n; i++) if (Math.abs(a[i]) > top) { top = Math.abs(a[i]); at = i; }
    var off = at / buf.sampleRate - mark;
    for (k in list) TAB[k] = { buf: buf, at: list[k].map(function (v, j) { return j & 1 ? v : v + off; }), last: 0, loop: loop.indexOf(k) >= 0 };
  }
  var loading = null;
  A.load = function () {
    A.wanted = true; if (loading || !(RP.settings.volume > 0)) return loading;
    var get = function (f) { return fetch(FILES + f + '?v=' + VERSION).then(function (r) { if (!r.ok) throw new Error(f + ' ' + r.status); return r; }); };
    loading = get('sfx.json').then(function (r) { return r.json(); }).then(function (j) {
      notes = j.notes;
      return ['hi', 'own', 'lo'].reduce(function (was, id) {
        return was.then(function () { return get(id + '.mp3'); }).then(function (r) { return r.arrayBuffer(); }).then(function (d) { return decode(d, id === 'lo' ? 22050 : RP.touch || RP.R.qname === 'low' ? 32000 : 44100); }).then(function (b) { lay(b, j[id], j.mark, j.loops); });
      }, Promise.resolve());
    }).then(function () { A.ready = true; }).catch(function (e) { console.warn('Sound: ' + e.message); loading = null; });      // (the next press tries again)
    return loading;
  };

  // ------------------------------------------------------------------ the place: how what you hear rings on
  // an echo made in code: a few first reflections, then a thinning, darkening wash. [seconds, dies away in (s), pre-delay (s), darkness 0..1, first reflections (s, strength)]
  var PLACES = {
    open: [1.3, 1.5, 0.05, 0.75, [0.09, 0.3, 0.17, 0.25, 0.31, 0.15]], street: [1.1, 1, 0.012, 0.5, [0.021, 0.6, 0.043, 0.5, 0.078, 0.35, 0.13, 0.2]],
    room: [0.6, 0.45, 0.003, 0.55, [0.007, 0.7, 0.013, 0.6, 0.021, 0.5]], hall: [2, 1.9, 0.01, 0.45, [0.016, 0.6, 0.034, 0.5, 0.061, 0.4]]
  }, WET = { open: 0.55, street: 1, room: 0.9, hall: 1.15 };
  function impulse(q) {
    var sr = ctx.sampleRate, n = Math.round(q[0] * sr * (lite ? 0.7 : 1)), ch = lite ? 1 : 2, b = ctx.createBuffer(ch, n, sr);
    for (var c = 0; c < ch; c++) {
      var d = new Float32Array(n), y = 0, i0 = Math.round(q[2] * sr), i, t, k;
      for (i = i0; i < n; i++) { t = (i - i0) / sr; k = 1 - q[3] * Math.min(1, 0.35 + t / q[1]) * 0.95; y += ((Math.random() * 2 - 1) - y) * k; d[i] = y * Math.pow(10, -3 * t / q[1]) * Math.min(1, (n - i) / (0.1 * sr)) / Math.sqrt(k); }
      for (i = 0; i < q[4].length; i += 2) { k = Math.round((q[4][i] * (c ? 1.07 : 1)) * sr); for (t = 0; t < 40 && k + t < n; t++) d[k + t] += (Math.random() * 2 - 1) * q[4][i + 1] * 2.5 * Math.exp(-t / 12); }
      b.copyToChannel(d, c);
    }
    return b;
  }
  function echoes() { bus.rev = {}; for (var k in PLACES) { var c = ctx.createConvolver(); c.buffer = impulse(PLACES[k]); c.connect(bus.fx); bus.rev[k] = gain(k === A.place ? WET[k] : 0, c); bus.send.connect(bus.rev[k]); } }
  function feel(p) {
    var W = RP.W, x = p.pos.x, y = p.pos.y + 1.7, z = p.pos.z, q = W.indoor(x, y - 0.7, z), n = 0, i, now = 'open';
    if (q && q.name === 'villa') now = 'room';
    else {
      for (i = 0; i < 8; i++) if (W.ray(x, y, z, Math.sin(i * 0.7854), 0.04, Math.cos(i * 0.7854), 14)) n++;
      if (q || (n > 4 && W.ray(x, y, z, 0, 1, 0, 9))) now = 'hall'; else if (n > 3) now = 'street';
    }
    if (now !== A.place) { A.place = now; for (i in bus.rev) bus.rev[i].gain.setTargetAtTime(i === now ? WET[i] : 0, ctx.currentTime, 0.15); bus.air.frequency.setTargetAtTime(now === 'room' ? 1500 : now === 'hall' ? 6000 : 20000, ctx.currentTime, 0.25); }
  }

  // ------------------------------------------------------------------ voices
  function wall(pos, d, pull) { var k = Math.min(pull || 0.35, d * 0.5) / d; return !RP.W.los(L.x, L.y, L.z, pos.x + (L.x - pos.x) * k, pos.y + (L.y - pos.y) * k + 0.05, pos.z + (L.z - pos.z) * k); }
  function bright(s, pos, d, shut) { var f = 18000 / (1 + Math.pow(d / s.lpd, 1.5)); if (shut) f *= 0.25; if ((pos.x - L.x) * F.x + (pos.y - L.y) * F.y + (pos.z - L.z) * F.z < 0) f *= 0.75; return M.clamp(f, 320, 18000); }
  function put(node, x, y, z) { if (node.positionX) { node.positionX.value = x; node.positionY.value = y; node.positionZ.value = z; } else node.setPosition(x, y, z); }
  function room(prio, eff) {                                                    // too many at once: the least of them stops
    if (voices.length < MAX) return true; var w = null, i, v;
    for (i = 0; i < voices.length; i++) { v = voices[i]; if (v.prio <= prio && !v.loop && (!w || v.prio < w.prio || (v.prio === w.prio && v.eff < w.eff))) w = v; }
    if (!w || (w.prio === prio && w.eff > eff)) return false; stop(w, 0.008); return true;
  }
  function forget(v) { var i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); }
  function cut(v) { v.src.onended = null; v.src.disconnect(); v.g.disconnect(); if (v.lp) v.lp.disconnect(); if (v.pan) v.pan.disconnect(); if (v.send) v.send.disconnect(); }
  function stop(v, tau) {
    if (!v || v.gone) return; v.gone = true; forget(v); var t = ctx.currentTime; if (v.t0 > t + 0.01) { cut(v); return; }        // (still on its way: it never comes)
    v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, tau); try { v.src.stop(t + tau * 6); } catch (e) { cut(v); }
  }
  /* one sound. pos: where (none: it is you, or the interface). o: vol, rate, at (s from now), v (which variant), pull (m of
   * something solid it sits inside), loop */
  function start(name, pos, o) {
    var s = MIX[name], b = TAB[name]; if (!A.ok || held || !b) return null;
    o = o || NONE;
    var vol = s.vol * (o.vol == null ? 1 : o.vol), eff = vol, late = o.at || 0, d = 0, shut = false, f = 0, n = b.at.length / 2, i = o.v, rate, v, end;
    if (pos) {
      d = L.distanceTo(pos); if (d > s.max) return null;
      eff = vol * s.ref / (s.ref + s.roll * Math.max(0, d - s.ref)); if (eff < 0.0025 && !o.loop) return null;
      shut = d > 2 && wall(pos, d, o.pull); if (shut) { vol *= 0.55; eff *= 0.55; }
      f = bright(s, pos, d, shut); if (s.sos) late += d / 343;
    }
    if (!room(s.prio, eff)) return null;
    if (i == null) i = n < 2 ? 0 : (b.last + 1 + Math.floor(Math.random() * (n - 1))) % n; b.last = i;       // never the same one twice running
    rate = (o.rate || 1) * (1 + (Math.random() * 2 - 1) * s.jit);
    v = { name: name, v: i, src: ctx.createBufferSource(), g: gain(o.loop ? 0 : vol), prio: s.prio, eff: eff, loop: !!o.loop, shut: shut, t0: ctx.currentTime + late };
    v.src.buffer = b.buf; v.src.playbackRate.value = rate; end = v.g;
    if (pos) {
      v.lp = lowpass(f, v.g); v.src.connect(v.lp);
      v.pan = ctx.createPanner(); v.pan.panningModel = 'equalpower'; v.pan.distanceModel = 'inverse'; v.pan.refDistance = s.ref; v.pan.rolloffFactor = s.roll; v.pan.maxDistance = 10000; put(v.pan, pos.x, pos.y, pos.z); v.g.connect(v.pan); end = v.pan;
    } else v.src.connect(v.g);
    end.connect(bus[s.bus]); if (s.rev) { v.send = gain(s.rev * (1 + Math.min(1.5, d / 40)), bus.send); end.connect(v.send); }       // (the further off, the more of it is echo)
    if (o.loop) { v.src.loop = true; v.src.loopStart = b.at[i * 2]; v.src.loopEnd = b.at[i * 2] + b.at[i * 2 + 1]; v.src.start(v.t0, b.at[i * 2] + Math.random() * b.at[i * 2 + 1]); } else v.src.start(v.t0, b.at[i * 2], b.at[i * 2 + 1]);
    v.src.onended = function () { forget(v); cut(v); };
    voices.push(v); if (A.trace) A.trace(v, eff, pos ? d : null); return v;                 // (trace: for tests, what was played and how loud)
  }
  /* something that goes on: call it every frame it does (the key says which one it is); left out, it fades away.
   * o: vol, rate, slow (s it takes to follow), pull, v, dull (0..1: less bright) */
  function loop(key, name, pos, o) {
    var l = loops[key], s = MIX[name], t = ctx.currentTime, d = pos ? L.distanceTo(pos) : 0, w = s.vol * o.vol, slow = o.slow || 0.06;
    if (!l || l.name !== name || (o.v != null && l.v !== o.v)) { if (o.vol < 0.01 || d > s.max) return; if (l) stop(l, 0.05); l = start(name, pos, { rate: o.rate, loop: true, pull: o.pull, v: o.v }); if (!l) { delete loops[key]; return; } loops[key] = l; l.tick = Math.floor(Math.random() * 15); }
    if (d > s.max * 1.1) return;
    l.seen = frameNo;
    if (pos) { put(l.pan, pos.x, pos.y, pos.z); if ((frameNo + l.tick) % 15 === 0) l.shut = d > 2 && wall(pos, d, o.pull); if (l.shut) w *= 0.55; l.lp.frequency.setTargetAtTime(bright(s, pos, d, l.shut) * (1 - (o.dull || 0)), t, 0.1); }
    if (w !== l.w) { l.w = w; l.g.gain.setTargetAtTime(w, t, slow); }
    if (o.rate && o.rate !== l.r) { l.r = o.rate; l.src.playbackRate.setTargetAtTime(o.rate, t, 0.04); }
  }
  // a mission ends or starts over: what was sounding is gone with it
  A.clear = function () { voices.slice().forEach(function (v) { v.gone = true; cut(v); try { v.src.stop(); } catch (e) {} }); voices.length = 0; loops = {}; ears = hush = 0; tail = A.earsF = null; };

  // everything else gives way for a moment
  function duck(g, k, hold, back) { var t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(k, t, 0.012); g.gain.setTargetAtTime(1, t + hold, back); }
  var ears = 0, earsT = 1, earsAt = 0, hush = 0, tail = null;                   // ears: how deafened you are (1 to 0, from earsAt on), hush: how lately it was loud (the insects stop)

  // ------------------------------------------------------------------ guns
  var FAR = { pistol: 'light', revolver: 'light', smg: 'light', rifle: 'rifle', rifle2: 'rifle', mg: 'rifle', shotgun: 'heavy', shotgun2: 'heavy', sniper: 'heavy', gl: 'heavy', rl: 'heavy' };
  /* own: yours, all round you, with the place's answer started afresh by every shot, so a burst leaves one tail and not ten.
   * Somebody else's (by: whose): the near recording gives way to the far one between 18 and 90 m, and it comes late */
  A.shot = function (snd, pos, o) {
    if (!A.ok) return; o = o || NONE;
    var d, k, g = o.gain || 1, by = o.by, e;
    if (o.own) {
      start(o.suppressed ? 'own.quiet' : 'own.' + snd, null); if (o.suppressed) return;
      if (tail) stop(tail, 0.05); tail = start('tail.' + A.place, null, { at: 0.01, vol: MIX['own.' + snd].vol });
      duck(bus.amb, 0.4, 0.12, 0.5); duck(bus.music, 0.72, 0.1, 0.35); hush = 1; return;
    }
    if (o.suppressed) { start('gun.quiet', pos, { vol: g }); return; }
    d = L.distanceTo(pos); k = M.clamp((d - 18) / 72, 0, 1) * Math.PI / 2; if (d < 70) hush = 1;
    if (k < 1.55) start('gun.' + snd, pos, { vol: g * Math.cos(k) }); if (k > 0.05) start('far.' + FAR[snd], pos, { vol: g * Math.sin(k) });
    e = start('echo.' + A.place, pos, { vol: g, at: 0.015 }); if (by) { if (by.echo) stop(by.echo, 0.05); by.echo = e; }
  };
  A.dry = function (pos) { A.mech('dry', pos); };
  // hands and metal: dry, magOut, magIn, slide, bolt, shell, pump, open, close, pin, holster, brass, clink, swing, rustle
  var LOW = { brass: 0, clink: 0 };
  A.mech = function (kind, pos, vol) { if (!A.ok) return; if (pos) pos = _p.set(pos.x, pos.y + (LOW[kind] == null ? 1.2 : LOW[kind]), pos.z); start(kind, pos, vol ? { vol: vol } : null); };
  // a round goes by your head: the crack, before the shot itself is heard
  A.whiz = function (pos) { start('whiz', pos); };

  // ------------------------------------------------------------------ what things are made of
  var HIT = { paving: 'stone', asphalt: 'stone', basalt: 'stone', rubble: 'stone', stucco: 'plaster', aged: 'plaster', grass: 'dirt', gravel: 'dirt' }, STEP = { sand: 'gravel', dirt: 'earth', car: 'metal', wood: 'wood', metal: 'metal', grass: 'grass', gravel: 'gravel', water: 'water', cloth: 'cloth', leaf: 'grass' };
  var hits = [0, 0, 0];
  A.impact = function (mat, pos, k) {                                           // a round, or something thrown, against a surface
    if (!A.ok) return; var t = ctx.currentTime, n = 'hit.' + (HIT[mat] || mat); if (t - hits[0] < 0.03) return; hits.push(t); hits.shift();        // (a charge of shot is three hits, not nine)
    if (!MIX[n]) n = 'hit.stone'; start(n, pos, { vol: k || 1 });
    if (!k && (n === 'hit.stone' || n === 'hit.metal' || n === 'hit.car') && Math.random() < 0.13) start('rico', pos, { at: 0.02 });
  };
  A.glass = function (pos) { start('glass', pos); };
  A.punch = function (pos, kind) { start(kind || 'punch', pos); };              // punch, punch.hard, block, slash
  A.thud = function (pos, k) { start('thud', pos, { vol: k || 1 }); };          // somebody comes down hard
  A.splash = function (pos, k) { start('splash', pos, { vol: k || 1 }); };
  A.crash = function (pos, k) {                                                 // two cars, or one and a wall. (One knock is felt over several frames, and by both cars: it is heard once)
    if (!A.ok || ctx.currentTime < A.crashT + 0.12) return; A.crashT = ctx.currentTime; start(k > 1.1 ? 'crash' : 'bump', pos, { vol: M.clamp(0.45 + k * 0.5, 0, 1.25), pull: 2.6 });
  };
  A.crashT = -1;
  A.puff = function (pos) { start('puff', pos); };
  A.step = function (mat, pos, loud, boot) { if (!A.ok) return; var n = STEP[mat]; start('step.' + (n || (boot ? 'boot' : 'stone')), _p.set(pos.x, pos.y + 0.15, pos.z), { vol: loud == null ? 1 : loud }); };

  // ------------------------------------------------------------------ blasts
  A.explosion = function (pos, k) {
    if (!A.ok) return; k = k || 1; var d = L.distanceTo(pos), f = M.clamp((d - 60) / 140, 0, 1) * Math.PI / 2, near = M.clamp(1 - d / (9 + 7 * k), 0, 1);
    if (f < 1.55) start('boom', pos, { vol: Math.min(1.25, 0.7 + 0.3 * k) * Math.cos(f), rate: k > 1.5 ? 0.88 : 1 }); if (f > 0.05) start('boom.far', pos, { vol: Math.sin(f) });
    if (d < 120) { hush = 1; duck(bus.amb, 0.15, 0.5, 1.2); duck(bus.music, 0.35, 0.5, 1); }
    if (near > 0.05) { ears = Math.max(ears, 0.35 + 0.65 * near); earsT = 1.6 + 2.4 * near; earsAt = ctx.currentTime + d / 343 + 0.3; start('ring', null, { vol: near, at: d / 343 + 0.25 }); }       // (the blast itself is heard in full: then the ears close)
  };

  // ------------------------------------------------------------------ people
  var shoutT = 0, screamT = 0, ouchT = 0;
  function mouth(e) { return _q.set(e.pos.x, e.pos.y + (e.crouch ? 1 : 1.55), e.pos.z); }
  function voice(e, name, vol, at) { if (!e.tone) e.tone = 0.93 + Math.random() * 0.14; return start(name, mouth(e), { rate: e.tone, vol: vol || 1, at: at || 0 }); }       // (everybody keeps their own pitch)
  A.bark = function (g, key) { if (!A.ok) return; var t = ctx.currentTime; if ((key === 'spot' || key === 'again' || key === 'nadeIn') && t > shoutT) { shoutT = t + (key === 'spot' ? 1.5 : 7); voice(g, 'shout'); } };
  A.hurt = function (g) { if (!A.ok) return; var t = ctx.currentTime; if (t < (g.criedT || 0) || Math.random() < 0.35) return; g.criedT = t + 1.2; voice(g, 'hurt'); };
  RP.on('guardDown', function (g, info) {
    if (!A.ok || !g.pos) return; info = info || NONE; var easy = !!info.takedown;
    if (!easy && info.region !== 'head' && !info.explosion) voice(g, 'down');
    start('fall', _q.set(g.pos.x, g.pos.y + 0.2, g.pos.z), { at: easy ? 1.7 : 0.55, vol: easy ? 0.45 : 1 }); if (easy) start('rustle', _q, { vol: 2 });
  });
  RP.on('hurt', function (p, info) { if (!A.ok) return; var t = ctx.currentTime; start('ouch', null); if (t > ouchT) { ouchT = t + 0.9; start('mine', null, { at: 0.03 }); } });
  RP.on('playerDead', function () { if (!A.ok) return; ouchT = ctx.currentTime + 9; start('mine.down', null); start('fall', null, { at: 0.6 }); });
  A.radio = function () { if (!A.ok) return; start('radio.on', null); start('radio.off', null, { at: 1.7 }); };
  A.glint = function (pos) { start('ui.glint', pos); };
  A.ui = function (kind) { start('ui.' + kind, null); };
  var TOWERS = [[33, 30, -38], [1384, 23, -41]], alarm = false;                  // the cathedral's bell tower, the second town's
  A.alarm = function (on) { alarm = !!on; };

  // everybody's feet, by the walk itself: a foot comes down each time the walk passes 0 and .5
  function feet(e, vol, boot) {
    var ph = e.actor.phase, was = e.footPh; e.footPh = ph; if (was == null || (e.speed || 0) < 0.4) return;
    if (ph < was - 0.5 || (was < 0.5 && ph >= 0.5)) A.step(e.gmat || RP.W.ground(e.pos.x, e.pos.z, e.pos.y + 0.5, 0.5).mat, e.pos, vol, boot);
  }
  function people(dt, p) {
    var G = RP.G, i, e, sp;
    if (p.state === 'move' || p.state === 'cover') feet(p, p.stealth ? 0.35 : p.speed > 5 ? 1.3 : p.speed > 2.5 ? 1 : 0.8);
    else if (p.state === 'swim' && p.speed > 0.3) { p.strokeT = (p.strokeT || 0) - dt; if (p.strokeT <= 0) { p.strokeT = 1.05; start('stroke', p.pos); } }
    for (i = 0; i < G.guards.length; i++) { e = G.guards[i]; if (!e.alive || e.actor.rag || Math.abs(e.pos.x - L.x) > 34 || Math.abs(e.pos.z - L.z) > 34) { e.footPh = null; continue; } sp = e.speed; feet(e, sp > 3.6 ? 1.15 : sp > 2 ? 0.9 : 0.6, true); }
    for (i = 0; i < G.civilians.length; i++) {
      e = G.civilians[i]; if (Math.abs(e.pos.x - L.x) > 60 || Math.abs(e.pos.z - L.z) > 60) { e.footPh = null; continue; }
      if (e.state === 'flee' && !e.cried) { e.cried = true; if (ctx.currentTime > screamT) { screamT = ctx.currentTime + 2.5 + Math.random() * 3; voice(e, e.actor.sex === 'f' ? 'scream.w' : 'scream.m', 1, Math.random() * 0.4); } }
      if (Math.abs(e.pos.x - L.x) < 16 && Math.abs(e.pos.z - L.z) < 16) feet(e, e.speed > 3 ? 0.9 : 0.45);
    }
  }

  // ------------------------------------------------------------------ cars, the launch, the helicopter, rockets
  // each engine is four loops, one per stretch of revs; the two nearest the note it should be on are played, both on that note
  var REV = { city: [34, 175], spider: [45, 250], berlina: [40, 165], boat: [34, 120] }, GEARS = [0.28, 0.5, 0.74, 1.02], ids = 0;
  function engine(v, p, dt, own) {
    var top = v.ty.top, sp = Math.abs(v.v), r = REV[v.type], n = notes[v.type], e = v.eng, u, want, load, acc, i, w, dop = 1, d;
    if (!n) return; if (!e) e = v.eng = { id: ++ids, gear: 0, hz: r[0], load: 0, v: sp, dip: 0 };
    acc = dt > 0 ? (sp - e.v) / dt : 0; e.v = sp;
    if (v.ty.water) u = Math.pow(sp / top, 0.8) * 0.85 + 0.15 * (own ? Math.abs(RP.In.move.y) : 0.5);
    else {
      while (e.gear < 3 && sp > GEARS[e.gear] * top * 0.92) { e.gear++; e.dip = 0.16; }
      while (e.gear > 0 && sp < GEARS[e.gear] * top * 0.42) e.gear--;
      u = sp / (GEARS[e.gear] * top);
    }
    load = own ? Math.abs(RP.In.move.y) : M.clamp(0.35 + acc * 0.2, 0.15, 1); e.dip -= dt; if (e.dip > 0) load *= 0.2;
    e.load = M.damp(e.load, load, 9, dt); if (own && !v.ty.water && sp < 2) u = Math.max(u, 0.3 * e.load);      // (the clutch slips as it pulls away)
    want = r[0] + (r[1] - r[0]) * M.clamp(u, 0, 1.05); e.hz = M.damp(e.hz, want, 11, dt);
    _p.set(v.pos.x, v.pos.y + 0.6, v.pos.z);
    if (!own) { _q.copy(_p).sub(L); d = Math.max(1, _q.length()); var pv = p.vehicle ? p.vehicle : null, away = ((Math.sin(v.yaw) * v.v - (pv ? Math.sin(pv.yaw) * pv.v : 0)) * _q.x + (Math.cos(v.yaw) * v.v - (pv ? Math.cos(pv.yaw) * pv.v : 0)) * _q.z) / d; dop = 343 / (343 + M.clamp(away, -80, 80)); }
    for (i = 0; i < 2 && e.hz > n[i + 1]; i++);
    w = M.clamp(Math.log(e.hz / n[i]) / Math.log(n[i + 1] / n[i]), 0, 1) * Math.PI / 2; u = (0.5 + 0.5 * e.load) * (0.75 + 0.25 * M.clamp(u, 0, 1)) * (own ? 1.9 : 1.15);
    loop('e' + e.id + '.' + (i & 1), 'eng.' + v.type, _p, { v: i, vol: u * Math.cos(w), rate: e.hz * dop / n[i], pull: own ? 9 : 2.6, dull: 0.45 * (1 - e.load) });
    loop('e' + e.id + '.' + (i + 1 & 1), 'eng.' + v.type, _p, { v: i + 1, vol: u * Math.sin(w), rate: e.hz * dop / n[i + 1], pull: own ? 9 : 2.6, dull: 0.45 * (1 - e.load) });
    if (v.screech) loop('q' + e.id, 'squeal', _p, { vol: M.clamp(Math.abs(v.slip) * 2.2, 0.3, 1), rate: 0.88 + 0.3 * sp / top, pull: 2.6 });
    if (!own) return;
    if (v.ty.water) { if (sp > 0.8) loop('wash', 'wash', _p, { vol: M.clamp(sp / 12, 0.1, 1), rate: 0.85 + 0.3 * sp / top, slow: 0.2, pull: 9 }); }
    else if (sp > 1 && !v.air) loop('road', 'road', null, { vol: M.clamp(sp / 26, 0, 1), rate: 0.8 + 0.5 * sp / top, slow: 0.15 });
    if (sp > 7) loop('rush', 'rush', null, { vol: M.clamp((sp - 7) / 30, 0, 1) * (v.ty.open || v.ty.water ? 1 : 0.4), rate: 0.85 + 0.3 * sp / top, slow: 0.25 });
    if (v.rub > 0) { v.rub -= dt; loop('scrub', 'scrub', _p, { vol: M.clamp(sp / 14, 0.25, 1), rate: 0.85 + 0.3 * sp / top, pull: 9 }); }
  }
  var near = [];
  function traffic(dt, p) {
    var V = RP.Vehicles, i, v, h = RP.Heli && RP.Heli.h, pr = RP.Combat.projs; near.length = 0;
    for (i = 0; i < V.list.length; i++) { v = V.list[i]; if (v.dead || !(v.driver || v.traffic || v.crew)) continue; v.ear = v === p.vehicle ? -1 : L.distanceToSquared(v.pos); if (v.ear < 8100) near.push(v); }
    near.sort(function (a, b) { return a.ear - b.ear; });
    for (i = 0; i < Math.min(near.length, lite ? 2 : 4); i++) engine(near[i], p, dt, near[i] === p.vehicle);
    if (h && h.pos) loop('rotor', 'rotor', h.pos, { vol: 1, rate: h.state === 'down' ? 0.86 : 1 + 0.05 * Math.sin(RP.G.time * 0.7), slow: 0.3 });
    for (i = 0; i < pr.length; i++) if (pr[i].kind === 'rocket') loop('m' + (pr[i].sid || (pr[i].sid = ++ids)), 'motor', pr[i].p, { vol: 1 });
  }
  // a car's door (aboard.js, as it swings); getting in: a hand on the bodywork of an open car or a foot on the deck, and the starter
  // if it stood there cold, once he sits (t); getting out: the same again
  A.door = function (v, open) { start(open ? 'door.open' : 'door.shut', v.pos, { pull: 2.6 }); };
  A.getIn = function (v, cold, t) { if (!A.ok) return; if (v.ty.water) A.step('wood', v.pos, 1.2); else if (v.ty.open) { A.mech('rustle', v.pos, 3); A.step('cloth', v.pos, 2.2); } if (cold) start('starter', v.pos, { at: Math.max(0.1, (t || 0.5) - 0.25), pull: 2.6 }); };
  A.getOut = function (v) { if (!A.ok) return; if (v.ty.water) A.step('wood', v.pos, 1.2); else if (v.ty.open) { A.mech('rustle', v.pos, 3); A.step('cloth', v.pos, 2.2); } };
  A.horn = function (pos, len, twice, type) { if (!A.ok) return; var n = 'horn.' + (type || 'city'), v = len > 0.35 ? 1 : 0; start(n, pos, { v: v, pull: 2.6 }); if (twice) start(n, pos, { v: 0, at: v ? 1.3 : 0.32, pull: 2.6 }); };

  // ------------------------------------------------------------------ the place itself
  var scan = 0, green = 0, shore = new T.Vector3(), sea = 0, birdT = 6, bellT = 25;
  function look(p) {                                                             // a few times a second: how green it is round you, how near the water
    var C = RP.B.crowns || NONE, i, j, n = 0, ci = Math.floor(p.pos.x / 8), cj = Math.floor(p.pos.z / 8), m = RP.map, cz;
    for (i = -3; i < 4; i++) for (j = -3; j < 4; j++) if (C[(ci + i) + '|' + (cj + j)]) n++;
    green = M.clamp(n / 14, 0, 1); cz = m.coastZ(p.pos.x);
    shore.set(p.pos.x, 0, Math.max(cz, p.pos.z - 4)); sea = 1 / (1 + Math.pow(Math.hypot(Math.max(0, cz - p.pos.z), Math.max(0, p.pos.y - 2)) / 28, 1.6));
  }
  function around(dt, p) {
    var G = RP.G, night = !!G.night, m = G.mission, y = p.pos.y, calm, a, t = ctx.currentTime;
    hush = Math.max(0, hush - dt / 13); calm = 1 - M.smooth(hush * 1.6);         // (after shots the insects keep quiet for some ten seconds, then pick up again)
    loop('sea', 'bed.sea', null, { vol: 0.12 + 0.75 * sea, slow: 0.5 }); loop('surf', 'bed.surf', shore, { vol: 1, slow: 0.5 });
    loop('wind', 'bed.wind', null, { vol: M.clamp((y - 6) / 50, 0, 1) * 0.8 + 0.1, slow: 0.5 });
    if (night) loop('cricket', 'bed.cricket', null, { vol: calm * (0.35 + 0.65 * green), slow: 0.8 });
    else { loop('cicada', 'bed.cicada', null, { vol: calm * green * 0.9, slow: 0.8 }); loop('cicada2', 'bed.cicada2', null, { vol: calm * 0.35 * (0.3 + 0.7 * M.clamp(y / 40, 0, 1)), slow: 0.8 }); }
    if (p.pos.x < 190) loop('harbour', 'bed.harbour', _p.set(M.clamp(p.pos.x, -40, 60), 0.5, shore.z), { vol: 1, slow: 0.5 });
    if (m && m.id === 'villa' && RP.Alert.level === 0) loop('party', 'bed.party', _p.set(-168, 25.5, 48), { vol: 1, slow: 0.7, pull: 3 });
    if (alarm) { a = m && m.id === 'villa' ? [-170, 32, 27] : TOWERS[p.pos.x > 850 ? 1 : 0]; loop('alarm', 'alarm', _p.set(a[0], a[1], a[2]), { vol: 1, slow: 0.2, pull: 6 }); }
    if (!night && (birdT -= dt) < 0) {                                           // a gull by the water, swifts over the roofs
      birdT = 7 + Math.random() * 16; a = Math.random() * 6.28; if (calm > 0.6) start(sea > 0.35 && Math.random() < 0.6 ? 'gull' : 'swift', _p.set(L.x + Math.sin(a) * 38, L.y + 16 + Math.random() * 10, L.z + Math.cos(a) * 38));
    }
    if ((bellT -= dt) < 0) { bellT = 80 + Math.random() * 70; if (calm > 0.6 && !alarm) { a = TOWERS[p.pos.x > 850 ? 1 : 0]; _p.set(a[0], a[1], a[2]); start('bell', _p, { pull: 6 }); if (Math.random() < 0.6) start('bell', _p, { at: 1.9, pull: 6 }); } }
  }

  // ------------------------------------------------------------------ once a frame while playing
  // (me: the player seen in a film, js/cine.js, whose feet are heard; p is then only where the ear is)
  A.frame = function (dt, p, cam, me) {
    if (!A.ok || held) return;
    frameNo++;
    var Q = ctx.listener, t = ctx.currentTime, k, f, hurt;
    // you listen from between the camera and the head you are looking over: what is by the character is near, what is behind the camera behind
    F.set(0, 0, -1).applyQuaternion(cam.quaternion); _u.set(0, 1, 0).applyQuaternion(cam.quaternion);
    L.copy(cam.position); L.x += (p.pos.x - L.x) * 0.5; L.y += (p.pos.y + 1.6 - L.y) * 0.5; L.z += (p.pos.z - L.z) * 0.5;
    if (Q.positionX) { put(Q, L.x, L.y, L.z); Q.forwardX.value = F.x; Q.forwardY.value = F.y; Q.forwardZ.value = F.z; Q.upX.value = _u.x; Q.upY.value = _u.y; Q.upZ.value = _u.z; }
    else { Q.setPosition(L.x, L.y, L.z); Q.setOrientation(F.x, F.y, F.z, _u.x, _u.y, _u.z); }
    if ((scan -= dt) < 0) { scan = 0.4; feel(p); look(p); }
    people(dt, p); if (me) feet(me, 0.8); traffic(dt, p); around(dt, p);
    // deafened by a blast it comes back slowly; badly hurt, the world goes dull
    k = t < earsAt ? 0 : ears; if (k) ears = Math.max(0, ears - dt / earsT); hurt = p.alive ? M.clamp((28 - p.hp) / 28, 0, 1) : 0.8;
    f = Math.min(20000 * Math.pow(0.035, Math.pow(k, 0.7)), 20000 * Math.pow(0.16, hurt)); if (Math.abs(f - A.earsF) > 40 || A.earsF == null) { A.earsF = f; bus.ears.frequency.setTargetAtTime(f, t, 0.08); }
    for (k in loops) if (loops[k].seen !== frameNo) { stop(loops[k], 0.12); delete loops[k]; }
  };
  A._ = { voices: voices, bus: bus, tab: TAB, start: start, loops: function () { return loops; }, at: L };
})();
