/*
 * Houses that photographs moved from one list to another: they stood in the City's model as plain blocks or lofts, and are row houses, iron fronts (villagesseen.js) or buildings of their
 * own (villagesphoto.js). Loaded after villageblocksdata.js and before anything is built of it.
 */
(function () {
  'use strict';
  var V = RP.Villages, W = { stone: 'vWhite', tr: 'white' }, out = [], T = V.REPAINT || {};
  // address: [kind, windows, floors, stoop, door, shop?, what the photograph showed]; false: built elsewhere
  var TO = {
    '218 East 5th': ['ital', 3, 5, 0.9, 0, 0, { home: 1, c: 'hot', dc: 'vWhite', stone: 'hhotP', tr: 'pink', stoop: 'hhotP' }], '216 East 5th': ['ital', 3, 5, 0.9, 0, 0, { home: 1, c: 'plum', stone: 'tgrey', tr: 'grey' }], '31 Great Jones': ['ital', 3, 3, 0, 0, 1, { c: 'crim', arch: true, stone: 'vBlack', tr: 'black' }],
    '117 MacDougal': ['ital', 4, 4, 0, 0, 1, { c: 'crim', arch: true, stone: 'vBrown', tr: 'red', studio: true, st: 3 }],
    '620 Broadway': false, '678 Broadway': false, '734 Broadway': false, '421 East 6th': false, '185 West 4th': false, '50 West 10th': false, '40 West 10th': false, '686 Broadway': false, '48 Bond': false, '17 Jones': false
  };
  var PAINT = { '716 Broadway': ['deep', 'round'], '54 Bleecker': ['grey'], '21 Bond': ['red'], '676 Broadway': ['brown', 'round'], '55 West 11th': ['tan'], '59 West 12th': ['tan'] };
  [V.BLOCKS, V.MOREBLOCKS, V.BLOFTS, V.CHLOFTS, V.PLAINLOFTS].forEach(function (list) { (list || []).forEach(function (G) { for (var i = G.length - 1; i >= 0; i--) {
    var r = G[i], t = TO[r[0]], c = PAINT[r[0]], q; if (c) { r[5] = c[0]; if (c[1]) r[6] = c[1]; r.seen = true; } else if ((q = T[r[1] + ',' + r[2]])) { r[5] = q === 'deep' ? q : 'red'; r.seen = true; }
    if (t === undefined) continue; G.splice(i, 1); if (!t || out.some(function (o) { return o[0] === r[0]; })) continue;
    var F = [r[8][0]]; r[8].slice(1).forEach(function (s) { F.push(s, 3); }); q = [r[0], r[1], r[2], r[3], r[4], r[5], t[0], t[1], t[2], t[3], t[4], t[5], F, r[12] || [], (r[9] || []).filter(function (u) { return u[0] > r[4]; })]; V.seeing(q, t[6]); out.push(q);
  } }); });
  var G = out.map(function (r) { return [r]; }); V.split(G, 'rows'); V.rows(G, 'seen'); G.forEach(function (g) { V.ROWS.push(g); });
})();
