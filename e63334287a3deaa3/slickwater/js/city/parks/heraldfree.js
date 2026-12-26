/*
 * Small houses that the parks build themselves (washrooms, kiosks, the monument on Herald Square) are also in the lists of plain houses, some with a shop in them: scripts made
 * those lists from the City's records. They go here, before city/landmarks/villages.js reads the lists. The Lower East Side's: highlinefree.js. How they were found: every small
 * house of assets/parks/*.json ('h') that lies inside an outline of a list.
 */
(function () {
  'use strict';
  var V = RP.Villages, OURS = ['Hudson Blvd E -984', '294 10 Av', '833 First Av', '1 Herald Square', '894 Av Of The Americas', '69 East 17th', 'West St -511', 'West St -758'];
  if (V) ['ROWS', 'BLOCKS', 'MOREBLOCKS', 'PLAINLOFTS'].forEach(function (n) { if (V[n]) V[n] = V[n].map(function (G) { return G.filter(function (r) { return OURS.indexOf(r[0]) < 0; }); }).filter(function (G) { return G.length; }); });
  if (RP.City && RP.City.cuts) RP.City.cuts['pk-hud10'] = { k: '-2_13', b: 30 };   // (and the City's own house there)
  if (RP.City && RP.City.cuts) { RP.City.cuts['pk-egg'] = { k: '-4_3', b: 11 }; RP.City.cuts['pk-dag'] = { k: '6_-1', b: 5 }; RP.City.cuts['pk-chelsea'] = { k: '-3_5', b: 2 }; }
  // (Tompkins Square's comes into the lists later, villagebigdata.js, and the lists are read all together in villageblocks.js: so it is taken out on the way)
  if (V) { var MB = V.MOREBLOCKS; Object.defineProperty(V, 'MOREBLOCKS', { configurable: true, enumerable: true, get: function () { return MB; }, set: function (l) { MB = l.map(function (G) { return G.filter(function (r) { return r[0] !== 'E 10 St 1983'; }); }).filter(function (G) { return G.length; }); } }); }
  // (and the list of shops at street level puts no shop front before them)
  var P = [[254, 812], [302, 1029], [291, 1029], [866, 2262], [-510.8, 3457.2], [-758, 2948.3], [1247, 4774], [1650, 5035.3], [1950, 4890.5]], S = RP.Shopfront, near = S && S.near;
  if (near) S.near = function (a, b) { var x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; return P.some(function (p) { return Math.abs(p[0] - x) < 9 && Math.abs(p[1] - z) < 9; }) ? null : near(a, b); };
  var A = RP.Landmarks && RP.Landmarks.by && RP.Landmarks.by.washingtonArch; if (A) { A.detail = null; A.near = 0; }   // (washington.js carves it)
})();
