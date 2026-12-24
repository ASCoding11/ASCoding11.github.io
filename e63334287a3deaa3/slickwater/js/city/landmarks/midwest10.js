/*
 * The West Side's newer towers, 34th to 59th Street (lines: midwest-towers.js): the glass and brick apartment houses of Tenth, Eleventh and Ninth Avenue, the slim hotels of the garment
 * blocks, a few offices. Outlines, setbacks and storeys are the City's; the wall is the material measured in the aerial photos; balconies stand where the laser scan of 2017 met them on
 * more than half of the floors. Each storey's windows, the lobby, canopies, roof houses and house names are our guess from what is usual for the kind and the year.
 * The shops on the street are the ones the City's register has there (E.shopRow in mideast.js, shopfront.js).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, E = L.E, S = L.style, D = L.D, P0 = { plain: true }, HAVE = {}, FACE = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 };
  var NAMES = ['THE UPWARD', 'NO VIEW TERRACE', 'THE DEPOSIT', 'ELEVATOR ARMS', 'THE STUDIO', 'DOORMAN HOUSE', 'THE AMENITY', 'RIVER GLIMPSE', 'THE SUBLET', 'PENTHOUSE POINTE'], INNS = ['HOTEL SMALL HOURS', 'THE NARROW INN', 'HOTEL LATE CHECKOUT', 'THE MINIBAR', 'HOTEL NO VACANCY', 'THE TINY TOWEL', 'HOTEL FERRY', 'THE LOST KEYCARD'];
  var ALSO = { '334 WEST 39': [[-411.4, 538.1, 0.8]] };   // a second building of the City's that is a piece of this one (tools/landmarks/doubles.py finds them)
  function hash(s) { var h = 7, i; for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  S('wtRoll', { kind: 2, bay: 0, fh: 0.3, h: 0.1, mw: 0, wall: '#7b7e7e', sp: '#4b4d4d', tex: 'stucco', e: 0 }); S('wtRail', { kind: 0, tex: 'stucco', wall: '#aebcc0', metal: 0.2, rough: 0.2, grit: 0.1 }); S('wtSlab', { kind: 0, tex: 'stucco', wall: '#b9b7b0', rough: 0.8 }); S('wtFoot', { kind: 1, bay: 4.4, fh: 4.8, w: 4, h: 3.6, sill: 0.3, n: 2, mw: 0.08, dep: 0.2, fr: 0.06, tex: 'stone', wall: '#8f8d87', mu: '#3a3d40', bl: 0.3, lit: 1.6, e: 0.4 });
  // the walls: one style for each material, use and look (0 plain rows, 1 dark panels between the windows of a bay, 2 long bands)
  // before the war: single sashes with many panes, a foot of limestone, stone lines and edges
  function old(c) { return c[4] > 1850 && c[4] < 1946 && !c[6]; }
  S('wtLime', { kind: 0, tex: 'stone', wall: '#c3b79f', jw: 1.4, jh: 0.7 });
  function style(c, use, look) {
    var n = 'wt' + c[5] + use + look + (old(c) ? 'V' : ''), w = c[8], sp = c[9], stone = c[7]; if (HAVE[n]) return n; HAVE[n] = 1; stone = /brick|stone|stucco/.exec(stone); stone = stone ? stone[0] : 'stone';
    if (old(c)) { S(n, { kind: 1, bay: use === 'o' ? 2.4 : 2.7, fh: 3.1, w: 1.15, h: 1.8, sill: 0.8, n: 1, mw: 0, dep: 0.2, px: 2, py: 4, fr: 0.05, tex: stone, wall: w, sp: sp, mu: look === 1 ? '#3d423d' : '#cfc9ba', bl: 0.5, e: 0.8 }); S(n + 'F', { tex: 'stone', wall: '#c3b79f', jw: 1.4, jh: 0.7 }, n); }
    else if (c[6]) S(n, { kind: 1, bay: look === 1 ? 3 : 1.55, fh: 3.2, w: look === 1 ? 2.86 : 1.46, h: look === 2 ? 2.2 : 2.55, sill: look === 2 ? 0.7 : 0.4, n: look === 1 ? 2 : 1, mw: 0.06, dep: 0.08, px: 1, py: look === 1 ? 2 : 1, fr: 0.045, tex: 'stucco', wall: w, sp: w, mu: w, metal: 0.12, rough: 0.45, grit: 0.35, bl: use === 'o' ? 0.2 : 0.34, f0: 0.11, e: 0.05 });
    else if (use === 'o') S(n, { kind: 1, bay: 5.6, fh: 3.8, w: 5.2, h: 1.9, sill: 0.95, n: 4, mw: 0.09, dep: 0.2, px: 1, py: 1, fr: 0.05, tex: stone, wall: w, sp: sp, mu: '#4a4c4c', bl: 0.45, e: 0.7 });
    else S(n, { kind: 1, bay: look === 2 ? 4.6 : use === 'h' ? 3.3 : 3.6, fh: 3, w: look === 2 ? 3.4 : use === 'h' ? 1.75 : 2.15, h: 1.65, sill: 0.8, n: look === 2 ? 3 : 2, mw: 0.08, dep: 0.16, px: 1, py: 1, fr: 0.05, span: look === 1 ? 1 : 0, tex: stone, wall: w, sp: look === 1 ? '#77736b' : sp, mu: '#55585a', bl: 0.5, e: 0.8 });
    S(n + 'P', { kind: 0 }, n); return n;
  }
  function size(P) { return Math.abs(L.area(P)); }
  function mid(P) { var A = 0, x = 0, z = 0, n = P.length / 2, i, j, c; for (i = 0; i < n; i++) { j = (i + 1) % n; c = P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; A += c; x += (P[i * 2] + P[j * 2]) * c; z += (P[i * 2 + 1] + P[j * 2 + 1]) * c; } return [x / 3 / A, z / 3 / A]; }
  // the shapes of three whose wings the generator ran together, read off the laser scan by hand: [from, to, outline]
  var TRUE = {
    '737 10': [[5.7, 89, [-886.5, -471, -873, -471, -873, -437.5, -886.5, -437.5]], [5.7, 104.6, [-873, -454.5, -846.5, -454.5, -846.5, -421.5, -864.3, -421.5, -864.3, -441, -873, -441]], [104.6, 108, [-873, -452, -858, -452, -858, -441, -873, -441]], [108, 115.5, [-867, -447, -858, -447, -858, -441, -867, -441]]],
    '319 WEST 48': [[4.3, 46, [-409.3, -279.5, -360.1, -279.5, -360.1, -259.4, -409.3, -259.4]], [4.3, 40.8, [-393.5, -259.4, -378, -259.4, -378, -255.2, -393.5, -255.2]], [46, 49, [-394, -270, -376.2, -270, -376.2, -262, -394, -262]], [49, 58.6, [-389.8, -270, -382, -270, -382, -262, -389.8, -262]]],
    '235 West 48': [[8.8, 118.7, [-221.5, -259.9, -221.4, -276.8, -201, -276.8, -201, -285, -183, -285, -183, -277.4, -163.7, -277.4, -163.7, -259.9]], [118.7, 122.2, [-210, -259.9, -210, -274, -178, -274, -178, -259.9]], [122.2, 132, [-202, -266.5, -202, -274, -186.5, -274, -186.5, -266.5]], [132, 137.6, [-198, -270, -198, -278, -186.5, -278, -186.5, -270]]]
  };
  V.WTOWERS.forEach(function (c, ci) {
    if (TRUE[c[0]]) c[11] = c[11].filter(function (t) { return !t[0]; }).concat(TRUE[c[0]]);
    var id = 'wtower' + ci, h = hash(c[0]), T = c[11], use = /^[RDC]/.test(c[3]) ? 'r' : /^H/.test(c[3]) ? 'h' : 'o', look = c[6] ? (use === 'o' ? h % 3 : h % 2) : h % 3, w = style(c, use, look), fh = c[10], g = 5, top = Math.max.apply(null, T.map(function (t) { return t[1]; }));
    // the way in: on the longest side street; on an avenue only if there is nothing else
    var F = c[12], way = -1; F.forEach(function (f, i) { var r = f[3] * (/[ns]/.test(f[0]) ? 10 : 1); if (way < 0 || r > F[way][3] * (/[ns]/.test(F[way][0]) ? 10 : 1)) way = i; });
    var lob = F.map(function (f, i) { return i === way ? Math.min(6.5, f[3] * 0.4) : 0; });
    if (F.length) E.shopRow(id, F.map(function (f, i) { return [f[0], f[1], f[2], f[3], i === way ? f[3] * (0.34 + h % 4 * 0.1) : -1, lob[i]]; }), E.nearest(c[6] ? '#2c2d2e' : ['#4a4d4e', '#9c9d9b', '#2c2d2e', '#c9bfa9'][h % 4]), { g: g });
    L.add(id, {
      local: top < 112, x: c[1], z: c[2], near: 150, high: 70, cut: [[c[1], c[2], 0.8]].concat(ALSO[c[0]] || []),
      shell: function (k) {
        T.forEach(function (t, i) {
          var P = t[2], y0 = t[0], y1 = t[1], A = size(P), cap = i && (A < 130 || y1 - y0 < 5) && y1 > top - 14; V.hard(k, P, y0, y1); V.rim(k, P, y1);
          if (!y0) { k.prism(P, 0, g, !F.length ? 'wtFoot' : old(c) ? 'wtLime' : w + 'P', { fl: 1 }); y0 = g; if (y1 - y0 < 1) { k.cap(P, y1, 'gravel'); return; } }
          if (cap) k.prism(P, y0, y1, h % 2 ? 'wtRoll' : w + 'P', { fl: h % 2 ? Math.max(1, Math.round((y1 - y0) / 0.3)) : 1 }); else if (old(c) && y0 === g && y1 > 24) { var b = 2 * fh; k.prism(P, g, g + b, w + 'F', { fl: 2 }); k.prism(P, g + b, y1, w, { fl: Math.max(1, Math.round((y1 - g - b) / fh)) }); k.cornice(P, g + b - 0.3, [[0, 0], [0.35, 0.3], [0.35, 0.7], [0, 0.9]], 'wtLime'); if (y1 > 34) k.cornice(P, y1 - 2 * fh - 0.2, [[0, 0], [0.22, 0.1], [0.22, 0.45], [0, 0.5]], 'wtLime'); } else k.prism(P, y0, y1, w, { fl: Math.max(1, Math.round((y1 - y0) / fh)) });
          k.cap(P, y1, 'gravel'); if (A > 60) { k.parapet(P, y1, cap ? 0.4 : 1.1, w + 'P', 0.25); if (old(c) && !cap) k.cornice(P, y1 + 0.7, [[0, 0], [0.25, 0.1], [0.25, 0.45], [0, 0.45]], 'wtLime'); }
        });
        // what stands on the highest roof when the City's model has nothing there
        var t = T[T.length - 1], A = size(t[2]), m = mid(t[2]), a = Math.sqrt(A) * 0.17; if (A > 170 && V.inside(t[2], m[0], m[1])) { k.box(m[0], m[1], a * 2, a * 1.5, t[1], t[1] + 4.2, h % 3 ? w + 'P' : 'wtRoll', { plain: h % 3 > 0, top: 'gravel' }); if (h % 5 < 2 && !c[6]) D.tank(k, m[0], m[1], t[1] + 4.2, 1.8); }
      },
      detail: [function (k) {
        if (F.length) E.shopDraw(k, id, old(c) ? 'wtLime' : w + 'P', c[6]); F.forEach(function (f, i) {
          k.at(f[1], f[2], FACE[f[0]], 0); var l = f[3], x; V.slab(k, -l / 2, l / 2, g, g + 0.35, 0.3, old(c) ? 'wtLime' : w + 'P', { under: true });
          if (i !== way) return; x = l * (0.34 + h % 4 * 0.1) - l / 2; var n = use === 'h' ? INNS[h % INNS.length] : use === 'r' ? NAMES[h % NAMES.length] : c[0].split(' ')[0], s = use === 'o' ? 0.7 : Math.min(0.46, 5.4 / V.width(n, 1)); V.text(k, n, x, g + 0.55, s, 0.12, c[6] ? 'vWhite' : 'vBlack', { w: 1.2 });
          // a hotel hangs its name out over the sidewalk
          if (use === 'h') { var u = x + (x > 0 ? -1 : 1) * Math.min(5, l * 0.3); V.slab(k, u - 0.14, u + 0.14, 8, 17, 1.7, 'vBlack', { z0: 0.35, under: true }); 'HOTEL'.split('').forEach(function (q, j) { [[-1, -0.16], [1, 0.16]].forEach(function (d) { var X = f[1] + Math.cos(FACE[f[0]]) * (u + d[1]) + Math.sin(FACE[f[0]]) * 1.02, Z = f[2] - Math.sin(FACE[f[0]]) * (u + d[1]) + Math.cos(FACE[f[0]]) * 1.02; k.at(X, Z, FACE[f[0]] + d[0] * Math.PI / 2, 0); V.text(k, q, 0, 15.2 - j * 1.7, 1.15, 0.02, 'neonWarm', { neon: 0.05 }); }); k.at(f[1], f[2], FACE[f[0]], 0); }); }
        }); k.at();
      }, function (k) {
        c[13].forEach(function (b) {
          var t = T[b[0]], s = V.side(t[2], b[1]), l = V.front(k, s[0], s[1]), y0 = Math.max(t[0], g), n = Math.max(1, Math.round((t[1] - y0) / fh)), f = (t[1] - y0) / n, x0 = Math.max(0.1, l - b[3]), x1 = Math.min(l - 0.1, l - b[2]), d = b[4], i, y;
          for (i = y0 < 9 ? 1 : 0; i < n; i++) { y = y0 + i * f; k.box((x0 + x1) / 2, d / 2, x1 - x0, d, y, y + 0.18, 'wtSlab', { plain: true, under: true }); k.quad([x0, y + 0.18, d], [x1, y + 0.18, d], [x1, y + 1.2, d], [x0, y + 1.2, d], 'wtRail', P0); k.quad([x0, y + 0.18, 0], [x0, y + 0.18, d], [x0, y + 1.2, d], [x0, y + 1.2, 0], 'wtRail', P0); k.quad([x1, y + 0.18, d], [x1, y + 0.18, 0], [x1, y + 1.2, 0], [x1, y + 1.2, d], 'wtRail', P0); }
        }); k.at();
      }]
    });
  });
})();
