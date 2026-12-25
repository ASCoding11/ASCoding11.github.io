/*
 * Items on the ground (RP.Items), GTA-style:
 *   - weapons lie where they fall as the real model (guards drop theirs when they go down; you can drop yours with B,
 *     or the Drop button in the weapon wheel on phones); each keeps the rounds that were in it
 *   - one weapon per slot (melee, pistol, SMG, rifle, shotgun, sniper, heavy; throwables stack by type; fists always)
 *   - walking over a weapon you already have takes its ammo; over one for an empty slot picks it up; over one for a
 *     slot you've filled shows "E: Swap <yours> for <it>", and swapping drops yours in its place
 *   - health, armour and ammo pickups (first-aid case, vest, ammo can) are taken on touch
 * Picking a weapon up plays a crouch-and-grab; the gun goes into the slot and is drawn only if your hands were empty.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, WP = RP.Weapons;
  var IT = RP.Items = { list: [] };
  var TOUCH_R = 1.0, PROMPT_R = 1.6, GRAV = 9.8;

  IT.clear = function () { IT.list.forEach(function (it) { if (it.g.parent) it.g.parent.remove(it.g); if (it.hl && it.hl.parent) it.hl.parent.remove(it.hl); }); IT.list = []; (IT.debrisList || []).forEach(function (d) { d.g.parent && d.g.parent.remove(d.g); }); IT.debrisList = []; };

  var RING = null, SHAPE = {};   // (one ring and one shape a kind of pickup, shared: a new one each time would stay on the graphics card)
  function ring(col) {
    var m = new T.Mesh(RING || (RING = new T.RingGeometry(0.385, 0.415, 40)), new T.MeshBasicMaterial({ color: RP.col(col).multiplyScalar(1.6), transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false, forceSinglePass: true }));   // (flat: one pass draws both sides)
    m.rotation.x = -Math.PI / 2; m.position.y = 0.015; m.renderOrder = 4; return m;
  }
  // a pickup's parts as one mesh, their colours in its vertices; one material a kind, as rough and as metal as the parts were
  var MATS = {}, FEEL = { health: [0.5, 0], armour: [0.84, 0], ammo: [0.54, 0.32], mod: [0.58, 0.14] };
  function oneMesh(g, kind, shape) {
    var m = RP.farMesh(g), f = FEEL[kind]; m.name = ''; m.visible = true; m.castShadow = true; m.material = MATS[kind] || (MATS[kind] = new T.MeshStandardMaterial({ vertexColors: true, roughness: f[0], metalness: f[1] }));
    shape = shape || kind; m.geometry = SHAPE[shape] || (SHAPE[shape] = m.geometry);
    while (g.children.length) g.remove(g.children[0]); g.add(m);
  }
  // ------------------------------------------------------------------ account books (missions 1 and 5)
  // Half bound: cloth boards a little larger than the pages, leather over the spine and the corners, raised bands, gilt lines, a
  // ribbon. IT.book(kind) lies closed at its middle's foot, front up; from its +z side the title reads the right way up. A kind's
  // shape and pictures are made once and kept (userData.kept: nobody may dispose of them)
  var BOOKS = {}, BOUND = {
    ledger: { w: 0.29, h: 0.4, t: 0.056, cloth: '#6b1519', skin: '#33180f', name: 'HALCYON', title: 'Libro mastro' },
    accounts: { w: 0.2, h: 0.28, t: 0.046, cloth: '#1c5a42', skin: '#3d2314', name: 'CONTI', title: 'Vol. VI' }
  };
  IT.book = function (kind) {
    var b = BOOKS[kind] || (BOOKS[kind] = bind(BOUND[kind])), m = new T.Mesh(b.g, b.m); m.castShadow = m.receiveShadow = true; m.userData.kept = true; return m;
  };
  function bind(d) {
    var lite = RP.B.lite, w = d.w / 2, h = d.h / 2, t = d.t, b = 0.0036, e = 0.005, c = 0.0014, x0 = -w + 0.006, P = [], N = [], U = [], I = [], i, j, k, s;
    var A = { cover: [4, 4, 632, 868], spine: [648, 4, 140, 868], pages: [800, 4, 200, 868], plain: [8, 890, 1008, 124] };   // (where its parts are in the picture, in 1024ths, from the top left)
    function v(x, y, z, nx, ny, nz, r, a, q) { var l = Math.hypot(nx, ny, nz); P.push(x, y, z); N.push(nx / l, ny / l, nz / l); U.push((r[0] + r[2] * a) / 1024, 1 - (r[1] + r[3] * q) / 1024); return P.length / 3 - 1; }
    // a flat piece: its corners in turn (seen from outside, against the clock), each [x, y, z, u, v]
    function flat(r, n, a, b2, c2, d2) { var o = [a, b2, c2, d2].map(function (p) { return v(p[0], p[1], p[2], n[0], n[1], n[2], r, p[3], p[4]); }); I.push(o[0], o[1], o[2], o[0], o[2], o[3]); }
    [[t - b, t, 1], [0, b, -1]].forEach(function (B2) {   // the two boards: cover, a bevel that catches the light, edges
      var y0 = B2[0], y1 = B2[1], up = B2[2], f = up > 0 ? y1 : y0, m = up > 0 ? y1 - c : y0 + c, r = A.cover, X = [x0, w - c], Z = [-h + c, h - c]; function u(x) { return (x - x0) / (w - x0); } function q(z) { return (z + h) / (2 * h); }
      var face = [[X[0], f, Z[1], u(X[0]), q(Z[1])], [X[1], f, Z[1], u(X[1]), q(Z[1])], [X[1], f, Z[0], u(X[1]), q(Z[0])], [X[0], f, Z[0], u(X[0]), q(Z[0])]], rim = [[x0, m, h, 0, 1], [w, m, h, 1, 1], [w, m, -h, 1, 0], [x0, m, -h, 0, 0]], o = up > 0 ? y0 : y1;
      if (up < 0) { face.reverse(); rim.reverse(); } flat.apply(null, [r, [0, up, 0]].concat(face));
      for (i = 0; i < 4; i++) { var a1 = face[i], a2 = face[(i + 1) % 4], b1 = rim[i], b2 = rim[(i + 1) % 4], nx = (b1[0] + b2[0]) / 2, nz = (b1[2] + b2[2]) / 2, n = Math.abs(nz) > h * 0.9 ? [0, 0, nz > 0 ? 1 : -1] : [nx > 0 ? 1 : -1, 0, 0]; if (n[0] < 0) continue;
        flat(r, [n[0], up, n[2]], a1, b1, b2, a2); var L1 = [b1[0], o, b1[2], b1[3], b1[4]], L2 = [b2[0], o, b2[2], b2[3], b2[4]]; flat(r, n, b1, L1, L2, b2); }
    });
    // the pages, hollowed a little along the open side
    var px = w - e, pz = h - e, n2 = lite ? 2 : 6, top = t - b; function hx(q) { return px - 0.0042 * (1 - Math.pow(2 * q - 1, 2)); }
    for (i = 0; i < n2; i++) { var q0 = i / n2, q1 = (i + 1) / n2, y0 = b + (top - b) * q0, y1 = b + (top - b) * q1; flat(A.pages, [1, (q0 + q1 - 1) * 0.3, 0], [hx(q0), y0, pz, 0, q0], [hx(q0), y0, -pz, 1, q0], [hx(q1), y1, -pz, 1, q1], [hx(q1), y1, pz, 0, q1]); }
    [1, -1].forEach(function (g) { for (i = 0; i < n2; i++) { var q0 = i / n2, q1 = (i + 1) / n2, y0 = b + (top - b) * q0, y1 = b + (top - b) * q1, l0 = [x0, y0, g * pz, 0, q0], l1 = [x0, y1, g * pz, 0, q1], r0 = [hx(q0), y0, g * pz, 0.7, q0], r1 = [hx(q1), y1, g * pz, 0.7, q1]; if (g > 0) flat(A.pages, [0, 0, 1], l0, r0, r1, l1); else flat(A.pages, [0, 0, -1], r0, l0, l1, r1); } });
    // the spine: round, with five raised bands
    var rows = [-h], m = lite ? 5 : 9, bands = [0.11, 0.3, 0.5, 0.7, 0.89], R2 = 0.0125, base = P.length / 3; if (!lite) bands.forEach(function (q) { var z = -h + q * 2 * h; rows.push(z - 0.0052, z - 0.0032, z, z + 0.0032, z + 0.0052); }); rows.push(h);
    rows.forEach(function (z) { var q = (z + h) / (2 * h), lift = 0; bands.forEach(function (g) { lift = Math.max(lift, 1 - Math.pow((z + h - g * 2 * h) / 0.0052, 2)); }); lift = lite ? 0 : Math.max(0, lift) * 0.0026;
      for (j = 0; j <= m; j++) { k = (j / m - 0.5) * Math.PI; s = lift * Math.min(1, Math.cos(k) * 3); v(x0 - Math.cos(k) * (R2 + s), t / 2 + Math.sin(k) * (t / 2 + s * 0.6), z, -Math.cos(k) / R2, Math.sin(k) / (t / 2), 0, A.spine, j / m, q); } });
    for (i = 0; i < rows.length - 1; i++) for (j = 0; j < m; j++) { var o = base + i * (m + 1) + j, p = o + m + 1; I.push(o, p, p + 1, o, p + 1, o + 1); }
    [-1, 1].forEach(function (g) { var o = v(x0, t / 2, g * (h - 0.002), 0, 0, g, A.plain, 0.5, 0.5); for (j = 0; j < m; j++) { var a = base + (g > 0 ? (rows.length - 1) * (m + 1) : 0) + j, f = [a, a + 1].map(function (q) { return v(P[q * 3], P[q * 3 + 1], g * (h - 0.002), 0, 0, g, A.plain, 0.5, 0.5); }); if (g > 0) I.push(o, f[1], f[0]); else I.push(o, f[0], f[1]); } });
    // the ribbon, out of the pages and down on to the table (both its sides)
    var rib = [[0.52, pz - 0.004], [0.34, h + 0.012], [0.05, h + 0.03], [0.02, h + 0.055]]; for (i = 0; i < 3; i++) [1, -1].forEach(function (g) { var a = rib[i], c2 = rib[i + 1], dx = 0.004, q = [[0.012 + dx * i, a[0] * t, a[1]], [0.021 + dx * i, a[0] * t, a[1]], [0.021 + dx * (i + 1), c2[0] * t, c2[1]], [0.012 + dx * (i + 1), c2[0] * t, c2[1]]].map(function (r) { return r.concat([0.985, 0.5]); }); if (g > 0) q.reverse(); flat(A.plain, [0, g * 0.8, g * 0.6], q[0], q[1], q[2], q[3]); });
    var G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I);
    var map = paint(d, A, 0), feel = paint(d, A, 1); return { g: G, m: new T.MeshStandardMaterial({ map: map, roughnessMap: feel, metalnessMap: feel, bumpMap: feel, bumpScale: 1.4, roughness: 1, metalness: 1 }) };
  }
  // its pictures: 0 the colours, 1 how high (red), how rough (green) and how much metal (blue)
  function paint(d, A, pass) {
    var S = RP.B.lite ? 512 : 1024, cv = document.createElement('canvas'), x = cv.getContext('2d'), i, j, q; cv.width = cv.height = S; x.scale(S / 1024, S / 1024);
    var INK = { cloth: [d.cloth, 'rgb(128,205,0)'], skin: [d.skin, 'rgb(150,128,0)'], gold: ['#e0bd6a', 'rgb(104,78,255)'], page: ['#e6dbc0', 'rgb(128,235,0)'], line: ['rgba(92,70,44,.34)', 'rgba(70,235,0,.6)'], silk: ['#8f1f26', 'rgb(128,120,0)'], shut: ['rgba(20,8,5,.55)', 'rgb(70,170,0)'] }, C = A.cover, L = A.spine, G = A.pages;
    function ink(k) { x.fillStyle = x.strokeStyle = INK[k][pass]; }
    function box(k, a, b, c, e) { ink(k); x.fillRect(a, b, c, e); }
    box('skin', 0, 0, 1024, 1024); box('cloth', C[0] - 4, C[1] - 4, C[2] + 8, C[3] + 8);
    // leather over the corners and along the hinge, a gilt line at its edge
    var X0 = C[0], X1 = C[0] + C[2], Y0 = C[1], Y1 = C[1] + C[3], hinge = X0 + 104;
    box('skin', X0 - 4, Y0 - 4, 108, C[3] + 8); [[X1, Y0, -1, 1], [X1, Y1, -1, -1]].forEach(function (c) { ink('skin'); x.beginPath(); x.moveTo(c[0] + 6, c[1] - 6 * c[3]); x.lineTo(c[0] - 168, c[1] - 6 * c[3]); x.lineTo(c[0] + 6, c[1] + 168 * c[3]); x.fill(); ink('gold'); x.lineWidth = 4; x.beginPath(); x.moveTo(c[0] - 176, c[1]); x.lineTo(c[0], c[1] + 176 * c[3]); x.stroke(); });
    box('gold', hinge + 3, Y0, 4, C[3]); box('shut', X0 + 26, Y0 - 4, 9, C[3] + 8);
    // the front: a double frame, the name, the title
    ink('gold'); x.lineWidth = 3; x.strokeRect(hinge + 50, Y0 + 214, X1 - hinge - 100, 400); x.lineWidth = 7; x.strokeRect(hinge + 62, Y0 + 226, X1 - hinge - 124, 376); var mx = (hinge + X1) / 2; x.textAlign = 'center'; x.textBaseline = 'middle';
    function word(s, y, size, font, gap) { x.font = font.replace('%', size); var w = 0, cs = s.split(''); cs.forEach(function (c) { w += x.measureText(c).width + gap; }); w -= gap; var k = Math.min(1, 336 / w), at = mx - w * k / 2; cs.forEach(function (c) { var n = x.measureText(c).width; x.save(); x.translate(at + n * k / 2, y); x.scale(k, 1); x.fillText(c, 0, 0); x.restore(); at += (n + gap) * k; }); }
    word(d.name, Y0 + 350, 66, '700 %px "Cormorant Garamond", Georgia, serif', 7); word(d.title, Y0 + 476, 58, 'italic 600 %px "Cormorant Garamond", Georgia, serif', 1); x.lineWidth = 3; x.beginPath(); x.moveTo(mx - 120, Y0 + 412); x.lineTo(mx - 18, Y0 + 412); x.moveTo(mx + 18, Y0 + 412); x.lineTo(mx + 120, Y0 + 412); x.stroke(); x.beginPath(); x.moveTo(mx, Y0 + 402); x.lineTo(mx + 10, Y0 + 412); x.lineTo(mx, Y0 + 422); x.lineTo(mx - 10, Y0 + 412); x.fill();
    // the spine: gilt lines beside the bands, a red field with the name
    box(pass ? 'skin' : 'cloth', L[0], L[1] + C[3] * 0.335, L[2], C[3] * 0.13); [0.11, 0.3, 0.5, 0.7, 0.89].forEach(function (q) { [-1, 1].forEach(function (s) { box('gold', L[0], L[1] + L[3] * q + s * 17 - 2, L[2], 4); }); });
    x.save(); ink('gold'); x.translate(L[0] + L[2] / 2, L[1] + C[3] * 0.4); x.font = '700 27px "Cormorant Garamond", Georgia, serif'; x.fillText(d.name, 0, 0, 122); x.restore();
    // the pages' edges, a few hundred of them, gathered in sections
    box('page', G[0], G[1], G[2] + 10, G[3]); ink('line'); var r = M.rng(5); for (i = 0; i < 230; i++) { x.globalAlpha = 0.25 + r() * 0.75; x.fillRect(G[0], G[1] + i * 3.78 + r() * 1.6, G[2] + 10, i % 24 ? 0.9 + r() : 3.2); } x.globalAlpha = 1; box('silk', A.plain[0] + A.plain[2] * 0.97, A.plain[1], 40, A.plain[3]);
    // grain: pebbled leather, woven cloth; worn paler at the edges
    var D = x.getImageData(0, 0, S, S), p = D.data, f = 1024 / S;
    for (j = 0; j < S; j++) for (i = 0; i < S; i++) {
      var u = i * f, v = j * f, cl = u > hinge + 8 && u < X1 && v < Y1 && Math.min(X1 - u + (v - Y0), X1 - u + (Y1 - v)) > 176, pg = u > G[0] && v < G[1] + G[3]; if (pg) continue; q = (j * S + i) * 4;
      var a = M.noise2(u * 0.16, v * 0.16), b = M.noise2(u * 0.31 + 9, v * 0.31), big = M.noise2(u * 0.012 + 3, v * 0.012), n = cl ? ((Math.sin(u * 1.35) + Math.sin(v * 1.35)) * 0.25 + (b - 0.5) * 0.5) : (Math.abs(a - 0.5) * 2.4 + b * 0.5 - 0.75), wear = u < X1 && v < Y1 ? Math.max(0, 1 - Math.min(u - X0, X1 - u, v - Y0, Y1 - v) / 16) : 0;
      if (!pass) { var g = 1 + n * 0.24 + (big - 0.5) * 0.3 + wear * 0.55 * b; p[q] *= g; p[q + 1] *= g; p[q + 2] *= g; } else { p[q] += n * 34; p[q + 1] += (big - 0.5) * 40 - n * 18 - wear * 20; }
    }
    x.putImageData(D, 0, 0); var tx = new T.CanvasTexture(cv); if (!pass) tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = RP.R.aniso || 4; return tx;
  }

  function add(it) { RP.R.scene.add(it.g); IT.list.push(it); return it; }

  // a weapon on the ground: id, position, launch velocity, rounds {mag, reserve}
  IT.dropWeapon = function (id, pos, vel, ammo, rotY) {
    var d = WP.DEFS[id]; if (!d || d.unarmed) return null;
    var g = new T.Group(), model = WP.model(id);
    if (!model) return null;
    model.position.set(0, 0, 0); g.add(model);
    var hl = ring(d.cat === 'throw' ? '#e8c46a' : '#f2efe6'); hl.visible = false; RP.R.scene.add(hl);
    g.position.copy(pos);
    g.rotation.set(0, rotY || 0, 0);
    var it = { kind: 'weapon', id: id, g: g, model: model, hl: hl, vel: (vel || new T.Vector3()).clone(), spin: new T.Vector3((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 8),
      rest: false, t: 0, ammo: ammo || { mag: d.mag || 0, reserve: 0 }, len: model.userData.len || 0.4 };
    return add(it);
  };
  // health, armour and ammo: a small model, taken on touch
  IT.pickup = function (kind, x, z, y) {
    y = y == null ? W.ground(x, z, 200).y : y;
    var g = new T.Group();
    var std = function (hex, r, m) { return new T.MeshStandardMaterial({ color: RP.col(hex), roughness: r, metalness: m || 0 }); };
    if (/^mod:/.test(kind)) {
      // a weapon mod in a small hard case with a coloured band
      var mk = kind.slice(4), band = { suppressor: '#9aa0a6', extmag: '#c9a34a', scope: '#6aa7e8', grip: '#7fcf8a' }[mk] || '#ffffff';
      var cs = new T.Mesh(new T.BoxGeometry(0.3, 0.09, 0.2), std('#1b1c1e', 0.6, 0.2)); cs.position.y = 0.045; g.add(cs);
      var bd = new T.Mesh(new T.BoxGeometry(0.305, 0.03, 0.06), std(band, 0.5)); bd.position.y = 0.07; g.add(bd);
      oneMesh(g, 'mod', kind); g.add(ring(band)); g.position.set(x, y, z); g.rotation.y = Math.random() * 6.28;
      return add({ kind: 'mod', mod: mk, g: g, rest: true, t: 0 });
    }
    if (kind === 'health') {
      var c = new T.Mesh(new T.BoxGeometry(0.34, 0.2, 0.12), std('#e9e5dc', 0.5)); c.position.y = 0.1; g.add(c);
      var x1 = new T.Mesh(new T.BoxGeometry(0.12, 0.035, 0.125), std('#c8352a', 0.5)); x1.position.y = 0.11; g.add(x1);
      var x2 = new T.Mesh(new T.BoxGeometry(0.035, 0.12, 0.125), std('#c8352a', 0.5)); x2.position.y = 0.11; g.add(x2);
      var h = new T.Mesh(new T.BoxGeometry(0.12, 0.03, 0.03), std('#2a2a2a', 0.6)); h.position.y = 0.215; g.add(h);
    } else if (kind === 'armour') {
      var v = new T.Mesh(new T.BoxGeometry(0.4, 0.06, 0.46), std('#2b2c28', 0.85)); v.position.y = 0.03; g.add(v);
      for (var i = 0; i < 3; i++) { var p = new T.Mesh(new T.BoxGeometry(0.08, 0.03, 0.12), std('#3a3b35', 0.8)); p.position.set(-0.12 + i * 0.12, 0.075, 0.1); g.add(p); }
    } else {
      var a = new T.Mesh(new T.BoxGeometry(0.3, 0.18, 0.14), std('#4b5340', 0.55, 0.3)); a.position.y = 0.09; g.add(a);
      var l = new T.Mesh(new T.BoxGeometry(0.31, 0.03, 0.15), std('#3c4334', 0.5, 0.4)); l.position.y = 0.19; g.add(l);
      var hd = new T.Mesh(new T.BoxGeometry(0.1, 0.025, 0.03), std('#202020', 0.5, 0.3)); hd.position.y = 0.215; g.add(hd);
    }
    oneMesh(g, /health|armour/.test(kind) ? kind : 'ammo');
    g.add(ring({ health: '#d64b3c', armour: '#3c7bd6', ammo: '#c9a34a' }[kind]));
    g.position.set(x, y, z); g.rotation.y = Math.random() * 6.28;
    return add({ kind: kind, g: g, rest: true, t: 0 });
  };

  // every other man in body armour leaves a plate of it beside him (a quarter of a full set): a reason to go forward
  var plates = 0;
  RP.on('guardDown', function (g) {
    if (!g.ty || !(g.ty.armour > 0) || plates++ % 2) return;
    var L = IT.list.filter(function (it) { return it.amount && !it.gone; }), x = g.pos.x, z = g.pos.z, y = g.pos.y; if (L.length > 5) remove(L[0]);
    for (var k = 0; k < 8; k++) { var a = g.yaw + 1.57 + k * 0.785, st = W.navOk(g.pos.x + Math.sin(a) * 0.9, g.pos.z + Math.cos(a) * 0.9) && W.ground(g.pos.x + Math.sin(a) * 0.9, g.pos.z + Math.cos(a) * 0.9, g.pos.y + 0.6); if (st && Math.abs(st.y - g.pos.y) < 0.5) { x = g.pos.x + Math.sin(a) * 0.9; z = g.pos.z + Math.cos(a) * 0.9; y = st.y; break; } }
    var it = IT.pickup('armour', x, z, y); it.amount = 25; it.g.scale.setScalar(0.72);
  });

  // ---- inventory rules
  IT.slotOf = function (p, cat) {
    for (var id in p.inv) { var d = WP.DEFS[id]; if (d && d.cat === cat && !d.unarmed) return id; }
    return null;
  };
  // what touching / using this weapon would do: 'ammo', 'take', 'swap' (with the weapon it replaces) or null
  IT.action = function (p, it) {
    var d = WP.DEFS[it.id];
    if (p.inv[it.id]) return { what: (d.cat === 'throw' || it.ammo.mag + it.ammo.reserve > 0) ? 'ammo' : null };
    if (d.cat === 'throw') return { what: 'take' };
    var have = IT.slotOf(p, d.cat);
    return have ? { what: 'swap', old: have } : { what: 'take' };
  };
  function rounds(it) { return (it.ammo.mag || 0) + (it.ammo.reserve || 0); }
  function takeAmmo(p, it) {
    var d = WP.DEFS[it.id], e = p.inv[it.id];
    if (d.cat === 'throw') { e.reserve = Math.min(d.reserve * 2, e.reserve + Math.max(1, rounds(it))); }
    else e.reserve = Math.min((d.reserve || 0) * 2, e.reserve + rounds(it));
    RP.emit('toast', RP.t(d.cat === 'throw' ? '+ {w}' : '+ {w} ammo', { w: RP.t(d.name) })); RP.Audio.mech('magIn', p.pos);
    remove(it);
  }
  function takeWeapon(p, it) {
    var d = WP.DEFS[it.id];
    var e = p.inv[it.id] = { mag: d.cat === 'throw' ? 0 : Math.min(d.mag || 0, it.ammo.mag || 0), reserve: d.cat === 'throw' ? Math.max(1, rounds(it)) : (it.ammo.reserve || 0) };
    if (d.cat !== 'throw' && e.mag === 0 && e.reserve > 0) { var k = Math.min(d.mag, e.reserve); e.mag = k; e.reserve -= k; }
    if (it.mods) e.mods = it.mods;
    RP.emit('toast', RP.t('Picked up {w}', { w: RP.t(d.name) })); RP.Audio.mech('holster', p.pos);
    remove(it);
    // grab it from the ground; in the middle of a fist fight it only goes into the kit (a gun lying where a man fell used to
    // jump into your hands and end the fight)
    // (nor between two blows of yours, whether they have noticed you or not)
    var fight = RP.AI.squad && RP.AI.squad.brawl || p.melee || p.comboT > 0;
    if (p.actor && p.state === 'move' && !fight) { p.actor.move('pickup'); p.pickT = 0.55; }
    if (p.cur === 'fists' && d.cat !== 'throw' && !fight) RP.Player.equip(p, it.id);
    if (d.cat === 'throw') p.throwId = it.id;
    RP.emit('inventory', p);
  }
  // drop a weapon you carry (current one by default): it falls in front of you with its rounds
  IT.playerDrop = function (p, id) {
    id = id || p.cur;
    var d = WP.DEFS[id]; if (!d || d.unarmed || !p.inv[id]) return false;
    var e = p.inv[id], fwd = new T.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw));
    var hand = p.actor.bones.hand_r ? p.actor.bones.hand_r.getWorldPosition(new T.Vector3()) : p.pos.clone().setY(p.pos.y + 1);
    var dr = IT.dropWeapon(id, hand, fwd.multiplyScalar(1.6).setY(1.2).add(p.vel || new T.Vector3()), { mag: e.mag, reserve: e.reserve }, p.yaw);
    if (dr) { dr.noAuto = true; dr.mods = e.mods || null; WP.dress(dr.model, dr.mods); }   // something you dropped on purpose is only picked up again with E
    delete p.inv[id];
    if (p.cur === id) { RP.Player.equip(p, 'fists', true); }
    if (p.throwId === id) p.throwId = Object.keys(p.inv).filter(function (k) { return WP.DEFS[k].cat === 'throw'; })[0] || null;
    p.actor.move('dropW');
    RP.emit('toast', RP.t('Dropped {w}', { w: RP.t(d.name) })); RP.emit('inventory', p);
    return true;
  };
  function remove(it) { it.gone = true; if (it.g.parent) it.g.parent.remove(it.g); if (it.hl && it.hl.parent) it.hl.parent.remove(it.hl); }

  // Small things that fall, come to rest on their flattest side and vanish later (an empty magazine): a copy of the object, from
  // where it is, about its own middle, let go at a speed (world, m/s).
  var _db = new T.Box3(), _dc = new T.Vector3(), _ds = new T.Vector3(), _dq = new T.Quaternion(), _dq2 = new T.Quaternion();
  IT.debrisList = [];
  IT.debris = function (obj, vel) {
    if (IT.debrisList.length > 12) { var o = IT.debrisList.shift(); o.g.parent && o.g.parent.remove(o.g); }
    var c = obj.clone(true), g = new T.Group(); _db.makeEmpty(); c.position.set(0, 0, 0); c.quaternion.identity(); c.visible = true;
    c.traverse(function (m) { if (m.isMesh) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); _db.union(m.geometry.boundingBox); } });
    _db.getCenter(_dc).multiply(c.scale); _db.getSize(_ds).multiply(c.scale); c.position.copy(_dc).negate(); g.add(c);
    obj.updateWorldMatrix(true, false); obj.getWorldQuaternion(g.quaternion); g.position.copy(_db.getCenter(_dc)).applyMatrix4(obj.matrixWorld); RP.R.scene.add(g);
    var ax = _ds.x <= _ds.y && _ds.x <= _ds.z ? 'x' : _ds.y <= _ds.z ? 'y' : 'z', w = new T.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    IT.debrisList.push({ g: g, v: vel.clone(), w: w, sp: 2 + Math.random() * 3, t: 0, ax: new T.Vector3(ax === 'x' ? 1 : 0, ax === 'y' ? 1 : 0, ax === 'z' ? 1 : 0), h: _ds[ax] / 2, hits: 0 });
  };
  function stepDebris(dt) {
    for (var i = 0; i < IT.debrisList.length; i++) {
      var d = IT.debrisList[i], g = d.g, a; d.t += dt;
      if (!d.rest) {
        d.v.y -= GRAV * dt; g.position.addScaledVector(d.v, dt); g.quaternion.premultiply(_dq.setFromAxisAngle(d.w, d.sp * dt));
        // the flat side turns to the ground over the first bounce
        if (d.hits) { a = _dc.copy(d.ax).applyQuaternion(g.quaternion); _ds.set(0, a.y < 0 ? -1 : 1, 0); _dq.setFromUnitVectors(a, _ds); g.quaternion.premultiply(_dq2.identity().slerp(_dq, Math.min(1, dt * 14))); }
        var gy = W.ground(g.position.x, g.position.z, g.position.y + 0.4).y + d.h;
        if (g.position.y <= gy) {
          g.position.y = gy; if (!d.hits++) RP.Audio.mech('clink', g.position);
          if (d.v.y > -1 || d.hits > 2) { d.rest = true; a = _dc.copy(d.ax).applyQuaternion(g.quaternion); _ds.set(0, a.y < 0 ? -1 : 1, 0); g.quaternion.premultiply(_dq.setFromUnitVectors(a, _ds)); }
          else { d.v.y *= -0.28; d.v.x *= 0.5; d.v.z *= 0.5; d.sp *= 0.4; }
        }
      }
      if (d.t > 20) { g.parent && g.parent.remove(g); d.gone = true; }
    }
    IT.debrisList = IT.debrisList.filter(function (d) { return !d.gone; });
  }
  // ---- per frame
  var _q = new T.Quaternion(), _q2 = new T.Quaternion(), _e = new T.Euler();
  IT.near = null;
  IT.update = function (dt) {
    var p = RP.G.player, best = null, bd = 1e9, cam = RP.R.camera, qn = RP.R.qname;
    var showD = qn === 'low' ? 40 : qn === 'high' ? 110 : 70, show2 = showD * showD;
    stepDebris(dt);
    for (var i = 0; i < IT.list.length; i++) {
      var it = IT.list[i]; if (it.gone) continue;
      it.t += dt;
      // small things are not drawn from far off; a weapon on the ground uses the gun's cheaper versions with distance
      var c2 = cam.position.distanceToSquared(it.g.position);
      it.g.visible = c2 < show2;
      if (it.model && it.model.userData.far && RP.GunModels) RP.GunModels.setFar(it.model, c2 < 196 ? 0 : c2 < 900 ? 1 : 2);
      if (it.kind === 'weapon' && !it.rest) stepFall(it, dt);
      if (it.kind !== 'weapon') { it.g.rotation.y += dt * 0.8; }
      if (it.hl) { it.hl.position.set(it.g.position.x, it.gy != null ? it.gy + 0.015 : it.g.position.y, it.g.position.z); }
      if (!p || !p.alive) continue;
      var dx = p.pos.x - it.g.position.x, dz = p.pos.z - it.g.position.z, dy = Math.abs(p.pos.y + 0.3 - it.g.position.y), dist = Math.hypot(dx, dz);
      if (dy > 1.6) continue;
      if (it.kind !== 'weapon') {
        if (dist < TOUCH_R) touchPickup(p, it);
        continue;
      }
      var act = IT.action(p, it);
      if (it.hl) { it.hl.visible = dist < 7 && it.rest; it.hl.material.opacity = 0.42 * M.clamp((7 - dist) / 3.5, 0, 1); }   // (the ring comes up as you come near: the gun is what should be seen)
      if (dist < TOUCH_R && act.what === 'ammo') { takeAmmo(p, it); continue; }
      if (dist < TOUCH_R && act.what === 'take' && it.rest && !it.noAuto) { takeWeapon(p, it); continue; }
      if ((act.what === 'swap' || act.what === 'take' && it.noAuto) && it.rest && dist < PROMPT_R && dist < bd) { best = it; bd = dist; }
    }
    IT.list = IT.list.filter(function (it) { return !it.gone; });
    IT.near = best;
    if (best) { var a = IT.action(p, best); RP.HUD.interact = a.what === 'swap' ? RP.t('Swap {a} for {b}', { a: RP.t(WP.DEFS[a.old].name), b: RP.t(WP.DEFS[best.id].name) }) : RP.t('Pick up {w}', { w: RP.t(WP.DEFS[best.id].name) }); }
    // keep the scene light: at most 24 weapons lying around (oldest go first)
    var ws = IT.list.filter(function (it) { return it.kind === 'weapon'; });
    if (ws.length > 24) remove(ws[0]);
  };
  // the swap, on E
  IT.interact = function (p) {
    var it = IT.near; if (!it || it.gone) return false;
    var a = IT.action(p, it);
    if (a.what === 'take') { takeWeapon(p, it); return true; }
    if (a.what !== 'swap') return false;
    var wasCur = p.cur === a.old;
    IT.playerDrop(p, a.old);
    takeWeapon(p, it);
    if (wasCur) RP.Player.equip(p, it.id);
    return true;
  };
  function touchPickup(p, it) {
    var TU = RP.TUNING;
    if (it.kind === 'mod') {
      var md = WP.MODS[it.mod], e = p.inv[p.cur];
      if (!WP.canFit(p.cur, it.mod) || (e.mods && e.mods[it.mod])) {
        if ((it.sayT || 0) < RP.G.time) { it.sayT = RP.G.time + 4; RP.emit('callout', 'Hold a gun it fits first'); }
        return;
      }
      e.mods = Object.assign({}, e.mods); e.mods[it.mod] = true;
      RP.Player.refit(p); RP.emit('toast', RP.t('{m} fitted to {w}', { m: RP.t(md.name), w: RP.t(WP.DEFS[p.cur].name) })); RP.Audio.mech('slide', p.pos); RP.emit('inventory', p);
      remove(it); return;
    }
    if (it.kind === 'health') { if (p.hp >= TU.maxHealth) return; p.hp = Math.min(TU.maxHealth, p.hp + 50); RP.emit('toast', '+ Health'); }
    if (it.kind === 'armour') { if (p.armour >= TU.maxArmour) return; p.armour = Math.min(TU.maxArmour, p.armour + (it.amount || TU.maxArmour)); RP.emit('toast', '+ Armour'); }
    if (it.kind === 'ammo') { Object.keys(p.inv).forEach(function (id) { var d = WP.DEFS[id]; if (d.reserve && d.cat !== 'throw') p.inv[id].reserve = Math.min(d.reserve * 2, p.inv[id].reserve + Math.ceil(d.mag * 2)); }); RP.emit('toast', '+ Ammo'); }
    RP.Audio.ui('ok'); remove(it);
  }
  // tumble, land, settle lying on its side
  function stepFall(it, dt) {
    var g = it.g, v = it.vel;
    v.y -= GRAV * dt;
    g.position.addScaledVector(v, dt);
    g.rotation.x += it.spin.x * dt; g.rotation.y += it.spin.y * dt; g.rotation.z += it.spin.z * dt;
    var gr = W.ground(g.position.x, g.position.z, g.position.y + 0.5);
    var gy = gr ? gr.y : g.position.y - 10;
    var lie = gy + 0.03;
    if (g.position.y <= lie) {
      g.position.y = lie;
      if (Math.abs(v.y) > 1.2) { v.y = -v.y * 0.25; v.x *= 0.5; v.z *= 0.5; it.spin.multiplyScalar(0.4); RP.Audio.mech('clink', g.position, 0.6); }
      else {
        v.set(0, 0, 0); it.spin.set(0, 0, 0);
        // lie on the side the gun is turned towards
        _e.set(0, g.rotation.y, Math.PI / 2 * (Math.sin(g.rotation.z) >= 0 ? 1 : -1)); _q.setFromEuler(_e);
        g.quaternion.slerp(_q, Math.min(1, dt * 14));
        if (g.quaternion.angleTo(_q) < 0.02) { g.quaternion.copy(_q); it.rest = true; it.gy = gy; }
      }
    }
    if (it.t > 6 && !it.rest) { it.rest = true; it.gy = gy; }
  }
})();
