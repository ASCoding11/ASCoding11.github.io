// The community gardens of the East Village: forty-two lots between the houses, most of them empty after the fires of the 1970s and planted by the neighbours. Outlines and names are the
// City's (GreenThumb, NYC Parks); how each is laid out is ours (tools/landmarks/villages/gardens.py). An iron fence with a gate that stands open, the name on it, beds in timber boxes, a path of
// wood chips, a bench, a shed or a little painted house. All of it is drawn by the shared kit of the yards (js/sets/kit.js), so forty gardens cost no draw call of their own.
// The trees are the city's own: beds and houses keep clear of them.
(function () {
  'use strict';
  var Y = RP.Yard, C = RP.City, V = RP.Villages, G = V.GREENS, mk = Y.make, S = RP.Shape, col = Y.rgb, box = mk.box, bar = mk.bar, sc = mk.sc, PI = Math.PI, HP = PI / 2;
  var BOARDS = ['#2f5d43', '#efe6cf', '#7a3b2e', '#27405c', '#e7b84a'], INKS = ['#f3e9c8', '#2f5d43', '#f6dfb0', '#efe9dc', '#5b2a22'], PAINT = ['#3f8f8a', '#c8553d', '#d9a53a', '#5b7fb5', '#7fa35a', '#b5638a'];
  function hash(a, b) { var s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); }
  // ------------------------------------------------------------------ what stands in them
  // the little house of the Puerto Rican gardens: boards in one bright colour (the tint), white trim, a porch with a rail, a roof of tin
  mk.def('gdcasita', [0, 1].map(function (d) { return function (g) {
    var W = [0.85, 0.85, 0.85], T = col('#e8e2d2'), i; box(g, 0, 0.16, 0, 3.2, 0.32, 3.4, sc(mk.WOOD, 0.6), 'wood'); box(g, 0, 1.42, -0.55, 3.0, 2.2, 2.2, W, 'paint', { skip: 'b' });
    [-1.42, 1.42].forEach(function (x) { bar(g, [x, 0.3, 1.55], [x, 2.35, 1.55], 0.05, 4, T, 'paint'); }); S.panel(g, [-1.75, 2.28, 1.85], [1.75, 2.28, 1.85], [1.75, 3.15, -0.45], [-1.75, 3.15, -0.45], sc(mk.GALV, 0.8), 'galv'); S.panel(g, [1.75, 2.3, -1.9], [-1.75, 2.3, -1.9], [-1.75, 3.15, -0.45], [1.75, 3.15, -0.45], sc(mk.GALV, 0.75), 'galv');
    S.panel(g, [-1.75, 2.26, 1.85], [-1.75, 3.13, -0.45], [1.75, 3.13, -0.45], [1.75, 2.26, 1.85], sc(mk.WOOD, 0.6), 'wood'); [-1, 1].forEach(function (s) { var a = [s * 1.5, 2.5, -1.62], b = [s * 1.5, 2.5, 0.5], c = [s * 1.5, 3.1, -0.45]; if (s > 0) S.panel(g, b, a, c, c, W, 'paint'); else S.panel(g, a, b, c, c, W, 'paint'); });
    box(g, -0.6, 1.33, 0.56, 0.95, 2.02, 0.03, T); box(g, -0.6, 1.3, 0.58, 0.78, 1.9, 0.03, sc(mk.WOOD, 0.55), 'wood'); box(g, 0.75, 1.6, 0.56, 0.95, 0.95, 0.03, T); box(g, 0.75, 1.6, 0.58, 0.8, 0.8, 0.02, mk.GLASS, 'glass'); if (d) return;
    for (i = 0; i < 9; i++) box(g, 0, 0.44 + i * 0.22, 0.555, 3.0, 0.012, 0.012, sc(W, 0.6)); bar(g, [0.1, 1.15, 1.6], [1.42, 1.15, 1.6], 0.03, 4, T, 'paint'); bar(g, [0.1, 0.42, 1.6], [1.42, 0.42, 1.6], 0.025, 4, T, 'paint'); for (i = 0; i < 9; i++) bar(g, [0.14 + i * 0.16, 0.42, 1.6], [0.14 + i * 0.16, 1.15, 1.6], 0.014, 4, T, 'paint'); box(g, 0.75, 1.6, 0.6, 0.03, 0.8, 0.02, T); box(g, 0.75, 1.6, 0.6, 0.8, 0.03, 0.02, T); box(g, -0.6, 0.1, 1.95, 1.1, 0.18, 0.4, sc(mk.WOOD, 0.6), 'wood');
  }; }), [34, 260], { rad: 2.9, cy: 1.5, cast: 1 }, { hx: 1.5, hz: 1.1, cz: -0.55, h: 2.6, mat: 'wood', cover: true });
  // a summer house: eight posts, a roof with a point, a floor
  mk.def('gdgazebo', [0, 1].map(function (d) { return function (g) {
    var n = 8, r = 1.6, i, T = col('#d8d2c0'), at = function (i, k, y) { return [Math.cos((i + 0.5) * PI / 4) * k, y, Math.sin((i + 0.5) * PI / 4) * k]; }; S.lathe(g, 0, 0, [[1.8, 0], [1.8, 0.16], [0, 0.17]], 8, sc(mk.WOOD, 0.75), 'wood');
    for (i = 0; i < n; i++) { bar(g, at(i, r, 0.16), at(i, r, 2.3), 0.05, 4, T, 'paint'); bar(g, at(i, r, 2.25), at(i + 1, r, 2.25), 0.05, 4, T, 'paint'); if (i === 1 || d) continue; bar(g, at(i, r, 0.95), at(i + 1, r, 0.95), 0.03, 4, T, 'paint'); var a = at(i, r, 0.95), b = at(i + 1, r, 0.95); for (var j = 1; j < 6; j++) { var x = a[0] + (b[0] - a[0]) * j / 6, z = a[2] + (b[2] - a[2]) * j / 6; bar(g, [x, 0.2, z], [x, 0.95, z], 0.014, 3, T, 'paint'); } }
    S.lathe(g, 0, 0, [[2.0, 2.24], [1.95, 2.3], [0.12, 3.25], [0.05, 3.6], [0, 3.62]], 8, sc(col('#5a4a3c'), 0.9), 'wood'); S.lathe(g, 0, 0, [[0, 2.9], [1.95, 2.24]], 8, sc(mk.WOOD, 0.5), 'wood');
  }; }), [32, 220], { rad: 2.6, cy: 1.7, cast: 1 }, { hx: 1.25, hz: 1.25, h: 0.16, mat: 'wood' });
  // two rows of posts with beams across, for the vine that is put on it
  mk.def('gdpergola', [0, 1].map(function (d) { return function (g) {
    var c = sc(mk.WOOD, 0.62), i; [-1.7, 0, 1.7].forEach(function (x) { [-1.1, 1.1].forEach(function (z) { box(g, x, 1.2, z, 0.11, 2.4, 0.11, c, 'wood'); }); }); [-1.1, 1.1].forEach(function (z) { box(g, 0, 2.42, z, 4.2, 0.15, 0.08, c, 'wood'); }); for (i = 0; i < (d ? 5 : 9); i++) box(g, -1.9 + i * (d ? 0.95 : 0.475), 2.54, 0, 0.05, 0.11, 2.9, sc(c, 1.15), 'wood');
  }; }), [28, 220], { rad: 2.8, cy: 1.4, cast: 1 });
  // a low stage of boards, two steps
  mk.def('gdstage', [function (g) { var c = sc(mk.WOOD, 0.72), i; for (i = 0; i < 12; i++) box(g, -2.2 + i * 0.4, 0.42, -0.2, 0.38, 0.05, 2.6, sc(c, 0.85 + (i * 7 % 5) * 0.07), 'wood'); box(g, 0, 0.2, -0.2, 4.7, 0.4, 2.5, sc(c, 0.5), 'wood', { skip: 'b' }); box(g, 0, 0.1, 1.3, 1.8, 0.2, 0.4, sc(c, 0.8), 'wood', { skip: 'b' }); }], [120], { rad: 2.9, cy: 0.3, cast: 0 }, { hx: 2.35, hz: 1.3, cz: -0.2, h: 0.44, mat: 'wood', under: true });
  // a pond in a rim of field stones
  mk.def('gdpond', [0, 1].map(function (d) { return function (g) {
    var n = d ? 10 : 22, i, a, h; g.v && S.lathe(g, 0, 0, [[1.45, 0.05], [0, 0.055]], d ? 10 : 20, [0.018, 0.03, 0.028], 'glass', null, 1); for (i = 0; i < n; i++) { a = i / n * PI * 2; h = hash(i, 3.3); var x = Math.cos(a) * 1.62, z = Math.sin(a) * 1.42, r = (d ? 0.42 : 0.23) + h * 0.07; S.lathe(g, x, z, [[r, 0], [r * 0.95, 0.12 + h * 0.08], [r * 0.5, 0.2 + h * 0.12], [0, 0.21 + h * 0.12]], d ? 4 : 6, sc(col('#8a857b'), 0.7 + h * 0.5), 'stone'); }
  }; }), [26, 160], { rad: 2, cy: 0.15, cast: 0 }, { hx: 1.5, hz: 1.35, h: 0.3, mat: 'stone', under: true });
  // a bed with something climbing in it: canes, tomatoes
  mk.def('gdcanes', [function (g) { var i, j, c = sc(mk.WOOD, 0.8), R = col('#c23a22'); for (i = 0; i < 4; i++) { var x = -0.85 + i * 0.57; bar(g, [x - 0.12, 0.3, -0.25], [x, 1.75, 0], 0.011, 3, c, 'wood'); bar(g, [x + 0.12, 0.3, 0.25], [x, 1.75, 0], 0.011, 3, c, 'wood'); bar(g, [x + 0.15, 0.3, -0.2], [x, 1.75, 0], 0.011, 3, c, 'wood'); for (j = 0; j < 4; j++) { var h = hash(i * 7 + j, 1.7), y = 0.5 + j * 0.2, a = h * 6; S.lathe(g, x + Math.cos(a) * 0.24, Math.sin(a) * 0.24, [[0, y], [0.035, y + 0.03], [0, y + 0.065]], 5, R, 'gloss'); } } }], [55], { rad: 1.2, cy: 1, cast: 0 });
  // flowers on a pole, cut from old tin: ours, for the fence of the garden on Ninth Street and C that has worn such things for years
  mk.def('gdtin', [0, 1].map(function (d) { return function (g) {
    var CC = [col('#d13c2c'), col('#e6b32e'), col('#2f7fb5'), col('#e07a2a'), col('#c9ccd0')], i, j, k = 0; bar(g, [0, 0, 0], [0, 1.1, 0], 0.018, 4, mk.GALV, 'galv'); [[0, 1.15, 0.42], [-0.34, 0.72, 0.26], [0.36, 0.8, 0.28]].forEach(function (f, q) { if (q) bar(g, [0, 0.45, 0], [f[0], f[1], 0], 0.01, 3, mk.GALV, 'galv'); for (i = 0; i < 8; i++) { var a = i * PI / 4, b = a + 0.62, c = CC[(q * 2 + (i & 1)) % 5], p = [f[0], f[1], 0.04], u = [f[0] + Math.cos(a) * f[2], f[1] + Math.sin(a) * f[2], 0], v = [f[0] + Math.cos(b) * f[2] * 0.85, f[1] + Math.sin(b) * f[2] * 0.85, 0.05]; S.panel(g, p, u, v, v, c, 'gloss'); S.panel(g, p, v, u, u, c, 'gloss'); } });
  }; }), [18, 110], { rad: 0.9, cy: 0.8, cast: 0 });
  // the names, painted on boards: a sheet of their own (the kit has room for 96 pictures in the whole city), one mesh for all of them, there only when a garden is near
  var SX = 1024, SW = 256, SH = 64, mesh = null;
  function paint(c, i) {
    var g = G[i][0], k = i % 5, t = g.toUpperCase().split(' '), a = '', b = '', n = 0, f = ' Georgia, serif'; if (g.length > 15) { while (a.length + (t[n] || '').length < g.length * 0.56) a += (a ? ' ' : '') + t[n++]; b = t.slice(n).join(' '); } else a = g.toUpperCase();
    c.fillStyle = BOARDS[k]; c.fillRect(0, 0, SW, SH); c.strokeStyle = c.fillStyle = INKS[k]; c.lineWidth = 2.5; c.strokeRect(5, 5, SW - 10, SH - 10); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + (b ? 23 : 30) + 'px' + f; c.fillText(a, SW / 2, b ? 21 : 33, SW - 26); if (b) c.fillText(b, SW / 2, 44, SW - 26);
  }
  function signs() {
    var T = THREE, cv = document.createElement('canvas'), c, i, P = [], U = [], N = [], I = [], H = 1024; cv.width = SX; cv.height = H; c = cv.getContext('2d');
    for (i = 0; i < G.length; i++) { c.save(); c.translate(i % 4 * SW, Math.floor(i / 4) * SH); c.beginPath(); c.rect(0, 0, SW, SH); c.clip(); paint(c, i); c.restore(); }
    var x = new T.CanvasTexture(cv); x.colorSpace = T.SRGBColorSpace; x.anisotropy = Math.min(8, RP.R.aniso || 1); if (RP.Squeeze) RP.Squeeze.settle(x, 'c'); var g = new T.BufferGeometry(), O = G[0];
    for (i = 0; i < G.length; i++) { var gr = G[i], q = gr[11]; if (!q) continue; var n = P.length / 3, cs = Math.cos(gr[5]), sn = Math.sin(gr[5]), w = q[3], h = w * SH / SW, u = i % 4 / 4, v = 1 - (Math.floor(i / 4) + 1) * SH / H; [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(function (e) { var lx = q[0] + e[0] * w / 2; P.push(gr[3] + lx * cs + q[2] * sn - O[3], 0.15 + q[1] + e[1] * h, gr[4] + q[2] * cs - lx * sn - O[4]); N.push(sn, 0, cs); U.push(u + (e[0] > 0 ? 0.249 : 0.001), v + e[1] * SH / H); }); I.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); mesh = new T.Mesh(g, new T.MeshLambertMaterial({ map: x })); mesh.name = 'garden signs'; mesh.position.set(O[3], 0, O[4]); mesh.receiveShadow = RP.R.q.shadow > 0; mesh.updateMatrixWorld(true); mesh.matrixAutoUpdate = false; mesh.visible = false; RP.R.scene.add(mesh);
  }
  // where each hangs: beside the gate, on the side with more room [x, y, z, width]
  G.forEach(function (g) { var e = g[9][g[7]], a = Math.min(e[1], e[3]), b = Math.max(e[1], e[3]), l = e[1] < e[3], za = l ? e[2] : e[4], zb = l ? e[4] : e[2], gx = g[8], q = gx - a > b - gx ? -1 : 1, w = Math.min(2.4, (q < 0 ? gx - 0.85 - a : b - gx - 0.85) - 0.1), x = gx + q * (0.85 + w / 2); if (w > 0.8) g[11] = [x, g[2] === 'white' ? 0.42 : 1.35, za + (zb - za) * (x - a) / (b - a) + 0.07, w]; });

  // ------------------------------------------------------------------ one garden
  function fence(L, kind, x0, z0, x1, z1, street) {
    var l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 2.4)), st = l / n, yaw = Math.atan2(-(z1 - z0), x1 - x0), i, h = kind === 'white' ? 1.15 : kind === 'wood' ? 1.85 : 2.15; if (l < 0.5) return;
    if (!street || kind === 'link') { L.fence([[x0, z0], [x1, z1]], { h: street ? 2.4 : 1.8, brk: false }); return; }
    for (i = 0; i < n; i++) { var x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; if (kind === 'wood') L.add('woodfence', x, z, yaw, { s: st / 2.4, sy: 1, solid: false }); else { L.net('iron', x, 0.03, z, yaw, st, h, { tint: kind === 'white' ? '#f0ede4' : '#1f2322' }); L.add('post', x, z, yaw, { s: 1.1, sy: (h + 0.06) / 2.54, tint: kind === 'white' ? '#ffffff' : '#3a3d3c', solid: false }); } }
    L.add('post', x1, z1, yaw, { s: 1.1, sy: (h + 0.06) / 2.54, tint: kind === 'white' ? '#ffffff' : '#3a3d3c', solid: false }); L.solid({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: l / 2, hz: 0.05, y0: -0.1, y1: h, yaw: yaw, mat: kind === 'wood' ? 'wood' : 'metal', see: kind !== 'wood', kind: 'fence' });
  }
  function build(L, t, g, no) {
    var kind = g[2], ed = g[9], I = g[10], n = 0, T = t.props[0] || [], tr = [], i, j; L.frame(g[3], g[4], g[5]); var c = L.c, s = L.s; for (i = 0; i < T.length; i += 6) { var dx = T[i] - g[3], dz = T[i + 2] - g[4]; if (Math.abs(dx) < 90 && Math.abs(dz) < 90) tr.push(dx * c - dz * s, dx * s + dz * c); }
    var clear = function (x, z, a, b) { for (var i = 0; i < tr.length; i += 2) if (Math.abs(tr[i] - x) < a + 0.3 && Math.abs(tr[i + 1] - z) < b + 0.3) return false; return true; }, r = function () { n++; return hash(n * 1.37 + g[3] * 0.71, g[4] * 0.913 + n * 0.11); }, pick = function (a) { return a[Math.floor(r() * a.length)]; };
    ed.forEach(function (e, k) {
      if (k !== g[7]) { fence(L, kind, e[1], e[2], e[3], e[4], e[0] === 1); return; }
      var gx = g[8], a = Math.min(e[1], e[3]), b = Math.max(e[1], e[3]), za = e[1] < e[3] ? e[2] : e[4], zb = e[1] < e[3] ? e[4] : e[2], at = function (x) { return za + (zb - za) * (x - a) / (b - a); }; fence(L, kind, a, za, gx - 0.75, at(gx - 0.75), true); fence(L, kind, gx + 0.75, at(gx + 0.75), b, zb, true);
      // the gate stands open, its two leaves turned in
      if (kind !== 'link' && kind !== 'wood') [-1, 1].forEach(function (q) { L.net('iron', gx + q * 0.75, 0.05, at(gx) - 0.02, HP, 0.72, kind === 'white' ? 1.1 : 2.1, { tint: kind === 'white' ? '#f0ede4' : '#1f2322' }); });
    });
    var FL = ['bedPink', 'bedWhite', 'bedYellow', 'bedRed', 'tuft', 'tuft', 'pkhosta', 'bush'], SH = ['bush', 'ivybed', 'fern', 'bush', 'pkhydrangea', 'pkhosta', 'pklow', 'ivybed'];
    I.forEach(function (q) {
      var k = q[0], x = q[1], z = q[2], a = q[3], o;
      if (k === 'g') L.slab('dirt', x, z, q[3] + 0.3, q[4] + 0.25, 0, { c: g[1] === 'grove' ? '#7a7358' : '#8a7a60' });
      else if (k === 'p') L.slab(no % 3 === 1 ? 'herring' : 'dirt', x, z, q[3], q[4], q[5], { c: no % 3 === 1 ? '#8a5a48' : no % 3 ? '#a39880' : '#9c7f58', y: 0.014 });
      else if (k === 'bed') { if (!clear(x, z, 1.2, 0.6)) return; L.add('planter', x, z, 0); o = r(); if (o < 0.24) { L.add('gdcanes', x, z, 0); for (j = 0; j < 4; j++) L.add('bush', x - 0.85 + j * 0.57, z, r() * 6, { y: 0.25, s: 0.3 + r() * 0.08, sy: 0.75 + r() * 0.3, solid: false }); return; } if (o < 0.3) return; var m = pick(FL); for (j = -1; j < 2; j++) L.add(o > 0.75 ? pick(FL) : m, x + j * 0.7, z + (r() - 0.5) * 0.3, r() * 6, { y: 0.25, s: 0.5 + r() * 0.3, solid: false }); }
      else if (k === 's') { if (clear(x, z, 0.2, 0.2)) L.add(SH[a], x, z, r() * 6, { s: 0.75 + r() * 0.6, solid: false }); }
      else if (k === 'bench') { if (clear(x, z, 0.4, 0.9)) L.add('ybench', x, z, a); }
      else if (k === 'table') { if (clear(x, z, 0.9, 0.9)) L.add('picnic', x, z, a); }
      else if (k === 'shed') { if (clear(x, z, 1.2, 0.9)) L.add('yardshed', x, z, 0, { tint: pick(PAINT) }); }
      else if (k === 'casita') { if (clear(x, z, 1.4, 1.6)) { L.add('gdcasita', x, z, a, { tint: PAINT[no % 6] }); } }
      else if (k === 'gazebo') { if (clear(x, z, 1.4, 1.4)) L.add('gdgazebo', x, z, a); }
      else if (k === 'stage') { if (clear(x, z, 2.2, 1.2)) L.add('gdstage', x, z, a); }
      else if (k === 'pond') { if (clear(x, z, 1.3, 1.2)) { L.add('gdpond', x, z, a); for (j = 0; j < 9; j++) L.add(pick(['fern', 'pkhosta', 'ivybed', 'tuft']), x + Math.cos(j * 0.7) * 2.05, z + Math.sin(j * 0.7) * 1.85, r() * 6, { s: 0.7 + r() * 0.4, solid: false }); } }
      else if (k === 'pergola') { if (clear(x, z, 1.7, 1.1)) { L.add('gdpergola', x, z, 0); for (j = 0; j < 8; j++) L.add('ivybed', x - 1.7 + (j % 4) * 1.13, z + (j < 4 ? -0.8 : 0.8), r() * 6, { y: 2.52, s: 1.1, solid: false }); L.add('ybench', x, z - 0.7, 0); } }
      else if (k === 'tins') ed.forEach(function (e) { if (e[0] !== 1) return; var l = Math.hypot(e[3] - e[1], e[4] - e[2]), yaw = Math.atan2(-(e[4] - e[2]), e[3] - e[1]); for (var u = 1.5; u < l - 1; u += 1.3 + hash(u, l) * 5) L.add('gdtin', e[1] + (e[3] - e[1]) * u / l, e[2] + (e[4] - e[2]) * u / l, yaw + (hash(u, 7) - 0.5) * 0.7, { y: 2.05 - hash(u, 4) * 0.5, s: 0.45 + hash(u, 2) * 0.5, solid: false }); });
    });
  }
  // in the garden at 6th and B the scan has a tall roof, 8.5 by 7 m, 4.5 to 6 m up: made as what such a garden has there, a stage of timber under a roof (a guess: no photograph)
  var L0 = RP.Landmarks; [['gwPost', '#6b5238'], ['gwDeck', '#8d7350'], ['gwRoof', '#5a5148']].forEach(function (q) { L0.style(q[0], { kind: 0, tex: 'planks', wall: q[1], rough: 0.9, grit: 0.4 }); });
  L0.add('gardenStage', { local: true, x: 2054.4, z: 3123.1, near: 70, high: 7, cut: [[2053.6, 3123.8, 1]], walls: false,
    shell: function (k) {
      k.at(2054.4, 3123.1, -0.015, 0); k.box(0, 0, 8.2, 6.4, 0, 0.55, 'gwDeck', { plain: true, top: 'gwDeck' }); V.solid(k, -4.1, 4.1, -3.2, 3.2, 0, 0.55);
      [-3.9, 0, 3.9].forEach(function (x) { [-3, 3].forEach(function (z) { k.box(x, z, 0.2, 0.2, 0.55, z < 0 ? 5.75 : 4.5, 'gwPost', { plain: true }); V.solid(k, x - 0.1, x + 0.1, z - 0.1, z + 0.1, 0.5, 4.5); }); });
      var A = [-4.4, 4.35, 3.7], B = [4.4, 4.35, 3.7], E = [4.4, 5.9, -3.5], F = [-4.4, 5.9, -3.5], u = function (p) { return [p[0], p[1] + 0.16, p[2]]; }, o = { plain: true }; k.quad(u(A), u(B), u(E), u(F), 'gwRoof', o); k.quad(F, E, B, A, 'gwDeck', o); k.quad(A, B, u(B), u(A), 'gwPost', o); k.quad(B, E, u(E), u(B), 'gwPost', o); k.quad(E, F, u(F), u(E), 'gwPost', o); k.quad(F, A, u(A), u(F), 'gwPost', o);
      k.quad([-3.9, 0.55, -3.05], [3.9, 0.55, -3.05], [3.9, 3, -3.05], [-3.9, 3, -3.05], 'gwDeck', o); k.quad([3.9, 0.55, -3.1], [-3.9, 0.55, -3.1], [-3.9, 3, -3.1], [3.9, 3, -3.1], 'gwDeck', o);
    },
    detail: [function (k) { k.at(2054.4, 3123.1, -0.015, 0); var o = { plain: true }, i; for (i = 0; i < 9; i++) k.box(-4 + i, 0, 0.09, 0.09, 4.9, 5.05, 'gwPost', o); [0.18, 0.36].forEach(function (y, n) { k.box(0, 3.7 - n * 0.3, 2.4, 0.32, 0, y, 'gwDeck', o); }); [-1.95, 1.95].forEach(function (x) { k.box(x, -2.98, 0.08, 0.08, 0.55, 3, 'gwPost', o); }); k.box(0, 3, 7.8, 0.14, 4.25, 4.45, 'gwPost', o); }] });

  // is this ground a garden's? The yards ask (as they do for the pools of play.js) before they furnish a lot of their own there
  function ours(x, z) { return G.some(function (g) { var dx = x - g[3], dz = z - g[4]; if (Math.abs(dx) > 90 || Math.abs(dz) > 90) return false; var c = Math.cos(g[5]), s = Math.sin(g[5]), u = dx * c - dz * s, v = dx * s + dz * c; return g[10].some(function (q) { return q[0] === 'g' && Math.abs(u - q[1]) < q[3] / 2 + 0.4 && Math.abs(v - q[2]) < q[4] / 2 + 0.4; }); }); }
  var on = RP.Play.on; RP.Play.on = function (x, z) { return ours(x, z) || on.apply(this, arguments); };

  // ------------------------------------------------------------------ with the city's tiles, one garden a frame
  var U = V.greens = { tiles: {} };
  C.on('tile', function (t) { var A = []; G.forEach(function (g, i) { if (Math.floor(g[3] / 256) * 256 === t.x0 && Math.floor(g[4] / 256) * 256 === t.z0) A.push(i); }); if (A.length && !U.tiles[t.k]) U.tiles[t.k] = { t: t, A: A, i: 0, L: Y.lot('greens ' + t.k, { x: 0, z: 0, y: 0.15, passing: true }), done: false }; });
  C.on('drop', function (t) { var o = U.tiles[t.k]; if (!o) return; if (o.done) o.L.drop(); delete U.tiles[t.k]; });
  C.on('near', function (t) { var o = U.tiles[t.k]; if (o && o.done) o.L.near(true); }); C.on('far', function (t) { var o = U.tiles[t.k]; if (o && o.done) o.L.near(false); });
  RP.sys.add('greens', { order: 6, init: signs, start: function () { for (var k in U.tiles) if (U.tiles[k].done) U.tiles[k].L.reset(); }, frame: function () {
    var f = RP.R.camera.position, on = false, i; for (i = 0; i < G.length && !on; i++) on = G[i][11] && Math.abs(G[i][3] - f.x) < 110 && Math.abs(G[i][4] - f.z) < 110; if (mesh) mesh.visible = !!on;
    for (var k in U.tiles) { var o = U.tiles[k]; if (o.done) continue; var t0 = performance.now(); if (o.i < o.A.length) { try { build(o.L, o.t, G[o.A[o.i]], o.A[o.i]); } catch (e) { console.error('garden ' + G[o.A[o.i]][0], e); } o.i++; U.worst = Math.max(U.worst || 0, performance.now() - t0); return; } o.done = true; o.L.done(); if (o.t.near) o.L.near(true); U.last = Math.max(U.last || 0, performance.now() - t0); return; }
  } });
})();
