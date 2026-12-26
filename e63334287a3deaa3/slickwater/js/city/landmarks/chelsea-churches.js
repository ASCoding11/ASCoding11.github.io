/*
 * The parish churches between 14th and 34th Street that were still plain boxes with church windows (some even with a shop's awning over the door): St Bernard's with its two towers and the
 * old Guadalupe house on 14th Street, St Francis of Assisi and its friary on 31st, St John the Baptist's spire on 30th, St Michael's on 34th, the Moravian church on Lexington, the synagogue
 * in the old church on 23rd and the Greek church on 24th. Outlines and heights: the laser scan of 2017. Fronts: drawn from descriptions and photographs, by eye (credits/chelsea.md).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, D = L.D, V = RP.Villages, P0 = { plain: true }, U = { plain: true, under: true }, PI = Math.PI;
  function box(x0, z0, x1, z1) { return [x0, z1, x1, z1, x1, z0, x0, z0]; }
  function add(id, x, z, near, high, cut, draw) { L.add(id, { local: true, x: x, z: z, near: near, high: high, cut: cut || [[x, z, 1.5]], shell: function (k) { draw(k, false); k.at(); }, detail: function (k) { draw(k, true); k.at(); } }); }
  function circle(x, y, r, n) { var P = [], i; for (i = 0; i < n; i++) P.push(x + Math.cos(i * 2 * PI / n) * r, y + Math.sin(i * 2 * PI / n) * r); return P; }
  // a round window: glass in the shell; a stone ring and spokes close by
  function rose(k, near, x, y, r, z, t, spokes) {
    if (!near) { V.pane(k, circle(x, y, r, 16), z, 'owLead'); return; }
    var A = circle(x, y, r, 16), B = circle(x, y, r * 1.18, 16), C = circle(x, y, r * 0.34, 16), i, j, q = z + 0.12; for (i = 0; i < 32; i += 2) { j = (i + 2) % 32; k.quad([A[i], A[i + 1], q], [B[i], B[i + 1], q], [B[j], B[j + 1], q], [A[j], A[j + 1], q], t, P0); }
    for (i = 0; i < (spokes || 0); i++) { var a = (i + 0.5) * 2 * PI / spokes; V.stroke(k, x + Math.cos(a) * r * 0.34, y + Math.sin(a) * r * 0.34, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.09, z + 0.08, t); } if (spokes) for (i = 0; i < 32; i += 2) { j = (i + 2) % 32; V.stroke(k, C[i], C[i + 1], C[j], C[j + 1], r * 0.08, z + 0.08, t); }
  }
  function cross(k, x, y, h, z, s) { k.box(x, z, h * 0.12, h * 0.12, y, y + h, s, P0); k.box(x, z, h * 0.62, h * 0.12, y + h * 0.58, y + h * 0.7, s, U); }
  function steps(k, x0, x1, h, n, d, s) { for (var i = 0; i < n; i++) k.box((x0 + x1) / 2, d * (n - i) / 2, x1 - x0, d * (n - i), h * i / n, h * (i + 1) / n, s, P0); }
  function gablet(k, x, y0, w, h, z, s, t, near) { if (!near) k.poly([[x - w / 2, y0, z], [x + w / 2, y0, z], [x, y0 + h, z]], s); else { V.stroke(k, x - w / 2 - 0.1, y0, x, y0 + h, 0.3, z + 0.06, t); V.stroke(k, x, y0 + h, x + w / 2 + 0.1, y0, 0.3, z + 0.06, t); } }

  S('cbO', { kind: 0, tex: 'stone', wall: '#776a52', jh: 0.42, jw: 0.95, rough: 0.95 }); S('cbOT', { kind: 0, tex: 'stucco', wall: '#a08f6f', rough: 0.8 }); S('cbB', { kind: 0, tex: 'stone', wall: '#574943', jh: 0.45, jw: 1, rough: 0.95 }); S('cbBT', { kind: 0, tex: 'stucco', wall: '#7a675c' }); S('cbBS', { kind: 0, tex: 'stucco', wall: '#a08c74', rough: 0.9 });
  S('cbG', { kind: 0, tex: 'stone', wall: '#aaa596', jh: 0.45, jw: 1.1, rough: 0.95 }); S('cbGT', { kind: 0, tex: 'stucco', wall: '#c0baa9' }); S('cbR', { kind: 0, tex: 'brick', wall: '#7f4334' }); S('cbW', { kind: 0, tex: 'stucco', wall: '#d9d5c8', rough: 0.6 }); S('cbP', { kind: 0, tex: 'stucco', wall: '#cfb9a4' }); S('cbPT', { kind: 0, tex: 'stucco', wall: '#dccab6' });
  S('cbY', { kind: 0, tex: 'brickbuff', wall: '#b3a083' }); S('cbYT', { kind: 0, tex: 'stucco', wall: '#8d5a4b' }); S('cbGold', { kind: 0, tex: 'stucco', wall: '#c39a3f', metal: 0.4, rough: 0.4 }); S('cbBlue', { kind: 0, tex: 'stucco', wall: '#2f4d77', rough: 0.5 }); S('cbDoor', { kind: 0, tex: 'stucco', wall: '#5d2f22', rough: 0.6 }); S('cbE', { kind: 0, tex: 'brickbuff', wall: '#b39a7a' });
  S('cbT', { kind: 0, tex: 'stucco', wall: '#a34c34', rough: 0.8 }); S('cbDark', { kind: 0, tex: 'stucco', wall: '#23201d' }); S('cbIron', { kind: 0, tex: 'stucco', wall: '#26292a', rough: 0.5 });

  // ------------------------------------------------------------------ St Bernard's (Patrick Keely, 1875), now Our Lady of Guadalupe at St Bernard's: two square towers without their spires, a rose under one great pointed arch, three gabled doors
  add('stBernard14', -424, 2491, 190, 33, [[-423.5, 2479.9, 1.5]], function (k, near) {
    var g = { s: 'cbO', t: 'cbOT', rf: 'vSlate', g: 'owLead', q: 1 }, F = V.church(k, near, Object.assign({ a: [-413, 2473.3], b: [-434.8, 2473.3], d: 37.4, e: 15.2, r: 25.4, n: 7, w: [4, 1.8, 6] }, g)), m = F.l / 2;
    [[-0.4, 5.6, 29.4, 33], [F.l - 5.6, F.l + 0.4, 27.4, 30.2]].forEach(function (t) {
      V.tower(k, near, F, Object.assign({}, g, { x0: t[0], x1: t[1], z0: -4.6, z1: 1.2, but: 0.9, st: [[0, 7.4, 'cbO', { n: 1, w: 1.5, h: 2.8, y: 2.4 }], [7.4, 14.2, 'cbO', { n: 2, w: 1, h: 3, y: 9 }], [14.2, 20, 'cbO', { n: 2, w: 0.9, h: 2.4, y: 15.6 }], [20, t[2] - 0.6, 'cbO', { n: 2, w: 1.15, h: 3.8, y: 21.4 }]] }));
      if (!near) { V.solid(k, t[0], t[1], -4.6, 1.2, 0, t[2]); V.front(k, F.a, F.b); k.box((t[0] + t[1]) / 2, -1.7, 5.4, 5.2, t[2] - 0.6, t[2] - 0.2, 'cbOT', { plain: true }); [[t[0] + 0.5, 0.7], [t[1] - 0.5, 0.7], [t[0] + 0.5, -4.1], [t[1] - 0.5, -4.1]].forEach(function (p) { V.pinnacle(k, p[0], p[1], 0.9, t[2] - 1, t[2] + 0.8, t[3], 'cbO'); }); }
      else V.crenels(k, F, t[0], t[1], -4.6, 1.2, t[2] - 0.6, 1, 'cbOT');
    });
    V.front(k, F.a, F.b); rose(k, near, m, 14.6, 2.25, 0.06, 'cbOT', 8);
    [m - 3.5, m, m + 3.5].forEach(function (x, i) { var c = i === 1, w = c ? 2.5 : 2.1, h = c ? 3.6 : 3.1; if (!near) { V.pane(k, V.pointed(x, 1, w, h, 4), 0.62, 'cbDoor'); k.box(x, 0.3, 3.4, 0.6, 0, c ? 6.6 : 5.8, 'cbO', P0); } gablet(k, x, c ? 6.4 : 5.6, 3.5, 2.6, 0.6, 'cbO', 'cbOT', near); if (near) { V.hood(k, x, 1 + h, w, 0.34, 0.72, 'cbOT', 5); V.slab(k, x - 0.06, x + 0.06, 1, 1 + h, 0.7, 'cbDark', { z0: 0.6 }); } });
    if (!near) { V.hood(k, m, 13, 9.4, 0.7, 0.5, 'cbOT', 8); cross(k, m, 25.2, 2.6, -0.2, 'cbOT'); }
    else { V.hood(k, m, 13.2, 6.6, 0.4, 0.3, 'cbOT', 8); steps(k, m - 6, m + 6, 1, 4, 0.36, 'cbOT'); V.rails(k, -0.4, m - 6.2, 2.4, 0, 1.4); V.rails(k, m + 6.2, F.l + 0.4, 2.4, 0, 1.4); for (var i = 0; i < 9; i++) V.slab(k, m - 3.8 + i * 0.95, m - 3.45 + i * 0.95, 9.3, 11.1, 0.22, 'cbOT', { under: true }); V.run(k, 5.6, F.l - 5.6, 11.2, V.belt(0.4, 0.4), 'cbOT'); }
  });

  // ------------------------------------------------------------------ the old Our Lady of Guadalupe, 229 to 231 West 14th: two brownstone houses given a white Spanish front in 1921, a great carved doorway with a window and iron balcony over it
  S('cbHW', { kind: 1, bay: 2.45, fh: 3.7, w: 1.05, h: 2.1, sill: 0.8, n: 1, mw: 0.1, py: 2, dep: 0.2, tex: 'brick', wall: '#6f4236', mu: '#cfcabd', bl: 0.45, lit: 0.9, e: 0.2 }); S('cbHS', { bay: 2.45, fh: 4.1, w: 1, h: 2.3, sill: 0.9, tex: 'stucco', wall: '#c9c5b8' }, 'cbHW'); S('cbHQ', { kind: 0, tex: 'brick', wall: '#6f4236' });
  V.bigStack('guadalupe14', { near: 120, x: -130.6, z: 2427, high: 20, cut: [[-135.6, 2426, 1.4], [-128.1, 2422.5, 1.4]],
    T: [[0, 19.4, box(-138, 2420.4, -130.8, 2440.1), [[0, 8.2, 'cbHS', 2], [8.2, 19.4, 'cbHW', 3]]], [0, 19.4, box(-130.8, 2420.4, -122.9, 2440.1), [[0, 12, 'cbW', 1], [12, 19.4, 'cbHW', 2]]], [0, 11.4, box(-130.8, 2406.9, -122.9, 2420.4), [[0, 11.4, 'cbHQ']]]],
    pick: function (s, nx, nz, n) { return n > 2.4 && Math.abs(nz) > 0.9 ? null : /W$/.test(s) && s === 'cbW' ? null : 'cbHQ'; }, crowns: [[0, 18.8, 'cbDark', 0.6], [1, 18.8, 'cbDark', 0.6]],
    roof: function (k) {
      var l = V.front(k, [-130.8, 2440.1], [-122.9, 2440.1]), m = l / 2; k.box(m, 0.25, 5, 0.5, 0, 7.4, 'cbOT', P0); V.pane(k, V.round(m, 0.2, 2.7, 4), 0.53, 'cbDark'); V.slab(k, m - 2.8, m + 2.8, 7.3, 8, 0.95, 'cbOT', { under: true }); V.slab(k, m - 1.5, m + 1.5, 8, 11.9, 0.3, 'cbOT'); k.quad([m - 0.62, 8.5, 0.34], [m + 0.62, 8.5, 0.34], [m + 0.62, 11, 0.34], [m - 0.62, 11, 0.34], 'vSash', { win: true });
      k.quad([0.1, 11.9, 0.9], [l - 0.1, 11.9, 0.9], [l - 0.1, 12.9, 0], [0.1, 12.9, 0], 'cbT', P0); V.slab(k, 0.1, l - 0.1, 11.75, 11.9, 0.9, 'cbOT', { under: true }); [[1, 2.4], [l - 1, 2.4], [1, 6.2], [l - 1, 6.2]].forEach(function (p) { k.quad([p[0] - 0.35, p[1], 0.03], [p[0] + 0.35, p[1], 0.03], [p[0] + 0.35, p[1] + 1.5, 0.03], [p[0] - 0.35, p[1] + 1.5, 0.03], 'vSashK', { win: true }); }); k.at();
    },
    more: function (k) {
      var l = V.front(k, [-130.8, 2440.1], [-122.9, 2440.1]), m = l / 2, i; V.ring(k, m, 4.2, 2.7, 0.4, 0.62, 'cbW', { n: 10, inner: false }); [-1, 1].forEach(function (q) { V.slab(k, m + q * 2.05 - 0.28, m + q * 2.05 + 0.28, 0.5, 7, 0.72, 'cbW'); V.slab(k, m + q * 1.2 - 0.16, m + q * 1.2 + 0.16, 8.2, 11.5, 0.46, 'cbW'); }); for (i = -3; i <= 3; i++) V.slab(k, m + i * 0.36 - 0.03, m + i * 0.36 + 0.03, 0.2, 5, 0.58, 'cbIron', { z0: 0.5 });
      V.rails(k, m - 1.3, m + 1.3, 1, 8, 1); V.ring(k, m, 11.1, 1.5, 0.3, 0.62, 'cbW', { n: 8, inner: false }); V.text(k, 'NUESTRA SENORA DE GUADALUPE', m, 7.52, 0.2, 0.99, 'cbDark'); l = V.front(k, [-138, 2440.1], [-130.8, 2440.1]); V.stoop(k, l - 1.6, 1.6, 1.6, { s: 'cbOT' }); k.at();
    } });

  // ------------------------------------------------------------------ St Francis of Assisi (Henry Erhardt, 1892), 135 West 31st: buff brick banded in red terracotta, one stout tower over the door with a gold mosaic niche, a green copper needle
  add('stFrancis31', 117.7, 1084, 170, 37, [[117.7, 1079, 1.5]], function (k, near) {
    var g = { s: 'cbY', t: 'cbYT', rf: 'vSlate', g: 'owLead', q: 1, round: true }, F = V.church(k, near, Object.assign({ a: [107.6, 1101.8], b: [127.4, 1101.8], d: 32, e: 11.4, r: 17.2, n: 6, w: [4, 1.5, 4.4] }, g)), m = 10.1, i;
    if (!near) { var A = [110.8, 1069.8, 112.6, 1066, 115.6, 1064.9, 119.6, 1064.9, 122.4, 1066, 124.2, 1069.8]; k.at(); k.prism([124.2, 1069.8, 122.4, 1066, 119.6, 1064.9, 115.6, 1064.9, 112.6, 1066, 110.8, 1069.8], 0, 14, 'cbY', { top: 'vSlate' }); void A; k.solid(117.5, 1067.4, 6, 2.4, 0, 14); }
    V.tower(k, near, F, Object.assign({}, g, { x0: m - 3.3, x1: m + 3.3, z0: -1.4, z1: 4.4, st: [[0, 6.8, 'cbY', null], [6.8, 17.6, 'cbY', null], [17.6, 23.4, 'cbY', null], [23.4, 26.6, 'cbY', { n: 3, w: 0.9, h: 1.5, y: 24.1 }]] }));
    if (!near) {
      V.solid(k, m - 3.3, m + 3.3, -1.4, 4.4, 0, 26.6); V.front(k, F.a, F.b); [[4.4, m - 3.3, m + 3.3]].forEach(function () { V.slab(k, m - 1.75, m + 1.75, 7.4, 8, 4.62, 'cbYT', { z0: 4.4 }); V.pane(k, V.round(m, 8.1, 2.9, 5), 4.44, 'cbGold'); k.poly([[m - 1.45, 8.1, 4.46], [m + 1.45, 8.1, 4.46], [m + 1.45, 9, 4.46], [m - 1.45, 9.4, 4.46]], 'cbBlue'); }); k.box(m, 4.5, 0.26, 0.12, 9.6, 13.4, 'cbW', P0); k.box(m, 4.5, 1.5, 0.12, 11.8, 12.1, 'cbW', U);
      k.poly(circlePts(m, 20.4, 1.35, 12, 4.45), 'cbYT'); k.box(m, 1.5, 7.6, 6.8, 26.4, 26.8, 'cbYT', U); k.lathe(m, 1.5, [[5, 26.8], [2.6, 28.6]], 4, 'cbT', { flat: true, a0: PI / 4 }); k.lathe(m, 1.5, [[1.9, 28.2], [1.9, 29.4], [2.2, 29.6], [1.2, 31.4], [0.12, 37]], 8, 'vCopper', { flat: true }); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { V.pinnacle(k, m + c[0] * 3.1, 1.5 + c[1] * 2.7, 0.8, 26.6, 28, 30.2, 'cbYT'); });
      // the porch, and stepped scroll walls on both sides of the tower
      k.box(m, 5.5, 4.6, 2.2, 0, 4.4, 'cbY', P0); k.poly([[m - 2.6, 4.4, 6.65], [m + 2.6, 4.4, 6.65], [m, 6.6, 6.65]], 'cbY'); [-1, 1].forEach(function (q) { var P = [[m + q * 2.6, 4.4, 6.65], [m, 6.6, 6.65], [m, 6.6, 4.4], [m + q * 2.6, 4.4, 4.4]]; k.quad(q < 0 ? P[0] : P[1], q < 0 ? P[1] : P[0], q < 0 ? P[2] : P[3], q < 0 ? P[3] : P[2], 'vSlate', P0); }); V.pane(k, V.round(m, 0.6, 2.2, 2), 6.64, 'cbDoor'); V.solid(k, m - 2.3, m + 2.3, 4.4, 6.6, 0, 4.4);
    } else {
      V.front(k, F.a, F.b); [3.4, 7, 15.4, 17.4].forEach(function (y) { V.slab(k, m - 3.4, m + 3.4, y, y + 0.35, 4.6, 'cbYT', { z0: 4.4, under: true }); }); [18.4, 19.4, 20.4, 21.4, 22.4].forEach(function (y) { [-1, 1].forEach(function (q) { V.slab(k, m + q * 2.6 - 0.7, m + q * 2.6 + 0.7, y, y + 0.4, 4.52, 'cbYT', { z0: 4.4 }); }); }); k.quad([m - 0.16, 19.3, 4.5], [m + 0.16, 19.3, 4.5], [m + 0.16, 21.5, 4.5], [m - 0.16, 21.5, 4.5], 'cbW'); k.quad([m - 0.65, 20.5, 4.51], [m + 0.65, 20.5, 4.51], [m + 0.65, 20.8, 4.51], [m - 0.65, 20.8, 4.51], 'cbW');
      V.ring(k, m, 13.1, 2.9, 0.35, 4.6, 'cbYT', { n: 10, inner: false }); [-1, 1].forEach(function (q) { var x = m + q * 6.6; [3, 9.2].forEach(function (y) { V.slab(k, x - 3.1, x + 3.1, y, y + 0.35, 0.3, 'cbYT', { under: true }); }); V.pinnacle(k, m + q * 2.7, 4.7, 0.6, 7.4, 7.6, 7.9, 'cbYT'); k.lathe(m + q * 2.7, 4.8, [[0.3, 7.8], [0.24, 9], [0.12, 9.3], [0.16, 9.6], [0, 9.8]], 6, 'cbW'); });
    }
    [3.4, F.l - 3.6].forEach(function (x) { V.opening(k, near, g, x, 4.4, 1.7, 3.2, 0); if (!near) k.quad([x - 1.6, 3.2, 1.8], [x + 1.6, 3.2, 1.8], [x + 1.6, 4, 0.1], [x - 1.6, 4, 0.1], 'vCopper', U); });
  });
  function circlePts(x, y, r, n, z) { var a = circle(x, y, r, n), P = [], i; for (i = 0; i < a.length; i += 2) P.push([a[i], a[i + 1], z]); return P; }

  // the friary next door, 133 West 31st: four floors of grey-buff brick, a gable in the middle and a slate cap on each corner
  S('cbF', { kind: 1, bay: 3.1, fh: 3.75, w: 1.1, h: 2.1, sill: 0.8, n: 1, mw: 0.08, py: 2, dep: 0.25, tex: 'brickbuff', wall: '#a59882', mu: '#4a4640', bl: 0.4, lit: 0.9, e: 0.3 }); S('cbFQ', { kind: 0, tex: 'brickbuff', wall: '#a59882' }); S('cbFP', { kind: 0, tex: 'stucco', wall: '#b9ae98' });
  V.bigStack('friary31', { near: 110, x: 134.1, z: 1104.4, high: 19, T: [[0, 15, box(128.4, 1100.6, 143.9, 1111.6), [[0, 15, 'cbF', 4]]], [0, 14.2, box(130.6, 1085.4, 143.9, 1100.6), [[0, 14.2, 'cbF', 4]]]], pick: function (s, nx, nz, n) { return n > 2.4 && nz > 0.9 ? null : /P$/.test(s) ? null : 'cbFQ'; }, bands: [[0, 3.7, 'cbFP', 0.2], [0, 11.2, 'cbFP', 0.15], [0, 14.7, 'cbFP', 0.3]],
    roof: function (k) {
      var l = V.front(k, [128.4, 1111.6], [143.9, 1111.6]), m = l / 2; k.poly([[m - 3.6, 15, 0.12], [m + 3.6, 15, 0.12], [m + 3.6, 17.4, 0.12], [m, 21.6, 0.12], [m - 3.6, 17.4, 0.12]], 'cbFQ'); k.poly([[m + 3.6, 15, -0.3], [m - 3.6, 15, -0.3], [m - 3.6, 17.4, -0.3], [m, 21.6, -0.3], [m + 3.6, 17.4, -0.3]], 'cbFQ'); [-1, 1].forEach(function (q) { var a = [m + q * 3.8, 17.3], b = [m, 21.7]; k.quad(q < 0 ? [a[0], a[1], 0.3] : [b[0], b[1], 0.3], q < 0 ? [b[0], b[1], 0.3] : [a[0], a[1], 0.3], q < 0 ? [b[0], b[1], -8] : [a[0], a[1], -8], q < 0 ? [a[0], a[1], -8] : [b[0], b[1], -8], 'vSlate', P0);
        k.lathe(m + q * (m - 2), -2, [[2.9, 15], [0, 19.4]], 4, 'vSlate', { flat: true, a0: PI / 4 }); }); [-1.6, 0, 1.6].forEach(function (x) { V.pane(k, V.round(m + x, 15.8, 0.95, 1.2), 0.15, 'vSash'); }); k.quad([m - 0.9, 0.2, 0.05], [m + 0.9, 0.2, 0.05], [m + 0.9, 2.9, 0.05], [m - 0.9, 2.9, 0.05], 'cbDoor'); cross(k, m, 21.6, 1.7, 0, 'cbFP'); k.at();
    },
    more: function (k) { var l = V.front(k, [128.4, 1111.6], [143.9, 1111.6]), m = l / 2; for (var i = 0; i < 5; i++) V.ring(k, l * (i + 0.5) / 5, 2.6, 1.9, 0.25, 0.16, 'cbFP', { n: 7, inner: false }); rose(k, true, m, 19, 0.8, 0.15, 'cbFP', 0); k.at(); } });

  // ------------------------------------------------------------------ St John the Baptist (Napoleon LeBrun, 1872; the spire 1890), 211 West 30th: dark brownstone, one tower in the middle over a deep pointed porch, a pale octagonal spire
  add('stJohn30', -58.7, 1163, 200, 62, [[-61, 1153.3, 1.5]], function (k, near) {
    var g = { s: 'cbB', t: 'cbBT', rf: 'vSlate', g: 'owLead', q: 1 }, F = V.church(k, near, Object.assign({ a: [-69, 1185.4], b: [-48.5, 1185.4], d: 43, e: 19.8, r: 23, n: 8, w: [2.6, 1.4, 4.4], ais: { w: 5.2, e: 10.6 }, cw: [13.4, 1.5, 3.4] }, g)), m = F.l / 2;
    if (!near) { k.at(); k.prism([-53.7, 1142.4, -55, 1139, -57.4, 1138, -60.2, 1138, -62.6, 1139, -63.8, 1142.4], 0, 19, 'cbB', { top: 'vSlate' }); k.solid(-58.7, 1140.4, 4.6, 2.2, 0, 19); }
    V.tower(k, near, F, Object.assign({}, g, { x0: m - 3.9, x1: m + 3.9, z0: -5.4, z1: 2, but: 1.1, st: [[0, 13.4, 'cbB', null], [13.4, 24.4, 'cbB', { n: 2, w: 1.2, h: 3, y: 14.8, only: 0 }], [24.4, 38.4, 'cbB', { n: 2, w: 1.7, h: 7.4, y: 26.6 }]] }));
    if (!near) {
      V.solid(k, m - 3.9, m + 3.9, -5.4, 2, 0, 38.4); V.front(k, F.a, F.b); k.box(m, -1.7, 7, 6.6, 38.2, 38.9, 'cbBT', U); k.lathe(m, -1.7, [[3.7, 38.8], [2.9, 43.4], [3.1, 43.7], [0.16, 59.6]], 8, 'cbBS', { flat: true }); cross(k, m, 59.4, 2.2, -1.7, 'cbBT');
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { V.pinnacle(k, m + c[0] * 3.6, -1.7 + c[1] * 3.4, 1.3, 36.6, 40.6, 46.4, 'cbBT'); }); for (var j = 0; j < 4; j++) { var a = j * PI / 2, s = Math.sin(a), c = Math.cos(a); k.box(m + s * 3, -1.7 + c * 3, 1.8, 1.8, 38.8, 42.6, 'cbBS', P0); k.lathe(m + s * 3, -1.7 + c * 3, [[1.5, 42.6], [0, 47]], 4, 'cbBS', { flat: true, a0: PI / 4 }); }
      k.box(m, 2.7, 6.4, 1.6, 0, 6.8, 'cbB', P0); k.poly([[m - 3.5, 6.8, 3.52], [m + 3.5, 6.8, 3.52], [m, 13.2, 3.52]], 'cbB'); [-1, 1].forEach(function (q) { var a = [m + q * 3.5, 6.8], b = [m, 13.2]; k.quad(q < 0 ? [a[0], a[1], 3.5] : [b[0], b[1], 3.5], q < 0 ? [b[0], b[1], 3.5] : [a[0], a[1], 3.5], q < 0 ? [b[0], b[1], 2] : [a[0], a[1], 2], q < 0 ? [a[0], a[1], 2] : [b[0], b[1], 2], 'cbBT', P0); }); V.solid(k, m - 3.2, m + 3.2, 2, 3.5, 0, 7);
      V.pane(k, V.pointed(m, 0.8, 4, 3, 6), 3.55, 'cbDark'); k.quad([m - 1.6, 0.8, 3.57], [m + 1.6, 0.8, 3.57], [m + 1.6, 3.6, 3.57], [m - 1.6, 3.6, 3.57], 'cbDoor');
    } else {
      V.front(k, F.a, F.b); V.hood(k, m, 3.8, 4, 0.5, 3.66, 'cbBS', 7); V.hood(k, m, 3.8, 3.3, 0.3, 3.62, 'cbBT', 7); V.stroke(k, m - 3.6, 6.7, m, 13.4, 0.35, 3.6, 'cbBS'); V.stroke(k, m, 13.4, m + 3.6, 6.7, 0.35, 3.6, 'cbBS'); steps(k, m - 2.6, m + 2.6, 0.8, 3, 0.4, 'cbBT'); k.box(m, 4.2, 5.2, 1.5, 0, 0.5, 'cbBT', P0);
      for (var i = 0; i < 7; i++) V.slab(k, m - 2.6 + i * 0.78, m - 2.2 + i * 0.78, 22.6, 24, 2.2, 'cbBT', { z0: 2, under: true }); [28, 32, 36].forEach(function (y) { [[-1, 2.05], [1, 2.05]].forEach(function (c) { V.slab(k, m + c[0] * 3.4 - 0.6, m + c[0] * 3.4 + 0.6, y, y + 0.35, 2.4, 'cbBT', { z0: 2, under: true }); }); });
    }
    rose(k, near, m, 9.6, 0.95, 3.56, 'cbBS', 6); rose(k, near, m, 21.2, 1.05, 2.06, 'cbBT', 6); [2.6, F.l - 2.6].forEach(function (x) { V.opening(k, near, g, x, 3.4, 1.5, 3.6, 0); });
  });

  // ------------------------------------------------------------------ St Michael's (1907), 424 West 34th: a long grey stone church through the block, three tall round arches under a steep gable; the school and priests' house on 33rd belong to it
  S('cbM', { kind: 1, bay: 2.9, fh: 4, w: 1.25, h: 2.3, sill: 0.9, n: 1, mw: 0.08, py: 2, dep: 0.22, tex: 'brick', wall: '#7d4a3b', mu: '#d3cec1', bl: 0.4, lit: 0.9, e: 0.4 }); S('cbMQ', { kind: 0, tex: 'brick', wall: '#7d4a3b' });
  add('stMichael34', -627.4, 926, 190, 31, [[-644.9, 934.3, 1.5]], function (k, near) {
    var g = { s: 'cbG', t: 'cbGT', rf: 'vSlate', g: 'owLead', round: true }, F = V.church(k, near, Object.assign({ a: [-614.2, 893.9], b: [-640.4, 893.9], d: 60, e: 17.4, r: 23.8, n: 9, w: [3, 1.5, 3.8], ais: { w: 6.6, e: 9.6 }, cw: [12.4, 1.6, 2.6], but: false }, g)), m = F.l / 2, l, i;
    if (!near) {
      k.box(3.2, -3.4, 6.4, 7.2, 0, 13.6, 'cbG', { top: null }); k.lathe(3.2, -3.4, [[4.9, 13.6], [1.2, 18]], 4, 'vSlate', { flat: true, a0: PI / 4 }); V.solid(k, 0, 6.4, -7, 0.2, 0, 13.6); cross(k, m, 23.8, 2.2, -0.2, 'cbGT');
      k.at(); [[[-680.2, 953.5, -651, 953.5, -651, 931.1, -680.2, 931.1], 27, 6], [[-651, 953.8, -634, 953.8, -634, 947, -640.4, 947, -640.4, 938.6, -643.6, 938.6, -643.6, 926.5, -651, 926.5], 20.6, 5], [[-620.8, 953.8, -611.1, 953.8, -611.1, 935, -614.2, 935, -614.2, 946.6, -620.8, 946.6], 16.6, 4]].forEach(function (q) { var P = L.wound(q[0]); V.hard(k, P, 0, q[1]); k.prism(P, 0, 4.4, 'cbM', { fl: 1 }); k.prism(P, 4.4, q[1], 'cbM', { fl: q[2] - 1 }); k.cap(P, q[1], 'gravel'); k.parapet(P, q[1], 1, 'cbGT'); D.band(k, P, 4.4, 'cbGT', 0.2); D.band(k, P, q[1] - 0.6, 'cbGT', 0.35); }); k.box(-654.6, 950, 6, 6, 27, 29, 'cbMQ', P0); k.lathe(-654.6, 950, [[4.4, 29], [0, 32]], 4, 'vCopper', { flat: true, a0: PI / 4 });
    }
    V.front(k, F.a, F.b); [m - 3.2, m, m + 3.2].forEach(function (x, i) { V.opening(k, near, g, x, 7.4, 2, i === 1 ? 6.4 : 5.4, 0); V.opening(k, near, Object.assign({}, g, { g: 'cbDoor' }), x, 0.7, 2, 3, 0); }); rose(k, near, m, 19, 1.3, 0.06, 'cbGT', 6);
    [1.5, 3.2, 4.9].forEach(function (x) { V.opening(k, near, g, x, 7.6, 1.15, 2.6, 0.22); }); V.opening(k, near, g, 3.2, 1.6, 1.8, 2.4, 0.22); V.opening(k, near, g, F.l - 3.2, 3, 1.4, 3, 0);
    if (near) { V.run(k, 6.6, F.l - 6.6, 5.9, V.belt(0.5, 0.4), 'cbGT'); V.run(k, 6.6, F.l - 6.6, 16.6, V.belt(0.5, 0.35), 'cbGT'); steps(k, m - 5.4, m + 5.4, 0.7, 3, 0.4, 'cbGT'); for (i = 0; i < 12; i++) V.slab(k, m - 5.6 + i, m - 5.3 + i, 15.9, 16.6, 0.25, 'cbGT', { under: true }); }
    // the other end, on 33rd Street
    l = V.front(k, F.p(F.l, -60), F.p(0, -60)); [l / 2 - 3.2, l / 2, l / 2 + 3.2].forEach(function (x) { V.opening(k, near, g, x, 7, 1.7, 5, 0); }); V.opening(k, near, Object.assign({}, g, { g: 'cbDoor' }), l / 2, 0.4, 2.2, 2.8, 0); rose(k, near, l / 2, 18.4, 1.1, 0.06, 'cbGT', 6);
  });

  // ------------------------------------------------------------------ the First Moravian Church (about 1849), Lexington at 30th: a plain red brick box with a gable, tall white round windows between flat piers
  add('moravian30', 1027, 1213.8, 130, 17, [[1020.3, 1215.2, 1.5]], function (k, near) {
    var g = { s: 'cbR', t: 'cbW', rf: 'cbB', g: 'vSash', round: true }, F = V.church(k, near, Object.assign({ a: [1038.4, 1221.4], b: [1038.4, 1206.4], d: 23.2, e: 11.6, r: 16.2, n: 5, w: [4, 1.5, 4.6] }, g)), l = F.l, m = l / 2, i, h;
    [[2.6, 4, 1, 4.4], [4, 4, 1, 4.4], [l - 4, 4, 1, 4.4], [l - 2.6, 4, 1, 4.4], [m - 0.6, 8.6, 0.85, 2.6], [m + 0.6, 8.6, 0.85, 2.6]].forEach(function (w) { V.opening(k, near, g, w[0], w[1], w[2], w[3], 0); }); rose(k, near, m, 13.4, 0.42, 0.04, 'cbW', 0);
    if (!near) { V.slab(k, m - 1.75, m + 1.75, 1.4, 5.6, 0.25, 'cbW'); V.pane(k, V.round(m, 1.5, 2.3, 2.4), 0.28, 'cbDoor'); V.slab(k, 0, l, 0, 1.5, 0.15, 'cbR'); [[0, 0.9], [l - 0.9, l]].forEach(function (x) { V.slab(k, x[0], x[1], 0, 11.4, 0.2, 'cbR'); }); }
    else { steps(k, m - 1.9, m + 1.9, 1.4, 7, 0.32, 'cbBT'); V.ring(k, m, 3.9, 2.3, 0.3, 0.4, 'cbW', { n: 9, inner: false }); V.rails(k, 0.2, m - 2.1, 1.8, 0, 1.2); V.rails(k, m + 2.1, l - 0.2, 1.8, 0, 1.2); for (i = 0; i < 12; i++) { h = 11 + (0.5 - Math.abs((i + 0.5) / 12 - 0.5)) * 9; V.slab(k, (i + 0.3) * l / 12, (i + 0.7) * l / 12, h - 0.6, h, 0.2, 'cbR', { under: true }); } }
  });

  // ------------------------------------------------------------------ the synagogue at 236 West 23rd: a small brownstone church of 1860, painted pale since; a gable between two crenelled shoulders
  add('synagogue23', -138.2, 1781.5, 120, 19, null, function (k, near) {
    var g = { s: 'cbP', t: 'cbPT', rf: 'vSlate', g: 'owLead', q: 1 }, F = V.church(k, near, Object.assign({ a: [-130.9, 1768.9], b: [-145.6, 1768.9], d: 25, e: 12, r: 18, n: 5, w: [4, 1.2, 4], but: false }, g)), l = F.l, m = l / 2;
    if (!near) { [[0, 3.4], [l - 3.4, l]].forEach(function (x) { V.slab(k, x[0], x[1], 0, 13.6, 0.18, 'cbP', { z0: -0.5 }); }); V.slab(k, 3.4, l - 3.4, 0, 3.8, 0.3, 'cbFP'); V.slab(k, 0, l, 0, 1.5, 0.4, 'cbFP'); V.slab(k, m - 2, m + 2, 0, 4.4, 0.7, 'cbFP'); k.quad([m - 1.3, 0.3, 0.73], [m + 1.3, 0.3, 0.73], [m + 1.3, 3.1, 0.73], [m - 1.3, 3.1, 0.73], 'cbDoor'); k.quad([l - 3, 0.2, 0.43], [l - 1, 0.2, 0.43], [l - 1, 2.4, 0.43], [l - 3, 2.4, 0.43], 'cbW'); V.pane(k, V.round(m, 4.4, 1.6, 0.4), 0.72, 'cbPT'); }
    else { [[0, 3.4], [l - 3.4, l]].forEach(function (x) { for (var i = 0; i < 3; i++) V.slab(k, x[0] + 0.1 + i * 1.2, x[0] + 0.85 + i * 1.2, 13.6, 14.5, 0.18, 'cbPT', { z0: -0.4 }); }); V.slab(k, m - 0.02, m + 0.02, 0.3, 3.1, 0.76, 'cbDark'); V.slab(k, m - 0.5, m - 0.04, 4.5, 5.4, 0.86, 'cbW'); V.slab(k, m + 0.04, m + 0.5, 4.5, 5.4, 0.86, 'cbW'); }
    V.opening(k, near, g, m, 6.2, 3, 4.6, 0); [1.7, l - 1.7].forEach(function (x) { V.opening(k, near, g, x, 5, 1.2, 5, 0.18); });
  });

  // ------------------------------------------------------------------ St Eleftherios, the Greek church at 359 West 24th: panels of cream and of brown brick, a great arched window, a tiled porch, a bell under a round hood
  S('cbBr', { kind: 0, tex: 'brick', wall: '#4c3a34' }); S('cbCm', { kind: 0, tex: 'brick', wall: '#b9ae98' }); S('cbTi', { kind: 2, bay: 0.45, fh: 0.5, h: 0.05, mw: 0.05, wall: '#74492f', sp: '#4e2d1d', tex: 'stucco', rough: 0.85, e: 0 }); S('cbSn', { kind: 0, tex: 'stone', wall: '#a08d74', jh: 0.4, jw: 0.7 }); S('cbIc', { kind: 0, tex: 'stucco', wall: '#2c4f86' });
  add('eleftherios24', -497.1, 1644, 110, 15, [[-497.1, 1644, 1.5], [-498.1, 1651, 1.5]], function (k, near) {
    var P = box(-504.2, 1630.9, -490, 1656.7), g = { s: 'cbCm', t: 'cbCm', g: 'owLead', round: true }, i, w;
    if (!near) {
      k.at(); V.hard(k, P, 0, 10); k.prism(P, 0, 10, 'cbBr', { top: 'gravel' }); k.parapet(P, 10, 0.5, 'cbCm'); k.lathe(-498, 1641.2, [[4.2, 10], [4.2, 11.2], [4.4, 11.3], [3.9, 12.8], [2.7, 14.2], [1.2, 15], [0, 15.2]], 16, 'cbGT'); cross(k, -498, 15.1, 1.5, 1641.2, 'vGold');
      k.box(-488.4, 1655.2, 3.4, 3.4, 0, 11.4, 'cbCm', { plain: true, top: 'cbCm' }); k.solid(-488.4, 1655.2, 1.7, 1.7, 0, 14); [-489.7, -487.1].forEach(function (x) { k.box(x, 1655.2, 0.7, 3, 11.4, 13.4, 'cbCm', P0); });
    }
    w = V.front(k, [-504.2, 1656.7], [-486.7, 1656.7]);
    if (!near) {
      V.slab(k, 2.6, 7.2, 0, 11, 0.35, 'cbCm'); V.slab(k, 7.2, 11, 8.8, 10.4, 0.2, 'cbCm'); V.slab(k, 0, 14.2, 10.1, 10.6, 0.3, 'cbCm', { under: true }); V.pane(k, V.round(9.1, 3.6, 3.4, 4.9), 0.1, 'owLead'); k.quad([4.72, 6, 0.4], [4.98, 6, 0.4], [4.98, 9.4, 0.4], [4.72, 9.4, 0.4], 'cbDark', P0); k.quad([3.8, 7.9, 0.4], [5.9, 7.9, 0.4], [5.9, 8.2, 0.4], [3.8, 8.2, 0.4], 'cbDark', P0);
      k.quad([6.6, 3.1, 3.6], [w, 3.1, 3.6], [w, 4.5, 0.3], [6.6, 4.5, 0.3], 'cbTi'); k.quad([6.6, 3.05, 0.3], [w, 3.05, 0.3], [w, 3.05, 3.6], [6.6, 3.05, 3.6], 'cbSn', P0); k.poly([[6.6, 3.1, 0.3], [6.6, 3.1, 3.6], [6.6, 4.5, 0.3]], 'cbSn', { n: [-1, 0, 0] }); k.poly([[w, 3.1, 3.6], [w, 3.1, 0.3], [w, 4.5, 0.3]], 'cbSn', { n: [1, 0, 0] }); V.slab(k, 11.2, w - 0.2, 0, 3.1, 3.2, 'cbSn'); k.solid(-489.9, 1658.3, 3.1, 1.6, 0, 3.1);
      [12.6, 14.3, 16].forEach(function (x) { V.pane(k, V.round(x, 1, 1.1, 1.2), 3.24, 'cbDark'); }); V.pane(k, V.round(9, 0.2, 2, 2), 0.12, 'cbDoor'); V.pane(k, V.round(4.9, 0.9, 1.5, 2.3), 0.4, 'vGold'); V.pane(k, V.round(4.9, 1.1, 0.9, 1.7), 0.43, 'cbIc'); V.pane(k, V.round(15.8, 6, 1.1, 2.6), 0.24, 'vGold'); V.pane(k, V.round(15.8, 6.2, 0.6, 2), 0.27, 'cbIc');
      // the hood over the bell: a half barrel
      var a, A = [], N = 8; for (a = 0; a <= N; a++) A.push([15.8 - Math.cos(a * PI / N) * 2, 13.3 + Math.sin(a * PI / N) * 1.5]); for (a = 0; a < N; a++) { k.quad([A[a + 1][0], A[a + 1][1], 0.4], [A[a][0], A[a][1], 0.4], [A[a][0], A[a][1], -3.4], [A[a + 1][0], A[a + 1][1], -3.4], 'cbCm', { plain: true, n: [A[a][0] - 15.8, A[a][1] - 13, 0] }); }
      k.poly(A.map(function (p) { return [p[0], p[1], 0.4]; }), 'cbCm', { n: [0, 0, 1] }); k.lathe(15.8, -1.5, [[0.7, 11.7], [0.5, 12], [0.4, 12.8], [0, 13]], 8, 'cbDark');
    } else { [[7.4, 0.12], [9.1, 0.14], [10.8, 0.12]].forEach(function (q) { V.slab(k, q[0] - 0.05, q[0] + 0.05, 3.6, q[0] === 9.1 ? 8.5 : 6.8, q[1] + 0.05, 'cbDark'); }); [5, 6.4].forEach(function (y) { V.slab(k, 7.4, 10.8, y, y + 0.08, 0.18, 'cbDark', { under: true }); }); V.ring(k, 4.85, 8.05, 1.5, 0.14, 0.44, 'cbDark', { n: 10, inner: false }); V.fence(k, 0.3, 4.2, 7.8, 4.2, 0, 1.6, { gap: 0.4, r: 0.03 }); cross(k, -488.4, 14.8, 1.2, 1655.2, 'vGold'); }
    [[[-490, 1653], [-490, 1631]], [[-504.2, 1631], [-504.2, 1656.7]]].forEach(function (q) { var l = V.front(k, q[0], q[1]); for (i = 0; i < 5; i++) V.opening(k, near, g, l * (i + 0.5) / 5, 3.4, 1.4, 3.4, 0); });
  });
  // ------------------------------------------------------------------ the firehouses on 31st and 19th Street with their red doors, and the police station on 20th with its two green lamps
  S('cbN', { kind: 1, bay: 3, fh: 3.9, w: 1.7, h: 2, sill: 1, n: 2, mw: 0.08, py: 1, dep: 0.2, tex: 'brick', wall: '#7c5140', mu: '#3a3d3c', bl: 0.4, lit: 1, e: 0.4 }); S('cbNL', { wall: '#a59f90', tex: 'brickbuff' }, 'cbN'); S('cbNQ', { kind: 0, tex: 'brick', wall: '#7c5140' }); S('cbNS', { kind: 0, tex: 'stone', wall: '#b1aa9a', jh: 0.6, jw: 1.4 });
  S('cbFire', { kind: 1, bay: 0.95, fh: 0.9, w: 0.78, h: 0.72, sill: 0.09, n: 1, px: 1, py: 1, dep: 0.05, wall: '#a32620', mu: '#a32620', sp: '#a32620', tex: 'stucco', bl: 1, lit: 0.1, e: 0 }); S('cbRed', { kind: 0, tex: 'stucco', wall: '#a32620', rough: 0.45 }); S('cbLamp', { kind: 4, tex: 'stucco', wall: '#5fd08a', sp: '#2c6b46', glow: 1.6, grit: 0.1 });
  function firehouse(id, x, z, P, a, b, h, floors, st, words, doors) {
    V.bigStack(id, { near: 110, x: x, z: z, high: h, T: [[0, h, P, [[0, 4.9, 'cbNS', 1], [4.9, h, st, floors - 1]]]], pick: function (s, nx, nz, n) { return n > 2.4 && nz < -0.9 ? null : 'cbNQ'; }, bands: [[0, 4.7, 'cbNS', 0.18], [0, h - 0.5, 'cbNS', 0.25]],
      roof: function (k) { var l = V.front(k, a, b); doors.forEach(function (d) { V.slab(k, d - 2.2, d + 2.2, 0, 4.2, 0.12, 'cbNS'); k.quad([d - 1.95, 0.05, 0.14], [d + 1.95, 0.05, 0.14], [d + 1.95, 3.9, 0.14], [d - 1.95, 3.9, 0.14], 'cbRed'); [1.7, 2.45].forEach(function (y) { for (var i = 0; i < 4; i++) k.quad([d - 1.75 + i * 0.9, y, 0.16], [d - 1 + i * 0.9, y, 0.16], [d - 1 + i * 0.9, y + 0.55, 0.16], [d - 1.75 + i * 0.9, y + 0.55, 0.16], 'vSashK', { win: true }); }); }); V.text(k, words, l / 2, 4.28, 0.36, 0.2, 'cbRed'); k.at(); },
      more: function (k) { var l = V.front(k, a, b); doors.forEach(function (d) { [0.7, 1.4, 3.2].forEach(function (y) { V.slab(k, d - 1.9, d + 1.9, y, y + 0.05, 0.17, 'cbDark', { z0: 0.14 }); }); [-1, 1].forEach(function (q) { k.box(d + q * 2.5, 0.5, 0.3, 0.3, 0, 0.9, 'cbLampR', P0); }); }); k.tube([[l - 1, 5.2, 0.1], [l - 1, 7.6, 2]], 0.05, 5, 'cbW'); V.flag(k, l - 1, 5.6, 0.2, 2, 1.2, ['vRed', 'vWhite', 'vRed', 'vWhite', 'vRed']); k.at(); } });
  }
  S('cbLampR', { kind: 0, tex: 'stucco', wall: '#c8a13a' });
  firehouse('fire31', 91.5, 1142.8, [84.7, 1155.3, 102.9, 1155.3, 102.9, 1128.4, 84.7, 1128.4], [102.9, 1128.4], [84.7, 1128.4], 9.8, 2, 'cbNL', 'ENGINE 1    LADDER 24', [5, 13.2]);
  firehouse('fire19', 64.1, 2090.7, [56.5, 2101.8, 74.2, 2101.8, 74.2, 2074.3, 56.5, 2074.3], [74.2, 2074.3], [56.5, 2074.3], 7.6, 2, 'cbN', 'ENGINE 3    LADDER 12', [4.9, 12.8]);
  S('cbSt', { kind: 1, bay: 3.05, fh: 4.4, w: 1.35, h: 2.6, sill: 0.8, n: 1, mw: 0.1, py: 2, dep: 0.3, tex: 'brickbuff', wall: '#a8977a', mu: '#3b4440', bl: 0.4, lit: 1.1, e: 0.2 }); S('cbStB', { fh: 5.2, w: 1.7, h: 3.4, sill: 0.9, tex: 'stone', wall: '#bdb6a6', jh: 0.65, jw: 1.6 }, 'cbSt'); S('cbStQ', { kind: 0, tex: 'brickbuff', wall: '#a8977a' });
  V.bigStack('police20', { near: 110, x: -147.1, z: 2013, high: 23, T: [[0, 23, [-155.3, 2007.5, -152, 2007.5, -152, 2016.9, -155.2, 2016.9, -155.2, 2024.4, -140, 2024.4, -140, 2016.9, -143.5, 2016.9, -143.5, 2007.5, -140, 2007.5, -140, 1999.1, -155.3, 1999.1], [[0, 5.4, 'cbStB', 1], [5.4, 23, 'cbSt', 4]]]],
    pick: function (s, nx, nz, n) { return n > 2.4 && Math.abs(nz) > 0.9 ? null : 'cbStQ'; }, bands: [[0, 5.2, 'cbNS', 0.35], [0, 18.4, 'cbNS', 0.25]], crowns: [[0, 21.8, 'cbNS', 1.1]],
    roof: function (k) { var l = V.front(k, [-140, 1999.1], [-155.3, 1999.1]), m = l / 2; V.slab(k, m - 1.7, m + 1.7, 0, 4.5, 0.45, 'cbNS'); V.pane(k, V.round(m, 0.4, 1.9, 2.4), 0.48, 'cbDoor'); [-1, 1].forEach(function (q) { k.box(m + q * 2.3, 0.6, 0.16, 0.16, 0, 2.5, 'cbIron', P0); k.lathe(m + q * 2.3, 0.6, [[0.16, 2.5], [0.3, 2.7], [0.3, 3.1], [0.1, 3.35]], 8, 'cbLamp'); }); V.text(k, '10TH PRECINCT', m, 4.72, 0.34, 0.5, 'cbDark'); k.at(); },
    more: function (k) { var l = V.front(k, [-140, 1999.1], [-155.3, 1999.1]); steps(k, l / 2 - 1.6, l / 2 + 1.6, 0.4, 2, 0.35, 'cbNS'); V.flag(k, l / 2, 6, 0.3, 2.2, 1.3, ['vRed', 'vWhite', 'vRed', 'vWhite', 'vRed']); dent(k, l, 21.7); k.at(); } });
  function dent(k, l, y) { for (var i = 0; i < 14; i++) V.slab(k, (i + 0.35) * l / 14, (i + 0.65) * l / 14, y - 0.7, y, 0.4, 'cbNS', { under: true, top: false }); }
})();
