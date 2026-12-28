/*
 * Climbing by hand and foot (TL.Holds): each hand and foot has a hold on the wall and keeps it, still, while the body goes past; when it has been left far enough
 * behind it lets go, comes a little off the wall and reaches for the next one, ahead. A hand goes with the foot of the other side, and the two pairs take turns.
 *   d = TL.Holds(actor) · d.frame(dt, { on, c the middle of the body, n the wall's way out, v the body's speed, r how far c is from the wall, top the wall's top edge })
 *   d.k: 0..1 how much of the body is climbing · d.high: 0..1 which pair is the higher (1: left hand, right foot), for the pose underneath
 */
(function () {
  'use strict';
  var T = THREE, M = TL.M, V3 = T.Vector3, UP = new V3(0, 1, 0), a = new V3(), at = new V3(), to = new V3(), pole = new V3(), q = new T.Quaternion();
  TL.Holds = function (actor) {
    var B = actor.bones, S = actor.hs || 1, D = { k: 0, high: .5, on: false }, moving = -1, last = 1, rest = 0;
    // x across (to the left), y up from the middle of the body, off: how far the wrist or ankle stays from the wall
    function one(x, y, up, lo, end, hand, pair) { return { x: x * S, y: (y + .95) * S - .95, off: hand ? .055 : .10, up: up, lo: lo, end: end, hand: hand, pair: pair, p: new V3(), from: new V3(), t: 1, lift: 0, w: new V3() }; }
    var L = D.limbs = [one(.30, .60, 'upperarm_l', 'lowerarm_l', 'hand_l', true, 0), one(-.30, .60, 'upperarm_r', 'lowerarm_r', 'hand_r', true, 1), one(.26, -.48, 'thigh_l', 'calf_l', 'foot_l', false, 1), one(-.26, -.48, 'thigh_r', 'calf_r', 'foot_r', false, 0)], REACH, FULL = .27 * S;
    function home(l, o, out) { out.copy(o.c).addScaledVector(a, l.x).addScaledVector(UP, l.y); var d = o.r - l.off; out.addScaledVector(o.n, -d); return out; }
    // (let go of, the holds come along with the body while the limbs leave them: left behind on the wall, they pulled a leg out after him)
    D.frame = function (dt, o) {
      var i, l, was = D.on; D.on = o.on; D.k = o.on ? Math.min(1, D.k + dt * 5) : Math.max(0, D.k - dt * 5.5); if (!o.on) { if (D.k && D.c) for (i = 0; i < 4; i++) L[i].p.add(o.c).sub(D.c); if (D.c) D.c.copy(o.c); return; } (D.c = D.c || new V3()).copy(o.c); D.n = o.n; a.set(-o.n.z, 0, o.n.x);
      if (!was) { REACH = FULL; for (i = 0; i < 4; i++) { l = L[i]; home(l, o, l.p); l.p.y += (l.pair ? -.5 : .5) * REACH; l.t = 1; l.lift = 0; } moving = -1; }
      var sp = o.v.length(), far = [0, 0]; REACH = FULL * (1 - .5 * Math.abs(a.dot(o.v)) / Math.max(sp, .1)); var   // (sideways the steps are shorter: a hand never crosses over the other)
        step = M.clamp(REACH * .8 / Math.max(sp, .1), .07, .24); rest = sp < .3 ? rest + dt : 0;
      for (i = 0; i < 4; i++) { l = L[i]; home(l, o, at); far[l.pair] = Math.max(far[l.pair], at.distanceTo(l.p)); }
      if (far[0] > 1.6 || far[1] > 1.6) { D.on = false; return D.frame(0, o); }   // (put somewhere else, or round a corner: new holds)
      if (moving < 0) { var nx = far[1 - last] > far[last] * .55 ? 1 - last : last; if (sp > .3 ? far[nx] > REACH * .72 : rest > .12 && far[nx] > REACH * .8) { moving = last = nx; for (i = 0; i < 4; i++) if (L[i].pair === nx) { L[i].from.copy(L[i].p); L[i].t = 0; } } }
      for (i = 0; i < 4; i++) { l = L[i]; if (l.t >= 1) continue; l.t = Math.min(1, l.t + dt / (step * (l.hand ? 1 : 1.12))); home(l, o, to); if (sp > .3) to.addScaledVector(o.v, REACH / sp); else to.y += (l.pair ? -.45 : .45) * REACH; if (l.hand && o.top != null) to.y = Math.min(to.y, o.top - .02); l.p.lerpVectors(l.from, to, M.smooth(l.t)); l.lift = Math.sin(Math.PI * l.t) * (l.hand ? .13 : .09); }
      if (moving >= 0 && L[moving].t >= 1 && L[3 - moving].t >= 1) moving = -1;
      home(L[0], o, at); var up = L[0].p.y - at.y; home(L[1], o, at); up -= L[1].p.y - at.y; D.high += (M.clamp(.5 + up / (REACH * 2.6), 0, 1) - D.high) * (1 - Math.exp(-16 * dt));
    };
    // on the bones, last of all (actor.after): the hands and feet go to their holds, turned as the pose has them
    actor.after = function () {
      if (D.k < .01 || !D.n || actor.lodLevel > 1) return;
      for (var i = 0; i < 4; i++) {
        var l = L[i], up = B[l.up], lo = B[l.lo], en = B[l.end]; if (!up || !en) continue; en.getWorldQuaternion(q); l.w.copy(l.p).addScaledVector(D.n, l.lift);
        up.getWorldPosition(pole); if (l.hand) pole.addScaledVector(UP, -.9).addScaledVector(a, l.x * 2.2).addScaledVector(D.n, .35); else pole.addScaledVector(a, l.x * 2.6).addScaledVector(UP, .12).addScaledVector(D.n, .10);
        TL.Chars.ikPole(up, lo, en, l.w, pole, M.smooth(D.k)); if (en.parent) { en.quaternion.copy(en.parent.getWorldQuaternion(at.q || (at.q = new T.Quaternion())).invert().multiply(q)); en.updateMatrixWorld(true); }
      }
    };
    return D;
  };
})();
