/*
 * The ramps of the raised FDR Drive, and the green signs over it.
 *
 * A ramp is a deck of its own (RP.Roads.decks: ramp 1; tools/city/fdrramps.py measured it in the laser scan and says how it hangs on the drive). Its line lies 3.3 m to the left of the lane one drives
 * in, and its edges are anywhere beside that: RP.Roads.span(deck, metres along) = [left, right]. Where it still runs along the drive its left edge is the drive's right one, and neither has a parapet there.
 * It is built like the drive: concrete on steel of its colour. Where the street below leaves no room in the middle a frame stands across it, a column on either side (so the scan shows them south of E 42nd).
 *
 * decks[i].on: [[the deck it hangs on, 0 it leaves it | 1 it joins it], ...] · foot: metres along of one column, the others stand 24 m apart · lamp: [[metres along, -1 on the left parapet | 1 right], ...]
 * · start, stop: from where to where its road is drawn (at a street it ends at the curb) · no: what a wrong driver reads there
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, B = RP.Bridges, G = B.kit, F = B.fdr, PU = { plain: true }, UP = { n: [0, 1, 0] };
  S('fdrGreen', { kind: 0, tex: 'stucco', wall: '#11684a', rough: 0.5, grit: 0.12 }); S('fdrRed', { wall: '#a3252b' }, 'fdrGreen'); S('fdrYel', { wall: '#d9b12b' }, 'fdrGreen');

  function span(W, s) { return RP.Roads.span(W.d, s); }
  function deck(i) { return B.list.filter(function (W) { return W.i === i; })[0]; }
  function main(R, end) { var o = (R.d.on || []).filter(function (o) { return o[1] === end; })[0]; return o ? deck(o[0]) : null; }
  // where its lane lies clear beside the drive's own, metres along the ramp: from there on a gore of paint lies between the two
  function fork(R, end) { var W = main(R, end), i; for (i = 0; i < R.len; i += 0.5) { var s = end ? R.len - i : i; if (W.hw - span(R, s)[0] > 3.5) return s; } return end ? R.len : 0; }
  // where it stands by itself: its left parapet begins (or ends) there
  function nose(R, end) { var g = (R.d.gap || []).filter(function (g) { return g[0] < 0 && (end ? g[2] > R.len - 1 : g[1] < 1); })[0]; return g ? g[end ? 1 : 2] : end ? R.len : 0; }
  // the stretches of a drive beside which a lane of a ramp begins or ends, from the first wider metre to the gore: the line between the two is dotted there
  F.tapers = function (W) {
    if (W.tapers) return W.tapers; var A = []; B.list.forEach(function (R) { (R.d.on || []).forEach(function (o) {
      if (o[0] !== W.i) return; var q = R.at(fork(R, o[1])), m = F.nearest(W, q.x, q.z).s, g = (W.d.gap || []).filter(function (g) { return g[0] > 0 && m > g[1] - 60 && m < g[2] + 60; })[0]; if (g) A.push(o[1] ? [m, g[2]] : [g[1], m]);
    }); }); return W.tapers = A.sort(function (a, b) { return a[0] - b[0]; });
  };

  // ------------------------------------------------------------------ one ramp
  F.ramp = function (W, i) {
    var d = W.d, len = W.len, id = 'fdr_' + d.id + '_', start = d.start || 0, stop = d.stop == null ? len : d.stop, parts = W.e.all || [W.e], m0 = main(W, 0), m1 = main(W, 1), fork0 = m0 ? fork(W, 0) : start, fork1 = m1 ? fork(W, 1) : stop, nose0 = m0 ? nose(W, 0) : start, nose1 = m1 ? nose(W, 1) : stop;
    var at = function (s) { return span(W, s); }, Y = function (s) { return W.at(s).y; }, on = function (f) { return F.where(len, function (s) { var q = at(s); return s >= start && s <= stop && q[1] - q[0] > 0.15 && f(s); }); }, yes = function () { return true; };
    var high = on(function (s) { return Y(s) > F.OPEN; }), low = on(function (s) { return Y(s) > 0.12 && Y(s) <= F.OPEN; }), own = F.shut(W, -1), right = on(F.shut(W, 1)), left = on(own), mid = W.at(len / 2);
    function prof(f) { return function (q) { var e = at(q.s); return f(e[0], e[1], (e[0] + e[1]) / 2); }; }

    var C = F.steel((d.on || [[4]])[0][0]);
    // ---- its columns: [metres along, metres beside its line of each]
    function stand(s) {
      var q = W.at(s), e = at(s), c = (e[0] + e[1]) / 2, h = (e[1] - e[0]) / 2; if (q.y < F.OPEN + 0.3 || h < 1.5) return null;
      function ok(o) { var p = W.p(q, o); return F.clear(p[0], p[2]) && [[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].every(function (v) { return RP.Roads.deck(p[0] + v[0], p[2] + v[1], q.y - 2.5) == null; }); }
      function find(g) { for (var t = 0; t < h + 7; t += 0.5) if (ok(c + g * t)) return t; return 99; }
      var a = find(1), b = find(-1); if (Math.min(a, b) > 90) return null; if (Math.min(a, b) < h * 0.5) return [s, [a <= b ? c + a : c - b]]; return [s, [a, b].map(function (t, i) { return t > 90 ? null : i ? c - t : c + t; }).filter(function (o) { return o != null; })];
    }
    W.lamps = []; W.more = []; W.feet = []; W.beams = []; var feet = [], s, t; for (s = (d.foot || 12) % F.STEP; s < len; s += F.STEP) for (t = 0; t < 5; t++) { var f = stand(s + [0, 2, -2, 4, -4][t]); if (f) { feet.push(f); break; } }
    on(function (s) { return Y(s) < 5; }).forEach(function (r) { G.free(W, r[0], r[1], at, 5); });
    (d.lamp || []).forEach(function (l) { var e = at(l[0]); W.more.push([W.p(W.at(l[0]), l[1] > 0 ? e[1] - 3.1 : e[0] + 3.1), 8.7, 1, 27, 1.1]); });

    L.add(id, { x: mid.x, z: mid.z, near: 0, group: 'v' + i, seen: 1300, shell: function (k) {
      var plain = function (l, r) { return [[l, 0], [r, 0]]; }; on(function (s) { return Y(s) > 0.5; }).forEach(function (r) { k.sweep(F.run(W, r[0], r[1]), prof(plain), 'fdrRoad'); }); on(function (s) { return Y(s) <= 0.5; }).forEach(function (r) { k.sweep(F.run(W, Math.max(start, r[0] - 1), Math.min(stop, r[1] + 1)), prof(plain), 'fdrTar'); });
      right.forEach(function (r) { k.sweep(F.run(W, r[0], r[1]), prof(function (l, r) { return [[r - 0.5, 0], [r - 0.42, 0.75], [r - 0.04, 0.75], [r, -0.24]]; }), 'fdrWall'); });
      left.forEach(function (r) { k.sweep(F.run(W, r[0], r[1]), prof(function (l) { return [[l, -0.24], [l + 0.04, 0.75], [l + 0.42, 0.75], [l + 0.5, 0]]; }), 'fdrWall'); });
      // along the drive: a lip that closes the joint between the two
      [[0, nose0, m0], [nose1, len, m1]].forEach(function (g) { if (g[2] && g[1] - g[0] > 1) k.sweep(F.run(W, g[0], g[1]), prof(function (l) { return [[l - 0.2, -0.35], [l - 0.2, -0.045], [l, 0]]; }), 'fdrWall'); });
      high.forEach(function (r) {
        var A = F.run(W, r[0], r[1]); k.sweep(A, prof(function (l, r) { return [[r, -0.24], [r - 0.03, -1.1], [r - 0.28, -1.1]]; }), C.s); k.sweep(A, prof(function (l) { return [[l + 0.28, -1.1], [l + 0.03, -1.1], [l, -0.24]]; }), C.s); k.sweep(A, prof(function (l, r) { return [[r - 0.28, -0.5], [l, -0.5]]; }), 'fdrSlab');
        k.sweep(A, prof(function (l, r, c) { return [[c + 0.25, -0.5], [c + 0.25, -1.9], [c - 0.25, -1.9], [c - 0.25, -0.5]]; }), C.b);
        [[r[0], 0], [r[1], PI]].forEach(function (e) { if (e[0] < start + 0.5 || e[0] > stop - 0.5) return; var q = W.at(e[0]), w = at(e[0]), a = e[1] ? w[0] : -w[1], b = e[1] ? w[1] : -w[0]; if (Y(e[0]) > F.OPEN + 0.3) return; k.at(q.x, q.z, q.yaw + e[1]); k.quad([a, -0.3, 0], [b, -0.3, 0], [b, q.y - 0.5, 0], [a, q.y - 0.5, 0], 'fdrWall', PU); k.at(); });   // the wall across, where the low part begins
      });
      low.forEach(function (r) { var A = F.run(W, r[0], r[1]); F.skirt(k, A, function (s) { return at(s)[1] - 0.02; }, 'fdrWall', 1, 0.2); left.forEach(function (q) { var a = Math.max(q[0], r[0]), b = Math.min(q[1], r[1]); if (b - a > 1) F.skirt(k, F.run(W, a, b), function (s) { return at(s)[0] + 0.02; }, 'fdrWall', -1, 0.2); }); });
      feet.forEach(function (f) {
        var q = W.at(f[0]), e = at(f[0]), P = f[1], a = Math.min.apply(null, P), b = Math.max.apply(null, P), frame = a < e[0] + 0.3 || b > e[1] - 0.3; k.at(q.x, q.z, q.yaw);
        P.forEach(function (o) { k.box(-o, 0, frame ? 0.62 : 0.5, 0.62, -0.2, q.y - (frame ? 0.1 : 1.8), C.s, { plain: true, top: frame ? undefined : null }); });
        if (frame) { a = P.length > 1 ? a : Math.min(a, (e[0] + e[1]) / 2); b = P.length > 1 ? b : Math.max(b, (e[0] + e[1]) / 2); k.box(-(a + b) / 2, 0, b - a, 0.5, q.y - 1.95, q.y - 0.6, C.s, { plain: true, under: true }); [[a, e[0]], [b, e[1]]].forEach(function (c) { var g = c[0] - c[1]; if (Math.abs(g) > 0.6 && (g > 0) === (c[1] === e[1])) k.box(-(c[0] + c[1]) / 2, 0, Math.abs(g), 0.5, q.y - 0.7, q.y - 0.12, C.s, PU); }); }
        k.at(); P.forEach(function (o) { var p = W.p(q, o); k.solids.push({ x: p[0], z: p[2], hx: 0.55, hz: 0.55, y0: -0.2, y1: 0.95, yaw: q.yaw, mat: 'stone' }, { x: p[0], z: p[2], hx: 0.31, hz: 0.31, y0: 0.9, y1: q.y - 0.6, yaw: q.yaw, mat: 'metal' }); });
      });
    } });

    // ---- close up. The lanes of a piece: metres beside the line; where a second one begins the line on the left swings over to it between 55 and 20 m before
    function piece(s) { for (var j = parts.length - 1; j > 0; j--) if (s >= parts[j].ds) return parts[j]; return parts[0]; }
    function first(s) { var e = piece(s), n = parts[parts.indexOf(e) + 1], o = e.f[0] - 1.67; if (n && n.f[0] !== e.f[0]) { var t = Math.max(0, Math.min(1, (s - n.ds + 55) / 35)); o += (n.f[0] - e.f[0]) * t * t * (3 - 2 * t); } return o; }
    function last(s) { var f = piece(s).f; return f[f.length - 1] + 1.67; }
    G.pieces(id, W, start, stop, function (k, a, b) {
      var V = RP.Villages, q, s, e; function line(f, u, v, w, c, h) { u = Math.max(u, a); v = Math.min(v, b); if (v - u < 0.4) return; k.sweep(W.run(u, v, 3), function (q) { var o = f(q.s); return [[o - w, h || 0.035], [o + w, h || 0.035]]; }, c); }
      function frame(s, back) { q = W.at(s); k.at(q.x, q.z, q.yaw + (back ? PI : 0), q.y); }
      on(function (s) { return Y(s) > 0.5; }).forEach(function (r) { parts.forEach(function (p) { p.f.forEach(function (l) { if (l === p.f[0] || l > 0) line(function () { return l; }, Math.max(r[0], p.ds || 0, l > 3 ? on(function (s) { return at(s)[1] > 5; })[0][0] : 0), Math.min(r[1], (p.ds || 0) + p.L), 0.95, 'fdrLane', 0.011); }); }); });
      on(function (s) { return at(s)[1] > last(s) + 0.2; }).forEach(function (r) { line(last, r[0], r[1], 0.07, 'paint'); });
      line(first, nose0 + (m0 ? 2 : 0), nose1 - (m1 ? 2 : 0), 0.07, 'paintY'); if (m0) line(first, fork0, nose0 + 2, 0.1, 'paint'); if (m1) line(first, nose1 - 2, fork1, 0.1, 'paint');
      parts.forEach(function (p, j) { for (s = Math.ceil(p.ds / 12) * 12; s < Math.min(b, p.ds + p.L, stop - 12); s += 12) if (s >= a) p.f.slice(1).forEach(function (l, n) { line(function () { return (l + p.f[n]) / 2; }, s, s + 3, 0.07, 'paint'); }); });
      // the gore: a white line on either side, stripes that meet in the middle with their tip toward who comes
      [[fork0, nose0, 1, m0], [fork1, nose1, -1, m1]].forEach(function (g) {
        if (!g[3]) return; var n = Math.floor((Math.abs(g[1] - g[0]) - 3) / 4.5), j; for (j = 0; j < n; j++) { var s = g[0] + g[2] * (4 + j * 4.5); if (s < a || s >= b) continue; var l = at(s)[0] - 0.65, r = first(s) - 0.25, m = (l + r) / 2; if (r - l < 0.8) continue; [l, r].forEach(function (o) { var t = Math.abs(o - m); k.poly([[s, m], [s + t, o], [s + t + 0.6, o], [s + 0.6, m]].map(function (p) { return W.p(W.at(p[0]), p[1], 0.036); }), 'paint', UP); }); }
        if (g[1] < a || g[1] >= b) return; var c = (at(g[1])[0] - 0.4 + first(g[1])) / 2, back = g[2] > 0; q = W.at(g[1]); var p = W.p(q, c); if (back) {
          // a cushion of steel boxes before the nose, and the number of the exit on a post behind it
          frame(g[1], true); [[0.4, 0.95], [1.6, 0.9], [2.8, 0.8], [4, 0.7]].forEach(function (b, i) { k.box(c, b[0] + 0.55, b[1], 1.14, 0.16, 0.84, i % 2 ? 'fdrPole' : 'steel', PU); }); k.box(c, 5.25, 0.7, 0.3, 0.1, 0.92, 'fdrYel', PU); if (V) [0.25, 0.5, 0.75].forEach(function (y) { V.stroke(k, c - 0.32, y - 0.12, c, y + 0.06, 0.09, 5.42, 'fdrGrate'); V.stroke(k, c + 0.32, y - 0.12, c, y + 0.06, 0.09, 5.42, 'fdrGrate'); });
          k.solids.push({ x: p[0] - q.tx * 2.7, z: p[2] - q.tz * 2.7, hx: 0.45, hz: 2.7, y0: q.y - 0.2, y1: q.y + 0.92, yaw: q.yaw, mat: 'metal' }); if (d.sign) { [-0.55, 0.55].forEach(function (x) { k.box(c + x, -0.3, 0.09, 0.09, 0, 3.7, 'fdrPole', PU); }); board(k, c, 2.05, 1.7, 1.7, -0.2, d.sign, { gore: 1 }); }
        }
      });
      for (s = Math.ceil(a / F.STEP) * F.STEP; s < b; s += F.STEP) if (Y(s) > F.OPEN) { e = at(s); frame(s); if (e[1] - e[0] > 1) k.quad([-e[1] + 0.3, 0.012, 0.05], [-e[0] - 0.3, 0.012, 0.05], [-e[0] - 0.3, 0.012, -0.05], [-e[1] + 0.3, 0.012, -0.05], 'road', PU); }
      for (s = Math.ceil(a / F.BEAM) * F.BEAM; s < b; s += F.BEAM) if (Y(s) > F.OPEN && (e = at(s))[1] - e[0] > 0.8) { frame(s); beam(k, e[0] + 0.2, e[1] - 0.2, C); }
      feet.forEach(function (f, j) {
        if (f[0] < a || f[0] >= b) return; frame(f[0]); e = at(f[0]); var one = f[1].length === 1; f[1].forEach(function (o) { k.box(-o, 0, 1.15, 1.15, -q.y - 0.2, -q.y + 0.9, 'fdrFoot', PU); k.box(-o, 0, 0.8, 0.8, -q.y + 0.9, -q.y + 0.98, C.s, PU); if (one) k.box(-o, 0, 0.74, 0.9, -2.02, -1.88, C.s, { plain: true, under: true });
          // from the head of a column that stands outside: a flat strut to the deck's edge before and behind it
          var g = o > e[1] ? o - e[1] : o < e[0] ? o - e[0] : 0; if (Math.abs(g) > 0.9) [-1, 1].forEach(function (m) { k.tube([[-o, -0.5, m * 0.2], [-(o - g), -0.62, m * 4.4]], 0.16, 4, C.s, { turn: PI / 4 }); }); });
      });
      (d.lamp || []).forEach(function (l) { if (l[0] < a || l[0] >= b) return; frame(l[0]); e = at(l[0]); F.lamp(k, l[1] > 0 ? 0.22 - e[1] : -0.22 - e[0], 8.9, 2.9, -l[1]); });
      // where it comes down to a street: a line to stop at, an arrow in each lane, and for those who would drive up it the red signs
      if (d.no && b > stop - 1 && V) {
        frame(stop - 1.6); e = at(stop - 1.6); k.quad([-last(stop) + 0.2, 0.036, 0.22], [-first(stop) - 0.2, 0.036, 0.22], [-first(stop) - 0.2, 0.036, -0.22], [-last(stop) + 0.2, 0.036, -0.22], 'paint', PU); parts[parts.length - 1].f.forEach(function (l, j, A) { arrow(k, stop - 12, l, j === A.length - 1 && d.no.turn); });
        [-0.9 - e[1], 0.9 - e[0]].forEach(function (x) { frame(stop - 5); k.box(x, 0, 0.07, 0.07, -0.1, 3.1, 'fdrPole', PU); V.slab(k, x - 0.38, x + 0.38, 2.25, 3.01, 0.07, 'vWhite', { z0: 0.04, under: true }); V.disc(k, x, 2.63, 0.36, 0.08, 'fdrRed', 18); k.quad([x - 0.26, 2.57, 0.09], [x + 0.26, 2.57, 0.09], [x + 0.26, 2.69, 0.09], [x - 0.26, 2.69, 0.09], 'vWhite', PU); V.sign(k, x - 0.45, x + 0.45, 1.6, 2.15, 0.07, 'fdrRed', 'WRONG WAY', 'vWhite', { z0: 0.04 }); var p = W.p(W.at(stop - 5), -x); k.solids.push({ x: p[0], z: p[2], hx: 0.06, hz: 0.06, y0: 0, y1: 3, yaw: 0, mat: 'metal' }); });
      }
      k.at();
      function arrow(k, s, l, turn) { q = W.at(s); var P = function (pts) { k.poly(pts.map(function (p) { return W.p(W.at(s + p[1]), l + p[0], 0.036); }), 'paint', UP); }; if (!turn) { P([[-0.07, 0], [0.07, 0], [0.07, 2.2], [-0.07, 2.2]]); P([[-0.3, 2.1], [0.3, 2.1], [0, 3.3]]); } else { P([[-0.3, 0], [-0.14, 0], [-0.14, 1.9], [-0.3, 2.3]]); P([[-0.14, 1.9], [0.3, 1.9], [0.3, 2.3], [-0.3, 2.3]]); P([[0.25, 1.4], [0.75, 2.1], [0.25, 2.8]]); } }
    }, null);
  };
  // a floor beam from edge to edge, deepest in the middle; in the frame of its place (x to the left)
  function beam(k, l, r, C) {
    var c = (l + r) / 2, h = (r - l) / 2, T = 0.13, D = [[r, -0.8], [c + h * 0.45, -1.05], [c + 0.3, -1.7], [c - 0.3, -1.7], [c - h * 0.45, -1.05], [l, -0.8]].map(function (p) { return [-p[0], p[1]]; }), P = [[-l, -0.45], [-r, -0.45]].concat(D);
    k.poly(P.map(function (p) { return [p[0], p[1], T]; }), C.b, { n: [0, 0, 1] }); k.poly(P.map(function (p) { return [p[0], p[1], -T]; }), C.b, { n: [0, 0, -1] }); for (var i = 0; i + 1 < D.length; i++) k.quad([D[i][0], D[i][1], -T], [D[i + 1][0], D[i + 1][1], -T], [D[i + 1][0], D[i + 1][1], T], [D[i][0], D[i][1], T], C.b, PU);
  }

  // ------------------------------------------------------------------ the green signs
  // a board that faces the way of the frame in hand: centred on x, its foot at y, its face at z. T: its lines, from the top. o.tab: the number of the exit on a small board above it, on the right · only: a yellow strip
  // "exit only" · arrow: an arrow on the right,
  // turned by so much to the right · down: so many arrows down to the lanes · gore: the small one where the two part, its arrow below the words
  function board(k, x, y, w, h, z, T, o) {
    var V = RP.Villages; if (!V) return; if (!V.glyphs['/']) V.glyphs['/'] = [[[0.3, 0], [3.7, 6]]]; o = o || {};
    k.box(x, z - 0.06, w, 0.1, y, y + h, 'fdrPole', PU); V.slab(k, x - w / 2, x + w / 2, y, y + h, z, 'vWhite', { z0: z - 0.02, under: true }); V.slab(k, x - w / 2 + 0.05, x + w / 2 - 0.05, y + 0.05, y + h - 0.05, z + 0.012, 'fdrGreen', { z0: z });
    var y0 = y + 0.12, y1 = y + h - 0.12, r = o.arrow ? Math.min(w * 0.24, 1.1) : 0; if (o.gore) { point(x, y + h * 0.27, h * 0.19, PI / 4, 'vWhiteLit'); y0 = y + h * 0.5; } if (o.only) { k.quad([x - w / 2 + 0.05, y + 0.05, z + 0.02], [x + w / 2 - 0.05, y + 0.05, z + 0.02], [x + w / 2 - 0.05, y + 0.62, z + 0.02], [x - w / 2 + 0.05, y + 0.62, z + 0.02], 'fdrYel', PU); [-1, 1].forEach(function (m) { V.text(k, m < 0 ? 'EXIT' : 'ONLY', x + m * w * 0.27, y + 0.19, 0.29, z + 0.03, 'fdrGrate', { w: 1.3 }); }); point(x, y + 0.34, 0.24, PI, 'fdrGrate'); y0 = y + 0.72; }
    if (o.down) { for (var i = 0; i < o.down; i++) point(x + w * ((i + 0.5) / o.down - 0.5) * 0.9, y0 + 0.24, 0.26, PI, 'vWhiteLit'); y0 += 0.6; }
    var n = T.length, a = (y1 - y0) / n, m = Math.min(a * 0.62, 0.46), W0 = w - 0.3 - r; T.forEach(function (t) { m = Math.min(m, W0 / V.width(t, 1)); }); T.forEach(function (t, i) { V.text(k, t, x - r / 2, y1 - a * (i + 0.5) - m / 2, m, z + 0.03, 'vWhite', { w: 1.15, lit: true }); });
    if (r) point(x + w / 2 - r * 0.62, (y0 + y1) / 2 - 0.05, Math.min(0.42, r * 0.45), o.arrow, 'vWhiteLit');
    if (o.tab) { var tw = Math.min(w * 0.6, V.width(o.tab, 0.42) + 0.45); k.box(x + w / 2 - tw / 2, z - 0.06, tw, 0.1, y + h, y + h + 0.72, 'fdrPole', PU); V.slab(k, x + w / 2 - tw, x + w / 2, y + h, y + h + 0.72, z, 'vWhite', { z0: z - 0.02, under: true }); V.slab(k, x + w / 2 - tw + 0.05, x + w / 2 - 0.05, y + h + 0.05, y + h + 0.67, z + 0.012, 'fdrGreen', { z0: z }); V.text(k, o.tab, x + w / 2 - tw / 2, y + h + 0.17, 0.38, z + 0.03, 'vWhite', { w: 1.15, lit: true }); }
    function point(X, Y, R, turn, c) { var u = Math.cos(turn), v = Math.sin(turn), P = function (l) { k.poly(l.map(function (p) { return [X + (p[0] * u + p[1] * v) * R, Y + (-p[0] * v + p[1] * u) * R, z + 0.03]; }), c, { n: [0, 0, 1] }); }; P([[-0.2, -1], [0.2, -1], [0.2, 0.15], [-0.2, 0.15]]); P([[-0.75, 0.05], [0.75, 0.05], [0, 1]]); }
  }
  F.board = board;
  // where the scan has them. [deck, metres along, its posts beside the middle: from, to (one: a post with an arm), how high the arm lies: from, to, boards: [middle, foot, width, height, lines, o] with
  // o.back for the other direction]. What the wide ones say, and how the lines are parted, is mine; the places, the exits and their numbers are the real ones
  var SIGNS = [
    [4, 250.9, [-18, 6.2], [6.1, 7.9], [[-0.35, 5.95, 9.2, 2.2, ['Brooklyn Bridge', 'Manhattan Civic Center'], { tab: 'EXIT 2  1/2 MILE' }]]],
    [4, 480.7, [-18, 6.2], [6.2, 7.9], [[-3.3, 5.8, 6.8, 2.7, ['FDR Drive North', 'Bronx'], { down: 2 }], [3.3, 5.3, 5.4, 3.5, ['Brooklyn Br', 'Manhattan', 'Civic Center'], { tab: 'EXIT 2', arrow: PI / 4 }], [-8.4, 5.2, 7.2, 3.2, ['Battery Tunnel', 'West Side Highway'], { back: 1, down: 2 }], [-15, 5.5, 4.6, 3.3, ['South Street', 'Staten Island', 'Ferry'], { back: 1, tab: 'EXIT 1' }]]],
    [4, 768.3, [6.1], [6.6, 8.1], [[2.5, 4.95, 6.6, 3.5, ['Brooklyn Bridge', 'Manhattan', 'Civic Center'], { tab: 'EXIT 2', only: 1 }]]],
    [4, 1363.8, [-18.1, 6.2], [6.8, 8.6], [[1.4, 6.3, 4.8, 2.6, ['Houston St', '1 1/4 MILES'], { tab: 'EXIT 5' }], [-9.2, 5.5, 5, 3.2, ['FDR Drive South', 'Battery Park'], { back: 1, down: 2 }], [-14.8, 5.5, 5, 3.5, ['Brooklyn Br', 'Manhattan', 'Civic Center'], { back: 1, tab: 'EXIT 2', arrow: PI / 4 }]]],
    [5, 1132.3, [6.1], [6.8, 8.3], [[2.6, 5.95, 6.8, 3.6, ['Brooklyn Br', 'Manhattan Civic', 'Center'], { tab: 'EXIT 2', only: 1 }]]],
    [8, 836.5, [6.1], [5.9, 7.1], [[2.4, 5.05, 6.2, 2.4, ['E 20 St', 'E 23 St'], { tab: 'EXIT 7' }]]],
    [9, 551.3, [6.1], [5.2, 6.3], [[3.1, 4.75, 4.8, 2, ['Houston St', '1 MILE'], { tab: 'EXIT 5' }]]]
  ];
  L.before = (L.before || []).concat(function () {
    SIGNS.forEach(function (g, i) {
      var W = deck(g[0]); if (!W) return; var q = W.at(g[1]), P = g[2], y0 = g[3][0], y1 = g[3][1], one = P.length === 1, lo = one ? Math.min.apply(null, g[4].map(function (b) { return b[0] - b[2] / 2; })) + 0.4 : P[0], hi = P[P.length - 1], c = W.p(q, (lo + hi) / 2);
      L.add('fdrSign' + i, { x: c[0], z: c[2], near: 330, high: q.y + 12, local: true, shell: function () {}, detail: function (k) {
        // looking at it as one comes: x to the right, z toward the driver
        k.at(q.x, q.z, q.yaw + PI, q.y); P.forEach(function (x) { k.tube([[x, -0.6, 0], [x, y1 + 0.15, 0]], one ? 0.2 : 0.17, 8, 'fdrPole'); if (!one) k.tube([[x, -0.6, -1.1], [x, y1, -1.1]], 0.12, 6, 'fdrPole'); var p = W.p(q, x); k.solids.push({ x: p[0], z: p[2], hx: 0.2, hz: 0.2, y0: q.y - 0.6, y1: q.y + y1, yaw: q.yaw, mat: 'metal' }); });
        if (one) [y0, y1].forEach(function (y) { k.tube([[hi, y, 0], [lo, y + 0.12, 0]], 0.11, 6, 'fdrPole'); });
        else { [[y0, 0], [y1, 0], [y0, -1.1], [y1, -1.1]].forEach(function (c) { k.tube([[lo, c[0], c[1]], [hi, c[0], c[1]]], 0.085, 5, 'fdrPole'); }); var n = Math.round((hi - lo) / 1.8), j; for (j = 0; j < n; j++) { var a = lo + (hi - lo) * j / n, b = lo + (hi - lo) * (j + 1) / n, u = j % 2; [0, -1.1].forEach(function (z) { k.tube([[a, u ? y1 : y0, z], [b, u ? y0 : y1, z]], 0.045, 4, 'fdrPole'); }); k.tube([[a, y0, u ? 0 : -1.1], [b, y0, u ? -1.1 : 0]], 0.04, 4, 'fdrPole'); } }
        g[4].forEach(function (b) {
          var o = b[5] || {}, x = b[0], w = b[2]; if (o.back) { k.at(q.x, q.z, q.yaw, q.y); x = -x; } board(k, x, b[1], w, b[3], o.back ? 1.45 : 0.35, b[4], o); if (!one) { k.box(x, o.back ? 1.85 : 0.75, w, 0.55, b[1] - 0.12, b[1] - 0.06, 'fdrPole', { plain: true, under: true }); [-0.3, 0.3].forEach(function (m) { k.box(x + m * w, o.back ? 2 : 0.9, 0.5, 0.2, b[1] - 0.06, b[1] + 0.12, 'fdrPole', PU); }); }   // (the shelf with the lamps below it)
          if (o.back) k.at(q.x, q.z, q.yaw + PI, q.y);
        }); k.at();
      } });
    });
  });
})();
