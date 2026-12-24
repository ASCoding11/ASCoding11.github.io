/*
 * The films (js/cine.js plays them; how a shot is written down is at the top of that file): what is shown and what is said as a
 * mission opens, and its last shot. Places are map metres; every camera here was chosen from pictures taken on the spot, and a
 * change to a place that is filmed needs another look at its film (tests/film-check.js finds a camera inside something, not a dull one).
 * Words: short, dry, in the Bureau's voice; Spanish in es.js. Never give away what the mission asks the player to find out.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, C = RP.Cine, PI = Math.PI;

  // ------------------------------------------------------------------ 1. Lemon Light
  C.film('villa', {
    open: function (S) {
      var p = S.p;
      return { mid: [-160, 24, 30], shots: [
        { t: 6.6, title: true, dark: [1.1, 0], fov: [38, 36], cam: [[-92, 31, 84], [-108, 34, 78]], look: [[-168, 29, 57], [-170, 27, 50]] },
        { t: 5.6, fov: 34, sharp: [5.2, 1], cam: [[-188, 25.55, 60.4], [-186.6, 25.6, 61.4]], look: [[-172, 25.2, 53.2], [-171.6, 25.2, 54]],
          cap: [[0.5, 5.3, 'Radio: Halcyon\'s fixer is giving a party. Half the coast owes him something, and all of it is written down.']] },
        { t: 5, fov: [36, 32], sharp: ['look', 1], cam: [[-174.4, 25.75, 22.9], [-175.5, 25.6, 22.2]], look: [[-177.6, 24.95, 20.4]],
          cap: [[0.4, 4.7, 'Radio: His ledger is on the desk in the study, in the north-west corner of the house.']] },
        { t: 6.4, home: true, fov: 40, cam: [[-139.2, 18.1, -19.4], [-141, 18.2, -18.6]], look: function (S, k, out) { return out.set(p.pos.x, p.pos.y + 1.35, p.pos.z); },
          on: function () { S.at(p, -139.6, -10.6, -1.8); S.walk(p, [[-143, -12.6], [-146, -14]], 1.45, { face: -0.65 }); },
          cap: [[0.5, 4.6, 'Radio: You were never at this party. Keep it that way.']] }
      ] };
    }
  });
})();
