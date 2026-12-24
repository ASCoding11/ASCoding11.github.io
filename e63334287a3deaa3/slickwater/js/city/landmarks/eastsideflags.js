/*
 * The flags of the missions to the United Nations, Murray Hill to Beekman Place: a real country's flag and a brass plate at the edge of the front.
 * Which house belongs to which country: the City's tax records (MapPLUTO, owner's name), and the line of each front the City's 3D model (tools/landmarks/tile.py), so a
 * flag hangs where a government owns the house, not where a mission only rents a floor. How high the pole sits and that there is one: judged, credits/eastside.md.
 * A line: id, the front from its left end to its right as you face it (x, z, x, z), how high the pole starts, how big the flag is (its height), the flag, what the plate says.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, S = L.style, PI = Math.PI;
  S('esFlG', { kind: 0, tex: 'stucco', wall: '#23794a', rough: 0.9, grit: 0.2 }); S('esFlS', { wall: '#5b9fd0' }, 'esFlG'); S('esFlO', { wall: '#d9782a' }, 'esFlG'); S('esFlN', { wall: '#2c4f9e' }, 'esFlG'); S('esFlR', { wall: '#bb2430' }, 'esFlG');
  var R = 'esFlR', W = 'clothW', K = 'clothK', Y = 'clothY', G = 'esFlG', B = 'esFlN', D = 'clothB', A = 'esFlS', O = 'esFlO';
  var ASPECT = 1.55;
  // what a flag is drawn with: u from the pole to the loose edge, v from the bottom to the top, both 0 to 1; f: emblems lie on both sides of the cloth
  function pen(k, x, y, z, len, h) {
    var t = 0.72, dy = Math.cos(t), dz = Math.sin(t), w = h * ASPECT;
    var at = function (u, v, o) { var s = len - h + h * v; return [x + Math.sin(u * 3.6 + v * 1.4 + x) * 0.06 * u + u * w * 0.5 + (o || 0), y + dy * s - u * w * 0.8, z + dz * s + u * w * 0.12]; }, P = {};
    k.tube([[x, y, z], [x, y + dy * len, z + dz * len]], [0.045, 0.028], 5, 'steel'); k.lathe(x, z + dz * len, [[0, y + dy * len - 0.05], [0.08, y + dy * len + 0.03], [0, y + dy * len + 0.1]], 6, 'gold');
    P.r = function (u0, u1, v0, v1, c) { var n = Math.max(1, Math.round((u1 - u0) * 4)), i; for (i = 0; i < n; i++) { var a = u0 + (u1 - u0) * i / n, b = u0 + (u1 - u0) * (i + 1) / n; k.leaf([at(a, v0), at(a, v1), at(b, v1), at(b, v0)], c); } };
    P.p = function (q, c) { [0.035, -0.035].forEach(function (o) { for (var i = 1; i < q.length - 1; i += 2) { var e = q[Math.min(i + 2, q.length - 1)]; k.leaf([at(q[0][0], q[0][1], o), at(q[i][0], q[i][1], o), at(q[i + 1][0], q[i + 1][1], o), at(e[0], e[1], o)], c); } }); };
    P.ring = function (u, v, r, n, c, a0, sq) { var q = [], i; for (i = 0; i < n; i++) { var a = (a0 || 0) + i * 2 * PI / n, l = r * (sq && i & 1 ? sq : 1); q.push([u + Math.cos(a) * l / ASPECT, v + Math.sin(a) * l]); } return q; };
    P.disc = function (u, v, r, c) { P.p(P.ring(u, v, r, 14), c); };
    P.star = function (u, v, r, c) { var q = P.ring(u, v, r, 10, c, PI / 2, 0.42); for (var i = 0; i < 5; i++) P.p([[u, v], q[(i * 2 + 9) % 10], q[i * 2], q[i * 2 + 1]], c); };
    P.moon = function (u, v, r, c, dir) { var i, n = 8, f = function (a, l, m) { return [u + (dir || 1) * (m + Math.cos(a) * l) / ASPECT, v + Math.sin(a) * l]; }; for (i = 0; i < n; i++) { var a = PI * (0.18 + 1.64 * i / n), b = PI * (0.18 + 1.64 * (i + 1) / n); P.p([f(a, r, 0), f(b, r, 0), f(b, r * 0.8, r * 0.24), f(a, r * 0.8, r * 0.24)], c); } };
    P.bars = function (l) { l.forEach(function (c, i) { P.r(0, 1, 1 - (i + 1) / l.length, 1 - i / l.length, c); }); };            // stripes, from the top
    P.cols = function (l) { l.forEach(function (c, i) { P.r(i / l.length, (i + 1) / l.length, 0, 1, c); }); };                        // stripes, from the pole
    P.tri = function (c, d) { P.p([[0, 0], [0, 1], [d || 0.42, 0.5]], c); };
    return P;
  }
  function band(p, q, c) { p.p([[q[0], q[1]], [q[2], q[3]], [q[4], q[5]], [q[6], q[7]]], c); }
  var F = {
    laos: function (p) { p.r(0, 1, 0.75, 1, R); p.r(0, 1, 0.25, 0.75, B); p.r(0, 1, 0, 0.25, R); p.disc(0.5, 0.5, 0.2, W); },
    marshall: function (p) { p.r(0, 1, 0, 1, D); p.p([[0, 0], [1, 0.72], [1, 0.88]], O); p.p([[0, 0], [1, 0.56], [1, 0.72]], W); p.star(0.2, 0.72, 0.2, W); },
    yemen: function (p) { p.bars([R, W, K]); },
    guineaeq: function (p) { p.bars([G, W, R]); p.tri(A, 0.25); },
    tonga: function (p) { p.r(0, 0.42, 0, 0.5, R); p.r(0.42, 1, 0, 1, R); p.r(0, 0.42, 0.5, 1, W); p.p([[0.17, 0.58], [0.25, 0.58], [0.25, 0.92], [0.17, 0.92]], R); p.p([[0.1, 0.7], [0.32, 0.7], [0.32, 0.8], [0.1, 0.8]], R); },
    ukraine: function (p) { p.bars([B, Y]); },
    niger: function (p) { p.bars([O, W, G]); p.disc(0.5, 0.5, 0.13, O); },
    palau: function (p) { p.r(0, 1, 0, 1, A); p.disc(0.44, 0.5, 0.3, Y); },
    latvia: function (p) { p.r(0, 1, 0.6, 1, 'clothR'); p.r(0, 1, 0.4, 0.6, W); p.r(0, 1, 0, 0.4, 'clothR'); },
    congo: function (p) { p.r(0, 1, 0, 1, Y); p.p([[0, 0], [0, 1], [0.66, 1]], G); p.p([[1, 1], [1, 0], [0.34, 0]], R); },
    mozambique: function (p) { p.r(0, 1, 0.68, 1, G); p.r(0, 1, 0.64, 0.68, W); p.r(0, 1, 0.36, 0.64, K); p.r(0, 1, 0.32, 0.36, W); p.r(0, 1, 0, 0.32, Y); p.tri(R, 0.44); p.star(0.15, 0.5, 0.15, Y); },
    eswatini: function (p) { p.r(0, 1, 0.8, 1, B); p.r(0, 1, 0.74, 0.8, Y); p.r(0, 1, 0.26, 0.74, 'clothR'); p.r(0, 1, 0.2, 0.26, Y); p.r(0, 1, 0, 0.2, B); p.p([[0.28, 0.5], [0.5, 0.64], [0.72, 0.5], [0.5, 0.36]], K); p.p([[0.4, 0.5], [0.5, 0.58], [0.6, 0.5], [0.5, 0.42]], W); },
    peru: function (p) { p.cols([R, W, R]); },
    sierra: function (p) { p.bars([G, W, A]); },
    germany: function (p) { p.bars([K, R, Y]); },
    safrica: function (p) { p.r(0, 1, 0.66, 1, R); p.r(0, 1, 0.58, 0.66, W); p.r(0, 1, 0.42, 0.58, G); p.r(0, 1, 0.34, 0.42, W); p.r(0, 1, 0, 0.34, B); p.p([[0, 0], [0, 1], [0.14, 1], [0.48, 0.58], [0.48, 0.42], [0.14, 0]], G); p.tri(K, 0.3); },
    libya: function (p) { p.r(0, 1, 0.75, 1, R); p.r(0, 1, 0.25, 0.75, K); p.r(0, 1, 0, 0.25, G); p.moon(0.48, 0.5, 0.13, W); p.star(0.56, 0.5, 0.06, W); },
    singapore: function (p) { p.bars([R, W]); p.moon(0.18, 0.75, 0.18, W); p.disc(0.27, 0.75, 0.07, W); },
    malta: function (p) { p.cols([W, R]); },
    algeria: function (p) { p.cols([G, W]); p.moon(0.5, 0.5, 0.24, R); p.star(0.56, 0.5, 0.11, R); },
    bahamas: function (p) { p.bars([A, Y, A]); p.tri(K); },
    venezuela: function (p) { p.bars([Y, B, R]); [-3, -2, -1, 0, 1, 2, 3].forEach(function (i) { p.disc(0.5 + Math.sin(i * 0.4) * 0.17, 0.32 + Math.cos(i * 0.4) * 0.25, 0.03, W); }); },
    emirates: function (p) { p.r(0, 0.25, 0, 1, R); p.r(0.25, 1, 0.667, 1, G); p.r(0.25, 1, 0.333, 0.667, W); p.r(0.25, 1, 0, 0.333, K); },
    botswana: function (p) { p.r(0, 1, 0.62, 1, A); p.r(0, 1, 0.57, 0.62, W); p.r(0, 1, 0.43, 0.57, K); p.r(0, 1, 0.38, 0.43, W); p.r(0, 1, 0, 0.38, A); },
    turkey: function (p) { p.r(0, 1, 0, 1, R); p.moon(0.36, 0.5, 0.25, W); p.star(0.54, 0.5, 0.12, W); },
    korea: function (p) { p.r(0, 1, 0, 1, W); p.disc(0.5, 0.5, 0.25, B); p.p([[0.34, 0.5], [0.36, 0.63], [0.42, 0.71], [0.5, 0.75], [0.58, 0.71], [0.64, 0.63], [0.66, 0.5], [0.58, 0.42], [0.5, 0.5], [0.42, 0.58]], R); [[0.2, 0.8, 1], [0.8, 0.8, -1], [0.2, 0.2, -1], [0.8, 0.2, 1]].forEach(function (q) { for (var i = -1; i < 2; i++) { var c = q[0] + i * 0.035, d = q[1] - q[2] * i * 0.055; p.p([[c - 0.05, d - q[2] * 0.08], [c - 0.035, d - q[2] * 0.1], [c + 0.05, d + q[2] * 0.08], [c + 0.035, d + q[2] * 0.1]], K); } }); },
    uganda: function (p) { p.bars([K, Y, R, K, Y, R]); p.disc(0.5, 0.5, 0.15, W); },
    nigeria: function (p) { p.cols([G, W, G]); },
    kuwait: function (p) { p.bars([G, W, R]); p.p([[0, 0], [0, 1], [0.25, 0.667], [0.25, 0.333]], K); },
    egypt: function (p) { p.bars([R, W, K]); p.disc(0.5, 0.5, 0.11, Y); },
    brunei: function (p) { p.r(0, 1, 0, 1, Y); p.p([[0, 1], [0, 0.72], [1, 0.22], [1, 0.52]], W); p.p([[0, 0.72], [0, 0.48], [1, 0], [1, 0.22]], K); p.disc(0.5, 0.48, 0.15, R); },
    india: function (p) { p.bars([O, W, G]); p.disc(0.5, 0.5, 0.13, D); p.disc(0.5, 0.5, 0.095, W); p.disc(0.5, 0.5, 0.03, D); },
    drcongo: function (p) { p.r(0, 1, 0, 1, A); p.p([[0, 0], [0, 0.26], [0.83, 1], [1, 1], [1, 0.74], [0.17, 0]], Y); p.p([[0, 0], [0, 0.18], [0.89, 1], [1, 1], [1, 0.82], [0.11, 0]], R); p.star(0.17, 0.76, 0.17, Y); },
    bhutan: function (p) { p.r(0, 1, 0, 1, O); p.p([[0, 0], [0, 1], [1, 1]], Y); band(p, [0.2, 0.2, 0.28, 0.12, 0.82, 0.78, 0.74, 0.86], W); },
    malaysia: function (p) { p.bars([R, W, R, W, R, W, R, W]); p.p([[0, 0.5], [0, 1], [0.5, 1], [0.5, 0.5]], D); p.moon(0.2, 0.75, 0.17, Y); p.star(0.32, 0.75, 0.12, Y); },
    guinea: function (p) { p.cols([R, Y, G]); },
    thailand: function (p) { p.r(0, 1, 0.833, 1, R); p.r(0, 1, 0.667, 0.833, W); p.r(0, 1, 0.333, 0.667, D); p.r(0, 1, 0.167, 0.333, W); p.r(0, 1, 0, 0.167, R); },
    rwanda: function (p) { p.r(0, 1, 0.5, 1, A); p.r(0, 1, 0.25, 0.5, Y); p.r(0, 1, 0, 0.25, G); p.star(0.82, 0.78, 0.13, Y); },
    indonesia: function (p) { p.bars([R, W]); },
    cuba: function (p) { p.bars([B, W, B, W, B]); p.tri(R, 0.5); p.star(0.17, 0.5, 0.15, W); },
    benin: function (p) { p.r(0, 0.4, 0, 1, G); p.r(0.4, 1, 0.5, 1, Y); p.r(0.4, 1, 0, 0.5, R); },
    mauritania: function (p) { p.r(0, 1, 0.8, 1, R); p.r(0, 1, 0.2, 0.8, G); p.r(0, 1, 0, 0.2, R); for (var i = 0; i < 6; i++) { var a = PI * (1.08 + 0.84 * i / 6), b = PI * (1.08 + 0.84 * (i + 1) / 6), f = function (c, r, d) { return [0.5 + Math.cos(c) * r / ASPECT, 0.56 + d + Math.sin(c) * r]; }; p.p([f(a, 0.27, 0), f(b, 0.27, 0), f(b, 0.24, 0.06), f(a, 0.24, 0.06)], Y); } p.star(0.5, 0.62, 0.09, Y); },
    romania: function (p) { p.cols([B, Y, R]); },
    guatemala: function (p) { p.cols([A, W, A]); p.disc(0.5, 0.5, 0.1, G); },
    namibia: function (p) { p.r(0, 1, 0, 1, W); p.p([[0, 1], [0, 0.3], [0.78, 1]], D); p.p([[1, 0], [1, 0.7], [0.22, 0]], G); p.p([[0, 0], [0, 0.22], [0.86, 1], [1, 1], [1, 0.78], [0.14, 0]], R); p.star(0.17, 0.78, 0.13, Y); },
    armenia: function (p) { p.bars([R, B, O]); },
    chad: function (p) { p.cols([D, Y, R]); },
    serbia: function (p) { p.bars([R, B, W]); },
    china: function (p) { p.r(0, 1, 0, 1, R); p.star(0.17, 0.74, 0.16, Y); [[0.34, 0.9], [0.41, 0.8], [0.41, 0.66], [0.34, 0.56]].forEach(function (q) { p.star(q[0], q[1], 0.055, Y); }); }
  };
  L.FLAGS = F; L.flagpen = pen;
  // the front as you face it from the street: its left end first
  var LIST = [
    ['44304', 1482.4, 81.4, 1461.6, 81.4, 5.6, 1.4, 'egypt', 'OF EGYPT', 1, 4.6],
    ['43305', 1483.2, 142.5, 1489.7, 142.5, 5.6, 1.4, 'malaysia', 'OF MALAYSIA'],
    ['43235', 1376.9, 142.4, 1381.9, 142.4, 5.2, 1.7, 'india', 'OF INDIA'],
    ['39124', 1004.2, 489.5, 997.9, 489.5, 5.6, 1.4, 'rwanda', 'OF RWANDA'],
    ['48318', 1523.9, -236.1, 1511.1, -236.1, 5.6, 1.4, 'singapore', 'OF SINGAPORE'],
    ['48309', 1467.8, -250.8, 1511.8, -250.8, 4.6, 1.4, 'libya', 'OF LIBYA'],
    ['46335', 1558.4, -100.1, 1573.8, -100.1, 8.5, 2, 'venezuela', 'OF VENEZUELA'],
    ['46315', 1497.2, -95.6, 1520.2, -96, 8.5, 2, 'emirates', 'U. A. EMIRATES'],
    ['46231', 1335.8, -96.1, 1344.1, -96.1, 5.6, 1.4, 'bahamas', 'OF THE BAHAMAS'],
    ['48326', 1542.9, -236.5, 1535.5, -236.5, 8.5, 2, 'algeria', 'OF ALGERIA'],
    ['45335', 1575.1, -22.7, 1585.8, -22.7, 8.5, 2, 'korea', 'REP. OF KOREA'],
    ['45336', 1590.8, 2, 1581.6, 2, 8.5, 2, 'uganda', 'OF UGANDA'],
    ['44319', 1520.5, 63.1, 1535.3, 63.1, 8.5, 2, 'kuwait', 'OF KUWAIT'],
    ['50331', 1536.6, -415.6, 1541.5, -415.6, 5.6, 1.4, 'latvia', 'OF LATVIA'],
    ['51333', 1536.9, -494.4, 1543.1, -494.4, 5.6, 1.4, 'marshall', 'MARSHALL ISLANDS'],
    ['51317', 1491.9, -494.2, 1497.4, -494.2, 5.6, 1.4, 'laos', 'OF LAOS'],
    ['51250', 1381.4, -474.8, 1375.6, -474.8, 5.6, 1.4, 'tonga', 'OF TONGA'],
    ['49241', 1348.6, -337.6, 1354.4, -337.6, 5.6, 1.4, 'peru', ''],
    ['49245', 1360, -337.6, 1365.2, -337.6, 5.6, 1.4, 'sierra', 'OF SIERRA LEONE'],
    ['51220', 1299.4, -474.8, 1291.7, -474.8, 5.6, 1.4, 'ukraine', 'OF UKRAINE'],
    ['50224', 1299.5, -394, 1294.2, -394, 5.6, 1.4, 'congo', ''],
    ['51242', 1357.2, -474.8, 1351.4, -474.8, 5.6, 1.4, 'guineaeq', 'EQUATORIAL GUINEA'],
    ['35249', 1382.1, 783.5, 1387.7, 783.4, 5.6, 1.4, 'malta', 'OF MALTA'],
    ['38325', 1543, 548, 1558.5, 547.9, 8.5, 2, 'indonesia', 'OF INDONESIA'],
    ['35350', 1635.1, 802, 1577.3, 801.9, 5.6, 1.4, 'china', 'OF CHINA'],
    ['39136', 1095.2, 488.5, 1086.4, 488.6, 4.6, 1.4, 'thailand', 'OF THAILAND'],
    ['39140', 1113.9, 487.8, 1106.5, 487.9, 5.6, 1.4, 'guinea', 'OF GUINEA'],
    ['46154', 1137.1, -76.6, 1127.3, -76.6, 5.6, 1.4, 'botswana', 'OF BOTSWANA'],
    ['51413', 1699.2, -494, 1705.2, -494, 5.6, 1.4, 'yemen', 'OF YEMEN'],
    ['50409', 1688.7, -415.4, 1694.8, -415.4, 5.6, 1.4, 'palau', 'OF PALAU'],
    ['50420', 1732.2, -393.5, 1725.9, -393.5, 5.6, 1.4, 'mozambique', 'OF MOZAMBIQUE'],
    ['35124', 979.3, 801.5, 972.8, 801.6, 4.6, 1.4, 'serbia', ''],
    ['36119', 990.3, 704.4, 995.2, 704.4, 5.6, 1.4, 'armenia', 'OF ARMENIA'],
    ['36129', 1014.8, 704.5, 1021.1, 704.5, 5.6, 1.4, 'chad', 'OF CHAD'],
    ['36135', 1033.1, 704.3, 1039.8, 704.3, 5.6, 1.4, 'namibia', 'OF NAMIBIA'],
    ['38116', 983.8, 567.8, 979.4, 567.8, 5.6, 1.4, 'mauritania', 'OF MAURITANIA'],
    ['49240', 1353.3, -314.3, 1347.6, -314.4, 5.6, 1.4, 'ukraine', ''],
    ['49230', 1330.1, -314.3, 1324.4, -314.3, 5.6, 1.4, 'safrica', ''],
    ['50408', 1695.4, -393.4, 1689.2, -393.4, 5.6, 1.4, 'eswatini', 'OF ESWATINI'],
    ['50417', 1712.4, -415.5, 1718.5, -415.5, 5.6, 1.4, 'niger', 'OF THE NIGER'],
    ['Brunei', 1634.6, 112.1, 1634.6, 96.7, 5.6, 1.4, 'brunei', 'BRUNEI DARUSSALAM'],
    ['Bhutan', 1634.6, 142.6, 1634.6, 134.7, 5.6, 1.4, 'bhutan', 'OF BHUTAN'],
    ['Congo', 1634.6, 134.7, 1634.6, 119.2, 5.6, 1.4, 'drcongo', ''],
    ['Turkey', 1634.6, -59.4, 1634.6, -77.7, 8.5, 2, 'turkey', ''],
    ['Nigeria', 1457.7, 57.2, 1457.7, 35.4, 8.5, 2, 'nigeria', 'OF NIGERIA'],
    ['Guatemala', 915.7, 597.2, 915.7, 604.9, 5.6, 1.4, 'guatemala', ''],
    ['Benin', 1023, 548.4, 1038.2, 548.4, 5.6, 1.4, 'benin', 'OF BENIN'],
    ['Korea32', 1008.4, 1049.2, 989.3, 1049.2, 8.5, 2, 'korea', ''],
    ['Romania', 1220.8, 567, 1220.8, 596.7, 6.5, 1.5, 'romania', ''],
    ['Germany', 1632, -292.6, 1632, -307.5, 8.5, 2, 'germany', 'OF GERMANY'],
    ['Cuba', 1061.9, 517.3, 1061.9, 548.1, 8.5, 1.6, 'cuba', 'OF CUBA']
  ];
  LIST.forEach(function (q) {
    var x0 = q[1], z0 = q[2], x1 = q[3], z1 = q[4], a = Math.atan2(-(z1 - z0), x1 - x0), l = Math.hypot(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, y = q[5], h = q[6];
    L.add('esFl' + q[0], { x: mx, z: mz, near: 110, high: y + 6, local: true, shell: function () {}, detail: function (k) {
      k.at(mx, mz, a); var n = q[9] || 1, i; for (i = 0; i < n; i++) F[q[7]](pen(k, n > 1 ? -l * 0.3 + l * 0.6 * i / (n - 1) : q[10] || 0, y, 0.1, h * 1.75, h));
      if (q[8]) { var w = Math.min(1.15, l * 0.2), u = -l / 2 + w / 2 + 0.12, t = Math.min(0.085, w * 0.92 / V.width(q[8], 1)); V.slab(k, u - w / 2, u + w / 2, 1.4, 1.95, 0.16, 'brass'); V.text(k, 'PERMANENT MISSION', u, 1.74, Math.min(0.08, w * 0.92 / V.width('PERMANENT MISSION', 1)), 0.18, 'vBlack', { w: 1 }); V.text(k, q[8], u, 1.52, t, 0.18, 'vBlack', { w: 1 }); }
      k.at();
    } });
  });
})();
