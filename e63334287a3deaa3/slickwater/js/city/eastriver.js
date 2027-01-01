/*
 * The four big bridges over the East River: Brooklyn (1883), Manhattan (1909), Williamsburg (1903) and Queensboro (1909).
 *
 * Where everything stands comes from the laser scan of 2017 (NOAA data set 9306; how it was read: tools/city/bridges.py): towers, anchorages, the
 * cables' curves, the height of both levels, the walks and the tracks, the Queensboro Bridge's steel post by post. The roads' middle lines and
 * heights are the street network's; collide.js makes the lower road solid (the Manhattan Bridge's is made here, B.make.manhattan says why).
 *
 * s: metres along a deck from its Manhattan end; off: metres to the right of its middle when you go that way; heights over the lower road unless said
 * otherwise. A bridge is three things: its shell (always there: chords, towers, cables, roads), pieces of some 180 m with the posts and beams you can
 * walk up to, and strips of see-through steelwork (lace.js) for everything thinner than a dot of the picture. They are shut in the middle of the river
 * (RP.Roads.cuts), so what stands beyond is only looked at, and most of it is not solid.
 *
 *   RP.Bridges.AT[style]            the stations: T towers, back where the cables go into the stone, stone the anchorage's two faces, mid the middle, web the
 *                                   steel's two ends, ways the roadways and walks at the place where it is shut [from, to, 'low' or 'up']
 *   RP.Bridges.lift(style, s)       how high the other level lies there: Brooklyn's and Williamsburg's walk, Manhattan's and Queensboro's upper roads
 *   RP.Bridges.track(style, s)      and the subway's rails
 */
(function () {
  'use strict';
  var L = RP.Landmarks, K = L.Kit.prototype, S = L.style, PI = Math.PI, B = RP.Bridges, G = B.kit, Z = RP.Lace, bar = G.bar, solid = G.solid, posts = G.posts, pieces = G.pieces, paint = G.paint, P0 = { plain: true }, PU = { plain: true, under: true };

  // a table [[s, value] ...]: straight between its points; both(T, m): and the same again beyond the middle m
  function tab(T) { return function (s) { var i = 0, n = T.length; if (s <= T[0][0]) return T[0][1]; if (s >= T[n - 1][0]) return T[n - 1][1]; while (T[i + 1][0] < s) i++; var a = T[i], b = T[i + 1]; return a[1] + (b[1] - a[1]) * (s - a[0]) / (b[0] - a[0]); }; }
  function both(T, m) { return T.concat(T.filter(function (p) { return p[0] < m - 0.01; }).reverse().map(function (p) { return [2 * m - p[0], p[1]]; })); }

  var AT = B.AT = {
    brooklyn: { T: [755.4, 1241.7], back: [471.9, 1525.2], stone: [434, 476], web: [470, 1527], mid: 998.55, ways: [[2.6, 13, 'low'], [-13, -2.6, 'low'], [-2.2, 2.2, 'up', 'walk']], up: 330 },
    manhattan: { T: [869.1, 1317], back: [650.1, 1536], stone: [590, 650], web: [646, 1540], mid: 1093.05, ways: [[-5.6, 5.6, 'low'], [6.9, 13.6, 'up'], [-13.6, -6.9, 'up'], [15.1, 17.4, 'low', 'walk'], [-17.4, -15.1, 'low', 'walk']], up: 197 },
    williamsburg: { T: [977.4, 1465.1], back: [795.6, 1646.9], stone: [758, 798], web: [798, 1644.5], mid: 1221.25, ways: [[10.9, 17.3, 'low'], [4.5, 9.9, 'low'], [-17.3, -10.9, 'low'], [-9.9, -4.5, 'low'], [4.6, 9.4, 'up', 'walk'], [-9.4, -4.6, 'up', 'walk']], up: 686 },
    queensboro: { T: [400, 760, 952, 1252], web: [257, 1392], mid: 824.5, ways: [[-8.6, 8.6, 'low'], [-8, 8, 'up'], [9.7, 14.4, 'low', 'walk'], [-14.4, -9.7, 'low', 'walk']], up: 257 }
  };
  var LIFT = {
    brooklyn: tab(both([[330, 0], [345, 0.75], [360, 1.5], [380, 1.9], [400, 2.2], [420, 2.6], [440, 2.95], [460, 3.3], [480, 3.4], [680, 3.4], [700, 3.8], [720, 4.3], [743, 5.2], [768, 5.2], [790, 4.3], [810, 3.8], [830, 3.4]], 998.55)),
    manhattan: tab(both([[85.7, 0], [100, 0.3], [120, 0.9], [140, 1.4], [160, 2], [200, 3.3], [220, 3.9], [260, 5.1], [300, 6.1], [360, 6.7]], 1093.05)),
    williamsburg: tab(both([[8, 0], [40, 1.1], [80, 1.9], [120, 2.8], [160, 3.5], [200, 4.2], [240, 4.7], [280, 5], [320, 5.5], [360, 5.9], [400, 6.3], [440, 6.7], [480, 7], [520, 7.4], [560, 7.8], [600, 8.1], [640, 8.5], [672, 7.9], [680, 7.6], [720, 6.8], [760, 5.9], [800, 4.8]], 1221.25)),
    queensboro: function () { return 6.5; }
  };
  var RAIL = {
    manhattan: function () { return 0.05; },
    williamsburg: tab(both([[250, 0.3], [400, 1.6], [600, 2.9], [680, 3.3], [760, 4], [800, 3.8], [840, 3.1], [880, 2.7], [920, 2.1], [960, 1.7], [1000, 1.2], [1221, 1]], 1221.25))
  };
  B.lift = function (style, s) { return LIFT[style] ? LIFT[style](s) : 0; }; B.track = function (style, s) { return RAIL[style] ? RAIL[style](s) : 0; };
  // which of a bridge's roadways somebody is on: e the road's edge, s along it, off to the right of its middle, y how high in the world. → { l, r, mid, up: it is an upper one, from: where they begin,
  // lanes: [off …], rise(s): how high it lies over the lower one }, or null where the deck is one road from side to side
  B.way = function (e, s, off, y) {
    var W = B.list.filter(function (w) { return w.e === e; })[0], A = W && AT[W.d.style], h, best = null, bd = 1e9; if (!A) return null; h = y - W.at(s).y;
    A.ways.forEach(function (w) { if (w[3]) return; var up = w[2] === 'up', d = Math.max(0, w[0] - off, off - w[1]) + (up !== (s > A.up && h > B.lift(W.d.style, s) - 2.5 && h > 2) ? 100 : 0); if (d < bd) { bd = d; best = w; } }); if (!best || bd > 90) return null;
    var up = best[2] === 'up', n = Math.max(1, Math.floor((best[1] - best[0]) / 3.2)), l = []; for (h = 0; h < n; h++) l.push(best[0] + (best[1] - best[0]) * (h + 0.5) / n); return { l: best[0], r: best[1], mid: (best[0] + best[1]) / 2, up: up, from: up ? A.up : 0, lanes: l, rise: function (s) { return up ? B.lift(W.d.style, s) : 0; } };
  };

  // ------------------------------------------------------------------ what all four are made with
  // stations from s0 to s1 of a level that lies f(s) over the road, without those that change nothing (side, up: how far off a left-out one may be)
  function line(W, s0, s1, f, up, most) {
    var A = W.run(s0, s1, 6), o = [A[0]], a = 0, i, j; if (f) A.forEach(function (q) { q.y += f(q.s); }); up = up || 0.02; for (i = 2; i < A.length; i++) {
      var p = A[a], q = A[i], l = q.s - p.s, ok = l < (most || 90); for (j = a + 1; ok && j < i; j++) { var t = (A[j].s - p.s) / l; ok = Math.abs(p.x + (q.x - p.x) * t - A[j].x) < 0.05 && Math.abs(p.z + (q.z - p.z) * t - A[j].z) < 0.05 && Math.abs(p.y + (q.y - p.y) * t - A[j].y) < up; }
      if (!ok) { a = i - 1; o.push(A[a]); } } o.push(A[A.length - 1]); return o;
  }
  // a bar of steel from a to b with four flat sides; it lies square to the bridge at s, or to the frame of k.at when face() was last called with nothing
  var AC = [1, 0, 0]; function face(W, s) { if (!W) AC = [1, 0, 0]; else { var q = W.at(s); AC = [-q.tz, 0, q.tx]; } }
  function beam(k, a, b, r, s) {
    var d = L.norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = AC, c = u[0] * d[0] + u[2] * d[2], i; if (Math.abs(c) > 0.75) { u = [0, 1, 0]; c = d[1]; } u = L.norm([u[0] - d[0] * c, u[1] - d[1] * c, u[2] - d[2] * c]); var v = L.cross(d, u); r *= 0.71;
    for (i = 0; i < 4; i++) { var n = i === 0 ? u : i === 1 ? v : i === 2 ? [-u[0], -u[1], -u[2]] : [-v[0], -v[1], -v[2]], w = L.cross(n, d); k.quad([a[0] + (n[0] - w[0]) * r, a[1] + (n[1] - w[1]) * r, a[2] + (n[2] - w[2]) * r], [b[0] + (n[0] - w[0]) * r, b[1] + (n[1] - w[1]) * r, b[2] + (n[2] - w[2]) * r], [b[0] + (n[0] + w[0]) * r, b[1] + (n[1] + w[1]) * r, b[2] + (n[2] + w[2]) * r], [a[0] + (n[0] + w[0]) * r, a[1] + (n[1] + w[1]) * r, a[2] + (n[2] + w[2]) * r], s, { n: n, plain: true }); }
  }
  // something to stand on or bump into along the deck: off metres to the side, 2 hx wide, from h0 to h1 over the level f
  function wall(k, W, s0, s1, off, hx, h0, h1, f, x, len) {
    var n = Math.max(1, Math.round((s1 - s0) / (len || 12))), i; for (i = 0; i < n; i++) {
      var a = W.at(s0 + (s1 - s0) * i / n), b = W.at(s0 + (s1 - s0) * (i + 1) / n), ya = a.y + (f ? f(a.s) : 0), yb = b.y + (f ? f(b.s) : 0), u = W.p(a, off), v = W.p(b, off);
      k.solids.push(Object.assign({ x: (u[0] + v[0]) / 2, z: (u[2] + v[2]) / 2, hx: hx, hz: Math.hypot(v[0] - u[0], v[2] - u[2]) / 2 + 0.06, y0: Math.min(ya, yb) + h0, y1: Math.max(ya, yb) + h1, ramp: [ya + h1, yb + h1], yaw: Math.atan2(v[0] - u[0], v[2] - u[2]), mat: 'metal', kind: 'rail' }, x)); }
  }
  function floor(k, W, s0, s1, off, hx, f, deep, mat) { wall(k, W, s0, s1, off, hx, -(deep || 0.35), 0, f, { deck: true, kind: 'deck', mat: mat || 'stone' }); }
  // a strip of lace: upright at off, from lo(s) to hi(s) over the road (numbers or functions); flat between two offsets at h(s)
  function val(f, s) { return typeof f === 'function' ? f(s) : f; }
  function web(R, W, pat, s0, s1, off, lo, hi, step, off2) { if (s1 - s0 < 1) return; R.push({ pat: pat, P: W.run(s0, s1, step || 24).map(function (q) { var a = val(lo, q.s), b = Math.max(a + 0.01, val(hi, q.s)); return [W.p(q, val(off, q.s), a), W.p(q, val(off2 == null ? off : off2, q.s), b), q.s, a, b]; }) }); }
  function net(R, W, pat, s0, s1, o0, o1, h, step) { if (s1 - s0 < 1) return; R.push({ pat: pat, P: W.run(s0, s1, step || 24).map(function (q) { var y = val(h, q.s), a = val(o0, q.s), b = val(o1, q.s); return [W.p(q, a, y), W.p(q, b, y), q.s, a, b]; }) }); }
  function fence(R, W, pat, s0, s1, off, f, h, step) { if (s1 - s0 < 1) return; R.push({ pat: pat, P: W.run(s0, s1, step || 24).map(function (q) { var a = val(f, q.s), o = val(off, q.s); return [W.p(q, o, a), W.p(q, o, a + h), q.s, 0, h]; }) }); }
  // a closed side along the deck, seen from the right of it (m 1) or the left (-1), from lo to hi over the road
  function side(k, W, s0, s1, off, lo, hi, m, s, step) { var A = W.run(s0, s1, step || 10), i; for (i = 0; i + 1 < A.length; i++) { var a = A[m > 0 ? i : i + 1], b = A[m > 0 ? i + 1 : i], oa = val(off, a.s), ob = val(off, b.s); k.quad(W.p(a, oa, val(lo, a.s)), W.p(b, ob, val(lo, b.s)), W.p(b, ob, val(hi, b.s)), W.p(a, oa, val(hi, a.s)), s, { plain: !/Side$/.test(s), u: a.s }); } }
  // a cable: H(s) its height in the world, o its offset (a number, or a function of s)
  function cable(k, W, H, s0, s1, o, r, s, lights) {
    var n = Math.ceil((s1 - s0) / 16), P = [], i, a, q, p; for (i = 0; i <= n; i++) { a = s0 + (s1 - s0) * i / n; q = W.at(a); p = W.p(q, val(o, a)); p[1] = H(a); P.push(p); } k.tube(P, r, 5, s);
    if (lights) for (a = s0 + 8; a < s1; a += 17) { q = W.at(a); p = W.p(q, val(o, a)); k.lathe(p[0], p[2], [[0, H(a) + r], [0.2, H(a) + r + 0.2], [0, H(a) + r + 0.4]], 4, 'bulb'); }
  }
  // a pier that gets thinner upward in the frame of k.at: rings [y, half its width, half its depth, moved to the side, moved forward]
  function pier(k, x, z, R, s, top) { k.loft(R.map(function (c) { var X = x + (c[3] || 0), D = z + (c[4] || 0); return [[X - c[1], c[0], D - c[2]], [X + c[1], c[0], D - c[2]], [X + c[1], c[0], D + c[2]], [X - c[1], c[0], D + c[2]]]; }), s, { flat: true, close: true, flip: true }); if (top) { var c = R[R.length - 1], X = x + (c[3] || 0), D = z + (c[4] || 0); k.cap([X - c[1], D - c[2], X + c[1], D - c[2], X + c[1], D + c[2], X - c[1], D + c[2]], c[0], s); } }
  function box4(w, d) { return [-w, -d, w, -d, w, d, -w, d]; }
  // the part [a, b] of a piece that lies between c and d, if there is one
  function cut(a, b, c, d, f) { a = Math.max(a, c); b = Math.min(b, d); if (b - a > 0.5) f(a, b); }
  // round numbers from a to b: every step metres, counted from the bridge's end, so the posts of two pieces fall in one row
  function every(a, b, step, f, first) { for (var i = Math.ceil((a - (first || 0)) / step - 1e-6), s; (s = i * step + (first || 0)) < b - 1e-6; i++) f(s, i); }

  // ------------------------------------------------------------------ the Brooklyn Bridge (1883): granite towers with pointed arches, a web of stays, the walk over the traffic
  S('bbReveal', { wall: '#6f665b' }, 'bbStoneP'); S('bbUnder', { kind: 0, tex: 'stucco', wall: '#4d443a', rough: 0.9 }); S('jersey', { kind: 0, tex: 'concrete', wall: '#a9a79f', rough: 0.95 });
  B.make.brooklyn = function (W) {
    var A = AT.brooklyn, T = A.T, TOP = 81.1, e0 = A.web[0], e1 = A.web[1], b0 = A.back[0], b1 = A.back[1], CO = [-13, -2.4, 2.4, 13], END = 862, STEP = 2.286, up = LIFT.brooklyn, w0 = 330, w1 = 2 * A.mid - w0, IN = [[e0, T[0] - 11.5], [T[0] + 11.5, T[1] - 11.5], [T[1] + 11.5, e1]];   // (IN: the two inner trusses, which end where the walk gets wider and goes round a tower's middle pier)
    W.over = [[w0, w1, -2.2, 2.2, up]]; W.lamps = [[0, e0], [e1, W.len]]; W.more = []; every(w0, w1, 24, function (t) { [-2.2, 2.2].forEach(function (o) { W.more.push([W.p(W.at(t), o, up(t)), 3.95, 0, 14, 0.42]); }); });
    var H = G.hang(W, [[b0, 17.2, T[0], 80.7, null, 10.7], [T[0], 80.7, T[1], 80.7, 2.6], [T[1], 80.7, b1, 17.2, null, 10.7]]), y = function (s) { return W.at(s).y; }, sag = function (s) { return H(s) - y(s); };
    L.add('brooklynBridge', {
      x: W.at(A.mid).x, z: W.at(A.mid).z, near: 0, group: 'bb',
      shell: function (k) {
        face(W, A.mid); [[0, e0], [e1, W.len]].forEach(function (r) { G.road(k, W, { deep: 1.7, edge: 'bbStoneP', wall: 1.1, s0: r[0], s1: r[1] }); });
        var R = line(W, e0, e1, null, 0.01), F = line(W, e0, e1, null, 0.05); k.sweep(R, [[-13.2, 0], [13.2, 0]], 'road'); k.sweep(F, [[13.2, -0.55], [-13.2, -0.55]], 'bbUnder'); [-13.3, 13.3].forEach(function (o) { k.sweep(F, bar(o, -1.7, 0.45, 0.24), 'bbSteel'); k.sweep(F, bar(o * 0.986, 5.55, 5.95, 0.5), 'bbSteel'); }); [-2.4, 2.4].forEach(function (o) { IN.forEach(function (r) { k.sweep(line(W, r[0], r[1], null, 0.05), bar(o, 5.6, 5.9, 0.4), 'bbSteel'); }); k.sweep(F, bar(o, -1.75, 0.2, 0.3), 'bbSteel'); });
        CO.forEach(function (o, i) { cable(k, W, H, b0, b1, o, 0.24, 'bbSteel', i % 3 === 0); });
        G.arcade(k, W, 60, A.stone[0] - 6, 'bbStone', 15); G.arcade(k, W, 2 * A.mid - A.stone[0] + 6, W.len - 60, 'bbStone', 15);
        // the walk: boards, and low walls of stone under it where it leaves the ground
        k.sweep(line(W, w0, w1, up, 0.03), [[-2.2, 0], [2.2, 0], [2.2, -0.35], [-2.2, -0.35], [-2.2, 0]], 'planks'); floor(k, W, w0, w1, 0, 2.3, up, 0.35, 'wood'); [-2.32, 2.32].forEach(function (o) { [[w0, e0], [2 * A.mid - e0, w1]].forEach(function (r) { k.sweep(line(W, r[0], r[1]), bar(o, 0, 0.9, 0.3), 'bbStoneP'); }); wall(k, W, w0, e0, o, 0.16, -0.2, 0.95, null, { mat: 'stone' }); });
        [[w0, T[0] - 11.6], [T[0] + 11.6, END]].forEach(function (r) { [-2.25, 2.25].forEach(function (o) { wall(k, W, r[0], r[1], o, 0.08, -0.35, 1.15, up, { see: true, thru: true }); }); });
        // the steel beside the roads is solid as far as one can get
        [-13.1, -2.4, 2.4, 13.1].forEach(function (o) { var g = o > -3 && o < 3 ? 11.5 : 7.8; wall(k, W, e0, T[0] - g, o, 0.15, -0.3, 5.9, null, { see: true, thru: true }); wall(k, W, T[0] + g, END, o, 0.15, -0.3, 5.9, null, { see: true, thru: true }); if (g > 8) [-g, 7.8].forEach(function (d) { wall(k, W, T[0] + d, T[0] + d + 3.7, o, 0.15, -0.3, 4.75, null, { see: true, thru: true }); }); });
        // the bicycles' lane: concrete barriers with a mesh fence on them, all the way
        k.sweep(line(W, 48, W.len - 48), [[-6.08, 0], [-5.92, 0.3], [-5.84, 0.85], [-5.68, 0.85], [-5.6, 0.3], [-5.44, 0]], 'jersey'); wall(k, W, 48, END, -5.76, 0.2, -0.1, 0.85, null, { mat: 'stone' });
        A.stone.concat([2 * A.mid - A.stone[1]]).forEach(function (s, i) { if (i === 1) return; var q = W.at(s + 21), h = q.y - 1.7; k.at(q.x, q.z, q.yaw); k.box(0, 0, 32, 42, -0.2, h, 'bbStone', { top: 'bbStoneP' }); k.cornice(box4(16, 21), h - 2, [[0, 0], [0.5, 0.3], [0.5, 0.9], [0, 1.1]], 'bbStoneP'); [-1, 1].forEach(function (m) { [-14, 0, 14].forEach(function (z) { k.box(m * 16.2, z, 0.9, 4.6, -0.2, h - 2, 'bbStone', P0); }); }); k.at(); k.solid(q.x, q.z, 16, 21, 0, h, q.yaw); });
        T.forEach(function (s) { tower(k, s); });
      }
    });
    function tower(k, s) {
      var q = W.at(s), y = q.y, r = y - 1.7, spring = y + 25.2 - r, w = 20.5, d = 7.7, hh = TOP - 3.4 - r, i; k.at(q.x, q.z, q.yaw);
      k.box(0, 0, 45, 21, -14, 0.4, 'bbStone', { top: 'bbStoneP' }); k.box(0, 0, 42.7, 17.4, 0.4, r, 'bbStone', { top: 'bbStoneP' }); [-1, 1].forEach(function (z) { [[-16, 6.4], [0, 4.4], [16, 6.4]].forEach(function (c) { k.box(c[0], z * 9, c[1], 1.4, 0.4, r - 1.4, 'bbStone', P0); }); }); k.cornice(box4(21.35, 9.3), r - 1.5, [[-0.6, 0], [0.2, 0.3], [0.2, 1.1], [-0.6, 1.5]], 'bbStoneP');
      k.flood = ['#ffe9c4', 0.45, 0.6, r, TOP]; function hole(c) { var P = [c - 5.15, 0, c + 5.15, 0], n = 9, R = 13, i, t, a = Math.acos((R - 5.15) / R); for (i = 0; i <= n; i++) { t = i / n * a; P.push(c - (R - 5.15) + Math.cos(t) * R, spring + Math.sin(t) * R); } for (i = n - 1; i >= 0; i--) { t = i / n * a; P.push(c + (R - 5.15) - Math.cos(t) * R, spring + Math.sin(t) * R); } return P; }
      var O = [0, 0, w * 2, 0, w * 2 - 0.5, hh, 0.5, hh], HO = [hole(w - 6.95), hole(w + 6.95)]; k.face(-w, d, w, d, r, O, HO, 'bbStone', { deep: d * 2, noFoot: true, edge: 'bbReveal' }); k.face(w, -d, -w, -d, r, O, HO, 'bbStone');
      // the buttresses before the three piers, thinner above the springing of the arches
      [-1, 1].forEach(function (z) { [[-15.9, 3.1, 2.7], [0, 1.45, 1.2], [15.9, 3.1, 2.7]].forEach(function (c) { pier(k, c[0], z * d, [[r, c[1], 1.4], [r + spring + 1, c[1], 1.4], [r + spring + 2.4, c[2], 0.8], [TOP - 5, c[2], 0.8]], 'bbStone'); });
        // the mouldings of the arches: a second ring of stone, standing out a little
        [-6.95, 6.95].forEach(function (c) { var P = hole(c), A = [], n = P.length / 2; for (i = 2; i < n; i++) A.push([P[i * 2], r + P[i * 2 + 1], z * (d + 0.12)]); k.tube(A, 0.42, 4, 'bbStoneP', { turn: PI / 4 }); }); });
      // the cornice, the top course and the three capstones over the cables' saddles
      var C = box4(w - 0.45, d + 0.75); k.cornice(C, TOP - 5.2, [[-0.8, 0], [0.1, 0.2], [0.9, 1], [1, 1.8], [0.2, 2.1], [0.2, 2.6], [1.3, 3.3], [1.5, 4.2], [0.9, 4.7], [0.9, 5.2]], 'bbStoneP'); k.cap(L.grow(C, 0.9), TOP, 'bbStoneP'); [[-15.6, 4.2], [0.4, 3.1], [15.6, 4.2]].forEach(function (c) { pier(k, c[0], 0, [[TOP, c[1], 7.4], [TOP + 0.45, c[1], 7.4], [TOP + 1, c[1] - 1.4, 5.4]], 'bbStoneP', true); }); k.flood = null; k.at(); G.flag(k, q.x, TOP + 0.9, q.z, q.yaw);
      // solid: three piers and what is over the arches; the walk gets wider and goes round the middle one
      [[-16.3, 4.2], [0, 1.8], [16.3, 4.2]].forEach(function (c) { solid(k, W, q, c[0], 0, c[1], 8.6, y - 2, TOP); }); solid(k, W, q, 0, 0, 20.5, 8, y + 35, TOP); solid(k, W, q, 0, 0, 21.4, 9, -14, y - 1.7);
      var a = W.at(s - 11.5), b = W.at(s + 11.5), h = 5.2; k.solids.push({ x: q.x, z: q.z, hx: 7.4, hz: 11.5, y0: Math.min(a.y, b.y) + h - 0.4, y1: Math.max(a.y, b.y) + h, ramp: [a.y + h, b.y + h], yaw: q.yaw, deck: true, mat: 'wood', kind: 'deck' }); k.sweep(W.run(s - 11.5, s + 11.5, 6).map(function (p) { p.y += h; return p; }), [[-7.4, 0.02], [7.4, 0.02], [7.4, -0.4], [-7.4, -0.4], [-7.4, 0.02]], 'planks');
      [-1, 1].forEach(function (m) { var c = W.at(s + m * 11.4); [-1, 1].forEach(function (n) {
        k.solids.push({ x: c.x - c.tz * n * 4.85, z: c.z + c.tx * n * 4.85, hx: 2.55, hz: 0.08, y0: c.y + h - 0.3, y1: c.y + h + 1.15, yaw: c.yaw, mat: 'metal', see: true, thru: true, kind: 'rail' }); k.solids.push({ x: q.x - q.tz * n * 7.35 + q.tx * m * 9.8, z: q.z + q.tx * n * 7.35 + q.tz * m * 9.8, hx: 0.08, hz: 1.7, y0: Math.min(a.y, b.y) + h, y1: Math.max(a.y, b.y) + h + 1.15, yaw: q.yaw, mat: 'metal', see: true, thru: true, kind: 'rail' });
        [0.35, 0.7, 1.1].forEach(function (v) { beam(k, W.p(c, n * 2.3, h + v), W.p(c, n * 7.4, h + v), 0.045, 'bbSteel'); }); for (var i = 0; i < 4; i++) beam(k, W.p(c, n * (2.3 + i * 1.7), h), W.p(c, n * (2.3 + i * 1.7), h + 1.1), 0.05, 'bbSteel'); }); });
    }
    pieces('brooklynBridge', W, 0, W.len, function (k, a, b) {
      var q, s; face(W, (a + b) / 2); cut(a, b, 0, e0, function (a, b) { paint(k, W, a, b, { lamps: 'bbSteel' }); }); cut(a, b, e0, e1, function (a, b) { paint(k, W, a, b); }); cut(a, b, e1, W.len, function (a, b) { paint(k, W, a, b, { lamps: 'bbSteel' }); });
      cut(a, b, 60, W.len - 60, function (a, b) { every(a, b, 6, function (s) { k.sweep(W.run(s, Math.min(b, s + 2), 4), [[-4.05, 0.035], [-3.95, 0.035]], 'paint'); }); });
      // the four trusses and the steel over the roads
      cut(a, b, e0, e1, function (a, b) { every(a, b, STEP, function (s, i) { q = W.at(s); if (T.some(function (t) { return Math.abs(t - s) < 8; })) return; var p = W.at(Math.min(e1, s + 2 * STEP));
        [-13.1, -2.4, 2.4, 13.1].forEach(function (o) { var by = Math.min(Math.abs(T[0] - s), Math.abs(T[1] - s)); if (o > -3 && o < 3 && by < 11.6) { beam(k, W.p(q, o, -0.2), W.p(q, o, 4.8), 0.13, 'bbSteel'); return; } beam(k, W.p(q, o, -0.2), W.p(q, o, 5.6), 0.13, 'bbSteel'); if (i % 2 === 0 && (o < -3 || o > 3 || by > 16.2)) { beam(k, W.p(q, o, 0), W.p(p, o, 5.6), 0.075, 'bbSteel'); beam(k, W.p(q, o, 5.6), W.p(p, o, 0), 0.075, 'bbSteel'); } });
        if (i % 2 === 0) [-1, 1].forEach(function (m) { beam(k, W.p(q, m * 2.4, 4.75), W.p(q, m * 13.1, 4.75), 0.17, 'bbSteel'); }); }); [-1, 1].forEach(function (m) { [2.75].forEach(function (h) { [-13.1, 13.1].forEach(function (o) { k.sweep(line(W, a, b), bar(o, h, h + 0.16, 0.16), 'bbSteel'); }); }); [5.1, 7.8, 10.4].forEach(function (o) { k.sweep(line(W, a, b), bar(m * o, 4.92, 5.1, 0.14), 'bbSteel'); }); }); });
      // the walk: rails, its white line, lamps, and the posts under it where it leaves the ground
      cut(a, b, w0, w1, function (a, b) {
        var A = line(W, a, b, up); [-2.2, 2.2].forEach(function (o) { [0.35, 0.7, 1.1].forEach(function (h) { k.sweep(A, bar(o, h - 0.03, h + 0.03, 0.07), 'bbSteel'); }); }); k.sweep(A, [[-0.05, 0.03], [0.05, 0.03]], 'paint');
        every(a, b, 2.4, function (s, i) { q = W.at(s); var h = up(s); [-2.2, 2.2].forEach(function (o) { beam(k, W.p(q, o, h), W.p(q, o, h + 1.1), 0.05, 'bbSteel'); if (i % 10 === 0) { k.tube([W.p(q, o, h), W.p(q, o, h + 3.6)], 0.06, 5, 'bbSteel'); var g = W.p(q, o, h + 3.6); k.lathe(g[0], g[2], [[0, g[1]], [0.2, g[1] + 0.12], [0.16, g[1] + 0.5], [0, g[1] + 0.6]], 6, 'bulb'); } if (i % 2 === 0 && h > 1.3) beam(k, W.p(q, o * 1.05, 0.8), W.p(q, o * 1.05, h - 0.3), 0.11, 'bbSteel'); }); if (i % 2 === 0 && h > 1.3) beam(k, W.p(q, -2.3, h - 0.45), W.p(q, 2.3, h - 0.45), 0.12, 'bbSteel'); });
      });
    }, null, 'bb');
    // the lace: trusses, suspenders with the stays that fan out from the towers, the grid over the roads, the ribs under the deck, fences
    var R = [], c = '#675648', tr = Z.pat({ near: 80, c: c, post: [STEP, 0.2], x: [STEP * 2, 5.6, 0.12, 3, STEP * 2], bar: [2.8, 0.15, 0.06], dep: 0.2 }), over = Z.pat({ near: 80, c: c, post: [STEP, 0.24], bar: [2.65, 0.14], dep: 0.3 }), under = Z.pat({ c: '#5d4e42', post: [STEP, 0.3], bar: [2.65, 0.25], dep: 0.8 }), mesh = Z.pat({ c: '#8b9092', post: [2.4, 0.06], bar: [1.35, 0.05, 0.85], x: [0.05, 0.05, 0.004, 3, 0.05] }), rail = Z.pat({ near: 70, c: '#6a594a', post: [2.4, 0.09], bar: [0.366, 0.06], dep: 0.05 });
    [[e0, T[0] - 7.8], [T[0] + 7.8, T[1] - 7.8], [T[1] + 7.8, e1]].forEach(function (r) { [-13.1, 13.1].forEach(function (o) { web(R, W, tr, r[0], r[1], o, 0, 5.75, 44); }); [-1, 1].forEach(function (m) { net(R, W, over, r[0], r[1], m * 2.4, m * 13.1, 4.75, 44); }); net(R, W, under, r[0], r[1], -13.2, 13.2, -1.7, 44); }); IN.forEach(function (r) { [-2.4, 2.4].forEach(function (o) { web(R, W, tr, r[0], r[1], o, 0, 5.75, 44); }); });
    T.forEach(function (t, i) { var fan = Z.pat({ c: '#6f6255', post: [STEP, 0.05], fan: [t, 79.5 - y(t), STEP * 2, 0.055, 118] }), lo = i ? A.mid : b0, hi = i ? b1 : A.mid; while (sag(lo) < 0.8) lo += 1; while (sag(hi) < 0.8) hi -= 1; CO.forEach(function (o) { web(R, W, fan, lo, t - 7.8, o, 0, sag, 18); web(R, W, fan, t + 7.8, hi, o, 0, sag, 18); }); });
    [-2.2, 2.2].forEach(function (o) { [[w0, T[0] - 11.5], [T[0] + 11.5, T[1] - 11.5], [T[1] + 11.5, w1]].forEach(function (r) { fence(R, W, rail, r[0], r[1], o, up, 1.12, 20); }); }); web(R, W, mesh, 48, W.len - 48, -5.76, 0.85, 2.2, 44); Z.add('brooklyn', R);
  };

  // ------------------------------------------------------------------ the Queensboro Bridge (1909): no cables, a cantilever all of steel that peaks over its four piers, roads on two levels between its webs
  S('qbPost', { kind: 2, bay: 0, fh: 1.1, w: 0.5, h: 0.55, mw: 0, wall: '#857b69', sp: '#4d473c', tex: 'stucco', rough: 0.65, grit: 0.5 }); S('qbStone', { wall: '#9a9488', jw: 1.5, jh: 0.62 }, 'bbStone'); S('qbDeck', { kind: 0, tex: 'stucco', wall: '#4e483b', rough: 0.9 });
  B.make.queensboro = function (W) {
    var A = AT.queensboro, T = A.T, e0 = A.web[0], e1 = A.web[1], s = 'qbSteel', w = 9.15, UP = LIFT.queensboro(), END = 650, up = LIFT.queensboro;
    W.over = [[e0, e1, -8.2, 8.2, up]]; W.lamps = [[0, e0], [e1, W.len]]; W.more = []; every(e0, e1, 24, function (t) { [-1, 1].forEach(function (m) { W.more.push([W.p(W.at(t), m * 6.5, UP), 8.65, 1, 27, 1.1], [W.p(W.at(t), m * 3.9), 5.1, 0, 15, 0.5]); }); });
    // the panel points: how high the upper chord lies over the lower road at each upright post, as the scan has them; both halves of the two river spans and both end spans are alike
    var ARM = [[271, 14], [276.5, 14.3], [283, 15.2], [290.8, 16.5], [298.5, 17.8], [306.2, 19.3], [314.8, 20.9], [324.1, 22.6], [333.1, 24.4], [343.1, 27.1], [353.3, 30.2], [364.2, 34.5], [375.4, 39.6], [387.7, 47.6]],
      WEST = [[400, 55.2], [411.9, 48.3], [424.3, 41.1], [435.4, 36.7], [446.9, 32.4], [457.1, 29.8], [467.6, 27.4], [477.4, 25.6], [487.3, 23.8], [496.3, 22.4], [505.4, 20.9], [514, 20], [522.6, 18.6], [530.6, 17.7], [538.5, 16.5], [545.7, 16], [553, 15.3], [560, 14.6], [566.8, 14.2], [573.4, 14], [580, 14]],
      ISLE = [[760, 55.3], [772.2, 48.8], [784.4, 41.2], [795.6, 38], [806.6, 35.4], [816.7, 35.4], [826.7, 35.4], [836.5, 35.4], [846.2, 35.4], [856, 35.4]],
      EAST = [[952, 55.3], [964.3, 47.8], [976.5, 39.8], [987.7, 34.7], [999, 29.7], [1009.9, 26.8], [1020.2, 24], [1029.9, 22.1], [1039.6, 20.1], [1048.6, 18.9], [1057.7, 17.7], [1066.1, 16.5], [1074, 15.6], [1081.5, 15], [1088.5, 14.4], [1095.3, 14.1], [1102, 14]],
      P = ARM.concat(both(WEST, 580), both(ISLE, 856), both(EAST, 1102), [[1264.2, 47.6], [1276.4, 39.7], [1287.4, 35], [1298.4, 30.4], [1308.1, 27.3], [1318, 24.6], [1326.9, 22.4], [1335.5, 20.7], [1343.6, 19.1], [1351.6, 17.8], [1358.9, 16.6], [1366.7, 15.5], [1373.5, 14.7], [1380, 14]]), I = T.map(function (t) { return P.findIndex(function (p) { return Math.abs(p[0] - t) < 0.1; }); });
    function at(m, i, h) { return W.p(W.at(P[i][0]), m * w, h); }
    L.add('queensboroBridge', {
      x: W.at(886).x, z: W.at(886).z, near: 0, group: 'qb', cut: [[1712.3, -1186.5, 2], [1811.9, -1173.4, 2], [3595.2, -1150.9, 2]],
      shell: function (k) {
        face(W, A.mid); [[0, e0], [e1, W.len]].forEach(function (r) { G.road(k, W, { deep: 1.9, edge: s, s0: r[0], s1: r[1] }); }); G.arcade(k, W, 70, e0 - 6, 'qbStone', 18); G.arcade(k, W, e1 + 6, W.len - 70, 'qbStone', 18);
        var R = line(W, e0, e1, null, 0.01), F = line(W, e0, e1, null, 0.06), U = line(W, e0, e1, up, 0.02), i, q;
        k.sweep(R, [[-14.5, 0], [14.5, 0]], 'road'); k.sweep(F, [[14.5, -0.5], [-14.5, -0.5]], 'qbDeck'); [-14.55, 14.55].forEach(function (o) { k.sweep(F, bar(o, -1, 0.3, 0.22), s); }); k.sweep(U, [[-8.2, 0], [8.2, 0]], 'road'); k.sweep(U, [[8.3, -1.1], [-8.3, -1.1]], 'qbDeck'); [-8.35, 8.35].forEach(function (o) { k.sweep(U, bar(o, -1.2, 0.85, 0.24), s); }); k.sweep(U, [[-0.3, 0], [-0.12, 0.35], [-0.08, 0.85], [0.08, 0.85], [0.12, 0.35], [0.3, 0]], 'jersey');
        [-1, 1].forEach(function (m) {
          k.sweep(F, bar(m * w, -1.4, 0.1, 1.1), s); k.sweep(P.map(function (p) { q = W.at(p[0]); q.y += p[1]; return q; }), bar(m * w, -1.15, 0.45, 1.7), s); beam(k, W.p(W.at(e0 + 1), m * w, 0), at(m, 0, 13.4), 0.8, s); beam(k, W.p(W.at(e1), m * w, 0), at(m, P.length - 1, 13.4), 0.8, s);
          P.forEach(function (p, i) { if (I.indexOf(i) >= 0) return; q = W.at(p[0]); k.at(q.x, q.z, q.yaw); k.box(m * w, 0, 1.75, 1.15, q.y - 1, q.y + p[1] - 1, 'qbPost', { top: null, e: 0.24 }); k.at(); });
          // from each pier outward: heavy props from its top to the second post, then ties that fall over two panels at a time, with a level strut at every crossing
          I.forEach(function (t, n) { [-1, 1].forEach(function (d) {
            var end = n === 0 && d < 0 ? 14 : n === 3 && d > 0 ? 14 : n === 0 || (n === 1 && d < 0) ? 20 : n === 1 || (n === 2 && d < 0) ? 6 : 16, j; beam(k, at(m, t, 51), at(m, t + 2 * d, 0), 1.05, s); beam(k, at(m, t + d, P[t + d][1] * 0.46), at(m, t, 0.5), 0.3, s);
            for (j = 2; j < end; j += 2) tie(t + j * d, d); if (end === 6) { tie(t + 8 * d, -d); if (n === 1) { tie(t + 8, 1); tie(t + 10, -1); } }
          }); });
          function tie(a, d) { var b = a + 2 * d, c = a + d, f = (P[c][0] - P[a][0]) / (P[b][0] - P[a][0]), h = (P[a][1] - 1) * (1 - f); beam(k, at(m, a, P[a][1] - 1), at(m, b, -0.4), 0.48, s); if (P[a][1] > 17) beam(k, at(m, a, h), at(m, c, h), 0.3, s); }
        });
        for (i = 0; i + 2 < P.length; i += 2) { [-1, 1].forEach(function (m) { beam(k, at(m, i, P[i][1] - 0.4), at(-m, i + 2, P[i + 2][1] - 0.4), 0.26, s); }); }
        // between the webs: a strut over the upper road at every post, crossed bars above it, one more at the top
        P.forEach(function (p, i) { if (I.indexOf(i) >= 0) return; q = W.at(p[0]); var a = 12.7, h = p[1] - 0.6, n = Math.max(1, Math.round((h - a) / 9.5)), j; beam(k, W.p(q, -w, h), W.p(q, w, h), 0.36, s); if (h - a < 2.4 || p[0] > 960) return;   // (past the island nobody comes nearer than 350 m)
          beam(k, W.p(q, -w, a), W.p(q, w, a), 0.42, s); for (j = 0; j < n; j++) { var u = a + (h - a) * j / n, v = a + (h - a) * (j + 1) / n; beam(k, W.p(q, -w, u), W.p(q, w, v), 0.24, s); beam(k, W.p(q, w, u), W.p(q, -w, v), 0.24, s); } });
        T.forEach(function (t) { tower(k, t); });
        // the pier at the end of the stone approach (the turrets on both sides of it: landmarks/mideast-first.js)
        [e0, e1].forEach(function (t, i) { q = W.at(t + (i ? 3 : -0.5)); k.at(q.x, q.z, q.yaw); k.box(0, 0, 28.6, 6, -0.2, q.y - 1.5, 'qbStone', { top: 'qbStone' }); k.at(); k.solid(q.x, q.z, 14.3, 3, 0, q.y - 1.5, q.yaw); });
        // solid: the upper road as far as one can get, the webs, the fences
        floor(k, W, e0 - 0.5, END, 0, 8.4, up, 1.1); wall(k, W, e0, END, 0, 0.2, 0, 0.85, up, { mat: 'stone' }); [-1, 1].forEach(function (m) { wall(k, W, e0, END, m * 8.35, 0.14, -1.2, 0.85, up); wall(k, W, e0, END, m * w, 1, -1, 1, null, { see: true, thru: true }); wall(k, W, e0, END, m * 14.45, 0.1, -0.5, 2.45, null, { see: true, thru: true }); P.forEach(function (p) { if (p[0] < END) solid(k, W, W.at(p[0]), m * w, 0, 0.88, 0.6, W.at(p[0]).y - 1, W.at(p[0]).y + p[1]); }); });
      }
    });
    function tower(k, t) {
      var q = W.at(t), y = q.y, m; k.at(q.x, q.z, q.yaw); face(); var C = y - 7.4, y0 = t > 500 && t < 1200 ? -3 : t > 1200 ? -12 : -0.2;
      // granite: two shafts and an arch between them
      [-1, 1].forEach(function (m) { pier(k, m * 16, 0, [[y0, 3.5, 7], [y0 + 4, 3.2, 6.4], [y0 + 4.2, 2.9, 5.6], [C - 1.6, 2.5, 4.6]], 'qbStone'); k.cornice([m * 16 - 2.5, -4.6, m * 16 + 2.5, -4.6, m * 16 + 2.5, 4.6, m * 16 - 2.5, 4.6], C - 1.6, [[0, 0], [0.7, 0.6], [0.8, 1.5], [0, 1.7]], 'qbStone'); pier(k, m * 16, 0, [[C, 2.5, 4], [y - 3, 2.4, 3.7], [y - 2.5, 1.9, 2.9]], 'qbStone', true); });
      var a = k.arch(13.6, 0, 22, C - 15 - y0, 14, 11), O = [0, 0, 27.2, 0, 27.2, C - 1.6 - y0, 0, C - 1.6 - y0]; k.face(-13.6, 3, 13.6, 3, y0, O, [a], 'qbStone', { deep: 6, noFoot: true }); k.face(13.6, -3, -13.6, -3, y0, O, [a], 'qbStone'); k.cap(box4(13.6, 3), C - 1.6, 'qbStone');
      // steel: an upright on each side in the plane of the web, a leg beside it that leans in, the portal, two crosses, a V under the top, the platform and its four finials
      k.flood = ['#fff0d0', 0.4, 0.8, y, y + 60]; [-1, 1].forEach(function (m) { k.box(m * w, 0, 1.9, 3.6, y - 2.6, y + 55, 'qbPost', { top: null, e: 0.4 }); pier(k, 0, 0, [[y - 2.5, 0.75, 1.85, m * 15], [y + 50, 0.6, 1.7, m * 10.4], [y + 55, 0.6, 1.7, m * 10]], s); [8, 26.5, 35, 43.5].forEach(function (h) { var o = 15 - 4.6 * (h + 2.5) / 52.5; k.box(m * (o + w) / 2, 0, o - w, 2.6, y + h - 0.3, y + h + 0.3, s, { plain: true, under: true, top: s }); });
        k.box(m * w, 0, 3, 5, y + 50.6, y + 55.6, s, { plain: true, under: true, top: s }); k.lathe(m * 9.4, 0, [[1.9, y + 58.4], [1.9, y + 59.6], [1.3, y + 59.9], [1.2, y + 61.4], [2, y + 61.9], [2, y + 62.8], [1.1, y + 63.4], [0.9, y + 64.8], [0.35, y + 65.6], [0.5, y + 66.4], [0, y + 67.2]], 8, s, { flat: true }); });
      k.box(0, 0, 23, 2.6, y + 17.7, y + 19.3, s, { plain: true, under: true, top: s }); k.box(0, 0, 25, 5, y + 57.3, y + 58.4, s, { plain: true, under: true, top: s }); [-2.1, 2.1].forEach(function (z) { [[-11.5], [-4], [4], [11.5]].forEach(function (x) { beam(k, [x[0] * 0.92, y + 55, z], [x[0], y + 57.4, z], 0.25, s); }); });
      [-1.4, 1.4].forEach(function (z) { [[19.3, 30.6], [30.6, 42.6]].forEach(function (h) { beam(k, [-w + 0.6, y + h[0], z], [w - 0.6, y + h[1], z], 0.36, s); beam(k, [w - 0.6, y + h[0], z], [-w + 0.6, y + h[1], z], 0.36, s); }); beam(k, [0, y + 41, z], [-w + 0.8, y + 50, z], 0.55, s); beam(k, [0, y + 41, z], [w - 0.8, y + 50, z], 0.55, s); beam(k, [-w, y + 51, z], [w, y + 51, z], 0.5, s); beam(k, [-w, y + 55, z], [w, y + 55, z], 0.5, s);
        [[13.4, 17.5, 8.4], [46.2, 50.6, 8.4]].forEach(function (h) { var A = [], i, u; for (i = 0; i <= 8; i++) { u = PI * i / 8; A.push([Math.cos(u) * h[2], y + h[0] + Math.sin(u) * (h[1] - h[0]), z]); } k.tube(A, 0.35, 4, s, { turn: PI / 4 }); }); });
      k.flood = null; k.at(); [-1, 1].forEach(function (m) { solid(k, W, q, m * 16, 0, 3, 6, y0, y - 2.4); solid(k, W, q, m * w, 0, 1, 1.85, y - 3, y + 55); solid(k, W, q, m * 14.75, 0, 0.7, 1.85, y - 2.5, y + 10); }); solid(k, W, q, 0, 0, 13.6, 3, C - 4, C - 1.6);
    }
    pieces('queensboroBridge', W, 0, W.len, function (k, a, b) {
      face(W, (a + b) / 2);
      cut(a, b, 0, e0, function (a, b) { paint(k, W, a, b, { lamps: s }); }); cut(a, b, e1, W.len, function (a, b) { paint(k, W, a, b, { lamps: s }); });
      cut(a, b, e0, e1, function (a, b) {
        paint(k, W, a, b); var Q = line(W, a, b), U = line(W, a, b, up), q; [-7.75, 7.75].forEach(function (o) { k.sweep(U, [[o - 0.06, 0.035], [o + 0.06, 0.035]], 'paint'); }); [-0.55, 0.55].forEach(function (o) { k.sweep(U, [[o - 0.06, 0.035], [o + 0.06, 0.035]], 'paintY'); }); every(a, b, 12, function (t) { [-4.1, 4.1].forEach(function (o) { k.sweep(W.run(t, Math.min(b, t + 3.2), 4).map(function (p) { p.y += UP; return p; }), [[o - 0.06, 0.035], [o + 0.06, 0.035]], 'paint'); }); k.sweep(W.run(t, Math.min(b, t + 1.5), 4), [[-12.35, 0.035], [-12.23, 0.035]], 'paintY'); });
        // guide rails along the webs, the fence at the edge, the beams under both roads, lamps
        [-1, 1].forEach(function (m) { [8.05, 10.25].forEach(function (o) { k.sweep(Q, bar(m * o, 0.45, 0.78, 0.12), s); }); k.sweep(Q, bar(m * 14.45, 1.05, 1.15, 0.09), s); k.sweep(Q, bar(m * 14.45, 2.36, 2.44, 0.08), s); [2.7, 5.9].forEach(function (o) { k.sweep(Q, bar(m * o, 4.9, 5.35, 0.24), s); }); });
        P.forEach(function (p, i) { if (p[0] < a || p[0] >= b) return; q = W.at(p[0]); k.at(q.x, q.z, q.yaw); k.box(0, 0, 16.6, 0.5, q.y + 4.7, q.y + 5.45, s, { plain: true, under: true, top: null }); k.box(0, 0, 18.4, 0.6, q.y - 2.1, q.y - 0.5, s, { plain: true, under: true, top: null }); [-1, 1].forEach(function (m) { k.quad([m * w, q.y - 2.1, 0.2], [m * 14.5, q.y - 1, 0.2], [m * 14.5, q.y - 0.5, 0.2], [m * w, q.y - 0.5, 0.2], s); k.quad([m * 14.5, q.y - 1, -0.2], [m * w, q.y - 2.1, -0.2], [m * w, q.y - 0.5, -0.2], [m * 14.5, q.y - 0.5, -0.2], s); }); k.at(); });
        every(a, b, 24, function (t) { q = W.at(t); k.at(q.x, q.z, q.yaw); [-3.9, 3.9].forEach(function (x) { k.box(x, 0, 1.3, 0.3, q.y + 5.18, q.y + 5.3, 'bulb', { plain: true, under: true }); }); k.at(); [-1, 1].forEach(function (m) { var c = W.p(q, m * 8.35, UP + 0.85), d = W.p(q, m * 8.35, UP + 8.2), e = W.p(q, m * 6.6, UP + 8.8); k.tube([c, d, e], [0.09, 0.07, 0.05], 5, s); k.at(e[0], e[2], q.yaw); k.box(0, 0, 0.9, 0.35, e[1] - 0.1, e[1] + 0.04, s, P0); k.box(0, 0, 0.7, 0.25, e[1] - 0.14, e[1] - 0.1, 'bulb', PU); k.at(); }); });
        every(a, b, 2.4, function (t) { q = W.at(t); [-14.45, 14.45].forEach(function (o) { beam(k, W.p(q, o, 0), W.p(q, o, 2.42), 0.045, s); }); });
      });
    }, null, 'qb');
    // the lace: the wire fences at the edges, and the beams under the lower road from afar
    var R = [], fence = Z.pat({ c: '#77736a', post: [2.4, 0.08], bar: [1.2, 0.05], x: [0.06, 0.06, 0.005, 3, 0.06] }), under = Z.pat({ c: '#665f50', post: [10.3, 0.6], bar: [2.9, 0.3], dep: 1.3, near: 130 });
    [-14.45, 14.45].forEach(function (o) { web(R, W, fence, e0, e1, o, 0.3, 2.42, 60); }); net(R, W, under, e0, e1, -14.4, 14.4, -1.5, 60); Z.add('queensboro', R);
  };

  // ------------------------------------------------------------------ the Williamsburg Bridge (1903): all lattice. Its cables run straight down to the shore and splay out on the way, two roads lie on each side
  // of the trains, one inside and one outside of its deep webs, and the walk goes over them in a red cage, one path to the shore, two over the river
  S('wbPink', { kind: 0, tex: 'stucco', wall: '#935c57', rough: 0.7, grit: 0.6 }); S('wbStone', { wall: '#9f998d', jw: 1.6, jh: 0.65 }, 'bbStone'); S('wbRoof', { kind: 0, tex: 'stucco', wall: '#6a5147', jh: 0.4, rough: 0.9 }); S('wbUnder', { kind: 0, tex: 'stucco', wall: '#484a4c', rough: 0.9 }); S('trackbed', { kind: 0, tex: 'stucco', wall: '#4a443c', rough: 0.95, grit: 0.7 }); S('trackhole', { kind: 0, tex: 'stucco', wall: '#050506', rough: 1, grit: 0 }); S('wbWalk', { kind: 0, tex: 'concrete', wall: '#87837b', jw: 4.9, rough: 0.9 }); S('wbSide', { kind: 2, bay: 3.05, fh: 60, h: 0, mw: 0.3, wall: '#696d70', mu: '#8b8f92', tex: 'stucco', rough: 0.7 });
  B.make.williamsburg = function (W) {
    var A = AT.williamsburg, T = A.T, M = A.mid, e0 = A.web[0], e1 = A.web[1], b0 = A.back[0], b1 = A.back[1], s = 'wbSteel', TOP = 11.8, END = 1170, STEP = 6.1, RAMP = 122, up = LIFT.williamsburg, trk = RAIL.williamsburg, w0 = 8, sp = 672, PF = 686, CAGE = 3.3, IN = 250, PN = { plain: true, under: true, top: null }; function far(t) { return 2 * M - t; } W.lamps = [[0, A.stone[0]], [far(A.stone[0]), W.len]]; W.over = [[w0, sp, -4.2, 4.2, up], [sp, PF, -9.4, 9.4, up], [PF, far(PF), -9.4, -4.6, up], [PF, far(PF), 4.6, 9.4, up], [far(PF), far(sp), -9.4, 9.4, up], [far(sp), far(w0), -4.2, 4.2, up]];
    var H = G.hang(W, [[b0, 23.7, T[0], 100.4, null, 0], [T[0], 100.4, T[1], 100.4, 6.5], [T[1], 100.4, b1, 23.7, null, 0]]), sag = function (t) { return H(t) - W.at(t).y; };
    var OUT = tab(both([[795.6, 17.7], [840, 16.75], [900, 15.4], [977, 13.7], [1020, 12.6], [1100, 11.2]], M)), INN = tab(both([[795.6, 3.5], [840, 4.25], [900, 5.25], [977, 6.5], [1020, 7.8], [1100, 9.8]], M));
    L.add('williamsburgBridge', {
      x: W.at(M).x, z: W.at(M).z, near: 0, group: 'wb', cut: [[3817.5, 3698.4, 2]],
      shell: function (k) {
        face(W, M); var a0 = A.stone[0], q, F = line(W, e0, e1, null, 0.05); [[0, a0], [far(a0), W.len]].forEach(function (r) { G.road(k, W, { deep: 1.8, edge: s, s0: r[0], s1: r[1] }); });
        k.sweep(line(W, a0, far(a0), null, 0.01), [[-17.4, 0], [17.4, 0]], 'road'); k.sweep(F, [[17.4, -0.6], [-17.4, -0.6]], 'wbUnder'); [-17.5, 17.5].forEach(function (o) { k.sweep(F, bar(o, -1.9, 0.35, 0.25), s); }); [-10.5, 10.5].forEach(function (o) { k.sweep(F, bar(o, TOP - 0.45, TOP + 0.45, 0.8), s); k.sweep(F, bar(o, -1.4, 0.25, 0.8), s); });
        // the trains' strip between two girders; it comes out from under the walk
        var Q = line(W, IN, far(IN), trk, 0.03); k.sweep(Q, [[-4.1, -0.06], [4.1, -0.06]], 'trackbed'); k.sweep(Q, [[4.1, -0.9], [-4.1, -0.9]], 'wbUnder'); [-4.2, 4.2].forEach(function (o) { k.sweep(Q, bar(o, -1.1, 0.55, 0.22), s); }); [[IN, 1], [far(IN), -1]].forEach(function (t) { q = W.at(t[0]); var m = t[1]; k.quad(W.p(q, m * 4.2, -0.1), W.p(q, -m * 4.2, -0.1), W.p(q, -m * 4.2, up(IN) - 0.4), W.p(q, m * 4.2, up(IN) - 0.4), 'trackhole', P0); });
        [-1, 1].forEach(function (m) { [[IN, a0], [far(a0), far(IN)]].forEach(function (r) { side(k, W, r[0], r[1], m * 4.31, 0, function (t) { return Math.max(0.9, trk(t) - 1); }, m, 'wbSide', 24); }); });
        // the four cables
        [-1, 1].forEach(function (m) { cable(k, W, H, b0, b1, function (t) { return m * OUT(t); }, 0.26, s, true); cable(k, W, H, b0, b1, function (t) { return m * INN(t); }, 0.26, s); });
        // the walk: one path as far as the shore, a platform where it parts, two over the river
        [[w0, sp, 0, 4.2], [sp, PF, 0, 9.45], [PF, far(PF), -7, 2.45], [PF, far(PF), 7, 2.45], [far(PF), far(sp), 0, 9.45], [far(sp), far(w0), 0, 4.2]].forEach(function (r) { var a = r[2] - r[3], b = r[2] + r[3]; k.sweep(line(W, r[0], r[1], up, 0.03), [[a, 0], [b, 0], [b, -0.42], [a, -0.42], [a, 0]], 'wbWalk'); if (r[0] < END) floor(k, W, r[0], Math.min(END, r[1]), r[2], r[3] + 0.05, up, 0.42); });
        [-1, 1].forEach(function (m) { [[w0, IN], [far(IN), far(w0)]].forEach(function (r) { side(k, W, r[0], r[1], m * 4.2, 0, function (t) { return Math.max(0.02, up(t) - 0.4); }, m, 'wbWalk', 16); }); wall(k, W, w0, IN, m * 4.1, 0.12, -0.2, 0, up, { mat: 'stone' });
          var X = { see: true, thru: true }; wall(k, W, w0 + 6, sp, m * 4.2, 0.07, -0.4, CAGE, up, X); wall(k, W, sp, PF, m * 9.45, 0.07, -0.4, CAGE, up, X); wall(k, W, PF, END, m * 4.55, 0.07, -0.4, CAGE, up, X); wall(k, W, PF, END, m * 9.45, 0.07, -0.4, CAGE, up, X); wall(k, W, IN, END, m * 4.32, 0.12, -0.3, 2.6, null, X); wall(k, W, e0, END, m * 10.5, 0.32, -0.6, TOP, null, X); across(k, sp, m * 6.85, 2.6, CAGE); }); across(k, PF, 0, 4.5, CAGE);
        // the foot of each approach is a ramp between stone walls, as far as the first street under it
        [[0, RAMP], [W.len - RAMP, W.len]].forEach(function (r) {
          var R = W.run(r[0], r[1], 10), i, a, b; [-1, 1].forEach(function (m) { for (i = 0; i + 1 < R.length; i++) { a = R[m > 0 ? i : i + 1]; b = R[m > 0 ? i + 1 : i]; var u = W.p(a, m * 17.3), v = W.p(b, m * 17.3); k.quad([u[0], -0.2, u[2]], [v[0], -0.2, v[2]], [v[0], Math.max(0, b.y - 1.7), v[2]], [u[0], Math.max(0, a.y - 1.7), u[2]], 'wbStone', { plain: true, u: a.s }); } });
          q = r[0] ? R[0] : R[R.length - 1]; var m = r[0] ? -1 : 1; k.quad(W.p(q, m * 17.3, -q.y - 0.2), W.p(q, -m * 17.3, -q.y - 0.2), W.p(q, -m * 17.3, -1.7), W.p(q, m * 17.3, -1.7), 'wbStone', P0); });
        wall(k, W, 44, RAMP, 0, 17.3, -1.7, -1.7, null, { y0: -0.2, mat: 'stone' });
        // then frames of steel, four legs wide on this side
        posts(W, 137, 742, 20, 3.4).concat(posts(W, far(742), W.len - 80, 27, 3.4)).forEach(function (t) { q = W.at(t); var near = t < M; k.at(q.x, q.z, q.yaw); k.box(0, 0, 34, 1, q.y - 3, q.y - 1.5, s, PN); (near ? [-14.6, -5, 5, 14.6] : [-13, 13]).forEach(function (x) { k.box(x, 0, 0.8, 0.9, -0.2, q.y - 3, s, PN); }); k.at(); if (near) [-14.6, -5, 5, 14.6].forEach(function (x) { solid(k, W, q, x, 0, 0.45, 0.5, -0.2, q.y - 3); }); });
        // the blocks the cables are tied down in, with two stone houses each
        [778, far(778)].forEach(function (t, i) { q = W.at(t); var h = q.y - 1.8, z = i ? 11 : -11; k.at(q.x, q.z, q.yaw); pier(k, 0, 0, [[-0.2, 25, 20.7], [1.3, 25, 20.7], [1.4, 24.6, 20.3], [h, 23.6, 19.6]], 'wbStone', true); k.cornice(box4(23.65, 19.65), h - 1.7, [[0, 0], [0.5, 0.4], [0.6, 1.2], [0, 1.4]], 'wbStone'); [-1, 1].forEach(function (m) { k.box(m * 20.6, z, 5.6, 13, h, q.y + 9.2, 'wbStone', { plain: true, top: null }); k.cornice([m * 20.6 - 2.8, z - 6.5, m * 20.6 + 2.8, z - 6.5, m * 20.6 + 2.8, z + 6.5, m * 20.6 - 2.8, z + 6.5], q.y + 8.4, [[0, 0], [0.4, 0.3], [0.8, 0.8]], 'wbStone'); pier(k, m * 20.6, z, [[q.y + 9.2, 3.6, 7.3], [q.y + 9.45, 3.6, 7.3], [q.y + 11.8, 0.5, 3.6]], 'wbRoof', true); }); k.at(); k.solid(q.x, q.z, 24, 20, 0, h, q.yaw); if (!i) [-1, 1].forEach(function (m) { solid(k, W, q, m * 20.6, z, 2.8, 6.5, h, q.y + 9.2); }); });
        // the side spans stand on trestles
        [855, 886, 916].forEach(function (t0) { [t0, far(t0)].forEach(function (t, i) { q = W.at(t); var b = i ? -4 : -0.2, h = q.y - 2; k.at(q.x, q.z, q.yaw); face(); k.box(0, 0, 34, 1.3, h - 1.6, h, s, PN); [-16, -6.5, 6.5, 16].forEach(function (x) { k.box(x, 0, 1.1, 1.3, b, h - 1.6, s, PN); k.box(x, 0, 3.4, 4.4, b, 2.2, 'wbStone', P0); }); [-1, 1].forEach(function (m) { beam(k, [m * 6.8, 3, 0], [m * 15.7, h - 2, 0], 0.26, s); beam(k, [m * 15.7, 3, 0], [m * 6.8, h - 2, 0], 0.26, s); }); k.at(); if (!i) [-16, -6.5, 6.5, 16].forEach(function (x) { solid(k, W, q, x, 0, 1.7, 2.2, 0, 2.2); solid(k, W, q, x, 0, 0.6, 0.7, 2.2, h); }); }); });
        T.forEach(function (t) { tower(k, t); });
      }
    });
    // a rail across the deck at t, 2 hw wide round o
    function across(k, t, o, hw, h) { var q = W.at(t), c = W.p(q, o), y = q.y + up(t); k.solids.push({ x: c[0], z: c[2], hx: hw, hz: 0.07, y0: y - 0.4, y1: y + h, yaw: q.yaw, mat: 'metal', see: true, thru: true, kind: 'rail' }); }
    function tower(k, t) {   // heights here over the scan's zero, 1.9 m under the river
      var q = W.at(t), y = q.y, m, i, XO = tab([[5, 20.2], [38, 18.6], [92, 15]]), XI = tab([[5, 12.6], [38, 11], [92, 7.5]]), ZZ = tab([[5, 7.6], [24, 6.8], [48, 6], [56, 5.5], [64, 4.9], [72, 4.3], [80, 3.85], [92, 3.7]]), LV = [8, 21, 34, 45, 52, 59, 66, 73, 80, 87, 93]; function g(h) { return h - 1.9; }
      k.at(q.x, q.z, q.yaw); face(); [-1, 1].forEach(function (m) { pier(k, m * 16.2, 0, [[-14, 8.4, 11], [g(4), 8.2, 10.6], [g(4.2), 7.6, 9.9], [g(7), 7.4, 9.6]], 'wbStone', true); }); k.flood = ['#fff0d8', 0.5, 0.6, 7, 100];
      function at(X, h, z) { return [X(h), g(h), z * ZZ(h)]; } function neg(p) { return [-p[0], p[1], p[2]]; }
      [-1, 1].forEach(function (m) {
        function P(X, h, z) { var p = at(X, h, z); return m < 0 ? neg(p) : p; }
        [XO, XI].forEach(function (X) { [-1, 1].forEach(function (z) { pier(k, 0, 0, [7, 38, 56, 72, 92, 98].map(function (h) { return [g(h), h < 50 ? 0.7 : 0.6, h < 50 ? 0.85 : 0.7, m * X(h), z * ZZ(h)]; }), s); }); });
        for (i = 0; i + 1 < LV.length; i++) { var u = LV[i], v = LV[i + 1]; if (i !== 2) { [-1, 1].forEach(function (z) { beam(k, P(XO, u, z), P(XI, v, z), 0.25, s); beam(k, P(XI, u, z), P(XO, v, z), 0.25, s); }); [XO, XI].forEach(function (X) { beam(k, P(X, u, -1), P(X, v, 1), 0.22, s); beam(k, P(X, u, 1), P(X, v, -1), 0.22, s); }); }
          if (i) { [-1, 1].forEach(function (z) { beam(k, P(XO, u, z), P(XI, u, z), 0.36, s); }); [XO, XI].forEach(function (X) { beam(k, P(X, u, -1), P(X, u, 1), 0.36, s); }); } }
      });
      // between the pairs: the lattice portal over the walks, two great crosses, the beams at the top with the saddles on them
      [-1, 1].forEach(function (z) { [[52, 73], [73, 92]].forEach(function (h) { beam(k, neg(at(XI, h[0], z)), at(XI, h[1], z), 0.55, s); beam(k, at(XI, h[0], z), neg(at(XI, h[1], z)), 0.55, s); }); beam(k, neg(at(XI, 52, z)), at(XI, 52, z), 0.5, s); beam(k, neg(at(XI, 46.4, z)), at(XI, 46.4, z), 0.45, s); for (i = 0; i < 8; i++) { var a = -9.6 + i * 2.4, b = i % 2; beam(k, [a, g(b ? 52 : 46.4), z * ZZ(49)], [a + 2.4, g(b ? 46.4 : 52), z * ZZ(49)], 0.2, s); } });
      k.box(0, 0, 33.4, 9, g(97.6), g(99.6), s, { plain: true, under: true, top: s }); k.box(0, 0, 34.8, 10, g(101.4), g(103.2), s, { plain: true, under: true, top: s }); [-14.6, -7, 0, 7, 14.6].forEach(function (x) { k.box(x, 0, 1.6, 7.6, g(99.6), g(101.4), s, PN); }); [-13.6, -6.5, 6.5, 13.6].forEach(function (x) { pier(k, x, 0, [[g(103.2), 1.6, 6.6], [g(104.6), 1.5, 5.6], [g(106), 0.6, 2.4]], s, true); });
      k.flood = null; k.at(); [-1, 1].forEach(function (m) { solid(k, W, q, m * 16.2, 0, 8, 10.4, -14, g(7)); [18.8, 11.2].forEach(function (x) { [-1, 1].forEach(function (z) { solid(k, W, q, m * x, z * 6.3, 0.9, 0.95, g(7), y + 14); }); }); });
    }
    pieces('williamsburgBridge', W, 0, W.len, function (k, a, b) {
      var q; face(W, (a + b) / 2); cut(a, b, 0, A.stone[0], function (a, b) { paint(k, W, a, b, { lamps: s }); }); cut(a, b, A.stone[0], far(A.stone[0]), function (a, b) { paint(k, W, a, b); }); cut(a, b, far(A.stone[0]), W.len, function (a, b) { paint(k, W, a, b, { lamps: s }); });
      // the webs, the bars across their tops that carry the walks, beams under the roads
      cut(a, b, e0, e1, function (a, b) {
        [-10.5, 10.5].forEach(function (o) { k.sweep(line(W, a, b), bar(o, 5.75, 6.15, 0.3), s); }); every(a, b, STEP, function (t, i) {
          q = W.at(t); var tw = T.some(function (c) { return Math.abs(c - t) < 5; }), n = W.at(Math.min(e1, t + 2 * STEP)); [-10.5, 10.5].forEach(function (o) { beam(k, W.p(q, o, 0), W.p(q, o, TOP - 0.4), 0.24, s); if (i % 2 === 0) { beam(k, W.p(q, o, 0.1), W.p(n, o, TOP - 0.3), 0.2, s); beam(k, W.p(q, o, TOP - 0.3), W.p(n, o, 0.1), 0.2, s); } });
          k.at(q.x, q.z, q.yaw); k.box(0, 0, 34.6, 0.5, q.y - 2.1, q.y - 0.6, s, PN); k.at(); if (tw) return; beam(k, W.p(q, -10.5, TOP - 0.5), W.p(q, 10.5, TOP - 0.5), 0.3, s); if (i % 2) return; [-1, 1].forEach(function (m) { beam(k, W.p(q, m * 10.3, 8.4), W.p(q, m * 5, TOP - 0.6), 0.2, s); beam(k, W.p(q, m * 4.5, up(t) - 0.4), W.p(q, m * 4.5, TOP - 0.6), 0.16, s); }); }); });
      cut(a, b, IN, far(IN), function (a, b) { var R = line(W, a, b, trk); [-1.95, 1.95].forEach(function (o) { [-0.72, 0.72].forEach(function (d) { k.sweep(R, [[o + d - 0.04, -0.06], [o + d - 0.04, 0.07], [o + d + 0.04, 0.07], [o + d + 0.04, -0.06]], 'steel'); }); }); });
      // under the approach: the beams from frame to frame that carry the roads
      cut(a, b, RAMP, A.stone[0], function (a, b) { var F = line(W, a, b, null, 0.02); [-14.6, -9.8, -5, 0, 5, 9.8, 14.6].forEach(function (o) { k.sweep(F, bar(o, -2.45, -1.75, 0.36), s); }); });
      // the walk's cage: posts, bars over your head, a hand rail; its frames under it as far as the shore
      function cage(a, b, l, r) { var U = line(W, a, b, up); [l, r].forEach(function (o) { [1.08, CAGE].forEach(function (h) { k.sweep(U, bar(o, h - 0.05, h + 0.05, 0.1), 'wbPink'); }); }); every(a, b, 4.9, function (t) { q = W.at(t); var h = up(t); [l, r].forEach(function (o) { beam(k, W.p(q, o, h), W.p(q, o, h + CAGE), 0.09, 'wbPink'); }); beam(k, W.p(q, l, h + CAGE), W.p(q, r, h + CAGE), 0.09, 'wbPink'); }); }
      function walks(a, b) { cut(a, b, w0 + 4, sp, function (a, b) { cage(a, b, -4.2, 4.2); k.sweep(line(W, a, b, up), [[-0.05, 0.03], [0.05, 0.03]], 'paint'); }); cut(a, b, sp, PF, function (a, b) { cage(a, b, -9.45, 9.45); }); cut(a, b, PF, far(PF), function (a, b) { cage(a, b, 4.55, 9.45); cage(a, b, -9.45, -4.55); k.sweep(line(W, a, b, up), [[-7.05, 0.03], [-6.95, 0.03]], 'paintY'); }); cut(a, b, far(PF), far(sp), function (a, b) { cage(a, b, -9.45, 9.45); }); cut(a, b, far(sp), far(w0 + 4), function (a, b) { cage(a, b, -4.2, 4.2); }); } walks(a, b);
      cut(a, b, w0 + 30, sp + 4, function (a, b) { every(a, b, 14.7, function (t) { q = W.at(t); var h = up(t) - 0.42; beam(k, W.p(q, -4.36, h - 0.3), W.p(q, 4.36, h - 0.3), 0.3, 'wbPink'); if (h > 1) [-4.36, 4.36].forEach(function (o) { beam(k, W.p(q, o, 0), W.p(q, o, h), 0.24, 'wbPink'); }); }); }); [[sp, -9.45, -4.2], [sp, 4.2, 9.45], [PF, -4.55, 4.55], [far(PF), -4.55, 4.55], [far(sp), -9.45, -4.2], [far(sp), 4.2, 9.45]].forEach(function (c) { if (c[0] < a || c[0] >= b) return; q = W.at(c[0]); var h = up(c[0]), n = Math.round((c[2] - c[1]) / 1.5), i; [0.4, 1.08, 2.2, CAGE].forEach(function (v) { beam(k, W.p(q, c[1], h + v), W.p(q, c[2], h + v), 0.06, 'wbPink'); }); for (i = 0; i <= n; i++) beam(k, W.p(q, c[1] + (c[2] - c[1]) * i / n, h), W.p(q, c[1] + (c[2] - c[1]) * i / n, h + CAGE), 0.06, 'wbPink'); });
      // the sign over the roads where they leave the street
      if (a < 30) { q = W.at(24); k.at(q.x, q.z, q.yaw + PI); [-1, 1].forEach(function (m) { k.box(m * 18.2, 0, 0.6, 0.6, 0, q.y + 7.6, s, P0); k.solid2(m * 18.2, 0, 0.35, 0.35, 0, 7); }); [6.2, 7.5].forEach(function (h) { beam(k, [-18.2, q.y + h, 0], [18.2, q.y + h, 0], 0.2, s); }); face(); for (var i = 0; i < 24; i++) beam(k, [-18.2 + i * 1.517, q.y + (i % 2 ? 7.5 : 6.2), 0], [-16.683 + i * 1.517, q.y + (i % 2 ? 6.2 : 7.5), 0], 0.09, s); k.at(); }
    }, null, 'wb');
    // the lace: webs, hangers from their tops to the cables, the cage, frames, rails, the ribs under the roads
    var R = [], c = '#7e8285', tr = Z.pat({ near: 80, c: c, post: [STEP, 0.34], x: [STEP * 2, TOP, 0.28, 3, STEP * 2], bar: [5.95, 0.4], dep: 0.3 }), roof = Z.pat({ near: 80, c: c, post: [STEP, 0.42], dep: 0.35 }), under = Z.pat({ near: 110, c: '#5c5f61', post: [STEP, 0.5], bar: [3.5, 0.3], dep: 1.2 }), hung = Z.pat({ c: '#777b7e', post: [STEP, 0.1] }), red = Z.pat({ c: '#8f5a55', post: [2.45, 0.09], bar: [1.1, 0.06], x: [0.06, 0.06, 0.006, 3, 0.06] }), over = Z.pat({ c: '#8f5a55', post: [4.9, 0.13], dep: 0.1 }), leg = Z.pat({ near: 90, c: '#8f5a55', post: [14.7, 0.35], dep: 0.3 }), rail = Z.pat({ c: c, post: [2.4, 0.08], bar: [0.36, 0.05], dep: 0.05 });
    [[e0, T[0] - 5], [T[0] + 5, T[1] - 5], [T[1] + 5, e1]].forEach(function (r) { [-10.5, 10.5].forEach(function (o) { web(R, W, tr, r[0], r[1], o, 0, TOP, 40); }); net(R, W, roof, r[0], r[1], -10.5, 10.5, TOP - 0.4, 40); net(R, W, under, r[0], r[1], -17.4, 17.4, -1.9, 40); [-17.45, 17.45].forEach(function (o) { fence(R, W, rail, r[0], r[1], o, 0.3, 0.95, 60); }); }); [-1, 1].forEach(function (m) { web(R, W, hung, T[0] + 5, T[1] - 5, m * 10.5, TOP, sag, 14, function (t) { return m * (OUT(t) + INN(t)) / 2; }); });
    [[w0 + 4, sp, -4.2, 4.2], [sp, PF, -9.45, 9.45], [PF, far(PF), 4.55, 9.45], [PF, far(PF), -9.45, -4.55], [far(PF), far(sp), -9.45, 9.45], [far(sp), far(w0 + 4), -4.2, 4.2]].forEach(function (r) { [r[2], r[3]].forEach(function (o) { fence(R, W, red, r[0], r[1], o, up, CAGE, 20); }); net(R, W, over, r[0], r[1], r[2], r[3], function (t) { return up(t) + CAGE; }, 20); }); [-4.36, 4.36].forEach(function (o) { [[60, sp], [far(sp), far(60)]].forEach(function (r) { web(R, W, leg, r[0], r[1], o, 0, function (t) { return up(t) - 0.42; }, 20); }); }); Z.add('williamsburg', R);
  };

  // ------------------------------------------------------------------ the Manhattan Bridge (1909): blue steel. A road between two pairs of trains, an upper road over each pair, a walk along each side, four cables;
  // and at its foot the arch and the two colonnades on Canal Street, the upper roads swinging round them
  S('mbStone', { wall: '#9d9588', jw: 1.7, jh: 0.7 }, 'bbStone'); S('mbUnder', { kind: 0, tex: 'stucco', wall: '#3d4954', rough: 0.9 }); S('mbWalk', { kind: 0, tex: 'concrete', wall: '#8b8882', jw: 3, rough: 0.9 }); S('mbLining', { kind: 0, tex: 'concrete', wall: '#8f8c85', jw: 6, rough: 0.9 });
  S('mbSide', { kind: 2, bay: 3.05, fh: 60, h: 0, mw: 0.34, wall: '#495a69', mu: '#6a8193', tex: 'stucco', rough: 0.7 }); S('mbBand', { kind: 2, bay: 1.7, fh: 2.6, h: 1.9, mw: 0.3, wall: '#6a8193', sp: '#384651', mu: '#6a8193', tex: 'stucco', rough: 0.6 }); S('mbBal', { kind: 2, bay: 0.46, fh: 60, h: 0, mw: 0.24, wall: '#8a8478', mu: '#c2bdb0', tex: 'stucco', rough: 0.7 });
  S('mbCope', { wall: '#aca598', jw: 0, jh: 0 }, 'mbStone');
  B.make.manhattan = function (W) {
    var A = AT.manhattan, T = A.T, M = A.mid, up = LIFT.manhattan, b0 = A.back[0], b1 = A.back[1], s = 'mbSteel', FOOT = 85.7, DIV = 197, SHUT = 440, ROOF = 427, END = 945, Q = [-14.75, -6.2, 6.2, 14.75], UO = 10.25, UW = 3.7, PN = { plain: true, under: true, top: null }, STEP = 5.5; function far(t) { return 2 * M - t; }
    var H = G.hang(W, [[b0 - 20, 29, b0, 42.3, null, 0], [b0, 42.3, T[0], 95, null, 10.8], [T[0], 95, T[1], 95, 6], [T[1], 95, b1, 42.3, null, 10.8], [b1, 42.3, b1 + 20, 29, null, 0]]), sag = function (t) { return H(t) - W.at(t).y; };
    var cover = (function (r) { return function (t) { return up(t) + r(t); }; })(tab([[DIV, 1.5], [260, 1.3], [300, 0.8], [360, 0.06], [ROOF, 0.04]]));   // the slab over the middle road
    W.over = [[DIV, far(DIV), -14, -6.5, up], [DIV, far(DIV), 6.5, 14, up], [DIV, ROOF, -6.5, 6.5, cover], [far(ROOF), far(DIV), -6.5, 6.5, cover]]; W.lamps = []; W.more = []; W.shade = DIV; every(DIV, far(DIV), STEP * 6, function (t) { [-1, 1].forEach(function (m) { W.more.push([W.p(W.at(t), m * 12.65, up(t)), 8.8, 1, 27, 1.1]); }); }, 6); every(DIV + 3, ROOF, 18, function (t) { [-3.2, 3.2].forEach(function (o) { W.more.push([W.p(W.at(t), o), 5, 0, 13, 0.4]); }); }); every(far(DIV), W.len, 36, function (t) { [-1, 1].forEach(function (m) { W.more.push([W.p(W.at(t), m * (W.hw - 2.1)), 8.65, 1, 27, 1.1]); }); });
    if (RP.Collide && RP.Collide.decks && RP.W) { RP.W.drop(RP.Collide.decks.filter(function (b) { return b.own === 'manhattan'; })); RP.Collide.decks = RP.Collide.decks.filter(function (b) { return b.own !== 'manhattan'; }); }
    // the places at the foot: a metres beyond the arch, o metres to the right of the middle road
    function F(a, o) { if (a > 0) { var p = W.p(W.at(FOOT + a), o); return [p[0], p[2]]; } return [1588.6 + a * 0.788 - o * 0.614, 4528.1 + a * 0.614 + o * 0.788]; }
    function way(P, f) { return G.path(P.map(function (p) { var c = F(p[0], p[1]), t = FOOT + p[0]; return [c[0], c[1], p[2] == null ? W.at(t).y + (f ? f(t) : 0) : p[2]]; })); }
    var N = DIV - FOOT, FEET = {
      south: way([[-40.6, 36.6, 0.17], [-30, 34.2, 0.17], [-20, 31, 0.17], [-8, 26.4, 0.17], [0, 22.2, 0.3], [10, 17.6, 0.75], [20, 14.6, 1.35], [32, 12.3], [48, 10.9], [64, 10.5], [90, 10.3], [N, UO]], up),
      north: way([[-26, -34, 0.17], [-19, -31.8, 0.17], [-12, -29, 0.17], [0, -23, 0.3], [10, -18.6, 0.75], [20, -15.6, 1.35], [32, -13.6], [48, -12.1], [64, -11.5], [90, -10.7], [N, -UO]], up),
      walk: way([[-8.5, 35.6, 0.17], [8, 29.5, 0.17], [21.3, 25, 0.45], [31, 22.4, 1], [40, 20.4], [50, 18.9], [64, 18.1], [95, 17.6], [N, 16.35]]),
      path: way([[-24.5, -41.8, 0.17], [-8, -34.6, 0.17], [8.5, -28.6, 0.17], [24, -24.9, 0.6], [36, -23.6, 1.3], [48, -22.8], [72, -22.3], [90, -20.6], [104, -17.9], [N, -16.35]]) };
    [[FEET.south, 1], [FEET.north, -1]].forEach(function (u) { for (var t = 30; t < u[0].len - 8; t += 33) W.more.push([u[0].p(u[0].at(t), u[1] * (UW - 1.9)), 8.8, 1, 27, 1.1]); });
    G.free(FEET.south, 0, FEET.south.len, 4.3, 12); G.free(FEET.north, 0, FEET.north.len, 4.3, 12); G.free(FEET.walk, 0, FEET.walk.len, 1.8, 8); G.free(FEET.path, 0, FEET.path.len, 1.8, 8); G.free(W, 60, DIV, 6, 9);
    W.feet = [['the south road', FEET.south, UW - 0.1], ['the north road', FEET.north, UW - 0.1], ['the south walk', FEET.walk, 1.15], ['the north path', FEET.path, 1.15]];   // (for tests/bridges-free.js)
    // where along such a line its banks get high enough for a wall
    function high(U, y) { for (var t = 0; t < U.len && U.at(t).y < y; t += 1); return t; }
    var J = { south: high(FEET.south, 0.6), north: high(FEET.north, 0.6), walk: high(FEET.walk, 0.4), path: high(FEET.path, 0.5) };
    // a road or a walk on a bank of its own between stone walls: hw half its width, top its surface, from w0 on with parapets h high and t thick
    function bank(k, U, s0, s1, hw, top, w0, h, t) {
      var L0 = U.run(s0, s1, 5), R = U.run(w0, s1, 5), i, f = function (q) { return Math.max(0, 0.17 - U.at(q).y); }; L0.concat(R).forEach(function (q) { q.y = Math.max(q.y, 0.17); }); k.sweep(L0, [[-hw, 0], [hw, 0]], top); k.sweep(L0, [[hw, 0], [hw, -0.3]], 'mbCope'); k.sweep(L0, [[-hw, -0.3], [-hw, 0]], 'mbCope');
      [-1, 1].forEach(function (m) {
        var P = [[m * hw, 0], [m * hw, h], [m * (hw + t), h]]; k.sweep(R, m > 0 ? P : P.reverse(), 'mbCope');
        for (i = 0; i + 1 < R.length; i++) { var a = R[m > 0 ? i : i + 1], b = R[m > 0 ? i + 1 : i], u = U.p(a, m * (hw + t)), v = U.p(b, m * (hw + t)); k.quad([u[0], -0.2, u[2]], [v[0], -0.2, v[2]], [v[0], b.y + h, v[2]], [u[0], a.y + h, u[2]], 'mbStone', { plain: true, u: a.s }); }
        var e = R[0], c = U.p(e, m * hw), d = U.p(e, m * (hw + t)), l = m > 0 ? c : d, r = m > 0 ? d : c; k.quad([r[0], -0.2, r[2]], [l[0], -0.2, l[2]], [l[0], e.y + h, l[2]], [r[0], e.y + h, r[2]], 'mbCope', P0); k.quad([l[0], -0.2, l[2]], [r[0], -0.2, r[2]], [r[0], e.y + h, r[2]], [l[0], e.y + h, l[2]], 'mbCope', P0);
        wall(k, U, w0, s1, m * (hw + t / 2), t / 2, -0.4, h, f, { mat: 'stone' }, 6); });
      wall(k, U, s0, s1, 0, hw + t, 0, 0, f, { y0: -0.2, deck: true, kind: 'deck', mat: 'stone' }, 6);
    }
    // a closed end across the deck at t, from o0 to o1, seen from beyond it (m 1) or from before it (-1)
    function shut(k, t, o0, o1, y0, y1, m, st) { var q = W.at(t), a = m > 0 ? o1 : o0, b = m > 0 ? o0 : o1; k.quad(W.p(q, a, y0), W.p(q, b, y0), W.p(q, b, y1), W.p(q, a, y1), st, P0); }
    L.add('manhattanBridge', {
      x: W.at(M).x, z: W.at(M).z, near: 0, group: 'mb', cut: [[1710.9, 4624.8, 2], [2795.4, 5465.1, 2]],
      shell: function (k) {
        face(W, M); var e = far(DIV), Z0 = line(W, DIV, e, null, 0.05), ZU = line(W, DIV, e, up, 0.05), s0 = SHUT, s1 = far(SHUT), X = { see: true, thru: true }, q, i;
        // the lower level: the road, the walks, the edges, its underside beyond the arches
        k.sweep(Z0, [[-5.6, 0], [5.6, 0]], 'road'); [-1, 1].forEach(function (m) { k.sweep(Z0, [[m * 16.25 - 1.2, 0.02], [m * 16.25 + 1.2, 0.02]], 'mbWalk'); k.sweep(Z0, bar(m * 17.5, -1.75, 0.3, 0.25), s); }); k.sweep(line(W, 578, far(578), null, 0.05), [[17.4, -1.75], [-17.4, -1.75]], 'mbUnder');
        // the upper roads: slab, road and, between the trusses' tops, the parapets
        [-UO, UO].forEach(function (o) { k.sweep(ZU, [[o - UW, 0], [o + UW, 0]], 'road'); k.sweep(ZU, [[o + UW + 0.2, -0.75], [o - UW - 0.2, -0.75]], 'mbUnder'); }); Q.forEach(function (o) { k.sweep(ZU, bar(o, -1, 1.1, 0.44), s); });
        // from the arches to the river the trains and the middle road run in a stone box, closed over the road as far as Madison Street
        [[DIV, ROOF, 1], [far(ROOF), e, -1]].forEach(function (r) { var C = line(W, r[0], r[1], cover, 0.05); k.sweep(C, [[-6.4, -0.7], [-6.4, 0], [6.4, 0], [6.4, -0.7], [-6.4, -0.7]], 'mbLining'); }); [[DIV, s0], [s1, e]].forEach(function (r) { [-1, 1].forEach(function (m) { side(k, W, r[0], r[1], m * 5.95, 0, function (t) { return Math.max(up(t) - 0.95, t < ROOF || t > far(ROOF) ? cover(t) - 0.68 : 0); }, -m, 'mbLining', 24); side(k, W, r[0], r[1], m * 14.95, 0, function (t) { return up(t) - 0.9; }, m, 'mbSide', 24); }); });
        shut(k, DIV, -6.4, 6.4, cover(DIV) - 0.7, cover(DIV) + 0.6, -1, 'mbCope'); shut(k, DIV, -6.4, 6.4, cover(DIV) - 0.1, cover(DIV) + 0.6, 1, 'mbCope'); [-1, 1].forEach(function (m) { var a = Math.min(m * 5.9, m * 15), b = Math.max(m * 5.9, m * 15); shut(k, DIV, a, b, -1, up(DIV) - 0.7, -1, 'mbStone'); shut(k, s0, a, b, -0.15, up(s0) - 0.8, 1, 'trackhole'); shut(k, s1, a, b, -0.15, up(s1) - 0.8, -1, 'trackhole');
          k.sweep(line(W, s0, s1, null, 0.05), [[m * 10.4 - 4, -0.08], [m * 10.4 + 4, -0.08]], 'trackbed'); });
        Q.forEach(function (o) { k.sweep(line(W, s0, s1, null, 0.05), bar(o, -0.5, 0.4, 0.5), s); });
        G.road(k, W, { deep: 1.8, edge: 'mbStone', s0: e, s1: W.len });
        // stone arches with streets under them, and what is left between the last of them and the anchorage
        G.arcade(k, W, DIV, 588, 'mbStone', 17); G.arcade(k, W, far(588), W.len - 90, 'mbStone', 26); var V = posts(W, DIV, 588, 17, 4.6), v = V[V.length - 1]; [-1, 1].forEach(function (m) { side(k, W, v, 592, m * 17.35, function (t) { return -W.at(t).y - 0.2; }, -1.2, m, 'mbStone', 8); });
        Q.forEach(function (o, i) { cable(k, W, H, b0 - 20, b1 + 20, o, 0.28, s, i === 0 || i === 3); }); anchorage(k, 620, 1); anchorage(k, far(620), -1); T.forEach(function (t) { tower(k, t); });
        // something to stand on: the middle road, the walks, the upper roads, the slab between them, and what keeps you on them
        wall(k, W, END, W.len, 0, 17.6, -1.1, 0, null, { deck: true, kind: 'deck', mat: 'stone' }, 40); [-17.45, 17.45].forEach(function (o) { wall(k, W, END, W.len, o, 0.15, -0.4, 1.05, null, { see: true }, 40); });
        floor(k, W, DIV, END, 0, 6, null, 1.7); floor(k, W, DIV, ROOF, 0, 6.4, cover, 0.7); [-1, 1].forEach(function (m) {
          floor(k, W, DIV, END, m * 16.3, 1.25, null, 1.7); floor(k, W, DIV, END, m * UO, 4.3, up, 0.75); floor(k, W, s0, END, m * 10.4, 4.2, null, 1.7); wall(k, W, DIV, END, m * 17.42, 0.08, -0.5, 2.9, null, X); wall(k, W, DIV, s0, m * 6.2, 0.26, -0.5, 4.4, null, { mat: 'stone' }); [6.2, 14.75].forEach(function (o) { wall(k, W, DIV, END, m * o, 0.22, -0.8, 1.1, up); if (o > 9) wall(k, W, DIV, s0, m * o, 0.24, -0.5, 4.4, null); wall(k, W, s0, END, m * o, 0.22, -0.5, 5.8, null, X); }); });
      }
    });
    function anchorage(k, t, m) {   // the stone block the cables are tied down in; Cherry Street runs through it, and two stone porches stand on it beside the walks. m 1: its front to Manhattan
      var q = W.at(t), Y = function (w) { return W.at(t + w).y; }, y0 = Y(-30) + 1.5, y1 = Y(30) + 1.5, st = 'mbStone', hole = 7 * m, side; k.at(q.x, q.z, q.yaw);
      k.face(22, 30, 22, -30, -0.2, [0, 0, 60, 0, 60, y0 + 0.2, 0, y1 + 0.2], [k.arch(30 - hole, 0, 16, 11.8, 16)], st, { deep: 44, noFoot: true, rim: false }); k.face(-22, -30, -22, 30, -0.2, [0, 0, 60, 0, 60, y1 + 0.2, 0, y0 + 0.2], [k.arch(30 + hole, 0, 16, 11.8, 16)], st, { rim: false });
      k.quad([22, -0.2, -30], [-22, -0.2, -30], [-22, y0 - 1.6, -30], [22, y0 - 1.6, -30], st, P0); k.quad([-22, -0.2, 30], [22, -0.2, 30], [22, y1 - 1.6, 30], [-22, y1 - 1.6, 30], st, P0);
      [-1, 1].forEach(function (d) { var a = d * 17.7, b = d * 22, l = Math.min(a, b), r = Math.max(a, b); k.quad([l, y1, 30], [r, y1, 30], [r, y0, -30], [l, y0, -30], st, P0); k.quad(d > 0 ? [a, y0 - 1.7, -30] : [a, y1 - 1.7, 30], d > 0 ? [a, y1 - 1.7, 30] : [a, y0 - 1.7, -30], d > 0 ? [a, y1, 30] : [a, y0, -30], d > 0 ? [a, y0, -30] : [a, y1, 30], st, P0); [[30, y1, 1], [-30, y0, -1]].forEach(function (z) { k.quad(z[2] > 0 ? [l, z[1] - 1.7, z[0]] : [r, z[1] - 1.7, z[0]], z[2] > 0 ? [r, z[1] - 1.7, z[0]] : [l, z[1] - 1.7, z[0]], z[2] > 0 ? [r, z[1], z[0]] : [l, z[1], z[0]], z[2] > 0 ? [l, z[1], z[0]] : [r, z[1], z[0]], st, P0); });
        // the porch: two closed pavilions, columns between them, one roof
        [[-6, 8], [24, 12]].forEach(function (p) { var z = p[0] * m, y = Y(z); k.box(d * 23, z, 2.2, p[1], -0.2, y + 1.5, st, { plain: true, top: null }); k.box(d * 20.8, z, 6.6, p[1], y - 1, y + 10.4, st, { plain: true, top: st }); k.cornice(k.rect(d * 20.8 - 3.3, z - p[1] / 2, d * 20.8 + 3.3, z + p[1] / 2), y + 8.6, [[0, 0], [0.3, 0.3], [0.35, 0.9], [0.8, 1.2], [0.9, 1.7], [-0.4, 2]], st); });
        var y = Y(8 * m); k.box(d * 20.8, 8 * m, 5, 20.2, y + 8, y + 10.2, st, { plain: true, under: true, top: st }); for (var i = 0; i < 6; i++) [18.9, 22.7].forEach(function (x) { k.box(d * x, (0.2 + i * 3.1) * m, 1, 1, y + 0.8, y + 8, st, { plain: true, top: null }); }); });
      k.at(); if (m < 0) return; [[-30, 0.6], [15.4, 30]].forEach(function (z) { k.solids.push({ x: q.x + q.tx * (z[0] + z[1]) / 2, z: q.z + q.tz * (z[0] + z[1]) / 2, hx: 22, hz: (z[1] - z[0]) / 2, y0: 0, y1: Y(z[0]) - 1.8, yaw: q.yaw, mat: 'stone' }); }); k.solids.push({ x: q.x, z: q.z, hx: 22, hz: 30, y0: 20, y1: Y(-30) - 1.8, yaw: q.yaw, mat: 'stone' }); [-1, 1].forEach(function (d) { solid(k, W, q, d * 20.8, 10, 3.3, 20, Y(-10) - 1, Y(30) + 10.4); });
    }
    function tower(k, t) {   // heights here over the scan's zero, 1.9 m under the river
      var q = W.at(t), y = q.y, m, i, HB = [[6, 1.25, 8.4], [9, 1.15, 6.9], [14, 1.05, 5.7], [22, 0.95, 5.2], [42, 0.9, 5], [50, 0.88, 3.9], [57, 0.86, 2.9], [64, 0.85, 2.25], [95, 0.8, 2.1]], ZZ = tab(HB.map(function (r) { return [r[0], r[2]]; })), LV = [56.4, 62, 69, 76.5, 83]; function g(h) { return h - 1.9; }
      k.at(q.x, q.z, q.yaw); face(); pier(k, 0, 0, [[-14, 23.5, 13], [g(3.6), 23, 12.4], [g(3.9), 22.2, 11.6], [g(6), 21.8, 11.2]], 'mbStone', true); k.flood = ['#d5e6ff', 0.6, 0.7, 6, 96];
      Q.forEach(function (x) { k.loft(HB.map(function (r) { return [[x - r[1], g(r[0]), -r[2]], [x + r[1], g(r[0]), -r[2]], [x + r[1], g(r[0]), r[2]], [x - r[1], g(r[0]), r[2]]]; }), s, { flat: true, close: true, flip: true }); k.box(x, 0, 3, 5.2, g(95), g(98.8), s, { plain: true, top: null }); k.box(x, 0, 3.7, 11, g(98.8), g(99.9), s, { plain: true, under: true, top: s }); k.lathe(x, 0, [[1.25, g(99.9)], [1.35, g(100.3)], [0.6, g(100.7)], [0.75, g(101)], [1.1, g(101.5)], [1.2, g(102)], [1.05, g(102.6)], [0.5, g(103.1)], [0.16, g(103.5)], [0, g(105)]], 8, s); });
      function at(x, h, z) { return [x, g(h), z * ZZ(h) * 0.86]; } function arc(x0, x1, h, up, z, r) { var P = [], n; for (n = 0; n <= 8; n++) { var a = PI * (1 - n / 8); P.push([(x0 + x1) / 2 + Math.cos(a) * (x1 - x0) / 2, g(h) + Math.sin(a) * up, z]); } k.tube(P, r, 4, s, { turn: PI / 4 }); }
      [-1, 1].forEach(function (z) {
        for (m = -1; m < 2; m += 2) { var a = m * 6.2, b = m * 14.75, lo = Math.min(a, b) + 0.8, hi = Math.max(a, b) - 0.8; LV.forEach(function (h, i) { beam(k, at(lo, h, z), at(hi, h, z), 0.4, s); if (i && i < 4) { beam(k, at(lo, h, z), at(hi, LV[i + 1], z), 0.24, s); beam(k, at(hi, h, z), at(lo, LV[i + 1], z), 0.24, s); } }); arc(lo, hi, 88.5, 5.4, z * 1.9, 0.4); arc(lo, hi, 50, 4.6, z * 3.4, 0.45); }
        arc(-5.4, 5.4, 88, 6.2, z * 1.9, 0.45); arc(-5.4, 5.4, 49, 5.4, z * 3.4, 0.5);
        for (i = 0; i < 3; i++) { var x0 = Q[i] + 0.9, x1 = Q[i + 1] - 0.9; [[8, 22], [22, 38]].forEach(function (h) { beam(k, at(x0, h[0], z), at(x1, h[1], z), 0.38, s); beam(k, at(x1, h[0], z), at(x0, h[1], z), 0.38, s); }); beam(k, at(x0, 22, z), at(x1, 22, z), 0.45, s); beam(k, at(x0, 38.5, z), at(x1, 38.5, z), 0.5, s); } });
      k.box(0, 0, 34.4, 6.6, g(55.1), g(56.6), s, { plain: true, under: true, top: s }); k.box(0, 0, 34.6, 4.4, g(94.9), g(97.9), 'mbBand', { e: 0.3, under: true, top: s }); k.flood = null;
      // the walks go round the legs on platforms
      [-1, 1].forEach(function (d) { k.box(d * 18.1, 0, 5.8, 17, y - 0.75, y + 0.01, 'mbWalk', { plain: true, under: true }); }); k.at(); if (t > M) return; solid(k, W, q, 0, 0, 22.4, 11.8, -14, g(6)); Q.forEach(function (x) { solid(k, W, q, x, 0, 0.9, 5, g(6), y + 16); });
      [-1, 1].forEach(function (d) { solid(k, W, q, d * 18.1, 0, 2.9, 8.5, y - 0.75, y); });
    }
    // ---------------- what you see from near
    pieces('manhattanBridge', W, 0, W.len, function (k, a, b) {
      var q; face(W, (a + b) / 2); cut(a, b, 66, far(DIV), function (a, b) { paint(k, W, a, b); }); cut(a, b, far(DIV), W.len, function (a, b) { paint(k, W, a, b, { lamps: s }); });
      cut(a, b, DIV, far(DIV), function (a, b) {
        var U = line(W, a, b, up), F0 = line(W, a, b); [-1, 1].forEach(function (m) { stripes(k, W, a, b, m * UO, up, m); k.sweep(F0, bar(m * 17.38, 1.02, 1.12, 0.08), s); }); every(a, b, STEP * 6, function (t) { [-1, 1].forEach(function (m) { lamp(k, W, t, m * 14.75, up(t) + 1, m); }); }, 6);
        cut(a, b, DIV + 3, ROOF, function (a, b) { every(a, b, 9, function (t) { q = W.at(t); k.at(q.x, q.z, q.yaw); [-3.2, 3.2].forEach(function (x) { k.box(x, 0, 0.3, 1.3, q.y + cover(t) - 0.82, q.y + cover(t) - 0.69, 'bulb', { plain: true, under: true }); }); k.at(); }); });
        every(a, b, STEP, function (t, i) {
          q = W.at(t); var h = up(t) - 1, tw = T.some(function (c) { return Math.abs(c - t) < 6; }); [-1, 1].forEach(function (m) { beam(k, W.p(q, m * 17.42, 0), W.p(q, m * 17.42, 2.1), 0.07, s); beam(k, W.p(q, m * 17.42, 2.1), W.p(q, m * 16.7, 2.9), 0.06, s); });
          if (t < SHUT || t > far(SHUT)) return; if (!tw) Q.forEach(function (o) { beam(k, W.p(q, o, 0.3), W.p(q, o, h), 0.2, s); }); [-1, 1].forEach(function (m) { beam(k, W.p(q, m * 6.4, h - 0.1), W.p(q, m * 14.5, h - 0.1), 0.26, s); }); if (t > 592) { k.at(q.x, q.z, q.yaw); k.box(0, 0, 34.6, 0.45, q.y - 2.1, q.y - 0.75, s, PN); k.at(); }
          if (t < A.web[0] || t + STEP > A.web[1]) return; var n = W.at(t + STEP), z = up(t + STEP) - 1; Q.forEach(function (o) { if (i % 2) beam(k, W.p(q, o, h), W.p(n, o, 0.2), 0.2, s); else beam(k, W.p(q, o, 0.2), W.p(n, o, z), 0.2, s); }); });
        cut(a, b, SHUT, far(SHUT), function (a, b) { var R = line(W, a, b); [-12.3, -8.6, 8.6, 12.3].forEach(function (o) { [-0.72, 0.72].forEach(function (d) { k.sweep(R, [[o + d - 0.04, -0.08], [o + d - 0.04, 0.07], [o + d + 0.04, 0.07], [o + d + 0.04, -0.08]], 'steel'); }); }); }); });
    }, null, 'mb');
    // the lines on an upper road (m 1: up the south one, away from you; the yellow one lies at its middle side), and a lamp on a parapet
    function stripes(k, U, a, b, o, f, m) { var R = line(U, a, b, f); [[-3.3, m > 0], [3.3, m < 0]].forEach(function (l) { k.sweep(R, [[o + l[0] - 0.07, 0.035], [o + l[0] + 0.07, 0.035]], l[1] ? 'paintY' : 'paint'); }); every(a, b, 12, function (t) { k.sweep(line(U, t, Math.min(b, t + 3.4), f), [[o - 0.07, 0.035], [o + 0.07, 0.035]], 'paint'); }); }
    function lamp(k, U, t, o, h, m) { var q = U.at(t), g; k.tube([U.p(q, o, h - 0.3), U.p(q, o, h + 7.6), U.p(q, o - m * 1.9, h + 8.1)], [0.09, 0.07, 0.05], 5, s); g = U.p(q, o - m * 2.1, h + 8); k.at(g[0], g[2], q.yaw); k.box(0, 0, 0.9, 0.35, g[1] - 0.08, g[1] + 0.06, 'steel', P0); k.box(0, 0, 0.7, 0.25, g[1] - 0.12, g[1] - 0.08, 'bulb', PU); k.at(); }

    // ---------------- the foot of it on Canal Street: the arch after the city gates of Paris, the colonnades that swing out from it toward the Bowery, and the banks the four ways climb on
    var ARM = [-1, 1].map(function (m) { return G.path([[-5.2, 17.3], [-7.2, 18.6], [-10, 19.7], [-13, 20.9], [-16, 22.2], [-19, 23.4], [-25, 24.8], [-31, 25.6], [-34.6, 25.9]].map(function (p) { var c = F(p[0], m * p[1]); return [c[0], c[1], 0]; })); }), st = 'marble', sp = 'marbleP';
    L.add('manhattanArch', { x: W.at(FOOT).x, z: W.at(FOOT).z, near: 230, high: 24, group: 'mb', cut: [[1577.3, 4519.4, 2]], shell: function (k) {
      bank(k, W, 66, DIV, 5.5, 'road', 100, 0.85, 0.4); bank(k, FEET.south, 0, FEET.south.len, UW, 'road', J.south, 0.9, 0.4); bank(k, FEET.north, 0, FEET.north.len, UW, 'road', J.north, 0.9, 0.4); bank(k, FEET.walk, 0, FEET.walk.len, 1.2, 'mbWalk', J.walk, 0.25, 0.3); bank(k, FEET.path, 0, FEET.path.len, 1.2, 'mbWalk', J.path, 0.25, 0.3);
      [FEET.walk, FEET.path].forEach(function (U, i) { [-1, 1].forEach(function (m) { wall(k, U, i ? J.path : J.walk, U.len, m * 1.35, 0.07, 0, 1.3, null, { see: true, thru: true }, 6); }); }); shut(k, DIV - 0.2, -17.6, 17.6, -W.at(DIV).y - 0.2, -0.6, 1, 'mbStone');
      var q = W.at(FOOT), O = [0, 0, 23.6, 0, 23.6, 13.2, 0, 13.2], I = k.arch(11.8, 0, 12, 5, 18), R = k.rect(-11.8, -4.3, 11.8, 4.3), i; k.at(q.x, q.z, q.yaw + PI); k.flood = ['#ffeccc', 0.7, 0.4, 0, 24];
      k.face(-11.8, 4.3, 11.8, 4.3, 0, O, [I], st, { deep: 8.6, noFoot: true }); k.face(11.8, -4.3, -11.8, -4.3, 0, O, [I], st); k.cornice(R, 13, [[0, 0], [0.3, 0.3], [0.35, 1.1], [1.1, 1.5], [1.4, 1.7], [1.5, 2.2], [0, 2.4]], sp); k.prism(k.rect(-11.6, -4.1, 11.6, 4.1), 15.3, 17, st, { top: sp, plain: true }); k.cornice(k.rect(-11.6, -4.1, 11.6, 4.1), 16.6, [[0, 0], [0.25, 0.15], [0.25, 0.45], [-0.3, 0.5]], sp);
      [1, -1].forEach(function (z) { var P = [], n; for (n = 0; n <= 12; n++) { var t = PI * (1 - n / 12); P.push([Math.cos(t) * 6.35, 5 + Math.sin(t) * 6.35, z * 4.35]); } k.tube(P, 0.4, 4, sp, { turn: PI / 4 }); [-11, -6.95, 6.95, 11].forEach(function (x) { k.box(x, z * 4.45, 1, 0.5, 0, 11.6, sp, { plain: true, top: null }); }); k.box(0, z * 4.5, 23.8, 0.6, 11.5, 12, sp, PU); k.box(0, z * 4.6, 1.5, 0.9, 10.6, 12.9, sp, PU); });
      [-1, 1].forEach(function (m) { var B0 = k.rect(m > 0 ? 11.7 : -15, -4.9, m > 0 ? 15 : -11.7, 6.4); k.prism(B0, 0, 7.4, st, { plain: true }); k.cornice(B0, 7, [[0, 0], [0.2, 0.2], [0.25, 0.8], [0.6, 1], [0.7, 1.4], [-0.2, 1.6]], sp); k.prism(B0, 8.5, 9.8, 'mbBal', { top: sp, e: 0.3 }); k.box(m * 9, 5.6, 3, 2.2, 0, 2.7, sp, { plain: true }); k.box(m * 9, 4.9, 2.2, 0.8, 2.7, 10.4, sp, { plain: true }); });
      k.at();
      ARM.forEach(function (C) {
        var n = 6, j; k.sweep(C.run(0, C.len, 3), [[-2.55, 6.9], [-2.55, 7.9], [-2.95, 8.2], [-2.95, 8.5], [2.95, 8.5], [2.95, 8.2], [2.55, 7.9], [2.55, 6.9], [-2.55, 6.9]], sp); [-2.5, 2.5].forEach(function (o) { k.sweep(C.run(0.4, C.len - 1.7, 3), bar(o, 8.5, 9.55, 0.34), 'mbBal', { win: true }); k.sweep(C.run(0.4, C.len - 1.7, 3), bar(o, 9.55, 9.8, 0.5), sp); });
        for (j = 0; j < n; j++) { q = C.at(3.4 + j * (C.len - 7.2) / (n - 1)); [-1.85, 1.85].forEach(function (o) { var p = C.p(q, o); k.far(true); k.lathe(p[0], p[2], [[0.62, 0.15], [0.55, 6.3], [0.75, 6.9]], 6, sp); k.far(false); k.solids.push({ x: p[0], z: p[2], hx: 0.55, hz: 0.55, y0: 0, y1: 6.9, yaw: q.yaw, mat: 'stone' }); }); }
        q = C.at(C.len - 0.9); k.at(q.x, q.z, q.yaw); k.box(0, 0, 5.1, 1.8, 0, 6.95, st, { plain: true, top: null }); k.box(0, 0, 5.6, 2.3, 0, 0.7, sp, { plain: true }); k.box(0, 0, 5.4, 2.1, 6.3, 6.95, sp, { plain: true, under: true }); k.box(0, 0.05, 5.4, 1.75, 8.5, 9.95, sp, { plain: true });
        k.poly([[2.55, 6.9, 0.9], [2.55, 7.9, 0.9], [2.95, 8.2, 0.9], [2.95, 8.5, 0.9], [-2.95, 8.5, 0.9], [-2.95, 8.2, 0.9], [-2.55, 7.9, 0.9], [-2.55, 6.9, 0.9]], sp, { n: [0, 0, 1] }); k.at(); solid(k, W, q, 0, 0, 2.6, 0.85, 0, 6.9); wall(k, C, 0, C.len, 0, 2.6, 6.9, 9.8, null, { mat: 'stone', kind: null }, 5); });
      k.flood = null; q = W.at(FOOT); [-1, 1].forEach(function (m) { solid(k, W, q, m * 8.9, 0, 2.95, 4.4, 0, 13); solid(k, W, q, m * 13.35, -0.75, 1.65, 5.7, 0, 9.8); solid(k, W, q, m * 9, -5.6, 1.5, 1.1, 0, 5.8); }); solid(k, W, q, 0, 0, 11.8, 4.4, 11.4, 17);
    }, detail: [function (k) {   // paint and lamps on the two upper roads' banks, a rail along the walks
      [[FEET.south, 1], [FEET.north, -1]].forEach(function (u) { var U = u[0]; stripes(k, U, 8, U.len, 0, null, u[1]); for (var t = 30; t < U.len - 8; t += 33) lamp(k, U, t, u[1] * (UW + 0.2), 0.9, u[1]); }); [[FEET.walk, J.walk], [FEET.path, J.path]].forEach(function (u) { face(u[0], u[0].len / 2); [-1.35, 1.35].forEach(function (o) { [0.75, 1.3].forEach(function (h) { k.sweep(u[0].run(u[1], u[0].len, 6), bar(o, h - 0.03, h + 0.03, 0.06), 'steel'); }); every(u[1], u[0].len, 2.4, function (t) { var q = u[0].at(t); beam(k, u[0].p(q, o, 0.2), u[0].p(q, o, 1.3), 0.045, 'steel'); }, 0.2); }); });
      k.flood = ['#ffeccc', 0.7, 0.4, 0, 24]; ARM.forEach(function (C) { for (var j = 0; j < 6; j++) { var q = C.at(3.4 + j * (C.len - 7.2) / 5); [-1.85, 1.85].forEach(function (o) { var p = C.p(q, o); k.column(p[0], p[2], 0.6, 0.15, 6.9, sp, { order: 0, n: 10 }); }); } }); k.flood = null;
    }, function (k) {   // the carving, our own: a group before each pier, a row of riders and herdsmen over the arch, heads along the cornice
      var q = W.at(FOOT), i; k.at(q.x, q.z, q.yaw + PI); k.flood = ['#ffeccc', 0.7, 0.4, 0, 24]; [-1, 1].forEach(function (m) { k.figure(m * 9, 2.7, 5.9, 3.5, sp, { w: 1.15, arm: m > 0 ? [1.5, 0.3] : [0.3, 1.5] }); k.figure(m * 9 - 0.95, 2.7, 6.2, 2.4, sp, { w: 1.1, arm: [0.5, 0.2] }); k.figure(m * 9 + 0.95, 2.7, 6.2, 2.5, sp, { w: 1.1, arm: [0.2, 0.6] }); k.lathe(m * 9, 4.9, [[0.5, 10.4], [0.9, 10.8], [0.7, 11.2], [0, 11.4]], 8, sp); });
      for (i = 0; i < 9; i++) { var x = -9.6 + i * 2.4; if (Math.abs(x) < 1) continue; k.figure(x, 12, 4.55, 1.05, sp, { w: 1.3, arm: [i % 3 * 0.6, 1 - i % 2 * 0.6] }); k.tube([[x + 0.4, 12.15, 4.6], [x + 0.6, 12.45, 4.65], [x + 1.3, 12.5, 4.65], [x + 1.6, 12.85, 4.65]], [0.1, 0.24, 0.24, 0.1], 5, sp); }
      for (i = 0; i < 12; i++) [4.3, -4.3].forEach(function (z) { k.box(-10.9 + i * 1.98, z + (z > 0 ? 1 : -1) * 0.65, 0.5, 0.9, 14.05, 14.55, sp, PU); }); k.flood = null; k.at();
    }] });
    // ---------------- the lace: webs, hangers, fences, the ribs under it, all this from further off than the pieces
    var R = [], c = '#617687', d = far(DIV), tr = Z.pat({ near: 80, c: c, post: [STEP, 0.3], x: [STEP, 5.6, 0.26, 3, STEP * 2], dep: 0.3 }), po = Z.pat({ near: 80, c: c, post: [STEP, 0.3], dep: 0.3 }), under = Z.pat({ near: 110, c: '#485763', post: [STEP, 0.45], bar: [3.5, 0.3], dep: 1.2 }), hung = Z.pat({ c: '#6d7f8d', post: [STEP, 0.1] }), mesh = Z.pat({ c: '#5e7282', post: [STEP / 2, 0.07], bar: [1.05, 0.05], x: [0.07, 0.07, 0.007, 3, 0.07] }), rail = Z.pat({ c: '#5e6a72', post: [2.4, 0.06], bar: [0.32, 0.03] });
    [[A.web[0], T[0] - 6], [T[0] + 6, T[1] - 6], [T[1] + 6, A.web[1]]].forEach(function (r) { Q.forEach(function (o) { web(R, W, tr, r[0], r[1], o, 0.3, function (t) { return up(t) - 1; }, 40); }); }); [[SHUT, A.web[0]], [A.web[1], far(SHUT)]].forEach(function (r) { Q.forEach(function (o) { web(R, W, po, r[0], r[1], o, 0.3, function (t) { return up(t) - 1; }, 40); }); }); net(R, W, under, 592, far(592), -17.3, 17.3, -1.95, 60);
    [[b0 + 4, T[0] - 4], [T[0] + 4, T[1] - 4], [T[1] + 4, b1 - 4]].forEach(function (r) { Q.forEach(function (o) { web(R, W, hung, r[0], r[1], o, function (t) { return up(t) + 1; }, sag, 14); }); }); [-1, 1].forEach(function (m) { [[DIV, T[0] - 8.5], [T[0] + 8.5, T[1] - 8.5], [T[1] + 8.5, d]].forEach(function (r) { fence(R, W, mesh, r[0], r[1], m * 17.42, 0, 2.1, 30); web(R, W, mesh, r[0], r[1], m * 17.42, 2.1, 2.9, 30, m * 16.7); }); }); T.forEach(function (t) { [-1, 1].forEach(function (m) { fence(R, W, mesh, t - 8.5, t + 8.5, m * 20.95, 0, 2.3, 17); }); });
    [[FEET.walk, J.walk], [FEET.path, J.path]].forEach(function (u) { [-1.35, 1.35].forEach(function (o) { fence(R, u[0], rail, u[1], u[0].len, o, 0.25, 1.05, 6); }); }); Z.add('manhattan', R);
  };
})();
