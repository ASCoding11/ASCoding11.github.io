/*
 * The alert helicopter (RP.Heli). At alert level 4 and above Halcyon sends one: it comes in low from the sea.
 *   orbit  while you are on foot: about 28 m out and 26 m up it swings from one place to the next where there is air to fly
 *          in and its crew can see you, holds there a moment, and never goes round where a cliff is; its open left door towards you
 *   pace   while you drive the coast road: it keeps level with the car, out over the sea; through a tunnel it goes
 *          round and waits at the far end
 *   meet   the chase's first sight of it: over the road beyond a tunnel, nose to its mouth, and it opens up as you come out
 *   run    a gun run, the first as soon as it is with you, then every six to nine seconds of open road: it gets ahead, turns,
 *          and walks its nose gun down the road at you. The line of dust follows you until it is about 14 m off, then keeps
 *          its course: swerve then, and it goes past
 *   out    the alert has fallen below 3; down: shot down
 * It flies by thrust: it can only speed up, slow down or turn by leaning, so its tilt always fits what it does.
 * Its door gunner is a man you can shoot out of the door (it keeps coming, with the nose gun only). Shot to pieces it
 * smokes, burns, spins in and explodes. One at a time. The model is made in code once and kept; no markings.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, H = RP.Heli = { h: null, wait: 0 }, UP = new T.Vector3(0, 1, 0);
  var TN = H.TUNE = {
    hp: 520, gunner: 95, after: 7, again: 45,   // its health and its gunner's; seconds at alert 4 until it comes, and after a loss
    pace: { ahead: [29, 47], out: [18, 25], up: [2.5, 6.5], time: [5.5, 8.5] },   // metres ahead of the car, out from the road, above it; seconds between gun runs
    run: { from: 48, fast: 19, slow: 8.5, follow: 1.5, hold: 14, gap: 0.075, room: 7.5 },   // where the line of fire starts, how fast it comes and (near you) goes past, how fast it moves across after you (m/s) and from where on it no longer does; seconds between rounds; seconds of open road it wants ahead
    meet: 62,   // metres beyond the tunnel's mouth
    orbit: { rings: [[28, 26], [17, 31]], turn: 0.32, hold: [1.2, 3.4], air: 10 }   // metres out from you and above you (the second where the first sees nothing); radians a second; seconds it stays in one place; metres of air it wants below it
  };
  var GUN = { name: 'Door gun', dmg: 9, range: [90, 220], minFrac: 0.6, snd: 'mg', cat: 'rifle' }, NOSE = { name: 'Nose gun', dmg: 8, range: [120, 260], minFrac: 0.7, snd: 'mg', cat: 'rifle' };
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function hard() { return { easy: 1.5, normal: 1, hard: 0.75 }[RP.settings.difficulty] || 1; }
  function rest() { var P = TN.pace.time; return rnd(P[0], P[1]) * ({ easy: 1.4, hard: 0.8 }[RP.settings.difficulty] || 1); }

  // ==================================================================================== the machine
  // A shell drawn through cross-sections from the nose to the tail: [z, middle height, half width, height above and below
  // it, squareness]. RING: the angles round each one, from the keel up the left side, over the top and down the right
  var RING = [-90, -62, -40, -24, -14, -6, 8, 24, 40, 56, 70, 84, 96, 110, 124, 140, 156, 172, 186, 194, 204, 220, 242].map(function (a) { return a * Math.PI / 180; });
  var HULL = [[2.42, -0.3, 0.02, 0.02, 0.02, 2], [2.36, -0.3, 0.2, 0.17, 0.15, 2], [2.2, -0.28, 0.43, 0.39, 0.32, 2.1], [1.95, -0.23, 0.63, 0.6, 0.46, 2.2], [1.6, -0.15, 0.8, 0.82, 0.58, 2.4], [1.25, -0.07, 0.91, 0.96, 0.7, 2.5],
    [0.95, -0.02, 0.965, 1.03, 0.78, 2.6], [0.86, 0, 0.975, 1.045, 0.8, 2.6], [0.42, 0, 1, 1.06, 0.84, 2.7], [0.34, 0, 1, 1.06, 0.84, 2.7], [-0.2, 0, 1, 1.06, 0.84, 2.7], [-0.7, 0, 1, 1.06, 0.84, 2.7], [-1.16, 0.01, 0.99, 1.05, 0.83, 2.7], [-1.3, 0.02, 0.98, 1.03, 0.82, 2.6],
    [-1.62, 0.05, 0.92, 0.97, 0.78, 2.6], [-2, 0.12, 0.76, 0.82, 0.64, 2.4], [-2.4, 0.22, 0.56, 0.6, 0.48, 2.2], [-2.9, 0.32, 0.38, 0.39, 0.35, 2], [-3.6, 0.38, 0.285, 0.285, 0.275, 2], [-4.6, 0.42, 0.23, 0.235, 0.225, 2], [-5.6, 0.46, 0.18, 0.185, 0.175, 2], [-6.5, 0.5, 0.14, 0.145, 0.135, 2], [-6.74, 0.5, 0.09, 0.1, 0.09, 2], [-6.78, 0.5, 0.01, 0.01, 0.01, 2]];
  var COWL = [[0.98, 0.96, 0.06, 0.04, 0.06, 2.2], [0.8, 1, 0.3, 0.16, 0.2, 2.3], [0.4, 1.08, 0.44, 0.3, 0.3, 2.4], [-0.3, 1.12, 0.48, 0.36, 0.36, 2.5], [-1.1, 1.1, 0.46, 0.36, 0.4, 2.5], [-1.9, 1, 0.36, 0.28, 0.44, 2.3], [-2.5, 0.86, 0.22, 0.17, 0.42, 2], [-2.95, 0.74, 0.05, 0.04, 0.3, 2]];
  function Parts() { this.k = {}; }
  Parts.prototype.put = function (kind, geo, x, y, z, rx, ry, rz) {
    var g = geo.index ? geo.toNonIndexed() : geo, m = new T.Matrix4().compose(new T.Vector3(x || 0, y || 0, z || 0), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(1, 1, 1)), k = this.k[kind] = this.k[kind] || { p: [], n: [] };
    g.applyMatrix4(m); Array.prototype.push.apply(k.p, g.attributes.position.array); Array.prototype.push.apply(k.n, g.attributes.normal.array); return this;
  };
  Parts.prototype.box = function (kind, w, h, d, x, y, z, rx, ry, rz) { return this.put(kind, new T.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); };
  Parts.prototype.pipe = function (kind, pts, r, seg) { return this.put(kind, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }), false, 'catmullrom', 0.2), seg || pts.length * 3, r, 6)); };
  Parts.prototype.loft = function (st, kindOf) {
    var P = [], n = RING.length, all = [], I = {}, i, j, self = this;
    st.forEach(function (s) { RING.forEach(function (a) { var c = Math.cos(a), q = Math.sin(a), e = 2 / s[5]; P.push(s[2] * Math.sign(c) * Math.pow(Math.abs(c), e), s[1] + (q > 0 ? s[3] : s[4]) * Math.sign(q) * Math.pow(Math.abs(q), e), s[0]); }); });
    for (i = 0; i < st.length - 1; i++) for (j = 0; j < n; j++) {
      var a = i * n + j, b = i * n + (j + 1) % n, q = [a, a + n, b, b, a + n, b + n], k = kindOf(i, j <= 11 ? j : 22 - j, j < 11);
      Array.prototype.push.apply(all, q); if (k) Array.prototype.push.apply(I[k] = I[k] || [], q);
    }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(all); g.computeVertexNormals();   // (shaded as one skin, whatever each piece of it is made of)
    Object.keys(I).forEach(function (k) { var s = new T.BufferGeometry(); s.setAttribute('position', g.attributes.position.clone()); s.setAttribute('normal', g.attributes.normal.clone()); s.setIndex(I[k]); self.put(k, s); });
    return this;
  };
  // the turning rotor: a dark blur, thicker towards the tips, with the blades' smears in it
  function blur(n) {
    var N = 128, D = new Uint8Array(N * N * 4), i, j;
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
      var u = (i + 0.5) / N * 2 - 1, v = (j + 0.5) / N * 2 - 1, r = Math.hypot(u, v), a = ((Math.atan2(v, u) / 6.2832 + 1) * n) % 1, k = r > 0.995 || r < 0.05 ? 0 : 0.08 + 0.07 * r + (r > 0.955 && r < 0.985 ? 0.07 : 0) + Math.pow(1 - a, 5) * 0.2 * Math.min(1, r * 4);
      var o = (j * N + i) * 4; D[o] = 34; D[o + 1] = 36; D[o + 2] = 40; D[o + 3] = Math.round(k * 255);
    }
    var t = new T.DataTexture(D, N, N, T.RGBAFormat); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }
  var KIT = null;
  function kit() {
    if (KIT) return KIT;
    var P = new Parts(), s, i;
    P.loft(HULL, function (i, m, left) {
      if (left && i >= 9 && i <= 11 && m >= 2 && m <= 7) return null;   // the open door
      if (i >= 2 && i <= 5 && m >= (i < 3 ? 6 : 5) && m <= 10) return 'glass';   // windscreen
      if (i >= 2 && i <= 3 && m >= 1 && m <= 2) return 'glass';   // the low windows by the pilot's feet
      if (i === 7 && m >= 5 && m <= 7 || !left && i >= 9 && i <= 10 && m >= 5 && m <= 7) return 'glass';
      return i < 2 ? 'dark' : m === 4 ? 'pale' : m < 4 && i < 17 ? 'belly' : 'hull';
    }).loft(COWL, function () { return 'hull'; });
    // inside: floor, back wall, roof, a bench, the seats in front, the panel
    P.box('dark', 1.74, 0.05, 2.5, 0, -0.63, -0.05).box('dark', 0.95, 0.05, 0.9, 0, -0.55, 1.6).box('dark', 1.76, 1.5, 0.05, 0, 0.12, -1.2).box('dark', 1.6, 0.05, 1.7, 0, 0.93, -0.35).box('seat', 1.5, 0.14, 0.42, 0, -0.28, -0.96).box('seat', 1.5, 0.6, 0.1, 0, 0.05, -1.14, -0.12);
    [-0.42, 0.42].forEach(function (x) { P.box('seat', 0.46, 0.12, 0.46, x, -0.24, 0.72).box('seat', 0.44, 0.72, 0.1, x, 0.1, 0.45, -0.14).box('dark', 0.3, 0.32, 0.3, x, -0.45, 0.72); });
    P.box('dark', 1.05, 0.26, 0.22, 0, -0.06, 1.62, -0.3).box('dark', 0.2, 0.5, 0.35, 0, -0.35, 1.45);
    // (the door has been taken off) the frame it stood in, the sill, the step the gunner's boots stand on
    P.box('dark', 0.05, 0.05, 1.5, 0.9, 0.78, -0.41).box('dark', 0.05, 1.42, 0.05, 0.97, 0.07, 0.33).box('dark', 0.05, 1.42, 0.05, 0.96, 0.07, -1.15).box('metal', 0.05, 0.05, 1.5, 0.93, -0.61, -0.41);
    P.box('metal', 0.24, 0.03, 1.3, 1.13, -1.06, -0.36).box('metal', 0.03, 0.34, 0.03, 1.1, -0.9, 0.18, 0, 0, -0.35).box('metal', 0.03, 0.34, 0.03, 1.1, -0.9, -0.9, 0, 0, -0.35);
    // on top: intakes, exhaust, the mast and its hub
    [-1, 1].forEach(function (x) { P.box('dark', 0.05, 0.24, 0.42, x * 0.455, 1.17, 0.02, 0, 0, x * 0.08); });
    P.put('metal', new T.CylinderGeometry(0.14, 0.12, 0.85, 12, 1, true), 0.2, 1.36, -1.95, -1.32).put('dark', new T.CircleGeometry(0.135, 12), 0.2, 1.46, -2.34, Math.PI + 0.25).put('dark', new T.CylinderGeometry(0.09, 0.2, 0.34, 10), 0, 1.58, -0.25).put('metal', new T.CylinderGeometry(0.05, 0.05, 0.62, 8), 0, 1.82, -0.25);
    for (i = 0; i < 3; i++) P.put('metal', new T.CylinderGeometry(0.014, 0.014, 0.42, 5), Math.sin(i * 2.09) * 0.13, 1.86, -0.25 + Math.cos(i * 2.09) * 0.13);
    // the fin, swept back, with a small one below; the tailplane and its end plates
    s = new T.Shape(); [[5.95, 0.52], [6.82, 1.86], [7.16, 1.86], [6.82, 0.5], [6.9, -0.22], [6.68, -0.22], [6.2, 0.46]].forEach(function (q, k) { if (k) s.lineTo(q[0], q[1]); else s.moveTo(q[0], q[1]); });
    P.put('hull', new T.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.02, bevelSegments: 1 }), -0.0225, 0, 0, 0, Math.PI / 2);
    P.box('hull', 2.2, 0.05, 0.42, 0, 0.5, -5.15, 0.04).box('hull', 0.04, 0.44, 0.52, 1.11, 0.52, -5.2).box('hull', 0.04, 0.44, 0.52, -1.11, 0.52, -5.2);
    // skids
    [-1, 1].forEach(function (x) {
      P.pipe('metal', [[x * 1.16, -1.2, 2.12], [x * 1.16, -1.42, 1.96], [x * 1.16, -1.5, 1.62], [x * 1.16, -1.5, 0], [x * 1.16, -1.5, -1.7]], 0.042, 14);
      [0.85, -0.95].forEach(function (z) { P.pipe('metal', [[x * 0.42, -0.76, z], [x * 0.8, -0.96, z], [x * 1.05, -1.22, z], [x * 1.16, -1.48, z]], 0.034, 8); });
    });
    // the gun under its right side, the searchlight under its nose
    P.box('dark', 0.2, 0.24, 0.78, -0.66, -0.93, 1.0).box('metal', 0.1, 0.2, 0.2, -0.6, -0.76, 0.95);
    [[-0.7, -0.9], [-0.62, -0.9], [-0.66, -0.97]].forEach(function (q) { P.put('metal', new T.CylinderGeometry(0.019, 0.019, 0.62, 6), q[0], q[1], 1.66, Math.PI / 2); });
    P.put('metal', new T.CylinderGeometry(0.17, 0.12, 0.26, 12), 0, -0.86, 1.72, Math.PI / 2 + 0.35);
    var std = function (hex, r, m) { return new T.MeshStandardMaterial({ color: RP.col(hex), roughness: r, metalness: m }); }, G = {};
    Object.keys(P.k).forEach(function (k) { var g = G[k] = new T.BufferGeometry(), q = P.k[k]; g.setAttribute('position', new T.Float32BufferAttribute(q.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q.n, 3)); g.computeBoundingSphere(); });
    var B = new Parts(); for (i = 0; i < 3; i++) { var a = i * 2.0944; B.box('b', 0.26, 0.028, 4.75, Math.sin(a) * 2.75, 0, Math.cos(a) * 2.75, 0, a).box('b', 0.09, 0.07, 0.75, Math.sin(a) * 0.36, 0, Math.cos(a) * 0.36, 0, a); }
    var bl = new T.BufferGeometry(); bl.setAttribute('position', new T.Float32BufferAttribute(B.k.b.p, 3)); bl.setAttribute('normal', new T.Float32BufferAttribute(B.k.b.n, 3));
    KIT = { G: G, blades: bl, disc: new T.CircleGeometry(5.15, 40), tail: new T.CircleGeometry(0.8, 20), bulb: new T.SphereGeometry(0.05, 6, 5), lens: new T.CircleGeometry(0.14, 14),
      M: { hull: std('#34404f', 0.34, 0.3), belly: std('#7f8482', 0.5, 0.15), pale: std('#c9b98a', 0.45, 0.1), dark: std('#15171a', 0.75, 0.1), seat: std('#2f2a25', 0.85, 0), metal: std('#5a5d60', 0.42, 0.7),
        glass: new T.MeshStandardMaterial({ color: RP.col('#1a262b'), roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.46, depthWrite: false }),
        blades: new T.MeshStandardMaterial({ color: RP.col('#1c1e21'), roughness: 0.6, transparent: true, opacity: 0.4 }),
        disc: new T.MeshBasicMaterial({ map: blur(3), transparent: true, side: T.DoubleSide, depthWrite: false }), tail: new T.MeshBasicMaterial({ map: blur(2), transparent: true, side: T.DoubleSide, depthWrite: false }),
        red: new T.MeshBasicMaterial({ color: RP.col('#ff3a26').clone().multiplyScalar(3) }), green: new T.MeshBasicMaterial({ color: RP.col('#38ff7a').clone().multiplyScalar(2) }), white: new T.MeshBasicMaterial({ color: RP.col('#fff6e4').clone().multiplyScalar(4) }) } };
    return KIT;
  }
  function build() {
    var K = kit(), g = new T.Group(), u = g.userData;
    function add(geo, mat, x, y, z, to) { var m = new T.Mesh(geo, K.M[mat]); m.position.set(x || 0, y || 0, z || 0); (to || g).add(m); return m; }
    Object.keys(K.G).forEach(function (k) { var m = add(K.G[k], k); m.castShadow = k === 'hull'; if (k === 'glass') m.renderOrder = 2; });
    u.rotor = new T.Group(); u.rotor.position.set(0, 2.1, -0.25); g.add(u.rotor); u.blades = add(K.blades, 'blades', 0, 0, 0, u.rotor); u.blades.castShadow = true; var d = u.disc = add(K.disc, 'disc', 0, 0.02, 0, u.rotor); d.rotation.x = -Math.PI / 2; d.renderOrder = 3;
    u.tail = add(K.tail, 'tail', -0.14, 1.02, -6.78); u.tail.rotation.y = Math.PI / 2; u.tail.renderOrder = 3;
    add(K.bulb, 'red', 1.13, 0.52, -4.98); add(K.bulb, 'green', -1.13, 0.52, -4.98); u.flash = add(K.bulb, 'white', 0, 1.9, -7);
    u.lamp = add(K.lens, 'white', 0, -0.92, 1.87); u.lamp.rotation.x = 0.35;
    return g;
  }
  H.build = build;

  // ==================================================================================== coming and going
  function remove(a) { if (a) a.dispose(); }
  H.clear = function (all) {
    var h = H.h; if (h) { if (h.g.parent) h.g.parent.remove(h.g); RP.Searchlight.off(); remove(h.pilot); remove(h.man); var i = RP.G.ents.indexOf(h.ent); if (i >= 0) RP.G.ents.splice(i, 1); }
    H.h = null; H.wait = 0; if (all !== false) { fallen.forEach(function (f) { remove(f.a); }); fallen = []; }
  };
  var fallen = [];   // a gunner who was shot out of the door
  // where you are along the coast road, when you are driving it
  function road(p) { var c = p.vehicle; if (!c || c.ty.water || !RP.Pursuit.road()) return null; var u = RP.Pursuit.you(); return u.off < 11 ? u : null; }
  var TUNNELS = [[292, 350], [1144, 1196]];
  function under(s) { for (var i = 0; i < 2; i++) if (s > TUNNELS[i][0] && s < TUNNELS[i][1]) return TUNNELS[i]; return null; }
  function spawn(p, at) {
    var g = build(), u = road(p), o = {}, pos;
    if (at != null) { RP.Pursuit.road().at(at, 30, o); pos = new T.Vector3(o.x, o.y + 7, o.z); } else if (u) { RP.Pursuit.road().at(u.s + u.dir * 170, 200, o); pos = new T.Vector3(o.x, o.y + 26, o.z); } else pos = new T.Vector3(p.pos.x + 40, p.pos.y + 60, p.pos.z + 220);   // from over the sea
    var h = H.h = { g: g, pos: pos, vel: new T.Vector3(p.pos.x - pos.x, 0, p.pos.z - pos.z).setLength(30), ac: new T.Vector3(), up: new T.Vector3(0, 1, 0), yaw: 0, yr: 0, q: new T.Quaternion(), pq: new T.Quaternion(), ppos: pos.clone(), 
      hp: TN.hp, maxHp: TN.hp, state: 'in', t: 0, T: rnd(0, 9), fireT: 3.4, burst: 0, tell: 0, runT: 0.3, rot: 0, rev: 42, kick: 0 };
    h.yaw = Math.atan2(h.vel.x, h.vel.z); attitude(h); h.pq.copy(h.q); g.position.copy(pos); g.quaternion.copy(h.q); RP.R.scene.add(g);
    h.pilot = RP.Chars.spawn('marksman'); h.man = RP.Chars.spawn('elite'); h.gun = RP.Weapons.model('mauler'); h.man.hold(h.gun); h.manHp = TN.gunner * RP.diff().hp;
    [h.pilot, h.man].forEach(function (a) { RP.R.scene.add(a.root); a.root.rotation.order = 'YXZ'; a.playFull('sitIdle', { fade: 0, loop: true, hold: true }); a.airborne = true; });
    h.ent = { heli: true, pos: pos, team: 'guard', alive: true, radius: 3, actor: null, hitMat: 'metal', hitSphere: { c: pos, r: 2.4 }, takeDamage: function (amt, info) { hurt(h, amt, info || {}); } };
    RP.G.ents.push(h.ent); if (at == null) RP.emit('sub', 'Radio: Air unit inbound. Keep them pinned.', 3); return h;
  }
  // it is there already when you come out of the tunnel you are driving into (the chase's first one)
  H.meet = function () {
    var p = RP.G.player, u = p && road(p), t = u && under(u.s + u.dir * 20); if (H.h || !t || H.wait < 0) return;
    var out = u.dir > 0 ? t[1] : t[0], h = spawn(p, out + u.dir * TN.meet); h.state = 'meet'; h.mouth = out; h.at = out + u.dir * TN.meet; h.vel.setLength(6);
    RP.emit('sub', 'Radio: Air unit in position. They are in the tunnel now.', 3);
  };
  var _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3(), _q1 = new T.Quaternion();
  function hurt(h, amt, info) {
    if (!h.ent.alive) return;
    // the man in the door: does the round pass through where he sits?
    if (h.man && info.dir && info.point && info.region && h.manHp > 0) {
      _b.copy(info.dir).normalize(); var hd = near(h.man.head(_a), info.point, _b) < 0.19, bd = hd || near(h.man.chest(_a), info.point, _b) < 0.3 || near(h.man.pelvis(_a), info.point, _b) < 0.26;
      if (bd) { h.manHp -= amt * (hd ? 4.6 : 1); h.man.flinch(-_b.x, -_b.z, Math.min(1.2, amt / 25)); h.burst = 0; if (h.manHp <= 0) return drop(h, _b, info.point); if (h.fireT < 0.8) h.fireT = 0.8; return; }
    }
    h.hp -= amt * (info.weapon && info.weapon.cat === 'heavy' ? 2.5 : 1); if (info.point) RP.FX.sparks(info.point.x, info.point.y, info.point.z, 0, -1, 0, 5); if (h.hp <= 0) down(h);
  }
  function near(c, o, d) { _c.subVectors(c, o); var t = _c.dot(d); return Math.sqrt(Math.max(0, _c.lengthSq() - t * t)); }
  function drop(h, d, at) {
    var a = h.man; h.man = null; h.burst = h.tell = 0; a._vel = h.vel.clone(); a.airborne = false; RP.Rag.start(a, _a.set(d.x * 1.2, 0.6, d.z * 1.2).addScaledVector(_c.set(1, 0, 0).applyQuaternion(h.q), 2.4), at, { dead: true });
    fallen.push({ a: a, t: 0 }); RP.Audio.hurt({ actor: a, pos: h.pos, ty: { kind: 'elite' } }); RP.emit('sub', 'Radio: Our gunner is hit! He has gone out of the door!', 3); RP.emit('hitmark', 'kill'); if (RP.G.player) RP.G.player.kills++;
  }
  function down(h) {
    h.ent.alive = false; h.state = 'down'; h.t = 0; h.spin = 0; h.spin0 = Math.random() < 0.5 ? 1 : -1; h.burst = h.tell = 0; RP.Audio.explosion && RP.FX.sparks(h.pos.x, h.pos.y + 1, h.pos.z, 0, 1, 0, 40);
    RP.emit('sub', 'Radio: We have lost the air unit!', 3); RP.emit('hitmark', 'kill'); RP.emit('heliDown'); if (RP.G.player) RP.G.player.kills++;
  }

  // ==================================================================================== flying
  var _to = new T.Vector3(), _tv = new T.Vector3(), _ac = new T.Vector3(), _u = new T.Vector3(), _o = {};
  function attitude(h) { h.q.setFromUnitVectors(UP, h.up).multiply(_q1.setFromAxisAngle(UP, h.yaw)); }
  function floorAt(x, z) { return Math.max(W.ground(x, z, 500).y, W.water); }
  // to _to, which itself moves at _tv. k: how keenly; most: the hardest it leans (m/s²)
  // low: down over the road itself, whose cliffs stand clear of it (no looking ahead for ground to climb over)
  function fly(h, dt, k, most, over, low, ahead) {
    var here = floorAt(h.pos.x, h.pos.z), f = low ? floorAt(_to.x, _to.z) : Math.max(here, floorAt(_to.x, _to.z)); for (var i = 1; i < (ahead || 5) && !low; i++) f = Math.max(f, floorAt(h.pos.x + h.vel.x * i * 0.6, h.pos.z + h.vel.z * i * 0.6)); f += over; if (_to.y < f) _to.y = f;
    // (as fast towards it as it can still stop in time, so it never sails past)
    var ex = _to.x - h.pos.x, ez = _to.z - h.pos.z, d = Math.hypot(ex, ez) || 0.01, go = Math.min(k * d, Math.sqrt(1.3 * most * d), 46) / d;
    _ac.set((_tv.x + ex * go - h.vel.x) * k * 4, 0, (_tv.z + ez * go - h.vel.z) * k * 4); var l = Math.hypot(_ac.x, _ac.z); if (l > most) { _ac.x *= most / l; _ac.z *= most / l; }
    _ac.y = M.clamp(1.5 * (_to.y - h.pos.y) + 2.2 * (_tv.y - h.vel.y), -7, 16); _ac.lerpVectors(h.ac, _ac, 1 - Math.exp(-dt * 5)); h.ac.copy(_ac);
    h.vel.addScaledVector(_ac, dt); l = Math.hypot(h.vel.x, h.vel.z); if (l > 58) { h.vel.x *= 58 / l; h.vel.z *= 58 / l; } h.vel.y = M.clamp(h.vel.y, -11, 17); h.pos.addScaledVector(h.vel, dt); if (h.pos.y < here + 5) { h.pos.y = M.approach(h.pos.y, here + 5, 14, dt); h.vel.y = Math.max(h.vel.y, 3); }
    // it hangs from its rotor: the rotor points where the push has to come from (and into the wind of its own speed)
    _u.set(_ac.x + h.vel.x * 0.055, 9.8 + _ac.y * 0.4, _ac.z + h.vel.z * 0.055).normalize(); h.up.lerp(_u, 1 - Math.exp(-dt * 5)).normalize();
  }
  function turn(h, want, dt) { h.yr = M.damp(h.yr, M.clamp(M.wrap(want - h.yaw) * 1.9, -1.7, 1.7), 4, dt); h.yaw = M.wrap(h.yaw + h.yr * dt); }
  function toYou(h, p) { return Math.atan2(p.pos.x - h.pos.x, p.pos.z - h.pos.z); }
  function wave(h, r, w, o) { return M.lerp(r[0], r[1], 0.5 + 0.5 * Math.sin(h.T * w + o)); }
  // beside the car, over the sea, a little ahead of it
  function pace(h, p, u, dt) {
    var R = RP.Pursuit.road(), P = TN.pace, s = u.s + u.dir * wave(h, P.ahead, 0.31, 0), t = under(u.s), v = u.v; if (t) { s = u.dir > 0 ? t[1] + 26 : t[0] - 26; v = 0; }
    s = M.clamp(s, R.s0 + 5, R.s1 - 5); R.at(s, wave(h, P.out, 0.43, 1.7), _o); _to.set(_o.x, _o.y + wave(h, P.up, 0.57, 4), _o.z); _tv.set(Math.sin(_o.h) * v, 0, Math.cos(_o.h) * v); fly(h, dt, 0.8, 9, 8);
    var on = Math.atan2(h.vel.x, h.vel.z), want = toYou(h, p) - Math.PI / 2, sp = Math.hypot(h.vel.x, h.vel.z); turn(h, sp > 9 ? on + M.clamp(M.wrap(want - on), -0.7, 0.7) : want, dt);   // (its door towards you, as far as it can fly crabwise)
    if (!t && h.state === 'pace') h.runT -= dt; if (h.runT <= 0 && clearRoad(u)) { attack(h, u, 0); RP.emit('sub', 'Radio: Air unit, lining up on the road. Stand clear!', 3); }
  }
  function attack(h, u, ph) { h.state = 'run'; h.t = 0; h.run = { ph: ph, t: 0, d: TN.run.from, n: u.n, shot: 0 }; h.burst = h.tell = 0; }
  function meet(h, p, u, dt) {
    var R = RP.Pursuit.road(); R.at(h.at, 3.5, _o); _to.set(_o.x, _o.y + 7.5 + Math.sin(h.T * 0.9) * 0.4, _o.z); _tv.set(0, 0, 0); fly(h, dt, 0.9, 8, 6, true); R.at(h.mouth, 0, _o); turn(h, Math.atan2(_o.x - h.pos.x, _o.z - h.pos.z), dt);
    if (!u || h.t > 14) h.state = 'pace'; else if (u.dir * (h.mouth - u.s) < 6) attack(h, u, 1);   // (or you are not coming)
  }
  // is there open road enough ahead of you for a gun run: no tunnel, no hairpins, not the end of it?
  function clearRoad(u) {
    var R = RP.Pursuit.road(), h0 = null, need = Math.max(110, Math.abs(u.v) * TN.run.room); if (Math.abs(u.v) < 9 || RP.RoadBlock.ahead() < need) return false;
    for (var d = 0; d <= need; d += 20) { var s = u.s + u.dir * d; if (s < R.s0 + 10 || s > Math.min(R.s1, 1440) || under(s)) return false; R.at(s, 0, _o); if (h0 == null) h0 = _o.h; else if (Math.abs(M.wrap(_o.h - h0)) > 1.25) return false; }
    return true;
  }
  var _mz = new T.Vector3(), _d = new T.Vector3(), _w = {};
  function run(h, p, u, dt) {
    var R = RP.Pursuit.road(), r = h.run, Q = TN.run; r.t += dt;
    if (r.ph === 2 || under(u.s + u.dir * 20) && !under(u.s) || RP.RoadBlock.ahead() < 55) {   // breaking off, out over the sea
      if (r.ph < 2) { r.ph = 2; r.t = 0; } R.at(M.clamp(u.s + u.dir * 20, R.s0 + 5, R.s1 - 5), 46, _o); _to.set(_o.x, _o.y + 19, _o.z); _tv.set(Math.sin(_o.h) * u.v, 0, Math.cos(_o.h) * u.v); fly(h, dt, 0.8, 9, 10); turn(h, Math.atan2(h.vel.x, h.vel.z), dt);
      if (r.t > 2.2) { h.state = 'pace'; h.runT = rest(); h.fireT = 1.6; } return;
    }
    // ahead of you and round to face you, then in over the road while its fire comes down it
    var far = r.ph ? Math.max(14, 62 - r.t * 12) : 70, n = r.ph ? 5 : 14, up = r.ph ? 9 : 12; R.at(M.clamp(u.s + u.dir * far, R.s0 + 5, R.s1 - 5), n, _o); _to.set(_o.x, _o.y + up, _o.z); _tv.set(Math.sin(_o.h) * u.v, 0, Math.cos(_o.h) * u.v); fly(h, dt, r.ph ? 1 : 0.85, 11, r.ph ? 6 : 9, !!r.ph); turn(h, toYou(h, p), dt);
    if (!r.ph) { var ahead = u.dir * (RP.Pursuit.road().where(h.pos, null, _w).s - u.s); var gain = u.dir * (h.vel.x * Math.sin(u.h) + h.vel.z * Math.cos(u.h) - u.v); if (ahead > 48 && gain < 7 && Math.abs(M.wrap(toYou(h, p) - h.yaw)) < 0.5) { r.ph = 1; r.t = 0; r.n = u.n; r.d = Q.from; } else if (r.t > 7) { r.ph = 2; r.t = 0; } return; }
    r.d -= (r.d > 11 ? Q.fast : Q.slow) * dt; if (r.d > Q.hold) r.n = M.approach(r.n, u.n, Q.follow, dt); if (r.d < -5 || u.dir * (R.where(h.pos, null, _w).s - u.s) < 9) { r.ph = 2; r.t = 0; return; }   // (done, or it is over your head)
    r.shot -= dt; while (r.shot <= 0) {
      r.shot += Q.gap; R.at(u.s + u.dir * (r.d + rnd(-1.2, 1.2)), r.n + rnd(-0.45, 0.45), _o); _mz.set(-0.66, -0.92, 2.05).applyQuaternion(h.q).add(h.pos); _d.set(_o.x, _o.y + 0.05, _o.z).sub(_mz).normalize();
      RP.Combat.fire(h.ent, _mz.clone(), _d.clone(), NOSE, { spread: 0.25 * hard(), muzzle: _mz.clone() }); RP.FX.muzzle(_mz, _d, 2); RP.FX.strafe(_o.x, _o.y, _o.z); if (!(h.sndT > RP.G.time)) { h.sndT = RP.G.time + 0.07; RP.Audio.shot('mg', _mz.clone(), { by: h }); }
    }
  }
  // the twenty-four sides of you it could be on. h.arc: 0 no room, 1 room, 2 room and it sees you
  var SEC = 24, TURN = Math.PI * 2;
  function side(a) { return ((Math.round(a / TURN * SEC) % SEC) + SEC) % SEC; }
  function look(h, p, i) { var R = TN.orbit.rings[h.ring], a = i / SEC * TURN, x = p.pos.x + Math.cos(a) * R[0], z = p.pos.z + Math.sin(a) * R[0], y = p.pos.y + R[1]; h.arc[i] = y - floorAt(x, z) < TN.orbit.air ? 0 : W.los(x, y - 1.5, z, p.pos.x, p.pos.y + 1.1, p.pos.z) && RP.B.leavesBetween(x, y - 1.5, z, p.pos.x, p.pos.y + 1.1, p.pos.z) <= 0.8 ? 2 : 1; }
  function survey(h, p) { for (var i = 0; i < SEC; i++) look(h, p, i); }
  // where to next: a side it can reach without crossing one that has no room, thirty to ninety degrees on if possible, and rather
  // not through places where it can't see you. Where few sides see you (under a cliff, between houses) it holds longer
  function next(h, p) {
    for (var ring = 0; ring < 2; ring++) {
      if (ring !== h.ring) { h.ring = ring; survey(h, p); } var at = side(h.ang), best = null, top = -9, few = h.arc.filter(function (a) { return a === 2; }).length, s, d, i, blind;
      for (s = -1; s <= 1; s += 2) for (d = blind = 0; d < SEC / 2; d++) { i = (at + s * d + SEC) % SEC; if (d && !h.arc[i]) break; if (h.arc[i] !== 2) { blind++; continue; } var k = Math.random() - blind * 0.5 + (d >= 2 && d <= 6 ? 1.5 : d ? 0.8 : 0) + (h.arc[(i + 1) % SEC] && h.arc[(i + SEC - 1) % SEC] ? 0.6 : 0); if (k > top) { top = k; best = s * d; } }
      if (best != null) break;
    }
    if (best == null) { h.ring = 0; survey(h, p); for (var want = 2; want && best == null; want--) for (d = 0; d <= SEC / 2 && best == null; d++) for (s = -1; s <= 1; s += 2) if (h.arc[(at + s * d + SEC) % SEC] === want) { best = s * d; break; } }   // (hidden from every side, or it has to go over the top)
    h.goal = (Math.round(h.ang / TURN * SEC) + (best || 0)) / SEC * TURN; h.stay = rnd(TN.orbit.hold[0], TN.orbit.hold[1]) * (few < 9 ? 2 : 1);
  }
  function orbit(h, p, dt) {
    var O = TN.orbit, i, at; if (!h.arc) { h.arc = []; h.ring = 0; h.eye = 0; h.eyeT2 = 0; h.dark = 0; h.ang = Math.atan2(h.pos.z - p.pos.z, h.pos.x - p.pos.x); survey(h, p); next(h, p); }
    // (one side looked at every tenth of a second, and the one it is on)
    at = side(h.ang); if ((h.eyeT2 -= dt) <= 0) { h.eyeT2 = 0.1; h.eye = (h.eye + 1) % SEC; look(h, p, h.eye); look(h, p, at); } h.dark = h.arc[at] === 2 ? 0 : h.dark + dt;
    var go = M.clamp(h.goal - h.ang, -O.turn * dt, O.turn * dt); if (!h.arc[side(h.ang + Math.sign(go) * 0.3)] && h.arc[at]) { go = 0; h.goal = h.ang; h.stay = 0; } h.ang += go;
    if (h.goal === h.ang || h.dark > 1.6) { h.stay -= dt; if (h.stay <= 0 || h.dark > 1.6) { h.dark = 0; next(h, p); } }
    var vx = p.vel ? p.vel.x : 0, vz = p.vel ? p.vel.z : 0, lead = p.vehicle ? 1.1 : 0.4, R = O.rings[h.ring], w = go / Math.max(dt, 1e-3) * R[0];
    _to.set(p.pos.x + vx * lead + Math.cos(h.ang) * R[0], p.pos.y + R[1], p.pos.z + vz * lead + Math.sin(h.ang) * R[0]); _tv.set(vx - Math.sin(h.ang) * w, 0, vz + Math.cos(h.ang) * w); fly(h, dt, 0.7, 7, O.air - 1, false, 3); turn(h, toYou(h, p) - Math.PI / 2, dt);
  }

  H.update = function (dt) {
    var p = RP.G.player, AL = RP.Alert, h = H.h; if (!p) return;
    if (!h) { if (AL.enabled && AL.level >= 4 && p.alive) { H.wait += dt; if (H.wait > TN.after) { H.wait = 0; spawn(p); } } else if (H.wait > 0) H.wait = 0; return; }
    h.t += dt; h.T += dt;
    if (h.state === 'down') return fall(h, dt);
    if (h.state !== 'out' && (!AL.enabled || AL.level < 3 || !p.alive)) { h.state = 'out'; h.t = 0; h.burst = h.tell = 0; RP.emit('sub', 'Radio: Air unit breaking off.', 3); }
    if (h.state === 'out') { _to.set(h.pos.x + 60, h.pos.y + 14, h.pos.z + 160); _tv.set(8, 2, 30); fly(h, dt, 0.5, 6, 14); turn(h, Math.atan2(h.vel.x, h.vel.z), dt); attitude(h); if (h.t > 14) H.clear(false); return; }
    var u = road(p);
    // while it flies beside the road it has its eyes on you, and tells the others
    if (u && (h.eyeT = (h.eyeT || 0) - dt) <= 0) { h.eyeT = 0.4; if (!under(u.s) && h.pos.distanceToSquared(p.pos) < 19600 && W.los(h.pos.x, h.pos.y - 1.5, h.pos.z, p.pos.x, p.pos.y + 1.4, p.pos.z)) RP.Alert.seen(p.pos); }
    if (h.state === 'meet') meet(h, p, u, dt);
    else if (h.state === 'run' && u) run(h, p, u, dt);
    else {
      if (u) pace(h, p, u, dt); else orbit(h, p, dt);
      if (h.state === 'in' ? h.pos.distanceTo(_to) < 25 : h.state !== 'run') h.state = u ? 'pace' : 'orbit';
      if (h.state !== 'orbit') h.arc = null;   // (back round you later, it looks about afresh)
      if (h.state === 'orbit' || h.state === 'pace') gunner(h, p, dt);
    }
    attitude(h); RP.Searchlight.step(h, p, dt);
  };
  // its tail rotor gone: round and round, down, and up in flames
  function fall(h, dt) {
    h.spin = M.approach(h.spin, h.spin0 * 5.4, 2.8, dt); h.yaw += h.spin * dt; h.vel.y = Math.max(-17, h.vel.y - 6.5 * dt); var k = Math.exp(-dt * 0.3); h.vel.x *= k; h.vel.z = h.vel.z * k + 1.6 * dt; h.pos.addScaledVector(h.vel, dt);
    _u.set(Math.sin(h.t * 2.3) * 0.55, 0.85, Math.cos(h.t * 1.9) * 0.5).normalize(); h.up.lerp(_u, 1 - Math.exp(-dt * 1.6)).normalize(); attitude(h);
    var g = W.ground(h.pos.x, h.pos.z, h.pos.y + 2).y, y = Math.max(g, W.water);
    if (h.pos.y - 1.4 > y && h.t < 12) return;
    var at = h.pos.clone().setY(y + 0.6); if (g < W.water - 0.5) { RP.FX.splash(at.x, W.water, at.z, 7); RP.Audio.splash(at, 2); }
    RP.FX.burnAt(at.x, y + 0.1, at.z, 16, 2.2);   // (what is left of it, or its fuel on the water)
    RP.Combat.explode(at, 9, 160, null); RP.Cam.shake(0.8); H.clear(false); H.wait = -TN.again;   // the next one takes a while
  }

  // ==================================================================================== its gunner
  function gunner(h, p, dt) {
    if (!h.man) return; h.fireT -= dt;
    _mz.set(1.25, -0.15, -0.38).applyQuaternion(h.q).add(h.pos); var tx = p.pos.x, ty = p.pos.y + 1.05, tz = p.pos.z;
    _d.set(tx, ty, tz).sub(_mz).normalize(); _a.set(1, 0, 0).applyQuaternion(h.q); var arc = _a.x * _d.x + _a.z * _d.z > 0.22 * Math.hypot(_d.x, _d.z), los = arc && W.los(_mz.x, _mz.y, _mz.z, tx, ty, tz);   // (he can't shoot through his own machine)
    if (h.burst > 0) {
      h.shotT -= dt;
      if (h.shotT <= 0 && arc) {
        h.shotT = 0.1; h.burst--; h.kick = 1; var from = _mz.clone(); if (h.gun.userData.muzzle && h.man.root.visible) { h.gun.userData.muzzle.getWorldPosition(_a); if (_a.distanceToSquared(_mz) < 4) from.copy(_a); }
        // misses more while you move, in cover, or when it has only just seen you
        var spread = 1.6 + Math.min(5, p.speed * 0.55) + (p.state === 'cover' ? 2.5 : 0) + (p.vehicle ? Math.min(4, Math.abs(p.vehicle.v) * 0.2) : 0);
        RP.Combat.fire(h.ent, _mz.clone(), _d.clone(), GUN, { spread: spread * hard(), muzzle: from }); RP.FX.muzzle(from, _d, false); RP.Audio.shot('mg', from, { by: h }); h.man.playUpper('fire', { fade: 0.03, speed: 1.4 });
      }
      if (h.burst === 0 || !arc) { h.burst = 0; h.fireT = 2.6 + Math.random() * 1.8; }
    } else if (h.tell > 0) {
      h.tell -= dt; if (h.tell <= 0) { if (los && RP.Searchlight.held) { h.burst = 6 + Math.floor(Math.random() * 3); h.shotT = 0; } else h.fireT = 1; }
    } else if (h.fireT <= 0 && los && p.alive && RP.Searchlight.held) { h.tell = 0.55; RP.Audio.ui('tick'); if (RP.Alert.seen) RP.Alert.seen(p.pos); }
  }

  // ==================================================================================== every frame
  H.keep = function () { var h = H.h; if (h) { h.ppos.copy(h.pos); h.pq.copy(h.q); } };
  H.blend = function (a) { var h = H.h; if (h) { h.g.position.lerpVectors(h.ppos, h.pos, a); h.g.quaternion.copy(h.pq).slerp(h.q, a); } };
  // a man sitting at (x, y, z) in the machine, turned that far to the left
  function sit(h, a, x, y, z, yaw) { a.root.position.set(x, y - 0.655 * (a.height / 1.8), z).applyQuaternion(h.g.quaternion).add(h.g.position); a.root.quaternion.copy(h.g.quaternion).multiply(_q1.setFromAxisAngle(UP, yaw)); a.drive({ speed: 0, dir: 0, strafe: 0, stealth: 0, sprint: 0, turnRate: 0, accel: 0 }); a.airborne = true; a.reloadU = -1; }
  var burn = { ty: { len: 2.2, h: 0.7 }, big: 2.4, pos: new T.Vector3(), fly: { x: 0, y: 0, z: 0 } };
  H.frame = function (dt) {
    fallen = fallen.filter(function (f) {
      var a = f.a; f.t += dt; a.update(dt); a.pelvis(_a); if (!f.wet && _a.y < W.water + 0.2 && W.ground(_a.x, _a.z, 1).y < W.water - 0.4) { f.wet = f.t; RP.FX.splash(_a.x, W.water, _a.z, 2.2); RP.Audio.splash(_a, 0.9); }
      if (f.wet && f.t > f.wet + 0.5) a.setVisible(false); if (f.t < 25) return true; remove(a); return false;
    });
    var h = H.h, p = RP.G.player; if (!h || !p) return; var g = h.g, u = g.userData, dn = h.state === 'down', cam = RP.R.camera.position, D = cam.distanceTo(g.position);
    h.rev = M.damp(h.rev, dn ? 17 : 42, dn ? 0.7 : 3, dt); h.rot = (h.rot + h.rev * dt) % 6.2832; u.rotor.rotation.y = h.rot; u.tail.rotation.z += (dn ? 9 : 60) * dt; KIT.M.blades.opacity = M.clamp(1.25 - h.rev / 48, 0.38, 1); u.flash.visible = (RP.G.time * 1.1) % 1 < 0.12;
    // smoke from the engine when it is badly hit, flames when it is done for
    if (h.hp < h.maxHp * 0.5) { burn.pos.set(0.1, 1.15, -1.1).applyQuaternion(g.quaternion).add(g.position); burn.yaw = h.yaw; burn.hp = dn ? 0 : h.hp; burn.full = h.maxHp; burn.dead = dn; burn.v = Math.hypot(h.vel.x, h.vel.z); burn.fly.x = h.vel.x; burn.fly.y = h.vel.y; burn.fly.z = h.vel.z; RP.FX.burn(burn, dt); }
    var over = g.position.y - Math.max(W.water, W.ground(g.position.x, g.position.z, g.position.y).y); if (over < 15 && D < 120) RP.FX.wash(g.position, over, W.ground(g.position.x, g.position.z, g.position.y).y < W.water - 0.3, dt);
    g.updateMatrixWorld(true);
    var show = D < 150; h.pilot.setVisible(show); if (h.man) h.man.setVisible(show);
    if (show) {
      sit(h, h.pilot, -0.42, -0.1, 0.72, 0); h.pilot.setAim(0.05, M.clamp(M.wrap(toYou(h, p) - h.yaw), -0.8, 0.8) * 0.6); h.pilot.update(dt);
      if (h.man) {
        var a = h.man, hot = h.state === 'orbit' || h.state === 'pace' || h.state === 'in'; sit(h, a, 0.78, -0.46, -0.38, Math.PI / 2); a.chest(_a); p.actor.chest(_b);
        var yw = M.clamp(M.wrap(Math.atan2(_b.x - _a.x, _b.z - _a.z) - a.root.rotation.y), -1.2, 1.2), pt = M.clamp(Math.atan2(_b.y - _a.y, Math.max(0.5, Math.hypot(_b.x - _a.x, _b.z - _a.z))), -1.1, 0.5);
        h.ay = M.damp(h.ay || 0, hot ? yw : 0, 7, dt); h.ap = M.damp(h.ap || 0, hot ? pt : -0.3, 7, dt); a.setUpper('aimIdle', 0.2); a.weaponAim = 1; a.weaponPitch = h.ap; a.setAim(h.ap, h.ay); a.update(dt);
      }
    }
    RP.Searchlight.frame(h, p, dt, u.lamp.getWorldPosition(_mz));
  };
})();
