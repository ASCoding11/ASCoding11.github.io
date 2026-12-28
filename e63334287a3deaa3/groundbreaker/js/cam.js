/*
 * The camera (GB.Cam). Its angles move with the mouse the moment the mouse moves; its place follows the player on springs, so
 * the body surges ahead when it accelerates and swings in when it brakes. Everything felt goes through here: trauma (shake),
 * kick (a blow the view takes and recovers from), fov, roll with the bank.
 */
(function () {
  'use strict';
  var T = THREE, M = GB.M, R = GB.R, TUN = GB.TUNING, V3 = T.Vector3;
  var C = GB.Cam = { yaw: 0, pitch: 0, fwd: new V3(0, 0, 1), right: new V3(-1, 0, 0), up: new V3(0, 1, 0), pos: new V3(), piv: new V3(), trauma: 0, cine: null, free: true, dist: 4, look: 1, focus: null };
  // side: over the right shoulder · up · back · fov · lead: how far it looks along the way of travel
  var MODE = C.MODE = {
    foot:   { side: .50, up: .30, back: 3.1, fov: 60, h: 1.45 }, close: { side: .55, up: .22, back: 2.0, fov: 50, h: 1.45 }, coil: { side: .35, up: .1, back: 3.9, fov: 56, h: 1.0 },
    hover:  { side: .55, up: .55, back: 5.4, fov: 64, h: 1.25 }, fight: { side: .85, up: .60, back: 4.9, fov: 64, h: 1.25 }, carry: { side: .9, up: 1.5, back: 7.4, fov: 66, h: 1.5 },
    fly:    { side: 0, up: 1.25, back: 5.6, fov: 70, h: .95 }, boost: { side: 0, up: 1.0, back: 5.0, fov: 92, h: .95 }, chase: { side: .3, up: .75, back: 5.3, fov: 84, h: .95 },
    slam:   { side: .2, up: 1.4, back: 7.0, fov: 80, h: .9 }, down: { side: .7, up: -.15, back: 2.6, fov: 46, h: .55 }
  };
  C.mode = 'foot'; var cur = Object.assign({}, MODE.foot), lag = { x: { x: 0, v: 0 }, y: { x: 0, v: 0 }, z: { x: 0, v: 0 } }, kp = { x: 0, v: 0 }, ky = { x: 0, v: 0 }, kf = { x: 0, v: 0 }, kz = { x: 0, v: 0 }, roll = 0, noiseT = 0, dNow = 4, shut = 0, near = 1, tc = new V3(), _t = {}, thin = false, eul = new T.Euler(0, 0, 0, 'YXZ'), hold = 0;
  C.kick = function (p, y, z) { var k = GB.settings.shake ? 1 : .35; kp.v += p * k * 14; ky.v += (y || 0) * k * 14; kz.v += (z || 0) * k * 10; };
  C.punch = function (deg) { kf.v += deg * (GB.settings.shake ? 11 : 5); };                          // the lens jumps wider (or narrower), and settles
  C.shake = function (k) { C.trauma = Math.min(1, C.trauma + k); };
  C.quake = function (p, r) { var d = C.pos.distanceTo(p); C.shake(M.sat(1.25 - d / (r * 7)) * M.clamp(r / 7, .25, .9)); };
  C.snap = function (yaw, pitch) { if (yaw != null) C.yaw = yaw; if (pitch != null) C.pitch = pitch; lag.x.x = lag.y.x = lag.z.x = lag.x.v = lag.y.v = lag.z.v = 0; hold = 1; roll = 0; };
  C.dirs = function () { var cp = Math.cos(C.pitch); C.fwd.set(Math.sin(C.yaw) * cp, Math.sin(C.pitch), Math.cos(C.yaw) * cp); C.right.set(-Math.cos(C.yaw), 0, Math.sin(C.yaw)); C.up.crossVectors(C.right, C.fwd); };
  // face(p): the view swings round to a place by itself (GB.Hud.where), unless the player looks somewhere
  var to = null, toT = 0; C.face = function (p) { to = p; toT = .9; };
  C.turn = function (look) { if (!C.free) return; if (Math.abs(look.x) + Math.abs(look.y) > .004) to = null; var k = C.look; C.yaw = M.wrap(C.yaw - look.x * k); C.pitch = M.clamp(C.pitch - look.y * k, -1.45, 1.40); C.dirs(); };
  // cine: { pos, at (Vector3s or functions), fov, roll, ease } takes the camera over until C.cine = null
  var want = new V3(), at = new V3(), tmp = new V3(), q = new T.Quaternion(), camQ = new T.Quaternion(), m4 = new T.Matrix4(), UP = new V3(0, 1, 0), cinK = 0, cinP = new V3(), cinQ = new T.Quaternion(), pivS = new V3(), pv = new V3(), velS = new V3();
  // hid: is all of him, middle and head, behind something, seen from here?
  var blind = 0, tight = 1, far = new V3(); function hid(x, y, z) { for (var i = 0, c = GB.G.player.cpos; i < 2; i++) { var a = c.x - x, b = c.y + i * .6 - y, d = c.z - z, l = Math.sqrt(a * a + b * b + d * d); if (l < .6 || !GB.W.ray(x, y, z, a / l, b / l, d / l, l - .35)) return false; } return true; }
  // the camera never ends up inside a big machine either (f.big: tells which of its parts are in the way)
  function clear(o, d, t) { for (var i = 0, L = GB.G.foes; i < L.length; i++) { var f = L[i]; if (!f.big) continue; var h = f.trace(o, d, t, .35, f.big); if (h && h.t < t) t = h.t; } return t; }
  // P: { cpos: the body's middle drawn this frame, v: its speed (m/s), bank, fast 0..1, mode }
  C.frame = function (dt, P) {
    var cam = R.camera, mo = MODE[C.mode] || MODE.foot, k = hold ? 1 : 1 - Math.exp(-dt * (C.mode === 'chase' || C.mode === 'slam' ? 8 : 4.2)); for (var n in cur) cur[n] += (mo[n] - cur[n]) * k; if (C.mode === 'down') C.pitch = M.damp(C.pitch, M.clamp(C.pitch, -.34, -.12), 3, dt);
    if (to && dt > 0) { toT -= dt; tmp.subVectors(to, P.cpos); var tl = Math.hypot(tmp.x, tmp.z); if (toT <= 0 || C.cine || !C.free) to = null; else { if (tl > .5) C.yaw = M.dampAngle(C.yaw, Math.atan2(tmp.x, tmp.z), 9, dt); C.pitch = M.damp(C.pitch, M.clamp(Math.atan2(tmp.y, tl), -1.1, 1), 9, dt); } } C.dirs();
    // the pivot trails the body by what the body's speed asks: ahead when it surges, close when it stops
    tmp.copy(P.v); if (hold) velS.copy(tmp); pv.subVectors(tmp, velS); velS.lerp(tmp, 1 - Math.exp(-dt * 3.2)); var L = P.lagK == null ? .022 : P.lagK;
    if (dt > 0) { M.spring(lag.x, -pv.x * L * 2.2, 9, .9, dt); M.spring(lag.y, -pv.y * L * 1.7, 9, .9, dt); M.spring(lag.z, -pv.z * L * 2.2, 9, .9, dt); M.spring(kp, 0, 15, .55, dt); M.spring(ky, 0, 15, .55, dt); M.spring(kf, 0, 8, .8, dt); M.spring(kz, 0, 11, .5, dt); }
    if (hold) pivS.copy(P.cpos); var fy = P.floorY; pivS.x = P.cpos.x; pivS.z = P.cpos.z; pivS.y = hold ? P.cpos.y : M.damp(pivS.y, P.cpos.y, fy ? 14 : 40, dt); if (Math.abs(pivS.y - P.cpos.y) > .5) pivS.y = P.cpos.y - Math.sign(P.cpos.y - pivS.y) * .5;
    C.piv.copy(pivS); C.piv.y += cur.h - (P.mid || .95);   // cpos is the body's middle, h is measured from the feet
    tmp.set(M.clamp(lag.x.x, -2.4, 2.4), M.clamp(lag.y.x, -1.8, 1.8), M.clamp(lag.z.x, -2.4, 2.4)); far.copy(tmp); tmp.multiplyScalar(tight); at.copy(C.piv); var ll = tmp.length(); if (ll > .02) { tmp.divideScalar(ll); var hl = GB.W.ray(at.x, at.y, at.z, tmp.x, tmp.y, tmp.z, ll + .3); if (hl) ll = Math.max(0, hl.t - .3); at.addScaledVector(tmp, ll); }
    // out to the shoulder first, then back: neither goes through a wall
    var side = cur.side * (C.sideK == null ? 1 : C.sideK) * (cam.aspect < 1 ? .4 : 1); far.addScaledVector(C.right, side).multiplyScalar(1 - tight); side *= tight; want.copy(at).addScaledVector(C.right, side).addScaledVector(UP, cur.up); tmp.subVectors(want, at); var sl = tmp.length(); if (sl > .01) { tmp.divideScalar(sl); var h0 = GB.W.ray(at.x, at.y, at.z, tmp.x, tmp.y, tmp.z, sl + .25); if (h0) sl = Math.max(0, h0.t - .25); var s1 = clear(at, tmp, sl); if (h0 || s1 < sl) want.copy(at).addScaledVector(tmp, Math.max(0, s1)); }
    var back = cur.back * (C.distK || 1), d = back; tmp.copy(C.fwd).negate(); var h1 = GB.W.ray(want.x, want.y, want.z, tmp.x, tmp.y, tmp.z, back + .3), nearest = M.lerp(1.3, .4, M.sat(want.distanceTo(at) / .7)); if (h1) d = h1.t - .36; d = clear(want, tmp, Math.min(d, back)); if (d < nearest) d = h1 ? Math.min(nearest, Math.max(d, h1.t - .2)) : nearest;
    dNow = hold ? d : d < dNow ? M.damp(dNow, d, 28, dt) : M.damp(dNow, d, 5, dt); if (h1) dNow = Math.min(dNow, Math.max(.1, h1.t - .22)); C.dist = dNow;   // it eases in, but never through a wall
    C.pos.copy(want).addScaledVector(tmp, dNow);
    // the last word. Along a wall the way back can be clear and the corner of the picture still in the brick: stand off it. Then never on the other side of something
    // from him for more than a moment (a lamp post going by is no reason to jump), and never under the ground (but under a bridge, not on top of it)
    if (GB.W.touch(tc.copy(C.pos), .42, _t).n) C.pos.lerp(tc, hold ? 1 : Math.min(1, dt * 20 + .3)); tmp.subVectors(C.pos, at); var fl = tmp.length(), hf = fl > .3 ? GB.W.ray(at.x, at.y, at.z, tmp.x /= fl, tmp.y /= fl, tmp.z /= fl, fl - .05) : null; shut = hf ? shut + dt : 0;
    if (hf && GB.W.touch(tc.copy(C.pos), .05, _t).n) near = Math.max(.1, hf.t - .3) / fl; else near = shut > (hf && hf.box && !hf.box.bld ? .15 : .03) ? M.damp(near, Math.max(.1, hf.t - .3) / fl, 14, dt) : M.damp(near, 1, 5, dt); if (hold) near = 1; if (near < .995) { C.pos.copy(at).addScaledVector(tmp, fl * near); if (hf && GB.W.touch(tc.copy(C.pos), .1, _t).n) C.pos.copy(at).addScaledVector(tmp, fl * (near = Math.max(.1, hf.t - .3) / fl)); } if (GB.W.touch(tc.copy(C.pos), .16, _t).n) C.pos.copy(tc);
    if (!GB.W.cave) { var g = GB.W.floor(C.pos.x, C.pos.y + .1, C.pos.z).y + .35; if (C.pos.y < g) C.pos.y = g; }
    // a clear way to the place it looks from is not a clear way to him: a blow leaves that place 2 m to his side, and a wall's edge fits in between. Then it draws in to him,
    // and stays there for as long as the place further out would lose him again
    if (hold || C.cine) { blind = 0; tight = 1; } else { blind = hid(C.pos.x, C.pos.y, C.pos.z) ? blind + dt : 0; if (blind > .08) tight = M.damp(tight, 0, 9, dt); else if (tight > .97 || !hid(C.pos.x + far.x, C.pos.y + far.y, C.pos.z + far.z)) tight = M.damp(tight, 1, 2.5, dt); }
    // shake: noise on the angles, never the place; the square of trauma, so small knocks stay small
    C.trauma = Math.max(0, C.trauma - dt * 1.15); noiseT += dt * 24; var s = C.trauma * C.trauma * (GB.settings.shake ? 1 : .2), fast = (P.fast || 0) * (GB.settings.shake ? 1 : .2), nx = M.noise2(noiseT, 1) - .5, ny = M.noise2(noiseT, 9) - .5, nz = M.noise2(noiseT, 17) - .5;
    roll = hold ? 0 : M.damp(roll, (P.bank || 0) * .2, 5, dt); eul.set(-C.pitch - kp.x + (nx * .11 * s + nx * .006 * fast), C.yaw + Math.PI + ky.x + ny * .11 * s + ny * .006 * fast, roll + kz.x + nz * .12 * s); eul.x = C.pitch + kp.x + nx * .11 * s + nx * .006 * fast; camQ.setFromEuler(eul);
    var fov = cur.fov + kf.x + (C.zoom || 0);
    if (C.cine) {
      var c = C.cine, cp = typeof c.pos === 'function' ? c.pos(c) : c.pos, ca = typeof c.at === 'function' ? c.at(c) : c.at; m4.lookAt(cp, ca, UP); q.setFromRotationMatrix(m4); if (c.roll) q.multiply(cinQ.setFromAxisAngle(tmp.set(0, 0, 1), c.roll)); if (s > 0) q.multiply(cinQ.setFromEuler(new T.Euler(nx * .06 * s, ny * .06 * s, nz * .06 * s)));
      cinK = c.cut || hold ? 1 : Math.min(1, cinK + dt / (c.ease || .8)); var u = M.smooth(cinK); cam.position.lerpVectors(C.pos, cp, u); cam.quaternion.slerpQuaternions(camQ, q, u); fov = M.lerp(fov, c.fov || 50, u); cinP.copy(cp); C._cq = q.clone(); C._cf = c.fov || 50; C.cut = !!c.cutOut;
    } else {
      if (cinK > 0 && C.cut) cinK = 0; if (cinK > 0) { cinK = Math.max(0, cinK - dt / .7); var u2 = M.smooth(cinK); cam.position.lerpVectors(C.pos, cinP, u2); cam.quaternion.slerpQuaternions(camQ, C._cq, u2); fov = M.lerp(fov, C._cf, u2); } else { cam.position.copy(C.pos); cam.quaternion.copy(camQ); }
    }
    // with a wall at his back the camera is where his head is, or beside it with only a shoulder in the picture: then he is not drawn, and you look out past where he stands
    if (P.actor) { tc.copy(P.cpos); tc.y += .3; tc.sub(cam.position); var hd = tc.length(), bd = P.cpos.distanceTo(cam.position); /* his middle too: looking steeply up from the ground puts the camera by his feet */ thin = !C.cine && cinK <= 0 && (Math.min(hd, bd - .05) < (thin ? 1.25 : .95) || hd < (thin ? 1.8 : 1.5) && tc.dot(C.fwd) < hd * (thin ? .8 : .7)); P.actor.root.visible = P.actor.visibleFlag !== false && !thin; }
    var asp = cam.aspect; if (asp < 1) fov = Math.min(100, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * Math.min(1.45, 1.05 / asp)) * 180 / Math.PI);   // an upright phone sees taller, not narrower
    if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); hold = 0;
    if (R.post) { var u3 = R.post.fin.uniforms.uSpeed.value; tmp.copy(P.v); if (tmp.lengthSq() > 100 && !C.cine) { tmp.normalize().multiplyScalar(100).add(cam.position).project(cam); if (!(u3.x + u3.y > -9)) u3.x = u3.y = .5; if (tmp.z < 1 && isFinite(tmp.x + tmp.y)) { u3.x = M.damp(u3.x, M.clamp(tmp.x * .5 + .5, .25, .75), 6, dt); u3.y = M.damp(u3.y, M.clamp(tmp.y * .5 + .5, .25, .75), 6, dt); } } }
  };
  C.dirs();
})();
