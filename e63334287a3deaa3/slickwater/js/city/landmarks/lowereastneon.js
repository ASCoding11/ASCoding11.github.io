/*
 * Neon on the evening streets of the East Village and the Lower East Side: Avenue A, First and Second Avenue, Ludlow, Orchard, Rivington, Stanton. Night photographs (credits/lowereast.md)
 * show a tube sign at every second bar, slice shop and tattoo parlour. Which shop is what: the city's register (V.realShops); the words are only the trade. Drawn when one is near, nothing else added.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, E = RP.LowerEast;
  var W = { bar: ['BAR', 'COLD DRINKS', 'JUKEBOX', 'LIVE MUSIC'], rest: ['OPEN LATE', 'OPEN'], pizza: ['PIZZA', 'SLICES'], tattoo: ['TATTOO'], deli: ['OPEN 24 HRS', 'COLD CUTS'], sushi: ['SUSHI'], korean: ['BBQ'], chinese: ['NOODLES'], cafe: ['COFFEE'], diner: ['EAT'], music: ['RECORDS'], vintage: ['THRIFT'], smoke: ['OPEN'], fast: ['HOT DOGS'], barber: ['BARBER'], spa: ['PALMS READ'], liquor: ['WINE'] },
    C = ['neonRed', 'mkP', 'neonBlue', 'neonGreen', 'neonWarm', 'neonRed'];
  var ST = /^((Av A|1 Av|2 Av|Ludlow|Orchard|Rivington|Stanton) \d|\d+[^ ]* (Second Av|First {1,2}Av|Av A|Second Avenue|First Avenue|Avenue A|Ludlow|Orchard|Rivington|Stanton)$)/;
  function hash(s) { var h = 5, i; for (i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) % 99991; return h; }
  var Q = {}; V.ROWS.forEach(function (G) { G.forEach(function (r) { if (r.wing || !ST.test(r[0]) || r[1] < 1330) return; var q = Math.floor(r[1] / 64) + '_' + Math.floor(r[2] / 40); (Q[q] = Q[q] || []).push(r); }); });
  Object.keys(Q).forEach(function (q, n) {
    var G = Q[q], x = 0, z = 0; G.forEach(function (r) { x += r[1] / G.length; z += r[2] / G.length; });
    L.add('leNeon' + n, { local: true, x: x, z: z, near: 65, shell: function () {}, detail: [function (k) {
      V.realShops(); G.forEach(function (r) {
        var f = r.real && r.real[r[12][0]]; if (!f) return; var e = V.side(r[3], r[12][0]), l = V.front(k, e[0], e[1]), h = hash(r[0]), done = false;
        f.shops.forEach(function (s, i) {
          var w = W[s.K.name]; if (done || !w || (h + i) % 5 > 2 && s.K.name !== 'bar' && s.K.name !== 'tattoo') return; done = true; w = w[(h >> 3) % w.length]; var c = C[(h >> 5) % C.length], m = Math.max(1, Math.min(l - 1, s.at * f.cw + s.c * f.cw / 2 || l / 2)), y = 2.12, t = Math.min(0.26, 1.7 / V.width(w, 1));
          V.text(k, w, m, y, t, 0.13, c, { neon: 0.02 }); var b = V.width(w, 1) * t / 2 + 0.12; [[y - 0.12, 0], [y + t + 0.12, 0]].forEach(function (p) { k.tube([[m - b, p[0], 0.13], [m + b, p[0], 0.13]], 0.016, 4, c === 'neonBlue' ? 'neonRed' : 'neonBlue'); });
        });
      });
    }] });
  });
})();
