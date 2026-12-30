/*
 * Holes in the city's flat ground (RP.Cuts): the railway's open cut (railcut.js) and the ramps that go down to the road tunnels (ramps.js).
 *
 *   RP.Cuts.add({ id, Q, lid })   Q: the pieces of its floor [kind, corner, corner, corner (, corner)], convex, each corner [x, z, height]; together they cover the hole
 *                                 kind: b the railway's bed, d its bank, g grass, a a paved lane, w a sidewalk (at 0.15), r a street (height 0 is street level, so a piece of r at 0 takes an island away)
 *                                 lid: more pieces [[x, z] ...] of which you see the inside from the hole though the ground goes on over them (tunnels, the dark under a street's bridge)
 *                                 C: like Q, but with a street's bridge over it: the ground above stays as it is, and only who asks from down there gets this floor (ramps.js draws it)
 *   RP.Cuts.at(x, z, low)         the hole there, or null (low: how high whoever asks is, true for the lowest there is; without it only the open holes) · deep(c, x, z, low) how high its floor is there, or null
 *
 * A hole is cut out of the tiles' ground, triangle by triangle, and out of their paint; City.floor and the kinds know of it. The river's surface lies under the whole city, higher than these
 * floors: a lid nobody sees keeps it out for whoever looks in, and while you (or a car near you) are down there the game takes the water to be far below (RP.W.water).
 */
(function () {
  'use strict';
  var T = THREE, C = RP.City, O = RP.Cuts = { list: [] }, KIND = { d: 11, g: 4, a: 7, b: 11, r: 0, w: 1 }, CELL = 32, grid = new Map();
  function key(x, z) { return (Math.floor(x / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512; }
  O.add = function (c) {
    var b = c.b = [1e9, 1e9, -1e9, -1e9], i, j, k; c.F = []; c.U = [];
    [[c.Q, c.F], [c.C || [], c.U]].forEach(function (l) { l[0].forEach(function (q) { l[1].push([q[0], q[1], q[2], q[3]]); if (q[4]) l[1].push([q[0], q[1], q[3], q[4]]); q.slice(1).forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); }); }); });
    c.x = Math.round((b[0] + b[2]) / 2); c.z = Math.round((b[1] + b[3]) / 2); c.r = Math.hypot(b[2] - b[0], b[3] - b[1]) / 2 + 2; O.list.push(c);
    for (i = Math.floor(b[0] / CELL); i <= Math.floor(b[2] / CELL); i++) for (j = Math.floor(b[1] / CELL); j <= Math.floor(b[3] / CELL); j++) { k = (i + 512) * 1024 + j + 512; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(c); }
    return c;
  };
  // ------------------------------------------------------------------ the floor
  // (low: how high whoever asks is, or true for the lowest there is; a covered piece counts for him if he is no more than HEAD over it. part: 1 the covered pieces only, 2 the open ones only)
  var HEAD = 3.3;
  function find(c, x, z, low, part) {
    if (x < c.b[0] || x > c.b[2] || z < c.b[1] || z > c.b[3]) return null; var y;
    if (low != null && low !== false && part !== 2 && (y = among(c.U, x, z, low === true ? -1e9 : low - HEAD)) !== null) return y; return part === 1 ? null : among(c.F, x, z, -1e9);
  }
  function among(L, x, z, least) {
    for (var i = 0; i < L.length; i++) { var f = L[i], a = f[1], b = f[2], d = f[3], n = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]), u = ((x - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (z - a[1])) / n, v = ((b[0] - a[0]) * (z - a[1]) - (x - a[0]) * (b[1] - a[1])) / n; if (u >= -1e-4 && v >= -1e-4 && u + v <= 1.0001) { var y = a[2] + (b[2] - a[2]) * u + (d[2] - a[2]) * v; if (y < least) continue; find.f = f; return y; } }
    return null;
  }
  O.deep = find;
  // (first what runs under something else, then the open holes: a road can lie over a road that lies under a street)
  function both(x, z, low, f) { var L = grid.get(key(x, z)), i, y; if (!L) return null; if (low != null && low !== false) for (i = 0; i < L.length; i++) if ((y = find(L[i], x, z, low, 1)) !== null) return f ? L[i] : y; for (i = 0; i < L.length; i++) if ((y = find(L[i], x, z, low, 2)) !== null) return f ? L[i] : y; return null; }
  O.at = function (x, z, low) { return both(x, z, low, true); };
  var floor0 = C.floor;
  C.floor = function (x, z) { var y = both(x, z, down); return y !== null ? y : floor0(x, z); };
  // two floors one over the other: whoever asks tells the world how high he is, and below the bridges he gets the lower one. Who doesn't say (the camera): as the player
  var W0 = RP.W, UP = 1e6, down = UP;
  function level(k, at) { var f = W0[k]; W0[k] = function () { var was = down, r; down = at(arguments); if (!(down < UP)) down = was; r = f.apply(this, arguments); down = was; return r; }; }
  level('ground', function (a) { return a[2]; }); level('blocked', function (a) { return a[1]; }); level('move', function (a) { return a[0].y; }); level('ray', function (a) { return a[1]; });

  // ------------------------------------------------------------------ the hole in the ground
  // what is left of a flat piece outside a convex one (both lists of corners [x, y, z, ...])
  function less(P, q, sg, out) {
    for (var k = 0; k < q.length && P.length > 2; k++) {
      var a = q[k], b = q[(k + 1) % q.length], A = [], B = [], n = P.length, d = P.map(function (p) { return ((b[0] - a[0]) * (p[2] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) * sg; });
      for (var i = 0; i < n; i++) { var p = P[i], r = P[(i + 1) % n], e = d[i], f = d[(i + 1) % n]; (e >= 0 ? A : B).push(p); if (e >= 0 !== f >= 0) { var t = e / (e - f), m = [p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t, p[2] + (r[2] - p[2]) * t, p[3], p[4], p[5]]; A.push(m); B.push(m); } }
      if (B.length > 2) out.push(B); P = A;
    }
  }
  function cut(t) {
    var L = O.list.filter(function (c) { return c.b[0] < t.x0 + 256 && c.b[2] > t.x0 && c.b[1] < t.z0 + 256 && c.b[3] > t.z0; }); if (!L.length) return;
    var g = t.ground && t.ground.geometry; if (!g || !g.index) return; var mx = t.x0 + 128, mz = t.z0 + 128;
    var D = g.attributes.aP.data.array, X = g.index.array, V = [], N = [], base = D.length / 6, i, j, H = [];
    L.forEach(function (c) { c.Q.forEach(function (q) { var P = q.slice(1).map(function (p) { return [(p[0] - mx) * 64, (p[1] - mz) * 64]; }), s = 0, n = P.length; for (var i = 0; i < n; i++) { var a = P[i], b = P[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } var xs = P.map(function (p) { return p[0]; }), zs = P.map(function (p) { return p[1]; }); H.push({ P: P, s: s > 0 ? 1 : -1, b: [Math.min.apply(0, xs), Math.min.apply(0, zs), Math.max.apply(0, xs), Math.max.apply(0, zs)] }); }); });
    function vert(p) { V.push(Math.round(p[0]), Math.round(p[1]), Math.round(p[2]), p[3], p[4], p[5]); return base + V.length / 6 - 1; }
    for (i = 0; i < X.length; i += 3) {
      var a = X[i] * 6, b = X[i + 1] * 6, c = X[i + 2] * 6, x0 = Math.min(D[a], D[b], D[c]), x1 = Math.max(D[a], D[b], D[c]), z0 = Math.min(D[a + 2], D[b + 2], D[c + 2]), z1 = Math.max(D[a + 2], D[b + 2], D[c + 2]), R = null;
      for (j = 0; j < H.length; j++) { var h = H[j]; if (x1 <= h.b[0] || x0 >= h.b[2] || z1 <= h.b[1] || z0 >= h.b[3]) continue; if (!R) R = [[a, b, c].map(function (o) { return [D[o], D[o + 1], D[o + 2], D[o + 3], D[o + 4], D[o + 5]]; })]; var W = []; R.forEach(function (P) { less(P, h.P, h.s, W); }); R = W; }
      if (!R) { N.push(X[i], X[i + 1], X[i + 2]); continue; } R.forEach(function (P) { var I = P.map(vert); for (var k = 1; k + 1 < I.length; k++) N.push(I[0], I[k], I[k + 1]); });
    }
    // the floor of those whose middle is in this tile
    L.forEach(function (c) { if (C.at(c.x, c.z) !== t) return; var MT = RP.Parks ? RP.Parks.MAT : {}, bal = MT.ballast ? MT.ballast[0] : 11, bed = MT.bed ? MT.bed[0] : 11; c.F.forEach(function (f) {
      var p = f.slice(1), u = [p[1][0] - p[0][0], p[1][2] - p[0][2], p[1][1] - p[0][1]], v = [p[2][0] - p[0][0], p[2][2] - p[0][2], p[2][1] - p[0][1]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]), up = n[1] > 0 ? 1 : -1, w = n.map(function (e) { return Math.round(e / l * up * 127); });
      var K = (f[0] === 'b' ? bal : f[0] === 'd' ? bed : KIND[f[0]]) * 256 + (c.turn || 0), I = p.map(function (e) { return vert([(e[0] - mx) * 64, e[2] * 64, (e[1] - mz) * 64, K, (w[0] & 255) | (w[1] & 255) << 8, w[2] & 255]); }); N.push(I[0], up > 0 ? I[1] : I[2], up > 0 ? I[2] : I[1]);
    }); });
    // a level piece that lies lower than the sidewalk beside it gets a curb there
    L.forEach(function (c) { c.Q.forEach(function (q) { var P = q.slice(1), n = P.length, i, k; if (q[0] !== 'r' || P.some(function (p) { return p[2] !== 0; })) return;
      for (i = 0; i < n; i++) { var a = P[i], b = P[(i + 1) % n], o = P[(i + 2) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l, s = (o[0] - a[0]) * -v + (o[1] - a[1]) * u > 0 ? 1 : -1, nx = -v * s, nz = u * s, m = Math.ceil(l / 0.5);   // (nx, nz: inward)
        for (k = 0; k < m; k++) { var x = a[0] + u * l * (k + 0.5) / m, z = a[1] + v * l * (k + 0.5) / m, X1 = x - nx * 0.4, Z1 = z - nz * 0.4; if (x < t.x0 || x >= t.x0 + 256 || z < t.z0 || z >= t.z0 + 256 || L.some(function (e) { return find(e, X1, Z1) !== null; }) || floor0(X1, Z1) < 0.1) continue;
          var K = 2 * 256, w0 = (Math.round(nx * 127) & 255), w1 = Math.round(nz * 127) & 255, I = [[k, 0], [k + 1, 0], [k + 1, 1], [k, 1]].map(function (e) { return vert([(a[0] + u * l * e[0] / m - mx) * 64, e[1] * 9.6, (a[1] + v * l * e[0] / m - mz) * 64, K, w0, w1]); }); if (s > 0) N.push(I[0], I[1], I[2], I[0], I[2], I[3]); else N.push(I[1], I[0], I[3], I[1], I[3], I[2]); } } }); });
    var n = base + V.length / 6, buf = new ArrayBuffer(n * 12), all = new Int16Array(buf); all.set(D); all.set(V, D.length); var bb = g.boundingBox.clone(); L.forEach(function (c) { bb.expandByPoint(new T.Vector3(c.b[0] - mx, -9, c.b[1] - mz)); bb.expandByPoint(new T.Vector3(c.b[2] - mx, 0, c.b[3] - mz)); });
    var m = RP.Ground.ground({ v: buf, i: n > 65535 ? new Uint32Array(N) : new Uint16Array(N), n: n }, bb); t.ground.geometry = m.geometry; g.dispose();
    // what the ground is there
    L.forEach(function (c) {
      var i0 = Math.max(0, Math.floor((c.b[0] - t.x0) * 2)), i1 = Math.min(511, Math.floor((c.b[2] - t.x0) * 2)), j0 = Math.max(0, Math.floor((c.b[1] - t.z0) * 2)), j1 = Math.min(511, Math.floor((c.b[3] - t.z0) * 2));
      for (var z = j0; z <= j1; z++) for (var x = i0; x <= i1; x++) if (t.kinds[z * 512 + x] !== 254 && find(c, t.x0 + (x + 0.5) / 2, t.z0 + (z + 0.5) / 2) !== null) t.kinds[z * 512 + x] = find.f[0] === 'r' ? 0 : find.f[0] === 'w' ? 1 : 11;
    });
  }
  // the paint of the streets over it goes: every line whose middle lies in the hole, or that would hang over it anywhere
  function paint(t) {
    var L = O.list.filter(function (c) { return c.b[0] < t.x0 + 256 && c.b[2] > t.x0 && c.b[1] < t.z0 + 256 && c.b[3] > t.z0; }); if (!L.length) return; var g = t.marks && t.marks.geometry; if (!g || !g.index) return; var D = g.attributes.aP.data.array, X = g.index.array, N = [], i, k, any = false, ox = t.x0 + 128, oz = t.z0 + 128;
    function over(x, z, deep) { return L.some(function (c) { var y = find(c, x, z); return y !== null && (!deep || y < -0.02); }); }
    for (i = 0; i < X.length; i += 6) {
      var x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, P = [], x = 0, z = 0; for (k = 0; k < 6; k++) { var v = X[i + k] * 8, a = D[v] / 64 + ox, b = D[v + 1] / 64 + oz; x += a / 6; z += b / 6; P.push([a, b]); x0 = Math.min(x0, a); x1 = Math.max(x1, a); z0 = Math.min(z0, b); z1 = Math.max(z1, b); }
      var gone = false; if (L.some(function (c) { return c.b[0] < x1 && c.b[2] > x0 && c.b[1] < z1 && c.b[3] > z0; })) { gone = over(x, z); var A = P[0], n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.5); for (k = 1; k < 6 && !gone; k++) for (var j = 0; j <= n && !gone; j++) gone = over(A[0] + (P[k][0] - A[0]) * j / n, A[1] + (P[k][1] - A[1]) * j / n, true); }
      if (gone) any = true; else for (k = 0; k < 6; k++) N.push(X[i + k]);
    }
    if (any) g.setIndex(new T.BufferAttribute(new X.constructor(N), 1));
  }
  C.on('tile', cut);

  // ------------------------------------------------------------------ the river stays out
  var lid = null, inn = false;
  function low(p) { return p.y < -0.4 && !!O.at(p.x, p.z, p.y); }
  RP.sys.add('cuts', { order: 12.9,
    init: function () {
      C.on('tile', paint);   // (here: after streets.js, which lays the paint anew)
      var P = [], X = []; function tri(a, b, d) { var n = P.length / 3; [a, b, d].forEach(function (p) { P.push(p[0], -0.4, p[1]); }); if ((b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]) > 0) X.push(n, n + 2, n + 1); else X.push(n, n + 1, n + 2); }
      O.list.forEach(function (c) { c.F.forEach(function (f) { tri(f[1], f[2], f[3]); }); c.U.forEach(function (f) { tri(f[1], f[2], f[3]); }); (c.lid || []).forEach(function (p) { for (var i = 2; i < p.length; i++) tri(p[0], p[i - 1], p[i]); }); });
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(X); lid = new T.Mesh(g, new T.MeshBasicMaterial({ colorWrite: false })); lid.name = 'cut lid'; lid.renderOrder = 1.5; lid.matrixAutoUpdate = false; RP.R.scene.add(lid);
    },
    clear: function () { down = UP; if (inn) { inn = false; RP.W.water = C.SEA; } },
    // (a car that is down there while you aren't doesn't drown either; you may be swimming only much further away)
    step: function () { var p = RP.G.player; down = p && p.pos && p.pos.y < -0.4 ? p.pos.y : UP; var on = false, i, V = RP.Vehicles && RP.Vehicles.list || []; if (p && p.pos) { on = low(p.pos); if (!on) for (i = 0; i < V.length && !on; i++) on = Math.abs(V[i].pos.x - p.pos.x) < 200 && Math.abs(V[i].pos.z - p.pos.z) < 200 && low(V[i].pos); } if (on === inn) return; inn = on; RP.W.water = on ? -1e9 : C.SEA; },
    frame: function () { var p = RP.R.camera.position; if (lid) lid.visible = O.list.some(function (c) { return Math.abs(p.x - c.x) < 900 && Math.abs(p.z - c.z) < 900; }); if (RP.Sea && RP.Sea.mesh) { var c = p.y < 0.6 && O.at(p.x, p.z, p.y), under = !!c && find(c, p.x, p.z, p.y) < -0.3;   // (from under the lid the river would show)
      if (under !== O.under) { O.under = under; RP.Sea.mesh.visible = !under; } } }
  });
})();
