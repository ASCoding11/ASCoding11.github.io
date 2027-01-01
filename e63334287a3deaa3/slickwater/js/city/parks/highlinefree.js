/*
 * Two houses of the list 'West 14th to 23rd Street' (city/landmarks/lowereastwestnew.js, made by a script) reach on to the High Line's walk, because the script took crowns of trees
 * for walls. Put right here, before city/landmarks/lowereastnew.js builds them. The laser scan has at 509 West 20th nothing over the deck but trees, and at 450 West 17th the low
 * part's roof ends at z 2244.
 */
(function () {
  'use strict';
  var N = RP.LowerEast && RP.LowerEast.NEW; if (!N) return;
  // the washrooms of three parks, which the parks build (see heraldfree.js)
  [[1247.7, 4774], [1649.9, 5035.3], [1950.3, 4890.5]].forEach(function (q) { for (var i = N.length - 1; i >= 0; i--) if (N[i][1] === q[0] && N[i][2] === q[1]) N.splice(i, 1); });
  function of(name) { return N.filter(function (r) { return r[0] === name; })[0]; }
  function high(l, x0, z0, x1, z1) { for (var i = 0, q = l[2]; i < q.length; i += 2) if (q[i] < x0 || q[i] > x1 || q[i + 1] < z0 || q[i + 1] > z1) return false; return true; }   // (all of it in this box)
  var a = of('509 West 20'), b = of('450 West 17'), q, i;
  if (a) a[12] = a[12].filter(function (l) { return l[0] < 8.6; });
  if (b) {
    b[12] = b[12].filter(function (l) { return !(l[0] < 7 && high(l, -810, 2255, -801, 2280)); });
    b[12].forEach(function (l) { if (l[0] > 7) return; for (i = 0, q = l[2]; i < q.length; i += 2) if (q[i] < -806 && q[i + 1] > 2254 && q[i + 1] < 2258) q[i + 1] = 2244; else if (q[i] > -801.6 && q[i] < -801.45 && Math.abs(q[i + 1] - 2257.8) < 0.1) q[i + 1] = 2244; });
  }
})();
