/*
 * Houses of the East Village that photographs show plainly (credits/lowereast.md): the older lists drew them from their year and width alone. Each line takes a house out of V.ROWS, keeps its measured outline
 * and height, and gives it to the Lower East Side's builder (lowereast.js), which knows painted cornices, fire stairs in colour, bands and lofts.
 * The house numbers are those of the City's lots (NYC Open Data 64uk-42ks) under each outline.
 *   [x, z, address, wall, family, windows, storeys, heads, cornice, extras, trim, year, { tin, es, shops, n2: windows on the other street ... }]
 */
(function () {
  'use strict';
  var V = RP.Villages, E = RP.LowerEast;
  [
    [1447.9, 2914.4, '132 Second Avenue', 'tan', 'old', 4, 6, 'cap', 'deep', 'bqpe', 'stone', 1895, { tin: 'verdi', es: 'black', n2: 6, shops: [{ name: 'RIBS UNTIL MIDNIGHT', c: 'green', aw: 'Red', flat: 0 }] }],
    [1392.4, 2916.8, '35 St Marks', 'ochre', 'loft', 4, 5, 'flat', 'gone', 'e', 'stone', 1925, { es: 'black', n2: 4 }],
    [1449.7, 2641.7, '188 Second Avenue', 'phil', 'old', 4, 6, 'band', 'deep', 'bqpe', 'cream', 1897, { tin: 'cream', es: 'black', n2: 8 }],
    [1446.3, 3331.5, '50 Second Avenue', 'cream', 'old', 5, 6, 'round', 'trip', 'bpe', 'cream', 1890, { tin: 'black', es: 'black', n2: 6 }],
    [1453.9, 3177.3, '84 Second Avenue', 'yellow', 'pre', 3, 4, 'cap', 'dent', '', 'green', 1841, { tin: 'green' }],
    [1457.8, 2872.1, '144 Second Avenue', 'lime', 'loft', 2, 3, 'flat', 'step', '', 'brown', 1926, { shops: [{ name: 'BORSCHT AT ALL HOURS', c: 'black', aw: 'Green' }] }],
    [1622.3, 2739.8, '171 First Avenue', 'dark', 'loft', 3, 5, 'flat', 'brac', '', 'black', 1880, { tin: 'black' }],
    [1625.7, 2731.3, '173 First Avenue', 'red', 'pre', 4, 5, 'flat', 'gone', 'e', 'stone', 1870, { es: 'red' }],
    [1631.9, 2845, '147 First Avenue', 'sky', 'pre', 3, 4, 'flat', 'simp', 'e', 'black', 1870, { tin: 'black', es: 'black', shops: [{ name: 'BIG CLOUD COFFEE', c: 'black' }] }],
    [1635.9, 2836.8, '149 First Avenue', 'orange', 'pre', 3, 5, 'flat', 'arch', 'e', 'red', 1880, { tin: 'red', es: 'red' }],
    [1634.1, 3296.9, '49 First Avenue', 'ochre', 'mod', 5, 4, 'none', 'step', 'xe', 'stone', 1925, { es: 'black', n2: 6 }],
    [1797.7, 2952.2, '122 St Marks', 'phil', 'old', 6, 6, 'cap', 'deep', 'bqpe', 'cream', 1898, { tin: 'black', es: 'black' }],
    [1808.7, 2951.6, '126 St Marks', 'phil', 'old', 6, 6, 'cap', 'deep', 'bqpe', 'cream', 1898, { tin: 'black', es: 'black' }],
    [1392.1, 2992.2, '119 Second Avenue', 'buff', 'old', 7, 7, 'none', 'simp', '', 'lime', 2023, { sides: [3, 0, 12], tin: 'black' }],
    [1836.3, 3021.5, '109 Avenue A', 'cream', 'loft', 3, 7, 'flat', 'step', '', 'lime', 1908, { sides: [0] }],
    [1842.4, 2526.6, '211 Avenue A', 'phil', 'old', 7, 6, 'jack', 'gone', 'bqe', 'cream', 1899, { es: 'black', more: [12, 1] }]
  ].forEach(function (q) {
    var r = null, X = q[12], s, i; V.ROWS.forEach(function (G) { G.forEach(function (o) { if (!o.wing && Math.hypot(o[1] - q[0], o[2] - q[1]) < 0.3) r = o; }); }); 
    if (!r) RP.Landmarks.list.some(function (o, i) { var b = o.rows && o.rows.length === 1 && o.rows[0]; if (!b || Math.hypot(b[1] - q[0], b[2] - q[1]) > 0.3) return false; RP.Landmarks.list.splice(i, 1); delete RP.Landmarks.by[o.id]; r = b.slice(); r[12] = X.sides; r.low = []; r.up = b[9] || []; return true; });   // (one of the wide houses, V.BLOCKS)
    if (!r) { console.warn('East Village: no house at ' + q[2]); return; }
    s = r[12].slice(); if (X.n2) for (i = 2; i < s.length; i += 2) s[i] = X.n2;
    var all = function (y0, w) { return [y0, w[0], w[1], w[1].map(function (v, i) { return i; })]; }; X.b = (r.low || []).map(all.bind(null, 0)).concat((r.up || []).map(all.bind(null, r[4])));
    if (X.more) s = s.concat(X.more);
    // (its lower parts with a wall on the other street are houses of their own in that list, `wing`: they come along, in the same wall, or the older list would keep them and landmarks.js leave ours out)
    var G2 = [[q[2], r[1], r[2], r[3], r[4], q[3], q[4], q[5], q[6], 0, q[5] >> 1, 1, s, q[7], q[8], q[9], q[10], q[11], [], X]]; E.TAKE.push([r[1], r[2]]);
    V.ROWS.forEach(function (G) { G.forEach(function (o) { if (o.wing !== r) return; E.TAKE.push([r[1], r[2]]); G2.push([q[2] + ' side', o[1], o[2], o[3], o[4], q[3], q[4], o[7], o[8], 0, 0, 1, o[12], q[7], 'simp', '', q[10], q[11], [], { tin: X.tin }]); }); });
    E.ROWS.push(G2); if (X.shops) V.NAMED[q[2]] = X.shops[0];
  });
})();
