/*
 * What stands in the High Line's way. The meat house on 14th, with a glass slab on top, is built again here with the opening the walk goes through
 * (the market, the lantern towers and the hotel are Landmarks': chelsea-west.js, villageswest.js). And five houses, 4 to 9 m tall, between 26th and
 * 29th are the viaduct itself, which the survey counts as a building: they stuck through the walk and go. C.cuts: tile and number of the City's.
 */
(function () {
  'use strict';
  var K = RP.Parks, U = 7.1, V = 14.2;   // underside of the deck, ceiling over the walk
  K.roofs = [[-787, 2472, -755, 2504]];   // no roof things of the old ones
  K.marks = function () {
    var L = RP.Landmarks, C = RP.City; if (!L || !L.add || !C.cuts) return; var S = L.style;
    [['-4_9', 4], ['-4_6', 6], ['-4_6', 44], ['-4_6', 29], ['-4_6', 14], ['-4_5', 20]].forEach(function (c, i) { C.cuts['pk-through' + i] = { k: c[0], b: c[1] }; });
    S('pkMeat', { bay: 4.2, fh: 3.9, w: 2.7, h: 2.3, sill: 0.8, n: 3, mw: 0.08, py: 3, dep: 0.25, tex: 'brick', wall: '#8b7a66', mu: '#33383a', rough: 0.9, bl: 0.3 });
    S('pkSlabG', { bay: 1.6, fh: 3.9, w: 1.55, h: 3.3, sill: 0.35, n: 1, mw: 0.04, dep: 0.03, tex: 'stucco', wall: '#7f8c92', sp: '#55636a', span: 1, mu: '#8fa0a8', f0: 0.3, rough: 0.25, metal: 0.6, bl: 0.2, e: 0 });
    S('pkBeton', { tex: 'concrete', kind: 0, wall: '#a29e94', rough: 0.85 }); S('pkMeatW', { tex: 'brick', kind: 0, wall: '#8b7a66', rough: 0.9 });
    function vol(k, P, y0, y1, s, roof) { P = L.wound(P.slice()); k.prism(P, y0, y1, s); if (roof) { k.cap(P, y1, roof); k.cornice(P, y1 - 0.3, [[0, 0], [0.18, 0], [0.18, 0.9], [-0.35, 0.9], [-0.35, 0.2]], roof); } var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, i; for (i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } k.solid((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, y0, y1); return P; }
    // a box with the walk going through it: whole below, whole above, and beside the walk only where E (outlines) says
    function through(k, P, top, s, w, E, roof) { vol(k, P, 0, U, s); vol(k, P, V, top, s, roof); k.cap(L.wound(P.slice()), V, w, { down: true }); E.forEach(function (e) { vol(k, e, U, V, w); }); }
    // --- the meat house on 14th, a slab of glass above
    L.add('pkMeatHouse', { x: -770, z: 2488, near: 200, high: 69, shell: function (k) {
      var P = [-785.5, 2473.5, -756, 2473.5, -756, 2502.5, -785.5, 2502.5]; through(k, P, 25.6, 'pkMeat', 'pkMeatW', [[-785.5, 2473.5, -783.6, 2473.5, -783.6, 2502.5, -785.5, 2502.5], [-759.5, 2473.5, -756, 2473.5, -756, 2502.5, -759.5, 2502.5]], 'pkMeatW');
      vol(k, [-785, 2479, -756.5, 2479, -756.5, 2497.5, -785, 2497.5], 25.6, 69, 'pkSlabG', 'pkBeton');
    } });
  };
})();
