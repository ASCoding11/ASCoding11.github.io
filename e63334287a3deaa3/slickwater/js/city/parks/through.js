/*
 * The houses the High Line goes through or under. The city has them as plain blocks standing in the way of the deck; here they are built again
 * with the opening they really have: two towers with bulging windows on both sides at 18th Street, the brick bakery between 15th and 16th, the
 * meat house on 14th with a glass slab on top, and the hotel on 13th, a bent slab on concrete legs that stands right over the walk.
 * They are landmarks (seen from afar too), added when everything is loaded. C.cuts names the city's own ones: tile and number.
 * (The last five are the viaduct itself, which the survey counts as houses 4 to 9 m tall between 26th and 29th: they stuck through the walk.)
 */
(function () {
  'use strict';
  var K = RP.Parks, U = 7.1, V = 14.2;   // underside of the deck, ceiling over the walk
  K.roofs = [[-931, 2073, -841, 2131], [-810, 2299, -742, 2361], [-787, 2472, -755, 2504], [-785, 2562, -709, 2617]];   // no roof things of the old ones
  K.marks = function () {
    var L = RP.Landmarks, C = RP.City; if (!L || !L.add || !C.cuts) return; var S = L.style;
    [['-4_8', 7], ['-3_9', 0], ['-4_9', 4], ['-3_10', 8], ['-4_6', 6], ['-4_6', 44], ['-4_6', 29], ['-4_6', 14], ['-4_5', 20]].forEach(function (c, i) { C.cuts['pk-through' + i] = { k: c[0], b: c[1] }; });
    S('pkBake', { bay: 3.5, fh: 3.95, w: 2.4, h: 2.55, sill: 0.75, n: 3, mw: 0.08, py: 4, dep: 0.28, tex: 'brick', wall: '#66483d', mu: '#2f3a35', rough: 0.9, bl: 0.25, f0: 0.07 });
    S('pkMeat', { bay: 4.2, fh: 3.9, w: 2.7, h: 2.3, sill: 0.8, n: 3, mw: 0.08, py: 3, dep: 0.25, tex: 'brick', wall: '#8b7a66', mu: '#33383a', rough: 0.9, bl: 0.3 });
    S('pkSlabG', { bay: 1.6, fh: 3.9, w: 1.55, h: 3.3, sill: 0.35, n: 1, mw: 0.04, dep: 0.03, tex: 'stucco', wall: '#7f8c92', sp: '#55636a', span: 1, mu: '#8fa0a8', f0: 0.3, rough: 0.25, metal: 0.6, bl: 0.2, e: 0 });
    S('pkHotel', { bay: 3.75, fh: 3.0, w: 3.6, h: 2.72, sill: 0.1, n: 2, mw: 0.07, dep: 0.22, tex: 'concrete', wall: '#aaa79e', mu: '#9ba0a0', gl: '#e4efef', f0: 0.22, bl: 0.6, e: 0, rough: 0.75 });
    S('pkBeton', { tex: 'concrete', kind: 0, wall: '#a29e94', rough: 0.85 }); S('pkBrickW', { tex: 'brick', kind: 0, wall: '#66483d', rough: 0.9 }); S('pkMeatW', { tex: 'brick', kind: 0, wall: '#8b7a66', rough: 0.9 });
    S('pkLant', { bay: 2.9, fh: 3.3, w: 2.45, h: 2.7, sill: 0.3, n: 2, mw: 0.07, py: 1, dep: 0.06, tex: 'brick', wall: '#6f6d69', mu: '#3c3f40', f0: 0.18, bl: 0.45, rough: 0.8, e: 0.3 });
    function vol(k, P, y0, y1, s, roof) { P = L.wound(P.slice()); k.prism(P, y0, y1, s); if (roof) { k.cap(P, y1, roof); k.cornice(P, y1 - 0.3, [[0, 0], [0.18, 0], [0.18, 0.9], [-0.35, 0.9], [-0.35, 0.2]], roof); } var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, i; for (i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } k.solid((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, y0, y1); return P; }
    // a box with the walk going through it: whole below, whole above, and beside the walk only where E (outlines) says
    function through(k, P, top, s, w, E, roof) { vol(k, P, 0, U, s); vol(k, P, V, top, s, roof); k.cap(L.wound(P.slice()), V, w, { down: true }); E.forEach(function (e) { vol(k, e, U, V, w); }); }
    // --- 18th Street: two towers
    L.add('pkLantern', { x: -872, z: 2102, near: 200, high: 76, shell: function (k) {
      var A = [-930, 2104, -892.5, 2104, -892.5, 2075, -879.5, 2075, -878, 2130, -930, 2130], B = [-864, 2075, -841.5, 2075, -841.5, 2130, -861, 2130], y; A = L.wound(A); B = L.wound(B);
      [[A, 38], [B, 76]].forEach(function (q) { k.prism(q[0], 0, 5, 'pkBeton'); k.prism(q[0], 5, q[1], 'pkLant'); k.cap(q[0], q[1], 'pkBeton'); k.cornice(q[0], q[1] - 0.2, [[0, 0], [0.3, 0], [0.3, 1.2], [-0.4, 1.2], [-0.4, 0.2]], 'pkBeton'); for (y = 8.3; y < q[1] - 1; y += 3.3) k.cornice(q[0], y - 0.35, [[0, 0], [0.55, 0.28], [0.55, 0.42], [0, 0.7]], 'pkBeton'); });
      k.solid(-911.5, 2117, 18.5, 13, 0, 38); k.solid(-886, 2102.5, 6.5, 27.5, 0, 38); k.solid(-852.2, 2102.5, 10.7, 27.5, 0, 76);
    } });
    // --- the bakery: its western end, where the walk runs through behind brick piers
    L.add('pkBakery', { x: -776, z: 2330, near: 200, high: 28, shell: function (k) {
      var P = [-809, 2300, -743, 2300, -743, 2360, -809, 2360], i; through(k, P, 27.6, 'pkBake', 'pkBrickW', [[-793.5, 2300, -743, 2300, -743, 2360, -793.5, 2360]], 'pkBrickW');
      for (i = 0; i < 11; i++) { k.box(-808.4, 2300.7 + i * 5.86, 1.2, 1.3, U, V, 'pkBrickW', { plain: true }); k.solid(-808.4, 2300.7 + i * 5.86, 0.6, 0.65, U, V); }
    } });
    // --- the meat house on 14th, a slab of glass above
    L.add('pkMeatHouse', { x: -770, z: 2488, near: 200, high: 69, shell: function (k) {
      var P = [-785.5, 2473.5, -756, 2473.5, -756, 2502.5, -785.5, 2502.5]; through(k, P, 25.6, 'pkMeat', 'pkMeatW', [[-785.5, 2473.5, -783.6, 2473.5, -783.6, 2502.5, -785.5, 2502.5], [-759.5, 2473.5, -756, 2473.5, -756, 2502.5, -759.5, 2502.5]], 'pkMeatW');
      vol(k, [-785, 2479, -756.5, 2479, -756.5, 2497.5, -785, 2497.5], 25.6, 69, 'pkSlabG', 'pkBeton');
    } });
    // --- the hotel: two leaves of an open book, on legs
    L.add('pkSlabHotel', { x: -750, z: 2574, near: 220, high: 71, shell: function (k) {
      var y0 = 17.2, top = 70.4;
      var P = L.wound([-783, 2563.5, -751, 2566.5, -719.5, 2576, -723, 2587.8, -752, 2578.5, -784, 2575.5]); k.prism(P, y0, top, 'pkHotel'); k.cap(P, y0, 'pkBeton', { down: true }); k.cap(P, top, 'pkBeton'); k.cornice(P, y0 - 0.2, [[0, 0], [0.12, 0], [0.12, 1.3], [0, 1.3]], 'pkBeton'); k.cornice(P, top - 0.3, [[0, 0], [0.15, 0], [0.15, 1.4], [-0.3, 1.4], [-0.3, 0.3]], 'pkBeton');
      k.box(-757, 2571.5, 12, 6, top, top + 5, 'pkBeton', { yaw: -0.1, plain: true });
      // the legs: slabs that widen upward, one pair each side of the walk and at both ends
      [[-780, 2569.3, -0.09], [-765, 2570.8, -0.09], [-752, 2572.4, -0.2], [-724.5, 2580.6, -0.29]].forEach(function (q) { k.at(q[0], q[1], q[2]); [0, 1].forEach(function (e) { var s = e ? 1 : -1, a = s * 0.55; k.poly(e ? [[a, 0, 3.6], [a, 0, -3.6], [a, y0, -5.6], [a, y0, 5.6]] : [[a, 0, -3.6], [a, 0, 3.6], [a, y0, 5.6], [a, y0, -5.6]], 'pkBeton'); k.poly(e ? [[-0.55, 0, 3.6], [0.55, 0, 3.6], [0.55, y0, 5.6], [-0.55, y0, 5.6]] : [[0.55, 0, -3.6], [-0.55, 0, -3.6], [-0.55, y0, -5.6], [0.55, y0, -5.6]], 'pkBeton'); }); k.at(); k.solid(q[0], q[1], 0.6, 4.2, 0, y0, q[2]); });
      k.solid(-767.5, 2571, 16.2, 6, y0, top, -0.095); k.solid(-736, 2577.2, 16.2, 6, y0, top, -0.295);
      vol(k, [-783, 2582, -746, 2582, -746, 2596, -757, 2615, -783, 2615], 0, 6.4, 'pkBrickW', 'pkBeton');
    } });
  };
})();
