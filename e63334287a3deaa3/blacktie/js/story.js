/*
 * The films (js/cine.js plays them; how a shot is written down is at the top of that file): what is shown and what is said as a
 * mission opens, and its last shot. Places are map metres; every camera here was chosen from pictures taken on the spot, and a
 * change to a place that is filmed needs another look at its film (tests/film-check.js finds a camera inside something, not a dull one).
 * Words: short, dry, in the Bureau's voice; Spanish in es.js. Never give away what the mission asks the player to find out.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, C = RP.Cine, PI = Math.PI;

  // the focus shifts from a metres to b metres while the shot goes from k0 to k1 (0 to 1)
  function shift(a, b, k0, k1) { return function (S, k) { var t = M.smooth((k - k0) / (k1 - k0)); return 1 / (1 / a + (1 / b - 1 / a) * t); }; }
  // the look goes from a to b while the (eased) shot goes from k0 to k1
  function turn(a, b, k0, k1) { return function (S, k, out) { var t = M.smooth((k - k0) / (k1 - k0)); return out.set(M.lerp(a[0], b[0], t), M.lerp(a[1], b[1], t), M.lerp(a[2], b[2], t)); }; }
  // at somebody who moves, `up` metres above their feet
  function at(e, up) { return function (S, k, out) { var q = e.rpos || e.pos; return out.set(q.x, q.y + up, q.z); }; }

  // ------------------------------------------------------------------ 1. Lemon Light
  C.film('villa', {
    open: function (S) {
      var p = S.p, v = S.v, near = function (L, x, z) { return L.sort(function (a, b) { return Math.hypot(a.pos.x - x, a.pos.z - z) - Math.hypot(b.pos.x - x, b.pos.z - z); })[0]; };
      v.man = S.lend(near(S.who('enforcer'), -184, 58)); v.guard = S.lend(near(S.who('sentry').concat(S.who('elite')), -173, 29)); v.wait = S.who('waiter').map(function (w) { return S.lend(w); });
      return { mid: [-160, 24, 30], shots: [
        // the headland from the sea, the party lit up on it
        { t: 6.6, title: true, dark: [1.1, 0], fov: [38, 36], cam: [[-92, 31, 84], [-108, 34, 78]], look: [[-168, 29, 57], [-170, 27, 50]] },
        // among the guests: one of Halcyon's men steps out of the way
        { t: 5.8, fov: 33, sharp: [shift(2.5, 5, 0.26, 0.5), 1.1], cam: [[-184.35, 25.5, 62.5], [-183.75, 25.52, 62.7]], look: [[-181.6, 25.3, 57.4], [-181.2, 25.3, 57.4]],
          on: function () { S.at(v.man, -182.95, 60.35, 0.5); v.went = false; v.wait.forEach(function (w, i) { S.at(w, -186 + i * 9, 47 + i * 3, 0); S.walk(w, [[-170 + i * 5, 43 + i * 5]], 1.25, { end: false }); }); },
          step: function (S, dt, t) { if (t > 1.3 && !v.went) { v.went = true; S.walk(v.man, [[-184.6, 59.6], [-189, 57]], 1.35, { start: true, end: false }); } },
          cap: [[0.5, 5.4, 'Radio: Halcyon\'s fixer is giving a party. Half the coast owes him something, and he writes it all down.']] },
        // the ledger on his desk, in the lamp's light; then up to his door, where somebody looks in
        { t: 6.4, ease: 'both', fov: 36, sharp: [shift(1.3, 9, 0.44, 0.62), 1], cam: [[-178.3, 25.46, 19.42], [-178.56, 25.2, 19.05]], look: turn([-177.72, 24.87, 20.42], [-174.75, 25.3, 26], 0.2, 0.9),
          on: function () { v.book = v.book || S.add(RP.Items.book('ledger')); v.book.position.set(-177.74, 24.85, 20.38); v.book.rotation.y = PI + 0.22; S.at(v.guard, -171.4, 28.5, -PI / 2, 24.05); v.on = 0; },
          step: function (S, dt, t) { if (t > 1.5 && !v.on) { v.on = 1; S.walk(v.guard, [[-172.6, 28], [-174.1, 27.3]], 1.35, { face: PI }); } if (t > 5.4 && v.on < 2) { v.on = 2; S.walk(v.guard, [[-175.4, 27.5], [-179, 28.6]], 1.4, { start: true, end: false }); } },
          cap: [[0.4, 3.1, 'Radio: His ledger is on the desk in his study.'], [3.5, 6.1, 'Radio: Take it. Don\'t wake the house.']] },
        // below the garden: the agent goes by, out from under the rocks
        { t: 6.4, home: true, ease: 'both', me: true, fov: 40, cam: [[-144.75, 17.25, -19.7], [-144.7, 17.5, -19]], look: at(p, 1.25),
          on: function () { S.at(p, -145.75, -19.7, 0); S.walk(p, [[-145.95, -17], [-146, -14]], 1.35, { face: -0.65 }); },
          cap: [[0.8, 4.8, 'Radio: You were never at this party. Keep it that way.']] }
      ] };
    }
  });
})();
