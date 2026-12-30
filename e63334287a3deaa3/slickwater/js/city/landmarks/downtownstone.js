/*
 * South William Street, the back of Stone Street, after the landmark commission's report on the Stone Street Historic District (LP-1938, 1996: its words, its measures and its
 * photographs, only looked at) and the City's heights:
 *   9-11 (1929) limestone in tall bays under a slate roof with dormers · 13 (1903) and 15 (1908) honey-coloured brick with stepped Dutch gables; 13 has a second one on Stone Street ·
 *   17 (1906) red brick striped with limestone under a pointed gable · 19 plain brick · 21-23 (1928) a club with half-timbering, a steep slate roof and a garden behind a fence.
 * Guesses: all colours but the honey brick, what stands in the shop fronts now, the club's street floor on Stone Street.
 * Also the walled electric substation at West Broadway and Leonard Street (tax lot and aerial photos; its height, 6.5 m, is a guess), and the brick plaza at the end of South William Street.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, S = L.style, D = L.D, PI = Math.PI, P0 = { plain: true }, PU = { plain: true, under: true };
  function F(n, c, o) { S(n, Object.assign({ kind: 0, tex: 'stucco', wall: c, jw: 0, jh: 0, rough: 0.8 }, o)); }
  F('swHoney', '#8b7a62', { tex: 'brickbuff' }); F('swRed', '#6f4a40', { tex: 'brick' }); F('swClub', '#5a514a', { tex: 'brickold' }); F('swLime', '#aca391'); F('swGlass', '#23282c', { rough: 0.25 }); F('swWood', '#4a372a'); F('swIron', '#1d1f20'); F('swStucco', '#b9ab8e'); F('swSlate', '#5d6467', { tex: 'stucco' }); F('swFrame', '#d5ccb6'); F('swLead', '#7e868a');
  F('swBrown', '#6a5349', { tex: 'brick' }); F('swBrownC', '#8d7a68'); F('swGrey', '#8c9294', { rough: 0.6 }); F('swGreen', '#2f4a3c'); F('swPave', '#75584d', { tex: 'brick', rough: 0.9 }); F('swAsph', '#4d4d4c', { rough: 0.95 });
  S('swBay', { kind: 1, tex: 'stone', wall: '#aea48f', bay: 4.1, fh: 3.16, w: 3.1, h: 2.35, sill: 0.62, n: 3, dep: 0.3, px: 4, py: 3, mu: '#35322d', fr: 0.05, bl: 0.2, e: 0.2, jw: 1.4, jh: 0.7 }); S('swBay0', { fh: 4.6, h: 3.5, sill: 0.5, lit: 2 }, 'swBay');

  // a window of n lights with a transom at yt: glass, frame, bars; lead: diamonds in the transoms
  function lights(k, x0, x1, y0, y1, z, n, yt, s, lead) {
    var w = (x1 - x0) / n, i, j; for (i = 0; i <= n; i++) k.box(x0 + i * w, z, 0.09, 0.1, y0, y1, s, P0); [y0 + 0.05, yt, y1 - 0.05].forEach(function (y) { if (y) k.box((x0 + x1) / 2, z, x1 - x0, 0.1, y - 0.05, y + 0.05, s, PU); }); if (!lead || !yt) return;
    for (i = 0; i < n; i++) for (j = 0; j < 2; j++) [1, -1].forEach(function (q) { var a = x0 + (i + j / 2) * w, b = a + w / 2, u = q > 0 ? yt : y1, v = q > 0 ? y1 : yt; k.quad([a, u, z + 0.02], [a + 0.03, u, z + 0.02], [b, v, z + 0.02], [b - 0.03, v, z + 0.02], 'swLead', P0); });
  }
  // stones set like teeth down both sides of an opening, and wedges over it
  function keys(k, x0, x1, y0, y1, z, arch) { for (var y = y0, i = 0; y < y1 - 0.2; y += 0.42, i++) [x0, x1].forEach(function (x, q) { var w = i % 2 ? 0.2 : 0.4; k.box(x + (q ? w / 2 : -w / 2), z, w, 0.07, y, Math.min(y + 0.4, y1), 'swLime', P0); }); var n = 7, w = x1 - x0; for (i = 0; i < n; i++) { var u = (i + 0.5) / n, up = arch ? Math.sin(u * PI) * arch : 0; k.box(x0 + u * w, z, w / n * 0.62, 0.07, y1 + up, y1 + up + (i === 3 ? 0.5 : 0.36), 'swLime', P0); } }
  // the outline of a stepped gable: eave, peak, half the width of its top, n steps a side
  function steps(l, e, p, top, n) { var R = [], q = [], i, w = (l / 2 - top) / n, h = (p - e) / n; for (i = 0; i < n; i++) { R.push([l - i * w, e + i * h], [l - i * w, e + (i + 1) * h]); } R.push([l / 2 + top, p]); R.forEach(function (c) { q.push(c[0], c[1]); }); for (i = R.length - 1; i >= 0; i--) q.push(l - R[i][0], R[i][1]); return q; }
  function rect(a, b, c, d) { return [a, c, b, c, b, d, a, d]; }
  function skin(k, l, y0, up, holes, s) { k.face(0, 0, l, 0, 0, [0, y0, l, y0].concat(up), holes, s, { off: 0.4, deep: -0.05, fill: 'swGlass' }); var e = up[1]; k.face(l, 0, 0, 0, 0, up.concat([]).length > 4 ? [0, e, l, e].concat(up.slice(2, -2)) : up, [], s, {}); }
  function coping(k, l, e, p, top, n, z) { var w = (l / 2 - top) / n, h = (p - e) / n, i; for (i = 0; i < n; i++) [-1, 1].forEach(function (q) { k.box(l / 2 + q * (l / 2 - i * w - w / 2 + 0.04), z - 0.2, w + 0.14, 0.62, e + (i + 1) * h - 0.03, e + (i + 1) * h + 0.11, 'swLime', PU); }); k.box(l / 2, z - 0.2, top * 2 + 0.16, 0.62, p, p + 0.13, 'swLime', PU); }
  function shop(k, l, h, name, st) {   // a dark timber shop front between two stone piers under a stone beam
    [0.28, l - 0.28].forEach(function (x) { k.box(x, 0.3, 0.56, 0.6, 0, h - 0.5, 'swLime', P0); for (var y = 0.6; y < h - 1; y += 0.75) k.box(x, 0.33, 0.62, 0.62, y, y + 0.32, 'swLime', PU); }); k.box(l / 2, 0.3, l, 0.62, h - 0.75, h, 'swLime', PU); k.box(l / 2, 0.36, l + 0.1, 0.8, h - 0.12, h + 0.1, 'swLime', PU);
    k.quad([0.56, 0, 0.12], [l - 0.56, 0, 0.12], [l - 0.56, h - 0.75, 0.12], [0.56, h - 0.75, 0.12], 'swGlass', P0); k.box(l / 2, 0.24, l - 1.1, 0.24, h - 1.45, h - 0.75, st, PU); k.letters(name, l / 2, h - 1.25, 0.38, Math.min(0.34, (l - 1.5) / name.length), 'swFrame'); return k;
  }
  function shopNear(k, l, h, st) { var i, n = 4, w = (l - 1.2) / n; for (i = 0; i <= n; i++) k.box(0.6 + i * w, 0.17, 0.1, 0.14, 0.3, h - 1.45, st, P0); k.box(l / 2, 0.18, l - 1.2, 0.16, 0.3, 0.95, st, P0); k.box(l / 2, 0.17, l - 1.2, 0.12, h - 2.05, h - 1.97, st, PU); k.box(0.6 + w * 1.88, 0.26, 0.05, 0.1, 1.2, 1.6, 'swFrame', P0); k.box(l / 2, 0.75, l - 0.2, 0.9, 0.15, 0.3, 'granite', P0); }

  var W13 = [[1033.1, 6192.2], [1031.4, 6197.0]], W15 = [[1031.4, 6196.9], [1029.5, 6201.4]], W17 = [[1029.5, 6201.4], [1027.1, 6206.6]], W19 = [[1027.1, 6206.6], [1024.5, 6211.2]], E13 = [[1053.1, 6205.9], [1054.8, 6199.6]];
  L.add('dutchGables', { x: 1030, z: 6202, near: 110, local: true, cut: [], shell: function (k) {
    var l = V.front(k, W13[0], W13[1]), m = l / 2; skin(k, l, 4.6, steps(l, 11.6, 15.5, 0.3, 6), [rect(m - 1.35, m + 1.35, 5.4, 8.1), rect(m - 1.1, m + 1.1, 9, 10.7), k.arch(m, 12.05, 0.62, 0.31, 8)], 'swHoney'); shop(k, l, 4.6, 'THE DUTCH STAIR', 'swGreen'); coping(k, l, 11.6, 15.5, 0.3, 6, 0.3);
    l = V.front(k, W15[0], W15[1]); m = l / 2; skin(k, l, 4.6, steps(l, 12.5, 14.8, 0.55, 4), [k.arch(m, 5.1, 2.9, 4.3, 8, 0.45), rect(m - 1.35, m - 0.45, 10.7, 12), rect(m + 0.45, m + 1.35, 10.7, 12)], 'swHoney'); shop(k, l, 4.6, 'NUMBER FIFTEEN', 'swWood'); coping(k, l, 12.5, 14.8, 0.55, 4, 0.3);
    l = V.front(k, W17[0], W17[1]); m = l / 2; skin(k, l, 4.6, [l, 15.2, l - 0.45, 15.2, m, 17.9, 0.45, 15.2, 0, 15.2], [rect(m - 1.6, m + 1.6, 5.2, 10.9), rect(m - 1.75, m - 0.75, 11.9, 13.1), rect(m - 0.5, m + 0.5, 11.9, 13.1), rect(m + 0.75, m + 1.75, 11.9, 13.1), rect(m - 0.95, m - 0.15, 14.5, 15.5), rect(m + 0.15, m + 0.95, 14.5, 15.5)], 'swRed'); shop(k, l, 4.6, 'STRIPES', 'swIron');
    [5.3, 6.2, 7.1, 8, 8.9, 9.8, 10.7].forEach(function (y) { [[0, m - 1.85], [m + 1.85, l]].forEach(function (q) { k.box((q[0] + q[1]) / 2, 0.41, q[1] - q[0], 0.07, y, y + 0.26, 'swLime', P0); }); }); [11.55, 13.1, 13.75, 14.2].forEach(function (y) { k.box(m, 0.41, l, 0.07, y, y + 0.26, 'swLime', P0); }); [-1, 1].forEach(function (q) { k.poly([[m + q * (m + 0.05), 15.1, 0.5], [m, 17.95, 0.5], [m, 18.2, 0.5], [m + q * (m + 0.05), 15.35, 0.5]], 'swLime', { n: [0, 0, 1] }); });
    [[m - 1.78, 0.36], [m + 1.78, 0.36]].forEach(function (q) { k.box(q[0], 0.44, q[1], 0.2, 4.9, 11.1, 'swLime', P0); }); k.box(m, 0.44, 3.9, 0.2, 10.9, 11.3, 'swLime', PU);
    V.front(k, W19[0], W19[1]); l = V.front(k, W19[0], W19[1]); shop(k, l, 4.3, 'OLD SLIP NOODLES', 'swRed');
    l = V.front(k, E13[0], E13[1]); m = l / 2; skin(k, l, 4.65, steps(l, 11.2, 14.9, 0.35, 6), [0, 1, 2, 3].map(function (i) { var x = m + (i - 1.5) * 1.4; return rect(x - 0.55, x + 0.55, 5.3, 7.9); }).concat([0, 1, 2, 3].map(function (i) { var x = m + (i - 1.5) * 1.4; return rect(x - 0.55, x + 0.55, 8.7, 10.6); }), [k.arch(m, 11.9, 0.62, 0.31, 8)]), 'swHoney'); coping(k, l, 11.2, 14.9, 0.35, 6, 0.3); k.at();
  }, detail: function (k) {
    var l = V.front(k, W13[0], W13[1]), m = l / 2, i; shopNear(k, l, 4.6, 'swGreen'); keys(k, m - 1.35, m + 1.35, 5.4, 8.1, 0.42); keys(k, m - 1.1, m + 1.1, 9, 10.7, 0.42); lights(k, m - 1.35, m + 1.35, 5.4, 8.1, 0.14, 3, 7.25, 'swFrame', true); lights(k, m - 1.1, m + 1.1, 9, 10.7, 0.14, 3, 9.95, 'swFrame', true);
    k.letters('1903', m, 11.2, 0.43, 0.42, 'swIron'); k.tube([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (i) { return [m + Math.cos(i * PI / 6) * 0.42, 12.36 + Math.sin(i * PI / 6) * 0.42, 0.42]; }), 0.1, 4, 'swLime'); k.lathe(m, 0.1, [[0.05, 15.6], [0.2, 15.9], [0, 16.4]], 6, 'swLime');
    k.box(m, 0.75, l - 0.5, 0.05, 5.55, 5.6, 'swIron', PU); for (i = 0; i <= 14; i++) k.box(0.3 + i * (l - 0.6) / 14, 0.75, 0.03, 0.04, 4.7, 5.55, 'swIron', P0); [0.45, l - 0.45].forEach(function (x) { k.tube([[x, 8.4, 0.45], [x, 9.1, 0.45]], 0.04, 4, 'swIron'); k.tube([[x - 0.18, 8.95, 0.45], [x, 8.7, 0.45], [x + 0.18, 8.95, 0.45]], 0.035, 4, 'swIron'); });   // a rail with flower boxes; lilies of iron that hold the beams
    [[0.05, 1], [l - 0.05, -1]].forEach(function (q) { k.lathe(q[0] + q[1] * 0.1, 0.42, [[0, 11.45], [0.24, 11.65], [0, 11.95]], 7, 'swLime'); }); k.flagpole(m, 8.4, 0.5, 2.6, 0.9);
    l = V.front(k, W15[0], W15[1]); m = l / 2; shopNear(k, l, 4.6, 'swWood'); keys(k, m - 1.45, m + 1.45, 5.1, 9.35, 0.42, 0.45); lights(k, m - 1.45, m + 1.45, 5.1, 7, 0.14, 3, 6.4, 'swWood', true); k.box(m, 0.16, 2.9, 0.16, 7, 7.7, 'swWood', PU); [-0.95, 0, 0.95].forEach(function (x) { k.box(m + x, 0.26, 0.6, 0.08, 7.15, 7.55, 'swBrownC', P0); }); lights(k, m - 1.45, m + 1.45, 7.7, 9.8, 0.14, 3, 9.1, 'swWood', true);
    [-0.9, 0.9].forEach(function (x) { lights(k, m + x - 0.45, m + x + 0.45, 10.7, 12, 0.14, 1, 11.35, 'swFrame'); k.box(m + x, 0.44, 1.1, 0.12, 10.58, 10.7, 'swLime', PU); keys(k, m + x - 0.45, m + x + 0.45, 11.9, 12, 0.42); }); [0.12, l - 0.12].forEach(function (x) { k.lathe(x, 0.45, [[0, 12.0], [0.2, 12.2], [0.2, 12.4], [0, 12.55]], 7, 'swLime'); });   // (heads of lions: only knobs)
    l = V.front(k, W17[0], W17[1]); m = l / 2; shopNear(k, l, 4.6, 'swIron'); lights(k, m - 1.6, m + 1.6, 5.2, 7.5, 0.14, 3, 6.9, 'swWood'); k.box(m, 0.16, 3.2, 0.16, 7.5, 8.3, 'swWood', PU); [-1.05, 0, 1.05].forEach(function (x) { k.box(m + x, 0.26, 0.7, 0.08, 7.65, 8.15, 'swBrownC', P0); }); lights(k, m - 1.6, m + 1.6, 8.3, 10.9, 0.14, 3, 10.2, 'swWood'); [-1.25, 0, 1.25].forEach(function (x) { lights(k, m + x - 0.5, m + x + 0.5, 11.9, 13.1, 0.14, 1, 12.5, 'swFrame'); }); [-0.55, 0.55].forEach(function (x) { lights(k, m + x - 0.4, m + x + 0.4, 14.5, 15.5, 0.14, 1, 15, 'swFrame'); });
    [0.3, l - 0.3].forEach(function (x) { k.lathe(x, 0.42, [[0, 13.2], [0.26, 13.7], [0.17, 13.9], [0.17, 15.9], [0.26, 16], [0.05, 16.5]], 7, 'swLime'); }); k.tube([[m, 16, 0.45], [m, 16.9, 0.45]], 0.05, 4, 'swIron'); [16.2, 16.5].forEach(function (y) { k.tube([[m - 0.35, y + 0.15, 0.45], [m, y, 0.45], [m + 0.35, y + 0.15, 0.45]], 0.035, 4, 'swIron'); });
    l = V.front(k, W19[0], W19[1]); shopNear(k, l, 4.3, 'swRed');
    l = V.front(k, E13[0], E13[1]); m = l / 2; for (i = 0; i < 4; i++) { var x = m + (i - 1.5) * 1.4; lights(k, x - 0.55, x + 0.55, 5.3, 7.9, 0.14, 1, 7.05, 'swFrame', true); lights(k, x - 0.55, x + 0.55, 8.7, 10.6, 0.14, 1, 9.9, 'swFrame', true); } [7.9, 10.6].forEach(function (y) { k.box(m, 0.44, 5.8, 0.1, y, y + 0.28, 'swIron', PU); }); k.at();
  } });

  // 9-11 South William Street: limestone, bays of three lights between tall piers, a slate roof with dormers
  L.add('millLane9', { x: 1046, z: 6190, near: 130, local: true, cut: [[1046, 6194.1, 1]], shell: function (k) {
    var P = L.wound([1033.0, 6192.1, 1037.0, 6180.4, 1058.4, 6187.8, 1054.8, 6199.6]); k.hull(P, 0, 20.4); 
    k.prism(P, 0, 4.6, 'swBay0', { fl: 1 }); k.prism(P, 4.6, 20.4, 'swBay', { fl: 5 }); k.cornice(P, 4.45, [[0, 0], [0.12, 0.1], [0.12, 0.4], [0, 0.5]], 'swLime'); k.cornice(P, 20, [[0, 0], [0.2, 0.15], [0.5, 0.5], [0.55, 0.8], [0, 0.95]], 'swLime'); k.cap(P, 20.8, 'gravel');
    var b = k.on(P, -0.95, -0.32), w = b.w / 2, d = b.d / 2; k.hip([[w + 0.1, d + 0.1, 20.8], [w - 2, d - 2, 24]], 'swSlate'); [[-1, 0], [0, 0], [1, 0]].forEach(function (q) { k.box(q[0] * w * 0.6, d - 1, 2.3, 1.5, 21, 23, 'swLime', P0); k.quad([q[0] * w * 0.6 - 0.95, 21.3, d - 0.2], [q[0] * w * 0.6 + 0.95, 21.3, d - 0.2], [q[0] * w * 0.6 + 0.95, 22.7, d - 0.2], [q[0] * w * 0.6 - 0.95, 22.7, d - 0.2], 'swGlass', P0); });
    [0, 1, 2, 3].forEach(function (i) { var a = [P[(i * 2 + 2) % 8], P[(i * 2 + 3) % 8]], c = [P[i * 2], P[i * 2 + 1]], l = V.front(k, a, c), n = Math.max(1, Math.round((l - 0.8) / 4.1)), j; for (j = 0; j <= n; j++) k.box(0.45 + j * (l - 0.9) / n, 0.12, 0.8, 0.3, 0, 20.2, 'swLime', { plain: true, top: null }); }); k.at();
  }, detail: function (k) { var l = V.front(k, [1037, 6180.4], [1033, 6192.1]), m = l / 2; void m; k.box(l / 2, 0.3, 2.6, 0.4, 0, 4.1, 'swLime', P0); k.face(l / 2 - 1.3, 0.52, l / 2 + 1.3, 0.52, 0, [0, 0, 2.6, 0, 2.6, 4.1, 0, 4.1], [k.arch(1.3, 0.05, 1.7, 2.7, 8, 0.6)], 'swLime', { deep: 0.01, fill: 'swWood', noFoot: true }); for (var i = 0; i < 14; i++) k.lathe(0.5 + i * (l - 1) / 13, 0.55, [[0, 20.2], [0.13, 20.32], [0, 20.5]], 6, 'swLime'); k.at(); } });

  // 21-23: a club of 1928 that plays an old English inn
  var CA = [1028.4, 6214.0], CB = [1018.7, 6226.0];
  L.add('blockClub', { x: 1030, z: 6225, near: 130, local: true, cut: [[1027.7, 6225.6, 1]], shell: function (k) {
    var P = L.wound([1028.4, 6214.0, 1045.5, 6226.3, 1036.0, 6239.4, 1018.7, 6226.0]); k.hull(P, 0, 21); var b = V.front(k, CA, CB), T = -21, pr = [[0, 0], [T, 0], [T, 26.5], [-8, 31.5], [0, 20.8]], x;
    k.at(); k.wall(1045.5, 6226.3, 1036.0, 6239.4, 0, 26.9, 'swClub', { plain: true }); V.front(k, CA, CB);
    [[-0.02, -1], [b + 0.02, 1]].forEach(function (q) { k.poly(pr.map(function (p) { return [q[0], p[1] + (p[1] > 20 ? 0.7 : 0), p[0] + (p[1] > 20 && p[0] === 0 ? 0.3 : 0)]; }), 'swClub', { n: [q[1], 0, 0] }); k.poly(pr.slice(2).map(function (p) { return [q[0] - q[1] * 0.45, p[1] + 0.7, p[0]]; }).concat([[q[0] - q[1] * 0.45, 20, 0], [q[0] - q[1] * 0.45, 24, T]]), 'swClub', { n: [-q[1], 0, 0] }); k.box(q[0] - q[1] * 0.24, 0.15, 0.5, 0.7, 0, 21.6, 'swClub', P0); k.poly([[q[0], 21.55, 0.3], [q[0], 32.2, -8], [q[0] - q[1] * 0.45, 32.2, -8], [q[0] - q[1] * 0.45, 21.55, 0.3]], 'swLime', { n: [0, 0.6, 0.8] }); });
    k.poly([[0, 20.6, 0.35], [b, 20.6, 0.35], [b, 31.5, -8], [0, 31.5, -8]], 'swSlate', { n: [0, 0.6, 0.8] }); k.poly([[0, 31.5, -8], [b, 31.5, -8], [b, 26.5, T], [0, 26.5, T]], 'swSlate', { n: [0, 0.93, -0.36] });
    k.face(0, 0, b, 0, 0, [0, 0, b, 0, b, 20.6, 0, 20.6], [rect(0.9, 3.9, 13.8, 16), rect(0.9, 3.9, 9.8, 11.6), rect(5, 9, 5.8, 8.3), rect(10, 14, 5.8, 8.3), rect(5, 9, 2.4, 4)], 'swClub', { deep: 0.25, fill: 'swGlass', rim: false });
    k.box(9.9, 0.3, 10.2, 0.6, 9.5, 19.6, 'swStucco', { plain: true, under: true }); [[5.6, 9.1], [10.6, 14.4]].forEach(function (q) { [[11, 13.6], [15.8, 18.4]].forEach(function (y) { k.quad([q[0], y[0], 0.63], [q[1], y[0], 0.63], [q[1], y[1], 0.63], [q[0], y[1], 0.63], 'swGlass', P0); }); });
    k.box(b / 2, 0.45, b - 0.5, 0.7, 19.9, 20.6, 'swWood', PU);
    [2.7, 7.7, 12.7].forEach(function (x) { k.box(x, -1.1, 3.4, 2.6, 21.6, 24.2, 'swWood', { plain: true, top: null }); k.quad([x - 1.5, 22, 0.22], [x + 1.5, 22, 0.22], [x + 1.5, 23.8, 0.22], [x - 1.5, 23.8, 0.22], 'swGlass', P0); k.poly([[x - 1.95, 24.15, 0.6], [x + 1.95, 24.15, 0.6], [x + 1.95, 25.4, -3.2], [x - 1.95, 25.4, -3.2]], 'swSlate', { n: [0, 0.95, 0.3] }); });
    // two porches on the street, the left one two floors high
    k.box(2.2, 1.7, 4.4, 3.4, 0, 9.3, 'swClub', { plain: true, top: 'gravel' }); k.box(2.2, 1.7, 4.7, 3.7, 8.6, 9.6, 'swLime', PU); k.solid2(2.2, 1.7, 2.2, 1.7, 0, 9.3); k.quad([0.7, 5.4, 3.43], [3.7, 5.4, 3.43], [3.7, 7.8, 3.43], [0.7, 7.8, 3.43], 'swGlass', P0);
    k.box(12.4, 1.7, 5, 3.4, 0, 4.4, 'swClub', { plain: true, top: null }); k.gable(9.8, 15, 0, 3.7, 4.4, 5.3, 'swSlate', 'swClub', 0.1); k.solid2(12.4, 1.7, 2.5, 1.7, 0, 5); k.solid2(7.2, 3.3, 2.7, 0.15, 0, 1.7); k.box(7.2, 3.3, 5.4, 0.3, 0, 0.4, 'swLime', P0); k.at();
  }, detail: function (k) {
    var b = V.front(k, CA, CB), i, j; lights(k, 0.9, 3.9, 13.8, 16, -0.12, 4, 15.3, 'swWood', true); lights(k, 5, 9, 5.8, 8.3, -0.12, 4, 7.5, 'swWood', true); lights(k, 10, 14, 5.8, 8.3, -0.12, 4, 7.5, 'swWood', true); lights(k, 5, 9, 2.4, 4, -0.12, 4, 0, 'swWood'); lights(k, 0.7, 3.7, 5.4, 7.8, 3.46, 4, 7.1, 'swWood', true); void b;
    [[5.6, 9.1], [10.6, 14.4]].forEach(function (q) { lights(k, q[0], q[1], 11, 13.6, 0.68, 3, 12.8, 'swWood', true); lights(k, q[0], q[1], 15.8, 18.4, 0.68, 3, 17.6, 'swWood', true); });
    [4.9, 5.45, 9.25, 9.85, 10.45, 14.55, 14.95].forEach(function (x) { k.box(x, 0.65, 0.2, 0.12, 9.5, 19.6, 'swWood', P0); }); [9.55, 10.8, 13.8, 15.6, 18.6, 19.4].forEach(function (y) { k.box(9.9, 0.66, 10.2, 0.14, y, y + 0.2, 'swWood', PU); });   // timbers, with curved ones in the panels
    [[5.45, 9.25], [10.45, 14.55]].forEach(function (q) { for (i = 0; i < 4; i++) [[9.75, 10.8], [14, 15.6]].forEach(function (y) { var w = (q[1] - q[0]) / 4, x = q[0] + i * w, c = (y[0] + y[1]) / 2; [[x + 0.1, x + w * 0.42], [x + w - 0.1, x + w * 0.58]].forEach(function (e) { k.tube([[e[0], y[0], 0.68], [e[1], c - 0.15, 0.68], [e[1], c + 0.15, 0.68], [e[0], y[1], 0.68]], 0.07, 4, 'swWood'); }); }); });
    [2.7, 7.7, 12.7].forEach(function (x) { lights(k, x - 1.5, x + 1.5, 22, 23.8, 0.26, 4, 23.2, 'swWood'); }); for (i = 0; i < 9; i++) k.box(5.2 + i * 1.18, 0.35, 0.22, 0.6, 9.05, 9.5, 'swWood', PU);
    [[2.2, 3.42, 1.5, 2.5, 4.4, 4.9], [12.4, 3.42, 2, 2.6, 5, 4.4]].forEach(function (q) { k.face(q[0] - q[4] / 2, q[1], q[0] + q[4] / 2, q[1], 0, [0, 0, q[4], 0, q[4], q[5], 0, q[5]], [k.arch(q[4] / 2, 0.5, q[2], q[3] - 0.7, 8, q[2] / 2)], 'swClub', { off: 0.22, deep: -0.03, fill: 'swWood', noFoot: true }); k.steps(q[0], q[1] + 0.15, q[2] + 1, 0.5, 3, 'swBrownC', 0.32); var R = []; for (j = 0; j <= 8; j++) R.push([q[0] + Math.cos(j * PI / 8) * (q[2] / 2 + 0.15), q[3] - 0.2 + Math.sin(j * PI / 8) * (q[2] / 2 + 0.15), q[1] + 0.25]); k.tube(R, 0.17, 4, 'swLime'); [-1, 1].forEach(function (e) { k.box(q[0] + e * (q[2] / 2 + 0.15), q[1] + 0.27, 0.34, 0.12, 0.5, q[3] - 0.2, 'swLime', P0); k.box(q[0] + e * (q[2] / 2 + 0.65), q[1] + 0.4, 0.2, 0.2, 2.4, 2.85, 'swFrame', PU); }); });
    k.box(7.2, 3.3, 5.4, 0.05, 1.45, 1.5, 'swIron', PU); k.box(7.2, 3.3, 5.4, 0.05, 0.6, 0.65, 'swIron', PU); for (i = 0; i < 28; i++) { k.box(4.6 + i * 0.193, 3.3, 0.03, 0.03, 0.4, 1.7, 'swIron', P0); } for (i = 0; i < 6; i++) k.lathe(5 + i * 0.9, 2 + (i % 2) * 0.5, [[0.1, 0], [0.5, 0.35], [0.35, 0.8], [0, 0.95]], 7, 'dLeaf'); k.at();
  } });

  // the brick plaza where South William Street ends beside the tower's corner, and the ramp behind it
  L.add('swPlaza', { x: 1015, z: 6243, near: 90, local: true, cut: [], shell: function (k) { k.at(); k.cap([1009, 6233.5, 1032, 6246.4, 1028, 6254, 1008, 6246, 996, 6248.5, 1003, 6239.5], 0.17, 'swPave'); k.cap([1011.5, 6227.5, 1033, 6242.6, 1032, 6246.4, 1009, 6233.5], 0.165, 'swAsph'); }, detail: function (k) {
    var i, r = RP.M.rng(85); for (i = 0; i < 5; i++) { var x = 1001 + i * 3.1, z = 6243.6 + (i % 2) * 1.6 - i * 0.3; k.at(x, z, r() * 3); k.lathe(0, 0, [[0.25, 0.18], [0.04, 0.22], [0.04, 0.9], [0.4, 0.92], [0.4, 0.96], [0, 0.96]], 9, 'swIron'); [0, 1, 2].forEach(function (j) { var a = j * PI * 2 / 3, u = Math.sin(a) * 0.8, v = Math.cos(a) * 0.8; k.box(u, v, 0.4, 0.4, 0.58, 0.63, 'swRed', PU); k.box(u * 1.24, v * 1.24, 0.4, 0.05, 0.63, 1.05, 'swRed', { plain: true, yaw: a }); k.box(u, v, 0.3, 0.3, 0.17, 0.58, 'swIron', P0); }); k.solid2(0, 0, 0.4, 0.4, 0, 0.95); }
    [0.15, 0.38, 0.61, 0.84].forEach(function (u) { k.at(1008 + u * 22, 6237.5 + u * 12, -0.5); k.box(0, 0, 2.6, 0.55, 0.17, 0.62, 'granite', P0); k.solid2(0, 0, 1.3, 0.28, 0, 0.62); }); k.at(); } });

  // the electric substation on West Broadway between Leonard and Franklin Streets: brick walls round rows of roofless cells
  L.add('substation', { x: 580, z: 4692, near: 170, local: true, cut: [], shell: function (k) {
    var Q = [561.6, 4661.4, 597.8, 4662.9, 595.6, 4722.6, 559.4, 4721.1], H = 6.5, i, j; k.at(); k.hull(Q, 0, H); k.prism(L.wound(Q), 0, H, 'swBrown', { top: null }); k.cornice(L.wound(Q), H - 0.05, [[0, 0], [0.12, 0.05], [0.12, 0.3], [-0.45, 0.3]], 'swBrownC'); k.at(578.6, 4692, -0.036); k.cap([-17.9, -29.7, 17.9, -29.7, 17.9, 29.7, -17.9, 29.7], 2, 'gravel');
    [-1, 1].forEach(function (q) { k.box(q * 17.8, 0, 0.35, 59.4, 2, H, 'swBrown', P0); k.box(0, q * 29.6, 35.6, 0.35, 2, H, 'swBrown', P0); }); [-19, -8, 2, 17].forEach(function (z) { k.box(0, z, 35.6, 0.4, 2, H - 0.3, 'swBrown', P0); });
    for (i = 0; i < 6; i++) { [-24.4, 23.3].forEach(function (z, q) { var x = -14.8 + i * 5.9; k.box(x - 2.9, z, 0.35, 10.5, 2, H - 0.3, 'swBrown', P0); if (q || i % 2 === 0) { k.box(x, z, 3.2, 5.6, 2, 5.2, 'swGrey', P0); for (j = -1; j < 2; j++) k.lathe(x + j * 0.9, z, [[0.18, 5.2], [0.12, 6.6]], 6, 'swBrownC'); } }); }
    for (i = 0; i < 7; i++) [-13.5, -3, 9.5].forEach(function (z) { k.box(-15 + i * 5, z, 3.4, 4 + (i % 3), 2, 4.2 + (i % 2) * 0.9, 'swGrey', P0); }); k.at();
  }, detail: function (k) {
    k.at(578.6, 4692, -0.036); var i; [[0, 29.85, 0, 36], [0, -29.85, PI, 36], [-18.1, 0, -PI / 2, 59], [18.1, 0, PI / 2, 59]].forEach(function (f, q) { var c = Math.cos(-0.036), s = Math.sin(-0.036), x = 578.6 + f[0] * c + f[1] * s, z = 4692 - f[0] * s + f[1] * c; k.at(x, z, f[2] - 0.036); var n = Math.round(f[3] / 6); for (i = 0; i <= n; i++) k.box((i / n - 0.5) * (f[3] - 0.7), 0.05, 0.7, 0.34, 0, 6.5, 'swBrown', P0); k.box(0, 0.04, f[3], 0.2, 0, 0.7, 'swBrownC', PU); if (q === 3) return; [-1, 0.5].forEach(function (u) { var X = u * 6; k.quad([X - 1.6, 0.1, 0.06], [X + 1.6, 0.1, 0.06], [X + 1.6, 4, 0.06], [X - 1.6, 4, 0.06], 'swGreen', P0); k.box(X, 0.1, 3.7, 0.24, 4, 4.35, 'swBrownC', PU); k.box(X, 0.09, 0.05, 0.05, 0.1, 4, 'swIron', P0); }); }); k.at();
  } });

  // 14 White Street: the seven floors that stand on the old parking lot (corners from the aerial photos of 2023 to 2025, floors from the tax lot; its look, dark metal and brass after cast-iron fronts, is a guess)
  F('wtMetal', '#5c5a55', { rough: 0.5 }); F('wtBrass', '#7a6440', { rough: 0.4 });
  S('wtWall', { kind: 1, tex: 'stucco', wall: '#5c5a55', bay: 2.85, fh: 3.65, w: 2.35, h: 2.85, sill: 0.4, n: 2, dep: 0.35, px: 2, py: 2, mu: '#4a412f', fr: 0.05, bl: 0.35, e: 0.3, jw: 0, jh: 0, rough: 0.5 }); S('wtShop', { kind: 1, tex: 'stucco', wall: '#5c5a55', bay: 5.7, fh: 4.5, w: 5, h: 3.8, sill: 0.3, px: 3, py: 2, mu: '#4a412f', fr: 0.06, dep: 0.5, bl: 0, lit: 2, jw: 0, jh: 0, rough: 0.5 });
  var WT = [604, 4543.6, 606.6, 4543.7, 625.6, 4572.4, 602.8, 4571.4];
  L.add('white14', { x: 611, z: 4562, near: 140, local: true, cut: [], shell: function (k) {
    var P = L.wound(WT); k.at(); k.hull(P, 0, 24); k.prism(P, 0, 4.7, 'wtShop', { top: null }); k.prism(P, 4.7, 22.95, 'wtWall', { top: null }); k.prism(P, 22.95, 24, 'wtMetal', { top: null }); k.cap(P, 23.2, 'gravel');
    k.cornice(P, 23.4, [[0, 0], [0.35, 0.12], [0.35, 0.4], [0.6, 0.55], [0.6, 0.75], [0, 0.75]], 'wtMetal'); k.cornice(P, 4.35, [[0, 0], [0.3, 0.1], [0.3, 0.45], [0, 0.5]], 'wtBrass'); k.box(607.5, 4564, 5, 7, 23.2, 26.4, 'wtMetal', { plain: true });
  }, detail: function (k) {
    [[[602.8, 4571.4], [625.6, 4572.4]], [[625.6, 4572.4], [606.6, 4543.7]]].forEach(function (e) {
      var l = V.front(k, e[0], e[1]), n = Math.round(l / 2.85), g = l / n, i, f; for (i = 0; i <= n; i++) { var big = i % 2 === 0; k.box(i * g, 0.1, big ? 0.42 : 0.2, 0.3, big ? 0 : 4.85, 23.4, 'wtMetal', P0); }
      for (f = 0; f < 5; f++) k.box(l / 2, 0.14, l, 0.3, 8.1 + f * 3.65, 8.4 + f * 3.65, 'wtMetal', PU); for (f = 0; f < 5; f++) for (i = 0; i < n; i++) k.box((i + 0.5) * g, 0.02, g - 0.5, 0.1, 5.15 + f * 3.65, 5.3 + f * 3.65, 'wtBrass', PU);
    }); k.at();
  } });

  // the green kiosk with a two-tier copper roof in the brick court beside 10 Liberty Street (open street photo of 2025; its place from the aerial photo of 2022)
  F('kiGreen', '#7d9384'); F('kiDark', '#3d5648'); F('kiCream', '#a59d88'); F('kiRoof', '#7f9a8d', { rough: 0.6 }); F('kiRose', '#b39a98', { rough: 0.95 }); F('kiLit', '#6d6047', { rough: 0.5 });
  function ring8(r, x, z) { var o = [], i; for (i = 0; i < 8; i++) { var a = (i + 0.5) * PI / 4; o.push((x || 0) + Math.sin(a) * r, (z || 0) + Math.cos(a) * r); } return o; }
  var KX = 1033, KZ = 5847;
  L.add('libertyKiosk', { x: KX, z: KZ, near: 90, local: true, cut: [], shell: function (k) {
    k.at(); k.cap(ring8(6.2, KX, KZ), 0.17, 'swPave'); k.at(KX, KZ, 0, 0.15);
    k.prism(ring8(2.25), 0, 0.55, 'kiDark', { top: null }); k.prism(ring8(2.15), 0.55, 3.15, 'kiGreen', { top: null }); k.prism(ring8(1.15), 3.9, 4.45, 'kiDark', { top: null });
    [[2.75, 3.1, 1.2, 4], [1.45, 4.4, 0.05, 5]].forEach(function (r) { var a = ring8(r[0]), b = ring8(r[2]), i; for (i = 0; i < 8; i++) { var j = (i + 1) % 8; k.quad([a[j * 2], r[1], a[j * 2 + 1]], [a[i * 2], r[1], a[i * 2 + 1]], [b[i * 2], r[3], b[i * 2 + 1]], [b[j * 2], r[3], b[j * 2 + 1]], 'kiRoof', P0); k.quad([a[i * 2], r[1], a[i * 2 + 1]], [a[j * 2], r[1], a[j * 2 + 1]], [b[j * 2], r[3], b[j * 2 + 1]], [b[i * 2], r[3], b[i * 2 + 1]], 'kiRoof', P0); } }); k.at(0, 0, 0); k.solid2(KX, KZ, 2.1, 2.1, 0, 4.8); k.at();
  }, detail: function (k) {
    var i, j, r = RP.M.rng(47); k.flood = ['#ffe2b0', 0.5, 0.6, 0, 4];
    for (i = 0; i < 8; i++) { var a = i * PI / 4, z = 2.15 * Math.cos(PI / 8); k.at(KX + Math.sin(a) * z, KZ + Math.cos(a) * z, a, 0.15);
      [-0.78, 0.78].forEach(function (x) { k.box(x, 0.02, 0.14, 0.1, 0.55, 3.15, 'kiDark', P0); }); k.box(0, 0.03, 1.6, 0.1, 2.68, 2.8, 'kiDark', PU); k.box(0, 0.04, 1.6, 0.14, 0.55, 0.68, 'kiDark', PU);
      if (i % 2 === 0) { k.quad([-0.62, 1.2, 0.03], [0.62, 1.2, 0.03], [0.62, 2.6, 0.03], [-0.62, 2.6, 0.03], 'kiLit', P0); [-0.62, 0, 0.62].forEach(function (x) { k.box(x, 0.06, 0.06, 0.06, 1.2, 2.6, 'kiDark', P0); }); k.box(0, 0.14, 1.4, 0.34, 1.1, 1.18, 'kiDark', PU); k.quad([-0.62, 0.75, 0.03], [0.62, 0.75, 0.03], [0.62, 1.05, 0.03], [-0.62, 1.05, 0.03], 'kiCream', P0); }
      else { k.quad([-0.6, 0.8, 0.03], [0.6, 0.8, 0.03], [0.6, 2.6, 0.03], [-0.6, 2.6, 0.03], 'kiCream', P0); if (i === 1 || i === 7) { k.letters('COURT', 0, 2.2, 0.05, 0.2, 'kiDark'); k.letters('COFFEE', 0, 1.9, 0.05, 0.2, 'kiDark'); } }
      for (j = 0; j < 20; j++) { var h = 0.6 + j * 0.13, w = 0.05 + r() * 0.07; k.lathe(-0.85 + (r() - 0.5) * 0.4, 0.08 + r() * 0.12, [[0, h], [w, h + w], [0, h + w * 2]], 5, j % 3 === 2 ? 'dLeaf' : 'kiRose'); }   // blossom round the posts
      k.tube([[1.13 * 0.93, 2.97, 0.52], [0.5, 3.86, -0.92]], 0.03, 3, 'kiRoof'); k.tube([[0, 2.97, 0.56], [0, 3.86, -0.86]], 0.02, 3, 'kiRoof'); }
    [[-3.9, 1], [-4.2, -1.6], [3.6, 2.6]].forEach(function (t) { k.at(KX + t[0], KZ + t[1], t[0], 0.17); k.lathe(0, 0, [[0.22, 0], [0.03, 0.05], [0.03, 0.7], [0.35, 0.72], [0, 0.74]], 9, 'kiDark'); [0.7, -0.7].forEach(function (z) { k.box(0, z, 0.38, 0.38, 0.42, 0.46, 'kiDark', PU); k.box(0, z * 1.26, 0.38, 0.03, 0.46, 0.85, 'kiDark', P0); [-0.16, 0.16].forEach(function (x) { k.box(x, z, 0.03, 0.34, 0, 0.42, 'kiDark', P0); }); }); k.solid2(0, 0, 0.35, 0.35, 0, 0.75); }); k.flood = null; k.at();
  } });
  // ------------------------------------------------------------------ 21 South William Street (1928): dark burnt brick, wine-red casements, a chimney breast and iron balconies over the alley (Commons photos of 2022 and 2009; its other side is blockClub above)
  (function () {
    var PL = P0;
    S('swWine', { kind: 0, tex: 'stucco', wall: '#5e343c', rough: 0.6 }); 
    function win(k, x, y, w, h, n, far) {   // n lights beside one another
      if (!far) { k.quad([x - w / 2, y, 0.06], [x + w / 2, y, 0.06], [x + w / 2, y + h, 0.06], [x - w / 2, y + h, 0.06], 'winBig'); k.box(x, 0.08, w + 0.3, 0.18, y - 0.18, y, 'swLime', PL); return; }
      for (var i = 0; i <= n; i++) k.box(x - w / 2 + i * w / n, 0.06, 0.09, 0.08, y, y + h, 'swWine', PL); [0, h > 2 ? h * 0.68 : h * 0.5, h].forEach(function (t) { k.box(x, 0.06, w + 0.09, 0.08, y + t - 0.045, y + t + 0.045, 'swWine', PL); });
    }
    function balcony(k, x, y) { k.box(x, 0.5, 2.2, 0.9, y - 0.1, y, 'swIron', { plain: true, under: true }); [0.95, 0.5].forEach(function (t) { k.box(x, 0.93, 2.2, 0.05, y + t, y + t + 0.05, 'swIron', PL); [-1.08, 1.08].forEach(function (q) { k.box(x + q, 0.5, 0.05, 0.9, y + t, y + t + 0.05, 'swIron', PL); }); }); for (var i = 0; i <= 10; i++) k.box(x - 1.08 + i * 0.216, 0.93, 0.025, 0.025, y, y + 1, 'swIron', PL); }
    function fronts(k, far) {
      var w = 16.18, f, y; V.front(k, [1040.75, 6232.85], [1045.5, 6226.3]);   // Stone Street
      [[-0.22, 3.9], [0.22, 3.9]].forEach(function (a) { win(k, a[0] * w, 5.2, a[1], 2.3, 4, far); win(k, a[0] * w, 8.9, a[1], 2.1, 4, far); });
      for (f = 0; f < 4; f++) { y = 12.7 + f * 3.35; [-0.32, 0.08, 0.35].forEach(function (u) { win(k, u * w, y, 1.7, 1.75, 2, far); }); win(k, -0.12 * w, y, 0.7, 1.2, 1, far); }
      if (!far) { k.box(-0.2 * w, 0.2, 2.6, 0.4, 0, 3.3, 'swLime', PL); k.quad([-0.2 * w - 0.7, 0.05, 0.42], [-0.2 * w + 0.7, 0.05, 0.42], [-0.2 * w + 0.7, 2.6, 0.42], [-0.2 * w - 0.7, 2.6, 0.42], 'door'); k.poly([[-0.2 * w - 1.5, 3.3, 0.45], [-0.2 * w + 1.5, 3.3, 0.45], [-0.2 * w, 4.2, 0.45]], 'swLime'); k.box(0.24 * w, 0.1, 5.6, 0.2, 3.35, 3.95, 'swIron', PL); k.letters('THE CLINKER', 0.24 * w, 3.45, 0.22, 0.36, 'swLime', { r: 0.4 }); }
      [0.1, 0.24, 0.38].forEach(function (u) { win(k, u * w, 0.6, 1.8, 2.5, 2, far); });
      w = 21; V.front(k, [1026.87, 6232.6], [1035.04, 6239.2]);   // the alley
      if (!far) { k.box(0.02 * w, 0.35, 1.7, 0.7, 3.4, 28.6, 'swClub'); k.box(0.02 * w, 0.35, 1.9, 0.9, 3.1, 3.4, 'swLime', { plain: true, under: true }); }
      [1.1, 5.2, 8.9].forEach(function (q) { win(k, 0.37 * w, q, 2.6, 2.1, 3, far); win(k, -0.27 * w, q, 1.5, 1.8, 2, far); win(k, -0.42 * w, q, 0.9, 1.6, 1, far); win(k, 0.16 * w, q, 0.7, 1.2, 1, far); });
      for (f = 0; f < 4; f++) { y = 12.4 + f * 3.35; [0.33, -0.2].forEach(function (u) { win(k, u * w, y, 1.4, 2.2, 2, far); if (far) balcony(k, u * w, y); }); [0.16, -0.1, -0.4].forEach(function (u) { if (f < 3 || u > -0.3) win(k, u * w, y + 0.5, 0.75, 1.3, 1, far); }); }
      k.at();
    }
L.add('blockClubBack', { x: 1033, z: 6231, near: 110, local: true, shell: function (k) { fronts(k, false); }, detail: [function (k) { fronts(k, true); }] });
  })();
})();
