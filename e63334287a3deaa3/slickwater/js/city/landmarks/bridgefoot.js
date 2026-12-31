/*
 * The Manhattan foot of the Brooklyn Bridge. bridges.js draws the bridge; this adds what is there before it leaves the ground: the
 * promenade between the two roadways from Centre Street on, its walls and its entrance, the stone sides of the approach, the rings and
 * brick vaults of its arches over Rose and Pearl Streets, and Park Row, which is shut where it runs into the approach (as it has been
 * to ordinary traffic since 2001; the real one ducks under, and our streets are flat).
 * s: metres from the bridge's Manhattan end, off: metres to the right of its middle on the way to Brooklyn, as in bridges.js.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, P0 = { plain: true }, END = 332, WALL = 102, ID = 'brooklynFoot';
  S('bfPave', { kind: 0, tex: 'concrete', wall: '#8c8880', jw: 1.88, jh: 0, rough: 0.9 }); S('bfWall', { kind: 0, tex: 'stone', wall: '#a59b8e', rough: 0.85 }); S('bfRing', { kind: 0, tex: 'stone', wall: '#b3a99b', rough: 0.85 }); S('bfJoint', { kind: 0, tex: 'stone', wall: '#8f857a', rough: 0.9 });
  S('bfBrick', { kind: 0, tex: 'brickold', wall: '#8a5f4d', rough: 0.95 }); S('bfRail', { kind: 0, tex: 'stucco', wall: '#8f7f6b', rough: 0.55, grit: 0.4 }); S('bfSign', { kind: 0, tex: 'stucco', wall: '#1d4a36', rough: 0.5, grit: 0.2 }); S('bfInk', { kind: 0, tex: 'stucco', wall: '#e4e1d6', rough: 0.6, grit: 0.1 });
  S('bfBarrier', { kind: 0, tex: 'concrete', wall: '#b4b0a6', rough: 0.95 }); S('bfOrange', { kind: 0, tex: 'stucco', wall: '#c8561c', rough: 0.6, grit: 0.4 }); S('bfTable', { kind: 0, tex: 'stucco', wall: '#3b3d40', rough: 0.7 }); ['#b03a2e', '#2d5f8a', '#d9b23c', '#e6e1d3'].forEach(function (c, i) { S('bfCloth' + i, { kind: 0, tex: 'stucco', wall: c, rough: 0.9, grit: 0.3 }); });

  function bridge() { return RP.Bridges.list.filter(function (W) { return W.d.style === 'brooklyn'; })[0]; }
  function box(k, W, a, b, off, hx, h0, h1, kind) {   // something to bump into along the deck from a to b
    var p = W.at(a), q = W.at(b), u = W.p(p, off), v = W.p(q, off); k.solids.push({ x: (u[0] + v[0]) / 2, z: (u[2] + v[2]) / 2, hx: hx, hz: (b - a) / 2 + 0.05, y0: Math.min(p.y, q.y) + h0, y1: Math.max(p.y, q.y) + h1, ramp: [p.y + h1, q.y + h1], yaw: W.at((a + b) / 2).yaw, mat: 'stone', kind: kind || 'rail' });
  }
  // Park Row and whatever else would stand up through the low part of the deck
  function under(W, x, z, more) { var q = W.at(0), e = W.at(60), best = 1e9, bs = 0, i; for (i = 0; i <= 34; i++) { q = W.at(i * 10); var d = Math.hypot(q.x - x, q.z - z); if (d < best) { best = d; bs = i * 10; } } e = W.at(bs); var s = bs + (x - e.x) * e.tx + (z - e.z) * e.tz, off = -(x - e.x) * e.tz + (z - e.z) * e.tx; return s > 1 && s < 200 + (more || 0) && Math.abs(off) < W.hw + 0.3 ? s : null; }

  var W = null, CROSS = []; function arches() { return RP.Bridges.posts(W, 60, 428, 15, 4.6); }   // where its stone arches stand (as js/city/eastriver.js draws them)
  function build() {
    W = bridge(); if (!W) return; WALL = arches()[0];
    L.add(ID, { x: W.at(70).x, z: W.at(70).z, near: 210, group: 'bb', high: 40, shell: shell, detail: [promenade, entrance, stone] });
    L.add(ID + '2', { x: W.at(270).x, z: W.at(270).z, near: 210, group: 'bb', high: 40, shell: function () { }, detail: [function (k) { rings(k, 90, 430); }] });
  }

  function shell(k) {
    var A = W.run(10, END, 9), i, s; k.sweep(A, [[-1.88, 0.05], [1.88, 0.05]], 'bfPave');
    [-1, 1].forEach(function (m) { var o = m * 1.86, P = [[o - 0.13, 0], [o - 0.11, 0.72], [o + 0.11, 0.72], [o + 0.13, 0]]; k.sweep(W.run(14, END, 9), P, 'bfWall'); });
    for (s = 14; s < END - 1; s += 10) [-1, 1].forEach(function (m) { box(k, W, s, Math.min(END, s + 10), m * 1.86, 0.13, -0.2, 1.15); });
    // the sides of the approach: granite, down to the street, as far as the first arch
    for (s = 0; s < WALL; s += 6) [-1, 1].forEach(function (m) { var b = Math.min(WALL, s + 6), u = W.p(W.at(m < 0 ? s : b), m * (W.hw - 0.04)), v = W.p(W.at(m < 0 ? b : s), m * (W.hw - 0.04)); k.wall(u[0], u[2], v[0], v[2], -0.3, Math.max(0.1, W.at(s).y - 0.05), 'bbStone', P0); });
    var e = W.at(WALL), a = W.p(e, W.hw), c = W.p(e, -W.hw); k.wall(c[0], c[2], a[0], a[2], -0.3, e.y - 0.3, 'bbStone', P0); k.solids.push({ x: e.x - e.tx * 0.3, z: e.z - e.tz * 0.3, hx: W.hw, hz: 0.3, y0: -1, y1: e.y - 0.3, yaw: e.yaw, mat: 'stone' });
    CROSS.forEach(function (c) {   // Park Row's end: concrete barriers from curb to curb
      var n = Math.max(2, Math.floor(c.w / 2.2)), i; k.at(c.x, c.z, c.yaw); for (i = 0; i < n; i++) { var x = (i - (n - 1) / 2) * 2.2; k.box(x, 0, 2.1, 0.62, 0, 0.28, 'bfBarrier', P0); k.box(x, 0, 2.1, 0.3, 0.28, 0.85, 'bfBarrier', P0); if (i % 2) k.box(x, 0, 1.5, 0.05, 1.0, 1.25, 'bfOrange', { plain: true, under: true }); k.solid2(x, 0, 1.05, 0.3, 0, 0.9); } k.at();
    });
  }

  // the promenade's railing on its low walls, and lamps like those on the bridge
  function promenade(k) {
    var s; [-1, 1].forEach(function (m) {
      var o = m * 1.86, R = W.run(14, END, 9); [0.95, 1.18].forEach(function (h) { k.sweep(R, [[o - 0.03, h - 0.03], [o - 0.03, h + 0.03], [o + 0.03, h + 0.03], [o + 0.03, h - 0.03], [o - 0.03, h - 0.03]], 'bfRail'); });
      for (s = 14; s <= END; s += 2.65) { var q = W.at(s), a = W.p(q, o, 0.7), b = W.p(q, o, 1.2); k.tube([a, b], 0.035, 4, 'bfRail'); }
      for (s = 22 + (m > 0 ? 14 : 0); s < END - 6; s += 28) { q = W.at(s); a = W.p(q, o, 0.7); b = W.p(q, o, 3.9); k.tube([a, b], 0.055, 5, 'bfRail'); k.lathe(b[0], b[2], [[0, b[1]], [0.22, b[1] + 0.14], [0.17, b[1] + 0.52], [0, b[1] + 0.64]], 6, 'bulb'); }
    });
  }

  // where it begins, across from City Hall Park: granite posts, bollards, the sign, and the people who sell things to those who walk over
  function entrance(k) {
    var q = W.at(14), i; [-1, 1].forEach(function (m) { var p = W.p(q, m * 1.98); k.at(p[0], p[2], q.yaw, q.y); k.box(0, 0, 0.62, 0.62, -0.2, 1.35, 'bfRing', P0); k.box(0, 0, 0.78, 0.78, 1.35, 1.5, 'bfRing', { plain: true, under: true }); k.pyr(0, 0, [[0.39, 1.5], [0.05, 1.78]], 'bfRing', { turn: PI / 4 }); k.at(); });
    q = W.at(12.6); [-1.1, 0, 1.1].forEach(function (o) { var p = W.p(q, o); k.lathe(p[0], p[2], [[0.13, q.y - 0.1], [0.12, q.y + 0.85], [0.15, q.y + 0.9], [0.09, q.y + 1.02], [0, q.y + 1.05]], 8, 'bfTable'); k.solid(p[0], p[2], 0.12, 0.12, q.y, q.y + 1); });
    var g = W.p(W.at(16), 2.0); k.at(g[0], g[2], q.yaw + PI, q.y); [-0.75, 0.75].forEach(function (x) { k.tube([[x, 0.6, 0], [x, 3.35, 0]], 0.04, 5, 'bfRail'); }); k.box(0, 0, 1.9, 0.06, 2.3, 3.3, 'bfSign', { plain: true, under: true }); k.letters('BROOKLYN BRIDGE', 0, 2.88, 0.06, 0.15, 'bfInk'); k.letters('PROMENADE', 0, 2.53, 0.06, 0.15, 'bfInk'); k.at();
  }

  // the granite sides: a coping course, flat piers, and blind arches where they are high enough
  function stone(k) {
    var s; [-1, 1].forEach(function (m) { for (s = 40; s < WALL - 2; s += 8.2) { var q = W.at(s), p = W.p(q, m * (W.hw + 0.12)); k.at(p[0], p[2], q.yaw); k.box(0, 0, 0.42, 1.1, -0.2, Math.max(0.3, q.y - 1.0), 'bfRing', P0); k.at(); } });
  }

  // the arches over the streets: rings of cut stone with a keystone, bands where they spring, brick inside
  function rings(k, s0, s1) {
    var P = arches(), i, j, n = 14; for (i = 1; i < P.length; i++) {
      var a = W.at(P[i - 1]), q = W.at(P[i]), l = P[i] - P[i - 1], y = Math.min(a.y, q.y) - 1.2, rise = Math.min(l / 2 - 1.6, y - 2.6), w = l / 2 - 1.5, y0 = y - rise - 0.4; if (rise < 0.8 || P[i] < s0 || P[i - 1] > s1) continue;
      [-1, 1].forEach(function (m) {
        var o = m * (W.hw - 0.25), u = W.p(a, o), v = W.p(q, o), dx = (v[0] - u[0]) / l, dz = (v[2] - u[2]) / l, N = [-a.tz * m, 0, a.tx * m], at = function (t, r, d) { var X = l / 2 + Math.cos(t) * (w + r); return [u[0] + dx * X + N[0] * d, y0 + Math.sin(t) * (rise + r), u[2] + dz * X + N[2] * d]; };
        for (j = 0; j < n; j++) { var t0 = PI * j / n + 0.012, t1 = PI * (j + 1) / n - 0.012, key = 0.62, A = at(t0, -0.02, 0.16), B = at(t1, -0.02, 0.16), C = at(t1, key, 0.16), D = at(t0, key, 0.16), Z = m > 0 ? [D, C, B, A] : [A, B, C, D]; k.poly(Z, j % 2 ? 'bfRing' : 'bfWall', { n: N }); var A0 = at(t0, -0.02, -0.1), B0 = at(t1, -0.02, -0.1), C0 = at(t1, key, -0.02), D0 = at(t0, key, -0.02); k.poly([A, A0, B0, B], 'bfJoint', { n: [0, -1, 0] }); k.poly([D, C, C0, D0], 'bfJoint', { n: [0, 1, 0] }); }
        [0, 1].forEach(function (e) { var X = e ? l - 0.2 : 0.2, c = [u[0] + dx * X, u[2] + dz * X]; k.at(c[0] + N[0] * 0.05, c[1] + N[2] * 0.05, a.yaw); k.box(0, 0, 0.36, 2.6, y0 - 0.42, y0 - 0.06, 'bfRing', { plain: true, under: true }); k.at(); });
        var kx = [u[0] + dx * l / 2, u[2] + dz * l / 2]; k.at(kx[0] + N[0] * 0.1, kx[1] + N[2] * 0.1, a.yaw); k.box(0, 0, 0.5, 0.8, y0 + rise - 0.08, y0 + rise + 0.95, 'bfRing', { plain: true, under: true }); k.at();
      });
      var C = []; for (j = 0; j <= 10; j++) { var t = PI * (1 - j / 10), sq = W.at((P[i] + P[i - 1]) / 2 + Math.cos(t) * (w - 0.1)); sq.y = y0 + Math.sin(t) * (rise - 0.1); C.push(sq); } k.sweep(C, [[W.hw - 0.5, 0], [-W.hw + 0.5, 0]], 'bfBrick');
      // a lamp under every arch, for the way through at night
      var c = W.at((P[i] + P[i - 1]) / 2); k.at(c.x, c.z, c.yaw); k.box(0, 0, 0.3, 1.1, y0 + rise - 0.2, y0 + rise - 0.08, 'bulb', { plain: true, under: true }); k.at();
    }
  }

  // before anything else looks at the streets: what is under the low end of the deck
  RP.sys.add('bridgeFoot', { order: 10, init: function () {
    var R = RP.Roads, d = R.decks.filter(function (q) { return q.style === 'brooklyn'; })[0]; if (!d || d.e == null || !R.E[d.e].Y) return; var e0 = R.E[d.e], w = { hw: d.hw, at: function (s) { var p = R.at(e0, s, 0, {}); return { x: p.x, y: p.y, z: p.z, yaw: p.yaw, tx: Math.sin(p.yaw), tz: Math.cos(p.yaw) }; } }, low = {}, i;
    // Park Row from the approach to Worth Street
    CROSS.length = 0; R.E.forEach(function (e) {
      if (e.name !== 'Park Row' || e.deck) return; var P = e.P, n = 0, was = null; for (i = 0; i <= 24; i++) { var p = R.at(e, e.L * i / 24, 0, {}), inn = under(w, p.x, p.z) != null; if (inn) n++; if (was != null && inn !== was) { var back = inn ? -3.4 : 3.4, c = R.at(e, Math.max(0.5, Math.min(e.L - 0.5, e.L * (i - 0.5) / 24 + back)), 0, {}); if (under(w, c.x, c.z) == null) CROSS.push({ x: c.x, z: c.z, yaw: c.yaw, w: e.w }); } was = inn; }
      if (n || P[0] > 1125 && P[1] < 5230 && P[1] > 4975) e.ok = false;
    });
    R.N.forEach(function (J, j) { if (under(w, J.x, J.z, -60) != null) low[j] = 1; }); L.footLow = low;
    // streets that now lead nowhere but into it
    for (var again = true, turns = 0; again && turns++ < 6;) { again = false; R.E.forEach(function (e) { if (!e.ok || e.deck || !/^(Park Row|Frankfort St)$/.test(e.name) || Math.hypot(e.P[0] - 1110, e.P[1] - 5240) > 120) return; [1, -1].forEach(function (dir) { if (!(dir > 0 ? e.f : e.r).length || !e.ok) return; if (!R.next(e, dir).some(function (q) { return q.e.ok && !q.back; })) { e.ok = false; again = true; } }); }); }
    var B = RP.Props, c0 = B && B.corners; if (c0) B.corners = function (n) { return low[n] ? [] : c0(n); };
    RP.City.on('tile', function (t) {
      if (!t.props || t.x0 > 1300 || t.x0 + 256 < 1040 || t.z0 > 5320 || t.z0 + 256 < 5190) return;
      for (var k in t.props) { var A = t.props[k], m = [], i, j; if (+k > 16 || !A || !A.length) continue; for (i = 0; i < A.length; i += 6) { var s = under(w, A[i], A[i + 2]); if (s != null && (s < 150 || +k === 0)) continue; for (j = 0; j < 6; j++) m.push(A[i + j]); } if (m.length < A.length) t.props[k] = new Float32Array(m); }
    });
  } });
  L.before = (L.before || []).concat(build);
})();
