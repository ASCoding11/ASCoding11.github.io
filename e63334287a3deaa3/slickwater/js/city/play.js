/*
 * Pools and running tracks (RP.Play): there are so few in the city that each gets its exact outline (assets/yards/play.json, tools/yards/play.js; raise ?v= when it changes).
 *   every pool: a stone rim and paving round it. A basin has benches to look at it from; a public pool has lanes, ladders, loungers, a lifeguard's chair, a fence with a gate, rules
 *   every track: its lanes, the start, hurdles
 */
(function () {
  'use strict';
  var C = RP.City, Y = RP.Yard, S = RP.Shape, mk = Y.make, A = RP.Play = { items: [], busy: 0 }, PI = Math.PI, HP = PI / 2;
  var WH = mk.WHITE, GR = mk.GALV, WD = mk.WOOD, BLUE = Y.rgb('#2f6fae'), RED = Y.rgb('#c23b2e');
  mk.def('hurdle', [function (g) { mk.box(g, 0, 0.88, 0, 1.18, 0.09, 0.025, WH, 'paint'); mk.box(g, 0, 0.88, 0.014, 0.3, 0.09, 0.004, RED, 'paint'); [-0.52, 0.52].forEach(function (x) { mk.bar(g, [x, 0.03, 0], [x, 0.86, 0], 0.016, 5, GR, 'galv'); mk.box(g, x, 0.02, 0.3, 0.035, 0.035, 0.62, GR, 'galv'); }); }], [90], { rad: 0.8, cy: 0.5, cast: 0 }, { hx: 0.58, hz: 0.06, h: 0.92, mat: 'wood', see: true, brk: { how: 'fall', v: 1.5, drag: 0.01, kind: 'barrier' } });
  mk.def('poolladder', [function (g) { [-0.26, 0.26].forEach(function (x) { S.tube(g, [[x, 0, 0.55], [x, 0.62, 0.45], [x, 0.78, 0.18], [x, 0.6, -0.08], [x, -0.7, -0.1]], 0.024, 7, GR, 'galv'); }); [-0.25, -0.5].forEach(function (y) { mk.box(g, 0, y, -0.1, 0.5, 0.03, 0.08, GR, 'galv'); }); }], [70], { rad: 0.8, cy: 0.3, cast: 0 });
  mk.def('lounger', [function (g) { mk.box(g, 0, 0.32, 0.25, 0.6, 0.04, 1.25, WH, 'plastic'); S.panel(g, [0.3, 0.33, -0.36], [-0.3, 0.33, -0.36], [-0.3, 0.75, -0.86], [0.3, 0.75, -0.86], WH, 'plastic'); S.panel(g, [-0.3, 0.31, -0.36], [0.3, 0.31, -0.36], [0.3, 0.73, -0.86], [-0.3, 0.73, -0.86], WH, 'plastic'); [-0.26, 0.26].forEach(function (x) { [-0.3, 0.8].forEach(function (z) { mk.box(g, x, 0.15, z, 0.045, 0.3, 0.045, GR, 'plastic'); }); mk.bar(g, [x, 0.7, -0.8], [x, 0, -0.62], 0.018, 4, GR, 'plastic'); }); }], [70], { rad: 1, cy: 0.35, cast: 0 }, { hx: 0.3, hz: 0.8, h: 0.4, mat: 'cloth', brk: { how: 'fly', v: 3, drag: 0.03, kind: 'chair' } });
  mk.def('parasol', [function (g) { mk.box(g, 0, 0.05, 0, 0.5, 0.1, 0.5, mk.CONC, 'stone'); mk.bar(g, [0, 0, 0], [0, 2.5, 0], 0.024, 6, WD, 'wood'); for (var i = 0; i < 8; i++) { var a = i * PI / 4, b = a + PI / 4, c = i % 2 ? WH : BLUE, p = [Math.sin(a) * 1.35, 2.05, Math.cos(a) * 1.35], q = [Math.sin(b) * 1.35, 2.05, Math.cos(b) * 1.35], t = [Math.sin(a) * 0.03, 2.55, Math.cos(a) * 0.03], e = [Math.sin(b) * 0.03, 2.55, Math.cos(b) * 0.03]; S.panel(g, p, q, e, t, c, 'dull'); S.panel(g, q, p, t, e, mk.sc(c, 0.55), 'dull'); } }], [140], { rad: 1.6, cy: 1.5, cast: 0 }, { hx: 0.06, hz: 0.06, h: 2.3, mat: 'wood', see: true, brk: { how: 'fall', v: 3, drag: 0.02, kind: 'sign' } });
  mk.def('guardchair', [function (g) { [-0.4, 0.4].forEach(function (x) { mk.bar(g, [x * 1.25, 0, 0.55], [x, 1.75, 0.25], 0.04, 5, WH, 'paint'); mk.bar(g, [x * 1.25, 0, -0.6], [x, 2.5, -0.3], 0.04, 5, WH, 'paint'); mk.box(g, x, 2.02, 0.02, 0.05, 0.05, 0.6, WH, 'paint'); }); mk.box(g, 0, 1.75, 0, 0.85, 0.05, 0.6, WH, 'paint'); mk.box(g, 0, 2.2, -0.28, 0.85, 0.5, 0.04, RED, 'paint'); [0.35, 0.75, 1.15, 1.5].forEach(function (y) { mk.box(g, 0, y, 0.55 - y * 0.17, 0.9, 0.05, 0.09, WH, 'paint'); }); }], [110], { rad: 1.6, cy: 1.2, cast: 0 }, { hx: 0.5, hz: 0.6, h: 2.4, mat: 'wood', see: true });
  Y.pic('poolrules', 200, 150, function (c, w, h) { c.fillStyle = '#f2f0e8'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f5c8a'; c.fillRect(0, 0, w, 44); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f2f0e8'; c.font = '900 28px Arial, sans-serif'; c.fillText('POOL RULES', w / 2, 24, w - 16); c.fillStyle = '#1c2a36'; c.font = '700 16px Arial, sans-serif'; ['Walk, do not run', 'No diving', 'Shower first', 'Bring a lock'].forEach(function (s, i) { c.fillText(s, w / 2, 62 + i * 23, w - 16); }); });

  function hit(L, x, z) { var p = L.at(x, z), k = C.kind(p.x, p.z); return k === 254 || k === 255 || k === 0; }
  function clear(L, x, z) { var p = L.at(x, z), k = C.kind(p.x, p.z); return k >= 3 && k <= 6 || k === 12 || k === 13 || k === 10; }
  // pieces of work, one after the other
  function pool(L, o, J) {
    var R = o.rim, n = R.length / 2, c = Math.cos(o.yaw), s = Math.sin(o.yaw), P = [], i, hx = 0, hz = 0; for (i = 0; i < n; i++) { var x = R[i * 2] * c - R[i * 2 + 1] * s, z = R[i * 2] * s + R[i * 2 + 1] * c; P.push([x, z]); hx = Math.max(hx, Math.abs(x)); hz = Math.max(hz, Math.abs(z)); }
    // how sharply the rim turns outwards at corner i (radians; below 0: an inward corner)
    function bend(i) { var a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], x0 = b[0] - a[0], z0 = b[1] - a[1], x1 = c[0] - b[0], z1 = c[1] - b[1]; return Math.atan2(x0 * z1 - z0 * x1, x0 * x1 + z0 * z1); }
    function wet(x, z) { for (var i = 0, j = n - 1, q = false; i < n; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) q = !q; return q; }
    // the longest stretch of water along x: [from, to]
    function reach(x) { var best = [0, 0], a = null, z; for (z = -hz - 0.25; z <= hz + 0.25; z += 0.25) { if (wet(x, z)) { if (a == null) a = z; } else if (a != null) { if (z - a > best[1] - best[0]) best = [a, z - 0.25]; a = null; } } return best; }
    var W = o.swim ? 2.6 : 1.7; J.push(function () {
      P.forEach(function (a, i) { var b = P[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.05) return; var nx = dz / l, nz = -dx / l, yaw = Math.atan2(dx, dz), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, e0 = bend(i) > 0.3 ? W * 0.98 : 0.1, e1 = bend((i + 1) % n) > 0.3 ? W * 0.98 : 0.1, ux = dx / l, uz = dz / l, m = (e1 - e0) / 2;
        L.slab(o.swim ? 'concrete' : 'pavers', mx + nx * W / 2 + ux * m, mz + nz * W / 2 + uz * m, W, l + e0 + e1, yaw, { c: o.swim ? '#c9c4b6' : '#b5aea0', y: 0.004 }); });
      P.forEach(function (a, i) { var b = P[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.05) return; L.paint('line', (a[0] + b[0]) / 2 + dz / l * 0.17, (a[1] + b[1]) / 2 - dx / l * 0.17, 0.36, l + 0.3, Math.atan2(dx, dz), { c: o.swim ? '#dfe6e6' : '#cfc8b8', wear: 0.02, y: 0.02 }); });
    });
    if (!o.swim) { J.push(function () { [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var x = d[0] * (hx + 1.25), z = d[1] * (hz + 1.25); if (clear(L, x, z) && clear(L, x + d[1], z + d[0]) && clear(L, x - d[1], z - d[0])) L.add('ybench', x, z, Math.atan2(-d[0], -d[1])); }); }); return; }
    J.push(function () {
      // lanes along the length, floating lines between them
      var m = Math.max(2, Math.floor(hx * 2 / 2.1)), w = hx * 2 / m, i, x, q, l; for (i = 0; i < m; i++) { x = -hx + (i + 0.5) * w; q = reach(x); l = q[1] - q[0]; if (l > 4) L.paint('line', x, (q[0] + q[1]) / 2, 0.22, l - 1.8, 0, { c: '#16465f', wear: 0.02, y: -0.092 }); } for (i = 1; i < m; i++) { x = -hx + i * w; q = reach(x); l = q[1] - q[0]; if (l < 4) continue; L.paint('line', x, (q[0] + q[1]) / 2, 0.11, l, 0, { c: '#ecebe4', wear: 0, y: -0.08 }); L.paint('dash', x, (q[0] + q[1]) / 2, 0.115, l, 0, { c: '#c23b2e', wear: 0, p: 0.9, y: -0.076 }); }
      [[-1, 1], [1, -1]].forEach(function (d) { if (wet(d[0] * (hx - 0.4), d[1] * hz * 0.72)) L.add('poolladder', d[0] * (hx + 0.02), d[1] * hz * 0.72, d[0] * HP); });
    });
    J.push(function () {
      var F = 4.2, a = hx + F, b = hz + F, side = 0, i; [1, -1].forEach(function (s) { if (!side && clear(L, s * (hx + 1.6), 0)) side = s; }); side = side || 1; L.add('guardchair', side * (hx + 1.1), 0, -side * HP);
      for (i = 0; i < 9; i++) { var z = -hz + 1 + i * (hz * 2 - 2) / 8; if (Math.abs(z) < 1.4 || !clear(L, side * (hx + 2.9), z)) continue; if (i % 3 === 1) L.add('parasol', side * (hx + 3.2), z, 0); else L.add('lounger', side * (hx + 2.7), z, -side * HP + (L.rnd() - 0.5) * 0.3, { tint: L.pick(['#ffffff', '#e8eef2', '#7fa9cf']) }); }
      // a fence wherever there is room for one, its gate in the middle of the side people come from
      [[[-a, b], [a, b]], [[a, b], [a, -b]], [[a, -b], [-a, -b]], [[-a, -b], [-a, b]]].forEach(function (p, k) { var l = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), bad = 0, j; for (j = 0; j <= 10; j++) if (hit(L, p[0][0] + (p[1][0] - p[0][0]) * j / 10, p[0][1] + (p[1][1] - p[0][1]) * j / 10)) bad++; if (bad > 1) return; L.fence(p, { h: 2.2, tint: '#2c4a63', gaps: k === 0 ? [[l / 2 - 1.6, l / 2 + 1.6]] : [] }); if (k === 0) L.sign('poolrules', p[0][0] + l / 2 - 3.3, 1.0, p[0][1] + 0.05, 1.1, 0, 0, { wear: 0.12 }); });
    });
  }
  function track(L, o, J) {
    var o1 = { c: '#efece4', wear: 0.10, y: 0.012 }; o.lanes.forEach(function (q) { J.push(function () {
      // (straight on: one long line instead of many short ones)
      var a = null, last = null, i, far = 0; for (i = 0; i < q.length; i += 2) { if (q[i] == null) { if (a && last && a !== last) L.line(a[0], a[1], last[0], last[1], 0.06, o1); a = last = null; continue; } var p = [q[i], q[i + 1]]; if (!a) { a = last = p; far = 0; continue; } var dx = p[0] - a[0], dz = p[1] - a[1], l = Math.hypot(dx, dz) || 1, off = last === a ? 0 : Math.abs((last[0] - a[0]) * dz - (last[1] - a[1]) * dx) / l; far = Math.max(far, off); if (far > 0.02 || l > 24) { L.line(a[0], a[1], last[0], last[1], 0.06, o1); a = last; far = 0; } last = p; } if (a && last && a !== last) L.line(a[0], a[1], last[0], last[1], 0.06, o1);
    }); });
    J.push(function () {
      var s = o.start, ux = Math.sin(s[2]), uz = Math.cos(s[2]), tx = uz, tz = -ux, w = s[3], n = o.lanes.length - 1, i, j; L.line(s[0], s[1], s[0] + ux * w, s[1] + uz * w, 0.12, { c: '#f4f2ea', wear: 0.05, y: 0.014 }); for (i = 0; i < 8; i++) for (j = 0; j < 2; j++) if ((i + j) % 2) L.paint('line', s[0] + ux * w * (i + 0.5) / 8 + tx * (0.5 + j * 0.45), s[1] + uz * w * (i + 0.5) / 8 + tz * (0.5 + j * 0.45), w / 8, 0.45, s[2] + HP, { c: '#f4f2ea', wear: 0.08, y: 0.014 });
      // hurdles out in two lanes, down the straight
      for (i = 0; i < 4; i++) for (j = 0; j < 2; j++) { var u = (n - 2 + j + 0.5) * 1.22, d = 8 + i * 6.5, x = s[0] + ux * u + tx * d, z = s[1] + uz * u + tz * d, p = L.at(x, z); if (C.kind(p.x, p.z) === 16 && L.rnd() < 0.85) L.add('hurdle', x, z, s[2] + HP + (L.rnd() - 0.5) * 0.06); }
      var q = L.at(s[0] - ux * 2.4, s[1] - uz * 2.4); if (C.kind(q.x, q.z) !== 16) L.add('ybench', s[0] - ux * 2.4, s[1] - uz * 2.4, s[2]);
    });
  }
  // is this rectangle on a public pool's ground (yards.js leaves it alone then)
  A.on = function (x, z, c, s, w, d) { return A.items.some(function (o) { if (!o.swim) return false; if (!o.r) for (var i = o.r = 0; i < o.rim.length; i += 2) o.r = Math.max(o.r, Math.hypot(o.rim[i], o.rim[i + 1])); var dx = o.x - x, dz = o.z - z, ax = Math.max(0, Math.abs(dx * c - dz * s) - w / 2), az = Math.max(0, Math.abs(dx * s + dz * c) - d / 2); return Math.hypot(ax, az) < o.r + 3; }); };
  function frame() {
    var i, o, n = 0, end = performance.now() + (RP.Yards.fast ? 60 : 1.2); for (i = 0; i < A.items.length; i++) { o = A.items[i]; if (!o.on || o.done) continue; n++; if (performance.now() > end) continue; if (!o.J) { o.L = Y.lot('play ' + i, { x: o.x, z: o.z, yaw: o.pool ? o.yaw : 0, y: 0.15, passing: true }); o.J = []; (o.pool ? pool : track)(o.L, o, o.J); o.at = 0; }
      while (o.at < o.J.length && performance.now() < end) o.J[o.at++](); if (o.at < o.J.length || performance.now() > end) continue; o.J = null; o.L.done(); o.done = true; if (o.t.near) o.L.near(true); } A.busy = n;
  }
  function of(t, f) { for (var i = 0; i < A.items.length; i++) if (Math.floor(A.items[i].x / 256) === t.tx && Math.floor(A.items[i].z / 256) === t.tz) f(A.items[i]); }
  C.on('tile', function (t) { of(t, function (o) { o.on = true; o.t = t; }); });
  C.on('drop', function (t) { of(t, function (o) { if (o.done) o.L.drop(); o.on = o.done = false; o.J = o.L = null; }); });
  ['near', 'far'].forEach(function (w) { C.on(w, function (t) { of(t, function (o) { if (o.done) o.L.near(w === 'near'); }); }); });
  RP.sys.add('play', { order: 5, load: function () { return fetch('assets/yards/play.json?v=1').then(function (r) { return r.json(); }).then(function (d) { d.pools.forEach(function (o) { o.pool = true; A.items.push(o); }); d.tracks.forEach(function (o) { A.items.push(o); }); }); },
    start: function () { A.items.forEach(function (o) { if (o.done) o.L.reset(); }); }, frame: frame });
})();
