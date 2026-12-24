/*
 * West 14th to 23rd Street, Seventh Avenue to the river: the private houses outside the landmark district, drawn with the Villages' house maker (V.house). Which one has a stoop,
 * how high, on which side and how far out it reaches was measured in the laser scan of 2017 (tools/landmarks/lowereaststoops.py), so a house without one had none that year.
 * The houses inside the district are the Chelsea chat's (chelsea-houses.js). Lines: lowereaststoopsdata.js; hand corrections by address: LOOK.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, E = RP.LowerEast, P0 = { plain: true }, LOOK = { '134 10 Av': { c: 'pink' } };
  function fronts(r) { var F = V.rowFront(r), o = LOOK[r[0]]; F.forEach(function (f, i) { if (r[13] && !i) f.yard = r[13]; if (o) Object.assign(f, o); }); return F; }
  function door(f) { var l = f._l || V.lay(f); return l.e + (l.di + 0.5) * l.bw; }
  function gaps(f, fn) { var len = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), x = door(f); [[0.05, x - 1], [x + 1, len - 0.05]].forEach(function (s) { if (s[1] - s[0] > 0.5) fn(s[0], s[1]); }); }
  E.HOUSES.forEach(function (G, gi) {
    G = G.filter(function (r) { return !(E.OUT && E.OUT[r[0]]); }); if (!G.length) return;
    var c = G[0], own = function (r) { return r.F || (r.F = fronts(r)); };
    L.add('lestoop' + gi, {
      local: true, rows: G, x: c[1], z: c[2], near: 42, high: 12, cut: G.map(function (r) { return [r[1], r[2], 0.8]; }),
      shell: function (k) {
        G.forEach(function (r, i) {
          k.at(); var F = own(r), f = F[0], sides = r[12].filter(function (v, j) { return j === 0 || j % 2; }); V.body(k, r[3], f.H, { fronts: sides, par: 0.35, s: i % 3 ? 'vParty' : 'h' + f.c + 'P' });
          F.forEach(function (q) { V.house(k, q, false); V.houseSolid(k, q); }); if (f.yard) { V.front(k, f.a, f.b); gaps(f, function (a, b) { V.solid(k, a, b, f.yard - 0.05, f.yard + 0.05, 0, 1.05); }); }
        });
      },
      detail: G.map(function (r) { return function (k) { own(r).forEach(function (f) { V.house(k, f, true); if (f.side || !f.yard) return; V.front(k, f.a, f.b); gaps(f, function (a, b) { V.fence(k, a, f.yard, b, f.yard, 0, 1.05, { gap: 0.2 }); k.box((a + b) / 2, f.yard - 0.55, b - a - 0.2, 0.6, 0, 0.55, 'vIvy', P0); }); }); }; })
    });
  });
})();
