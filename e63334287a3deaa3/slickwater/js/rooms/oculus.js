/*
 * The Oculus, inside (tools/rooms/rooms/oculus.py): the building is js/city/landmarks/downtown.js. Two ways in, a balcony at either end: Church Street and Greenwich Street. Down the stairs to the
 * marble: in at one end and out at the other with nobody on your heels, and City Patrol has lost you; a train to anywhere from the passage under the far balcony (js/rooms/subway.js); coffee; and
 * two glass counters of watches that stand out on the floor because the shop thought nobody would dare. Shops from ten to nine, the hall never shuts.
 *   points: oculus.front .mouth .west .trains .look .floor .middle .clerk .counter .barista .bench .end .case.w0 .case.w1
 */
(function () {
  'use strict';
  var PI = Math.PI, AX = 0.164, MX = 586.6, MZ = 5562.8, OUT = 53.7, EAST = { x: MX + Math.cos(AX) * OUT, y: 0.15, z: MZ + Math.sin(AX) * OUT }, WEST = { x: MX - Math.cos(AX) * OUT, y: 0.15, z: MZ - Math.sin(AX) * OUT }, COFFEE = 6, ids = [], folk = [], day = null, open = null, came = null, barista = null, looks = 0, cups = 0;
  var UP = ['Two hundred feet of white ribs and a slit of sky. Your neck clicks.', 'Somebody next to you is looking up as well. Neither of you says anything. It is nice.', 'It is meant to be a bird. From down here it is mostly ribs.'], CUP = ['It is good enough. It says so on the roof.', 'Name for the cup? "Nobody". Coming right up, Nobody.', 'Six dollars. The view is included.'];
  function P() { return RP.G.player; }
  function isOpen() { var h = RP.Clock.h; return h >= 10 && h < 21; }
  function calm() { var s = RP.Rob && RP.Rob.state('oculus'); return !(s && (s.fear || s.alarm)); }
  function play(n, p, g) { if (RP.Audio.play) RP.Audio.play(n, { pos: p, gain: g }); }
  function ground(q) { var g = RP.W.ground(q.x, q.z, 3); return { x: q.x, y: g && isFinite(g.y) ? g.y : q.y, z: q.z }; }
  function put(q, yaw) { RP.HUD.fade(function () { var p = P(); if (q === EAST || q === WEST) q = ground(q); p.pos.set(q.x, q.y, q.z); if (p.vel) p.vel.set(0, 0, 0); p.yaw = yaw; p.ppos = null; p.fallStart = q.y; if (RP.Cam.reset) RP.Cam.reset(p); RP.Cam.yaw = yaw; }); }
  function sub(who, t, sec) { RP.emit('sub', (who ? RP.t(who) + ': ' : '') + RP.t(t), sec || 4); }
  function away(q, yaw, from) { var K = RP.Police; play('door.metal', P().pos, 0.3); if (came && came !== from && K && K.level > 0 && K.level < 3 && !K.seen) { K.clear(); sub('', 'In at one end, out at the other. They are still counting coats in there.', 4); } came = null; put(q, yaw); }

  // the four stairs along the walls, foot to balcony (balcony() in tools/rooms/rooms/oculus.py: the wall's curve w, the stairs 2.75 m in from it)
  function flight(s, e) { return { line: [22.6, 23.8, 27, 30, 33, 36.2, 37.8].map(function (z) { return [s * (15.4 * Math.pow(1 - z * z / 2809, 0.55) + 0.7 - 2.75), e * z]; }), y: [0, 5.4] }; }
  // ------------------------------------------------------------------ the people: across the floor in two streams, a few who stand and look up
  var A = [[-1.6, -31], [-1.6, 31], [-8.6, 20], [-10.5, 0], [-8.6, -20]], B = [[1.1, -31], [8.6, -20], [13.0, -4], [13.0, 12], [8.4, 21.5], [1.3, 31]], STOP = { 3: 1 };
  function add(r, x, z, yaw, o, y) { var w = r.at(x, y || 0, z), h = RP.Crowd.add(Object.assign({ x: w.x, y: r.fl + (y || 0), z: w.z, yaw: r.yaw + yaw, act: 'stand', speed: 0, kind: 'guest', brolly: false, carry: null }, o)); if (h) { h.p = [x, z]; h.held = h.wait = 0; folk.push(h); } return h; }
  function people(r) {
    if (!RP.Crowd || RP.Crowd.ready && !RP.Crowd.ready()) return; var k, L, i, t, a, b, h, n = isOpen() ? 16 : 5;
    for (k = 0; k < n; k++) { L = k % 2 ? B : A; i = (k * 3 >> 1) % L.length; a = L[i]; b = L[(i + 1) % L.length]; t = (k * 0.37) % 0.8; h = add(r, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0, { act: 'walk' }); if (h) { h.L = L; h.i = (i + 1) % L.length; h.pace = 1.0 + k % 4 * 0.13; } }
    if (!isOpen()) { barista = null; return; }
    [[-3.0, 4.6, 0.4, 'film'], [-2.2, 5.2, -2.2, 'stand'], [5.6, -2.9, PI, 'stand'], [2.4, -3.3, PI, 'text'], [0.4, 22.5, PI, 'phone'], [-11.5, 11, -PI / 2, 'stand'], [-12.0, -7.5, -PI / 2, 'text']].forEach(function (q) { add(r, q[0], q[1], q[2], { act: q[3] }); });
    [[-3.2, -34.2, 0, 'film'], [4.2, -34.6, 0.2, 'stand'], [2.0, 34.0, PI, 'film'], [-4.4, 34.8, PI, 'stand']].forEach(function (q) { add(r, q[0], q[1], q[2], { act: q[3] }, 5.4); });
    barista = add(r, 3.4, -6.0, 0, { act: 'stand' });
  }
  function home() { folk.forEach(function (h) { RP.Crowd.remove(h); }); folk = []; barista = null; }
  function turn(h, to, k) { var d = Math.atan2(Math.sin(to - h.yaw), Math.cos(to - h.yaw)); h.yaw += Math.max(-k, Math.min(k, d)); }
  function ahead(h, x, z, dx, dz) { var ex = x - h.p[0], ez = z - h.p[1], f = ex * dx + ez * dz; return f > 0 && f < 0.95 && Math.abs(ex * dz - ez * dx) < 0.5; }
  function walk(r, dt) {
    var me = r.loc(P().pos.x, P().pos.z), i, j, h, o, g, dx, dz, d, w, stop, sx, sz; if (P().pos.y > r.fl + 2) me = { x: 99, z: 99 };
    for (i = 0; i < folk.length; i++) {
      h = folk[i]; if (!h.L || h.hid) continue; if (h.wait > 0) { h.wait -= dt; h.speed = 0; h.act = 'stand'; turn(h, h.look, dt * 2.5); continue; }
      g = h.L[h.i]; dx = g[0] - h.p[0]; dz = g[1] - h.p[1]; d = Math.hypot(dx, dz); if (d < 0.25) { if (STOP[h.i] && i % 3 === 0) { h.wait = 5 + i % 5; h.look = r.yaw + (h.L === A ? -PI / 2 : PI / 2); } h.i = (h.i + 1) % h.L.length; continue; } dx /= d; dz /= d;
      stop = ahead(h, me.x, me.z, dx, dz); for (j = 0; j < folk.length && !stop; j++) { o = folk[j]; stop = o !== h && o.pos.y < r.fl + 1 && ahead(h, o.p[0], o.p[1], dx, dz); }
      if (stop && h.held < 1.2) { h.held += dt; h.speed = 0; continue; } if (!stop) h.held = Math.max(0, h.held - dt * 0.5); sx = stop ? -dz * 0.7 : 0; sz = stop ? dx * 0.7 : 0;
      h.act = 'walk'; h.speed = h.pace; h.p[0] += (dx + sx) * h.pace * dt; h.p[1] += (dz + sz) * h.pace * dt; w = r.at(h.p[0], 0, h.p[1]); h.pos.set(w.x, r.fl, w.z); turn(h, r.yaw + Math.atan2(dx + sx, dz + sz), dt * 5);
    }
  }
  function train() { var U = RP.Subway, b = null, bd = 900; if (!U || !U.stops || !U.down) return null; U.stops().forEach(function (s) { var d = Math.hypot(s.x - EAST.x, s.z - EAST.z); if (d < bd && s.ways.length) { bd = d; b = s; } }); return b; }
  // ------------------------------------------------------------------ the street's side: the building's two ends stand open, so each gets a tall screen of white bars and glass with two pairs of doors
  var gates = null;
  function gate() {
    var T = THREE, W = [], D = [], TIP = 51.7, wide = function (y) { return y < 9.3 ? 3.0 - y * 0.008 : y < 17.3 ? 2.92 - (y - 9.3) * 0.122 : 1.94 - (y - 17.3) * 0.075; }, TOP = 21.6, y, x;
    function box(L, x, y, z, w, h, d) { var g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); L.push(g); }
    function join(L) { var P = [], N = [], I = [], n = 0; L.forEach(function (g) { P.push.apply(P, g.attributes.position.array); N.push.apply(N, g.attributes.normal.array); g.index.array.forEach(function (i) { I.push(i + n); }); n += g.attributes.position.count; g.dispose(); }); var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }
    for (y = 3.1; y < TOP; y += 2.05) box(W, 0, y, 0.05, wide(y) * 2, y < 3.2 ? 0.34 : 0.1, 0.22);
    [-1.5, 0, 1.5].forEach(function (x) { var h = 3.1; while (h < TOP && wide(h) > Math.abs(x) + 0.05) h += 0.3; box(W, x, h / 2, 0.05, 0.09, h, 0.24); }); [-1, 1].forEach(function (s) { box(W, s * 2.96, 4.6, 0.05, 0.16, 9.2, 0.3); });
    [-2.23, -0.75, 0.75, 2.23].forEach(function (x) { box(D, x, 0.12, 0.1, 1.3, 0.24, 0.08); box(D, x, 2.86, 0.1, 1.3, 0.12, 0.08); [-1, 1].forEach(function (s) { box(D, x + s * 0.62, 1.5, 0.1, 0.07, 2.8, 0.08); }); box(D, x + (x < 0 ? 0.42 : -0.42) * (Math.abs(x) > 1 ? 1 : 1), 1.15, 0.2, 0.04, 0.7, 0.04); });
    var sh = new T.Shape(), L = []; for (y = 0; y <= TOP; y += TOP / 12) L.push([wide(y), y]); sh.moveTo(-L[0][0], 0); L.forEach(function (q) { sh.lineTo(q[0], q[1]); }); L.reverse().forEach(function (q) { sh.lineTo(-q[0], q[1]); });
    gates = { g: new T.Group(), white: new T.MeshStandardMaterial({ color: 0xe4e8e8, roughness: 0.45 }), dark: new T.MeshStandardMaterial({ color: 0x3a4246, roughness: 0.35, metalness: 0.6 }), pane: new T.MeshStandardMaterial({ color: 0x1b262b, roughness: 0.08, metalness: 0.35, emissive: 0xffe6c0, emissiveIntensity: 0 }), night: null, boxes: [] };
    var A = [[join(W), gates.white], [join(D), gates.dark], [new T.ShapeGeometry(sh), gates.pane]];
    [1, -1].forEach(function (e) { var k = new T.Group(), x = MX + e * Math.cos(AX) * TIP, z = MZ + e * Math.sin(AX) * TIP; A.forEach(function (q) { var m = new T.Mesh(q[0], q[1]); m.receiveShadow = true; k.add(m); }); k.position.set(x, 0.12, z); k.rotation.y = Math.atan2(e * Math.cos(AX), e * Math.sin(AX)); gates.g.add(k); var b = RP.W.addBox({ x: x, z: z, y0: 0, y1: 21, hx: 3.0, hz: 0.12, yaw: k.rotation.y, mat: 'glass' }); gates.boxes.push(b); });
    RP.R.scene.add(gates.g);
  }
  function ungate() { if (!gates) return; gates.g.removeFromParent(); gates.g.children[0].children.forEach(function (m) { m.geometry.dispose(); m.material.dispose(); }); RP.W.drop(gates.boxes); gates = null; }
  RP.Rooms.add({
    id: 'oculus', at: { x: MX, z: MZ, yaw: -PI / 2 - AX }, mid: true, lift: 90, noWall: true, sun: false, a: 1, b: 1,
    flights: [flight(1, -1), flight(-1, -1), flight(1, 1), flight(-1, 1)],   // without them nobody finds the way between the balconies and the floor
    rob: { clerk: { kind: 'guest', name: 'Watch seller' }, hours: isOpen, bell: 6, hey: 'Please do not lean on the glass.', plea: 'They are all ten minutes fast anyway! Take them!', goods: 'jewels', cases: { w0: [2350, 2.4], w1: [1980, 2.4] } },
    use: function (r) {
      var p = r.points; ids = []; day = null; open = isOpen(); gate(); function use(id, u) { u.id = 'oculus.' + id; ids.push(u.id); RP.Use.add(u); }
      function door(id, at, to, yaw) { use(id, { at: at, r: 3, get label() { return RP.t('Go into the Oculus'); }, when: function () { return !P().vehicle; }, fn: function () { play('door.metal', P().pos, 0.3); came = id; put(to, yaw); } }); }
      door('in', EAST, p.front, r.yaw); door('in2', WEST, p.west, r.yaw + PI);
      use('out', { at: p.front, r: 1.9, rank: 2, get label() { return RP.t('Out to Church Street'); }, fn: function () { away(EAST, r.yaw + PI, 'in'); } });
      use('out2', { at: p.west, r: 1.9, rank: 2, get label() { return RP.t('Out to Greenwich Street'); }, fn: function () { away(WEST, r.yaw, 'in2'); } });
      use('trains', { at: p.trains, r: 2.2, rank: 2, get label() { return RP.t('Down to the trains'); }, when: function () { return !RP.G.mission && !!train(); }, fn: function () { var s = train(), w = s && s.ways[0]; if (!w) return; came = null; RP.Subway.down({ x: w[0], z: w[1], yaw: w[2], name: s.name }); } });
      use('look', { at: p.look, r: 1.4, rank: -1, get label() { return RP.t('Look up'); }, fn: function () { if (RP.Cam) RP.Cam.pitch = 0.62; sub('', UP[looks++ % UP.length], 5); } });
      use('coffee', { at: p.counter, r: 1.7, hold: 0.6, get label() { return RP.t('Buy a coffee') + ' · $' + COFFEE; }, when: function () { return !!barista && calm(); }, fn: function (w) { if (!RP.Cash.pay(COFFEE, 'coffee')) return; w = w || P(); w.hp = Math.min(w.maxHp || 100, w.hp + 25); play('coins', w.pos, 0.3); sub('Barista', CUP[cups++ % CUP.length], 4); } });
    },
    leave: function () { ids.forEach(RP.Use.del); home(); ungate(); },
    step: function (r) {
      var here = RP.Rooms.here === r, o = isOpen(); if (!here) { if (folk.length) home(); return; } if (o !== open) { open = o; home(); if (!o) sub('', 'The shutters come down all round the hall, one after another.', 4); } if (!folk.length) people(r);
      if (!calm()) { folk.forEach(function (h) { h.hid = h.hid || h.act; h.act = 'cower'; h.speed = 0; }); return; } folk.forEach(function (h) { if (h.hid) { h.act = h.hid; h.hid = 0; } });
    },
    frame: function (r, dt) { if (RP.Rooms.here === r) walk(r, Math.min(dt, 0.1)); var d = !(RP.night > 0.5), k = !isOpen() ? 0.35 : d ? 0.7 : 1; if (r.ta !== k) r.ta = k; if (gates) { gates.g.visible = RP.Rooms.here !== r; if (gates.night !== !d) { gates.night = !d; gates.pane.emissiveIntensity = d ? 0.03 : 0.5; } } if (d === day) return; day = d; r.parts.day.show(d); }
  });
  RP.Oculus = { rounds: [A, B], get folk() { return folk; }, train: train, EAST: EAST, WEST: WEST };   // (for tests/rooms-oculus.js)
  RP.sys.add('oculusHall', { clear: function () { folk = []; came = null; barista = null; }, init: function () {
    if (RP.Atlas && RP.Atlas.add) RP.Atlas.add({ key: 'oculusHall', sort: 'c', x: EAST.x, z: EAST.z, tier: 2, en: ['The Oculus, downstairs', 'White ribs, a strip of sky, trains to everywhere, and two glass counters of watches in the middle of the floor.'], es: ['El Oculus por dentro', 'Costillas blancas, una franja de cielo, trenes a todas partes y dos mostradores de relojes en medio del salón.'] });
  } });
})();
