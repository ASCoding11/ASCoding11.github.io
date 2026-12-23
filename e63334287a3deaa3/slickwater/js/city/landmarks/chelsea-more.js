/* What the list of famous buildings leaves out between 14th and 34th Streets and a New Yorker would miss (see chelsea.js for the shared pieces, L.D, and
   chelsea-east.js for D.crosses). PENN: the city's own footprints, as STUY there. */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, D = L.D;
  var PENN = {
    '-2_5': [
      [-408.6, 1400.4, 59.2, [-429, 1393.5, -429, 1407.5, -419.5, 1407.5, -418, 1417, -407.5, 1417, -406, 1407, -394, 1407, -394, 1393, -403, 1393, -404, 1391, -403.5, 1378, -417, 1378, -416.5, 1393], [-410.1, 1400.2, 13.8, 7.9, -3.14, 64.6]],
      [-313.8, 1406.7, 60.0, [-332, 1421.5, -332, 1435.5, -322.5, 1435.5, -321, 1445.5, -310.5, 1445.5, -309, 1435.5, -296.5, 1435.5, -296.5, 1421.5, -306, 1421.5, -307.5, 1419, -307.5, 1393, -306, 1391, -297, 1391, -297, 1377, -309, 1377, -310.5, 1366.5, -321, 1366.5, -322.5, 1376.5, -332, 1377, -332, 1391, -319.5, 1391, -319.5, 1421], [-313.2, 1384, 7.6, 13.9, 1.57, 64.2, -313.1, 1428.2, 13.8, 7.7, -0, 64.2]],
      [-410.2, 1356.2, 59.2, [-429, 1348.5, -429, 1362.5, -416, 1363, -417, 1378, -403.5, 1378, -404.5, 1365, -403, 1362.5, -394, 1362.5, -394, 1348.5, -406, 1348.5, -407.5, 1338.5, -418.5, 1338.5, -419.5, 1348.5], [-410.2, 1355.7, 13.8, 7.7, 3.14, 64.4]]],
    '-2_6': [
      [-510.6, 1552.6, 59.7, [-529.5, 1557, -520, 1557.5, -518.5, 1571, -515, 1571, -514.5, 1569.5, -507.5, 1571, -506, 1557, -494.5, 1557, -494, 1543.5, -503.5, 1543, -504.5, 1531.5, -508, 1531.5, -508, 1533, -515, 1531.5, -516.5, 1543, -529.5, 1543], [-512.6, 1550.4, 13.5, 7.9, 3.13, 64.5]],
      [-441.7, 1648.4, 59.9, [-467, 1624.5, -463, 1638, -454, 1635, -452, 1636.5, -444, 1661, -444.5, 1664, -453.5, 1667, -449, 1680, -437, 1676.5, -432.5, 1685.5, -422.5, 1682, -424, 1672, -415.5, 1669, -419.5, 1656, -431.5, 1659.5, -441, 1631, -429, 1627, -433.5, 1613.5, -442, 1616.5, -446.5, 1607, -457, 1610.5, -455, 1620.5], [-435.6, 1668.2, 14, 8, 0.31, 64.8, -449.4, 1626, 14.1, 8, 0.31, 64.8]],
      [-312.4, 1551.4, 59.9, [-333, 1544, -333, 1555, -321, 1556.5, -321, 1568.5, -307, 1568.5, -307, 1559.5, -293, 1558, -293.5, 1546.5, -307, 1545.5, -307, 1533.5, -321, 1533.5, -321.5, 1542.5], [-314.2, 1552, 8, 14.3, -0, 64]],
      [-351.3, 1646.3, 59.9, [-379, 1669.5, -370, 1672.5, -371.5, 1682, -361, 1685.5, -357, 1676, -345, 1680, -341, 1667, -349.5, 1664, -350, 1661.5, -342, 1636.5, -340, 1634.5, -331.5, 1637.5, -327, 1624.5, -339, 1620.5, -337, 1610.5, -347.5, 1607, -351.5, 1616, -360.5, 1613.5, -365, 1626.5, -353, 1630.5, -354.5, 1635.5, -362.5, 1659.5, -374.5, 1655.5], [-342.6, 1626.5, 7.6, 8.8, -1.88, 64.4, -358.8, 1668.2, 13.6, 8, -0.31, 64.5]]],
    '-3_5': [
      [-512.5, 1457.5, 60.1, [-529.5, 1428, -529.5, 1442, -520, 1442, -518.5, 1454, -518.5, 1470.5, -520, 1472.5, -529.5, 1473, -529.5, 1487, -516.5, 1487, -515.5, 1497, -504.5, 1496.5, -503.5, 1486.5, -494, 1486.5, -494, 1473, -506.5, 1473, -506.5, 1442.5, -494, 1442, -494, 1428, -503, 1428.5, -504.5, 1418, -515.5, 1418, -516.5, 1428], [-512.5, 1479.7, 13.9, 8.3, -3.13, 64.8, -512.6, 1435.2, 14, 7.9, -3.13, 64.6]]],
    '-3_6': [
      [-512.6, 1717.8, 60.8, [-532, 1721, -520, 1722.5, -520, 1734.5, -506, 1734.5, -505.5, 1725.5, -492, 1724.5, -492, 1713, -506, 1712, -506, 1699.5, -520, 1699.5, -520, 1709, -532, 1710], [-514.1, 1716.8, 5.4, 10.8, 3.14, 65.3]]]
  };

  // ------------------------------------------------------------------ Penn South (1962): ten brown brick towers in the park between Eighth and Ninth, a pale line at every floor
  S('pn', { kind: 1, bay: 3.4, fh: 2.74, w: 1.9, h: 1.4, sill: 0.85, n: 2, dep: 0.18, px: 1, py: 1, tex: 'brickold', wall: '#664837', mu: '#5b5a55', bl: 0.45, e: 0.9, bn: 1, bh: 0.2, sp: '#a1968a' }); S('pnQ', { kind: 0 }, 'pn'); S('pnB', { kind: 0, tex: 'concrete', wall: '#968c80' });
  Object.keys(PENN).forEach(function (q, i) {
    var list = PENN[q], g = q.split('_'); L.add('pennSouth' + (i || ''), {
      x: +g[0] * 256 + 128, z: +g[1] * 256 + 128, local: true, near: 200, high: 60, cut: list.map(function (b) { return [b[0], b[1], 2]; }), shell: function (k) { D.crosses(k, list, 'pn', 'pnQ', 'pnB', 2.74); },
      // balconies at the ends of the arms
      detail: list.map(function (b) { return function (k) { D.along(k, b[3], 40, function (u, n, e, len) { if (len < 10 || len > 16) return; for (var f = 1; f < 21; f++) { var y = f * b[2] / Math.round(b[2] / 2.74); var o = { plain: true }, z = 1.3, h = y + 1; k.quad([-2.2, y, 0], [2.2, y, 0], [2.2, y, z], [-2.2, y, z], 'pnB', { n: [0, -1, 0] }); k.quad([-2.2, y, z], [2.2, y, z], [2.2, h, z], [-2.2, h, z], 'pnB', o); k.quad([2.2, y, z], [2.2, y, 0], [2.2, h, 0], [2.2, h, z], 'pnB', o); k.quad([-2.2, y, 0], [-2.2, y, z], [-2.2, h, z], [-2.2, h, 0], 'pnB', o); } }, { e: 0, min: 10 }); }; })
    });
  });

  // ------------------------------------------------------------------ Chelsea Piers: one blue and grey front 390 m long on the river road, three sheds out over the water, the golf nets
  S('cp', { kind: 1, bay: 4.2, fh: 4.6, w: 2.6, h: 1.35, sill: 1.6, n: 3, mw: 0.12, dep: 0.1, px: 2, py: 1, tex: 'stucco', wall: '#8c9299', mu: '#d5d8d8', bl: 0.3, e: 0.6, bn: 1, bh: 1.5, sp: '#1f4a94', jw: 1.05, jh: 4.6, rough: 0.5 }); S('cpB', { wall: '#1f4a94', sp: '#1f4a94' }, 'cp'); S('cpQ', { kind: 0, tex: 'stucco', wall: '#1f4a94', jw: 1.05, jh: 4.6, rough: 0.5 }); S('cpR', { kind: 0, tex: 'tar', wall: '#474a4e' }); S('cpT', { kind: 0, tex: 'stucco', wall: '#a8303a', rough: 0.6 }); S('cpN', { kind: 0, tex: 'stucco', wall: '#4b5d5a', rough: 0.6 }); S('cpG', { kind: 1, bay: 4.2, fh: 4.6, w: 4, h: 3.9, sill: 0.1, n: 2, bn: 0, lit: 4, bl: 0, wall: '#1f4a94' }, 'cp');
  var A = 1.9388, OX = -1052.3, OZ = 2099.9, w = function (u, v) { return [OX + u * Math.cos(A) + v * Math.sin(A), OZ - u * Math.sin(A) + v * Math.cos(A)]; };       // u: metres north along the front, v: metres out from it to the road
  function sol(k, u0, u1, v0, v1, y) { var c = w((u0 + u1) / 2, (v0 + v1) / 2); k.solid(c[0], c[1], (u1 - u0) / 2, (v1 - v0) / 2, 0, y, A); }
  function head(k, u0, u1, h) { var P = k.rect(u0, -23.4, u1, 0); k.prism(P, 0, 4.6, 'cpG', { fl: 1, sides: [1, 2, 3] }); k.prism(P, 4.6, h, 'cp', { fl: Math.round((h - 4.6) / 4.6) }); k.cap(P, h, 'cpR'); D.band(k, P, h - 0.3, 'cpQ', 0.12); k.prism(k.rect(u0, -66.9, u1, -23.4), 0, 7.8, 'cpB', { fl: 2, top: 'cpR' }); sol(k, u0, u1, -23.4, 0, h); sol(k, u0, u1, -66.9, -23.4, 7.8); for (var u = u0 + 9; u < u1 - 6; u += 19) { k.box(u, 1.1, 6, 2.2, 4.3, 4.6, 'cpT', { under: true }); } }
  function shed(k, c, far, name) {
    var a = c - 18.1, b = c + 18.1, i, v = -23.4; k.prism(k.rect(a, far, b, 0), 0, 13.4, 'cpB', { fl: 3, sides: [0, 1, 3] }); [[a, c - 5, 1], [c + 5, b, -1]].forEach(function (r) { var up = r[2] > 0; k.quad.apply(k, up ? [[r[0], 13.4, far], [r[0], 13.4, v], [r[1], 17.8, v], [r[1], 17.8, far], 'cpR'] : [[r[1], 13.4, v], [r[1], 13.4, far], [r[0], 17.8, far], [r[0], 17.8, v], 'cpR']); });
    k.prism(k.rect(c - 5, far, c + 5, v), 17.8, 20.6, 'cpQ', { sides: [0, 1, 3] }); k.quad([c - 5.5, 20.5, far], [c - 5.5, 20.5, v], [c, 22, v], [c, 22, far], 'cpR'); k.quad([c + 5.5, 20.5, v], [c + 5.5, 20.5, far], [c, 22, far], [c, 22, v], 'cpR'); k.poly([[b, 13.4, far], [a, 13.4, far], [c - 5, 17.8, far], [c - 5, 20.5, far], [c, 22, far], [c + 5, 20.5, far], [c + 5, 17.8, far]], 'cpQ', { n: [0, 0, -1] });
    // the rounded head at the street
    var arc = function (t) { return [c - 18.1 * Math.cos(t * PI), 13.4 + 9.2 * Math.sin(t * PI)]; }, F = [0, 0]; for (i = 0; i < 12; i++) { var p = arc(i / 12), q = arc((i + 1) / 12); k.quad([p[0], p[1], v], [p[0], p[1], 1.4], [q[0], q[1], 1.4], [q[0], q[1], v], 'cpR'); } for (i = 0; i <= 12; i++) { p = arc(i / 12); F.push(p[0] - a, p[1]); } F = [0, 0, 36.2, 0]; for (i = 12; i >= 0; i--) { p = arc(i / 12); F.push(p[0] - a, p[1]); } var H = []; for (i = 0; i < 5; i++) { H.push([3.6 + i * 6.2, 0.2, 7.8 + i * 6.2, 0.2, 7.8 + i * 6.2, 4.4, 3.6 + i * 6.2, 4.4]); H.push([3.6 + i * 6.2, 7.2, 7.8 + i * 6.2, 7.2, 7.8 + i * 6.2, 10.4, 3.6 + i * 6.2, 10.4]); } k.face(a, 1, b, 1, 0, F, H, 'cpQ', { deep: 0.6, fill: 'winBig' }); k.poly([[b, 13.4, v], [a, 13.4, v]].concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (j) { var r = arc(j / 12); return [r[0], r[1], v]; })), 'cpQ', { n: [0, 0, -1] }); D.text(k, name, c, 13.6, 1.1, 3, 'white', { t: 1.3, wide: 0.8 }); sol(k, a, b, far, 1, 17);
  }
  L.add('chelseaPiers', {
    x: -1090, z: 2082, local: true, near: 260, cut: [[-1169.6, 2083.9, 3], [-1057.9, 2172.3, 3]],
    shell: function (k) {
      k.at(OX, OZ, A); head(k, -114.8, -75, 13.6); head(k, -38.9, 38.4, 13.6); head(k, 74.7, 115.7, 13.6); shed(k, 56.5, -243.6, 'PIER 60'); shed(k, -57, -85, 'PIER 59');
      // the golf range: posts as tall as a twelve-storey building with nets between them
      for (var i = 0; i <= 8; i++) [-76, -38].forEach(function (u) { k.box(u, -88 - i * 19.6, 0.7, 0.7, 0, 45, 'cpN', { plain: true }); }); [-63, -51].forEach(function (u) { k.box(u, -245, 0.7, 0.7, 0, 45, 'cpN', { plain: true }); });
    },
    detail: [function (k) { k.at(OX, OZ, A); for (var y = 5; y <= 45; y += 5) { [-76, -38].forEach(function (u) { k.box(u, -166.4, 0.05, 157, y, y + 0.05, 'cpN', { plain: true, under: true }); }); k.box(-57, -245, 38, 0.05, y, y + 0.05, 'cpN', { plain: true, under: true }); } for (var i = 0; i < 64; i++) [-76, -38].forEach(function (u) { k.box(u, -88 - i * 2.45, 0.035, 0.035, 1, 45, 'cpN', { plain: true, top: null }); }); for (i = 0; i < 16; i++) k.box(-76 + i * 2.5, -245, 0.035, 0.035, 1, 45, 'cpN', { plain: true, top: null }); }]
  });
  L.add('chelseaPiersNorth', {
    x: -1150, z: 1930, local: true, near: 230, cut: [[-1237, 1987, 4], [-1174.1, 1875.3, 3]],
    shell: function (k) {
      k.at(OX, OZ, A); head(k, 115.7, 152.1, 13.6); head(k, 188.3, 236, 13.6); shed(k, 170.2, -243.6, 'PIER 61'); var N = [236, -66.8, 284, -60.5, 284, -29.7, 272.8, 0, 236, 0]; k.prism(N, 0, 15.4, 'cp', { fl: 3 }); k.cap(N, 15.4, 'cpR');
      // the tall blue corner at 23rd Street
      var T = [262, -26, 283.4, -29.7, 273.2, 0.4, 262, 0.4]; k.prism(T, 0, 13.8, 'cpB', { fl: 3 }); k.prism(T, 13.8, 21, 'cpQ', { top: 'cpR' }); sol(k, 236, 278, -64, 0, 15); k.at(w(278.7, -14.6)[0], w(278.7, -14.6)[1], A + 1.24); D.text(k, 'CHELSIE', 0, 17.4, 0.16, 2.3, 'white', { t: 1.4, wide: 0.8 }); D.text(k, 'PIERS', 0, 14.4, 0.16, 2.3, 'white', { t: 1.4, wide: 0.8 });
    }
  });

  // ------------------------------------------------------------------ Pier 57 (1952): a pale green shed that floats on three concrete boxes, a lawn on its roof
  S('p7', { kind: 1, bay: 5.2, fh: 7, w: 4.6, h: 4.4, sill: 1.1, n: 4, dep: 0.12, px: 4, py: 3, tex: 'stucco', wall: '#8ba38f', mu: '#5f7a69', bl: 0, e: 0.3, lit: 2 }); S('p7Q', { kind: 0, tex: 'stucco', wall: '#8ba38f', jw: 1.3, jh: 1.3 }); S('p7S', { kind: 1, bay: 5, fh: 5, w: 3.8, h: 3.2, sill: 1, n: 2, dep: 0.2, tex: 'brickbuff', wall: '#a59b88', mu: '#5f7a69', bl: 0.1, e: 0.8 }); S('p7P', { kind: 0, tex: 'stucco', wall: '#b1aa99' }); S('p7L', { kind: 0, tex: 'stucco', wall: '#4d6a35', rough: 0.95, grit: 1 });
  L.add('pier57', {
    x: -1040, z: 2400, local: true, near: 250, cut: [[-1044, 2400.3, 3]],
    shell: function (k) {
      var B = 1.9294, X = -950.1, Z = 2367.5, W = function (u, v) { return [X + u * Math.cos(B) + v * Math.sin(B), Z - u * Math.sin(B) + v * Math.cos(B)]; }, so = function (u0, u1, v0, v1, y) { var c = W((u0 + u1) / 2, (v0 + v1) / 2); k.solid(c[0], c[1], (u1 - u0) / 2, (v1 - v0) / 2, 0, y, B); }; k.at(X, Z, B);
      var P = k.rect(-20, -252, 17.5, -50); k.prism(P, 0, 14.6, 'p7', { fl: 2, sides: [1, 3] }); k.prism(P, 0, 14.6, 'p7Q', { sides: [0] }); k.cap(P, 15, 'p7P'); k.parapet(P, 15, 1.1, 'p7Q'); D.band(k, P, 7, 'p7Q', 0.25); k.cap(k.rect(-15, -240, 12, -150), 15.12, 'p7L'); k.cap(k.rect(-15, -110, 12, -62), 15.12, 'p7L'); k.box(-1.2, -130, 11, 32, 15, 20, 'p7Q', { top: 'gravel' }); [-20, 17.5].forEach(function (u) { for (var i = 0; i < 26; i++) { var v = -54 - i * 7.8, q = u > 0 ? 1 : -1; k.box(u + q * 0.4, v, 0.8, 0.4, 0, 17.6, 'p7Q', { plain: true }); } k.box(u + (u > 0 ? 0.6 : -0.6), -151, 0.25, 202, 17.4, 17.7, 'p7Q', { plain: true }); });
      // the head house on the road, and the arms to each side
      var H = k.rect(-20, -50, 17.5, 0); k.prism(H, 0, 15, 'p7S', { fl: 3 }); k.prism(k.rect(-19, -30, 16.5, -0.5), 15, 21, 'p7S', { fl: 1 }); D.crown(k, k.rect(-19, -30, 16.5, -0.5), 20.4, 'p7P', 0.5); k.cap(k.rect(-19, -30, 16.5, -0.5), 21, 'gravel'); k.cap(H, 15, 'gravel'); [[17.5, 56], [-56, -20]].forEach(function (r) { var Q = k.rect(r[0], -16, r[1], 0); k.prism(Q, 0, 15, 'p7S', { fl: 3, top: 'gravel' }); D.crown(k, Q, 14.2, 'p7P', 0.5); k.prism(k.rect(r[0], -36, r[1], -16), 0, 10.6, 'p7S', { fl: 2, top: 'gravel' }); so(r[0], r[1], -36, 0, 10); }); k.box(-1.2, 0.5, 26, 1.2, 0, 7.4, 'steel', { plain: true }); [-10.4, -4.4, 1.9, 7.9].forEach(function (u) { k.quad([u - 2.5, 0.1, 1.14], [u + 2.5, 0.1, 1.14], [u + 2.5, 5.4, 1.14], [u - 2.5, 5.4, 1.14], 'winBig'); }); D.text(k, 'PIER 57', -1.2, 5.8, 1.16, 1.1, 'cpQ', { t: 1.2 });
      // the river end: metal bands round the corners
      k.at(W(-1.25, -252)[0], W(-1.25, -252)[1], B + PI); [6.4, 10].forEach(function (y) { k.prism([-18.6, 0, -18.6, 1, -16, 2.6, 16, 2.6, 18.6, 1, 18.6, 0], y, y + 1.9, 'steel', { top: 'steel' }); }); k.prism([-18, 0, -18, 0.8, -15.6, 2, 15.6, 2, 18, 0.8, 18, 0], 8.3, 10, 'winBig'); D.text(k, 'PIER 57', 0, 10.3, 2.65, 1.2, 'white', { t: 1.1 }); D.text(k, 'MARINE AND AVIATION', 0, 12.6, 0.1, 1.5, 'white', { t: 1.2, wide: 0.8 }); [-9, 9].forEach(function (u) { k.quad([u - 2, 0.1, 0.05], [u + 2, 0.1, 0.05], [u + 2, 4, 0.05], [u - 2, 4, 0.05], 'winBig'); }); k.at(); so(-20, 17.5, -252, 0, 15);
    }
  });

  // ------------------------------------------------------------------ the Church of the Holy Apostles (1848): red brick, slate roofs, a tall thin spire over Ninth Avenue
  S('ho', { kind: 5, bay: 4.6, fh: 9, w: 1.4, h: 5, sill: 2.2, n: 1, dep: 0.35, px: 2, py: 4, tex: 'brickold', wall: '#74493a', mu: '#b0a48f', gl: '#8f7fae', bl: 0, lit: 2 }); S('hoQ', { kind: 0 }, 'ho'); S('hoP', { kind: 0, tex: 'stucco', wall: '#5b4a43' }); S('hoS', { kind: 0, tex: 'stucco', wall: '#4c4f4d', jw: 0.6, jh: 0.5 });
  L.add('holyApostles', {
    x: -516, z: 1380, local: true, near: 190, cut: [[-518, 1380, 2.5], [-508, 1397, 2]],
    shell: function (k) {
      var X = -513, Z = 1380.4; k.at(X, Z, 0); k.prism([-14, -10, 15, -10, 15, 10, -14, 10], 0, 8.4, 'ho', { fl: 1 }); k.gable(-14, 15, -10, 10, 8.4, 16.6, 'hoS', 'hoQ', 0.4); k.at(-505.6, Z, PI / 2); k.prism([-14.6, -7.4, 14.6, -7.4, 14.6, 7.4, -14.6, 7.4], 0, 8.4, 'ho', { fl: 1 }); k.gable(-14.6, 14.6, -7.4, 7.4, 8.4, 15, 'hoS', 'hoQ', 0.4); k.at(); k.prism(k.rect(-518, 1392.8, -498.5, 1401), 0, 7.6, 'ho', { fl: 1, top: 'gravel' });
      var T = k.rect(-532, 1376.8, -525.4, 1384); k.prism(T, 0, 14.4, 'hoQ'); D.band(k, T, 13.6, 'hoP', 0.3); D.crown(k, T, 14.2, 'hoP', 0.6); k.lathe(-528.7, 1380.4, [[3.9, 14.4], [3.9, 15.4], [3.3, 15.8], [3.3, 22.4], [3.9, 22.8], [3.9, 23.3], [2.5, 24.2], [0.16, 43], [0, 43.2]], 8, 'hoP', { flat: true }); k.box(-528.7, 1380.4, 0.12, 0.12, 43, 45.4, 'gold', { plain: true }); k.box(-528.7, 1380.4, 0.12, 1.1, 44.4, 44.55, 'gold', { plain: true });
      k.at(-532, 1380.4, -PI / 2); k.quad([-1.1, 0.2, 0.06], [1.1, 0.2, 0.06], [1.1, 3.8, 0.06], [-1.1, 3.8, 0.06], 'door'); D.disc(k, 0, 11.4, 0.1, 1.15, 'white', 16); D.disc(k, 0, 6.6, 0.06, 1, 'winBig', 14); for (var i = 0; i < 8; i++) { var a = i * PI / 4 + PI / 8; k.at(-528.7 + Math.sin(a) * 3.08, 1380.4 + Math.cos(a) * 3.08, a); k.quad([-0.55, 16.6, 0.04], [0.55, 16.6, 0.04], [0.55, 21.4, 0.04], [-0.55, 21.4, 0.04], 'black'); } k.at(); k.solid(-513, 1380.4, 15, 10, 0, 14); k.solid(-505.6, 1384, 7.4, 17, 0, 12); k.solid(-528.7, 1380.4, 3.4, 3.7, 0, 24);
    },
    detail: function (k) { k.at(-532, 1380.4, -PI / 2); for (var i = 0; i < 12; i++) { var a = i * PI / 6; k.box(Math.cos(a) * 0.92, 0.13, 0.09, 0.05, 11.35 + Math.sin(a) * 0.92, 11.45 + Math.sin(a) * 0.92, 'black', { plain: true }); } k.box(0, 0.14, 0.07, 0.04, 11.4, 12.2, 'black', { plain: true }); k.box(0.28, 0.14, 0.6, 0.04, 11.36, 11.44, 'black', { plain: true }); }
  });

  // ------------------------------------------------------------------ the college's vertical campus on Lexington Avenue (2001): a brick foot under a great metal wave
  S('bc', { kind: 1, bay: 3.1, fh: 4.3, w: 2.3, h: 1.7, sill: 1.2, n: 2, dep: 0.1, px: 2, py: 2, tex: 'stucco', wall: '#8f979b', mu: '#5a6266', metal: 0.5, rough: 0.42, bl: 0.3, e: 0.2, jw: 1.55, jh: 1.45, grit: 0.3 }); S('bcQ', { kind: 0 }, 'bc'); S('bcB', { kind: 1, bay: 4.4, fh: 4.4, w: 2.8, h: 2.3, sill: 1, n: 2, dep: 0.25, tex: 'brickold', wall: '#674c3f', mu: '#4c5356', bl: 0.2, e: 1, bn: 2, bh: 0.3, sp: '#a0937f' }); S('bcG', { kind: 1, bay: 4.4, fh: 6, w: 4.1, h: 5.4, sill: 0.2, n: 2, dep: 0.15, lit: 4, bl: 0, bn: 0 }, 'bcB');
  L.add('baruch', {
    x: 1120, z: 1632, local: true, near: 210, high: 50, cut: [[1132.2, 1630.6, 3]],
    shell: function (k) {
      var P = [1062.5, 1603.8, 1164.8, 1603.6, 1164.8, 1659, 1081, 1659, 1081, 1652, 1068.6, 1652, 1062.6, 1646.7]; k.prism(P, 0, 6, 'bcG', { fl: 1 }); k.prism(P, 6, 26, 'bcB', { fl: 5 }); k.cap(P, 26, 'gravel'); D.band(k, P, 5.8, 'p7P', 0.25); D.band(k, P, 25.6, 'p7P', 0.3);
      // up from the foot each wall leans in further, and over at the top
      var H = [[26, 0, 0, 0], [36, 0.6, 0.8, 0.8], [46, 1.8, 2.6, 2.4], [54, 3.6, 5.4, 4.8], [60, 6.4, 9.4, 8], [64, 11, 15, 13], [66, 17, 21, 20]], x0 = 1066, x1 = 1158, z0 = 1607, z1 = 1649.5, lv = function (f) { return H.map(f); }, c = function (h, sx, sz) { return [sx < 0 ? x0 + h[1] : x1 - h[3], h[0], sz < 0 ? z0 + h[1] * 0.5 : z1 - h[2]]; };
      k.loft(lv(function (h) { return [c(h, 1, -1), c(h, -1, -1)]; }), 'bc', { win: true, flat: true }); k.loft(lv(function (h) { return [c(h, 1, 1), c(h, 1, -1)]; }), 'bc', { win: true, flat: true }); k.loft(lv(function (h) { return [c(h, -1, 1), c(h, 1, 1)]; }), 'bc', { win: true, flat: true }); k.loft(lv(function (h) { return [c(h, -1, -1), c(h, -1, 1)]; }), 'bc', { win: true, flat: true }); var t = H[6]; k.cap([x0 + t[1], z0 + t[1] * 0.5, x1 - t[3], z0 + t[1] * 0.5, x1 - t[3], z1 - t[2], x0 + t[1], z1 - t[2]], 66, 'bcQ'); k.box(1104, 1622, 30, 8, 65, 72, 'bcQ', { top: 'gravel' }); k.solid(1113.6, 1631.3, 51, 27.6, 0, 26); k.solid(1112, 1628, 46, 21, 26, 60);
    }
  });

  // ------------------------------------------------------------------ the Asser Levy baths (1908): a little Roman bath house, brick and limestone, two great arches for men and women
  S('al', { kind: 0, tex: 'brickold', wall: '#6b3f36' }); S('alW', { kind: 1, bay: 4.6, fh: 6, w: 2.4, h: 3, sill: 2, n: 2, dep: 0.25, wall: '#6b3f36', bl: 0, lit: 1 }, 'al'); S('alP', { kind: 0, tex: 'stone', wall: '#a59c8b', jw: 1.3, jh: 0.6 }); S('alC', { kind: 0, tex: 'stucco', wall: '#cdbf9c', rough: 0.6 }); S('alR', { kind: 0, tex: 'tar', wall: '#7d807c' });
  var AL = [[-16.5, -12.9], [-5.1, -1.5], [1.5, 5.1], [12.9, 16.5]];
  L.add('asserLevy', {
    x: 1900, z: 1707, local: true, near: 190, cut: [[1906.6, 1706.9, 3]],
    shell: function (k) {
      var M = k.rect(1889.8, 1682, 1910.9, 1732.2), E = k.rect(1910.9, 1696.9, 1929.5, 1717.1), F = k.rect(1881.5, 1690.7, 1889.8, 1723.7); k.prism(M, 0, 1.6, 'alP'); k.prism(M, 1.6, 8.8, 'alW', { fl: 1 }); k.prism(E, 0, 8.8, 'alW', { fl: 1, top: 'alR' }); [M, E].forEach(function (P) { D.crown(k, P, 8.2, 'alP', 0.5); }); k.cap(M, 8.9, 'alR'); k.prism(F, 0, 9.2, 'al', { sides: [0, 2], top: 'alR' });
      // the hall over the pool, lit from above
      k.prism(k.rect(1890.5, 1699.9, 1914.5, 1714.3), 8.8, 11.6, 'glow', { sides: [0, 2] }); k.prism(k.rect(1890.5, 1699.9, 1914.5, 1714.3), 8.8, 11.6, 'alP', { sides: [1, 3] }); k.at(1902.5, 1707.1, 0); k.gable(-12, 12, -7.2, 7.2, 11.6, 14.9, 'alR', 'alP', 0.4);
      k.at(1881.5, 1707.2, -PI / 2); k.face(-16.5, 0, 16.5, 0, 0, [0, 0, 33, 0, 33, 8.2, 0, 8.2], [k.arch(7.5, 1.6, 6.8, 2.5, 14), k.arch(25.5, 1.6, 6.8, 2.5, 14)], 'al', { deep: 0.6, fill: 'winBig', edge: 'alP' }); k.box(0, 0.35, 33, 0.7, 0, 1.6, 'alP');
      AL.forEach(function (p) { var c = (p[0] + p[1]) / 2; k.box(c, 0.7, 3.6, 1.4, 0, 1.7, 'alP'); k.row([c - 0.95, c + 0.95], 0.85, 0.44, 1.7, 7.6, 'alP', { n: 8 }); k.box(c, 0.75, 3.5, 1.5, 7.6, 9.3, 'alP', { under: true }); k.box(c, 0.85, 3.9, 1.9, 9, 9.35, 'alP', { plain: true, under: true }); });
      k.box(0, 0.2, 33, 0.6, 7.6, 9.1, 'alP', { under: true }); k.box(0, 0.35, 33.2, 1, 9, 9.3, 'alP', { plain: true, under: true });
      // the arms of the city over the middle
      k.box(0, 0.7, 2.4, 0.9, 9.3, 11.6, 'alP', { plain: true }); k.lathe(0, 0.7, [[1.1, 11.5], [0.8, 12.1], [0.3, 12.6], [0, 12.8]], 8, 'alP');
      k.at(); k.solid(1900.3, 1707.1, 10.6, 25.1, 0, 9); k.solid(1885.6, 1707.2, 4.1, 16.5, 0, 9.3); k.solid(1920.2, 1707, 9.3, 10.1, 0, 9); k.at(1881.5, 1707.2, -PI / 2); AL.forEach(function (p) { k.solid(1880.8, 1707.2 + (p[0] + p[1]) / 2, 0.7, 1.8, 0, 9); });
    },
    detail: function (k) {
      k.at(1881.5, 1707.2, -PI / 2); D.text(k, 'FREE PUBLIC BATHS', -9, 8, 0.52, 0.44, 'sash', { t: 1 }); D.text(k, 'CITY OF NEW YORK', 9, 8, 0.52, 0.44, 'sash', { t: 1 }); AL.forEach(function (p) { var c = (p[0] + p[1]) / 2; [-0.95, 0.95].forEach(function (d) { k.box(c + d, 0.8, 0.8, 0.8, 9.35, 10.6, 'alP', { plain: true }); k.lathe(c + d, 0.8, [[0.2, 10.6], [0.46, 11], [0.44, 11.6], [0.16, 11.8], [0, 12.2]], 7, 'alP'); }); });
      [-9, 9].forEach(function (u, q) {
        var i, x, y, h; k.steps(u, 1.4, 6.8, 1.6, 7, 'alP', 0.34); for (i = 0; i <= 14; i++) { var a = PI * i / 14, b = PI * (i + 1) / 14; if (i < 14) k.poly([[a, 3.42], [b, 3.42], [b, 4.05], [a, 4.05]].map(function (t) { return [u + Math.cos(t[0]) * t[1], 4.1 + Math.sin(t[0]) * t[1], 0.06]; }), 'alP', { n: [0, 0, 1] }); }
        k.box(u, 0.2, 0.8, 0.5, 7.1, 8, 'alP', { plain: true, under: true });
        // cream panels under a screen of small panes
        k.box(u, -0.42, 6.8, 0.12, 1.6, 3.4, 'alC', { plain: true }); for (x = -3; x <= 3; x += 0.86) { h = 4.1 + Math.sqrt(Math.max(0, 3.4 * 3.4 - x * x)); k.box(u + x, -0.46, 0.09, 0.08, 3.4, h, 'alC', { plain: true, top: null }); } for (y = 4.2; y < 7.4; y += 0.8) { h = Math.sqrt(3.4 * 3.4 - Math.pow(y - 4.1, 2)); k.box(u, -0.46, h * 2, 0.08, y, y + 0.09, 'alC', { plain: true }); }
        k.box(u, -0.2, 2, 0.4, 1.6, 4.4, 'alP', { plain: true }); k.quad([u - 0.7, 1.62, 0.02], [u + 0.7, 1.62, 0.02], [u + 0.7, 3.8, 0.02], [u - 0.7, 3.8, 0.02], 'door'); D.text(k, q ? 'WOMEN' : 'MEN', u, 3.95, 0.03, 0.26, 'sash', { t: 1 }); k.poly([[u - 1.3, 4.4, 0.05], [u + 1.3, 4.4, 0.05], [u, 5.1, 0.05]], 'alP', { n: [0, 0, 1] });
      });
      [[-11.9, -6.1], [6.1, 11.9]].forEach(function (r) { for (var x = r[0]; x <= r[1]; x += 0.5) k.box(x, 0.4, 0.2, 0.2, 9.3, 10.1, 'alP', { plain: true }); k.box((r[0] + r[1]) / 2, 0.4, r[1] - r[0] + 1.2, 0.4, 10.1, 10.35, 'alP', { plain: true, under: true }); });
      k.quad([-1.1, 4.6, 0.05], [1.1, 4.6, 0.05], [1.1, 7, 0.05], [-1.1, 7, 0.05], 'alP'); k.poly(k.arch(0, 1.9, 1.7, 1.4, 8).reduce(function (o, v, i) { if (i & 1) o[o.length - 1].push(v, 0.06); else o.push([v]); return o; }, []), 'sash', { n: [0, 0, 1] });
    }
  });

  // ------------------------------------------------------------------ St Francis Xavier (1882): grey granite, a Roman front, a porch you walk through on 16th Street
  S('fx', { kind: 5, bay: 5.4, fh: 11, w: 2.2, h: 5.4, sill: 3, n: 2, dep: 0.4, tex: 'stone', wall: '#8b8a84', jw: 1.2, jh: 0.6, mu: '#4a4b49', gl: '#7a7fa0', bl: 0, lit: 1 }); S('fxQ', { kind: 0 }, 'fx'); S('fxP', { kind: 0, tex: 'stone', wall: '#9b9992', jw: 1.6, jh: 0.8 });
  L.add('francisXavier', {
    x: 351.7, z: 2326, local: true, near: 200, cut: [[351.7, 2326, 3]],
    shell: function (k) {
      var X = 351.7; k.at(); k.prism(k.rect(344.3, 2299.8, 359.4, 2346), 0, 27, 'fx', { fl: 2, sides: [1, 3] }); k.prism([333.5, 2330.1, 369.8, 2330.1, 369.8, 2344.4, 333.5, 2344.4], 0, 27, 'fx', { fl: 2 }); [k.rect(339.4, 2300.4, 344.3, 2330.1), k.rect(359.4, 2300.4, 363.5, 2330.1)].forEach(function (P) { k.prism(P, 0, 18.6, 'fx', { fl: 1 }); D.crown(k, P, 18, 'fxP', 0.5); k.cap(P, 18.7, 'slate'); });
      var A = [344.3, 2344.4, 359.4, 2344.4, 357.6, 2353, 351.7, 2356, 345.8, 2353]; k.prism(A, 0, 27, 'fx', { fl: 2 }); k.at(X, 2322, PI / 2); k.gable(-24, 22, -7.6, 7.6, 27, 33.3, 'slate', 'fxQ', 0.5); k.at(X, 2337.2, 0); k.gable(-18.2, 18.2, -7.2, 7.2, 27, 33.3, 'slate', 'fxQ', 0.5); k.at(); for (var i = 1; i < 5; i++) { var a = i * 2, b = (i * 2 + 2) % 10; k.poly([[A[a], 27, A[a + 1]], [A[b], 27, A[b + 1]], [X, 33.2, 2344.4]], 'slate'); }
      // the front: arched window between paired pilasters, a pediment
      k.at(X, 2299.8, PI); k.face(-8.4, 0, 8.4, 0, 0, [0, 0, 16.8, 0, 16.8, 27, 0, 27], [k.arch(8.4, 15.2, 4.2, 5, 12), k.arch(8.4, 0.6, 2.6, 5.4, 10), k.arch(3.2, 0.6, 2, 4.2, 8), k.arch(13.6, 0.6, 2, 4.2, 8)], 'fxQ', { deep: 0.7, fill: 'winBig' }); [-7.4, -5.2, 5.2, 7.4].forEach(function (u) { k.box(u, 0.25, 1.1, 0.5, 13.4, 25, 'fxP', { plain: true }); k.box(u, 0.35, 1.4, 0.8, 24.2, 25, 'fxP', { plain: true, under: true }); }); [[-11.4, 5.6], [10.9, 5]].forEach(function (s) { k.box(s[0], -0.3, s[1], 0.8, 0, 18.7, 'fxQ', { top: 'fxP' }); k.box(s[0], -0.1, s[1] + 0.4, 1.4, 18.1, 18.9, 'fxP', { plain: true, under: true }); });
      k.box(0, 0.3, 17.4, 1, 25, 27.2, 'fxP', { under: true }); k.pediment(0, 27.2, 0.2, 17.8, 5.6, 1.2, 'fxP'); k.box(0, 0, 0.3, 0.3, 32.6, 36.4, 'fxP', { plain: true }); k.box(0, 0, 1.9, 0.3, 35, 35.3, 'fxP', { plain: true, under: true }); D.disc(k, 0, 29.3, 0.86, 0.9, 'winBig', 14);
      // the porch
      k.face(-9, 4.3, 9, 4.3, 0, [0, 0, 18, 0, 18, 10.6, 0, 10.6], [k.arch(9, 0, 3.6, 5.2, 12), k.arch(3.6, 0, 2.8, 4.6, 10), k.arch(14.4, 0, 2.8, 4.6, 10)], 'fxQ', { deep: 1 }); [[-9, 1], [9, -1]].forEach(function (s) { var a = [s[0], s[1] > 0 ? 0 : 4.3], b = [s[0], s[1] > 0 ? 4.3 : 0]; k.face(a[0], a[1], b[0], b[1], 0, [0, 0, 4.3, 0, 4.3, 10.6, 0, 10.6], [k.arch(2.15, 0, 2.2, 4.8, 8)], 'fxQ', { deep: 0.8 }); }); k.row([-8.3, -3, 3, 8.3], 5, 0.5, 0, 9.6, 'fxP', { n: 8 }); k.box(0, 2.6, 18.8, 5.6, 9.6, 11.2, 'fxP', { under: true, top: 'fxP' }); k.box(0, 2.8, 19.6, 6.4, 11, 11.4, 'fxP', { plain: true, under: true }); k.box(0, 5.2, 18.4, 0.5, 12.2, 12.5, 'fxP', { plain: true, under: true });
      k.at(); k.solid(X, 2322, 7.6, 22.2, 0, 30); k.solid(X, 2337.2, 18.2, 7.2, 0, 30); k.solid(X, 2349, 6, 6, 0, 27); k.solid(341.8, 2315.2, 2.5, 15, 0, 18.7); k.solid(361.5, 2315.2, 2.1, 15, 0, 18.7); [-8.3, -3, 3, 8.3].forEach(function (u) { k.solid(X - u, 2295.3, 0.8, 1, 0, 10); });
    },
    detail: function (k) {
      k.at(351.7, 2299.8, PI); k.steps(0, 0, 13, 0.6, 3, 'fxP', 0.35); for (var x = -9; x <= 9; x += 0.6) k.box(x, 5.2, 0.24, 0.24, 11.4, 12.2, 'fxP', { plain: true }); [-8.6, -3, 3, 8.6].forEach(function (u) { k.box(u, 5.2, 0.8, 0.7, 11.4, 12.8, 'fxP', { plain: true }); k.lathe(u, 5.2, [[0.2, 12.8], [0.42, 13.2], [0.36, 13.8], [0, 14.4]], 8, 'fxP'); }); [[0, 2.6, 5.4], [-5.2, 2, 4.2], [5.2, 2, 4.2]].forEach(function (d) { k.quad([d[0] - d[1] / 2, 0.6, -0.6], [d[0] + d[1] / 2, 0.6, -0.6], [d[0] + d[1] / 2, 0.6 + d[2], -0.6], [d[0] - d[1] / 2, 0.6 + d[2], -0.6], 'door'); }); D.text(k, 'ST FRANCIS XAVIER', 0, 10.1, 5.42, 0.6, 'sash', { t: 1 });
      [[-10.6, 1], [10.2, -1]].forEach(function (s) { k.tube([[s[0] - s[1] * 1.6, 19.4, 0], [s[0] - s[1] * 0.9, 20.6, 0], [s[0] + s[1] * 0.4, 21.6, 0], [s[0] + s[1] * 1.7, 24, 0]], 0.5, 6, 'fxP'); });
    }
  });
})();
