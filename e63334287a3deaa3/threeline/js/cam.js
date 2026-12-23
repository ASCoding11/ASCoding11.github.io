/*
 * The camera (TL.Cam). It chases a body that swings: it keeps the street ahead in view, swings a little wide of the arc, drops back and opens up
 * with speed, and turns after the flight by itself when the player leaves the view alone. The mouse always wins.
 *   Cam.kick(p, y) Cam.punch(deg) Cam.shake(k) Cam.snap(yaw, pitch) · Cam.cine = { pos, at, fov, roll, ease, cut } takes over until null · Cam.mode
 */
(function () {
  'use strict';
  var T = THREE, M = TL.M, R = TL.R, V3 = T.Vector3, MODE;
  var C = TL.Cam = { yaw: 0, pitch: -.1, fwd: new V3(0, 0, 1), right: new V3(-1, 0, 0), up: new V3(0, 1, 0), pos: new V3(), trauma: 0, cine: null, free: true, look: 1, idle: 9, mode: 'ground', focus: null, distK: 1 };
  MODE = C.MODE = { ground: { back: 4.1, up: .62, side: .45, fov: 62 }, swing: { back: 5.6, up: .85, side: 0, fov: 70 }, air: { back: 5.3, up: .9, side: 0, fov: 69 }, dive: { back: 4.4, up: 1.3, side: 0, fov: 80 }, wall: { back: 5.2, up: .55, side: 0, fov: 70 }, crawl: { back: 4.4, up: .3, side: .3, fov: 62 }, zip: { back: 5.0, up: .7, side: 0, fov: 80 }, fight: { back: 5.4, up: 1.15, side: .2, fov: 62 }, talk: { back: 3.2, up: .4, side: .75, fov: 50 }, big: { back: 8.5, up: 1.8, side: 0, fov: 68 } };
  var cur = Object.assign({}, MODE.ground), kp = { x: 0, v: 0 }, ky = { x: 0, v: 0 }, kf = { x: 0, v: 0 }, sy = { x: 0, v: 0 }, roll = 0, hold = 1, dNow = 4, nt = 0, piv = new V3(), lag = new V3(), vel = new V3(), tmp = new V3(), want = new V3(), at = new V3(), eul = new T.Euler(0, 0, 0, 'YXZ'), camQ = new T.Quaternion(), q = new T.Quaternion(), q2 = new T.Quaternion(), m4 = new T.Matrix4(), UP = new V3(0, 1, 0), cinK = 0, cinP = new V3(), cinQ = new T.Quaternion(), cinF = 50, hold2 = 0, turnV = 0;
  function sh() { return TL.settings.shake ? 1 : .25; }
  C.kick = function (p, y) { kp.v += p * 14 * sh(); ky.v += (y || 0) * 14 * sh(); }; C.punch = function (d) { kf.v += d * 11 * sh(); }; C.shake = function (k) { C.trauma = Math.min(1, C.trauma + k); };
  C.quake = function (p, r) { C.shake(M.sat(1.2 - C.pos.distanceTo(p) / (r * 7)) * .8); };
  C.snap = function (yaw, pitch) { if (yaw != null) C.yaw = yaw; if (pitch != null) C.pitch = pitch; hold = 1; roll = 0; C.dirs(); };
  C.dirs = function () { var c = Math.cos(C.pitch); C.fwd.set(Math.sin(C.yaw) * c, Math.sin(C.pitch), Math.cos(C.yaw) * c); C.right.set(-Math.cos(C.yaw), 0, Math.sin(C.yaw)); C.up.crossVectors(C.right, C.fwd); };
  C.turn = function (l) { if (!C.free) return; if (Math.abs(l.x) + Math.abs(l.y) > .0006) C.idle = 0; C.yaw = M.wrap(C.yaw - l.x * C.look); C.pitch = M.clamp(C.pitch - l.y * C.look, -1.4, 1.3); C.dirs(); };
  // from one person to another: the picture glides instead of jumping
  var gT = 0, gP = new V3(), gQ = new T.Quaternion(); C.glide = function () { gT = .45; gP.copy(R.camera.position); gQ.copy(R.camera.quaternion); };
  C.frame = function (dt, P) {
    var cam = R.camera, mo = MODE[C.mode] || MODE.ground, k = hold ? 1 : 1 - Math.exp(-dt * 3.4), n; for (n in cur) cur[n] += (mo[n] - cur[n]) * k; C.idle += dt; vel.lerp(P.v, hold ? 1 : 1 - Math.exp(-dt * 5)); var sp = vel.length(), hs = Math.hypot(vel.x, vel.z), fast = M.sat((sp - 9) / 34), inAir = C.mode === 'swing' || C.mode === 'air' || C.mode === 'dive' || C.mode === 'zip' || C.mode === 'wall';
    // left alone it comes round behind the flight and tips with it: down the hill of a dive, up toward the top of an arc
    if (C.free && !C.cine && dt > 0) { var ease = M.smooth((C.idle - .55) / .9); if (C.focus && C.idle > .8) { tmp.subVectors(C.focus, P.cpos); C.yaw = M.dampAngle(C.yaw, Math.atan2(tmp.x, tmp.z), 1.6 * ease, dt); C.pitch = M.damp(C.pitch, M.clamp(Math.atan2(tmp.y, Math.hypot(tmp.x, tmp.z)) * .6 - .1, -.6, .5), 1.4 * ease, dt); }
      else if (hs > 4 && C.mode !== 'fight') { var d = M.wrap(Math.atan2(vel.x, vel.z) - C.yaw), back = Math.abs(d) > 2.5 ? .2 : 1; C.yaw = M.wrap(C.yaw + d * (1 - Math.exp(-(inAir ? 2.5 : 1.1) * M.sat(hs / 12) * ease * back * dt))); if (inAir) C.pitch = M.damp(C.pitch, M.clamp(Math.atan2(vel.y, hs) * .42 - .06, C.mode === 'dive' ? -.95 : -.55, .34), 1.5 * ease, dt); else C.pitch = M.damp(C.pitch, -.12, .5 * ease, dt); } C.dirs(); }
    // the place: a soft spring, so the body pulls ahead as it speeds up and comes back as it slows
    if (hold) { piv.copy(P.cpos); lag.set(0, 0, 0); } tmp.copy(vel).multiplyScalar(-.030).clampLength(0, 1.35); lag.lerp(tmp, hold ? 1 : 1 - Math.exp(-dt * 4)); piv.x = P.cpos.x; piv.z = P.cpos.z; piv.y = P.floorY ? M.damp(piv.y, P.cpos.y, 14, dt) : P.cpos.y; if (Math.abs(piv.y - P.cpos.y) > .6) piv.y = P.cpos.y - Math.sign(P.cpos.y - piv.y) * .6;
    at.copy(piv).add(lag); at.y += .35 + (P.camUp || 0); want.copy(at).addScaledVector(C.right, cur.side); want.y += cur.up; tmp.subVectors(want, at); var L = tmp.length(); if (L > .01) { tmp.divideScalar(L); var h0 = TL.W.ray(at.x, at.y, at.z, tmp.x, tmp.y, tmp.z, L + .3); if (h0) want.copy(at).addScaledVector(tmp, Math.max(0, h0.t - .3)); }
    var back = (cur.back + fast * 1.9) * (C.distK || 1); tmp.copy(C.fwd).negate(); var dd = back, h1 = TL.W.ray(want.x, want.y, want.z, tmp.x, tmp.y, tmp.z, back + .4); if (h1) dd = Math.max(.7, h1.t - .4); dNow = hold ? dd : dd < dNow ? M.damp(dNow, dd, 22, dt) : M.damp(dNow, dd, 4, dt); if (h1) dNow = Math.min(dNow, Math.max(.3, h1.t - .22)); C.pos.copy(want).addScaledVector(tmp, dNow); C.dist = dNow;
    if (dt > 0) { M.spring(kp, 0, 15, .55, dt); M.spring(ky, 0, 15, .55, dt); M.spring(kf, 0, 8, .8, dt); } C.trauma = Math.max(0, C.trauma - dt * 1.3); nt += dt * 24; var s = C.trauma * C.trauma * sh(), nx = M.noise2(nt, 1) - .5, ny = M.noise2(nt, 9) - .5; roll = hold ? 0 : M.damp(roll, (P.bank || 0) * sh(), 3.2, dt);
    eul.set(C.pitch + kp.x + nx * (.11 * s + .004 * fast * sh()), C.yaw + Math.PI + ky.x + ny * (.11 * s + .004 * fast * sh()), roll); camQ.setFromEuler(eul); var fov = cur.fov + fast * 13 * (TL.settings.shake ? 1 : .4) + kf.x;
    if (C.cine) { var c = C.cine, cp = typeof c.pos === 'function' ? c.pos(c) : c.pos, ca = typeof c.at === 'function' ? c.at(c) : c.at; m4.lookAt(cp, ca, UP); q.setFromRotationMatrix(m4); if (c.roll) q.multiply(q2.setFromAxisAngle(tmp.set(0, 0, 1), c.roll)); cinK = c.cut || hold ? 1 : Math.min(1, cinK + dt / (c.ease || .8)); var u = M.smooth(cinK); cam.position.lerpVectors(C.pos, cp, u); cam.quaternion.slerpQuaternions(camQ, q, u); fov = M.lerp(fov, c.fov || 45, u); cinP.copy(cp); cinQ.copy(q); cinF = c.fov || 45; C.cutOut = c.cutOut; }
    else if (cinK > 0 && !C.cutOut) { cinK = Math.max(0, cinK - dt / .7); u = M.smooth(cinK); cam.position.lerpVectors(C.pos, cinP, u); cam.quaternion.slerpQuaternions(camQ, cinQ, u); fov = M.lerp(fov, cinF, u); } else { cinK = 0; cam.position.copy(C.pos); cam.quaternion.copy(camQ); }
    if (gT > 0) { gT -= dt; var gu = M.smooth(Math.max(0, gT) / .45); cam.position.lerp(gP, gu); cam.quaternion.slerp(gQ, gu); }
    var a = cam.aspect; if (a < 1) fov = Math.min(100, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * Math.min(1.4, 1.05 / a)) * 180 / Math.PI); if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); hold = 0;
  };
  C.dirs();
})();
