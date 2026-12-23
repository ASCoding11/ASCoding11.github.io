/*
 * Pocket parks and plazas between the towers: the water wall on 53rd Street, the falls on 51st, Dag Hammarskjold Plaza, and what every
 * small park with water gets: a round basin with a dish, or a pool (K.waters).
 */
(function () {
  'use strict';
  var K = RP.Parks, TAU = Math.PI * 2, Y = 0.15;
  function curtain(p, x0, x1, y, z, drop, out) { var J = [], n = Math.round((x1 - x0) / 0.24), i; for (i = 0; i < n; i++) J.push([x0 + (i + 0.5) * (x1 - x0) / n, y, z, 0.02, out || 0.25, 0, 0.05, 26, drop]); K.jets(p, J); }
  K.curtain = curtain;
  // 53rd Street: twelve locusts, white chairs of wire, and at the back the whole wall is falling water
  K.add('paley', { near: 130, ground: [['water', 0.3, [637, -681, 648, -681, 648, -679.2, 637, -679.2], true]],
    things: function (S, p) { K.scatter(p, S, ['pkwire1', 'pkwire2'], 638, -677, 647.4, -660, 1.9, 0.8); for (var i = 0; i < 17; i++) for (var j = 0; j < 4; j++) [-1, 1].forEach(function (e) { if (j === 3 && (i * 7 + (e > 0 ? 3 : 0)) % 5 < 2) return; S.add('pkivy', 642.55 + e * 5.72, Y + j * 1.35, -679.5 + i * 1.45, e < 0 ? Math.PI / 2 : -Math.PI / 2, 1 + (i * 5 + j * 3) % 4 * 0.04); }); [[638, -655.6], [647, -655.6]].forEach(function (q) { S.add('pkpot', q[0], Y, q[1], 0, 1.4); S.add('bedYellow', q[0], Y + 0.75, q[1], 1, 0.6); }); },
    build: [function (k) { k.box(642.5, -681.6, 12, 1.0, Y, Y + 6.3, 'pkSchist', { plain: true }); k.box(642.5, -681.3, 11.4, 1.3, Y + 6.2, Y + 6.45, 'pkGranite', { plain: true }); k.box(642.5, -679.1, 11.2, 0.35, Y - 0.1, Y + 0.5, 'pkGranite', { plain: true }); [636.55, 648.55].forEach(function (x) { k.box(x, -668.6, 0.4, 26, Y, Y + 6.2, 'pkBrick', { plain: true }); k.solid(x, -668.6, 0.2, 13, 0, Y + 6); }); k.box(637.8, -653.6, 2.6, 2.6, Y, Y + 3, 'pkBrick', { plain: true, top: 'pkSlate' }); k.solid(637.8, -653.6, 1.3, 1.3, 0, 3); [-655.2].forEach(function (z) { [640, 645.6].forEach(function (x) { k.box(x, z, 0.25, 0.25, Y, Y + 2.4, 'pkIron', { plain: true }); }); }); k.solid(642.5, -680.6, 6, 1.7, 0, Y + 0.5); k.solid(642.5, -681.6, 6, 0.5, 0, 6); }],
    here: function (p) { curtain(p, 637.4, 647.6, 6.5, -680.8, 6.1, 0.35); }, gone: K.jetsOff });
  // 51st Street: a cliff of rough granite blocks with a fall eight metres high
  K.add('greenacre', { near: 130, ground: [['water', 0.12, [1285, -531, 1299, -531, 1299, -527.6, 1285, -527.6], true]], things: function (S, p) { K.scatter(p, S, ['pkset1', 'pkset2', 'pkchair2'], 1282, -525, 1299, -503, 2.2, 0.75); },
    build: [function (k) { for (var i = 0; i < 11; i++) for (var j = 0; j < 5; j++) { var h = (i * 7 + j * 5) % 4 * 0.12; k.box(1286 + i * 1.25, -531.4 + h, 1.2, 1.2, Y + j * 1.55, Y + j * 1.55 + 1.5, (i + j) % 3 ? 'pkSchist' : 'pkGranite', { plain: true }); } k.box(1292.2, -527.4, 14, 0.4, Y - 0.1, Y + 0.45, 'pkSchist', { plain: true }); k.solid(1292.2, -531, 7, 0.9, 0, 8); k.solid(1292.2, -528.6, 7, 1.4, 0, Y + 0.45); }],
    here: function (p) { curtain(p, 1287.4, 1296.6, 7.9, -530.6, 7.6, 0.6); }, gone: K.jetsOff });
  // Dag Hammarskjold Plaza: a long walk of small steel temples with water running down inside
  K.add('dag', { near: 190, things: function (S, p) { K.scatter(p, S, ['bench'], 1445, -152, 1620, -147, 9, 0.8, null, null, { r: 0 }); }, build: [function (k) { for (var i = 0; i < 6; i++) { var x = 1452 + i * 31, z = -146.5; k.at(x, z, 0, Y); [-1.5, 1.5].forEach(function (a) { [-1.5, 1.5].forEach(function (b) { k.tube([[a, 0, b], [a, 3.1, b]], 0.06, 6, 'pkGreen'); }); }); k.lathe(0, 0, [[2.4, 3.1], [2.3, 3.25], [1.2, 3.9], [0.2, 4.4], [0, 4.9]], 4, 'pkCopper', { flat: true }); k.lathe(0, 0, [[0.9, 0], [0.9, 0.5], [0.8, 0.5], [0.75, 0.35], [0, 0.35]], 14, 'pkGranite'); k.lathe(0, 0, [[0.16, 0.3], [0.12, 1.1], [0.4, 1.3], [0.42, 1.38], [0, 1.35]], 12, 'pkGranite'); k.at(); k.solid(x, z, 0.8, 0.8, 0, Y + 1.2); } }] });
  K.add('acre', { grass: 0 });

  // every pool the map has in a park nobody built by hand: up to twelve metres across it is a fountain
  K.waters = function (k, p) {
    p.pools = []; if (p.own.here || p.own.dry) return; p.J.g.forEach(function (g) {
      if (g[0] !== 'water') return; var q = g[2], b = p.b, n = q.length, i, A = 0, cx = 0, cz = 0; for (i = 0; i < n; i += 2) { var j = (i + 2) % n, c = q[i] * q[j + 1] - q[j] * q[i + 1]; A += c; cx += (q[i] + q[j]) * c; cz += (q[i + 1] + q[j + 1]) * c; } cx = b[0] + cx / (3 * A) / 100; cz = b[1] + cz / (3 * A) / 100; A = Math.abs(A) / 20000; var P = 0; for (i = 0; i < n; i += 2) { j = (i + 2) % n; P += Math.hypot(q[j] - q[i], q[j + 1] - q[i + 1]) / 100; }
      var y = p.y(cx, cz), r = Math.sqrt(A / Math.PI), l = []; if (A < 3 || A > 420) return;
      for (i = 0; i < n; i += 2) l.push(b[0] + q[i] / 100, b[1] + q[i + 1] / 100); K.wall(k, l, y - 0.2, y + 0.42, 0.42, 'pkGranite', true, 0); for (i = 0; i < l.length; i += 2) { j = (i + 2) % l.length; var L = Math.hypot(l[j] - l[i], l[j + 1] - l[i + 1]); if (L > 0.3) k.solid((l[i] + l[j]) / 2, (l[i + 1] + l[j + 1]) / 2, L / 2, 0.21, y - 0.2, y + 0.42, Math.atan2(-(l[j + 1] - l[i + 1]), l[j] - l[i])); }
      var round = 4 * Math.PI * A / P / P > 0.8, d = round && r > 1.2; if (d) { K.bowl(k, cx, y, cz, Math.min(1.7, r * 0.4), Math.min(2.0, 0.7 + r * 0.28), 'pkGranite'); k.lathe(cx, cz, [[0.2, y + 1.2], [0.14, y + Math.min(2.6, 1.3 + r * 0.3)], [0, y + Math.min(2.65, 1.35 + r * 0.3)]], 8, 'pkBronze'); } p.pools.push([cx, y, cz, r, d]);
    });
    if (!p.pools.length) return; var J = []; p.pools.forEach(function (o) { var i, a, R = Math.min(1.7, o[3] * 0.4), h = Math.min(2.0, 0.7 + o[3] * 0.28); if (o[4]) { for (i = 0; i < 14; i++) { a = i / 14 * TAU; J.push([o[0] + Math.sin(a) * R, o[1] + h, o[2] + Math.cos(a) * R, 0.02, 0.35, a, 0.02, 22, h - 0.2]); } J.push([o[0], o[1] + h + 0.5, o[2], 0.5, 0.3, null, 0.02, 40, 0.5]); } else for (i = 0; i < 5; i++) { a = i * 2.4; J.push([o[0] + Math.sin(a) * o[3] * 0.3, o[1] + 0.1, o[2] + Math.cos(a) * o[3] * 0.3, 0.9, 0.3, null, 0.02, 30, 0]); } }); K.jets(p, J);
  };
})();
