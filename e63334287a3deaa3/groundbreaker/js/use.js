/*
 * Things and people within reach (GB.Use): "E  Take her out".
 *
 *   u = GB.Use.add({ pos: Vector3 | fn, r: 2.2, label, hold: .6 (seconds to hold, 0: a tap), act: fn(u), when: fn -> bool, once })
 *   GB.Use.near: the one in reach and in front, GB.Use.k: how far the hold has got (0..1). hud.js draws it
 */
(function () {
  'use strict';
  var M = GB.M, V3 = THREE.Vector3, U = GB.Use = { list: [], near: null, k: 0, off: false }, d = new V3();
  U.add = function (u) { u.r = u.r || 2.2; u.on = true; U.list.push(u); return u; };
  U.remove = function (u) { var i = U.list.indexOf(u); if (i >= 0) U.list.splice(i, 1); if (U.near === u) { U.near = null; U.k = 0; } };
  U.clear = function () { U.list.length = 0; U.near = null; U.k = 0; U.off = false; };
  U.step = function (dt, P) {
    var best = null, bs = 1e9, i; if (!U.off && !P.dead && !P.frozen && P.mode !== 'down' && !P.held && !GB.G.cine) for (i = 0; i < U.list.length; i++) { var u = U.list[i]; if (!u.on || u.when && !u.when(u)) continue; d.subVectors(typeof u.pos === 'function' ? u.pos() : u.pos, P.cpos); if (Math.abs(d.y) > (u.h || 2.4)) continue; var L = Math.hypot(d.x, d.z); if (L > u.r) continue; var a = Math.abs(M.wrap(Math.atan2(d.x, d.z) - GB.Cam.yaw)), s = L + a * .6; if (s < bs) { bs = s; best = u; } }
    if (best !== U.near) { U.near = best; U.k = 0; U.wait = GB.In.down('use'); } if (!best) return; var auto = P.auto && P.auto.use, dn = auto || GB.In.down('use'); if (U.wait && !auto) { if (!dn) U.wait = false; return; }
    if (!best.hold) { if (auto || GB.In.pressed('use')) fire(best); return; } if (dn) { U.k += dt / best.hold; if (best.each) best.each(U.k, best); if (U.k >= 1) { U.k = 0; U.wait = true; fire(best); } } else U.k = Math.max(0, U.k - dt * 3);
  };
  function fire(u) { if (u.once !== false) { u.on = false; if (U.near === u) U.near = null; } GB.haptic('tick'); u.act(u); }
})();
