/*
 * The raised highways: the West Side viaduct, the ramps round Grand Central and the Pulaski Bridge, and the kit (B.kit) the four big bridges over
 * the East River (js/city/eastriver.js) and the raised FDR Drive (js/city/fdrdrive.js) are made with; those put themselves into B.make.
 *
 * The roads' middle lines and heights are the street network's (RP.Roads.decks), and collide.js makes them solid; this draws them and adds
 * the towers' own walls. s: metres along a deck from its Manhattan end; off: metres to the right of its middle when you go that way.
 * Built with the landmarks' kit (landmarks.js): what you see from afar is in the one shared mesh, what you see close up is made in
 * pieces of about 130 m as you come near.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, K = L.Kit.prototype, S = L.style, PI = Math.PI, B = RP.Bridges = { list: [], make: {} };

  S('road', { kind: 0, tex: 'tar', wall: '#4b4c4e', rough: 0.9, grit: 0.7 }); S('paint', { kind: 0, tex: 'stucco', wall: '#d6d5cf', rough: 0.7, grit: 0.4 }); S('paintY', { wall: '#d8a92e' }, 'paint');
  S('conc', { kind: 0, tex: 'concrete', wall: '#a39d92', jw: 4.8, rough: 0.85 }); S('girder', { kind: 0, tex: 'stucco', wall: '#6c7a72', rough: 0.6 });
  S('bbStone', { kind: 0, tex: 'stone', wall: '#938879', jw: 1.7, jh: 0.75, rough: 0.85 }); S('bbStoneP', { jw: 0, jh: 0 }, 'bbStone'); S('bbSteel', { kind: 0, tex: 'stucco', wall: '#7b695a', rough: 0.6, grit: 0.4 }); S('planks', { kind: 2, bay: 0.145, fh: 60, h: 0, mw: 0.016, wall: '#85796a', mu: '#3c3226', tex: 'planks', rough: 0.85 }); S('wire', { kind: 0, tex: 'stucco', wall: '#8f8a80', rough: 0.55, grit: 0.2 });
  S('mbSteel', { kind: 0, tex: 'stucco', wall: '#6a8193', rough: 0.55, grit: 0.4 }); S('wbSteel', { kind: 0, tex: 'stucco', wall: '#8b8f92', rough: 0.55, grit: 0.45 }); S('qbSteel', { kind: 0, tex: 'stucco', wall: '#857b69', rough: 0.6, grit: 0.5 }); S('bulb', { kind: 4, tex: 'stucco', wall: '#fff3d6', sp: '#c9c7bf', glow: 2.4, grit: 0 });
  ['#8d2430', '#d3cfc6', '#26375f'].forEach(function (c, i) { S('stripe' + i, { kind: 0, tex: 'stucco', wall: c, rough: 0.85, grit: 0.2 }); });

  // ------------------------------------------------------------------ along a deck
  function Way(d) { this.d = d; this.e = RP.Roads.line(d); this.len = this.e.L; this.hw = d.hw; }
  Way.prototype.at = function (s) { var p = RP.Roads.at(this.e, Math.max(0, Math.min(this.len, s)), 0, {}); return { s: s, x: p.x, y: p.y, z: p.z, yaw: p.yaw, tx: Math.sin(p.yaw), tz: Math.cos(p.yaw) }; };
  Way.prototype.points = function () { for (var A = [], s = 0; s <= this.len; s += 2) A.push(this.at(s)); return A; };   // one every 2 m; joined() asks for them hundreds of times
  // smooth headings at a list of stations, so strips have no kinks
  Way.prototype.run = function (s0, s1, step) {
    var n = Math.max(1, Math.ceil((s1 - s0) / step)), A = [], i; for (i = 0; i <= n; i++) A.push(this.at(s0 + (s1 - s0) * i / n));
    var self = this; A.forEach(function (p) { var a = self.at(p.s - 3), b = self.at(p.s + 3), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; p.yaw = Math.atan2(p.tx, p.tz); }); return A;
  };
  Way.prototype.p = function (q, off, h) { return [q.x - q.tz * off, q.y + (h || 0), q.z + q.tx * off]; };
  // a line of its own through the points [x, z, y], round where they turn, with a Way's questions: at(s), p(q, off, h), run(s0, s1, step), len
  function path(P) {
    var A = [], i, j, s = 0; function cr(a, b, c, d, t) { return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }
    for (i = 0; i + 1 < P.length; i++) { var a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (j = 0; j < 8; j++) A.push([0, 1, 2].map(function (k) { return cr(a[k], b[k], c[k], d[k], j / 8); })); } A.push(P[P.length - 1].slice());
    A.forEach(function (q, i) { if (i) s += Math.hypot(q[0] - A[i - 1][0], q[1] - A[i - 1][1]); q.s = s; });
    var U = { len: s, p: Way.prototype.p, at: function (s) { s = Math.max(0, Math.min(U.len, s)); for (var i = 1; i < A.length - 1 && A[i].s < s; i++); var a = A[i - 1], b = A[i], t = (s - a.s) / (b.s - a.s), l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / l, z = (b[1] - a[1]) / l; return { s: s, x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, y: a[2] + (b[2] - a[2]) * t, tx: x, tz: z, yaw: Math.atan2(x, z) }; },
      run: function (s0, s1, step) { var n = Math.max(1, Math.ceil((s1 - s0) / step)), R = [], i; for (i = 0; i <= n; i++) { var q = U.at(s0 + (s1 - s0) * i / n), a = U.at(q.s - 2), b = U.at(q.s + 2), l = Math.hypot(b.x - a.x, b.z - a.z); q.tx = (b.x - a.x) / l; q.tz = (b.z - a.z) / l; q.yaw = Math.atan2(q.tx, q.tz); R.push(q); } return R; } }; return U;
  }
  // nothing of the City's stands on such a line: no tree, no street thing, no fence or shed of the yards. hw: half its width, or a function of the metres along it: [left edge, right edge]; y: where it is lower than this
  function free(U, s0, s1, hw, y) {
    var F = RP.Flora && RP.Flora.NOT, low = []; U.run(s0, s1, 1).forEach(function (q, i) { var w = hw.call ? hw(q.s) : [-hw, hw], t; if (F && q.y < y) for (var o = w[0] - 1.5; o <= w[1] + 1.5; o++) { t = U.p(q, o); F[Math.round(t[0]) + ',' + Math.round(t[2])] = 1; } if (i % 2 === 0 && q.y < 3.6 && w[1] - w[0] > 1) { t = U.p(q, (w[0] + w[1]) / 2); low.push([t[0], t[2], (w[1] - w[0]) / 2]); } });
    low.forEach(function (c) { if (RP.Props) RP.Props.clear.push([c[0], c[1], c[2] + 0.5]); }); var told = false; RP.City.on('tile', function () { if (told || !RP.Yards || !RP.Yards.keep) return; told = true; low.forEach(function (c) { RP.Yards.keep.push(c[0], c[1]); }); });
  }
  // a profile [[off, height] ...] swept along stations; seen from the end you leave, it is drawn clockwise (top from left to right). It may be a function of the station: as many points everywhere
  K.sweep = function (A, prof, s, o) {
    o = o || {}; var F = typeof prof === 'function' ? A.map(prof) : null, N = F ? F[0].length : prof.length; for (var j = 0; j + 1 < N; j++) {
      var P = F ? F[0] : prof, a = P[j], b = P[j + 1], w = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!F && w < 1e-3) continue; var no = -(b[1] - a[1]) / w, nh = (b[0] - a[0]) / w, k = this.n, i;
      for (i = 0; i < A.length; i++) { if (F) { a = F[i][j]; b = F[i][j + 1]; w = Math.max(1e-3, Math.hypot(b[0] - a[0], b[1] - a[1])); no = -(b[1] - a[1]) / w; nh = (b[0] - a[0]) / w; } var q = A[i], y = o.flat != null ? o.flat : q.y, nx = -q.tz * no, nz = q.tx * no; this.v(q.x - q.tz * a[0], y + a[1], q.z + q.tx * a[0], nx, nh, nz, q.s, a[1] + j * 3, s, o.win ? 0 : 1); this.v(q.x - q.tz * b[0], y + b[1], q.z + q.tx * b[0], nx, nh, nz, q.s, a[1] + j * 3 + w, s, o.win ? 0 : 1); }
      for (i = 0; i + 1 < A.length; i++) { var t = k + i * 2; this.t(t, t + 1, t + 3); this.t(t, t + 3, t + 2); }
    } return this;
  };
  function bar(off, h0, h1, w) { return [[off - w / 2, h0], [off - w / 2, h1], [off + w / 2, h1], [off + w / 2, h0], [off - w / 2, h0]]; }
  // places for posts from s0 to s1, at least step apart, that stand on no street below
  function posts(W, s0, s1, step, low) {
    var R = [], s = s0, last = -1e9; function free(s) { var q = W.at(s); for (var o = -1; o <= 1; o += 0.5) { var p = W.p(q, o * W.hw), N = RP.Roads.near(p[0], p[2], 16); for (var i = 0; i < N.length; i++) if (!N[i].e.deck && N[i].d < N[i].e.w / 2 + 1) return false; } return true; }
    while (s <= s1) { if (W.at(s).y < low) { s += 3; continue; } if (s - last >= step && (free(s) || s - last > step * 2.6)) { R.push(s); last = s; s += step; } else s += 2; } return R;
  }
  B.posts = posts;   // (where the stone arches of an approach stand: landmarks/bridgefoot.js)
  function solid(k, W, q, off, al, hx, hz, y0, y1) { k.solids.push({ x: q.x - q.tz * off + q.tx * al, z: q.z + q.tx * off + q.tz * al, hx: hx, hz: hz, y0: y0, y1: y1, yaw: q.yaw, mat: 'stone' }); }
  function beam(k, a, b, r, s) { k.tube([a, b], r, 4, s, { turn: PI / 4 }); }

  // the road itself: surface, edges, fascia and underside (always there); paint and lamps when you are near
  // is this point of a deck's edge inside another deck at the same height? (the ramps round Grand Central part and meet)
  function joined(W, q, off) { var p = W.p(q, off); return q.y > 1 && B.list.some(function (V) { if (V === W || V.d.style !== W.d.style) return false; var S = V.each || (V.each = V.points()); for (var a = 0; a < S.length; a++) { var b = S[a]; if (Math.abs(b.y - q.y) < 0.8 && Math.abs((p[0] - b.x) * b.tz - (p[2] - b.z) * b.tx) < V.hw - 0.2 && Math.abs((p[0] - b.x) * b.tx + (p[2] - b.z) * b.tz) < 1.6) return true; } return false; }); }
  // the same stations without those that change nothing: a straight stretch needs only its two ends (4 cm to the side, 1 cm up: the paint lies 3.5 cm over the road)
  function lean(A) {
    var o = [A[0]], a = 0, i, j; for (i = 2; i < A.length; i++) {
      var p = A[a], q = A[i], l = q.s - p.s, ok = l < 90; for (j = a + 1; ok && j < i; j++) { var t = (A[j].s - p.s) / l; ok = Math.abs(p.x + (q.x - p.x) * t - A[j].x) < 0.04 && Math.abs(p.z + (q.z - p.z) * t - A[j].z) < 0.04 && Math.abs(p.y + (q.y - p.y) * t - A[j].y) < 0.01; }
      if (!ok) { a = i - 1; o.push(A[a]); }
    } o.push(A[A.length - 1]); return o;
  }
  // (a road that lies on the ground for a while is drawn a finger above it; where an exit leaves there, d.gap from tools/city/climb.js, its parapet is open)
  function road(k, W, o) {
    var gaps = W.d.gap || [], low = function (A) { if (W.d.gap) A.forEach(function (q) { q.y = Math.max(q.y, 0.03); }); return A; };
    var h = W.hw, e0 = o.s0 || 0, e1 = o.s1 == null ? W.len : o.s1, A = lean(low(W.run(e0, e1, 9))), w = o.wall || 0.85; k.sweep(A, [[-h, 0], [h, 0]], 'road'); k.sweep(A, [[h, 0], [h, -o.deep], [-h, -o.deep], [-h, 0]], o.edge); if (o.under) k.sweep(A, [[h - 1.2, -o.deep - 0.02], [-h + 1.2, -o.deep - 0.02]], o.under);
    // the parapets, left open where another deck joins
    [1, -1].forEach(function (m) {
      var R = [], s0 = 0, open = false, s, ends = W.len < 500 && W.d.style === 'park'; if (!ends) { s0 = e0; gaps.forEach(function (g) { if (g[0] !== m || g[2] <= s0 || g[1] >= e1) return; if (g[1] > s0 + 0.5) R.push([s0, g[1]]); s0 = Math.min(e1, g[2]); }); if (s0 < e1 - 0.5) R.push([s0, e1]); } else { for (s = 0; s <= W.len; s += 0.5) { var g = joined(W, W.at(s), m * (h - 0.15)); if (g && !open) { if (s - s0 > 0.6) R.push([s0, s]); open = true; } if (!g && open) { s0 = s; open = false; } } if (!open) R.push([s0, W.len]); }
      R.forEach(function (r) { var P = [[m * h, 0], [m * h, w], [m * (h - 0.3), w], [m * (h - 0.32), 0]]; k.sweep(r[1] - r[0] > e1 - e0 - 0.1 ? A : lean(W.run(r[0], r[1], 9)), m > 0 ? P.reverse() : P, o.edge);
        if (ends) for (var n = Math.max(1, Math.round((r[1] - r[0]) / 7)), i = 0; i < n; i++) { var a = W.at(r[0] + (r[1] - r[0]) * i / n), b = W.at(r[0] + (r[1] - r[0]) * (i + 1) / n), u = W.p(a, m * (h - 0.15)), v = W.p(b, m * (h - 0.15)); k.solids.push({ x: (u[0] + v[0]) / 2, z: (u[2] + v[2]) / 2, hx: 0.15, hz: Math.hypot(u[0] - v[0], u[2] - v[2]) / 2 + 0.05, y0: Math.min(a.y, b.y) - 0.4, y1: Math.max(a.y, b.y) + w, ramp: [a.y + w, b.y + w], yaw: Math.atan2(v[0] - u[0], v[2] - u[2]), mat: 'stone', kind: 'rail' }); } });
    });
  }
  function paint(k, W, s0, s1, o) {
    var e = W.e, all = e.f.concat(e.r).slice().sort(function (a, b) { return a - b; }), A = W.run(s0, s1, 9), i, s; all.forEach(function (l, j) { var n = all[j + 1]; if (j === 0) line(l - 1.62); if (n == null) { line(l + 1.62); return; } var gap = n - l > 3.7, turn = (e.f.indexOf(l) < 0) !== (e.f.indexOf(n) < 0); if (gap || turn) { line(l + 1.62, turn); line(n - 1.62, turn); if (n - l > 6) return; } else for (s = Math.ceil(s0 / 12) * 12; s < s1; s += 12) k.sweep(W.run(s, Math.min(s + 3.4, s1), 4), [[l + 1.6 - 0.07, 0.035], [l + 1.6 + 0.07, 0.035]], 'paint'); });
    function line(o, y) { k.sweep(A, [[o - 0.07, 0.035], [o + 0.07, 0.035]], y ? 'paintY' : 'paint'); }
    if (o && o.lamps) for (s = Math.ceil(s0 / 36) * 36; s < s1; s += 36) { if (W.roof && s > W.roof[0] - 4 && s < W.roof[1]) continue; var q = W.at(s); [-1, 1].forEach(function (m) { var h = W.hw - 0.16, a = W.p(q, m * h, 0.8), b = W.p(q, m * h, 8.4), c = W.p(q, m * (h - 1.9), 8.9); k.tube([a, b, c], [0.09, 0.07, 0.05], 5, o.lamps); var g = W.p(q, m * (h - 2.1), 8.8); k.at(g[0], g[2], q.yaw); k.box(0, 0, 0.9, 0.35, g[1] - 0.08, g[1] + 0.06, 'steel', { plain: true }); k.box(0, 0, 0.7, 0.25, g[1] - 0.12, g[1] - 0.08, 'bulb', { plain: true, under: true }); k.at(); }); }
  }
  // the pieces you see close up. f(k, s0, s1): one piece; far(k, s0, s1): what stands in for it from afar
  function pieces(id, W, s0, s1, f, far, group) {
    var n = Math.max(1, Math.round((s1 - s0) / (far ? 130 : 180))), i; for (i = 0; i < n; i++) (function (a, b) { var q = W.at((a + b) / 2); L.add(id + i, { x: q.x, z: q.z, near: far ? 190 : 210, high: q.y + 60, group: group, shell: function (k) { if (far) { k.far(true); far(k, a, b); k.far(false); } }, detail: function (k) { f(k, a, b); } }); })(s0 + (s1 - s0) * i / n, s0 + (s1 - s0) * (i + 1) / n);
  }
  // cables that hang from tops: spans [[s0, y0, s1, y1, lowest above the deck or null for a straight one] ...] -> height at s
  function hang(W, spans) {
    spans.forEach(function (c) { if (c[4] == null) return; var lo = 1e9; for (var i = 1; i < 40; i++) { } c.m = (c[0] + c[2]) / 2; c.lo = W.at(c.m).y + c[4]; });
    return function (s) { for (var i = 0; i < spans.length; i++) { var c = spans[i]; if (s < c[0] - 1e-3 || s > c[2] + 1e-3) continue; var t = (s - c[0]) / (c[2] - c[0]), y = c[1] + (c[3] - c[1]) * t; if (c[4] != null) { var mid = (c[1] + c[3]) / 2; y -= (mid - c.lo) * 4 * t * (1 - t); } else if (c[5]) y -= c[5] * 4 * t * (1 - t); return y; } return null; };
  }
  function hangers(k, W, H, s0, s1, offs, step, r, s, foot) { for (var a = Math.ceil(s0 / step) * step; a < s1; a += step) { var y = H(a), q = W.at(a); if (y == null || y - q.y < foot + 0.5) continue; offs.forEach(function (o) { var p = W.p(q, o), t = p.slice(); p[1] += foot; t[1] = y; k.tube([p, t], r, 3, s); }); } }
  // stone or concrete arches under an approach
  function arcade(k, W, s0, s1, style, step) {
    var P = posts(W, s0, s1, step, 4.6), i; for (i = 0; i < P.length; i++) { var q = W.at(P[i]); k.at(q.x, q.z, q.yaw); k.box(0, 0, W.hw * 2 - 0.4, 3, -0.2, q.y - 1.2, style, { plain: true, top: null }); k.at();
      if (!i) continue; var a = W.at(P[i - 1]), l = P[i] - P[i - 1], y = Math.min(a.y, q.y) - 1.2, rise = Math.min(l / 2 - 1.6, y - 2.6); if (rise < 0.8) continue;
      [-1, 1].forEach(function (m) { var u = W.p(m > 0 ? a : q, m * (W.hw - 0.25)), v = W.p(m > 0 ? q : a, m * (W.hw - 0.25)), ya = (m > 0 ? a.y : q.y) - 1.2, yb = (m > 0 ? q.y : a.y) - 1.2, n = 10, O = [0, ya, 0, 0.2], j, w = l / 2 - 1.5, t; O = [1.5, y - rise - 0.4]; for (j = 0; j <= n; j++) { t = PI * (1 - j / n); O.push(l / 2 + Math.cos(t) * w, y - rise - 0.4 + Math.sin(t) * rise); } O.push(l, y - rise - 0.4, l, yb, 0, ya, 0, y - rise - 0.4); k.face(u[0], u[2], v[0], v[2], 0, O, [], style, { deep: W.hw, rim: false }); });
      var C = [], j; for (j = 0; j <= 10; j++) { var t = PI * (1 - j / 10), sq = W.at((P[i] + P[i - 1]) / 2 + Math.cos(t) * (l / 2 - 1.5)); sq.y = y - rise - 0.4 + Math.sin(t) * rise; C.push(sq); } k.sweep(C, [[W.hw - 0.3, 0], [-W.hw + 0.3, 0]], style); }
  }
  // steel legs and cross beams under a raised road
  function legs(k, W, s0, s1, step, s, wide, foot) { posts(W, s0, s1, step, 3.4).forEach(function (a) { var q = W.at(a), w = wide || W.hw - 1; k.at(q.x, q.z, q.yaw); k.box(0, 0, W.hw * 2 - 0.6, 0.9, q.y - 2.4, q.y - 1.1, s, { plain: true, under: true, top: null }); [-1, 1].forEach(function (m) { k.box(m * w, 0, 0.8, 0.8, foot || -0.2, q.y - 2.4, s, { plain: true, top: null }); k.box(m * w, 0, 1.4, 1.4, foot || -0.2, 0.7, 'conc', { plain: true }); var lx = q.x - q.tz * m * w, lz = q.z + q.tx * m * w; if (RP.Roads.near(lx, lz, 16).every(function (n) { return n.e.deck || n.d > n.e.w / 2 + 0.7; })) { solid(k, W, q, m * w, 0, 0.45, 0.45, -0.2, q.y - 2.4); } });   /* (something to bump into and to hide behind, unless it stands in a lane) */ k.at(); }); }
  function flag(k, x, y, z, yaw) { k.at(x, z, yaw, y); k.tube([[0, 0, 0], [0, 13, 0]], [0.16, 0.08], 6, 'steel'); for (var i = 0; i < 7; i++) for (var j = 0; j < 3; j++) { var c = i > 2 && j === 0 ? 'stripe2' : 'stripe' + (i % 2), y0 = 8.4 + i * 0.6, w = function (t) { return Math.sin(t * 2.2) * 0.35; }, a = [j * 2.3, y0, w(j)], b = [j * 2.3 + 2.3, y0, w(j + 1)], d = [b[0], y0 + 0.6, b[2]], e = [a[0], y0 + 0.6, a[2]]; k.quad(a, b, d, e, c); k.quad(b, a, e, d, c); } k.at(); }

  B.kit = { Way: Way, path: path, free: free, bar: bar, posts: posts, solid: solid, beam: beam, lean: lean, road: road, paint: paint, pieces: pieces, hang: hang, hangers: hangers, arcade: arcade, legs: legs, flag: flag };

  // ------------------------------------------------------------------ the raised highways (the FDR Drive has its own file, fdrdrive.js), the ramps round Grand Central, the Pulaski Bridge
  function viaduct(W, i) {
    var st = W.d.style, park = st === 'park', id = 'viaduct' + i + '_'; var m = W.at(W.len / 2);
    L.add(id, { x: m.x, z: m.z, near: 0, group: 'v' + i, seen: 1300, cut: i === 11 || i === 10 ? [[-1388.1, -2001, 2]] : [], shell: function (k) { road(k, W, { deep: park ? 1 : 1.5, edge: park ? 'lime' : 'conc', under: park ? 'lime' : 'girder', wall: park ? 1.05 : 0.95 }); if (park) legs(k, W, 0, W.len, 9, 'lime', W.hw - 0.8); else legs(k, W, 0, W.len, 22, W.at(W.len / 2).y > 9 ? 'conc' : 'girder', W.hw - 1); } });
    pieces(id, W, 0, W.len, function (k, a, b) { paint(k, W, a, b, { lamps: park ? null : 'girder' }); }, null);
  }

  // ------------------------------------------------------------------ the tower the Park Avenue roads run through (1929), with its lantern
  S('pk', { kind: 1, bay: 3.3, fh: 3.75, w: 1.4, h: 2.0, sill: 0.9, n: 1, dep: 0.3, px: 1, py: 2, tex: 'stone', wall: '#b9a88c', mu: '#4a4640', jw: 0, jh: 0.9, bl: 0.4, e: 1.2 }); S('pkP', { kind: 0, jw: 1.6 }, 'pk'); S('pkRoof', { kind: 0, tex: 'stucco', wall: '#5f7a6c', rough: 0.6, jh: 1.4 }); S('tunnel', { kind: 0, tex: 'stone', wall: '#8f8676', jw: 1.2, jh: 0.6 });
  function parkTower(E, V) {
    L.add('parkTower', {
      x: 887, z: -47, near: 0, cut: [[895.2, -51.5, 3]],
      shell: function (k) {
        var B = [835.4, -77, 939.6, -77, 939.6, -16.6, 835.4, -16.6], C = [939.6, -77, 939.6, -58, 926, -58, 926, -37, 939.6, -37, 939.6, -16.6, 835.4, -16.6, 835.4, -41.2, 869, -41.2, 869, -53.6, 835.4, -53.6], N = [835.4, -77].concat(C), M = [835.4, -77, 869.9, -77, 874, -71.4, 914, -71.4, 917.7, -77].concat(C), i,   /* (above the arches each side wing has a court open to its street: laser scan of 2017) */
          T = [874.2, -71.3, 913.6, -71.3, 913.6, -26.9, 874.2, -26.9];
        k.at(887.5, -77, PI); k.face(-52.1, 0, 52.1, 0, 0, [0, 0, 104.2, 0, 104.2, 21, 0, 21], [k.arch(36.6, 0, 9.6, 7, 14), k.arch(55.6, 0, 9.6, 7, 14), k.arch(20, 0, 5, 6, 10), k.arch(72.2, 0, 5, 6, 10)], 'pkP', { deep: 1, noFoot: true }); [-32.1, 20.1].forEach(function (x) { k.quad([x - 2.5, 0, -1], [x + 2.5, 0, -1], [x + 2.5, 8.6, -1], [x - 2.5, 8.6, -1], 'winBig'); });
        k.at(887.5, -16.6, 0); var h = [E, V].map(function (W) { for (var s = 0; s < W.len; s += 0.5) { var a = W.at(s), b = W.at(s + 0.5); if ((a.z + 16.6) * (b.z + 16.6) <= 0) return a.x - 887.5 + 52.1; } return 20; }); k.face(-52.1, 0, 52.1, 0, 0, [0, 0, 104.2, 0, 104.2, 21, 0, 21], h.map(function (u) { return [u - 6.8, 0.1, u + 6.8, 0.1, u + 6.8, 12.4, u - 6.8, 12.4]; }), 'pkP', { deep: 0.6 }); k.at();
        k.wall(835.4, -16.6, 835.4, -77, 0, 21, 'pk'); k.wall(939.6, -77, 939.6, -16.6, 0, 21, 'pk');
        [E, V].forEach(function (W) { var A = [], s; for (s = 0; s <= W.len; s += 2) { var q = W.at(s); if (q.z < -17.4 && q.z > -76) A.push(q); } if (A.length > 2) { A = W.run(A[0].s, A[A.length - 1].s, 3); k.sweep(A, [[4.9, -7], [4.9, 5.4], [-4.9, 5.4], [-4.9, -7]], 'tunnel'); for (s = 0; s <= W.len; s += 1.5) { q = W.at(s); if (q.z < -17.4 && q.z > -76) { var u = W.at(s + 0.5), l = Math.hypot(u.x - q.x, u.z - q.z) || 1, dx = (u.x - q.x) / l, dz = (u.z - q.z) / l; [-5.15, 5.15].forEach(function (o) { k.solid(q.x - dz * o, q.z + dx * o, 0.22, 0.85, 0, 13, Math.atan2(dx, dz)); }); } }   /* (its walls, all the way through) */ for (s = A[0].s + 5; s < A[A.length - 1].s; s += 9) k.sweep(W.run(s, s + 3, 3), [[0.2, 5.3], [-0.2, 5.3]], 'bulb'); } });
        k.prism(N, 21, 62, 'pk', { each: function (i, x0, z0, x1, z1) { return z0 < -76 && z1 < -76 ? false : null; } }); k.prism([835.4, -77, 869.9, -77, 874, -71.4, 914, -71.4, 917.7, -77, 939.6, -77, 939.6, -60, 835.4, -60], 21, 62, 'pk', { sides: [0, 1, 2, 3, 4] }); k.cap(B, 21, 'pkP'); k.cap(M, 62, 'gravel'); [[838, -75.5, 866, -57, 67], [839, -29.5, 872, -20.5, 70.5], [917.5, -34, 933, -20, 65]].forEach(function (q) { k.prism(L.wound([q[0], q[1], q[2], q[1], q[2], q[3], q[0], q[3]]), 62, q[4], 'pk'); k.cap(L.wound([q[0], q[1], q[2], q[1], q[2], q[3], q[0], q[3]]), q[4], 'gravel'); });
        k.cornice(B, 20, [[0, 0], [0.5, 0.3], [0.6, 1], [0, 1.2]], 'pkP'); k.cornice(M, 60.6, [[0, 0], [0.4, 0.5], [0.9, 0.9], [0.9, 1.6], [0, 2.4], [-0.4, 2.4]], 'pkP');
        k.prism(T, 62, 123, 'pk', { t: 1 }); k.cornice(T, 118, [[0, 0], [0.5, 0.3], [0.5, 1], [0, 1.2]], 'pkP'); k.flood = ['#ffdf9a', 1.0, 1.5, 116, 165]; k.cornice(T, 122, [[0, 0], [0.6, 0.6], [1.5, 1.2], [1.6, 2.2], [0, 2.6], [0, 3.6]], 'pkP'); k.cap(T, 124, 'gravel');
        k.at(893.9, -49.1, 0); k.loft([[125, 18.6, 21], [135, 14.2, 16.6], [143, 7.4, 8.6], [144.4, 6.4, 6.4]].map(function (c) { return [[-c[1], c[0], -c[2]], [c[1], c[0], -c[2]], [c[1], c[0], c[2]], [-c[1], c[0], c[2]]]; }), 'pkRoof', { flat: true, close: true, flip: true }); k.cap([-6.4, -6.4, 6.4, -6.4, 6.4, 6.4, -6.4, 6.4], 144.4, 'pkRoof');
        for (var f = 0; f < 4; f++) { k.at(893.9, -49.1, f * PI / 2); var d = f & 1 ? 17.2 : 19.6; for (i = -1; i < 2; i++) { k.box(i * 9.5, d - 1, 3.6, 4, 125, 131, 'pkP'); k.pediment(i * 9.5, 131, d + 1, 4.2, 1.6, 0.2, 'gold'); k.quad([i * 9.5 - 1, 126, d + 1.04], [i * 9.5 + 1, 126, d + 1.04], [i * 9.5 + 1, 130, d + 1.04], [i * 9.5 - 1, 130, d + 1.04], 'winBig'); } } k.at(893.9, -49.1, 0);
        k.lathe(0, 0, [[5, 144.4], [5, 146], [3.6, 146.2], [3.6, 152.4], [4.3, 152.8], [4.3, 153.6]], 8, 'pkP', { flat: true }); k.lathe(0, 0, [[4, 153.4], [3.2, 156], [1.4, 158.4], [0.9, 160.4], [0.9, 161.6], [0.2, 163], [0, 166]], 12, 'gold'); k.flood = null; k.at();
        k.solid(887.5, -46.8, 52.1, 30.2, 13, 21); k.solid(919.6, -75.7, 2.7, 0.3, 0, 13); k.solid(867.4, -75.7, 2.7, 0.3, 0, 13); k.solid(887.5, -67.5, 52.1, 9.5, 21, 62); k.solid(887.5, -26.8, 52.1, 10.2, 21, 62); k.solid(897.5, -47.4, 28.5, 10.7, 21, 62); k.solid(852.2, -55.8, 16.8, 2.2, 21, 62); k.solid(852.2, -39.1, 16.8, 2.1, 21, 62); k.solid(893.5, -50, 3.6, 26, 0, 13); k.solid(856, -57, 20, 19.5, 0, 13); k.solid(931, -60, 8.6, 16.5, 0, 13);
      }
    });
  }

  function build() {
    if (!RP.Roads || !RP.Roads.decks) return;
    RP.Roads.decks.forEach(function (d, i) { if (d.e == null) return; var W = new Way(d); if (!W.e || !W.e.Y) return; W.i = i; B.list.push(W); }); B.list.forEach(function (W) { (B.make[W.d.name] || B.make[W.d.style] || viaduct)(W, W.i); });
    // (collide.js rails run on through the places where the ramps meet: ours, with the gaps, stand there instead)
    if (RP.Collide && RP.Collide.decks && RP.W) { var out = RP.Collide.decks.filter(function (b) { return b.kind === 'rail' && b.x > 800 && b.x < 980 && b.z > -110 && b.z < 410; }); RP.W.drop(out); RP.Collide.decks = RP.Collide.decks.filter(function (b) { return out.indexOf(b) < 0; }); }
    var P = B.list.filter(function (W) { return W.d.style === 'park' && W.len > 200; }); if (P.length === 2) parkTower(P[0].at(P[0].len / 2).x > 893 ? P[0] : P[1], P[0].at(P[0].len / 2).x > 893 ? P[1] : P[0]);
  }
  L.before = (L.before || []).concat(build);
})();
