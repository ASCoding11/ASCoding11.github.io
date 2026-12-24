/*
 * Corners of Chelsea and 34th Street, by hand after photographs laid beside the game's own picture from the same spot: what a passer-by knows them by, colour and material
 * first. Outlines and heights are the City's; names on shops are ours. A front is drawn in its own frame, x from its left end as seen from the street.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, P0 = { plain: true };
  function G(n, wall, mu, o) { S(n, Object.assign({ kind: 1, bay: 3, fh: 3.4, w: 2.7, h: 3, sill: 0.2, n: 1, px: 1, py: 1, fr: 0.05, dep: 0.08, tex: 'stucco', wall: wall, mu: mu, bl: 0, lit: 1.6, e: 0 }, o)); }
  S('cpW', { kind: 0, tex: 'stucco', wall: '#a9aaa6', rough: 0.75, grit: 0.4 }); S('cpK', { kind: 0, tex: 'stucco', wall: '#1f2123', rough: 0.55, grit: 0.2 }); S('cpGr', { kind: 0, tex: 'stucco', wall: '#24443a', rough: 0.6 }); S('cpAw', { kind: 0, tex: 'stucco', wall: '#6d1f28', rough: 0.9 }); S('cpBr', { kind: 0, tex: 'brick', wall: '#603f35', rough: 0.9 });
  G('cpNw', '#a9aaa6', '#2b2e30', { bay: 5, fh: 3.4, w: 3.8, h: 1.75, sill: 0.95, n: 3, mw: 0.08, dep: 0.2, lit: 1.2 }); G('cpSh', '#1f2123', '#2a2d2e', { bay: 2.4, w: 2.25, h: 2.9, sill: 0.5, lit: 3, py: 2 }); G('cpBk', '#603f35', '#23201e', { bay: 2.95, fh: 2.88, w: 1.1, h: 1.65, sill: 0.75, py: 2, tex: 'brick', dep: 0.2, bl: 0.4, lit: 1 });
  S('cpRu', { kind: 2, bay: 1.9, fh: 2.4, h: 0.03, mw: 0.03, wall: '#4a2a20', sp: '#2b1712', tex: 'stucco', grit: 1, rough: 0.95, e: 0 }); S('cpRs', { kind: 0, tex: 'stucco', wall: '#452720', grit: 1, rough: 0.95 }); G('cpBg', '#b4b5b1', '#c4c5c1', { bay: 2.4, w: 2.2, h: 2.9, sill: 0.15, dep: 0.4, lit: 2 });
  S('cpCr', { kind: 0, tex: 'concrete', wall: '#928a78', jw: 3.5, jh: 3.32 }); G('cpCw', '#928a78', '#33363a', { bay: 4, fh: 3.32, w: 3, h: 1.75, sill: 0.95, n: 3, mw: 0.07, dep: 0.15, tex: 'concrete', lit: 1, bl: 0.2 }); S('cpOr', { kind: 2, bay: 3, fh: 1.1, h: 0.03, mw: 0.02, wall: '#6f4a22', sp: '#4a3217', tex: 'stucco', grit: 0.8, e: 0 }); G('cpOw', '#6f4a22', '#2f3134', { bay: 3.7, fh: 3.32, w: 2.7, h: 1.75, sill: 0.95, n: 2, mw: 0.08, dep: 0.15, lit: 1, bl: 0.2 });
  S('cpLi', { kind: 0, tex: 'stone', wall: '#918876', jh: 0.85, jw: 0.85 }); S('cpLs', { kind: 0, tex: 'stone', wall: '#8a8170', jh: 0, jw: 0 }); S('cpPn', { kind: 2, bay: 1.9, fh: 2.5, h: 0.025, mw: 0.025, wall: '#a8a7a2', sp: '#6f6f6b', tex: 'stucco', grit: 0.25, e: 0 }); G('cpRb', '#9a927f', '#33332f', { bay: 3.1, fh: 3.6, w: 2.95, h: 1.75, sill: 0.95, n: 2, mw: 0.06, dep: 0.12, lit: 1.4 }); S('cpGo', { kind: 4, tex: 'stucco', wall: '#ffd59a', sp: '#e8b26a', glow: 1.1, grit: 0.1 });
  G('cpMi', '#15181a', '#15181a', { bay: 1.8, fh: 1.9, w: 1.72, h: 1.82, sill: 0.04, dep: 0.03, fr: 0.03, f0: 0.55, gl: '#e6f0f4', lit: 0.6 }); G('cpCu', '#8f9599', '#a3a8aa', { bay: 2, fh: 1.75, w: 1.92, h: 1.67, sill: 0.04, dep: 0.03, fr: 0.03, f0: 0.18, lit: 1.6 }); S('cpDk', { kind: 0, tex: 'stucco', wall: '#33373b', rough: 0.8, grit: 0.4 }); S('cpGy', { kind: 0, tex: 'stucco', wall: '#6c7073', rough: 0.8, grit: 0.4 });
  S('cpP1', { kind: 0, tex: 'stucco', wall: '#2d5e8c' }); S('cpP2', { kind: 0, tex: 'stucco', wall: '#9c4a3a' }); S('cpP3', { kind: 0, tex: 'stucco', wall: '#5e7f58' }); S('cpBz', { kind: 0, tex: 'stucco', wall: '#54401f', rough: 0.5 }); S('cpBl', { kind: 0, tex: 'stucco', wall: '#1f5b9a', rough: 0.5 });

  function W(k, a, b, y0, y1, s, n, fl, z) { k.wall(b, z || 0, a, z || 0, y0, y1, s, { n: n || 1, fl: fl || 1, e: 0 }); }
  function R(k, a, b, y0, y1, z, s) { k.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], s, P0); }
  function belt(k, a, b, y, h, d, s) { V.slab(k, a, b, y, y + h, d, s, { under: true }); }
  function up(k, P, y0, y1, s) { k.at(); k.prism(P, y0, y1, s, P0); k.cap(P, y1, 'vTar'); V.hard(k, P, y0, y1); }
  // a picture in a shop's poster frame: three shapes of colour, nobody's advertisement
  function poster(k, a, b, y0, y1, z, i) { var c = ['cpP1', 'cpP2', 'cpP3'], w = b - a, h = y1 - y0; R(k, a, b, y0, y1, z, c[i % 3]); R(k, a + w * 0.15, a + w * 0.55, y0, y0 + h * 0.62, z + 0.01, c[(i + 1) % 3]); V.disc(k, a + w * 0.68, y0 + h * 0.66, Math.min(w, h) * 0.2, z + 0.02, i % 2 ? 'vGold' : 'vCream', 12); }
  function doors(k, x, w, y) { R(k, x - w / 2, x + w / 2, 0.1, y, 0.12, 'vDoor'); [-0.5, 0, 0.5].forEach(function (d) { V.slab(k, x + d * w - 0.04, x + d * w + 0.04, 0.1, y, 0.17, 'vSteel'); }); }
  // o.P, o.H, o.cut; fronts F: [a, b, shell(k, l), detail(k, l)]
  function add(id, o) {
    var P = L.wound(o.P); function each(k, n) { o.F.forEach(function (f) { var l = V.front(k, f[0], f[1]); if (f[n]) f[n](k, l); k.at(); }); }
    L.add(id, { local: true, x: o.cut[0][0], z: o.cut[0][1], near: o.near || 130, high: o.high || o.H, cut: o.cut.map(function (c) { return [c[0], c[1], 1.5]; }),
      shell: function (k) { V.body(k, P, o.H, { fronts: o.F.map(function (f) { var a = f[0], b = f[1], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, w = Math.hypot(b[0] - a[0], b[1] - a[1]); return V.facing(P, x - (b[1] - a[1]) / w * 4, z + (b[0] - a[0]) / w * 4); }), par: o.par == null ? 0.4 : o.par, s: o.s, roof: o.roof }); if (o.more) { o.more(k); k.at(); } each(k, 2); },
      detail: function (k) { each(k, 3); if (o.near2) { o.near2(k); k.at(); } } });
  }

  // ------------------------------------------------------------------ Eighth Avenue and 23rd, northwest corner: the smokehouse in a white building of 1962 with blue neon round it at every floor
  function smoke(n) { return function (k, l) { W(k, 0, l, 0, 0.55, 'cpBr'); W(k, 0, l, 0.55, 3.6, 'cpSh', Math.round(l / 2.4)); belt(k, 0, l, 3.3, 0.75, 0.35, 'cpGr'); V.awning(k, 0.3, l - 0.3, 3.35, 1.5, 'cpAw', { h: 0.8 }); if (n) n(k, l); }; }
  var bbL = [-326.2, 1738.15], bbR = [-290.8, 1738], bbN = [-291, 1688.1];
  add('smokeCorner', { cut: [[-312.8, 1715]], P: [-325.9, 1713.1, -313.3, 1713.1, -313.3, 1697.9, -308.1, 1697.9, -308.1, 1690.1, -299.9, 1690, -299.9, 1688.2, -291, 1688.1, -290.8, 1738, -326.2, 1738.15], H: 3.9, high: 12, s: 'cpBr', near: 150,
    F: [[bbL, bbR, smoke(), function (k, l) { sm(k, l, 24); }], [bbR, bbN, smoke(), function (k, l) { sm(k, l, 9); }]],
    more: function (k) {
      var U = [-325.9, 1713.1, -297.4, 1712.8, -297.3, 1736.8, -326.2, 1736.9]; k.prism(U, 3.9, 10.6, 'cpW', { sides: [], top: 'gravel' }); V.hard(k, U, 3.9, 10.6);
      [[[-326.2, 1736.9], [-297.3, 1736.8], 6], [[-297.3, 1736.8], [-297.4, 1712.8], 5], [[-297.4, 1712.8], [-325.9, 1713.1], 6], [[-325.9, 1713.1], [-326.2, 1736.9], 5]].forEach(function (f, i) { var l = V.front(k, f[0], f[1]); W(k, 0, l, 3.9, 10.6, i < 2 ? 'cpNw' : 'cpW', f[2], 2); if (i < 2) { belt(k, 0, l, 6.9, 0.55, 0.3, 'neonW'); belt(k, 0, l, 10.5, 0.5, 0.35, 'cpW'); for (var j = 0; j < f[2]; j++) [6.75, 10.35].forEach(function (y, h) { var x = l * (j + 0.5) / f[2], d = (j + h) % 2 ? 1.6 : 0.9; belt(k, x - d, x + d, y, 0.14, 0.42, 'neonBlue'); }); } k.at(); });
      k.box(-312, 1723, 7, 5, 10.6, 13.6, 'cpW', { plain: true, top: 'gravel' });
    } });
  function sm(k, l, x) {
    var i; for (i = 0; i <= Math.round(l / 2.4); i += 2) V.slab(k, Math.max(0, i * 2.4 - 0.2), Math.min(l, i * 2.4 + 0.2), 0, 3.3, 0.12, 'cpBr'); [x, x + 9.6 > l - 3 ? x - 9.6 : x + 9.6].forEach(function (c, j) { V.text(k, j ? 'RIBS' : 'BBQ', c, 1.75, 0.75, 0.2, j ? 'neonPink' : 'neonBlue', { neon: 0.035 }); [[1.45, 0.05], [2.75, 0.05]].forEach(function (q) { belt(k, c - 1.3, c + 1.3, q[0], q[1], 0.2, 'neonRed'); }); });
    V.text(k, 'SMOKE SIGNALS SINCE LUNCH', l / 2, 3.5, 0.36, 0.38, 'vCream', { lit: true, w: 1.4 }); doors(k, x < 10 ? 3 : l - 4, 1.9, 2.7);
  }

  // ------------------------------------------------------------------ 101 West 23rd (1958): six plain floors of dark red brick, black fire escapes, the bank's blue band round the corner
  function plain101(n) { return function (k, l) { W(k, 0, l, 0, 4, 'cpSh', Math.round(l / 2.4)); W(k, 0, l, 4, 18.4, 'cpBk', n, 5); belt(k, 0, l, 3.3, 0.8, 0.2, 'cpK'); }; }
  function esc(k, xs, l) { xs.forEach(function (x) { V.escape(k, x, 4, [6.9, 9.78, 12.66, 15.54], {}); }); belt(k, 0, l, 18.3, 0.25, 0.12, 'cpLs'); }
  function shops(k, N) { N.forEach(function (n) { if (n[3]) V.awning(k, n[0], n[1], 3.3, 1.2, n[3], {}); V.sign(k, n[0], n[1], 3.3, 4.15, 0.34, n[4] || 'cpK', n[2], n[5] || 'vCream', { h: 0.42 }); }); }
  add('west23_101', { cut: [[240.7, 1715.6]], P: [219.6, 1738, 219.5, 1677.9, 237.2, 1677.9, 237.3, 1700.5, 257.8, 1700.5, 257.8, 1738], H: 18.4, high: 23, s: 'cpBr', par: 0.8,
    F: [[[219.6, 1738], [257.8, 1738], plain101(13), function (k, l) { esc(k, [8.8, 20.6, 32.3], l); shops(k, [[1, 8, 'CHOP CHOP SALADS', 'cpAw'], [9, 16, 'THE SOLE PROPRIETOR'], [17, 24, 'NO STRINGS GUITARS', null, 'cpAw'], [25.4, l, 'PIGGY BANK', null, 'cpBl']]); doors(k, l - 2, 1.9, 2.8); doors(k, 12.5, 1.8, 2.8); }],
      [[257.8, 1738], [257.8, 1700.5], plain101(13), function (k, l) { esc(k, [11.7, 26], l); shops(k, [[0, 11, 'PIGGY BANK', null, 'cpBl'], [12.4, 19, 'ONE HOUR FRAMES', null, 'cpAw'], [20, 27, 'LEMON AID JUICE', null, 'cpGr'], [28, l - 1, 'PHONE A FRIEND']]); doors(k, 15.5, 1.8, 2.8); doors(k, 31, 1.8, 2.8); }]],
    more: function (k) { up(k, [240.1, 1719, 245, 1719, 245, 1727.1, 240.1, 1727.1], 18.4, 22.9, 'cpBr'); } });

  // ------------------------------------------------------------------ Tenth Avenue and 23rd, northwest corner: a rusted steel wall round the lot and white framed rooms standing up behind it
  add('rustCorner', { cut: [[-845.9, 1728.8]], P: [-851.7, 1721.8, -839.3, 1721.8, -839.3, 1738, -851.7, 1738], H: 5.8, high: 11, s: 'cpRs', par: 0.25,
    F: [[[-839.3, 1738], [-839.3, 1721.8], function (k, l) { W(k, 0, l, 0, 6.05, 'cpRu'); R(k, 3.2, 6.6, 3.6, 5.6, 0.03, 'cpK'); }, function (k, l) { R(k, 3.4, 6.4, 3.8, 5.4, 0.05, 'cpGo'); [4.4, 5.4].forEach(function (x) { V.slab(k, x - 0.04, x + 0.04, 3.7, 5.5, 0.12, 'cpK'); }); belt(k, 3, 6.8, 5.6, 0.15, 0.3, 'cpRs'); R(k, l - 3.4, l - 2.2, 0.1, 2.5, 0.05, 'cpK'); belt(k, 0, l, 0, 0.2, 0.1, 'cpK'); }],
      [[-851.7, 1738], [-839.3, 1738], function (k, l) { W(k, 0, l, 0, 4.6, 'cpRu'); W(k, 0, l, 4.6, 6.05, 'cpRs'); }, function (k, l) { R(k, 1, 4.6, 0.1, 3.3, 0.04, 'cpK'); W(k, 1.2, 4.4, 0.2, 3.1, 'cpSh', 2, 1, 0.06); V.sign(k, 6.2, 11, 2.5, 3.1, 0.12, 'cpRs', 'OXIDE & SONS', 'vCream', { h: 0.34 }); belt(k, 0, l, 4.5, 0.12, 0.12, 'cpK'); }]],
    more: function (k) { [[-851.2, 1726.6, -843.6, 1737.2, 6, 9.6], [-851.2, 1722.2, -846.6, 1726.6, 6, 8.6]].forEach(function (b, i) { var Q = k.rect.apply(k, b); k.prism(Q, b[4], b[5], i ? 'cpW' : 'cpBg', { fl: 1, top: 'gravel' }); k.parapet(Q, b[5], 0.25, 'cpW', 0.2); V.hard(k, Q, b[4], b[5]); }); k.box(-845.4, 1732, 3.4, 7.4, 6, 6.12, 'cpW', { plain: true }); } });

  // ------------------------------------------------------------------ 231 Tenth Avenue (2004): cream concrete with a shell of rust-orange panels folded round the corner up to the ninth floor, a terrace over it
  var vS = 1700.65, vE = -839.3;
  L.add('cwAv10n231', { local: true, x: -847, z: 1691.5, near: 140, high: 51, cut: [[-847, 1691.5, 1.5]],
    shell: function (k) {
      function T(P, y0, y1, fl) { P = L.wound(P); k.prism(P, y0, y1, 'cpCw', { fl: fl, top: 'gravel', each: function (s, x0, z0, x1, z1) { return Math.hypot(x1 - x0, z1 - z0) < 3 ? { s: 'cpCr' } : null; } }); k.parapet(P, y1, 0.9, 'cpCr', 0.2); V.hard(k, P, y0, y1); }
      up(k, [-869.8, 1685.9, vE, 1685.9, vE, vS, -869.8, vS], 0, 4.3, 'cpK'); T([-860.9, 1685.9, vE, 1685.9, vE, vS, -860.9, vS], 4.3, 31.8, 8); T([-860.9, 1685.9, vE, 1685.9, vE, 1690, -842.6, 1690, -842.6, vS, -860.9, vS], 31.8, 44.3, 4); T([-860.9, 1685.9, -842.6, 1685.9, -842.6, 1691, -854.6, 1691, -854.6, 1692.4, -860.9, 1692.4], 44.3, 50.7, 2);
      var l = V.front(k, [vE, vS], [vE, 1685.9]); W(k, 0, l, 0, 4.3, 'cpSh', 6, 1, 0.04); W(k, 0, l, 4.3, 32.6, 'cpOw', 4, 8, 0.28); k.quad([0, 32.6, 0.28], [l, 32.6, 0.28], [l, 32.6, 0], [0, 32.6, 0], 'cpOr', P0); k.at(); l = V.front(k, [-860.9, vS], [vE, vS]); W(k, 11, l + 0.28, 4.3, 32.6, 'cpOr', 1, 1, 0.28); V.slab(k, 11, 11.1, 4.3, 32.6, 0.28, 'cpOr'); [3, 4, 5, 6, 7].forEach(function (i) { W(k, l - 4.2, l - 0.6, 4.3 + i * 3.5, 7.7 + i * 3.5, 'cpOw', 1, 1, 0.31); }); k.at();
    },
    detail: function (k) {
      var l = V.front(k, [vE, vS], [vE, 1685.9]); V.sign(k, 0.4, 7, 3.45, 4.15, 0.45, 'cpK', 'THE UPPER CRUST', 'vCream', { h: 0.4 }); belt(k, 8.4, 12, 3.3, 0.2, 1.8, 'vSteel'); doors(k, 10.2, 1.9, 3); k.at();
      l = V.front(k, [-860.9, vS], [vE, vS]); for (var i = 3; i < 11; i++) { var y = 4.3 + i * 3.44; belt(k, 0.1, 2.6, y, 0.15, 1.2, 'cpCr'); V.rails(k, 0.1, 2.6, 1.15, y + 0.15, 1, { gap: 0.35 }); } k.at();
    } });

  // ------------------------------------------------------------------ 34th Street between Sixth and Seventh, the south side, east to west: a blank white panel over a glowing shop, two fronts of bare limestone from the shoe stores' years, ribbons of windows under a comb of fins
  function n34(id, x0, x1, H, cut, f, d, s) { add(id, { cut: [cut], P: [x0, 893.1, x1, 893.1, x1, 926.25, x0, 926.25], H: H, s: s || 'cpGy', F: [[[x1, 893.1], [x0, 893.1], f, d]] }); }
  n34('west34_124', 158.2, 165.95, 17.8, [162, 902.2], function (k, l) { R(k, 0, 1.2, 0, 17.8, 0, 'cpK'); W(k, 1.2, l, 7.2, 18.3, 'cpPn'); R(k, 1.2, l, 0, 7.2, 0, 'cpGo'); belt(k, 1.2, l, 17.9, 0.4, 0.15, 'cpW'); }, function (k, l) {
    for (var y = 0.6; y < 17.6; y += 0.6) V.slab(k, 0.1, 1.1, y, y + 0.22, 0.1, 'cpGy', { noEnds: true }); W(k, 1.2, l, 0, 3.4, 'cpSh', 3, 1, 0.08); [1.3, 2.9, 4.5, 6.1, l - 0.1].forEach(function (x) { V.slab(k, x - 0.06, x + 0.06, 0, 7.2, 0.14, 'vSteel'); }); belt(k, 1.2, l, 3.4, 0.25, 0.2, 'vSteel'); belt(k, 1.2, l, 7, 0.3, 0.2, 'cpW'); V.disc(k, 4.5, 10.4, 1.25, 0.12, 'neonWarm', 20); V.text(k, 'RING RING', 4.5, 8.2, 0.55, 0.12, 'cpK'); doors(k, 4.5, 1.8, 2.9); });
  n34('west34_126', 150.7, 158.2, 21, [153.9, 901.9], function (k, l) { W(k, 0, l, 0, 21.4, 'cpLi'); R(k, 0.6, l - 0.6, 0, 5.4, 0.03, 'cpK'); }, function (k, l) {
    [0.3, l - 0.3].forEach(function (x) { V.slab(k, x - 0.3, x + 0.3, 5.4, 21.4, 0.3, 'cpLs'); }); belt(k, 0, l, 20.9, 0.6, 0.4, 'cpLs'); belt(k, 0.6, l - 0.6, 15.6, 0.4, 0.22, 'cpLs'); V.sign(k, 0.5, l - 0.5, 3.7, 6.2, 0.5, 'cpAw', 'YOUR NAME HERE', 'vCream', { h: 0.6 }); doors(k, l / 2, 2.2, 2.9); for (var i = 1; i < 6; i++) V.slab(k, 0.6 + i * (l - 1.2) / 6 - 0.03, 0.63 + i * (l - 1.2) / 6, 6.6, 15.6, 0.05, 'cpLs', { noEnds: true }); });
  n34('west34_128', 143.3, 150.7, 17.7, [147, 902.1], function (k, l) { W(k, 0, l, 0, 18.2, 'cpLi'); R(k, 0.4, l - 0.4, 0, 5.6, 0.03, 'cpK'); }, function (k, l) {
    V.text(k, 'BEST FOOT', l / 2, 15.6, 0.95, 0.12, 'cpBz', { w: 1.3 }); V.text(k, 'FORWARD SHOES', l / 2, 14.6, 0.5, 0.12, 'cpBz', { w: 1.3 }); [-1.6, 0, 1.6].forEach(function (d) { V.disc(k, l / 2 + d, 13.5, 0.34, 0.1, 'cpLs', 8); V.disc(k, l / 2 + d, 13.5, 0.14, 0.13, 'cpLi', 8); }); belt(k, 0, l, 17.9, 0.35, 0.2, 'cpLs'); for (var i = 1; i < 9; i++) V.slab(k, i * l / 9 - 0.05, i * l / 9 + 0.05, 5.9, 12.8, 0.07, 'cpLs', { noEnds: true });
    V.sign(k, 0.4, l - 0.4, 3.5, 5.5, 0.3, 'cpGr', 'CORNER-ISH STORE', 'vCream', { h: 0.55 }); W(k, 0.6, l - 0.6, 0.2, 3.4, 'cpSh', 3, 1, 0.06); doors(k, l / 2, 1.9, 2.8); });
  n34('west34_130', 127.85, 143.3, 19.2, [135.6, 911.8], function (k, l) { W(k, 0, l, 0, 7.6, 'cpK'); W(k, 1, l, 7.6, 18.4, 'cpRb', 4, 3); W(k, 0, 1, 7.6, 19.7, 'cpK'); W(k, 1, l, 18.4, 19.7, 'cpLs'); W(k, 0.5, l - 0.5, 0.2, 3.6, 'cpSh', 6, 1, 0.04); }, function (k, l) {
    var i; for (i = 0; i < 30; i++) V.slab(k, 1.2 + i * (l - 1.4) / 30, 1.36 + i * (l - 1.4) / 30, 17.4, 19.8, 0.35, 'cpLs', { top: false }); for (i = 0; i < 20; i++) V.slab(k, 0.05, 0.95, 7.8 + i * 0.6, 8.1 + i * 0.6, 0.08, 'vWhite', { noEnds: true }); [7.6, 11.1, 14.7].forEach(function (y) { belt(k, 1, l, y, 0.85, 0.12, 'cpLs'); }); for (i = 0; i < 4; i++) poster(k, 1.2 + i * 3.6, 4.2 + i * 3.6, 4.8, 7.1, 0.06, i); V.sign(k, 4, 11.5, 3.7, 4.5, 0.4, 'cpK', 'SALTY SURFER', 'vCream', { h: 0.55 }); doors(k, l / 2, 2, 2.9); });

  // ------------------------------------------------------------------ 34th Street between Fifth and Sixth, the north side: a white steel frame with a wall of glass in it, and beside it a low dark box with letters a floor high
  add('west34_29', { cut: [[402.2, 840.8]], P: [393.2, 832.5, 408.25, 832.4, 408.25, 862.2, 393.2, 862.2], H: 17.1, s: 'cpGy', F: [[[393.2, 862.2], [408.25, 862.2],
    function (k, l) { W(k, 0, l, 0, 4, 'cpSh', 6); W(k, 0, l, 4, 5.6, 'cpK'); W(k, 0, l, 5.6, 16.6, 'cpCu', 7, 6); belt(k, -0.1, l, 16.6, 0.9, 0.9, 'cpW'); V.slab(k, 0, 0.45, 0, 16.6, 0.8, 'cpW'); },
    function (k, l) { R(k, 7.6, l, 4, 10.2, 0.06, 'cpK'); poster(k, 8.2, l - 0.7, 6.4, 9.6, 0.09, 1); poster(k, 0.8, 7.1, 5.9, 9.3, 0.09, 0); V.sign(k, 0.6, 6.4, 4.1, 5.4, 0.2, 'cpW', 'BUNION & CO', 'cpK', { h: 0.7, lit: false }); V.text(k, 'LEFT & RIGHT', 11.2, 4.45, 0.6, 0.12, 'vCream', { lit: true, w: 1.4 }); belt(k, 0, l, 3.9, 0.15, 0.5, 'vSteel'); doors(k, 4, 2, 3); doors(k, 11.4, 2, 3); }]] });
  add('west34_21', { cut: [[421.7, 843.8]], P: [408.25, 832.4, 423.2, 832.4, 423.2, 838.6, 431.1, 838.7, 431.15, 862.15, 408.25, 862.2], H: 11.4, s: 'cpDk', par: 0.2, F: [[[408.25, 862.2], [431.15, 862.15],
    function (k, l) { W(k, 0, l, 0, 11.6, 'cpDk'); W(k, 0.4, l - 0.4, 0.2, 3.4, 'cpSh', 9, 1, 0.04); R(k, 0.6, 9, 5.2, 9.2, 0.04, 'cpK'); },
    function (k, l) { belt(k, 0, l, 3.5, 0.9, 0.12, 'cpK'); belt(k, 0, l, 4.6, 0.25, 0.15, 'cpGy'); V.slab(k, 9.6, l, 4.85, 11.8, 0.3, 'cpDk', { under: true }); V.text(k, 'VERY', 16.2, 8.6, 2.1, 0.36, 'vGold', { lit: true, w: 2.1 }); V.text(k, 'DAMP', 16.2, 5.6, 2.1, 0.36, 'vGold', { lit: true, w: 2.1 }); poster(k, 0.9, 4.7, 5.4, 9, 0.07, 2); poster(k, 4.9, 8.7, 5.4, 9, 0.07, 0); poster(k, 5.2, 9.2, 0.6, 3.2, 0.08, 1); doors(k, 14.5, 3, 3); }]] });
  // ------------------------------------------------------------------ 261 West 34th (2018): a mirror in a black frame beside the big hotel, a deep black canopy under it
  add('west34_261', { cut: [[-226.5, 844.1]], P: [-229.9, 863.5, -229.9, 838.6, -230.8, 838.5, -230.8, 832.6, -217.3, 832.5, -217.4, 863.5], H: 22.6, s: 'cpGy', F: [[[-229.9, 863.5], [-217.4, 863.5],
    function (k, l) { W(k, 0, l, 0, 5.2, 'cpSh', 5, 1); W(k, 0, l, 5.2, 22.6, 'cpMi', 7, 9); belt(k, 0, l, 5, 1.3, 2.2, 'cpK'); [0.12, l - 0.12].forEach(function (x) { V.slab(k, x - 0.12, x + 0.12, 6.3, 23, 0.3, 'cpK'); }); belt(k, 0, l, 22.6, 0.45, 0.35, 'cpK'); },
    function (k, l) { V.disc(k, l / 2, 5.65, 0.45, 2.24, 'vGold', 6); V.text(k, 'CORE BLIMEY FITNESS', l / 2, 4.1, 0.42, 0.1, 'vCream', { lit: true }); doors(k, l / 2, 2.4, 3.2); [2.6, l - 2.6].forEach(function (x) { poster(k, x - 1.2, x + 1.2, 0.7, 3.2, 0.07, x > 5 ? 1 : 2); }); for (var i = 1; i < 5; i++) belt(k, 0.2, l - 0.2, 5.2 + i * 3.87, 0.12, 0.08, 'cpK'); }]] });
})();
