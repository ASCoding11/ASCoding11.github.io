/*
 * A man with a shovel at a heap of coal (SR.Dig): he drives it in, levers a load free, lifts, turns and throws it into the tub on his left, and goes
 * back for the next one, for as long as he has nothing better to do. His weapon hangs on his back meanwhile. As soon as he looks up he leaves the
 * shovel standing in the coal, and has his hands free.
 *
 *   var d = SR.Dig(m)     m: a man (foes.js) on his post: the heap in front of him, the tub a long step to his left
 *   d.on                  true while he is to dig (set it every step)
 *   d.end()               the shovel stays where it is, he has done with it
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, V3 = T.Vector3, F = SR.FX, v0 = new V3(), v1 = new V3(), v2 = new V3(), v3 = new V3(), X = new V3(), Y = new V3(), Z = new V3(), mx = new T.Matrix4(), qa = new T.Quaternion(), snd = function (n, p, o) { if (SR.Audio) SR.Audio.at(n, p, o); };
  // One load, written down at eight moments (s): where the right hand is (his own frame: +X his left, +Y up, +Z ahead) · where the shovel points · how far it is turned over (rad) · how far ahead the left hand has it · how low he is bent · how far he is turned to the tub
  var K = [
    [0.00, -.22, .96, -.04, .10, -.52, .85, 0, .46, .42, 0], [0.30, -.23, .92, -.13, .08, -.50, .86, 0, .48, .55, -.10], [0.58, -.12, .64, .30, .06, -.40, .91, 0, .44, 1, 0], [0.92, -.13, .50, .22, .06, -.12, .99, 0, .42, .94, .02],
    [1.38, -.17, .78, .06, .16, .02, .98, 0, .42, .34, .16], [1.80, -.08, .90, .08, .78, .10, .62, 0, .43, .14, .74], [2.04, .10, 1.00, .12, .97, .20, .12, .95, .42, .06, 1], [2.24, .08, .98, .12, .96, .12, .20, 1.15, .43, .10, .98], [2.72, -.14, .98, .02, .62, -.26, .74, .20, .45, .26, .40]
  ], END = 3.25, FULL = [.66, 2.06], S = new Float32Array(10);
  // through those moments in one smooth line, and round again
  function at(t) {
    var n = K.length, i = 0, j; while (i < n - 1 && K[i + 1][0] <= t) i++; var a = K[(i + n - 1) % n], b = K[i], c = K[(i + 1) % n], d = K[(i + 2) % n], ta = a[0] - (i ? 0 : END), tc = c[0] + (i + 1 >= n ? END : 0), td = d[0] + (i + 2 >= n ? END : 0), h = tc - b[0], u = (t - b[0]) / h, uu = u * u, uuu = uu * u;
    for (j = 1; j < 11; j++) S[j - 1] = (2 * uuu - 3 * uu + 1) * b[j] + (uuu - 2 * uu + u) * h * (c[j] - a[j]) / (tc - ta) + (3 * uu - 2 * uuu) * c[j] + (uuu - uu) * h * (d[j] - b[j]) / (td - b[0]); return S;
  }
  SR.Dig = function (m) {
    var a = m.a, me = { on: false, t: 0, k: 0 }, post = new T.Object3D(), sh = SR.Props.make('shovel'), load = SR.Props.make('coal'), stuck = new V3(-.13, .98, .42), sq = new T.Quaternion(), was = false, had = false, thrown = null, slung = false, pace = 1, done = false;
    // (home: where the heap and the tub are. post: where he stands this time, which is within a step of it)
    var yaw0 = m.yaw, home; post.position.copy(m.pos); post.rotation.y = yaw0; post.updateMatrixWorld(true); home = post.matrixWorld.clone(); load.position.set(0, -.052, .945); load.visible = false; sh.add(load); SR.R.scene.add(sh);
    turn(v0.set(.12, -.76, .64), .35, sq); stuck.applyMatrix4(home); sh.position.copy(stuck); sh.quaternion.copy(sq);
    // which way the shovel lies: its length along d (his frame), its pan up, turned over by r
    function turn(d, r, out) { Z.copy(d).normalize(); X.crossVectors(Y.set(0, 1, 0), Z).normalize(); Y.crossVectors(Z, X); mx.makeBasis(X, Y, Z); out.setFromRotationMatrix(mx); out.multiply(qa.setFromAxisAngle(v3.set(0, 0, 1), r)); return out.premultiply(post.quaternion); }
    // the lance, slung across his back or back in his hands
    function sling(on) {
      var g = m.gun; if (!g || slung === on) return; slung = on; if (on) { a.hold(null); g.position.set(-.04, .02, -.17); g.quaternion.setFromRotationMatrix(mx.makeBasis(v0.set(-.78, .62, 0), v1.set(0, 0, -1), v2.set(-.62, -.78, 0))); a.bones.spine_03.add(g); }
      else { g.removeFromParent(); a.hold(g); a.move('drawBack', { stack: true }); }
    }
    var H = { l: { p: new V3(), w: 0, q: new T.Quaternion(), pole: new V3(.75, -.55, -.30) }, r: { p: new V3(), w: 0, q: new T.Quaternion(), pole: new V3(-.80, -.25, -.55) } }, tq = new T.Quaternion();
    // (called in the middle of drawing him, when his back is bent and his hands are not placed yet: so hands and shovel never part)
    function flex(dt) {
      if (done) return; var on = me.on && m.alive && !m.rag && !SR.G.cine && (was || Math.abs(M.wrap(a.root.rotation.y - yaw0)) < .1); if (on && !was) { post.position.copy(a.root.position); post.updateMatrixWorld(true); sling(true); a.handAt = H; a.fists = { l: 0, r: 0 }; if (me.t > .5) me.t = 0; } was = on;
      me.k = M.damp(me.k, on ? 1 : 0, on ? 4.5 : 11, dt); if (me.k < .01 && !on) { if (a.handAt === H) { a.handAt = null; a.fists = null; ['dig', 'digD', 'digT'].forEach(function (n) { var l = a.layer(n); l.w = l.to = 0; }); } if (slung) sling(false); return; }
      if (on && me.k > .75) { var t0 = me.t; me.t += dt * pace; if (t0 < .52 && me.t >= .52) snd('scrape', sh.position, { vol: .42, rate: M.rnd(.72, .86) }); if (t0 < 1.86 && me.t >= 1.86) snd('whooshS', sh.position, { vol: .12, rate: .8 }); if (me.t >= END) { me.t -= END; pace = M.rnd(.90, 1.06); } }
      var s = at(me.t), k = me.k, l;
      [['dig', 'dig', 1], ['digD', 'digDown', s[8]], ['digT', 'digTurn', s[9]]].forEach(function (q) { l = a.layer(q[0]); if (SR.Poses.P[q[1]]) l.pose = SR.Poses.P[q[1]]; l.w = l.to = k * M.sat(q[2]); });
      // the shovel itself, from where it stands in the coal into his hands and back
      v0.set(s[0], s[1], s[2]).applyMatrix4(post.matrixWorld); turn(v1.set(s[3], s[4], s[5]), s[6], tq); var e = M.smooth(k); sh.position.lerpVectors(stuck, v0, e); sh.quaternion.copy(sq).slerp(tq, e); sh.updateMatrixWorld(true);
      // the right hand over it, the left under it
      hold(H.r, 'r', 0, .92, .10, -1); hold(H.l, 'l', s[7], -.95, .12, 1); H.r.w = H.l.w = M.smooth((k - .15) / .6); a.fists.l = a.fists.r = .92 * H.l.w;
      // what is on it, and where that goes
      var full = me.t > FULL[0] && me.t < FULL[1] && k > .5; if (had && !full && me.t >= FULL[1]) toss(); had = full; load.visible = full; if (full) load.scale.setScalar(.6 + .4 * M.sat((me.t - FULL[0]) / .16));
      if (thrown) { thrown.t -= dt; if (thrown.t <= 0) { snd('crate', thrown.p, { vol: .30, rate: M.rnd(1.45, 1.7) }); F.puff(thrown.p.x, thrown.p.y, thrown.p.z, 2, { s0: .12, s1: .55, speed: .35, a: .16, col: [.10, .09, .08] }); thrown = null; } }
    }
    function hold(h, s, z, fx, fz, py) { v0.set(fx, 0, fz).normalize(); h.p.set(-v0.x * .086, py * -.030 - (z > .3 ? .006 : 0), z - v0.z * .086).applyMatrix4(sh.matrixWorld); SR.Chars.handQ(a.body, s, v1.copy(v0).applyQuaternion(sh.quaternion), v2.set(0, py, 0).applyQuaternion(sh.quaternion), h.q); }
    function toss() {
      var to = v2.set(1.74, .98, .02).applyMatrix4(home), T_ = .40, i; load.getWorldPosition(v0); for (i = 0; i < 12; i++) F.p({ x: v0.x + M.rnd(-.08, .08), y: v0.y + M.rnd(0, .06), z: v0.z + M.rnd(-.08, .08), vx: (to.x - v0.x + M.rnd(-.16, .16)) / T_, vy: (to.y - v0.y) / T_ + 4.9 * T_ + M.rnd(-.35, .25), vz: (to.z - v0.z + M.rnd(-.30, .30)) / T_, life: T_ + .05, s0: .10, s1: .10, r: .10, g: .095, b: .09, a: 1, grav: 9.8, spin: M.rnd(-9, 9), tile: F.TILE.CHIP, look: 3 });
      thrown = { t: T_, p: to.clone() };
    }
    a.flex = flex; me.sh = sh;
    me.end = function () { if (done) return; me.on = false; if (a.handAt === H) { a.handAt = null; a.fists = null; } ['dig', 'digD', 'digT'].forEach(function (n) { var l = a.layer(n); l.w = l.to = 0; }); if (slung && m.gun) { slung = false; m.gun.removeFromParent(); a.hold(m.gun); } load.visible = false; done = true; if (a.flex === flex) a.flex = null; };
    me.free = function () { me.end(); sh.removeFromParent(); };
    return me;
  };
})();
