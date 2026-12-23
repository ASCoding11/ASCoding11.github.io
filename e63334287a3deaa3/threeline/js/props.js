/*
 * Things people hold and things that lie about (TL.Props), built out of the city's own pieces (geo.js), so they cost no extra material.
 *   TL.Props.make('cutters') -> a mesh for actor.hold(): long side +Z, up +Y, the origin where the right hand closes
 */
(function () {
  'use strict';
  var T = THREE, P = TL.Props = {}, geos = {}, DEF = {
    // bolt cutters as long as an arm: the Clippers' tool
    cutters: function (g) { g.use('metal', '#a23a24', { p: .5 }).tube([[.035, 0, -.16], [.045, 0, .30], [.012, 0, .52]], .017, 5).tube([[-.035, 0, -.16], [-.045, 0, .30], [-.012, 0, .52]], .017, 5); g.use('metal', '#30343a').box(0, -.022, .55, .035, .022, .05).box(.018, -.016, .65, .012, .016, .07, .12).box(-.018, -.016, .65, .012, .016, .07, -.12); g.use('cloth', '#1c1c1c').tube([[.035, 0, -.18], [.036, 0, -.02]], .024, 5).tube([[-.035, 0, -.18], [-.036, 0, -.02]], .024, 5); },
    spool: function (g) { g.use('cloth', '#7a5536').cyl(0, -.11, .05, .15, -.085, 10).cyl(0, .085, .05, .15, .11, 10); g.use('metal', '#c46a35').cyl(0, -.085, .05, .10, .085, 10, .10, { open: true }); },
    sledge: function (g) { g.use('cloth', '#6b4a2c').tube([[0, 0, -.32], [0, 0, .78]], .022, 6); g.use('metal', '#3b4046', { p: .7 }).box(0, -.075, .80, .17, .075, .075); },
    // a tube torn off a sign, still lit from the pack on their back
    tube: function (g) { g.use('metal', '#23262c').tube([[0, 0, -.14], [0, 0, .12]], .026, 6); g.use('sign', '#35e2ff', { glow: 4.2 }).tube([[0, 0, .12], [0, 0, .82]], .018, 6); g.use('metal', '#23262c').tube([[0, 0, .82], [0, 0, .88]], .026, 6); },
    bulb: function (g) { g.use('sign', '#ff4fa8', { glow: 4 }).blob(0, 0, .06, .09, .09, 6); g.use('metal', '#23262c').tube([[0, 0, -.06], [0, 0, 0]], .035, 6); },
    pole: function (g) { g.use('metal', '#3a4048').tube([[0, 0, -.45], [0, 0, .95]], .026, 6); g.use('sign', '#ffb02e', { glow: 3.4 }).box(0, -.16, 1.02, .025, .16, .13, 0, { no: '' }); },
    needle: function (g) { g.use('metal', '#cfd3e6').tube([[0, 0, -.30], [0, 0, .60]], .016, 5).tube([[0, 0, .60], [0, 0, .98]], .008, 4); g.use('sign', '#b9a8ff', { glow: 1.6 }).tube([[0, 0, -.30], [.05, -.1, -.40], [0, -.25, -.34]], .008, 3); },
    pins: function (g) { g.use('cloth', '#a8384e').blob(0, 0, .04, .10, .08, 7); g.use('metal', '#e6e6f0'); for (var i = 0; i < 9; i++) { var a = i * 2.4, r = Math.sqrt(i / 9) * .9; g.tube([[Math.sin(a) * r * .09, .05, .04 + Math.cos(a) * r * .09], [Math.sin(a) * r * .13, .13, .04 + Math.cos(a) * r * .13]], .004, 3); } },
    // Crake's hook: as big as a chest, on a chain
    hook: function (g) { g.use('metal', '#4a4640', { p: .8 }).tube([[0, 0, -.1], [0, 0, .35], [.05, 0, .62], [.26, 0, .74], [.44, 0, .60], [.44, 0, .38], [.34, 0, .26]], .055, 7); g.use('metal', '#8a7a4a').cyl(0, -.09, .02, .10, .09, 8); },
    phone: function (g) { g.use('metal', '#16181c').box(0, -.07, .03, .035, .07, .006); g.use('sign', '#cfe6ff', { glow: 1.6 }).box(0, -.062, .038, .031, .062, .001); },
    trap: function (g) { g.use('metal', '#f2b705').cyl(0, 0, 0, .20, .05, 10, .15); g.use('sign', '#fff3c0', { glow: 3 }).cyl(0, .05, 0, .07, .09, 8); },
    plate: function (g) { g.use('plain', '#e8e2d2').cyl(0, 0, 0, .13, .02, 12, .15); g.use('cloth', '#a4582c').blob(0, .04, 0, .09, .04, 6); }
  };
  P.geo = function (n) { if (geos[n]) return geos[n]; var g = TL.Geo(); DEF[n](g); g = geos[n] = g.geometry(); g.userData.keep = true; g.computeBoundingSphere(); return g; };
  P.make = function (n) { var m = new T.Mesh(P.geo(n), TL.Geo.mat()); m.castShadow = m.receiveShadow = true; m.name = n; m.userData.melee = true; m.userData.oneHand = true; return m; }; P.far = function () {};
})();
