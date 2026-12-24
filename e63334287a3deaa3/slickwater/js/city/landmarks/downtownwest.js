/*
 * 388 Greenwich Street (1988), the big tower over the west of Tribeca: long fronts of beige stone in a tight grid of windows, both ends of ribbed blue glass (a photo of 2024), a shed of pale green copper in two
 * halves on the roof; beside it the low wing with lawns on its roof. Shapes from the laser scan of 2017 and the City's roofs, fronts from the government's aerial photos (tools/photos/air.py).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, D = L.D;
  L.plans({
    green388: { c: [115.6, 4664.8], l: [[0,83.8,[-419,-18,-351,225,-283,326,-219,372,385,124,365,74,436,45,290,-312,221,-284,197,-340,-411,-95]],[83.8,133.9,[-419,-18,-351,225,-283,326,-219,372,308,156,285,97,411,45,268,-303,142,-251,111,-310,-411,-96]],[133.9,151.3,[-419,-18,-351,225,-283,326,-219,372,177,209,144,112,398,-23,312,-231,184,-193,155,-216,30,-165,-14,-259,-411,-95]],[151.3,155.3,[-413,38,-322,273,-273,253,-262,279,-137,228,-92,320,177,209,144,112,269,61,188,-180,155,-216,30,-165,-14,-259,-282,-149,-251,-50]],[155.3,163,[-376,2,-294,244,269,20,192,-201]],[163,172,[-370,62,-299,233,263,2,192,-169]]] },
    green388w: { c: [110.7, 4609.0], l: [[0,53.6,[-678,-45,-454,500,605,71,379,-479]],[53.6,61,[-373,-59,-229,293,208,114,164,-238,316,-300,439,0,282,49,167,-250]],[61,64.6,[49,-191,167,96,282,49,164,-238]]] }
  });
  function T(id, wall, o) { S(id, Object.assign({ kind: 1, tex: 'stone', wall: wall, mu: '#33363a', n: 1, dep: 0.35, px: 1, py: 1, fr: 0.05, jw: 0, jh: 1.3, rough: 0.8, bl: 0.3, e: 0.9, bay: 4.05, fh: 3.95, w: 2.55, h: 2.65, sill: 0.7 }, o)); }
  T('gwS', '#a89a88', {}); T('gwB', '#a89a88', { fh: 7, w: 2.9, h: 5.6, sill: 0.4, py: 2, bl: 0, lit: 2 }); T('gwT', '#a89a88', { fh: 4.6, w: 3.3, h: 3.8, sill: 0.3, dep: 0.8, lit: 0.6 });
  T('gwG', '#5b7688', { bay: 1.55, w: 1.44, h: 3.55, sill: 0.2, dep: 0.08, e: 0, mu: '#83939c', gl: '#a9c9dc', f0: 0.25, bl: 0.35, jh: 0 }); T('gwW', '#5b7688', { bay: 3, fh: 4.4, w: 2.85, h: 3.6, sill: 0.4, dep: 0.1, e: 0.1, n: 2, mu: '#83939c', gl: '#a9c9dc', f0: 0.25, bl: 0.35, jh: 0 });
  S('gwP', { kind: 0, tex: 'stone', wall: '#ab9e8c', jw: 1.6, jh: 1.3, rough: 0.8 }); S('gwC', { kind: 0, tex: 'stucco', wall: '#93ab9f', rough: 0.6 }); S('gwD', { kind: 0, tex: 'stucco', wall: '#3f4547', rough: 0.6 }); S('gwGr', { kind: 0, tex: 'meadow', wall: '#5f7440' });
  L.town('green388', { local: false, near: 0, high: 110, shell: function (k) {
    var l = D.green388.l, C = D.green388.c, i, U = [0.925, -0.38];
    // which way a wall looks: the long fronts are stone, the ends glass from side to side (the east end only above its stone foot), the short returns plain stone
    function dress(y, stone) { return function (i, a, b, c, d) { var n = Math.hypot(c - a, d - b), along = Math.abs((c - a) * U[0] + (d - b) * U[1]) / n, east = ((a + c) / 2 - C[0]) * U[0] + ((b + d) / 2 - C[1]) * U[1] > 0; if (n < 5.2 && along > 0.9) return { s: 'gwP' }; if (along > 0.6) return n < 9 ? { s: along > 0.9 ? 'gwP' : 'gwG' } : { s: stone }; return n < 9 && east || y < 40 && east ? { s: stone } : { s: 'gwG' }; }; }
    k.flood = ['#fff0d6', 0.35, 0.3, 0, 30]; k.hull(l[0][2], 0, 83.8);
    k.prism(l[0][2], 0, 7, 'gwB', { fl: 1 }); k.prism(l[0][2], 7, 38.6, 'gwS', { fl: 8, each: dress(7, 'gwS') }); k.prism(l[0][2], 38.6, 83.8, 'gwS', { each: dress(50, 'gwS') }); k.prism(l[1][2], 83.8, 133.9, 'gwS', { each: dress(90, 'gwS') }); k.prism(l[2][2], 133.9, 141.5, 'gwS', { fl: 2, each: dress(134, 'gwS') }); k.prism(l[2][2], 141.5, 151.3, 'gwT', { fl: 2, each: dress(142, 'gwT') }); k.prism(l[3][2], 151.3, 155.3, 'gwT', { fl: 1, each: dress(151, 'gwT') });
    for (i = 0; i < 4; i++) k.cap(l[i][2], l[i][1], 'gravel'); [2, 3].forEach(function (j) { k.parapet(l[j][2], l[j][1], 1, 'gwP', 0.4); }); k.cornice(l[2][2], 150.9, [[0, 0], [0.25, 0.1], [0.25, 0.7], [0, 0.8]], 'gwC'); k.flood = ['#fff0d6', 0.6, 0.8, 150, 172]; k.prism(l[4][2], 155.3, 163, 'gwP', { top: 'gravel' });
    // the green shed: two long roofs that rise to each other and leave a slot between them, dark in the middle
    var w = L.wallOf(l[5][2], 0.38, 0.925), W = w.len, Q = w.depth || 18.5; k.at(w.x, w.z, w.yaw); [[0, -8, 163.4, 170.6], [-18.5, -10.5, 163.4, 170.6]].forEach(function (r) { var a = r[0], b = r[1], y0 = r[2], y1 = r[3], h = W / 2, P = [[-h, y0, a], [h, y0, a], [h, y1, b], [-h, y1, b]]; k.poly(a > b ? P : P.reverse(), 'gwC'); [-1, 1].forEach(function (q) { var E = [[q * h, y0, a], [q * h, y0, b], [q * h, y1, b]]; k.poly((a > b) === (q > 0) ? E : E.reverse(), 'gwC'); }); });
    k.box(0, -9.25, W, 2.5, 163, 170.6, 'gwD', { plain: true }); for (i = 0; i <= 12; i++) [[-4, 1], [-14.5, -1]].forEach(function (z) { k.box((i / 12 - 0.5) * (W - 0.4), z[0], 0.3, 0.5, 163, 167.2, 'gwC', { plain: true }); }); k.at(); k.flood = null;
  } });
  L.town('green388w', { local: false, near: 0, high: 40, shell: function (k) {
    var l = D.green388w.l, P = l[0][2]; k.hull(P, 0, 53.6); k.prism(P, 0, 52.8, 'gwW', { fl: 12 }); k.prism(P, 52.8, 54.6, 'gwP'); k.cap(P, 53.6, 'gravel'); k.cap(L.grow(P, -4), 53.72, 'gwGr'); k.prism(l[1][2], 53.6, 61, 'gwP', { top: 'gwGr' }); k.prism(l[2][2], 61, 64.6, 'gwD', { top: 'gravel' });
  } });
})();
