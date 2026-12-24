/*
 * Delancey Street from Forsyth to Norfolk: what one knows it by. The church with the great arch at Forsyth Street (43), the house with the giant columns at Allen Street (77), the arcaded corner at Orchard Street (85)
 * under its zinc attic, the striped tower behind the shops (101 Ludlow), the grey and cream tower on its long glass-banded base (40), and the green gantries over the roadway towards the bridge.
 * Outlines and heights: the City's model. Fronts: photographs (credits/lowereast.md); the painted cat on 77 is ours (the real wall carries an artist's figure).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, E = RP.LowerEast, P0 = { plain: true }, UP = { n: [0, 0, 1] };
  function flat(k, a, b, y0, y1, z, s) { if (b - a > 0.02 && y1 - y0 > 0.02) k.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], s, P0); }
  function win(k, a, b, y0, y1, z, s, n) { k.wall(b, z, a, z, y0, y1, s, { n: n || 1, fl: 1, e: 0 }); }
  function half(k, x, y, r, z, s, n) { var Q = [], i; n = n || 8; for (i = 0; i <= n; i++) Q.push([x + r * Math.cos(Math.PI * i / n), y + r * Math.sin(Math.PI * i / n), z]); k.poly(Q, s, UP); }
  function on(k, P, i) { var e = V.side(P, i); return V.front(k, e[0], e[1]); }
  function low() { return !!RP.R && RP.R.qname === 'low'; }
  [40, 43, 77, 85].forEach(function (n) { E.OUT[n + ' Delancey'] = 1; }); E.OUT['101 Ludlow'] = 1;

  S('lewS', { kind: 1, bay: 1.7, fh: 2, w: 1.6, h: 1.92, sill: 0.04, px: 2, py: 2, fr: 0.1, dep: 0.06, tex: 'stucco', wall: '#c9c8c0', mu: '#c9c8c0', bl: 0.35, lit: 0.8, e: 0 }); S('lewD', { wall: '#2c2e2e', mu: '#2c2e2e', px: 1, bl: 0.5, f0: 0.2 }, 'lewS');

  // ---- the church, 43 Delancey: cream stucco, terracotta-red mouldings; its front looks over Forsyth Street into the park
  S('lecW', { kind: 0, tex: 'stucco', wall: '#b3a78a', sp: '#a08d66', rough: 0.9 }); S('lecR', { kind: 0, tex: 'stucco', wall: '#5c2a22', rough: 0.75 }); S('lecB', { kind: 0, tex: 'stone', wall: '#aaa79c', rough: 0.9 }); S('lecM', { kind: 0, tex: 'stucco', wall: '#6d736e', rough: 0.9 }); S('lecY', { kind: 0, tex: 'stucco', wall: '#c79a22', rough: 0.5 }); S('lecK', { kind: 0, tex: 'stucco', wall: '#25282a', rough: 0.6 });
  var C = [1583.7, 4011.7, 1581.6, 3997.0, 1612.0, 3992.8, 1613.6, 4003.7, 1610.4, 4004.2, 1610.9, 4007.9], CW = V.facing(C, 1560, 4005), CN = V.facing(C, 1596, 3970), CH = 11.0;
  var BAYS = [[2.95, 5.1, 0], [6.0, 8.0, 0], [8.95, 10.35, 1]];     // the strip of windows in the corner bays: from, to, round-headed
  function strip(k, x, near) {
    if (!near) { flat(k, x - 1.05, x + 1.05, 2.5, 10.4, 0.05, 'lecR'); half(k, x, 10.4, 1.05, 0.05, 'lecR'); BAYS.forEach(function (b) { win(k, x - 0.8, x + 0.8, b[0], b[1], 0.07, 'lewS'); if (b[2]) half(k, x, b[1], 0.8, 0.07, 'lewD'); }); return; }
    [[5.3, 5.8], [8.2, 8.75]].forEach(function (p) { V.slab(k, x - 0.75, x + 0.75, p[0], p[1], 0.12, 'lecR', { under: true }); V.slab(k, x - 0.6, x + 0.6, p[0] + 0.12, p[1] - 0.12, 0.15, 'lecW', { under: true }); flat(k, x - 0.52, x + 0.52, p[0] + 0.17, p[1] - 0.17, 0.155, 'lecR'); });
    [2.95, 6.0, 8.95].forEach(function (y) { V.slab(k, x - 0.95, x + 0.95, y - 0.16, y, 0.2, 'lecR', { under: true }); }); V.ring(k, x, 10.35, 1.6, 0.3, 0.16, 'lecR', { n: 8, inner: false }); [-1, 1].forEach(function (e) { V.slab(k, x + e * 0.95 - 0.13, x + e * 0.95 + 0.13, 2.5, 10.35, 0.14, 'lecR', { top: false }); });
  }
  L.add('leTemplo', { local: true, x: 1597, z: 4002, near: 120, high: 16, outline: C, cut: [[1597.3, 4001.1, 1]],
    shell: function (k) {
      V.body(k, C, CH, { fronts: [CW, CN], s: 'lecB', par: 0 });
      // the front block stands higher than the hall behind it; a grey mansard over the hall
      var l = on(k, C, CW), m = l / 2, d = -4.6, i; V.slab(k, 0, l, CH, 12.6, 0, 'lecW', { z0: d }); k.quad([l, CH, d], [0, CH, d], [0, 12.6, d], [l, 12.6, d], 'lecW', P0); V.slab(k, 3.9, l - 3.9, 12.6, 14.5, 0, 'lecW', { z0: d }); k.quad([l - 3.9, 12.6, d], [3.9, 12.6, d], [3.9, 14.5, d], [l - 3.9, 14.5, d], 'lecW', P0);
      var z = [d, -28.6], x = [0.9, l - 0.9], T = 15.4; k.quad([x[1] - 2.6, T, z[1] + 2], [x[0] + 2.6, T, z[1] + 2], [x[0] + 2.6, T, z[0]], [x[1] - 2.6, T, z[0]].slice(), 'lecM', { n: [0, 1, 0] });
      k.quad([x[0], CH, z[1]], [x[0], CH, z[0]], [x[0] + 2.6, T, z[0]], [x[0] + 2.6, T, z[1] + 2], 'lecM', { n: [-0.86, 0.5, 0] }); k.quad([x[1], CH, z[0]], [x[1], CH, z[1]], [x[1] - 2.6, T, z[1] + 2], [x[1] - 2.6, T, z[0]], 'lecM', { n: [0.86, 0.5, 0] }); k.quad([x[1], CH, z[1]], [x[0], CH, z[1]], [x[0] + 2.6, T, z[1] + 2], [x[1] - 2.6, T, z[1] + 2], 'lecM', { n: [0, 0.4, -0.9] }); k.quad([x[0], CH, z[0] + 0.01], [x[1], CH, z[0] + 0.01], [x[1] - 2.6, T, z[0] + 0.01], [x[0] + 2.6, T, z[0] + 0.01], 'lecM', UP);
      // the front
      flat(k, 0, l, 0, 2.3, 0.02, 'lecB'); flat(k, 0, l, 0, CH, 0, 'lecW'); [1.95, l - 1.95].forEach(function (u) { strip(k, u); });
      V.ring(k, m, 9.4, 5.9, 0.42, 0.1, 'lecR', { n: 12, inner: false }); [-1, 1].forEach(function (e) { flat(k, m + e * 3.16 - 0.21, m + e * 3.16 + 0.21, 2.3, 9.4, 0.1, 'lecR'); }); V.disc(k, m, 10.0, 0.95, 0.05, 'lecR', 16);
      flat(k, m - 2.9, m + 2.9, 6.1, 6.9, 0.12, 'lecY'); [-1.95, 0, 1.95].forEach(function (u) { flat(k, m + u - 0.72, m + u + 0.72, 1.6, 4.5, 0.05, u ? 'lecB' : 'lecR'); half(k, m + u, 4.5, 0.72, 0.05, 'lewD'); });
      V.run(k, 0, 3.9, 12.0, V.crown(1.1, 0.95), 'lecR'); V.run(k, l - 3.9, l, 12.0, V.crown(1.1, 0.95), 'lecR'); V.run(k, 3.7, l - 3.7, 13.7, V.crown(1.1, 0.95), 'lecR'); V.run(k, m - 3.1, m + 3.1, 6.95, V.belt(0.5, 0.4), 'lecR');
      // the side on Delancey Street: shops, tall round-headed windows over them
      l = on(k, C, CN); flat(k, 0, l - 4.6, 3.6, CH, 0, 'lecW'); flat(k, l - 4.6, l, 3.6, CH, 0, 'lecW'); flat(k, 0, l, 0, 3.6, 0, 'lecK'); strip(k, l - 2.2);
      for (i = 0; i < 8; i++) { var u = 1.75 + i * 3.2; flat(k, u - 0.78, u + 0.78, 4.0, 8.7, 0.04, 'lecR'); half(k, u, 8.7, 0.78, 0.04, 'lecR'); win(k, u - 0.55, u + 0.55, 4.3, 6.1, 0.06, 'lewS'); win(k, u - 0.55, u + 0.55, 6.7, 8.7, 0.06, 'lewS'); half(k, u, 8.7, 0.55, 0.06, 'lewD'); }
      V.run(k, 0, l - 4.6, 10.1, V.crown(0.95, 0.8), 'lecR'); V.run(k, l - 4.6, l, 12.0, V.crown(1.1, 0.95), 'lecR'); k.at(); V.hard(k, C, CH, 12.6);
    },
    detail: [function (k) {
      var l = on(k, C, CW), m = l / 2, i, e, u; [1.95, l - 1.95].forEach(function (x) { strip(k, x, true); });
      V.ring(k, m, 9.4, 5.9, 0.42, 0.3, 'lecR', { n: 16 }); for (e = -1; e < 2; e += 2) V.slab(k, m + e * 3.16 - 0.21, m + e * 3.16 + 0.21, 2.3, 9.4, 0.3, 'lecR');
      V.ring(k, m, 10.0, 1.3, 0.22, 0.12, 'lecW', { n: 10, inner: false }); V.slab(k, m - 0.13, m + 0.13, 7.6, 11.6, 0.16, 'lecB', { under: true }); V.slab(k, m - 0.75, m + 0.75, 10.3, 10.55, 0.16, 'lecB', { under: true });
      V.text(k, 'TEMPLO DEL', m, 6.55, 0.27, 0.14, 'vBlack', { w: 1.3 }); V.text(k, 'SEPTIMO DIA', m, 6.18, 0.27, 0.14, 'vBlack', { w: 1.3 });
      for (i = 0; i < 26; i++) { u = 0.15 + i * (l - 0.3) / 26; if (u > 3.7 && u < l - 4.1) V.slab(k, u, u + 0.2, 13.35, 13.62, 0.18, 'lecW', { under: true }); else V.slab(k, u, u + 0.2, 11.65, 11.92, 0.18, 'lecW', { under: true }); }
      // steps, three doorways with half columns between them
      for (i = 0; i < 6; i++) V.slab(k, m - 2.9, m + 2.9, 0, 1.6 - i * 0.26, 0.5 + i * 0.3, 'lecB'); [-2.9, 2.9].forEach(function (x) { k.tube([[x, 2.5, 0.4], [x, 1.0, 2.1]], 0.03, 4, 'vIron'); k.tube([[x, 1.0, 2.1], [x, 0, 2.1]], 0.03, 4, 'vIron'); });
      [-2.92, -0.97, 0.97, 2.92].forEach(function (x) { V.half(k, m + x, 0.17, 1.6, 4.55, 'lecB', { n: 5, cap: 0.4 }); }); [-1.95, 0, 1.95].forEach(function (x) { V.ring(k, m + x, 4.5, 1.44, 0.24, 0.16, 'lecW', { n: 8, inner: false }); V.slab(k, m + x - 0.72, m + x + 0.72, 4.38, 4.5, 0.14, 'lecW'); }); V.slab(k, m - 0.02, m + 0.02, 1.6, 4.3, 0.07, 'vBlack'); V.slab(k, 1.2, 3.0, 0.1, 2.1, 0.06, 'lecK');
      for (i = 0; i < 4; i++) V.slab(k, 0, 3.7, 0.5 + i * 0.52, 0.56 + i * 0.52, 0.04, 'lecK', { top: false });
    }, function (k) {
      var l = on(k, C, CN), i, u; strip(k, l - 2.2, true); V.slab(k, l - 4.75, l - 4.45, 3.6, 11.0, 0.18, 'lecW');
      for (i = 0; i < 8; i++) { u = 1.75 + i * 3.2; V.ring(k, u, 8.7, 1.1, 0.26, 0.16, 'lecR', { n: 7, inner: false, key: true }); [-1, 1].forEach(function (e) { V.slab(k, u + e * 0.7 - 0.12, u + e * 0.7 + 0.12, 4.0, 8.7, 0.12, 'lecR', { top: false }); }); V.slab(k, u - 0.55, u + 0.55, 6.1, 6.7, 0.09, 'lecW', { under: true }); V.slab(k, u - 0.8, u + 0.8, 3.9, 4.05, 0.18, 'lecR', { under: true }); V.disc(k, u, 10.0, 0.09, 0.05, 'lecR', 6); }
      for (i = 0; i < 40; i++) V.slab(k, 0.1 + i * 0.65, 0.35 + i * 0.65, 9.78, 10.05, 0.16, 'lecW', { under: true });
      V.shop(k, 0.2, 6.6, 3.5, { c: 'black', name: 'BOLTS & BUTTONS' }, true); V.shop(k, 6.8, 13.2, 3.5, { c: 'black', name: 'PARTY DRESSES', aw: 'Black' }, true); V.shop(k, 13.4, 19.8, 3.5, { c: 'green', name: 'NOODLE COUNTER' }, true); V.shop(k, 20.0, 25.4, 3.5, { c: 'black', name: 'FINE FABRICS' }, true); V.slab(k, 25.6, l, 0, 3.6, 0.04, 'lecK');
    }] });

  // ---- 77 Delancey, at Allen Street: one bay deep in limestone with four giant columns, the long side red paint and brown brick
  S('ledS', { kind: 0, tex: 'stone', wall: '#a39e92', rough: 0.85 }); S('ledO', { kind: 1, bay: 2.7, fh: 2.9, w: 2.0, h: 2.1, sill: 0.35, n: 1, px: 2, py: 2, fr: 0.06, dep: 0.12, tex: 'stucco', wall: '#5d5a53', mu: '#2f3130', bl: 0.4, lit: 0.9, e: 0 });
  S('ledX', { kind: 0, tex: 'stucco', wall: '#8d4a3c', rough: 0.9 }); S('ledN', { kind: 0, tex: 'brick', wall: '#7c5643', rough: 0.9 }); S('ledF', { kind: 0, tex: 'stucco', wall: '#cfccc0', rough: 0.8 }); S('ledG', { kind: 0, tex: 'stucco', wall: '#8f8d86', rough: 0.9 });
  var D = [1752.3, 3974.8, 1763.9, 3973.3, 1766.7, 3994.1, 1755.0, 3995.6], DB = [1755.3, 3997.6, 1755.0, 3995.6, 1763.7, 3994.5, 1763.9, 3996.4], DN = V.facing(D, 1756, 3950), DW = V.facing(D, 1730, 3986), DH = 26.7, YW = [5.4, 8.6, 11.7, 14.8, 17.9, 21.0, 24.0];
  L.add('leColumns', { local: true, x: 1759.5, z: 3984.5, near: 130, high: 27, outline: D, cut: [[1762.1, 3987.3, 1]],
    shell: function (k) {
      V.body(k, D, DH, { fronts: [DN, DW], s: 'ledN', par: 0.6 }); k.prism(DB, 0, 17.9, 'ledN', P0); k.cap(DB, 17.9, 'vTar'); V.hard(k, L.wound(DB), 0, 17.9); k.box(1764.4, 3989.3, 2.8, 8.6, DH, 33.1, 'ledN', { yaw: 0.13, plain: true, top: 'vTar' });
      var l = on(k, D, DN), i; flat(k, 0, l, 0, DH + 0.6, 0, 'ledS'); win(k, 0.7, l - 0.7, 0.5, 4.0, 0.03, 'vPane', 4); win(k, 0.9, l - 0.9, 5.2, 7.7, 0.03, 'ledO', 3); for (i = 0; i < 4; i++) win(k, 1.2, l - 1.2, 9.4 + i * 2.8, 12.2 + i * 2.8, 0.03, 'ledO', 3); win(k, 0.9, l - 0.9, 22.6, 25.1, 0.03, 'ledO', 5);
      V.run(k, 0, l, 8.2, V.belt(0.7, 0.5), 'ledS'); V.run(k, 0, l, 20.7, V.crown(1.5, 1.0), 'ledS'); V.run(k, 0, l, 25.4, V.crown(1.6, 1.05), 'ledS'); if (low()) [1.0, 4.25, 7.5, l - 1.0].forEach(function (x) { V.slab(k, x - 0.45, x + 0.45, 8.9, 20.7, 0.6, 'ledS'); });
      // the side on Allen Street
      l = on(k, D, DW); flat(k, 0, l, 0, DH + 0.6, 0, 'ledN'); flat(k, 0, 11.4, 4.2, DH + 0.6, 0.03, 'ledX'); flat(k, 11.4, 18.6, 24.9, DH + 0.6, 0.03, 'ledG'); flat(k, 0, l, 0.4, 4.0, 0.03, 'lecK'); YW.forEach(function (y) { [8.2, 13.6, 17.0].forEach(function (x) { win(k, x - 0.62, x + 0.62, y, y + 1.75, 0.05, 'lewD'); }); });
      cat(k, 0.05); k.box(19.8, 0.45, 1.1, 0.9, 0, DH + 2.6, 'ledG', { plain: true });
    },
    detail: [function (k) {
      var l = on(k, D, DN), i, x; [1.0, 4.25, 7.5, l - 1.0].forEach(function (x) { V.half(k, x, 0.52, 8.9, 20.7, 'ledS', { n: 7, cap: 1.25, cor: true }); }); [0.35, 2.6, 5.9, 9.1, l - 0.35].forEach(function (u, j) { if (j % 4 === 0) V.slab(k, u - 0.35, u + 0.35, 8.9, 20.7, 0.18, 'ledS'); });
      for (i = 0; i < 3; i++) for (x = 0; x < 3; x++) V.slab(k, 1.5 + x * (l - 2.4) / 3, 0.9 + (x + 1) * (l - 2.4) / 3 + 0.0, 12.0 + i * 2.8, 12.55 + i * 2.8, 0.14, 'ledS', { under: true });
      for (i = 0; i < 24; i++) { x = 0.12 + i * (l - 0.24) / 24; V.slab(k, x, x + 0.24, 26.1, 26.36, 0.72, 'ledS', { under: true }); V.slab(k, x, x + 0.24, 21.35, 21.58, 0.66, 'ledS', { under: true }); } for (i = 0; i <= 5; i++) { x = 0.9 + i * (l - 1.8) / 5; V.slab(k, x - 0.2, x + 0.2, 22.3, 25.4, 0.16, 'ledS'); }
      for (i = 0; i <= 3; i++) { x = 0.45 + i * (l - 0.9) / 3; V.slab(k, x - 0.4, x + 0.4, 0, 8.2, 0.3, 'ledS'); for (var y = 0.9; y < 8; y += 0.8) V.slab(k, x - 0.4, x + 0.4, y, y + 0.05, 0.31, 'lecB', { top: false }); } V.slab(k, 0, l, 4.1, 5.0, 0.35, 'ledS', { under: true });
      V.shop(k, 0.9, l - 0.9, 4.1, { c: 'black', name: 'OYSTERS & ICE', neon: 'neonRed' }, true);
    }, function (k) {
      var l = on(k, D, DW), i; YW.forEach(function (y) { [8.2, 13.6, 17.0].forEach(function (x, j) { V.slab(k, x - 0.75, x + 0.75, y - 0.14, y, 0.12, 'ledF', { under: true }); if ((j + Math.round(y)) % 3) { V.slab(k, x - 0.42, x + 0.42, y - 0.66, y - 0.24, 0.05, 'vIron', { under: true }); for (i = 0; i < 4; i++) V.slab(k, x - 0.38, x + 0.38, y - 0.6 + i * 0.09, y - 0.57 + i * 0.09, 0.07, 'ledG', { top: false }); } }); });
      V.shop(k, 0.3, 6.3, 4.0, { c: 'black', name: 'OYSTERS & ICE', neon: 'neonRed', aw: 'Black' }, true); V.shop(k, 6.5, 12.5, 4.0, { c: 'red', name: 'KEYS & SHOE REPAIR' }, true); V.shop(k, 12.7, 19.0, 4.0, { c: 'cream', name: 'LAUNDRY' }, true);
    }] });
  // a tall white cat, sitting, its tail hanging down the wall: outline first, the white inside it
  function cat(k, z) {
    function blob(g, s, z) { k.poly([[1.6 - g, 11.6 - g], [4.6 + g, 11.6 - g], [4.7 + g, 13.4], [4.2 + g, 17.6], [2.1 - g, 17.6], [1.5 - g, 13.4]].map(function (p) { return [p[0], p[1], z]; }), s, UP); k.poly([[2.0 - g, 17.5 - g], [4.3 + g, 17.5 - g], [4.8 + g, 18.7], [4.6 + g * 1.2, 21.2 + g * 2.4], [3.85, 20.4 + g], [2.45, 20.4 + g], [1.7 - g * 1.2, 21.2 + g * 2.4], [1.5 - g, 18.7]].map(function (p) { return [p[0], p[1], z]; }), s, UP); }
    var T = [[4.4, 12.0], [5.6, 11.4], [6.0, 9.8], [5.5, 8.0], [5.9, 6.4], [6.7, 6.2]], i; blob(0.2, 'vBlack', z); for (i = 0; i + 1 < T.length; i++) V.stroke(k, T[i][0], T[i][1], T[i + 1][0], T[i + 1][1], 1.0, z, 'vBlack'); blob(0, 'ledF', z + 0.015); for (i = 0; i + 1 < T.length; i++) V.stroke(k, T[i][0], T[i][1], T[i + 1][0], T[i + 1][1], 0.62, z + 0.015, 'ledF');
    V.disc(k, 2.55, 19.0, 0.2, z + 0.03, 'vBlack', 8); V.disc(k, 3.75, 19.0, 0.2, z + 0.03, 'vBlack', 8); V.stroke(k, 3.15, 11.6, 3.15, 13.6, 0.16, z + 0.03, 'vBlack'); [[0.7, 18.7, 1.9, 18.5], [0.7, 18.1, 1.9, 18.25], [5.6, 18.7, 4.4, 18.5], [5.6, 18.1, 4.4, 18.25]].forEach(function (q) { V.stroke(k, q[0], q[1], q[2], q[3], 0.09, z + 0.03, 'vBlack'); });
  }

  // ---- 85 Delancey, at Orchard Street: cream stone over an arcade, windows in threes, a zinc attic set on top
  S('lodW', { kind: 0, tex: 'stone', wall: '#9a917e', rough: 0.88 }); S('lodZ', { kind: 2, bay: 0.62, fh: 0, w: 0.05, h: 0, mw: 0, tex: 'stucco', wall: '#a9adaf', sp: '#8c9092', rough: 0.45, metal: 0.4 }); S('lodG', { kind: 0, tex: 'stucco', wall: '#62645f', rough: 0.8 }); S('lodY', { kind: 0, tex: 'stucco', wall: '#c4901a', rough: 0.5 }); S('lodP', { kind: 0, tex: 'stucco', wall: '#a9adaf', rough: 0.45, metal: 0.4 });
  var O = [1795.2, 3970.0, 1820.6, 3966.6, 1823.0, 3984.4, 1796.5, 3987.7], OT = [1795.9, 3970.6, 1819.3, 3967.5, 1820.3, 3975.0, 1804.4, 3977.0, 1805.7, 3986.1, 1797.2, 3987.2], ON = V.facing(O, 1807, 3950), OW = V.facing(O, 1780, 3979), OH = 15.3;
  var OF = [[ON, 7], [OW, 5]];
  L.add('leArcade', { local: true, x: 1809, z: 3977, near: 120, high: 16, outline: O, cut: [[1807.9, 3977.8, 1]],
    shell: function (k) {
      V.body(k, O, OH, { fronts: [ON, OW], s: 'vParty', par: 0.3 }); k.at(); k.prism(OT, OH, 18.7, 'lodP', P0); k.cap(OT, 18.7, 'vTar'); V.hard(k, L.wound(OT), OH, 18.7);
      OF.forEach(function (f) {
        var l = on(k, O, f[0]), b = (l - 0.8) / f[1], i, x; flat(k, 0, l, 0, OH + 0.3, 0, 'lodW'); flat(k, 0, l, 0, 4.2, 0.02, 'lodG');
        for (i = 0; i < f[1]; i++) { x = 0.4 + (i + 0.5) * b; win(k, x - 1.05, x + 1.05, 4.5, 6.3, 0.04, 'lewD', 2); half(k, x, 6.3, 1.05, 0.04, 'lewD'); win(k, x - 1.4, x + 1.4, 8.8, 11.0, 0.04, 'lewD', 3); win(k, x - 1.4, x + 1.4, 12.1, 14.2, 0.04, 'lewD', 3); win(k, x - 0.6, x + 0.6, 16.0, 18.0, -0.52, 'lewD'); }
        V.run(k, 0, l, 11.2, V.belt(0.35, 0.35), 'lodW'); V.run(k, 0, l, 14.6, V.crown(0.8, 0.55), 'lodW'); V.run(k, 0, l, 7.5, V.belt(0.3, 0.25), 'lodW');
      });
    },
    detail: [function (k) {
      OF.forEach(function (f, j) {
        var l = on(k, O, f[0]), b = (l - 0.8) / f[1], i, x, y; for (i = 0; i < f[1]; i++) { x = 0.4 + (i + 0.5) * b; V.ring(k, x, 6.3, 2.1, 0.3, 0.14, 'lodW', { n: 9, key: true }); V.slab(k, x - 1.2, x + 1.2, 4.35, 4.5, 0.18, 'lodW'); [8.8, 12.1].forEach(function (y) { [-0.48, 0.48].forEach(function (e) { V.slab(k, x + e - 0.1, x + e + 0.1, y, y + 2.2, 0.16, 'lodW', { top: false }); }); V.slab(k, x - 1.55, x + 1.55, y - 0.18, y, 0.16, 'lodW', { under: true }); }); }
        for (x = 0.7; x < l - 0.6; x += 0.62) V.slab(k, x, x + 0.04, 15.35, 18.65, -0.48, 'lodG', { z0: -0.6, top: false }); V.rails(k, 0.8, l - 0.8, -0.7, 18.7, 0.75, { gap: 1.4 });
        // the names over the arcade (ours), the yellow band of the spectacles' shop round the corner
        var near = j ? [0, l] : [l, 0]; if (j) { V.sign(k, 0.5, l - 0.5, 7.75, 8.6, 0.2, 'lodG', 'BOLTS OF CLOTH', 'vGold'); } else { V.sign(k, l - 11, l - 0.4, 7.75, 8.6, 0.2, 'lodG', 'BOLTS OF CLOTH', 'vGold'); V.sign(k, 0.5, 11.5, 7.75, 8.6, 0.2, 'lodG', 'CURTAINS TO MEASURE', 'vCream'); }
        var c = j ? 0 : l - 7.6; V.sign(k, c + 0.05, c + 7.55, 3.35, 4.25, 0.32, 'lodY', 'LOOK HERE OPTICIANS', 'vBlack', { w: 1.6 }); V.slab(k, c + 0.4, c + 7.2, 0, 0.6, 0.1, 'lodG'); win(k, c + 0.4, c + 7.2, 0.6, 3.3, 0.06, 'vPane', 5); flat(k, c + (j ? 0.05 : 5.9), c + (j ? 1.7 : 7.55), 4.3, 7.4, 0.2, 'lodY'); glasses(k, c + (j ? 0.87 : 6.72), 6.4, 0.26, 0.23); V.text(k, 'EYES', c + (j ? 0.87 : 6.72), 5.0, 0.42, 0.22, 'vBlack', { w: 1.5 });
        var a = j ? 7.8 : 0.3, e = j ? l - 0.3 : l - 7.8, n = Math.max(1, Math.round((e - a) / 6)), N = [['SLICE HOUSE', 'red'], ['LUGGAGE', 'navy'], ['HATS & CAPS', 'green']]; for (i = 0; i < n; i++) V.shop(k, a + (e - a) * i / n + 0.08, a + (e - a) * (i + 1) / n - 0.08, 4.1, { c: N[(i + j) % 3][1], name: N[(i + j) % 3][0] }, true);
      });
    }] });
  function glasses(k, x, y, r, z) { V.ring(k, x - r * 1.25, y, r * 2, 0.07, z, 'vBlack', { n: 6, inner: false, z0: z - 0.02 }); V.ring(k, x + r * 1.25, y, r * 2, 0.07, z, 'vBlack', { n: 6, inner: false, z0: z - 0.02 }); [-1, 1].forEach(function (e) { for (var i = 0; i < 6; i++) { var a = Math.PI + Math.PI * i / 6, b = Math.PI + Math.PI * (i + 1) / 6, q = r + 0.035; V.stroke(k, x + e * r * 1.25 + Math.cos(a) * q, y + Math.sin(a) * q, x + e * r * 1.25 + Math.cos(b) * q, y + Math.sin(b) * q, 0.07, z, 'vBlack'); } V.stroke(k, x + e * r * 2.4, y, x + e * r * 2.9, y + r * 0.5, 0.06, z, 'vBlack'); }); V.stroke(k, x - r * 0.25, y + 0.02, x + r * 0.25, y + 0.02, 0.07, z, 'vBlack'); }

  // ---- 101 Ludlow Street: a tower of brown and beige stripes, no two panels alike; its lift shaft blank
  S('lepG', { kind: 1, bay: 0.9, fh: 3.27, w: 0.86, h: 2.7, sill: 0.2, px: 1, py: 2, fr: 0.05, dep: 0.03, tex: 'stucco', wall: '#23272b', mu: '#23272b', bl: 0.3, lit: 0.8, e: 0, rough: 0.4 }); [['A', '#8f7a5f'], ['B', '#775f49'], ['C', '#a28e71'], ['D', '#5f4c3d'], ['E', '#86705a']].forEach(function (c) { S('lep' + c[0], { kind: 0, tex: 'stucco', wall: c[1], rough: 0.8 }); });
  var U = [1810.4, 3890.3, 1816.7, 3889.4, 1816.0, 3883.9, 1834.8, 3881.1, 1839.9, 3916.2, 1814.4, 3919.9], UT = [1810.4, 3890.3, 1816.7, 3889.4, 1816.0, 3883.9, 1823.5, 3882.8, 1827.9, 3915.5, 1814.1, 3917.3], UC = [1810.4, 3890.3, 1821.9, 3888.8, 1823.2, 3898.9, 1811.8, 3900.4];
  function hash(a, b, c) { var h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5; return h - Math.floor(h); }
  L.add('leStripes', { local: true, x: 1821, z: 3897, near: 160, high: 60, outline: U, cut: [[1821.0, 3896.7, 1]],
    shell: function (k) {
      V.body(k, U, 6.6, { s: 'lepD', par: 0.5 }); k.at(); V.hard(k, L.wound(UT), 6.6, 59); k.cap(UT, 59, 'vTar'); k.prism(UC, 59, 66.8, 'lepE', P0); k.cap(UC, 66.8, 'vTar');
      var P = L.wound(UT), n = P.length / 2, i, few = low();
      for (i = 0; i < n; i++) {
        var l = on(k, P, i), e = V.side(P, i), dz = Math.abs(e[1][1] - e[0][1]), y; if (l < 0.2) continue;
        if (dz < l * 0.6 || l < 8) { for (y = 6.6; y < 59; y += 13.1) flat(k, 0, l, y, Math.min(59, y + 13.1), 0, 'lep' + 'AECB'[Math.floor(hash(i, y, 2) * 4)]); if (l > 9) win(k, l * 0.8, l * 0.8 + 0.9, 6.6, 59, 0.02, 'lepG'); if (l > 9) k.wall(l * 0.8 + 0.9, 0.03, l * 0.8, 0.03, 6.6, 59, 'lepG', { n: 1, fl: 16, e: 0 }); continue; }
        var from = 0, to = l; if (Math.min(e[0][0], e[1][0]) < 1815) { var c = 10.2; for (y = 6.6; y < 59; y += 17.5) flat(k, 0, c, y, Math.min(59, y + 17.5), 0, 'lep' + (y > 20 ? 'A' : 'E')); from = c; }      // (the shaft, at the north end of the west side)
        var m = Math.round((to - from) / 1.95), b = (to - from) / m, j, q; for (j = 0; j < m; j++) { var x = from + j * b; k.wall(x + 0.85, 0, x, 0, 6.6, 58, 'lepG', { n: 1, fl: 16, e: 0 }); var Y = 6.6; for (q = 0; Y < 58; q++) { var h = few ? 17.2 : 3.21 * (1 + Math.floor(hash(j, q, i) * 3.99)); var t = Math.min(58, Y + h); if (58 - t < 1) t = 58; flat(k, x + 0.85, x + b, Y, t, 0, 'lep' + 'ABCDE'[Math.floor(hash(j * 3, q, i + 7) * 5)]); Y = t; } } flat(k, from, to, 58, 59, 0, 'lepD');
      }
    },
    detail: [function (k) {
      var P = L.wound(UT), n = P.length / 2, i; for (i = 0; i < n; i++) { var l = on(k, P, i), e = V.side(P, i); if (Math.abs(e[1][1] - e[0][1]) < l * 0.6 || l < 8) continue; var a = Math.min(e[0][0], e[1][0]) < 1815 ? 10.2 : 0, m = Math.round((l - a) / 1.95), b = (l - a) / m, j; for (j = 0; j < m; j++) V.slab(k, a + j * b + 0.85, a + (j + 1) * b, 6.6, 7.0, 0.12, 'lepD', { under: true }); V.slab(k, 0, l, 58.7, 59.9, 0.1, 'lepD', { z0: -0.2 }); }
      [V.facing(U, 1827, 3935), V.facing(U, 1850, 3898)].forEach(function (f, q) { var l = on(k, U, f), m = Math.round(l / 6), i, N = ['MATTRESS DEPOT', 'GREEN GROCER', 'PHONES FIXED', 'SHOES SHOES SHOES', 'DOUGHNUT PLANT NO. 9', 'BANJO SCHOOL']; for (i = 0; i < m; i++) V.shop(k, l * i / m + 0.1, l * (i + 1) / m - 0.1, 4.3, { c: ['red', 'green', 'white', 'black'][(i + q) % 4], name: N[(i + q * 4) % 6].replace('DOUGHNUT PLANT NO. 9', 'HOT DOUGHNUTS') }, true); });
    }] });

  // ---- 40 Delancey Street: three floors of glass bands along the street, a dark slab with balconies and a cream one behind it
  S('lefB', { kind: 1, bay: 4.0, fh: 3.95, w: 3.7, h: 2.1, sill: 0.95, n: 1, px: 3, py: 1, fr: 0.05, dep: 0.1, tex: 'stucco', wall: '#a39c8a', mu: '#3a3c3a', bl: 0.35, lit: 1.0, e: 0.2, rough: 0.85 }); S('lefP', { kind: 0 }, 'lefB'); S('lefC', { kind: 1, bay: 3.2, fh: 2.95, w: 2.2, h: 1.7, sill: 0.8, n: 1, px: 3, py: 1, fr: 0.05, dep: 0.14, tex: 'stucco', wall: '#a59b83', mu: '#33383a', bl: 0.45, lit: 0.9, e: 0.6, rough: 0.9 }); S('lefCP', { kind: 0 }, 'lefC'); S('lefT', { wall: '#665e55', w: 1.9 }, 'lefC'); S('lefTP', { kind: 0 }, 'lefT'); S('lefD', { kind: 0, tex: 'stucco', wall: '#33342f', rough: 0.7 });
  var F = [1569.2, 3905.8, 1593.4, 3902.7, 1595.3, 3917.0, 1608.8, 3916.6, 1612.3, 3945.0, 1575.6, 3950.1], FH = 15,
    F1 = [1578.0, 3907.7, 1591.1, 3906.8, 1592.4, 3908.3, 1592.8, 3919.4, 1601.5, 3920.3, 1602.6, 3938.7, 1590.7, 3939.4, 1590.2, 3932.8, 1580.7, 3932.7], F2 = [1578.0, 3907.7, 1585.3, 3906.8, 1587.0, 3919.2, 1601.5, 3920.3, 1602.6, 3938.7, 1590.7, 3939.4, 1590.2, 3932.8, 1580.7, 3932.7], F3 = [1578.0, 3907.7, 1585.3, 3906.8, 1587.0, 3919.2, 1592.8, 3919.5, 1592.8, 3928.9, 1590.3, 3932.8, 1580.7, 3932.7], TIER = [[F1, FH, 37.7], [F2, 37.7, 56.5], [F3, 56.5, 62.4]], FS = [V.facing(F, 1593, 3970), V.facing(F, 1550, 3928)];
  L.add('leBands', { local: true, x: 1591, z: 3926, near: 170, high: 58, outline: F, cut: [[1593.6, 3924.0, 1]],
    shell: function (k) {
      V.body(k, F, FH, { fronts: FS, s: 'lefP', par: 0.9 }); FS.forEach(function (i) { var l = on(k, F, i); flat(k, 0, l, 0, 4.2, 0, 'lefD'); k.wall(l, 0, 0, 0, 4.2, 12.1, 'lefB', { fl: 2 }); k.wall(l, 0, 0, 0, 12.1, 15.9, 'lefB', { fl: 1 }); });
      TIER.forEach(function (t) { var P = L.wound(t[0]), n = P.length / 2, i; k.at(); V.hard(k, P, t[1], t[2]); for (i = 0; i < n; i++) { var e = V.side(P, i), l = on(k, P, i), s = Math.abs(e[1][1] - e[0][1]) > Math.abs(e[1][0] - e[0][0]) && (e[0][0] + e[1][0]) / 2 < 1583 ? 'lefT' : 'lefC'; if (l < 2.5) { k.wall(l, 0, 0, 0, t[1], t[2], s + 'P'); continue; } k.wall(l, 0, 0, 0, t[1], t[2], s, { fl: Math.round((t[2] - t[1]) / 2.95), t: 0.3 }); } k.at(); k.cap(P, t[2], 'vTar'); });
    },
    detail: [function (k) {
      FS.forEach(function (i, q) {
        var l = on(k, F, i), n = Math.round(l / 4.1), j, x, y; for (j = 0; j <= n; j++) { x = Math.min(l - 0.22, Math.max(0.22, j * l / n)); V.slab(k, x - 0.22, x + 0.22, 0, 15.9, 0.3, 'lefD'); } [4.2, 8.1, 12.1].forEach(function (y) { V.slab(k, 0, l, y - 0.12, y + 0.12, 0.16, 'lefP', { noEnds: true, under: true }); }); V.slab(k, 0, l, 15.6, 15.95, 0.36, 'lefP', { under: true });
        var N = ['RED ENVELOPE BANK', 'SEAFOOD MARKET', 'DELANCEY DINER', 'BAKERY & BUNS', 'BEDS & SOFAS', 'PHARMACY', 'NAILS & SPA', 'TOYS & GIFTS', 'HARDWARE'], m = Math.round(l / 6); for (j = 0; j < m; j++) V.shop(k, l * j / m + 0.3, l * (j + 1) / m - 0.3, 4.1, { c: ['red', 'red', 'black', 'red'][j % 4], name: N[(j + q * 6) % 9], aw: 'Wine' }, true);
      });
    }, function (k) {      // the balconies of the dark slab
      var P = L.wound(F2), n = P.length / 2, i, y; for (i = 0; i < n; i++) { var e = V.side(P, i); if ((e[0][0] + e[1][0]) / 2 > 1583 || Math.abs(e[1][1] - e[0][1]) < 15) continue; var l = on(k, P, i); for (y = FH + 3; y < 55; y += 2.95) [l - 6.2].forEach(function (x) { V.slab(k, x, x + 4.2, y - 0.1, y + 0.08, 1.5, 'lefCP', { under: true }); V.slab(k, x, x + 4.2, y + 0.95, y + 1.0, 1.5, 'lefD', { z0: 1.45, under: true }); for (var j = 0; j <= 7; j++) V.slab(k, x + j * 0.59, x + j * 0.59 + 0.04, y + 0.08, y + 0.95, 1.49, 'lefD', { z0: 1.46, top: false }); }); }
    }] });

  // ---- the green gantries over the lanes to the bridge: a post in the planted middle and one on the south sidewalk, an arm from each, the lane lights hanging under it
  S('legG', { kind: 0, tex: 'stucco', wall: '#1f4a35', rough: 0.5, metal: 0.2, grit: 0.4 }); S('legK', { kind: 0, tex: 'stucco', wall: '#1b1d1e', rough: 0.5 }); S('legY', { kind: 0, tex: 'stucco', wall: '#cf9418', rough: 0.5 }); S('legA', { kind: 4, tex: 'stucco', wall: '#38c060', sp: '#38c060', glow: 1.2, grit: 0 });
  var AT = [[1774.6, 3948.7, 3966.6, 0], [1893.4, 3932.4, 3950.4, 0], [1975.4, 3922.0, 3940.4, 1]];      // x, middle of the roadway, south sidewalk, with the height signs
  L.add('leGantries', { local: true, x: 1880, z: 3940, near: 190, high: 8, cut: [],
    shell: function (k) {
      AT.forEach(function (g) {
        var ux = 0.13, uz = 0.991, l = (g[2] - g[1]) / uz, yaw = Math.atan2(-uz, ux);      // along the arm: from the middle to the sidewalk; the frame looks up the street, to the west
        k.at(g[0], g[1], yaw); [[0, 1, l * 0.55], [l, -1, l * 0.38]].forEach(function (a) {
          var x0 = a[0], x1 = a[0] + a[1] * a[2], lo = Math.min(x0, x1), hi = Math.max(x0, x1), i, n = Math.round(a[2] / 1.05), y0 = 5.55, y1 = 6.45; V.slab(k, x0 - 0.17, x0 + 0.17, 0, 6.95, 0.17, 'legG', { z0: -0.17 }); k.quad([x0 + 0.17, 0, -0.17], [x0 - 0.17, 0, -0.17], [x0 - 0.17, 6.95, -0.17], [x0 + 0.17, 6.95, -0.17], 'legG', P0);
          [y0, y1].forEach(function (y) { k.tube([[lo, y, 0], [hi, y, 0]], 0.085, 5, 'legG'); }); for (i = 0; i <= n; i++) { var x = x0 + a[1] * a[2] * i / n; k.tube([[x, y0, 0], [x, y1, 0]], 0.045, 4, 'legG'); if (i < n) k.tube([[x, i % 2 ? y1 : y0, 0], [x0 + a[1] * a[2] * (i + 1) / n, i % 2 ? y0 : y1, 0]], 0.045, 4, 'legG'); }
          [0.42, 0.88].forEach(function (f) { var x = x0 + a[1] * a[2] * f; [-0.2, 0.2].forEach(function (e) { V.slab(k, x + e - 0.03, x + e + 0.03, 4.5, 6.7, 0.16, 'ledG', { z0: 0.1, under: true }); }); k.box(x, 0.12, 0.62, 0.3, 4.55, 5.15, 'legK', { plain: true }); });
        });
        k.at(); k.solid(g[0], g[1], 0.2, 0.2, 0, 7); k.solid(g[0] + ux * l, g[2], 0.2, 0.2, 0, 7);
      });
    },
    detail: [function (k) {
      AT.forEach(function (g) { var ux = 0.13, uz = 0.991, l = (g[2] - g[1]) / uz; k.at(g[0], g[1], Math.atan2(-uz, ux)); [[0, 1, l * 0.55], [l, -1, l * 0.38]].forEach(function (a, j) { [0.42, 0.88].forEach(function (f) { var x = a[0] + a[1] * a[2] * f; flat(k, x - 0.05, x + 0.05, 4.82, 5.05, 0.285, 'legA'); k.poly([[x - 0.17, 4.84, 0.285], [x, 4.64, 0.285], [x + 0.17, 4.84, 0.285]], 'legA', UP); if (g[3] && !j) { k.poly([[x, 5.4, 0.2], [x + 0.72, 6.12, 0.2], [x, 6.84, 0.2], [x - 0.72, 6.12, 0.2]], 'vBlack', UP); k.poly([[x, 5.46, 0.215], [x + 0.66, 6.12, 0.215], [x, 6.78, 0.215], [x - 0.66, 6.12, 0.215]], 'legY', UP); V.text(k, "12'-11", x, 6.0, 0.24, 0.23, 'vBlack', { w: 1.4 }); } }); }); }); k.at();
    }] });
})();
