// The corner bars of the Village people meet at, in houses of V.ROWS (villagerows.js, villageplain.js): V.NAMED gives a house its front, V.CORNERS (address|side) the one
// round the corner, V.EXTRA what hangs there. The places are real, names and signs are ours; made from general knowledge, without photographs.
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, S = function (n, c) { L.style(n, { kind: 0, tex: 'stucco', wall: c, rough: 0.9, grit: 0.3 }); }; S('kbCream', '#e6dcc3'); S('kbRed', '#8e2620'); S('kbGreen', '#24483a'); S('kbInk', '#1b1c1e');
  // name: address -> { shop, sides: [the front along that side, or null], t: the neon words in the windows [words, place 0..1, colour, which front], up: an upright sign on the corner }
  var B = {
    // Jane Street and West 4th: worn dark wood, a red neon sign over the door, a beer sign in every window
    '331 West 4th': { c: 'wood', name: 'THE JANE CORNER', neon: 'neonRed', w: [['BURGERS', 0.25, 'neonWarm', 0], ['BEER', 0.8, 'neonRed', 0], ['CHILI', 0.3, 'neonBlue', 1], ['BAR', 0.65, 'neonRed', 1]], up: 'BAR' },
    // Waverly Place and West 10th: the oldest gay bar in the city, in a house of 1826, cream and plain, lit all year
    '188 Waverly Place': { c: 'cream', name: 'THE SIP', ink: 'kbInk', w: [['BAR', 0.3, 'neonRed', 0], ['GRILL', 0.7, 'neonWarm', 0], ['OPEN', 0.4, 'neonPink', 1]], flag: true },
    // MacDougal Street and Minetta Lane: black glass and red neon, as in 1937
    '111 MacDougal': { c: 'black', name: 'THE BROOK TAVERN', neon: 'neonRed', w: [['BAR', 0.2, 'neonRed', 0], ['CHOPS', 0.8, 'neonWarm', 0], ['BAR', 0.5, 'neonRed', 1]], up: 'TAVERN', to: 0.62 },
    // Bank Street and Waverly Place: a low green front behind ivy, small panes
    '16 Bank': { c: 'green', name: 'THE GARDEN INN', ink: 'vGold', w: [], warm: true, ivy: true },
    // Grove Street off Seventh Avenue South: two bars with a piano
    '59 Grove': { c: 'red', name: 'THE PIANO CELLAR', ink: 'vGold', neon: null, w: [['SHOW TUNES', 0.5, 'neonPink', 0]], warm: true },
    '57 Grove': { c: 'black', name: 'THE NIGHTCAP', neon: 'neonBlue', w: [['JAZZ', 0.25, 'neonRed', 0], ['BLUES', 0.75, 'neonBlue', 0]] },
    // Hudson and West 10th: longhorns, ropes and tables on the walk
    '519 Hudson': { c: 'red', name: 'THE LASSO ROOM', ink: 'kbCream', aw: 'Stripe', cafe: true, w: [['CHILI', 0.3, 'neonWarm', 0], ['BAR', 0.8, 'neonRed', 0], ['BBQ', 0.4, 'neonPink', 1]], up: 'EATS' },
    // Hudson and Morton: the women's bar
    '436 Hudson': { c: 'navy', name: 'MISS HUDSON', neon: 'neonPink', w: [['BAR', 0.3, 'neonPink', 0], ['GIRLS', 0.4, 'neonWarm', 1]], flag: true },
    // Washington and Bank: small, loud, on a corner of its own
    '733 Washington': { c: 'black', name: 'SLIM PICKINGS', neon: 'neonWarm', w: [['BAR', 0.25, 'neonRed', 0], ['EATS', 0.75, 'neonWarm', 0], ['COLD BEER', 0.5, 'neonBlue', 1]], up: 'BAR' },
    // Avenue A and 2nd Street: two floors of glass and one number in neon
    'Av A 3408': { c: 'black', name: 'DEUCES', neon: 'neonRed', w: [['LIVE MUSIC', 0.3, 'neonBlue', 1], ['BAR', 0.5, 'neonRed', 0]], up: 'BAR' }
  };
  Object.keys(B).forEach(function (a) {
    var o = B[a], s = { c: o.c, name: o.name, ink: o.ink, neon: o.neon, aw: o.aw, warm: true, cafe: o.cafe }; V.NAMED[a] = s;
    if (o.to) V.CORNERS[a] = [[0, 0.96 - o.to, { c: 'green', name: 'SHOE REPAIR', ink: 'vCream' }], [1 - o.to, 1, s]];
    ['|1', '|2'].forEach(function (n) { V.CORNERS[a + n] = [[0.02, 0.98, Object.assign({}, s, { cafe: false })]]; });
    V.EXTRA[a] = function (k, F) {
      o.w.forEach(function (w) { var f = F[w[3]]; if (!f) return; var l = V.front(k, f.a, f.b), g = w[3] || !o.to ? 1 : o.to, h; l *= g; h = Math.min(0.26, 0.24 * l / V.width(w[0], 1)); V.text(k, w[0], l / g * (1 - g) + l * w[1], 2.05, h, 0.17, w[2], { neon: 0.02 }); });
      var f = F[0], g = F[1], l = V.front(k, f.a, f.b), end = g && Math.hypot(g.a[0] - f.b[0], g.a[1] - f.b[1]) < 1.5 ? 1 : 0, x = end ? l - 0.7 : 0.7;   // (the end of the front that is the corner)
      if (o.up) { V.slab(k, x - 0.13, x + 0.13, 4.7, 8, 1.1, 'kbInk', { z0: 0.25, under: true }); V.blade2(k, x + 0.14, x - 0.14, 0.68, 4.85, 3, o.up, 'neonRed', true); }
      if (o.flag) ['#c2362f', '#e08a2c', '#e8cc3f', '#3f8a4c', '#2f5fa8', '#6b3f8e'].forEach(function (c, i) { V.slab(k, x - 0.04, x + 0.04, 6.4 - i * 0.17, 6.57 - i * 0.17, 1.7, 'kbF' + i, { z0: 0.5, under: true }); });
    };
  });
  ['#c2362f', '#e08a2c', '#e8cc3f', '#3f8a4c', '#2f5fa8', '#6b3f8e'].forEach(function (c, i) { S('kbF' + i, c); });
  V.ROWS.forEach(function (G) { G.forEach(function (r) { var o = B[r[0]]; if (o) r[11] = r[11] & ~8 | (o.ivy ? 8 : 0); }); });   // (ivy only on the inn: elsewhere it hid the windows)
})();
