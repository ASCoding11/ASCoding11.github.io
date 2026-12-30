/*
 * Governors Island, off the Battery: what the ferry, the Battery's railing and the Brooklyn Heights side look at. Castle Williams, Fort Jay on its hill, the long
 * barracks of Liggett Hall, the officers' houses, the hills of the new park, and 1,500 trees where the laser scan found them. The boats turn round before they get
 * there (the world ends at z 7168), so nothing here is closer than 330 m: no doors, nothing solid, nothing for close by.
 * governors-data.js and assets/landmarks/governors.png come from tools/landmarks/governors.py.
 */
(function () {
  'use strict';
  var T = THREE, L = RP.Landmarks, S = L.style, G = RP.GovernorsData, PI = Math.PI; if (!G) return;
  function raw(s, A) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new A(u.buffer); }
  // (most of the island is empty at night: few windows are lit)
  S('gvBrick', { kind: 1, tex: 'brick', wall: '#7d4a3b', bay: 3.3, fh: 3.7, w: 1.15, h: 2.0, sill: 0.9, px: 2, py: 2, mu: '#dedace', e: 0, lit: 0.12, bn: 0 }); S('gvWood', { tex: 'stucco', wall: '#cdbd84', bay: 2.7, fh: 3.4, w: 1, h: 1.8, mu: '#f0ece0', lit: 0.1 }, 'gvBrick');
  S('gvShed', { tex: 'stucco', wall: '#a9a69c', bay: 6, fh: 5, w: 3, h: 1.4, sill: 2.6, mu: '#5c5f5e', lit: 0.1 }, 'gvBrick'); S('gvFlat', { tex: 'brick', wall: '#8f6a50', bay: 3.6, fh: 2.9, w: 1.8, h: 1.4, lit: 0 }, 'gvBrick');
  S('gvCastle', { kind: 1, tex: 'stone', wall: '#96705f', jw: 1.3, jh: 0.6, bay: 4.7, fh: 4.7, w: 1.25, h: 1.35, sill: 1.6, px: 1, py: 1, mu: '#2b2220', dep: 0.6, e: 0, bl: 0, lit: 0.05 }); S('gvCastleP', { kind: 0 }, 'gvCastle');
  S('gvSlate', { kind: 0, tex: 'stucco', wall: '#5f666c', rough: 0.75 }); S('gvDark', { wall: '#4b4a48' }, 'gvSlate'); S('gvPale', { wall: '#a3a5a3' }, 'gvSlate'); S('gvTin', { wall: '#7e827f' }, 'gvSlate'); S('gvWhite', { wall: '#d8d4c8' }, 'gvSlate'); S('gvGreen', { wall: '#6f9886' }, 'gvSlate');
  S('gvQuay', { kind: 0, tex: 'stone', wall: '#7f7a70', jw: 2, jh: 0.8 }); S('gvStone', { kind: 0, tex: 'stone', wall: '#b9ab90', jw: 1.6, jh: 0.8 }); S('gvLouvre', { kind: 2, tex: 'stone', wall: '#b9ab90', bay: 3.6, fh: 28, w: 1.5, h: 23, sill: 2.4, mu: '#4d5150', e: 1.2, lit: 0 });
  S('gvTurf', { kind: 0, tex: 'stucco', wall: '#4c5e31', rough: 0.95, grit: 0.6 }); S('gvSteel', { kind: 0, tex: 'stucco', wall: '#8a3d31', rough: 0.6 });

  // an outline drawn in by d all round, corner for corner (null when it folds over)
  function inset(P, d) {
    var Q = [], n = P.length / 2, i; for (i = 0; i < n; i++) { var a = (i + n - 1) % n, b = (i + 1) % n, ux = P[i * 2] - P[a * 2], uz = P[i * 2 + 1] - P[a * 2 + 1], vx = P[b * 2] - P[i * 2], vz = P[b * 2 + 1] - P[i * 2 + 1], l = Math.hypot(ux, uz) || 1, m = Math.hypot(vx, vz) || 1; ux /= l; uz /= l; vx /= m; vz /= m;
      var c = 1 + ux * vx + uz * vz; if (c < 0.25) return null; Q.push(P[i * 2] + (-uz - vz) / c * d, P[i * 2 + 1] + (ux + vx) / c * d); }
    for (i = 0; i < n; i++) { b = (i + 1) % n; if ((Q[b * 2] - Q[i * 2]) * (P[b * 2] - P[i * 2]) + (Q[b * 2 + 1] - Q[i * 2 + 1]) * (P[b * 2 + 1] - P[i * 2 + 1]) < 0) return null; } return Q;
  }
  function hipped(k, P, y0, y1, s) {
    var A = L.area(P), n = P.length, per = 0, i, Q = null, d; for (i = 0; i < n; i += 2) per += Math.hypot(P[(i + 2) % n] - P[i], P[(i + 3) % n] - P[i + 1]); d = 0.92 * A / per; while (d > 0.8 && !(Q = inset(P, d))) d *= 0.75; if (!Q) { k.cap(P, y0, s); return; }
    for (i = 0; i < n; i += 2) { var j = (i + 2) % n; k.quad([P[j], y0, P[j + 1]], [P[i], y0, P[i + 1]], [Q[i], y1, Q[i + 1]], [Q[j], y1, Q[j + 1]], s, { plain: true }); } k.cap(Q, y1, s);
  }
  function ring(x, z, r, a0, a1, n) { var P = [], i; for (i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; P.push(x + Math.sin(a) * r, z + Math.cos(a) * r); } return P; }

  L.add('governorsIsland', { x: 1300, z: 8000, near: 0, seen: 1e9, shell: function (k) {
    G.houses.forEach(function (h) {
      var P = L.wound(h[0].map(function (v, i) { return v + (i % 2 ? G.z : G.x); })), n = P.length / 2, cx = 0, cz = 0, i, A = L.area(P), c = parseInt(h[4], 16), lum = ((c >> 16) + (c >> 8 & 255) + (c & 255)) / 3; for (i = 0; i < n; i++) { cx += P[i * 2] / n; cz += P[i * 2 + 1] / n; }
      if (Math.hypot(cx - 1007, cz - 7702) < 32 || Math.hypot(cx - 1569, cz - 7456) < 30 || cz < 7502 && cx < 1340 || Math.hypot(cx - 1311, cz - 7657) < 14) return;
      var home = A < 420 && cx > 1540 && cz > 7600 && cz < 7950, flat = cz > 8150 && cz < 8410, shed = cz > 8410, y0 = h[1], e = Math.max(h[2], y0 + 2.4), y = Math.max(e, h[3]), roof = lum > 165 ? 'gvPale' : lum > 115 ? 'gvSlate' : 'gvDark';
      if (y - e > 7) e = y - 5; k.prism(P, y0 - 1, e, shed ? 'gvShed' : flat ? 'gvFlat' : home ? 'gvWood' : 'gvBrick'); if (y - e > 1.2 && !shed) hipped(k, P, e, y, roof); else k.cap(P, e, shed ? 'gvTin' : roof);
    });
    // Liggett Hall's middle: a higher roof between tall chimneys, and the lantern
    k.at(1234, 7982, -0.31); k.box(0, 0, 44, 20, 14, 19, 'gvBrick'); k.gable(-22, 22, -10, 10, 19, 26, 'gvSlate', 'gvBrick'); [-20.5, 20.5].forEach(function (x) { k.box(x, 0, 2.4, 9, 19, 30, 'gvBrick', { plain: true }); }); k.box(0, 0, 5.4, 5.4, 24, 31, 'gvWhite'); k.lathe(0, 0, [[2.6, 31], [2.4, 35], [2.9, 35.3], [2, 37.4], [0.5, 38.6], [0.15, 41], [0, 41]], 8, 'gvGreen', { flat: true }); k.at();
    // Castle Williams (1811): three tiers of guns behind eight feet of red sandstone, round to the harbour, a straight gorge to the land
    var a = 0.62, b = 2 * PI - 0.1, o = ring(1007, 7702, 31.4, 1.05, 1.05 + 5.1, 40), q = ring(1007, 7702, 18.5, 1.05, 1.05 + 5.1, 40), i, n = q.length; for (i = n - 2; i >= 0; i -= 2) o.push(q[i], q[i + 1]); o = L.wound(o);
    k.prism(o, 0, 14.6, 'gvCastle'); k.cap(o, 14.6, 'gvTin'); for (i = 0; i < 40; i++) { a = 1.05 + 5.1 * i / 40; b = a + 5.1 / 40; k.wall(1007 + Math.sin(b) * 31.4, 7702 + Math.cos(b) * 31.4, 1007 + Math.sin(a) * 31.4, 7702 + Math.cos(a) * 31.4, 14.6, 16.2, 'gvCastleP', { plain: true }); }
    var e0 = [1007 + Math.sin(1.05) * 25, 7702 + Math.cos(1.05) * 25], e1 = [1007 + Math.sin(6.15) * 25, 7702 + Math.cos(6.15) * 25]; k.at((e0[0] + e1[0]) / 2, (e0[1] + e1[1]) / 2, Math.atan2(e1[0] - e0[0], e1[1] - e0[1]) + PI / 2); k.box(0, 0, Math.hypot(e1[0] - e0[0], e1[1] - e0[1]), 7, 0, 9, 'gvCastle'); k.at();
    // Fort Jay (1806): the star of ramparts round the barracks, faced with stone out of the dry ditch, turf on top, its gate and the bridge to it (the laser scan of 2017)
    var star = L.wound([1299.5, 7621, 1332.5, 7641, 1329, 7649, 1332, 7650.6, 1373, 7620.5, 1379.5, 7666, 1369.5, 7674, 1385.5, 7713, 1397, 7709, 1424.5, 7746, 1379, 7754.5, 1374.5, 7744, 1332.5, 7760, 1336, 7772.5, 1299, 7799, 1295, 7777, 1300, 7748, 1286, 7710, 1274, 7711, 1247, 7673, 1297.5, 7665, 1296, 7659, 1290, 7658]), yard = [1292.5, 7685, 1353.5, 7660, 1385.5, 7727, 1321, 7759.5];
    k.prism(star, 4.5, 11.2, 'gvCastleP'); var turf = star.slice(), Y0 = L.wound(yard), near = 0, bd = 1e9; for (i = 0; i < Y0.length; i += 2) { q = Math.hypot(Y0[i] - star[0], Y0[i + 1] - star[1]); if (q < bd) { bd = q; near = i; } } var slit = [star[0], star[1]]; for (i = 0; i <= Y0.length; i += 2) { q = (near - i + Y0.length * 2) % Y0.length; slit.push(Y0[q], Y0[q + 1]); } slit.push(star[0] + 0.02, star[1] + 0.02);
    turf = slit.concat(star.slice(2)); k.poly((function () { var o = []; for (var i = 0; i < turf.length; i += 2) o.push([turf[i], 11.2, turf[i + 1]]); return o; })(), 'gvTurf', { n: [0, 1, 0] }); k.cornice(star, 11.2, [[0, 0], [0, 1.25], [-0.5, 1.3]], 'gvCastleP'); k.cornice(star, 11.2, [[-0.5, 1.3], [-3, 1.2], [-3.8, 0]], 'gvTurf');
    for (i = 0; i < Y0.length; i += 2) { q = (i + 2) % Y0.length; k.wall(Y0[q], Y0[q + 1], Y0[i], Y0[i + 1], 6, 11.2, 'gvCastleP', { plain: true }); }
    k.at(1377.4, 7693, 1.18); k.box(0, -0.4, 9, 3.4, 5, 14.2, 'gvStone', { plain: true }); k.pediment(0, 14.2, 1.3, 9.6, 2.2, 0.4, 'gvStone'); k.poly([[-1.7, 8.7, 1.34], [1.7, 8.7, 1.34], [1.7, 11.4, 1.34], [1.1, 12.5, 1.34], [0, 12.9, 1.34], [-1.1, 12.5, 1.34], [-1.7, 11.4, 1.34]], 'gvDark', { n: [0, 0, 1] }); k.box(0, 15, 5, 27, 7.9, 8.7, 'gvStone', { plain: true, under: true }); [-2.4, 2.4].forEach(function (x) { k.box(x, 15, 0.3, 27, 8.7, 9.7, 'gvStone', { plain: true }); }); [8, 17].forEach(function (z) { k.box(0, z, 4.4, 1.2, 4.5, 7.9, 'gvStone', { plain: true, top: null }); }); k.at();
    // the tunnel's ventilator on a round island of its own, and the causeway to it
    k.lathe(1569, 7456, [[31, -4], [30, 4.2], [28.4, 4.2], [28.4, 2.2], [0, 2.2]], 32, 'gvQuay'); k.lathe(1569, 7456, [[22.4, 2], [22.4, 5], [21.6, 5]], 8, 'gvStone', { flat: true, turn: PI / 8 }); var V = []; for (i = 0; i < 8; i++) { a = (i + 0.5) * PI / 4; V.push(1569 + Math.sin(a) * 21.4, 7456 + Math.cos(a) * 21.4); } V = L.wound(V);
    k.prism(V, 5, 33, 'gvLouvre', { top: null }); k.cap(V, 33, 'gvStone'); k.lathe(1569, 7456, [[21.9, 32], [21.9, 33.4], [19, 33.4], [19, 37], [18.2, 37], [18.2, 35.6], [0, 35.6]], 8, 'gvStone', { flat: true, turn: PI / 8 }); k.at(1517, 7506, 2.36); k.box(0, 0, 5, 76, -4, 2, 'gvQuay', { plain: true }); k.at();
    // Soissons Landing: two gantries that lift the ferry's bridges, and the piles that guide it in
    [[1286, 7496, 0.28], [1306, 7491, 0.1]].forEach(function (g) { k.at(g[0], g[1], g[2]); [-5.5, 5.5].forEach(function (x) { k.box(x, 0, 1, 2.4, -4, 14.4, 'gvSteel', { plain: true }); }); k.box(0, 0, 13, 2.8, 12.6, 15.2, 'gvSteel', { plain: true, under: true }); k.box(0, -14, 8, 27, 1.8, 2.8, 'gvTin', { plain: true }); k.at(); });
    [[1253, 7433, 1277, 7492], [1326, 7433, 1318, 7488], [1296, 7452, 1299, 7488]].forEach(function (p) { k.at((p[0] + p[2]) / 2, (p[1] + p[3]) / 2, Math.atan2(p[2] - p[0], p[3] - p[1])); k.box(0, 0, 2.4, Math.hypot(p[2] - p[0], p[3] - p[1]), -4, 3.2, 'gvDark', { plain: true }); k.at(); });
    // the piers on the side of Buttermilk Channel, the wall of the quay all round
    [[1500, 8192, 1553, 8222, 5], [1553, 8222, 1660, 8152, 7], [1315, 8480, 1380, 8520, 3], [1343, 8583, 1416, 8458, 5], [1225, 8670, 1282, 8700, 5], [1282, 8700, 1262, 8812, 9]].forEach(function (p) { k.at((p[0] + p[2]) / 2, (p[1] + p[3]) / 2, Math.atan2(p[2] - p[0], p[3] - p[1])); k.box(0, 0, p[4], Math.hypot(p[2] - p[0], p[3] - p[1]) + p[4], -4, 1.6, 'gvQuay', { plain: true }); k.at(); });
    k.prism(L.wound(G.shore.map(function (v, i) { return v + (i % 2 ? G.z : G.x); })), -4, 1.35, 'gvQuay', { top: null });
  } });

  // ------------------------------------------------------------------ the ground, one mesh with smooth hills; the trees, among the city's far ones
  function ground() {
    var P = raw(G.pos, Int16Array), n = P.length / 3, p = new Float32Array(n * 3), uv = new Float32Array(n * 2), g = new T.BufferGeometry(), i; for (i = 0; i < n; i++) { p[i * 3] = G.x + P[i * 3] / 10; p[i * 3 + 1] = P[i * 3 + 2] / 100; p[i * 3 + 2] = G.z + P[i * 3 + 1] / 10; uv[i * 2] = P[i * 3] / 10 / G.w; uv[i * 2 + 1] = 1 - P[i * 3 + 1] / 10 / G.d; }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(raw(G.tri, Uint16Array), 1)); g.computeVertexNormals(); g.computeBoundingSphere();
    var t = new T.TextureLoader().load('assets/landmarks/governors.png?v=2'); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; var m = new T.Mesh(g, new T.MeshStandardMaterial({ map: t, roughness: 0.95, metalness: 0 })); m.name = 'governors ground'; m.matrixAutoUpdate = false; RP.R.scene.add(m); return m;
  }
  var KIND = ['plane', 'oak', 'plane', 'elm', 'oak', 'plane'], NEW = ['locust', 'oak', 'cherry', 'locust', 'pear'];
  function trees() {
    var P = RP.Pool, F = RP.Flora, s = P.set(), A = raw(G.trees, Int16Array), i, low = RP.R.qname === 'low'; for (i = 0; i < A.length; i += 5) { if (low && A[i + 4] && i % 2) continue; var h = F.hash(A[i], A[i + 1], 3), N = A[i + 4] ? NEW : KIND; F.addTree(s, N[Math.floor(h * N.length)], G.x + A[i] / 2, (A[i + 2] - 8) / 4, G.z + A[i + 1] / 2, h * 40, A[i + 3] / 6, 1); }
    P.put('governors', s); P.farPut('governors', s);
  }
  var land = null, wood = false; RP.Governors = { hide: [G.x - 30, G.z - 30, G.x + 940, G.z + G.d + 30] };
  RP.sys.add('governors', { order: 15, frame: function () {
    if (!RP.Beyond.ready) return; if (!land) land = ground(); var c = RP.R.camera.position, d = Math.hypot(c.x - 1300, c.z - 8000); land.visible = d < 9000;
    if (!wood && d < 3600 && RP.Pool.farMesh) { trees(); wood = true; } else if (wood && d > 4000) { RP.Pool.drop('governors'); RP.Pool.farDrop('governors'); wood = false; }
  } });
})();
