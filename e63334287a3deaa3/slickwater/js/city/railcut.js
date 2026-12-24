/*
 * The railway's open cut west of Tenth Avenue (RP.RailCut): the line north from the great station runs in a trench seven to nine metres deep that nobody built over
 * between 35th and 39th Street and again from 45th to 46th. Depths, banks and the service ramp at 38th are read from the laser scan of 2017, what is still open
 * today from the State's flight of 2024 (43rd to 44th and 48th to 49th have houses over them now).
 *   One entry a hole: Q the pieces of its floor [kind, corner, corner, corner (, corner)], each corner [x, z, height]; together they cover the hole. S its rim, clockwise as seen
 *   on the map (north up, inside on the right), [x, z, what stands from here to the next corner]: road (a street on a bridge, dark under it), house (a wall down from a house), lot (a wall and a fence)
 *   T the tracks' middle lines · L the ladder: [x, z, the way out of the wall], in a road's side
 * The hole is cut out of the tiles' ground, triangle by triangle; City.floor and the kinds know of it. The river's surface lies under the whole city, higher than these tracks:
 * a lid nobody sees keeps it out for whoever looks in, and while you stand down there the game takes the water to be far below (RP.W.water).
 *   RP.RailCut.at(x, z)   the hole there, or null
 */
(function () {
  'use strict';
  var T = THREE, C = RP.City, Y = RP.Yard, S = RP.Shape, mk = Y.make, box = mk.box, bar = mk.bar, sc = mk.sc, PI = Math.PI, O = RP.RailCut = {}, CON = Y.rgb('#8b8c8a'), STO = Y.rgb('#77756f'), GIRD = Y.rgb('#4f5f5a'), BLK = [0.012, 0.012, 0.013], TOP = 0.15, BIG = [-1092, -84, -875, 792];
  var CUTS = O.list = [
    { id: 'cut39', scan: 'concrete', y: -7.4,
      Q: [['b', [-962, 491.2, -7.4], [-941.4, 491.2, -7.4], [-945.8, 519, -7.4], [-962, 519, -7.4]], ['d', [-941.4, 491.2, -7.4], [-933.4, 491.2, -6], [-937.8, 519, -6], [-945.8, 519, -7.4]], ['d', [-977, 519, -1.4], [-971.5, 519, -7.3], [-971.5, 550.6, -7.3], [-977, 550.6, -1.4]],
        ['b', [-971.5, 519, -7.3], [-945.8, 519, -7.4], [-951, 550.6, -7.3], [-971.5, 550.6, -7.3]], ['d', [-945.8, 519, -7.4], [-937.8, 519, -6], [-943.4, 550.6, -5.8], [-951, 550.6, -7.3]]],
      S: [[-962, 491.2, 'road'], [-933.4, 491.2, 'house'], [-943.4, 550.6, 'road'], [-977, 550.6, 'house'], [-977, 519, 'house'], [-962, 519, 'house']],
      T: [[[-950.5, 486], [-953.6, 519], [-959.5, 556]], [[-955.2, 486], [-958.3, 519], [-964.2, 556]]], L: [-960.4, 491.2, 0], G: [['cutsignal', -948.6, 541, 0], ['cutrelay', -968.5, 540, 1.7], ['ties', -967.5, 528, 0.2]], W: [[-974.5, 526], [-975, 537], [-974, 545], [-939, 505], [-941.5, 533]] },
    { id: 'cut38', scan: 'concrete', y: -7.6,
      Q: [['a', [-990, 568.6, 0], [-986.2, 568.6, 0], [-986.2, 588, -2.9], [-990, 588, -2.9]], ['a', [-990, 588, -2.9], [-986.2, 588, -2.9], [-986.2, 612, -6.1], [-990, 612, -6.1]], ['a', [-990, 612, -6.1], [-986.2, 612, -6.1], [-986.2, 628.4, -7.3], [-990, 628.4, -7.3]],
        ['d', [-986.2, 568.6, 0], [-980, 568.6, -7.6], [-980, 588, -7.6], [-986.2, 588, -2.9]], ['d', [-986.2, 588, -2.9], [-980, 588, -7.6], [-981.5, 612, -7.6], [-986.2, 612, -6.1]], ['d', [-986.2, 612, -6.1], [-981.5, 612, -7.6], [-981.5, 628.4, -7.6], [-986.2, 628.4, -7.3]],
        ['b', [-980, 568.6, -7.6], [-954, 568.6, -7.6], [-954.6, 588, -7.6], [-980, 588, -7.6]], ['b', [-980, 588, -7.6], [-954.6, 588, -7.6], [-955, 612, -7.6], [-981.5, 612, -7.6]], ['b', [-981.5, 612, -7.6], [-955, 612, -7.6], [-955.4, 628.4, -7.6], [-981.5, 628.4, -7.6]],
        ['d', [-954, 568.6, -7.6], [-946.1, 568.6, -6.6], [-946.4, 588, -4.6], [-954.6, 588, -7.6]], ['d', [-954.6, 588, -7.6], [-946.4, 588, -4.6], [-946.8, 612, -3.6], [-955, 612, -7.6]], ['d', [-955, 612, -7.6], [-946.8, 612, -3.6], [-947.2, 628.4, -5], [-955.4, 628.4, -7.6]]],
      S: [[-990, 568.6, 'gate'], [-986.2, 568.6, 'road'], [-946.1, 568.6, 'house'], [-946.45, 591.6, 'lot'], [-946.5, 596.6, 'house'], [-947.2, 628.4, 'road'], [-990, 628.4, 'lot']],
      T: [[[-961.5, 562], [-965.6, 598], [-971, 634]], [[-966.2, 562], [-970.3, 598], [-975.7, 634]]], L: [-947.5, 568.6, 0], G: [['cutsignal', -959.5, 578, PI], ['cutrelay', -977.5, 600, 1.5], ['cutrelay', -977.7, 603, 1.55], ['ties', -957.5, 612, 0.1]], W: [[-984, 575], [-983.6, 583], [-983.5, 593], [-949.5, 582], [-949, 603], [-950, 618]] },
    { id: 'cut37', scan: 'concrete', y: -7.2,
      Q: [['g', [-1008.5, 646.6, -0.7], [-1003.5, 646.6, -7.2], [-1007, 658, -7.2], [-1013.5, 658, -0.7]], ['g', [-1013.5, 658, -0.7], [-1007, 658, -7.2], [-1013.5, 667, -7.2], [-1021, 667, -0.7]], ['g', [-1021, 667, -0.7], [-1013.5, 667, -7.2], [-1021, 679, -7], [-1030, 678, -0.7]],
        ['g', [-1030, 678, -0.7], [-1021, 679, -7], [-1030, 685, -6.6]], ['g', [-1053, 676.4, -0.8], [-1030, 678, -0.7], [-1030, 685, -6.6], [-1053, 684, -6.3]], ['g', [-1084.6, 678, -0.8], [-1053, 676.4, -0.8], [-1053, 684, -6.3], [-1084.6, 685, -5.6]],
        ['b', [-1003.5, 646.6, -7.2], [-988.4, 646.6, -7.2], [-989.45, 658, -7.2], [-1007, 658, -7.2]], ['b', [-1007, 658, -7.2], [-989.45, 658, -7.2], [-990.3, 667, -7.2], [-1013.5, 667, -7.2]], ['b', [-1013.5, 667, -7.2], [-990.3, 667, -7.2], [-991.4, 679, -7.2], [-1021, 679, -7]],
        ['b', [-1021, 679, -7], [-991.4, 679, -7.2], [-993.8, 705.6, -7.2], [-1021, 705.6, -7]], ['g', [-1030, 685, -6.6], [-1021, 679, -7], [-1021, 705.6, -7], [-1030, 705.6, -6.6]], ['g', [-1053, 684, -6.3], [-1030, 685, -6.6], [-1030, 705.6, -6.6], [-1053, 705.6, -6.3]], ['g', [-1084.6, 685, -5.6], [-1053, 684, -6.3], [-1053, 705.6, -6.3], [-1084.6, 705.6, -6.2]]],
      S: [[-1008.5, 646.6, 'road'], [-988.4, 646.6, 'road'], [-993.8, 705.6, 'road'], [-1084.6, 705.6, 'lot'], [-1084.6, 678, 'house'], [-1053, 676.4, 'lot'], [-1030, 678, 'lot'], [-1021, 667, 'lot'], [-1013.5, 658, 'lot']],
      T: [[[-979.5, 641], [-987, 667], [-996, 688], [-1009, 711]], [[-984.3, 641], [-991.6, 668], [-1000.4, 690], [-1013.4, 711]]], L: [-1083.3, 705.6, PI], R: [[-998, 647, -1003, 668], [-1003, 668, -1014.5, 692], [-1014.5, 692, -1019, 704]], G: [['cutsignal', -1006.5, 688, 0.4], ['cutrelay', -1024, 698, 0.3], ['ties', -1026, 690, 0.4]], W: [[-1008, 652], [-1015, 664], [-1023, 674], [-1034, 681], [-1044, 680], [-1062, 680], [-1074, 682], [-1080, 695], [-1040, 699], [-1066, 700]] },
    { id: 'cut36', scan: 'concrete', y: -6.8,
      Q: [['b', [-1084, 757.5, -6.8], [-1060, 757.5, -6.8], [-1072.5, 785.4, -6.8], [-1084, 785.4, -6.8]]],
      S: [[-1084, 757.5, 'road'], [-1060, 757.5, 'lot'], [-1072.5, 785.4, 'road'], [-1084, 785.4, 'road']],
      T: [[[-1055, 749], [-1071, 767], [-1090, 783]], [[-1058.5, 746], [-1074.3, 763.6], [-1093, 779]]], L: [-1083.1, 785.4, PI], W: [[-1083, 759], [-1074, 783], [-1066, 768]] },
    { id: 'cut46', scan: 'stone', y: -8.5,
      Q: [['d', [-907, -76.4, -3.4], [-903.2, -76.4, -8.5], [-903.2, -46, -8.5], [-907, -46, -2.6]], ['d', [-907, -46, -2.6], [-903.2, -46, -8.5], [-903.2, -15.6, -8.5], [-907, -15.6, -4]], ['b', [-903.2, -76.4, -8.5], [-883, -76.4, -8.5], [-883, -15.6, -8.5], [-903.2, -15.6, -8.5]]],
      S: [[-907, -76.4, 'road'], [-883, -76.4, 'house'], [-883, -15.6, 'road'], [-907, -15.6, 'lot'], [-907, -31.6, 'house']],
      T: [[[-890.6, -82], [-890.6, -10]], [[-896.4, -82], [-896.4, -10]]], L: [-885, -15.6, PI], G: [['cutsignal', -893.5, -62, PI], ['cutrelay', -901.6, -30, 1.57], ['ties', -901.3, -48, 0]], W: [[-905.4, -70], [-905.6, -58], [-905.4, -41], [-905.6, -24]] }
  ];
  var KIND = { d: 11, g: 4, a: 7, b: 11 };
  CUTS.forEach(function (c) {
    var P = c.S; c.b = [1e9, 1e9, -1e9, -1e9]; P.forEach(function (p) { c.b[0] = Math.min(c.b[0], p[0]); c.b[1] = Math.min(c.b[1], p[1]); c.b[2] = Math.max(c.b[2], p[0]); c.b[3] = Math.max(c.b[3], p[1]); });
    c.F = []; c.Q.forEach(function (q) { c.F.push([q[0], q[1], q[2], q[3]]); if (q[4]) c.F.push([q[0], q[1], q[3], q[4]]); }); c.x = Math.round((c.b[0] + c.b[2]) / 2); c.z = Math.round((c.b[1] + c.b[3]) / 2); c.r = Math.hypot(c.b[2] - c.b[0], c.b[3] - c.b[1]) / 2 + 2;
  });
  // ------------------------------------------------------------------ the floor
  function deep(c, x, z) {
    for (var i = 0; i < c.F.length; i++) { var f = c.F[i], a = f[1], b = f[2], d = f[3], n = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]), u = ((x - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (z - a[1])) / n, v = ((b[0] - a[0]) * (z - a[1]) - (x - a[0]) * (b[1] - a[1])) / n; if (u >= -1e-4 && v >= -1e-4 && u + v <= 1.0001) return a[2] + (b[2] - a[2]) * u + (d[2] - a[2]) * v; }
    return null;
  }
  O.at = function (x, z) { if (x < BIG[0] || x > BIG[2] || z < BIG[1] || z > BIG[3]) return null; for (var i = 0; i < CUTS.length; i++) { var c = CUTS[i], b = c.b; if (x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3] && deep(c, x, z) !== null) return c; } return null; };
  var floor0 = C.floor;
  C.floor = function (x, z) { if (x > BIG[0] && x < BIG[2] && z > BIG[1] && z < BIG[3]) for (var i = 0; i < CUTS.length; i++) { var c = CUTS[i], b = c.b, y; if (x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3] && (y = deep(c, x, z)) !== null) return y; } return floor0(x, z); };

  // ------------------------------------------------------------------ the hole in the ground
  // what is left of a flat piece outside a convex one (both lists of corners [x, y, z, ...])
  function less(P, q, sg, out) {
    for (var k = 0; k < q.length && P.length > 2; k++) {
      var a = q[k], b = q[(k + 1) % q.length], A = [], B = [], n = P.length, d = P.map(function (p) { return ((b[0] - a[0]) * (p[2] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) * sg; });
      for (var i = 0; i < n; i++) { var p = P[i], r = P[(i + 1) % n], e = d[i], f = d[(i + 1) % n]; (e >= 0 ? A : B).push(p); if (e >= 0 !== f >= 0) { var t = e / (e - f), m = [p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t, p[2] + (r[2] - p[2]) * t, p[3], p[4], p[5]]; A.push(m); B.push(m); } }
      if (B.length > 2) out.push(B); P = A;
    }
  }
  function cut(t) {
    var g = t.ground && t.ground.geometry; if (!g || !g.index) return; var mx = t.x0 + 128, mz = t.z0 + 128, L = CUTS.filter(function (c) { return c.b[0] < t.x0 + 256 && c.b[2] > t.x0 && c.b[1] < t.z0 + 256 && c.b[3] > t.z0; }); if (!L.length) return;
    var D = g.attributes.aP.data.array, X = g.index.array, V = [], N = [], base = D.length / 6, i, j, H = [];
    L.forEach(function (c) { c.Q.forEach(function (q) { var P = q.slice(1).map(function (p) { return [(p[0] - mx) * 64, (p[1] - mz) * 64]; }), s = 0, n = P.length; for (var i = 0; i < n; i++) { var a = P[i], b = P[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } var xs = P.map(function (p) { return p[0]; }), zs = P.map(function (p) { return p[1]; }); H.push({ P: P, s: s > 0 ? 1 : -1, b: [Math.min.apply(0, xs), Math.min.apply(0, zs), Math.max.apply(0, xs), Math.max.apply(0, zs)] }); }); });
    function vert(p) { V.push(Math.round(p[0]), Math.round(p[1]), Math.round(p[2]), p[3], p[4], p[5]); return base + V.length / 6 - 1; }
    for (i = 0; i < X.length; i += 3) {
      var a = X[i] * 6, b = X[i + 1] * 6, c = X[i + 2] * 6, x0 = Math.min(D[a], D[b], D[c]), x1 = Math.max(D[a], D[b], D[c]), z0 = Math.min(D[a + 2], D[b + 2], D[c + 2]), z1 = Math.max(D[a + 2], D[b + 2], D[c + 2]), R = null;
      for (j = 0; j < H.length; j++) { var h = H[j]; if (x1 <= h.b[0] || x0 >= h.b[2] || z1 <= h.b[1] || z0 >= h.b[3]) continue; if (!R) R = [[a, b, c].map(function (o) { return [D[o], D[o + 1], D[o + 2], D[o + 3], D[o + 4], D[o + 5]]; })]; var W = []; R.forEach(function (P) { less(P, h.P, h.s, W); }); R = W; }
      if (!R) { N.push(X[i], X[i + 1], X[i + 2]); continue; } R.forEach(function (P) { var I = P.map(vert); for (var k = 1; k + 1 < I.length; k++) N.push(I[0], I[k], I[k + 1]); });
    }
    // the floor of those whose middle is in this tile
    L.forEach(function (c) { if (C.at(c.x, c.z) !== t) return; var MT = RP.Parks ? RP.Parks.MAT : {}, bal = MT.ballast ? MT.ballast[0] : 11, bed = MT.bed ? MT.bed[0] : 11; c.F.forEach(function (f) {
      var p = f.slice(1), u = [p[1][0] - p[0][0], p[1][2] - p[0][2], p[1][1] - p[0][1]], v = [p[2][0] - p[0][0], p[2][2] - p[0][2], p[2][1] - p[0][1]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]), up = n[1] > 0 ? 1 : -1, w = n.map(function (e) { return Math.round(e / l * up * 127); });
      var K = (f[0] === 'b' ? bal : f[0] === 'd' ? bed : KIND[f[0]]) * 256, I = p.map(function (e) { return vert([(e[0] - mx) * 64, e[2] * 64, (e[1] - mz) * 64, K, (w[0] & 255) | (w[1] & 255) << 8, w[2] & 255]); }); N.push(I[0], up > 0 ? I[1] : I[2], up > 0 ? I[2] : I[1]);
    }); });
    var n = base + V.length / 6, buf = new ArrayBuffer(n * 12), all = new Int16Array(buf); all.set(D); all.set(V, D.length); var bb = g.boundingBox.clone(); L.forEach(function (c) { bb.expandByPoint(new T.Vector3(c.b[0] - mx, -9, c.b[1] - mz)); bb.expandByPoint(new T.Vector3(c.b[2] - mx, 0, c.b[3] - mz)); });
    var m = RP.Ground.ground({ v: buf, i: n > 65535 ? new Uint32Array(N) : new Uint16Array(N), n: n }, bb); t.ground.geometry = m.geometry; g.dispose();
    // what the ground is there
    for (var z = Math.max(0, (BIG[1] - t.z0) * 2 | 0); z < 512; z++) for (var x = 0; x < 512; x++) { var wx = t.x0 + (x + 0.5) / 2, wz = t.z0 + (z + 0.5) / 2; for (j = 0; j < L.length; j++) { var B = L[j].b; if (wx < B[0] || wx > B[2] || wz < B[1] || wz > B[3]) continue; if (t.kinds[z * 512 + x] !== 254 && deep(L[j], wx, wz) !== null) t.kinds[z * 512 + x] = 11; } }
  }
  C.on('tile', cut);

  // ------------------------------------------------------------------ the walls, one model a hole
  function rot(e) { return { yaw: Math.atan2(-e.dz, e.dx) }; }
  function sides(c) { return c.S.map(function (p, i) { var q = c.S[(i + 1) % c.S.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); dx /= l; dz /= l; return { x: p[0], z: p[1], dx: dx, dz: dz, l: l, k: p[2], nx: -dz, nz: dx }; }); }   // (n: into the hole)
  CUTS.forEach(function (c) {
    var lay = mk.scan(c.scan), k = 1 / RP.Scans.size(c.scan), col = c.scan === 'stone' ? STO : CON, X = c.x, Z = c.z, lo = c.y - 1.2;
    mk.def('rail' + c.id, [0, 1].map(function (d) { return function (g) {
      sides(c).forEach(function (e) {
        function P(u, o, y) { return [e.x + e.dx * u + e.nx * o - X, y - TOP, e.z + e.dz * u + e.nz * o - Z]; }
        function wall(u0, u1, y0, y1, o, cc) { S.panel(g, P(u0, o, y0), P(u1, o, y0), P(u1, o, y1), P(u0, o, y1), cc, 'stone', lay, [u0 * k, y0 * k, u1 * k, y1 * k]); }
        function block(u, o, w, y0, y1, dd, cc, m, no) { var p = P(u, o, (y0 + y1) / 2); box(g, p[0], p[1], p[2], w, y1 - y0, dd, cc, m || 'stone', Object.assign(rot(e), no ? { skip: no } : {})); }
        var i, n, u, w;
        if (e.k === 'gate') return;
        if (e.k !== 'road') {
          n = Math.max(1, Math.round(e.l / 6)); for (i = 0; i < n; i++) { wall(e.l * i / n, e.l * (i + 1) / n, lo, TOP, 0.03, sc(col, 0.84 + 0.2 * ((i * 7 + c.S.length * 3) % 5) / 5)); if (i && !d) block(e.l * i / n, 0.1, 0.5, lo, TOP - 0.3, 0.2, sc(col, 0.8), null, 'b'); }
        } else {   // a street on its bridge: ends of wall, a girder, columns, and the dark under it
          var a = Math.min(2.4, e.l * 0.16), Rr = 5.5; [[0, a], [e.l - a, e.l]].forEach(function (q) { wall(q[0], q[1], lo, TOP, 0.03, sc(col, 0.9)); });
          block(e.l / 2, -0.12, e.l - a * 2, -1.35, TOP - 0.12, 0.3, GIRD, 'paint'); block(e.l / 2, 0.06, e.l - a * 2, -1.38, -1.28, 0.34, sc(GIRD, 0.8), 'paint'); if (!d) for (u = a + 0.8; u < e.l - a; u += 1.6) block(u, 0.05, 0.05, -1.28, 0, 0.12, sc(GIRD, 0.9), 'paint', 'tb');
          n = Math.max(0, Math.round((e.l - a * 2) / 8) - 1); for (i = 1; i <= n; i++) { u = a + (e.l - a * 2) * i / (n + 1); block(u, -0.5, 0.42, lo, -1.35, 0.42, sc(GIRD, 0.75), 'paint', 'tb'); }
          S.panel(g, P(a, -Rr, lo), P(e.l - a, -Rr, lo), P(e.l - a, -Rr, TOP - 0.3), P(a, -Rr, TOP - 0.3), BLK, 'dull'); S.panel(g, P(a, 0, c.y - 0.03), P(e.l - a, 0, c.y - 0.03), P(e.l - a, -Rr, c.y - 0.03), P(a, -Rr, c.y - 0.03), sc(BLK, 0.6), 'dull'); S.panel(g, P(e.l - a, 0, -1.2), P(a, 0, -1.2), P(a, -Rr, -1.2), P(e.l - a, -Rr, -1.2), BLK, 'dull');
          S.panel(g, P(a, 0, lo), P(a, -Rr, lo), P(a, -Rr, TOP - 0.3), P(a, 0, TOP - 0.3), sc(col, 0.12), 'dull'); S.panel(g, P(e.l - a, -Rr, lo), P(e.l - a, 0, lo), P(e.l - a, 0, TOP - 0.3), P(e.l - a, -Rr, TOP - 0.3), sc(col, 0.12), 'dull');
        }
        if (e.k !== 'house') { block(e.l / 2, -0.18, e.l + 0.36, TOP - 0.15, TOP + 0.98, 0.34, sc(col, 0.86)); block(e.l / 2, -0.18, e.l + 0.4, TOP + 0.96, TOP + 1.07, 0.42, sc(col, 0.96)); }
      });
    }; }), [70, 700], { rad: c.r + 4, cy: -3, cast: 1 });
  });
  var TIE = Y.rgb('#4a4038'), RAIL = Y.rgb('#6d5f55');
  mk.def('cuttrack', [0, 1, 2].map(function (d) { return function (g) {   // six metres of it, along x
    if (d < 2) for (var i = 0; i < (d ? 6 : 10); i++) box(g, -2.7 + i * (d ? 1.08 : 0.6), 0.03, 0, d ? 0.3 : 0.23, 0.1, 2.55, TIE, 'wood', { skip: d ? 'blrfk' : 'b' }); else box(g, 0, 0.04, 0, 6, 0.05, 2.4, sc(TIE, 0.9), 'dull', { skip: 'blrfk' });
    [-0.7175, 0.7175].forEach(function (z) { box(g, 0, 0.14, z, 6.02, 0.15, 0.075, sc(RAIL, 0.6), 'dull', { skip: 'blr' }); if (d < 2) box(g, 0, 0.217, z, 6.02, 0.006, 0.05, mk.STEEL, 'galv', { skip: 'blrfk' }); });
  }; }), [16, 45, 420], { rad: 3.4, cy: 0.1, cast: -1 });
  mk.def('ties', [function (g) { for (var j = 0; j < 3; j++) for (var i = 0; i < 4 - j; i++) box(g, (i - (3 - j) / 2) * 0.27, 0.09 + j * 0.18, j * 0.05, 0.23, 0.17, 2.55, sc(TIE, 0.8 + 0.1 * ((i + j * 2) % 4)), 'wood'); }], [90], { rad: 1.5, cy: 0.3, cast: 0 }, { hx: 0.55, hz: 1.28, h: 0.5, mat: 'wood' });
  mk.def('cutsignal', [0, 1].map(function (d) { return function (g) {   // it looks along +z
    var n = d ? 4 : 8; box(g, 0, 0.2, 0, 0.6, 0.4, 0.6, CON, 'stone'); bar(g, [0, 0.3, 0], [0, 4.6, 0], 0.07, n, mk.GALV, 'galv'); box(g, 0, 4.3, 0.12, 0.52, 1.25, 0.1, BLK, 'dull'); [4.68, 4.3, 3.92].forEach(function (y, i) { box(g, 0, y, 0.19, 0.17, 0.17, 0.03, i === 2 ? [1, 0.05, 0.03] : [0.02, 0.022, 0.02], i === 2 ? 'glow' : 'glass'); if (!d) box(g, 0, y + 0.13, 0.27, 0.24, 0.02, 0.22, BLK, 'dull'); });
    if (!d) { [-0.2, 0.2].forEach(function (x) { bar(g, [x, 0.4, -0.35], [x, 3.6, -0.1], 0.015, 4, mk.GALV, 'galv'); }); for (var i = 0; i < 10; i++) bar(g, [-0.2, 0.6 + i * 0.31, -0.335 + i * 0.024], [0.2, 0.6 + i * 0.31, -0.335 + i * 0.024], 0.01, 4, mk.GALV, 'galv'); }
  }; }), [40, 380], { rad: 2.6, cy: 2.4, cast: 0 }, { hx: 0.3, hz: 0.3, h: 4.6 });
  mk.def('cutrelay', [0, 1].map(function (d) { return function (g) {
    box(g, 0, 0.15, 0, 1.9, 0.3, 1.1, CON, 'stone'); box(g, 0, 1.2, 0, 1.7, 1.8, 0.9, mk.GALV, 'galv'); box(g, 0, 2.13, 0, 1.84, 0.07, 1.04, sc(mk.GALV, 0.8), 'galv'); if (d) return; box(g, 0, 1.2, 0.455, 0.015, 1.7, 0.012, BLK, 'dull'); [-0.12, 0.12].forEach(function (x) { box(g, x, 1.2, 0.47, 0.03, 0.22, 0.03, mk.DARK, 'dull'); }); [-0.45, 0.45].forEach(function (x) { for (var i = 0; i < 5; i++) box(g, x, 1.7 + i * 0.05, 0.456, 0.4, 0.018, 0.012, mk.DARK, 'dull'); });
  }; }), [40, 260], { rad: 1.5, cy: 1.1, cast: 0 }, { hx: 0.9, hz: 0.5, h: 2.15, cover: true });
  mk.def('raillad', [0, 1].map(function (d) { return function (g) {   // out of the wall at +z, its foot at y = 0, nine metres of it (it goes into the ground)
    [-0.21, 0.21].forEach(function (x) { bar(g, [x, 0, 0.16], [x, 9.9, 0.16], 0.022, d ? 3 : 6, mk.GALV, 'galv'); }); for (var i = 0; i < 32; i += d ? 2 : 1) bar(g, [-0.21, 0.16 + i * 0.31, 0.16], [0.21, 0.16 + i * 0.31, 0.16], 0.014, d ? 3 : 5, mk.GALV, 'galv'); if (!d) for (i = 0; i < 4; i++) [-0.21, 0.21].forEach(function (x) { bar(g, [x, 1.4 + i * 2.5, 0], [x, 1.4 + i * 2.5, 0.16], 0.014, 4, mk.GALV, 'galv'); });
  }; }), [30, 160], { rad: 5.2, cy: 5, cast: -1 });

  // ------------------------------------------------------------------ what stands in it and round it
  CUTS.forEach(function (c) {
    RP.Sets.define('rail' + c.id, { x: c.x, z: c.z, yaw: 0, y: TOP, r: c.r, area: c.S.map(function (p) { return [p[0] - c.x, p[1] - c.z]; }), clear: c.S.map(function (p) { return [p[0] - c.x, p[1] - c.z]; }), spots: {},
      build: function (L) {
        var X = c.x, Z = c.z; L.add('rail' + c.id, 0, 0, 0, { solid: false });
        c.T.forEach(function (q) { var i, over = 0; for (i = 0; i + 1 < q.length; i++) { var a = q[i], b = q[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), u = 3 - over; for (; u < l + 3; u += 6) L.add('cuttrack', a[0] + (b[0] - a[0]) * u / l - X, a[1] + (b[1] - a[1]) * u / l - Z, yaw, { y: c.y + 0.03 - TOP, solid: false }); over = l + 3 - u; } });
        sides(c).forEach(function (e) {
          if (e.k === 'house') return; var yaw = Math.atan2(-e.dz, e.dx), gate = e.k === 'gate', g0 = 1e9, g1 = 1e9; function pt(u, o) { return [e.x + e.dx * u + e.nx * o - X, e.z + e.dz * u + e.nz * o - Z]; }
          if (gate) { var m = pt(e.l / 2 + 0.5, -0.2); L.net('link', m[0], 0, m[1], yaw, e.l - 1.1, 2.4); L.solid({ x: m[0], z: m[1], yaw: yaw, hx: (e.l - 1.1) / 2, hz: 0.06, y1: 2.4, mat: 'metal', see: true }); [1, 0].forEach(function (s) { var p = pt(s ? 1.05 : e.l, -0.2); L.add('post', p[0], p[1], yaw, { solid: false }); }); return; }   // (a gate across the ramp, and room to walk past it)
          if (Math.abs((c.L[0] - e.x) * e.nx + (c.L[1] - e.z) * e.nz) < 0.1) { var at = (c.L[0] - e.x) * e.dx + (c.L[1] - e.z) * e.dz; if (at > 0 && at < e.l) { g0 = at - 0.75; g1 = at + 0.75; } }
          var p = pt(e.l / 2, -0.18); L.solid({ x: p[0], z: p[1], yaw: yaw, hx: e.l / 2 + 0.18, hz: 0.17, y0: -1, y1: 1.07, mat: 'stone', cover: true });
          [[0, Math.min(e.l, g0)], [g1, e.l]].forEach(function (q) { var w = q[1] - q[0]; if (w < 0.2) return; var n = Math.max(1, Math.round(w / 3)), i; for (i = 0; i < n; i++) { p = pt(q[0] + w * (i + 0.5) / n, -0.18); L.net('link', p[0], 1.07, p[1], yaw, w / n, 1.75); } for (i = 0; i <= n; i++) { p = pt(q[0] + w * i / n, -0.18); L.add('post', p[0], p[1], yaw, { y: 1.05, sy: 0.72, solid: false }); }
            p = pt((q[0] + q[1]) / 2, -0.18); L.solid({ x: p[0], z: p[1], yaw: yaw, hx: w / 2, hz: 0.05, y0: 1.07, y1: 2.85, mat: 'metal', see: true }); });
        });
        L.add('raillad', c.L[0] - X, c.L[1] - Z, c.L[2], { y: C_y(c) - TOP, solid: false });
        // the bed under each track, black with brake dust; a service road; what a railway leaves beside its line
        c.T.forEach(function (q) { for (var i = 0; i + 1 < q.length; i++) { var a = q[i], b = q[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), j, n = Math.ceil(l / 4); for (j = 0; j < n; j++) { var x = a[0] + (b[0] - a[0]) * (j + 0.5) / n, z = a[1] + (b[1] - a[1]) * (j + 0.5) / n; if (O.at(x, z) === c) L.slab('patchy', x - X, z - Z, 3.5, l / n + 0.3, Math.atan2(b[0] - a[0], b[1] - a[1]), { c: '#4d4741', y: c.y - TOP + 0.02 }); } } });
        (c.R || []).forEach(function (e) { var dx = e[2] - e[0], dz = e[3] - e[1]; L.slab('asphalt', (e[0] + e[2]) / 2 - X, (e[1] + e[3]) / 2 - Z, 3.6, Math.hypot(dx, dz) + 0.6, Math.atan2(dx, dz), { c: '#6a6a68', y: c.y - TOP + 0.03 }); });
        (c.G || []).forEach(function (e) { var y = deep(c, e[1], e[2]); L.add(e[0], e[1] - X, e[2] - Z, e[3], { y: y - TOP, tint: e[4] }); });
        // weeds and brush over the banks
        c.F.forEach(function (f, q) {
          if (f[0] !== 'd' && f[0] !== 'g') return; var a = f[1], b = f[2], e = f[3], A = Math.abs((b[0] - a[0]) * (e[1] - a[1]) - (e[0] - a[0]) * (b[1] - a[1])) / 2, n = Math.round(A / (f[0] === 'd' ? 9 : 26)), i;
          for (i = 0; i < n; i++) { var u = Math.sqrt(L.rnd()), v = L.rnd(), p = 1 - u, r = u * (1 - v), w = u * v, k = 0.35 + 0.75 * L.rnd() * L.rnd(); L.add('bush', a[0] * p + b[0] * r + e[0] * w - X, a[1] * p + b[1] * r + e[1] * w - Z, L.rnd() * 6, { y: a[2] * p + b[2] * r + e[2] * w - TOP - 0.12, s: k, sy: k * (0.8 + 0.6 * L.rnd()), solid: false }); }
        });
        c.W.forEach(function (w, i) { var y = deep(c, w[0], w[1]); if (y !== null) L.add('bush', w[0] - X, w[1] - Z, i * 1.7, { y: y - TOP - 0.1, s: 0.8 + 0.5 * (i * 0.37 % 1), solid: false }); });
      } });
  });
  function C_y(c) { return deep(c, c.L[0] + Math.sin(c.L[2]) * 0.6, c.L[1] + Math.cos(c.L[2]) * 0.6); }

  // ------------------------------------------------------------------ the ladders, the water
  var lid = null, inn = false;
  RP.sys.add('railcut', { order: 13,
    init: function () {
      CUTS.forEach(function (c) {
        var y0 = C_y(c), yaw = c.L[2], e = { k: 'rail' + c.id, x: c.L[0], z: c.L[1], yaw: yaw, s: 1, v: 1, X: { x: Math.cos(yaw), z: -Math.sin(yaw) }, N: { x: Math.sin(yaw), z: Math.cos(yaw) }, Y: [1e6], boxes: [], edge: TOP + 1.07, roof: TOP }; e.up = e.down = { e: e, u: 0, o: 0.16, y0: y0, y1: y0 + 9.9, step: 0.31, roof: true }; c.lad = e;   // (escape.js; Y: nobody of the guards follows by it)
      });
      var P = [], X = []; function tri(a, b, d) { var n = P.length / 3; [a, b, d].forEach(function (p) { P.push(p[0], -0.4, p[1]); }); if ((b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]) > 0) X.push(n, n + 2, n + 1); else X.push(n, n + 1, n + 2); }
      CUTS.forEach(function (c) { c.F.forEach(function (f) { tri(f[1], f[2], f[3]); }); sides(c).forEach(function (e) { if (e.k !== 'road') return; var a = [e.x, e.z], b = [e.x + e.dx * e.l, e.z + e.dz * e.l], r = -5.6, d = [b[0] + e.nx * r, b[1] + e.nz * r], h = [a[0] + e.nx * r, a[1] + e.nz * r]; tri(a, b, d); tri(a, d, h); }); });
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(X); lid = new T.Mesh(g, new T.MeshBasicMaterial({ colorWrite: false })); lid.name = 'rail lid'; lid.renderOrder = 1.5; lid.matrixAutoUpdate = false; RP.R.scene.add(lid);
    },
    clear: function () { if (inn) { inn = false; RP.W.water = C.SEA; } },
    step: function () { var p = RP.G.player, c = p && p.pos && O.at(p.pos.x, p.pos.z), i, e; if (p && RP.Escape && p.pos.x > BIG[0] && p.pos.x < BIG[2]) for (i = 0; i < CUTS.length; i++) { e = CUTS[i].lad; if (Math.abs(e.x - p.pos.x) < 9 && Math.abs(e.z - p.pos.z) < 9 && RP.Escape.list.indexOf(e) < 0) RP.Escape.list.push(e); }
      if (!!c === inn) return; inn = !!c; RP.W.water = inn ? -1e9 : C.SEA; },
    frame: function () { var p = RP.R.camera.position; if (lid) lid.visible = Math.abs(p.x + 985) < 900 && Math.abs(p.z - 350) < 1300; if (RP.Sea && RP.Sea.mesh) { var under = p.y < -0.5 && !!O.at(p.x, p.z); if (under !== O.under) { O.under = under; RP.Sea.mesh.visible = !under; } } }
  });
})();
