/*
 * The raised FDR Drive: along South Street from Old Slip to Montgomery Street, the Stuyvesant curve from E 15th to E 25th, Kips Bay from E 27th to E 39th.
 *
 * It is one concrete deck, 23.5 m from parapet to parapet and for the most part 8 to 10 m over the street, with a barrier in the middle, on steel (violet along South Street, pale green at Stuyvesant
 * Town and Kips Bay): a row of
 * columns 6.7 m either side of that barrier, each with a rain pipe as thick as itself that forks under the deck, a girder along each row, floor beams every 6 m whose
 * ends reach out five metres as curved brackets. Lines and heights
 * are the laser scan's (tools/city/fdr.py says how they were read); steel, colours and lamps come from open photographs (credits/city.md).
 *
 * The street network has a roadway for each direction (RP.Roads.decks), so each is built by itself: its road, the parapet on its outer side, its own row of columns;
 * the barrier between two that lie side by side is made by the first of them. Everybody drives on the right, so the outer side is always the right one (off > 0).
 * Where a low end lies on the ground it is asphalt, and as it climbs it stands on walls until there is room for a column. Its ramps and the signs over it: fdrramps.js.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, B = RP.Bridges, G = B.kit;
  var ROW = 0.83, STEP = 24, BEAM = 6, OPEN = 4.4;   // the columns, metres to the right of the roadway's middle; from column to column; from beam to beam; how high the deck is where its walls end and the columns begin

  S('fdrRoad', { kind: 0, tex: 'concrete', wall: '#807870', jw: 12, rough: 0.95, grit: 0.7 }); S('fdrLane', { wall: '#7b746b' }, 'fdrRoad'); S('fdrRust', { wall: '#746859' }, 'fdrRoad'); S('fdrTar', { kind: 0, tex: 'tar', wall: '#535250', rough: 0.9, grit: 0.7 });
  S('fdrWall', { kind: 0, tex: 'concrete', wall: '#968d80', jw: 6, rough: 0.9, grit: 1 }); S('fdrSlab', { kind: 0, tex: 'concrete', wall: '#8b857d', jw: 6, rough: 0.9 });
  S('fdrFoot', { kind: 0, tex: 'concrete', wall: '#b1aca2', jw: 0, rough: 0.85 }); S('fdrSteel', { kind: 0, tex: 'stucco', wall: '#66688a', rough: 0.55, grit: 0.8 }); S('fdrBeam', { wall: '#4c4c60', grit: 1 }, 'fdrSteel'); S('fdrPipe', { wall: '#8386a0', grit: 0.5 }, 'fdrSteel'); S('fdrMint', { wall: '#8aa08f' }, 'fdrSteel'); S('fdrMintB', { wall: '#6c786b', grit: 1 }, 'fdrSteel'); S('fdrMintP', { wall: '#9aab9c', grit: 0.5 }, 'fdrSteel');
  S('fdrGrate', { kind: 0, tex: 'stucco', wall: '#2e2b29', rough: 0.8 }); S('fdrPole', { kind: 0, tex: 'stucco', wall: '#8f9492', rough: 0.5, grit: 0.3 });

  // its lamps where the scan has them, metres along each roadway (by its deck): along South Street single ones on the outer parapet, 12 m high, far apart, opposite the gaps of the other side;
  // at Stuyvesant Town and Kips Bay double ones on the barrier in the middle. [metres along ...], how high, how far the arm reaches
  var LAMPS = {
    4: { out: [106.2, 216.2, 325.4, 436.4, 546, 656.7, 763.2, 871.6, 982.7, 1093.1, 1212.5, 1302.2, 1339.9, 1378.4, 1418.3, 1456.4, 1495.9, 1533.1, 1643.7, 1754.5, 1864.7, 1971.9, 2083, 2192.7, 2300.7, 2411.1, 2521.7], h: 12, arm: 4.7 },
    5: { out: [100, 210.4, 320.9, 431.3, 539.6, 651.8, 758.2, 869, 975.9, 1085, 1199.3, 1305.1, 1417.4, 1530, 1642, 1753, 1864, 1971.8, 2085.3, 2194.3, 2301.3, 2409.9, 2520.2], h: 12, arm: 4.7 },
    7: { mid: [479.2, 516.1, 552.6, 587, 623.4, 656.9, 690.4, 724.5, 757, 792, 826.6, 859.7, 893.9, 928.5, 965.8], h: 9.4, arm: 3 },
    9: { mid: [43.9, 97.6, 151.3, 203.7, 255.7, 307.7, 356.3, 407.9, 460, 511.5, 563.6, 614.5, 669.4, 722.4, 774.4, 825.4], h: 9.3, arm: 3 }
  };

  // the colour of its steel by the number of the deck: columns, beams, pipes
  function steel(i) { return i === 4 || i === 5 ? { s: 'fdrSteel', b: 'fdrBeam', p: 'fdrPipe' } : { s: 'fdrMint', b: 'fdrMintB', p: 'fdrMintP' }; }

  // the stations of a stretch: exactly the street network's own points, so the road is the surface the cars drive on and its paint lies on it. On the ground it is drawn a finger higher
  function run(W, s0, s1) {
    var A = [s0]; for (var i = 0; i < W.e.S.length; i++) if (W.e.S[i] > s0 + 0.4 && W.e.S[i] < s1 - 0.4) A.push(W.e.S[i]); A.push(s1);
    return A.map(function (s) { var q = W.at(s), a = W.at(s - 3), b = W.at(s + 3), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; q.tx = (b.x - a.x) / l; q.tz = (b.z - a.z) / l; q.yaw = Math.atan2(q.tx, q.tz); q.y = Math.max(q.y, 0.03); return q; });
  }
  // the pieces of [0, len] where f(s) says yes, to a metre
  function where(len, f) { var R = [], on = null, s; for (s = 0; s <= len + 0.5; s += 1) { var t = Math.min(s, len); if (f(t)) { if (!on) R.push(on = [t, t]); on[1] = t; } else on = null; } return R.filter(function (r) { return r[1] - r[0] > 2; }); }
  function shut(W, side) { var g = W.d.gap || []; return function (s) { return !g.some(function (q) { return q[0] === side && s >= q[1] && s <= q[2]; }); }; }   // (no gap in the parapet there)
  // the point of a roadway nearest to a place: first a coarse look, then a close one
  function nearest(V, x, z) {
    var P = V.each || (V.each = V.points()), n = P.length, m = 1e9, k = 0, i, d; function look(i) { d = (P[i].x - x) * (P[i].x - x) + (P[i].z - z) * (P[i].z - z); if (d < m) { m = d; k = i; } }
    for (i = 0; i < n; i += 12) look(i); for (i = Math.max(0, k - 12), d = Math.min(n - 1, k + 12), n = d; i <= n; i++) look(i); return P[k];
  }
  function mate(W) { var q = W.at(W.len / 2); return B.list.filter(function (V) { if (V === W || V.d.name !== W.d.name || V.d.ramp) return false; var p = nearest(V, q.x, q.z); return Math.hypot(p.x - q.x, p.z - q.z) < 32; })[0]; }
  // the other roadway beside this one: how far its middle lies to the left, how much higher; by: how far ahead its nearest point lies (more than a step where it has ended or not begun)
  function beside(W, V) { return function (s) { var q = W.at(s), b = nearest(V, q.x, q.z); return { off: (b.x - q.x) * q.tz - (b.z - q.z) * q.tx, up: b.y - q.y, by: Math.abs((b.x - q.x) * q.tx + (b.z - q.z) * q.tz) }; }; }
  // no lane of a street below runs within 1.85 m of this place
  function clear(x, z) { return RP.Roads.near(x, z, 16).every(function (n) { var o = n.side > 0 ? n.d : -n.d; return n.e.deck || n.e.f.concat(n.e.r).every(function (l) { return Math.abs(l - o) > 1.85; }); }); }
  // where its columns stand: a row, every 24 m, moved on where a lane passes below; first those opposite the other roadway's
  function feet(W, across) {
    var ok = function (s) { var q = W.at(s), p = W.p(q, ROW); return s >= 0 && q.y > OPEN + 0.3 && clear(p[0], p[2]); }, own = across.filter(ok), R = own.slice(), last = -1e9, s;
    for (s = 0; s <= W.len; s += 1) { if (own.some(function (o) { return Math.abs(o - s) < STEP * 0.75; })) last = s; else if (s - last >= STEP && ok(s)) { R.push(s); last = s; } }
    return R.sort(function (a, b) { return a - b; });
  }

  // a wall from the deck's edge down into the ground, facing away from the road; off: a number or, with its side g, a function of the metres along; up: how far below the road it ends
  function skirt(k, A, off, s, side, up) {
    var g = side || (off > 0 ? 1 : -1), f = off, b = k.n, i; up = up || 0.6; A.forEach(function (q) { off = f.call ? f(q.s) : f; var x = q.x - q.tz * off, z = q.z + q.tx * off; k.v(x, -0.3, z, -q.tz * g, 0, q.tx * g, q.s, -0.3, s, 1); k.v(x, Math.max(-0.29, q.y - up), z, -q.tz * g, 0, q.tx * g, q.s, q.y - up, s, 1); });
    for (i = 0; i + 1 < A.length; i++) { var t = b + i * 2; if (g > 0) { k.t(t, t + 2, t + 3); k.t(t, t + 3, t + 1); } else { k.t(t, t + 3, t + 2); k.t(t, t + 1, t + 3); } }
  }
  // one floor beam, seen across the road: straight from the barrier to the girder, from there out to the edge a bracket with a curved foot. It stands in the frame of its station (x to the left)
  var CURVE = [[1.9, 0], [1.3, 0.3], [1.0, 0.62], [0.88, 1]];   // depth under the road, how far out
  function floorBeam(k, h, row, out, C) {
    var w = h + row, i, T = 0.14, U = [], D = CURVE.map(function (c) { return [-row - (out - row) * c[1], -c[0]]; }); k.box((h - row) / 2, 0, w, T * 2, -1.35, -0.45, C.b, { plain: true, sides: [0, 2], top: null, under: true });
    for (i = 3; i >= 0; i--) U.push(D[i]); U.push([-row, -0.45], [-out, -0.45]);
    k.poly(U.map(function (p) { return [p[0], p[1], T]; }), C.b, { n: [0, 0, 1] }); k.poly(U.slice().reverse().map(function (p) { return [p[0], p[1], -T]; }), C.b, { n: [0, 0, -1] });
    for (i = 3; i > 0; i--) { var a = D[i], b = D[i - 1]; k.quad([a[0], a[1], T], [a[0], a[1], -T], [b[0], b[1], -T], [b[0], b[1], T], C.b, { plain: true }); }
  }
  // the rain pipe beside a column, down from the gutter at the edge, at every third one from the middle of the road as well
  function pipe(k, row, y, both, C) {
    var x = -row - 0.45; k.tube([[-row - 1.7, -1.5, 0], [x, -2.95, 0], [x, 0.35 - y, 0]], 0.17, 6, C.p); if (both) k.tube([[-row + 1.5, -1.5, 0], [x + 0.06, -3.3, 0]], 0.15, 6, C.p);
    [-3.6, -y / 2 - 1.4].forEach(function (h) { k.box(x + 0.1, 0, 0.62, 0.4, h, h + 0.07, C.s, { plain: true, sides: [0, 2, 3] }); });
  }

  // a lamp: a post at x beside the middle, its arm to the left (m = -1), to the right or (0) on both sides; in the frame of its place on the road (x to the left)
  function lamp(k, x, H, arm, m) {
    k.box(x, 0, 0.3, 0.3, 0.75, 0.95, 'fdrPole', { plain: true }); if (!m) k.tube([[x, 0.9, 0], [x, H - 0.5, 0]], [0.1, 0.065], 5, 'fdrPole');
    (m ? [m] : [-1, 1]).forEach(function (m) { k.tube((m ? [[x, 0.9, 0]] : []).concat([[x, H - 1.6, 0], [x - m * arm * 0.3, H - 0.45, 0], [x - m * arm * 0.85, H - 0.02, 0]]), 0.065, 5, 'fdrPole'); k.box(x - m * arm, 0, 0.85, 0.3, H - 0.14, H, 'fdrPole', { plain: true }); k.box(x - m * arm, 0, 0.6, 0.22, H - 0.18, H - 0.14, 'bulb', { plain: true, under: true }); });
  }
  B.fdr = { run: run, where: where, shut: shut, nearest: nearest, clear: clear, steel: steel, skirt: skirt, pipe: pipe, lamp: lamp, STEP: STEP, BEAM: BEAM, OPEN: OPEN };

  B.make['FDR Drive'] = function (W, i) {
    if (W.d.ramp) return B.fdr.ramp(W, i);
    var h = W.hw, len = W.len, row = ROW, C = steel(W.i), open = shut(W, 1), id = 'viaduct' + i + '_', V = mate(W), at = V && beside(W, V), first = V && W.i < V.i, mid = W.at(len / 2), Y = function (s) { return W.at(s).y; };
    var twin = {}, two = function (s) { if (!V) return null; var c = Math.round(s), t = twin[c]; if (t === undefined) { t = at(c); twin[c] = t = t.by < 2.5 && Math.abs(t.off - 2 * h) < 0.9 && Math.abs(t.up) < 0.7 ? t : null; } return t; };
    var high = where(len, function (s) { return Y(s) > OPEN; }), low = where(len, function (s) { return Y(s) > 0.12 && Y(s) <= OPEN; }), right = where(len, shut(W, 1)), lone = where(len, function (s) { return shut(W, -1)(s) && !two(s); }), mine = first ? where(len, function (s) { return shut(W, -1)(s) && two(s); }) : [];
    W.feet = feet(W, V && V.feet ? V.feet.map(function (f) { var q = V.at(f), b = nearest(W, q.x, q.z); return two(b.s) ? b.s : -1; }) : []);
    // its floor beams, opposite the other roadway's
    W.beams = V && V.beams ? V.beams.map(function (f) { var q = V.at(f), b = nearest(W, q.x, q.z), t = W.at(b.s); return two(b.s) ? b.s + (q.x - t.x) * t.tx + (q.z - t.z) * t.tz : -1; }).filter(function (s) { return s >= 0; }) : []; (function () { var own = W.beams.slice(), s; for (s = BEAM / 2; s < len; s += BEAM) if (!own.some(function (o) { return Math.abs(o - s) < BEAM * 0.8; })) W.beams.push(s); W.beams = W.beams.filter(function (s) { return Y(s) > OPEN; }).sort(function (a, b) { return a - b; }); })();
    // (the City's map has a shed at Old Slip where the road comes down: that is the closed room under the road itself)
    if (W.d.e === 10793) RP.City.cut('fdrRoom', 1292, 6266.7, 2, 1);
    // no tree, shed or fence comes up through its low ends
    where(len, function (s) { return Y(s) < 5; }).forEach(function (r) { G.free(W, r[0], r[1], h - 1.4, 5); });
    W.lamps = []; W.more = []; var P = LAMPS[W.i] || {}; (P.out || []).forEach(function (s) { W.more.push([W.p(W.at(s), h - P.arm), P.h - 0.3, 1, 30, 1.25]); }); (P.mid || []).forEach(function (s) { [0, 2 * P.arm].forEach(function (o) { W.more.push([W.p(W.at(s), P.arm - h - o), P.h - 0.3, 1, 27, 1.1]); }); });

    L.add(id, { x: mid.x, z: mid.z, near: 0, group: 'v' + i, seen: 1300, shell: function (k) {
      where(len, function (s) { return Y(s) > 0.5; }).forEach(function (r) { k.sweep(run(W, r[0], r[1]), [[-h, 0], [h, 0]], 'fdrRoad'); if (r[0] > 0.5) k.sweep(run(W, 0, r[0]), [[-h, 0], [h, 0]], 'fdrTar'); if (r[1] < len - 0.5) k.sweep(run(W, r[1], len), [[-h, 0], [h, 0]], 'fdrTar'); });
      right.forEach(function (r) { k.sweep(run(W, r[0], r[1]), [[h - 0.5, 0], [h - 0.42, 0.75], [h - 0.04, 0.75], [h, -0.24]], 'fdrWall'); });
      lone.forEach(function (r) { k.sweep(run(W, r[0], r[1]), [[-h, -0.24], [0.04 - h, 0.75], [0.42 - h, 0.75], [0.5 - h, 0]], 'fdrWall'); });
      // the barrier in the middle, as high over the higher roadway as over the lower one it is higher
      mine.forEach(function (r) { var A = run(W, r[0], r[1]); A.forEach(function (q) { var t = two(q.s); if (t && t.up > 0) q.y += t.up; }); k.sweep(A, [[-h - 0.3, -0.9], [-h - 0.17, 0.78], [0.17 - h, 0.78], [0.3 - h, -0.9], [-h - 0.3, -0.9]], 'fdrWall'); });
      high.forEach(function (r) {
        var A = run(W, r[0], r[1]); k.sweep(A, [[h, -0.24], [h - 0.03, -1.3], [h - 0.28, -1.3]], C.s); if (!V) k.sweep(A, [[0.28 - h, -1.3], [0.03 - h, -1.3], [-h, -0.24]], C.s); k.sweep(A, [[h - 0.28, -0.5], [-h, -0.5]], 'fdrSlab'); k.sweep(A, [[row + 0.25, -0.5], [row + 0.25, -2], [row - 0.25, -2], [row - 0.25, -0.5]], C.b);
        [[r[0], 0], [r[1], PI]].forEach(function (e) { var q = W.at(e[0]); if (e[0] < 0.5 || e[0] > len - 0.5) return; k.at(q.x, q.z, q.yaw + e[1]); k.quad([-h, -0.3, 0], [h, -0.3, 0], [h, q.y - 0.5, 0], [-h, q.y - 0.5, 0], 'fdrWall', { plain: true }); k.at(); });
      });
      low.forEach(function (r) { var A = run(W, r[0], r[1]); skirt(k, A, h - 0.02, 'fdrWall'); if (!V || !two((r[0] + r[1]) / 2)) skirt(k, A, 0.02 - h, 'fdrWall'); });
      W.feet.forEach(function (s) { var q = W.at(s), p = W.p(q, row); k.at(p[0], p[2], q.yaw); k.box(0, 0, 0.5, 0.56, -0.2, q.y - 1.9, C.s, { plain: true, top: null }); k.at(); k.solids.push({ x: p[0], z: p[2], hx: 0.55, hz: 0.55, y0: -0.2, y1: 0.95, yaw: q.yaw, mat: 'stone' }, { x: p[0], z: p[2], hx: 0.27, hz: 0.3, y0: 0.9, y1: q.y - 1.9, yaw: q.yaw, mat: 'metal' }); });
    } });

    G.pieces(id, W, 0, len, function (k, a, b) {
      var E = W.e.f, A = run(W, a, b), s, q; function line(o, c) { k.sweep(A, [[o - 0.07, 0.035], [o + 0.07, 0.035]], c); } function solid(o, u, v) { u = Math.max(u, a); v = Math.min(v, b); if (v - u > 0.5) k.sweep(run(W, u, v), [[o - 0.07, 0.035], [o + 0.07, 0.035]], 'paint'); }
      function strip(o, w, y, c, u, v) { k.sweep(run(W, u, v), [[o - w, y], [o + w, y]], c); }
      high.forEach(function (r) { var u = Math.max(r[0], a), v = Math.min(r[1], b); if (v - u < 1) return; E.forEach(function (l) { strip(l, 0.95, 0.011, 'fdrLane', u, v); }); right.forEach(function (g) { var a = Math.max(u, g[0]), b = Math.min(v, g[1]); if (b - a > 1) strip(h - 0.66, 0.17, 0.014, 'fdrRust', a, b); }); strip(-h + (V ? 0.42 : 0.66), 0.13, 0.014, 'fdrRust', u, v); });
      line(E[0] - 1.67, 'paintY'); var edge = E[E.length - 1] + 1.67, from = 0; B.fdr.tapers(W).concat([[len, len]]).forEach(function (t) { solid(edge, from, t[0]); for (var s = t[0]; s < t[1] - 1; s += 3.6) if (s >= a && s < b) k.sweep(run(W, s, s + 0.9), [[edge - 0.1, 0.035], [edge + 0.1, 0.035]], 'paint'); from = t[1]; });   // yellow beside the barrier, white at the edge, dotted where a ramp's lane begins or ends
      for (s = Math.ceil(a / 12) * 12; s < b; s += 12) E.slice(1).forEach(function (l, j) { k.sweep(run(W, s, Math.min(s + 3, len)), [[(l + E[j]) / 2 - 0.07, 0.035], [(l + E[j]) / 2 + 0.07, 0.035]], 'paint'); });
      for (s = Math.ceil(a / STEP) * STEP; s < b; s += STEP) if (Y(s) > OPEN) { q = W.at(s); k.at(q.x, q.z, q.yaw, q.y); k.quad([-h + 0.5, 0.012, 0.05], [h - 0.3, 0.012, 0.05], [h - 0.3, 0.012, -0.05], [-h + 0.5, 0.012, -0.05], 'road', { plain: true }); }   // where one length of the deck ends and the next begins
      W.beams.forEach(function (s) { if (s < a || s >= b) return; q = W.at(s); k.at(q.x, q.z, q.yaw, q.y); floorBeam(k, h, row, h - 0.25, C); if (Math.round(s / BEAM) % 2) k.box(0.02 - h, 0, 0.05, 0.06, -1.3, -0.24, C.b, { plain: true, sides: [0, 2, 3], top: null }); });
      for (s = Math.ceil(a / 9) * 9; s < b; s += 9) if (Y(s) > 1 && open(s)) { q = W.at(s); k.at(q.x, q.z, q.yaw, q.y); k.quad([0.53 - h, 0.02, -0.42], [0.53 - h, 0.02, 0.42], [0.86 - h, 0.02, 0.42], [0.86 - h, 0.02, -0.42], 'fdrGrate', { plain: true }); }   // drains along the curb
      k.at(); high.forEach(function (r) { var u = Math.max(r[0], a), v = Math.min(r[1], b); if (v - u < 1) return; var R = run(W, u, v); [-3.9, -1.6, 3.4].forEach(function (o) { k.sweep(R, [[o + 0.12, -0.55], [o + 0.12, -0.95], [o - 0.12, -0.95], [o - 0.12, -0.55]], C.b); }); k.sweep(R, [[h - 0.28, -1.3], [h - 0.28, -0.5]], C.b); });
      W.feet.forEach(function (f, j) {
        if (f < a || f >= b) return; q = W.at(f); k.at(q.x, q.z, q.yaw, q.y); k.box(-row, 0, 1.1, 1.1, -q.y - 0.2, -q.y + 0.9, 'fdrFoot', { plain: true }); k.box(-row, 0, 0.7, 0.76, -q.y + 0.9, -q.y + 0.98, C.s, { plain: true });
        k.box(-row, 0, 0.74, 0.9, -2.12, -1.98, C.s, { plain: true, under: true }); pipe(k, row, q.y, j % 3 === 0, C);
      });
      function mast(l, x, m) { (l || []).forEach(function (f) { if (f < a || f >= b) return; q = W.at(f); k.at(q.x, q.z, q.yaw, q.y); lamp(k, x, P.h, P.arm, m); }); } mast(P.out, 0.22 - h, -1); mast(P.mid, h, 0);
      k.at();
    }, null);
  };
})();
