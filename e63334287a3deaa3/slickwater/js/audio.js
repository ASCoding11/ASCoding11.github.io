/*
 * Sound (RP.Audio): recordings cut into packs (assets/sound/*.mp3, made by tools/sound/build.py), layered and placed in the
 * world with Web Audio. Every sound also has a small synthesised stand-in (the bottom of this file), used until its pack is
 * in and if it never comes, so the game is never silent and never waits for a download.
 *
 *   sound -> its bus (guns, fx, steps, cars, amb, voice, ui) -> `world`, dipped under speech -> master -> limiter -> speakers
 *                                         music and radio ----------------------------------^
 *
 * For other parts of the game:
 *   A.play('door.metal', { pos, gain, rate, bus, ref, delay, lp, rev, prio })   one shot of a random take, never the same one twice running
 *   A.loop('car.idle', { pos, gain, rate, bus, ref })  -> { gain(v, seconds), rate(v, seconds), at(x, y, z), lp(hz), stop(seconds) }, or null if it can't be played yet
 *   A.play(name, { follow: m.pos, up: 1.6 }): stays with somebody who walks   A.load(['cars'], rank): packs, see "packs" below
 *   A.has('door.metal')  A.place: which echo (SPACE below)   A.roomIs('hall' | null): a room that isn't a small one says so. Rooms and indoor zones whose name says what
 *       they are (central, library, station, garage, church, vault) get their echo and their background by themselves: js/citysound.js KNOWN
 *   things people use (pack 'things'): page drip chair turnstile swipe.bad chime lift.ding lift.doors pick pick.open case.break alarm.bell phone.buzz phone.msg shutter
 *       squelch crackle tube, and A.ui('message' | 'buzz') for the telephone
 *   A.dip(k, seconds): the city and the music step back for a moment
 * Loudness: every clip is levelled when it is cut (build.py), so gains here are the mix: GUN, MIX and the numbers in each call.
 * tests/sound.html plays each one; tests/sound-check.js renders and measures them.
 */
(function () {
  'use strict';
  var A = RP.Audio = { ok: false, indoor: 0, place: 'street', missing: {}, dropped: 0 };
  var ctx, master, world, music, under, under2, talking = false, buses = {}, noiseBuf, L = { x: 0, y: 0, z: 0 }, live = [], packs = {}, index = null, clips = {}, last = {}, spaces = {}, space = null, roomKind = null, small = false;
  var MIX = { guns: 1.9, fx: 0.9, steps: 1, cars: 0.8, amb: 1.1, voice: 1.25, ui: 0.7 };
  var MAX = 44;                                          // sounds at once; the least important, quietest one gives way
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function dist(p) { var x = p.x - L.x, y = p.y - L.y, z = p.z - L.z; return Math.sqrt(x * x + y * y + z * z); }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // silence while the game is paused, on the title and in a hidden tab (main.js `sound`): the whole context stands still
  var held = true;                                       // (the title comes first)
  A.hold = function (on) { held = !!on; if (!A.ok || !ctx.suspend || ctx.startRendering) return; if (held) ctx.suspend(); else { ctx.resume(); unlock(); } };      // (asked for whatever the state says: it changes a moment after it is told to)
  A.init = function () {
    if (A.ok) { if (ctx.state !== 'running' && !held) ctx.resume(); return; }   // (an iPhone calls it 'interrupted' after an alarm or a call, and leaves it silent until it is asked for in a tap)
    var c; try { c = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    A.use(c); A.hold(held); A.load(FIRST, 0);
  };
  // everything on one audio clock: the game's, or a test's OfflineAudioContext (which also lifts the pause)
  A.use = function (c) {
    streams.slice().forEach(function (q) { q.stop(); }); ctx = A.ctx = c; if (c.startRendering) { if (!A.ready) A.whole = true; unlock(); } small = !!RP.touch; if (small) MAX = 26; live = []; last = {}; spaces = {}; space = null; buses = {}; alarmNode = null; hitV = null; hitSend = null;
    master = ctx.createGain(); master.gain.value = RP.settings.volume * RP.settings.volume;   // squared: the slider then sounds even along its length (a straight gain is nearly all in the bottom third)
    // the limiter: 20:1 above -9 dB, then a last soft corner so that no peak can pass 0.97. (The browser's compressor lifts everything by a gain of its own: `back` takes that off again.)
    var comp = ctx.createDynamicsCompressor(), back = ctx.createGain(), clip = ctx.createWaveShaper(), n = 2049, cv = new Float32Array(n);
    comp.threshold.value = -9; comp.knee.value = 4; comp.ratio.value = 20; comp.attack.value = 0.002; comp.release.value = 0.16; back.gain.value = 0.62;
    for (var i = 0; i < n; i++) { var x = (i / (n - 1) * 2 - 1), a = Math.abs(x); cv[i] = (a < 0.7 ? a : 0.7 + 0.27 * Math.tanh((a - 0.7) / 0.27)) * (x < 0 ? -1 : 1); }
    clip.curve = cv; master.connect(comp); comp.connect(back); back.connect(clip); clip.connect(ctx.destination); A.end = clip;
    A.master = master; world = ctx.createGain(); world.connect(master); music = A.music = ctx.createGain(); under = ctx.createGain(); music.connect(under); under.connect(master); under2 = ctx.createGain(); under2.connect(world); talking = false;      // js/music.js and js/radio.js play into A.music
    for (var k in MIX) { buses[k] = ctx.createGain(); buses[k].gain.value = MIX[k]; buses[k].connect(k === 'voice' || k === 'ui' ? master : k === 'amb' || k === 'cars' ? under2 : world); }
    A.bus = buses; A.sfxBus = ctx.createGain(); A.sfxBus.connect(buses.cars);        // (sfxBus: the old engine's way in; js/motor.js turns it down)
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); var d = noiseBuf.getChannelData(0); for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    A.ok = true; A.t0 = -9; A._tail = null; go(A.place);
  };
  A.setVolume = function (v) { if (master) master.gain.setTargetAtTime(v * v, ctx.currentTime, 0.03); };
  A.dip = function (k, s) {                              // what is loud pushes the rest down for a moment, as an ear does
    if (!A.ok) return; var t = ctx.currentTime; [buses.amb, music].forEach(function (g) { var v = g === music ? 1 : MIX.amb; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v * k, t, 0.015); g.gain.setTargetAtTime(v, t + (s || 0.25), 0.45); });
  };

  // while somebody in the story speaks (js/talk.js says so), music, traffic and the city step back; they come back over about a second
  A.duck = function (on) { on = !!on; if (!A.ok || on === talking) return; talking = on; var t = ctx.currentTime; under.gain.setTargetAtTime(on ? 0.3 : 1, t, on ? 0.06 : 0.4); under2.gain.setTargetAtTime(on ? 0.6 : 1, t, on ? 0.08 : 0.4); };
  A.duck.gain = function () { return under.gain.value; }; A.duck.on = function () { return talking; }; if (RP.on) RP.on('speech', A.duck);

  // ------------------------------------------------------------------ packs
  // One at a time, the ones needed first; index.json says where each clip starts. A click at 0.05 s in each file shows how much
  // silence this browser's decoder put in front of it. Phones decode at a lower rate, which halves the memory.
  // Nothing is fetched before the title is up (an impatient click on the loading screen would otherwise take the line away from the streets).
  // Then: steps, what the street needs (js/citysound.js asks), the car, the city's horns; guns when there is a reason for them, or after REST_AT
  // seconds. A clip that is asked for and isn't there brings its pack to the front, so nothing stays silent for longer than a download.
  var FIRST = ['foley'], REST = ['city', 'hits', 'things', 'guns', 'tails', 'far'], REST_AT = 60, base = (document.currentScript && document.currentScript.src || '').replace(/js\/audio\.js.*$/, '') + 'assets/sound/', wait = null, open = !(RP.sys && RP.sys.later), line = [], busy = false, got = {}, home = null, early = {};
  function names() { return wait || (wait = fetch(base + 'index.json').then(function (r) { return r.json(); }).then(function (j) { index = j; }).catch(function (e) { console.warn('sound: no index', e); index = {}; })); }
  A.load = function (want, rank) {      // rank: 0 at once, 2 as usual, 8 when nothing else is wanted. A Promise for when they are all there
    return Promise.all((want || FIRST.concat(REST)).map(function (n, i) { return new Promise(function (ok) { line.push({ n: n, rank: rank == null ? 2 : rank, ok: ok, i: i }); }); }).concat(next()));
  };
  function next() {
    if (busy || !open || !line.length || !ctx) return; busy = true; line.sort(function (a, b) { return a.rank - b.rank; }); var j = line.shift();      // (sort keeps the order of equals)
    names().then(function () {      // (the next one is fetched while this one is still being decoded)
      var p = pack(j.n); if (p) p.then(function () { if (j.n === 'foley') A.ready = true; j.ok(); }); else j.ok(); return got[j.n];
    }).catch(function () {}).then(function () { busy = false; next(); });
  }
  function unlock() { if (!open) { open = true; } next(); }
  // the title is up: the first pack is fetched already, to be decoded as soon as somebody touches the page
  if (RP.sys && RP.sys.later) RP.sys.later('sound', function () { open = true; if (ctx) { next(); return; } return names().then(function () { return packs.foley || bytes('foley', true); }); }, 0);
  function missing(name) {      // a clip that isn't there: which pack is it in? (null: none)
    if (!index) return; if (!home) { home = {}; for (var k in index) if (index[k].clips) for (var c in index[k].clips) home[c] = k; }
    var p = home[name]; if (p && !packs[p] && !line.some(function (j) { return j.n === p && j.rank < 2; })) A.load([p], 1);
  }
  A.wanted = function () { return line.map(function (j) { return j.n; }); };      // (tests)
  function bytes(n, keep) {
    var b = early[n] || fetch(base + n + '.mp3?v=' + (index[n].v || 1)).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }); if (keep) { early[n] = b; b.catch(function () { delete early[n]; }); } else delete early[n]; return b;
  }
  // Packs stay packed (js/unpack.js): 1 MB a minute of mp3 instead of 7 to 21 unpacked. A clip is unpacked when it is first played, which takes 1 to 13 ms, and is let go
  // when CAP is reached, the one unheard for longest first. What lasts longer than LONG seconds (a street, the score, a siren) is never whole: it is heard in pieces of
  // four seconds, the next one ready before the last begins. `whole`: everything unpacked at once, for a test's OfflineAudioContext and for a browser that can't do it.
  // The city is quiet recordings: 32 kHz everywhere, 24 on a phone; guns and steps as they were recorded, 32 on a phone; never more than the file has.
  var CAP = { low: 36, medium: 48, high: 56 }, LONG = 7, PIECE = 4, JOIN = 0.03, SOON = 0.15, OWN = /^(rotor|cars)$/, cached = [], streams = [], mem = A.mem = { clips: 0, pieces: 0, top: 0, late: 0, slow: 0, gaps: 0, played: 0, unpacked: 0 }, primed = [], priming = false;
  function rate(n, hz) { return Math.min(hz, /^(foley|hits|guns|tails|score|stings)$/.test(n) ? n === 'score' ? small ? 24000 : 32000 : small ? 32000 : 48000 : small ? 24000 : 32000); }
  function size(b) { return b.length * b.numberOfChannels * 4 / 1e6; }
  A.cap = function () { return small ? CAP.low : CAP[RP.R && RP.R.qname] || CAP.medium; };
  A.unpacked = function () { var m = mem.clips + mem.pieces, k; for (k in spaces) m += size(spaces[k].cv.buffer); if (noiseBuf) m += size(noiseBuf); return m; };      // MB
  A.packed = function () { var L = [], m = 0; for (var k in clips) { var f = clips[k][0].p; if (f && L.indexOf(f) < 0) { L.push(f); m += f.b.byteLength / 1e6; } } return m; };      // MB of mp3 kept
  function note() { var m = A.unpacked(); if (m > mem.top) mem.top = m; return m; }
  function drop(c) { if (!c.b) return; mem.clips -= size(c.b); c.b = null; var i = cached.indexOf(c); if (i >= 0) cached.splice(i, 1); }
  function tidy() {
    var over = note() - A.cap(), t = ctx.currentTime, i; if (over <= 0) return; over += 3; cached.sort(function (a, b) { return a.use - b.use; });
    for (i = 0; i < cached.length && over > 0; i++) { var c = cached[i]; if (c.held > 0 || c.busyTill > t && c.busyTill < t + 60) continue; over -= size(c.b); drop(c); i--; }
  }
  // the sound of a clip: then(now) is called at once when it is there
  function need(c, then) {
    c.use = performance.now(); if (c.b) { then(true); return; } if (c.wait) { c.wait.push(then); return; } c.wait = then ? [then] : [];
    RP.Unpack.cut(c.p, c.t, c.d, c.hz).then(function (b) { if (c.gone) { c.wait = null; return; } c.b = b; c.o = 0; cached.push(c); mem.clips += size(b); mem.unpacked++; var w = c.wait; c.wait = null; w.forEach(function (f) { f(false); }); tidy(); }, function (e) { c.wait = null; console.warn('sound: a piece of ' + c.n, e); });
  }
  function nothing() {}
  // One take of everything short that a fight, a fall or a step may ask for is unpacked ahead, one at a time
  function prime() {
    if (priming || !primed.length || !ctx) return; var c = primed.shift(); if (c.b || c.gone || c.wait || A.unpacked() > A.cap() - 12) { if (primed.length) setTimeout(prime, 0); return; }
    priming = true; need(c, function () { priming = false; setTimeout(prime, 30); }); setTimeout(function () { priming = false; }, 2000);
  }
  A.warm = function (re) { for (var m in clips) if (re.test(m) && !clips[m][0].long) primed.push(clips[m][0]); prime(); };      // unpacked soon: what is about to be needed
  function pack(n) {
    if (packs[n] || !index[n]) return packs[n];
    got[n] = bytes(n); return packs[n] = got[n].then(function (b) {
      if (A.whole || !RP.Unpack) return all(n, b); var f = RP.Unpack.open(b); if (!f) return all(n, b);
      return (A.tuned || (A.tuned = RP.Unpack.tune(f, 0.05))).then(function (good) { if (!good) { console.warn('sound: pieces can\'t be cut here'); A.whole = true; return all(n, b); } if (!packs[n]) return; list(n, function (q) { return { p: f, n: n, hz: rate(n, f.hz), t: q[0], d: q[1], long: q[1] > LONG && !OWN.test(n), use: 0, held: 0, busyTill: 0 }; }); if (/^(foley|hits|guns)$/.test(n)) for (var m in index[n].clips) primed.push(clips[m][0]); prime(); });
    }).catch(function (e) { console.warn('sound: ' + n, e); });
  }
  function list(n, f) { var c = index[n].clips, m; for (m in c) clips[m] = c[m].map(function (q) { var o = f(q); o.loop = q[2] || 0; o.v = q[3] == null ? 1 : q[3]; return o; }); }
  function all(n, b) {
    var hz = rate(n, 48000), D; try { D = decs[hz] || (decs[hz] = new OfflineAudioContext(1, 1, hz)); } catch (e) { D = ctx; }
    return new Promise(function (ok, no) { var q = D.decodeAudioData(b, ok, no); if (q && q.catch) q.catch(no); }).then(function (buf) {
      var d = buf.getChannelData(0), k = 0, e = Math.min(d.length, buf.sampleRate * 0.18); while (k < e && Math.abs(d[k]) < 0.3) k++; k = k < e ? k / buf.sampleRate - 0.05 : 0;
      list(n, function (q) { return { b: buf, o: q[0] + k, d: q[1], n: n, use: 0, held: 0, busyTill: 0 }; }); return buf;
    });
  }
  var decs = {};
  A.free = function (n) { if (!packs[n] || !index[n]) return; for (var m in index[n].clips) { (clips[m] || []).forEach(function (c) { c.gone = true; if (c.p) drop(c); }); delete clips[m]; } delete packs[n]; delete got[n]; };       // let a pack go (it comes back when it is asked for)
  // Something long, piece after piece into `dest`. o: { at: when (s on the clock), from: seconds into the clip, loop: goes round, rate, exact: keeps its place on the clock when a piece is late }
  A.stream = function (c, dest, o) {
    var S = { dead: false, stop: stop }, r = o.rate || 1, end = c.loop && o.loop ? 0.12 + c.loop : c.d, pos = o.from || 0, next = Math.max(o.at || 0, ctx.currentTime), on = [], busy = false, first = true, begun = false;
    if (c.b) {      // (whole: as it always was)
      var s = ctx.createBufferSource(); s.buffer = c.b; s.playbackRate.value = r; s.connect(dest); if (o.loop) { s.loop = true; s.loopStart = c.o + 0.12; s.loopEnd = c.o + 0.12 + (c.loop || c.d - 0.24); s.start(next, c.o + pos); } else s.start(next, c.o + pos, Math.max(0, c.d - pos)); S.stop = function (t) { if (S.dead) return; S.dead = true; s.stop(t || 0); }; return S;
    }
    function gone(x) { var i = on.indexOf(x); if (i < 0) return; on.splice(i, 1); mem.pieces -= x.mb; x.s.disconnect(); if (!o.loop && !on.length && pos >= end - 0.01) kill(); }
    function kill() { S.dead = true; var i = streams.indexOf(S); if (i >= 0) streams.splice(i, 1); }
    function stop(t) { if (S.dead) return; kill(); on.slice().forEach(function (x) { x.s.stop(t || 0); }); }
    S.fill = function () {
      var now = ctx.currentTime; if (S.dead || busy || next > now + PIECE * 0.9 / r) return;
      if (begun && next < now) { mem.gaps++; var gap = now + 0.06 - next, L = c.loop || c.d - 0.24; next += gap; pos += gap * r; if (o.loop) while (pos >= end - 0.01) pos -= L; }      // (the page stood still for longer than a piece: on at once from where it would be by now)
      if (pos >= end - 0.01) { if (!o.loop) return; pos -= c.loop || c.d - 0.24; if (pos < 0) pos = 0; } var len = Math.min(PIECE, end - pos), from = pos; busy = true; if (end - pos - len < 0.5) len = end - pos;
      RP.Unpack.cut(c.p, c.t + from, Math.min(len + JOIN, c.d - from), c.hz, { in: first ? 0 : JOIN, out: o.loop || from + len < end - 0.01 ? JOIN : 0 }).then(function (b) {
        busy = false; if (S.dead) return; var s = ctx.createBufferSource(), t = ctx.currentTime + 0.005, x = { s: s, mb: size(b) }, skip = 0; s.buffer = b; s.playbackRate.value = r; s.connect(dest);
        if (t > next) { if (o.exact || begun && o.loop) skip = (t - next) * r; else next = t; } first = false; begun = true;
        if (skip < len) { s.start(next + skip / r, skip); on.push(x); mem.pieces += x.mb; s.onended = function () { gone(x); }; } next += len / r; pos = from + len; tidy(); S.fill();
      }, function (e) { busy = false; kill(); console.warn('sound: a piece of ' + c.n, e); });
    };
    streams.push(S); setTimeout(S.fill, 0); return S;      // (a moment later: whoever is sent away at once, as the news when somebody turns the knob, costs nothing)
  };
  if (window.setInterval) setInterval(function () { for (var i = streams.length - 1; i >= 0; i--) streams[i].fill(); }, 200);
  // a clip by its name, from a certain place on and at a certain time: the score, the radio's hosts
  A.track = function (name, dest, o) { var c = clips[name]; return c ? A.stream(c[0], dest, o || {}) : null; };
  A.has = function (name) { return !!clips[name]; }; A.clips = clips; A.base = base; A.index = function () { return index; };
  function choose(name) {
    var c = clips[name]; if (!c) { A.missing[name] = (A.missing[name] || 0) + 1; missing(name); return null; }
    var i = Math.floor(Math.random() * c.length); if (c.length > 1 && i === last[name]) i = (i + 1 + Math.floor(Math.random() * (c.length - 1))) % c.length; 
    if (!c[i].b && !c[i].long && c.length > 1) for (var j = 0; j < c.length; j++) if (c[j].b && j !== last[name]) { need(c[i], nothing); i = j; break; }      // (another take that is there already; this one next time)
    last[name] = i; c[i].use = performance.now(); return c[i];
  }

  // ------------------------------------------------------------------ playing
  // room for one more? The least important, soonest over gives way
  function room(prio, until) {
    var t = ctx.currentTime, n = 0, w = null, i, v; for (i = 0; i < live.length; i++) { v = live[i]; if (v.end > t) { live[n++] = v; if (!w || v.prio < w.prio || (v.prio === w.prio && v.end < w.end)) w = v; } } live.length = n;
    if (n >= MAX) { if (w.prio > prio) { A.dropped++; return null; } if (w.g) { w.g.gain.cancelScheduledValues(t); w.g.gain.setTargetAtTime(0, t, 0.012); } w.end = t; w.off = true; w.src && w.src.stop(t + 0.08); live.splice(live.indexOf(w), 1); }
    v = { prio: prio, end: until, g: null, src: null }; live.push(v); return v;
  }
  function place3(p, pos) { if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; } else p.setPosition(pos.x, pos.y, pos.z); }
  function panner(pos, ref, roll, hrtf) { var p = ctx.createPanner(); p.panningModel = hrtf && !small ? 'HRTF' : 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = ref || 4; p.rolloffFactor = roll || 1.1; p.maxDistance = 1500; place3(p, pos); return p; }
  // is there a wall between it and you? A sound round a corner is duller and weaker, never gone
  function walled(pos, d) { if (d < 2 || d > 120 || !RP.W || !RP.W.los) return false; try { return !RP.W.los(L.x, L.y, L.z, pos.x, pos.y + 0.4, pos.z); } catch (e) { return false; } }
  // the way out for a sound at pos (null: at your ears): what to connect it into
  function out(pos, gain, rev, o) {
    o = o || {}; var g = ctx.createGain(), end = g, b = o.out || buses[o.bus || 'fx']; g.gain.value = gain == null ? 1 : gain;
    var lp = o.lp || 0, d = pos ? dist(pos) : 0; if (pos && o.wall !== false && walled(pos, d)) { g.gain.value *= 0.55; lp = Math.min(lp || 9e9, 1100); }
    if (pos && d > 30) lp = Math.min(lp || 9e9, 20000 / (1 + (d - 30) / 45));                    // air takes the top off
    if (lp && lp < 16000) { var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 0.4; end.connect(f); end = f; }
    if (rev && space) { var s = ctx.createGain(); s.gain.value = rev * (pos ? Math.min(1, 4 / Math.max(4, d * 0.6)) : 1); end.connect(s); s.connect(space.inp); }
    if (pos) { var p = panner(pos, o.ref, o.roll, o.hrtf); end.connect(p); end = p; g.p = p; } end.connect(b); return g;
  }
  A.play = function (name, o) {
    if (!A.ok) return null; o = o || {}; var c = choose(name); if (!c) return null;
    var pos = o.pos, d = pos ? dist(pos) : 0; if (pos && !(d <= (o.far || 130))) return null;   // (also a place that is no number)
    var r = (o.rate || 1) * rnd(1 - (o.vary == null ? 0.03 : o.vary), 1 + (o.vary == null ? 0.03 : o.vary)), t = (o.when || ctx.currentTime) + (o.delay || 0) + (d > 12 ? d / 343 : 0), len = Math.min(o.len || 99, c.d / r), v = room(o.prio == null ? 1 : o.prio, t + len); if (!v) return null;
    var g = out(pos, (o.gain == null ? 1 : o.gain) * rnd(0.92, 1.06) * c.v, o.rev, o), C = ctx; mem.played++; if (o.len) { g.gain.setValueAtTime(g.gain.value, t + len * 0.7); g.gain.linearRampToValueAtTime(0, t + len); }
    if (c.long) v.src = A.stream(c, g, { at: t, rate: r }); else { c.busyTill = Math.max(c.busyTill, t + len); need(c, function (now) {
      if (v.off || C !== ctx) return; var w = t; if (!now && ctx.currentTime > t) { if (ctx.currentTime - t > (o.late || SOON)) { mem.late++; v.end = 0; return; } mem.slow++; w = ctx.currentTime; }      // (too late is worse than not at all)
      var s = ctx.createBufferSource(); s.buffer = c.b; s.playbackRate.value = r; s.connect(g); s.start(w, c.o, c.d); if (o.len) s.stop(w + len + 0.02); v.src = s;
    }); }
    v.g = g; v.at = o.follow && g.p ? { p: g.p, o: o.follow, y: o.up || 0 } : null; return v;
  };
  A.not = {};                                           // loops another part starts and that are done better somewhere else: { heli: true } (js/motor.js)
  A.loop = function (name, o) {
    if (!A.ok || A.not[name]) return null; if (!clips[name]) { missing(name); return null; } o = o || {}; var c = choose(name), s = null, was = o.rate || 1, g = ctx.createGain(), f = null, p = null, end = g, t = ctx.currentTime, dead = false;
    g.gain.value = 0; g.gain.setTargetAtTime((o.gain == null ? 1 : o.gain) * c.v, t, o.fade || 0.15);
    if (o.lp) { f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = 0.4; g.connect(f); end = f; }
    var sd = null, rf = o.ref || 4, back = function (d) { return o.rev * rf / Math.max(rf, d * 0.8); };                  // (the echo of something far off is far off too)
    if (o.rev && space) { sd = ctx.createGain(); sd.gain.value = o.pos ? back(dist(o.pos)) : o.rev; end.connect(sd); sd.connect(space.inp); }
    if (o.pos) { p = panner(o.pos, o.ref, o.roll, o.hrtf); end.connect(p); end = p; } end.connect(o.out || buses[o.bus || 'fx']);
    if (c.long) { var len = c.loop || c.d - 0.24; s = A.stream(c, g, { at: t, loop: true, rate: was, from: 0.12 + (o.start != null ? o.start : Math.random() * len) }); }
    else { c.held++; var C = ctx; need(c, function () {
      if (dead || C !== ctx) return; s = ctx.createBufferSource(); s.buffer = c.b; s.loop = true; s.loopStart = c.o + 0.12; s.loopEnd = c.o + 0.12 + (c.loop || c.d - 0.24); s.playbackRate.value = was; s.connect(g); s.start(ctx.currentTime, o.start != null ? s.loopStart + o.start : s.loopStart + Math.random() * (s.loopEnd - s.loopStart));
    }); }
    return {
      name: name, gain: function (v, k) { if (!dead) g.gain.setTargetAtTime(v * c.v, ctx.currentTime, k || 0.1); }, rate: function (v, k) { was = v; if (!dead && s && s.playbackRate) s.playbackRate.setTargetAtTime(v, ctx.currentTime, k || 0.06); },
      at: function (x, y, z) { if (p) { if (sd) sd.gain.setTargetAtTime(back(Math.sqrt((x - L.x) * (x - L.x) + (y - L.y) * (y - L.y) + (z - L.z) * (z - L.z))), ctx.currentTime, 0.1); if (p.positionX) { var n = ctx.currentTime; p.positionX.setTargetAtTime(x, n, 0.03); p.positionY.setTargetAtTime(y, n, 0.03); p.positionZ.setTargetAtTime(z, n, 0.03); } else p.setPosition(x, y, z); } },
      lp: function (hz, k) { if (f) f.frequency.setTargetAtTime(hz, ctx.currentTime, k || 0.15); }, stop: function (k) { if (dead) return; dead = true; k = k || 0.15; g.gain.setTargetAtTime(0, ctx.currentTime, k); if (s) s.stop(ctx.currentTime + k * 6); if (!c.long) c.held--; }
    };
  };

  // ------------------------------------------------------------------ where you are: the echo round you
  // Two reverbs at most while one fades into the other. A street answers with hard slaps off two walls, a park hardly at all.
  var SPACE = {   // length s, decay (how fast), first wash s, tone Hz, loudness, slaps [seconds, gain, side]
    street: [1.3, 5, 0.03, 3200, 0.5, [[0.052, 0.5, -0.7], [0.088, 0.42, 0.7], [0.14, 0.3, 0], [0.19, 0.2, -0.4], [0.28, 0.14, 0.4], [0.47, 0.1, 0]]], open: [1.2, 6, 0.12, 1400, 0.16, [[0.28, 0.12, -0.8], [0.41, 0.1, 0.6]]],
    room: [0.55, 7, 0.004, 4200, 0.55, [[0.009, 0.4, -0.5], [0.014, 0.35, 0.6], [0.022, 0.25, 0]]], hall: [2.4, 5, 0.03, 3400, 0.6, [[0.04, 0.25, -0.6], [0.06, 0.25, 0.6]]], tunnel: [1.9, 5, 0.015, 2000, 0.7, [[0.022, 0.4, -0.6], [0.044, 0.35, 0.6], [0.066, 0.3, -0.6], [0.09, 0.25, 0.6]]],
    deck: [1.1, 5.2, 0.012, 2300, 0.55, [[0.036, 0.5, -0.4], [0.072, 0.3, 0.5], [0.108, 0.18, -0.5]]],      // (open at the sides, a concrete lid seven to ten metres up)
    car: [0.16, 7, 0.002, 2600, 0.4, [[0.004, 0.4, -0.5], [0.006, 0.4, 0.5]]],
    // rooms that people know: a marble hall 40 m high answers late and long; a reading room is as big but full of wood, books and hush; tiles and rails ring bright and flutter between
    // two walls; a garage is low bare concrete: hard, dark and quick; a church is the longest; a vault is steel all round
    concourse: [2.8, 5.6, 0.05, 2700, 0.62, [[0.075, 0.22, -0.7], [0.11, 0.2, 0.7], [0.16, 0.14, 0]]], library: [1.8, 5.6, 0.035, 2300, 0.42, [[0.05, 0.16, -0.6], [0.075, 0.14, 0.6]]], station: [2.1, 4.8, 0.012, 4300, 0.7, [[0.03, 0.42, -0.7], [0.06, 0.36, 0.7], [0.09, 0.3, -0.7], [0.12, 0.24, 0.7], [0.15, 0.18, -0.6]]],
    garage: [1.4, 4.6, 0.006, 2300, 0.72, [[0.012, 0.45, -0.6], [0.019, 0.4, 0.6], [0.034, 0.32, -0.3], [0.055, 0.25, 0.5]]], church: [3.6, 5.2, 0.05, 2000, 0.6, [[0.06, 0.2, -0.6], [0.09, 0.18, 0.6]]], vault: [0.7, 4.5, 0.002, 5600, 0.65, [[0.006, 0.5, -0.5], [0.009, 0.45, 0.6], [0.015, 0.36, -0.3], [0.021, 0.3, 0.4]]]
  };
  function impulse(k) {
    var q = SPACE[k], sr = ctx.sampleRate, n = Math.floor(sr * (small ? Math.min(1, q[0]) : q[0])), b = ctx.createBuffer(2, n, sr), a = 1 - Math.exp(-6.283 * q[3] / sr), pre = Math.floor(q[2] * sr), up = pre * 0.8 + 1;
    for (var c = 0; c < 2; c++) {
      var d = b.getChannelData(c), y = 0, i; for (i = 0; i < n; i++) { y += ((Math.random() * 2 - 1) - y) * a; d[i] = y * Math.min(1, i / up) * Math.exp(-q[1] * i / sr / q[0]) * 0.35; }
      q[5].forEach(function (s) { var at = Math.floor(s[0] * sr), g = s[1] * Math.sqrt((1 + (c ? s[2] : -s[2])) / 2) * 2.2, z = 0; for (var j = 0; j < sr * 0.012 && at + j < n; j++) { z += ((Math.random() * 2 - 1) - z) * a; d[at + j] += z * g * Math.exp(-j / (sr * 0.0025)); } });
      for (i = Math.max(0, n - 600); i < n; i++) d[i] *= (n - i) / 600;
    }
    return b;
  }
  function go(k) {
    var t = ctx.currentTime; A.place = k; if (space) space.out.gain.setTargetAtTime(0, t, 0.12);
    var s = spaces[k]; if (!s) { s = spaces[k] = { inp: ctx.createGain(), cv: ctx.createConvolver(), out: ctx.createGain() }; s.cv.normalize = false; s.cv.buffer = impulse(k); s.inp.connect(s.cv); s.cv.connect(s.out); s.out.gain.value = 0; s.out.connect(world); }
    s.out.gain.setTargetAtTime(SPACE[k][4], t, 0.12); space = s; s.t = t; tail(k); if (hitSend) { hitSend.disconnect(); hitSend.connect(s.inp); }
  }
  // (three echoes are kept: here and the last two)
  function tail(k) { var K = Object.keys(spaces); if (K.length < 4 || ctx.startRendering) return; K.sort(function (a, b) { return spaces[a].t - spaces[b].t; }); for (var i = 0; i < K.length - 3; i++) { var q = spaces[K[i]]; if (K[i] === k || ctx.currentTime - q.t < 4) continue; q.inp.disconnect(); q.cv.disconnect(); q.out.disconnect(); delete spaces[K[i]]; } }
  A.echo = function () { return space && space.inp; };      // (for what is made elsewhere and wants the echo of the place)
  A.roomIs = function (k) { roomKind = k || null; }; A.SPACE = SPACE;
  // streets that go through under a building [x from, x to, z from, z to, how high]: West 41st under the bus terminal
  var UNDER = [[-397, -293, 314, 332, 6.6]]; A.under = function (x, y, z) { for (var i = 0; i < UNDER.length; i++) { var u = UNDER[i]; if (x > u[0] && x < u[1] && z > u[2] && z < u[3] && y < u[4] && y > -3) return u; } return null; };
  // from the ground you stand on and the roofs round you: eight looks, at a pavement's, a street's and an avenue's width
  A.deck = function (x, y, z) { var R = RP.Roads, h = R && R.deck ? R.deck(x, z, 16) : null; return h != null && h > y + 2.5; };      // (a raised road over your head, low enough to throw a sound back: the FDR Drive)
  A.look = function (x, y, z) {
    var p = RP.G && RP.G.player; if (A.indoor) return roomKind || 'room'; if (y < -4) return 'tunnel'; if (A.under(x, y, z)) return 'garage'; if (A.deck(x, y, z)) return 'deck'; if (!RP.City || !RP.City.height) return A.place === 'room' || A.place === 'hall' ? 'street' : A.place;
    var n = 0; for (var i = 0; i < 8; i++) { var a = i * 0.7854, c = Math.cos(a), s = Math.sin(a); if (RP.City.height(x + c * 13, z + s * 13) > y + 7 || RP.City.height(x + c * 24, z + s * 24) > y + 9 || RP.City.height(x + c * 38, z + s * 38) > y + 18) n++; } A.walls = n; return n >= 3 ? 'street' : 'open';
  };
  // guns, ricochets and echoes are fetched when somebody could shoot; a car needs the sounds of a crash; the rest when a minute has gone by
  var asked = 0, begun = null, _w = { x: 0, y: 0, z: 0 };
  // the breath held behind a scope (js/camera.js: RP.Cam.breath): in, and out again when Sprint is let go; a big one when the four seconds are up
  var held_ = 0, lungT = -9; function lungs() {
    var b = RP.Cam && RP.Cam.breath, t = ctx.currentTime, o = { bus: 'fx', gain: 0.5, vary: 0.03, prio: 6 }; if (!b) return;
    if (b.held && !held_) { held_ = t; if (t - lungT > 0.7) { lungT = t; A.play('breath.in', o); } }
    else if (!b.held && held_) { var k = t - held_; held_ = 0; if (b.out) A.play('breath.gasp', o); else if (k > 0.6) A.play('breath.out', o); if (k > 0.6) lungT = t; }
  }
  function reasons() {
    var t = ctx.currentTime, G = RP.G, p = G && G.player; if (!A.ready || !p) return; if (begun == null) begun = t; var pol = RP.Police && RP.Police.level > 0, near = pol || p.aiming || G.guards && G.guards.length || RP.Alert && RP.Alert.level > 0;
    if (!(asked & 8) && p.cur && p.cur !== 'fists') { asked |= 8; A.load(['guns'], 3); }      // (a pistol in the hand is no fight yet: the story starts with one)
    if (!(asked & 1) && near) { asked |= 1; voices(); A.load(['guns', 'hits', 'tails'], 1); } if (!(asked & 16) && pol) { asked |= 16; dispatch(); }
    if (!(asked & 2) && p.vehicle) { asked |= 2; A.load(['hits'], 3); } if (!(asked & 4) && t - begun > REST_AT) { asked |= 4; A.load(REST, 8); }
  }
  // listener follows the camera
  var _f, _u, lookT = 0;
  A.listen = function (cam) {
    if (RP.Rooms && RP.Rooms.here) A.indoor = true;      // (js/main.js looks at the zones of js/world.js only: the rooms of js/rooms.js aren't among them, and sounded like the street)
    if (!A.ok) return; _f = _f || new THREE.Vector3(); _u = _u || new THREE.Vector3();
    var e = ctx.listener, p = cam.position, f = _f.set(0, 0, -1).applyQuaternion(cam.quaternion), u = _u.set(0, 1, 0).applyQuaternion(cam.quaternion); L.x = p.x; L.y = p.y; L.z = p.z;
    if (e.positionX) { e.positionX.value = p.x; e.positionY.value = p.y; e.positionZ.value = p.z; e.forwardX.value = f.x; e.forwardY.value = f.y; e.forwardZ.value = f.z; e.upX.value = u.x; e.upY.value = u.y; e.upZ.value = u.z; }
    else { e.setPosition(p.x, p.y, p.z); e.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); }
    for (var i = 0; i < live.length; i++) { var w = live[i].at; if (w && live[i].end > ctx.currentTime) { _w.x = w.o.x; _w.y = w.o.y + w.y; _w.z = w.o.z; place3(w.p, _w); } }      // (o.follow: somebody who talks as they walk)
    if (!air.asked && RP.live && !held && (RP.G.guards && RP.G.guards.length && ctx.currentTime > 20 || ctx.currentTime > 100)) dispatch();      // (there before somebody needs it: the first call of the night used to be a crackle)
    reasons(); lungs(); airing(); if (ctx.currentTime > lookT || ctx.currentTime < lookT - 5) { lookT = ctx.currentTime + 0.35; var k = A.look(p.x, p.y, p.z); if (k !== A.place) go(k); }
  };
  A.at = function (x, y, z) { L.x = x; L.y = y; L.z = z; }; A.go = function (k) { go(k); };        // (tests)

  // ------------------------------------------------------------------ guns
  // A shot is five sounds at once: the crack and body (a microphone beside a real gun), a punch you feel (made here, for your
  // own gun), the action working, and the place answering (tails.mp3: a street, a park, a room, a hall). Far off, the crack is
  // gone and only the city's version of it arrives, late.
  var GUN = {   // tail, far, loudness, punch Hz, punch, action after s
    pistol: ['small', 'small', 1.1, 105, 0.35, 0.045], revolver: ['mid', 'big', 1.15, 80, 0.6, 0], smg: ['small', 'auto', 0.8, 115, 0.28, 0.03], rifle: ['mid', 'rifle', 0.92, 92, 0.45, 0.04], rifle2: ['mid', 'rifle', 0.95, 84, 0.5, 0.045],
    shotgun: ['big', 'big', 1.1, 66, 0.8, 0], shotgun2: ['big', 'big', 1.15, 60, 0.9, 0], sniper: ['big', 'big', 1.15, 64, 0.85, 0], mg: ['big', 'rifle', 0.95, 80, 0.5, 0.05], gl: ['small', 'big', 0.8, 72, 0.6, 0.05], rl: ['big', 'big', 1, 55, 0.9, 0]
  };
  var TAIL = { deck: 'street', street: 'street', open: 'open', room: 'room', vault: 'room', car: 'street' };      // (every other room is a big one)
  A.shot = function (profile, pos, o) {
    if (!A.ok) return; o = o || {}; var P = GUN[profile] || GUN.pistol, name = 'own.' + (o.suppressed ? 'quiet' : GUN[profile] ? profile : 'pistol'), d = pos && !o.own ? dist(pos) : 0, k = P[2] * (o.gain || 1), t = ctx.currentTime;
    if (!clips[name]) return SYN.shot(profile, pos, o);
    var near = 1 - clamp((d - 35) / 85, 0, 1), where = TAIL[A.place] || 'hall';
    if (o.suppressed) { A.play(name, { pos: o.own ? null : pos, gain: 0.23 * k, bus: 'guns', prio: 6, ref: 3 }); A.play('mech.dry', { pos: o.own ? null : pos, gain: 0.4, bus: 'guns', delay: 0.05, prio: 3 }); return; }
    if (o.own) {
      A.play(name, { gain: k, bus: 'guns', prio: 9, vary: 0.025 }); tone(out(null, 1, 0, { bus: 'guns' }), t, 0.12 + P[4] * 0.1, P[3] * 1.7, P[3] * 0.5, 'sine', P[4] * k * 0.6);
      if (P[5]) A.play('mech.dry', { gain: 0.4, bus: 'guns', delay: P[5], prio: 2 });
      A.dip(0.45, 0.22);
    } else if (near > 0) A.play(name, { pos: pos, gain: k * near, bus: 'guns', prio: 7, ref: 7, roll: 1, hrtf: d < 40, far: 200 });
    if (d > 35) A.play('far.' + P[1], { pos: pos, gain: k * (1 - near) * 1.1, bus: 'guns', prio: 4, ref: 45, roll: 1, far: 900, wall: false });
    // the echo belongs to the last shot of a burst: a new shot takes over from the one before
    if (d < 160) {
      var old = A._tail; if (old && old.own === !!o.own && t - old.t < 0.4 && old.v.g) { old.v.g.gain.setTargetAtTime(0, t, 0.07); old.v.end = Math.min(old.v.end, t + 0.4); }
      var v = A.play('tail.' + P[0] + '.' + where, o.own ? { gain: 0.62 * k, bus: 'guns', prio: 6, delay: 0.004 } : { pos: pos, gain: 0.55 * k, bus: 'guns', prio: 4, ref: 28, roll: 1, far: 200, wall: false }); if (v) A._tail = { t: t, v: v, own: !!o.own };
    }
  };
  A.dry = function (pos) { if (!A.play('mech.hammer', { pos: pos, gain: 0.3, bus: 'guns', prio: 5 })) SYN.dry(pos); };
  var MECH = { magOut: ['mech.magOut', 0.22], magIn: ['mech.magIn', 0.21], slide: ['mech.slide', 0.22], bolt: ['mech.bolt', 0.17], shell: ['mech.shell', 0.18], pump: ['mech.pump', 0.2], open: ['mech.open', 0.2], close: ['mech.magIn', 0.21], holster: ['cloth', 0.3], brass: ['case.stone', 0.18] };
  A.mech = function (kind, pos) {   // reload and handling noises: magOut, magIn, slide, bolt, shell, pump, open, close, pin, swing, brass, holster ('close' with nothing being loaded is a car's door: js/nearsound.js has the real one)
    if (!A.ok || kind === 'close' && RP.G.player && !RP.G.player.reload) return; var m = MECH[kind]; if (m && A.play(m[0], { pos: pos, gain: m[1], bus: kind === 'holster' ? 'steps' : 'guns', rev: 0.15, prio: 3, vary: 0.05, delay: kind === 'brass' ? 0.02 : 0, far: 40 })) return; if (!m || !clips[m[0]]) SYN.mech(kind, pos);
  };

  // ------------------------------------------------------------------ impacts, fists, falls, steps
  var HIT = { glass: ['glass.small', 0.45], water: ['bullet.water', 0.4], metal: ['bullet.metal', 0.28], car: ['bullet.metal', 0.32], cloth: ['cloth', 0.35], stone: ['bullet.stone', 0.3], plaster: ['bullet.stone', 0.24], wood: ['bullet.wood', 0.32], dirt: ['bullet.dirt', 0.34], sand: ['bullet.dirt', 0.3], grass: ['bullet.dirt', 0.3], gravel: ['bullet.dirt', 0.34] };
  // Bullets and knocks come many at a time, so they don't build a way out of their own as other sounds do: a dozen are kept, each a volume, a filter and a place,
  // and only the recording is new. Whether a wall is between is looked up once for each two metres and quarter of a second. More than eight in 40 ms is a noise nobody can count.
  var hitV = null, hitSend = null, hitN = 0, hitT = 0, wallAt = new Float64Array(64), wallIs = new Uint8Array(64);
  function hitVoices() {
    hitV = []; hitSend = ctx.createGain(); hitSend.gain.value = 0.2; if (space) hitSend.connect(space.inp);
    for (var i = 0; i < (small ? 7 : 12); i++) { var g = ctx.createGain(), f = ctx.createBiquadFilter(), p = panner(L, 4, 1.1); f.type = 'lowpass'; f.Q.value = 0.4; g.connect(f); f.connect(p); f.connect(hitSend); p.connect(buses.fx); hitV.push({ g: g, f: f, p: p, end: 0, src: null }); }
  }
  function behind(pos, d, t) { if (d < 2) return false; var k = ((pos.x * 0.5 | 0) * 7 + (pos.z * 0.5 | 0) * 13 + (pos.y * 0.5 | 0) * 29) & 63; if (t - wallAt[k] > 0.25 || t < wallAt[k]) { wallAt[k] = t; wallIs[k] = walled(pos, d) ? 1 : 0; } return !!wallIs[k]; }
  function strike(name, pos, d, gain, ref, vary) {
    var c = choose(name), t0 = ctx.currentTime, C = ctx, q = pos; if (!c) return; if (!c.b) q = { x: pos.x, y: pos.y, z: pos.z }; mem.played++;
    need(c, function () {
      if (C !== ctx) return; if (!hitV) hitVoices(); var t = ctx.currentTime, v = hitV[0], i; if (t - t0 > SOON) { mem.late++; return; } for (i = 1; i < hitV.length; i++) if (hitV[i].end < v.end) v = hitV[i];
      if (v.end > t && v.src) v.src.stop(); var w = behind(q, d, t), at = t + (d > 12 ? d / 343 : 0), r = rnd(1 - vary, 1 + vary), s = ctx.createBufferSource(); s.buffer = c.b; s.playbackRate.value = r; s.connect(v.g); v.g.gain.value = gain * c.v * rnd(0.92, 1.06) * (w ? 0.55 : 1); v.f.frequency.value = Math.min(w ? 1100 : 18000, d > 30 ? 20000 / (1 + (d - 30) / 45) : 18000);
      v.p.refDistance = ref; place3(v.p, q); s.start(at, c.o, c.d); v.src = s; v.end = at + c.d / r; c.busyTill = Math.max(c.busyTill, v.end);
    });
  }
  A.impact = function (mat, pos, k) {
    if (!A.ok || !pos) return; var d = dist(pos); if (d > 120) return; k = k || 1; var m = HIT[mat || 'stone'], g = Math.min(1.6, k);
    // a car against something: the heavier the hit, the more of it is torn metal and glass
    if (mat === 'car' && k > 0.55 && clips['crash.big']) { if (k > 1.2) A.play('crash.big', { pos: pos, gain: Math.min(1.1, k * 0.5), ref: 9, rev: 0.5, prio: 8 }); A.play('clang', { pos: pos, gain: Math.min(0.7, k * 0.42), rate: 0.7, ref: 7, rev: 0.3, prio: 6 }); return; }
    if (mat === 'metal' && k > 1.4) m = ['clang.big', 0.35];
    var now = ctx.currentTime; if (now - hitT > 0.04 || now < hitT) { hitT = now; hitN = 0; } if (++hitN > 8 && !ctx.startRendering) return;
    if (m && clips[m[0]]) strike(m[0], pos, d, m[1] * g, 4, 0.08); else SYN.impact(mat, pos, k);
    if ((mat === 'metal' || mat === 'car' || !mat || mat === 'stone') && k >= 1 && hitN < 5 && Math.random() < (mat === 'metal' ? 0.45 : 0.22)) strike('rico', pos, d, 0.2, 5, 0.12);
  };
  A.whiz = function (pos) { if (A.ok && !A.play('whiz', { pos: pos, gain: 0.6, ref: 3, rev: 0.25, prio: 6, vary: 0.08, hrtf: true, wall: false })) SYN.whiz(pos); };
  A.punch = function (pos, k) { if (!A.ok) return; if (!A.play('punch', { pos: pos, gain: 0.8 * (k || 1), rev: 0.15, prio: 7, vary: 0.06, ref: 5 })) return SYN.punch(pos, k); if ((k || 1) >= 1) A.play('slap', { pos: pos, gain: 0.25, prio: 3, ref: 5 }); };
  A.thud = function (pos, k) { if (!A.ok) return; var g = RP.G && RP.G.player && RP.G.player.gmat; if (!A.play(g === 'wood' ? 'body.wood' : g === 'grass' || g === 'dirt' ? 'body.grass' : 'body.stone', { pos: pos, gain: 0.32 * (k || 1), rev: 0.2, prio: 6, ref: 5 })) SYN.thud(pos, k); };
  var STEP = { stone: 'stone', plaster: 'stone', glass: 'stone', wood: 'wood', metal: 'metal', car: 'metal', dirt: 'dirt', sand: 'dirt', gravel: 'gravel', grass: 'grass', water: 'water', cloth: 'cloth', carpet: 'cloth' };
  // Belgian block: the picture the ground is painted from (assets/tex/paving.png, js/city/ground.js; its first number over half: stones)
  A.stones = function (x, z) {
    var m = RP.Ground && RP.Ground.stones; if (!m) return false; x = (x + 1536) / 4 - 0.5; z = (z + 1400) / 4 - 0.5; if (x < 1 || z < 1 || x > m.w - 2 || z > m.h - 2) return false;
    var a = Math.floor(x), b = Math.floor(z), u = x - a, v = z - b, q = function (k, l) { return m.d[l * m.w + k]; };
    return (q(a, b) * (1 - u) + q(a + 1, b) * u) * (1 - v) + (q(a, b + 1) * (1 - u) + q(a + 1, b + 1) * u) * v > 128 && !(RP.City && RP.City.kind && RP.City.kind(x * 4 - 1534, z * 4 - 1398) !== 0);
  };
  A.step = function (mat, pos, loud) {
    if (!A.ok || !pos || dist(pos) > 40) return; loud = loud || 1; var m = STEP[mat] || 'stone', n = m === 'cloth' ? 'cloth' : m === 'stone' && loud > 1.25 ? 'step.run' : 'step.' + m, wet = RP.Weather && RP.Weather.wet || 0;
    if (!A.play(n, { pos: pos, gain: 0.1 * loud, bus: 'steps', rev: 0.35, prio: 2, vary: 0.06, wall: false })) return clips[n] ? null : SYN.step(mat, pos, loud);
    if (wet > 0.35 && m === 'stone' && !A.indoor) A.play('step.water', { pos: pos, gain: 0.06 * wet * loud, bus: 'steps', prio: 1, vary: 0.12, rate: 1.25, len: 0.22, wall: false });
    var p = RP.G && RP.G.player; if (m === 'metal' && p && p.esc && pos === p.pos) A.play('iron', { pos: pos, gain: 0.13 * loud, bus: 'steps', rev: 0.45, prio: 2, vary: 0.08, wall: false });      // (a fire escape: the whole stair answers)
    if (m === 'stone' && loud > 0.5 && !A.indoor && A.stones(pos.x, pos.z)) A.play('step.heel', { pos: pos, gain: (0.05 + Math.random() * 0.06) * loud, bus: 'steps', rev: 0.4, prio: 2, vary: 0.14, delay: Math.random() * 0.035, wall: false });      // (stones that aren't level: the edge of a heel, never twice the same)
    if (loud > 1.4) A.play('cloth', { pos: pos, gain: 0.22, bus: 'steps', prio: 1, wall: false });
  };
  A.explosion = function (pos, k) {
    if (!A.ok) return; k = k || 1; var d = dist(pos); if (!A.play('boom', { pos: pos, gain: 1.25 * k, rev: 0.7, prio: 10, ref: 14, roll: 0.9, far: 1200, vary: 0.05, wall: d > 25 })) return SYN.explosion(pos, k);
    var t = ctx.currentTime + d / 343, g = out(pos, 0.9 * k, 0, { ref: 16, wall: false }); tone(g, t, 1.1, 68, 24, 'sine', 0.9); if (d < 60) { A.play('clang', { pos: pos, gain: 0.35, delay: 0.5, rate: 0.8, prio: 3, ref: 8 }); A.play('glass.big', { pos: pos, gain: 0.3, delay: 0.35, prio: 3, ref: 8 }); }
    A.dip(0.25, 0.9);
  };
  A.glass = function (pos) { if (!A.ok) return; if (!A.play('glass.big', { pos: pos, gain: 0.42, rev: 0.4, prio: 7, ref: 6, vary: 0.06 })) SYN.impact('glass', pos, 1.5); };
  // the horn of a car: `len` seconds, `twice` for a double beep
  // A driver who can't get on blows it, waits, blows it again, and then gives up more and more: from one spot after 4, 8, 16, 32 seconds, and not two cars of one queue in the same breath
  var hoots = [], blown = [], QUEUE = [0, 1.8, 4, 8, 13, 18]; function patient(pos) {
    var g = RP.G, v = g && g.player && g.player.vehicle, L = RP.Vehicles && RP.Vehicles.list || [], t = ctx.currentTime, i, h, b = null, n = 0, near = -99; if (!pos || v && v.pos === pos) return true; for (i = 0; i < L.length; i++) if (L[i].pos === pos && L[i].alarm > 0) return true;      // (you, and an alarm, as often as they like)
    for (i = hoots.length - 1; i >= 0; i--) { h = hoots[i]; if (t - h.t > 45) hoots.splice(i, 1); else if (Math.hypot(h.x - pos.x, h.z - pos.z) < 4) b = h; }
    for (i = blown.length - 1; i >= 0; i--) { h = blown[i]; if (t - h.t > 45) blown.splice(i, 1); else if (Math.hypot(h.x - pos.x, h.z - pos.z) < 45) { n++; near = Math.max(near, h.t); } }
    if (t - near < QUEUE[Math.min(n, 5)]) return false;      // (a queue is one crowd: the more horns there were in three quarters of a minute, the longer until the next one)
    if (b) { if (t - b.t < b.gap) return false; b.gap = Math.min(32, b.gap * 2); b.t = t; } else hoots.push({ x: pos.x, z: pos.z, t: t, gap: 4 }); blown.push({ x: pos.x, z: pos.z, t: t }); return true;
  }
  A.horn = function (pos, len, twice) {
    if (!A.ok || !patient(pos)) return; if (!A.has('horn')) return SYN.horn(pos, len, twice); len = len || 0.4; var o = { pos: pos, gain: 0.3, bus: 'cars', ref: 7, roll: 1, far: 260, rev: 0.35, len: len, vary: 0.06 };
    A.play('horn', o); if (twice) { o.delay = len + 0.12; A.play('horn', o); }
  };

  // ------------------------------------------------------------------ voices, alarm, screens
  // ------------------------------------------------------------------ people
  // A.say('police.stop', { pos, who, gain, sub: 'Officer' }): somebody calls something out. `who` is anything that stands for the person (they
  // keep their voice); with `sub` the words also go up as a subtitle, in the player's language. Groups and lines: tools/sound/street.py
  // (guard, police, crowd, driver). At most three people at a time, and never two in the same half second
  // near you; it returns the words it said, or null.
  var talkers = [], ids = window.WeakMap ? new WeakMap() : null, nid = 0, wantVoices = false, words = null, waiting = null;
  function voiceOf(who) { if (who == null) return Math.floor(Math.random() * 60); if (typeof who === 'number') return Math.abs(who | 0); if (!ids) return 0; var n = ids.get(who); if (n == null) ids.set(who, n = nid++); return n; }
  function voices() { if (!wantVoices) { wantVoices = true; A.load(['voices']); } return index && index.voices && clips['say.guard.out.0.0']; }
  // a man's voice (0) or a woman's (1) for whoever stands at that point
  function sexOf(o) { if (!o) return null; if (o.fem != null) return o.fem ? 1 : 0; var L = RP.G && RP.G.guards || [], i, q = o.pos || o; for (i = 0; i < L.length; i++) if (L[i] === o || L[i].pos === q) return L[i].actor && L[i].actor.sex === 'f' ? 1 : 0; L = RP.Peds && RP.Peds.list || []; for (i = 0; i < L.length; i++) if (L[i] === o || L[i].pos === q) return L[i].fem ? 1 : 0; return null; }
  function speak(line, o) {                              // 'police.stop.1'
    var n = 0, t = ctx.currentTime, d = o.pos ? dist(o.pos) : 0; if (d > 70 || !o.pos) return null;
    talkers = talkers.filter(function (x) { return x.end > t; }); if (talkers.length > 2 || talkers.some(function (x) { return t - x.at < 0.5; })) return null;
    while (clips['say.' + line + '.' + n]) n++; if (!n) return null; var id = voiceOf(o.who), sex = sexOf(o.who), v = n === 2 && sex != null ? sex : id % n, name = 'say.' + line + '.' + v;
    var r = A.play(name, { pos: o.pos, bus: 'voice', gain: (o.gain || 1) * 0.32, rev: 0.25, ref: 5, far: 70, rate: 0.95 + (id * 7 % 11) * 0.01, vary: 0.01, prio: 7, hrtf: true, late: 0.4 });      // (each a little higher or lower than the next: two voices, eleven people)
    if (r) talkers.push({ at: t, end: t + clips[name][0].d }); return r;
  }
  // The radio of City Patrol and of the guards' control room: one set, one voice, so one line at a time. The words are the game's (index.json, dispatch.said: every sentence in
  // pieces, street names and cars among them). A line that comes while another is being said waits for it, five seconds at most (the newest one wins); the same words don't come
  // twice in thirty seconds, nor the same sentence about another corner in twelve.
  //   RP.Audio.patrol('Roadblock at {p}.', { p: 'W 42 St & 7 Av' }, { name: 'Patrol radio: ' })      says it, with its subtitle when it is said, not before. False: said just now
  var air = A.air = { end: 0, next: null, words: {}, kind: {}, log: [] }, sets = null;
  function dispatch() { if (!air.asked) { air.asked = true; A.load(['dispatch'], 1); } return index && index.dispatch && clips['air.s0']; }
  function place(q) {   // 'W 42 St & 7 Av' -> the clips of it; a street nobody recorded is lost in the static
    var o = []; String(q || '').split(' & ').forEach(function (n, i) { if (i) o.push('and'); var m = n.match(/^([EW]) (\d.*)$/); if (m) { o.push(m[1]); n = m[2]; } o.push('p:' + n); }); return o;
  }
  function onAir(x) {
    var t = ctx.currentTime, at = 0.16, said = 0, L = index.dispatch.said[x.t], id = x.t + '|' + (x.p || '') + '|' + (x.c || ''); if (!L) return false; if (talking) return false;
    if (t - (air.words[id] || -99) < 30 || t - (air.kind[x.t] || -99) < 12) return false; if (t < air.end) { x.until = t + 5; air.next = x; return true; }
    A.play('squelch', { bus: 'ui', gain: 0.34 }); L.forEach(function (k) {
      (k === '{p}' ? place(x.p) : k === '{c}' ? ['c:' + String(x.c || '').replace(', tagged', '')] : [k]).forEach(function (c) { var q = clips['air.' + c]; if (!q) { A.play('crackle', { bus: 'ui', gain: 0.5, delay: at, len: 0.45, vary: 0 }); at += 0.4; return; } A.play('air.' + c, { bus: 'ui', gain: 0.27, delay: at, vary: 0, rev: 0, prio: 8, late: 0.25 }); said++; at += q[0].d - (k[0] === '{' ? 0.07 : 0); });
    });
    for (var h = 0.05; h < at; h += 0.9) A.play('crackle', { bus: 'ui', gain: 0.2, delay: h, prio: 1 }); A.play('squelch', { bus: 'ui', gain: 0.28, delay: at + 0.05 }); air.end = t + at + 0.35; air.words[id] = air.kind[x.t] = t; air.log.push([t, air.end, x.text]); if (air.log.length > 40) air.log.shift();
    if (x.show) RP.emit('sub', x.text, Math.max(2.5, at + 0.4)); return said > 0;
  }
  function airing() { var x = air.next; if (!x || ctx.currentTime < air.end) return; air.next = null; if (ctx.currentTime < x.until + (x.show ? 4 : 0)) { x.show = true; onAir(x); } }
  A.patrol = function (line, o, how) {
    o = o || {}; var x = { t: line, p: o.p, c: o.c, show: true, text: RP.t(how && how.name || 'Patrol radio: ') + RP.t(line, o) };
    if (!A.ok || held && !ctx.startRendering || !dispatch() || !index.dispatch.said[line]) { RP.emit('sub', x.text, 3); if (A.ok) SYN.radio(); return true; } return onAir(x);
  };
  // which sentence a subtitle is, whatever the language, and which corner and car are in it
  function sentence(said) {
    if (!sets) sets = Object.keys(index.dispatch.said).map(function (t) { var k = [], w = RP.t(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\{([pc])\\\}/g, function (a, c) { k.push(c); return '(.*?)'; }); return { t: t, k: k, r: new RegExp('^' + w + '$') }; });
    for (var i = 0; i < sets.length; i++) { var m = said.match(sets[i].r); if (m) { var x = { t: sets[i].t }; sets[i].k.forEach(function (c, j) { x[c] = m[j + 1]; }); return x; } } return null;
  }
  A.say = function (key, o) {
    if (!A.ok || held && !ctx.startRendering || !voices()) return null; o = o || {}; var n = 0, S = index.voices.said, k; while (S[key + '.' + n]) n++; if (!n) return null; k = Math.floor(Math.random() * n); if (n > 1 && last[key] === k) k = (k + 1) % n; last[key] = k;
    if (!speak(key + '.' + k, o)) return null; var x = S[key + '.' + k]; if (o.sub) RP.emit('sub', RP.t(o.sub) + ': ' + RP.t(x), 2.2); return x;
  };
  // js/ai.js asks for a voice and puts the words up a moment later in the same step: when those words are among the recorded ones, they are heard; if not, a murmur
  function later(kind, pos, urgent) { voices(); dispatch(); if (waiting) murmur(); waiting = { kind: kind, pos: pos, urgent: urgent }; setTimeout(function () { if (waiting) murmur(); }, 0); }
  function murmur() { var w = waiting; waiting = null; if (w.kind === 'radio') { if (ctx.currentTime < air.end) return; air.end = ctx.currentTime + 1.6; return SYN.radio(); }
    var L = RP.Vehicles && RP.Vehicles.list, i; if (L) for (i = 0; i < L.length; i++) if (L[i].pos === w.pos) { if (!A.say('driver.horn', { pos: w.pos, who: L[i] })) SYN.bark(w.pos, w.urgent); return; }      // (js/traffic.js: a driver leaning out)
    SYN.bark(w.pos, w.urgent);
  }
  A.radio = function () { if (A.ok) later('radio'); };
  A.bark = function (pos, urgent) { if (A.ok && pos) later('guard', pos, urgent); };
  if (RP.on) RP.on('busted', function () { var p = RP.G && RP.G.player; if (p) A.say('police.got', { pos: { x: p.pos.x + 0.8, y: p.pos.y + 1.6, z: p.pos.z + 0.8 } }); });
  if (RP.on) RP.on('sub', function (text) {
    if (typeof text !== 'string') return; if (!waiting) { var on = RP.t('Radio') + ': ', y; if (A.ok && text.indexOf(on) === 0 && dispatch() && (y = sentence(text.slice(on.length)))) { y.text = text; onAir(y); } return; }      // (the guards' own radio, when nobody said beforehand that it would speak)
    var i = text.indexOf(': '), w = waiting, said = i < 0 ? text : text.slice(i + 2), x, k;
    if (w.kind === 'radio') { if (dispatch() && (x = sentence(said))) { waiting = null; x.text = text; onAir(x); } return; }
    if (!voices()) return; if (!words) { words = {}; for (k in index.voices.said) { x = index.voices.said[k]; words[x] = words[x] || k; if (x.indexOf('{p}') < 0) words[RP.t(x)] = words[RP.t(x)] || k; } }
    k = words[said] || words[text] || heardAs(said); if (k) { waiting = null; speak(k, { pos: w.pos, who: w.pos }); }
  });
  var streets = null; function heardAs(said) {   // (a shout with the street in it)
    if (!streets) streets = Object.keys(index.voices.said).filter(function (k) { return index.voices.said[k].indexOf('{p}') >= 0; }).map(function (k) { return [k, RP.t(index.voices.said[k]).split('{p}')]; });
    for (var i = 0; i < streets.length; i++) if (said.indexOf(streets[i][1][0]) === 0 && said.slice(-streets[i][1][1].length) === streets[i][1][1]) return streets[i][0]; return null;
  }
  // what the player does to people is answered: by the one it happens to, or by somebody across the street if there are people about
  var CRY = { carjack: 'driver.taken', robbery: 'crowd.rob', theft: 'crowd.rob', assault: 'crowd.gun', brandish: 'crowd.gun', shot: 'crowd.fright', hitrun: 'crowd.car', crash: 'driver.hit' }, cried = -9;
  // doors in rooms, by what they're made of (js/rooms.js: RP.emit('door', room, part, open)); the story's own doors have a name and
  // no part: heard two steps in front of you. The safe has its own sound (js/rooms/rob.js).
  var set = null; A.doors = 0; if (RP.on) RP.on('door', function (room, part, to) {
    if (!ctx || part === 'safe') return; var r = RP.Rooms && RP.Rooms.all[room], p = r && r.parts[part], open = p ? to : part, q, roll = p && p.kind === 'roll', m, id;
    if (p) { if (roll && p.q.i) return; q = r.at(p.q.at[0], 1.1, p.q.at[2]); if (dist(q) > 45) return; m = p.q.mat || (roll ? 'metal' : 'wood'); } else { q = { x: L.x + 1, y: L.y, z: L.z + 1 }; m = 'metal'; }
    A.doors++; id = /glass/.test(m) ? 'door.shop' : /metal|steel|iron/.test(m) ? 'door.metal' : open ? 'door.wood.open' : 'door.wood.shut';
    A.play(id, { pos: q, gain: 0.55, ref: 3, vary: 0.05, rev: 0.4, delay: open || roll ? 0 : 0.3 }); if (roll) A.play('door.metal', { pos: q, gain: 0.5, ref: 3, rate: 0.85, rev: 0.4, delay: 2.35 });      // (it takes 2.4 s to go up)
  });
  // a story line over the radio: the set opens, and closes behind it
  if (RP.on) RP.on('line', function (o) { var on = !!(o && o.via === 'radio'); if (on && !set) { A.play('squelch', { bus: 'ui', gain: 0.34 }); A.play('crackle', { bus: 'ui', gain: 0.3, delay: 0.1 }); } else if (set && !on) A.play('squelch', { bus: 'ui', gain: 0.28 }); set = on; });
  A.cries = true; if (RP.on) RP.on('crime', function (e) {
    var k = e && CRY[e.kind], v = e && e.victim, at = v && v.alive !== false && v.pos, S = RP.CitySound && RP.CitySound.last, a; if (!A.ok || !A.cries || !k || talking || ctx.currentTime - cried < 5) return; if (e.kind === 'theft' && !at) return;
    if (!at) { if (!e.pos || !S || S.room || S.people < 0.2) return; a = Math.random() * 6.3; at = { x: e.pos.x + Math.cos(a) * 14, y: (e.pos.y || 0) + 1.6, z: e.pos.z + Math.sin(a) * 14 }; if (e.kind !== 'shot') k = e.kind === 'hitrun' ? 'crowd.fright' : k; }
    cried = ctx.currentTime; setTimeout(function () { A.say(k, { pos: at, who: v || null }); }, 350);
  });
  var alarmNode = null;
  A.alarm = function (on) {
    if (!A.ok) return; if (on && alarmNode) return;
    // the old bell on the wall: loud at first, then it goes on more quietly, because it goes on for a while
    if (on && clips['alarm.bell']) { var b = A.loop('alarm.bell', { gain: 0.16, bus: 'fx', rev: 0.25, start: 0, fade: 0.01 }); alarmNode = { bell: b }; setTimeout(function () { if (alarmNode && alarmNode.bell === b) b.gain(0.07, 2); }, 6000); return; }
    if (!on && alarmNode && alarmNode.bell) { alarmNode.bell.stop(0.05); alarmNode = null; return; }
    if (on && !alarmNode) {
      var o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = 700; lfo.frequency.value = 0.8; lg.gain.value = 220; lfo.connect(lg); lg.connect(o.frequency);
      g.gain.value = 0.035; o.connect(g); g.connect(buses.fx); o.start(); lfo.start(); alarmNode = { o: o, l: lfo, g: g };
    } else if (!on && alarmNode) { var t = ctx.currentTime; alarmNode.g.gain.setTargetAtTime(0, t, 0.3); alarmNode.o.stop(t + 2); alarmNode.l.stop(t + 2); alarmNode = null; }
  };
  var UI = { tick: 2.2, ok: 0.45, hit: 1.4, head: 1.2, kill: 0.7, alert: 1.8, objective: 0.4, cash: 0.4 };
  A.ui = function (kind) {
    if (!A.ok || held && !ctx.startRendering) return; var t = ctx.currentTime, d = out(null, UI[kind] || 0.6, 0, { bus: 'ui' });
    if (kind === 'message' || kind === 'buzz') { if (!A.play(kind === 'buzz' ? 'phone.buzz' : 'phone.msg', { bus: 'ui', gain: 0.5, vary: 0 })) tone(d, t, 0.12, 1046, 1046, 'sine', 0.2); }
    else if (kind === 'tick') tone(d, t, 0.03, 1800, 1500, 'triangle', 0.2);
    else if (kind === 'ok') { tone(d, t, 0.08, 880, 880, 'triangle', 0.25); tone(d, t + 0.08, 0.12, 1320, 1320, 'triangle', 0.25); }
    // hits: a dull body thwack under the tick, so a hit sounds like it struck something; a head shot rings; a kill lands with a deep thump
    else if (kind === 'hit') { tone(d, t, 0.05, 2400, 2000, 'square', 0.05); noise(d, t, 0.07, 'bandpass', 750, 1.1, 0.55); tone(d, t, 0.08, 170, 80, 'sine', 0.6); }
    else if (kind === 'head') { tone(d, t, 0.12, 3100, 2900, 'triangle', 0.16); noise(d, t, 0.06, 'bandpass', 900, 1.1, 0.5); tone(d, t, 0.08, 190, 90, 'sine', 0.6); }
    else if (kind === 'kill') { tone(d, t, 0.06, 1500, 1500, 'square', 0.06); tone(d, t + 0.05, 0.08, 2000, 2000, 'square', 0.05); tone(d, t, 0.22, 130, 42, 'sine', 0.9); noise(d, t, 0.1, 'lowpass', 300, 0.8, 0.6); }
    else if (kind === 'alert') tone(d, t, 0.12, 600, 900, 'sawtooth', 0.12);
    else if (kind === 'objective') { tone(d, t, 0.15, 523, 523, 'sine', 0.3); tone(d, t + 0.12, 0.15, 659, 659, 'sine', 0.3); tone(d, t + 0.24, 0.3, 784, 784, 'sine', 0.3); }
    else if (kind === 'cash') { if (!A.play('coins', { gain: 0.35, bus: 'ui' })) tone(d, t, 0.1, 1900, 2100, 'triangle', 0.2); tone(d, t + 0.06, 0.18, 2090, 2090, 'triangle', 0.1); }
  };
  A.ambient = function () {};                            // (the city's background is js/citysound.js, which listens for itself)

  // ------------------------------------------------------------------ the stand-ins: made on the spot from noise and tones
  function noise(dest, t0, dur, type, freq, q, gain, attack) {
    var s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; var f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq || 1000; f.Q.value = q || 0.7;
    var g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + (attack || 0.002)); g.gain.exponentialRampToValueAtTime(0.0008, t0 + Math.max(dur, (attack || 0.002) + 0.005));
    s.connect(f); f.connect(g); g.connect(dest); s.start(t0, Math.random() * 1.5); s.stop(t0 + dur + 0.05); return f;
  }
  function tone(dest, t0, dur, f0, f1, type, gain) {
    var o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
    var g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + 0.002); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur); o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  A.tone = tone; A.noise = noise; A.out = out;
  var SG = {   // crack (noise band Hz, gain), body (thump Hz), tail length, loudness
    pistol: [2600, 0.9, 150, 0.18, 1], revolver: [1800, 1.1, 110, 0.3, 1.3], smg: [3000, 0.8, 170, 0.14, 0.9], rifle: [2200, 1.0, 120, 0.22, 1.2], rifle2: [1900, 1.1, 105, 0.26, 1.3], shotgun: [1400, 1.2, 85, 0.32, 1.4],
    shotgun2: [1200, 1.3, 80, 0.36, 1.5], sniper: [1500, 1.3, 90, 0.5, 1.6], mg: [2000, 1.05, 100, 0.25, 1.25], gl: [600, 0.6, 70, 0.15, 0.8], rl: [500, 0.9, 60, 0.6, 1.2]
  };
  var SYN = A.syn = {
    shot: function (profile, pos, o) {
      var P = SG[profile] || SG.pistol, d = pos ? dist(pos) : 0, t0 = ctx.currentTime + d / 343, far = clamp((d - 40) / 260, 0, 1), dest = out(o.own ? null : pos, P[4] * 0.6 * (o.gain || 1) * (o.suppressed ? 0.25 : 1) * (1 - far * 0.5), 0.6, { bus: 'guns', lp: 9000 - far * 7800 });
      noise(dest, t0, 0.05 + P[3] * 0.25, 'bandpass', P[0] * rnd(0.9, 1.1), 0.6, P[1] * 0.9); noise(dest, t0, 0.012, 'highpass', 4000, 0.5, P[1] * 0.6 * (1 - far)); tone(dest, t0, 0.09 + P[3] * 0.2, P[2] * 1.6, P[2] * 0.5, 'sine', 1.1); noise(dest, t0 + 0.01, P[3], 'lowpass', 500, 0.5, 0.5);
      if (!o.suppressed && t0 - A.t0 > 0.28) { A.t0 = t0; noise(dest, t0 + 0.03, 0.7 + P[3] * 2.2, 'lowpass', 900 - far * 400, 0.4, 0.18, 0.03); }
    },
    dry: function (pos) { noise(out(pos, 0.5), ctx.currentTime, 0.03, 'highpass', 3000, 1, 0.6); },
    mech: function (kind, pos) {
      var t = ctx.currentTime, d = out(pos, 1.3, 0.1);
      if (kind === 'pin') tone(d, t, 0.08, 2600, 2400, 'triangle', 0.15); else if (kind === 'swing') noise(d, t, 0.2, 'bandpass', 700, 0.8, 0.5, 0.06); else if (kind === 'brass') { tone(d, t + 0.05, 0.08, 4200, 3800, 'triangle', 0.05); tone(d, t + 0.15, 0.06, 3900, 3500, 'triangle', 0.03); }
      else if (kind === 'holster') noise(d, t, 0.1, 'bandpass', 800, 1, 0.3, 0.02); else { noise(d, t, 0.05, 'bandpass', 1900, 2, 0.7); if (kind === 'slide' || kind === 'bolt' || kind === 'pump' || kind === 'magIn') noise(d, t + (kind === 'magIn' ? 0.03 : 0.14), 0.06, 'bandpass', 2300, 2, 0.8); }
    },
    impact: function (mat, pos, k) {
      var t = ctx.currentTime, d = out(pos, 1.5 * (k || 1), 0.25), i;
      if (mat === 'metal' || mat === 'car') { tone(d, t, 0.18, rnd(2400, 3900), 1800, 'triangle', 0.18); noise(d, t, 0.04, 'highpass', 3000, 1, 0.5); } else if (mat === 'glass') { for (i = 0; i < 5; i++) tone(d, t + i * 0.012, 0.12, rnd(3000, 7000), 2500, 'sine', 0.08); noise(d, t, 0.15, 'highpass', 5000, 1, 0.5); }
      else if (mat === 'wood') { noise(d, t, 0.06, 'bandpass', 900, 2, 0.9); tone(d, t, 0.05, 320, 200, 'sine', 0.3); } else if (mat === 'water') noise(d, t, 0.25, 'lowpass', 1200, 0.7, 0.7, 0.01); else if (mat === 'flesh') { noise(d, t, 0.05, 'lowpass', 600, 1, 0.6); tone(d, t, 0.06, 160, 80, 'sine', 0.2); }
      else if (mat === 'dirt' || mat === 'sand' || mat === 'grass') noise(d, t, 0.07, 'lowpass', 900, 0.7, 0.8); else { noise(d, t, 0.05, 'bandpass', rnd(1500, 2300), 1.2, 0.9); noise(d, t, 0.1, 'lowpass', 500, 0.7, 0.5); noise(d, t + 0.03, 0.16, 'highpass', 3500, 0.7, 0.1, 0.01); }     // (a chip out of stone, and the grit after it)
    },
    whiz: function (pos) { var t = ctx.currentTime, d = out(pos, 2.4, 0.25, { ref: 3, hrtf: true, wall: false }); noise(d, t, 0.007, 'highpass', 2500, 0.7, 1.4, 0.0005); noise(d, t + 0.004, 0.13, 'bandpass', rnd(1900, 3200), 3, 0.7, 0.02); },
    punch: function (pos, k) { var t = ctx.currentTime, d = out(pos, 0.9 * (k || 1), 0.1); noise(d, t, 0.06, 'lowpass', 900, 1, 1.2); tone(d, t, 0.09, 140, 60, 'sine', 0.9); noise(d, t, 0.02, 'highpass', 2500, 1, 0.4); },
    thud: function (pos, k) { var t = ctx.currentTime, d = out(pos, 0.7 * (k || 1), 0.1); tone(d, t, 0.15, 90, 40, 'sine', 1); noise(d, t, 0.12, 'lowpass', 400, 0.7, 0.8); },
    step: function (mat, pos, loud) {
      var t = ctx.currentTime, d = out(pos, 0.12 * (loud || 1), 0, { bus: 'steps' }); if (mat === 'sand' || mat === 'dirt' || mat === 'grass') noise(d, t, 0.09, 'lowpass', 700, 0.7, 0.9, 0.01); else if (mat === 'wood') { noise(d, t, 0.05, 'bandpass', 600, 1.5, 1); tone(d, t, 0.04, 180, 120, 'sine', 0.3); }
      else if (mat === 'metal' || mat === 'car') noise(d, t, 0.05, 'bandpass', 2200, 2, 0.7); else if (mat === 'water') noise(d, t, 0.14, 'lowpass', 1500, 0.8, 0.8, 0.02); else { noise(d, t, 0.045, 'bandpass', 1600, 1.3, 0.9); noise(d, t, 0.03, 'lowpass', 300, 0.7, 0.6); }
    },
    explosion: function (pos, k) { var dd = dist(pos), t = ctx.currentTime + dd / 343, d = out(pos, 1.6 * k, 1); noise(d, t, 1.6, 'lowpass', 600, 0.6, 1.6, 0.005); tone(d, t, 0.8, 70, 25, 'sine', 1.6); noise(d, t, 0.15, 'highpass', 2000, 0.5, 0.8 * Math.max(0, 1 - dd / 150)); noise(d, t + 0.2, 1.8, 'lowpass', 220, 0.5, 0.7, 0.2); },
    // two detuned square notes through a low-pass
    horn: function (pos, len, twice) {
      var t0 = ctx.currentTime, dest = out(pos, 0.034, 0.4, { lp: 1900, bus: 'cars', ref: 6 }), n = len || 0.3; (twice ? [0, 0.22] : [0]).forEach(function (dt) {
        [415, 523].forEach(function (f) { var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0, t0 + dt); g.gain.linearRampToValueAtTime(0.5, t0 + dt + 0.015); g.gain.setValueAtTime(0.5, t0 + dt + n); g.gain.linearRampToValueAtTime(0, t0 + dt + n + 0.04); o.connect(g); g.connect(dest); o.start(t0 + dt); o.stop(t0 + dt + n + 0.06); });
      });
    },
    radio: function () { var t = ctx.currentTime, d = out(null, 0.8, 0, { bus: 'ui' }), b = ctx.createBiquadFilter(); noise(d, t, 0.08, 'bandpass', 2400, 2, 0.8); tone(d, t, 0.05, 1200, 1200, 'square', 0.04); b.type = 'bandpass'; b.frequency.value = 1300; b.Q.value = 1.5; b.connect(d); for (var i = 0; i < 6; i++) tone(b, t + 0.1 + i * 0.09, 0.08, rnd(180, 300), 140, 'sawtooth', 0.08); noise(d, t + 0.7, 0.06, 'bandpass', 2400, 2, 0.6); },
    bark: function (pos, urgent) { var t = ctx.currentTime, d = out(pos, urgent ? 0.6 : 0.35, 0.2), b = ctx.createBiquadFilter(), n = 3 + Math.floor(Math.random() * 4); b.type = 'bandpass'; b.frequency.value = 900; b.Q.value = 0.8; b.connect(d); for (var i = 0; i < n; i++) tone(b, t + i * 0.11, 0.1, (urgent ? 210 : 150) + Math.random() * 60, 120, 'sawtooth', 0.12); }
  };
})();
