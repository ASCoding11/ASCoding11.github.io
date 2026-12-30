/*
 * The Lower East Side's buildings that are only themselves (RP.LowerEast, on top of lowereast.js): the merchants' hall at Mott and Canal, the post office and the barbers of Doyers Street,
 * telephone booths, the high school on Grand Street, the shops in the bridge's vaults, the new blocks at Delancey and Essex.
 * Outlines from the City's model; where that has one box as big as the lot, the true shape was measured in the government's aerial photos of 2019 and 2022 (tools/photos/air.py).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, E = RP.LowerEast, P0 = { plain: true };
  function add(id, x, z, near, cut, shell, detail, o) { L.add(id, Object.assign({ local: true, x: x, z: z, near: near, cut: cut, shell: shell, detail: detail }, o)); }
  // a house of ours on the list, so that the city's own shops stand in its street floor (r.real has the sides that got one)
  function listed(name, x, z, P, H, sides) { var r = [name, x, z, P, H, 'red', 'loft', 6, 4, 0, 0, 1, sides]; V.ROWS.push([r]); return r; }
  function sideOf(P, x, z) { return V.facing(P, x, z); }
  function each(P, fn) { P = L.wound(P); for (var i = 0; i < P.length / 2; i++) { var e = V.side(P, i); fn(i, e[0], e[1], Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1])); } }
  function glass(n, c, o) { S(n, Object.assign({ kind: 1, bay: 3, fh: 3.3, w: 2.7, h: 2.9, sill: 0.2, n: 1, px: 1, py: 1, dep: 0.16, fr: 0.07, tex: 'stucco', wall: c, mu: '#2c2f31', bl: 0.3, lit: 1, e: 0.4, grit: 0.4, rough: 0.55 }, o)); S(n + 'P', { kind: 0 }, n); }

  // ------------------------------------------------------------------ the merchants' hall, Mott and Canal (1952): cream brick, two floors of loggias with red columns, eaves of yellow tiles, and at the corner a tower with two roofs
  S('leoW', { kind: 1, bay: 2.3, fh: 3, w: 1.3, h: 1.9, sill: 0.8, px: 2, py: 2, dep: 0.2, tex: 'brickbuff', wall: '#b9a987', mu: '#5a2a22', bl: 0.5, lit: 1, e: 0.6 }); S('leoP', { kind: 0 }, 'leoW'); S('leoB', { kind: 1, bay: 2.3, fh: 3, w: 1.9, h: 2.4, sill: 0.1, px: 2, py: 3, dep: 0.2, tex: 'stucco', wall: '#8f2c20', mu: '#8f2c20', bl: 0.3, lit: 1.4, e: 0.2 });
  (function () {
    var P = [1304.9, 4506, 1306, 4521.3, 1282.5, 4523, 1281.5, 4507.7], H = 13.1, G = V.G, r = listed('83 Mott', 1295, 4513.6, P, H, [sideOf(P, 1320, 4513), sideOf(P, 1293, 4490), 8]), fr = [[1320, 4513], [1293, 4490]];
    function front(k, q) { var e = V.side(P, sideOf(P, q[0], q[1])), l = V.front(k, e[0], e[1]); return l; }
    add('leMerchants', 1295, 4513.6, 130, [[1295, 4513.6, 1]], function (k) {
      V.realShops(); V.body(k, P, H, { fronts: r[12].filter(function (v, i) { return !i || i % 2; }), par: 0.3, s: 'leoP' });
      fr.forEach(function (q, j) {
        var l = front(k, q), a = 1.1, b = l - 1.1, i, m, n = Math.round((b - a) / 2.6), T = j ? l - 9.6 : 0, U = j ? l : 9.6; if (!(r.real || {})[r[12][j]]) k.wall(l, 0, 0, 0, 0, G, 'leoP');
        // the wall round the loggias, their back a metre and a half in, floors and ceilings
        k.wall(l, 0, 0, 0, G, G + 3.1, 'leoW', { fl: 1 }); k.quad([0, H - 0.5, 0], [l, H - 0.5, 0], [l, H, 0], [0, H, 0], 'leoP', P0); [[0, a], [b, l]].forEach(function (s) { k.quad([s[0], G + 3.1, 0], [s[1], G + 3.1, 0], [s[1], H - 0.5, 0], [s[0], H - 0.5, 0], 'leoP', P0); });
        k.wall(b, -1.5, a, -1.5, G + 3.1, H - 0.5, 'leoB', { fl: 2 }); k.quad([a, G + 3.1, -1.5], [a, G + 3.1, 0], [a, H - 0.5, 0], [a, H - 0.5, -1.5], 'leoP', P0); k.quad([b, G + 3.1, 0], [b, G + 3.1, -1.5], [b, H - 0.5, -1.5], [b, H - 0.5, 0], 'leoP', P0);
        [G + 3.1, G + 6.1].forEach(function (y) { V.slab(k, a - 0.2, b + 0.2, y - 0.22, y, 0.3, 'leJade', { z0: -1.5, under: true }); V.slab(k, a, b, y + 0.9, y + 1.0, 0.18, 'leCinna', { z0: 0.06, under: true }); });
        for (i = 0; i <= n; i++) { m = a + (b - a) * i / n; m = Math.max(a + 0.2, Math.min(b - 0.2, m)); k.box(m, 0.02, 0.32, 0.32, G + 3.1, H - 0.5, 'leCinna', P0); }
        E.tiles(k, 0, l, H - 0.25, 1.3, 0.95, { s: 'leTileG', up: 0.4, edge: 'leJade' }); E.tiles(k, 0.1, l - 0.1, G + 0.15, 0.9, 0.6, { s: 'leTileG', up: 0.3, edge: 'leJade' });
      });
      // the tower
      var l = front(k, fr[0]); k.box(4.7, -4.2, 7.6, 7.6, H, H + 1.8, 'leoP', P0); E.tower(k, 4.7, -4.2, H + 1.6, 7.6, 2.9, 'leTileG', 2, { over: 1.24, steep: 1.05 });
    }, [function (k) {
      fr.forEach(function (q, j) { var l = front(k, q), a = 1.1, b = l - 1.1, n = Math.round((b - a) / 2.6), w = (b - a) / n, i;
        [G + 3.1, G + 6.1].forEach(function (y) { for (i = 0; i < n; i++) { var x = a + i * w, c = x + w / 2; [0.3, 0.62].forEach(function (h) { V.stroke(k, x + 0.16, y + h, x + w - 0.16, y + h, 0.05, 0.12, 'leJade'); }); [0.2, 0.4, 0.6, 0.8].forEach(function (t) { V.stroke(k, x + w * t, y, x + w * t, y + 0.9, 0.05, 0.12, 'leJade'); }); [-1, 1].forEach(function (e) { k.poly([[c + e * w * 0.42, y + 2.55, 0.1], [c + e * w * 0.42, y + 1.95, 0.1], [c + e * w * 0.12, y + 2.55, 0.1]], 'leJade', { n: [0, 0, 1] }); }); V.stroke(k, x + 0.16, y + 2.6, x + w - 0.16, y + 2.6, 0.12, 0.1, 'leGilt'); V.lantern(k, c, y + 2.1, -0.5, 0.5, 'leCinna', 'neonRed'); } });
        V.text(k, 'MERCHANTS HALL', l / 2, G + 2.35, 0.42, 0.1, 'leGilt', { w: 1.2 }); });
    }], { high: 22 });
  })();

  // ------------------------------------------------------------------ Doyers Street: the post office (1977), one low floor of brown brick, and the barbers' poles of the bend
  S('lepW', { kind: 1, bay: 3.1, fh: 4.6, w: 2.3, h: 2.2, sill: 1.1, px: 2, py: 1, dep: 0.2, tex: 'brick', wall: '#6f4a3a', mu: '#2f3436', bl: 0.2, lit: 1.6, e: 1.2 }); S('lepP', { kind: 0 }, 'lepW'); S('lepBlue', { kind: 0, tex: 'stucco', wall: '#274a78', grit: 0.4, rough: 0.5 });
  (function () {
    var P = [1424.6, 4719.8, 1419.1, 4720, 1419.2, 4733, 1425.9, 4733, 1438.4, 4733.5, 1438.3, 4714.1, 1432.5, 4714.4, 1432.3, 4719.4], H = 4.9, a = [1419.2, 4733], b = [1438.4, 4733.5];
    add('lePostOffice', 1430.1, 4733.3, 80, [[1430.1, 4733.3, 1]], function (k) {
      var i = V.facing(P, 1430, 4760), w = L.wound(P), s = [], j; for (j = 0; j < w.length / 2; j++) { var e = V.side(P, j); if (e[0][1] > 4732.9 && e[1][1] > 4732.9) s.push(j); } V.body(k, P, H, { fronts: s, par: 0.4, s: 'lepP' });
      var l = V.front(k, a, b); k.wall(l, 0, 0, 0, 0, H, 'lepW', { fl: 1, n: 6 }); V.slab(k, 0, l, H - 0.12, H + 0.1, 0.1, 'leStone', { z0: -0.3, under: true }); V.slab(k, 0.8, l - 0.8, H - 1.05, H - 0.3, 0.14, 'lepBlue', { under: true });
    }, function (k) {
      var l = V.front(k, a, b), x = l / 2; V.text(k, 'UNITED STATES POST OFFICE', x, H - 0.8, 0.34, 0.17, 'vWhite', { w: 1.1 }); V.slab(k, x - 1.5, x + 1.5, 0, 3.1, 0.12, 'lepP'); k.quad([x - 1.2, 0.05, 0.14], [x + 1.2, 0.05, 0.14], [x + 1.2, 2.7, 0.14], [x - 1.2, 2.7, 0.14], 'vDoor'); V.slab(k, x - 1.7, x + 1.7, 3.05, 3.25, 1.1, 'leStone', { under: true });
      k.tube([[l - 1.4, 3.2, 0.05], [l - 0.2, 5.6, 1.6]], 0.04, 4, 'vSteel'); [3, l - 3].forEach(function (q) { V.slab(k, q - 1.15, q + 1.15, 0.95, 1.1, 0.12, 'leStone', { under: true }); }); V.text(k, '6', x - 2.2, 2.2, 0.3, 0.05, 'vWhite', { w: 1.2 });
    });
  })();
  neonStripes(); function neonStripes() { S('lebR', { kind: 4, wall: '#d23a2c', sp: '#b9382c', glow: 1.6 }); S('lebB', { kind: 4, wall: '#3a62b8', sp: '#34549a', glow: 1.6 }); S('lebW', { kind: 4, wall: '#f4efe2', sp: '#e2ddd0', glow: 1.6 }); }
  // [x, z on the wall, the way it looks out]: the poles stand out over the sidewalk of the bend
  (function () {
    var A = [[1403.4, 4725.4, 60], [1408.6, 4735.1, 60], [1417.8, 4740.7, 180], [1433.2, 4741.3, 190], [1410.9, 4724.3, 240], [1405.4, 4705.4, 256], [1447.5, 4738.5, 330]];
    add('leBarbers', 1412, 4737, 60, [], function () { }, function (k) {
      A.forEach(function (q, n) { var a = q[2] * Math.PI / 180; k.at(q[0], q[1], Math.PI - a); var y = 2.3, z = 0.42, j, h = 0.95, r = 0.11, i, m = 10; [y - 0.05, y + h + 0.05].forEach(function (Y) { k.tube([[0, Y, 0], [0, Y, z]], 0.025, 4, 'vSteel'); k.lathe(0, z, [[r + 0.03, Y - 0.07], [r + 0.03, Y + 0.07], [0, Y + (Y > y + 0.5 ? 0.17 : 0.07)]], 10, 'vSteel'); });
        for (i = 0; i < m; i++) for (j = 0; j < 10; j++) { var A0 = i * 2 * Math.PI / m, A1 = (i + 1) * 2 * Math.PI / m, c = ((i + j) % 10), s = c < 2 ? 'lebR' : c > 4 && c < 7 ? 'lebB' : 'lebW', y0 = y + h * j / 10, y1 = y + h * (j + 1) / 10; k.quad([Math.sin(A0) * r, y0, z + Math.cos(A0) * r], [Math.sin(A1) * r, y0, z + Math.cos(A1) * r], [Math.sin(A1) * r, y1, z + Math.cos(A1) * r], [Math.sin(A0) * r, y1, z + Math.cos(A0) * r], s, P0); }
        V.slab(k, 0.35, 1.75, 2.9, 3.35, 0.09, n % 2 ? 'vWhite' : 'lepBlue', { under: true }); V.text(k, ['BARBER', 'HAIRCUT 10'][n % 2], 1.05, 3.02, 0.2, 0.11, n % 2 ? 'leCinna' : 'vWhite', { w: 1.2 }); });
    });
  })();

  // ------------------------------------------------------------------ the benevolent association's hall, 62 Mott (1959): three tall dark panels behind Chinese lattice between piers of red brick and white fins, a white wall beside them, octagon windows and flags on top
  S('lehG', { kind: 1, bay: 1.2, fh: 1.5, w: 1.1, h: 1.38, sill: 0.06, px: 1, py: 1, dep: 0.05, fr: 0.03, tex: 'stucco', wall: '#33383a', mu: '#33383a', bl: 0.2, lit: 0.8, e: 0.2 }); S('lehR', { kind: 0, tex: 'brick', wall: '#74443a' }); S('lehL', { kind: 0, tex: 'stucco', wall: '#4c5553', rough: 0.4, metal: 0.3 });
  (function () {
    var P = [1324.7, 4574.5, 1350.7, 4572.8, 1350.6, 4571.2, 1354.5, 4570.9, 1355, 4578, 1350.8, 4578.2, 1351.5, 4589.4, 1341.9, 4590, 1342.2, 4594.7, 1326.1, 4595.7], H = 18.2, G = V.G, a = [1326.1, 4595.7], b = [1324.7, 4574.5], f = sideOf(P, 1315, 4585), r = listed('62 Mott', 1338, 4583, P, H, [f]), Y0 = G + 0.9, Y1 = H - 3.1, N = 3, W = 0;
    var was = V.realShops; V.realShops = function () { var l = was(); if ((r.real || {})[f]) r.real[f].ups = []; return l; };   // (no signs of tenants upstairs before the panels)
    function panels(l, fn) { var w = (l - 4.4) / N; for (var i = 0; i < N; i++) fn(0.5 + i * w + 0.55, 0.5 + (i + 1) * w - 0.55, i); }
    function front(k) { var e = V.side(P, f); return V.front(k, e[0], e[1]); }
    add('leAssoc', 1338, 4583, 130, [[1338, 4583, 1]], function (k) {
      V.realShops(); V.body(k, P, H, { fronts: [f], par: 0.3, s: 'vParty' }); var l = front(k), q = 0; if (!(r.real || {})[f]) k.wall(l, 0, 0, 0, 0, G, 'le_whiteP');
      k.quad([0, G, 0], [l, G, 0], [l, Y0, 0], [0, Y0, 0], 'le_whiteP', P0); k.quad([0, Y1, 0], [l, Y1, 0], [l, H, 0], [0, H, 0], 'le_whiteP', P0);
      panels(l, function (x0, x1, i) { k.quad([q, Y0, 0], [x0, Y0, 0], [x0, Y1, 0], [q, Y1, 0], 'lehR', P0); q = x1; k.wall(x1, 0.02, x0, 0.02, Y0, Y1, 'lehG'); [x0, x1].forEach(function (x) { V.slab(k, x - 0.09, x + 0.09, Y0, Y1 + 0.15, 0.4, 'vWhite', { under: true }); }); });
      k.quad([q, Y0, 0], [q + 0.55, Y0, 0], [q + 0.55, Y1, 0], [q, Y1, 0], 'lehR', P0); k.quad([q + 0.55, Y0, 0], [l, Y0, 0], [l, Y1, 0], [q + 0.55, Y1, 0], 'le_whiteP', P0); V.slab(k, 0, l, H - 0.18, H + 0.3, 0.16, 'leStone', { z0: -0.3, under: true });
    }, [function (k) {
      var l = front(k), i;
      panels(l, function (x0, x1) {   // the lattice: uprights, and short bars that turn from field to field
        var n = 4, m = Math.round((Y1 - Y0) / 1.25), w = (x1 - x0) / n, h = (Y1 - Y0) / m, i, j; for (i = 0; i <= n; i++) V.stroke(k, x0 + i * w, Y0, x0 + i * w, Y1, 0.05, 0.2, 'lehL');
        for (j = 0; j <= m; j++) for (i = 0; i < n; i++) { var x = x0 + i * w, y = Y0 + j * h, t = (i + j) % 2; if (j === m) { V.stroke(k, x, y, x + w, y, 0.05, 0.2, 'lehL'); continue; } V.stroke(k, x, y + (t ? 0 : h * 0.3), x + w, y + (t ? 0 : h * 0.3), 0.05, 0.2, 'lehL'); if (t) { V.stroke(k, x + w * 0.3, y, x + w * 0.3, y + h * 0.62, 0.05, 0.2, 'lehL'); V.stroke(k, x + w * 0.3, y + h * 0.62, x + w, y + h * 0.62, 0.05, 0.2, 'lehL'); } else V.stroke(k, x + w * 0.65, y + h * 0.3, x + w * 0.65, y + h, 0.05, 0.2, 'lehL'); }
      });
      for (i = 0; i < 4; i++) { var x = l * (i + 0.5) / 4; V.disc(k, x, H - 1.6, 0.72, 0.03, 'leStone', 8); V.disc(k, x, H - 1.6, 0.58, 0.045, 'awBlack', 8); V.stroke(k, x - 0.5, H - 1.6, x + 0.5, H - 1.6, 0.06, 0.06, 'leStone'); V.stroke(k, x, H - 2.1, x, H - 1.1, 0.06, 0.06, 'leStone'); }
      for (i = 0; i < 6; i++) { var X = 1 + i * (l - 2) / 5; k.tube([[X, H + 0.2, -0.1], [X, H + 2.5, 0.25]], 0.03, 5, 'vIron'); k.quad([X + 0.04, H + 1.7, 0.17], [X + 1.0, H + 1.55, 0.3], [X + 1.0, H + 2.2, 0.36], [X + 0.04, H + 2.4, 0.24], ['awRed', 'awYellow'][i % 2], P0); k.quad([X + 1.0, H + 1.55, 0.3], [X + 0.04, H + 1.7, 0.17], [X + 0.04, H + 2.4, 0.24], [X + 1.0, H + 2.2, 0.36], ['awRed', 'awYellow'][i % 2], P0); }
      for (i = 0; i < 4; i++) { var q = 2 + i * 3.6; k.lathe(q, 0.75, [[0.08, G + 0.35], [0.26, G + 0.46], [0.3, G + 0.62], [0.26, G + 0.78], [0.08, G + 0.88]], 10, 'awRed'); k.tube([[q, G + 0.88, 0.75], [q, G + 1.2, 0.1]], 0.012, 4, 'vIron'); }
    }]);
  })();

  // ------------------------------------------------------------------ Chinatown's telephone booths, put up in the 1960s: red posts, a green roof with its corners up, a gilt knob. Each stands before a house of the list, at the curb
  ['41 Mott', '66 Mott', '30 Pell', '55 Bayard', '24 Mott'].forEach(function (at, i) {
    var r = null; E.ROWS.forEach(function (G) { G.forEach(function (q) { if (q[0] === at) r = q; }); }); if (!r) return; var e = V.side(r[3], r[12][0]), l = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]), x = l * (i % 2 ? 0.18 : 0.8), z = 2.75, mx = e[0][0] + (e[1][0] - e[0][0]) * x / l, mz = e[0][1] + (e[1][1] - e[0][1]) * x / l;
    add('leBooth' + i, mx, mz, 60, [], function (k) { V.front(k, e[0], e[1]); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { k.box(x + c[0] * 0.44, z + c[1] * 0.44, 0.09, 0.09, 0.12, 2.25, 'leCinna', P0); }); V.solid(k, x - 0.5, x + 0.5, z - 0.5, z + 0.5, 0, 2.3); E.tower(k, x, z, 2.22, 1.1, 0.26, 'leTile', 1, { over: 1.55, steep: 0.95 }); },
      function (k) { V.front(k, e[0], e[1]); [[0, -0.42, 0.8, 0.04], [-0.42, 0, 0.04, 0.8], [0.42, 0, 0.04, 0.8]].forEach(function (b) { k.box(x + b[0], z + b[1], b[2], b[3], 0.75, 1.95, 'vPane', P0); k.box(x + b[0], z + b[1], b[2], b[3], 0.15, 0.7, 'leCinna', P0); }); k.box(x, z - 0.3, 0.34, 0.2, 1.05, 1.65, 'vBlack', P0); k.box(x, z - 0.19, 0.2, 0.03, 1.2, 1.4, 'vSteel', P0); k.box(x - 0.11, z - 0.17, 0.05, 0.05, 1.2, 1.5, 'vBlack', P0); [1, -1].forEach(function (q) { k.at(); V.front(k, e[0], e[1]); if (q > 0) V.text(k, 'TELEPHONE', x, 1.99, 0.13, z + 0.5, 'leGilt', { w: 1.1 }); }); });
  });

  // ------------------------------------------------------------------ the big high school at Grand, Ludlow and Essex Street (1929), after photographs: tan brick, white windows of many small panes, a granite floor below, rows of green
  // diamonds under the top windows, piers whose bricks stick out like teeth; the end towards Essex Street all but blank; three arches on Grand Street; painted roofs
  S('lesW', { kind: 1, bay: 4.3, fh: 4.9, w: 2.9, h: 3.1, sill: 0.95, n: 2, mw: 0.16, px: 4, py: 6, fr: 0.05, dep: 0.3, tex: 'brickbuff', wall: '#978670', mu: '#cfc8b4', bl: 0.3, lit: 0.6, e: 0.7 }); S('lesP', { kind: 0 }, 'lesW'); S('lesQ', { w: 2.3, h: 1.9, sill: 1.3 }, 'lesW'); S('lesL', { tex: 'stone', wall: '#8f8b85', jw: 1.6, jh: 0.8, h: 3.3, sill: 1.4 }, 'lesW'); S('lesG', { kind: 0, tex: 'stone', wall: '#8f8b85', jw: 1.6, jh: 0.8 }); S('lesS', { kind: 0, tex: 'stone', wall: '#b6ad97' }); S('lesT', { kind: 0, tex: 'brickbuff', wall: '#7a6b57', grit: 1.4 }); S('lesD', { kind: 0, tex: 'stucco', wall: '#66786a' }); S('lesA', { kind: 0, tex: 'stucco', wall: '#46647c' }); S('lesB', { kind: 0, tex: 'stucco', wall: '#b2483c' }); S('lesC', { kind: 0, tex: 'stucco', wall: '#cfd3cc' });
  (function () {
    var P = [1925.7, 4047.6, 1933.3, 4103.2, 1924.2, 4104.4, 1923.8, 4101.6, 1903.3, 4104.3, 1904.9, 4116, 1902.3, 4116.4, 1902.8, 4120.3, 1934.8, 4116, 1937.1, 4134, 1889.4, 4140.4, 1877.9, 4053.9], H = 31.2, G = 5.6, FH = (31.2 - 0.4 - 5.6) / 6, long = [], blank = function (l) { return l > 17 && l < 19.5; };
    each(P, function (i, a, b, l) { if (l > 17) long.push([a, b, l]); });
    function mural(k, x, z) { k.at(x, z, -0.136); [[0, 0, 20, 13, 'lesA', 0], [-4, 2, 7, 5, 'lesB', 1], [4, -2, 6, 7, 'lesC', 1], [1, 3.6, 5, 3, 'leGilt', 2], [-6, -3, 4, 4, 'lesC', 2], [7, 4, 4, 3, 'lesB', 2]].forEach(function (q) { k.poly([[q[0] - q[2] / 2, H + 0.06 + q[5] * 0.03, q[1] + q[3] / 2], [q[0] + q[2] / 2, H + 0.06 + q[5] * 0.03, q[1] + q[3] / 2], [q[0] + q[2] / 2, H + 0.06 + q[5] * 0.03, q[1] - q[3] / 2], [q[0] - q[2] / 2, H + 0.06 + q[5] * 0.03, q[1] - q[3] / 2]], q[4], { n: [0, 1, 0] }); }); k.at(); }
    add('leSeward', 1913.3, 4104.8, 130, [[1913.3, 4104.8, 1]], function (k) {
      V.hard(k, P, 0, H); each(P, function (i, a, b, l) {
        l = V.front(k, a, b); if (blank(l)) {   // the end towards Essex Street: one column of windows, three small ones on top
          var m = l / 2, f; k.quad([0, 0, 0], [l, 0, 0], [l, G, 0], [0, G, 0], 'lesG', P0); k.quad([0, G, 0], [l, G, 0], [l, H + 1, 0], [0, H + 1, 0], 'lesP', P0); k.wall(m + 2.15, 0.03, m - 2.15, 0.03, 0, G, 'lesL', { n: 1, fl: 1, e: 0 }); for (f = 0; f < 5; f++) k.wall(m + 2.15, 0.03, m - 2.15, 0.03, G + f * FH, G + (f + 1) * FH, f ? 'lesW' : 'lesQ', { n: 1, fl: 1, e: 0 }); [l * 0.2, m, l * 0.8].forEach(function (x) { k.wall(x + 1.7, 0.04, x - 1.7, 0.04, G + 5 * FH - 0.4, H - 0.4, 'lesQ', { n: 1, fl: 1, e: 0 }); });
        } else { k.wall(l, 0, 0, 0, 0, G, 'lesL', { fl: 1 }); k.wall(l, 0, 0, 0, G, G + FH, 'lesQ', { fl: 1 }); k.wall(l, 0, 0, 0, G + FH, H - 0.4, 'lesW', { fl: 5 }); k.wall(l, 0, 0, 0, H - 0.4, H + 1, 'lesP', P0); }
        V.slab(k, 0, l, G - 0.35, G + 0.1, 0.2, 'lesG', { under: true }); V.slab(k, 0, l, H + 0.8, H + 1.05, 0.14, 'lesS', { under: true }); k.at(); }); k.cap(P, H, 'lePale'); mural(k, 1911, 4056); mural(k, 1914, 4086);
      long.forEach(function (q) { var l = V.front(k, q[0], q[1]), n = Math.round((l - 1.4) / 4.3), i; if (blank(l)) return; for (i = 0; i <= n; i++) { var x = Math.max(0.45, Math.min(l - 0.45, 0.7 + i * (l - 1.4) / n)); V.slab(k, x - 0.42, x + 0.42, G + FH, H + (i % 4 ? 0.8 : 1.6), 0.22, 'lesP'); } });
    }, long.map(function (q) { return function (k) {
      var l = V.front(k, q[0], q[1]), bl = blank(l), n = bl ? 3 : Math.round((l - 1.4) / 4.3), w = (l - 1.4) / n, i, j, x, y = H - 0.4 - FH, z = bl ? 0.05 : 0.04;
      function teeth(x) { for (var t = 0; t < 13; t++) { var u = 0.36 * Math.min(1, (t + 1) / 4); var tz = bl ? 0.03 : 0.235; k.quad([x - u, H - 7.4 + t * 0.6, tz], [x + u, H - 7.4 + t * 0.6, tz], [x + u, H - 7.1 + t * 0.6, tz], [x - u, H - 7.1 + t * 0.6, tz], 'lesT', P0); } }
      if (bl) [0.5, 1.6, l * 0.36, l * 0.64, l - 1.6, l - 0.5].forEach(teeth); else for (i = 0; i <= n; i++) teeth(Math.max(0.45, Math.min(l - 0.45, 0.7 + i * w)));
      for (i = 0; i < n; i++) {
        x = 0.7 + (i + 0.5) * w; if (bl) x = [l * 0.2, l / 2, l * 0.8][i]; V.slab(k, x - 1.6, x + 1.6, y + 0.62, y + 0.8, 0.16, 'lesT', { under: true }); for (j = -5; j < 6; j++) k.quad([x + j * 0.29 - 0.08, y + 0.46, 0.06], [x + j * 0.29 + 0.08, y + 0.46, 0.06], [x + j * 0.29 + 0.08, y + 0.62, 0.06], [x + j * 0.29 - 0.08, y + 0.62, 0.06], 'lesT', P0);
        if (!bl || i === 1) { V.slab(k, x - 1.35, x + 1.35, y - 0.42, y - 0.36, 0.07, 'lesT'); V.slab(k, x - 1.35, x + 1.35, y + 0.34, y + 0.4, 0.07, 'lesT'); for (j = -1; j < 2; j++) k.poly([[x + j * 0.75, y - 0.32, z], [x + j * 0.75 + 0.2, y, z], [x + j * 0.75, y + 0.32, z], [x + j * 0.75 - 0.2, y, z]], 'lesD', { n: [0, 0, 1] });
          for (j = 1; j < 5; j++) V.slab(k, x - 1.5, x + 1.5, G + j * FH + 0.75, G + j * FH + 0.92, 0.1, 'lesS', { under: true }); if ((i * 7 + Math.round(l)) % 3 === 0) k.box(x - 0.6, 0.25, 0.75, 0.6, G + (2 + i % 3) * FH + 0.95, G + (2 + i % 3) * FH + 1.45, 'lesC', { plain: true, under: true }); }
      }
      if (q[0][1] < 4056 && q[1][1] < 4056) {   // Grand Street: three arches in the granite and the school's name over them
        var c = l / 2; V.slab(k, c - 11, c + 11, 0.02, 7.2, 0.34, 'lesG', { under: true }); V.slab(k, c - 11.2, c + 11.2, 7, 7.35, 0.5, 'lesG', { under: true }); [-6.6, 0, 6.6].forEach(function (d) { var o = c + d, A = [[o - 2, 0.1, 0.36], [o + 2, 0.1, 0.36]], a; for (a = 0; a <= 10; a++) A.push([o + Math.cos(a * Math.PI / 10) * 2, 3.3 + Math.sin(a * Math.PI / 10) * 2, 0.36]); k.poly(A, 'vBlack', { n: [0, 0, 1] }); V.ring(k, o, 3.3, 4, 0.4, 0.5, 'lesS', { n: 12, inner: false }); [-0.95, 0.95].forEach(function (e) { k.quad([o + e - 0.85, 0.15, 0.38], [o + e + 0.85, 0.15, 0.38], [o + e + 0.85, 3, 0.38], [o + e - 0.85, 3, 0.38], 'vDoor', P0); }); }); V.text(k, 'SEWARD PARK HIGH SCHOOL', c, 6.0, 0.62, 0.36, 'vBlack', { w: 1.35 });
      }
      if (!bl && l > 40) { [0.4, l - 0.4].forEach(function (x) { V.slab(k, x - 0.4, x + 0.4, G, H + 1.3, 0.2, 'lesP'); }); } k.at();
    }; }), { high: 32 });
  })();

  // ------------------------------------------------------------------ the shops in the vaults of the Manhattan Bridge between Division Street and East Broadway: glass and shutters under the arches, a board of names over them
  S('levG', { kind: 1, bay: 2.1, fh: 3, w: 1.95, h: 2.6, sill: 0.25, px: 1, py: 1, dep: 0.08, fr: 0.07, tex: 'stucco', wall: '#3a4644', mu: '#3a4644', bl: 0, lit: 3, e: 0 }); S('levB', { kind: 0, tex: 'brick', wall: '#7a5a48' });
  (function () {
    var B = RP.Bridges, C = ['leCinna', 'leJade', 'lepBlue', 'leGilt'], N = ['LUCKY BAKERY', 'TELEPHONE CARDS', 'HERBS & TEA', 'GOOD LUCK GIFTS', 'NOODLES', 'BUS TICKETS', 'DRIED SEAFOOD', 'JADE & GOLD'];
    function vaults(fn) {
      if (!B || !B.list) return; var W = B.list.filter(function (w) { var p = w.at(300); return Math.hypot(p.x - 1711, p.z - 4625) < 160; })[0]; if (!W) return; var P = B.posts(W, 197, 588, 17, 4.6), i, n = 0;   // (the arches js/city/eastriver.js draws)
      for (i = 1; i < P.length; i++) { var l = P[i] - P[i - 1], q = W.at((P[i] + P[i - 1]) / 2); if (l > 21 || Math.hypot(q.x - 1711, q.z - 4625) > 34) continue; var A = W.at(P[i - 1]), Z = W.at(P[i]); [-1, 1].forEach(function (m) { var u = W.p(m > 0 ? A : Z, m * (W.hw - 1.5)), v = W.p(m > 0 ? Z : A, m * (W.hw - 1.5)); fn([u[0], u[2]], [v[0], v[2]], Math.min(A.y, Z.y) - 1.2, n++); }); }
    }
    add('leVaults', 1711, 4625, 110, [], function (k) {
      vaults(function (a, b, y) { var l = V.front(k, a, b); k.wall(l - 1.4, 0, 1.4, 0, 0, 3, 'levG', { fl: 1 }); k.quad([1.4, 3, 0], [l - 1.4, 3, 0], [l - 1.4, y, 0], [1.4, y, 0], 'levB', P0); V.solid(k, 1.4, l - 1.4, -0.3, 0, 0, y); });
    }, function (k) {
      vaults(function (a, b, y, n) { var l = V.front(k, a, b), w = l - 2.8, j, s = Math.max(1, Math.round(w / 6)); for (j = 0; j < s; j++) { var x0 = 1.4 + j * w / s, x1 = x0 + w / s; V.sign(k, x0 + 0.1, x1 - 0.1, 2.95, 3.7, 0.16, C[(n + j) % 4], N[(n * 3 + j) % 8], (n + j) % 4 === 3 ? 'leCinna' : 'vWhite', {}); if ((n + j) % 3 === 0) V.awning(k, x0 + 0.2, x1 - 0.2, 2.95, 1.1, ['awRed', 'awGreen', 'awYellow'][(n + j) % 3]); } });
    });
  })();

  // ------------------------------------------------------------------ the new blocks at Delancey and Essex (2018 to 2022): low glass halls as big as the lot, roof gardens on them, towers that stand back
  glass('leaT', '#8c7a6b', { bay: 3.1, fh: 3.2, w: 1.95, h: 2.15, sill: 0.6, tex: 'stone', dep: 0.35, n: 2, mw: 0.06 }); glass('leaB', '#7c8184', { bay: 4.2, fh: 5.6, w: 3.95, h: 4.7, sill: 0.3, px: 2, py: 2, bl: 0.05, lit: 1.8 });
  glass('lebT', '#b3b0a7', { bay: 2.9, fh: 3.15, w: 1.9, h: 2.2, sill: 0.55, tex: 'stone', dep: 0.3, n: 2, mw: 0.06 }); glass('lebP', '#4c5257', { bay: 4.6, fh: 4.4, w: 4.2, h: 3.9, sill: 0.2, px: 3, py: 1, bl: 0.1, lit: 1.6 });
  glass('lecT', '#c6c8c8', { bay: 2.6, fh: 3.05, w: 1.9, h: 2.2, sill: 0.45, dep: 0.28, mu: '#7b8286', rough: 0.4 }); glass('lecP', '#d0cfc9', { bay: 5.4, fh: 4.6, w: 5.0, h: 3.2, sill: 0.6, px: 4, py: 1, bl: 0.1, lit: 1.6 });
  glass('ledT', '#918876', { bay: 3, fh: 3.1, w: 1.35, h: 2.3, sill: 0.4, tex: 'brickbuff', dep: 0.25, n: 2, mw: 0.06, mu: '#2b333a' }); S('leroX', { kind: 0, tex: 'stucco', wall: '#3b444d', rough: 0.45, metal: 0.2 }); glass('ledB', '#918876', { bay: 3, fh: 3.1, w: 1.8, h: 2.1, sill: 0.6, tex: 'brickbuff', dep: 0.3, n: 2, mw: 0.06 });
  glass('leeT', '#8f979c', { bay: 3.3, fh: 3.1, w: 3.0, h: 2.65, sill: 0.25, n: 2, mw: 0.06, gl: '#7f9fc0', dep: 0.2, rough: 0.4 }); S('leGrow', { kind: 0, tex: 'stucco', wall: '#5e7340', rough: 1, grit: 1 }); S('lePale', { kind: 0, tex: 'stucco', wall: '#c9c6bd', rough: 0.9, grit: 0.8 });
  function hull(k, r, P, H, hood, st, o) {   // the low part: the city's shops or a hall of glass below, st above, a pale roof
    V.realShops(); V.hard(k, P, 0, H); var S0 = r.real || {}; each(P, function (i, a, b, l) { l = V.front(k, a, b); if (S0[i]) k.wall(l, 0, 0, 0, V.G, H, st, { fl: o.fl }); else { k.wall(l, 0, 0, 0, 0, hood, r.real ? st : 'lefG', { fl: 1 }); k.wall(l, 0, 0, 0, hood, H, st, { fl: o.fl - 1 }); } V.slab(k, 0, l, H - 0.5, H + 0.9, 0.12, st + 'P', { z0: -0.3, under: true }); V.slab(k, 0, l, V.G + 0.02, V.G + 0.45, 0.2, st + 'P', { under: true }); k.at(); }); k.at(); k.cap(P, H, 'lePale');
  }
  function up(k, P, y0, y1, st, o) { o = o || {}; V.hard(k, P, y0, y1); k.prism(P, y0, y1, st, { fl: Math.round((y1 - y0) / (o.fh || 3.15)), top: 'lePale' }); k.parapet(P, y1, 1, st + 'P', 0.3); }
  function beds(k, a, b, D, H, n, m) { var l = V.front(k, a, b), i, j; for (i = 0; i < n; i++) for (j = 0; j < m; j++) { var x = l * (i + 0.5) / n, z = -D * (j + 0.5) / m; k.box(x, z, l / n * 0.86, D / m * 0.55, H, H + 0.55, 'leGrow', { plain: true, top: 'leGrow' }); } k.at(); }
  glass('lefG', '#3b4043', { bay: 3.4, fh: 4.6, w: 3.2, h: 3.5, sill: 0.25, px: 1, py: 1, bl: 0, lit: 3, e: 0.3 });
  var NAMES = ['THE LONG BAGEL', 'STOREY & SONS GYM', 'SECOND BREAKFAST', 'KNOTS & NEEDLES', 'CLINIC NEXT DOOR', 'PAPER LANTERN BOOKS', 'CORNER PHARMACY', 'HALF A PICKLE', 'THE THIRD NOODLE', 'GROUND FLOOR COFFEE'];
  var SITES = [
    { id: 'leEssex2', nm: '115 Delancey', c: [1969.8, 3983.2], P: [1939.3, 3949.5, 1989.6, 3942.3, 2000.2, 4016.8, 1949.9, 4024], H: 26, hood: 7.6, st: 'leaB', fl: 5,
      up: function (k) { up(k, [1943, 3955, 1970, 3951, 1973.8, 3977, 1946.5, 3981], 26, 95.7, 'leaT'); k.box(1961, 3964, 16, 12, 95.7, 99.5, 'leaTP', { yaw: 0.14, top: 'lePale' }); up(k, [1974, 3951, 1988, 3949, 1991.5, 3974, 1977.6, 3976], 26, 31, 'leaB', { fh: 5 }); beds(k, [1951, 4018], [1990, 4012.5], 27, 26, 4, 9); } },
    { id: 'leEssex3', nm: '202 Broome', c: [2043.2, 3985], P: [2009.1, 3959.3, 2069.8, 3951.5, 2077.4, 4010.8, 2016.8, 4018.6], H: 26, hood: 4.6, st: 'lebP', fl: 6,
      up: function (k) { up(k, [2021, 3959, 2065, 3953.4, 2067.4, 3971.5, 2024, 3977], 26, 48.8, 'lebT'); up(k, [2046, 3975.5, 2067.5, 3972.4, 2071.8, 4005.4, 2050.4, 4008.2], 26, 48.8, 'lebT'); beds(k, [2022, 4010], [2046, 4007], 26, 26, 3, 5); } },
    { id: 'leEssex4', nm: '180 Broome', c: [2118.8, 3974.9], P: [2084.7, 3948.9, 2144.6, 3940.6, 2152.9, 4000.8, 2093, 4009.1], H: 27, hood: 4.6, st: 'lecP', fl: 6,
      up: function (k) { up(k, [2124, 3945, 2144.4, 3942, 2150.4, 3987, 2130, 3990], 27, 79.2, 'lecT'); k.box(2137, 3956, 11, 9, 79.2, 83, 'lecTP', { yaw: 0.14, top: 'lePale' }); up(k, [2094, 3954, 2110, 3951.8, 2112, 3966, 2096, 3968], 27, 31.5, 'lecP', { fh: 4.5 }); beds(k, [2099, 4003], [2124, 3999.5], 32, 27, 2, 4); } },
    { id: 'leEssex5', nm: '145 Clinton', c: [2142.5, 4077], P: [2118.4, 4046.5, 2157.1, 4041, 2166.6, 4107.4, 2127.9, 4113], H: 11, hood: 4.6, st: 'lecP', fl: 2,
      up: function (k) { up(k, [2134, 4049.5, 2152.5, 4047, 2158.5, 4094.5, 2140.4, 4097], 11, 57.3, 'ledT'); up(k, [2126.6, 4101, 2165, 4095.8, 2166.4, 4106.9, 2128.2, 4112.4], 11, 36, 'ledB'); k.box(2147, 4060, 7, 20, 57.3, 61, 'ledTP', { yaw: 0.14, top: 'lePale' }); beds(k, [2125, 4094], [2137, 4092.3], 40, 11, 1, 6); } },
    { id: 'leGuild', nm: '222 Broome', c: [2055.3, 4059.2], P: [2038.3, 4041, 2020.1, 4043.5, 2018.7, 4033.6, 2079.3, 4025.4, 2086.7, 4080.4, 2084, 4080.8, 2084.6, 4084.8, 2062.6, 4087.6, 2059.9, 4066.3, 2046.6, 4068.3, 2044, 4048.8, 2039.4, 4049.3], H: 9, hood: 4.6, st: 'leeT', fl: 3,
      up: function (k) { up(k, [2054.5, 4036, 2077, 4032.6, 2081.4, 4066, 2059.4, 4069.2], 9, 113, 'leeT'); up(k, [2059.4, 4069.2, 2081.4, 4066, 2082.8, 4077, 2060.9, 4080], 9, 95, 'leeT'); up(k, [2060.9, 4080, 2082.8, 4077, 2083.7, 4084.4, 2061.9, 4087.4], 9, 80, 'leeT'); k.box(2068, 4051, 12, 20, 113, 118, 'leeTP', { yaw: 0.14, top: 'lePale' }); } }
  ];
  E.SITES = SITES;
  SITES.forEach(function (q) {
    var n = q.P.length / 2, s = [], i; for (i = 0; i < n; i++) { if (i) s.push(i, 8); else s.push(0); }
    var r = q.id === 'leEssex2' ? listed(q.nm, q.c[0], q.c[1], q.P, q.H, s) : {};   // (only the market has the city's shops at its foot: under the others they came with barred brick windows; here glass and names of ours)
    L.add(q.id, { x: q.c[0], z: q.c[1], near: 160, high: 60, cut: [[q.c[0], q.c[1], 1]], shell: function (k) { hull(k, r, q.P, q.H, q.hood, q.st, q); q.up(k); },
      detail: function (k) { each(q.P, function (i, a, b, l) { l = V.front(k, a, b); var m = Math.max(2, Math.round(l / 8.4)), j; for (j = 0; j <= m; j++) { var x = Math.max(0.3, Math.min(l - 0.3, l * j / m)); V.slab(k, x - 0.22, x + 0.22, V.G + 0.45, q.H - 0.5, 0.3, q.st + 'P', { top: false }); } V.slab(k, l / 2 - 3, l / 2 + 3, V.G + 0.1, V.G + 0.35, 1.8, q.st + 'P', { under: true });
          if (!r.real && l > 18) for (j = 0; j < Math.floor(l / 14); j++) { x = l * (j + 0.5) / Math.floor(l / 14); if (Math.abs(x - l / 2) > 6) V.text(k, NAMES[(i * 3 + j + q.id.charCodeAt(6)) % 10], x, V.G - 0.55, 0.42, 0.14, j % 2 ? 'vWhite' : 'neonWarm', { w: 1.2 }); } });
        if (q.id === 'leEssex5') each([2134, 4049.5, 2152.5, 4047, 2158.5, 4094.5, 2140.4, 4097], function (i, a, b, l) {   // The Rollins: beside every window a dark panel, now left of it, now right
          l = V.front(k, a, b); var m = Math.max(1, Math.round(l / 3)), f, j, B = l / m, fh = 46.3 / 15; for (f = 0; f < 15; f++) for (j = 0; j < m; j++) { var y = 11 + (f + 0.13) * fh, c = (j + 0.5) * B, e = (f + j * 2 + (j % 3)) % 2 ? 1 : -1, w = j === 0 || j === m - 1 ? 0.85 : 0.5, p = c + e * (0.7 + w / 2); k.quad([p - w / 2, y, 0.03], [p + w / 2, y, 0.03], [p + w / 2, y + 2.3, 0.03], [p - w / 2, y + 2.3, 0.03], 'leroX', P0); } k.at(); });
        if (q.id === 'leEssex2') [[1920, 3985], [1965, 3920]].forEach(function (p, j) { var e = V.side(q.P, V.facing(q.P, p[0], p[1])), l = V.front(k, e[0], e[1]), x = j ? l - 9 : 9; V.slab(k, x - 7, x + 7, V.G + 0.6, V.G + 2.3, 0.4, 'vBlack', { under: true }); V.text(k, 'PUBLIC MARKET', x, V.G + 0.95, 0.95, 0.44, 'neonWarm', { w: 1.3 }); }); } });
  });
})();
