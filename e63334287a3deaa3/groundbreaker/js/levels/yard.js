/* The yard: a plain test town for getting the core right (?ch=yard). Nothing here is in the story. */
(function () {
  'use strict';
  (GB.Levels = GB.Levels || {}).yard = function () { var L = { people: ['collector', 'olu', 'marisol', 'ruth', 'fire', 'dot', 'hush', 'townA', 'townB', 'townC', 'townD'], atmos: 'day', name: 'Yard', bounds: { x0: -600, x1: 600, z0: -600, z1: 600 } };
  L.build = function (l) { var T = GB.Town, o = { x0: -240, z0: -192, nx: 6, nz: 6, seed: 5, kind: function (i, j) { return i === 2 && j === 2 ? 'plaza' : i === 4 && j === 1 ? 'park' : i > 2 && j > 2 ? 'tall' : j < 2 ? 'old' : i < 2 ? 'brick' : 'mid'; } }; GB.City.reset(); GB.Bits.reset(); T.lay(o); T.ground(l.root, o); GB.City.build(l.root); GB.Bits.build(l.root); };
  L.begin = function () { var P = GB.G.player = GB.Hero({}); P.place(-48, 0, -40, 0); GB.Cam.snap(0, 0); if (!/nofoe/.test(location.search)) GB.Foe('collector', { x: -48, z: -26, yaw: Math.PI }); }; return L; };
})();
