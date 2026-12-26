/*
 * Seward Park at Essex Street, Canal Street and East Broadway: the tall iron fence round it with its gates, the arch that says HESTER STREET over the walk where that street ends, and the two climbing frames
 * with teal roofs. The park's edge is the City's; the frames stand where the aerial photo of 2024 has them; how arch, fence and frames look: photographs (credits/lowereast.md).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, P0 = { plain: true }, C = ['lswR', 'lswB', 'lswG', 'lswY'];
  [['lswT', '#3f8f8a'], ['lswR', '#9c2a26'], ['lswB', '#2e4a86'], ['lswG', '#4d8a35'], ['lswY', '#c79a2c'], ['lswO', '#c4552a']].forEach(function (q) { S(q[0], { kind: 0, tex: 'stucco', wall: q[1], rough: 0.5 }); }); S('lswS', { kind: 0, tex: 'stucco', wall: '#8d9192', rough: 0.45, metal: 0.5 });
  function low() { return !!RP.R && RP.R.qname === 'low'; }
  // the fence, piece by piece; between two pieces a gate stands open
  var F = [[[1984.6, 4291.2], [1987.2, 4307.4]], [[1988.8, 4316], [1993.2, 4352], [1996.2, 4377]], [[1997.3, 4386.4], [2003.4, 4397.2]], [[2010, 4402.6], [2034, 4399.5]], [[2034, 4399.5], [2058, 4396.4]], [[2064, 4395.6], [2074.6, 4394], [2092, 4381.9]], [[2092, 4381.9], [2110.6, 4368.9]]], H = 2.15;
  L.add('leSewardFence', {
    local: true, x: 2030, z: 4350, near: 95, high: 2.2, cut: [],
    shell: function (k) { F.forEach(function (q) { for (var i = 1; i < q.length; i++) { var l = V.front(k, q[i - 1], q[i]); V.solid(k, 0, l, -0.08, 0.08, 0, H); k.box(l / 2, 0, l, 0.16, 0, 0.18, 'lswS', P0); [0.35, H - 0.2].forEach(function (y) { k.box(l / 2, 0, l, 0.045, y, y + 0.05, 'vIron', P0); }); } }); k.at(); },
    detail: F.map(function (q) { return function (k) { var g = low() ? 0.5 : 0.24; for (var i = 1; i < q.length; i++) { var l = V.front(k, q[i - 1], q[i]), n = Math.round(l / g), j; for (j = 0; j <= n; j++) { var x = j * l / n, big = j % 10 === 0 || j === n; if (big) { k.box(x, 0, 0.09, 0.09, 0, H + 0.12, 'vIron', P0); k.lathe(x, 0, [[0.07, H + 0.12], [0.02, H + 0.2], [0.05, H + 0.26], [0, H + 0.34]], 4, 'vIron'); } else k.tube([[x, 0.2, 0], [x, H, 0]], 0.012, 3, 'vIron'); } } k.at(); }; })
  });
  // the arch at the end of Hester Street
  var A = [1981.6, 4276.6], B = [1983.7, 4288.2];
  L.add('leHesterArch', {
    local: true, x: 1982.6, z: 4282.4, near: 90, high: 5, cut: [],
    shell: function (k) { var l = V.front(k, A, B); [0.35, l - 0.35].forEach(function (x) { V.solid(k, x - 0.35, x + 0.35, -0.12, 0.12, 0, 3.4); [-0.32, 0.32].forEach(function (d) { k.box(x + d, 0, 0.09, 0.09, 0, 3.7, 'vIron', P0); }); }); k.at(); },
    detail: function (k) {
      var l = V.front(k, A, B), m = l / 2, i, N = 20, R = function (t, o) { return [0.35 + (l - 0.7) * t, 3.0 + o + Math.sin(t * Math.PI) * 1.35, 0]; };
      [0, 0.34].forEach(function (o) { var P = []; for (i = 0; i <= N; i++) P.push(R(i / N, o)); k.tube(P, 0.035, 4, 'vIron'); }); for (i = 0; i <= N * 2; i++) k.tube([R(i / N / 2, 0), R(i / N / 2, 0.34)], 0.014, 3, 'vIron');
      [0.35, l - 0.35].forEach(function (x) { for (i = -3; i < 4; i++) k.tube([[x + i * 0.09, 0.1, 0], [x + i * 0.09, 3.5, 0]], 0.012, 3, 'vIron'); [0.3, 1.6, 3.2].forEach(function (y) { k.box(x, 0, 0.7, 0.05, y, y + 0.05, 'vIron', P0); }); k.lathe(x, 0, [[0.06, 3.7], [0.1, 3.8], [0, 4.05]], 5, 'vIron'); });
      var T = 'HESTER STREET', w = 0.44; for (i = 0; i < T.length; i++) if (T[i] !== ' ') { var x = m + (i - (T.length - 1) / 2) * w, t = (x - 0.35) / (l - 0.7), y = R(t, 0.42)[1]; V.text(k, T[i], x, y, 0.42, 0.02, 'vIron', { w: 1.2 }); }
      V.front(k, B, A); for (i = 0; i < T.length; i++) if (T[i] !== ' ') { x = m + (i - (T.length - 1) / 2) * w; y = R((x - 0.35) / (l - 0.7), 0.42)[1]; V.text(k, T[i], x, y, 0.42, 0.02, 'vIron', { w: 1.2 }); } k.at();
    }
  });
  // two climbing frames: decks at three heights in a zigzag, bright posts, grey rails, a teal hat on every second one
  var D = [[-8.2, 1.6, 0.9, 0], [-5.4, 0, 1.2, 1], [-2.6, -1.4, 1.2, 0], [0.2, 0, 1.5, 1], [3.0, -1.4, 1.2, 0], [5.8, 0, 1.2, 1], [8.4, 1.6, 0.9, 0]], SETS = [[2030.5, 4322, 0.13], [2036, 4362.5, 3.27]];
  if (RP.Parks && RP.Parks.claims) RP.Parks.claims.push(function (x, z, m) { return SETS.some(function (s) { return Math.abs(x - s[0]) < 11.5 + m && Math.abs(z - s[1]) < 5.5 + m; }); });
  SETS.forEach(function (s, si) {
    L.add('leSewardPlay' + si, {
      local: true, x: s[0], z: s[1], near: 85, high: 4, cut: [],
      shell: function (k) {
        k.at(s[0], s[1], s[2]); D.forEach(function (d, i) { V.solid(k, d[0] - 0.9, d[0] + 0.9, d[1] - 0.9, d[1] + 0.9, 0, d[2]); k.box(d[0], d[1], 1.8, 1.8, d[2] - 0.08, d[2], 'lswS', { plain: true, under: true, top: 'lswS' });
          if (d[3]) { var y = d[2] + 2.15, r = 1.75, q = 0.45, E = [[-1, 1], [1, 1], [1, -1], [-1, -1]], e; for (e = 0; e < 4; e++) { var a = E[e], b = E[(e + 1) % 4], P = [[d[0] + a[0] * r, y, d[1] + a[1] * r], [d[0] + b[0] * r, y, d[1] + b[1] * r], [d[0] + b[0] * q, y + 0.75, d[1] + b[1] * q], [d[0] + a[0] * q, y + 0.75, d[1] + a[1] * q]], n = [(a[0] + b[0]) * 0.25, 0.86, (a[1] + b[1]) * 0.25]; k.poly(P, 'lswT', { n: n }); k.poly(P.slice().reverse(), 'lswT', { n: [-n[0], -n[1], -n[2]] }); } k.box(d[0], d[1], q * 2, q * 2, y + 0.74, y + 0.8, 'lswT', { plain: true, top: 'lswT' }); } }); k.at();
      },
      detail: function (k) {
        k.at(s[0], s[1], s[2]); var j, g = low() ? 0.45 : 0.18;
        D.forEach(function (d, i) { [[-0.86, -0.86], [0.86, -0.86], [0.86, 0.86], [-0.86, 0.86]].forEach(function (p, q) { k.tube([[d[0] + p[0], 0, d[1] + p[1]], [d[0] + p[0], d[2] + (d[3] ? 2.2 : 1.05), d[1] + p[1]]], 0.06, 5, C[(i + q * (i % 2 ? 1 : 0) + si) % 4]); });
          [-0.86, 0.86].forEach(function (z) { [0.15, 0.9].forEach(function (y) { k.tube([[d[0] - 0.86, d[2] + y, d[1] + z], [d[0] + 0.86, d[2] + y, d[1] + z]], 0.022, 3, 'lswS'); }); for (j = 1; j * g < 1.7; j++) k.tube([[d[0] - 0.86 + j * g, d[2] + 0.15, d[1] + z], [d[0] - 0.86 + j * g, d[2] + 0.9, d[1] + z]], 0.01, 3, 'lswS'); });
          if (i) { var o = D[i - 1], mx = (d[0] + o[0]) / 2, mz = (d[1] + o[1]) / 2; k.quad([o[0] + 0.86, o[2], o[1] + 0.4], [d[0] - 0.86, d[2], d[1] + 0.4], [d[0] - 0.86, d[2], d[1] - 0.4], [o[0] + 0.86, o[2], o[1] - 0.4], 'lswS', P0); void mx; void mz; } });
        [[-2.6, -2.3, -1, 'lswO'], [3.0, -2.3, -1, 'lswR'], [0.2, 0.9, 1, 'lswY']].forEach(function (q, i) { var y0 = i === 2 ? 1.5 : 1.2, a = [q[0], y0, q[1]], n = 6, p = null, t; for (j = 0; j <= n; j++) { t = j / n; var y = y0 * (1 - t * t * (3 - 2 * t)) + 0.12, z = q[1] + q[2] * t * 2.6; if (p) { k.quad([q[0] - 0.28, p[0], p[1]], [q[0] + 0.28, p[0], p[1]], [q[0] + 0.28, y, z], [q[0] - 0.28, y, z], q[3], { plain: true, n: [0, 1, 0] }); k.quad([q[0] - 0.28, y, z], [q[0] + 0.28, y, z], [q[0] + 0.28, p[0], p[1]], [q[0] - 0.28, p[0], p[1]], q[3], { plain: true, n: [0, -1, 0] }); [-0.3, 0.3].forEach(function (e) { k.tube([[q[0] + e, p[0] + 0.08, p[1]], [q[0] + e, y + 0.08, z]], 0.05, 4, q[3]); }); } p = [y, z]; } void a; });
        [-9.6, 9.8].forEach(function (x, e) { for (j = 0; j < 5; j++) k.tube([[x - 0.4, 0.3 + j * 0.45, 1.2], [x + 0.4, 0.3 + j * 0.45, 1.2]], 0.02, 3, 'lswR'); [-0.42, 0.42].forEach(function (d) { k.tube([[x + d, 0, 1.2], [x + d, 2.2, 1.2]], 0.04, 4, C[e]); }); }); k.at();
      }
    });
  });
})();
