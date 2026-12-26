/*
 * The paved walks along both rivers (RP.Riverside): lamps, benches that look at the water, bins, telescopes, life rings; further in planters, and trees
 * where the paving is wide. Parks' map data say where the paths and lawns are and what somebody has mapped there; this fills what nobody has.
 *
 * Found from the ground itself, tile by tile, once every park over a tile has written its ground into it (its classes come after the tile does): a paved
 * spot with the river 2 to 5 m off. A spot is [x, z, nx, nz, w]: 2.3 m in from the water's edge, (nx, nz) the way to the water, w how far the paving goes back.
 * Last a railing along what has none (rails). Nothing goes on a bicycle path, into a park's walls and things, a yard, a set or before a mission's place.
 */
(function () {
  'use strict';
  var C = RP.City, Y = RP.Yard, P = RP.Pool, U = RP.Riverside = { tiles: {}, busy: 0 }, PI = Math.PI, PAVED = { 3: 1, 5: 1, 6: 1, 9: 1 }, MS = 0.4;
  var CS = [], i0; for (i0 = 0; i0 < 12; i0++) CS.push(Math.cos(i0 * PI / 6), Math.sin(i0 * PI / 6));
  function hash(x, z) { var s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); }
  function kind(t, x, z) { var i = Math.floor((x - t.x0) * 2), j = Math.floor((z - t.z0) * 2); if (i < 0 || j < 0 || i > 511 || j > 511) return C.at(x, z) ? C.kind(x, z) : 0; return t.h[(j >> 1) * 256 + (i >> 1)] > 64 ? 254 : t.kinds[j * 512 + i]; }
  function parks(t) { var l = [], k, p, b; for (k in RP.Parks.by) { p = RP.Parks.by[k]; b = p.b; if (b[0] < t.x0 + 256 && b[2] > t.x0 && b[1] < t.z0 + 256 && b[3] > t.z0) l.push(p); } return l; }

  // a ladder down the bulkhead: its rails 0.3 m out from the wall (z = 0, the river at +z), bent over the top; y = 0 is the walk
  var mk = Y.make, YL = [0.62, 0.36, 0.03], RS = [0.10, 0.07, 0.05];
  mk.def('quayladder', [0, 1].map(function (d) { return function (g) { var i, n = d ? 3 : 6; [-0.24, 0.24].forEach(function (x) { mk.bar(g, [x, -3.4, 0.3], [x, 0.1, 0.3], 0.03, n, RS, 'dull'); mk.bar(g, [x, 0.1, 0.3], [x, 0.42, 0.16], 0.03, n, YL, 'paint'); mk.bar(g, [x, 0.42, 0.16], [x, 0.36, -0.3], 0.03, n, YL, 'paint'); mk.bar(g, [x, 0.36, -0.3], [x, 0, -0.4], 0.03, n, YL, 'paint'); [-0.35, -1.7].forEach(function (y) { mk.bar(g, [x, y, 0.3], [x, y, -0.45], 0.022, 3, RS, 'dull'); }); }); for (i = 0; i < 11; i++) mk.bar(g, [-0.24, -0.1 - i * 0.3, 0.3], [0.24, -0.1 - i * 0.3, 0.3], 0.018, d ? 3 : 5, i < 1 ? YL : RS, 'dull'); }; }), [30, 170], { rad: 2, cy: -1.4, cast: -1 });

  // ------------------------------------------------------------------ a tile's work, a little a frame
  function* plan(o) {
    var t = o.t, A = [], X, Z, i, k, n;
    for (Z = t.z0 + 1.5; Z < t.z0 + 256; Z += 3) {
      for (X = t.x0 + 1.5; X < t.x0 + 256; X += 3) {
        if (!PAVED[kind(t, X, Z)]) continue; var nx = 0, nz = 0, x, z, d, w; n = 0; for (i = 0; i < 24; i += 2) if (kind(t, X + CS[i] * 4, Z + CS[i + 1] * 4) === 255) { nx += CS[i]; nz += CS[i + 1]; n++; }
        if (!n || (d = Math.hypot(nx, nz)) < 0.3) continue; nx /= d; nz /= d; for (d = 0; d < 6 && kind(t, X + nx * d, Z + nz * d) !== 255; d += 0.5); x = X + nx * (d - 2.3); z = Z + nz * (d - 2.3);
        if (kind(t, x + nx * 1.2, z + nz * 1.2) === 255 || !PAVED[kind(t, x, z)]) continue; for (w = 0; w < 24 && PAVED[kind(t, x - nx * w, z - nz * w)]; w++); if (w >= 3) A.push([x, z, nx, nz, w]);
      } yield;
    }
    o.spots = A.length; if (A.length < 4) return;
    // what stands there: the tile's own things, the parks' (every one of them has a box to bump into), landmarks' walls
    var G = {}, W = [], put = function (x, z, r) { var k = Math.floor(x / 8) + '_' + Math.floor(z / 8); (G[k] = G[k] || []).push(x, z, r); };
    for (k in t.props) { if (+k > 16 && +k < 23) continue; var B = t.props[k]; for (i = 0; i < B.length; i += 6) put(B[i], B[i + 2], +k === 3 ? 2.2 : 0.7); } yield;
    var box = function (b) { if (b.y0 > 2.2 || b.y1 < 0.3 || b.x < t.x0 - 40 || b.x > t.x0 + 296 || b.z < t.z0 - 40 || b.z > t.z0 + 296) return; W.push([b.x, b.z, Math.cos(b.yaw || 0), Math.sin(b.yaw || 0), b.hx, b.hz]); };
    o.parks.forEach(function (p) { (p.cells || []).forEach(function (c) { c.b.forEach(box); }); }); yield;
    (RP.Landmarks ? RP.Landmarks.housesBy(t.x0 + 128, t.z0 + 128, 368) : []).forEach(function (l) { if (l.boxes && Math.abs(l.x - t.x0 - 128) < 260 && Math.abs(l.z - t.z0 - 128) < 260) l.boxes.forEach(box); }); yield;
    var KEEP = RP.Yards && RP.Yards.keep || [], L = o.L, S = o.S;
    function free(x, z, r) {
      if (x < t.x0 || z < t.z0 || x >= t.x0 + 256 || z >= t.z0 + 256) return false; var a, b, q, i, k, u, v; for (i = 0; i < 5; i++) { u = x + (i === 1 ? r : i === 2 ? -r : 0) * 0.8; v = z + (i === 3 ? r : i === 4 ? -r : 0) * 0.8; if (!PAVED[kind(t, u, v)]) return false; }
      for (i = 0; i < o.parks.length; i++) { q = o.parks[i]; k = q.mat && q.mat(x, z); if (k && !/^(conc|hexa|pave|setts|pale|blue|brick|dark|wood)$/.test(k)) return false; }   // (asph and yline: a bicycle path)
      if (Math.abs(C.floor(x, z) - 0.15) > 0.12) return false; a = Math.floor(x / 8); b = Math.floor(z / 8); for (u = -1; u < 2; u++) for (v = -1; v < 2; v++) { q = G[(a + u) + '_' + (b + v)]; if (q) for (i = 0; i < q.length; i += 3) if (Math.hypot(q[i] - x, q[i + 1] - z) < q[i + 2] + r) return false; }
      for (i = 0; i < W.length; i++) { q = W[i]; u = x - q[0]; v = z - q[1]; if (Math.abs(u) < 90 && Math.abs(v) < 90 && Math.abs(u * q[2] - v * q[3]) < q[4] + r && Math.abs(u * q[3] + v * q[2]) < q[5] + r) return false; }
      for (i = 0; i < KEEP.length; i += 2) if (Math.abs(KEEP[i] - x) < 5 + r && Math.abs(KEEP[i + 1] - z) < 5 + r) return false;
      if (RP.Yards && RP.Yards.at(x, z) || RP.Sets && RP.Sets.has(x, z, r + 1)) return false; u = RP.Roads && RP.Roads.deck ? RP.Roads.deck(x, z, 40) : null; return !(u != null && u > 2.5);
    }
    // one kind of thing along the edge: at least gap apart, back metres further in than the spot, off metres along; only where the paving is wide enough
    function* pass(what, gap, back, wide, r, off, share) {
      var Q = [], j, a, x, z, m; for (j = 0; j < A.length; j++) {
        if ((j & 15) === 15) yield; a = A[j]; if (a[4] < wide) continue; x = a[0] - a[2] * back - a[3] * off; z = a[1] - a[3] * back + a[2] * off; for (m = 0; m < Q.length; m += 2) if (Math.hypot(Q[m] - x, Q[m + 1] - z) < gap) break; if (m < Q.length || !free(x, z, r)) continue;
        Q.push(x, z); if (share && hash(x, z) > share) continue; put(x, z, r); PUT[what](L, S, x, z, Math.atan2(a[2], a[3]), o); o.put.push([what, x, z]);
      }
    }
    yield* pass('lamp', 24, 0.2, 3, 0.5, 0); yield* pass('ring', 75, -0.9, 3, 0.5, 0); yield* pass('ladder', 58, -1.3, 3, 0.5, 9); yield* pass('viewer', 64, -0.7, 5, 0.5, 2); yield* pass('bin', 34, 0.3, 4, 0.5, 1.2); yield* pass('bench', 6.5, 0, 5, 1.0, 0, 0.86);
    yield* pass('lamp', 26, 8.5, 13, 0.5, 5); yield* pass('tree', 11, 9.5, 15, 1.3, 0); yield* pass('planter', 13, 7, 11, 1.4, 0); yield* pass('bench', 8, 11.8, 17, 1.0, 0, 0.7);
    yield* pass('tree', 12, 18.5, 23, 1.3, 5); yield* pass('lamp', 28, 16, 21, 0.5, 0);   // (a second row on the widest squares)
    yield* rails(o, W, KEEP);
  }
  // the railing: along every paved edge that has none. The water's line is followed round the half-metre cells, straightened, and moved 1.15 m in (a swimmer climbing out needs 0.75 m of ledge outside it, and the line may be 0.3 m off);
  // open at the ladders, moorings, sets, yards and missions' places
  var WALK = { 1: 1, 3: 1, 5: 1, 6: 1, 7: 1, 9: 1, 17: 1 }, IN = 1.15;
  function straight(Q, tol) {   // (Douglas-Peucker on x, z, x, z ...)
    var n = Q.length / 2, keep = new Uint8Array(n), st = [0, n - 1], out = [], i; keep[0] = keep[n - 1] = 1;
    while (st.length) { var b = st.pop(), a = st.pop(), dx = Q[b * 2] - Q[a * 2], dz = Q[b * 2 + 1] - Q[a * 2 + 1], l = Math.hypot(dx, dz), m = tol, at = -1; for (i = a + 1; i < b; i++) { var u = Q[i * 2] - Q[a * 2], v = Q[i * 2 + 1] - Q[a * 2 + 1], d = l < 0.01 ? Math.hypot(u, v) : Math.abs(u * dz - v * dx) / l; if (d > m) { m = d; at = i; } } if (at > 0) { keep[at] = 1; st.push(a, at, at, b); } }
    for (i = 0; i < n; i++) if (keep[i]) out.push(Q[i * 2], Q[i * 2 + 1]); return out;
  }
  function* rails(o, W, KEEP) {
    var t = o.t, L = o.L, S = o.S, E = {}, N = 513, i, j, k, q, open = [], T = [], R = [];
    function wet(i, j) { return i < 0 || j < 0 || i > 511 || j > 511 ? kind(t, t.x0 + (i + 0.5) / 2, t.z0 + (j + 0.5) / 2) === 255 : t.kinds[j * 512 + i] === 255; }
    function edge(a, b, c, d) { (E[b * N + a] = E[b * N + a] || []).push(d * N + c); }
    for (j = 0; j < 512; j++) { if ((j & 7) === 7) yield; for (i = 0; i < 512; i++) { k = t.kinds[j * 512 + i]; if (k >= 254) continue; if (wet(i, j - 1)) edge(i, j, i + 1, j); if (wet(i + 1, j)) edge(i + 1, j, i + 1, j + 1); if (wet(i, j + 1)) edge(i + 1, j + 1, i, j + 1); if (wet(i - 1, j)) edge(i, j + 1, i, j); } }
    o.put.forEach(function (p) { if (p[0] === 'ladder') open.push(p[1], p[2], 1.9); }); (RP.Boats && RP.Boats.AT || []).forEach(function (p) { open.push(p[0], p[1], 3.8); }); for (i = 0; i < KEEP.length; i += 2) open.push(KEEP[i], KEEP[i + 1], 5);
    W.forEach(function (b) { var th = Math.min(b[4], b[5]) < 0.2 && Math.max(b[4], b[5]) > 0.7; if (Math.abs(b[0] - t.x0 - 128) < 170 && Math.abs(b[1] - t.z0 - 128) < 170) (th ? T : R).push(b); }); yield;
    function hit(B, x, z, r) { for (var i = 0; i < B.length; i++) { var q = B[i], u = x - q[0], v = z - q[1]; if (Math.abs(u) < 90 && Math.abs(v) < 90 && Math.abs(u * q[2] - v * q[3]) < q[4] + r && Math.abs(u * q[3] + v * q[2]) < q[5] + r) return true; } return false; }
    function ok(x, z, nx, nz) {   // (nx, nz: inland)
      for (var i = 0; i < 4; i++) if (!WALK[kind(t, x + nx * i * 0.8, z + nz * i * 0.8)]) return false; if (Math.abs(C.floor(x, z) - 0.15) > 0.12 || kind(t, x - nx * 2.6, z - nz * 2.6) !== 255) return false;
      for (i = 0; i < open.length; i += 3) if (Math.hypot(open[i] - x, open[i + 1] - z) < open[i + 2]) return false; if (hit(T, x, z, 2.4) || hit(R, x, z, 0.3)) return false; return !(RP.Yards && RP.Yards.at(x, z) || RP.Sets && RP.Sets.has(x, z, 1.5));
    }
    // chains: those with a beginning first, then the rings
    var into = {}, heads = []; for (k in E) E[k].forEach(function (e) { into[e] = (into[e] || 0) + 1; }); yield; for (k in E) if (!into[k] || into[k] < E[k].length) heads.unshift(+k); else heads.push(+k); heads.sort(function (a, b) { return (into[a] ? 1 : 0) - (into[b] ? 1 : 0); }); yield;
    for (var h = 0; h < heads.length; h++) {
      if (!E[heads[h]] || !E[heads[h]].length) continue; var Q = [], at = heads[h]; Q.push(at % N, Math.floor(at / N)); while (E[at] && E[at].length) { at = E[at].pop(); Q.push(at % N, Math.floor(at / N)); } if (Q.length < 20) continue; yield;
      for (i = 0; i < Q.length; i += 2) { Q[i] = t.x0 + Q[i] / 2; Q[i + 1] = t.z0 + Q[i + 1] / 2; } Q = straight(Q, 0.62); var n = Q.length / 2, M = [], run = [], ring = Math.hypot(Q[0] - Q[n * 2 - 2], Q[1] - Q[n * 2 - 1]) < 0.1; yield;
      for (i = 0; i < n - 1; i++) { var dx = Q[i * 2 + 2] - Q[i * 2], dz = Q[i * 2 + 3] - Q[i * 2 + 1], l = Math.hypot(dx, dz) || 1; M.push(-dz / l, dx / l); }
      var V = []; for (i = 0; i < n; i++) { var a = i ? i - 1 : ring ? n - 2 : 0, b = i < n - 1 ? i : ring ? 0 : n - 2, mx = M[a * 2] + M[b * 2], mz = M[a * 2 + 1] + M[b * 2 + 1], f = 2 * IN / Math.max(0.7, mx * mx + mz * mz); V.push(Q[i * 2] + mx * f, Q[i * 2 + 1] + mz * f); }
      for (i = 0; i < n - 1; i++) {
        var x0 = V[i * 2], z0 = V[i * 2 + 1], ex = V[i * 2 + 2] - x0, ez = V[i * 2 + 3] - z0, len = Math.hypot(ex, ez), nx = M[i * 2], nz = M[i * 2 + 1]; if (len < 0.35 || ex * nz - ez * nx < 0) { continue; } var m = Math.max(1, Math.round(len / 2)), first = -1; yield;
        for (j = 0; j <= m; j++) { var good = j < m && ok(x0 + ex * (j + 0.5) / m, z0 + ez * (j + 0.5) / m, nx, nz) && ok(x0 + ex * (j + 0.05) / m, z0 + ez * (j + 0.05) / m, nx, nz) && ok(x0 + ex * (j + 0.95) / m, z0 + ez * (j + 0.95) / m, nx, nz); if (good && first < 0) first = j; if (!good && first >= 0) { run.push([x0 + ex * first / m, z0 + ez * first / m, x0 + ex * j / m, z0 + ez * j / m, j - first]); first = -1; } }
      }
      // (a scrap that joins nothing is left out)
      run.forEach(function (r, i) { var l = Math.hypot(r[2] - r[0], r[3] - r[1]), p = run[i - 1], w = run[i + 1], joined = p && Math.hypot(p[2] - r[0], p[3] - r[1]) < 0.8 || w && Math.hypot(w[0] - r[2], w[1] - r[3]) < 0.8, yaw = Math.atan2(-(r[3] - r[1]), r[2] - r[0]); if (l < 3.5 && !joined || l < 0.35) return;
        for (var j = 0; j < r[4]; j++) S.add('pkrail', r[0] + (r[2] - r[0]) * (j + 0.5) / r[4], 0.15, r[1] + (r[3] - r[1]) * (j + 0.5) / r[4], yaw, l / r[4] / 2, 1); L.solid({ x: (r[0] + r[2]) / 2, z: (r[1] + r[3]) / 2, yaw: yaw, hx: l / 2, hz: 0.04, y0: -0.3, y1: 1.1, mat: 'metal', see: true, kind: 'rail' }); o.put.push(['rail', (r[0] + r[2]) / 2, (r[1] + r[3]) / 2, yaw, l]); });
    }
  }
  function add(L, S, m, x, z, yaw, s, hx, hz, h, mat) { S.add(m, x, 0.15, z, yaw, s); L.solid({ x: x, z: z, hx: hx, hz: hz, y1: h, yaw: yaw, mat: mat, see: h > 2 }); }
  var TREES = ['plane', 'locust', 'oak', 'cherry', 'locust'], PUT = {
    lamp: function (L, S, x, z, yaw, o) { add(L, S, 'parklamp', x, z, yaw, 1, 0.12, 0.12, 3, 'metal'); o.lamps.push(x, 3.25, z, 2); },
    bin: function (L, S, x, z, yaw) { add(L, S, 'basket', x, z, 0, 1, 0.28, 0.28, 0.86, 'metal'); },
    bench: function (L, S, x, z, yaw, o) { add(L, S, 'parkbench', x, z, yaw, 0.9, 1.02, 0.27, 0.6, 'wood'); var p = RP.Parks.at(x, z); if (p && p.seats) p.seats.push([x, 0.15, z, yaw]); },
    tree: function (L, S, x, z) { var k = TREES[Math.floor(hash(x, z) * 5)], H = RP.Flora.KIND[k].H * (0.42 + hash(z, x) * 0.3); L.add('pzpit', x, z, 0); RP.Flora.addTree(S, k, x, 0.13, z, hash(x + 1, z) * 6.28, H); L.solid({ x: x, z: z, hx: 0.013 * H, hz: 0.013 * H, y1: 3.2, mat: 'wood', cover: true }); },
    ladder: function (L, S, x, z, yaw) { x += Math.sin(yaw) * 0.95; z += Math.cos(yaw) * 0.95; L.add('quayladder', x, z, yaw, { y: 0.15 - C.floor(x, z), solid: false }); },
    ring: function (L, S, x, z, yaw) { L.add('ring', x, z, yaw + PI); }, viewer: function (L, S, x, z, yaw) { L.add('viewer', x, z, yaw); },
    planter: function (L, S, x, z, yaw) { var c = Math.cos(yaw), s = Math.sin(yaw); L.add('planter', x, z, yaw, { s: 1.05 }); L.add('bush', x - c * 0.6, z + s * 0.6, x, { y: 0.3, s: 0.75 }); L.add('bedYellow', x + c * 0.5, z - s * 0.5, z, { y: 0.3, s: 0.7 }); }
  };
  // the lamps join what the night lights in the tile (night.js: x, z, dx, dz, reach, height, radius, foot, color, seed), as the parks' do, once it has asked
  function light(o) { var N = o.t.night, l = o.lamps, i; if (!N || !N.lamps) return; var A = new Float32Array(N.lamps.length + l.length / 4 * 12); A.set(N.lamps); for (i = 0; i < l.length; i += 4) A.set([l[i], l[i + 2], 0, 1, 0, 3.2, 13, 0.15, 0.62, 0.45, 0.27, hash(l[i], l[i + 2]) * 0.98], N.lamps.length + i * 3); N.lamps = A; o.lamps = []; if (RP.Night.stale) RP.Night.stale(); }

  function frame() {
    var k, o, best = null, bd = 1e9, f = RP.G.focus || RP.R.camera.position, t0 = performance.now(); if (!RP.Parks || !P.ready) return;
    for (k in U.tiles) {
      o = U.tiles[k]; if (o.done) { if (o.lamps.length) light(o); continue; } var d = Math.hypot(o.t.x0 + 128 - f.x, o.t.z0 + 128 - f.z); if (d > bd) continue; o.parks = o.parks || parks(o.t);
      if (o.parks.some(function (p) { return p.state < 6; }) || RP.Yards && RP.Yards.tiles[k] && !RP.Yards.tiles[k].done) continue; bd = d; best = o;   // (a park too far off to be there yet: later)
    }
    if (!(o = best)) { U.busy = 0; return; } U.busy = 1; if (!o.job) o.job = plan(o); var end = t0 + (RP.Yards.fast ? 60 : MS), r; do { try { r = o.job.next(); } catch (e) { console.error('riverside', e); r = { done: true }; } } while (!r.done && performance.now() < end);
    if (r.done) { o.done = true; o.job = null; if (o.put.length) { o.L.done(); if (o.S.n) P.put('river ' + o.t.k, o.S); if (o.t.near) o.L.near(true); } } o.ms += performance.now() - t0; o.worst = Math.max(o.worst, performance.now() - t0);
  }
  C.on('tile', function (t) {
    if (U.tiles[t.k]) return; var i, wet = 0, dry = 0; for (i = 128; i < t.kinds.length; i += 1061) if (t.kinds[i] === 255) wet++; else dry++; if (wet < 3 || !dry) return;
    U.tiles[t.k] = { t: t, L: Y.lot('river ' + t.k, { x: 0, z: 0, passing: true }), S: P.set(), put: [], lamps: [], ms: 0, worst: 0, done: false };
  });
  C.on('drop', function (t) { var o = U.tiles[t.k]; if (!o) return; if (o.done && o.put.length) { o.L.drop(); if (o.S.n) P.drop('river ' + t.k); } delete U.tiles[t.k]; });
  ['near', 'far'].forEach(function (w) { C.on(w, function (t) { var o = U.tiles[t.k]; if (o && o.done && o.put.length) o.L.near(w === 'near'); }); });
  RP.sys.add('riverside', { order: 43, frame: frame });
})();
