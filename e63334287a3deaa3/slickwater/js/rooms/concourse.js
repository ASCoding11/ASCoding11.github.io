/*
 * Grand Central's main concourse (tools/rooms/rooms/concourse.py): the building is js/city/landmarks/midtown.js, the loft behind its clock js/rooms/high.js. In from 42nd Street, and three ways out: walk
 * through the crowd to another street with nobody on your heels, and City Patrol has lost you. The clock on the booth tells the game's time, somebody whispers in the low hall, and what they
 * whisper about lies in Lost Property.
 *   points: concourse.front .mouth .counter .clerk .till .info .man .gate .lex .van .whisper .lost .case .balcony .east .clock
 */
(function () {
  'use strict';
  var PI = Math.PI, DOOR = { x: 888.4, y: 0.15, z: 207.2 }, VAN = { x: 846.2, y: 0.15, z: 163 }, LEX = { x: 941.2, y: 0.15, z: 166.4 }, ZM = 28.6, ids = [], folk = [], day = null, said = 0, told = 0, hands = null, man = null;
  var SAYS = ['Your train is on time. Somebody else\'s is not, and they have told me about it.', 'Everybody meets at the clock. That is why nobody can find anybody.', 'The sky on the ceiling is backwards. We know. Everybody tells us.', 'The locksmith came back for his case. He could not remember the number either.'];
  function P() { return RP.G.player; }
  function play(n, p, g) { if (RP.Audio.play) RP.Audio.play(n, { pos: p, gain: g }); }
  function put(q, yaw) { RP.HUD.fade(function () { var p = P(); p.pos.set(q.x, q.y, q.z); if (p.vel) p.vel.set(0, 0, 0); p.yaw = yaw; p.ppos = null; p.fallStart = q.y; if (RP.Cam.reset) RP.Cam.reset(p); RP.Cam.yaw = yaw; }); }
  function sub(t) { RP.emit('sub', RP.t('Information') + ': ' + t, 4); }
  function calm() { var s = RP.Rob && RP.Rob.state('concourse'); return !(s && (s.fear || s.alarm)); }
  function away(q, yaw) { var K = RP.Police; play('door.wood.shut', P().pos, 0.4); if (K && K.level > 0 && K.level < 3 && !K.seen) { K.clear(); RP.emit('sub', RP.t('Seven hundred people, one of them you. City Patrol counts again.'), 3.5); } put(q, yaw); }

  // ------------------------------------------------------------------ the people: each goes to a place, stays a while, goes to another. Round the booth, and round the feet of the stairs
  // [x, z, which way they look, what they may do there] in the room's own metres
  var STOPS = [], END = 21.2;
  [[2.4, 14.4], [-2.4, 14.6], [12.7, 13.7], [16.1, 13.8], [14.4, 15.4], [-12.6, 13.8], [-14.6, 14.9], [-17, 13.7]].forEach(function (q) { STOPS.push([q[0], q[1], PI, ['stand', 'text', 'stand']]); });
  [[2.4, 43.6], [-2.6, 43.4], [12.2, 43.7], [16.8, 43.4], [-12.1, 43.5], [-16.6, 43.6]].forEach(function (q) { STOPS.push([q[0], q[1], 0, ['stand', 'phone', 'text']]); });
  [0.4, 1.5, 2.6, 3.7, 5.4].forEach(function (a) { STOPS.push([Math.sin(a) * 3.35, ZM + Math.cos(a) * 3.35, a + PI, ['stand', 'text', 'phone']]); });
  [[8, 22], [-9, 24], [11, 34], [-7.5, 36], [15, 27], [-16, 30], [6, 38.5], [-13, 38], [18, 21]].forEach(function (q, i) { STOPS.push([q[0], q[1], i * 1.7, ['film', 'phone', 'text', 'stand']]); });
  [[-29.5, 14.6], [-28.2, 16.6], [29.4, 42.4], [27.8, 40.6]].forEach(function (q) { STOPS.push([q[0], q[1], q[0] < 0 ? -PI / 2 : PI / 2, ['text', 'stand'], 1]); });
  function way(a, b) {   // from one stop to another: [x, z] after [x, z]
    var L = [], x0 = a[0], z0 = a[1], x1 = b[0], z1 = b[1]; if (Math.abs(x0) > END) { x0 = END * (x0 < 0 ? -1 : 1) * 0.97; L.push([x0, z0]); } var out = Math.abs(x1) > END ? [END * (x1 < 0 ? -1 : 1) * 0.97, z1] : null, tx = out ? out[0] : x1, tz = z1;
    var dx = tx - x0, dz = tz - z0, n = dx * dx + dz * dz || 1, k = Math.max(0, Math.min(1, ((0 - x0) * dx + (ZM - z0) * dz) / n)), d = Math.hypot(x0 + dx * k, z0 + dz * k - ZM);
    if (d < 3.3) {   // round the booth: along a tangent to a ring 4.4 m wide, a piece of the ring, and off along another
      var R = 4.4, a0 = Math.atan2(x0, z0 - ZM), a1 = Math.atan2(tx, tz - ZM), e = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)), w = e < 0 ? -1 : 1, r0 = Math.hypot(x0, z0 - ZM), r1 = Math.hypot(tx, tz - ZM), i, m;
      e = Math.abs(e); a0 += w * (r0 > R ? Math.acos(R / r0) : 0); e -= (r0 > R ? Math.acos(R / r0) : 0) + (r1 > R ? Math.acos(R / r1) : 0); e = Math.max(0, e); m = Math.max(1, Math.ceil(e / 0.7)); for (i = 0; i <= m; i++) L.push([Math.sin(a0 + w * e * i / m) * R, ZM + Math.cos(a0 + w * e * i / m) * R]);
    }
    if (out) L.push(out); L.push([x1, z1]); return L;
  }
  function pick(h) { var i, k, free; for (i = 0; i < 12; i++) { k = Math.floor(Math.random() * STOPS.length); free = k !== h.stop && !folk.some(function (o) { return o.stop === k; }); if (free) return k; } return -1; }
  function rest(r, h) { var s = STOPS[h.stop]; h.go = null; h.speed = 0; h.act = s[3][Math.floor(Math.random() * s[3].length)]; h.look = r.yaw + s[2]; h.wait = 5 + Math.random() * 22; }
  function people(r) {
    if (!RP.Crowd || RP.Crowd.ready && !RP.Crowd.ready()) return; var t = RP.Clock.h, n = t > 7 && t < 10 || t > 16 && t < 19.5 ? 27 : t > 6 && t < 23 ? 21 : 6, i, s, w, h, q = r.points.man;
    man = RP.Crowd.add({ x: q.x, y: q.y, z: q.z, yaw: q.yaw, act: 'stand', speed: 0, kind: 'guest', pack: null, brolly: false, carry: null }) || null;
    for (i = 0; i < n; i++) { var k = pick({ stop: -1 }); if (k < 0) break; s = STOPS[k]; w = r.at(s[0], 0, s[1]); h = RP.Crowd.add({ x: w.x, y: r.fl, z: w.z, yaw: r.yaw + s[2], act: 'stand', speed: 0, kind: 'guest', brolly: false }); if (!h) break; h.stop = k; h.p = [s[0], s[1]]; folk.push(h); rest(r, h); h.wait *= Math.random(); h.pace = 1.1 + Math.random() * 0.5; }
  }
  function home() { folk.forEach(function (h) { RP.Crowd.remove(h); }); folk = []; if (man) RP.Crowd.remove(man); man = null; }
  function turn(h, to, k) { var d = Math.atan2(Math.sin(to - h.yaw), Math.cos(to - h.yaw)); h.yaw += Math.max(-k, Math.min(k, d)); }
  function walk(r, dt) {
    var me = r.loc(P().pos.x, P().pos.z), low = P().pos.y - r.fl < 1, i, h, g, dx, dz, d, w, j, o, stop;
    for (i = 0; i < folk.length; i++) {
      h = folk[i]; if (h.hid) continue;
      if (!h.go) { turn(h, h.look, dt * 3); if ((h.wait -= dt) > 0) continue; j = pick(h); if (j < 0) { h.wait = 4; continue; } h.go = way(h.p, STOPS[j]); h.stop = j; h.act = 'walk'; h.held = 0; }
      g = h.go[0]; dx = g[0] - h.p[0]; dz = g[1] - h.p[1]; d = Math.hypot(dx, dz); if (d < 0.25) { h.go.shift(); if (!h.go.length) rest(r, h); continue; } dx /= d; dz /= d;
      // somebody right in front: wait for them to pass, for a moment, then go by
      stop = low && ahead(h, me.x, me.z, dx, dz, 1.0); for (j = 0; j < folk.length && !stop; j++) { o = folk[j]; if (o !== h && (o.go ? j < i : true) && ahead(h, o.p[0], o.p[1], dx, dz, 0.75)) stop = true; }
      if (stop && h.held < 1.6) { h.held += dt; h.speed = 0; continue; } if (!stop) h.held = Math.max(0, h.held - dt * 0.5);
      var sx = stop ? -dz * 0.8 : 0, sz = stop ? dx * 0.8 : 0; h.speed = h.pace; h.p[0] += (dx + sx) * h.pace * dt; h.p[1] += (dz + sz) * h.pace * dt; w = r.at(h.p[0], 0, h.p[1]); h.pos.set(w.x, r.fl, w.z); turn(h, r.yaw + Math.atan2(dx + sx, dz + sz), dt * 5);
    }
  }
  function ahead(h, x, z, dx, dz, R) { var ex = x - h.p[0], ez = z - h.p[1], f = ex * dx + ez * dz; return f > 0 && f < R && Math.abs(ex * dz - ez * dx) < 0.45; }

  // ------------------------------------------------------------------ the hands: two for each of the four faces
  function clock(r) {
    var T = THREE, m = new T.MeshStandardMaterial({ color: 0x17130f, roughness: 0.5 }), c = r.points.clock; hands = { g: new T.Group(), L: [], m: m };
    [[0.21, 0.034], [0.33, 0.022]].forEach(function (q, i) { var b = new T.BoxGeometry(q[1], q[0] + 0.06, 0.012); b.translate(0, q[0] / 2 - 0.03, 0.615 + i * 0.016); var I = new T.InstancedMesh(b, m, 4); I.frustumCulled = false; hands.g.add(I); hands.L.push(I); });
    hands.g.position.set(c.x, c.y, c.z); hands.g.rotation.y = r.yaw; hands.last = -1; RP.R.scene.add(hands.g);
  }
  var _a = new THREE.Matrix4(), _b = new THREE.Matrix4();
  function tell() { var h = RP.Clock.h, t = Math.floor(h * 240), i, k; if (t === hands.last) return; hands.last = t; for (k = 0; k < 2; k++) { for (i = 0; i < 4; i++) { _a.makeRotationY(i * PI / 2); _b.makeRotationZ(k ? -h * 2 * PI : -h / 6 * PI); hands.L[k].setMatrixAt(i, _a.multiply(_b)); } hands.L[k].instanceMatrix.needsUpdate = true; } }

  // ------------------------------------------------------------------ the two doors the building has no picture of: a bronze front under a canopy, on Vanderbilt Avenue and on De Pew Place
  var fronts = null;
  function front() {
    var T = THREE, c = [0, 1].map(function (k) {   // colour, and what glows after dark: the sign, the glass, plain bronze
      var a = document.createElement('canvas'), g = a.getContext('2d'), i, G; a.width = 512; a.height = 256; g.fillStyle = k ? '#000' : '#4a3a26'; g.fillRect(0, 0, 512, 256); if (!k) for (i = 0; i < 260; i++) { g.fillStyle = 'rgba(' + (i % 2 ? '20,14,8' : '150,118,70') + ',.05)'; g.fillRect(i * 97 % 256, 64 + i * 53 % 192, 40, 3); }
      g.fillStyle = k ? '#0a0805' : '#241b12'; g.fillRect(0, 0, 512, 60); g.fillStyle = k ? '#e8c070' : '#f0cf86'; g.font = '700 38px "Playfair Display", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('GRAND CENTRAL', 256, 31);
      G = g.createLinearGradient(0, 64, 0, 256); G.addColorStop(0, k ? '#c88a3c' : '#5a4c3a'); G.addColorStop(1, k ? '#5a3a18' : '#2a241d'); g.fillStyle = G; g.fillRect(260, 64, 252, 192); g.fillStyle = k ? 'rgba(255,220,150,.5)' : 'rgba(255,230,180,.35)'; [300, 380, 460].forEach(function (x) { g.beginPath(); g.ellipse(x, 92, 17, 5.4, 0, 0, 7); g.fill(); });
      var t = new T.CanvasTexture(a); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
    }), P = [], N = [], U = [], I = [];
    function face(a, b, d, n, u) { var k = P.length / 3; [a, b, [b[0] + d[0] - a[0], b[1] + d[1] - a[1], b[2] + d[2] - a[2]], d].forEach(function (q, i) { P.push(q[0], q[1], q[2]); N.push(n[0], n[1], n[2]); U.push(i === 1 || i === 2 ? u[2] : u[0], i > 1 ? u[3] : u[1]); }); I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    function box(x, y, z, w, h, d) {
      var a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, t = y + h, u = [0.02, 0.05, 0.02 + Math.min(0.46, w * 0.1), 0.05 + Math.min(0.66, h * 0.16)]; face([a, y, f], [b, y, f], [a, t, f], [0, 0, 1], u); face([a, y, e], [a, y, f], [a, t, e], [-1, 0, 0], u); face([b, y, f], [b, y, e], [b, t, f], [1, 0, 0], u); face([a, t, f], [b, t, f], [a, t, e], [0, 1, 0], u); face([a, y, e], [b, y, e], [a, y, f], [0, -1, 0], u);
    }
    [-2.1, -0.7, 0.7, 2.1].forEach(function (x) { box(x, 0, 0.12, 0.2, 3.5, 0.24); }); box(0, 3.4, 0.14, 4.5, 0.3, 0.3); box(0, 2.42, 0.1, 4.2, 0.12, 0.18); box(0, 3.72, 0.95, 5.0, 0.62, 1.9); box(0, 3.66, 0.95, 5.2, 0.08, 2.06); box(0, 4.32, 0.95, 5.2, 0.08, 2.06);
    [-1.4, 0, 1.4].forEach(function (x) { box(x, 0, 0.08, 1.2, 0.34, 0.1); box(x + 0.44, 0.95, 0.19, 0.04, 0.5, 0.05); face([x - 0.6, 0.3, 0.05], [x + 0.6, 0.3, 0.05], [x - 0.6, 3.4, 0.05], [0, 0, 1], [0.52, 0.02, 0.98, 0.73]); });
    face([-2.3, 3.76, 1.905], [2.3, 3.76, 1.905], [-2.3, 4.3, 1.905], [0, 0, 1], [0.02, 0.775, 0.98, 0.99]);
    var g = new T.BufferGeometry(), m = new T.MeshStandardMaterial({ map: c[0], emissiveMap: c[1], emissive: 0xffffff, emissiveIntensity: 0.2, roughness: 0.45, metalness: 0.25 }); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I);
    fronts = [[847.98, VAN.z, -PI / 2], [939.52, LEX.z, PI / 2]].map(function (q) { var o = new T.Mesh(g, m); o.position.set(q[0], 0.15, q[1]); o.rotation.y = q[2]; o.castShadow = true; o.receiveShadow = true; o.visible = false; RP.R.scene.add(o); return o; });
  }

  function stair(x, z) { var s = x < 0 ? -1 : 1; return { line: [[s * 22.1, z], [s * 31.2, z]], y: [0, 5] }; }
  RP.Rooms.add({
    id: 'concourse', at: { x: 894, z: 205.4, yaw: PI }, lift: 270, noWall: true, sun: false, a: 1, b: 1, flights: [stair(1, 35.6), stair(1, 21.6), stair(-1, 35.6), stair(-1, 21.6)],
    rob: {
      not: ['lost-property'], clerk: { kind: 'guest', name: 'Ticket clerk' }, till: { cash: [480, 860] }, bell: 6, hey: 'The line starts back there!', plea: 'Take it! Everybody wants a refund today!',
      things: { 'case': { part: 'loot.case', cash: [900, 1300], sec: 6, label: 'Try the locks of the locksmith\'s case' } }
    },
    use: function (r) {
      var p = r.points; ids = []; day = null; clock(r); 
      function use(id, u) { u.id = 'concourse.' + id; ids.push(u.id); RP.Use.add(u); }
      function door(id, at, label, inside) { use(id, { at: at, r: 1.9, get label() { return RP.t(label); }, when: function () { return !P().vehicle; }, fn: function () { play('door.wood.shut', P().pos, 0.4); put(inside, inside.yaw); } }); }
      door('in', DOOR, 'Go into Grand Central', { x: p.front.x, y: p.front.y, z: p.front.z, yaw: r.yaw }); door('invan', VAN, 'Go into Grand Central', { x: p.van.x, y: p.van.y, z: p.van.z, yaw: PI / 2 }); door('inlex', LEX, 'Go into Grand Central', { x: p.lex.x, y: p.lex.y, z: p.lex.z, yaw: -PI / 2 });
      use('out', { at: p.front, r: 1.7, rank: 2, get label() { return RP.t('Out to 42nd Street'); }, fn: function () { play('door.wood.shut', P().pos, 0.4); put(DOOR, 0); } });
      use('van', { at: p.van, r: 1.7, rank: 1, get label() { return RP.t('Out to Vanderbilt Avenue'); }, fn: function () { away(VAN, -PI / 2); } });
      use('lex', { at: p.lex, r: 1.7, rank: 1, get label() { return RP.t('Out to De Pew Place'); }, fn: function () { away(LEX, PI / 2); } });
      use('info', { at: p.info, r: 1.6, get label() { return RP.t('Ask at the booth'); }, when: function () { return calm() && !!man; }, fn: function () { var h = RP.Clock.h, m = Math.floor(h % 1 * 60); sub(RP.t('It is') + ' ' + Math.floor(h) + ':' + (m < 10 ? '0' : '') + m + '. ' + RP.t(SAYS[said++ % SAYS.length])); } });
      use('whisper', { at: p.whisper, r: 1.4, hold: 0.7, get label() { return RP.t('Whisper into the corner'); }, when: function () { return calm() && !(RP.Story && RP.Story.now && RP.Story.now.ear); }, fn: function () { told = 1; crack(); RP.emit('sub', RP.t('From the far corner, as if in your ear: "Lost Property. The locksmith\'s case. Nineteen thirteen."'), 5); } });
      if (told) crack();
    },
    leave: function () { ids.forEach(RP.Use.del); home(); if (hands) { hands.g.removeFromParent(); hands.L.forEach(function (I) { I.geometry.dispose(); I.dispose(); }); hands.m.dispose(); hands = null; } },
    step: function (r, dt) {
      var here = RP.Rooms.here === r; if (here && !folk.length) { people(r); return; } if (!here) { if (folk.length) home(); return; }
      if (!calm()) { folk.concat(man || []).forEach(function (h) { h.hid = 1; h.act = 'cower'; h.speed = 0; }); return; }
      folk.forEach(function (h) { if (h.hid) { h.hid = 0; if (h.go) h.act = 'walk'; else rest(r, h); } }); if (man && man.hid) { man.hid = 0; man.act = 'stand'; }
    },
    frame: function (r, dt) { if (hands) { hands.g.visible = RP.Rooms.here === r; if (hands.g.visible) tell(); } if (RP.Rooms.here === r) walk(r, Math.min(dt, 0.1)); var d = !(RP.night > 0.5); if (d === day) return; day = d; r.ta = d ? 0.9 : 0.68; r.parts.day.show(d); }
  });
  function crack() { var u = RP.Use.all['rob.concourse.thing.case']; if (u) u.hold = 0.8; }   // (you know the number now: one second instead of six)
  RP.Concourse = { way: way, walk: function (dt) { walk(RP.Rooms.all.concourse, dt); }, stops: STOPS, get folk() { return folk; }, get man() { return man; }, get told() { return told; }, set told(v) { told = v; } };   // (for tests/rooms-concourse.js)
  RP.sys.add('concourse', { clear: function () { folk = []; man = null; }, frame: function () {
    var c = RP.R.camera.position, i, o, n; if (Math.abs(c.x - 894) > 260 || Math.abs(c.z - 163) > 220) { if (fronts) fronts[0].visible = fronts[1].visible = false; return; }
    if (!fronts) front(); n = 0.1 + 1.6 * (RP.night || 0); for (i = 0; i < 2; i++) { o = fronts[i]; o.visible = c.y < 90 && (i ? c.x > 939 : c.x < 849); } if (fronts[0].material.emissiveIntensity !== n) fronts[0].material.emissiveIntensity = n;
  }, init: function () {
    if (RP.Atlas && RP.Atlas.add) RP.Atlas.add({ key: 'gcHall', sort: 'c', x: DOOR.x, z: DOOR.z, tier: 2, en: ['Main Concourse', 'The painted sky, the clock everybody meets at, and three ways out. Bring a tail and leave without it.'], es: ['Vestíbulo principal', 'El cielo pintado, el reloj donde queda todo el mundo y tres salidas. Entra con alguien detrás y sal sin él.'] });
  } });
})();
