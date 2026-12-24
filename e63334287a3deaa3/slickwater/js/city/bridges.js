/*
 * The East River bridges and the raised highways: the Brooklyn, Manhattan, Williamsburg and Queensboro bridges with their towers, cables,
 * trusses and walkways, the FDR and West Side viaducts, the ramps round Grand Central and the Pulaski Bridge.
 *
 * The roads' middle lines and heights are the street network's (RP.Roads.decks), and collide.js makes them solid; this draws them and adds
 * the towers' own walls. s: metres along a deck from its Manhattan end; off: metres to the right of its middle when you go that way.
 * Built with the landmarks' kit (landmarks.js): what you see from afar is in the one shared mesh, what you see close up is made in
 * pieces of about 130 m as you come near. Measurements from the bridges' published figures; where they stand from tools/landmarks/under.py.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, K = L.Kit.prototype, S = L.style, PI = Math.PI, B = RP.Bridges = { list: [] };

  S('road', { kind: 0, tex: 'tar', wall: '#4b4c4e', rough: 0.9, grit: 0.7 }); S('paint', { kind: 0, tex: 'stucco', wall: '#d6d5cf', rough: 0.7, grit: 0.4 }); S('paintY', { wall: '#d8a92e' }, 'paint');
  S('conc', { kind: 0, tex: 'concrete', wall: '#a39d92', jw: 4.8, rough: 0.85 }); S('girder', { kind: 0, tex: 'stucco', wall: '#6c7a72', rough: 0.6 });
  S('bbStone', { kind: 0, tex: 'stone', wall: '#a1968a', jw: 1.7, jh: 0.75, rough: 0.85 }); S('bbStoneP', { jw: 0, jh: 0 }, 'bbStone'); S('bbSteel', { kind: 0, tex: 'stucco', wall: '#9c8a75', rough: 0.6, grit: 0.4 }); S('planks', { kind: 2, bay: 0, fh: 0.16, h: 0.018, mw: 0, wall: '#8d7a5f', sp: '#3c3226', tex: 'stucco', rough: 0.85 }); S('wire', { kind: 0, tex: 'stucco', wall: '#8f8a80', rough: 0.55, grit: 0.2 });
  S('mbSteel', { kind: 0, tex: 'stucco', wall: '#6a8193', rough: 0.55, grit: 0.4 }); S('wbSteel', { kind: 0, tex: 'stucco', wall: '#8b8f92', rough: 0.55, grit: 0.45 }); S('qbSteel', { kind: 0, tex: 'stucco', wall: '#8c8069', rough: 0.6, grit: 0.5 }); S('bulb', { kind: 4, tex: 'stucco', wall: '#fff3d6', sp: '#c9c7bf', glow: 2.4, grit: 0 });
  ['#8d2430', '#d3cfc6', '#26375f'].forEach(function (c, i) { S('stripe' + i, { kind: 0, tex: 'stucco', wall: c, rough: 0.85, grit: 0.2 }); });

  // ------------------------------------------------------------------ along a deck
  function Way(d) { this.d = d; this.e = RP.Roads.E[d.e]; this.len = this.e.L; this.hw = d.hw; }
  Way.prototype.at = function (s) { var p = RP.Roads.at(this.e, Math.max(0, Math.min(this.len, s)), 0, {}); return { s: s, x: p.x, y: p.y, z: p.z, yaw: p.yaw, tx: Math.sin(p.yaw), tz: Math.cos(p.yaw) }; };
  Way.prototype.points = function () { for (var A = [], s = 0; s <= this.len; s += 2) A.push(this.at(s)); return A; };   // one every 2 m; joined() asks for them hundreds of times
  // smooth headings at a list of stations, so strips have no kinks
  Way.prototype.run = function (s0, s1, step) {
    var n = Math.max(1, Math.ceil((s1 - s0) / step)), A = [], i; for (i = 0; i <= n; i++) A.push(this.at(s0 + (s1 - s0) * i / n));
    var self = this; A.forEach(function (p) { var a = self.at(p.s - 3), b = self.at(p.s + 3), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; p.yaw = Math.atan2(p.tx, p.tz); }); return A;
  };
  Way.prototype.p = function (q, off, h) { return [q.x - q.tz * off, q.y + (h || 0), q.z + q.tx * off]; };
  // a profile [[off, height] ...] swept along stations; seen from the end you leave, it is drawn clockwise (top from left to right)
  K.sweep = function (A, prof, s, o) {
    o = o || {}; for (var j = 0; j + 1 < prof.length; j++) {
      var a = prof[j], b = prof[j + 1], w = Math.hypot(b[0] - a[0], b[1] - a[1]); if (w < 1e-3) continue; var no = -(b[1] - a[1]) / w, nh = (b[0] - a[0]) / w, k = this.n, i;
      for (i = 0; i < A.length; i++) { var q = A[i], y = o.flat != null ? o.flat : q.y, nx = -q.tz * no, nz = q.tx * no; this.v(q.x - q.tz * a[0], y + a[1], q.z + q.tx * a[0], nx, nh, nz, q.s, a[1] + j * 3, s, 1); this.v(q.x - q.tz * b[0], y + b[1], q.z + q.tx * b[0], nx, nh, nz, q.s, a[1] + j * 3 + w, s, 1); }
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
  function road(k, W, o) {
    var h = W.hw, A = lean(W.run(0, W.len, 9)), w = o.wall || 0.85; k.sweep(A, [[-h, 0], [h, 0]], 'road'); k.sweep(A, [[h, 0], [h, -o.deep], [-h, -o.deep], [-h, 0]], o.edge); if (o.under) k.sweep(A, [[h - 1.2, -o.deep - 0.02], [-h + 1.2, -o.deep - 0.02]], o.under);
    // the parapets, left open where another deck joins
    [1, -1].forEach(function (m) {
      var R = [], s0 = 0, open = false, s, ends = W.len < 500 && W.d.style === 'park'; if (!ends) R.push([0, W.len]); else { for (s = 0; s <= W.len; s += 0.5) { var g = joined(W, W.at(s), m * (h - 0.15)); if (g && !open) { if (s - s0 > 0.6) R.push([s0, s]); open = true; } if (!g && open) { s0 = s; open = false; } } if (!open) R.push([s0, W.len]); }
      R.forEach(function (r) { var P = [[m * h, 0], [m * h, w], [m * (h - 0.3), w], [m * (h - 0.32), 0]]; k.sweep(r[1] - r[0] > W.len - 0.1 ? A : lean(W.run(r[0], r[1], 9)), m > 0 ? P.reverse() : P, o.edge);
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
  function cables(k, W, H, s0, s1, offs, r, s, lights) {
    offs.forEach(function (o, j) { var P = [], n = Math.ceil((s1 - s0) / 15), i; for (i = 0; i <= n; i++) { var a = s0 + (s1 - s0) * i / n, q = W.at(a), p = W.p(q, o); p[1] = H(a); P.push(p); } k.tube(P, r, 6, s);
      if (lights && (j === 0 || j === offs.length - 1)) for (a = s0 + 8; a < s1; a += 17) { q = W.at(a); p = W.p(q, o); k.lathe(p[0], p[2], [[0, H(a) + r], [0.36, H(a) + r + 0.36], [0, H(a) + r + 0.72]], 4, 'bulb'); } });
  }
  function hangers(k, W, H, s0, s1, offs, step, r, s, foot) { for (var a = Math.ceil(s0 / step) * step; a < s1; a += step) { var y = H(a), q = W.at(a); if (y == null || y - q.y < foot + 0.5) continue; offs.forEach(function (o) { var p = W.p(q, o), t = p.slice(); p[1] += foot; t[1] = y; k.tube([p, t], r, 3, s); }); } }
  // a lattice girder along the deck at an offset: chords, posts and crossed diagonals
  function truss(k, W, s0, s1, off, y0, y1, step, r, s, cross) { var n = Math.max(1, Math.round((s1 - s0) / step)), i, a = null; k.sweep(W.run(s0, s1, 13), bar(off, y1 - r, y1 + r, r * 2.4), s); if (y0 > 0.3) k.sweep(W.run(s0, s1, 13), bar(off, y0 - r, y0 + r, r * 2.4), s); for (i = 0; i <= n; i++) { var q = W.at(s0 + (s1 - s0) * i / n), b = [W.p(q, off, y0), W.p(q, off, y1)]; beam(k, b[0], b[1], r * 0.8, s); if (a) { if (cross || i & 1) beam(k, a[0], b[1], r * 0.62, s); if (cross || !(i & 1)) beam(k, a[1], b[0], r * 0.62, s); } a = b; } }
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

  // ------------------------------------------------------------------ the Brooklyn Bridge (1883): granite towers with pointed arches, a web of stays
  function brooklyn(W) {
    var T = [703, 1189], TOP = 82, back = [419, 1473], off = [-12.75, -2.5, 2.5, 12.75], H = hang(W, [[back[0], W.at(back[0]).y + 1, T[0], TOP - 2.6, null, 4], [T[0], TOP - 2.6, T[1], TOP - 2.6, 2.6], [T[1], TOP - 2.6, back[1], W.at(back[1]).y + 1, null, 4]]);
    // the walkway, over the traffic
    var w0 = 330, w1 = 1580, rise = 5.2, wy = function (s) { return rise * Math.max(0, Math.min(1, (s - w0) / 80, (w1 - s) / 80)); }, walk = function (a, b, step) { return W.run(a, b, step).map(function (q) { q.y += wy(q.s); return q; }); };
    L.add('brooklynBridge', {
      x: W.at(946).x, z: W.at(946).z, near: 0, group: 'bb',
      shell: function (k) {
        road(k, W, { deep: 1.7, edge: 'bbSteel', wall: 1.1 }); cables(k, W, H, back[0], back[1], off, 0.36, 'bbSteel', true); arcade(k, W, 60, back[0] - 6, 'bbStone', 15); arcade(k, W, back[1] + 6, W.len - 60, 'bbStone', 15);
        k.sweep(walk(w0, w1, 12), [[-2.3, 0], [2.3, 0], [2.3, -0.35], [-2.3, -0.35], [-2.3, 0]], 'planks'); var i, q;
        for (i = 0; i < 126; i++) { var a = w0 + i * 10, b = Math.min(w1, a + 10), s0 = W.at(a), s1 = W.at(b), h0 = s0.y + wy(a), h1 = s1.y + wy(b); if (a >= w1) break; k.solids.push({ x: (s0.x + s1.x) / 2, z: (s0.z + s1.z) / 2, hx: 2.3, hz: (b - a) / 2 + 0.1, y0: Math.min(h0, h1) - 0.35, y1: Math.max(h0, h1), ramp: [h0, h1], yaw: s0.yaw, deck: true, mat: 'wood', kind: 'deck' });
          if (T.every(function (t) { return Math.abs(t - (a + b) / 2) > 12.5; })) [-2.25, 2.25].forEach(function (o) { var u = W.p(s0, o), v = W.p(s1, o); k.solids.push({ x: (u[0] + v[0]) / 2, z: (u[2] + v[2]) / 2, hx: 0.08, hz: (b - a) / 2 + 0.1, y0: Math.min(h0, h1) - 0.35, y1: Math.max(h0, h1) + 1.1, ramp: [h0 + 1.1, h1 + 1.1], yaw: s0.yaw, mat: 'metal', see: true, kind: 'rail' }); }); }
        [back[0], back[1]].forEach(function (s) { q = W.at(s); k.at(q.x, q.z, q.yaw); k.box(0, 0, 29, 24, -0.2, q.y - 1.7, 'bbStone', { top: 'bbStoneP' }); k.at(); });
        T.forEach(function (s) {
          q = W.at(s); var y = q.y, f, wd = 21.2, dp = 7.6, r = y - 1.6; k.at(q.x, q.z, q.yaw); k.box(0, 0, 45, 19, -14, 1, 'bbStone', { top: 'bbStoneP' }); k.box(0, 0, 43.4, 16.8, 1, r, 'bbStone', { top: 'bbStoneP' }); k.cornice([-21.7, -8.4, 21.7, -8.4, 21.7, 8.4, -21.7, 8.4], r - 1.2, [[0, 0], [0.5, 0.3], [0.5, 1], [0, 1.2]], 'bbStoneP');
          k.flood = ['#ffe9c4', 0.45, 0.6, r, TOP]; var hh = TOP - 4 - r, spring = y + 21.5 - r, hole = function (c) { var P = [c - 5.15, 0, c + 5.15, 0], n = 9, i, R = 13.0; for (i = 0; i <= n; i++) { var t = i / n * Math.acos((R - 5.15) / R); P.push(c - (R - 5.15) + Math.cos(t) * R, spring + Math.sin(t) * R); } for (i = n - 1; i >= 0; i--) { t = i / n * Math.acos((R - 5.15) / R); P.push(c + (R - 5.15) - Math.cos(t) * R, spring + Math.sin(t) * R); } return P; };
          var O = [0, 0, wd * 2, 0, wd * 2 - 0.8, hh, 0.8, hh]; k.face(-wd, dp, wd, dp, r, O, [hole(wd - 6.95), hole(wd + 6.95)], 'bbStone', { deep: dp * 2, noFoot: true }); k.face(wd, -dp, -wd, -dp, r, O, [hole(wd - 6.95), hole(wd + 6.95)], 'bbStone');
          [-1, 1].forEach(function (z) { [[-17, 3.2], [0, 1.9], [17, 3.2]].forEach(function (c) { k.box(c[0], z * (dp + 0.5), c[1] * 2 * 0.72, 1.0, r, TOP - 6.5, 'bbStone', { plain: true }); }); });
          var P = [-wd + 0.8, -dp, wd - 0.8, -dp, wd - 0.8, dp, -wd + 0.8, dp]; k.cornice(P, TOP - 6.6, [[0, 0], [1.1, 0.6], [1.2, 1.6], [0.2, 1.9], [0.2, 3], [1.5, 3.6], [1.8, 4.8], [1.2, 5.6], [1.2, 6.6], [-1, 6.6]], 'bbStoneP'); k.cap(L.grow(P, 1.2), TOP, 'bbStoneP'); k.flood = null; k.at(); flag(k, q.x, TOP, q.z, q.yaw);
          [[-17, 4.75], [0, 1.65], [17, 4.75]].forEach(function (c) { solid(k, W, q, c[0], 0, c[1], 8.2, y - 2, TOP); }); solid(k, W, q, 0, 0, 21.2, 8, y + 34, TOP); var e0 = W.at(s - 11.5).y + rise, e1 = W.at(s + 11.5).y + rise; k.solids.push({ x: q.x, z: q.z, hx: 7.4, hz: 11.5, y0: Math.min(e0, e1) - 0.35, y1: Math.max(e0, e1), ramp: [e0, e1], yaw: q.yaw, deck: true, mat: 'wood', kind: 'deck' });
          [-1, 1].forEach(function (m) { var c = W.at(s + m * 11.4); [-1, 1].forEach(function (n) { k.solids.push({ x: c.x - c.tz * n * 4.85, z: c.z + c.tx * n * 4.85, hx: 2.55, hz: 0.08, y0: c.y + rise - 0.3, y1: c.y + rise + 1.1, yaw: c.yaw, mat: 'metal', see: true, kind: 'rail' }); solid(k, W, q, n * 7.35, m * 9.8, 0.08, 1.7, Math.min(e0, e1), Math.max(e0, e1) + 1.1);
            [0.35, 0.7, 1.1].forEach(function (h) { beam(k, W.p(c, n * 2.3, rise + h), W.p(c, n * 7.4, rise + h), 0.045, 'bbSteel'); }); for (var i = 0; i < 4; i++) beam(k, W.p(c, n * (2.3 + i * 1.7), rise), W.p(c, n * (2.3 + i * 1.7), rise + 1.1), 0.05, 'bbSteel'); }); });
          var A = walk(s - 11.5, s + 11.5, 6); k.sweep(A, [[-7.4, 0.02], [7.4, 0.02], [7.4, -0.4], [-7.4, -0.4], [-7.4, 0.02]], 'planks');
        });
      }
    });
    pieces('brooklynBridge', W, 0, W.len, function (k, a, b) {
      paint(k, W, a, b, { lamps: a < back[0] || b > back[1] ? 'bbSteel' : null }); var c = Math.max(a, back[0]), d = Math.min(b, back[1]), i, q, s;
      if (d > c) {
        hangers(k, W, H, c, d, off, 4.6, 0.045, 'wire', 0.4); [-12.75, -2.5, 2.5, 12.75].forEach(function (o) { truss(k, W, c, d, o, 0, o * o > 9 ? 2.9 : 5, 4.6, 0.11, 'bbSteel', true); });
        T.forEach(function (t) { for (var m = -1; m < 2; m += 2) for (i = 1; i < 24; i++) { s = t + m * i * 5; if (s < c || s >= d) continue; q = W.at(s); var tp = W.at(t); off.forEach(function (o) { var p = W.p(q, o, 0.6), u = W.p(tp, o); u[1] = TOP - 4 - i * 0.12; u[0] += tp.tx * m * 7.4; u[2] += tp.tz * m * 7.4; k.tube([p, u], 0.045, 3, 'wire'); }); } });
        for (s = Math.ceil(c / 9.2) * 9.2; s < d; s += 9.2) { q = W.at(s); beam(k, W.p(q, -2.5, 4.85), W.p(q, 2.5, 4.85), 0.14, 'bbSteel'); }
      }
      c = Math.max(a, w0); d = Math.min(b, w1); if (d > c) { var A = walk(c, d, 9); [-2.2, 2.2].forEach(function (o) { [0.35, 0.7, 1.1].forEach(function (h) { k.sweep(A, bar(o, h - 0.03, h + 0.03, 0.07), 'bbSteel'); }); }); k.sweep(A, [[-0.05, 0.03], [0.05, 0.03]], 'paint'); for (s = Math.ceil(c / 2.4) * 2.4; s < d; s += 2.4) { q = W.at(s); [-2.2, 2.2].forEach(function (o) { var h = wy(s); beam(k, W.p(q, o, h), W.p(q, o, h + 1.1), 0.05, 'bbSteel'); if (Math.round(s / 2.4) % 10 === 0) { k.tube([W.p(q, o, h), W.p(q, o, h + 3.6)], 0.06, 5, 'bbSteel'); var g = W.p(q, o, h + 3.6); k.lathe(g[0], g[2], [[0, g[1]], [0.2, g[1] + 0.12], [0.16, g[1] + 0.5], [0, g[1] + 0.6]], 6, 'bulb'); } }); if (h2(s)) { beam(k, W.p(q, 1.6, 0), W.p(q, 1.6, wy(s) - 0.35), 0.14, 'bbSteel'); beam(k, W.p(q, -1.6, 0), W.p(q, -1.6, wy(s) - 0.35), 0.14, 'bbSteel'); } } }
      function h2(s) { return Math.round(s / 2.4) % 4 === 0 && (s < back[0] || s > back[1]) && wy(s) > 0.8; }
    }, function (k, a, b) {
      var c = Math.max(a, back[0]), d = Math.min(b, back[1]); if (d <= c) return; hangers(k, W, H, c, d, [-12.75, 12.75], 13.8, 0.09, 'wire', 0.4); [-12.75, 12.75].forEach(function (o) { k.sweep(W.run(c, d, 26), bar(o, 2.7, 3, 0.3), 'bbSteel'); });
      T.forEach(function (t) { for (var m = -1; m < 2; m += 2) for (var i = 1; i < 8; i++) { var s = t + m * i * 15; if (s < c || s >= d) continue; var q = W.at(s), tp = W.at(t); [-12.75, 12.75].forEach(function (o) { var p = W.p(q, o, 0.6), u = W.p(tp, o); u[1] = TOP - 4.5; u[0] += tp.tx * m * 7.4; u[2] += tp.tz * m * 7.4; k.tube([p, u], 0.08, 3, 'wire'); }); } });
    }, 'bb');
  }

  // ------------------------------------------------------------------ the Manhattan Bridge (1909): blue steel, and its arch on Canal Street
  function manhattan(W) {
    var T = [806, 1254], TOP = 100, back = [585, 1475], off = [-18.7, -8.7, 8.7, 18.7], H = hang(W, [[back[0], W.at(back[0]).y + 2, T[0], TOP, null, 7], [T[0], TOP, T[1], TOP, 6.5], [T[1], TOP, back[1], W.at(back[1]).y + 2, null, 7]]), s = 'mbSteel';
    L.add('manhattanBridge', {
      x: W.at(1030).x, z: W.at(1030).z, near: 0, group: 'mb', cut: [[1577.3, 4519.4, 2], [1710.9, 4624.8, 2], [2795.4, 5465.1, 2]],
      shell: function (k) {
        road(k, W, { deep: 1.8, edge: s }); cables(k, W, H, back[0], back[1], off, 0.38, s, true); arcade(k, W, 90, back[0] - 8, 'granite', 17); arcade(k, W, back[1] + 8, W.len - 90, 'granite', 17); var q;
        back.forEach(function (a) { q = W.at(a); k.at(q.x, q.z, q.yaw); k.box(0, 0, 41, 30, -0.2, q.y - 1.8, 'granite'); [-19.4, 19.4].forEach(function (x) { k.box(x, 0, 3.4, 26, 0, q.y + 5, 'granite'); }); k.at(); });
        T.forEach(function (a) {
          q = W.at(a); var y = q.y, m, z; k.at(q.x, q.z, q.yaw); k.box(0, 0, 50, 24, -14, 6, 'granite'); k.flood = ['#d5e6ff', 0.6, 0.7, 6, TOP]; off.forEach(function (x) { k.prism([x - 1.7, -4.6, x + 1.7, -4.6, x + 1.7, 4.6, x - 1.7, 4.6], 6, y, s, { plain: true }); k.loft([[y, 1.6, 4.4], [y + 30, 1.35, 3.4], [TOP - 5, 1.15, 2.4]].map(function (c) { return [[x - c[1], c[0], -c[2]], [x + c[1], c[0], -c[2]], [x + c[1], c[0], c[2]], [x - c[1], c[0], c[2]]]; }), s, { flat: true, close: true, flip: true }); k.box(x, 0, 3.6, 6.4, TOP - 5, TOP - 1.4, s); k.lathe(x, 0, [[1.5, TOP - 1.4], [1.7, TOP], [0.9, TOP + 1.6], [0.2, TOP + 3.6], [0, TOP + 3.6]], 10, s); });
          [-3, 3].forEach(function (z) {   // crossed braces between the legs, an arch over the road, the lattice at the top
            for (m = 0; m < 3; m++) { var x0 = off[m] + 1.4, x1 = off[m + 1] - 1.4, zz = function (h) { return z * (1 - 0.35 * (h - y) / 60); }, Y = [y + 10.5, y + 27, y + 43, TOP - 9]; for (var i = 0; i < 3; i++) { beam(k, [x0, Y[i], zz(Y[i])], [x1, Y[i + 1], zz(Y[i + 1])], 0.38, s); beam(k, [x1, Y[i], zz(Y[i])], [x0, Y[i + 1], zz(Y[i + 1])], 0.38, s); beam(k, [x0, Y[i], zz(Y[i])], [x1, Y[i], zz(Y[i])], 0.5, s); } beam(k, [x0, Y[3], zz(Y[3])], [x1, Y[3], zz(Y[3])], 0.6, s); beam(k, [x0, 9, z], [x1, y - 3, z], 0.45, s); beam(k, [x1, 9, z], [x0, y - 3, z], 0.45, s); }
            var P = [], n; for (n = 0; n <= 10; n++) { var t = PI * n / 10; P.push([Math.cos(t) * 7.2, TOP - 16 + Math.sin(t) * 6, z * 0.65]); } k.tube(P, 0.4, 4, s); });
          k.box(0, 0, 41, 4.4, TOP - 9, TOP - 5, s, { under: true }); k.flood = null; k.at(); off.forEach(function (x) { solid(k, W, q, x, 0, 1.7, 4.6, 0, TOP); });
        });
        // the arch and the colonnade at Canal Street, after the city gates of Paris
        q = W.at(26); k.at(q.x, q.z, q.yaw + PI); k.flood = ['#ffeccc', 0.7, 0.4, 0, 24]; var O = [0, 0, 21.6, 0, 21.6, 21.5, 0, 21.5], A = [k.arch(10.8, 0, 13.4, 6.6, 18)]; k.face(-10.8, 4.6, 10.8, 4.6, 0, O, A, 'marble', { deep: 9.2, noFoot: true }); k.face(10.8, -4.6, -10.8, -4.6, 0, O, A, 'marble'); var R = [-10.8, -4.6, 10.8, -4.6, 10.8, 4.6, -10.8, 4.6]; k.cap(R, 21.5, 'marbleP'); k.cornice(R, 15.4, [[0, 0], [0.4, 0.4], [0.5, 1.4], [1.3, 1.9], [1.4, 2.7], [0, 2.9]], 'marbleP'); k.cornice(R, 20.6, [[0, 0], [0.4, 0.3], [0.5, 0.9], [-0.5, 1.6]], 'marbleP');
        [-1, 1].forEach(function (m) { k.box(m * 8.8, 5.2, 2.6, 1.6, 0, 14.6, 'marble', { plain: true }); k.figure(m * 8.8, 15.6 + 2.8, 4.6, 3.2, 'marbleP', { w: 1.4 }); for (var i = 0; i < 7; i++) { var t = 0.1 + i * 0.17, x = m * (20.4 + Math.sin(t) * 13), z = 6 + (1 - Math.cos(t)) * 22 - 3; k.column(x, z, 0.62, 0, 8.4, 'marbleP', { order: 0, n: 8 }); } var C = []; for (i = 0; i < 8; i++) { t = 0.02 + i * 0.17; C.push([m * (20.4 + Math.sin(t) * 13), 9.1, 3 + (1 - Math.cos(t)) * 22]); } k.tube(C, 1.0, 4, 'marbleP', { turn: PI / 4 }); }); k.flood = null; k.at();
        [-8.75, 8.75].forEach(function (x) { solid(k, W, q, x, 0, 2.05, 4.8, 0, 21); });
      }
    });
    pieces('manhattanBridge', W, 0, W.len, function (k, a, b) { paint(k, W, a, b, { lamps: a < back[0] || b > back[1] ? s : null }); var c = Math.max(a, back[0]), d = Math.min(b, back[1]); if (d <= c) return; hangers(k, W, H, c, d, off, 6, 0.06, 'wire', 5.6); off.forEach(function (o) { truss(k, W, c, d, o * 0.985, 0, 5.8, 6, 0.17, s, false); }); for (var x = Math.ceil(c / 12) * 12; x < d; x += 12) { var q = W.at(x); beam(k, W.p(q, -18.4, 5.9), W.p(q, 18.4, 5.9), 0.24, s); } },
      function (k, a, b) { var c = Math.max(a, back[0]), d = Math.min(b, back[1]); if (d <= c) return; hangers(k, W, H, c, d, [-18.7, 18.7], 18, 0.11, 'wire', 5.6); [-18.4, 18.4].forEach(function (o) { truss(k, W, c, d, o, 0, 5.8, 18, 0.2, s, false); }); }, 'mb');
  }

  // ------------------------------------------------------------------ the Williamsburg Bridge (1903): grey steel, all lattice, its outer spans on trestles
  function williamsburg(W) {
    var T = [990, 1478], TOP = 93, back = [790, 1678], off = [-18.4, -9, 9, 18.4], H = hang(W, [[back[0], W.at(back[0]).y + 1, T[0], TOP, null, 0], [T[0], TOP, T[1], TOP, 13], [T[1], TOP, back[1], W.at(back[1]).y + 1, null, 0]]), s = 'wbSteel';
    L.add('williamsburgBridge', {
      x: W.at(1234).x, z: W.at(1234).z, near: 0, group: 'wb', cut: [[3817.5, 3698.4, 2]],
      shell: function (k) {
        road(k, W, { deep: 1.8, edge: s }); cables(k, W, H, back[0], back[1], off, 0.38, s, true); legs(k, W, 80, back[0] - 14, 20, s, W.hw - 1.4); legs(k, W, back[1] + 14, W.len - 80, 20, s, W.hw - 1.4); var q;
        back.forEach(function (a) { q = W.at(a); k.at(q.x, q.z, q.yaw); k.box(0, 0, 44, 28, -0.2, q.y - 1.8, 'granite'); k.at(); });
        [(back[0] + T[0]) / 2, (back[1] + T[1]) / 2].forEach(function (a) { q = W.at(a); k.at(q.x, q.z, q.yaw); [-15, 15].forEach(function (x) { k.box(x, 0, 2, 2.6, -8, q.y - 1.8, s, { plain: true }); }); beam(k, [-15, 2, 0], [15, q.y - 3, 0], 0.4, s); beam(k, [15, 2, 0], [-15, q.y - 3, 0], 0.4, s); k.at(); });
        T.forEach(function (a) {
          q = W.at(a); var y = q.y, i, m; k.at(q.x, q.z, q.yaw); [-20, 20].forEach(function (x) { k.box(x, 0, 14, 24, -14, 7, 'granite'); }); k.flood = ['#fff0d8', 0.5, 0.6, 7, TOP]; var LV = [7, y - 4, y + 15, y + 34, TOP - 12, TOP - 1], X = function (h) { return 21.6 - 3 * (h - 7) / (TOP - 8); }, Z = function (h) { return 7.4 - 4.6 * (h - 7) / (TOP - 8); };
          [-1, 1].forEach(function (m) { [-1, 1].forEach(function (z) { [0, 3.2].forEach(function (d) { beam(k, [m * (X(7) - d), 7, z * Z(7)], [m * (X(TOP) - d * 0.8), TOP - 1, z * Z(TOP)], 0.62, s); }); });
            for (i = 0; i + 1 < LV.length; i++) { var u = LV[i], v = LV[i + 1]; beam(k, [m * X(u), u, -Z(u)], [m * X(v), v, Z(v)], 0.3, s); beam(k, [m * X(u), u, Z(u)], [m * X(v), v, -Z(v)], 0.3, s); beam(k, [m * X(v), v, -Z(v)], [m * X(v), v, Z(v)], 0.4, s); [-1, 1].forEach(function (z) { var n = 4, j; for (j = 0; j < n; j++) { var p = u + (v - u) * j / n, r = u + (v - u) * (j + 1) / n, o = j & 1; beam(k, [m * (X(p) - (o ? 3.2 : 0)), p, z * Z(p)], [m * (X(r) - (o ? 0 : 3.2)), r, z * Z(r)], 0.2, s); } }); } });
          [-1, 1].forEach(function (z) { [[2, 3], [3, 4]].forEach(function (c) { var u = LV[c[0]], v = LV[c[1]]; beam(k, [-X(u) + 3, u, z * Z(u)], [X(v) - 3, v, z * Z(v)], 0.42, s); beam(k, [X(u) - 3, u, z * Z(u)], [-X(v) + 3, v, z * Z(v)], 0.42, s); beam(k, [-X(u), u, z * Z(u)], [X(u), u, z * Z(u)], 0.6, s); }); beam(k, [-X(LV[4]), LV[4], z * Z(LV[4])], [X(LV[4]), LV[4], z * Z(LV[4])], 0.7, s); beam(k, [-X(7), 9, z * Z(9)], [X(y), y - 4, z * Z(y)], 0.4, s); beam(k, [X(7), 9, z * Z(9)], [-X(y), y - 4, z * Z(y)], 0.4, s); });
          k.box(0, 0, 40, 6.6, TOP - 1.4, TOP + 0.6, s, { under: true }); [-1, 1].forEach(function (m) { k.box(m * 18, 0, 5, 5.4, TOP + 0.6, TOP + 3, s); k.lathe(m * 18, 0, [[2, TOP + 3], [0.3, TOP + 6.5], [0, TOP + 9]], 8, s); }); k.flood = null; k.at(); [-20.2, 20.2].forEach(function (x) { solid(k, W, q, x, 0, 2.2, 7, 0, TOP); });
        });
      }
    });
    pieces('williamsburgBridge', W, 0, W.len, function (k, a, b) { paint(k, W, a, b, { lamps: s }); var c = Math.max(a, back[0]), d = Math.min(b, back[1]); if (d <= c) return; hangers(k, W, H, Math.max(c, T[0]), Math.min(d, T[1]), off, 6.1, 0.06, 'wire', 11); [-17.4, 17.4].forEach(function (o) { truss(k, W, c, d, o, 0, 11.6, 6.1, 0.2, s, false); k.sweep(W.run(c, d, 13), bar(o, 5.6, 5.9, 0.3), s); }); for (var x = Math.ceil(c / 12.2) * 12.2; x < d; x += 12.2) { var q = W.at(x); beam(k, W.p(q, -17.4, 11.6), W.p(q, 17.4, 11.6), 0.24, s); } },
      function (k, a, b) { var c = Math.max(a, back[0]), d = Math.min(b, back[1]); if (d <= c) return; hangers(k, W, H, Math.max(c, T[0]), Math.min(d, T[1]), [-18.4, 18.4], 18.3, 0.11, 'wire', 11); [-17.4, 17.4].forEach(function (o) { truss(k, W, c, d, o, 0, 11.6, 12.2, 0.24, s, false); }); }, 'wb');
  }

  // ------------------------------------------------------------------ the Queensboro Bridge (1909): no cables, one long web of steel that peaks over its four piers
  function queensboro(W) {
    var N = [287, 430, 790, 982, 1282, 1422], s = 'qbSteel', w = 14.9, peak = 47, low = [0, 0, 14, 20, 14.5, 0];
    function top(a) { if (a <= N[0] || a >= N[5]) return 0; for (var i = 0; i < 5; i++) if (a <= N[i + 1]) { var t = (a - N[i]) / (N[i + 1] - N[i]); if (i === 0) return 10 + (peak - 10) * Math.pow(t, 1.7); if (i === 4) return 10 + (peak - 10) * Math.pow(1 - t, 1.7); var c = Math.abs(t * 2 - 1), l = [0, 14, 22, 14][i]; return l + (peak - l) * Math.pow(c, i === 2 ? 1.9 : 2.3); } return 0; }
    var P = []; for (var i = 0; i < 5; i++) { var n = Math.round((N[i + 1] - N[i]) / 15 / 2) * 2, j; for (j = 0; j < n; j++) P.push([N[i] + (N[i + 1] - N[i]) * j / n, j, n, i]); } P.push([N[5], 0, 1, 5]);
    L.add('queensboroBridge', {
      x: W.at(886).x, z: W.at(886).z, near: 0, group: 'qb', cut: [[1712.3, -1186.5, 2], [1811.9, -1173.4, 2], [3595.2, -1150.9, 2]],
      shell: function (k) {
        road(k, W, { deep: 1.9, edge: s }); arcade(k, W, 70, N[0] - 6, 'granite', 18); arcade(k, W, N[5] + 6, W.len - 70, 'granite', 18); var q, i, m;
        for (i = 0; i < P.length; i++) { var a = W.at(P[i][0]), h = Math.max(9.5, top(P[i][0])), b = i + 1 < P.length ? W.at(P[i + 1][0]) : null, g = b && Math.max(9.5, top(P[i + 1][0]));
          for (m = -1; m < 2; m += 2) { var A0 = W.p(a, m * w, 0), A1 = W.p(a, m * w, h); beam(k, A0, A1, 0.42, s); if (b) { var B0 = W.p(b, m * w, 0), B1 = W.p(b, m * w, g), up = P[i][1] < P[i][2] / 2; beam(k, A1, B1, 0.72, s); beam(k, up ? A1 : A0, up ? B0 : B1, 0.4, s); if (Math.max(h, g) > 30) { var mid = function (u, v) { return [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2]; }; beam(k, mid(A0, A1), mid(up ? A1 : A0, up ? B0 : B1), 0.26, s); beam(k, mid(B0, B1), mid(up ? A1 : A0, up ? B0 : B1), 0.26, s); } } }
          beam(k, W.p(a, -w, 9.5), W.p(a, w, 9.5), 0.42, s); if (h > 13) beam(k, W.p(a, -w, h), W.p(a, w, h), 0.36, s); }
        k.sweep(W.run(N[0], N[5], 15), [[-w, 9.9], [-10.6, 9.9], [-10.6, 9.3], [10.6, 9.3], [10.6, 9.9], [w, 9.9]].slice(1, 5), s); k.sweep(W.run(N[0] + 4, N[5] - 4, 15), [[-10.4, 9.95], [10.4, 9.95]], 'road'); k.sweep(W.run(N[0] + 4, N[5] - 4, 15), [[10.4, 9.1], [-10.4, 9.1]], s); [-w, w].forEach(function (o) { k.sweep(W.run(N[0], N[5], 15), bar(o, -1.9, 0.9, 0.9), s); });
        N.slice(1, 5).forEach(function (a) {
          q = W.at(a); var y = q.y; k.at(q.x, q.z, q.yaw); [-w, w].forEach(function (x) { k.box(x, 0, 9, 14, -14, y - 2.4, 'granite', { top: 'granite' }); k.cornice([x - 4.5, -7, x + 4.5, -7, x + 4.5, 7, x - 4.5, 7], y - 4, [[0, 0], [0.7, 0.5], [0.8, 1.5], [0, 1.7]], 'granite'); }); k.flood = ['#fff0d0', 0.4, 0.8, y, y + 60];
          [-w, w].forEach(function (x) { k.box(x, 0, 2.6, 5.2, y - 2.4, y + peak + 1, s); k.box(x, 0, 3.4, 6, y + peak + 1, y + peak + 2.2, s, { under: true }); [[-2, 2.4], [2, 2.4], [0, 3.6]].forEach(function (c) { var h = y + peak + 2.2; k.lathe(x, c[0], [[0.9, h], [0.8, h + c[1]], [1.2, h + c[1] + 0.3], [0.7, h + c[1] * 1.4], [0.12, h + c[1] * 2.5], [0.3, h + c[1] * 2.6], [0, h + c[1] * 2.9]], 8, s); }); });
          [16, 31, peak - 4].forEach(function (h, i) { beam(k, [-w, y + h, 0], [w, y + h, 0], 0.7, s); if (i < 2) { var g = [16, 31, peak - 4][i + 1]; beam(k, [-w, y + h, 0], [w, y + g, 0], 0.36, s); beam(k, [w, y + h, 0], [-w, y + g, 0], 0.36, s); } }); k.flood = null; k.at(); [-w, w].forEach(function (x) { solid(k, W, q, x, 0, 1.4, 2.7, y - 2, y + peak); }); });
      }
    });
    pieces('queensboroBridge', W, 0, W.len, function (k, a, b) { paint(k, W, a, b, { lamps: a < N[0] || b > N[5] ? s : null }); var c = Math.max(a, N[0]), d = Math.min(b, N[5]); if (d <= c) return; for (var x = Math.ceil(c / 5) * 5; x < d; x += 5) { var q = W.at(x); beam(k, W.p(q, -w, 8.9), W.p(q, w, 8.9), 0.16, s); if (x % 30 === 0) { var g = W.p(q, 0, 8.7); k.at(g[0], g[2], q.yaw); k.box(0, 0, 6, 0.3, g[1] - 0.12, g[1], 'bulb', { plain: true, under: true }); k.at(); } } [-w + 0.6, w - 0.6].forEach(function (o) { [0.5, 1.1].forEach(function (h) { k.sweep(W.run(c, d, 13), bar(o, h - 0.05, h + 0.05, 0.1), s); }); }); }, null);
  }

  // ------------------------------------------------------------------ the raised highways, the ramps round Grand Central, the Pulaski Bridge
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
    if (!RP.Roads || !RP.Roads.decks) return; var F = { brooklyn: brooklyn, manhattan: manhattan, williamsburg: williamsburg, queensboro: queensboro };
    RP.Roads.decks.forEach(function (d, i) { if (d.e == null) return; var W = new Way(d); if (!W.e || !W.e.Y) return; W.i = i; B.list.push(W); }); B.list.forEach(function (W) { (F[W.d.style] || viaduct)(W, W.i); });
    // (collide.js rails run on through the places where the ramps meet: ours, with the gaps, stand there instead)
    if (RP.Collide && RP.Collide.decks && RP.W) { var out = RP.Collide.decks.filter(function (b) { return b.kind === 'rail' && b.x > 800 && b.x < 980 && b.z > -110 && b.z < 410; }); RP.W.drop(out); RP.Collide.decks = RP.Collide.decks.filter(function (b) { return out.indexOf(b) < 0; }); }
    var P = B.list.filter(function (W) { return W.d.style === 'park' && W.len > 200; }); if (P.length === 2) parkTower(P[0].at(P[0].len / 2).x > 893 ? P[0] : P[1], P[0].at(P[0].len / 2).x > 893 ? P[1] : P[0]);
  }
  L.before = (L.before || []).concat(build);
})();
