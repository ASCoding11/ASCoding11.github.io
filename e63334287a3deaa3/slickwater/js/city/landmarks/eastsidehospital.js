/*
 * First Avenue's hospital mile, what stands between and on the big buildings: the two slanted brick shafts by which the railroad tunnels under the East River breathe (33rd and 34th Street; the
 * north one is enFirst in eastsidefifth.js), the iron fence and brick gateposts of Bellevue, the sunshades on the science building. Shapes from the laser scan and the State's photo of 2024;
 * the gate is judged (credits/eastside.md). And on 42nd Street, between the Chrysler Building and its neighbour to the east, the three leaning pyramids of grey glass (2001).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, V = RP.Villages, O = RP.East, D = RP.EastData, P0 = { plain: true }, PU = { plain: true, under: true };
  S('esShaft', { kind: 0, tex: 'brickbuff', wall: '#978a7c', rough: 0.9 }); S('esShaftD', { wall: '#7f6d5e' }, 'esShaft');
  // the shaft at 33rd in its walled yard
  L.add('esVent33', { x: 1684, z: 985, near: 120, high: 30, local: true, cut: [[1695.2, 987.1, 1], [1672.8, 983.8, 1]],
    shell: function (k) {
      var T = L.wound([1684.5, 976, 1690.9, 995, 1701.8, 991.4, 1695.4, 972.3]), Y = L.wound([1666, 977.5, 1681, 971.6, 1683.6, 977.4, 1689, 995.6, 1666, 995.6]);
      k.prism(T, 0, 28.7, 'esShaft', { top: 'gravel' }); k.parapet(T, 28.7, 0.8, 'esShaft'); k.cornice(T, 24.6, [[0, 0], [0.12, 0], [0.12, 0.5], [0, 0.5]], 'esShaftD'); k.prism(Y, 0, 8.6, 'esShaft', { top: 'gravel' }); k.parapet(Y, 8.6, 2.2, 'esShaft'); k.cornice(Y, 2.2, [[0, 0], [0.1, 0], [0.1, 0.35], [0, 0.35]], 'esShaftD');
    },
    detail: function (k) { E.front(k, 'w', 1666, 986.5); [-5.6, 0, 5.6].forEach(function (x) { V.slab(k, x - 1.6, x + 1.6, 4, 7.6, 0.06, 'esLouv', { noEnds: true }); }); E.doors(k, 5.4, 2.2, 2.6, 'door', 0.12); k.at(); } });
  // Bellevue: rails between brick posts with stone caps, a gate of iron with the name over it
  function fence(k, s, z0, z1, near) {
    var l = z1 - z0, n = Math.max(1, Math.round(l / 6.5)), i; E.front(k, 'w', s, (z0 + z1) / 2);
    for (i = 0; i <= n; i++) { var x = -l / 2 + i * l / n; k.box(x, 0, 0.7, 0.7, 0, 2.5, 'esBvBrick', P0); k.box(x, 0, 0.92, 0.92, 2.5, 2.72, 'esStone', PU); if (near && i < n) V.rails(k, x + 0.35, x + l / n - 0.35, 0, 0.35, 1.75, { gap: 0.2 }); if (i < n) k.box(x + l / n / 2, 0, l / n - 0.7, 0.36, 0, 0.35, 'esStone', P0); }
    k.at(); k.solid(s, (z0 + z1) / 2, 0.3, l / 2, 0, 2.2);
  }
  function gate(k, s, z, near) {
    E.front(k, 'w', s, z); [-2.6, 2.6].forEach(function (x) { k.box(x, 0, 1.15, 1.15, 0, 4.1, 'esBvBrick', P0); k.box(x, 0, 1.45, 1.45, 4.1, 4.45, 'esStone', PU); k.box(x, 0, 1.3, 1.3, 0, 0.8, 'esStone', P0); k.lathe(x, 0, [[0.12, 4.45], [0.34, 4.7], [0.34, 4.95], [0, 5.3]], 8, 'esStone'); });
    k.box(0, 0, 4.1, 0.14, 3.55, 4.25, 'vIron', PU); V.text(k, 'BELLEVUE', 0, 3.68, 0.42, 0.1, 'vGold', { w: 1.1 }); if (near) { V.rails(k, -2, -0.9, 0.9, 0.1, 2.5, { gap: 0.18 }); V.rails(k, 0.9, 2, 0.9, 0.1, 2.5, { gap: 0.18 }); } k.at(); k.solid(s, z - 2.6, 0.6, 0.6, 0, 4.4); k.solid(s, z + 2.6, 0.6, 0.6, 0, 4.4);
  }
  S('esBvBrick', { kind: 0, tex: 'brick', wall: '#7a4a3a', rough: 0.9 });
  L.add('esBellevueGate', { x: 1671, z: 1236, near: 95, high: 6, local: true, shell: function (k) { fence(k, 1671.2, 1224.4, 1232.2); fence(k, 1671.2, 1240.8, 1248.8); gate(k, 1671.2, 1236.5); }, detail: function (k) { fence(k, 1671.2, 1224.4, 1232.2, 1); fence(k, 1671.2, 1240.8, 1248.8, 1); gate(k, 1671.2, 1236.5, 1); } });
  L.add('esBellevueGarden', { x: 1668, z: 1462, near: 95, high: 6, local: true, shell: function (k) { fence(k, 1667.4, 1446, 1458.6); fence(k, 1667.4, 1467.4, 1480); gate(k, 1667.4, 1463); }, detail: function (k) { fence(k, 1667.4, 1446, 1458.6, 1); fence(k, 1667.4, 1467.4, 1480, 1); gate(k, 1667.4, 1463, 1); } });
  // three slanted glass pyramids, 17, 21 and 22 metres high (published), between two low blocks of grey granite; where they stand from the scan of 2017 and the photo of 2023, which way each leans is judged
  S('esTryl', { kind: 1, bay: 1.15, fh: 1.9, w: 1.02, h: 1.8, sill: 0.05, n: 1, dep: 0.02, px: 1, py: 1, fr: 0.02, wall: '#a9b1b5', mu: '#a9b1b5', tex: 'stucco', bl: 0, e: 0, lit: 0.8, f0: 0.3, rough: 0.2, grit: 0.05 }); S('esTrylP', { kind: 0, tex: 'stucco', wall: '#b3babd', metal: 0.6, rough: 0.35 });
  var TRY = [[[1129.5, 211], [1136.5, 214.5], [1143.6, 207.6], [1141.2, 22.3, 206]], [[1128.8, 212.2], [1131.2, 221.6], [1137, 214], [1130, 17.4, 214.4]], [[1132, 219.5], [1141.8, 221.8], [1143.8, 212.5], [1137.4, 20.7, 221.4]]];
  L.add('esTrylons', { x: 1136, z: 214, near: 130, high: 24, local: true, cut: [[1123.1, 208.1, 1], [1142.6, 215.5, 1]],
    shell: function (k) {
      [[1113.6, 202.5, 1128.6, 221.8, 8.6], [1144, 210, 1152.9, 221.8, 10.1], [1128.6, 191, 1152.9, 210, 6]].forEach(function (b) { var P = k.rect(b[0], b[1], b[2], b[3]); if (b[4] > 7) { k.prism(P, 0, 4.8, 'esfGlass', { fl: 1 }); k.prism(P, 4.8, b[4], 'esfGreyP', { top: 'gravel' }); } else k.prism(P, 0, b[4], 'esfGreyP', { top: 'gravel' }); k.parapet(P, b[4], 0.9, 'esfGreyP'); k.solid((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, (b[2] - b[0]) / 2, (b[3] - b[1]) / 2, 0, b[4]); });
      k.prism(k.rect(1116, 194, 1128.6, 202.5), 0, 17, 'esLouv', { top: 'gravel' }); k.solid(1122.3, 198.2, 6.3, 4.2, 0, 17);
      TRY.forEach(function (t) { var B = L.wound([].concat(t[0], t[1], t[2])), p = t[3]; for (var i = 0; i < 3; i++) { var j = (i + 1) % 3, a = [B[i * 2], 0, B[i * 2 + 1]], b = [B[j * 2], 0, B[j * 2 + 1]]; face(k, a, b, p, [(B[0] + B[2] + B[4] + p[0]) / 4, p[1] / 4, (B[1] + B[3] + B[5] + p[2]) / 4]); k.tube([a, p], 0.13, 5, 'esTrylP'); } });
      k.solid(1136.5, 215, 6.6, 6, 0, 12);
    },
    detail: function (k) { E.front(k, 's', 1148.4, 221.8); V.text(k, 'TRYLON & ERROR', 0, 5.4, 0.62, 0.08, 'glowwhite', { w: 1 }); E.front(k, 's', 1121.1, 221.8); V.text(k, 'POINT TAKEN GIFTS', 0, 5.3, 0.62, 0.08, 'glowwhite', { w: 1 }); k.at(); } });
  function face(k, a, b, c, m) {
    var u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]); n = n.map(function (q) { return q / l; });
    if (n[0] * (a[0] - m[0]) + n[1] * (a[1] - m[1]) + n[2] * (a[2] - m[2]) < 0) { n = n.map(function (q) { return -q; }); var t = a; a = b; b = t; } k.poly([a, b, c], 'esTryl', { n: n, win: true });
  }
  // glass louvres before every floor of the science building's south front
  O.more.es30e433e = { shell: function (k, d) { d.s.filter(function (s) { return s[0] === 's' && s[3] > 30; }).forEach(function (s) { E.front(k, 's', s[1], s[2]); for (var y = 11; y < O.high(d, s, s[1]) - 3; y += 4.9) V.slab(k, -s[3] / 2 + 0.5, s[3] / 2 - 0.5, y, y + 0.18, 1, 'esRailG', { under: true }); }); k.at(); } };
})();
