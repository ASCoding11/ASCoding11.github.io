/*
 * The top of Hale Meridian, for missions 15 and 16 (RP.Story.tower): built when a mission asks, gone when it ends. The tower itself is the landmark's (js/city/landmarks/midtown.js):
 * x 195.4 to 225.8, z -1043.7 to -982.6, a walkway round its top at 398 m inside the lit crown. Inside it nothing is drawn, so the white room can stand where the 94th floor is.
 *
 *   A = K.tower
 *   A.at(name)            a spot { x, y, z, yaw }: terrace terrace2 · entry chair lockA lockB inside door shelf0..7 far guard0..3 · cradle · car
 *   A.show('white', on)   the white room, the round door and the vault behind it · A.show('terrace') a floor and an edge that holds · A.show('car') the inside of the lift
 *   A.door(k)             the round door, 0 shut to 1 open · A.empty(i) a shelf that has been emptied
 *   A.ride(y)             the window cleaners' cradle on the south side, at y (it carries whoever stands on it) · A.tilt(k) -1..1 · A.y
 *   A.clear()             everything away
 *
 * Without a picture (the tests' stand-in for the world) only the spots are there, which is all a mission's order of events needs.
 */
(function () {
  'use strict';
  var K = RP.Story, A = K.tower = { y: 0 }, CX = 210.6, CZ = -1013.6, Y = 380, on = {}, H = 4.6, PI = Math.PI, crad = null, doorM = null, doorB = null, shelves = [];
  var SPOT = {
    terrace: [214, 398.05, -985.8, 0], terrace2: [211.6, 398.05, -985.6, 0.2], entry: [CX, Y, CZ + 8.6, PI], far: [CX + 11.6, Y, CZ + 6, -PI / 2], chair: [CX, Y, CZ - 1.5, 0], lockA: [CX - 4.5, Y, CZ - 8.9, PI], lockB: [CX + 4.5, Y, CZ - 8.9, PI], door: [CX + 1.9, Y, CZ - 8.7, PI], inside: [CX, Y, CZ - 12, PI],
    guard0: [CX - 6, Y, CZ + 3.5, 2.2], guard1: [CX + 6, Y, CZ + 1, -2.4], guard2: [CX - 7, Y, CZ - 3.4, 1.2], guard3: [CX + 7.5, Y, CZ - 4.5, -1.0], cradle: [200, 0, -981.2, 0], cradle2: [201.5, 0, -981.2, 0], car: [CX + 6, 300, CZ - 6, 0], car2: [CX + 7, 300, CZ - 6.6, 0], car3: [CX + 5.1, 300, CZ - 5.2, 1.6]
  };
  for (var i = 0; i < 8; i++) SPOT['shelf' + i] = [CX + (i % 2 ? 3.1 : -3.1), Y, CZ - 11.4 - (i >> 1) * 1.9, i % 2 ? PI / 2 : -PI / 2];
  A.at = function (n) { var s = SPOT[n]; return { x: s[0], y: n.indexOf('cradle') === 0 ? A.y : s[1], z: s[2], yaw: s[3] }; };
  function real() { return !!(RP.R && RP.R.scene && RP.W && RP.W.addBox && typeof THREE !== 'undefined'); }

  // ------------------------------------------------------------------ building
  var tex = {};
  function shade(kind) {                      // soft corners, painted once: light in the middle, a little dark where walls meet
    if (tex[kind]) return tex[kind]; var c = document.createElement('canvas'), g, x; c.width = c.height = 128; x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128);
    function edge(x0, y0, x1, y1, a) { g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(64,74,88,' + a + ')'); g.addColorStop(1, 'rgba(64,74,88,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
    edge(0, 0, 22, 0, 0.3); edge(128, 0, 106, 0, 0.3); edge(0, 128, 0, 100, kind === 'wall' ? 0.36 : 0.3); edge(0, 0, 0, 22, kind === 'wall' ? 0.16 : 0.3); if (kind === 'floor') { x.strokeStyle = 'rgba(70,80,92,.16)'; x.lineWidth = 0.7; for (var q = 1; q < 8; q++) { x.beginPath(); x.moveTo(q * 16, 0); x.lineTo(q * 16, 128); x.moveTo(0, q * 16); x.lineTo(128, q * 16); x.stroke(); } }
    var t = new THREE.CanvasTexture(c); t.colorSpace = 'srgb'; t.anisotropy = 4; return tex[kind] = t;
  }
  function Set(name) { this.g = new THREE.Group(); this.g.name = 'tower-' + name; this.b = []; this.d = []; RP.R.scene.add(this.g); }
  Set.prototype = {
    // a box that is seen (color) and, unless soft, felt
    box: function (x, y, z, sx, sy, sz, color, o) {
      o = o || {}; var m = null; if (color) { var q = new THREE.BoxGeometry(sx, sy, sz), f = [1, 0.94, 1.02, 0.7, 0.97, 0.9], col = [], n; if (!o.lit) { for (n = 0; n < 24; n++) { var k = f[n >> 2]; col.push(k, k, k); } q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); }
        var mt = o.lit ? new THREE.MeshStandardMaterial({ color: color, roughness: o.rough == null ? 0.6 : o.rough, metalness: o.metal || 0 }) : new THREE.MeshBasicMaterial({ color: color, vertexColors: true, map: o.map ? shade(o.map) : null, fog: false }); m = new THREE.Mesh(q, mt); m.position.set(x, y + sy / 2, z); if (o.lit) m.castShadow = m.receiveShadow = true; this.g.add(m); this.d.push(q, mt); }
      if (!o.soft) { var b = RP.W.addBox({ x: x, z: z, y0: y, y1: y + sy, hx: sx / 2, hz: sz / 2, yaw: 0, mat: o.mat || 'stone', see: !!o.see, kind: 'room' }); this.b.push(b); if (m) m.box = b; } return m;
    },
    wall: function (x, y, z, sx, sy, sz) { this.b.push(RP.W.addBox({ x: x, z: z, y0: y, y1: y + sy, hx: sx / 2, hz: sz / 2, yaw: 0, mat: 'metal', see: true, kind: 'room' })); },       // felt, not seen
    go: function () { RP.W.drop(this.b); RP.R.scene.remove(this.g); this.d.forEach(function (q) { q.dispose(); }); }
  };
  var W1 = '#e4e8ea', W2 = '#d6dbde', GREY = '#8d969c', DK = '#4b5359';
  var MAKE = {
    white: function (s) {
      var w = 26, d0 = CZ + 10, d1 = CZ - 10, d2 = CZ - 19.6, i, z;
      s.box(CX, Y - 0.4, CZ, w, 0.4, 20, W1, { map: 'floor' }); s.box(CX, Y + H, CZ, w, 0.3, 20, W2, { map: 'floor' }); s.box(CX, Y, d0 + 0.15, w, H, 0.3, W1, { map: 'wall' }); s.box(CX - w / 2 - 0.15, Y, CZ, 0.3, H, 20, W1, { map: 'wall' }); s.box(CX + w / 2 + 0.15, Y, CZ, 0.3, H, 20, W1, { map: 'wall' });
      s.box(CX - w / 4 - 0.85, Y, d1 - 0.4, w / 2 - 1.7, H, 0.8, W1, { map: 'wall' }); s.box(CX + w / 4 + 0.85, Y, d1 - 0.4, w / 2 - 1.7, H, 0.8, W1, { map: 'wall' }); s.box(CX, Y + 3.1, d1 - 0.4, 3.4, H - 3.1, 0.8, W1, {});
      // light: long strips in the ceiling, and a thin one at the foot of the walls
      for (i = -2; i < 3; i++) s.box(CX + i * 4.8, Y + H - 0.05, CZ, 0.5, 0.06, 17, '#ffffff', { soft: true }); [-1, 1].forEach(function (q) { s.box(CX + q * (w / 2 - 0.03), Y + 0.02, CZ, 0.05, 0.06, 19.6, '#ffffff', { soft: true }); });
      for (i = 0; i < 6; i++) s.box(CX + (i % 2 ? 3.6 : -3.6), Y, CZ + 5.6 - (i >> 1) * 4.6, 0.9, H, 0.9, W2, { map: 'wall' });       // six pillars, to be behind
      s.box(CX + w / 2 - 0.05, Y, CZ + 6, 0.12, 2.5, 1.8, GREY, { soft: true }); s.box(CX + w / 2 - 0.12, Y + 1.0, CZ + 5.3, 0.1, 0.3, 0.06, DK, { soft: true }); s.box(CX, Y, d0 - 0.02, 2.2, 2.6, 0.1, GREY, { soft: true });
      // the two locks: a grey column each, a brass plate, a keyhole. Nine metres apart
      [-4.5, 4.5].forEach(function (q) { s.box(CX + q, Y, d1 + 0.28, 0.5, 1.15, 0.5, '#b9c0c4', {}); s.box(CX + q, Y + 1.15, d1 + 0.28, 0.34, 0.05, 0.34, '#c79a45', { soft: true }); s.box(CX + q, Y + 1.2, d1 + 0.28, 0.05, 0.02, 0.12, '#20262a', { soft: true }); });
      // a chair, and two coffees
      s.box(CX + 1.1, Y, CZ - 1.6, 0.5, 0.52, 0.5, '#c9a173', {}); [-0.12, 0.13].forEach(function (q) { s.box(CX + 1.1 + q, Y + 0.52, CZ - 1.6, 0.09, 0.1, 0.09, '#fbfbf8', { soft: true }); });
      // the vault: small, grey shelves on both sides
      s.box(CX, Y - 0.4, (d1 + d2) / 2 - 0.4, 9, 0.4, d1 - d2, '#b9bfc3', { map: 'floor' }); s.box(CX, Y + 3.2, (d1 + d2) / 2 - 0.4, 9, 0.3, d1 - d2, '#a9b0b5', { map: 'floor' }); s.box(CX, Y, d2 - 0.5, 9, 3.2, 0.3, '#b4bbc0', { map: 'wall' }); [-1, 1].forEach(function (q) { s.box(CX + q * 4.6, Y, (d1 + d2) / 2 - 0.4, 0.3, 3.2, d1 - d2, '#b4bbc0', { map: 'wall' }); });
      s.box(CX, Y + 3.1, (d1 + d2) / 2, 0.3, 0.1, 7, '#fff3d6', { soft: true }); shelves = [];
      for (i = 0; i < 8; i++) { var X = CX + (i % 2 ? 4.12 : -4.12), g = []; z = SPOT['shelf' + i][2]; s.box(X, Y, z, 0.62, 2.5, 1.8, '#7f888e', { map: 'wall' }); for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) g.push(s.box(X + (i % 2 ? -0.32 : 0.32), Y + 0.2 + r * 0.58, z - 0.63 + c * 0.42, 0.1, 0.42, 0.34, (r * 3 + c * 5 + i) % 4 ? '#a7aeb2' : '#9aa2a7', { soft: true })); shelves.push(g); }
      s.box(CX, Y, d2 + 1.6 - 1.4, 1.5, 0.8, 0.8, '#7f9a80', { map: 'wall' }); s.box(CX, Y + 1.0, d2 - 0.2, 2.6, 0.06, 0.4, '#7f888e', {});      // the shelf they leave him on
      // the round door, on its hinge at the left; what Walter scratched is on the inside
      var disc = new THREE.CylinderGeometry(1.62, 1.62, 0.6, 48), ring = new THREE.TorusGeometry(1.2, 0.07, 10, 48), ma = new THREE.MeshBasicMaterial({ color: '#b6bdc2', fog: false }), mb = new THREE.MeshBasicMaterial({ color: '#c79a45', fog: false }), mc = new THREE.MeshBasicMaterial({ color: '#dfe4e6', fog: false }), hub = new THREE.CylinderGeometry(0.34, 0.4, 0.2, 24), face = new THREE.CylinderGeometry(1.45, 1.45, 0.02, 48);
      doorM = new THREE.Group(); var m1 = new THREE.Mesh(disc, ma), m2 = new THREE.Mesh(ring, mb), m3 = new THREE.Mesh(hub, mb), m4 = new THREE.Mesh(face, mc), sp = []; m1.rotation.x = m3.rotation.x = m4.rotation.x = PI / 2; m1.position.x = m2.position.x = m3.position.x = m4.position.x = 1.7; m2.position.z = 0.32; m3.position.z = 0.4; m4.position.z = 0.31; doorM.add(m1, m2, m3, m4);
      for (i = 0; i < 8; i++) { var bt = new THREE.CylinderGeometry(0.07, 0.07, 0.36, 12), bm = new THREE.Mesh(bt, mb), an = i * PI / 4; bm.position.set(1.7 + Math.cos(an) * 1.62, Math.sin(an) * 1.62, -0.05); bm.rotation.z = an - PI / 2; doorM.add(bm); sp.push(bt); }
      var pl = new THREE.PlaneGeometry(1.7, 0.85), pc = document.createElement('canvas'), px, pt, pm; pc.width = 512; pc.height = 256; px = pc.getContext('2d'); px.strokeStyle = '#f2f5f6'; px.fillStyle = '#eef2f4'; px.font = 'italic 62px Georgia, serif'; px.textAlign = 'center'; px.translate(256, 128); px.rotate(-0.05); [RP.t('Told you'), RP.t('it took two.')].forEach(function (q, n) { px.fillText(q, n * 8, n * 76 - 18); px.globalAlpha = 0.35; px.fillText(q, n * 8 + 2, n * 76 - 16); px.globalAlpha = 1; });
      pt = new THREE.CanvasTexture(pc); pt.colorSpace = 'srgb'; pm = new THREE.MeshBasicMaterial({ map: pt, transparent: true, fog: false }); var p5 = new THREE.Mesh(pl, pm); p5.position.set(1.7, 0, -0.32); p5.rotation.y = PI; doorM.add(p5); doorM.position.set(CX - 1.7, Y + 1.6, d1 - 0.1); s.g.add(doorM); s.d.push(disc, ring, hub, face, ma, mb, mc, pl, pt, pm); s.d = s.d.concat(sp); doorB = RP.W.addBox({ x: CX, z: d1 - 0.3, y0: Y, y1: Y + 3.2, hx: 1.7, hz: 0.35, yaw: 0, mat: 'metal', kind: 'room' }); s.b.push(doorB);
    },
    terrace: function (s) { s.box(CX, 397.6, -985.2, 30, 0.42, 5.4, '#6d6a64', { lit: true, rough: 0.9 }); s.wall(CX, 398, -982.3, 31, 3, 0.3); s.wall(CX, 398, -988.2, 31, 3, 0.3); s.wall(195.6, 398, -985.2, 0.3, 3, 6); s.wall(225.6, 398, -985.2, 0.3, 3, 6); s.box(CX, 398, -982.75, 30, 1.05, 0.08, '#3c342a', { lit: true, metal: 0.6, rough: 0.35, soft: true }); },
    car: function (s) {
      var c = SPOT.car, x = c[0], y = c[1], z = c[2], w = 3.4; s.box(x, y - 0.2, z, w, 0.2, w, '#5a5149', { map: 'floor' }); s.box(x, y + 2.7, z, w, 0.2, w, '#d8d2c6', { map: 'floor' }); s.box(x, y + 2.66, z, w * 0.6, 0.05, w * 0.6, '#fff6e2', { soft: true });
      [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (q) { s.box(x + q[0] * w / 2, y, z + q[1] * w / 2, q[0] ? 0.1 : w, 2.7, q[0] ? w : 0.1, q[1] === 1 ? '#c2a878' : '#a98d62', { map: 'wall' }); }); s.box(x, y, z + w / 2 - 0.07, 0.03, 2.4, 0.03, '#3a3026', { soft: true }); s.box(x, y + 1, z - w / 2 + 0.12, w - 0.3, 0.06, 0.06, '#e0c48c', { soft: true });
    },
    cradle: function (s) {
      var x = 201, z = -981.2, L = 5.2; crad = { s: s, y: -1, box: [], hx: L / 2, x: x, z: z };
      var put = function (dx, dy, dz, sx, sy, sz, c, metal) { var m = s.box(x + dx, dy, z + dz, sx, sy, sz, c, { lit: true, soft: true, metal: metal || 0, rough: 0.5 }); return m; };
      put(0, -0.14, 0, L, 0.14, 1.5, '#8b8f92', 0.5); [[-0.72], [0.72]].forEach(function (q) { put(0, 1.02, q[0], L, 0.06, 0.06, '#d9a21b'); put(0, 0.5, q[0], L, 0.04, 0.04, '#d9a21b'); for (var i = -2; i < 3; i++) put(i * L / 4.1, 0, q[0], 0.05, 1.05, 0.05, '#d9a21b'); }); [-1, 1].forEach(function (q) { put(q * L / 2, 0, 0, 0.06, 1.05, 1.5, '#b98a16'); put(q * (L / 2 - 0.25), 0, 0, 0.3, 0.5, 0.4, '#30343a'); put(q * (L / 2 - 0.1), 1, 0, 0.035, 420, 0.035, '#22262a'); }); put(0.9, 0, 0.35, 0.34, 0.36, 0.34, '#3b6fa5');
      s.g.position.y = 0; crad.box.push(RP.W.addBox({ x: x, z: z, y0: -1.2, y1: 0, hx: L / 2, hz: 0.75, yaw: 0, mat: 'metal', kind: 'cradle' })); [[0, 0.82, L / 2, 0.1], [0, -0.82, L / 2, 0.1], [L / 2, 0, 0.1, 0.8], [-L / 2, 0, 0.1, 0.8]].forEach(function (q) { crad.box.push(RP.W.addBox({ x: x + q[0], z: z + q[1], y0: 0, y1: 2.6, hx: q[2], hz: q[3], yaw: 0, mat: 'metal', see: true, kind: 'cradle' })); }); s.b = s.b.concat(crad.box);
    }
  };
  A.show = function (n, v) { v = v !== false; if (!real()) return; if (v && !on[n]) { on[n] = new Set(n); MAKE[n](on[n]); } else if (!v && on[n]) { on[n].go(); delete on[n]; if (n === 'cradle') crad = null; if (n === 'white') { doorM = doorB = null; shelves = []; } } };
  A.door = function (k) { if (doorM) doorM.rotation.y = -1.75 * k; if (doorB) doorB.off = k > 0.55; };
  A.empty = function (i) { (shelves[i] || []).forEach(function (m) { m.visible = false; }); };
  A.ride = function (y) {
    var was = A.y; A.y = y; if (real()) { A.show('cradle'); crad.s.g.position.y = y; crad.box.forEach(function (b, i) { RP.W.shift(b, b.x, b.z, 0, i ? y : y - 1.2, i ? y + 2.6 : y); }); }
    [RP.G.player].concat(Object.keys(K.now ? K.now.men : {}).map(function (k) { return K.now.men[k]; })).forEach(function (e) { if (!e || !e.pos || e.car || Math.abs(e.pos.x - 201) > 2.9 || Math.abs(e.pos.z + 981.2) > 1.2 || Math.abs(e.pos.y - was) > 1.5) return; e.pos.y = y; if (e.vel && e.vel.y < 0) e.vel.y = 0; });
  };
  A.tilt = function (k) { if (crad) { var g = crad.s.g, a = k * 0.09; g.rotation.z = a; g.position.x = crad.x * (1 - Math.cos(a)) + A.y * 0; g.position.y = A.y - Math.sin(a) * crad.x; } };
  A.clear = function () { for (var n in on) A.show(n, false); };
})();
