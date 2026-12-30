/*
 * What grows in the middle of the avenues (RP.Medians): the strips of lawn between two roadways, planted the way each one is. Called by
 * trees.js for every tile; what it plants is drawn with the trees, so it costs no draw call of its own. A strip near a tile's edge can't be
 * seen whole until the tile next door is in: then the tile is planted again (step), one at a time.
 *
 *   RP.Medians.put(t)        plants the strips that lie in tile t, and has its neighbours done again where they missed it
 *   RP.Medians.tile(t, S)    the same into a set of your own
 *   RP.Medians.strips(t)     what it found: [{ name, run: [[x, z, half the width, metres from this end, metres to the other], ...], ux, uz }]
 *
 * A strip is found from the ground itself: from the middle of a roadway look left, over a curb, across grass, to road again. Nothing is
 * drawn by hand, so it always fits the curbs. STYLE says what is planted where; an avenue without a line gets the plain one.
 */
(function () {
  'use strict';
  var P = RP.Pool, F = RP.Flora, M = RP.M, hh = F.hash, D = RP.Medians = {}, STEP = 0.6;
  // flowers: colours a block may have · edge: 'hedge' clipped, 'rail' low iron · fill: what covers the middle · bench: at the ends, facing along
  var STYLE = D.STYLE = {
    'Park Av': { flowers: ['bedPink', 'bedYellow', 'bedRed', 'bedWhite'], edge: 'hedge', fill: 'flowers' },
    'Broadway': { edge: 'rail', fill: 'shrubs', bench: true }, 'Allen St': { edge: 'rail', fill: 'shrubs' }, 'Pike St': { edge: 'rail', fill: 'shrubs' }, 'Delancey St': { fill: 'shrubs' }, 'E Houston St': { fill: 'shrubs', wall: true }, 'W Houston St': { fill: 'shrubs', wall: true },
    'West St': { fill: 'thicket' }, '12 Av': { fill: 'thicket' }, '11 Av': { fill: 'thicket' }
  }, PLAIN = { fill: 'shrubs' };

  // one piece of clipped hedge, 1.2 m long (x), 0.5 wide, 0.6 high: a dark heart with leaves on its top and sides (the heart is bark to the shader: light shines through what it takes for a leaf, the more the darker it is)
  function hedge(l) {
    var g = new P.Geo(), R = M.rng(91), L = 0.6, W = 0.22, H = 0.56, far = l === 2, c = far ? [0.05, 0.085, 0.028] : [0.034, 0.058, 0.02], n = [0, 0, 0], s = [0.105, 0.2][l] || 0;
    function side(a, b, d, e, nx, ny, nz, m) { g.q(g.v(a[0], a[1], a[2], nx, ny, nz, c, m, 0, 0, P.LAYER.bgrey, 'bark'), g.v(b[0], b[1], b[2], nx, ny, nz, c, m, 1, 0, P.LAYER.bgrey, 'bark'), g.v(d[0], d[1], d[2], nx, ny, nz, c, m, 1, 1, P.LAYER.bgrey, 'bark'), g.v(e[0], e[1], e[2], nx, ny, nz, c, m, 0, 1, P.LAYER.bgrey, 'bark')); }
    var w = far ? W + 0.04 : W - 0.03, h = far ? H + 0.03 : H - 0.03; side([-L, h, w], [L, h, w], [L, h, -w], [-L, h, -w], 0, 1, 0, 1.15); side([-L, 0, w], [L, 0, w], [L, h, w], [-L, h, w], 0, 0.25, 1, 0.8); side([L, 0, -w], [-L, 0, -w], [-L, h, -w], [L, h, -w], 0, 0.25, -1, 0.8); side([L, 0, w], [L, 0, -w], [L, h, -w], [L, h, w], 1, 0.25, 0, 0.8); side([-L, 0, -w], [-L, 0, w], [-L, h, w], [-L, h, -w], -1, 0.25, 0, 0.8); if (far) return g;
    function card(x, y, z, nx, ny, nz) {
      nx += (R() - 0.5) * 0.9; ny += (R() - 0.5) * 0.9; nz += (R() - 0.5) * 0.9; var q = Math.hypot(nx, ny, nz); nx /= q; ny /= q; nz /= q; var ax = nz, az = -nx, al = Math.hypot(ax, az); if (al < 0.05) { ax = 1; az = 0; al = 1; } ax /= al; az /= al; var bx = ny * az, by = nz * ax - nx * az, bz = -ny * ax, a = R() * 6.28, ca = Math.cos(a) * s, sa = Math.sin(a) * s, id = [], v = Math.min(1, 0.35 + y / H * 0.75), m = 0.8 + R() * 0.4;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (k) { var u = k[0] * ca - k[1] * sa, t = k[0] * sa + k[1] * ca; id.push(g.v(x + ax * u + bx * t, Math.max(0.01, y + by * t), z + az * u + bz * t, nx * 0.7, ny * 0.5 + 0.45, nz * 0.7, [0.5 + v * 0.9, 0.54 + v * 0.84, 0.48 + v * 0.72], m, 0.5 + k[0] * 0.49, 0.5 + k[1] * 0.49, P.LAYER.box, 'leaf', 0.3)); }); g.q(id[0], id[1], id[2], id[3]);
    }
    var st = s * 1.25, x, y, z; for (x = -L + st / 2; x < L; x += st) { for (z = -W + st / 2; z < W + 0.02; z += st) card(x + (R() - 0.5) * st * 0.6, H - 0.02 + (R() - 0.5) * 0.03, z + (R() - 0.5) * st * 0.5, 0, 1, 0); for (y = st * 0.45; y < H; y += st) { card(x + (R() - 0.5) * st * 0.6, y, W, 0, 0, 1); card(x + (R() - 0.5) * st * 0.6, y, -W, 0, 0, -1); } }
    for (y = st * 0.45; y < H; y += st) for (z = -W / 2; z < W; z += W) { card(L, y, z, 1, 0, 0); card(-L, y, z, -1, 0, 0); } return g;
  }
  D.jobs = function () {
    var k = RP.R.qname === 'high' ? 1.5 : RP.R.qname === 'low' ? 0.6 : 1;
    return [function () { P.model('hedge', { levels: [0, 1, 2].map(function (l) { return [[P.leaf, hedge(l)]]; }), lines: [9 * k, 30 * k, 190 * k], rad: 0.8, cy: 0.3, cast: 2 }); }];
  };

  // ------------------------------------------------------------------ where the strips are
  D.strips = function (t) {
    var R = RP.Roads, C = RP.City, out = [], x0 = t.x0, z0 = t.z0, i, seen = {};
    t.midCut = null; function kd(x, z) { var k = C.kind(x, z); if (k === 255 && x > x0 - 9 && x < x0 + 265 && z > z0 - 9 && z < z0 + 265) (t.midCut = t.midCut || {})[Math.floor(x / 256) + '_' + Math.floor(z / 256)] = 1; return k; }
    for (i = 0; i < R.E.length; i++) {
      var e = R.E[i], A = R.N[e.a], B = R.N[e.b]; if (Math.max(A.x, B.x) < x0 - 30 || Math.min(A.x, B.x) > x0 + 286 || Math.max(A.z, B.z) < z0 - 30 || Math.min(A.z, B.z) > z0 + 286) continue;
      var fw = e.f.length && !e.r.length ? 1 : e.r.length && !e.f.length ? -1 : 0; if (!fw || /Transverse/.test(e.name)) continue; var run = null, S = null, s, o = { x: 0, y: 0, z: 0 };
      for (s = 0; s <= e.L; s += STEP) {
        var p = R.at(e, s, 0, {}), q = R.at(e, Math.min(e.L, s + 0.5), 0, {}), w = R.at(e, Math.max(0, s - 0.5), 0, {}), ux = q.x - w.x, uz = q.z - w.z, l = Math.hypot(ux, uz) || 1; ux = ux / l * fw; uz = uz / l * fw;
        var lx = uz, lz = -ux, d, a = -1, b = -1, k = 0, cut = false;   // (left of the way it drives)
        if (uz < -0.35 || Math.abs(uz) <= 0.35 && ux > 0) for (d = 0; d < 19; d += 0.25) { k = kd(p.x + lx * d, p.z + lz * d); if (k === 255) { cut = true; break; } if (a < 0) { if (k === 4) a = d; else if (k !== 0 && k !== 2 && k !== 8) break; else if (d > 11) break; } else if (k !== 4) { b = d; break; } }
        var ok = false; if (b > a && a >= 0 && b - a > 0.7) { for (d = b; d < b + 6; d += 0.25) { k = kd(p.x + lx * d, p.z + lz * d); if (k === 0) { ok = true; break; } if (k !== 2 && k !== 8) break; } }
        if (ok && RP.Parks && RP.Parks.at && RP.Parks.at(p.x + lx * (a + b) / 2, p.z + lz * (a + b) / 2)) ok = false;
        if (!ok) { if (run) { run.open1 = cut; run = null; } S = cut; continue; }
        var m = (a + b) / 2 - 0.125, x = p.x + lx * m, z = p.z + lz * m, key = Math.round(x / 1.2) + '_' + Math.round(z / 1.2); if (seen[key] && seen[key] !== e) continue; seen[key] = e;
        if (!run) { run = { name: e.name, run: [], open0: !!S, open1: false, s0: s, s1: s, L: e.L, ux: ux, uz: uz }; out.push(run); } run.s1 = s; run.run.push([x, z, (b - a) / 2, 0, 0, ux, uz]);
      }
    }
    out = out.filter(function (r) { return r.run.length > 5; });
    out.forEach(function (r) { // (a tile next door that isn't in yet: then the strip ends as far from its junction as it does at the other end, so the same flowers come up whatever came first)
      var n = r.run.length, g0 = r.open0 ? (r.open1 ? 9 : r.L - r.s1) : r.s0, g1 = r.open1 ? (r.open0 ? 9 : r.s0) : r.L - r.s1; r.run.forEach(function (q, j) { q[3] = r.s0 + j * STEP - g0; q[4] = r.L - r.s0 - j * STEP - g1; }); }); return out;
  };

  // Houston Street: a low concrete wall round every bed, some lengths of it painted over; its ends paved, with a bench, and two bell bollards at the very tip
  var NOSE = 3.7; function walled(r, add) {
    var Q = r.run, n = Q.length, e = [[], []], j, k, s; function mean(j, h) { var a = 0, m = 0, k; for (k = Math.max(0, j - 5); k <= Math.min(n - 1, j + 5); k++) { a += Q[k][h]; m++; } return a / m; }
    for (j = 0; j < n; j++) { var q = Q[j], end = Math.min(q[3], q[4]), w = end < 4.2 ? q[2] : mean(j, 2), lx = q[6], lz = -q[5], yaw = Math.atan2(-q[6], q[5]);
      if (Math.abs(end - 1.3) < 0.3 && !r['tip' + (q[3] < q[4])]) { r['tip' + (q[3] < q[4])] = 1; if (w > 1.05) { add('bell', q[0] + lx * (w - 0.6), q[1] + lz * (w - 0.6), 0, 1); add('bell', q[0] - lx * (w - 0.6), q[1] - lz * (w - 0.6), 0, 1); } else add('bell', q[0], q[1], 0, 1); }
      if (w > 1.35 && Math.abs(end - 3.05) < 0.31 && !r['seat' + (q[3] < q[4])]) { r['seat' + (q[3] < q[4])] = 1; var out = q[3] < q[4] ? -1 : 1; add('parkbench', q[0], q[1], Math.atan2(q[5] * out, q[6] * out), 0.95); }
      if (Math.abs(end - NOSE - 0.2) < 0.31 && !r['shut' + (q[3] < q[4])]) { r['shut' + (q[3] < q[4])] = 1; var h = Math.max(1, Math.ceil((2 * w - 0.5) / 2.4)), l = 2 * w - 0.5; if (l > 1.6) for (k = 0; k < h; k++) add('lowwall', q[0] + lx * ((k + 0.5) / h - 0.5) * l, q[1] + lz * ((k + 0.5) / h - 0.5) * l, yaw + Math.PI / 2, Math.min(1, l / h / 2.45), 1, null, 1); }
      if (end >= NOSE) { var o = w - 0.17; [1, -1].forEach(function (s, i) { e[i].push([q[0] + lx * s * o, q[1] + lz * s * o, q[0], q[1]]); }); }
    }
    // the paving, in rows from the tip inwards, each from curb to curb
    [[Q[0], -1, r.open0], [Q[n - 1], 1, r.open1]].forEach(function (E) {
      if (E[2]) return; var q = E[0], ux = q[5] * E[1], uz = q[6] * E[1], lx = uz, lz = -ux, d, K = RP.City.kind; for (d = -NOSE; d < 5; d += 0.3) {
        var x = q[0] + ux * d, z = q[1] + uz * d, w = [0, 0]; if (K(x, z) !== 4) { if (d > 0) break; continue; } [-1, 1].forEach(function (s, i) { while (w[i] < 5 && K(x + lx * s * (w[i] + 0.1), z + lz * s * (w[i] + 0.1)) === 4) w[i] += 0.1; }); var l = w[0] + w[1] + 0.4, m = (w[1] - w[0]) / 2, b = 0; if (l < 0.3) continue; while (b < 3 && [2.4, 1.2, 0.6][b] > l) b++; var W = [2.4, 1.2, 0.6, 0.3][b], c = Math.ceil(l / W - 0.01);
        for (var k = 0; k < c; k++) { var o = m + (c > 1 ? (l - W) * (k / (c - 1) - 0.5) : 0); add('nosepave' + b, x + lx * o, z + lz * o, Math.atan2(-lz, lx), 1, 1, null, 1); }
      }
    });
    e.forEach(function (P, i) { for (j = 0; j + 1 < P.length; j += 4) { var a = P[Math.min(j, P.length - 5)], b = P[Math.min(j + 4, P.length - 1)]; if (!a || !b) return; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 3.2) continue; var x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, u = hh(x, z, 50); add('lowwall', x, z, Math.atan2(a[1] - b[1], b[0] - a[0]), 1, 1, u < 0.22 ? RP.Pool.tint(0.62, 0.63, 0.65) : u < 0.4 ? RP.Pool.tint(1.18, 1.18, 1.16) : null, 1); } });
  }

  // ------------------------------------------------------------------ what is planted
  var late = [], wait = 0;
  D.put = function (t) {
    var S = P.set(), T = RP.City.tiles, k; D.tile(t, S); if (S.n) P.put('mid ' + t.k, S); else P.drop('mid ' + t.k); if (t.near && RP.Props.again) RP.Props.again(t);
    for (k in T) if (T[k].midCut && T[k].midCut[t.k] && late.indexOf(k) < 0) { late.push(k); wait = 0.4; }
  };
  D.step = function (dt) { if (!late.length || (wait -= dt) > 0) return; var t = RP.City.tiles[late.shift()]; wait = 0.1; if (t) D.put(t); };
  D.tile = function (t, S) {
    t.midCut = null; if (!RP.Roads.E.length) return; var t0 = performance.now(), T = t.props[0] || [], tr = [], n = 0, i, x1 = t.x0 + 256, z1 = t.z0 + 256; for (i = 0; i < T.length; i += 6) if (RP.City.kind(T[i], T[i + 2]) === 4) tr.push([T[i], T[i + 2]]);
    function add(m, x, z, yaw, s, sy, tint, free) { if (x < t.x0 || x >= x1 || z < t.z0 || z >= z1) return; if (!free) for (var j = 0; j < tr.length; j++) if (Math.abs(tr[j][0] - x) < 0.45 && Math.abs(tr[j][1] - z) < 0.45) return; if (!free && RP.City.kind(x, z) !== 4 || RP.Highway && RP.Highway.walk(x, z, 0.75)) return; S.add(m, x, 0.15, z, yaw, s || 1, sy || s || 1, tint); n++; }
    D.strips(t).forEach(function (r) {
      var K = STYLE[r.name] || PLAIN, a = r.run[0], z = r.run[r.run.length - 1], h0 = hh(Math.round(a[0] / 40), Math.round(a[1] / 40), 3), c0 = K.flowers && K.flowers[Math.floor(h0 * K.flowers.length)], c1 = K.flowers && K.flowers[(Math.floor(h0 * K.flowers.length) + 1) % K.flowers.length];
      if (K.wall) walled(r, add);
      r.run.forEach(function (q, j) {
        var x = q[0], zz = q[1], w = q[2], e = Math.min(q[3], q[4]), ux = q[5], uz = q[6], lx = uz, lz = -ux, yaw = Math.atan2(-uz, ux), k;
        function at(m, o, s, y, tint, along) { add(m, x + lx * o + ux * (along || 0), zz + lz * o + uz * (along || 0), y == null ? yaw : y, s, null, tint); }
        var u = hh(x, zz, 1), v = hh(x, zz, 2);
        if (e < 1.4 || K.wall && e < 4.4) return;
        if (K.edge && w > 1.3 && j % 2 === 0 && e > 2.6) { if (K.edge === 'hedge') { at('hedge', w - 0.42, 1); at('hedge', 0.42 - w, 1); } else if (P.id.pklowrail != null && j % 4 === 0 && e > 3.4) { at('pklowrail', w - 0.2, 0.62 * 1.94, yaw); at('pklowrail', 0.2 - w, 0.62 * 1.94, yaw); } }
        if (K.edge === 'hedge' && w > 1.3 && e >= 2 && e < 2.6) for (k = -w + 0.9; k < w - 0.6; k += 1.15) at('hedge', k, 1, yaw + Math.PI / 2);
        if (K.fill === 'flowers') {
          if (e < 3.1 || j % 2) return; var end = e < 13, rows = end ? Math.floor((w - 0.75) / 0.42) : 1;   // the ends full, a border along the hedge between
          if (end) for (k = -rows; k <= rows; k++) at((e > 6 && e < 9.5) || Math.abs(k) === rows ? c1 : c0, k * 0.42, 1.02 + 0.2 * u, yaw + (hh(x, zz, 20 + k) - 0.5) * 0.5); else { at(c0, w - 0.98, 0.95 + 0.2 * u); at(c0, 0.98 - w, 0.95 + 0.2 * v); if (w > 2) { at(c1, w - 1.36, 0.9 + 0.2 * v); at(c1, 1.36 - w, 0.9 + 0.2 * u); } }
        } else if (K.fill === 'thicket') {   // the highway along the Hudson: shrubs shoulder to shoulder behind the stone walls, ground cover between them, hardly any lawn
          if (j % 2) return; var in2 = w - 0.65, m2 = Math.max(1, Math.round(in2 * 2 / 1.05)), low = Math.sin(j * 0.05 + h0 * 9) + Math.sin(j * 0.021 + h0 * 5); if (in2 < 0.3) { at('ivybed', 0, 1.2); return; }
          for (k = 0; k < m2; k++) { var o2 = m2 < 2 ? 0 : -in2 + in2 * 2 * k / (m2 - 1), g2 = hh(x + k, zz, 40), h2 = hh(x, zz + k, 41); if (low > 0.9 || (j / 2 + k) % 2) at(g2 < 0.86 ? 'ivybed' : 'fern', o2 + (h2 - 0.5) * 0.4, g2 < 0.86 ? 1.75 + 0.45 * h2 : 1.2, yaw + g2 * 3); else at(g2 < 0.72 ? 'bush' : 'box', o2 + (h2 - 0.5) * 0.4, 0.6 + 0.5 * hh(x + k, zz, 42), g2 * 16, null, (h2 - 0.5) * 0.5); }
        } else if (K.fill === 'meadow') {
          if (w < 0.9) { if (j % 2 === 0) at('ivybed', 0, 1); return; } var big = Math.sin(j * 0.11 + h0 * 6) + Math.sin(j * 0.047 + h0 * 11);   // drifts of tall grass, bushes between them, open lawn
          if (big > 0.35) { for (k = -1; k < 2; k++) if (hh(x, zz, 30 + k) < 0.75) at(P.id.tall != null ? 'tall' : 'tuft', k * (w - 0.7) * 0.75 + (u - 0.5) * 0.5, 0.75 + 0.5 * hh(x, zz, 34 + k), u * 6.3); } else if (big < -0.6 && u < 0.4) at('bush', (v - 0.5) * 2 * (w - 0.9), 0.45 + 0.5 * hh(x, zz, 4), u * 16); else if (big < -0.35 && j % 2 === 0) at('bedYellow', (v - 0.5) * w, 1, u * 6.3);
        } else {
          if (j % 2) return; if (w < 0.95) { at(u < 0.7 ? 'ivybed' : 'tuft', 0, 1, null); return; } var in1 = w - 0.6;
          if (K.bench && w > 2.2 && e > 4.6 && e < 5.8) { at('parkbench', w - 1.2, 0.9, Math.atan2(-lx, -lz)); at('parkbench', 1.2 - w, 0.9, Math.atan2(lx, lz)); } if (K.bench && w > 2.2 && e < 8) return;
          for (k = -in1; k <= in1 + 0.01; k += Math.max(0.55, in1 * 2 / Math.max(1, Math.floor(in1 * 2 / 0.7)))) { var g = hh(x + k, zz, 40); at(g < 0.68 ? 'ivybed' : g < 0.86 ? 'fern' : 'bedWhite', k + (hh(x, zz + k, 41) - 0.5) * 0.3, g < 0.68 ? 1.35 + 0.3 * u : 0.95 + 0.3 * u, yaw + g * 3); }
          if (j % 4 === 0 && u < 0.6) at(v < 0.55 ? 'bush' : 'box', (v - 0.5) * (w - 0.9), 0.65 + 0.35 * u, u * 6.3);
        }
      });
    });
    t.midN = n; t.midMs = performance.now() - t0;
  };
})();
