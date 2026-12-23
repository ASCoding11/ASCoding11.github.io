/*
 * Midtown East's small landmarks (list `mideast`, see MANHATTAN.md): mansions, stables, clubs and modern houses on the side streets, each drawn after its
 * designation report (credits/mideast.md). One entry each in H: where its front stands, its outline, and the openings in the front wall; sills, lintels and
 * arches round them come by themselves. Pieces: RP.Landmarks.E (mideast.js) and RP.Villages.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, V = RP.Villages, PI = Math.PI, P0 = { plain: true };
  S('smBlack', { kind: 0, tex: 'concrete', wall: '#2b2c2d', bay: 3, fh: 3, jw: 1.5, jh: 0.9, rough: 0.6 }); S('smGrid', { kind: 2, bay: 0.5, fh: 0.12, w: 0.47, h: 0.08, tex: 'stucco', wall: '#2a2b2c', rough: 0.5 });
  S('smSash', { kind: 1, bay: 1, fh: 1, w: 0.9, h: 0.94, sill: 0.03, n: 2, mw: 0.05, dep: 0.05, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#3a3732', mu: '#c9c2b2', bl: 0.4, e: 0, rough: 0.5, lit: 1.6 }); S('smDoor', { kind: 1, bay: 1, fh: 2, w: 0.7, h: 1.35, sill: 0.5, n: 1, dep: 0.03, px: 2, py: 3, fr: 0.05, tex: 'planks', wall: '#3b2a1f', mu: '#4d3829', bl: 0, e: 0, rough: 0.5, lit: 1.8 });
  S('smStucco', { kind: 0, tex: 'stucco', wall: '#d6d5cf', rough: 0.8 }); S('smBlock', { kind: 1, bay: 0.2, fh: 0.2, w: 0.18, h: 0.18, sill: 0.01, n: 1, dep: 0.02, px: 1, py: 1, tex: 'stucco', wall: '#9fb0ac', mu: '#8a9a97', gl: '#d5e6e1', bl: 0.5, e: 0, lit: 2 });
  S('smRock', { kind: 0, tex: 'brickmix', wall: '#5a3e35', rough: 0.85 }); S('smWhite', { kind: 1, bay: 1.85, fh: 2.8, w: 1.75, h: 2.7, sill: 0.05, n: 1, dep: 0.05, px: 1, py: 1, tex: 'stucco', wall: '#24272a', mu: '#24272a', gl: '#e9eeee', bl: 0.9, e: 0, lit: 2 });
  S('smGoth', { kind: 1, bay: 2.65, fh: 3.7, w: 1.75, h: 2.4, sill: 0.8, n: 2, dep: 0.45, span: 1, px: 1, py: 2, tex: 'stone', wall: '#b9b2a2', sp: '#8f897b', mu: '#3f3d38', bl: 0.3, e: 0.6, rough: 0.7 });
  S('smRed', { kind: 0, tex: 'brick', wall: '#7f5549', bay: 2, fh: 2, rough: 0.88 }); S('smTawn', { kind: 0, tex: 'brick', wall: '#9c8069', bay: 2, fh: 2, rough: 0.88 });
  S('smRust', { kind: 0, tex: 'stone', wall: '#bdb5a5', bay: 2.8, fh: 1.4, jw: 1.4, jh: 0.68, rough: 0.7 }); S('smPink', { kind: 0, tex: 'stone', wall: '#c4b0a2', bay: 3, fh: 2, jw: 1.5, jh: 0.7, rough: 0.6 });

  function row(xs, y, w, h, o) { return xs.map(function (x) { return [x, y, w, h].concat(o || []); }); }   // [middle, foot, width, height, 'a' = round-headed (height is to the springing) | 'd' = a door]
  function mans(k, b, y0, y1, d) { k.loft([[y0, 0], [y1, d]].map(function (c) { return [[b[0] + c[1], c[0], b[1] + c[1]], [b[2] - c[1], c[0], b[1] + c[1]], [b[2] - c[1], c[0], b[3] - c[1]], [b[0] + c[1], c[0], b[3] - c[1]]]; }), 'slate', { flat: true, close: true, flip: true }); k.cap([b[0] + d, b[1] + d, b[2] - d, b[1] + d, b[2] - d, b[3] - d, b[0] + d, b[3] - d], y1, 'gravel'); }
  function cornice(k, w, y, d, s) { V.slab(k, -w, w, y - 0.9, y - 0.5, 0.15, s, { under: true }); for (var x = -w + 0.3; x < w; x += 0.62) V.slab(k, x - 0.12, x + 0.12, y - 0.5, y - 0.12, d * 0.8, s, { under: true, top: false }); V.slab(k, -w, w, y - 0.12, y + 0.25, d, s, { under: true }); }
  function rail(k, x0, x1, y, d) { V.slab(k, x0, x1, y - 0.25, y, d, 'limeP', { under: true }); V.fence(k, x0, d - 0.08, x1, d - 0.08, y, 0.95, { gap: 0.2 }); }
  function bay(k, x) { V.slab(k, x - 1.7, x + 1.7, 5.5, 5.9, 0.6, 'limeP', { under: true }); [-1.3, 0, 1.3].forEach(function (d) { V.slab(k, x + d - 0.18, x + d + 0.18, 4.9, 5.5, 0.45, 'limeP'); }); V.slab(k, x - 1.75, x + 1.75, 10.2, 10.6, 0.6, 'limeP', { under: true }); [-1.5, 1.5].forEach(function (d) { V.slab(k, x + d - 0.14, x + d + 0.14, 5.9, 15.8, 0.14, 'limeP'); }); V.slab(k, x - 1.6, x + 1.6, 12.1, 12.45, 0.5, 'limeP', { under: true }); }
  function drum(k, w, y, s) { for (var x = -w + 0.4; x < w; x += 0.5) V.slab(k, x - 0.1, x + 0.1, y, y + 0.7, 0.1, s, { z0: -0.12, top: false }); V.slab(k, -w, w, y + 0.7, y + 0.92, 0.16, s, { z0: -0.2, under: true }); }

  var H = {
    // 11 East 51st: a granite town house, rough to the third floor, two arches and two round windows above
    e51_11: { f: ['s', 679.45, -493.3], P: [675.3, -520, 683.6, -520, 683.6, -493.3, 675.3, -493.3], y: 22, s: 'limeP', cut: [678.1, -513.9],
      o: [[0, 0.4, 1.5, 2.8, 'd'], [-2.6, 1.3, 1.2, 1.9], [2.6, 1.3, 1.2, 1.9]].concat(row([-2.6, 0, 2.6], 5.1, 1.35, 3.1), row([-2.6, 0, 2.6], 9.8, 1.2, 2.2), row([-1.1, 1.1], 13.6, 1.2, 1.5, 'a'), row([-1.1, 1.1], 17.9, 1.15, 1.8)),
      more: function (k) { [0.9, 1.7, 2.5, 3.3, 5.6, 6.4, 7.2, 8, 8.8].forEach(function (y) { [-4.15, 3.55].forEach(function (x) { V.slab(k, x, x + 0.6, y, y + 0.6, 0.1, 'limeP'); }); }); rail(k, -3.9, 3.9, 4.9, 0.9); V.slab(k, -4.15, 4.15, 12.6, 12.95, 0.4, 'limeP', { under: true }); [-3, 3].forEach(function (x) { V.ring(k, x, 19, 0.7, 0.3, 0.2, 'limeP', { n: 9 }); }); cornice(k, 4.15, 21.7, 1, 'limeP'); [-2.4, 0, 2.4].forEach(function (x, i) { E.flag(k, x, 6, 0.8, 3.6, i ? ['clothY', 'clothB', 'clothR'] : 'us'); }); } },
    // 19 East 54th: a Roman palace front in pink marble
    e54_19: { f: ['s', 698.35, -732], P: [692.1, -760, 704.6, -760, 704.6, -732, 692.1, -732], y: 21, s: 'smPink', cut: [698.3, -748.4],
      o: [[0, 0, 2, 3.5, 'd'], [-4, 0.5, 2.9, 3], [4, 0.5, 2.9, 3]].concat(row([-3.9, 0, 3.9], 5.7, 1.5, 3), row([-4.6, -1.55, 1.55, 4.6], 10.8, 1.2, 2), row([-4.6, -1.55, 1.55, 4.6], 14.5, 1.15, 1.7), row([-4.6, -1.55, 1.55, 4.6], 18, 1.1, 0.95)),
      more: function (k) { [-3.9, 0, 3.9].forEach(function (x) { [-1, 1].forEach(function (d) { k.column(x + d * 1.05, 0.28, 0.14, 5.5, 8.9, 'smPink', { order: 1, n: 7 }); }); V.slab(k, x - 1.4, x + 1.4, 8.9, 9.25, 0.5, 'smPink', { under: true }); k.pediment(x, 9.25, 0.05, 2.8, 0.75, 0.5, 'smPink'); V.slab(k, x - 1.4, x + 1.4, 5, 5.5, 0.4, 'smPink', { under: true }); }); [4.6, 10.2, 13.9, 17.2].forEach(function (y) { V.slab(k, -6.25, 6.25, y, y + 0.28, 0.22, 'smPink', { under: true }); }); cornice(k, 6.25, 20.8, 1.25, 'smPink'); E.flag(k, -2, 6.6, 0.5, 4, 'us'); } },
    // 57 Park Avenue: a slim French house in limestone, a colonnade of arches under the mansard
    park57: { f: ['w', 915.7, 601], P: [915.7, 597.2, 935.9, 597.2, 935.9, 604.9, 915.7, 604.9], y: 19.4, s: 'limeP', cut: [929.3, 599.6], roof: [24.4, 1.6],
      o: [[2.3, 0.3, 1.4, 2.8, 'd']].concat(row([-2.3, 0], 1.2, 1.3, 2.1, 'a'), row([-2.3, 0, 2.3], 5.6, 1.35, 3.3), row([-2.3, 0, 2.3], 11, 1.3, 2.4), row([-2.3, 0, 2.3], 15.2, 1.6, 1.5, 'a')),
      more: function (k) { rail(k, -3.8, 3.8, 5.3, 1); [-3.45, -1.15, 1.15, 3.45].forEach(function (x) { k.column(x, 0.2, 0.2, 15, 16.8, 'limeP', { order: 1, n: 8 }); V.slab(k, x - 0.24, x + 0.24, 5.4, 10, 0.12, 'limeP'); }); V.slab(k, -3.85, 3.85, 10, 10.4, 0.4, 'limeP', { under: true }); V.slab(k, -3.85, 3.85, 14.2, 14.7, 0.45, 'limeP', { under: true }); V.ring(k, 0, 9.7, 0.6, 0.35, 0.25, 'limeP', { n: 8 }); cornice(k, 3.85, 19.1, 0.8, 'limeP'); [-2.3, 0, 2.3].forEach(function (x) { V.dormer(k, x, 20, 1.2, 1.8, -0.5, 'slate'); }); E.flag(k, 0, 9, 0.5, 4.5, 'us'); } },
    // 23 Park Avenue at 35th Street: the big palace of tawny brick, a stone porch in two tiers
    park23: { f: ['w', 915.65, 776.6], P: [915.65, 769, 947.8, 769, 947.8, 784.2, 915.65, 784.2], y: 23.2, s: 'smTawn', cut: [930.2, 775.5, 944.4, 772.9], gable: 'vParty',
      o: [[0, 0.3, 1.8, 3.1, 'd']].concat(row([-5.6, -2.8, 2.8, 5.6], 1.5, 1.25, 2.2), row([-5.6, -2.8, 0, 2.8, 5.6], 6.3, 1.35, 3), row([-5.6, -2.8, 0, 2.8, 5.6], 11.2, 1.3, 2.4), row([-5.6, -2.8, 0, 2.8, 5.6], 15.6, 1.25, 1.9), row([-5.6, -2.8, 0, 2.8, 5.6], 19.2, 1.2, 1.6)),
      g: [{ f: ['n', 931.7, 769], o: [].concat(row([-13.6, -9.8, -5, -1.2, 2.6, 7.4, 11, 14.2], 1.5, 1.25, 2.2), row([-13.6, -9.8, -5, -1.2, 2.6, 7.4, 11, 14.2], 6.3, 1.35, 3), row([-13.6, -9.8, -5, -1.2, 2.6, 7.4, 11, 14.2], 11.2, 1.3, 2.4), row([-13.6, -9.8, -5, -1.2, 2.6, 7.4, 11, 14.2], 15.6, 1.25, 1.9), row([-13.6, -9.8, -5, -1.2, 2.6, 7.4, 11, 14.2], 19.2, 1.2, 1.6)),
        more: function (k) { V.slab(k, -16, 16, 0, 1.1, 0.25, 'limeP'); [4.9, 10.4, 14.8, 18.4].forEach(function (y) { V.slab(k, -16, 16, y, y + 0.35, 0.22, 'limeP', { under: true }); }); cornice(k, 16, 22.8, 1.2, 'limeP'); drum(k, 16, 23.2, 'limeP'); } }],
      more: function (k) { V.slab(k, -7.6, 7.6, 0, 1.1, 0.25, 'limeP'); [-2.1, -1.3, 1.3, 2.1].forEach(function (x) { k.column(x, 1.7, 0.22, 0.4, 4.6, 'limeP', { order: 1, n: 8 }); k.column(x, 1.7, 0.18, 6, 9.4, 'limeP', { order: 1, n: 8 }); }); [[4.6, 5.2], [9.4, 9.9]].forEach(function (y) { k.box(0, 1, 5.2, 2, y[0], y[1], 'limeP', { plain: true, under: true }); }); [4.9, 10.4, 14.8, 18.4].forEach(function (y) { V.slab(k, -7.6, 7.6, y, y + 0.35, 0.22, 'limeP', { under: true }); }); cornice(k, 7.6, 22.8, 1.2, 'limeP'); drum(k, 7.6, 23.2, 'limeP'); [-4.2, 4.2].forEach(function (x) { V.ring(k, x, 14, 0.7, 0.25, 0.15, 'limeP', { n: 8 }); }); } },
    // 116 East 55th: colonial brick with shutters, a slate roof and three dormers
    e55_116: { f: ['n', 970.1, -792.4], P: [964.2, -792.4, 976, -792.4, 976, -762.8, 964.2, -762.8], y: 14.6, s: 'smRed', cut: [970.2, -777.5], roof: [18.8, 3.6],
      o: [[2.9, 0.4, 1.3, 2.4, 'd']].concat(row([-3.9, -0.6], 1.3, 1.2, 1.9), row([-3.9, 0, 3.9], 5.3, 1.25, 2.4), row([-3.9, 0, 3.9], 10, 1.2, 1.9)),
      more: function (k) { [-3.9, 0, 3.9].forEach(function (x) { [[5.3, 2.4], [10, 1.9]].forEach(function (r) { [-1, 1].forEach(function (d) { V.slab(k, x + d * 0.98 - 0.28, x + d * 0.98 + 0.28, r[0], r[0] + r[1], 0.07, 'clothW'); }); }); }); [2, 3.8].forEach(function (x) { k.column(x, 0.35, 0.13, 0.3, 3, 'marbleP', { order: 1, n: 8 }); }); k.pediment(2.9, 3.05, 0, 2.5, 0.7, 0.55, 'marbleP'); V.slab(k, -5.9, 5.9, 4.3, 4.5, 0.1, 'marbleP', { under: true }); cornice(k, 5.9, 14.5, 0.6, 'marbleP'); [-3.6, 0, 3.6].forEach(function (x) { V.dormer(k, x, 15, 1.2, 1.7, -0.7, 'slate'); }); V.fence(k, -5.8, 1.2, 1.6, 1.2, 0.15, 1, { gap: 0.2 }); } },
    // 233 Madison at 37th Street (1905): a mining king's Paris mansion: rough stone, two pavilions round a deep door, and a mansard as tall as the house
    madison233: { f: ['s', 763.75, 627.6], P: [749, 611.5, 778.5, 611.5, 778.5, 627.6, 749, 627.6], y: 18.6, s: 'smRust', cut: [765.7, 622.3], roof: [29.6, 3.2],
      o: [[0, 0.5, 2.1, 3.3, 'd'], [-4, 1.4, 1.2, 2.2], [4, 1.4, 1.2, 2.2], [0, 6, 2.6, 2.5, 'a']].concat(row([-11.1, -9.5, 9.5, 11.1], 1.4, 1.15, 2.2), row([-11.1, -9.5, 9.5, 11.1], 6, 1.2, 3.8), row([-4, 4], 6, 1.3, 3.6), row([-11.1, -9.5, 9.5, 11.1, -0.75, 0.75, -4, 4], 12.6, 1.15, 3)),
      g: [{ f: ['w', 749, 619.55], o: row([-4.8, -3.2, 3.2, 4.8], 1.4, 1.15, 2.2).concat(row([-4.8, -3.2, 3.2, 4.8], 6, 1.2, 3.8), row([0], 6, 1.3, 3.8), row([-4.8, -3.2, 0, 3.2, 4.8], 12.6, 1.15, 3)),
        more: function (k) { V.slab(k, -8.05, 8.05, 4.6, 5.2, 0.3, 'limeP', { under: true }); [-4, 4].forEach(function (x) { bay(k, x); }); cornice(k, 8.05, 18.3, 1.1, 'limeP'); [-4, 0, 4].forEach(function (x) { V.dormer(k, x, 19.2, 1.9, 2.8, -0.5, 'limeP'); V.dormer(k, x, 24.4, 1.1, 1.5, -1.9, 'slate'); }); } }],
      more: function (k) {
        V.slab(k, -14.75, 14.75, 4.6, 5.2, 0.3, 'limeP', { under: true }); [-10.3, 10.3].forEach(function (x) { bay(k, x); }); [-14.4, -6.2, 6.2, 14.4].forEach(function (x) { V.slab(k, x - 0.35, x + 0.35, 0, 18, 0.3, 'limeP'); }); cornice(k, 14.75, 18.3, 1.1, 'limeP');
        [-1.55, 1.55].forEach(function (x) { k.column(x, 0.5, 0.26, 0.4, 4, 'limeP', { order: 1, n: 9 }); }); k.box(0, 0.6, 4.6, 1.2, 4, 4.6, 'limeP', { plain: true, under: true }); k.box(0, 1, 3.4, 2, 0, 0.45, 'limeP', { plain: true, top: 'limeP' }); rail(k, -2.4, 2.4, 5.5, 1.3); rail(k, -1.8, 1.8, 12.1, 0.8);
        // the west pavilion goes up one more rough stone floor and has a taller hat of its own
        k.box(-10.3, -4.4, 8.4, 9, 18.6, 22.6, 'smRust', { plain: true, top: 'gravel' }); [-11.6, -10.3, -9].forEach(function (x) { E.pane(k, x - 0.45, x + 0.45, 19.4, 21.8, 0.14, 'vSash', { u: 0 }); }); V.slab(k, -14.6, -6, 22.4, 23, 0.7, 'limeP', { z0: -9, under: true }); k.loft([[23, 0], [31.5, 2.6]].map(function (c) { return [[-14.4 + c[1], c[0], -8.8 + c[1]], [-6.2 - c[1], c[0], -8.8 + c[1]], [-6.2 - c[1], c[0], -c[1]], [-14.4 + c[1], c[0], -c[1]]]; }), 'slate', { flat: true, close: true, flip: true }); k.box(-10.3, -4.4, 3.2, 3.8, 31.3, 31.9, 'copper', { plain: true, top: 'copper' });
        [-3.6, 0, 3.6, 8.8, 11.8].forEach(function (x) { V.dormer(k, x, 19.2, 1.9, 2.8, -0.5, 'limeP'); V.dormer(k, x, 24.4, 1.1, 1.5, -1.9, 'slate'); }); V.dormer(k, -10.3, 24.2, 1.5, 2, -0.5, 'limeP'); [-5, 13.6].forEach(function (x) { k.box(x, -8, 1.1, 3.4, 20, 33.5, 'limeP', { plain: true, top: 'limeP' }); }); E.flag(k, 0, 9.4, 0.4, 5, ['clothW', 'clothR']); V.fence(k, -14, 1.4, -2.2, 1.4, 0.15, 1.1, { gap: 0.25 }); V.fence(k, 2.2, 1.4, 14, 1.4, 0.15, 1.1, { gap: 0.25 });
      } },
    // 149 East 38th: a stable with a Dutch gable, stone blocks alternating with the brick, a bulldog's and a horse's head left out (a plain shield stands for them)
    e38_149: { f: ['s', 1142, 548], P: [1138.3, 521.2, 1145.8, 521.2, 1145.8, 548, 1138.3, 548], y: 8.2, s: 'smRed', cut: [1142.2, 527.6], peak: [[-3.75, 8.2], [-3.75, 8.8], [-2.9, 8.8], [-2.9, 9.8], [-2, 10.2], [-2, 11.2], [-1.1, 11.6], [-1.1, 12.6], [-0.6, 13.3], [0, 13.6], [0.6, 13.3], [1.1, 12.6], [1.1, 11.6], [2, 11.2], [2, 10.2], [2.9, 9.8], [2.9, 8.8], [3.75, 8.8], [3.75, 8.2]],
      o: [[0, 0, 2.7, 2.9, 'c'], [2.65, 0.2, 0.95, 2.5, 'd'], [-2.65, 1, 0.95, 1.7]].concat(row([-1.5, 1.5], 5.2, 1.6, 1.9)),
      more: function (k) { [[0, 2.7], [2.65, 0.95], [-2.65, 0.95]].forEach(function (d) { for (var i = 0; i < 4; i++) [-1, 1].forEach(function (s) { V.slab(k, d[0] + s * (d[1] / 2 + 0.17) - 0.17, d[0] + s * (d[1] / 2 + 0.17) + 0.17, 0.2 + i * 0.75, 0.58 + i * 0.75, 0.09, 'limeP'); }); for (var j = -2; j <= 2; j++) V.slab(k, d[0] + j * d[1] / 5 - d[1] * 0.07, d[0] + j * d[1] / 5 + d[1] * 0.07, 2.95, 3.6, 0.1, 'limeP'); }); V.slab(k, -3.75, 3.75, 4.2, 4.6, 0.3, 'limeP', { under: true }); V.slab(k, -3.75, 3.75, 8, 8.35, 0.3, 'limeP', { under: true }); V.slab(k, -0.45, 0.45, 5.6, 6.9, 0.25, 'limeP'); V.ring(k, 0, 10, 1, 0.3, 0.15, 'limeP', { n: 9 }); [[-3.75, -2.7, 8.8], [-2.9, -1.8, 9.9], [-2, -0.9, 11.3], [2.7, 3.75, 8.8], [1.8, 2.9, 9.9], [0.9, 2, 11.3]].forEach(function (q) { V.slab(k, q[0], q[1], q[2], q[2] + 0.28, 0.2, 'limeP', { z0: -0.35, under: true }); }); } },
    // 148 East 40th: the little stable of 1871, a carriage arch between two doors, two arches in an iron frame above
    e40_148: { f: ['n', 1139.1, 410.15], P: [1136.3, 410.15, 1141.9, 410.15, 1141.9, 439.6, 1136.3, 439.6], y: 9.6, s: 'smRed', cut: [1139.4, 424.3],
      o: [[0, 0, 2.3, 2.5, 'ca'], [-1.95, 0, 0.8, 2.4, 'da'], [1.95, 0, 0.8, 2.4, 'da']].concat(row([-1.25, 1.25], 5.7, 1.7, 1.6, 'a')),
      more: function (k) { [-1.35, 1.35].forEach(function (x) { for (var i = 0; i < 3; i++) V.slab(k, x - 0.2, x + 0.2, 0.3 + i * 0.95, 0.75 + i * 0.95, 0.1, 'limeP'); }); V.slab(k, -2.8, 2.8, 4.3, 5, 0.35, 'slate', { under: true }); [-2.6, 0, 2.6].forEach(function (x) { V.slab(k, x - 0.15, x + 0.15, 5, 9, 0.28, 'vIron'); }); V.slab(k, -2.8, 2.8, 8.6, 9.6, 0.4, 'vIron', { under: true }); } },
    // 243 East 34th: the civic club, a red brick house of 1899 with a bow of stone arches
    e34_243: { f: ['s', 1379.7, 862], P: [1376.2, 834, 1383.2, 834, 1383.2, 862, 1376.2, 862], y: 15.4, s: 'hredP', cut: [1380.9, 845.8],
      o: [[0, 0.5, 1.5, 2.4, 'da']].concat(row([-2.3, 2.3], 1.2, 1.1, 1.7, 'a'), row([-2.2, 0, 2.2], 5.4, 1.15, 2.5), row([-2.2, 0, 2.2], 9.6, 1.1, 2), row([-2.2, 0, 2.2], 12.9, 1.05, 1.3)),
      more: function (k) { [0.6, 1.4, 2.2, 3, 3.8].forEach(function (y) { [-3.5, 3].forEach(function (x) { V.slab(k, x, x + 0.5, y, y + 0.55, 0.1, 'limeP'); }); }); rail(k, -3.3, 3.3, 5, 0.8); [-1.1, 1.1, 3.3, -3.3].forEach(function (x) { V.slab(k, x - 0.2, x + 0.2, 5.1, 11.9, 0.14, 'limeP'); }); V.slab(k, -3.5, 3.5, 12, 12.4, 0.35, 'limeP', { under: true }); cornice(k, 3.5, 15.2, 0.7, 'limeP'); } },
    // 344 East 54th: the public baths (1911): four pairs of great brick columns, three arches, a stone attic
    baths54: { f: ['n', 1585, -713.2], P: [1574, -713.2, 1596.1, -713.2, 1596.1, -684.7, 1574, -684.7], y: 15.8, s: 'smRed', cut: [1585, -699], y2: 19.5,
      o: [].concat(row([-5.6, 0, 5.6], 0, 1.9, 3.2, 'd'), row([-5.6, 0, 5.6], 5, 3.1, 3.2, 'a'), row([-9.7, 9.7], 1.2, 1.1, 2.4)),
      more: function (k) { [-8.4, -7.4, -3.3, -2.3, 2.3, 3.3, 7.4, 8.4].forEach(function (x) { V.slab(k, x - 0.5, x + 0.5, 0, 1.5, 0.75, 'limeP'); k.column(x, 0.3, 0.42, 1.5, 11.3, 'smRed', { order: 0, n: 12 }); V.slab(k, x - 0.5, x + 0.5, 10.7, 11.3, 0.8, 'limeP', { under: true }); }); V.slab(k, -11, 11, 11.3, 12.5, 0.85, 'limeP', { under: true }); cornice(k, 11, 13.4, 1.4, 'limeP'); V.slab(k, -11, 11, 13.6, 15.8, 0.2, 'limeP'); drum(k, 11, 15.8, 'limeP'); [-5.6, 0, 5.6].forEach(function (x) { V.slab(k, x - 1.4, x + 1.4, 3.7, 4.4, 0.35, 'limeP', { under: true }); V.lantern(k, x - 1.6, 2.7, 0.3, 0.6, 'vIron'); }); E.flag(k, 0, 14, 0.6, 5, 'us'); } },
    // 211 East 48th (1934): the first modern house in the city: pale stucco, two fields of glass blocks
    e48_211: { f: ['s', 1272.1, -254.8], P: [1269.7, -273.8, 1274.5, -273.8, 1274.5, -254.8, 1269.7, -254.8], y: 13.2, s: 'smStucco', cut: [1272.9, -266.3], fill: 'smBlock', bare: true,
      o: [[-1.6, 1, 0.95, 2.1, 'd'], [0.75, 0.3, 2.9, 2, 'b'], [0.85, 4.1, 2.6, 0.75, 'w'], [0, 6, 4, 2, 'b'], [0, 9.3, 4, 2.4, 'b']],
      more: function (k) { V.slab(k, -2.35, -0.9, 0, 1, 1.3, 'smStucco'); V.slab(k, -2.4, 0.2, 3.3, 3.42, 1.3, 'smStucco', { under: true }); k.column(0, 1.15, 0.06, 0, 3.3, 'chrome', { order: 0, n: 6 }); } },
    // 242 East 52nd (1950): the guest house: a wall of dark brick, steel posts, four tall milky panes
    e52_242: { f: ['n', 1356, -554.4], P: [1352.3, -554.4, 1359.7, -554.4, 1359.7, -535.9, 1352.3, -535.9], y: 6.6, s: 'smRock', cut: [1356, -545.2], fill: 'smWhite', bare: true, o: [[0, 3.1, 7, 3.2, 'b'], [2.1, 0, 1, 2.7, 'd']],
      more: function (k) { [-3.6, -1.75, 0, 1.75, 3.6].forEach(function (x) { V.slab(k, x - 0.07, x + 0.07, 3, 6.4, 0.12, 'darkmetal', { z0: -0.2 }); }); V.slab(k, -3.7, 3.7, 2.85, 3.05, 0.14, 'darkmetal', { under: true }); V.slab(k, -3.7, 3.7, 6.35, 6.65, 0.14, 'darkmetal', { under: true }); } },
    // 246 East 58th (1993): a white steel puzzle hung before the glass
    e58_246: { f: ['n', 1378.3, -1043.3], P: [1375.5, -1043.3, 1381.1, -1043.3, 1381.1, -1021.9, 1375.5, -1021.9], y: 20.2, s: 'smStucco', cut: [1378.8, -1028.3], bare: true,
      o: [[-1.3, 0.2, 2.5, 3.2, 'w'], [1.4, 0, 1.3, 2.9, 'd'], [-0.9, 4.1, 3.3, 2.5, 'w'], [1.7, 4.1, 1.4, 5.6, 'w'], [-0.9, 7.4, 3.3, 2.6, 'w'], [0.6, 11, 4, 2.4, 'w'], [-2, 10.8, 1, 5.8, 'w'], [0.9, 14.2, 3.4, 2.4, 'w'], [0, 17.3, 4.8, 2.3, 'w']],
      more: function (k) { [[-2.8, 0.8, 3.7, 6.9, 0.9], [0.8, 2.8, 5.2, 10.2, 0.5], [-2.8, 0.2, 7.1, 10.4, 0.6], [-1.3, 2.8, 10.7, 13.7, 1], [-2.8, -1.2, 10.4, 17, 0.5], [-0.9, 2.8, 14, 16.9, 0.6], [-2.8, 2.8, 17, 20, 0.9]].forEach(function (b) { [b[0], b[1] - 0.16].forEach(function (x) { V.slab(k, x, x + 0.16, b[2], b[3], b[4], 'smStucco', { under: true }); }); [b[2], b[3] - 0.16].forEach(function (y) { V.slab(k, b[0], b[1], y, y + 0.16, b[4], 'smStucco', { under: true }); }); }); } },
    // 333 East 47th (1971): black concrete and steel: a long iron grille over the street, a fence of bamboo below, a second grille on the roof's edge
    e47_333: { f: ['s', 1566.4, -175.4], P: [1551.3, -206, 1581.5, -206, 1581.5, -175.4, 1551.3, -175.4], y: 16.2, s: 'smBlack', cut: [1565, -193.3], bare: true,
      o: [[-6, 0.2, 13, 3, 'w'], [4.5, 0, 4, 3, 'd'], [0, 5.1, 28.5, 2.1, 'w'], [0, 8.6, 28.5, 1.9, 'w'], [0, 12.2, 28.5, 2.2, 'w']],
      more: function (k) { V.slab(k, -15.1, 15.1, 3.5, 4.8, 1.7, 'smBlack', { under: true }); k.quad([-15.1, 7.4, 1.6], [15.1, 7.4, 1.6], [15.1, 8.5, 1.6], [-15.1, 8.5, 1.6], 'smGrid'); k.quad([-15.1, 11, 1.6], [15.1, 11, 1.6], [15.1, 12, 1.6], [-15.1, 12, 1.6], 'smGrid'); for (var i = 0; i <= 12; i++) { var x = -15 + i * 2.5; V.slab(k, x - 0.07, x + 0.07, 4.8, 15.8, 1.6, 'smBlack', { z0: 1.3 }); k.box(x, 0.9, 0.14, 2, 15.8, 16, 'smBlack', { plain: true, under: true }); } V.slab(k, -15.1, 15.1, 15.7, 16.2, 1.9, 'smBlack', { z0: 1.6, under: true }); for (i = 0; i < 40; i++) V.slab(k, -14.6 + i * 0.36, -14.5 + i * 0.36, 0, 0.9, 0.88, 'hcreamP', { z0: 0.82 }); [9, 12].forEach(function (q, j) { k.at(1566.4 + q, -175.4, 0); E.flag(k, 0, 7, 1.7, 3, j ? ['clothY', 'clothW', 'clothY'] : ['clothG', 'clothW', 'clothG']); }); } },
    // 18 East 50th: decorators' Gothic beside the cathedral: pointed doors at the street, a parapet of points
    e50_18: { f: ['n', 697.35, -395.15], P: [689.4, -395.15, 705.3, -395.15, 705.3, -364.6, 689.4, -364.6], y: 9, s: 'limeP', cut: [694.1, -380.1], y2: 47.4, up: 'smGoth',
      o: [].concat(row([-5.2, 5.2], 0.4, 3.6, 5, 'p'), [[0, 0, 3.6, 5.4, 'p']]),
      more: function (k) { [-7.7, -2.65, 2.65, 7.7].forEach(function (x) { V.slab(k, x - 0.3, x + 0.3, 0, 47.2, 0.4, 'limeP'); k.lathe(x, 0.05, [[0.42, 47.2], [0.34, 48.6], [0, 51]], 4, 'limeP', { flat: true }); }); V.slab(k, -7.9, 7.9, 8.6, 9.2, 0.45, 'limeP', { under: true }); V.slab(k, -7.9, 7.9, 47, 47.6, 0.35, 'limeP', { under: true }); for (var i = 0; i < 9; i++) k.pediment(-7.1 + i * 1.77, 47.6, -0.2, 1.5, 1.5, 0.3, 'limeP'); [-2.6, 2.6].forEach(function (x, j) { E.flag(k, x, 9.8, 0.5, 5, j ? ['clothB', 'clothW', 'clothB'] : 'us'); }); } }
  };

  // a front wall with real openings: the panes stand 28 cm back; a sash window's bars are fitted to its size
  function hole(o, x) { var t = o[4] || 'w', r = o[2] / 2, y = o[1], u = y + o[3]; return t.indexOf('a') >= 0 ? null : t === 'p' ? [x - r, y, x + r, y, x + r, u, x + r * 0.62, u + r * 0.75, x, u + r * 1.15, x - r * 0.62, u + r * 0.75, x - r, u] : [x - r, y, x + r, y, x + r, u, x - r, u]; }
  function wall(k, h, g) {
    E.front(k, g.f[0], g.f[1], g.f[2]); var w = g.w, O = [0, 0, w, 0], q, all = g.o.map(function (o) { return hole(o, o[0] + w / 2) || k.arch(o[0] + w / 2, o[1], o[2], o[3], 9); }); if (h.peak) for (q = h.peak.length - 1; q >= 0; q--) O.push(h.peak[q][0] + w / 2, h.peak[q][1]); else O.push(w, h.y, 0, h.y);
    k.face(-w / 2, 0, w / 2, 0, 0, O, all, h.s, { deep: 0.28, noFoot: true });
    g.o.forEach(function (o, i) {
      var t = o[4] || 'w', s = t === 'b' ? h.fill : t === 'p' || o[2] > 2.2 && t === 'w' ? 'winBig' : t[0] === 'd' || t[0] === 'c' ? 'smDoor' : 'smSash', G = all[i], H1 = o[3] + (t.indexOf('a') >= 0 ? o[2] / 2 : t === 'p' ? o[2] * 0.58 : 0), fit = s === 'smSash' || s === 'smDoor', b = k.n, m = G.length / 2, j;
      var nx = t[0] === 'c' ? 2 : 1, U = function (x) { x -= o[0] + w / 2 - o[2] / 2; return fit ? x / o[2] * nx : x; }, W = function (y) { y -= o[1]; return fit ? y / H1 * 2 : y; };
      for (j = 0; j < m; j++) k.v(G[j * 2] - w / 2, G[j * 2 + 1], -0.27, 0, 0, 1, U(G[j * 2]), W(G[j * 2 + 1]), s, 0); for (j = 1; j + 1 < m; j++) k.t(b, b + j, b + j + 1);
    });
  }
  function trim(k, h, g) {
    E.front(k, g.f[0], g.f[1], g.f[2]); if (h.bare) return; var s = h.s === 'smPink' ? 'smPink' : 'limeP';
    g.o.forEach(function (o) { var t = o[4] || 'w', r = o[2] / 2; if (t.indexOf('a') >= 0) V.ring(k, o[0], o[1] + o[3], o[2], 0.24, 0.1, s, { n: 9, inner: false, key: true }); else if (t !== 'p' && t !== 'c') V.slab(k, o[0] - r - 0.16, o[0] + r + 0.16, o[1] + o[3], o[1] + o[3] + 0.3, 0.1, s, { under: true }); if (t[0] === 'w' || t === 'a') V.slab(k, o[0] - r - 0.12, o[0] + r + 0.12, o[1] - 0.16, o[1], 0.14, s, { under: true }); });
  }

  Object.keys(H).forEach(function (id) {
    var h = H[id], P = L.wound(h.P), b = [h.P[0], h.P[1], h.P[2], h.P[5]], F = [h].concat(h.g || []), i, n = P.length / 2, rest = [], cuts = [];
    F.forEach(function (g) { g.ew = g.f[0] === 'w' || g.f[0] === 'e'; g.w = g.w || (g.ew ? b[3] - b[1] : b[2] - b[0]); });
    for (i = 0; i < n; i++) { var j = (i + 1) % n; if (!F.some(function (g) { var q = g.ew ? 0 : 1, l = g.f[1 + q]; return Math.abs(P[i * 2 + q] - l) < 0.1 && Math.abs(P[j * 2 + q] - l) < 0.1; })) rest.push(i); } for (i = 0; i < h.cut.length; i += 2) cuts.push([h.cut[i], h.cut[i + 1], 1.5]);
    var side = h.gable || (h.s === 'smRed' || h.s === 'hredP' ? 'vParty' : h.s === 'smTawn' ? 'vParty' : h.s);
    L.add(id, {
      x: (b[0] + b[2]) / 2, z: (b[1] + b[3]) / 2, near: 110, local: true, cut: cuts,
      shell: function (k) {
        k.prism(P, 0, h.y, side, { sides: rest }); F.forEach(function (g) { wall(k, h, g); });
        k.at(); if (h.y2) { k.prism(h.up ? P : L.grow(P, -2), h.y, h.y2, h.up || side, { top: 'gravel' }); if (!h.up) k.cap(P, h.y, 'gravel'); } else if (h.roof) mans(k, b, h.y, h.roof[0], h.roof[1]); else k.cap(P, h.y, 'gravel'); k.solid((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, (b[2] - b[0]) / 2 - 0.05, (b[3] - b[1]) / 2 - 0.05, 0, h.y2 || h.y);
      },
      detail: function (k) {
        F.forEach(function (g) { trim(k, h, g); if (g.more) g.more(k); }); k.at();
      }
    });
  });

  // Amster Yard, 211-215 East 49th (1870, made over 1945): two houses of red brick over a stone ground floor, the east one a bay that steps out over the pavement, and
  // between them an arch you can walk through into the court behind, with its white-painted walls, slate walks and ivy
  S('smCourt', { kind: 0, tex: 'brick', wall: '#d9d6cc', bay: 2, fh: 2, rough: 0.85 });
  var AY = {
    w: [[1267.8, -335.8], [1275.15, -335.8]], n: [[1281.2, -349.1], [1265.7, -349.1]], bay: [[[1275.15, -335.8], [1277, -334.5]], [[1277, -334.5], [1279.2, -334.5]], [[1279.2, -334.5], [1281.2, -335.7]]],
    A: [1265.7, -349.1, 1275.15, -349.1, 1275.15, -335.8, 1267.8, -335.8, 1267.8, -341.7, 1267, -341.7], B: [1275.15, -349.1, 1281.2, -349.1, 1281.2, -335.7, 1279.2, -334.5, 1277, -334.5, 1275.15, -335.8], px: 1273.4, pw: 1.1, ph: 2.5
  };
  // a wall from a to b with its openings; an opening marked 'o' is left open
  function yard(k, a, b, y0, y1, s, o) {
    var l = V.front(k, a, b), all = o.map(function (q) { var r = q[2] / 2, x = q[0], y = q[1], u = y + q[3]; return (q[4] || '').indexOf('a') >= 0 ? k.arch(x, y, q[2], q[3], 9) : [x - r, y, x + r, y, x + r, u, x - r, u]; });
    k.face(0, 0, l, 0, 0, [0, y0, l, y0, l, y1, 0, y1], all, s, { deep: 0.28, noFoot: true });
    o.forEach(function (q, i) { var t = q[4] || 'w', G = all[i], r = q[2] / 2, st = t[0] === 'd' ? 'smDoor' : t === 's' ? 'winBig' : 'smSash', n = k.n, m = G.length / 2, j; if (t[0] === 'o') return; for (j = 0; j < m; j++) { var u = G[j * 2] - q[0] + r, v = G[j * 2 + 1] - q[1]; k.v(G[j * 2], G[j * 2 + 1], -0.27, 0, 0, 1, st === 'winBig' ? u : u / q[2], st === 'winBig' ? v : v / q[3] * 2, st, 0); } for (j = 1; j + 1 < m; j++) k.t(n, n + j, n + j + 1); }); return l;
  }
  function sills(k, o, s) { o.forEach(function (q) { var r = q[2] / 2; if (q[4]) return; V.slab(k, q[0] - r - 0.12, q[0] + r + 0.12, q[1] - 0.15, q[1], 0.12, s, { under: true }); V.slab(k, q[0] - r - 0.12, q[0] + r + 0.12, q[1] + q[3], q[1] + q[3] + 0.26, 0.08, s, { under: true }); }); }
  var ayUp = [5.1, 8.2, 11.3].reduce(function (l, y) { return l.concat(row([1.25, 3.68, 6.1], y, 1.05, 1.85)); }, []), ayBay = row([1.13], 4.6, 1.15, 2.1).concat(row([1.13], 7.8, 1.15, 1.8));
  L.add('amsterYard', {
    x: 1273.5, z: -342, near: 110, local: true, cut: [[1274.5, -341.4, 1.5]],
    shell: function (k) {
      var px = AY.px, r = AY.pw, u = px - AY.w[0][0];
      yard(k, AY.w[0], AY.w[1], 0, 3.9, 'limeP', [[1.1, 0.15, 1, 2.6, 'd'], [2.9, 1, 1.15, 1.9], [u, 0, r * 2, AY.ph, 'oa']]); yard(k, AY.w[0], AY.w[1], 3.9, 14.3, 'smRed', ayUp);
      AY.bay.forEach(function (f, j) { yard(k, f[0], f[1], 0, 3.7, 'limeP', [[1.1, 0.5, 1.6, 2.6, 's']]); yard(k, f[0], f[1], 3.7, 10.6, 'smRed', ayBay); });
      // the back, on the court
      yard(k, AY.n[0], [1275.15, -349.1], 0, 10.6, 'smCourt', [[1.4, 0, 1.1, 2.3, 'd'], [3.7, 0.9, 1.7, 1.6], [1.6, 4.4, 1.1, 1.7], [4.2, 4.4, 1.1, 1.7], [1.6, 7.6, 1.1, 1.6], [4.2, 7.6, 1.1, 1.6]]);
      yard(k, [1275.15, -349.1], AY.n[1], 0, 14.3, 'smCourt', [[1275.15 - px, 0, r * 2, AY.ph, 'oa']].concat([4.6, 7.8, 11].reduce(function (l, y) { return l.concat(row([1.8, 4.7, 7.6], y, 1.1, 1.7)); }, [])));
      // the party walls, and the way through
      k.at(); [[1267.8, -335.8, 1267.8, -341.7], [1267.8, -341.7, 1267, -341.7], [1267, -341.7, 1265.7, -349.1]].forEach(function (w) { V.front(k, [w[2], w[3]], [w[0], w[1]]); var l = Math.hypot(w[2] - w[0], w[3] - w[1]); k.quad([0, 0, 0], [l, 0, 0], [l, 14.3, 0], [0, 14.3, 0], 'vParty'); });
      V.front(k, [1281.2, -335.7], [1281.2, -349.1]); k.quad([0, 0, 0], [13.4, 0, 0], [13.4, 10.6, 0], [0, 10.6, 0], 'vParty'); V.front(k, [1275.15, -335.8], [1275.15, -349.1]); k.quad([0, 10.6, 0], [13.3, 10.6, 0], [13.3, 14.3, 0], [0, 14.3, 0], 'vParty'); k.at();
      k.quad([px - r, 0, -336.05], [px - r, 0, -348.85], [px - r, 3.6, -348.85], [px - r, 3.6, -336.05], 'smCourt', { n: [1, 0, 0] }); k.quad([px + r, 0, -348.85], [px + r, 0, -336.05], [px + r, 3.6, -336.05], [px + r, 3.6, -348.85], 'smCourt', { n: [-1, 0, 0] }); k.quad([px - r, 3.6, -336.05], [px - r, 3.6, -348.85], [px + r, 3.6, -348.85], [px + r, 3.6, -336.05], 'smCourt', { n: [0, -1, 0] });
      k.cap(AY.A, 14.3, 'gravel'); k.cap(AY.B, 10.6, 'gravel'); k.parapet(AY.B, 10.6, 0.5, 'limeP', 0.3); k.parapet(AY.A, 14.3, 0.5, 'limeP', 0.3);
      k.solid((1267.6 + px - r) / 2, -342.45, (px - r - 1267.6) / 2, 6.6, 0, 14.3); k.solid((px + r + 1281.2) / 2, -342.45, (1281.2 - px - r) / 2, 6.6, 0, 10.6); k.solid(px, -342.45, r + 0.2, 6.6, 3.6, 14.3);
    },
    detail: function (k) {
      var u = AY.px - AY.w[0][0], l = V.front(k, AY.w[0], AY.w[1]); V.slab(k, 0, l, 3.7, 4.05, 0.18, 'limeP', { under: true }); sills(k, ayUp.concat([[2.9, 1, 1.15, 1.9]]), 'limeP'); V.ring(k, u, AY.ph, AY.pw * 2, 0.3, 0.12, 'limeP', { n: 9, inner: false, key: true }); V.run(k, 0, l, 13.7, V.crown(0.6, 0.45), 'limeP');
      [-1, 1].forEach(function (s) { V.lantern(k, u + s * 1.45, 2.3, 0.3, 0.55, 'vIron'); });
      // the iron gate stands open against the walls
      [-1, 1].forEach(function (s) { V.fence(k, u + s * 1, -0.35, u + s * 1, -1.35, 0, 2.3, { gap: 0.16 }); });
      AY.bay.forEach(function (f) { var w = V.front(k, f[0], f[1]); V.slab(k, 0, w, 3.5, 3.85, 0.18, 'limeP', { under: true }); V.slab(k, 0, w, 10.2, 10.65, 0.25, 'limeP', { under: true }); sills(k, ayBay, 'limeP'); });
      V.front(k, AY.n[0], AY.n[1]); V.ivy(k, 5.6, 6.7, 0, 8, 3); V.ivy(k, 10, 13.5, 0, 6, 5); [6.4, 9.2].forEach(function (x, i) { V.lantern(k, x, 2.4, 0.3, 0.55, 'vIron'); });
      // the court: slate walks round a bed of shrubs, two benches
      k.at(1276.4, -355.5, 0); k.box(0, 0, 7, 12, 0, 0.05, 'slate', { plain: true, top: 'slate' }); k.box(0, -1, 3, 6, 0.05, 0.4, 'smCourt', { plain: true, top: 'hedge' }); [[-0.8, -3, 0.62, 1.3], [0.5, -2.1, 0.5, 1], [-0.4, -0.7, 0.7, 1.5], [0.8, 0.2, 0.55, 1.1], [-0.7, 1.2, 0.5, 1]].forEach(function (q, i) { k.lathe(q[0], q[1], [[q[2] * 0.6, 0.35], [q[2], 0.4 + q[3] * 0.45], [q[2] * 0.7, 0.4 + q[3] * 0.85], [0, 0.4 + q[3]]], 9, i % 2 ? 'leafB' : 'leafA'); });
      [-1, 1].forEach(function (s) { k.box(s * 2.7, 1, 0.5, 1.6, 0.05, 0.48, 'vIron', { plain: true, top: 'vIron' }); k.solid(1276.4 + s * 2.7, -354.5, 0.25, 0.8, 0, 0.48); }); k.solid(1276.4, -356.5, 1.5, 3, 0, 0.9);
    }
  });

  // The Armenian cathedral on Second Avenue at 34th (1968): smooth pale limestone in the shape of a cross with low gables, tall slots for windows, and over the
  // crossing a round drum under a cone of gold. The parish house stands behind it. Outline and heights are the City's; the openings are ours
  S('smVar', { kind: 0, tex: 'stone', wall: '#cbc1ad', bay: 2.4, fh: 1.2, jw: 1.6, jh: 0.8, rough: 0.75 }); S('smVarW', { kind: 1, bay: 2.6, fh: 3.8, w: 1.1, h: 2.3, sill: 0.8, n: 1, dep: 0.25, px: 1, py: 1, fr: 0.05, tex: 'stone', wall: '#cbc1ad', sp: '#b9ae98', mu: '#4a463e', bl: 0.3, e: 0.6, rough: 0.75 });
  S('smVarS', { kind: 4, tex: 'stucco', wall: '#c98a4e', sp: '#2b2f3c', glow: 0.55, grit: 0.4 }); S('smVarG', { kind: 0, tex: 'stucco', wall: '#d2a03c', rough: 0.32, metal: 0.85, grit: 0.2 });
  var VC = [1449.7, 814.6], box4 = function (a, b, c, d) { return [a, b, c, b, c, d, a, d]; };
  // one arm's end: a wall with its gable, slots, and a round-headed recess (or a door) in the middle
  function arm(k, w, door) {
    var H = [k.arch(w / 2, door ? 0.3 : 4.5, door ? 3 : 1.5, door ? 8.2 : 9.2, 10)]; [-0.34, -0.22, 0.22, 0.34].forEach(function (f, i) { H.push(k.arch(w / 2 + f * w, 3, 0.75, i === 0 || i === 3 ? 8.5 : 11, 6)); });
    k.face(-w / 2, 0, w / 2, 0, 0, [0, 0, w, 0, w, 18, w / 2, 22.9, 0, 18], H, 'smVar', { off: 0.35, deep: -0.13, fill: 'smVarS' });
  }
  L.add('armenianCathedral', {
    x: 1452.4, z: 816.7, near: 170, high: 20, cut: [[1452.4, 816.7, 2]],
    shell: function (k) {
      var x = VC[0], z = VC[1], we = box4(1437.2, 807.6, 1462, 821.4), ns = box4(1442.6, 802.1, 1456.3, 831.5), W = function (P, y, s) { k.prism(P, 0, y, s); k.cap(P, y, 'gravel'); k.parapet(P, y, 0.5, 'smVar', 0.3); };
      k.flood = ['#ffe2b0', 0.7, 0.4, 2, 30]; k.prism(we, 0, 18, 'smVar'); k.prism(ns, 0, 18, 'smVar'); k.at((1437.2 + 1462) / 2, z - 0.1, 0); k.gable(-12.4, 12.4, -6.9, 6.9, 18, 22.9, 'limeP', 'smVar', 0.3); k.at(x - 0.25, 816.8, PI / 2); k.gable(-14.7, 14.7, -6.85, 6.85, 18, 22.9, 'limeP', 'smVar', 0.3); k.at();
      [[1437.2, 802.1, 1442.6, 807.6], [1456.3, 802.1, 1462, 807.6], [1437.2, 821.4, 1442.6, 827.5], [1456.3, 821.4, 1462.2, 827.4]].forEach(function (b) { W(box4(b[0], b[1], b[2], b[3]), 17.2, 'smVar'); });
      var A = [1462, 809.3, 1466.5, 809.3, 1469.2, 812.2, 1469.2, 817.1, 1466.1, 820, 1462, 820]; k.prism(A, 0, 19, 'smVar'); k.cap(A, 19, 'gravel'); k.cornice(A, 18.6, [[0, 0], [0.3, 0.2], [0.3, 0.7], [0, 0.7]], 'smVar');
      // the drum and its golden hat
      k.lathe(x, z, [[7.1, 18], [7.1, 28.4]], 16, 'smVar', { flat: true }); k.lathe(x, z, [[7.1, 28.4], [7.55, 28.7], [7.55, 29.2], [7.2, 29.3]], 16, 'smVar', { flat: true }); k.lathe(x, z, [[7.35, 29.2], [0.12, 37.6]], 16, 'smVarG', { flat: true });
      k.box(x, z, 0.22, 0.22, 37.4, 40, 'smVarG', { plain: true, top: 'smVarG' }); k.box(x, z, 0.2, 1.4, 38.9, 39.1, 'smVarG', { plain: true, top: 'smVarG', under: true });
      E.front(k, 'w', 1437.2, 814.5); arm(k, 13.8, true); E.front(k, 'n', x - 0.25, 802.1); arm(k, 13.7); E.front(k, 's', x - 0.25, 831.5); arm(k, 13.7); k.at(); k.flood = null;
      W([1469.2, 802.4, 1477.6, 802.4, 1477.6, 827.4, 1462.2, 827.4, 1462.2, 820, 1466.1, 820, 1469.2, 817.1], 9.3, 'smVarW'); W([1462, 802.4, 1469.2, 802.4, 1469.2, 812.2, 1466.5, 809.3, 1462, 809.3], 9.3, 'smVarW'); W([1459.1, 827.4, 1477.6, 827.4, 1477.7, 861.9, 1459.3, 861.9], 13.4, 'smVarW');
      k.solid(1449.6, 816.8, 12.4, 14.7, 0, 18); k.solid(1469.8, 814.8, 7.8, 12.6, 0, 9.3); k.solid(1468.4, 844.6, 9.3, 17.3, 0, 13.4);
    },
    detail: function (k) {
      var x = VC[0], z = VC[1], i; for (i = 0; i < 16; i++) { var a = (i + 0.5) * PI / 8; k.at(x + Math.sin(a) * 7.0, z + Math.cos(a) * 7.0, a); if (i % 2) { V.slab(k, -0.32, 0.32, 21.4, 26.4, 0.07, 'smBlack'); V.ring(k, 0, 26.4, 0.64, 0.2, 0.18, 'smVar', { n: 7 }); } [-1.25, 1.25].forEach(function (d) { V.slab(k, d - 0.12, d + 0.12, 19, 28.4, 0.12, 'smVar'); }); }
      E.front(k, 'w', 1437.2, 814.5); V.ring(k, 0, 8.5, 3, 0.35, 0.6, 'smVar', { n: 11, inner: false }); V.ring(k, 0, 8.5, 4.4, 0.3, 0.5, 'smVar', { n: 11, inner: false }); k.box(0, 1.6, 9, 3.2, 0, 0.18, 'granite', { plain: true, top: 'granite' }); k.box(0, 0.9, 7, 1.8, 0.18, 0.36, 'granite', { plain: true, top: 'granite' }); V.slab(k, -1.45, 1.45, 0.36, 3.6, 0.2, 'bronze', { z0: -0.1 }); V.slab(k, -0.03, 0.03, 0.4, 3.6, 0.22, 'smBlack', { z0: -0.1 });
    }
  });
})();
