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
    '620 Broadway': false, '678 Broadway': false, '734 Broadway': false, '421 East 6th': false, '185 West 4th': false, '50 West 10th': false, '40 West 10th': false, '686 Broadway': false, '48 Bond': false, '17 Jones': false,
    // Broadway: villagesbway.js, and the iron fronts in villagesseen.js
    '656-666 Broadway': false, '668-674 Broadway': false, '684 Broadway': false, '696-702 Broadway': false, '708 Broadway': false, '710 Broadway': false, '4 Av 2686': false, 'Broadway 2680': false,
    '628-630 Broadway': false, '648 Broadway': false, '650 Broadway': false, '653 Broadway': false, '657-659 Broadway': false, 'Broadway 2684': false, '836-838 Broadway': false,
    // villagessheridan.js
    '101 Seventh Avenue South': false,
    // villagesseventh.js
    '173 Seventh Avenue South': false, '71 Seventh Avenue South': false, 'Bleecker St 3225': false, '126 Waverly Place': false,
    // villagesbeside.js
    '123-129 Greenwich Avenue': false, '31-33 West 12th': false, '5 Av 2596': false, '14 Christopher': false, '121 Charles': false, 'Perry St -496': false, 'W 13 St 527': false,
    // villagesdoors.js
    'E 7 St 2348': false, 'E 13 St 1987': false, 'E 13 St 681': false, 'E 13 St 684': false, 'E Houston St 1826': false, 'Av B 2528': false, '727-729 Washington': false,
    '233 East 5th': ['ital', 3, 5, 0.9, 0, 0, { home: 1, c: 'cream', stone: 'vBrown', tr: 'brown' }], '235 East 5th': ['ital', 3, 5, 0.9, 0, 0, { home: 1, c: 'cream', stone: 'vBrown', tr: 'brown' }],
    // villagesspot.js
    'E 9 St 2119': false, 'Varick St 3767': false, 'Hudson St 3533': false, 'Varick St 3794': false, 'Hudson St 3885': false, 'Varick St 4012': false, 'Varick St 4062': false, '281 Sixth Avenue': false, 'Washington Sq E 735': false, '7 Av S 3041': false, '132 MacDougal': false, '452 Sixth Avenue': false
  };
  var PAINT = { '2-10 Horatio': ['crimson'], '54 Eighth Avenue': ['deep'], '410 West 14th': ['dark', 'plain'], '305 West 12th': ['gold'], '302 West 12th': ['brown'], '1 Christopher': ['fawn'], '45 Christopher': ['brown'], '607 Hudson': ['crimson'], '296 Bleecker': ['crimson'], '10 Sheridan Square': ['fawn'], '3 Sheridan Square': ['brown'], 'E 13 St 790': ['lime'], '2 Av 2570': ['tan'], '375-379 Sixth Avenue': ['tan'], '2 Cornelia': ['lime'], '716 Broadway': ['deep', 'round'], '54 Bleecker': ['grey'], '21 Bond': ['red'], '676 Broadway': ['brown', 'round'], '55 West 11th': ['gold'], 'W 13 St 341': ['red'], '59 West 12th': ['tan'], 'Broadway 2609': ['terra', 'round'] };
  // lofts whose lower parts are buildings of their own (661 and 750 Broadway), and one that is three: a white tower, a low iron front (villagesseen.js), a red block with a corner on 3rd Street
  var ALONE = { '663-665 Broadway': 1, '754 Broadway': 1 }, THREE = { '687-691 Broadway': [
    ['691 Broadway', 902.6, 3252.1, [900.4, 3223.7, 935.7, 3226, 934.1, 3252.2, 904.4, 3251, 904.8, 3245.5, 899, 3245.1], 62.4, 'lime', 'round', 17, [1, 0], [[68, [905, 3232.4, 928.3, 3232, 928.1, 3235, 918.5, 3240.5, 904.8, 3235.5]]], 0, [[23.1, [899.9, 3236.9, 883, 3235.6, 878.7, 3233.5, 879.5, 3223.8, 900.3, 3225.1], [3], [6], 6], [30.4, [882, 3249.1, 883.2, 3235.8, 899.9, 3236.9, 899, 3245.1, 904.8, 3245.6, 904.4, 3251, 905.2, 3274.6, 869.5, 3272.5, 871, 3249]]]],
    ['683 Broadway', 917.5, 3283.6, [901.1, 3281.5, 904.7, 3281.8, 905.2, 3274.7, 930.8, 3276.3, 929.9, 3291.8, 900.5, 3289.9], 52.1, 'red', 'beaux', 14, [3, 4], [[55.4, [904.6, 3290.2, 904.9, 3286.1, 915.1, 3286.7, 914.8, 3290.8]]], 0, [[4.8, [869.4, 3272.5, 905.2, 3274.7, 904.7, 3281.8, 901.1, 3281.5, 900.6, 3289.2, 868.5, 3287.2], [5, 4], [6, 14], 1]]]] };
  V.CHLOFTS.forEach(function (G) { G.forEach(function (r) { if (r[0] === '837-843 Washington') r[9] = []; }); });   // (its glass top: villagesbeside.js)
  [V.BLOCKS, V.MOREBLOCKS, V.BLOFTS, V.CHLOFTS, V.PLAINLOFTS].forEach(function (list) { (list || []).forEach(function (G) { for (var i = G.length - 1, q; i >= 0; i--) {
    if (THREE[G[i][0]]) { q = THREE[G[i][0]]; q.forEach(function (n) { n.seen = true; }); G.splice.apply(G, [i, 1].concat(q)); continue; }
    var r = G[i], t = TO[r[0]], c = PAINT[r[0]]; if (ALONE[r[0]]) r[11] = []; if (c) { r[5] = c[0]; if (c[1]) r[6] = c[1]; r.seen = true; } else if ((q = T[r[1] + ',' + r[2]])) { r[5] = q === 'deep' ? q : 'red'; r.seen = true; }
    if (t === undefined) continue; G.splice(i, 1); if (!t || out.some(function (o) { return o[0] === r[0]; })) continue;
    var F = [r[8][0]]; r[8].slice(1).forEach(function (s) { F.push(s, 3); }); q = [r[0], r[1], r[2], r[3], r[4], r[5], t[0], t[1], t[2], t[3], t[4], t[5], F, r[12] || [], (r[9] || []).filter(function (u) { return u[0] > r[4]; })]; V.seeing(q, t[6]); out.push(q);
  } }); });
  var G = out.map(function (r) { return [r]; }); V.split(G, 'rows'); V.rows(G, 'seen'); G.forEach(function (g) { V.ROWS.push(g); });
})();
