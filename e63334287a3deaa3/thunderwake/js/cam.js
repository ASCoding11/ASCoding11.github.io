/*
 * The camera (TW.Cam). Its angles move with the mouse the moment the mouse moves; its place follows the player on springs, so
 * the body surges ahead when it accelerates and swings in when it brakes. Everything felt goes through here: trauma (shake),
 * kick (a blow the view takes and recovers from), fov, roll with the bank.
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M, R = TW.R, TUN = TW.TUNING, V3 = T.Vector3;
  var C = TW.Cam = { yaw: 0, pitch: 0, fwd: new V3(0, 0, 1), right: new V3(-1, 0, 0), up: new V3(0, 1, 0), pos: new V3(), piv: new V3(), trauma: 0, cine: null, free: true, dist: 4, look: 1, focus: null };
  // side: over the right shoulder · up · back · fov · lead: how far it looks along the way of travel
  var MODE = C.MODE = {
    hero:  { side: .62, up: .42, back: 3.7, fov: 58, h: 1.50 }, fight: { side: .70, up: .62, back: 4.5, fov: 62, h: 1.46 }, run: { side: .45, up: .46, back: 4.4, fov: 66, h: 1.42 },
    aim:   { side: .82, up: .26, back: 2.3, fov: 47, h: 1.56 }, whirl: { side: .3, up: 1.0, back: 5.2, fov: 66, h: 1.4 }, slam: { side: .3, up: 1.1, back: 5.8, fov: 72, h: 1.1 }, bolt: { side: .9, up: .1, back: 4.6, fov: 64, h: 1.5 },
    indoor: { side: .55, up: .26, back: 2.9, fov: 60, h: 1.52 }, sneak: { side: .52, up: .25, back: 2.6, fov: 56, h: 1.25 }, table: { side: 1.1, up: .5, back: 2.6, fov: 48, h: 1.25 }, row: { side: .0, up: 1.5, back: 5.2, fov: 58, h: 1.1 }, carry: { side: 1.0, up: .0, back: 7.2, fov: 62, h: 1.5 }, haul: { side: 1.3, up: .5, back: 3.6, fov: 60, h: 1.5 },
    car:   { side: 0, up: 1.7, back: 7.2, fov: 66, h: 1.7 }, carFast: { side: 0, up: 1.55, back: 7.8, fov: 80, h: 1.6 }, last: { side: 1.1, up: .3, back: 3.4, fov: 46, h: 1.35 }
  };
  C.mode = 'hero'; var cur = Object.assign({}, MODE.hero), lag = { x: { x: 0, v: 0 }, y: { x: 0, v: 0 }, z: { x: 0, v: 0 } }, kp = { x: 0, v: 0 }, ky = { x: 0, v: 0 }, kf = { x: 0, v: 0 }, kz = { x: 0, v: 0 }, roll = 0, noiseT = 0, dNow = 4, eul = new T.Euler(0, 0, 0, 'YXZ'), hold = 0;
  C.kick = function (p, y, z) { var k = TW.settings.shake ? 1 : .35; kp.v += p * k * 14; ky.v += (y || 0) * k * 14; kz.v += (z || 0) * k * 10; };
  C.punch = function (deg) { kf.v += deg * (TW.settings.shake ? 11 : 5); };                          // the lens jumps wider (or narrower), and settles
  C.shake = function (k) { C.trauma = Math.min(1, C.trauma + k); };
  C.quake = function (p, r) { var d = C.pos.distanceTo(p); C.shake(M.sat(1.25 - d / (r * 7)) * M.clamp(r / 7, .25, .9)); };
  C.snap = function (yaw, pitch) { if (yaw != null) C.yaw = yaw; if (pitch != null) C.pitch = pitch; lag.x.x = lag.y.x = lag.z.x = lag.x.v = lag.y.v = lag.z.v = 0; hold = 1; roll = 0; };
  C.dirs = function () { var cp = Math.cos(C.pitch); C.fwd.set(Math.sin(C.yaw) * cp, Math.sin(C.pitch), Math.cos(C.yaw) * cp); C.right.set(-Math.cos(C.yaw), 0, Math.sin(C.yaw)); C.up.crossVectors(C.right, C.fwd); };
  C.turn = function (look) { if (!C.free) return; var k = C.look; C.yaw = M.wrap(C.yaw - look.x * k); C.pitch = M.clamp(C.pitch - look.y * k, -1.45, 1.40); C.dirs(); };
  // going back to the hero after a scene, the view glides; not through somebody's head, though, and not halfway across a map: then it cuts
  var easing = false; function inTheWay() {
    var a = C.pos, b = cinP, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = dx * dx + dy * dy + dz * dz; if (L > 260) return true; if (L < .01) return false;
    function on(m) { if (!m || m.gone || !m.pos) return false; for (var y = .5; y < 2; y += .55) { var u = M.sat(((m.pos.x - a.x) * dx + (m.pos.y + y - a.y) * dy + (m.pos.z - a.z) * dz) / L), x = a.x + dx * u - m.pos.x, h = a.y + dy * u - m.pos.y - y, z = a.z + dz * u - m.pos.z; if (x * x + h * h + z * z < .62) return true; } return false; }
    return on(TW.G.player) || TW.G.allies.some(on) || TW.G.foes.some(function (f) { return f.alive && f.yaw != null && on(f); });
  }
  // cine: { pos, at (Vector3s or functions), fov, roll, ease } takes the camera over until C.cine = null
  var want = new V3(), at = new V3(), tmp = new V3(), q = new T.Quaternion(), camQ = new T.Quaternion(), m4 = new T.Matrix4(), UP = new V3(0, 1, 0), cinK = 0, cinP = new V3(), cinQ = new T.Quaternion(), pivS = new V3(), pv = new V3(), velS = new V3();
  // the camera never ends up inside a big machine either (f.bulk: tells which of its parts are in the way)
  // (stood right against a shin, the shoulder is already within the .35 m kept clear of it: then only the leg itself counts, or the
  // camera gave up and sat on the hero's head)
  // e: how near it may then come. Out to the shoulder keeps more than the way back does, or the way back would begin on the surface and end there
  var tuck = 0; function giant() { for (var i = 0, L = TW.G.foes; i < L.length; i++) if (L[i].bulk) return true; return false; }
  // how far back a giant's body lets the camera go from a place s metres out at the shoulder
  function room(s, t) { pv.copy(at).addScaledVector(C.right, s).addScaledVector(UP, cur.up); return clear(pv, tmp, t, .03); }
  function clear(o, d, t, e) { for (var i = 0, L = TW.G.foes; i < L.length; i++) { var f = L[i]; if (!f.bulk) continue; var h = f.trace(o, d, t, f.ghost ? e : .35, f.bulk); if (h && h.t < 1) h = f.trace(o, d, t, e, f.bulk); if (h && h.t < t) t = h.t; } return t; }
  // roofs are pictures, not boxes: C.roofs has each as [x, z, yaw, length, width, eaves, ridge, overhang, how far the walls curve in] (the maps' own)
  function roofed(x, y, z) {
    if (C.lid && y > C.lid(x, z) - .25) return true; var L = C.roofs; if (!L) return false;
    for (var i = 0; i < L.length; i++) { var r = L[i], dx = x - r[0], dz = z - r[1], c = Math.cos(r[2]), s = Math.sin(r[2]), b = dx * s + dz * c, l2 = r[3] / 2; if (Math.abs(b) > l2 + r[7] * 1.15 + .3) continue; var a = Math.abs(dx * c - dz * s), t = Math.min(1, Math.abs(b) / l2), hw = r[4] / 2 * (1 - r[8] * t * t) + .1 + r[7]; if (a > hw + .3) continue; var ea = r[5] - .10 - r[7] * .3, under = ea + (r[6] + r[3] * .03 * t * t - ea) * (1 - Math.min(1, a / hw)); if (y > under - .28 && y < under + .75) return true; }
    return false;
  }
  // P: { cpos: the body's middle drawn this frame, v: its speed (m/s), bank, fast 0..1, mode }
  C.frame = function (dt, P) {
    var cam = R.camera, mo = MODE[C.mode] || MODE.hero, k = hold ? 1 : 1 - Math.exp(-dt * (C.mode === 'aim' ? 11 : 4.6)); for (var n in cur) cur[n] += (mo[n] - cur[n]) * k; C.dirs();
    // the pivot trails the body by what the body's speed asks: ahead when it surges, close when it stops
    tmp.copy(P.v); if (hold) velS.copy(tmp); pv.subVectors(tmp, velS); velS.lerp(tmp, 1 - Math.exp(-dt * 3.2)); var L = P.lagK == null ? .022 : P.lagK;
    if (dt > 0) { M.spring(lag.x, -pv.x * L * 2.2, 9, .9, dt); M.spring(lag.y, -pv.y * L * 1.7, 9, .9, dt); M.spring(lag.z, -pv.z * L * 2.2, 9, .9, dt); M.spring(kp, 0, 15, .55, dt); M.spring(ky, 0, 15, .55, dt); M.spring(kf, 0, 8, .8, dt); M.spring(kz, 0, 11, .5, dt); }
    if (hold) pivS.copy(P.cpos); var fy = P.floorY; pivS.x = P.cpos.x; pivS.z = P.cpos.z; pivS.y = hold ? P.cpos.y : M.damp(pivS.y, P.cpos.y, fy ? 14 : 40, dt); if (Math.abs(pivS.y - P.cpos.y) > .5) pivS.y = P.cpos.y - Math.sign(P.cpos.y - pivS.y) * .5;
    C.piv.copy(pivS); C.piv.y += cur.h - (P.mid || .95);   // cpos is the body's middle, h is measured from the feet
    tmp.set(M.clamp(lag.x.x, -2.4, 2.4), M.clamp(lag.y.x, -1.8, 1.8), M.clamp(lag.z.x, -2.4, 2.4)); at.copy(C.piv); var ll = tmp.length(); if (ll > .02) { tmp.divideScalar(ll); var hl = TW.W.ray(at.x, at.y, at.z, tmp.x, tmp.y, tmp.z, ll + .3); if (hl) ll = Math.max(0, hl.t - .3); at.addScaledVector(tmp, ll); }
    // out to the shoulder first, then back: neither goes through a wall
    // a kneeling giant's arm or leg can stand right behind the shoulder while there is room straight behind the back: step in from the shoulder then
    var sideAll = cur.side * (C.sideK == null ? 1 : C.sideK), side = sideAll * (1 - tuck); want.copy(at).addScaledVector(C.right, side).addScaledVector(UP, cur.up); tmp.subVectors(want, at); var sl = tmp.length(); if (sl > .01) { tmp.divideScalar(sl); var h0 = TW.W.ray(at.x, at.y, at.z, tmp.x, tmp.y, tmp.z, sl + .25); if (h0) sl = Math.max(0, h0.t - .25); var s1 = clear(at, tmp, sl, .14); if (h0 || s1 < sl) want.copy(at).addScaledVector(tmp, Math.max(0, s1)); }
    var back = cur.back * (C.distK || 1), d = back; tmp.copy(C.fwd).negate(); var h1 = TW.W.ray(want.x, want.y, want.z, tmp.x, tmp.y, tmp.z, back + .3), nearest = M.lerp(1.3, .4, M.sat(want.distanceTo(at) / .7)); if (h1) d = h1.t - .36; if (giant()) { var full = room(sideAll, back), none = full < 1.6 ? room(0, back) : 0; tuck = M.damp(tuck, none > full + .4 ? 1 : 0, 9, dt); } else tuck = M.damp(tuck, 0, 9, dt);
    d = clear(want, tmp, Math.min(d, back), .03); if (C.lid || C.roofs) { for (var lk = 0; lk <= 12; lk++) { var lt = d * lk / 12; if (roofed(want.x + tmp.x * lt, want.y + tmp.y * lt, want.z + tmp.z * lt)) { d = Math.min(d, Math.max(.6, lt - d / 12)); dNow = Math.min(dNow, d + .1); h1 = h1 || { t: d + .36 }; break; } } }
    if (d < nearest) d = h1 ? Math.min(nearest, Math.max(d, h1.t - .2)) : nearest;
    dNow = hold ? d : d < dNow ? M.damp(dNow, d, 28, dt) : M.damp(dNow, d, 5, dt); if (h1) dNow = Math.min(dNow, Math.max(.1, h1.t - .22)); C.dist = dNow;   // it eases in, but never through a wall
    C.pos.copy(want).addScaledVector(tmp, dNow);
    if (!TW.W.cave) { var g = TW.W.floor(C.pos.x, C.pos.y + 2, C.pos.z).y + .35; if (C.pos.y < g) C.pos.y = g; }
    // shake: noise on the angles, never the place; the square of trauma, so small knocks stay small
    C.trauma = Math.max(0, C.trauma - dt * 1.15); noiseT += dt * 24; var s = C.trauma * C.trauma * (TW.settings.shake ? 1 : .2), fast = (P.fast || 0) * (TW.settings.shake ? 1 : .2), nx = M.noise2(noiseT, 1) - .5, ny = M.noise2(noiseT, 9) - .5, nz = M.noise2(noiseT, 17) - .5;
    roll = hold ? 0 : M.damp(roll, (P.bank || 0) * .2, 5, dt); eul.set(-C.pitch - kp.x + (nx * .11 * s + nx * .006 * fast), C.yaw + Math.PI + ky.x + ny * .11 * s + ny * .006 * fast, roll + kz.x + nz * .12 * s); eul.x = C.pitch + kp.x + nx * .11 * s + nx * .006 * fast; camQ.setFromEuler(eul);
    var fov = cur.fov + kf.x + (C.zoom || 0);
    if (C.cine) {
      var c = C.cine, cp = typeof c.pos === 'function' ? c.pos(c) : c.pos, ca = typeof c.at === 'function' ? c.at(c) : c.at; m4.lookAt(cp, ca, UP); q.setFromRotationMatrix(m4); if (c.roll) q.multiply(cinQ.setFromAxisAngle(tmp.set(0, 0, 1), c.roll)); if (s > 0) q.multiply(cinQ.setFromEuler(new T.Euler(nx * .06 * s, ny * .06 * s, nz * .06 * s)));
      cinK = c.cut || hold ? 1 : Math.min(1, cinK + dt / (c.ease || .8)); var u = M.smooth(cinK); cam.position.lerpVectors(C.pos, cp, u); cam.quaternion.slerpQuaternions(camQ, q, u); fov = M.lerp(fov, c.fov || 50, u); cinP.copy(cp); C._cq = q.clone(); C._cf = c.fov || 50; C.cut = !!c.cutOut; easing = false;
    } else {
      if (cinK > 0 && (C.cut || !easing && inTheWay())) cinK = 0; easing = cinK > 0; if (cinK > 0) { cinK = Math.max(0, cinK - dt / .7); var u2 = M.smooth(cinK); cam.position.lerpVectors(C.pos, cinP, u2); cam.quaternion.slerpQuaternions(camQ, C._cq, u2); fov = M.lerp(fov, C._cf, u2); } else { cam.position.copy(C.pos); cam.quaternion.copy(camQ); }
      if (C.keepOut) for (var ko = 0; ko < C.keepOut.length; ko++) C.keepOut[ko](cam.position);   /* the inside of something that moves (the serpent's head) */
    }
    var asp = cam.aspect; if (asp < 1) fov = Math.min(100, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * Math.min(1.45, 1.05 / asp)) * 180 / Math.PI);   // an upright phone sees taller, not narrower
    if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); hold = 0;
    if (R.post) { var u3 = R.post.fin.uniforms.uSpeed.value; tmp.copy(P.v); if (tmp.lengthSq() > 100 && !C.cine) { tmp.normalize().multiplyScalar(100).add(cam.position).project(cam); if (tmp.z < 1) { u3.x = M.damp(u3.x, M.clamp(tmp.x * .5 + .5, .25, .75), 6, dt); u3.y = M.damp(u3.y, M.clamp(tmp.y * .5 + .5, .25, .75), 6, dt); } } }
  };
  C.dirs();
})();
