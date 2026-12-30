/*
 * Fulton and Front Street in the Seaport, where nobody drives: Belgian block from house to house with a slab sidewalk along the shops (the City's ground has one pale
 * plaza there), tables, planters, benches and lamps, and strings of bulbs from front to front. A "park" (parks.js) without a file, like Rockefeller Plaza (plaza.js).
 * The outline is what is left between the houses, 2.6 m off their walls (shapely over the City's 3D model). The houses are fidi.js and downtownrows.js.
 */
(function () {
  'use strict';
  var K = RP.Parks, L = RP.Landmarks, V = RP.Villages, PI = Math.PI, Y = 0.15, B = [1364, 5630, 1492, 5770]; if (!K) return;
  var STREET = [1378.2, 5668.2, 1370.6, 5687.4, 1392.4, 5700.4, 1393.5, 5703.5, 1368, 5766, 1382.6, 5753.4, 1400, 5707, 1403.1, 5705.8, 1471.8, 5740, 1473, 5742.8, 1470, 5750, 1484, 5753, 1489, 5729, 1482.5, 5729.6, 1432.2, 5701.8, 1429.3, 5698.4, 1428.1, 5691.6, 1429, 5688.4, 1457.4, 5633, 1451.2, 5632, 1424, 5686.6, 1420.8, 5688.6, 1383, 5668.9];
  // along Fulton Street: u metres from Water Street towards the river, v across, plus towards the Battery
  var U = [0.8877, 0.4604], A = [1381, 5682.4], W = Math.atan2(-U[1], U[0]); function at(u, v) { return [A[0] + U[0] * u - U[1] * v, A[1] + U[1] * u + U[0] * v]; }
  // ... and along Front Street, from Beekman Street to Fulton Street
  var F = [-0.46, 0.888]; function fr(u, v) { return [1454.6 + F[0] * u - F[1] * v, 5634 + F[1] * u + F[0] * v]; }
  function cm(q) { return q.map(function (v, i) { return Math.round((v - B[i & 1]) * 100); }); }
  // strings of bulbs: [from, to], ends on the walls
  var WIRES = [];
  [[4, -11.4, 11], [15, -11.4, 11], [26, -11.4, 11.6], [37, -11.4, 11.6]].forEach(function (w, i) { WIRES.push([at(w[0], w[1]), at(w[0] + (i % 2 ? 7 : -3), w[2])]); });
  K.add('fultonSt', {
    box: B, near: 170, bench: 'bench', J: { b: B, l: [], t: [], e: [], p: {}, n: [], r: [], s: [], g: [['setts', 1.5, cm(STREET)]] },
    things: function (S, p, lit) {
      [[13, 7.4], [32, -7.6], [50, 7.4], [70, -7], [90, 7]].forEach(function (v) { var q = at(v[0], v[1]); K.lampAt(S, p, lit, q[0], q[1], 0); }); [[20, 2.1], [44, -2.1]].forEach(function (v) { var q = fr(v[0], v[1]); K.lampAt(S, p, lit, q[0], q[1], 0); });
      function put(m, q, w, sc, sol) { var y = p.y(q[0], q[1]); S.add(m, q[0], y, q[1], w, sc || 1); if (sol) K.solid(p, { x: q[0], z: q[1], hx: sol[0], hz: sol[1], y0: y, y1: y + sol[2], yaw: w, mat: sol[3] || 'stone' }); }
      function pot(q, n) { put('planter' + n % 3, q, W, 1, [0.6, 0.6, 0.8]); var y = p.y(q[0], q[1]) + 0.5; S.add('box', q[0], y, q[1], n, 0.7); for (var j = 0; j < 4; j++) S.add(['bedRed', 'bedWhite', 'bedPink', 'bedYellow'][n % 4], q[0] + Math.sin(j * PI / 2 + 0.6) * 0.27, y, q[1] + Math.cos(j * PI / 2 + 0.6) * 0.27, j); }
      var i, q; for (i = -8; i <= 8; i += 1.9) { put('pkbollard', at(-3, i), 0, 1, [0.12, 0.12, 0.9, 'metal']); } [-2, 0, 2].forEach(function (v) { put('pkbollard', fr(1, v), 0, 1, [0.12, 0.12, 0.9, 'metal']); });
      // the middle: benches back to back between planters, with room to walk through
      [6, 22, 62, 78].forEach(function (u, j) {
        [-3.4, 3.4].forEach(function (d, e) { pot(at(u + d, 0), j * 2 + e); });
        [-1, 1].forEach(function (s) { var b = at(u, s * 0.5), w = W + (s > 0 ? 0 : PI); put('bench', b, w, 1, [1.0, 0.27, 0.6, 'wood']); p.seats.push([b[0], p.y(b[0], b[1]), b[1], w]); });
      });
      // tables under parasols, in front of Schermerhorn Row and along the north side
      var T = []; for (i = 0; i < 9; i++) { T.push(at(30 + i * 6.2, 5.6)); if (i < 5) T.push(at(9 + i * 6.2, -6.1)); if (i > 2) T.push(at(28 + i * 6.2, -6.4)); } K.umb(p, S, T.filter(function (v, n) { return n % 3 !== 1; }), [0.09, 0.17, 0.3]); T.filter(function (v, n) { return n % 3 === 1; }).forEach(function (v, n) { put('pkset' + (1 + n % 2), v, n * 1.3, 1, [0.35, 0.35, 0.74, 'metal']); });
      for (i = 0; i < 4; i++) { q = fr(12 + i * 13, i % 2 ? 1.9 : -1.9); pot(q, i); }
    },
    build: [function (k) {   // the strings, a bulb every metre
      WIRES.forEach(function (w) {
        var a = w[0], b = w[1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 1.1), P = [], i; for (i = 0; i <= n; i++) { var t = i / n; P.push([a[0] + (b[0] - a[0]) * t, 6.6 - 4 * t * (1 - t) * 1.1, a[1] + (b[1] - a[1]) * t]); }
        k.tube(P.filter(function (v, i) { return i % 3 === 0 || i === n; }), 0.018, 3, 'vIron'); P.forEach(function (v, i) { if (i && i < n) k.lathe(v[0], v[2], [[0.02, v[1] - 0.02], [0.075, v[1] - 0.12], [0.001, v[1] - 0.22]], 5, 'pkGlow'); });
      });
    }, function (k) {   // an anchor on a granite block, where the two streets meet
      var q = at(48, 0), y = Y + 0.7, s = 'vIron'; k.at(q[0], q[1], W + PI / 2); k.box(0, 0, 3.4, 1.5, 0, Y + 0.7, 'pkGranite', { plain: true }); k.solid2(0, 0, 1.7, 0.75, 0, Y + 0.7);
      k.tube([[0, y + 0.25, 0], [0, y + 3.0, -0.1]], 0.13, 8, s); k.tube([[-1.15, y + 2.55, -0.1], [1.15, y + 2.55, -0.1]], 0.09, 6, s); var a = [], r, i; for (i = -6; i <= 6; i++) { r = i / 6 * 1.15; a.push([Math.sin(r) * 1.45, y + 1.7 - Math.cos(r) * 1.45, 0]); } k.tube(a, 0.13, 6, s);
      [-1, 1].forEach(function (e) { var x = Math.sin(1.15) * 1.45 * e, z = y + 1.7 - Math.cos(1.15) * 1.45; k.prism([x - 0.3, -0.12, x + 0.3, -0.12, x + 0.3, 0.12, x - 0.3, 0.12], z - 0.25, z + 0.35, s, { plain: true }); }); a = []; for (i = 0; i <= 10; i++) a.push([Math.cos(i / 10 * 2 * PI) * 0.27, y + 3.25 + Math.sin(i / 10 * 2 * PI) * 0.27, -0.1]); k.tube(a, 0.05, 5, s); k.solid2(0, 0, 1.4, 0.2, 0, y + 2); k.at();
    }]
  });

  // ------------------------------------------------------------------ the two buildings of the 1980s at its corner, their street floors open for shops (shopfront.js)
  L.plans({ bogardus: { c: [1419.2, 5678.9], l: [[0, 15.5, [-215, -153, -162, -125, -203, -45, 22, 67, 89, -64, 28, -98, -5, -38, -134, -106, -99, -177, -180, -220]]] } });
  function sides(P, ok) { P = L.wound(P); var o = [], n = P.length / 2, i; for (i = 0; i < n; i++) { var e = V.side(P, i), dx = e[1][0] - e[0][0], dz = e[1][1] - e[0][1], l = Math.hypot(dx, dz); if (l > 10 && ok(-dz / l, dx / l)) o.push({ i: i, a: e[0], b: e[1], l: l, n: Math.round(l / 3.3) }); } return o; }
  var MP = L.kin && L.D ? L.D.fultonMarket.l[0][2] : null;
  // steel and glass in the manner of the cast iron of old: four storeys, nearly all window
  var BP = L.D.bogardus.l[0][2], BF = sides(BP, function (x, z) { return x * 0.888 + z * 0.46 > 0.7 || z * 0.888 - x * 0.46 > 0.7; }).map(function (s) { return { a: s.a, b: s.b, H: 15.5, st: 4, g: 4.8, n: s.n, t: 's', c: 'grey', d: 1, e: 0.42 }; });
  var MF = sides(MP, function () { return true; }); V.GRAND = (V.GRAND || []).concat(BF);   // (not the market: the shared shop windows put a ballroom behind its glass)
  L.town('bogardus', { near: 80, shell: function (k) { V.body(k, BP, 15.5, { fronts: BF.length ? sides(BP, function (x, z) { return x * 0.888 + z * 0.46 > 0.7 || z * 0.888 - x * 0.46 > 0.7; }).map(function (s) { return s.i; }) : [], par: 0.45, s: 'vRear' }); BF.forEach(function (f) { V.iron(k, f, false); }); k.at(); }, detail: [function (k) { BF.forEach(function (f) { V.iron(k, f, true); }); k.at(); }] });
  L.style('fmBr', { wall: '#76493d' }, 'dRed'); L.style('fmBrP', { kind: 0 }, 'fmBr'); L.style('fmTin', { kind: 0, tex: 'stucco', wall: '#747b80', jw: 0.6, jh: 0, rough: 0.5 }); L.style('fmTinD', { kind: 0, tex: 'stucco', wall: '#5e6466', jw: 0, jh: 0 }); L.style('fmGbl', { kind: 0, tex: 'stucco', wall: '#2f383a', jw: 1.1, jh: 0, rough: 0.3 }); L.style('fmGl', { kind: 1, bay: 2.2, fh: 2.8, w: 2.05, h: 2.6, sill: 0.1, n: 1, dep: 0.05, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#343c3d', mu: '#3f484a', gl: '#8b9ba0', f0: 0.16, bl: 0, lit: 2, e: 0 });
  L.town('fultonMarket', {   // 1983, a brick market in the manner of the older ones here, a tin canopy all round
    near: 110, shell: function (k) {
      var by = {}; MF.forEach(function (s) { by[s.i] = s; }); var FL = L.D.fultonMarket.l, M1 = L.wound(FL[1][2]), M2 = L.wound(FL[2][2]), cx = 0, cz = 0, n = M2.length / 2; k.prism(MP, 0, 5.2, 'idarkG', { each: function (i) { return by[i] ? { n: by[i].n, e: 0.4, fl: 1, t: 0.6 } : { n: 1, e: 0.4, fl: 1, t: 0.6 }; } }); k.prism(MP, 5.2, 6, 'fmBrP', { plain: true }); k.cap(MP, 6, 'gravel'); k.hull(MP, 0, 14);
      k.prism(M1, 6, 11.8, 'fmBr', { fl: 1 }); k.cap(M1, 11.8, 'gravel'); k.cornice(M1, 11.5, [[0, 0], [0.15, 0.05], [0.15, 0.3], [0, 0.35]], 'dBrownA'); k.prism(L.grow(M2, -1.2), 11.8, 14.6, 'fmGl', { fl: 1, e: 0 });   // over the brick a dark glass storey, then a wide pale tin roof with a gable in every side: the skyline photo of 2024
      M2.forEach(function (v, i) { if (i % 2) cz += v / n; else cx += v / n; }); var R = L.grow(M2, 0.7), up = function (i, q) { i = (i + n) % n; return [R[i * 2] + (cx - R[i * 2]) * q, 14.4 + 8 * q / 0.62, R[i * 2 + 1] + (cz - R[i * 2 + 1]) * q]; }, tp = [];
      for (var e = 0; e < n; e++) { k.poly([up(e, 0), up(e, 0.62), up(e + 1, 0.62), up(e + 1, 0)], 'fmTin'); tp.push(up(e, 0.62)[0], up(e, 0.62)[2]); } k.cap(tp, 22.4, 'fmTin'); k.cap(R, 14.4, 'fmTinD', { down: true });
      for (e = 0; e < n; e++) { var a = up(e, 0), b = up(e + 1, 0), l = Math.hypot(b[0] - a[0], b[2] - a[2]), m = l > 40 ? 3 : l > 24 ? 2 : l > 11 ? 1 : 0; for (var g = 0; g < m; g++) { var t = (g + 0.5) / m, h = 4.4 / l, P3 = function (u, o, y) { return [a[0] + (b[0] - a[0]) * u + (b[2] - a[2]) / l * o, y, a[2] + (b[2] - a[2]) * u - (b[0] - a[0]) / l * o]; }, A = P3(t - h, 0.25, 14.4), B = P3(t + h, 0.25, 14.4), C = P3(t, 0.25, 17.4), Z = P3(t, -8, 17.4); k.poly([A, C, B], 'fmGbl'); k.poly([B, C, A], 'fmGbl'); k.poly([A, Z, C], 'fmTin'); k.poly([C, Z, B], 'fmTin'); } }
      k.at(cx, cz, 0.45); [[-5, 0, 6, 3, 1.4], [4, 3, 3, 3, 2], [3, -4, 5, 2, 1.1]].forEach(function (a) { k.box(a[0], a[1], a[2], a[3], 22.4, 22.4 + a[4], 'dSilver'); }); k.at(); k.cornice(MP, 4.6, [[0, 0], [3.4, 0.0], [3.4, 0.3], [0, 1.1]], 'slate');
      MF.forEach(function (s) { V.front(k, s.a, s.b); var m = Math.round(s.l / 6), i; for (i = 0; i <= m; i++) { k.lathe(i * s.l / m, 3.1, [[0.12, 0.15], [0.09, 4.6]], 6, 'dRail'); k.solid2(i * s.l / m, 3.1, 0.12, 0.12, 0, 4.4); } if (s.i === MF[0].i || s.l > 50) k.letters('FULTON MARKET', s.l / 2, 4.95, 3.3, 1.1, 'dCream', { r: 0.5 }); }); k.at();
    },
    detail: MF.map(function (s) { return function (k) { V.front(k, s.a, s.b); for (var i = 0; i <= s.n; i++) V.half(k, 0.4 + i * (s.l - 0.8) / s.n, 0.16, 0.12, 4.5, 'idarkP', { cor: true, cap: 0.4, foot: 0.4 }); V.slab(k, 0, s.l, 4.5, 5.2, 0.18, 'idarkP', { under: true }); k.at(); }; })
  });
})();
