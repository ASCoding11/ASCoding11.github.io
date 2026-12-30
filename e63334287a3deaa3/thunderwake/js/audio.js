/*
 * Sound (TW.Audio). Effects, voices and music are our own recordings made by tools/audio/ and packed several to a file:
 * assets/audio/<bank>.bin is small MP3s one after another, and audio.json says where each starts and how long it plays.
 *
 *   A.play(name, { vol, rate, delay })            in the player's ears        A.at(name, pos, { vol, k, rate })   out in the world
 *   A.loop(name) -> { set(vol, rate), stop() }    runs until stopped          A.loopAt(name, pos, vol)            the same, somewhere
 *   A.voice(line id, who) -> { dur, stop(), buf and t0 once it plays (js/speech.js) }      a spoken line (js/story.js) A.bank(name)                        fetch a bank ahead of time
 *   A.music(name | null, fade) · A.heat(0..1): how much of the track's fighting layer is heard (fight, serpent)
 *   A.space('cave' | 'sea' | 'room' | 'hall' | 'fog')
 *   A.step(1..10): the nine steps at the end, one drum and one note of the tune each; the tenth note is the one that comes home
 *
 * The music: menu, feast, fight*, clay, tide, fog, sneak, reception, thrym, ride, ice, serpent*, steps (plays once), stepsBed (what goes under
 * A.step), after. * has a fighting layer.
 */
(function () {
  'use strict';
  var M = TW.M, T3 = THREE, A = TW.Audio = { ok: false, ready: false }, url = 'assets/audio/', V = '?v=' + TW.ASSET_V, ctx, master, comp, bus = {}, rev = {}, idx = null, banks = {}, bufs = {}, loops = [], lp = new T3.Vector3(), lr = new T3.Vector3(), held = false, live = 0, last = {}, duck = 1, mus = null, heat = 0, want = null, sp = 'cave';
  A.init = function () {
    if (ctx) { if (ctx.state === 'suspended' && !held) ctx.resume(); return; } var C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { ctx = new C({ latencyHint: 'interactive' }); } catch (e) { return; }
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -15; comp.knee.value = 14; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .2; master = ctx.createGain(); master.connect(comp);
    // the last thing before the speakers: nothing changes below .8, and what would have gone over the top (several explosions at once) is rounded off instead of cut
    var half = ctx.createGain(), top = ctx.createWaveShaper(), cv = new Float32Array(4097); for (var q = 0; q < 4097; q++) { var u = q / 1024 - 2, a = Math.abs(u); cv[q] = a <= .8 ? u : (u < 0 ? -1 : 1) * (.8 + .19 * Math.tanh((a - .8) / .19)); } half.gain.value = .5; top.curve = cv; comp.connect(half); half.connect(top); top.connect(ctx.destination);
    ['sfx', 'voice', 'music', 'amb'].forEach(function (b) { bus[b] = ctx.createGain(); bus[b].connect(master); });
    // the places: a cave or a mound of rock, a bay under open sky, a small house, a timber hall full of people, fog that gives back nothing but the low end
    [['cave', 2.6, 2.1, .012, 2600], ['sea', 1.7, 3.4, .11, 1700], ['room', .55, 3, .004, 4200], ['hall', 1.25, 2.6, .014, 2700], ['fog', 2.4, 1.6, .05, 750]].forEach(function (r) { var c = ctx.createConvolver(), g = ctx.createGain(); c.buffer = impulse(r[1], r[2], r[3], r[4]); g.gain.value = 0; g.connect(c); c.connect(master); rev[r[0]] = g; }); A.send = ctx.createGain(); for (var k in rev) A.send.connect(rev[k]); A.space(sp); A.setVolume(); A.ok = true; if (held) ctx.suspend();
    fetch(url + 'audio.json' + V).then(function (r) { return r.json(); }).then(function (j) { idx = j; if (want) { var w = want; want = null; A.music(w[0], w[1]); } return A.bank('sfx'); }).then(function () { A.ready = true; }).catch(function (e) { console.warn('sound', e); });
  };
  function impulse(len, pw, pre, lpf) { var n = Math.floor(ctx.sampleRate * len), b = ctx.createBuffer(2, n, ctx.sampleRate); for (var c = 0; c < 2; c++) { var d = b.getChannelData(c), y = 0, p = Math.floor(pre * ctx.sampleRate); for (var i = p; i < n; i++) { var u = (i - p) / (n - p), f = lpf * (1 - .75 * u) + 200, k = 1 - Math.exp(-6.283 * f / ctx.sampleRate); y += ((Math.random() * 2 - 1) - y) * k; d[i] = y * Math.pow(1 - u, pw) * 1.6; } } return b; }
  A.space = function (s) { sp = s; if (!ctx) return; for (var k in rev) rev[k].gain.setTargetAtTime(k === s ? { cave: .5, sea: .34, room: .3, hall: .4, fog: .5 }[k] : 0, ctx.currentTime, .3); };
  A.setVolume = function () { if (!ctx) return; var s = TW.settings, t = ctx.currentTime, q = function (n, v) { n.gain.setTargetAtTime(v * v, t, .03); }; q(master, s.volume * 1.02); q(bus.music, s.music * .92); q(bus.voice, s.voice * 1.15); };
  A.hold = function (on) { held = !!on; if (!ctx) return; if (held) ctx.suspend(); else ctx.resume(); };

  // ---------------------------------------------------------------- banks: one fetch, many sounds, each unpacked when first wanted
  A.bank = function (n) { if (banks[n]) return banks[n].p; var b = banks[n] = { data: null }; return b.p = fetch(url + n + '.bin' + V).then(function (r) { if (!r.ok) throw new Error(n + ' ' + r.status); return r.arrayBuffer(); }).then(function (a) { b.data = a; if (n === 'sfx') return Promise.all(Object.keys(idx.sfx).map(function (k) { return decode('sfx', k); })); }); };
  function decode(bank, id) { var key = bank + '/' + id; if (bufs[key]) return bufs[key].p; var e = idx[bank] && idx[bank][id], b = banks[bank], h = bufs[key] = { buf: null }; if (!e || !b || !b.data) { delete bufs[key]; return Promise.resolve(null); } return h.p = new Promise(function (ok) { ctx.decodeAudioData(b.data.slice(e[0], e[0] + e[1]), function (x) { h.buf = x; ok(x); }, function () { ok(null); }); }); }
  function get(id) { var h = bufs['sfx/' + id]; return h && h.buf; }
  function note(id, buf, vol, rate, delay, out, wet, loop) { var s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(out); if (wet) { var w = ctx.createGain(); w.gain.value = wet; g.connect(w); w.connect(A.send); s._w = w; } if (loop) { var e = idx.sfx[id]; s.loop = true; s.loopStart = e[3] || 0; s.loopEnd = e[4] || buf.duration; } s.start(ctx.currentTime + (delay || 0), loop ? s.loopStart : 0); live++; s.onended = function () { live--; try { g.disconnect(); if (s._w) s._w.disconnect(); if (s._p) s._p.disconnect(); } catch (e) {} }; s._g = g; return s; }
  // many of a sound have a few takes: name, name_2, name_3
  var AKA = { bow: 'arrow', wallBreak: 'woodCrash', ropeNet: 'net', whooshS: 'whoosh', step_wood: 'stepW', step_stone: 'stepS', step_snow: 'stepN', step_shingle: 'stepH', step_water: 'stepA', step_earth: 'stepG' };                                        // other names for the same thing
  function take(n) { var e = idx && idx.sfx, k = 1; if (!e) return null; if (!e[n] && AKA[n]) n = AKA[n]; if (!e[n]) return null; while (e[n + '_' + (k + 1)]) k++; if (k === 1) return n; var i = 1 + Math.floor(Math.random() * k); if (i === last[n + '#']) i = i % k + 1; last[n + '#'] = i; return i === 1 ? n : n + '_' + i; }
  function ok(n, gap) { if (!A.ready || held || live > 46) return false; var t = ctx.currentTime; if (last[n] && t - last[n] < gap) return false; last[n] = t; return true; }
  A.play = function (n, o) { o = o || {}; if (TW.G.skipping || !ok(n, .03)) return null; var id = take(n), b = id && get(id); if (!b) { miss(n); return null; } return note(id, b, (o.vol == null ? 1 : o.vol) * (idx.sfx[id][5] || 1), o.rate || 1, o.delay, bus.sfx, wetOf(n)); };
  function wetOf(n) { return /^(ui|goal|save|fail|empty|drawn|sip)/.test(n) ? 0 : /^(boom|bolt|thunder|slam|raise|heavy|wood[BC]|iceCrack|wave|horn|serpent|step9|bowNote)/.test(n) ? .6 : .3; }
  A.at = function (n, p, o) {
    o = o || {}; if (!A.ready || held || !p) return null; var dx = p.x - lp.x, dy = p.y - lp.y, dz = p.z - lp.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), ref = o.k ? 7 * o.k : 5, g = ref / (ref + Math.max(0, d - 2)); g *= g > .5 ? 1 : .6 + .8 * g; if (g * (o.vol == null ? 1 : o.vol) < .012 || !ok(n + '@', .02)) return null; var id = take(n), b = id && get(id); if (!b) { miss(n); return null; }
    var pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null, f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = M.clamp(17000 * Math.exp(-d / 95), 500, 17000); f.connect(pan || bus.sfx); if (pan) { pan.pan.value = d < .5 ? 0 : M.clamp((dx * lr.x + dy * lr.y + dz * lr.z) / d * .85, -.85, .85); pan.connect(bus.sfx); }
    var s = note(id, b, (o.vol == null ? 1 : o.vol) * g * (idx.sfx[id][5] || 1), (o.rate || 1), Math.min(1.2, d / 343 * .8), f, .35 + M.sat(d / 60) * .5); s._p = pan || f; return s;
  };
  var missed = {}; function miss(n) { if (missed[n] || !idx) return; missed[n] = 1; if (TW.test) console.log('no sound: ' + n); }

  // ---------------------------------------------------------------- things that go on
  A.loop = function (n, o) { o = o || {}; var L = { n: n, vol: 0, rate: 1, v: 0, r: 1, src: null, pos: o.pos || null, bus: o.bus || 'sfx', set: function (v, r) { L.vol = v; if (r) L.rate = r; }, stop: function () { L.dead = true; } }; loops.push(L); return L; };
  A.loopAt = function (n, pos, v) { var L = A.loop(n, { pos: pos }); L.vol = v == null ? 1 : v; return L; };
  function stepLoops(dt) {
    for (var i = loops.length - 1; i >= 0; i--) {
      var L = loops[i], v = L.dead ? 0 : L.vol; if (L.pos) { var d = Math.hypot(L.pos.x - lp.x, L.pos.y - lp.y, L.pos.z - lp.z), g = 5 / (5 + Math.max(0, d - 2)); v *= g * g * 1.2; } L.v = M.damp(L.v, v, L.dead ? 7 : 9, dt); L.r = M.damp(L.r, L.rate, 9, dt);
      if (L.v > .004 && !L.src) { var b = get(L.n); if (b) { L.src = note(L.n, b, 0, L.r, 0, bus[L.bus], L.bus === 'amb' ? 0 : .12, true); if (L.pos && ctx.createStereoPanner) { L.pan = ctx.createStereoPanner(); L.src._g.disconnect(); L.src._g.connect(L.pan); L.pan.connect(bus[L.bus]); } } else miss(L.n); }
      if (L.src) { L.src._g.gain.setTargetAtTime(L.v * (idx.sfx[L.n][5] || 1), ctx.currentTime, .025); L.src.playbackRate.setTargetAtTime(L.r, ctx.currentTime, .025); if (L.pan) { var q = Math.max(1, d); L.pan.pan.setTargetAtTime(M.clamp(((L.pos.x - lp.x) * lr.x + (L.pos.z - lp.z) * lr.z) / q * .8, -.8, .8), ctx.currentTime, .05); } if (L.v < .003) { try { L.src.stop(); } catch (e) {} L.src = null; L.pan = null; } } if (L.dead && !L.src) loops.splice(i, 1);
    }
  }

  // ---------------------------------------------------------------- voices: in the same room, out of the sea (the drowned), shouted from far off, or under a wedding veil
  A.time = function () { return ctx ? ctx.currentTime - (ctx.outputLatency || 0) : 0; };      // (what is heard now; a voice's own beginning is h.t0)
  var how = {}; A.through = function (who, w) { how[who] = w; };
  A.voice = function (id, who) {
    var bank = 'vo' + (/^c(\d)/.test(id) ? RegExp.$1 : 'x'), e = idx && idx[bank] && idx[bank][id]; if (!e || !A.ok || held) return null; var h = { dur: e[2], src: null, dead: false, stop: function () { h.dead = true; if (h.src) { try { h.src.stop(); } catch (x) {} } } };
    A.bank(bank).then(function () { return decode(bank, id); }).then(function (b) { delete bufs[bank + '/' + id]; if (!b || h.dead) return; var s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; h.src = s; g.gain.value = 1; var w = how[who] || (who === 'drown' ? 'sea' : 'room'); chain(w, s, g); g.connect(bus.voice); var sd = ctx.createGain(); sd.gain.value = w === 'sea' ? 1.1 : w === 'far' ? .7 : .22; g.connect(sd); sd.connect(A.send); s.start(); h.buf = b; h.t0 = ctx.currentTime; s.onended = function () { g.disconnect(); sd.disconnect(); }; }).catch(function () {}); return h;
  };
  function chain(w, s, g) { var l = []; function f(t, fr, q, db) { var x = ctx.createBiquadFilter(); x.type = t; x.frequency.value = fr; if (q) x.Q.value = q; if (db) x.gain.value = db; l.push(x); } if (w === 'sea') { f('highpass', 140, .7); f('peaking', 430, 1.6, 6); f('lowpass', 1500, .9); f('lowpass', 2400, .7); } else if (w === 'far') { f('highpass', 320, .7); f('peaking', 1200, 1, 3); f('lowpass', 2600, .7); } else if (w === 'veil') { f('peaking', 350, 1, 2); f('lowpass', 3000, .7); } else f('peaking', 3000, .8, 1.5); var n = s; l.forEach(function (x) { n.connect(x); n = x; }); n.connect(g); }

  // ---------------------------------------------------------------- music: a track is a loop, some with a second loop on top for the fighting
  A.music = function (n, fade) {
    if (n) n = n.replace(/^mu_/, ''); fade = fade == null ? 1.6 : fade; if (!idx) { want = [n, fade]; return; } if (mus && mus.n === n) return; if (mus) { var o = mus; o.dead = true; o.g.gain.setTargetAtTime(0, ctx.currentTime, fade / 3); setTimeout(function () { o.src.forEach(function (s) { try { s.stop(); } catch (e) {} }); o.g.disconnect(); }, fade * 1000 + 600); mus = null; } if (!n || !idx.music[n]) return;
    var m = mus = { n: n, g: ctx.createGain(), hot: ctx.createGain(), src: [], dead: false }; m.g.gain.value = 0; m.g.connect(bus.music); m.hot.gain.value = heat; m.hot.connect(m.g); var e = idx.music[n]; Promise.all(e.files.map(track)).then(function (b) { if (m.dead || !b[0]) return; var t = ctx.currentTime + .06; b.forEach(function (x, i) { if (!x) return; var s = ctx.createBufferSource(); s.buffer = x; s.loop = !e.once; s.loopStart = e.a; s.loopEnd = e.b; s.connect(i ? m.hot : m.g); s.start(t, e.from || 0); m.src.push(s); }); m.g.gain.setTargetAtTime(e.vol || 1, t, Math.max(.02, fade / 3)); });
  };
  var tr = {}; function track(f) { if (tr[f]) return tr[f]; for (var k in tr) if (Object.keys(tr).length > 3) { delete tr[k]; break; } return tr[f] = fetch(url + f + V).then(function (r) { return r.arrayBuffer(); }).then(function (a) { var O = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = ctx; try { c = new O(2, 32, 32000); } catch (e) {} return new Promise(function (ok) { c.decodeAudioData(a, ok, function () { ok(null); }); }); }).catch(function () { return null; }); }
  A.preload = function (n) { if (idx && idx.music[n]) idx.music[n].files.forEach(track); }; A.heat = function (k) { heat = k; };

  // ---------------------------------------------------------------- the last walk: the tune, one note to a step, each fainter; and then the one it has been waiting for
  var NINE = [-5, 2, 0, 4, 2, -3, -2, 0, -3, -5];                                   // half tones from the G that was bowed
  A.step = function (k) {
    k = Math.max(1, Math.min(10, k | 0)); var n = Math.pow(2, NINE[k - 1] / 12), v = k > 9 ? .8 : 1 - .06 * (k - 1); last.step9 = last.bowNote = 0; A.play('step9', { vol: v, rate: k > 9 ? 1 : 1 - .014 * (k - 1) }); A.play('bowNote', { vol: v * .8, rate: n, delay: .03 });
    if (k > 9) [7, 12, 16].forEach(function (h, i) { last.bowNote = 0; A.play('bowNote', { vol: .42 - .06 * i, rate: n * Math.pow(2, h / 12), delay: .25 + i * .3 }); });
  };

  // ---------------------------------------------------------------- every frame
  A.frame = function (real) {
    if (!A.ok) return; var c = TW.R.camera; lp.copy(c.position); lr.set(1, 0, 0).applyQuaternion(c.quaternion); duck = M.damp(duck, TW.talking ? .52 : 1, 5, real); var t = ctx.currentTime, slow = TW.G.scale < .8 && !TW.G.paused ? .55 : 1; bus.music.gain.setTargetAtTime(Math.pow(TW.settings.music * .92, 2) * duck, t, .05); bus.sfx.gain.setTargetAtTime((TW.talking ? .8 : 1) * slow, t, .06); bus.amb.gain.setTargetAtTime(TW.talking ? .7 : 1, t, .08); if (mus) mus.hot.gain.setTargetAtTime(heat, t, .5); if (A.ready) stepLoops(real);
  };
  A.clear = function () { loops.forEach(function (l) { l.dead = true; if (l.src) { try { l.src.stop(); } catch (e) {} l.src = null; } }); loops.length = 0; how = {}; heat = 0; };
  A.info = function () { return { ok: A.ok, ready: A.ready, state: ctx && ctx.state, live: live, loops: loops.map(function (l) { return l.n + ' ' + l.v.toFixed(2); }), music: mus && mus.n, missed: Object.keys(missed) }; };
})();
