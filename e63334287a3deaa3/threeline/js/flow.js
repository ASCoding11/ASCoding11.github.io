/*
 * How a body follows on (TL.Flow): the arms, legs and back give to what the body feels, on top of whatever pose it is in, and carry on past it.
 *   f = TL.Flow(actor, way) · f.frame(dt, { q the body's turn in the world, v its speed, g its gravity, legs, arms, back: how much of each (0..1), wind, gust: blown about at least so hard })
 * Muscles hold a steady pull; what they do not hold is a change in it, and the air. No waves and no timers. Each limb is a weight on a spring: pushed the way things in a falling lift, a turning car or the wind are pushed (gravity less
 * the body's own change of speed, and the air it goes through), slower for a heavy person than for a light one. Shins and forearms come after thighs and
 * upper arms, and only bend the way knees and elbows do. A caught line jerks the legs, a turn throws them wide, a long fall blows them about.
 *   way.flow = { leg, arm: how quick (rad/s), give: how far, loose: 1 settles at once, less swings on }
 */
(function () {
  'use strict';
  var T = THREE, M = TL.M, V3 = T.Vector3, h = new V3(), a = new V3(), d = new V3(), d2 = new V3(), ax = new V3(), to = new V3(), at = new V3(), at2 = new V3(), q = new T.Quaternion(), qi = new T.Quaternion(), nz = new V3();
  // a smooth random number that changes about f times a second
  function hash(n) { n = Math.sin(n * 127.1) * 43758.5453; return n - Math.floor(n); } function noise(t, s) { var i = Math.floor(t), f = M.smooth(t - i); return (hash(i + s) * (1 - f) + hash(i + 1 + s) * f) * 2 - 1; }
  TL.noise = noise;
  function limb(up, lo, end, w, big) { return { up: up, lo: lo, end: end, w: w, big: big, o: new V3(), v: new V3(), b: { x: 0, v: 0 } }; }
  TL.Flow = function (actor, way) {
    var K = way.flow, B = actor.bones, pv = new V3(), held = new V3(), fresh = true, t = Math.random() * 99, F = { k: 0, felt: new V3(), on: null },
      L = [limb('thigh_l', 'calf_l', 'foot_l', K.leg * 1.06, .62), limb('thigh_r', 'calf_r', 'foot_r', K.leg * .94, .62), limb('upperarm_l', 'lowerarm_l', 'hand_l', K.arm * .95, .8), limb('upperarm_r', 'lowerarm_r', 'hand_r', K.arm * 1.05, .8)], back = limb(null, null, null, K.leg * 1.3, .3);
    F.limbs = L; F.reset = function () { fresh = true; L.concat(back).forEach(function (l) { l.o.set(0, 0, 0); l.v.set(0, 0, 0); l.b.x = l.b.v = 0; }); };
    F.frame = function (dt, o) { // what the body feels this frame
      if (fresh) { pv.copy(o.v); held.set(0, -o.g, 0); fresh = false; } if (dt > 0) { a.subVectors(o.v, pv).divideScalar(dt); pv.copy(o.v); if (a.lengthSq() > 57600) a.setLength(240); }
      t += dt; var s = o.v.length(); F.felt.set(0, -o.g, 0).sub(a); var air = .017 * (o.wind == null ? 1 : o.wind); h.copy(F.felt).addScaledVector(o.v, -s * air); held.lerp(h, 1 - Math.exp(-3.2 * dt)); h.addScaledVector(held, -.8); var n = Math.max(o.gust || 0, s > 9 ? Math.min(40, s * s * air * 1.5) : 0); if (n > 0) { h.x += noise(t * 2.7, 3) * n; h.y += noise(t * 2.3, 17) * n * .6; h.z += noise(t * 3.1, 41) * n; } if (h.lengthSq() > 57600) h.setLength(240); F.on = o; F.dt = dt; };
    function spring(l, w, dt) { var z = K.loose, w2 = w * w; l.v.x += ((to.x - l.o.x) * w2 - 2 * z * w * l.v.x) * dt; l.v.y += ((to.y - l.o.y) * w2 - 2 * z * w * l.v.y) * dt; l.v.z += ((to.z - l.o.z) * w2 - 2 * z * w * l.v.z) * dt; l.o.addScaledVector(l.v, dt); if (l.o.lengthSq() > l.big * l.big) { l.o.setLength(l.big); l.v.multiplyScalar(.6); } }
    // on the bones: after the pose is laid on them, before the hands go to the line (actor.before)
    actor.before = function () {
      var o = F.on, dt = Math.min(.05, F.dt || 0), i, g = K.give, n = Math.max(1, Math.ceil(dt / .017)); if (!o || actor.lodLevel > 1) return; qi.copy(o.q).invert(); var hand = actor.handAt;
      for (i = 0; i < 4; i++) {
        var l = L[i], arm = i > 1, k = (arm ? o.arms * (1 - (hand ? (i === 2 ? hand.l.w : hand.r.w) : 0)) : o.legs), up = B[l.up], lo = B[l.lo], en = B[l.end], j; if (!up || !en) continue;
        up.getWorldPosition(at); lo.getWorldPosition(at2); d.subVectors(at2, at).normalize(); en.getWorldPosition(at); d2.subVectors(at, at2).normalize(); to.crossVectors(d, h).multiplyScalar(g * (arm ? 1.25 : 1)); if (to.lengthSq() > l.big * l.big * 4) to.setLength(l.big * 2); to.applyQuaternion(qi); if (k < .01) to.set(0, 0, 0);
        var x0 = l.v.x, y0 = l.v.y, z0 = l.v.z; for (j = 0; j < n; j++) spring(l, l.w, dt / n);
        // the lower half: bends about its own joint, and is left behind when the upper half sets off
        ax.crossVectors(d, d2); var bend = Math.asin(M.clamp(ax.length(), 0, 1)); if (d.dot(d2) < 0) bend = Math.PI - bend; if (ax.lengthSq() < .003) ax.set(arm ? -1 : 1, 0, 0).applyQuaternion(o.q); ax.normalize();
        at.set(l.v.x, l.v.y, l.v.z).applyQuaternion(o.q); var want = k < .01 ? 0 : M.clamp(d.crossVectors(d2, h).dot(ax) * g * .8 - at.dot(ax) * .10, -1.1, 1.1), w = l.w * 1.35; for (j = 0; j < n; j++) { l.b.v += ((want - l.b.x) * w * w - 2 * K.loose * .85 * w * l.b.v) * dt / n; l.b.x += l.b.v * dt / n; } l.b.x = M.clamp(l.b.x, -1.2, 1.2);
        if (k < .01) continue; at.copy(l.o).applyQuaternion(o.q); var m = at.length() * k; if (m > .002) TL.Chars.rotWorld(up, q.setFromAxisAngle(at.normalize(), m)); // (the joint's axis went round with the upper half)
        if (m > .002) ax.applyQuaternion(q); var e = Math.max(l.b.x * k, .05 - bend); if (Math.abs(e) > .002) TL.Chars.rotWorld(lo, q.setFromAxisAngle(ax, e));
      }
      // the back: the chest leads and the hips are left behind
      if (o.back > .01 && B.spine_02) { to.addVectors(L[0].o, L[1].o).multiplyScalar(-.30); for (i = 0; i < n; i++) spring(back, back.w, dt / n); at.copy(back.o).applyQuaternion(o.q); var b = at.length() * o.back; if (b > .003) { at.normalize(); TL.Chars.rotWorld(B.spine_01, q.setFromAxisAngle(at, b * .45)); TL.Chars.rotWorld(B.spine_03, q.setFromAxisAngle(at, b * .55)); } }
    };
    return F;
  };
})();
