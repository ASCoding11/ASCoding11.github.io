/*
 * A lift in a room (RP.Lift). The two cabins, one on each floor, are the same: the doors shut on one and open on the other. A room makes it in `use`,
 *   r.lift = RP.Lift(r, { id: 'law', at: [x0, x1, z0, z1] (the cabin's floor), down: 'liftdown', up: 'lift' (its points), when: function () { … } })
 * calls r.lift.frame(dt) in `frame` and r.lift.end() in `leave`. The doors are the parts lift0a, lift0b (below) and lift1a, lift1b (above), of kind 'slide'.
 */
(function () {
  'use strict';
  function play(n, g) { if (RP.Audio.play) RP.Audio.play(n, { gain: g }); }
  RP.Lift = function (r, o) {
    var ride = null, L = {}, B = o.at;
    function leaves(v) { [0, 1].forEach(function (n) { ['a', 'b'].forEach(function (s) { r.parts['lift' + n + s].want = v; }); }); }
    function inside(p) { var q = r.loc(p.pos.x, p.pos.z); return q.x > B[0] && q.x < B[1] && q.z > B[2] && q.z < B[3]; }
    [['up', o.down, true, 'Take the lift up'], ['down', o.up, false, 'Take the lift down']].forEach(function (d) {
      RP.Use.add({ id: o.id + '.' + d[0], at: r.points[d[1]], r: 1.1, get label() { return RP.t(d[3]); }, when: function (w) { return !ride && (!o.when || o.when()) && inside(w); }, fn: function () { if (ride) return; ride = { t: 0, up: d[2] }; leaves(0); play('door.slide', 0.6); } });
    });
    leaves(1);
    L.frame = function (dt) {
      var p = RP.G.player; if (!ride) return; ride.t += dt;
      if (!ride.done && ride.t > 2.4) { ride.done = true; if (p && !p.car && inside(p)) { p.pos.y = r.points[ride.up ? o.up : o.down].y; if (p.vel) p.vel.y = 0; } play('bell.shop', 0.4); leaves(1); }
      if (ride.t > 3.4) ride = null;
    };
    L.end = function () { RP.Use.del(o.id + '.up'); RP.Use.del(o.id + '.down'); ride = null; };
    return L;
  };
})();
