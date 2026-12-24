/*
 * Where to go (SR.Way): Tab, or the flag on a phone. On foot a line of small lamps runs ahead along the way to the gold marker, round the corners
 * the marker points straight through; in the air the view turns to it. Works wherever a chapter has put up a marker called 'goal'.
 *
 *   Way.show(seconds) · Way.off() · L.way(from, to): a chapter's own points on the way ({ x, z, line: straight there }), where the walker's map does not know a door
 *   Way.face(least): where a try begins again the hero and the view turn to the first stretch of the way, unless it lies within `least` radians of ahead already
 *   Way.path(): the points it would show now (for the tests)
 */
(function () {
  'use strict';
  var M = SR.M, G = SR.G, W = SR.W, F = SR.FX, Cam = SR.Cam, V3 = THREE.Vector3, Y = SR.Way = { left: 0 }, pts = [], t = 0, turnT = 0, armT = 0, look = new V3(), v = new V3(), best = 1e9, still = 0, was = '';
  function goal() { var m = SR.Hud.marks.goal; return m ? typeof m.pos === 'function' ? m.pos() : m.pos : null; }
  function leg(out, a, b, y) {
    var p = W.nav && !b.line ? W.path(a.x, a.z, b.x, b.z, 30000, y, G.player.kind === 'kettle' ? 2 : 1.2) : null; if (!p) { out.push({ x: a.x, z: a.z }, { x: b.x, z: b.z }); return; }
    out.push({ x: a.x, z: a.z }); p.forEach(function (c) { out.push(c); }); out.push({ x: b.x, z: b.z });
  }
  // the whole way as points a stride apart, on the ground
  Y.path = function () {
    var P = G.player, g = goal(), L = G.level; if (!P || !g) return []; var via = L && L.way && L.way(P.pos, g) || [], raw = [], a = P.pos, out = [], y = P.pos.y; via.concat([g]).forEach(function (q) { leg(raw, a, q, y); a = q; });
    var step = 1.15, left = .9, i; for (i = 1; i < raw.length; i++) { var p = raw[i - 1], q = raw[i], d = Math.hypot(q.x - p.x, q.z - p.z), s = left; while (s <= d) { var x = M.lerp(p.x, q.x, s / d), z = M.lerp(p.z, q.z, s / d), h = W.ground(x, z, y + .6, .5).y; if (Math.abs(h - y) < 4) y = h; var o = new V3(x, y + .10, z); o.n = 0; out.push(o); s += step; if (out.length > 260) return out; } left = s - d; }
    return out;
  };
  Y.off = function () { Y.left = 0; pts = []; turnT = 0; };
  Y.show = function (sec) {
    var P = G.player, g = goal(); if (!P || !g || P.frozen || G.cine) return false; t = 0; turnT = 0; if (SR.Audio) SR.Audio.play('uiTick', { vol: .7, rate: .8 });
    if (P.kind === 'bird' && P.mode !== 'ground') { look.copy(g); turnT = .8; pts = []; return true; }
    pts = Y.path(); Y.left = sec || 4.5; var a = pts[Math.min(3, pts.length - 1)] || g; if (Math.abs(M.wrap(Math.atan2(a.x - P.pos.x, a.z - P.pos.z) - Cam.yaw)) > .8) { look.copy(a).setY(P.cpos.y); turnT = .8; } return true;
  };
  Y.face = function (least) {
    var P = G.player, g = goal(); if (!P || !g) return; var l = P.kind === 'bird' && P.mode !== 'ground' ? [] : Y.path(), a = g; for (var i = 0; i < l.length; i++) { a = l[i]; if (Math.hypot(a.x - P.pos.x, a.z - P.pos.z) > 3.4) break; }
    var y = Math.atan2(a.x - P.pos.x, a.z - P.pos.z); if (Math.hypot(a.x - P.pos.x, a.z - P.pos.z) < .8 || Math.abs(M.wrap(y - Cam.yaw)) < (least || .8)) return; P.place(P.pos.x, P.pos.y, P.pos.z, y); Cam.snap(y, -.08);
  };
  // (back at a save point: as soon as the chapter has said where to go, while the picture is still coming up, and only if nobody has touched anything yet)
  SR.on('begin', function (L) { armT = L.opts && L.opts.cp > 0 ? 1.2 : 0; });
  function arm(dt, P) { armT -= dt; var l = SR.In.look, m = SR.In.move; if (G.cine || P.frozen || Math.abs(l.x) + Math.abs(l.y) > .02 || m && Math.abs(m.x) + Math.abs(m.y) > .1) { armT = 0; return; } if (goal()) { armT = 0; Y.face(.8); } }
  Y.step = function (dt) {
    var P = G.player; if (armT > 0 && P) arm(dt, P); if (!P || G.cine || P.dead) { still = 0; return; } if (SR.In.pressed('objective')) Y.show();
    // nobody has come any nearer for a good while: say that there is help
    var g = goal(); if (!g || P.kind === 'bird' || P.frozen || SR.Build && SR.Build.cur) { still = 0; return; } var id = SR.Hud.goalText + G.level.opts.cp; if (id !== was) { was = id; best = 1e9; still = 0; }
    var d = g.distanceTo(P.cpos); if (d < best - 3) { best = d; still = 0; } else still += dt; if (still > 38 && !SR.Hud.tipNow) { still = 0; SR.Hud.tip('{objective} shows the way', 7, SR.In.tried('objective')); }
  };
  SR.on('drawn', function (real) {
    if (G.paused) return; t += real; if (turnT > 0) { turnT -= real; v.subVectors(look, Cam.pos); var yw = Math.atan2(v.x, v.z), pt = Math.atan2(v.y, Math.hypot(v.x, v.z)); Cam.yaw = M.dampAngle(Cam.yaw, yw, 9, real); Cam.pitch = M.damp(Cam.pitch, M.clamp(pt, -.7, .5), 9, real); if (Math.abs(SR.In.look.x) + Math.abs(SR.In.look.y) > .02) turnT = 0; }
    if (Y.left <= 0) return; Y.left -= real; var P = G.player; if (!P || G.cine) { Y.off(); return; } var end = M.sat(Y.left / .8), front = t * 26;   // (lamps further on come alight later)
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], s = i * 1.15; if (s > front) break; if (s > 70) break; if (Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 1 || t < p.n) continue; p.n = t + .24 + Math.random() * .06; var k = end * M.sat((front - s) / 3) * (.45 + .55 * Math.pow(.5 + .5 * Math.sin((s - t * 9) * .7), 3)) * (s > 45 ? 1 - (s - 45) / 25 : 1), c = Cam.pos.distanceTo(p); if (k < .02) continue;
      lamp(p, .11 + c * .005, 5.2 * k, 3.0 * k, .9 * k); lamp(p, .55 + c * .014, .60 * k, .33 * k, .09 * k);
    }
  });
  function lamp(p, s, r, g, b) { F.p({ x: p.x, y: p.y, z: p.z, life: .62, fade: .12, s0: s, s1: s, r: r, g: g, b: b, tile: F.TILE.GLOW }); }
  SR.on('levelClear', Y.off);
})();
