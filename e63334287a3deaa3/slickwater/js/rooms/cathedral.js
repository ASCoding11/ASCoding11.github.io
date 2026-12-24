/*
 * St Patrick's Cathedral, inside (tools/rooms/rooms/cathedral.py): the building is js/city/landmarks/midtown.js, the way in its bronze doors on Fifth Avenue. Open from seven to nine.
 * Nothing in here can be taken. A candle for a wish; a pew where City Patrol gives up on you; and the wooden box by the second-last window: a tenth of what you took since the last time, and it is
 * forgotten, however many of them are outside. At six somebody practises the organ, which is played here on the spot, note by note (organ() below); ten dollars does it at any hour.
 * (The room is measured from its middle, 42 m in: a place in it is kept in 16 bits and reaches 64 m either way. The numbers here count from the doors, less MID.)
 *   points: cathedral.front .mouth .usher .candles .candles2 .pew .rail .north .south .box .organ
 */
(function () {
  'use strict';
  var PI = Math.PI, DOOR = { x: 602.9, y: 1.2, z: -444.7 }, OPEN = 7, SHUT = 21, MID = 42, WISH = 2, TUNE = 10, ids = [], folk = [], day = null, open = null, lit = 0, said = 0, tune = null, save = null;
  var SAYS = ['Three hundred and thirty feet from door to altar. Most people walk it slower on the way back.', 'The big window over the organ is best at four. So is the organist.', 'You can stay as long as you like. The pews were not built for it.'];
  function P() { return RP.G.player; }
  function mem() { return save || (save = RP.part('cathedral', { owe: 0 })); }
  function isOpen() { var h = RP.Clock.h; return h >= OPEN && h < SHUT; }
  function calm() { var s = RP.Rob && RP.Rob.state('cathedral'); return !(s && s.fear); }
  function seen() { return !!(RP.Police && RP.Police.level > 0 && RP.Police.seen); }
  function play(n, p, g) { if (RP.Audio.play) RP.Audio.play(n, { pos: p, gain: g }); }
  function put(q, yaw) { RP.HUD.fade(function () { var p = P(); p.pos.set(q.x, q.y, q.z); if (p.vel) p.vel.set(0, 0, 0); p.yaw = yaw; p.ppos = null; p.fallStart = q.y; if (RP.Cam.reset) RP.Cam.reset(p); RP.Cam.yaw = yaw; }); }
  function sub(who, t, sec) { RP.emit('sub', (who ? RP.t(who) + ': ' : '') + RP.t(t), sec || 4); }
  function due() { return Math.ceil(mem().owe / 10 / 5) * 5; }

  // ------------------------------------------------------------------ the organ: four voices and the pedals, our own sixteen bars in D. Every line: beats, then the notes from the bass up (0 is D3)
  var SONG = [[2, -12, 0, 7, 12, 16], [2, -7, 2, 7, 11, 17], [2, -3, 0, 4, 12, 19], [2, -5, -1, 7, 14, 17], [2, -7, 0, 5, 9, 16], [1, -5, 2, 5, 11, 14], [1, -5, -1, 5, 11, 12], [4, -12, 0, 4, 7, 12], [2, -3, 4, 9, 12, 21], [2, 2, 5, 9, 14, 21], [2, -5, 2, 7, 11, 19], [2, 0, 4, 7, 12, 16],
    [2, -7, 0, 9, 12, 17], [2, -8, -1, 7, 14, 16], [2, -10, 2, 5, 9, 14], [2, -5, -1, 7, 11, 14], [2, -12, 0, 7, 12, 19], [2, -1, 2, 7, 11, 19], [2, -3, 4, 9, 12, 21], [2, -7, 5, 9, 12, 24], [2, -8, 0, 7, 12, 19], [1, -10, 2, 5, 9, 17], [1, -5, 2, 7, 11, 14], [6, -12, 0, 4, 7, 12]], BEAT = 0.78;
  function organ(r) {
    var A = RP.Audio, C = A.ctx; if (!A.ok || !C || tune) return false; var g = A.out(r.points.pipes, 0.16, 1.1, { ref: 14, roll: 0.7, wall: false }), K = 14, re = new Float32Array(K), im = new Float32Array(K), i, t = C.currentTime + 0.15, w;
    [0, 1, 0.62, 0.18, 0.42, 0.06, 0.12, 0.03, 0.2, 0, 0.03, 0, 0.05, 0].forEach(function (v, i) { im[i] = v; }); w = C.createPeriodicWave(re, im); tune = { g: g, end: 0, L: [], C: C };
    SONG.forEach(function (c) {
      var d = c[0] * BEAT; for (i = 1; i < c.length; i++) {
        var f = 146.83 * Math.pow(2, c[i] / 12), o = C.createOscillator(), e = C.createGain(), v = i === 1 ? 0.34 : i === c.length - 1 ? 0.26 : 0.17; o.setPeriodicWave(w); o.frequency.value = f; o.detune.value = (i % 3 - 1) * 3; o.connect(e); e.connect(g);
        e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + 0.07); e.gain.setValueAtTime(v, t + d - 0.05); e.gain.linearRampToValueAtTime(0, t + d + 0.14); o.start(t); o.stop(t + d + 0.16); tune.L.push(o);
      } t += d;
    }); tune.end = t + 0.5; return true;
  }
  function still(k) { if (!tune) return; var q = tune, t = q.C.currentTime; tune = null; try { q.g.gain.setTargetAtTime(0, t, k || 0.3); q.L.forEach(function (o) { o.stop(t + (k || 0.3) * 5); }); } catch (e) { /* its audio is gone already */ } }

  // ------------------------------------------------------------------ the people
  function pewAt(row, x) { return [x, 8.4 + 1.12 * row + 0.36]; }
  // rounds: up the middle, across before the rail and down an aisle
  var ROUND = [[-0.55, 3.0], [-0.55, 53.4], [-10.4, 53.4], [-11.4, 40], [-12.0, 22.9], [-11.2, 10], [-9.8, 3.0]], TURN = [[0.55, 3.2], [9.8, 3.0], [11.2, 12], [12.0, 30.1], [11.4, 42], [10.4, 55.2], [0.55, 55.2]], LOOK = { 1: 0, 4: -PI / 2 }, LOOK2 = { 3: PI / 2, 6: 0 };
  function add(r, x, z, yaw, o) { var w = r.at(x, 0, z - MID), h = RP.Crowd.add(Object.assign({ x: w.x, y: r.fl, z: w.z, yaw: r.yaw + yaw, act: 'sit', speed: 0, kind: 'guest', brolly: false, carry: null }, o)); if (h) { h.p = [x, z]; h.held = h.wait = 0; folk.push(h); } return h; }
  function people(r) {
    if (!RP.Crowd || RP.Crowd.ready && !RP.Crowd.ready()) return; var k, q, n = RP.Clock.h > 9 && RP.Clock.h < 19 ? 17 : 8, L, at, h;
    for (k = 0; k < n; k++) { q = pewAt((k * 11 + 4) % 33, (k % 2 ? 1 : -1) * (1.7 + k * 7 % 5 * 0.85)); add(r, q[0], q[1], 0, {}); }
    [[1.6, 54.4, 0, 'film'], [-12.6, 31.0, -PI / 2, 'stand'], [-1.8, 7.2, PI, 'film'], [12.6, 15.6, PI / 2, 'stand']].forEach(function (b) { add(r, b[0], b[1], b[2], { act: b[3] }); });
    for (k = 0; k < 6; k++) { L = k % 2 ? TURN : ROUND; at = k * 3 % L.length; h = add(r, L[at][0], L[at][1], 0, { act: 'walk' }); if (h) { h.L = L; h.i = (at + 1) % L.length; h.pace = 0.75 + k % 3 * 0.12; } }
  }
  function home() { folk.forEach(function (h) { RP.Crowd.remove(h); }); folk = []; }
  function turn(h, to, k) { var d = Math.atan2(Math.sin(to - h.yaw), Math.cos(to - h.yaw)); h.yaw += Math.max(-k, Math.min(k, d)); }
  function ahead(h, x, z, dx, dz) { var ex = x - h.p[0], ez = z - h.p[1], f = ex * dx + ez * dz; return f > 0 && f < 0.85 && Math.abs(ex * dz - ez * dx) < 0.45; }
  function walk(r, dt) {
    var me = r.loc(P().pos.x, P().pos.z), i, j, h, o, g, dx, dz, d, w, stop, sx, sz, S;
    for (i = 0; i < folk.length; i++) {
      h = folk[i]; if (!h.L || h.hid) continue; if (h.wait > 0) { h.wait -= dt; h.speed = 0; h.act = h.shows ? 'film' : 'stand'; turn(h, h.look, dt * 2.5); continue; }
      g = h.L[h.i]; dx = g[0] - h.p[0]; dz = g[1] - h.p[1]; d = Math.hypot(dx, dz); if (d < 0.25) { S = (h.L === ROUND ? LOOK : LOOK2)[h.i]; if (S !== undefined) { h.wait = 6 + (h.i * 5 + i) % 7; h.look = r.yaw + S; h.shows = i % 2; } h.i = (h.i + 1) % h.L.length; continue; } dx /= d; dz /= d;
      stop = ahead(h, me.x, me.z + MID, dx, dz); for (j = 0; j < folk.length && !stop; j++) { o = folk[j]; stop = o !== h && o.act !== 'sit' && ahead(h, o.p[0], o.p[1], dx, dz); }
      if (stop && h.held < 1.6) { h.held += dt; h.speed = 0; continue; } if (!stop) h.held = Math.max(0, h.held - dt * 0.5); sx = stop ? -dz * 0.7 : 0; sz = stop ? dx * 0.7 : 0;
      h.act = 'walk'; h.speed = h.pace; h.p[0] += (dx + sx) * h.pace * dt; h.p[1] += (dz + sz) * h.pace * dt; w = r.at(h.p[0], 0, h.p[1] - MID); h.pos.set(w.x, r.fl, w.z); turn(h, r.yaw + Math.atan2(dx + sx, dz + sz), dt * 5);
    }
  }
  RP.Rooms.add({
    id: 'cathedral', at: { x: 604.0 + MID, z: -444.7, yaw: PI / 2 }, mid: true, lift: 200, noWall: true, sun: false, a: 1, b: 1,
    rob: { clerk: { kind: 'guest', name: 'Usher', at: 'usher' }, hours: isOpen, bell: 7, hey: 'Not in here. Please.', plea: 'There is nothing here to take! There never was!' },
    use: function (r) {
      var p = r.points; ids = []; day = null; open = isOpen();
      function use(id, u) { u.id = 'cathedral.' + id; ids.push(u.id); RP.Use.add(u); }
      use('in', { at: DOOR, r: 2.4, get label() { return RP.t(isOpen() ? 'Go into the cathedral' : 'Closed until seven'); }, when: function () { return !P().vehicle; }, fn: function () { if (!isOpen()) { sub('', 'Locked. It weighs nine tons, so that is that.'); return; } if (seen()) { sub('', 'Not with City Patrol watching the door.', 2.5); return; } play('door.wood.shut', P().pos, 0.6); put(p.front, r.yaw); } });
      use('out', { at: p.front, r: 1.9, rank: 2, get label() { return RP.t('Out to Fifth Avenue'); }, fn: function () { play('door.wood.shut', P().pos, 0.6); put(DOOR, -PI / 2); } });
      function candle(id, at) { use(id, { at: at, r: 1.5, hold: 0.8, get label() { return RP.t('Light a candle') + ' · $' + WISH; }, when: function () { return calm() && RP.G.time > lit; }, fn: function (w) { if (!RP.Cash.pay(WISH, 'candle')) return; lit = RP.G.time + 20; w = w || P(); w.hp = Math.min(w.maxHp || 100, w.hp + 15); sub('', 'You make a wish. The candle has heard worse.', 3); } }); }
      candle('candle', p.candles); candle('candle2', p.candles2);
      use('sit', { at: p.pew, r: 1.5, hold: 0.8, get label() { return RP.t(RP.Sit && RP.Sit.on ? 'Stay a while longer' : RP.Police && RP.Police.level > 0 ? 'Sit down until they stop looking' : 'Sit down for a while'); }, when: function () { return calm() && isOpen() && !RP.G.mission && !seen(); }, fn: function () {
        RP.HUD.fade(function () { var K = RP.Police, w = P(); if (K && K.level > 0) { if (K.level < 3) K.clear(); else K.hid += 25; } if (RP.Clock.h + 0.5 < SHUT) RP.Clock.set(RP.Clock.h + 0.5); w.hp = Math.min(w.maxHp || 100, w.hp + 25); if (RP.Sit) { RP.Sit.down(r.at(1.75, 0, pewAt(12, 0)[1] - MID), r.yaw, p.pew); RP.Cam.yaw = r.yaw; } }); } });
      use('box', { at: p.box, r: 1.5, hold: 1.2, get label() { var n = due(); return n ? RP.t('Own up, and give a tenth of it back') + ' · $' + n : RP.t('Speak to the curtain'); }, when: function () { return calm() && isOpen() && !RP.G.mission && !seen(); }, fn: function () {
        var n = due(), m = mem(), K = RP.Police; if (!n) { sub('Somebody behind the curtain', K && K.level > 0 ? 'You have taken nothing? Then why are you out of breath?' : 'Nothing at all? Come back when you have been busy.', 4.5); return; }
        if (!RP.Cash.pay(n, 'poor box')) { sub('Somebody behind the curtain', 'A tenth, and you have not even got that left? Go and sit down for a while.', 5); return; } m.owe = 0; RP.writeSave(); if (K && K.level > 0) K.clear(); var w = P(); w.hp = w.maxHp || 100; sub('Somebody behind the curtain', 'That will be soup for a great many people. As for you: forgotten. Until next week, I suppose.', 6); } });
      use('talk', { at: p.usher, r: 2, get label() { return RP.t('Talk to the usher'); }, when: function () { return calm() && !!(r.rob && r.rob.clerk); }, fn: function () { sub('Usher', SAYS[said++ % SAYS.length], 5); } });
      use('organ', { at: p.organ, r: 1.6, rank: -1, get label() { return RP.t('Wave ten dollars at the organist') + ' · $' + TUNE; }, when: function () { return calm() && isOpen() && !tune && !!RP.Audio.ok; }, fn: function () { if (!RP.Cash.pay(TUNE, 'organist')) return; organ(r); sub('', 'Up in the loft somebody cracks their knuckles.', 3); } });
    },
    leave: function () { ids.forEach(RP.Use.del); home(); still(0.3); },
    step: function (r) {
      var here = RP.Rooms.here === r, o = isOpen(), h = RP.Clock.h; if (tune && (tune.C !== RP.Audio.ctx || tune.C.currentTime > tune.end)) tune = null; if (!here) { if (folk.length) home(); still(0.3); return; }
      if (o !== open) { open = o; home(); if (!o) sub('Usher', 'We are closing. You may take the quiet with you.', 5); } if (o && !folk.length) people(r);
      if (!calm()) { still(0.1); folk.forEach(function (h) { h.hid = h.hid || h.act; h.act = 'cower'; h.speed = 0; }); return; } folk.forEach(function (h) { if (h.hid) { h.act = h.hid; h.hid = 0; } }); if (h >= 18 && h < 19 && !tune) organ(r);
    },
    frame: function (r, dt) { if (RP.Rooms.here === r) walk(r, Math.min(dt, 0.1)); var d = !(RP.night > 0.5), k = !isOpen() ? 0.12 : d ? 0.75 : 0.95; if (r.ta !== k) r.ta = k; if (d === day) return; day = d; r.parts.day.show(d); }
  });
  RP.Cathedral = { walk: function (dt) { walk(RP.Rooms.all.cathedral, dt); }, rounds: [ROUND, TURN], mid: MID, get folk() { return folk; }, get tune() { return tune; }, due: due };   // (for tests/rooms-cathedral.js)
  RP.sys.add('cathedral', { clear: function () { folk = []; tune = null; save = null; }, init: function () {
    RP.on('robbed', function (e) { if (e && e.n > 0) mem().owe = Math.min(200000, mem().owe + e.n); });
    if (RP.Atlas && RP.Atlas.add) RP.Atlas.add({ key: 'patricksNave', sort: 'c', x: DOOR.x, z: DOOR.z, tier: 2, en: ['Inside St Patrick\'s', 'Blue windows, a very large organ, and a box with a curtain where a tenth of the loot buys you a clean slate.'], es: ['La catedral por dentro', 'Vitrales azules, un órgano enorme y una caja con cortina donde un décimo del botín te deja como nuevo.'] });
  } });
})();
