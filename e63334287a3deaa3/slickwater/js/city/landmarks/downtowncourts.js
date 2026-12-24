/*
 * The public buildings north of Foley Square that everyone called for jury duty walks past. Shapes from the City's roofs and the laser scan of 2017 (tools/landmarks/plans.py), window rhythm
 * and colours from the government's aerial photos (tools/photos/air.py): 80 Centre Street (1930), pale granite with tall dark bays between piers, seven on its short slanting end; 125 Worth
 * Street (1935), eight broad strips of windows a side and an open court to Leonard Street; 111 Centre Street (1960), a cube of limestone whose long sides are blank but for one strip at the
 * south end; the Family Court on Lafayette Street, pale panels cut by a deep slot, a corner sliced off its top. What the photos don't show (doors, the street floors, the fronts to the north
 * and south of 111) is our own reading.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, D = L.D, PU = { plain: true, under: true };
  L.plans({
    center80: { c: [1152.3, 4794.2], l: [[0,29.8,[-581,231,612,293,622,106,372,-232,-555,-279],[-24,50,7,50,15,-72,279,-59,370,63,337,100,-24,82],[-392,-72,-196,-77,-203,64,-398,55]],[29.8,35.8,[-567,207,588,266,597,106,365,-208,-543,-255],[-24,50,7,50,15,-72,279,-59,370,63,337,100,-24,82],[-392,-72,-196,-77,-203,64,-398,55]],[35.8,43.5,[-140,140,-25,143,-24,50,-15,-36,-10,-135,-134,-141]]] },
    worth125: { c: [1035.1, 4779.8], l: [[0,11,[-322,326,301,358,329,-180,-294,-213]],[11,20.8,[-322,326,301,358,329,-180,-294,-213],[-83,97,-75,-47,63,-40,65,-62,89,-61,80,106]],[20.8,31.9,[-322,326,301,358,329,-180,96,-192,80,105,-82,97,-70,-201,-294,-213]],[31.9,43.4,[-309,315,281,346,307,-150,115,-160,80,105,-82,97,-72,-182,-282,-193]],[43.4,54.6,[-109,228,93,239,100,107,-102,96]]] },
    centre111: { c: [1039.5, 4643.8], l: [[0,50.5,[-269,236,245,267,282,-329,-233,-361]],[50.5,56.6,[-219,200,190,225,218,-235,-191,-260]],[56.6,62.5,[-73,107,57,114,62,24,-67,16]]] },
    familyCourt: { c: [951.6, 4710.4], l: [[0,38,[-272,276,257,310,297,-292,-232,-327]],[38,47.2,[-272,276,-36,291,275,42,297,-292,-232,-327]],[47.2,53.4,[-223,200,-52,211,157,19,188,5,204,-248,-192,-274]]] }
  });
  function T(id, wall, o, tex) { S(id, Object.assign({ kind: 1, tex: tex || 'stone', wall: wall, mu: '#3d3f3f', n: 1, dep: 0.35, px: 1, py: 2, fr: 0.06, jw: 0, jh: 1.1, rough: 0.85, bl: 0.35, e: 0.8, bay: 3, fh: 3.8, w: 1.5, h: 2.1, sill: 0.8 }, o)); }
  function F(id, wall, o, tex) { S(id, Object.assign({ kind: 0, tex: tex || 'stone', wall: wall, jw: 1.6, jh: 0.8, rough: 0.85 }, o)); }
  T('fcBay', '#bdb8a8', { bay: 5.9, w: 3, h: 2.9, sill: 0.45, span: 1, sp: '#5a5b57', n: 2, dep: 0.6 }); T('fcLow', '#bdb8a8', { bay: 5.9, w: 3, h: 3, sill: 1, n: 2, dep: 0.5 }); T('fcTop', '#bdb8a8', { bay: 2.95, w: 1.4, h: 2 }); F('fcP', '#c3beae'); F('fcG', '#8f8a80', { rough: 0.6 });
  T('fcStrip', '#c6c0ab', { bay: 6.6, w: 4.3, h: 2.7, sill: 0.5, span: 1, sp: '#6f6c5f', n: 3, dep: 0.45 }); T('fcSet', '#c6c0ab', { bay: 3.3, w: 1.6, h: 2.2 }); F('fcQ', '#cbc5b1'); F('fcBr', '#6b5535', { rough: 0.4, metal: 0.4, jw: 0, jh: 0 }, 'stucco');
  F('fcL', '#d2cbb8', { jw: 1.5, jh: 1.05 }); T('fcRib', '#8b897f', { bay: 1.5, w: 1.38, h: 2.3, sill: 0.75, dep: 0.12, bl: 0.5, e: 0.1, mu: '#8d9190' }); T('fcLob', '#6f6e68', { bay: 4.3, fh: 5.6, w: 3.9, h: 5, sill: 0.1, n: 3, py: 1, bl: 0, lit: 3, e: 0.3 });
  T('fcFam', '#cfcdc0', { bay: 3, w: 1.9, h: 1.1, sill: 1.6, dep: 0.12, gl: '#cfdad6', mu: '#a7aaa4', fr: 0.04 }); F('fcFP', '#cfcdc0', { jw: 1.5, jh: 1.9 }); T('fcSlot', '#7e8583', { bay: 1.6, w: 1.5, h: 3.2, sill: 0.3, dep: 0.1, bl: 0.2, e: 0.05, mu: '#59605f' }); F('fcDk', '#3b3f40', { rough: 0.4 }, 'stucco');
  function closed(k, H, y0, y1, s) { H.forEach(function (h) { h = L.wound(h); for (var q = 0; q < h.length; q += 2) { var r = (q + 2) % h.length; k.wall(h[r], h[r + 1], h[q], h[q + 1], y0, y1, s, { e: 0.6 }); } }); }
  function strip(k, x0, x1, y0, y1, s, o) { k.wall(x1, 0, x0, 0, y0, y1, s, o); }   // a piece of a front, in the front's own metres
  function door(k, x, w, h, y, frame) { k.box(x, 0.3, w + 1.6, 0.6, y, y + h + 1.2, frame, PU); k.quad([x - w / 2, y, 0.63], [x + w / 2, y, 0.63], [x + w / 2, y + h, 0.63], [x - w / 2, y + h, 0.63], 'winBig'); [-1, 0, 1].forEach(function (i) { k.box(x + i * w / 3 * 0.98, 0.66, 0.12, 0.1, y, y + h, 'fcBr', PU); }); k.box(x, 0.68, w, 0.12, y + 2.5, y + 2.8, 'fcBr', PU); }
  function lamp(k, x, y) { k.lathe(x, 0.9, [[0.12, y], [0.3, y + 0.9], [0.45, y + 1.5], [0.4, y + 1.6]], 8, 'fcBr'); k.lathe(x, 0.9, [[0.36, y + 1.6], [0.3, y + 2.2], [0, y + 2.5]], 8, 'winBig'); }

  L.town('center80', { local: true, near: 150, shell: function (k) {
    var l = D.center80.l, P = l[0][2], H = l[0].slice(3), A = l[1]; k.flood = ['#fff0d6', 0.45, 0.3, 0, 30]; k.hull(P, 0, 35.8);
    k.prism(P, 0, 1.5, 'fcG'); k.prism(P, 1.5, 9.4, 'fcLow', { fl: 2 }); k.prism(P, 9.4, 28, 'fcBay', { fl: 5 }); k.prism(P, 28, 29.8, 'fcP'); k.cornice(P, 9, [[0, 0], [0.3, 0.1], [0.3, 0.6], [0, 0.7]], 'fcP'); k.cornice(P, 28.6, [[0, 0], [0.35, 0.2], [0.35, 1.1], [0, 1.2]], 'fcP');
    k.cap(P, 29.8, 'gravel', { holes: [L.wound(A[2])] }); k.prism(A[2], 29.8, 34.6, 'fcTop', { fl: 1 }); k.prism(A[2], 34.6, 36.6, 'fcP'); k.cap(A[2], 35.8, 'gravel', { holes: H }); closed(k, H, 4, 35.8, 'fcTop'); H.forEach(function (h) { k.cap(h, 4, 'gravel'); });
    k.prism(l[2][2], 35.8, 43.5, 'fcP', { top: 'gravel' }); k.flood = null;
  }, detail: function (k) {
    var P = D.center80.l[0][2]; [[-1, 0], [0, 1]].forEach(function (d) { var w = k.side(P, d[0], d[1]), x = d[0] ? 0 : -w / 2 + w * 0.5; [-5.9, 0, 5.9].forEach(function (q) { door(k, x + q, 2.8, 5.4, 0.45, 'fcG'); }); k.box(x, 1.5, 19, 3, 0, 0.45, 'granite', { plain: true }); L.walkSteps(k, x, 3, 9.5, 0.45, 0.8); k.steps(x, 3, 19, 0.45, 3, 'granite', 0.3); [-9.6, 9.6].forEach(function (q) { lamp(k, x + q, 1.6); }); }); k.at();
  } });

  L.town('worth125', { local: true, near: 150, shell: function (k) {
    var l = D.worth125.l, P = l[0][2], U = l[2][2], A = l[3][2], out = function (i, a, b, c, d) { return Math.hypot(c - a, d - b) > 40 ? null : { s: 'fcSet' }; }; k.flood = ['#fff0d6', 0.45, 0.3, 0, 32]; k.hull(P, 0, 11); k.hull(U, 11, 43.4);
    k.prism(P, 0, 6.6, 'fcQ'); k.prism(P, 6.6, 10.4, 'fcStrip', { fl: 1 }); k.prism(P, 10.4, 11, 'fcQ'); k.cap(P, 11, 'gravel'); k.cornice(P, 6, [[0, 0], [0.3, 0.1], [0.3, 0.6], [0, 0.7]], 'fcQ');
    k.prism(U, 11, 28.2, 'fcStrip', { fl: 4, each: out }); k.prism(U, 28.2, 31.9, 'fcSet', { fl: 1 }); k.cornice(U, 28, [[0, 0], [0.25, 0.1], [0.25, 0.5], [0, 0.6]], 'fcQ'); k.parapet(U, 31.9, 1, 'fcQ', 0.4); k.cap(U, 31.9, 'gravel');
    k.prism(A, 31.9, 42.4, 'fcSet', { fl: 3 }); k.prism(A, 42.4, 44.2, 'fcQ'); k.cap(A, 43.4, 'gravel'); k.prism(l[4][2], 43.4, 54.6, 'fcQ', { top: 'gravel' }); k.flood = null;
  }, detail: function (k) {
    var P = D.worth125.l[0][2], N = [['HIPPOCRATES', 'HARVEY', 'JENNER', 'PASTEUR', 'LISTER'], ['GALEN', 'KOCH', 'NIGHTINGALE', 'REED']];
    [[0, 1], [1, 0], [-1, 0]].forEach(function (d, j) {   // tall windows behind bronze at the street; healers' names cut into the stone over them
      var w = k.side(P, d[0], d[1]), n = 8, b = w / n, i, a = N[j ? 1 : 0]; for (i = 0; i < n; i++) { var x = (i + 0.5) * b - w / 2; if (!j && (i === 3 || i === 4)) { door(k, x, 3, 4.6, 0, 'fcG'); lamp(k, x + (i === 3 ? -2.9 : 2.9), 1.7); continue; } k.box(x, 0.1, 3.5, 0.2, 1.2, 5.3, 'fcBr', PU); k.quad([x - 1.6, 1.35, 0.22], [x + 1.6, 1.35, 0.22], [x + 1.6, 5.15, 0.22], [x - 1.6, 5.15, 0.22], 'winBig'); [-0.55, 0.55].forEach(function (q) { k.box(x + q, 0.24, 0.1, 0.08, 1.35, 5.15, 'fcBr', PU); }); }
      a.forEach(function (t, i) { k.letters(t, ((i + 0.5) / a.length - 0.5) * w * 0.94, 28.95, 0.3, 0.1, 'fcG'); }); k.box(0, 0.06, w, 0.12, 0, 0.9, 'fcG', PU);
    }); k.at();
  } });

  L.town('centre111', { local: true, near: 150, shell: function (k) {
    var l = D.centre111.l, P = l[0][2], q = 13.6; k.flood = ['#fff0d6', 0.35, 0.3, 0, 50]; k.hull(P, 0, 50.5);
    [[1, 0, -1], [-1, 0, 1]].forEach(function (d) { var w = k.side(P, d[0], d[1]) / 2, a = d[2] < 0 ? -w : w - q, b = a + q; strip(k, a, b, 6, 49.2, 'fcRib', { fl: 12 }); strip(k, a, b, 49.2, 50.5, 'fcL'); if (d[2] < 0) strip(k, b, w, 6, 50.5, 'fcL'); else strip(k, -w, a, 6, 50.5, 'fcL'); strip(k, -w, w, 0, 6, 'fcLob', { fl: 1 }); });
    [1, -1].forEach(function (z) { var w = k.side(P, 0, z) / 2; strip(k, -w, w, 0, 6, 'fcLob', { fl: 1 }); strip(k, -w, -w + 2, 6, 50.5, 'fcL'); strip(k, w - 2, w, 6, 50.5, 'fcL'); strip(k, -w + 2, w - 2, 6, 49.2, 'fcRib', { fl: 12 }); strip(k, -w + 2, w - 2, 49.2, 50.5, 'fcL'); });
    k.at(); k.cornice(P, 5.7, [[0, 0], [0.5, 0], [0.5, 0.6], [0, 0.6]], 'fcL'); k.parapet(P, 50.5, 0.9, 'fcL', 0.4); k.cap(P, 50.5, 'gravel'); k.prism(l[1][2], 50.5, 56.6, 'fcL', { top: 'gravel' }); k.prism(l[2][2], 56.6, 62.5, 'fcDk', { top: 'gravel' }); k.flood = null;
  }, detail: function (k) {
    var P = D.centre111.l[0][2], w = k.side(P, 1, 0) / 2; k.box(0, 1.7, 15, 3.6, 4.2, 4.7, 'fcL', { plain: true, under: true }); [-6.6, 6.6].forEach(function (x) { k.box(x, 3, 0.5, 0.5, 0, 4.2, 'fcL', PU); k.solid2(x, 3, 0.25, 0.25, 0, 4.2); }); k.letters('CIVIL COURT', 0, 6.9, 0.05, 1, 'fcDk'); k.letters('111', w - 4, 6.9, 0.05, 1, 'fcDk'); k.at();
  } });

  // the slot in the Family Court's front to Lafayette Street, given as corners put into the wall that looks east: a and b along it (uptown is plus), d deep
  function slot(P, a, b, d) {
    P = L.wound(P); var n = P.length / 2, i, best = 0, m = -1; for (i = 0; i < n; i++) { var j = (i + 1) % n, dz = P[j * 2 + 1] - P[i * 2 + 1]; if (P[i * 2] + P[j * 2] > 2 * D.familyCourt.c[0] + 40 && Math.abs(dz) > m) { m = Math.abs(dz); best = i; } }
    var f = L.wallOf(D.familyCourt.l[0][2], 1, 0.05), s = Math.sin(f.yaw), c = Math.cos(f.yaw), at = function (x, z) { return [f.x + x * c + z * s, f.z - x * s + z * c]; }, q = [at(a, 0), at(a, -d), at(b, -d), at(b, 0)], e = P.slice(best * 2, best * 2 + 2), far = Math.hypot(e[0] - q[0][0], e[1] - q[0][1]) > Math.hypot(e[0] - q[3][0], e[1] - q[3][1]); if (far) q.reverse();
    return P.slice(0, best * 2 + 2).concat([].concat.apply([], q), P.slice(best * 2 + 2));
  }
  L.town('familyCourt', { local: true, near: 150, shell: function (k) {
    var l = D.familyCourt.l, P = l[0][2], U = l[1][2], P1 = slot(P, -7, 7, 3), P2 = slot(P, -3.2, 3.4, 4.5), U2 = slot(U, -3.2, 3.4, 4.5), W = function (i, a, b, c, d) { var n = Math.hypot(c - a, d - b); return n < 16 ? { s: n < 8 ? 'fcSlot' : 'fcRib', e: 0.05 } : null; };
    k.flood = ['#f4f1e6', 0.4, 0.3, 0, 46]; k.hull(P, 0, 47.2); k.prism(P, 0, 6, 'fcLob', { fl: 1 }); k.prism(P, 6, 14, 'fcFam', { fl: 2 }); k.cap(P, 14, 'fcFP'); k.prism(P1, 14, 18.4, 'fcFam', { fl: 1, each: W }); k.cap(P, 18.4, 'fcFP', { down: true });
    k.prism(P2, 18.4, 38, 'fcFam', { fl: 5, each: W }); k.cap(P, 18.4, 'fcFP'); k.cap(P2, 38, 'gravel'); k.prism(U2, 38, 46, 'fcFam', { fl: 2, each: function (i, a, b, c, d) { var n = Math.hypot(c - a, d - b); return n < 8 ? { s: 'fcSlot', e: 0.05 } : Math.abs((c - a) * (d - b)) > 60 ? { s: 'fcSlot', fl: 2 } : n > 20 && n < 30 && a + c > 1935 ? { s: 'fcFP' } : null; } });
    k.prism(U2, 46, 48.2, 'fcFP'); k.cap(U2, 47.2, 'gravel'); k.prism(l[2][2], 47.2, 53.4, 'fcFP', { top: 'gravel' }); k.flood = null;
  }, detail: function (k) {
    var P = D.familyCourt.l[0][2], w = k.side(P, 1, 0.05) / 2, i; for (i = 0; i < 5; i++) { var x = 6 + (i + 0.5) * (w - 7) / 5; k.box(x, 0.02, 2.2, 0.1, 40.2, 42.4, 'fcDk', PU); }
    for (i = 0; i < 7; i++) k.box(-w + 1.2 + i * 3.6, 0.35, 0.9, 0.7, 0, 5.6, 'fcFP', PU); k.box(0, 1.6, 15, 3.4, 4.6, 5.1, 'fcDk', { plain: true, under: true }); k.letters('FAMILY COURT', 0, 5.2, 3.2, 0.75, 'fcDk'); k.at();
  } });
})();
