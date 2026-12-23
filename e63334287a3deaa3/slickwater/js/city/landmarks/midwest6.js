/*
 * Rockefeller Center's other blocks: the International Building with its court on Fifth Avenue (1935), the tower at the top of the Plaza (75,
 * 1947) and the one on Sixth Avenue at 48th Street (1230, 1939). Outlines: the City's tiles (tools/landmarks/plans.py); what they look like:
 * the Commission's report LP-1446. The sculptures there are younger than 1930 and are not copied: the court holds a sphere of rings of our own.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI;
  S('ro', { kind: 1, bay: 2.75, fh: 3.62, w: 1.35, h: 1.95, sill: 0.8, n: 1, mw: 0.08, dep: 0.3, px: 1, py: 2, span: 1, tex: 'stone', wall: '#c6baa3', sp: '#7d7a74', mu: '#55585a', bl: 0.45, e: 0.9, jh: 0.75, rough: 0.8 });
  S('roP', { kind: 0, jw: 1.6 }, 'ro'); S('roShop', { bay: 4.4, fh: 5.6, w: 3.4, h: 4.2, sill: 0.4, n: 2, mw: 0.1, span: 0, dep: 0.4, fr: 0.08, mu: '#8a6a3c', bl: 0, lit: 3 }, 'ro');
  S('roLobby', { kind: 1, bay: 2.2, fh: 5, w: 2.05, h: 4.8, sill: 0.1, n: 1, mw: 0.08, dep: 0.15, fr: 0.05, span: 0, tex: 'stucco', wall: '#8a6a3c', mu: '#8a6a3c', metal: 0.6, rough: 0.4, bl: 0, lit: 2, e: 0 });
  S('roBronze', { kind: 0, tex: 'stucco', wall: '#7c5f36', metal: 0.7, rough: 0.4, grit: 0.4 }); S('roGran', { kind: 0, tex: 'stone', wall: '#4d4b4a', jw: 1.2, jh: 1.2, rough: 0.4 }); S('roVerd', { kind: 0, tex: 'stucco', wall: '#4c6b5e', metal: 0.4, rough: 0.55 });

  function turn(P, c) { var Q = [], i; for (i = 0; i < P.length; i += 2) Q.push(c[0] + P[i] / 10, c[1] + P[i + 1] / 10); return L.wound(Q); }
  function mass(k, c, lv, shop) {   // shops as high as the first six metres, then piers from bottom to top
    lv.forEach(function (l, i) { var P = turn(l[2], c), y0 = l[0]; if (!i && shop) { k.prism(P, 0, 6, shop, { fl: 1, e: 1 }); y0 = 6; } k.prism(P, y0, l[1], 'ro', { t: 1.3 }); k.cap(P, l[1], 'gravel'); k.parapet(P, l[1], 1, 'roP'); });
  }
  // the leaf points that end every pier under the sky; stand at the middle of a front
  function crest(k, w, y) { var n = Math.round(w / 2.75), i; for (i = 0; i <= n; i++) { var u = (i / n - 0.5) * w; k.poly([[u - 0.55, y - 1.1, 0.16], [u + 0.55, y - 1.1, 0.16], [u + 0.55, y + 0.9, 0.16], [u, y + 1.35, 0.16], [u - 0.55, y + 0.9, 0.16]], 'roP', { n: [0, 0, 1] }); } }

  // ------------------------------------------------------------------ the International Building: two low wings on Fifth, a court between them, the slab behind
  var IB = [527.9, -444.2];
  L.add('internationalBuilding', {
    x: 527.9, z: -444.2, near: 230, high: 60, cut: [[527.9, -444.2, 3]],
    shell: function (k) {
      mass(k, IB, [[0, 18.8, [-542,-206,-542,209,-314,208,-312,259,-213,259,-212,304,391,303,391,94,162,94,162,-88,391,-90,391,-299,-220,-298,-221,-252,-317,-251,-318,-206]], [18.8, 28.3, [-542,-206,-542,209,-314,208,-312,259,-184,258,-183,275,391,269,391,123,162,114,161,68,124,67,124,-68,159,-69,160,-113,391,-121,391,-267,-182,-274,-183,-252,-317,-251,-318,-206]],
        [28.3, 36, [-542,-206,-542,209,-295,208,-294,168,34,168,34,108,124,108,124,-106,34,-106,33,-164,-284,-163,-285,-206]], [36, 61.4, [-542,-163,-542,209,-295,208,-294,168,34,168,34,108,124,108,124,-106,34,-106,33,-164]]], 'roShop');
      k.flood = ['#fff0d8', 0.4, 0.08, 62, 157]; mass(k, IB, [[61.4, 115.2, [-542,-163,-542,169,34,168,34,108,124,108,124,-106,-38,-105,-40,-164]], [115.2, 145.4, [-542,-163,-542,169,-123,168,-121,108,124,108,124,-106,-120,-105,-122,-164]], [145.4, 156.4, [-542,-105,-542,109,124,108,124,-106]]]); k.flood = null;
      // the porch at the back of the court: four square piers, four floors high, under a plain wall
      k.at(553.9, -443.9, PI / 2); k.box(0, -4.8, 18.2, 9.6, 16.2, 18.8, 'roP', { plain: true, under: true }); [-7.8, -2.7, 2.7, 7.8].forEach(function (u) { k.box(u, -0.7, 1.5, 1.4, 0, 16.2, 'roP', { plain: true }); }); k.at();
      k.solid(527.9, -459.9, 39, 14, 0, 28); k.solid(527.9, -424.4, 39, 10.6, 0, 28); k.solid(508.9, -444.2, 35, 20, 0, 150); [-7.8, -2.7, 2.7, 7.8].forEach(function (u) { k.solid(553.2, -443.9 - u, 0.7, 0.75, 0, 16); });
    },
    detail: function (k) {
      var i, j; k.at(544.3, -443.9, PI / 2); k.wall(9, 0, -9, 0, 0, 15, 'roLobby', { n: 8, fl: 3, e: 0 }); k.box(0, 0.3, 18, 0.6, 4.2, 4.6, 'roBronze', { plain: true, under: true }); [-3.3, 0, 3.3].forEach(function (u) { k.box(u, 0.3, 2.4, 0.5, 0, 4.2, 'roBronze', { plain: true }); k.quad([u - 1, 0.1, 0.58], [u + 1, 0.1, 0.58], [u + 1, 3.6, 0.58], [u - 1, 3.6, 0.58], 'winBig'); });
      // the wings' fronts on the avenue: a crown of leaf points, a carved frame over each door
      [[-461.5, 20], [-424.1, 20]].forEach(function (q) { k.at(567, q[0] - 0.2, PI / 2); crest(k, 17, 28); k.box(0, 0.3, 5.6, 0.6, 0, 8.4, 'roP', { plain: true }); k.quad([-2, 0.05, 0.62], [2, 0.05, 0.62], [2, 4, 0.62], [-2, 4, 0.62], 'winBig'); k.box(0, 0.7, 4.4, 0.25, 4.2, 8, 'gold', { plain: true }); for (i = -2; i < 3; i++) k.box(i * 0.85, 0.84, 0.3, 0.12, 4.4, 7.8, 'roBronze', { plain: true }); });
      // the court's own piece: a sphere of bronze rings on granite
      k.at(562, -443.9, PI / 2); k.box(0, 0, 4.4, 4.4, 0, 0.4, 'roGran', { plain: true }); k.box(0, 0, 2.6, 2.6, 0.4, 3.2, 'roGran', { plain: true }); k.lathe(0, 0, [[0.9, 3.2], [0.5, 3.7], [0.3, 4.4], [0, 4.6]], 10, 'roVerd'); k.solid(562, -443.9, 2.2, 2.2, 0, 3.2);
      [[0, 0], [PI / 2, 0], [PI / 4, 0], [-PI / 4, 0], [0, 1], [0.4, 0.92], [0.4, -0.92]].forEach(function (g, n) { var R = [], c = Math.cos(g[1] * PI / 2), s = Math.sin(g[1] * PI / 2), r = n > 4 ? 2.35 : 2.7; for (j = 0; j <= 28; j++) { var t = j / 28 * PI * 2, u = Math.cos(t) * r, v = Math.sin(t) * r, w0 = v * s, y = v * c; R.push([u * Math.cos(g[0]) - w0 * Math.sin(g[0]), 7.1 + y, u * Math.sin(g[0]) + w0 * Math.cos(g[0])]); } k.tube(R, n === 5 ? 0.17 : 0.1, 5, 'roVerd'); });
      k.tube([[-1.9, 4.6, -1.3], [0, 7.1, 0], [1.9, 9.8, 1.3]], 0.07, 5, 'gold'); k.at();
    }
  });

  // ------------------------------------------------------------------ 75 Rockefeller Plaza: the narrow end closes the Plaza, over a bronze wall that curves in
  var ES = [466.9, -527.9];
  L.add('plaza75', {
    x: 466.9, z: -527.9, near: 200, high: 60, cut: [[466.9, -527.9, 3]],
    shell: function (k) {
      mass(k, ES, [[0, 8.7, [-440,-259,-432,109,-215,109,-214,327,-185,327,-185,346,95,346,96,46,393,46,393,-259]]], 'roShop'); mass(k, ES, [[8.7, 41.1, [-440,-201,-440,-12,-178,-12,-178,256,95,256,96,46,393,46,393,-259,57,-259,56,-201]], [41.1, 124.1, [-178,-123,-178,256,95,256,96,-123]], [124.1, 131.4, [-160,-110,-160,-24,80,-24,80,-110]]]);
      k.solid(464.6, -535.6, 41.5, 18, 0, 40); k.solid(462.7, -508, 14, 14.4, 0, 124);
    },
    detail: function (k) {
      var i, P = []; k.at(462.4, -493.3, 0); k.wall(14, 0.12, -14, 0.12, 0, 8, 'roLobby', { n: 12, fl: 2, e: 0 }); k.box(0, 0.5, 28.6, 1.4, 7.6, 8.3, 'roBronze', { plain: true, under: true }); k.box(0, 0.3, 28, 0.9, 8.3, 9.5, 'roGran', { plain: true });
      for (i = 0; i <= 8; i++) P.push([(i / 8 - 0.5) * 9, 1.1 - Math.sin(i / 8 * PI) * 0.85]); for (i = 0; i < 8; i++) k.quad([P[i][0], 0, P[i][1]], [P[i + 1][0], 0, P[i + 1][1]], [P[i + 1][0], 7.6, P[i + 1][1]], [P[i][0], 7.6, P[i][1]], 'roBronze'); k.box(0, 0.75, 7.4, 1.1, 3.4, 3.8, 'roBronze', { plain: true, under: true }); [-2, 0, 2].forEach(function (u) { k.quad([u - 0.85, 0.05, 0.5], [u + 0.85, 0.05, 0.5], [u + 0.85, 3.2, 0.5], [u - 0.85, 3.2, 0.5], 'winBig'); });
      k.at(462.7, -502.3, 0); crest(k, 26, 124);
    }
  });

  // ------------------------------------------------------------------ 1230 Sixth Avenue: the slab stands back over a lobby of glass between two low wings
  var RU = [335.1, -296.2];
  L.add('sixth1230', {
    x: 335.1, z: -296.2, near: 200, high: 60, cut: [[335.1, -296.2, 3]],
    shell: function (k) {
      mass(k, RU, [[0, 13.8, [-475,-192,-474,416,242,415,241,-78,221,-79,240,-105,252,-146,241,-184]]], 'roShop'); mass(k, RU, [[13.8, 22.7, [-475,-192,-475,-57,-445,-56,-444,281,-474,282,-474,416,242,415,241,-78,221,-79,220,-123,-229,-122,-230,-156,-305,-156,-306,-192]], [22.7, 33.1, [-445,-57,-444,282,-398,283,-397,376,242,376,242,-40,-229,-43,-231,-156,-399,-155,-399,-58]],
        [33.1, 61, [-445,-57,-444,282,-398,283,-397,376,-229,376,-228,280,162,279,163,203,242,203,241,19,161,19,160,-44,-229,-43,-231,-156,-399,-155,-399,-58]], [61, 71.5, [-445,-57,-444,282,-398,283,-397,376,-229,376,-229,171,241,170,241,51,-229,51,-230,-156,-399,-155,-399,-58]], [71.5, 76.7, [-445,-57,-444,282,-398,283,-397,376,-229,376,-230,-156,-399,-155,-399,-58]], [76.7, 84.5, [-445,-57,-444,282,-264,282,-265,-57]]]);
      k.solid(324, -285, 35.8, 30.3, 0, 22);
    },
    detail: function (k) {
      k.at(287.6, -285, -PI / 2); k.wall(17, 0.12, -17, 0.12, 0, 9.4, 'roLobby', { n: 14, fl: 2, e: 0 }); k.box(0, 0.4, 34.4, 1, 9.2, 10, 'roBronze', { plain: true, under: true }); [-2.4, 0, 2.4].forEach(function (u) { k.box(u, 0.4, 2, 0.6, 0, 3.4, 'roBronze', { plain: true }); k.quad([u - 0.85, 0.05, 0.72], [u + 0.85, 0.05, 0.72], [u + 0.85, 3, 0.72], [u - 0.85, 3, 0.72], 'winBig'); });
      k.at(290.7, -285, -PI / 2); crest(k, 33, 84.5); [-308.6, -261.4].forEach(function (z) { k.at(287.6, z, -PI / 2); crest(k, 12, 22.7); }); k.at();
      // the glass front on 49th Street, with its round corner
      k.at(323, -315.45, PI); k.wall(35, 0, -35, 0, 0, 12.6, 'roLobby', { n: 30, fl: 3, e: 0 }); k.box(0, 0.1, 70, 0.4, 12.6, 13.8, 'roP', { plain: true }); k.at();
    }
  });
})();
