/*
 * The camera (SR.Cam). Its angles move with the mouse the moment the mouse moves; its place follows the player on springs, so
 * the body surges ahead when it accelerates and swings in when it brakes. Everything felt goes through here: trauma (shake),
 * kick (a blow the view takes and recovers from), fov, roll with the bank.
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, R = SR.R, TUN = SR.TUNING, V3 = T.Vector3;
  var C = SR.Cam = { yaw: 0, pitch: 0, fwd: new V3(0, 0, 1), right: new V3(-1, 0, 0), up: new V3(0, 1, 0), pos: new V3(), piv: new V3(), trauma: 0, cine: null, free: true, dist: 4, look: 1, focus: null };
  // side: over the right shoulder · up · back · fov · lead: how far it looks along the way of travel
  var MODE = C.MODE = {
    foot:   { side: .52, up: .30, back: 2.7, fov: 58, h: 1.42 }, sneak: { side: .56, up: .22, back: 2.35, fov: 56, h: 1.08 }, throw: { side: .60, up: .25, back: 1.7, fov: 50, h: 1.45 },
    bench:  { side: .5, up: .35, back: 1.9, fov: 52, h: 1.45 },
    kettle: { side: .85, up: .5, back: 3.75, fov: 62, h: 1.6 }, rivet: { side: .95, up: .42, back: 2.9, fov: 52, h: 1.66 }, charge: { side: .35, up: .55, back: 4.4, fov: 78, h: 1.35 },
    ground: { side: .72, up: .42, back: 4.0, fov: 62, h: 1.5 }, hover: { side: .80, up: .55, back: 4.9, fov: 64, h: 1.35 }, aim: { side: .92, up: .38, back: 3.0, fov: 47, h: 1.42 },
    fly:    { side: 0, up: 1.05, back: 4.5, fov: 70, h: .95 }, boost: { side: 0, up: 1.12, back: 4.7, fov: 86, h: .95 },
    beam:   { side: 1.5, up: 1.35, back: 5.6, fov: 70, h: 1.35 }, storm: { side: -.3, up: -.55, back: 6.4, fov: 72, h: 1.7 }, duel: { side: 2.9, up: -.35, back: 6.2, fov: 64, h: 1.5 }, bigbeam: { side: 2.7, up: 1.2, back: 7.4, fov: 76, h: 1.35 }, slam: { side: .45, up: .75, back: 4.7, fov: 74, h: 1.15 },
    push:   { side: -1.7, up: 1.0, back: 6.4, fov: 66, h: 1.25 }, lame: { side: .62, up: .28, back: 2.6, fov: 54, h: 1.4 }
  };
  C.mode = 'foot'; var cur = Object.assign({}, MODE.foot), lag = { x: { x: 0, v: 0 }, y: { x: 0, v: 0 }, z: { x: 0, v: 0 } }, kp = { x: 0, v: 0 }, ky = { x: 0, v: 0 }, kf = { x: 0, v: 0 }, kz = { x: 0, v: 0 }, roll = 0, noiseT = 0, dNow = 4, eul = new T.Euler(0, 0, 0, 'YXZ'), hold = 0;
  C.kick = function (p, y, z) { var k = SR.settings.shake ? 1 : .35; kp.v += p * k * 14; ky.v += (y || 0) * k * 14; kz.v += (z || 0) * k * 10; };
  C.punch = function (deg) { kf.v += deg * (SR.settings.shake ? 11 : 5); };                          // the lens jumps wider (or narrower), and settles
  C.shake = function (k) { C.trauma = Math.min(1, C.trauma + k); };
  C.quake = function (p, r) { var d = C.pos.distanceTo(p); C.shake(M.sat(1.25 - d / (r * 7)) * M.clamp(r / 7, .25, .9)); };
  C.snap = function (yaw, pitch) { if (yaw != null) C.yaw = yaw; if (pitch != null) C.pitch = pitch; lag.x.x = lag.y.x = lag.z.x = lag.x.v = lag.y.v = lag.z.v = 0; hold = 1; roll = 0; };
  C.dirs = function () { var cp = Math.cos(C.pitch); C.fwd.set(Math.sin(C.yaw) * cp, Math.sin(C.pitch), Math.cos(C.yaw) * cp); C.right.set(-Math.cos(C.yaw), 0, Math.sin(C.yaw)); C.up.crossVectors(C.right, C.fwd); };
  C.turn = function (look) { if (!C.free) return; var k = C.look; C.yaw = M.wrap(C.yaw - look.x * k); C.pitch = M.clamp(C.pitch - look.y * k, -1.45, 1.40); C.dirs(); };
  // cine: { pos, at (Vector3s or functions), fov, roll, ease } takes the camera over until C.cine = null
  var want = new V3(), at = new V3(), tmp = new V3(), q = new T.Quaternion(), camQ = new T.Quaternion(), m4 = new T.Matrix4(), UP = new V3(0, 1, 0), cinK = 0, cinP = new V3(), cinQ = new T.Quaternion(), pivS = new V3(), pv = new V3(), velS = new V3();
  // the camera never ends up inside a big machine either (f.big: tells which of its parts are in the way)
  // posts and beams are too thin to hide anybody: the camera looks past them, and only steps round one it would stand in
  function thin(b) { var x = Math.min(b.hx, b.hz) < .2, l = Math.max(b.hx, b.hz) < .4, y = b.y1 - b.y0 < .5; return x && (l || y); }
  var THIN = { skip: thin }, _nr = [];
  function round(p) {
    if (SR.W.cave) { var W = SR.W, d = W.caveD(p.x, p.z); if (d < .2) { var gx = W.caveD(p.x + .1, p.z) - W.caveD(p.x - .1, p.z), gz = W.caveD(p.x, p.z + .1) - W.caveD(p.x, p.z - .1), gl = Math.hypot(gx, gz); if (gl > .01) { p.x += gx / gl * (.2 - d); p.z += gz / gl * (.2 - d); } } }
    _nr.length = 0; SR.W.near(p.x, p.z, .6, _nr); for (var i = 0; i < _nr.length; i++) { var b = _nr[i]; if (b.off || !thin(b) || p.y > b.y1 + .12 || p.y < b.y0 - .12) continue; var c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0), dx = p.x - b.x, dz = p.z - b.z, lx = dx * c - dz * s, lz = dx * s + dz * c, ex = b.hx + .16 - Math.abs(lx), ez = b.hz + .16 - Math.abs(lz); if (ex <= 0 || ez <= 0) continue; if (ex < ez) lx += ex * (lx < 0 ? -1 : 1); else lz += ez * (lz < 0 ? -1 : 1); p.x = b.x + lx * c + lz * s; p.z = b.z - lx * s + lz * c; } }
  function clear(o, d, t) { for (var i = 0, L = SR.G.foes; i < L.length; i++) { var f = L[i]; if (!f.big) continue; var h = f.trace(o, d, t, .35, f.big); if (h && h.t < t) t = h.t; } return t; }
  // P: { cpos: the body's middle drawn this frame, v: its speed (m/s), bank, fast 0..1, mode }
  C.frame = function (dt, P) {
    var cam = R.camera, mo = MODE[C.mode] || MODE.foot, k = hold ? 1 : 1 - Math.exp(-dt * (C.mode === 'aim' || C.mode === 'throw' ? 9 : 4.6)); for (var n in cur) cur[n] += (mo[n] - cur[n]) * k; C.dirs();
    // the pivot trails the body by what the body's speed asks: ahead when it surges, close when it stops
    tmp.copy(P.v); if (hold) velS.copy(tmp); pv.subVectors(tmp, velS); velS.lerp(tmp, 1 - Math.exp(-dt * 3.2)); var L = P.lagK == null ? .022 : P.lagK;
    if (dt > 0) { M.spring(lag.x, -pv.x * L * 2.2, 9, .9, dt); M.spring(lag.y, -pv.y * L * 1.7, 9, .9, dt); M.spring(lag.z, -pv.z * L * 2.2, 9, .9, dt); M.spring(kp, 0, 15, .55, dt); M.spring(ky, 0, 15, .55, dt); M.spring(kf, 0, 8, .8, dt); M.spring(kz, 0, 11, .5, dt); }
    if (hold) pivS.copy(P.cpos); var fy = P.floorY; pivS.x = P.cpos.x; pivS.z = P.cpos.z; pivS.y = hold ? P.cpos.y : M.damp(pivS.y, P.cpos.y, fy ? 14 : 40, dt); if (Math.abs(pivS.y - P.cpos.y) > .5) pivS.y = P.cpos.y - Math.sign(P.cpos.y - pivS.y) * .5;
    C.piv.copy(pivS); C.piv.y += cur.h - (P.mid || .95);   // cpos is the body's middle, h is measured from the feet
    tmp.set(M.clamp(lag.x.x, -2.4, 2.4), M.clamp(lag.y.x, -1.8, 1.8), M.clamp(lag.z.x, -2.4, 2.4)); at.copy(C.piv); var ll = tmp.length(); if (ll > .02) { tmp.divideScalar(ll); var hl = SR.W.ray(at.x, at.y, at.z, tmp.x, tmp.y, tmp.z, ll + .3, THIN); if (hl) ll = Math.max(0, hl.t - .3); at.addScaledVector(tmp, ll); }
    // out to the shoulder first, then back: neither goes through a wall
    var side = cur.side * (C.sideK == null ? 1 : C.sideK); want.copy(at).addScaledVector(C.right, side).addScaledVector(UP, cur.up); tmp.subVectors(want, at); var sl = tmp.length(); if (sl > .01) { tmp.divideScalar(sl); var h0 = SR.W.ray(at.x, at.y, at.z, tmp.x, tmp.y, tmp.z, sl + .25, THIN); if (h0) sl = Math.max(0, h0.t - .25); var s1 = clear(at, tmp, sl); if (h0 || s1 < sl) want.copy(at).addScaledVector(tmp, Math.max(0, s1)); }
    var back = cur.back * (C.distK || 1), d = back; tmp.copy(C.fwd).negate(); var h1 = SR.W.ray(want.x, want.y, want.z, tmp.x, tmp.y, tmp.z, back + .3, THIN), nearest = M.lerp(1.3, .4, M.sat(want.distanceTo(at) / .7)); if (h1) d = h1.t - .36; d = clear(want, tmp, Math.min(d, back)); if (d < nearest) d = h1 ? Math.min(nearest, Math.max(d, h1.t - .2)) : nearest;
    dNow = hold ? d : d < dNow ? M.damp(dNow, d, 28, dt) : M.damp(dNow, d, 5, dt); if (h1) dNow = Math.min(dNow, Math.max(.1, h1.t - .22)); C.dist = dNow;   // it eases in, but never through a wall
    C.pos.copy(want).addScaledVector(tmp, dNow); round(C.pos);
    if (!SR.W.cave) { var g = SR.W.floor(C.pos.x, C.pos.y + 2, C.pos.z).y + .35; if (C.pos.y < g) C.pos.y = g; }
    // shake: noise on the angles, never the place; the square of trauma, so small knocks stay small
    C.trauma = Math.max(0, C.trauma - dt * 1.15); noiseT += dt * 24; var s = C.trauma * C.trauma * (SR.settings.shake ? 1 : .2), fast = (P.fast || 0) * (SR.settings.shake ? 1 : .2), nx = M.noise2(noiseT, 1) - .5, ny = M.noise2(noiseT, 9) - .5, nz = M.noise2(noiseT, 17) - .5;
    roll = hold ? 0 : M.damp(roll, (P.bank || 0) * .2, 5, dt); eul.set(-C.pitch - kp.x + (nx * .11 * s + nx * .006 * fast), C.yaw + Math.PI + ky.x + ny * .11 * s + ny * .006 * fast, roll + kz.x + nz * .12 * s); eul.x = C.pitch + kp.x + nx * .11 * s + nx * .006 * fast; camQ.setFromEuler(eul);
    var fov = cur.fov + kf.x + (C.zoom || 0);
    if (C.cine) {
      var c = C.cine, cp = typeof c.pos === 'function' ? c.pos(c) : c.pos, ca = typeof c.at === 'function' ? c.at(c) : c.at; m4.lookAt(cp, ca, UP); q.setFromRotationMatrix(m4); if (c.roll) q.multiply(cinQ.setFromAxisAngle(tmp.set(0, 0, 1), c.roll)); if (s > 0) q.multiply(cinQ.setFromEuler(new T.Euler(nx * .06 * s, ny * .06 * s, nz * .06 * s)));
      cinK = c.cut || hold ? 1 : Math.min(1, cinK + dt / (c.ease || .8)); var u = M.smooth(cinK); cam.position.lerpVectors(C.pos, cp, u); cam.quaternion.slerpQuaternions(camQ, q, u); fov = M.lerp(fov, c.fov || 50, u); cinP.copy(cp); C._cq = q.clone(); C._cf = c.fov || 50; C.cut = !!c.cutOut;
    } else {
      if (cinK > 0 && C.cut) cinK = 0; if (cinK > 0) { cinK = Math.max(0, cinK - dt / .7); var u2 = M.smooth(cinK); cam.position.lerpVectors(C.pos, cinP, u2); cam.quaternion.slerpQuaternions(camQ, C._cq, u2); fov = M.lerp(fov, C._cf, u2); } else { cam.position.copy(C.pos); cam.quaternion.copy(camQ); }
    }
    var asp = cam.aspect; if (asp < 1) fov = Math.min(100, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * Math.min(1.45 + .6 * M.smooth(cinK), 1.05 / asp)) * 180 / Math.PI);   // an upright phone sees taller, not narrower; scenes and jobs, framed for a wide screen, wider still
    if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); hold = 0;
    if (R.post) { var u3 = R.post.fin.uniforms.uSpeed.value; var sx = .5, sy = .5; tmp.copy(P.v); if (tmp.lengthSq() > 100 && !C.cine) { tmp.transformDirection(cam.matrixWorldInverse); if (tmp.z < -.05) { sx = M.clamp(.5 - .5 * tmp.x / tmp.z * cam.projectionMatrix.elements[0], .25, .75); sy = M.clamp(.5 - .5 * tmp.y / tmp.z * cam.projectionMatrix.elements[5], .25, .75); } else { sx = u3.x; sy = u3.y; } } u3.x = M.damp(u3.x, sx, 6, dt); u3.y = M.damp(u3.y, sy, 6, dt); R.speedK = C.cine ? (C.cine.cut ? .2 : M.damp(R.speedK, .2, 5, dt)) : M.damp(R.speedK, 1, 5, dt); }   // where the speed blur opens from; scenes get only a breath of it
  };
  C.dirs();
})();
