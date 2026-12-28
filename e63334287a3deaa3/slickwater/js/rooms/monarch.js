/*
 * The Monarch on 44th Street (tools/rooms/rooms/monarch.py), where MIDNIGHT AT THE AUTOMAT plays: the front is js/city/landmarks/timessquare.js (theatres44). Take a seat and the lights go down, the curtain
 * goes up and eight doormen, off at midnight, dance for their pie (js/crowd.js: they walk a pattern worked out from the time). While they do, City Patrol can't find you in the dark, and the star isn't in her
 * dressing room, where the necklace lies. Walk out on the stage yourself and see what happens. The stage door lets you out at the far end of the house.
 *   points: monarch.front .counter .clerk .till .seat .stage .steps .wing .passage .star .necklace .dresser .stagedoor .back .a0 ...
 */
(function () {
  'use strict';
  var PI = Math.PI, DOOR = { x: -205.1, y: 0.15, z: 64.5 }, STAGE = { x: -229.6, y: 0.15, z: 64.8 }, FARE = 15, UP = 7.4, LONG = 64, N = 8, late = 0, asked = 0, ids = [], cast = [], folk = [], star = null, day = null, lift = 0, t = -1, bowed = 0, said = 0, set = null, clapT = 0;
  var SAYS = ['The show is ninety minutes. It feels like a pie.', 'Nobody is admitted late. Nobody has ever been on time either.', 'The pie on the stage is real. The coffee is an actor.'];
  function P() { return RP.G.player; }
  function play(n, p, g) { if (RP.Audio.play) RP.Audio.play(n, { pos: p, gain: g }); }
  function put(q, yaw) { RP.HUD.fade(function () { var p = P(); p.pos.set(q.x, q.y, q.z); if (p.vel) p.vel.set(0, 0, 0); p.yaw = yaw; p.ppos = null; p.fallStart = q.y; if (RP.Cam.reset) RP.Cam.reset(p); RP.Cam.yaw = yaw; }); }
  function sub(t) { RP.emit('sub', RP.t('Box office') + ': ' + RP.t(t), 3.5); }
  function calm() { var s = RP.Rob && RP.Rob.state('monarch'); return !(s && (s.fear || s.alarm)); }
  function watched() { return RP.Police && RP.Police.level > 0 && RP.Police.seen; }
  function on() { return t >= 0; }

  // ------------------------------------------------------------------ the number: where dancer i is at t seconds, in the room's own metres. Every figure begins and ends in the line
  var RING = [4, 3, 5, 2, 6, 1, 7, 0];   // (who takes which eighth of the ring: the nearest, so nobody crosses)
  function line(i) { return (i - (N - 1) / 2) * 1.12; }
  function smooth(a) { a = a < 0 ? 0 : a > 1 ? 1 : a; return a * a * (3 - 2 * a); }
  function spot(i, s, o) {
    var x = line(i), z = 24.6, e = i < N / 2 ? -1 : 1, k, a, r; o.act = null;
    if (s < 6) { r = Math.abs(3.5 - i); k = smooth((s - r * 0.3) / 4.6); x = e * 8.1 + (x - e * 8.1) * k; z += (r - 2) * 0.75 * (1 - k); }                                            // on, from both sides
    else if (s < 14) x += 1.5 * Math.sin((s - 6) / 8 * PI * 2);                                                                                  // all one way, all the other
    else if (s < 16) o.act = 'handsUp';
    else if (s < 26) { a = (s - 16) / 10 * PI * 2; k = smooth((s - 16) / 2.5) * smooth((26 - s) / 2.5); r = RING[i] * PI / 4 + a; x = x * (1 - k) + k * 2.9 * Math.cos(r); z = z * (1 - k) + k * (25.0 + 1.35 * Math.sin(r)); }   // the ring
    else if (s < 28) o.act = 'handsUp';
    else if (s < 38) { k = Math.sin((s - 28) / 10 * PI * 2); z += (i & 1 ? -1 : 1) * 1.15 * k; }                                                   // through each other, there and back
    else if (s < 40) o.act = 'handsUp';
    else if (s < 50) { a = (s - 40) / 10 * PI * 2; k = line(e < 0 ? 1.5 : 5.5); r = x - k; x = k + r * Math.cos(a * 1); z += Math.abs(r) * Math.sin(a) * (r > 0 ? 1 : -1) * 0.7; }   // two wheels of four
    else if (s < 54) z -= 1.7 * smooth((s - 50) / 3);                                                                                             // down to the lights
    else { z -= 1.7; o.act = s < 60 ? 'handsUp' : null; }
    o.x = x; o.z = z; return o;
  }
  var A = {}, B = {};
  function dance(r) {
    for (var i = 0; i < cast.length; i++) {
      var h = cast[i], w, v, dx, dz; if (h.hid) continue; spot(i, t, A); spot(i, t + 0.12, B); dx = (B.x - A.x) / 0.12; dz = (B.z - A.z) / 0.12; v = Math.hypot(dx, dz); w = r.at(A.x, 0, A.z); h.pos.set(w.x, r.points.stage.y, w.z);
      if (A.act || v < 0.2) { h.act = A.act || 'stand'; h.speed = 0; h.yaw = r.yaw + PI; } else { h.act = 'walk'; h.speed = v; h.yaw = r.yaw + Math.atan2(dx, dz); }
    }
  }
  function tune(yes) {   // (a song of the radio's: js/radio.js)
    var Au = RP.Audio, c = Au && Au.ctx, I = Au && Au.index && Au.index(); if (!yes) { if (set) { var s = set; set = null; s.g.gain.setTargetAtTime(0, c.currentTime, 0.7); setTimeout(function () { s.el.pause(); s.el.removeAttribute('src'); s.el.load(); s.n.disconnect(); s.g.disconnect(); }, 3500); } return; }
    if (set || !Au || !Au.ok || !c || c.state !== 'running' || !I || !I.songs || !Au.music) return; var v = I.songs.blue3; set = { el: new Audio(), g: c.createGain() }; set.el.crossOrigin = 'anonymous'; set.n = c.createMediaElementSource(set.el); set.g.gain.value = 0.9; set.n.connect(set.g); set.g.connect(Au.music);
    set.el.src = Au.base + 'blue3.mp3?v=' + (v ? v[1] : 0); var p = set.el.play(); if (p && p.catch) p.catch(function () {});
  }
  function begin(r) {
    if (on() || !RP.Crowd || RP.Crowd.ready && !RP.Crowd.ready()) return false; t = 0; bowed = 0; if (star) { RP.Crowd.remove(star); star = null; }
    late = 0; company(r, false); tune(true); return true;
  }
  // the eight come on in uniform, or the curtain waits for the uniforms to arrive (8 s at most: then they dance in what they have)
  function company(r, any) {
    for (var i = 0; i < N; i++) { spot(i, 0, A); var w = r.at(A.x, 0, A.z), h = RP.Crowd.add({ x: w.x, y: r.points.stage.y, z: w.z, yaw: r.yaw + PI, act: 'stand', speed: 0, body: 'door' + (1 + i % 2), tint: 0, pack: null, brolly: false, carry: null }); if (h) cast.push(h); }
    if (!any && cast.some(function (h) { return !/^door/.test(h.body); })) { cast.forEach(function (h) { RP.Crowd.remove(h); }); cast = []; }
  }
  function end(r) { t = -1; cast.forEach(function (h) { RP.Crowd.remove(h); }); cast = []; tune(false); if (r) dresser(r); }
  function dresser(r) { if (star || on() || !folkHere(r)) return; var q = r.points.dresser; star = RP.Crowd.add({ x: q.x, y: q.y, z: q.z, yaw: q.yaw, act: 'sit', speed: 0, kind: 'guest', brolly: false, carry: null }) || null; }
  function folkHere(r) { return RP.Rooms.here === r && RP.Crowd && (!RP.Crowd.ready || RP.Crowd.ready()); }

  RP.Rooms.add({
    id: 'monarch', at: { x: -205.1, z: 63.1, yaw: PI }, lift: 320, noWall: true, a: 1, b: 0.12, flights: [{ line: [[-8.2, 19.0], [-8.2, 21.3]], y: [0, 0.95] }, { line: [[10.7, 24.7], [8.5, 24.7]], y: [0, 0.95] }],
    rob: {
      not: ['paste'], clerk: { kind: 'guest', name: 'Box office' }, till: { cash: [520, 980] }, bell: 7, hey: 'Tickets are on the other side of the glass!', plea: 'Take it! We were half empty anyway!',
      things: { necklace: { part: 'loot.necklace', cash: [1900, 2600], sec: 1.6, label: 'Take the necklace' } },
      sees: function () { var r = RP.Rooms.all.monarch, q; if (!star || star.hid || !r.points) return false; q = r.loc(P().pos.x, P().pos.z); return q.x > 11.1 && q.z > 24.5; }
    },
    use: function (r) {
      // the way from the wing to the passage is higher (3.25 m) than the passage's ceiling (2.9): one saw the sky over it. A board across the top of it
      if (!r.root.getObjectByName('lintel')) { var bd = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 1.7), new THREE.MeshBasicMaterial({ color: RP.col('#0b0a0c') })); bd.name = 'lintel'; bd.position.set(9.15, 3.12, 24.7); r.root.add(bd); }
      var p = r.points; ids = []; day = null; lift = 0; t = -1; if (RP.Chars && RP.Chars.fetch) ['door1', 'door2'].forEach(function (n) { Promise.resolve(RP.Chars.fetch(n)).catch(function () {}); }); r.parts.pass.lock('Cast only. Try the stage');
      function use(id, u) { u.id = 'monarch.' + id; ids.push(u.id); RP.Use.add(u); }
      use('in', { at: DOOR, r: 2.6, get label() { return RP.t('Go into the Monarch'); }, when: function () { return !P().vehicle; }, fn: function () { if (watched()) { RP.emit('sub', RP.t('Not with City Patrol watching the door.'), 2.5); return; } play('door.wood.shut', P().pos, 0.4); put(p.front, r.yaw); } });
      use('out', { at: p.front, r: 1.7, rank: 2, get label() { return RP.t('Out to 44th Street'); }, fn: function () { play('door.wood.shut', P().pos, 0.4); put(DOOR, 0); } });
      use('stagedoor', { at: p.stagedoor, r: 1.2, get label() { return RP.t('Out by the stage door'); }, fn: function () { var K = RP.Police; play('door.wood.shut', P().pos, 0.5); if (K && K.level > 0 && K.level < 3 && !K.seen) { K.clear(); RP.emit('sub', RP.t('Six people ask for your autograph. City Patrol asks for none.'), 3); } put(STAGE, 0); } });
      use('seat', { at: p.seat, r: 1.7, get label() { return RP.t('Take a seat for the show') + ' · $' + FARE; }, when: function () { return !on() && calm() && !RP.G.mission; }, fn: function () {
        if (!RP.Cash.pay(FARE, 'ticket')) return; RP.HUD.fade(function () { var K = RP.Police, w = P(); if (K && K.level > 0 && !K.seen) { if (K.level < 3) K.clear(); else K.hid += 25; } w.hp = Math.min(w.maxHp || 100, w.hp + 30); w.yaw = r.yaw; RP.Cam.yaw = r.yaw; if (RP.Sit) RP.Sit.down(chair(r), r.yaw, p.seat); begin(r); }); } });
      use('talk', { at: p.counter, r: 1.4, get label() { return RP.t('Ask at the box office'); }, when: function () { return calm() && !!(RP.Rob && RP.Rob.state('monarch')); }, fn: function () { sub(SAYS[said++ % SAYS.length]); } });
    },
    leave: function () { ids.forEach(RP.Use.del); end(null); home(); },
    step: function (r, dt) {
      var here = RP.Rooms.here === r; if (!here) { if (folk.length || on()) { end(null); home(); } return; } if (!folk.length) seat(r); if (!star && !on()) dresser(r); dt = dt || 0.033;
      if (on()) {
        if (!calm()) { cast.concat(folk).forEach(function (h) { h.hid = 1; h.act = 'cower'; h.speed = 0; }); tune(false); if ((t += dt) > LONG) end(r); return; }
        if (!cast.length) { t = 0; if ((asked -= dt) < 0) { asked = 0.4; company(r, late > 8); } late += dt; return; }
        t += dt; if (t > LONG) { end(r); RP.emit('sub', RP.t('The end. Somebody behind you was crying. It was about the parking.'), 3.5); return; }
        var p = P(), q = r.loc(p.pos.x, p.pos.z); if (!bowed && t > 7 && p.pos.y - r.fl > 0.8 && Math.abs(q.x) < 5.5 && q.z > 21 && q.z < 28) { bowed = 1; RP.emit('sub', RP.t('You are on the stage. They think you are the new waiter. They love the new waiter.'), 4); }
      }
    },
    frame: function (r, dt) {
      var d = !(RP.night > 0.5), i, to = on() && t > 1.2 && t < LONG - 2.5 ? 1 : 0; if (d !== day) { day = d; for (i = 0; i < 3; i++) { r.parts['daym' + i].show(d); r.parts['darkm' + i].show(!d); } }
      if (on() && calm()) dance(r); if (lift !== to) { lift = to > lift ? Math.min(to, lift + dt / 2.6) : Math.max(to, lift - dt / 2.2); r.parts.drape.move(0, UP * smooth(lift), 0); }
      r.ta = on() ? 0.2 : 1; r.tb = on() ? 1.25 : 0.12;
    }
  });
  // an empty seat in the middle block by the aisle, about ten rows from the stage (tools/rooms/rooms/monarch.py: a row every 0.93 m, a seat every 0.54)
  function chair(r) { for (var i = 0, q, k, a; i < 8; i++) { q = r.at(1.89 - (i >> 2) * 0.54, 0, 7.3 + (9 - i % 4) * 0.93); for (k = 0; (a = r.points['a' + k]) && Math.hypot(a.x - q.x, a.z - q.z) > 0.3; k++); if (!a) return q; } return r.points.seat; }
  function seat(r) {
    if (!folkHere(r)) return; var h = RP.Clock.h, n = h >= 18 && h < 24 ? 26 : 7, i, q, w; for (i = 0; i < n && (q = r.points['a' + (n < 10 ? i * 4 : i)]); i++) { w = RP.Crowd.add({ x: q.x, y: q.y, z: q.z, yaw: q.yaw, act: 'sit', speed: 0, kind: 'guest', brolly: false, carry: null }); if (w) folk.push(w); }
  }
  function home() { folk.forEach(function (h) { RP.Crowd.remove(h); }); folk = []; if (star) RP.Crowd.remove(star); star = null; }
  RP.Monarch = { begin: function () { return begin(RP.Rooms.all.monarch); }, get t() { return t; }, set t(v) { t = v; }, spot: spot, get star() { return star; }, get cast() { return cast; }, get folk() { return folk; } };   // (for tests/rooms-monarch.js)
  RP.sys.add('monarch', { clear: function () { folk = []; cast = []; star = null; t = -1; tune(false); }, init: function () {
    if (RP.Atlas && RP.Atlas.add) RP.Atlas.add({ key: 'theMonarch', sort: 'h', x: DOOR.x, z: DOOR.z, tier: 1, en: ['The Monarch', 'Midnight at the Automat, eight times a week. Fifteen dollars, dark for a minute, and the star leaves her door open.'], es: ['The Monarch', 'Medianoche en el Automat, ocho veces por semana. Quince dólares, un minuto a oscuras, y la estrella deja la puerta abierta.'] });
  } });
})();
