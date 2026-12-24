/* Getting into and out of a car, as a body does it: up to the door, the near foot over the sill, the head down under the roof, onto the seat, the
 * other foot after it; and the same way back out. js/vehicles.js puts a driver in the seat (or on the street) in one step and says so ('enter',
 * 'leave'); this draws the body on its way there. Only the picture: where the player is, and that the car can go at once, is untouched, and whoever
 * steps on the gas or walks off hurries the body along.
 *   RP.Board.into(actor, vehicle)   call before the actor's root moves to the seat     RP.Board.out(actor, vehicle)   before it moves to the street
 * The body as it was at that moment is kept, and every frame goes from it to whatever pose the game has by then (js/chars.js, V.pose).
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, B = RP.Board = { list: [], on: true }, UP = new T.Vector3(0, 1, 0), FS = ['l', 'r'];
  var _q = new T.Quaternion(), _q2 = new T.Quaternion(), _p = new T.Vector3(), _v = new T.Vector3(), _k = new T.Vector3(), _x = new T.Vector3(), _z = new T.Vector3(), _mi = new T.Matrix4(), F = new T.Matrix4(), Fq = new T.Quaternion();
  function s01(t, a, b) { return M.smooth(M.clamp((t - a) / (b - a), 0, 1)); }
  function bones(a) { return a._bdBones || (a._bdBones = Object.keys(a.bones).filter(function (k) { return a.bones[k] && a.bones[k].isBone && k !== 'pelvis'; })); }
  // the whole pose: the hips and feet in the world, the rest as turns of each bone
  function keep(a, o) {
    var L = bones(a), i, b = a.bones; o = o || { q: L.map(function () { return new T.Quaternion(); }), p: new T.Vector3(), pq: new T.Quaternion(), l: new T.Vector3(), r: new T.Vector3(), lq: new T.Quaternion(), rq: new T.Quaternion() };
    for (i = 0; i < L.length; i++) o.q[i].copy(b[L[i]].quaternion);
    b.pelvis.getWorldPosition(o.p); b.pelvis.getWorldQuaternion(o.pq); FS.forEach(function (s) { b['foot_' + s].getWorldPosition(o[s]); b['foot_' + s].getWorldQuaternion(o[s + 'q']); }); return o;
  }
  // a kept pose from the world into the frame of the car's seat, which may drive off with it
  function local(o, m, q) { _mi.copy(m).invert(); _q.copy(q).invert(); [o.p, o.l, o.r].forEach(function (p) { p.applyMatrix4(_mi); }); [o.pq, o.lq, o.rq].forEach(function (x) { x.premultiply(_q); }); }
  function fits(a, v) { var t = v && v.ty; return B.on && a && !a.dead && !a.rag && a.bones && a.bones.pelvis && a.bones.foot_l && t && !t.two && !t.air && !t.water && t.seat && a.lodLevel < 2; }
  function start(a, v, into) {
    if (!fits(a, v) || Math.hypot(v.vx || 0, v.vz || 0) > 2) return null; B.stop(a);
    var o = { a: a, v: v, into: into, t: 0, was: keep(a), now: null, at: new T.Vector3(), walk: 0, sit: into ? 0.62 : 0.6, fresh: true };
    var c = Math.cos(v.yaw), s = Math.sin(v.yaw), dx = o.was.p.x - v.pos.x, dz = o.was.p.z - v.pos.z; o.sd = into ? (dx * c - dz * s < 0 ? -1 : 1) : 0; B.list.push(o); return o;
  }
  B.into = function (a, v) { return start(a, v, true); };
  B.out = function (a, v) { return start(a, v, false); };
  B.stop = function (a) { B.list = B.list.filter(function (o) { if (o.a === a) show(o); return o.a !== a; }); };
  // how far a door of this car stands open just now, 0 to 1, and which side: 1 the driver's, -1 the other (for whoever draws a door that opens)
  B.door = function (v) { for (var i = 0; i < B.list.length; i++) { var o = B.list[i]; if (o.v === v) return { side: o.sd || 1, open: o.into ? s01(o.t, 0, Math.max(0.16, o.walk * 0.9)) * (1 - s01(o.t - o.walk, o.sit * 0.8, o.sit)) : s01(o.t, 0, o.sit * 0.2) * (1 - s01(o.t, o.sit * 0.85, o.sit)) }; } return null; };
  B.busy = function (a) { return B.list.some(function (o) { return o.a === a; }); };

  function draw(o, dt) {
    var a = o.a, b = a.bones, R = a.root, p = RP.G.player; if (a.dead || a.rag || !b.pelvis) return false;
    R.updateMatrixWorld(true); o.now = keep(a, o.now); R.getWorldQuaternion(_q2);
    var v = o.v, w2 = v.ty.wid / 2; F.copy(R.matrixWorld); Fq.copy(_q2); if (o.into) local(o.now, F, Fq);
    if (o.into && o.fresh) {   // (the root is still being eased from the street to the seat then, js/main.js: the seat is worked out from the car, as V.stepDriver does)
      RP.Vehicles.seat(v, 0, _p); _p.y -= 0.63 * (a.height || 1.8) / 1.8 * 1.04; Fq.setFromAxisAngle(UP, v.yaw); F.compose(_p, Fq, R.getWorldScale(_v));
    }
    if (o.fresh) {
      o.fresh = false; o.rq = _q2.clone();
      if (o.into) {
        // where they stand before they get in: beside the seat, a hand's breadth off the door
        local(o.was, F, Fq); o.at.set(o.sd * (w2 + 0.30) - v.ty.seat[0], 0, 0.02);
        o.walk = Math.hypot(o.was.p.x - o.at.x, o.was.p.z - o.at.z); o.walk = o.walk < 0.04 ? 0 : Math.min(0.75, 0.12 + o.walk / 2.4);
      } else { _p.copy(o.now.p); var c = Math.cos(v.yaw), s = Math.sin(v.yaw), dx = _p.x - v.pos.x, dz = _p.z - v.pos.z; o.sd = dx * c - dz * s < 0 ? -1 : 1; if (_p.distanceTo(o.was.p) > 2.2) return false; }
    }
    var quick = a.isPlayer && p && (o.into ? Math.abs(v.v || 0) > 0.8 : p.speed > 0.6) ? 1.9 : 1; o.t += dt * quick; if (o.t >= o.walk + o.sit) return false;
    var u = M.clamp((o.t - o.walk) / o.sit, 0, 1), wk = o.walk ? M.clamp(o.t / o.walk, 0, 1) : 1, I = o.into ? o.now : o.was, O = o.into ? o.was : o.now, k = o.into ? u : 1 - u;   // k: 0 on the street, 1 in the seat
    // hips: sideways through the door, the drop a little ahead of it, so the head is already down when it comes to the roof
    if (a.held) { if (o.gun !== a.held) { show(o); o.gun = a.held; } a.held.visible = k < 0.12 || o.into && k > 0.9; }   // (a gun was put into the hand before this moved the hand: it is away while they climb)
    var side = s01(k, 0.12, 0.88), down = s01(k, 0.02, 0.66), sit = s01(k, 0.05, 0.85), L = bones(a), i;
    _p.copy(O.p); if (o.into) { _p.x = M.lerp(_p.x, o.at.x, M.smooth(wk)); _p.z = M.lerp(_p.z, o.at.z, M.smooth(wk)); }
    _p.x = M.lerp(_p.x, I.p.x, side); _p.z = M.lerp(_p.z, I.p.z, side); _p.y = M.lerp(_p.y, I.p.y, down) ;
    _q.copy(O.pq).slerp(I.pq, Math.max(sit, o.into ? 0.8 * M.smooth(wk) : 0));
    for (i = 0; i < L.length; i++) b[L[i]].quaternion.copy(O.q[i]).slerp(I.q[i], sit);
    if (o.into) { _p.applyMatrix4(F); _q.premultiply(Fq); }
    b.pelvis.parent.worldToLocal(_p); b.pelvis.position.copy(_p); b.pelvis.parent.getWorldQuaternion(_q2); b.pelvis.quaternion.copy(_q2.invert().multiply(_q)); b.pelvis.updateMatrixWorld(true);
    // the back bends in towards the car and forward
    var bell = Math.sin(Math.PI * s01(k, 0.05, 0.95)), Q = o.into ? Fq : o.rq; _z.set(0, 0, 1).applyQuaternion(Q); _x.set(1, 0, 0).applyQuaternion(Q);
    turn(b.spine_01, _q.setFromAxisAngle(_z, o.sd * 0.42 * bell)); turn(b.spine_02, _q.setFromAxisAngle(_x, 0.40 * bell)); if (b.neck_01) turn(b.neck_01, _q.setFromAxisAngle(_x, 0.18 * bell));
    // feet: the one next to the car goes in first and comes out last
    var near = o.sd > 0 ? 'r' : 'l';
    FS.forEach(function (s, n) {
      var f = s === near ? s01(k, 0.04, 0.56) : s01(k, 0.46, 0.98), g = M.clamp(f, 0, 1), st = s === near ? s01(wk, 0, 0.62) : s01(wk, 0.38, 1), up = 0; _p.copy(O[s]);
      if (o.into && o.walk) { _v.set(o.at.x + (s === 'l' ? 0.10 : -0.10), O[s].y, o.at.z + (s === near ? 0.06 : -0.06)); _p.lerp(_v, st); up = Math.sin(Math.PI * st) * 0.09; }
      _p.lerp(I[s], g); _p.y += up + Math.sin(Math.PI * g) * 0.20; _q.copy(O[s + 'q']).slerp(I[s + 'q'], g);
      if (o.into) { _p.applyMatrix4(F); _q.premultiply(Fq); }
      var th = b['thigh_' + s]; th.getWorldPosition(_k).addScaledVector(_z, 0.9).addScaledVector(UP, 0.25); RP.Chars.ikPole(th, b['calf_' + s], b['foot_' + s], _p, _k, 1);
      var ft = b['foot_' + s]; ft.parent.getWorldQuaternion(_q2); ft.quaternion.copy(_q2.invert().multiply(_q)); ft.updateMatrixWorld(true);
    });
    return true;
  }
  function show(o) { if (o.gun) o.gun.visible = true; o.gun = null; }
  function turn(b, q) { b.getWorldQuaternion(_q2); var w = _q2.premultiply(q), pq = b.parent.getWorldQuaternion(new T.Quaternion()); b.quaternion.copy(pq.invert().multiply(w)); b.updateMatrixWorld(true); }
  B.draw = function (dt) { for (var i = B.list.length - 1; i >= 0; i--) if (!draw(B.list[i], dt)) { show(B.list[i]); B.list.splice(i, 1); } };

  // just after the player's own frame (js/main.js, 20) has set the pose; not while the game stands still, as the pose then is still this one
  RP.sys.add('board', { order: 20.5, clear: function () { B.list.forEach(show); B.list.length = 0; }, init: function () {
    RP.on('enter', function (v) { var p = RP.G.player; if (p && p.vehicle === v && p.actor) B.into(p.actor, v); });
    RP.on('leave', function (v) { var p = RP.G.player; if (p && p.actor && p.alive !== false && p.state === 'move') B.out(p.actor, v); });
  }, frame: function (dt, sdt, on) { if (on && sdt && B.list.length) B.draw(Math.min(sdt, 0.05)); } });
})();
