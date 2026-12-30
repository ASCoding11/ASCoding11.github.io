/*
 * The court behind the cathedral of Amalfi (part of RP.Kit), where the fourth mission comes to its end.
 *
 * Its floor is the terrace the church stands on (maps/amalfi.js); this file builds what stands round it, on ground that
 * the map shaped for it alone (the pads marked `anew`):
 *   the walk     along its north side a stone bench under an arcade: slim shafts, pointed arches that cross
 *   the corner   before the walk's west end, where the lane comes in: the side door of the house there, a bench, pots
 *   the garden   two beds with a palm each against the church's flank, a low basin between them
 *   the fountain at the end of the walk, in the wall that holds back the cliff to the east
 *   the alley    between that wall and the church's east end, two arches bracing it, and the sailors' shrine at which the
 *                courier stops
 *   its far end  the garden wall of the house south of it, and the head of the stepped lane
 * Nothing here is tall enough to duck behind: the last beat of the mission needs the open ground.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, B = RP.B, K = RP.Kit, O = RP.Open, FL = RP.Flora, Q = K.mason, C = K.C, PI = Math.PI;
  var frame = Q.frame, arc = Q.arc, lathe = Q.lathe, fit = Q.fit, tone = Q.tone, rect = Q.rect, fp = K.fp, fbox = K.fbox;
  var WHITE = C('#ffffff'), TRIM = C('#e6dfd1'), PALE = C('#f1eadc'), DARK = C('#857b70'), WALL = '#e6dccb', LIME = '#efe2c8', BRONZE = C('#6d5a3a'), JET = C('#dfe9ec'), POOL = C('#93a79c');
  var TOP = 5.6, STEP = B.lite ? 8 : 12;   // how high the walls under the cliffs stand; how many pieces an arch is made of
  function V3(x, y, z) { return new T.Vector3(x, y, z); }

  // ------------------------------------------------------------------ pieces
  // a wall face, darker towards its foot: c0 at the bottom, c1 at the top
  function shaded(mat, F, u0, u1, y0, y1, out, us, c0, c1, cls) {
    B.quad(B.bucket(mat, fp(F, (u0 + u1) / 2, 0, 0).x, fp(F, (u0 + u1) / 2, 0, 0).z, cls || 'shell'), fp(F, u0, y0, out), fp(F, u1, y0, out), fp(F, u1, y1, out), fp(F, u0, y1, out), [u0 / us, y0 / us, u1 / us, y0 / us, u1 / us, y1 / us, u0 / us, y1 / us], c0, c0, c1, c1);
  }
  function face(mat, F, u0, u1, y0, y1, out, us, hex, k) { k = k || 1; shaded(mat, F, u0, u1, y0 - 0.4, y0 + 1.3, out, us, tone(hex, 0.64 * k), tone(hex, k)); shaded(mat, F, u0, u1, y0 + 1.3, y1, out, us, tone(hex, k), tone(hex, k)); }
  // glazed tiles, two rows to `h`
  function glazed(F, u0, u1, y, h, out) { var us = h * 2; B.quad(B.bucket('tiles', fp(F, (u0 + u1) / 2, 0, 0).x, fp(F, (u0 + u1) / 2, 0, 0).z, 'detail'), fp(F, u0, y, out), fp(F, u1, y, out), fp(F, u1, y + h, out), fp(F, u0, y + h, out), [0, 0, (u1 - u0) / us, 0, (u1 - u0) / us, 0.5, 0, 0.5], WHITE); }
  // the face of a wall over an arch that springs at y: from its curve up to y1, and beside it out to u0 and u1
  function over(mat, F, u0, u1, u, y, w, rise, y1, out, us, col) {
    var m = fp(F, u, 0, 0), bk = B.bucket(mat, m.x, m.z, 'shell'), P = arc(w, rise, STEP), i;
    function q(ua, ya, ub, yb) { if (ub - ua > 1e-3) B.quad(bk, fp(F, ua, ya, out), fp(F, ub, yb, out), fp(F, ub, y1, out), fp(F, ua, y1, out), [ua / us, ya / us, ub / us, yb / us, ub / us, y1 / us, ua / us, y1 / us], col); }
    q(u0, y, u - w / 2, y); q(u + w / 2, y, u1, y);
    for (i = 0; i < P.length - 1; i++) q(u + P[i][0], y + P[i][1], u + P[i + 1][0], y + P[i + 1][1]);
  }
  // a band of stone round an arch, like K.rib, or only its left (-1) or right (1) half
  function hoop(F, u, y, w, rise, t, out, dep, col, half, n) {
    var a = arc(w, rise, n), b = arc(w, rise, n, t), m = fp(F, u, 0, 0), bk = B.bucket('dressed', m.x, m.z, 'detail'), k = a.length - 1, i, f = out + dep, s = 0, l, q, lo = col.clone().multiplyScalar(0.7);
    function P(p, z) { return fp(F, u + p[0], y + p[1], z); }
    for (i = half === 1 ? k / 2 : 0; i < (half === -1 ? k / 2 : k); i++) {
      l = Math.hypot(b[i + 1][0] - b[i][0], b[i + 1][1] - b[i][1]); q = [s / 1.5, 0, (s + l) / 1.5, 0, (s + l) / 1.5, t / 1.5, s / 1.5, t / 1.5]; s += l;
      B.quad(bk, P(a[i], f), P(a[i + 1], f), P(b[i + 1], f), P(b[i], f), q, col); B.quad(bk, P(a[i], out), P(a[i + 1], out), P(a[i + 1], f), P(a[i], f), q, lo); B.quad(bk, P(b[i], f), P(b[i + 1], f), P(b[i + 1], out), P(b[i], out), q, col);
    }
  }
  // flat coloured shapes for a painted picture: pts [[u, y], ...] going round to the left
  function shape(F, u, y, out, pts, hex) { var m = fp(F, u, 0, 0), bk = B.bucket('paint', m.x, m.z, 'detail'), c = C(hex); for (var i = 1; i < pts.length - 1; i++) B.tri(bk, fp(F, u + pts[0][0], y + pts[0][1], out), fp(F, u + pts[i][0], y + pts[i][1], out), fp(F, u + pts[i + 1][0], y + pts[i + 1][1], out), [0, 0, 0.01, 0, 0, 0.01], c); }
  function strip(F, u, y, out, lo, hi, hex) { var m = fp(F, u, 0, 0), bk = B.bucket('paint', m.x, m.z, 'detail'), c = C(hex); function p(q) { return fp(F, u + q[0], y + q[1], out); } for (var i = 0; i < lo.length - 1; i++) B.quad(bk, p(lo[i]), p(lo[i + 1]), p(hi[i + 1]), p(hi[i]), [0, 0, 0.01, 0, 0.01, 0.01, 0, 0.01], c); }   // (between two lines that run to the right)
  function solid(F, u, y0, y1, w, d, o) { var p = fp(F, u, 0, (o.out || 0) + d / 2), b = { x: p.x, z: p.z, y0: y0, y1: y1, hx: w / 2, hz: d / 2, yaw: F.fyaw, mat: o.mat || 'stone', kind: o.kind || 'wall' }; if (o.see) b.see = true; return W.addBox(b); }
  function pond() { return K.quiet(function () { return new T.CylinderGeometry(1, 1, 0.02, B.lite ? 16 : 32); }); }
  var POND = null;
  // threads of water: from (r0, y0) out to r1 and down to y1, n of them spread over the angle `fan`
  function jets(x, y, z, yaw, n, fan, r0, y0, r1, y1, col) {
    var g = K.quiet(function () { var G = []; for (var k = 0; k < n; k++) { var a = n > 1 ? (k / (fan > 6 ? n : n - 1) - (fan > 6 ? 0 : 0.5)) * fan : 0, P = []; for (var j = 0; j <= 6; j++) { var t = j / 6, r = r0 + (r1 - r0) * t; P.push(V3(Math.sin(a) * r, y0 - (y0 - y1) * t * t, Math.cos(a) * r)); } G.push(new T.TubeGeometry(new T.CatmullRomCurve3(P), B.lite ? 4 : 7, 0.013, 4)); } return B.mergeGeos(G); });
    B.geo('paint', g, x, y, z, yaw, 1, 1, 1, col || JET, { cls: 'detail' });
  }

  // ------------------------------------------------------------------ the walk
  // Along x from x0 to x1, the wall's face at z. The shafts stand on the seat; each arch reaches over two of the spaces
  // between them, so every space ends in a point where two arches cross.
  // Its west end stands well back from the lane (x0): who comes up behind the courier sees him all along it from the
  // lane's top. There the wall turns the corner, back to the house behind (zb).
  function arcade(x0, x1, z, y, zb) {
    var F = frame((x0 + x1) / 2, z, 0, 0, 0, 1), hl = (x1 - x0) / 2, D = 0.5, n = 12, end = 0.7, bay = (2 * hl - 2 * end) / n, gap = 0.22, R = 1.9, w = bay - gap, bw = 2 * bay - gap, rise = Math.sqrt(R * w - w * w / 4), rb = Math.sqrt(R * bw - bw * bw / 4);
    var seat = y + 0.5, sp = y + 2.4, up = y + 4.5, top = y + TOP, hue = '#e0ae82', lime = C('#f3ede1'), dim = tone('#f3ede1', 0.6), i, u, k;
    // the painted plaster behind, in the shade of the arches
    [[y + 0.3, y + 1.2, 0.7, 0.96], [y + 1.2, sp, 0.96, 0.88], [sp, up - 0.4, 0.88, 0.56]].forEach(function (q) { for (k = 0; k < 2; k++) shaded('aged', F, k ? 0 : -hl, k ? hl : 0, q[0], q[1], 0, 3, tone(hue, q[2]), tone(hue, q[3])); });
    for (i = 0; i <= n; i++) {
      u = -hl + end + bay * i; var c = fp(F, u, 0, 0), bk = B.bucket('aged', c.x, c.z, 'shell');
      K.post(F, u, seat, sp - seat, 0.085, D - 0.17, TRIM);
      B.quad(bk, fp(F, u - gap / 2, sp, 0), fp(F, u + gap / 2, sp, 0), fp(F, u + gap / 2, sp, D), fp(F, u - gap / 2, sp, D), [0, 0, 0.1, 0, 0.1, 0.2, 0, 0.2], dim);
      if (i < n) { over('aged', F, u, u + bay, u + bay / 2, sp, w, rise, up, D, 3, lime); Q.soffit('aged', F, u + bay / 2, sp, arc(w, rise, STEP), 0, D, dim, 'shell', 3); }
      hoop(F, u, sp, bw, rb, 0.13, D, i % 2 ? 0.05 : 0.095, i % 2 ? TRIM : C('#d8cdb8'), i ? i === n ? -1 : 0 : 1, B.lite ? 10 : 16);
    }
    [-1, 1].forEach(function (e) { Q.pilaster('stone', F, e * (hl - end / 2), y, up - y, end - 0.02, D + 0.1, lime, { s: 0.85, cls: 'shell' }); solid(F, e * (hl - end / 2), y, up, end, D + 0.1, { kind: 'pillar' }); });
    // over the arches: a string course, a row of painted tiles, a cornice
    B.box('aged', F.x, up, z + D / 2 - 0.25, 2 * hl, top - up - 0.05, D + 0.5, 0, { col: lime, uvs: 3, ao: 0, cls: 'shell', noTop: true });
    K.run('dressed', [[x0, zb], [x0, z + D], [x1, z + D]], up, Q.STRING, TRIM, { open: true, cls: 'shell' }); glazed(F, -hl, 0, up + 0.3, 0.38, D + 0.012); glazed(F, 0, hl, up + 0.3, 0.38, D + 0.012);
    K.run('dressed', [[x0, zb], [x0, z + D], [x1, z + D]], top - 0.43, fit(Q.CORNICE, 0.6), TRIM, { open: true, cls: 'shell' }); B.box('dressed', F.x, top - 0.06, z + 0.05, 2 * hl, 0.06, D + 0.6, 0, { col: TRIM, uvs: 2, ao: 0, cls: 'shell' });
    // the seat, its front laid with tiles
    B.box('stone', F.x, y - 0.05, z + 0.27, 2 * (hl - end), 0.48, 0.54, 0, { col: tone(WALL, 1), uvs: 1.5, cls: 'shell', noTop: true, noEnds: true }); B.box('dressed', F.x, y + 0.42, z + 0.3, 2 * (hl - end), 0.08, 0.62, 0, { col: TRIM, uvs: 2, ao: 0, cls: 'shell', bottom: true, noEnds: true });
    glazed(F, end - hl, 0, y + 0.05, 0.36, 0.546); glazed(F, 0, hl - end, y + 0.05, 0.36, 0.546);
    // old carved pieces let into the plaster, pots on the seat
    [[1.5, 0.62, 0.86, 0], [5.5, 0.8, 0.8, 1], [9.5, 0.52, 1.0, 0]].forEach(function (q) {
      u = -hl + end + bay * q[0]; fbox('marble', F, u, seat + 0.42, q[1], q[2], 0.06, C('#e9e2d4'), 'detail', 0, { uvs: 1.5, bottom: true }); fbox('dressed', F, u, seat + 0.34, q[1] + 0.12, 0.08, 0.14, TRIM, 'detail', 0, { uvs: 2, bottom: true });
      if (q[3]) { Q.ring('dressed', fronted(F, 0.06), u, seat + 0.42 + q[2] / 2, 0.2, 0.1, 0.05, C('#cfc6b4')); Q.ring('dressed', fronted(F, 0.06), u, seat + 0.42 + q[2] / 2, 0.05, 0.07, 0.05, C('#cfc6b4')); }
      else { hoop(fronted(F, 0.06), u, seat + 0.42 + q[2] * 0.56, q[1] * 0.56, q[1] * 0.28, 0.05, 0, 0.03, C('#cfc6b4'), 0, 8); [-1, 1].forEach(function (e) { fbox('dressed', F, u + e * (q[1] * 0.28 + 0.025), seat + 0.52, 0.05, q[2] * 0.56 - 0.1, 0.03, C('#cfc6b4'), 'detail', 0.06, { uvs: 1 }); }); }
    });
    [0.5, 3.5, 7.5, 11.5].forEach(function (q, k) { var p = fp(F, -hl + end + bay * q, seat, 0.3); K.planter(p.x, seat, p.z, 0, { pot: true, far: true, green: k === 2 }); });
    solid(F, 0, y - 1, top, 2 * hl, 0.7, { out: -0.7 }); solid(F, 0, sp + rise, top, 2 * hl, D, {}); solid(F, 0, y, seat, 2 * (hl - end), 0.6, { kind: 'bench' });
    // round the corner the same arches go on as a pattern on the wall, over the end of the seat
    var G = frame(x0, (z + zb) / 2, 0, 0, -1, 0), L = z - zb, nb = 3, b = (L - 0.42) / nb, rg; bw = 2 * b - gap; rg = Math.sqrt(R * bw - bw * bw / 4);
    face('aged', G, -L / 2, L / 2, y, top, 0, 3, hue); B.box('dressed', x0 + 0.24, top - 0.06, (z + zb) / 2 - 0.1, 0.6, 0.06, L, 0, { col: TRIM, uvs: 2, ao: 0, cls: 'shell' });
    for (i = 0; i <= nb; i++) { u = b * i - L / 2 + 0.21; K.post(G, u, seat, sp - seat, 0.075, 0.09, TRIM); hoop(G, u, sp, bw, rg, 0.13, 0, i % 2 ? 0.06 : 0.1, i % 2 ? TRIM : C('#d8cdb8'), i ? i === nb ? -1 : 0 : 1, B.lite ? 10 : 16); }
    fbox('stone', G, 0, y - 0.15, L, 0.58, 0.46, tone(WALL, 1), 'shell', 0, { uvs: 1.5 }); fbox('dressed', G, 0, y + 0.42, L, 0.08, 0.52, TRIM, 'shell', 0, { uvs: 2, ao: 0, bottom: true });
    solid(G, 0, y - 1, top, L, 0.5, { out: -0.5 }); solid(G, 0, y - 0.2, seat, L, 0.5, { kind: 'bench' });
  }
  // The corner that leaves, between the walk's end and the house that stands askew to it: the house's side door, a bench
  // in the sun, what grows there. Nothing in it stands higher than the eye, or it hides the way behind the cathedral
  function corner(y) {
    var F = frame(42.84, -49.565, 0, 0, 0.3826, 0.9239), r = M.rng(97), a = Math.atan2(F.nx, F.nz), p; y -= 0.1;
    K.stoneArch(F, -1.85, y, 1.15, 2.45, 'gate', { col: C('#3f5f52') }); K.wallLamp(F, -0.75, y + 2.35); p = fp(F, -1.85, 0, 0.2); B.box('dressed', p.x, y - 0.05, p.z, 1.6, 0.13, 0.46, a, { col: TRIM, uvs: 2, ao: 0.1, cls: 'detail' });
    p = fp(F, 1.15, 0, 0.46); K.bench(p.x, p.z, y, a);
    [[-3.0, 0.42, 'oleander'], [-0.55, 0.4, 'agave'], [2.55, 0.5, 'lemon']].forEach(function (q) { p = fp(F, q[0], 0, q[1]); K.pot(p.x, y, p.z, r, q[2]); });
    K.climbers(frame(46, -49.5, 0, 0, -1, 0), 2.6, y, y + TOP - 0.5, 'boug');
  }
  function fronted(F, o) { return Object.assign({}, F, { lx: F.lx + F.nx * o, lz: F.lz + F.nz * o }); }   // the same face, o further out

  // ------------------------------------------------------------------ the wall under the eastern cliff
  // At x, from z0 to z1. BAYS: what stands in each stretch between two pilasters
  var BAYS = [[-46, -39.2, 'fount'], [-39.2, -35.1, 'tomb'], [-35.1, -31, 'jars'], [-31, -25.5, 'gate'], [-25.5, -24.3, ''], [-24.3, -18.9, 'shrine'], [-18.9, -14.5, 'ivy'], [-14.5, -9, 'column'], [-9, -6, '']];
  // a niche in the stretch u0..u1 of a wall face, its back plastered; what stands in it is older than the church
  var ND = 0.55, KEPT = {
    tomb: function (F, u, y) {   // a marble coffin, fluted, a wreath in the middle
      var m = C('#ece5d8'), i, G = fronted(F, 0.22);
      [-0.72, 0.72].forEach(function (e) { fbox('dressed', F, u + e, y, 0.2, 0.2, 0.62, C('#d8d0c1'), 'detail', -0.42, { uvs: 2 }); });
      fbox('marble', F, u, y + 0.2, 1.96, 0.6, 0.66, m, 'detail', -0.44, { uvs: 1.5, bottom: true }); fbox('dressed', F, u, y + 0.2, 2.02, 0.07, 0.72, m, 'detail', -0.46, { uvs: 2, bottom: true }); fbox('dressed', F, u, y + 0.75, 2.04, 0.09, 0.74, m, 'detail', -0.46, { uvs: 2, ao: 0, bottom: true });
      Q.ring('dressed', G, u, y + 0.51, 0.13, 0.09, 0.05, m); [-1, 1].forEach(function (e) { for (i = 0; i < 9; i++) fbox('dressed', G, u + e * (0.31 + i * 0.068), y + 0.29, 0.034, 0.44, 0.022, m, 'detail', 0, { uvs: 1, ao: 0 }); });
      solid(F, u, y, y + 0.84, 2.0, 0.28, { kind: 'ledge', mat: 'stone' });
    },
    jars: function (F, u, y) {   // two oil jars, one of them with an agave in its mouth
      var P = [[0, 0], [0.2, 0], [0.23, 0.03], [0.34, 0.3], [0.41, 0.62], [0.42, 0.82], [0.36, 1.02], [0.27, 1.12], [0.26, 1.17], [0.32, 1.2], [0.33, 1.25], [0.28, 1.26], [0.23, 1.16], [0, 1.1]], a = fp(F, u - 0.48, y, -0.05), b = fp(F, u + 0.5, y, -0.12);
      B.geo('clay', lathe('orcio', P, 22), a.x, y + 0.05, a.z, 1, 1, 1.06, 1, C('#b9785a'), { cls: 'detail', uScale: 2, vScale: 1.4 }); B.geo('clay', lathe('orcio', P, 22), b.x, y + 0.05, b.z, 4, 0.8, 0.76, 0.8, C('#c08a66'), { cls: 'detail', uScale: 2, vScale: 1.4 });
      FL.plant('agave', b.x, y + 0.92, b.z, 0.8, 0.42, 1); B.shade(a.x, y, a.z, 0.62); B.shade(b.x, y, b.z, 0.5); solid(F, u - 0.48, y, y + 1.3, 0.8, 0.34, { kind: 'pot', mat: 'stone' }); solid(F, u + 0.5, y, y + 1.0, 0.62, 0.2, { kind: 'pot', mat: 'stone' });
    },
    column: function (F, u, y) {   // a column with its capital, a drum of another beside it
      var m = C('#e6ddcd'), p = fp(F, u + 0.62, y, -0.02); K.post(F, u - 0.35, y, 1.95, 0.17, -0.2, m, { mat: 'marble' });
      B.geo('dressed', lathe('drum', [[0.3, 0], [0.31, 0.04], [0.29, 0.07], [0.285, 0.62], [0.26, 0.66], [0, 0.67]], 20), p.x, y, p.z, 0, 1, 1, 1, m, { cls: 'detail', uvs: 2, uScale: 2 }); B.shade(p.x, y, p.z, 0.45); solid(F, u + 0.62, y, y + 0.67, 0.56, 0.27, { kind: 'ledge', mat: 'stone' });
    }
  };
  function niche(F, u0, u1, u, y, top) {
    var w = 2.3, sp = y + 2.35, r = w / 2, a = tone(WALL, 0.62), P = arc(w, r, STEP), m = fp(F, u, 0, 0), bk, i, hue = '#e8cba6';
    face('stone', F, u0, u - r, y, sp, 0, 1.5, WALL); face('stone', F, u + r, u1, y, sp, 0, 1.5, WALL); over('stone', F, u0, u1, u, sp, w, r, top, 0, 1.5, tone(WALL, 1));
    Q.soffit('stone', F, u, sp, P, -ND, 0, tone(WALL, 0.5), 'shell', 1.5); Q.jamb('stone', F, u - r, y, sp, 1, -ND, 0, a, 'shell', 1.5); Q.jamb('stone', F, u + r, y, sp, -1, -ND, 0, a, 'shell', 1.5);
    shaded('aged', F, u - r, u + r, y, y + 1.1, -ND, 3, tone(hue, 0.42), tone(hue, 0.68)); shaded('aged', F, u - r, u + r, y + 1.1, sp, -ND, 3, tone(hue, 0.68), tone(hue, 0.58));
    for (bk = B.bucket('aged', m.x, m.z, 'shell'), i = 0; i < P.length - 1; i++) B.quad(bk, fp(F, u + P[i][0], sp, -ND), fp(F, u + P[i + 1][0], sp, -ND), fp(F, u + P[i + 1][0], sp + P[i + 1][1], -ND), fp(F, u + P[i][0], sp + P[i][1], -ND), [(u + P[i][0]) / 3, sp / 3, (u + P[i + 1][0]) / 3, sp / 3, (u + P[i + 1][0]) / 3, (sp + P[i + 1][1]) / 3, (u + P[i][0]) / 3, (sp + P[i][1]) / 3], tone(hue, 0.58));
    fbox('dressed', F, u, y - 0.03, w, 0.08, ND + 0.12, TRIM, 'detail', -ND, { uvs: 2, ao: 0 });
    K.rib('dressed', F, u, sp, w, r, 0.36, 0.1, TRIM, { n: 13 }); [-1, 1].forEach(function (e) { fbox('dressed', F, u + e * (r + 0.18), y, 0.36, sp - y - 0.16, 0.09, TRIM, 'detail', 0, { uvs: 2, ao: 0.2 }); fbox('dressed', F, u + e * (r + 0.15), sp - 0.16, 0.42, 0.16, 0.14, TRIM, 'detail', 0, { uvs: 2, ao: 0, bottom: true }); });
  }
  function eastWall(x, y) {
    var zc = -26, F = frame(x, zc, 0, 0, -1, 0), top = y + TOP, st = tone(WALL, 1), g = fronted(F, 0.17);
    BAYS.forEach(function (b, i) {
      var u0 = b[0] - zc, u1 = b[1] - zc, u = (u0 + u1) / 2; if (KEPT[b[2]]) { niche(F, u0, u1, u, y, top); KEPT[b[2]](F, u, y); } else face('stone', F, u0, u1, y, top, 0, 1.5, WALL);
      if (b[2] === 'gate') K.stoneArch(F, u, y, 2.3, 3.4, 'gate', { col: C('#4a5b48') });
      if (b[2] === 'ivy') K.climbers(F, 3.4, y, top, 'ivy');
      if (b[2] === 'fount') fountain(F, u + 0.2, y);
      if (b[2] === 'shrine') shrine(F, u, y);
      if (i && b[0] !== -25.5 && b[0] !== -14.5) { Q.pilaster('stone', F, u0, y - 0.1, top - 0.32 - y, 0.6, 0.17, st, { s: 0.8, cls: 'shell' }); if (i % 2) K.wallLamp(g, u0, y + 2.6); }
    });
    K.run('dressed', [[x, -46], [x, -6]], top - 0.42, fit(Q.STRING, 1.25), TRIM, { open: true, cls: 'shell' }); B.box('dressed', x + 0.2, top - 0.06, -26, 0.8, 0.1, 40, 0, { col: TRIM, uvs: 2, ao: 0, cls: 'shell', bottom: true });
    solid(F, 0, y - 1, top, 40, 0.7, { out: -0.7 });
    // on past the garden wall, over the terrace of the house
    shaded('stone', F, 20, 28.4, y + 3, top, 0, 1.5, st, st); B.box('dressed', x + 0.2, top - 0.06, -1.8, 0.8, 0.1, 8.4, 0, { col: TRIM, uvs: 2, ao: 0, cls: 'shell', bottom: true });
    K.overWall(x, -38.6, x, -33.4, top + 0.02, -1, 0, 'ivy'); K.overWall(x, -30, x, -26.5, top + 0.02, -1, 0, 'boug'); K.overWall(x, -14, x, -8.2, top + 0.02, -1, 0, 'ivy');
  }

  // The fountain that closes the walk: a niche lined in two colours of stone under a head of tiles, three spouts and a
  // half-round basin on a step
  function fountain(F, u, y) {
    var w = 2.7, sp = y + 2.55, p = fp(F, u, 0, 0.02), i; POND = POND || pond();
    K.courses(F, u - w / 2, u + w / 2, y, sp, 0.32, PALE, DARK, { out: 0.02 }); Q.lunette('tiles', F, u, sp, w, w / 2, 0.03, function (a, b) { return (b == null ? a : b) / 0.8 + 0.5; });
    fbox('dressed', F, u, sp - 0.1, w, 0.2, 0.13, TRIM, 'detail', 0, { uvs: 2, bottom: true }); K.rib('dressed', F, u, sp, w, w / 2, 0.38, 0.13, TRIM, { n: 15, alt: DARK });
    [-1, 1].forEach(function (e) { fbox('dressed', F, u + e * (w / 2 + 0.19), y, 0.38, sp - y - 0.18, 0.12, TRIM, 'detail', 0, { uvs: 2, ao: 0.25 }); fbox('dressed', F, u + e * (w / 2 + 0.19), sp - 0.18, 0.5, 0.18, 0.17, TRIM, 'detail', 0, { uvs: 2, ao: 0, bottom: true }); });
    fbox('dressed', F, u, y + 1.12, 1.9, 0.44, 0.17, TRIM, 'detail', 0, { uvs: 2, bottom: true }); fbox('dressed', F, u, y + 1.56, 2.02, 0.09, 0.23, TRIM, 'detail', 0, { uvs: 2, bottom: true });
    [-0.62, 0, 0.62].forEach(function (q) {
      var b = fp(F, u + q, y + 1.33, 0.17); B.geo('metal', lathe('boss', [[0.15, 0], [0.16, 0.03], [0.1, 0.05], [0.08, 0.1], [0.03, 0.12], [0.03, 0.2], [0, 0.2]], 12), b.x, b.y, b.z, F.fyaw, 1, 1, 1, BRONZE, { cls: 'detail', pitch: PI / 2 });
      jets(b.x + F.nx * 0.18, y, b.z + F.nz * 0.18, F.fyaw, 1, 0, 0, 1.33, 0.36, 0.68);
    });
    B.geo('stone', lathe('fontstep', [[1.72, -0.05], [1.72, 0.1], [1.68, 0.14], [0, 0.14]], 30), p.x, y, p.z, 0, 1, 1, 1, C('#d8d0c1'), { cls: 'detail', uvs: 1.5, uScale: 8, vScale: 3 });
    B.geo('dressed', lathe('bigfont', [[0.62, 0], [0.66, 0.1], [0.54, 0.18], [0.52, 0.28], [0.86, 0.42], [1.2, 0.54], [1.28, 0.6], [1.28, 0.7], [1.22, 0.73], [1.13, 0.72], [1.1, 0.64], [0.7, 0.5]], 30), p.x, y + 0.1, p.z, 0, 1, 1, 1, TRIM, { cls: 'detail', uvs: 2, uScale: 7 });
    B.geo('water', POND, p.x, y + 0.74, p.z, 0, 1.12, 1, 1.12, POOL, { cls: 'flat' });
    W.addBox({ x: p.x, z: p.z, y0: y, y1: y + 0.8, hx: 1.1, hz: 1.1, mat: 'stone', kind: 'fountain' });
    [-1, 1].forEach(function (e) { var q = fp(F, u + e * 2.35, y, 0.62); K.pot(q.x, y, q.z, M.rng(71 + e), 'lemon'); });
  }

  function box(l, b, r, t) { return [[l, b], [r, b], [r, t], [l, t]]; }
  // the painted tiles over it, w by h, their foot at y: flat shapes a hair in front of each other
  function picture(F, u, y, w, h) {
    var BLUE = '#2f5590', PALER = '#8fabc9', DEEP = '#1f3a68', wd = w / 2, sea = h * 0.3, i, j, k, a, n = B.lite ? 3 : 5;
    function wave(x, v, r, out, hex) { var lo = [], hi = []; for (k = 0; k < n; k++) { a = PI * (0.88 - 0.76 * k / (n - 1)); lo.push([x + Math.cos(a) * r * 0.96, v + Math.sin(a) * r * 0.78]); hi.push([x + Math.cos(a) * r, v + Math.sin(a) * r]); } strip(F, u, y, out, lo, hi, hex); }
    function sail(P, d, out, hex) { var cx = 0, cy = 0; P.forEach(function (p) { cx += p[0] / P.length; cy += p[1] / P.length; }); shape(F, u, y + sea - 0.03, out, P.map(function (p) { var dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy); return [p[0] + dx / l * d, p[1] + dy / l * d]; }), hex); }
    shape(F, u, y, 0.056, box(-wd, 0, wd, h), '#f1ecdf'); shape(F, u, y, 0.058, box(-wd, 0, wd, sea), '#c3d2e0');
    for (j = 0; j < 3; j++) for (i = 0; i < 6; i++) wave(-wd + (i + (j % 2 ? 0.95 : 0.5)) * w / 6.5, sea - 0.075 - j * 0.075, 0.075, 0.06 + j * 0.0015, j === 1 ? BLUE : j ? DEEP : PALER);
    [[-0.33, 0.84, 0.075], [-0.25, 0.85, 0.09], [-0.16, 0.835, 0.07], [0.02, 0.9, 0.05], [0.08, 0.9, 0.06]].forEach(function (q) { wave(q[0], h * q[1] - 0.05, q[2], 0.06, PALER); });
    // the hull, its yards and sails (each sail on a darker one a little larger: its outline)
    [[-0.09, 0.545], [0.13, 0.46]].forEach(function (q) { shape(F, u, y + sea - 0.03, 0.062, [[q[0] - 0.008, 0.1], [q[0] + 0.008, 0.1], [q[0] + 0.004, q[1] * h * 1.18], [q[0] - 0.006, q[1] * h * 1.18]], DEEP); });
    [[[0.06, 0.17], [-0.2, 0.5], [-0.3, 0.34], [-0.27, 0.16]], [[0.35, 0.19], [0.1, 0.42], [0.04, 0.3], [0.075, 0.17]]].forEach(function (P) { sail(P, 0.014, 0.0635, BLUE); sail(P, 0, 0.065, '#fbf8f0'); shape(F, u, y + sea - 0.03, 0.0665, [P[0], [P[0][0] * 0.55 + P[1][0] * 0.45, P[0][1] * 0.55 + P[1][1] * 0.45], [P[2][0] * 0.35 + P[3][0] * 0.65 + 0.02, P[2][1] * 0.35 + P[3][1] * 0.65]], PALER); });
    strip(F, u, y + sea - 0.03, 0.067, [[-0.33, 0.165], [-0.26, 0.06], [-0.12, 0.01], [0.09, 0.01], [0.25, 0.06], [0.39, 0.2]], [[-0.33, 0.175], [-0.25, 0.13], [-0.1, 0.105], [0.09, 0.105], [0.24, 0.135], [0.39, 0.205]], DEEP);
    strip(F, u, y + sea - 0.03, 0.0685, [[-0.325, 0.157], [-0.25, 0.105], [-0.1, 0.08], [0.09, 0.08], [0.24, 0.11], [0.38, 0.187]], [[-0.33, 0.175], [-0.25, 0.13], [-0.1, 0.105], [0.09, 0.105], [0.24, 0.135], [0.39, 0.205]], '#c9963c');
    [[-0.09, 0.545], [0.13, 0.46]].forEach(function (q) { shape(F, u, y + sea - 0.03 + q[1] * h * 1.18, 0.066, [[q[0], 0], [q[0] - 0.1, -0.012], [q[0], -0.035]], '#c9963c'); });
    for (k = 0; k < 8; k++) { a = k * PI / 4; var l = k % 2 ? 0.05 : 0.088, c = [wd - 0.13, h - 0.13]; [-1, 1].forEach(function (e) { var b = a + e * PI / 8, t = [c[0] + Math.sin(a) * l, c[1] + Math.cos(a) * l], v = [c[0] + Math.sin(b) * 0.026, c[1] + Math.cos(b) * 0.026]; shape(F, u, y, 0.062, e > 0 ? [c, v, t] : [c, t, v], e > 0 ? '#c9963c' : '#94662a'); }); }   // a compass star
    [box(-wd, 0, wd, 0.012), box(-wd, h - 0.012, wd, h), box(-wd, 0, 0.012 - wd, h), box(wd - 0.012, 0, wd, h)].forEach(function (q) { shape(F, u, y, 0.07, q, BLUE); });
    for (i = 1; i < 6; i++) shape(F, u, y, 0.0715, box(-wd + i * w / 6 - 0.0018, 0, -wd + i * w / 6 + 0.0018, h), '#a9a192'); for (i = 1; i < 5; i++) shape(F, u, y, 0.0715, box(-wd, i * h / 5 - 0.0018, wd, i * h / 5 + 0.0018), '#a9a192');   // the joints
  }
  // The sailors' shrine: a shelf on two corbels, two small shafts and a tiled roof over a painted panel, a boat under
  // sail; candles and flowers before it, tokens of thanks on the wall round it, an old anchor
  function shrine(F, u, y) {
    var s = y + 1.02, h = 1.42, i, p, W0 = 1.02, H0 = 1.18, mid = s + 0.1 + h / 2;
    [-1, 1].forEach(function (e) { fbox('dressed', F, u + e * 0.55, s - 0.3, 0.18, 0.3, 0.2, TRIM, 'detail', 0, { uvs: 2, bottom: true }); fbox('dressed', F, u + e * 0.55, s - 0.12, 0.18, 0.12, 0.32, TRIM, 'detail', 0, { uvs: 2, bottom: true }); K.post(F, u + e * 0.68, s + 0.1, h, 0.052, 0.27, TRIM); });
    fbox('dressed', F, u, s, 1.66, 0.1, 0.44, TRIM, 'detail', 0, { uvs: 2, bottom: true }); fbox('dressed', F, u, s + 0.1 + h, 1.66, 0.13, 0.42, TRIM, 'detail', 0, { uvs: 2, bottom: true });
    // its roof
    var bk = B.bucket('roof', fp(F, u, 0, 0).x, fp(F, u, 0, 0).z, 'detail'), a = s + 0.23 + h, A = [fp(F, u - 0.95, a + 0.02, 0.56), fp(F, u + 0.95, a + 0.02, 0.56), fp(F, u + 0.95, a + 0.36, 0), fp(F, u - 0.95, a + 0.36, 0)], ds = B.bucket('dressed', fp(F, u, 0, 0).x, fp(F, u, 0, 0).z, 'detail');
    B.quad(bk, A[0], A[1], A[2], A[3], [0, 0, 1.52, 0, 1.52, 0.52, 0, 0.52], WHITE); B.quad(ds, fp(F, u - 0.95, a - 0.03, 0), fp(F, u + 0.95, a - 0.03, 0), fp(F, u + 0.95, a - 0.03, 0.56), fp(F, u - 0.95, a - 0.03, 0.56), [0, 0, 1, 0, 1, 0.3, 0, 0.3], tone('#e6dfd1', 0.6)); B.quad(ds, fp(F, u - 0.95, a - 0.03, 0.56), fp(F, u + 0.95, a - 0.03, 0.56), A[1], A[0], [0, 0, 1, 0, 1, 0.05, 0, 0.05], TRIM);
    [-1, 1].forEach(function (e) { var q = [fp(F, u + e * 0.95, a - 0.03, 0), fp(F, u + e * 0.95, a - 0.03, 0.56), fp(F, u + e * 0.95, a + 0.02, 0.56), fp(F, u + e * 0.95, a + 0.36, 0)]; if (e > 0) B.quad(ds, q[1], q[0], q[3], q[2], [0, 0, 0.3, 0, 0.3, 0.2, 0, 0], TRIM); else B.quad(ds, q[0], q[1], q[2], q[3], [0, 0, 0.3, 0, 0.3, 0, 0, 0.2], TRIM); });
    // the panel: a ship under two sails, painted in blue on white tiles between two friezes
    fbox('dressed', F, u, mid - H0 / 2 - 0.06, W0 + 0.12, H0 + 0.12, 0.05, TRIM, 'detail', 0, { uvs: 2 }); glazed(F, u - W0 / 2, u + W0 / 2, mid - H0 / 2, 0.2, 0.055); glazed(F, u - W0 / 2, u + W0 / 2, mid + H0 / 2 - 0.2, 0.2, 0.055);
    picture(F, u, mid - H0 / 2 + 0.2, W0, H0 - 0.4);
    // on the shelf: candles, two of them lit, and jars of flowers
    var wax = lathe('candle', [[0.028, 0], [0.028, 0.16], [0.02, 0.17], [0, 0.165]], 8);
    [[-0.42, 0.9], [-0.3, 0.6], [0.3, 1.1], [0.41, 0.7], [0.18, 0.5]].forEach(function (q, k) { p = fp(F, u + q[0], s + 0.1, 0.3 - (k % 2) * 0.07); B.geo('paint', wax, p.x, p.y, p.z, 0, 1, q[1], 1, C('#f3ecd8'), { cls: 'detail' }); if (k % 2 === 0) B.geo('lamp', B.geos.sphere, p.x, p.y + 0.175 * q[1] + 0.03, p.z, 0, 0.022, 0.05, 0.022, C('#ffd9a0'), { cls: 'flat' }); });
    [[-0.12, 'gerPink'], [0.62, 'gerRed'], [-0.6, 'gerRed']].forEach(function (q) { p = fp(F, u + q[0], s + 0.1, 0.3); B.geo('clay', lathe('votivejar', [[0.045, 0], [0.07, 0.06], [0.05, 0.12], [0.06, 0.14], [0, 0.12]], 10), p.x, p.y, p.z, 0, 1, 1, 1, C('#b0694a'), { cls: 'detail' }); FL.plant(q[1], p.x, p.y + 0.1, p.z, q[0] * 9, 0.34, 1.1); });
    [[1.2, 0.34, 0.34, 0.24], [1.14, 0.68, 0.22, 0.28], [-1.24, 0.5, 0.3, 0.22], [-1.2, 0.84, 0.24, 0.18]].forEach(function (q, k) {   // words of thanks, cut in marble
      fbox('dressed', F, u + q[0], s + q[1], q[2], q[3], 0.028, C('#f1ece2'), 'detail', 0, { uvs: 1, ao: 0, bottom: true }); for (i = 0; i < 3 + k % 2; i++) shape(F, u + q[0] - (i % 2) * 0.012, s + q[1] + q[3] - 0.055 - i * 0.045, 0.0295, box(-q[2] * (i % 2 ? 0.28 : 0.36), 0, q[2] * (i % 2 ? 0.3 : 0.36), 0.013), '#7d7466');
    });
    // a lifebuoy from one of the boats
    p = fp(F, u + 1.62, s + 0.86, 0.075); B.geo('paint', K.quiet(function () { return new T.TorusGeometry(0.27, 0.068, B.lite ? 6 : 9, B.lite ? 14 : 26); }), p.x, p.y, p.z, F.fyaw, 1, 1, 1, C('#f3efe6'), { cls: 'detail' });
    B.geo('paint', K.quiet(function () { return B.mergeGeos([0, 1, 2, 3].map(function (k) { return new T.TorusGeometry(0.27, 0.0705, B.lite ? 6 : 9, 4, 0.52).rotateZ(k * PI / 2 + 0.5); })); }), p.x, p.y, p.z, F.fyaw, 1, 1, 1, C('#b5402f'), { cls: 'detail' });
    // the anchor, leaning on the wall
    p = fp(F, u - 1.75, y, 0.24); var an = Math.atan2(F.nx, F.nz), ir = C('#4b4440'), o = { cls: 'detail', uvs: 1 };
    B.geo('metal', K.quiet(function () { return B.mergeGeos([new T.CylinderGeometry(0.032, 0.042, 1.35, 7).translate(0, 0.78, 0), new T.CylinderGeometry(0.028, 0.028, 0.8, 6).rotateX(PI / 2).translate(0, 1.28, 0), new T.TorusGeometry(0.1, 0.02, 6, 12).translate(0, 1.55, 0), new T.TorusGeometry(0.5, 0.04, 6, 14, PI * 0.8).rotateZ(-PI * 0.9).translate(0, 0.62, 0), new T.ConeGeometry(0.1, 0.22, 4).rotateZ(0.5).translate(-0.47, 0.5, 0), new T.ConeGeometry(0.1, 0.22, 4).rotateZ(-0.5).translate(0.47, 0.5, 0)]); }), p.x, y - 0.06, p.z, an, 1, 1, 1, ir, Object.assign({ pitch: -0.13 }, o));
    W.addBox({ x: p.x, z: p.z, y0: y, y1: y + 0.8, hx: 0.2, hz: 0.45, mat: 'metal', kind: 'anchor', see: true });
    K.light(fp(F, u, 0, 0.3).x, s + 0.5, fp(F, u, 0, 0.3).z, 'wall', 0.5);
  }

  // ------------------------------------------------------------------ the arches over the alley
  // from the church (xa) to the wall (xb), at z: they brace the one against the other, a lantern under each
  function strainer(xa, xb, z, y) {
    var xc = (xa + xb) / 2, L = xb - xa, w = L - 0.5, sp = y + 3.35, rise = 1.35, top = y + 5.15, d = 0.35, col = C('#e9dfca');
    [-1, 1].forEach(function (e) { var F = frame(xc, z + e * d, 0, 0, 0, e); over('aged', F, -L / 2, L / 2, 0, sp, w, rise, top, 0, 3, col); K.rib('dressed', F, 0, sp, w, rise, 0.24, 0.05, TRIM, { n: 13 }); });
    var F0 = frame(xc, z + d, 0, 0, 0, 1); Q.soffit('aged', F0, 0, sp, arc(w, rise, STEP), -2 * d, 0, tone('#e9dfca', 0.6), 'shell', 3);
    [-1, 1].forEach(function (e) { var x = xc + e * (L / 2 - 0.13); B.box('aged', x, y - 0.05, z, 0.26, sp - y + 0.05, 2 * d, 0, { col: col, uvs: 3, cls: 'shell', noTop: true }); B.box('dressed', x - e * 0.05, sp - 0.17, z, 0.42, 0.17, 2 * d + 0.14, 0, { col: TRIM, uvs: 2, ao: 0, cls: 'detail', bottom: true }); B.box('dressed', x - e * 0.02, y, z, 0.34, 0.42, 2 * d + 0.1, 0, { col: TRIM, uvs: 2, ao: 0.2, cls: 'detail' }); W.addBox({ x: x, z: z, y0: y, y1: sp, hx: 0.15, hz: d, mat: 'plaster', kind: 'pillar' }); });
    B.box('dressed', xc, top, z, L, 0.11, 2 * d + 0.2, 0, { col: TRIM, uvs: 2, ao: 0, cls: 'shell', bottom: true });
    W.addBox({ x: xc, z: z, y0: sp + rise * 0.6, y1: top + 0.1, hx: L / 2, hz: d, mat: 'plaster', kind: 'arch' });
    K.hangLamp(xc, sp + rise - 0.02, z);
  }

  // ------------------------------------------------------------------ the garden wall at the alley's far end
  // Along z from xa to xb, then round the corner to (xc, zc), where the lane's steps arrive; what it holds up behind it is
  // the garden terrace of a house, its floor at `gy`
  function southEnd(y, gy) {
    var top = gy + 0.95, xa = 54.5, xb = 66, z = -6, F = frame((xa + xb) / 2, z, 0, 0, 0, -1), hl = (xb - xa) / 2, cx = F.x, r = M.rng(83), nx, L, G, m;
    face('aged', F, -hl, hl, y, top, 0, 3, LIME); B.box('dressed', cx, top - 0.02, z + 0.24, xb - xa, 0.12, 0.62, 0, { col: TRIM, uvs: 2, ao: 0, cls: 'shell', bottom: true });
    K.stoneArch(F, cx - 64.05, y, 1.9, 3.05, 'gate', { col: C('#3f5a4c') }); K.wallLamp(F, cx - 62.3, y + 2.5); K.pot(65.25, y, -6.62, r, 'lemon'); K.pot(62.75, y, -6.6, r, 'agave');
    O.add(F, cx - 58.4, y + 1.7, 0.75, 1.15, 'grille', { rise: 0, edge: 2, deep: 0.35, wall: Q.seen('aged', C(LIME)) });
    solid(F, 0, y - 1, top + 0.08, xb - xa, 0.6, { out: -0.6, mat: 'plaster' }); K.overWall(55, z, 61.4, z, top + 0.08, 0, -1, 'boug');
    // the corner's other side, before the steps
    var a = [xa, z], b = [54.05, 0.25]; L = Math.hypot(b[0] - a[0], b[1] - a[1]); nx = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; G = frame(m[0], m[1], 0, 0, nx[0], nx[1]);
    face('aged', G, -L / 2, L / 2, y, top, 0, 3, LIME); B.box('dressed', m[0] - nx[0] * 0.24, top - 0.02, m[1] - nx[1] * 0.24, L + 0.5, 0.12, 0.62, G.fyaw, { col: TRIM, uvs: 2, ao: 0, cls: 'shell', bottom: true });
    K.stoneArch(G, 0.5, y, 1.5, 2.75, 'gate', { col: C('#6a4a33') }); K.wallLamp(G, -1.3, y + 2.4); K.climbers(G, 5.4, y, top + 0.3, 'boug'); solid(G, 0, y - 1, top + 0.08, L, 0.6, { out: -0.6, mat: 'plaster' });
    K.pot(53.6, y, -5.35, r, 'oleander');
    // the ground before it, level with the court; the terrace above, with what is seen of it over the wall
    B.box('paving', 52.2, y - 0.15, -2.95, 4.6, 0.15, 6.1, 0, { col: C('#ddd6c9'), uvs: 3, ao: 0, collide: 'stone', kind: 'floor', deck: true, cls: 'shell' });
    B.box('paving', 60.3, gy - 0.15, -1.6, 11.6, 0.15, 7.8, 0, { col: C('#d9cfbf'), uvs: 3, ao: 0, collide: 'stone', kind: 'floor', cls: 'shell' });
    [[56.2, -4.7], [59.3, -4.8], [65.2, -4.8]].forEach(function (p) { K.pot(p[0], gy, p[1], r, 'lemon'); }); K.pergola(62, -1.6, 6, 4.6, gy, 0, { h: 2.35, noCol: true, draws: 0 });
  }

  // ------------------------------------------------------------------ the garden
  // a bed between low clipped hedges, a palm in the middle, flowers and herbs round it. (A knee's height, no more)
  function bed(x0, z0, x1, z1, y, seed) {
    var xc = (x0 + x1) / 2, zc = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, r = M.rng(seed), i, a, e = y + 0.13, k;
    K.run('dressed', K.rect(xc, zc, w, d), y, [[0, -0.02], [0, 0.13], [-0.03, 0.16], [-0.15, 0.16], [-0.17, 0.1]], TRIM, { cls: 'shell' }); B.box('earth', xc, y, zc, w - 0.3, e - y, d - 0.3, 0, { uvs: 1.7, ao: 0, cls: 'shell', noSides: true });
    [[xc, z0 + 0.42, w - 0.5, 0], [x0 + 0.42, zc + 0.15, d - 0.8, PI / 2], [x1 - 0.42, zc + 0.15, d - 0.8, PI / 2]].forEach(function (q) { K.hedge(q[0], e - 0.03, q[1], q[2], 0.36, 0.42, q[3]); });
    K.tree('palm', xc, zc + 0.3, e);
    for (i = 0; i < 26; i++) {
      a = i / 26 * 6.283 + r() * 0.2; k = 0.75 + r() * 1.05; var px = xc + Math.cos(a) * k * (w / 2 - 1) / 1.5, pz = zc + 0.25 + Math.sin(a) * k * (d / 2 - 1.05) / 1.5, q = r(), t = 0.9 + r() * 0.2;
      FL.plant(q < 0.3 ? 'gerRed' : q < 0.52 ? 'gerPink' : q < 0.7 ? 'rosemary' : q < 0.84 ? 'cistus' : 'grass', px, e - 0.02, pz, r() * 6.28, q < 0.52 ? 0.7 + r() * 0.35 : q < 0.84 ? 0.34 + r() * 0.16 : 0.5, 1, [t, t, t]);
    }
  }
  // a low round basin with a small bowl on a stem
  function basin(x, z, y) {
    POND = POND || pond();
    B.geo('stone', lathe('ringstep', [[1.95, -0.03], [1.95, 0.05], [1.92, 0.07], [1.2, 0.07]], 32), x, y, z, 0, 1, 1, 1, C('#d8d0c1'), { cls: 'shell', uvs: 1.5, uScale: 10, vScale: 1.4 });
    B.geo('dressed', lathe('lowbasin', [[1.36, 0], [1.38, 0.1], [1.28, 0.15], [1.26, 0.33], [1.35, 0.4], [1.38, 0.45], [1.36, 0.49], [1.16, 0.49], [1.13, 0.45], [1.13, 0.2]], 32), x, y + 0.04, z, 0, 1, 1, 1, TRIM, { cls: 'shell', uvs: 2, uScale: 8 });
    B.geo('water', POND, x, y + 0.44, z, 0, 1.15, 1, 1.15, POOL, { cls: 'flat' });
    B.geo('dressed', lathe('lowstem', [[0.24, 0], [0.24, 0.1], [0.14, 0.2], [0.11, 0.48], [0.15, 0.6], [0.4, 0.72], [0.5, 0.8], [0.5, 0.85], [0.44, 0.85], [0.12, 0.79], [0.09, 0.95], [0.12, 1.02], [0.07, 1.1], [0, 1.13]], 18), x, y + 0.25, z, 0, 1, 1, 1, TRIM, { cls: 'detail', uvs: 2, uScale: 3 });
    B.geo('water', POND, x, y + 1.07, z, 0, 0.44, 1, 0.44, POOL, { cls: 'flat' }); jets(x, y, z, 0.3, 6, 2 * PI, 0.5, 1.1, 0.78, 0.46);
    W.addBox({ x: x, z: z, y0: y, y1: y + 0.53, hx: 1.12, hz: 1.12, yaw: 0.4, mat: 'stone', kind: 'fountain' }); W.addBox({ x: x, z: z, y0: y, y1: y + 1.1, hx: 0.3, hz: 0.3, mat: 'stone', kind: 'fountain', see: true });
  }

  // ------------------------------------------------------------------ below the villa
  // The wall that holds up the villa's garden over the lower lemon terrace: rubble between leaning buttresses, an arch in each bay
  // to carry the weight (the gardeners keep their crates in one, a spring runs in the next, the third is the old cistern's), and
  // on top a strip of earth under the garden wall with what grows there by itself. y: the garden's level
  K.gardenWall = function (y) {
    var X = -152.4, Z = 1.85, L = 19.6, F = frame(X, Z, 0, 0, 0, -1), S = frame(X - L / 2, 3.8, 0, 0, -1, 0), hex = '#d3c8b3', top = y - 0.1, st = tone(hex, 1), us = 2.2, i;
    function g(u) { return W.terrainH(X - u, Z - 0.3); }
    var BUT = [-5.2, -0.4, 4.4, 9.2], ARCH = [-2.8, 2, 6.8], ends = [-9.8, -5.2, -0.4, 4.4, 9.8];
    function bay(u0, u1, u) {
      var y0 = Math.min(g(u0), g(u1)), w = 2.9, r = w / 2, D = 0.95, sp, P, a = tone(hex, 0.55), bk, m, dim = tone(hex, 0.42), i;
      if (u == null) return face('rubble', F, u0, u1, y0, top, 0, us, hex);
      sp = Math.max(g(u - r), g(u + r)) + 2.5; P = arc(w, r, STEP); m = fp(F, u, 0, 0);
      face('rubble', F, u0, u - r, y0, sp, 0, us, hex); face('rubble', F, u + r, u1, y0, sp, 0, us, hex); over('rubble', F, u0, u1, u, sp, w, r, top, 0, us, st);
      Q.soffit('rubble', F, u, sp, P, -D, 0, tone(hex, 0.46), 'shell', us); Q.jamb('rubble', F, u - r, y0 - 0.4, sp, 1, -D, 0, a, 'shell', us); Q.jamb('rubble', F, u + r, y0 - 0.4, sp, -1, -D, 0, a, 'shell', us);
      shaded('rubble', F, u - r, u + r, y0 - 0.4, y0 + 1.1, -D, us, tone(hex, 0.3), tone(hex, 0.56)); shaded('rubble', F, u - r, u + r, y0 + 1.1, sp, -D, us, tone(hex, 0.56), dim);
      for (bk = B.bucket('rubble', m.x, m.z, 'shell'), i = 0; i < P.length - 1; i++) B.quad(bk, fp(F, u + P[i][0], sp, -D), fp(F, u + P[i + 1][0], sp, -D), fp(F, u + P[i + 1][0], sp + P[i + 1][1], -D), fp(F, u + P[i][0], sp + P[i][1], -D), [(u + P[i][0]) / us, sp / us, (u + P[i + 1][0]) / us, sp / us, (u + P[i + 1][0]) / us, (sp + P[i + 1][1]) / us, (u + P[i][0]) / us, (sp + P[i][1]) / us], dim);
      K.rib('stone', F, u, sp, w, r, 0.42, 0.07, C('#ded4c0'), { n: 15, alt: C('#c4b8a2') }); [-1, 1].forEach(function (e) { fbox('dressed', F, u + e * (r + 0.19), sp - 0.17, 0.5, 0.17, 0.13, C('#e2d9c6'), 'detail', 0, { uvs: 2, ao: 0, bottom: true }); });
      solid(F, (u0 + u - r) / 2, y0 - 1, top, u - r - u0, 0.95, { out: -0.95 }); solid(F, (u + r + u1) / 2, y0 - 1, top, u1 - u - r, 0.95, { out: -0.95 }); solid(F, u, sp + r * 0.75, top, w, 0.95, { out: -0.95 });
    }
    for (i = 0; i < ends.length - 1; i++) bay(ends[i], ends[i + 1], i ? ARCH[i - 1] : null);
    solid(F, 0, 12, y, L, 3, { out: -3.95 });
    // the buttresses lean on the wall: deep at the foot, a sloping slab on their heads
    BUT.forEach(function (u) {
      var w = 0.56, y0 = Math.min(g(u - w), g(u + w)) - 0.4, y1 = top - 1.35, d0 = 1.05, d1 = 0.42, p = fp(F, u, 0, 0), bk = B.bucket('stone', p.x, p.z, 'shell'), c0 = tone(hex, 0.62), c1 = tone('#ddd3c0', 1), h = y1 - y0, v = 1.5;
      B.quad(bk, fp(F, u - w, y0, d0), fp(F, u + w, y0, d0), fp(F, u + w, y1, d1), fp(F, u - w, y1, d1), [0, y0 / v, 2 * w / v, y0 / v, 2 * w / v, y1 / v, 0, y1 / v], c0, c0, c1, c1);
      [-1, 1].forEach(function (e) { var a = fp(F, u + e * w, y0, 0), b = fp(F, u + e * w, y0, d0), c = fp(F, u + e * w, y1, d1), d = fp(F, u + e * w, y1, 0), uv = [0, y0 / v, d0 / v, y0 / v, d1 / v, y1 / v, 0, y1 / v]; if (e > 0) B.quad(bk, b, a, d, c, [d0 / v, y0 / v, 0, y0 / v, 0, y1 / v, d1 / v, y1 / v], c0, c0, c1, c1); else B.quad(bk, a, b, c, d, uv, c0, c0, c1, c1); });
      var cap = C('#e4dccb'), cb = B.bucket('dressed', p.x, p.z, 'shell'), k = w + 0.07; B.quad(cb, fp(F, u - k, y1, d1 + 0.1), fp(F, u + k, y1, d1 + 0.1), fp(F, u + k, y1 + 0.75, 0), fp(F, u - k, y1 + 0.75, 0), [0, 0, k, 0, k, 0.45, 0, 0.45], cap);
      B.quad(cb, fp(F, u - k, y1 - 0.12, d1 + 0.1), fp(F, u + k, y1 - 0.12, d1 + 0.1), fp(F, u + k, y1, d1 + 0.1), fp(F, u - k, y1, d1 + 0.1), [0, 0, k, 0, k, 0.06, 0, 0.06], cap);
      B.quad(cb, fp(F, u - k, y1 - 0.12, 0), fp(F, u - k, y1 - 0.12, d1 + 0.1), fp(F, u - k, y1, d1 + 0.1), fp(F, u - k, y1 + 0.75, 0), [0, 0, 0.3, 0, 0.3, 0.06, 0, 0.45], tone('#e4dccb', 0.85)); B.quad(cb, fp(F, u + k, y1 - 0.12, d1 + 0.1), fp(F, u + k, y1 - 0.12, 0), fp(F, u + k, y1 + 0.75, 0), fp(F, u + k, y1, d1 + 0.1), [0.3, 0, 0, 0, 0, 0.45, 0.3, 0.06], tone('#e4dccb', 0.85));
      B.quad(cb, fp(F, u - k, y1 - 0.12, 0), fp(F, u + k, y1 - 0.12, 0), fp(F, u + k, y1 - 0.12, d1 + 0.1), fp(F, u - k, y1 - 0.12, d1 + 0.1), [0, 0, k, 0, k, 0.3, 0, 0.3], tone('#e4dccb', 0.5));
      var q = fp(F, u, 0, d0 / 2 - 0.05); W.addBox({ x: q.x, z: q.z, y0: y0 - 0.5, y1: y1, hx: w, hz: d0 / 2 - 0.05, yaw: 0, mat: 'stone', kind: 'pier', cover: true });
    });
    // its west end, towards the service gate
    var g1 = W.terrainH(X - L / 2 - 0.4, 3.8); face('rubble', S, -1.95, 1.95, g1 - 0.4, top, 0, us, hex, 0.94);
    // the coping, the earth behind it, what grows there
    B.box('dressed', X, top - 0.05, Z + 0.17, L + 0.24, 0.15, 0.58, 0, { col: C('#e4dccb'), uvs: 2, ao: 0, cls: 'shell', bottom: true }); B.box('dressed', X - L / 2 + 0.17, top - 0.05, 3.95, 0.58, 0.15, 3.65, 0, { col: C('#e4dccb'), uvs: 2, ao: 0, cls: 'shell', bottom: true });
    B.box('earth', X + 0.2, y - 0.35, 3.95, L - 0.4, 0.33, 3.65, 0, { uvs: 1.7, ao: 0, cls: 'shell', noSides: true });
    for (i = 0; i < 5; i++) { var h = fp(F, [-7.4, -3.9, 0.7, 3.2, 8][i], 0, 0.004); B.box('dark', h.x, top - 1.2 - (i % 2) * 0.5, h.z, 0.16, 0.2, 0.02, 0, { ao: 0, cls: 'detail' }); }
    var r = M.rng(1443), KIND = ['agave', 'rosemary', 'pricklypear', 'rosemary', 'lentisk', 'agave', 'broom', 'rosemary', 'pricklypear', 'lentisk', 'agave', 'rosemary'];
    KIND.forEach(function (k, n) { var t = 0.9 + r() * 0.2; FL.plant(k, X - L / 2 + 1.1 + n * 1.62 + r() * 0.5, y - 0.06, 3.0 + r() * 2.1, r() * 6.28, k === 'pricklypear' ? 0.62 : k === 'agave' ? 0.8 : 0.6 + r() * 0.2, 1, [t, t, t]); });
    K.overWall(-146.4, Z, -149.4, Z, y + 0.02, 0, -1, 'ivy'); K.overWall(-153.6, Z, -157.4, Z, y + 0.02, 0, -1, 'boug');
    [['pine', -128.6, 3.2], ['cypress', -138.4, 3], ['cypress', -136.2, 1.6], ['olive', -133, 3.6], ['cypress', -121.4, 5.4], ['olive', -124.6, 1.4], ['cypress', -118.8, 7]].forEach(function (t) { K.tree(t[0], t[1], t[2], W.terrainH(t[1], t[2]) - 0.1); });   // on the spur beside it
    // in the arches: lemon crates; a spring; a gate
    var c = fp(F, ARCH[0], 0, -0.1), gy = g(ARCH[0]); K.crate(c.x + 0.55, c.z + 0.1, 0.12, 0.95, '#8f7253', gy - 0.03); K.box(c.x + 0.5, c.z + 0.08, gy + 0.92, 0.3, '#e9c93a', 1); K.box(c.x - 0.75, c.z + 0.15, gy, 1.4, '#e9c93a', 2);
    K.wallSpout(fronted(F, -0.95), ARCH[1], g(ARCH[1]) - 0.02);
    O.add(fronted(F, -0.95), ARCH[2], g(ARCH[2]) - 0.02, 1.2, 2.3, 'gate', { rise: 0.6, edge: 0, sill: false, wall: Q.seen('stone', tone(hex, 0.5)), col: C('#4a5b48'), deep: 0.5 });
  };

  // ------------------------------------------------------------------ all of it; y: the terrace's level
  K.court = function (y) {
    var i, bs = { col: C('#f2eee6'), ao: 0, uvs: 2.4, cls: 'shell', noSides: true };
    arcade(46, 66, -46, y, -50.95); corner(y); eastWall(66, y); strainer(62.2, 66, -25.5, y); strainer(62.2, 66, -14.5, y); southEnd(y, y + 3.5);
    bed(40, -36.9, 45.6, -31.2, y, 401); bed(53.4, -36.9, 59, -31.2, y, 402); basin(49.5, -34.4, y);
    K.bench(37.6, -32.1, y, PI); K.pot(35.6, y, -31.9, M.rng(91), 'oleander'); K.pot(47.3, y, -31.9, M.rng(92), 'lemon'); K.pot(51.7, y, -31.9, M.rng(93), 'lemon');
    // bands of dark stone divide the slabs as they do in the square
    [[-43.7, 32.6, 65.98], [-37.6, 36.9, 65.98]].forEach(function (q) { B.box('basalt', (q[1] + q[2]) / 2, y - 0.139, q[0], q[2] - q[1], 0.15, 0.38, 0, bs); });
    [[37, -31.2], [42, -37.4], [47, -31.2], [52, -31.2], [57, -37.4], [62.1, -6.1]].forEach(function (q) { B.box('basalt', q[0], y - 0.137, (q[1] - 45.4) / 2, 0.38, 0.15, q[1] + 45.4, 0, bs); });
    [-31, -20, -9].forEach(function (z) { B.box('basalt', 64.1, y - 0.139, z, 3.7, 0.15, 0.38, 0, bs); });
    // earth on top of the walls, up to the foot of the cliffs, and what grows on it
    var e = y + TOP - 0.16, eo = { uvs: 1.7, ao: 0, cls: 'shell', noSides: true }; B.box('earth', 57.2, e - 0.3, -48.6, 21.8, 0.3, 4.4, 0, eo); B.box('earth', 67.8, e - 0.3, -22, 3, 0.3, 49, 0, eo);
    W.addBox({ x: 57.2, z: -48, y0: y - 1, y1: e, hx: 10.8, hz: 1.35, mat: 'stone', kind: 'wall' });
    [[47.8, -48.3], [50.6, -47.7], [57.6, -48.4], [60.4, -47.8]].forEach(function (p) { K.tree('cypress', p[0], p[1], e); });
    K.overWall(48.6, -46, 55.8, -46, y + TOP + 0.02, 0, 1, 'boug'); K.overWall(61, -46, 65.4, -46, y + TOP + 0.02, 0, 1, 'ivy');
    // the lane's other side: a low wall where the two houses don't meet
    K.wall(34.1, -56.9, 35.9, -58.8, y - 0.1, 2.5, 0.35, '#e6dccb', { cap: true, uvs: 2.6 });
  };
})();
