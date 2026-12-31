/* Chelsea and the High Line's neighbours, Seventh Avenue to the river (see chelsea.js for the shared pieces, L.D). Company and hotel names here are ours. */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, D = L.D;
  function pts(a) { var p = [], i; for (i = 0; i + 1 < a.length; i += 2) p.push([a[i], a[i + 1]]); return p; }
  // a tower between two outlines of the same number of corners, floor by floor (n), closed
  function twist(k, A, B, y0, y1, n, s, o) { var a = pts(A), b = pts(B), m = a.length, w = 0, h; for (h = 0; h < m; h++) w += a[h][0] * a[(h + 1) % m][1] - a[(h + 1) % m][0] * a[h][1]; if (w > 0) { a.reverse(); b.reverse(); } for (var e = 0; e < m; e++) { var q = [], i, f = (e + 1) % m; for (i = 0; i <= n; i++) { var t = i / n, y = y0 + (y1 - y0) * t, u = (o && o.ease ? o.ease(t) : t), g = function (j) { return [a[j][0] + (b[j][0] - a[j][0]) * u, y, a[j][1] + (b[j][1] - a[j][1]) * u]; }; q.push([g(e), g(f)]); } k.loft(q, s, { win: !(o && o.plain), flat: !!(o && o.flat) }); } }

  // ------------------------------------------------------------------ the Chelsea Hotel (1884): red brick, flowered iron balconies, an upright neon sign
  S('ch', { kind: 1, bay: 2.9, fh: 3.62, w: 1.15, h: 2.3, sill: 0.5, n: 1, dep: 0.3, px: 1, py: 2, tex: 'brick', wall: '#6a3d30', mu: '#c9c1b2', bl: 0.5, e: 0.9, bn: 1, bh: 0.18, sp: '#a3907c' }); S('chQ', { kind: 0 }, 'ch'); S('chB', { kind: 0, tex: 'stucco', wall: '#a3907c' }); S('chS', { kind: 1, bay: 4.6, fh: 4.4, w: 3.6, h: 3.5, sill: 0.4, n: 2, bl: 0, lit: 5, bn: 0, wall: '#5a2d24' }, 'ch'); S('chI', { kind: 0, tex: 'stucco', wall: '#1e2021', rough: 0.55 });
  L.add('chelseaHotel', {
    x: -104, z: 1782, local: true, near: 210, cut: [[-111.7, 1780.8, 3]],
    shell: function (k) {
      var B = [-129.9, 1768.8, -77.3, 1768.8, -77.3, 1795.1, -129.9, 1795.1], Y = 40.6; k.prism(B, 0, 4.4, 'chS', { fl: 1 }); k.prism(B, 4.4, Y - 3.6, 'ch', { fl: 9 }); D.band(k, B, 4.1, 'chB', 0.3); D.band(k, B, Y - 4, 'chB', 0.4); k.prism([-129.9, 1770, -77.3, 1770, -77.3, 1795.1, -129.9, 1795.1], Y - 3.6, Y - 1, 'chQ', { sides: [1, 2, 3], top: 'gravel' });
      // three gabled pavilions stand forward, slate roofs and dormers between them, big chimneys
      k.at(-103.6, 1768.8, PI); [[-22.3, 8], [0, 8.6], [22.3, 8]].forEach(function (g, i) { var x = g[0], w = g[1] / 2; k.prism([x - w, -1, x + w, -1, x + w, 0.9, x - w, 0.9], 4.4, Y, 'ch', { sides: [1, 2, 3], fl: 10, n: 2 }); k.face(x - w, 0.9, x + w, 0.9, Y, [0, 0, 2 * w, 0, 2 * w, 1.2, w, i === 1 ? 6.4 : 5.4, 0, 1.2], [k.arch(w, 0.5, 2, 1.4, 8)], 'chQ', { deep: 0.3, fill: 'winBig' }); k.gable && k.quad([x - w, Y + 1.2, 0.9], [x, Y + (i === 1 ? 6.4 : 5.4), 0.9], [x, Y + (i === 1 ? 6.4 : 5.4), -7], [x - w, Y + 1.2, -7], 'slate'); k.quad([x, Y + (i === 1 ? 6.4 : 5.4), 0.9], [x + w, Y + 1.2, 0.9], [x + w, Y + 1.2, -7], [x, Y + (i === 1 ? 6.4 : 5.4), -7], 'slate'); [x - w, x + w].forEach(function (q) { k.box(q, -3, 0.12, 8, Y - 3.6, Y + 1.2, 'chQ', { plain: true }); }); });
      [[-18.3, -4.3], [4.3, 18.3]].forEach(function (r) { k.quad([r[0], Y - 3.6, 0], [r[1], Y - 3.6, 0], [r[1], Y + 2.6, -4.6], [r[0], Y + 2.6, -4.6], 'slate'); for (var i = 0; i < 4; i++) { var x = r[0] + (i + 0.5) * (r[1] - r[0]) / 4; k.box(x, -1.3, 1.6, 2.4, Y - 3.4, Y - 0.6, 'chB', { plain: true }); k.quad([x - 0.5, Y - 3, -0.06], [x + 0.5, Y - 3, -0.06], [x + 0.5, Y - 1, -0.06], [x - 0.5, Y - 1, -0.06], 'dWin'); k.poly([[x - 0.95, Y - 0.6, 0], [x + 0.95, Y - 0.6, 0], [x, Y + 0.6, 0]], 'chB'); } }); [-18, -4.8, 4.8, 18].forEach(function (x) { k.box(x, -4.4, 2.4, 1.6, Y - 3.6, Y + 9, 'chQ', { plain: true, top: 'chB' }); k.box(x, -4.4, 2.8, 2, Y + 7.6, Y + 8.2, 'chB', { plain: true }); });
      for (var f = 0; f < 8; f++) [[-11.3, 13.8, 0], [11.3, 13.8, 0], [-22.3, 8.6, 0.9], [0, 9, 0.9], [22.3, 8.6, 0.9]].forEach(function (b) { k.box(b[0], b[2] + 0.55, b[1], 1.08, 8 + f * 3.62, 8.11 + f * 3.62, 'chI', { plain: true, under: true }); k.box(b[0], b[2] + 1.05, b[1], 0.05, 9.02 + f * 3.62, 9.07 + f * 3.62, 'chI', { plain: true }); });   // the balconies as seen from afar; their railings are detail
      // the sign: HOTEL down, the name across
      k.box(7.4, 2.3, 0.5, 2.2, 15.4, 28, 'black', { plain: true }); k.box(7.4, 2.6, 0.6, 5.2, 12.6, 15.2, 'black', { plain: true }); [1, -1].forEach(function (q) { k.at(-103.6 - 7.4 - q * 0.3, 1768.8 - 2.3, q * -PI / 2); D.text(k, 'HOTEL', 0, 26, 0.03, 1.6, 'neonR', { up: true, t: 1.2 }); D.text(k, 'BALCONY', q * 0.3, 13.2, 0.06, 1.1, 'neonW', { t: 1, wide: 0.75, gap: 1 }); }); k.at(); D.block(k, B, 40);
    },
    detail: [0, 1, 2, 3].map(function (part) { return function (k) {
      k.at(-103.6, 1768.8, PI); for (var f = part * 2; f < part * 2 + 2 && f < 8; f++) { var y = 8 + f * 3.62; [[-11.3, 13.8, 0], [11.3, 13.8, 0], [-22.3, 8.6, 0.9], [0, 9, 0.9], [22.3, 8.6, 0.9]].forEach(function (b, bi) { var x = b[0], w = b[1], z = b[2]; k.box(x, z + 0.55, w, 1.1, y, y + 0.12, 'chI', { plain: true, under: true }); k.box(x, z + 1.06, w, 0.07, y + 1, y + 1.07, 'chI', { plain: true }); k.box(x, z + 1.06, w, 0.05, y + 0.2, y + 0.25, 'chI', { plain: true }); var n = Math.round(w / 0.62); for (var i = 0; i <= n; i++) { var u = x - w / 2 + w * i / n; k.box(u, z + 1.06, 0.045, 0.045, y + 0.12, y + 1, 'chI', { plain: true, top: null }); if (i < n && (i + bi) % 2 === 0) D.disc(k, u + w / n / 2, y + 0.62, z + 1.08, 0.2, 'chI', 7); } }); }
      if (part === 0) { k.box(2.4, 2.2, 7, 4.4, 4, 4.5, 'awnR', { under: true }); D.text(k, 'THE BALCONY', 2.4, 4.08, 4.42, 0.34, 'white'); }
    }; })
  });

  // ------------------------------------------------------------------ London Terrace (1930): fourteen brick buildings round a hidden garden, a whole block. A tower on each corner of the avenues over two floors of pale stone with arches,
  // five houses between them on either street with striped feet, a gabled stone door each and a strip of garden; one floor of shops joins the towers. Outlines and steps from the laser scan, the rest after photographs
  S('lt', { kind: 1, bay: 2.8, fh: 2.95, w: 1.25, h: 1.65, sill: 0.75, n: 1, dep: 0.2, px: 2, py: 2, tex: 'brickbuff', wall: '#7b5942', mu: '#3a332c', bl: 0.5, e: 0.9 }); S('ltG', { kind: 5, bay: 5.2, fh: 5.1, w: 3, h: 4.2, sill: 0.35, px: 2, py: 3, bl: 0, lit: 3, tex: 'stone', jh: 0.7, jw: 1.4, wall: '#a39882', mu: '#23282a', e: 1 }, 'lt'); S('ltP', { kind: 0, tex: 'stone', jh: 0.7, jw: 1.4, wall: '#a39882' }); S('ltC', { kind: 0, tex: 'stucco', wall: '#a39882' }); S('ltQ', { kind: 0 }, 'lt');
  S('ltU', { kind: 5, bay: 1.35, fh: 3.1, w: 0.95, h: 2, sill: 0.6, px: 1, py: 2, dep: 0.25, e: 0 }, 'ltG'); S('ltR', { kind: 2, bay: 0, fh: 0.78, h: 0.26, mw: 0, tex: 'brickbuff', wall: '#7b5942', sp: '#a39882', e: 0 }); S('ltO', { kind: 1, bay: 1.7, fh: 3.1, w: 1.2, h: 1.8, sill: 0.8, px: 2, py: 2, dep: 0.15, tex: 'brickbuff', wall: '#7b5942', mu: '#2f2b27', bl: 0.5, e: 0 }); S('ltD', { kind: 0, tex: 'stucco', wall: '#221c18', rough: 0.4 }); S('ltH', { leaf: 1, kind: 0, tex: 'stucco', wall: '#33492a', rough: 1, grit: 1 });
  (function () {
    var V, P0 = { plain: true }, TW = [
      [0, 45.7, [-809, 1716.9, -791.1, 1716.9, -791.1, 1721.3, -770.9, 1721.3, -770.9, 1738.3, -809, 1738.3]], [45.7, 55.1, [-806.3, 1716.9, -791.1, 1716.9, -791.1, 1723.3, -774.7, 1723.3, -774.7, 1735.5, -783.4, 1735.5, -783.4, 1738, -797.1, 1738, -797.1, 1735.6, -806.3, 1735.6]],
      [55.1, 58.7, [-805.4, 1717.6, -795.8, 1717.6, -795.8, 1726.2, -775.9, 1726.2, -775.9, 1734.3, -805.4, 1734.3]], [58.7, 64.1, [-799.5, 1725.5, -786, 1725.5, -786, 1734.2, -799.5, 1734.2]]];
    function flip(P, ex, nz) { var Q = [], i; for (i = 0; i < P.length; i += 2) Q.push(ex ? -1374 - P[i] : P[i], nz ? 3416.6 - P[i + 1] : P[i + 1]); return Q; }
    function towers(e, f) { [0, 1].forEach(function (n) { f(e, n); }); }
    // the three sides of a tower's foot that look at a street or a yard door: [left, right] seen from outside
    function feet(k, e, n, f) { var P = L.wound(flip(TW[0][2], e, n)), i, m = P.length / 2; for (i = 0; i < m; i++) { var s = V.side(P, i), x = (s[0][0] + s[1][0]) / 2, z = (s[0][1] + s[1][1]) / 2, st = Math.abs(z - (n ? 1678.3 : 1738.3)) < 0.5, av = Math.abs(x - (e ? -565 : -809)) < 0.5, l = V.front(k, s[0], s[1]); f(l, st || av, av, st); } k.at(); }
    // the houses between: their street side as a front
    function houses(k, f) { for (var i = 0; i < 5; i++) { var a = -770.9 + i * 33.56, b = a + 33.56, l = V.front(k, [a, 1736.4], [b, 1736.4]); f(l, i); l = V.front(k, [b, 1680.2 + 4.3], [a, 1680.2 + 4.3]); f(l, i + 5); } k.at(); }
    function foot(k, e) {
      towers(e, function (e, n) {
          TW.forEach(function (t, i) { var P = flip(t[2], e, n), y0 = i ? t[0] : 8.6; k.prism(P, y0, t[1], 'lt', { fl: Math.round((t[1] - y0) / 2.95) }); k.cap(P, t[1], 'gravel'); D.band(k, P, t[1] - 0.6, 'ltC', i ? 0.3 : 0.45); if (i < 2) k.parapet(P, t[1], 0.9, 'ltQ'); V.hard(k, P, t[0], t[1]); }); D.band(k, flip(TW[0][2], e, n), 42.4, 'ltC', 0.2); D.tank(k, (e ? -583 : -791), n ? 1686.8 : 1729.8, 64.1, 2.2);
          feet(k, e, n, function (l, out) { if (!out) { k.wall(l, 0, 0, 0, 0, 8.6, 'ltQ', { e: 0 }); return; } var m = Math.max(1, Math.round(l / 5.2)), j, w = l / m; k.wall(l, 0, 0, 0, 0, 5.1, 'ltG', { n: m, fl: 1, e: 0 }); for (j = 0; j < m; j++) { var c = (j + 0.5) * w; k.wall(c - 1.35, 0, j * w, 0, 5.1, 8.6, 'ltP', P0); k.wall(c + 1.35, 0, c - 1.35, 0, 5.1, 8.6, 'ltU', { n: 2, fl: 1, e: 0 }); k.wall((j + 1) * w, 0, c + 1.35, 0, 5.1, 8.6, 'ltP', P0); } V.slab(k, 0, l, 8.3, 8.75, 0.35, 'ltC', { under: true }); });
        });
        var x = e ? [-582.7, -565] : [-809, -791.3], P = k.rect(x[0], 1699.7, x[1], 1716.9); k.prism(P, 0, 5.5, 'ltG', { fl: 1, sides: [1, 3], top: 'gravel' }); D.band(k, P, 5.2, 'ltC', 0.3, { sides: [1, 3] }); V.hard(k, P, 0, 5.5);
    }
    function near(k, e) {
        towers(e, function (e, n) { feet(k, e, n, function (l, out, av, st) {
          if (!out) return; var m = Math.max(1, Math.round(l / 5.2)), w = l / m, j, i, N = ['PENNY & CO BANK', 'THE GARDEN CELLAR', 'LEAF IT TO US', 'SLOW TOAST'][e * 2 + n]; for (j = 0; j < m; j++) { var c = (j + 0.5) * w; V.ring(k, c, 3.05, 3, 0.4, 0.14, 'ltC', { n: 9, inner: false }); [-0.68, 0.68].forEach(function (d) { V.ring(k, c + d, 7.2, 0.95, 0.16, 0.08, 'ltC', { n: 5, inner: false }); }); V.slab(k, c - 1.4, c + 1.4, 5.5, 5.68, 0.16, 'ltC', { under: true }); }
          V.slab(k, 0, l, 5, 5.2, 0.12, 'ltC', { under: true }); for (i = 0; i < l / 0.9 - 0.5; i++) V.slab(k, 0.3 + i * 0.9, 0.6 + i * 0.9, 7.95, 8.32, 0.28, 'ltC', { under: true, top: false }); if (st) { V.text(k, N, l / 2, 4.62, 0.3, 0.16, 'ltD', { w: 1.4 }); var x = (Math.floor(m / 2) + 0.5) * w; k.quad([x - 0.95, 0.12, 0.05], [x + 0.95, 0.12, 0.05], [x + 0.95, 2.6, 0.05], [x - 0.95, 2.6, 0.05], 'vDoor'); [1, m - 1].forEach(function (q) { V.lantern(k, q * w, 2.6, 0.35, 0.6); }); }
          else V.awning(k, w * 1 + 0.9, w * 2 - 0.9, 4.1, 1.2, e ? 'awGreen' : 'ltD', {}); }); });
    }
    // the towers on Tenth Avenue are a landmark of their own: the City keeps them in the next tile
    function ends(e) { return { shell: function (k) { V = RP.Villages; foot(k, e); }, detail: function (k) { V = RP.Villages; near(k, e); } }; }
    var W = ends(0); L.add('londonTerraceWest', { x: -794.3, z: 1709, local: true, near: 210, high: 64, cut: [[-794.3, 1709, 2]], shell: W.shell, detail: W.detail });
    L.add('londonTerrace', {
      x: -686.5, z: 1732, local: true, near: 210, high: 64, cut: [[-686.5, 1732, 2], [-686.5, 1694.1, 2], [-719.6, 1691.7, 2], [-719.8, 1730.7, 2], [-652.2, 1691.5, 2], [-652.9, 1730.3, 2], [-753.5, 1692.1, 2], [-753.7, 1730.8, 2], [-618.7, 1691.4, 2], [-618.4, 1730.6, 2], [-580.2, 1707.8, 2]],
      shell: function (k) {
        V = RP.Villages; foot(k, 1);
        [0, 1].forEach(function (r) {
          var z0 = r ? 1722.5 : 1684.5, z1 = r ? 1736.4 : 1698.5, i; k.wall(r ? -603.1 : -770.9, r ? z0 : z1, r ? -770.9 : -603.1, r ? z0 : z1, 0, 48.6, 'lt', { fl: 16 }); V.hard(k, k.rect(-770.9, z0, -603.1, z1), 0, 48.6); k.cap(k.rect(-770.9, z0, -603.1, z1), 48.6, 'gravel'); D.band(k, k.rect(-770.9, z0, -603.1, z1), 47.9, 'ltC', 0.35, { sides: [0, 2] });
          for (i = 0; i < 5; i++) { var cx = -770.9 + (i + 0.5) * 33.56, cz = r ? 1729.2 : 1691.8; k.box(cx, cz, 7, 7, 48.6, 60.3, 'ltQ', { top: 'gravel' }); D.band(k, k.rect(cx - 3.5, cz - 3.5, cx + 3.5, cz + 3.5), 59.4, 'ltC', 0.35); [-10.4, 10.4].forEach(function (d) { k.box(cx + d, r ? 1731.6 : 1689.4, 10, 9, 48.6, 51, 'lt', { fl: 1, top: 'gravel' }); }); }
        });
        houses(k, function (l) {
          k.wall(l, 0, 0, 0, 0, 6.3, 'ltR', { e: 0 }); k.wall(l, 0, 0, 0, 6.3, 48.6, 'lt', { fl: 14 }); [6.4, l - 6.4].forEach(function (x) { k.wall(x + 5, 0.9, x - 5, 0.9, 6.3, 48.6, 'lt', { fl: 14 }); k.wall(x + 5, 0.9, x - 5, 0.9, 0, 6.3, 'ltR', { e: 0 }); [[x - 5, 0.9, x - 5, 0], [x + 5, 0, x + 5, 0.9]].forEach(function (q) { k.wall(q[2], q[3], q[0], q[1], 0, 48.6, 'ltQ', P0); }); k.quad([x - 5, 48.6, 0.9], [x + 5, 48.6, 0.9], [x + 5, 48.6, 0], [x - 5, 48.6, 0], 'gravel', { n: [0, 1, 0] }); k.wall(x + 3.4, 0.93, x - 3.4, 0.93, 0, 6.2, 'ltO', { n: 4, fl: 2, e: 0 }); });
          // the door: a stone gable with a round arch, a storey and a half high
          var m = l / 2; V.slab(k, m - 2.7, m + 2.7, 0, 5.6, 0.7, 'ltC', { top: false }); k.poly([[m - 3, 5.6, 0.75], [m + 3, 5.6, 0.75], [m, 7.7, 0.75]], 'ltC', { n: [0, 0, 1] }); [[-3, 1], [3, -1]].forEach(function (q) { k.poly(q[1] > 0 ? [[m + q[0], 5.6, 0], [m + q[0], 5.6, 0.75], [m, 7.7, 0.75], [m, 7.7, 0]] : [[m + q[0], 5.6, 0.75], [m + q[0], 5.6, 0], [m, 7.7, 0], [m, 7.7, 0.75]], 'ltC', { n: [-q[1] * 0.57, 0.82, 0] }); });
          var A = [[m - 1.1, 0.1, 0.72], [m + 1.1, 0.1, 0.72]], i; for (i = 0; i <= 8; i++) A.push([m + Math.cos(Math.PI * i / 8) * 1.1, 2.7 + Math.sin(Math.PI * i / 8) * 1.1, 0.72]); k.poly(A, 'ltD', { n: [0, 0, 1], plain: true });
        });
      },
      detail: function (k) {
        V = RP.Villages; near(k, 1);
        houses(k, function (l, h) {
          var m = l / 2; V.ring(k, m, 2.7, 2.2, 0.35, 0.86, 'ltC', { n: 8, inner: false }); V.disc(k, m, 6.3, 0.34, 0.8, 'ltD', 10); [-1.7, 1.7].forEach(function (d) { V.slab(k, m + d - 0.14, m + d + 0.14, 0.2, 5.4, 0.85, 'ltC'); V.lantern(k, m + d * 1.25, 2.4, 1, 0.5); }); V.text(k, String(h < 5 ? 465 - h * 15 : 470 - (h - 5) * 15), m, 4.4, 0.42, 0.76, 'ltD', { w: 1.3 }); V.slab(k, m - 1.5, m + 1.5, 0, 0.16, 1.7, 'ltC');
          [[0.4, m - 3.1], [m + 3.1, l - 0.4]].forEach(function (q) { V.slab(k, q[0], q[1], 0, 0.95, 1.55, 'ltH', { z0: 1.05 }); V.rails(k, q[0], q[1], 1.75, 0.02, 1.05, { gap: 1.2 }); }); for (var y = 15.1; y < 46; y += 11.8) [6.4, l - 6.4].forEach(function (x) { V.slab(k, x - 5.05, x + 5.05, y, y + 0.22, 1.05, 'ltC', { under: true, z0: 0.9 }); });
        });
      }
    });
  })();

  // ------------------------------------------------------------------ the General Theological Seminary: a brick close with a square bell tower
  S('se', { kind: 1, bay: 3.2, fh: 3.7, w: 1.5, h: 1.9, sill: 0.8, n: 2, mw: 0.22, dep: 0.35, px: 2, py: 3, tex: 'brickold', wall: '#5b463a', mu: '#a7977f', bl: 0.2, e: 0.9 }); S('seA', { kind: 5, bay: 4, fh: 12, w: 1.5, h: 7.5, sill: 2.4, n: 1, py: 6, gl: '#b3a8c9', lit: 2 }, 'se'); S('seQ', { kind: 0 }, 'se'); S('seP', { kind: 0, tex: 'stucco', wall: '#a7977f' }); S('seB', { kind: 5, bay: 3, fh: 8, w: 1.3, h: 6.4, sill: 0.8, py: 5 }, 'se');
  L.add('seminary', {
    x: -668, z: 1940, local: true, near: 190, cut: [[-674.3, 1937.7, 2]],
    shell: function (k) {
      var row = function (x0, x1, z0, z1, h, r, s) { k.at(); k.prism(k.rect(x0, z0, x1, z1), 0, h, s || 'se'); k.at((x0 + x1) / 2, (z0 + z1) / 2, 0); k.gable(-(x1 - x0) / 2, (x1 - x0) / 2, -(z1 - z0) / 2, (z1 - z0) / 2, h, h + r, 'slate', 'seQ', 0.3); k.at(); }; row(-713.6, -686, 1926.3, 1937.4, 14.6, 4.2); row(-662, -592.4, 1926.5, 1936.2, 14.6, 4.1);
      // the chapel reaches into the garden, the tower at its street end
      k.at(-678.8, 1941, PI / 2); k.prism([-14.8, -5.8, 14.8, -5.8, 14.8, 5.8, -14.8, 5.8], 0, 14, 'seA', { fl: 1 }); k.gable(-14.8, 14.8, -5.8, 5.8, 14, 21.1, 'slate', 'seQ', 0.3); k.at(); var T = [-672.6, 1929.8, -664.4, 1929.8, -664.4, 1938.4, -672.6, 1938.4]; k.prism(T, 0, 24, 'seQ'); k.prism(T, 24, 33.6, 'seB', { fl: 1, n: 2 }); [11.6, 23.6, 33.2].forEach(function (y) { D.band(k, T, y, 'seP', 0.2); }); k.cap(T, 33.8, 'gravel'); k.parapet(T, 33.8, 1.4, 'seP'); [[-672.4, 1930], [-664.6, 1930], [-664.6, 1938.2], [-672.4, 1938.2]].forEach(function (c) { k.lathe(c[0], c[1], [[0.75, 24], [0.65, 35.6], [0.85, 35.9], [0, 39.6]], 6, 'seP', { flat: true }); }); for (var x = -658; x < -594; x += 9.6) { k.box(x, 1927.2, 2.6, 2, 14.2, 17.2, 'seP', { plain: true }); k.quad([x + 0.8, 14.8, 1926.17], [x - 0.8, 14.8, 1926.17], [x - 0.8, 16.6, 1926.17], [x + 0.8, 16.6, 1926.17], 'dWin'); k.box(x + 4.8, 1931.4, 1.5, 1.2, 17, 21.4, 'seQ', { plain: true }); }
      k.solid(-699.8, 1931.8, 13.8, 5.6, 0, 17); k.solid(-627.2, 1931.3, 34.8, 4.9, 0, 17); k.solid(-678.8, 1941, 5.8, 14.8, 0, 16); k.solid(-668.5, 1934, 4.2, 4.4, 0, 34);
    }
  });

  // ------------------------------------------------------------------ Chelsea Market: a biscuit factory of a dozen brick buildings (1890s to 1930s), the High Line running through its west end
  S('mk', { kind: 1, bay: 5.2, fh: 4.4, w: 3.6, h: 2.8, sill: 1.0, n: 3, mw: 0.2, dep: 0.3, px: 1, py: 2, tex: 'brick', wall: '#664739', mu: '#3b4a45', bl: 0.1, e: 1.1, bn: 3, bh: 0.35, sp: '#a8987c' }); S('mkB', { tex: 'brickbuff', wall: '#8f7257' }, 'mk'); S('mkQ', { kind: 0 }, 'mk'); S('mkP', { kind: 0, tex: 'stucco', wall: '#b0a288' }); S('mkS', { fh: 5, w: 4, h: 3.9, sill: 0.5, n: 2, bl: 0, lit: 5, bn: 0, py: 1 }, 'mk'); S('mkGr', { kind: 1, bay: 2.4, fh: 3.8, w: 1.8, h: 2.4, sill: 0.7, n: 1, py: 2, tex: 'stucco', wall: '#58685f', mu: '#38443f', bl: 0, e: 0.4 });
  L.add('market', {
    x: -687, z: 2329, local: true, near: 230, high: 40, cut: [[-688.6, 2328.9, 3], [-822.3, 2332.8, 2], [-736.5, 2369.5, 2]],
    shell: function (k) {
      var part = function (x0, x1, z0, z1, h, s, o) { var P = k.rect(x0, z0, x1, z1); RP.Villages.hard(k, P, o === 5.2 ? 0 : o || 0, h); k.prism(P, o || 0, h, s, { sides: [0, 1, 2, 3], v0: 0 }); k.cap(P, h, 'gravel'); k.parapet(P, h, 1, 'mkP'); }; var B = k.rect(-788, 2298, -565, 2360.6); k.prism(B, 0, 5.2, 'mkS', { fl: 1 }); D.band(k, B, 4.9, 'mkP', 0.35);
      part(-595.5, -565, 2330.4, 2360.6, 36.8, 'mk', 5.2); part(-595.5, -565, 2312.5, 2330.4, 15.2, 'mk', 5.2); part(-633.8, -603.5, 2298, 2330.4, 25.2, 'mk', 5.2); part(-617.5, -595.5, 2335.5, 2360.6, 28.2, 'mk', 5.2); part(-650.6, -617.5, 2335.5, 2360.6, 28.2, 'mk', 5.2); part(-672, -633.8, 2298, 2331, 28.4, 'mkB', 5.2); part(-664.2, -653.5, 2298.1, 2360.5, 32.2, 'mkB', 28.2); part(-672, -664.2, 2331, 2360.6, 28.2, 'mkB', 5.2); part(-749.7, -672, 2298, 2326, 36.6, 'mk', 5.2); part(-679, -672, 2338, 2360.6, 28.2, 'mkB', 5.2); part(-736.5, -679, 2338, 2360.6, 27, 'mk', 5.2); part(-788, -736.5, 2338, 2360.6, 31.4, 'mkB', 5.2); part(-788, -754.5, 2298, 2338, 30.6, 'mkB', 5.2); part(-808.5, -788, 2298, 2360.6, 27.4, 'mkB', 14.6); k.cap(B, 5.2, 'gravel'); k.cap(k.rect(-808.5, 2298, -788, 2360.6), 14.6, 'mkP', { down: true });
      for (var i = 0; i < 6; i++) k.box(-809.6, 2300 + i * 11.8, 1.2, 1.6, 0, 14.6, 'mkQ', { plain: true, top: null });
      // the corner of Ninth Avenue: a tower a storey higher, a long iron canopy, the market's name
      var T = k.rect(-572.2, 2353.2, -564.6, 2361); k.prism(T, 5.2, 41, 'mkQ', { sides: [1, 2] }); D.crown(k, T, 39.4, 'mkP', 0.9); k.prism(T, 36.8, 41, 'mkQ', { sides: [0, 3], top: 'gravel' }); [6, 10.4, 14.8, 19.2, 23.6, 28, 32.4].forEach(function (y) { [[-568.4, 2361, 0], [-564.6, 2357.1, PI / 2]].forEach(function (f) { k.at(f[0], f[1], f[2]); k.quad([-1.3, y + 0.9, 0.05], [1.3, y + 0.9, 0.05], [1.3, y + 3.4, 0.05], [-1.3, y + 3.4, 0.05], 'dWin'); }); }); k.at(-565, 2332, PI / 2); k.box(-2, 1.6, 46, 3.2, 5, 5.35, 'chI', { under: true }); D.text(k, 'BISCUIT MARKET', -8, 5.5, 2.9, 1.5, 'neonY', { t: 1.3, wide: 0.75 });
      // the enclosed bridges: over Tenth Avenue, and one storey, twelve metres up, over 15th Street (where the laser scan has it)
      k.at(); k.box(-825.3, 2331.6, 33, 9.6, 10.4, 18.4, 'mkGr', { fl: 2, top: 'copper', under: true }); k.box(-735.8, 2370.3, 4.5, 19.6, 12, 16.4, 'mkGr', { fl: 1, top: 'copper', under: true }); k.solid(-735.8, 2370.3, 2.25, 9.8, 12, 16.4, 0); RP.Villages.hard(k, B, 0, 5.2); for (i = 0; i < 6; i++) k.solid(-809.6, 2300 + i * 11.8, 0.6, 0.8, 0, 14); D.tank(k, -659, 2312, 32.2, 2.6); D.tank(k, -735, 2312, 36.6, 2.8);
    },
    detail: function (k) { k.at(-565, 2332, PI / 2); for (var i = 0; i < 10; i++) k.tube([[-24 + i * 4.9, 5.4, 3], [-24 + i * 4.9, 8.6, 0.1]], 0.05, 4, 'chI'); [-24, -12, 0, 12].forEach(function (x) { k.box(x, 0.1, 3, 0.2, 0.3, 4.4, 'door', { plain: true }); }); k.at(); D.along(k, k.rect(-788, 2298, -565, 2360.6), 10.4, function (u, i) { k.box(0, 0.7, 4.4, 1.4, 4.1, 4.3, 'chI', { under: true, plain: true }); void u; void i; }, { e: 3, only: [2] }); }
  });

  // ------------------------------------------------------------------ 111 Eighth Avenue (1932): once a port authority's freight terminal; a deco mountain that fills its block
  S('e1', { kind: 1, bay: 6.0, fh: 4.3, w: 4.7, h: 2.6, sill: 0.95, n: 3, mw: 0.2, dep: 0.25, px: 1, py: 2, tex: 'brickbuff', wall: '#8d7560', mu: '#4a5150', bl: 0.35, e: 1.3, span: 1, sp: '#75604e' }); S('e1P', { kind: 0, tex: 'stucco', wall: '#b1a48e' }); S('e1Q', { kind: 0 }, 'e1'); S('e1S', { fh: 7, h: 5.6, sill: 0.6, w: 4.8, tex: 'stucco', wall: '#4c4742', bl: 0, lit: 5, span: 0, py: 1 }, 'e1');
  L.add('eighth111', {
    x: -412, z: 2329, local: true, near: 230, high: 80, cut: [[-406.5, 2330.1, 3]],
    shell: function (k) {
      var B = k.rect(-534, 2298, -291, 2360.5), M = [-534, 2298.2, -484.8, 2298.2, -484.8, 2307, -340.8, 2307, -340.8, 2298.2, -291, 2298.2, -291, 2360.4, -340.8, 2360.4, -340.8, 2351, -484.8, 2351, -484.8, 2360.4, -534, 2360.4], N = [-533.8, 2310.9, -527.8, 2310.9, -527.8, 2304.4, -492, 2304.4, -484.8, 2314, -346.8, 2314, -340.6, 2308, -326.6, 2303.6, -304.6, 2303.6, -297.5, 2308, -297.5, 2350.2, -304.6, 2354.4, -326.6, 2354.4, -340.6, 2349, -346.8, 2344, -478.8, 2344, -492, 2354, -527.8, 2354, -527.8, 2347, -533.8, 2347];
      k.prism(B, 0, 7.4, 'e1S', { fl: 1 }); k.prism(B, 7.4, 33.6, 'e1', { fl: 6 }); D.band(k, B, 7, 'e1P', 0.4); D.band(k, B, 33, 'e1P', 0.4); k.cap(B, 33.6, 'gravel'); k.prism(M, 33.6, 60.9, 'e1', { fl: 6 }); D.band(k, M, 60.3, 'e1P', 0.35); k.cap(M, 60.9, 'gravel'); k.prism(N, 60.9, 70.5, 'e1', { fl: 2 }); k.cap(N, 70.5, 'gravel'); k.prism(k.rect(-484, 2314.2, -388, 2343.8), 70.5, 76.4, 'e1Q', { top: 'gravel' }); D.band(k, N, 70, 'e1P', 0.35); k.prism(k.rect(-346.8, 2314, -297.5, 2344), 70.5, 78.2, 'e1', { fl: 2, top: 'gravel' }); k.prism(k.rect(-520, 2310, -485, 2347), 70.5, 78.2, 'e1', { fl: 2, top: 'gravel' }); k.prism(k.rect(-520.5, 2321, -506, 2336.7), 78.2, 90, 'e1Q', { top: 'gravel' }); k.prism(k.rect(-423.8, 2321.3, -401.8, 2336.2), 70.5, 81.4, 'e1Q', { top: 'gravel' }); k.prism(k.rect(-459.5, 2331.4, -436.7, 2344.2), 70.5, 81, 'e1Q', { top: 'gravel' });
      k.at(-291, 2329.2, PI / 2); [-24, -12, 12, 24].forEach(function (x) { k.box(x, 0.35, 1.5, 0.8, 7.4, 62.6, 'e1P', { plain: true }); }); k.box(0, 0.5, 19, 1.2, 0, 11, 'e1P', { plain: true }); k.quad([-7, 0.3, 1.13], [7, 0.3, 1.13], [7, 8, 1.13], [-7, 8, 1.13], 'door'); D.text(k, '111 EIGHTH AVENUE', 0, 9, 1.13, 0.9, 'gold', { t: 1.1, wide: 0.8 }); k.at(); D.block(k, B, 60);
    }
  });

  // ------------------------------------------------------------------ the porthole hotels on 16th and 17th Streets: white tile (1966), and bent steel
  S('mt', { kind: 0, tex: 'stucco', wall: '#b9b8b3', jw: 1.2, jh: 1.2, rough: 0.35, grit: 0.35 }); S('mtG', { kind: 1, bay: 4, fh: 3.8, w: 3.6, h: 2.8, sill: 0.5, n: 2, tex: 'stucco', wall: '#b9b8b3', bl: 0, lit: 4 }); S('mtW', { kind: 0, tex: 'stucco', wall: '#26313b', rough: 0.12, grit: 0.1 }); S('mtL', { kind: 4, tex: 'stucco', wall: '#ffd9a0', sp: '#39454f', glow: 0.7, grit: 0.1 }); S('drS', { kind: 0, tex: 'stucco', wall: '#8f9598', metal: 0.85, rough: 0.34, jw: 2.2, jh: 1.1, grit: 0.2 });
  function ports(k, w, y0, nx, ny, sx, sy, r, z, n) { for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var x = (i - (nx - 1) / 2) * sx, y = y0 + j * sy, q = typeof r === 'function' ? r(i, j) : r; if (q) D.disc(k, x, y, z, q, (i * 7 + j * 13 + i * j) % 4 === 0 ? 'mtL' : 'mtW', n || 9); } void w; }
  L.add('maritimeHotel', {
    x: -518, z: 2252, local: true, near: 200, cut: [[-513.4, 2254.4, 2]],
    shell: function (k) {
      k.prism(k.rect(-534, 2223.4, -514.8, 2279.6), 0, 7.1, 'mtG', { fl: 2, top: 'mtW' }); k.prism(k.rect(-534, 2223.4, -504.4, 2242), 7.1, 10.5, 'mtG', { fl: 1, top: 'gravel' }); k.prism(k.rect(-514.8, 2223.4, -504.4, 2232.8), 0, 7.1, 'mtG', { fl: 2 }); k.prism(k.rect(-534, 2262.7, -514.8, 2279.6), 7.1, 10.5, 'mtG', { fl: 2, top: 'gravel' }); var T = k.rect(-514.8, 2232.8, -504.1, 2279.5); k.prism(T, 0, 48.6, 'mt', { top: 'gravel' }); k.box(-507.5, 2256, 7, 30, 48.6, 52.6, 'mt', { top: 'gravel' }); k.at(-514.8, 2256.15, -PI / 2); ports(k, 46, 13.4, 13, 12, 3.45, 2.95, 0.82, 0.06, 9); k.at(-504.1, 2256.15, PI / 2); ports(k, 46, 13.4, 13, 12, 3.45, 2.95, 0.82, 0.06, 7); k.at(); k.solid(-524.4, 2251.5, 9.6, 28, 0, 7.1); k.solid(-519.2, 2232.7, 14.8, 9.3, 0, 10.5); k.solid(-524.4, 2271.1, 9.6, 8.4, 0, 10.5); k.solid(-509.5, 2256, 5.4, 23.4, 0, 48);
    },
    detail: function (k) { k.at(-514.8, 2256.15, -PI / 2); for (var j = 0; j < 12; j++) for (var i = 0; i < 13; i++) k.lathe && k.poly([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (q) { var a = q * PI / 5; return [(i - 6) * 3.45 + Math.cos(a) * 0.98, 13.4 + j * 2.95 + Math.sin(a) * 0.98, 0.04]; }), 'steel', { n: [0, 0, 1] }); k.at(-534, 2252.4, -PI / 2); D.text(k, 'THE SEASICK', 0, 5.6, 0.1, 1.1, 'neonB', { t: 1.1 }); }
  });
  L.add('dream', {
    x: -480, z: 2252, local: true, near: 190, cut: [[-478.8, 2249.3, 2], [-492.3, 2265.4, 2]],
    shell: function (k) {
      // 17th Street: a sheet that leans back, terraces behind it; a court; 16th Street: upright, folded back under the roof like a turned page. Shape and heights from the laser scan of 2017
      var A = -504.6, B = -451.6, M = [A, 2229, B, 2229, B, 2242.6, A, 2242.6], H = RP.Villages.hard; H(k, M, 0, 45.4); H(k, k.rect(A, 2222.6, B, 2229), 0, 14); H(k, k.rect(-488.9, 2257, -466.3, 2278.7), 0, 27.4); k.prism(k.rect(A, 2222.6, B, 2229), 0, 5.4, 'mtG', { fl: 1 }); k.prism(M, 0, 45.4, 'drS', { top: 'gravel', sides: [1, 2, 3] }); k.quad([B, 5.4, 2222.6], [A, 5.4, 2222.6], [A, 45.4, 2229], [B, 45.4, 2229], 'drS'); [[A, -1], [B, 1]].forEach(function (e) { k.poly([[e[0], 5.4, 2222.6], [e[0], 45.4, 2229], [e[0], 5.4, 2229]], 'drS', { n: [e[1], 0, 0] }); });
      k.box(-455, 2237.6, 6.8, 6.2, 45.4, 50.2, 'drS', { top: 'gravel' }); k.box(-499.8, 2238, 9.8, 7.6, 45.4, 50.2, 'drS', { top: 'gravel' }); [[k.rect(-496.7, 2242.6, B, 2250.4), 6, 'mtG'], [k.rect(-489, 2250.4, -466.3, 2257), 9.8, 'mtG'], [k.rect(A, 2242.6, -496.7, 2278.8), 18.4, 'drS'], [k.rect(-496.7, 2251.3, -488.9, 2279), 9.1, 'mtG']].forEach(function (p) { H(k, p[0], 0, p[1]); k.prism(p[0], 0, p[1], p[2], { fl: 1, top: 'gravel' }); });
      k.prism(k.rect(-488.9, 2257, -466.3, 2278.7), 0, 5.4, 'mtG', { fl: 1 }); k.prism(k.rect(-488.9, 2257, -466.3, 2278.7), 5.4, 27.4, 'drS'); k.prism(k.rect(-488.9, 2257, -466.3, 2274.7), 27.4, 32.6, 'drS', { sides: [0, 1, 3], top: 'gravel' }); k.quad([-488.9, 27.4, 2278.7], [-466.3, 27.4, 2278.7], [-466.3, 32.6, 2274.7], [-488.9, 32.6, 2274.7], 'drS'); [[-488.9, -1], [-466.3, 1]].forEach(function (e) { k.poly([[e[0], 27.4, 2278.7], [e[0], 32.6, 2274.7], [e[0], 27.4, 2274.7]], 'drS', { n: [e[1], 0, 0] }); });
      var R = function (i, j) { return (i * 5 + j * 3) % 7 === 0 ? 0 : (i + j) % 2 ? 1.05 : 0.5; }, a = Math.atan2(6.4, 40), i, j, q, g, r; for (j = 0; j < 10; j++) for (i = 0; i < 15; i++) { if (!(r = R(i, j))) continue; var x = -478.1 + (i - 7) * 3.4, t = (j + 0.6) / 10.3, y = 5.4 + 40 * t, z = 2222.6 + 6.4 * t - 0.06, s = (i * 7 + j * 13) % 4 === 0 ? 'mtL' : 'mtW', P = [], Q = []; for (q = 0; q < 9; q++) { g = q * 2 * PI / 9; P.push([x - Math.cos(g) * r, y + Math.sin(g) * r * Math.cos(a), z + Math.sin(g) * r * Math.sin(a)]); Q.push([x + Math.cos(g) * r, 7.4 + j * 3.3 + Math.sin(g) * r, 2278.78]); } k.poly(P, s, { n: [0, 0.16, -0.98] }); if (j < 6 && Math.abs(x + 477.6) < 10) k.poly(Q, s, { n: [0, 0, 1] }); }
    }
  });

  // ------------------------------------------------------------------ the white glass sails on the river road (2007)
  S('ic', { kind: 1, bay: 1.9, fh: 4.45, w: 1.88, h: 2.15, sill: 1.2, n: 1, dep: 0.01, px: 1, py: 1, fr: 0.02, tex: 'stucco', wall: '#c7ced0', mu: '#c7ced0', gl: '#dfe8ec', f0: 0.12, bl: 0, e: 0, lit: 1.6, rough: 0.25, grit: 0.12 }); S('icP', { kind: 0 }, 'ic');
  L.add('iac', {
    x: -975, z: 2104, local: true, near: 220, cut: [[-980.2, 2104, 3]],
    shell: function (k) {
      var A = [-1001.2, 2080, -995.4, 2087, -996.4, 2093.4, -990.8, 2100, -992, 2105.4, -986.6, 2111, -987.6, 2116.8, -982.6, 2121.6, -981.6, 2129.3, -963.6, 2126.8, -944, 2129.3, -944.1, 2111.1, -960.6, 2111.1, -961.1, 2075.6, -978, 2077.4, -988, 2077], B = [-997.4, 2084, -991.6, 2086.6, -992.6, 2096, -987, 2098.4, -988.4, 2108.4, -983, 2110.4, -984, 2119.4, -978.6, 2120.8, -977.4, 2127.6, -962.6, 2123.6, -946, 2127, -946, 2112.4, -961.6, 2111.8, -962.2, 2078.4, -977, 2081.2, -986.6, 2079.4];
      twist(k, A, B, 0, 24.4, 6, 'ic'); k.cap(B, 24.4, 'mtW'); var C = [-993.4, 2085.2, -988.8, 2090.6, -991, 2098, -985.8, 2103, -987.6, 2110, -982.2, 2113, -981, 2122.8, -968, 2120.4, -951.6, 2123, -950.6, 2113.6, -961, 2111.6, -961.6, 2084.4, -974, 2086.8], E = [-989.2, 2088.2, -985.8, 2092.4, -988.6, 2100.2, -982.8, 2104.8, -984.6, 2111.4, -979.4, 2114, -978, 2121.6, -967.4, 2119.4, -953.4, 2121.6, -953.2, 2114.4, -961.4, 2111.4, -962, 2087.4, -972, 2089.6]; twist(k, C, E, 24.4, 52.4, 6, 'ic'); k.cap(E, 52.4, 'gravel'); k.solid(-974, 2102, 13, 24, 0, 24, 0.35); k.solid(-998, 2081.6, 3, 1.5, 0, 24); k.solid(-966, 2125.6, 4, 1.6, 0, 24); k.solid(-954, 2120, 10, 8, 0, 24);
    }
  });

  // ------------------------------------------------------------------ 100 Eleventh (2010): a curved wall of panes, each leaning its own way
  S('el', { kind: 1, bay: 5.2, fh: 3.4, w: 5.1, h: 3.3, sill: 0.05, n: 5, mw: 0.12, dep: 0.02, px: 1, py: 2, fr: 0.05, tex: 'stucco', wall: '#3f464b', mu: '#8b9397', gl: '#a8c3cf', f0: 0.3, bl: 0.2, e: 0, metal: 0.4, rough: 0.4, grit: 0.15 }); S('elB', { kind: 1, bay: 5, fh: 3.4, w: 1.9, h: 1.7, sill: 0.9, n: 1, tex: 'brick', wall: '#2b2b2d', mu: '#73797c', dep: 0.25, e: 1.4 }); ['#8f9ea5', '#aeb9bd', '#76868d', '#c3cacb'].forEach(function (c, i) { S('elG' + i, { kind: 0, tex: 'stucco', wall: c, metal: 0.85, rough: 0.09, grit: 0.05 }); });
  var EL = [-976.5, 2052, -995, 2052, -1002, 2051.5, -1008, 2049.4, -1012.8, 2045.4, -1016.4, 2040, -1018.6, 2034, -1019.6, 2028.4];
  L.add('eleventh100', {
    x: -999, z: 2042, local: true, near: 220, high: 60, cut: [[-994, 2042.5, 3]],
    shell: function (k) {
      var P = EL.concat([-1005.2, 2028.4, -1005.2, 2035.6, -994.7, 2040.2, -976.5, 2040.2]); k.prism(P, 0, 76.3, 'el', { fl: 23, sides: [0, 1, 2, 3, 4, 5, 6] }); k.prism(P, 0, 76.3, 'elB', { fl: 23, sides: [7, 8, 9, 10, 11] }); k.cap(P, 76.3, 'gravel'); k.box(-986, 2043.4, 10.6, 6, 76.3, 81, 'elB', { top: 'gravel' }); for (var i = 0; i < 7; i++) { var a = EL.slice(i * 2, i * 2 + 4); D.band(k, a, 75.9, 'chI', 0.3, { open: true }); } k.solid(-991, 2046, 15, 6, 0, 76.3); k.solid(-1012, 2036, 7, 7.6, 0, 76.3);
    },
    detail: [0, 1].map(function (h) { return function (k) { for (var e = 0; e < 7; e++) { var x0 = EL[e * 2], z0 = EL[e * 2 + 1], x1 = EL[e * 2 + 2], z1 = EL[e * 2 + 3], l = Math.hypot(x1 - x0, z1 - z0), m = Math.max(2, Math.round(l / 2.1)), f, i; k.at((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0)); for (f = h * 12; f < h * 12 + 11; f++) for (i = 0; i < m; i++) { var w = l / m, x = -l / 2 + (i + 0.5) * w, y = f * 3.39 + 1.7, r = Math.sin(i * 12.9 + f * 78.2 + e * 37.7) * 43758.5, q = r - Math.floor(r), t = (q - 0.5) * 0.16, u = ((q * 7) % 1 - 0.5) * 0.16, W = w * 0.46, H = 1.5, v = function (a, b) { return [x + a * W, y + b * H, 0.16 + a * t + b * u]; }; if (q < 0.25) continue; k.quad(v(-1, -1), v(1, -1), v(1, 1), v(-1, 1), 'elG' + Math.floor((q * 31) % 4)); } } }; })
  });

  // ------------------------------------------------------------------ 520 West 28th (2017): bands of steel that part and cross on their way round the corners
  S('zh', { kind: 1, bay: 4.4, fh: 3.74, w: 4.3, h: 3.6, sill: 0.05, n: 1, dep: 0.05, px: 2, py: 1, fr: 0.03, tex: 'stucco', wall: '#54595b', mu: '#3e4345', gl: '#c4d2d6', f0: 0.16, bl: 0.25, e: 0, grit: 0.15 }); S('zhP', { kind: 0, tex: 'stucco', wall: '#8b8c89', metal: 0.75, rough: 0.33, grit: 0.25 });
  var arc = function (cx, cz, r, a0, a1, n) { var o = [], i; for (i = 0; i <= n; i++) { var a = (a0 + (a1 - a0) * i / n) * PI / 180; o.push(cx + Math.sin(a) * r, cz + Math.cos(a) * r); } return o; };
  L.add('zaha', {
    x: -914, z: 1388, local: true, near: 220, cut: [[-911.6, 1387.2, 3]],
    shell: function (k) {
      var P = [-939, 1362].concat(arc(-893, 1370, 8, 180, 90, 5), arc(-893, 1386, 8, 90, 0, 5), arc(-917.6, 1400.4, 6.4, 180, 270, 4), [-924, 1423.5, -939, 1423.5]), i, y; k.prism(P, 0, 41.1, 'zh', { fl: 11 }); k.cap(P, 41.1, 'gravel'); k.prism(L.grow(P, -4.5), 41.1, 44.6, 'zh', { fl: 1, top: 'gravel' });
      // each floor's band is two: the west half sits half a floor below the east half, and a slant joins them on the street fronts
      var B = [-918, 1362].concat(arc(-893, 1370, 8, 180, 90, 5), arc(-893, 1386, 8, 90, 0, 5), [-908, 1394]), C = [-914, 1394, -917.6, 1394].concat(arc(-917.6, 1400.4, 6.4, 200, 270, 3), [-924, 1423.5, -939, 1423.5, -939, 1362, -925, 1362]); for (i = 0; i < 12; i++) { y = i * 3.74; k.cornice(B, y - 0.35, [[0.02, 0], [0.55, 0.08], [0.7, 0.5], [0.55, 0.92], [0.02, 1.0]], 'zhP', { open: true }); if (i < 11) k.cornice(C, y + 1.5, [[0.02, 0], [0.55, 0.08], [0.7, 0.5], [0.55, 0.92], [0.02, 1.0]], 'zhP', { open: true }); if (i < 11) { k.quad([-918, y - 0.35, 1361.35], [-925, y + 1.5, 1361.35], [-925, y + 2.5, 1361.35], [-918, y + 0.65, 1361.35], 'zhP', { n: [0, 0, -1] }); k.quad([-914, y + 1.5, 1394.65], [-908, y - 0.35, 1394.65], [-908, y + 0.65, 1394.65], [-914, y + 2.5, 1394.65], 'zhP', { n: [0, 0, 1] }); } }
      k.solid(-912, 1378, 27, 16, 0, 41); k.solid(-931.5, 1408, 7.5, 15.5, 0, 41);
    }
  });

  // ------------------------------------------------------------------ Starrett-Lehigh (1931): nine miles of ribbon window round a whole block
  S('sl', { kind: 1, bay: 6.1, fh: 4.1, w: 6.08, h: 2.45, sill: 1.05, n: 1, dep: 0.12, px: 6, py: 4, fr: 0.045, tex: 'brickold', wall: '#6d5546', mu: '#59685f', bl: 0.15, e: 0, bn: 1, bh: 0.42, sp: '#a79f90', gl: '#c2d2d0', f0: 0.12 }); S('slP', { kind: 0, tex: 'concrete', wall: '#a79f90' }); S('slQ', { kind: 0 }, 'sl'); S('slS', { kind: 1, bay: 6.1, fh: 6, w: 4.8, h: 4.8, sill: 0.3, n: 1, bn: 0, lit: 4, bl: 0, e: 1 }, 'sl');
  L.add('starrett', {
    x: -1212, z: 1473, near: 240, high: 80, cut: [[-1199.2, 1471.5, 3]],
    shell: function (k) {
      var B = [-1309.6, 1443.6, -1119, 1443.8, -1115.4, 1447.4, -1115, 1498, -1118.6, 1501.8, -1294, 1503, -1298.4, 1500, -1312.2, 1446.6], M = [-1310.4, 1443.6, -1269, 1443.6, -1266.5, 1449.6, -1223.4, 1449.6, -1219.7, 1443.7, -1187.2, 1443.7, -1183.9, 1449.4, -1160.5, 1449.8, -1155, 1443.8, -1119, 1443.8, -1115.4, 1447.4, -1115, 1498, -1118.6, 1501.8, -1155.6, 1502.7, -1160.3, 1496.2, -1186.6, 1496.2, -1186.7, 1502.8, -1219.5, 1502.8, -1219.6, 1496, -1246.9, 1497, -1249.8, 1502.9, -1294, 1503, -1298.4, 1500, -1312.2, 1446.6];
      k.prism(B, 0, 6, 'slS', { fl: 1 }); k.prism(B, 6, 35, 'sl', { fl: 7 }); D.band(k, B, 5.6, 'slP', 0.3); k.cap(B, 35, 'gravel'); k.prism(M, 35, 43.4, 'sl', { fl: 2 }); k.cap(M, 43.4, 'gravel');
      var T = [-1239.4, 1450, -1160.5, 1450, -1155, 1444.4, -1119, 1444.4, -1115.6, 1447.8, -1115.6, 1498.6, -1119, 1502, -1155.6, 1502, -1160.8, 1496.2, -1240, 1496.2, -1241.2, 1494, -1241.2, 1452]; k.prism(T, 43.4, 63.4, 'sl', { fl: 5 }); k.cap(T, 63.4, 'gravel'); var U = [-1239, 1455.3, -1222.2, 1455.3, -1218.8, 1449.4, -1187.8, 1449.4, -1183.2, 1455.4, -1153, 1455.2, -1148.6, 1449.4, -1124, 1449.4, -1121, 1452.4, -1121, 1494, -1124, 1497, -1149.9, 1497, -1154, 1491, -1186.6, 1491, -1186.7, 1496.6, -1219.5, 1496.8, -1221, 1491, -1239, 1489.4, -1240.9, 1487, -1240.9, 1457]; k.prism(U, 63.4, 79.6, 'sl', { fl: 4 }); k.cap(U, 79.6, 'gravel'); k.parapet(U, 79.6, 1.2, 'slP');
      // the brick hub in the middle, where the lifts for whole trucks went up
      k.at(-1203, 1503, 0); k.box(0, -3, 32.6, 7.4, 6, 87.4, 'slV', { fl: 1, top: 'gravel' }); [-14, -7, 0, 7, 14].forEach(function (x) { k.box(x, 1, 1.6, 0.8, 6, 89.4, 'slQ', { plain: true }); }); k.box(0, -4.6, 26, 9, 87.4, 91.2, 'slQ', { top: 'gravel' }); k.at(-1203, 1443.6, PI); k.box(0, -3, 32.6, 7.4, 6, 83, 'slV', { fl: 1, top: 'gravel' }); [-14, -7, 0, 7, 14].forEach(function (x) { k.box(x, 1, 1.6, 0.8, 6, 84.6, 'slQ', { plain: true }); }); k.at(); k.box(-1172, 1472, 96, 7, 79.6, 83.2, 'slQ', { top: 'gravel' }); D.tank(k, -1150, 1480, 79.6, 3); D.tank(k, -1142, 1480, 79.6, 3); k.solid(-1211, 1473.2, 95, 29.6, 0, 60);
      k.box(-1114, 1472, 1.4, 34, 5.4, 5.8, 'chI', { under: true });
    }
  });
  S('slV', { kind: 1, bay: 7, fh: 81, w: 3.4, h: 77, sill: 1.5, n: 2, px: 1, py: 30, bn: 0, e: 0.8, tex: 'brickold', wall: '#6d5546' }, 'sl');

  // ------------------------------------------------------------------ the terminal warehouse (1891): a brick fortress a train could drive into
  S('tw', { kind: 5, bay: 5.3, fh: 3.9, w: 1.35, h: 2.2, sill: 0.9, n: 1, dep: 0.4, px: 1, py: 2, tex: 'brickold', wall: '#5f3f33', mu: '#3f5147', bl: 0, lit: 0.4, e: 1.4 }); S('twQ', { kind: 0 }, 'tw'); S('twP', { kind: 0, tex: 'brickold', wall: '#4e352c' }); S('twSh', { kind: 2, fh: 0.18, h: 0.04, bay: 0, w: 1, mw: 0, tex: 'stucco', wall: '#46594e', sp: '#2f3d35' }); S('twG', { kind: 1, bay: 4.4, fh: 4.4, w: 4.2, h: 3.8, sill: 0.4, n: 2, tex: 'stucco', wall: '#4b4f50', gl: '#b9cbd2', f0: 0.2, bl: 0.2, dep: 0.08 });
  L.add('terminalWarehouse', {
    x: -1222, z: 1395, local: true, near: 220, cut: [[-1225, 1397.2, 3]],
    shell: function (k) {
      var B = [-1331.3, 1364.4, -1114.3, 1364.4, -1114.3, 1425, -1317.4, 1425]; k.prism(B, 0, 24.4, 'tw', { fl: 6 }); k.cap(B, 24.4, 'gravel'); D.crown(k, B, 23.2, 'twP', 0.8); k.parapet(B, 24.4, 1.2, 'twP'); D.band(k, B, 5.6, 'twP', 0.25); k.prism(k.rect(-1286.2, 1364.8, -1238.5, 1424.6), 24.4, 32, 'twG', { fl: 2, top: 'gravel' }); [[-1277, 1369.6], [-1244, 1369.6], [-1277, 1420], [-1244, 1420], [-1134, 1417]].forEach(function (c) { k.box(c[0], c[1], 9, 9.4, 32, 39.4, 'twQ', { top: 'gravel' }); }); k.prism(k.rect(-1153.6, 1393, -1129.5, 1424.6), 24.4, 32, 'twG', { fl: 2, top: 'gravel' });
      // the towers at the Eleventh Avenue end and the tunnel mouth between them
      k.at(-1114.3, 1394.7, PI / 2); [-26.4, 26.4].forEach(function (x) { k.box(x, -0.6, 7.6, 3, 0, 27.4, 'twQ', { plain: true, top: 'gravel' }); D.crown(k, k.rect(x - 3.8, -2.1, x + 3.8, 0.9), 26, 'twP', 0.6); }); k.box(0, 0.1, 17, 2, 0, 29.6, 'twQ', { sides: [1, 3], top: 'gravel' }); k.face(-8.5, 1.6, 8.5, 1.6, 0, [0, 0, 17, 0, 17, 29.6, 0, 29.6], [k.arch(8.5, 0, 9.6, 5.4, 18), k.arch(4.2, 14, 1.8, 4, 8), k.arch(8.5, 14, 1.8, 4, 8), k.arch(12.8, 14, 1.8, 4, 8)], 'twQ', { deep: 1.3, fill: 'black', rim: false }); D.crown(k, k.rect(-8.5, 0, 8.5, 1.6), 28.2, 'twP', 0.7); D.text(k, 'TERMINAL WAREHOUSE', 0, 22, 1.64, 1.0, 'white', { t: 1.1, wide: 0.7 }); k.at(); k.solid(-1220, 1394.7, 105.6, 30.4, 0, 24.4);
    },
    detail: function (k) { var B = [-1331.3, 1364.4, -1114.3, 1364.4, -1114.3, 1425, -1317.4, 1425]; D.along(k, B, 5.3, function (u, i, e) { if (e === 1 && Math.abs(u - 30.3) < 9.5) return; for (var f = 0; f < 5; f++) { var y = 0.9 + f * 3.83; if ((i * 5 + f * 3) % 4 === 0) continue; k.box(-1.1, 0.06, 0.7, 0.1, y, y + 2.1, 'twSh', { plain: true, top: null }); k.box(1.1, 0.06, 0.7, 0.1, y, y + 2.1, 'twSh', { plain: true, top: null }); } }, { e: 1.4, only: [0, 1, 2] }); k.at(-1114.3, 1394.7, PI / 2); for (var i = 0; i < 11; i++) { var a = PI * i / 10; k.box(Math.cos(a) * 5.2, 1.7, 0.9, 0.24, 5.2 + Math.sin(a) * 5.2, 5.9 + Math.sin(a) * 5.2, 'twP', { plain: true, under: true }); } }
  });

  // ------------------------------------------------------------------ Lantern House (2021): two brick towers either side of the High Line, every window a bay that swells like a lantern
  S('lh', { kind: 1, bay: 5, fh: 3.46, w: 4.0, h: 2.7, sill: 0.4, n: 2, mw: 0.14, dep: 0.1, px: 1, py: 1, tex: 'brickold', wall: '#6b625b', mu: '#3b3d3c', bl: 0.3, e: 0.9, f0: 0.14 }); S('lhB', { kind: 1, bay: 1.3, fh: 3.1, w: 1.22, h: 3, sill: 0.05, n: 1, dep: 0.02, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#3b3d3c', mu: '#3b3d3c', e: 0, bl: 0.2, f0: 0.18, grit: 0.1 }); S('lhM', { kind: 0, tex: 'stucco', wall: '#3b3d3c', rough: 0.5 }); S('lhS', { fh: 6, h: 5.2, sill: 0.3, lit: 5, bl: 0 }, 'lh');
  var LHW = [-936, 2102, -931.6, 2101.4, -893.4, 2101.4, -893.4, 2076, -891, 2073.8, -882.4, 2073.8, -880.6, 2076, -880.6, 2127, -883, 2129.6, -933.4, 2129.6, -936, 2127], LHE = [-862.8, 2075.4, -860.8, 2073.6, -843, 2074.4, -840.8, 2077, -841.4, 2126.4, -844, 2129.3, -859.6, 2129.3, -862.6, 2126.4];
  function lantern(k, P, y0, n, only) { D.along(k, P, 5, function () { for (var f = 0; f < n; f++) { var y = y0 + f * 3.46, S0 = [[0, 0.1], [1.45, 0.62], [3.0, 0.1]].map(function (q) { var d = q[1]; return [[-1.95, y + 0.25 + q[0], 0.02], [-1.3, y + 0.25 + q[0], d], [1.3, y + 0.25 + q[0], d], [1.95, y + 0.25 + q[0], 0.02]]; }); k.loft(S0, 'lhB', { win: true, flat: true }); } }, { e: 0.9, only: only, min: 6 }); }
  L.add('west18_515', {
    x: -885, z: 2103, local: true, near: 210, high: 60, cut: [[-874.9, 2110.3, 3]],
    shell: function (k) {
      k.prism(LHW, 0, 6, 'lhS', { fl: 1 }); k.prism(LHW, 6, 75.2, 'lh', { fl: 20 }); k.cap(LHW, 75.2, 'gravel'); k.parapet(LHW, 75.2, 1.2, 'lhM'); k.box(-905, 2115, 24, 12, 75.2, 79, 'lhM', { top: 'gravel' }); k.prism(LHE, 0, 6, 'lhS', { fl: 1 }); k.prism(LHE, 6, 37.2, 'lh', { fl: 9 }); k.cap(LHE, 37.2, 'gravel'); k.parapet(LHE, 37.2, 1.2, 'lhM'); k.box(-852, 2100, 10, 24, 37.2, 40.6, 'lhM', { top: 'gravel' }); D.band(k, LHW, 5.7, 'lhM', 0.25); D.band(k, LHE, 5.7, 'lhM', 0.25);
      k.box(-871.7, 2101, 17.6, 7, 0, 6.4, 'lhS', { fl: 1, top: 'lhM' }); k.solid(-908, 2115.5, 28, 14.1, 0, 75); k.solid(-887, 2088, 6.4, 14, 0, 75); k.solid(-851.8, 2101.4, 11, 28, 0, 37);
    },
    detail: [function (k) { lantern(k, LHE, 6.35, 9); }, function (k) { lantern(k, LHW, 6.35, 10); }, function (k) { lantern(k, LHW, 6.35 + 34.6, 10, [6, 8]); }]
  });

  // ------------------------------------------------------------------ the two towers that twist away from each other (2024)
  S('xi', { kind: 1, bay: 3.35, fh: 3.45, w: 2.5, h: 2.7, sill: 0.35, n: 1, dep: 0.45, px: 1, py: 1, fr: 0.05, tex: 'stone', wall: '#bdb3a1', mu: '#4b4238', bl: 0.35, e: 0.3, f0: 0.14, grit: 0.4 }); S('xiP', { kind: 0 }, 'xi'); S('xiS', { kind: 1, bay: 5, fh: 7, w: 4.5, h: 6.2, sill: 0.3, n: 2, lit: 5, bl: 0 }, 'xi');
  L.add('xi', {
    x: -918, z: 2177, near: 220, high: 80, cut: [[-905, 2170.3, 2], [-933.6, 2174.5, 2], [-909.1, 2196.2, 2]],
    shell: function (k) {
      var W0 = [-969, 2155.6, -949, 2160, -931, 2192, -955.6, 2204], W1 = [-967.6, 2158, -942.6, 2157, -927.6, 2188.6, -953.4, 2200.4], E0 = [-906, 2174, -884, 2169, -877, 2190, -901, 2202], E1 = [-912.6, 2178, -881, 2164.4, -874.6, 2189, -904, 2200.6]; k.prism(W0, 0, 7.4, 'xiS', { fl: 1 }); twist(k, W0, W1, 7.4, 118.9, 16, 'xi'); k.cap(W1, 118.9, 'gravel'); k.parapet(W1, 118.9, 1.4, 'xiP'); k.box(-949, 2177, 13, 22, 118.9, 122.6, 'xiP', { yaw: 0.42, top: 'gravel' }); k.prism(E0, 0, 7.4, 'xiS', { fl: 1 }); twist(k, E0, E1, 7.4, 91.7, 13, 'xi'); k.cap(E1, 91.7, 'gravel'); k.parapet(E1, 91.7, 1.4, 'xiP'); k.box(-893, 2183, 18, 14, 91.7, 95.4, 'xiP', { yaw: 0.36, top: 'gravel' });
      k.prism([-929, 2192, -906, 2192, -904.6, 2204.2, -929, 2204.2], 0, 14, 'xiS', { fl: 2, top: 'gravel' }); k.prism([-906, 2184, -878, 2184, -873, 2204, -904.6, 2204.2], 0, 14, 'xiS', { fl: 2, top: 'gravel' }); k.prism([-910, 2150, -877.6, 2149, -876.4, 2172, -906, 2178], 0, 14, 'xiS', { fl: 2, top: 'gravel' }); k.solid(-893, 2162, 15, 13, 0, 14); k.box(-926, 2172, 15, 6, 6, 14, 'poGlassy', { yaw: 0.4, under: true, top: 'gravel' }); D.tank(k, -955, 2172, 118.9, 2.8); D.tank(k, -953, 2178, 118.9, 2.8); k.solid(-949.5, 2179.5, 13, 25, 0, 118, 0.32); k.solid(-892, 2184, 12, 13, 0, 90, 0.36); k.solid(-894, 2194, 18, 10, 0, 14); k.solid(-917.5, 2198, 11.5, 6, 0, 14);
    }
  });

  // ------------------------------------------------------------------ HL23 (2011): a steel sliver that gets wider as it goes up and leans over the High Line
  S('hl', { kind: 1, bay: 4.2, fh: 4, w: 4.1, h: 3.8, sill: 0.1, n: 1, dep: 0.02, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#6d7679', mu: '#6d7679', gl: '#d3dedd', f0: 0.12, bl: 0.35, e: 0, grit: 0.15 }); S('hlM', { kind: 1, bay: 5.1, fh: 4, w: 1.2, h: 1.05, sill: 1.5, n: 1, dep: 0.06, tex: 'stucco', wall: '#979b9b', mu: '#6b7173', metal: 0.25, rough: 0.5, jw: 0, grit: 0.3 });
  L.add('west23_515', {
    x: -888, z: 1727, local: true, near: 190, high: 40, cut: [[-888.4, 1726.4, 2]],
    shell: function (k) {
      var H = [[0, -882.6, 1738], [9, -882.4, 1738], [14, -880.6, 1738.6], [30, -877, 1738.4], [44, -876.4, 1736], [52, -878, 1732], [56, -880, 1728]], w = -893.5, n = 1717.4, i, mk = function (f) { return H.map(f); };
      k.loft(mk(function (h) { return [[w, h[0], h[2]], [h[1], h[0], h[2] - 1.4]]; }), 'hl', { win: true, flat: true }); k.loft(mk(function (h) { return [[h[1], h[0], h[2] - 1.4], [h[1], h[0], n]]; }), 'hlM', { win: true, flat: true }); k.loft(mk(function (h) { return [[h[1], h[0], n], [w, h[0], n]]; }), 'hl', { win: true, flat: true }); k.poly(H.map(function (h) { return [w, h[0], h[2]]; }).concat([[w, 56, n], [w, 0, n]]), 'zhP', { n: [-1, 0, 0] }); k.poly([[w, 56, n], [-880, 56, n], [-880, 56, 1726.6], [w, 56, 1728]], 'gravel', { n: [0, 1, 0] });
      // the braces that show through the glass
      [[-892.6, 9, -880.6, 21], [-880.2, 21, -892.6, 33], [-892.6, 33, -878, 45]].forEach(function (b) { var za = 1738.1, zb = b[3] > 40 ? 1735.6 : 1738.4; k.tube([[b[0], b[1], za], [b[2], b[3], zb]], 0.22, 4, 'zhP'); }); for (i = 0; i < 1; i++) k.solid(-888, 1727.6, 5.5, 10.4, 0, 56);
    }
  });

  // ------------------------------------------------------------------ the black and chrome diner on Tenth Avenue (1946)
  S('dnB', { kind: 0, tex: 'stucco', wall: '#141516', rough: 0.22, grit: 0.15 }); S('dnC', { kind: 0, tex: 'stucco', wall: '#a7abad', metal: 0.9, rough: 0.25, grit: 0.15 }); S('dnW', { kind: 1, bay: 1.7, fh: 1.35, w: 1.62, h: 1.3, sill: 0.02, n: 1, dep: 0.05, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#a7abad', mu: '#a7abad', gl: '#ffffff', bl: 0, lit: 9, e: 0.1 });
  L.add('empireDiner', {
    x: -806.7, z: 1804.6, local: true, near: 150, cut: [[-806.7, 1804.7, 1.5]],
    shell: function (k) {
      var P = [-808.4, 1798.8, -803.6, 1798.8, -803.6, 1810.5, -808.4, 1810.5, -809.2, 1809.6, -809.2, 1799.7]; k.prism(P, 0, 1.15, 'dnB'); k.prism(P, 1.15, 2.5, 'dnW', { fl: 1 }); k.prism(P, 2.5, 3.7, 'dnB'); [0.25, 0.5, 0.75, 2.6, 3.0, 3.4].forEach(function (y) { D.band(k, P, y, 'dnC', 0.05); }); k.cap(P, 3.7, 'gravel'); k.at(-809.2, 1804.6, -PI / 2); k.box(0, 0.25, 2.4, 0.7, 0, 3.0, 'dnC', { plain: true }); k.quad([-0.6, 0.15, 0.62], [0.6, 0.15, 0.62], [0.6, 2.4, 0.62], [-0.6, 2.4, 0.62], 'door'); k.box(0, 0.2, 7.4, 0.3, 3.7, 4.6, 'dnB', { plain: true }); D.text(k, 'CHROME DINER', 0, 3.86, 0.37, 0.58, 'neonW', { t: 1.1, wide: 0.75 });
      k.at(-805.4, 1798, 0); k.at(-809.15, 1791.6, -PI / 2); D.text(k, 'EAT', 0, 15, 0.12, 4.2, 'white', { t: 1.3 }); k.at(); k.solid(-806.4, 1804.6, 2.8, 5.9, 0, 3.7);
    },
    detail: function (k) { k.at(-811.2, 1804.6, -PI / 2); [-4, -2.6, 2.6, 4].forEach(function (x) { k.lathe(x, 0, [[0.3, 0.15], [0.04, 0.2], [0.04, 0.88], [0.42, 0.9], [0.42, 0.94], [0, 0.94]], 8, 'dnC'); }); }
  });

  // ------------------------------------------------------------------ the dance theatre in an old movie house on Eighth Avenue (1941)
  S('jy', { kind: 0, tex: 'brick', wall: '#7a4e3c' }); S('jyB', { kind: 0, tex: 'brickbuff', wall: '#a48c6c' });
  L.add('joyce', {
    x: -306, z: 2085, local: true, near: 170, cut: [[-302.2, 2083.6, 2]],
    shell: function (k) {
      var B = k.rect(-322.3, 2074.6, -291.6, 2095.6); k.prism(B, 0, 11.1, 'jy', { top: 'gravel' }); k.at(-291.6, 2085.1, PI / 2); k.box(0, 0.2, 21, 0.8, 4.4, 12.2, 'jy', { plain: true }); for (var i = 0; i < 5; i++) k.box(0, 0.64, 21, 0.14, 5.2 + i * 1.35, 5.75 + i * 1.35, 'jyB', { plain: true }); [-8.4, 8.4].forEach(function (x) { k.box(x, 0.75, 2.6, 0.5, 4.4, 13, 'jyB', { plain: true }); });
      // the marquee, round at the corners, letters on its edge, and the glass doors under it
      k.prism([-8, 0, 8, 0, 8, 2.8, 6.8, 4, -6.8, 4, -8, 2.8], 3.5, 5, 'dnC', { top: 'gravel' }); k.cap([-8, 0, 8, 0, 8, 2.8, 6.8, 4, -6.8, 4, -8, 2.8], 3.5, 'glow', { down: true }); D.text(k, 'THE PIROUETTE', 0, 3.86, 4.05, 0.8, 'neonR', { t: 1.1, wide: 0.85 }); k.box(9.6, 1.4, 0.4, 2, 5.4, 13.6, 'black', { plain: true }); k.at(-291.6 + 1.4, 2085.1 - 9.6 - 0.2, PI); D.text(k, 'DANCE', 0, 12, 0.05, 1.1, 'neonW', { up: true, t: 1 }); k.at(-291.6 + 1.4, 2085.1 - 9.6 + 0.2, 0); D.text(k, 'DANCE', 0, 12, 0.05, 1.1, 'neonW', { up: true, t: 1 }); k.at(); k.solid(-307, 2085.1, 15.4, 10.5, 0, 11);
    },
    detail: function (k) { k.at(-291.6, 2085.1, PI / 2); for (var x = -6; x < 7; x += 2) { k.quad([x - 0.92, 0.15, 0.63], [x + 0.92, 0.15, 0.63], [x + 0.92, 3.2, 0.63], [x - 0.92, 3.2, 0.63], 'door'); } [-9, 9].forEach(function (x) { k.quad([x - 0.7, 0.9, 1.02], [x + 0.7, 0.9, 1.02], [x + 0.7, 2.9, 1.02], [x - 0.7, 2.9, 1.02], 'neonW'); }); }
  });
})();
