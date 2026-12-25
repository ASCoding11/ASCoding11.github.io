/*
 * Sound (SR.Audio). Effects, voices and music are our own recordings made by tools/audio/ and packed several to a file:
 * assets/audio/<bank>.bin is small MP3s one after another, and audio.json says where each starts and how long it plays.
 *
 *   A.play(name, { vol, rate, delay })            in the player's ears        A.at(name, pos, { vol, k, rate })   out in the world
 *   A.loop(name) -> { set(vol, rate), stop() }    runs until stopped          A.loopAt(name, pos, vol)            the same, somewhere
 *   A.voice(line id, who) -> { dur, stop() }      a spoken line (js/story.js) A.bank(name)                        fetch a bank ahead of time
 *   A.music(name | null, fade) · A.heat(0..1): how much of the track's fighting layer is heard · A.space('cave' | 'sea' | 'room')
 */
(function () {
  'use strict';
  var M = SR.M, T3 = THREE, A = SR.Audio = { ok: false, ready: false }, url = 'assets/audio/', V = '?v=' + SR.ASSET_V, ctx, master, comp, dip, bus = {}, rev = {}, idx = null, banks = {}, bufs = {}, loops = [], lp = new T3.Vector3(), lr = new T3.Vector3(), held = false, live = 0, last = {}, duck = 1, mus = null, heat = 0, want = null, sp = 'cave', MUS = 1.1;
  A.init = function () {
    if (ctx) { if (ctx.state !== 'running' && ctx.state !== 'closed' && !held) ctx.resume(); return; } var C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { ctx = new C({ latencyHint: 'interactive' }); } catch (e) { return; }
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.knee.value = 10; comp.ratio.value = 3.5; comp.attack.value = .004; comp.release.value = .2; master = ctx.createGain(); master.connect(comp);
    // the last thing before the speakers: nothing changes below .8, and what would have gone over the top (several explosions at once) is rounded off instead of cut
    var half = ctx.createGain(), top = ctx.createWaveShaper(), cv = new Float32Array(4097); for (var q = 0; q < 4097; q++) { var u = q / 1024 - 2, a = Math.abs(u); cv[q] = a <= .8 ? u : (u < 0 ? -1 : 1) * (.8 + .19 * Math.tanh((a - .8) / .19)); } half.gain.value = .5; top.curve = cv; comp.connect(half); half.connect(top); top.connect(ctx.destination);
    // while somebody speaks everything else gives way, most of all where speech is made out (dip)
    dip = ctx.createBiquadFilter(); dip.type = 'peaking'; dip.frequency.value = 1900; dip.Q.value = .6; dip.gain.value = 0; dip.connect(master);
    ['sfx', 'voice', 'music', 'amb'].forEach(function (b) { bus[b] = ctx.createGain(); bus[b].connect(b === 'voice' ? master : dip); });
    // the places: a mine full of water, a harbour under open sky, a room
    [['cave', 2.6, 2.1, .012, 2600], ['sea', 1.7, 3.4, .11, 1700], ['room', .55, 3, .004, 4200]].forEach(function (r) { var c = ctx.createConvolver(), g = ctx.createGain(); c.buffer = impulse(r[1], r[2], r[3], r[4]); g.gain.value = 0; g.connect(c); c.connect(master); rev[r[0]] = g; }); A.send = ctx.createGain(); for (var k in rev) A.send.connect(rev[k]); A.space(sp); A.setVolume(); A.ok = true; if (held) ctx.suspend();
    fetch(url + 'audio.json' + V).then(function (r) { return r.json(); }).then(function (j) { idx = j; if (want) { var w = want; want = null; A.music(w[0], w[1]); } return A.bank('sfx'); }).then(function () { A.ready = true; }).catch(function (e) { console.warn('sound', e); });
  };
  function impulse(len, pw, pre, lpf) { var n = Math.floor(ctx.sampleRate * len), b = ctx.createBuffer(2, n, ctx.sampleRate); for (var c = 0; c < 2; c++) { var d = b.getChannelData(c), y = 0, p = Math.floor(pre * ctx.sampleRate); for (var i = p; i < n; i++) { var u = (i - p) / (n - p), f = lpf * (1 - .75 * u) + 200, k = 1 - Math.exp(-6.283 * f / ctx.sampleRate); y += ((Math.random() * 2 - 1) - y) * k; d[i] = y * Math.pow(1 - u, pw) * 1.6; } } return b; }
  A.space = function (s) { sp = s; if (!ctx) return; for (var k in rev) rev[k].gain.setTargetAtTime(k === s ? { cave: .5, sea: .34, room: .3 }[k] : 0, ctx.currentTime, .3); };
  A.setVolume = function () { if (!ctx) return; var s = SR.settings, t = ctx.currentTime, q = function (n, v) { n.gain.setTargetAtTime(v * v, t, .03); }; q(master, s.volume * 1.02); q(bus.music, s.music * MUS); bus.music.gain._to = undefined; q(bus.voice, s.voice * 1.15); };
  A.hold = function (on) { held = !!on; if (!ctx) return; if (held) ctx.suspend(); else ctx.resume(); };

  // ---------------------------------------------------------------- banks: one fetch, many sounds, each unpacked when first wanted
  A.bank = function (n) { if (banks[n]) return banks[n].p; var b = banks[n] = { data: null }; return b.p = fetch(url + n + '.bin' + V).then(function (r) { if (!r.ok) throw new Error(n + ' ' + r.status); return r.arrayBuffer(); }).then(function (a) { b.data = a; if (n === 'sfx') return Promise.all(Object.keys(idx.sfx).map(function (k) { return decode('sfx', k); })); }); };
  function decode(bank, id) { var key = bank + '/' + id; if (bufs[key]) return bufs[key].p; var e = idx[bank] && idx[bank][id], b = banks[bank], h = bufs[key] = { buf: null }; if (!e || !b || !b.data) { delete bufs[key]; return Promise.resolve(null); } return h.p = new Promise(function (ok) { ctx.decodeAudioData(b.data.slice(e[0], e[0] + e[1]), function (x) { h.buf = x; ok(x); }, function () { ok(null); }); }); }
  function get(id) { var h = bufs['sfx/' + id]; return h && h.buf; }
  function note(id, buf, vol, rate, delay, out, wet, loop) { var s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.playbackRate.value = isFinite(rate) ? rate : 1; g.gain.value = isFinite(vol) ? vol : 0; s.connect(g); g.connect(out); if (wet) { var w = ctx.createGain(); w.gain.value = wet; g.connect(w); w.connect(A.send); s._w = w; } if (loop) { var e = idx.sfx[id]; s.loop = true; s.loopStart = e[3] || 0; s.loopEnd = e[4] || buf.duration; } s.start(ctx.currentTime + (delay || 0), loop ? s.loopStart : 0); live++; s.onended = function () { live--; try { g.disconnect(); if (s._w) s._w.disconnect(); if (s._p) s._p.disconnect(); } catch (e) {} }; s._g = g; return s; }
  // many of a sound have a few takes: name, name_2, name_3
  function take(n) { var e = idx && idx.sfx, k = 1; if (!e) return null; if (!e[n]) return null; while (e[n + '_' + (k + 1)]) k++; if (k === 1) return n; var i = 1 + Math.floor(Math.random() * k); if (i === last[n + '#']) i = i % k + 1; last[n + '#'] = i; return i === 1 ? n : n + '_' + i; }
  function ok(n, gap) { if (!A.ready || held || live > 46) return false; var t = ctx.currentTime; if (last[n] && t - last[n] < gap) return false; last[n] = t; return true; }
  A.play = function (n, o) { o = o || {}; if (!ok(n, .03)) return null; var id = take(n), b = id && get(id); if (!b) { miss(n); return null; } return note(id, b, (o.vol == null ? 1 : o.vol) * (idx.sfx[id][5] || 1), o.rate || 1, o.delay, bus.sfx, wetOf(n)); };
  function wetOf(n) { return /^(ui|lock|paint|empty|goal|coil$)/.test(n) ? 0 : /^(boom|thunder|slam|ram|sonic|heavy|beam|whistle)/.test(n) ? .6 : .3; }
  A.at = function (n, p, o) {
    o = o || {}; if (!A.ready || held || !p) return null; var dx = p.x - lp.x, dy = p.y - lp.y, dz = p.z - lp.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), ref = o.k ? 7 * o.k : 5, g = ref / (ref + Math.max(0, d - 2)); g *= g > .5 ? 1 : .6 + .8 * g; if (!(g * (o.vol == null ? 1 : o.vol) >= .012) || !ok(n + '@', .02)) return null; var id = take(n), b = id && get(id); if (!b) { miss(n); return null; }
    var pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null, f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = M.clamp(17000 * Math.exp(-d / 95), 500, 17000); f.connect(pan || bus.sfx); if (pan) { pan.pan.value = d < .5 ? 0 : M.clamp((dx * lr.x + dy * lr.y + dz * lr.z) / d * .85, -.85, .85); pan.connect(bus.sfx); }
    var s = note(id, b, (o.vol == null ? 1 : o.vol) * g * (idx.sfx[id][5] || 1), (o.rate || 1), Math.min(1.2, d / 343 * .8), f, .35 + M.sat(d / 60) * .5); s._p = pan || f; return s;
  };
  var missed = {}; function miss(n) { if (missed[n] || !idx) return; missed[n] = 1; if (SR.test) console.log('no sound: ' + n); }

  // a volume, a pitch or a side that follows something: told to the sound card only when it has really moved (every call waits for the sound's own thread).
  // The browser throws at a number that is none, and a sound is never worth a picture: such a one is passed over, here and in note()
  function to(p, v, sec) { if (!isFinite(v)) return; if (p._to !== undefined && Math.abs(v - p._to) <= .006 * Math.max(.05, Math.abs(v))) return; p._to = v; p.setTargetAtTime(v, ctx.currentTime, sec); }

  // ---------------------------------------------------------------- things that go on
  A.loop = function (n, o) { o = o || {}; var L = { n: n, vol: 0, rate: 1, v: 0, r: 1, src: null, pos: o.pos || null, bus: o.bus || 'sfx', set: function (v, r) { L.vol = v; if (r) L.rate = r; }, stop: function () { L.dead = true; } }; loops.push(L); return L; };
  A.loopAt = function (n, pos, v) { var L = A.loop(n, { pos: pos }); L.vol = v == null ? 1 : v; return L; };
  function stepLoops(dt) {
    for (var i = loops.length - 1; i >= 0; i--) {
      var L = loops[i], v = L.dead ? 0 : L.vol; if (L.pos) { var d = Math.hypot(L.pos.x - lp.x, L.pos.y - lp.y, L.pos.z - lp.z), g = 5 / (5 + Math.max(0, d - 2)); v *= g * g * 1.2; } if (!(v >= 0)) v = 0; L.v = M.damp(L.v, v, L.dead ? 7 : 9, dt); L.r = M.damp(L.r, isFinite(L.rate) ? L.rate : 1, 9, dt);
      if (L.v > .004 && !L.src) { var b = get(L.n); if (b) { L.src = note(L.n, b, 0, L.r, 0, bus[L.bus], L.bus === 'amb' ? 0 : .12, true); if (L.pos && ctx.createStereoPanner) { L.pan = ctx.createStereoPanner(); L.src._g.disconnect(); L.src._g.connect(L.pan); L.pan.connect(bus[L.bus]); } } else miss(L.n); }
      if (L.src) { to(L.src._g.gain, L.v * (idx.sfx[L.n][5] || 1), .025); to(L.src.playbackRate, L.r, .025); if (L.pan) { var q = Math.max(1, d); to(L.pan.pan, M.clamp(((L.pos.x - lp.x) * lr.x + (L.pos.z - lp.z) * lr.z) / q * .8, -.8, .8), .05); } if (L.v < .003) { try { L.src.stop(); } catch (e) {} L.src = null; L.pan = null; } } if (L.dead && !L.src) loops.splice(i, 1);
    }
  }

  // ---------------------------------------------------------------- voices. Down a speaking pipe, inside a helmet, or in the same room
  var how = {}; A.through = function (who, w) { how[who] = w; }; SR.on('levelClear', function () { how = {}; });
  A.voice = function (id, who) {
    var bank = 'vo' + (/^c(\d)/.test(id) ? RegExp.$1 : 'x'), e = idx && idx[bank] && idx[bank][id]; if (!e || !A.ok || held) return null; var h = { dur: e[2], src: null, dead: false, at: null, time: function () { return h.at == null ? null : ctx.currentTime - h.at - (ctx.outputLatency || 0); }, stop: function () { h.dead = true; if (h.src) { try { h.src.stop(); } catch (x) {} } } };
    A.bank(bank).then(function () { return decode(bank, id); }).then(function (b) { delete bufs[bank + '/' + id]; if (!b || h.dead) return; var s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; h.src = s; var w = how[who] || (who === 'tern' ? 'helm' : who === 'horn' ? 'pipe' : 'room'); g.gain.value = w === 'helm' ? 1.3 : 1; chain(w, s, g); g.connect(bus.voice); var sd = ctx.createGain(); sd.gain.value = w === 'horn' ? .7 : w === 'pipe' ? .3 : w === 'helm' ? .02 : .22; g.connect(sd); sd.connect(A.send); s.start(); h.at = ctx.currentTime; s.onended = function () { g.disconnect(); sd.disconnect(); }; }).catch(function () {}); return h;
  };
  function chain(w, s, g) { var l = []; function f(t, fr, q, db) { var x = ctx.createBiquadFilter(); x.type = t; x.frequency.value = fr; if (q) x.Q.value = q; if (db) x.gain.value = db; l.push(x); } if (w === 'pipe') { f('highpass', 330, .8); f('peaking', 760, 3, 8); f('peaking', 1900, 2.5, 6); f('lowpass', 2700, .9); } else if (w === 'helm') { f('highpass', 190, .7); f('peaking', 2600, 1, 3.5); f('lowpass', 7200, .7); } else if (w === 'horn') { f('highpass', 240, .8); f('peaking', 820, 1.6, 9); f('peaking', 2100, 2, 5); f('lowpass', 3600, .8); var hc = ctx.createWaveShaper(), hk = new Float32Array(257); for (var hi = 0; hi < 257; hi++) hk[hi] = Math.tanh((hi / 128 - 1) * 2.4) * .9; hc.curve = hk; l.push(hc); } else if (w === 'radio') { f('highpass', 420, .8); f('peaking', 1500, 1.2, 6); f('lowpass', 3300, .9); var c = ctx.createWaveShaper(), k = new Float32Array(257); for (var i = 0; i < 257; i++) { var x = i / 128 - 1; k[i] = Math.tanh(x * 3.2) * .8; } c.curve = k; l.push(c); } else f('peaking', 3000, .8, 1.5); var n = s; l.forEach(function (x) { n.connect(x); n = x; }); n.connect(g); }

  // ---------------------------------------------------------------- music: a track is a loop, some with a second loop on top for the fighting
  A.music = function (n, fade) {
    fade = fade == null ? 1.6 : fade; if (!idx) { want = [n, fade]; return; } if (mus && mus.n === n) return; if (mus) { var o = mus; o.dead = true; o.g.gain.setTargetAtTime(0, ctx.currentTime, fade / 3); setTimeout(function () { o.src.forEach(function (s) { try { s.stop(); } catch (e) {} }); o.g.disconnect(); }, fade * 1000 + 600); mus = null; } if (!n || !idx.music[n]) return;
    var m = mus = { n: n, g: ctx.createGain(), hot: ctx.createGain(), src: [], dead: false }; m.g.gain.value = 0; m.g.connect(bus.music); m.hot.gain.value = heat; m.hot.connect(m.g); var e = idx.music[n]; Promise.all(e.files.map(track)).then(function (b) { if (m.dead || !b[0]) return; var t = ctx.currentTime + .06; b.forEach(function (x, i) { if (!x) return; var s = ctx.createBufferSource(); s.buffer = x; s.loop = true; s.loopStart = e.a; s.loopEnd = e.b; s.connect(i ? m.hot : m.g); s.start(t, e.from || 0); m.src.push(s); }); m.g.gain.setTargetAtTime(e.vol || 1, t, Math.max(.02, fade / 3)); });
  };
  var tr = {}; function track(f) { if (tr[f]) return tr[f]; for (var k in tr) if (Object.keys(tr).length > 3) { delete tr[k]; break; } return tr[f] = fetch(url + f + V).then(function (r) { return r.arrayBuffer(); }).then(function (a) { var O = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = ctx; try { c = new O(2, 32, 32000); } catch (e) {} return new Promise(function (ok) { c.decodeAudioData(a, ok, function () { ok(null); }); }); }).catch(function () { return null; }); }
  A.preload = function (n) { if (idx && idx.music[n]) idx.music[n].files.forEach(track); }; A.heat = function (k) { heat = k; };

  // ---------------------------------------------------------------- every frame
  A.frame = function (real) {
    if (!A.ok) return; var c = SR.R.camera; lp.copy(c.position); lr.set(1, 0, 0).applyQuaternion(c.quaternion); duck = M.damp(duck, SR.talking ? .45 : 1, 6, real); var slow = SR.G.scale < .8 && !SR.G.paused ? .55 : 1; to(bus.music.gain, Math.pow(SR.settings.music * MUS, 2) * duck, .05); to(bus.sfx.gain, (SR.talking ? .58 : .92) * slow, .06); to(bus.amb.gain, SR.talking ? .6 : 1, .08); to(dip.gain, SR.talking ? -7 : 0, .06); if (mus) to(mus.hot.gain, heat, .5); if (A.ready) stepLoops(real);
  };
  A.clear = function () { loops.forEach(function (l) { l.dead = true; if (l.src) { try { l.src.stop(); } catch (e) {} l.src = null; } }); loops.length = 0; how = {}; heat = 0; };
  A.info = function () { return { ok: A.ok, ready: A.ready, state: ctx && ctx.state, live: live, loops: loops.map(function (l) { return l.n + ' ' + l.v.toFixed(2); }), music: mus && mus.n, missed: Object.keys(missed) }; };
})();
