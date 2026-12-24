/*
 * What stands along the FDR Drive where it runs on the ground: the barrier between its two roadways with the lamps on it, the walls at its sides, the iron fence toward the park.
 *
 * Where: RP.Drive.walls and .lamps (js/city/drivedata.js, from the laser scan by way of tools/city/drive.py). What they look like: photographs of 2024 from its footbridges (credits/city.md).
 *   rail   the old median: a curb of brownish concrete, on it a steel guard rail on either side of a row of timber posts and blocks      con    the newer one, a concrete barrier
 *   jer    a concrete barrier at the side; over 1.5 m a retaining wall with a coping      wall   the same      fen    a barrier with an iron fence on it      quay   the wall at the river
 * All that lies in one square of the city is one local landmark (landmarks.js); the fence is one see-through strip (lace.js), the lamps are models among the street's other ones (props.js).
 */
(function () {
  'use strict';
  var D = RP.Drive, L = RP.Landmarks, S = L.style, T = 256, STEP = 1.905, FOOT = 0.82, squares = {}, runs = [];   // (from timber block to timber block; where the iron fence begins)
  S('drvWall', { kind: 0, tex: 'concrete', wall: '#86796a', jw: 6.1, rough: 0.92, grit: 1 }); S('drvTall', { kind: 0, tex: 'concrete', wall: '#81755f', jw: 9.1, rough: 0.92, grit: 1 }); S('drvCurb', { kind: 0, tex: 'concrete', wall: '#877a63', jw: 2.4, rough: 0.95, grit: 1 });
  S('drvDirt', { kind: 0, tex: 'concrete', wall: '#6f6552', jw: 0, rough: 1, grit: 1 }); S('drvRail', { kind: 0, tex: 'stucco', wall: '#8d887c', rough: 0.55, grit: 0.7 }); S('drvWood', { kind: 0, tex: 'planks', wall: '#544b3f', rough: 0.95, grit: 0.8 });

  // ------------------------------------------------------------------ the lines, cut at the borders of the city's squares
  function points(w) {
    var x = w[3] / 100, z = w[4] / 100, A = [{ x: x, y: 0, z: z, s: 0 }], i; for (i = 5; i < w.length; i += 2) { var dx = w[i] / 100, dz = w[i + 1] / 100, l = Math.hypot(dx, dz); x += dx; z += dz; A.push({ x: x, y: 0, z: z, s: A[A.length - 1].s + l, dx: dx / l, dz: dz / l }); }
    A.forEach(function (q, i) { var a = i ? q : A[1], b = A[i + 1] || q, l = Math.hypot(a.dx + b.dx, a.dz + b.dz); q.tx = (a.dx + b.dx) / l; q.tz = (a.dz + b.dz) / l; q.yaw = Math.atan2(q.tx, q.tz); }); return A;
  }
  function square(x, z) { var i = Math.floor(x / T), j = Math.floor(z / T), k = i + '_' + j; return squares[k] || (squares[k] = { i: i, j: j, runs: [], lamps: [] }); }
  D.walls.forEach(function (w) {
    var A = points(w), run = null, last = null; runs.push({ kind: w[0], h: w[1] / 100, side: w[2], A: A });
    for (var i = 1; i < A.length; i++) { var q = square((A[i - 1].x + A[i].x) / 2, (A[i - 1].z + A[i].z) / 2); if (q !== last) { q.runs.push(run = { kind: w[0], h: w[1] / 100, side: w[2], A: [A[i - 1]], first: i === 1 }); last = q; } run.A.push(A[i]); run.last = i === A.length - 1; }
  });
  D.lamps.forEach(function (l) { square(l[0], l[1]).lamps.push(l); });

  // ------------------------------------------------------------------ what they look like across: [metres to the right, height], from the left foot over the top to the right one
  var CURB = [[-0.63, 0], [-0.6, 0.17], [-0.56, 0.2], [0.56, 0.2], [0.6, 0.17], [0.63, 0]], BEAM = [[0.3, 0.46], [0.38, 0.49], [0.38, 0.555], [0.315, 0.605], [0.315, 0.645], [0.38, 0.695], [0.38, 0.76], [0.3, 0.79], [0.29, 0.79], [0.29, 0.46]];
  function flip(P) { return P.map(function (p) { return [-p[0], p[1]]; }).reverse(); }
  function side(h) {   // one whose road lies to the right
    return h > 1.5 ? [[-0.24, 0], [-0.24, h], [0.12, h], [0.12, h - 0.22], [0.06, h - 0.26], [0.06, 0.2], [0.34, 0.15], [0.35, 0]] : [[-0.14, 0], [-0.14, h], [0.05, h], [0.12, 0.33], [0.27, 0.08], [0.27, 0]];
  }
  function shape(r) {
    var h = r.kind === 'fen' ? FOOT : r.h, P = r.kind === 'con' ? [[-0.3, 0], [-0.3, 0.08], [-0.16, 0.33], [-0.09, h], [0.09, h], [0.16, 0.33], [0.3, 0.08], [0.3, 0]] : r.side ? side(h) : [[-0.27, 0], [-0.27, 0.08], [-0.14, 0.33], [-0.08, h], [0.08, h], [0.14, 0.33], [0.27, 0.08], [0.27, 0]];
    return r.side < 0 ? flip(P) : P;
  }
  function along(A, step, f) { for (var i = 1, s = Math.ceil(A[0].s / step) * step; i < A.length; i++) for (; s < A[i].s; s += step) { var a = A[i - 1], b = A[i], t = (s - a.s) / (b.s - a.s); f(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, Math.atan2(b.x - a.x, b.z - a.z), s); } }
  function end(k, q, P, s, way) {   // the end of a barrier, closed; way: 1 at its beginning, -1 at its end
    var R = P.map(function (p) { return [q.x - q.tz * p[0], p[1], q.z + q.tx * p[0]]; }); k.poly(way > 0 ? R : R.reverse(), s, { n: [-q.tx * way, 0, -q.tz * way] });
  }
  function draw(k, r) {
    var A = r.A, h = r.h, i;
    if (r.kind === 'rail') {
      k.sweep(A, CURB, 'drvCurb'); k.sweep(A, [[-0.27, 0.206], [0.27, 0.206]], 'drvDirt'); k.sweep(A, BEAM.slice().reverse(), 'drvRail'); k.sweep(A, flip(BEAM).reverse(), 'drvRail');
      along(A, STEP, function (x, z, yaw) { k.at(x, z, yaw); k.box(0, 0, 0.16, 0.2, 0.2, 0.8, 'drvWood', { plain: true }); [-1, 1].forEach(function (m) { k.box(m * 0.185, 0.03, 0.21, 0.15, 0.45, 0.8, 'drvWood', { plain: true, sides: [0, 2] }); }); }); k.at();
    } else { var P = shape(r), s = h > 1.5 && r.kind !== 'fen' ? 'drvTall' : 'drvWall'; k.sweep(A, P, s); if (r.first) end(k, A[0], P, s, 1); if (r.last) end(k, A[A.length - 1], P, s, -1); }
    // something to run into
    for (i = 1; i < A.length; i++) {
      var a = A[i - 1], b = A[i], l = b.s - a.s, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, yaw = Math.atan2(b.x - a.x, b.z - a.z), off = r.side * 0.03, w = r.kind === 'rail' ? 0.6 : r.kind === 'con' || !r.side ? 0.24 : 0.2; x -= Math.cos(yaw) * off; z += Math.sin(yaw) * off;
      k.solids.push({ x: x, z: z, hx: w, hz: l / 2 + 0.05, y0: -0.2, y1: r.kind === 'rail' ? 0.78 : r.kind === 'fen' ? FOOT : h, yaw: yaw, mat: r.kind === 'rail' ? 'metal' : 'stone' }); if (r.kind === 'fen') k.solids.push({ x: x, z: z, hx: 0.05, hz: l / 2, y0: FOOT, y1: h, yaw: yaw, mat: 'metal', see: true, thru: true });
    }
  }
  Object.keys(squares).forEach(function (n) {
    var q = squares[n]; L.add('drive_' + n, { x: (q.i + 0.5) * T, z: (q.j + 0.5) * T, near: 200, local: true, shell: function (k) { q.runs.forEach(function (r) { draw(k, r); }); q.lamps.forEach(function (l) { k.solid(l[0], l[1], 0.13, 0.13, 0, 8.4, l[2]); }); } });
  });

  // ------------------------------------------------------------------ the fence, and what the City's lists have where these walls stand
  L.before.push(function () {
    var Z = RP.Lace, bars = Z.pat({ c: '#232322', post: [0.135, 0.02], bar: [1.02, 0.04, 0.9], dep: 0.02 }), posts = Z.pat({ c: '#1d1d1c', post: [2.44, 0.06], dep: 0.06 }), B = [{ pat: bars, P: [] }, { pat: posts, P: [] }];
    runs.forEach(function (r) { if (r.kind === 'fen') r.A.forEach(function (q, i) { var o = 0.05 * r.side, x = q.x + q.tz * o, z = q.z - q.tx * o; B.forEach(function (b) { b.P.push([[x, FOOT, z], [x, r.h, z], q.s, FOOT, r.h, i === 0]); }); }); }); Z.add('drive', B);
    if (RP.Flora && RP.Flora.NOT) D.bare.forEach(function (k) { RP.Flora.NOT[k] = 1; });
    if (RP.Props) {
      runs.forEach(function (r) { along(r.A, 4, function (x, z) { RP.Props.clear.push([x, z, 2.4]); }); }); RP.Props.clear.push([1824, 198, 8], [1824, 214, 8]);   // (and none of the City's lamps in the passage under the annex of the United Nations)
      RP.Props.more.push(function (t, S) { var q = squares[t.tx + '_' + t.tz]; if (q) q.lamps.forEach(function (l) { S.add('vlamp', l[0], 0, l[1], l[2], 1, 1); [-1, 1].forEach(function (m) { t.stLamps.push(l[0] + Math.cos(l[2]) * 2.85 * m, 8.75, l[1] - Math.sin(l[2]) * 2.85 * m, 3); }); }); });
    }
  });

  // ------------------------------------------------------------------ a lamp of the middle: a post that stands between the rails, two straight arms rising from its top, a flat lamp at the end of each
  if (RP.Furniture) {
    var F = RP.Furniture.geo, M = RP.Shape, P = RP.Pool, GAL = [0.42, 0.43, 0.43];
    RP.Furniture.make.vlamp = function () { return F.lv(3, function (g, l) {
      F.box(g, 0, 0.3, 0, 0.34, 0.62, 0.3, GAL, 'galv', { skip: 'b' }); M.lathe(g, 0, 0, l ? [[0.105, 0.9], [0.065, 7.9]] : [[0.11, 0.9], [0.066, 7.9], [0.001, 7.95]], l > 1 ? 4 : 8, GAL, 'galv', null, 1, { flat: true, turn: Math.PI / 8 });
      [-1, 1].forEach(function (m) {
        M.tube(g, l ? [[0, 7.55, 0], [m * 0.3, 8.0, 0], [m * 2.55, 8.76, 0]] : [[0, 7.3, 0], [m * 0.08, 7.72, 0], [m * 0.3, 8.02, 0], [m * 1.4, 8.42, 0], [m * 2.4, 8.76, 0], [m * 2.62, 8.8, 0]], l > 1 ? 0.045 : 0.04, l ? 4 : 6, GAL, 'galv'); if (!l) M.tube(g, [[0, 7.85, 0], [m * 0.6, 8.13, 0]], 0.018, 4, GAL, 'galv');
        F.box(g, m * 2.86, 8.74, 0, 0.72, 0.1, 0.3, GAL, 'galv'); M.panel(g, [m * 2.86 - 0.28, 8.735, 0.12], [m * 2.86 - 0.28, 8.735, -0.12], [m * 2.86 + 0.28, 8.735, -0.12], [m * 2.86 + 0.28, 8.735, 0.12], [1, 0.8, 0.55], 'lamp', P.LAYER.paint);
      });
    }); };
    D.models = [['vlamp', 'vlamp', 0, [26, 90, 460], 5.4, 4.6, 1]];
  }
})();
