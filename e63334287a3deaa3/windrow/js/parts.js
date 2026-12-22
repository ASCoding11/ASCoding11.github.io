/* Leaf Sweep: the box of parts everything is built from. A Builder collects shapes and turns them into one mesh, so a
   whole garden costs a handful of draw calls. Boxes get softened edges that catch the light, posts and balls are round,
   and every shape carries one of the close-up pictures of surfaces.js: the Builder picks it from the shape's colour
   (browns are wood, greys are stone, dark greys are iron, round greens are leaves), or from `as('brick')`.
   WR.fine (world.js) is false on phones and on Low graphics, where the same calls make plainer shapes. Loaded after surfaces.js
   and before plants.js, places.js and world.js; stories reach all of it through ctx (WR.kit). */
(function () {
  'use strict';
  var WR = window.WR = window.WR || {}, S = WR.surf, LAY = S.LAY;
  /* ---------- small helpers ---------- */
  function rng(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  WR.rng = rng;
  function canvas(n, fn) { var c = document.createElement('canvas'); c.width = c.height = n; fn(c.getContext('2d'), n); return c; }
  function tex(c, rep) { var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.encoding = THREE.sRGBEncoding; if (rep) t.repeat.set(rep, rep); return t; }
  WR.tex = tex;
  function speckle(g, n, count, cols, min, max, r) { for (var i = 0; i < count; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; var s = min + r() * (max - min); g.fillRect(r() * n, r() * n, s, s); } }
  // colours are written as ordinary screen colours and turned into linear light here (the renderer shows sRGB)
  function lin(c) { return new THREE.Color(c).convertSRGBToLinear(); }
  WR.lin = lin;
  var CC = {};
  function col(c) { return c && c.isColor ? c : CC[c] || (CC[c] = lin(c)); }   // shared: never change what this returns
  // a colour f times as bright, and t of the way to a second one; every shape here takes these as well as '#rrggbb'
  function tone(c, f, c2, t) { var o = col(c).clone(); if (c2) o.lerp(col(c2), t == null ? 0.5 : t); return o.multiplyScalar(f == null ? 1 : f); }

  // which picture a colour suits, for shapes nobody has named one for
  function guess(c, round) {
    var r = Math.sqrt(c.r), g = Math.sqrt(c.g), b = Math.sqrt(c.b), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, s = mx ? (mx - mn) / mx : 0, h = 0;
    if (mx > mn) h = mx === r ? 60 * ((g - b) / (mx - mn)) : mx === g ? 120 + 60 * ((b - r) / (mx - mn)) : 240 + 60 * ((r - g) / (mx - mn)); if (h < 0) h += 360;
    if (s < 0.17) return l < 0.27 ? LAY.metal : l > 0.84 ? LAY.paint : LAY.stone;
    if (h > 14 && h < 50) return round ? LAY.paint : l < 0.66 && s > 0.24 && s < 0.74 ? LAY.timber : l >= 0.62 && s < 0.36 ? LAY.stone : LAY.paint;
    if (h > 58 && h < 172) return round ? LAY.grass : LAY.paint;
    return LAY.paint;
  }

  /* ---------- the Builder ---------- */
  var M4 = new THREE.Matrix4(), M5 = new THREE.Matrix4(), N3 = new THREE.Matrix3(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3(1, 1, 1), E = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0);
  // how many times each picture repeats in a metre
  var REP = { brick: 0.8, board: 0.8, timber: 1.5, slate: 0.8, paint: 0.8, render: 0.6, grass: 0.62, stone: 0.6, soil: 0.55, gravel: 0.8, metal: 1.2, rubble: 0.62, bark: 0.9, cloth: 4, cobble: 0.9, cloud: 1, ashlar: 0.8, straw: 0.7 }, US = [];
  for (var nm in REP) US[LAY[nm]] = REP[nm];
  // pieces of these are each cut from their own bit of wood or stone, so their pictures start in different places
  var OWN = []; ['timber', 'board', 'stone', 'cloth', 'paint', 'metal', 'bark', 'grass'].forEach(function (n) { OWN[LAY[n]] = 1; });

  // a box whose twelve edges and eight corners are cut off: [sign x3, cut x3, normal x3] for each point
  var CUT = (function () {
    var out = [], s, t, a;
    function tri(p, q, r, w) {
      var A = [0, 1, 2].map(function (i) { return q[i] * (1 - 0.2 * q[3 + i]) - p[i] * (1 - 0.2 * p[3 + i]); }), B = [0, 1, 2].map(function (i) { return r[i] * (1 - 0.2 * r[3 + i]) - p[i] * (1 - 0.2 * p[3 + i]); });
      var n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]]; if (n[0] * w[0] + n[1] * w[1] + n[2] * w[2] < 0) { var x = q; q = r; r = x; } [p, q, r].forEach(function (v) { for (var k = 0; k < 9; k++) out.push(v[k]); });
    }
    function v(sg, axis) { var o = [sg[0], sg[1], sg[2], 1, 1, 1, 0, 0, 0]; o[3 + axis] = 0; o[6 + axis] = sg[axis]; return o; }   // the point of corner sg that lies on the face across `axis`
    for (a = 0; a < 3; a++) { var b = (a + 1) % 3, c = (a + 2) % 3; for (s = -1; s <= 1; s += 2) {
      var P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (q) { var g = [0, 0, 0]; g[a] = s; g[b] = q[0]; g[c] = q[1]; return v(g, a); }), w = [0, 0, 0]; w[a] = s; tri(P[0], P[1], P[2], w); tri(P[0], P[2], P[3], w);
      for (t = -1; t <= 1; t += 2) { var e = [-1, 1].map(function (z) { var g = [0, 0, 0]; g[a] = s; g[b] = t; g[c] = z; return g; }), u = [0, 0, 0]; u[a] = s; u[b] = t; tri(v(e[0], a), v(e[1], a), v(e[1], b), u); tri(v(e[0], a), v(e[1], b), v(e[0], b), u); } } }
    for (a = 0; a < 8; a++) { var g = [a & 1 ? 1 : -1, a & 2 ? 1 : -1, a & 4 ? 1 : -1]; tri(v(g, 0), v(g, 1), v(g, 2), g); }
    return out;
  })();
  var BOX = (function () { var g = new THREE.BoxGeometry(2, 2, 2).toNonIndexed(), p = g.attributes.position.array, n = g.attributes.normal.array, o = []; for (var i = 0; i < p.length; i += 3) o.push(p[i], p[i + 1], p[i + 2], 0, 0, 0, n[i], n[i + 1], n[i + 2]); return o; })();

  // p, n, c: positions, normals, colours; u: picture coordinates; l: which picture. `leaf`: another Builder that takes
  // this one's leaves (the garden's own batch has one, so its round green shapes become real foliage)
  function Builder() { this.p = []; this.n = []; this.c = []; this.u = []; this.l = []; this.ly = null; this.leaf = null; }
  var B = Builder.prototype;
  // which picture the next shapes carry; as() goes back to choosing by colour
  B.as = function (n) { this.ly = n == null ? null : typeof n === 'number' ? n : LAY[n]; return this; };
  B.pick = function (c, round) { return this.ly != null ? this.ly : guess(c, round); };
  // one point: position, normal, colour and picture coordinates
  B.put = function (x, y, z, nx, ny, nz, c, k, s, t, ly) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c.r * k, c.g * k, c.b * k); this.u.push(s, t); this.l.push(ly); };

  /* A geometry, turned by `ry` and set at (x, y, z), or placed by a matrix. grain: the axis the picture runs along (0 x,
     1 y, 2 z, in the shape's own space); wood picks its longest side by itself. jitter varies the brightness a little. */
  B.add = function (geo, color, x, y, z, ry, jitter) { M4.makeRotationY(ry || 0).setPosition(x || 0, y || 0, z || 0); this.geo(geo, M4, color, jitter); geo.dispose(); return this; };
  B.geo = function (g, m, color, jitter, round, grain) {
    var ix = g.index ? g.index.array : null, P = g.attributes.position.array, Nn = g.attributes.normal.array, c = col(color), ly = this.pick(c, round), us = US[ly], e = m.elements, cnt = ix ? ix.length : P.length / 3, own = OWN[ly], j = jitter || 0;
    if (grain == null && (ly === LAY.timber || ly === LAY.board || ly === LAY.metal || ly === LAY.bark)) { g.computeBoundingBox(); var b = g.boundingBox, a = b.max.x - b.min.x, h = b.max.y - b.min.y, d = b.max.z - b.min.z; grain = a > h && a > d ? 0 : d > h ? 2 : 1; if (ly === LAY.board && Math.min(Math.max(a, h), Math.max(h, d), Math.max(a, d)) < 0.34) ly = LAY.timber; }
    var ox = own ? (Math.abs(Math.sin(e[12] * 12.9 + e[13] * 4.1 + e[14] * 7.7)) * 43.7) % 1 : 0, oy = own ? (Math.abs(Math.sin(e[12] * 3.1 + e[13] * 9.3 + e[14] * 5.9)) * 71.3) % 1 : 0;
    N3.getNormalMatrix(m); var q = N3.elements, k = 1;
    for (var w = 0; w < cnt; w++) {
      var i = (ix ? ix[w] : w) * 3, X = P[i], Y = P[i + 1], Z = P[i + 2], a1 = Nn[i], a2 = Nn[i + 1], a3 = Nn[i + 2], wx = e[0] * X + e[4] * Y + e[8] * Z + e[12], wy = e[1] * X + e[5] * Y + e[9] * Z + e[13], wz = e[2] * X + e[6] * Y + e[10] * Z + e[14];
      var nx = q[0] * a1 + q[3] * a2 + q[6] * a3, ny = q[1] * a1 + q[4] * a2 + q[7] * a3, nz = q[2] * a1 + q[5] * a2 + q[8] * a3, L = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, s, t;
      if (j && w % 3 === 0) k = 1 + (Math.sin(w * 12.9898 + e[12] * 7.1) * 43758.5453 % 1) * j;
      if (own) { var A = Math.abs(a1), B1 = Math.abs(a2), C = Math.abs(a3), sa; if (B1 >= A && B1 >= C) { s = X; t = Z; sa = 0; } else if (A >= C) { s = Z; t = Y; sa = 2; } else { s = X; t = Y; sa = 0; } if (grain === sa) { var f = s; s = t; t = f; } s = s * us + ox; t = t * us + oy; }
      else { var A2 = Math.abs(nx), B2 = Math.abs(ny), C2 = Math.abs(nz); if (B2 >= A2 && B2 >= C2) { s = wx; t = wz; } else if (A2 >= C2) { s = wz; t = wy; } else { s = wx; t = wy; } s *= us; t *= us; }
      this.put(wx, wy, wz, nx / L, ny / L, nz / L, c, k, s, t, ly);
    }
    return this;
  };
  // is this spot near enough to the gardens to be worth fine edges? (B.plain = true: what this Builder makes is far off)
  function near(x, z) { var d = 5; return WR.X0 == null || x > WR.X0 - d && z > WR.Z0 - d && x < WR.X0 + WR.GW * 0.25 + d && z < WR.Z0 + WR.GH * 0.25 + d; }
  WR.near = near;
  // a box: its middle, its size, its colour, a turn about the vertical. `cut` sets how wide its cut edges are (0: none)
  B.box = function (x, y, z, w, h, d, color, ry, cut) {
    var c = col(color), ly = this.pick(c), mn = Math.min(w, h, d), mx = Math.max(w, h, d), md = w + h + d - mn - mx, gr = -1, hx = w / 2, hy = h / 2, hz = d / 2, ca = ry ? Math.cos(ry) : 1, sa = ry ? Math.sin(ry) : 0;
    if (ly === LAY.board && md < 0.34) ly = LAY.timber; if (ly === LAY.timber && md >= 0.5 && this.ly == null) ly = LAY.board; if (ly === LAY.timber || ly === LAY.metal || ly === LAY.bark) gr = mx === w ? 0 : mx === d ? 2 : 1;
    if (cut == null) cut = !WR.fine || mn < 0.046 || mx > 9 || this.plain || !near(x, z) ? 0 : Math.min(ly === LAY.brick ? 0.006 : mn > 0.4 && ly !== LAY.paint ? 0.02 : 0.012, mn * 0.2);
    var T = cut ? CUT : BOX, us = US[ly], own = OWN[ly], ox = own ? (Math.abs(Math.sin(x * 12.9 + y * 4.1 + z * 7.7)) * 43.7) % 1 : 0, oy = own ? (Math.abs(Math.sin(x * 3.1 + y * 9.3 + z * 5.9)) * 71.3) % 1 : 0;
    for (var k = 0; k < T.length; k += 9) {
      var X = T[k] * (hx - cut * T[k + 3]), Y = T[k + 1] * (hy - cut * T[k + 4]), Z = T[k + 2] * (hz - cut * T[k + 5]), nx = T[k + 6], ny = T[k + 7], nz = T[k + 8], wx = x + X * ca + Z * sa, wz = z - X * sa + Z * ca, wy = y + Y, s, t, ax;
      if (own) { if (ny) { s = X; t = Z; ax = 0; } else if (nx) { s = Z; t = Y; ax = 2; } else { s = X; t = Y; ax = 0; } if (gr === ax) { var f = s; s = t; t = f; } s = s * us + ox; t = t * us + oy; }
      else if (ny) { s = wx * us; t = wz * us; } else { s = (nx ? (ry ? Z : wz) : (ry ? X : wx)) * us; t = wy * us; }
      this.put(wx, wy, wz, nx * ca + nz * sa, ny, nz * ca - nx * sa, c, 1, s, t, ly);
    }
    return this;
  };
  // the same, given two opposite corners
  B.bar = function (x0, y0, z0, x1, y1, z1, color, cut) { return this.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), color, 0, cut); };
  /* Something turned on a lathe, standing at (x, y, z): prof is [[radius, height], ...] from the bottom up. Corners
     sharper than about 40 degrees stay crisp. `m` places it instead, if given. */
  B.turn = function (prof, x, y, z, color, seg, m) {
    seg = seg || (WR.fine ? 20 : 10); var c = col(color), ly = this.pick(c, false), us = US[ly], P = prof, n = P.length, k, i, len = 0, F = [], me = this, R = 0; if (ly === LAY.board) ly = LAY.timber;
    for (k = 0; k < n; k++) R = Math.max(R, P[k][0]); var turns = Math.max(1, Math.round(R * 6.283 * us)), ox = (Math.abs(Math.sin((x || 0) * 5.1 + (z || 0) * 9.7)) * 17.3) % 1;
    for (k = 0; k < n - 1; k++) { var dr = P[k + 1][0] - P[k][0], dy = P[k + 1][1] - P[k][1], l = Math.sqrt(dr * dr + dy * dy) || 1e-6; F.push([dy / l, -dr / l, len, l]); len += l; }
    function nrm(k2, end) { var a = F[k2], b = F[end ? k2 + 1 : k2 - 1]; if (!b || a[0] * b[0] + a[1] * b[1] < 0.76) return a; var X = a[0] + b[0], Y = a[1] + b[1], L = Math.sqrt(X * X + Y * Y) || 1; return [X / L, Y / L]; }
    var el = m ? m.elements : null; if (m) N3.getNormalMatrix(m); var q = N3.elements;
    function pt(k2, end, a) {
      var r = P[end ? k2 + 1 : k2][0], h = P[end ? k2 + 1 : k2][1], N = nrm(k2, end), t = a / seg * 6.2832, ca = Math.cos(t), sa = Math.sin(t), X = ca * r, Z = sa * r, nx = N[0] * ca, ny = N[1], nz = N[0] * sa, f = F[k2], flat = Math.abs(f[1]) > 0.9, s, v;
      if (flat) { s = X * us + ox; v = Z * us; } else { s = a / seg * turns + ox; v = (f[2] + (end ? f[3] : 0) + (y || 0)) * us; } if (ly === LAY.metal) { var w = s; s = v; v = w; }
      if (el) { var L; me.p.push(el[0] * X + el[4] * h + el[8] * Z + el[12], el[1] * X + el[5] * h + el[9] * Z + el[13], el[2] * X + el[6] * h + el[10] * Z + el[14]); var a1 = q[0] * nx + q[3] * ny + q[6] * nz, a2 = q[1] * nx + q[4] * ny + q[7] * nz, a3 = q[2] * nx + q[5] * ny + q[8] * nz; L = Math.sqrt(a1 * a1 + a2 * a2 + a3 * a3) || 1; me.n.push(a1 / L, a2 / L, a3 / L); }
      else { me.p.push(x + X, y + h, z + Z); me.n.push(nx, ny, nz); } me.c.push(c.r, c.g, c.b); me.u.push(s, v); me.l.push(ly);
    }
    for (k = 0; k < n - 1; k++) { if (F[k][3] < 1e-5) continue; var a0 = P[k][0] < 1e-5, a1 = P[k + 1][0] < 1e-5; for (i = 0; i < seg; i++) { if (!a1) { pt(k, 0, i); pt(k, 1, i); pt(k, 1, i + 1); } if (!a0) { pt(k, 0, i); if (a1) pt(k, 1, i); else pt(k, 1, i + 1); pt(k, 0, i + 1); } } }
    return this;
  };
  // a post, drum or cone: the middle, the two radii, the height. Its rims are eased where you can see them.
  B.cyl = function (x, y, z, rt, rb, h, color, seg) {
    seg = seg || 10; var R = Math.max(rt, rb), cl = !this.plain && near(x, z), k = WR.fine && cl && seg > 4 ? Math.max(seg, R > 0.9 ? 30 : R > 0.3 ? 22 : R > 0.09 ? 14 : 8) : seg, e = WR.fine && cl && R > 0.09 && Math.min(rt, rb) > 0.05 && h > 0.03 ? Math.min(0.015, h * 0.25) : 0, a = -h / 2, b = h / 2;
    if (seg <= 4) { this.add(new THREE.CylinderGeometry(rt, rb, h, seg), color, x, y, z); return this; }
    return this.turn(e ? [[0, a], [rb - e, a], [rb, a + e], [rt, b - e], [rt - e, b], [0, b]] : [[0, a], [rb, a], [rt, b], [0, b]], x, y, z, color, k);
  };
  // a rod from one point to another, ra thick at the first end and rb at the other
  B.rod = function (ax, ay, az, bx, by, bz, ra, rb, color, seg) { var dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-3; Q.setFromUnitVectors(UP, V.set(dx / l, dy / l, dz / l)); M5.compose(V.set(ax, ay, az), Q, SC.set(1, 1, 1)); return this.turn([[0, 0], [ra, 0], [rb, l], [0, l]], ax, ay, az, color, seg || (WR.fine ? 8 : 5), M5); };
  // a bent pipe or cord through the given points
  B.pipe = function (pts, r, color, seg) { var g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); })), pts.length > 7 ? pts.length - 1 : Math.max(4, (pts.length - 1) * (WR.fine ? r > 0.03 ? 5 : 3 : 2)), r, seg || (WR.fine ? r > 0.03 ? 7 : 5 : 4)); this.geo(g, M4.identity(), color, 0, false, 1); g.dispose(); return this; };
  // a wheel, disc or lid lying across the direction (dx, dy, dz)
  B.disc = function (x, y, z, dx, dy, dz, r, w, color, seg) { return this.rod(x - dx * w / 2, y - dy * w / 2, z - dz * w / 2, x + dx * w / 2, y + dy * w / 2, z + dz * w / 2, r, r, color, seg || (WR.fine ? 22 : 12)); };
  // a flat four-sided piece facing (nx, ny, nz). st: picture coordinates in metres for each corner, if the usual ones won't do
  B.face = function (a, b, c, d, nx, ny, nz, color, st) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx; if (!X && !Y && !Z) { vx = c[0] - a[0]; vy = c[1] - a[1]; vz = c[2] - a[2]; X = uy * vz - uz * vy; Y = uz * vx - ux * vz; Z = ux * vy - uy * vx; }
    if (X * nx + Y * ny + Z * nz < 0) { var t = b; b = d; d = t; if (st) st = [st[0], st[3], st[2], st[1]]; X = -X; Y = -Y; Z = -Z; }
    var l = Math.sqrt(X * X + Y * Y + Z * Z) || 1, K = col(color), ly = this.pick(K), us = US[ly], P = [a, b, c, a, c, d], I = [0, 1, 2, 0, 2, 3], ax = Math.abs(X), ay = Math.abs(Y), az = Math.abs(Z), n = c === d ? 3 : 6; X /= l; Y /= l; Z /= l;
    for (var k = 0; k < n; k++) { var p = P[k], s, q; if (st) { s = st[I[k]][0]; q = st[I[k]][1]; } else if (ay >= ax && ay >= az) { s = p[0]; q = p[2]; } else if (ax >= az) { s = p[2]; q = p[1]; } else { s = p[0]; q = p[1]; } this.put(p[0], p[1], p[2], X, Y, Z, K, 1, s * us, q * us, ly); }
    return this;
  };
  B.tri = function (a, b, c, nx, ny, nz, color) { return this.face(a, b, c, c, nx, ny, nz, color); };
  // a smooth ball, stretched to (rx, ry, rz). In the garden's own batch a green one the size of a bush is a bush.
  B.ball = function (x, y, z, rx, ry, rz, color, seg) {
    var c = col(color), R = Math.max(rx, ry, rz), big = R > 9; if (this.leaf && this.ly == null && Math.min(rx, rz) > 0.2 && ry > 0.14 && !big && guess(c, true) === LAY.grass && WR.kit.bush) { WR.kit.bush(this, x, y, z, rx, ry, rz, c); return this; }
    seg = seg || 10; if (WR.fine) seg = big ? 26 : Math.max(seg, R > 0.4 ? 18 : R > 0.12 ? 12 : 8); var g = new THREE.SphereGeometry(1, seg, Math.max(5, Math.round(seg * 0.62))); M4.makeScale(rx, ry, rz).setPosition(x, y, z); this.geo(g, M4, c, 0, true); g.dispose(); return this;
  };
  // a rough lump: rock in greys, a bush in greens
  B.blob = function (x, y, z, r, color, sy, seed) {
    var c = col(color); sy = sy || 1; if (this.leaf && this.ly == null && r > 0.22 && guess(c, true) === LAY.grass && WR.kit.bush) { WR.kit.bush(this, x, y, z, r * 0.95, r * sy * 0.95, r * 0.95, c); return this; }
    var g = new THREE.IcosahedronGeometry(1, WR.fine && r > 0.25 ? 3 : 1), P = g.attributes.position.array, sd = (seed || 1) * 1.713, i;
    for (i = 0; i < P.length; i += 3) { var a = P[i], b = P[i + 1], d = P[i + 2], f = 1 + 0.14 * Math.sin(2.7 * a + sd) * Math.sin(2.3 * b + sd * 1.7) + 0.12 * Math.sin(3.9 * d + sd * 2.3) + 0.07 * Math.sin(6.1 * a + 5.3 * d + sd) + 0.04 * Math.sin(11 * b + 9 * a + sd * 3); P[i] = a * f * r; P[i + 1] = b * f * r * sy; P[i + 2] = d * f * r; }
    // smooth across the lump: points in the same place share a normal
    var key = {}, N = new Float32Array(P.length), q, e1 = new THREE.Vector3(), e2 = new THREE.Vector3(); for (i = 0; i < P.length; i += 9) { e1.set(P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]); e2.set(P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2]); e1.cross(e2); for (q = 0; q < 9; q += 3) { var s = Math.round(P[i + q] * 500) + '_' + Math.round(P[i + q + 1] * 500) + '_' + Math.round(P[i + q + 2] * 500), v = key[s] || (key[s] = [0, 0, 0]); v[0] += e1.x; v[1] += e1.y; v[2] += e1.z; N[i + q] = s; } }
    for (i = 0; i < P.length; i += 3) { var v2 = key[Math.round(P[i] * 500) + '_' + Math.round(P[i + 1] * 500) + '_' + Math.round(P[i + 2] * 500)], L = Math.sqrt(v2[0] * v2[0] + v2[1] * v2[1] + v2[2] * v2[2]) || 1; N[i] = v2[0] / L; N[i + 1] = v2[1] / L; N[i + 2] = v2[2] / L; }
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); this.geo(g, M4.makeTranslation(x, y, z), c, 0, true); g.dispose(); return this;
  };
  // ready-made triangles: positions, normals, colours (already linear). Their pictures come from their colours.
  B.raw = function (P, N, C, U2, L2) {
    var c = new THREE.Color(), ly = 0, us = 1;
    for (var i = 0; i < P.length; i += 3) {
      if (L2) { this.p.push(P[i], P[i + 1], P[i + 2]); this.n.push(N[i], N[i + 1], N[i + 2]); this.c.push(C[i], C[i + 1], C[i + 2]); this.u.push(U2[i / 3 * 2], U2[i / 3 * 2 + 1]); this.l.push(L2[i / 3]); continue; }
      if (i % 9 === 0) { c.setRGB(C[i], C[i + 1], C[i + 2]); ly = this.ly != null ? this.ly : guess(c, Math.abs(N[i + 1]) > 0.2); us = US[ly]; }
      var X = Math.abs(N[i]), Y = Math.abs(N[i + 1]), Z = Math.abs(N[i + 2]), s, t; if (Y >= X && Y >= Z) { s = P[i]; t = P[i + 2]; } else if (X >= Z) { s = P[i + 2]; t = P[i + 1]; } else { s = P[i]; t = P[i + 1]; }
      this.p.push(P[i], P[i + 1], P[i + 2]); this.n.push(N[i], N[i + 1], N[i + 2]); this.c.push(C[i], C[i + 1], C[i + 2]); this.u.push(s * us, t * us); this.l.push(ly);
    }
    return this;
  };
  // everything another Builder holds
  B.join = function (o) { return this.raw(o.p, o.n, o.c, o.u, o.l); };

  /* Leaves (for a Builder drawn with S.leaves()): a card centred at (x, y, z), its face turned by a random amount, lit as
     if it were part of a round crown whose outside points along (nx, ny, nz). tile: a name from S.TILE. up: it stands. */
  var TI = S.TILE, DU = 0.25, DV = 0.5, CN = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
  B.card = function (x, y, z, nx, ny, nz, s, c, tile, r, up, tilt) {
    var a = r() * 6.283, ca = Math.cos(a), sa = Math.sin(a), l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, ux, uy, uz, vx, vy, vz, k; nx /= l; ny /= l; nz /= l; if (tilt == null) tilt = 1.3;
    if (up) { ux = ca; uy = 0; uz = sa; vx = 0; vy = 1; vz = 0; }
    else {
      var fx = nx + (r() - 0.5) * tilt, fy = ny + (r() - 0.5) * tilt, fz = nz + (r() - 0.5) * tilt, fl = Math.sqrt(fx * fx + fy * fy + fz * fz) || 1; fx /= fl; fy /= fl; fz /= fl;
      var hx = Math.abs(fy) > 0.9 ? 1 : 0, hy = 1 - hx, ul; ux = hy * fz; uy = -hx * fz; uz = hx * fy - hy * fx; ul = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= ul; uy /= ul; uz /= ul; vx = fy * uz - fz * uy; vy = fz * ux - fx * uz; vz = fx * uy - fy * ux;
      var qx = ux * ca + vx * sa, qy = uy * ca + vy * sa, qz = uz * ca + vz * sa; vx = vx * ca - ux * sa; vy = vy * ca - uy * sa; vz = vz * ca - uz * sa; ux = qx; uy = qy; uz = qz;
    }
    var h = s / 2, t = TI[tile] || 0, tu = (t % 4) * DU, tv = (t >> 2) * DV;
    for (k = 0; k < 6; k++) { var i = CN[k][0], j = CN[k][1], o = up ? j + 1 : j; this.p.push(x + (ux * i + vx * o) * h, y + (uy * i + vy * o) * h, z + (uz * i + vz * o) * h); this.n.push(nx + ux * i * 0.25, ny + uy * i * 0.25 + 0.12, nz + uz * i * 0.25); this.c.push(c.r, c.g, c.b); this.u.push(tu + 0.002 + (i + 1) / 2 * (DU - 0.004), tv + 0.004 + (1 - (j + 1) / 2) * (DV - 0.008)); this.l.push(0); }
    return this;
  };
  // a round clump of leaves: n cards over an egg, darker underneath and inside. cols: linear colours to choose from
  B.clump = function (x, y, z, rx, ry, rz, n, s, cols, tile, r) {
    var c = new THREE.Color(); for (var k = 0; k < n; k++) { var h = 1 - 2 * (k + 0.5) / n, q = Math.sqrt(1 - h * h), a = k * 2.39996 + r() * 0.6, dx = Math.cos(a) * q, dz = Math.sin(a) * q, f = 0.66 + 0.36 * r(), li = (0.40 + 0.62 * (h * 0.5 + 0.5) + 0.42 * (f - 0.66)) * (0.80 + 0.4 * r()); c.copy(cols[(r() * cols.length) | 0]).multiplyScalar(li * 1.25); this.card(x + dx * rx * f, y + h * ry * f, z + dz * rz * f, dx, h + 0.15, dz, s * (0.8 + 0.45 * r()), c, tile, r); }
    return this;
  };
  // window glass (for a Builder drawn with S.pane()). x, y, z: the lower left corner as seen from outside; (tx, tz) the way along it
  B.glass = function (x, y, z, tx, tz, w, h, seed, lit, kind) { var sz = Math.round(w * 100) + 1000 * Math.round(h * 100), a = [[0, 0], [w, 0], [w, h], [0, 0], [w, h], [0, h]]; for (var k = 0; k < 6; k++) { var q = a[k]; this.p.push(x + tx * q[0], y + q[1], z + tz * q[0]); this.n.push(-tz, 0, tx); this.c.push(seed % 1, lit || 0, kind || 0); this.u.push(q[0], q[1]); this.l.push(sz); } return this; };

  var SK = null, SK2 = null;
  B.geometry = function () {
    var g = new THREE.BufferGeometry();
    [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['uv', this.u, 2], ['aL', this.l, 1]].forEach(function (a) { g.setAttribute(a[0], new THREE.BufferAttribute(new Float32Array(a[1]), a[2])); });
    return g;
  };
  // the finished mesh. With no material it gets the close-up one (one shared by every mesh that asks); two: seen from both sides
  B.mesh = function (mat, two) { return new THREE.Mesh(this.geometry(), mat || (two ? SK2 || (SK2 = S.skin({ two: true })) : SK || (SK = S.skin()))); };
  WR.Builder = Builder;

  WR.kit = { rng: rng, lin: lin, tone: tone, col: col, Builder: Builder, tex: tex, canvas: canvas, speckle: speckle, near: near, surf: S, LAY: LAY };
})();
