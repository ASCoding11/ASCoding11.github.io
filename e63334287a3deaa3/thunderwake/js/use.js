/*
 * Things to do (TW.Use): "E  Take the winch". A point in the world with a label and something that happens.
 *
 *   u = TW.Use.add({ pos: Vector3, r: 1.7, label: 'Take the winch', hold: .6 (seconds to hold, 0: a tap), act: fn(u), when: fn -> bool, kind })
 *   TW.Use.near: the one in reach and in front, TW.Use.k: how far the hold has got (0..1). hud.js draws it
 */
(function () {
  'use strict';
  var M = TW.M, W = TW.W, V3 = THREE.Vector3, U = TW.Use = { list: [], near: null, k: 0, off: false }, d = new V3();
  U.add = function (u) { u.r = u.r || 1.7; u.on = true; U.list.push(u); return u; };
  U.remove = function (u) { var i = U.list.indexOf(u); if (i >= 0) U.list.splice(i, 1); if (U.near === u) { U.near = null; U.k = 0; } };
  U.clear = function () { U.list.length = 0; U.near = null; U.k = 0; U.off = false; };
  U.step = function (dt, P) {
    var best = null, bs = 1e9, i; if (!U.off && !P.dead && !P.frozen && !TW.G.cine) for (i = 0; i < U.list.length; i++) {
      var u = U.list[i]; if (!u.on || u.when && !u.when(u)) continue; d.subVectors(u.pos, P.cpos); if (Math.abs(d.y) > (u.h || 1.7)) continue; var L = Math.hypot(d.x, d.z); if (L > u.r) continue;
      var a = Math.abs(M.wrap(Math.atan2(d.x, d.z) - TW.Cam.yaw)); if (L > .7 && a > 1.5) continue; var s = L + a * .8; if (s < bs) { bs = s; best = u; }
    }
    if (best !== U.near) { U.near = best; U.k = 0; U.wait = TW.In.down('use'); if (best && TW.Audio) TW.Audio.play('uiTick', { vol: .25 }); }
    if (!best) return; if (U.wait) { if (!TW.In.down('use')) U.wait = false; return; }
    if (!best.hold) { if (TW.In.pressed('use')) fire(best); return; }
    if (TW.In.down('use')) { U.k += dt / best.hold; if (best.each) best.each(U.k, best); if (U.k >= 1) { U.k = 0; U.wait = true; fire(best); } } else if (U.k > 0) { U.k = Math.max(0, U.k - dt * 3); if (best.each) best.each(U.k, best); }
  };
  function fire(u) { if (u.once !== false) { u.on = false; if (U.near === u) U.near = null; } TW.haptic('tick'); u.act(u); }
})();
