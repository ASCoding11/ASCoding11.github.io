/*
 * Ragdolls (RP.Rag): a Verlet particle body on the character's joints (pelvis, chest, head, shoulders, elbows,
 * hands, hips, knees, feet, toes) held by distance constraints with cross-braces for the torso, colliding with the
 * ground and the world's boxes. The skeleton is posed from the particles each frame by swinging each bone from its
 * pose at the moment the ragdoll started. Used for deaths, explosions, car hits, strong melee and big falls; a living
 * character gets up again (RP.Rag.release blends the bones back into animation).
 * No physics library: the Verlet step is a few dozen lines and plenty for a body falling over on stairs and walls.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W;
  var Rg = RP.Rag = { list: [] };
  var J = ['pelvis', 'chest', 'head', 'shL', 'elL', 'haL', 'shR', 'elR', 'haR', 'hiL', 'knL', 'ftL', 'toL', 'hiR', 'knR', 'ftR', 'toR'];
  var SRC = { pelvis: 'pelvis', chest: 'spine_03', head: 'Head', shL: 'upperarm_l', elL: 'lowerarm_l', haL: 'hand_l', shR: 'upperarm_r', elR: 'lowerarm_r', haR: 'hand_r',
    hiL: 'thigh_l', knL: 'calf_l', ftL: 'foot_l', toL: 'ball_l', hiR: 'thigh_r', knR: 'calf_r', ftR: 'foot_r', toR: 'ball_r' };
  var LINKS = [['pelvis', 'chest'], ['chest', 'head'], ['chest', 'shL'], ['chest', 'shR'], ['shL', 'shR'], ['shL', 'elL'], ['elL', 'haL'], ['shR', 'elR'], ['elR', 'haR'],
    ['pelvis', 'hiL'], ['pelvis', 'hiR'], ['hiL', 'hiR'], ['hiL', 'knL'], ['knL', 'ftL'], ['ftL', 'toL'], ['hiR', 'knR'], ['knR', 'ftR'], ['ftR', 'toR'],
    // braces (keep the torso rigid)
    ['hiL', 'shL'], ['hiR', 'shR'], ['hiL', 'shR'], ['hiR', 'shL'], ['hiL', 'chest'], ['hiR', 'chest'], ['pelvis', 'shL'], ['pelvis', 'shR'], ['head', 'shL'], ['head', 'shR'],
    ['knL', 'toL'], ['knR', 'toR']];
  var MINL = [['hiL', 'ftL', 0.32], ['hiR', 'ftR', 0.32], ['shL', 'haL', 0.2], ['shR', 'haR', 0.2], ['head', 'pelvis', 0.45], ['knL', 'knR', 0.12], ['ftL', 'ftR', 0.1],
    // the body can't fold shut at the waist (chest on the thighs, head between the knees)
    ['chest', 'knL', 0.42], ['chest', 'knR', 0.42], ['head', 'knL', 0.5], ['head', 'knR', 0.5], ['head', 'ftL', 0.55], ['head', 'ftR', 0.55]];
  // joints that bend one way only: [near end, the joint, far end, left and right of the body part it hangs from, which side of the line between the ends the joint belongs on (1 in front, as knees,
  // -1 behind, as elbows), how far it may stray to the wrong side (m)]
  var HINGE = [['hiL', 'knL', 'ftL', 'hiL', 'hiR', 1, 0.01], ['hiR', 'knR', 'ftR', 'hiL', 'hiR', 1, 0.01], ['shL', 'elL', 'haL', 'shL', 'shR', -1, 0.005], ['shR', 'elR', 'haR', 'shL', 'shR', -1, 0.005],
    ['knL', 'ftL', 'toL', 'hiL', 'hiR', -1, 0], ['knR', 'ftR', 'toR', 'hiL', 'hiR', -1, 0]];   // the toes point ahead of the shin, so the ankle lies behind the line from the knee to them
  // how far each joint sits inside the body: a body lies ON the ground, not half in it. The spine runs nearer the
  // back than the chest, so the two torso joints rest lower face up than face down (step() adds that).
  var RAD = { pelvis: 0.105, chest: 0.12, head: 0.1, shL: 0.07, elL: 0.045, haL: 0.035, shR: 0.07, elR: 0.045, haR: 0.035,
    hiL: 0.09, knL: 0.06, ftL: 0.05, toL: 0.035, hiR: 0.09, knR: 0.06, ftR: 0.05, toR: 0.035 };
  // bone -> [joint at its origin, joint it points to]
  var SWING = [['upperarm_l', 'shL', 'elL'], ['lowerarm_l', 'elL', 'haL'], ['upperarm_r', 'shR', 'elR'], ['lowerarm_r', 'elR', 'haR'],
    ['thigh_l', 'hiL', 'knL'], ['calf_l', 'knL', 'ftL'], ['foot_l', 'ftL', 'toL'], ['thigh_r', 'hiR', 'knR'], ['calf_r', 'knR', 'ftR'], ['foot_r', 'ftR', 'toR'], ['neck_01', 'chest', 'head']];
  var _v = new T.Vector3(), _v2 = new T.Vector3(), _v3 = new T.Vector3(), _q = new T.Quaternion(), _q2 = new T.Quaternion(), _m = new T.Matrix4();
  // scratch for pose() and collide(): they run for every falling body, every frame and every step
  var _a = new T.Vector3(), _d0 = new T.Vector3(), _fP = new T.Quaternion(), _fC = new T.Quaternion(), _rotP = new T.Quaternion(), _rotC = new T.Quaternion(),
    _r = new T.Quaternion(), _inv = new T.Quaternion(), _base = new T.Quaternion(), _rel = new T.Quaternion(), _loc = { x: 0, z: 0 }, _w = { x: 0, z: 0 };

  function frame(a, b, c, out) {   // orthonormal basis: up = a->b, right = c (left-right), as a quaternion
    var up = _v.subVectors(b, a).normalize(), rt = _v2.copy(c).normalize();
    var fw = _v3.crossVectors(rt, up).normalize(); rt.crossVectors(up, fw).normalize();
    _m.makeBasis(rt, up, fw); return out.setFromRotationMatrix(_m);
  }
  Rg.start = function (actor, impulse, at, opts) {
    if (actor.rag) { Rg.push(actor, impulse, at); return actor.rag; }
    actor.root.updateMatrixWorld(true);
    // p: joints now, o: joints a step ago as the Verlet step keeps them, pp / r: last step's joints and the in-between ones that are drawn
    var b = actor.bones, rag = { actor: actor, p: {}, o: {}, pp: {}, r: {}, q0: {}, d0: {}, rails: [], t: 0, still: 0, slow: 0, alive: !(opts && opts.dead), frozen: false, posed: false };
    J.forEach(function (j) {
      var bn = b[SRC[j]], p = bn.getWorldPosition(new T.Vector3());
      if (j === 'head') p.addScaledVector(new T.Vector3(0, 1, 0).applyQuaternion(actor.root.quaternion), 0.1);
      rag.p[j] = p; rag.o[j] = p.clone().sub(actor._vel ? actor._vel.clone().multiplyScalar(1 / 60) : new T.Vector3());
      rag.pp[j] = p.clone(); rag.r[j] = p.clone();
    });
    rag.len = LINKS.map(function (l) { return rag.p[l[0]].distanceTo(rag.p[l[1]]); });
    // start pose: world rotations and swing directions
    for (var k in b) rag.q0[k] = b[k].getWorldQuaternion(new T.Quaternion());
    SWING.forEach(function (s) { rag.d0[s[0]] = rag.p[s[2]].clone().sub(rag.p[s[1]]).normalize(); });
    rag.fPel0 = frame(rag.p.pelvis, rag.p.chest, rag.p.hiL.clone().sub(rag.p.hiR), new T.Quaternion());
    rag.fChe0 = frame(rag.p.pelvis, rag.p.chest, rag.p.shL.clone().sub(rag.p.shR), new T.Quaternion());
    rag.root0 = actor.root.position.clone();
    actor.rag = rag;
    actor.resetAnim();
    Rg.push(actor, impulse, at);
    Rg.list.push(rag);
    rag.pose = function (a) { pose(rag, a); };
    return rag;
  };
  // add velocity (m/s) to the joints, most near the point `at`
  Rg.push = function (actor, imp, at) {
    var rag = actor.rag; if (!rag || !imp) return;
    rag.slow = 0; if (rag.frozen) { rag.frozen = false; rag.posed = false; rag.still = 0; rag.t = Math.min(rag.t, 9); }   // a body at rest moves again when shot or caught in a blast
    J.forEach(function (j) {
      var k = at ? Math.max(0.25, 1 - rag.p[j].distanceTo(at) / 1.2) : 1;
      rag.o[j].addScaledVector(imp, -k / 60);
    });
  };
  var _nb = [];
  // What each part weighs, of the whole body. With more than two fifths of it hanging over an edge the rest has no hold up there: it is drawn over after it.
  var WT = { pelvis: 0.15, chest: 0.35, head: 0.08, shL: 0.03, shR: 0.03, elL: 0.02, elR: 0.02, haL: 0.01, haR: 0.01, hiL: 0.05, hiR: 0.05, knL: 0.06, knR: 0.06, ftL: 0.03, ftR: 0.03, toL: 0.01, toR: 0.01 }, _slip = false, _deep = 0;
  // a joint that touches the ground, or the top of something
  function grip(p, o, floor) {
    var dx = p.x - o.x, dz = p.z - o.z;
    // on the ground: a joint that has moved less than 3 mm this step stays where it was (static friction; without
    // it the solver walks a body that rests on a few joints slowly across the floor and it never comes to rest),
    // and one that is sliding loses most of its motion along the ground
    if (_slip) { if (p.y < floor) { o.x = p.x - dx * 0.96; o.z = p.z - dz * 0.96; } }
    else if (dx * dx + dz * dz < 9e-6) { p.x = o.x; p.z = o.z; }
    else if (p.y < floor) { o.x = p.x - dx * 0.55; o.z = p.z - dz * 0.55; }
    if (p.y < floor) { p.y = floor; if (o.y < p.y) o.y = p.y + (p.y - o.y) * 0.2; }
  }
  // A railing, a fence or a pane is too thin to lie on. All of a body ends up on one side of it: the side its hips are
  // on, or, while the hips are still up at the top of it, the side most of the body is on. So it slumps down against a
  // railing or goes over it, and never hangs there half and half.
  function thin(b) { return Math.min(b.hx, b.hz) < 0.12 && b.y1 - b.y0 > 0.4; }
  function rails(rag) {
    var l = W.near(rag.p.pelvis.x, rag.p.pelvis.z, 1.4, _nb), out = rag.rails; out.length = 0;
    for (var i = 0; i < l.length; i++) if (!l[i].nocol && thin(l[i])) out.push(l[i]);
  }
  function rail(rag, b) {
    var ax = b.hx < b.hz, h = (ax ? b.hx : b.hz) + 0.08, len = ax ? b.hz : b.hx, O = rag.o.pelvis, C = rag.p.chest, l = _loc, w = _w;
    W.toLocal(b, O.x, O.z, l); var top = W.topAt(b, l.z), along = Math.abs(ax ? l.z : l.x) < len;
    if (O.y > top - 0.25) W.toLocal(b, (O.x + C.x) / 2, (O.z + C.z) / 2, l);
    var side = (ax ? l.x : l.z) < 0 ? -1 : 1;
    for (var i = 0; i < J.length; i++) {
      var p = rag.p[J[i]], o = rag.o[J[i]]; if (p.y < b.y0) continue;
      W.toLocal(b, p.x, p.z, l); var u = ax ? l.x : l.z, v = ax ? l.z : l.x, end = len + 0.08 - Math.abs(v), s = side, d;
      if (end <= 0 || p.y > W.topAt(b, l.z) + RAD[J[i]]) continue;
      if (!along) { s = u < 0 ? -1 : 1; if (Math.abs(u) < h && end < h - Math.abs(u)) { d = v < 0 ? -end : end; W.toWorldDir(b, ax ? 0 : d, ax ? d : 0, w); p.x += w.x; p.z += w.z; continue; } }   // round the end of it
      d = h - u * s; if (d <= 0 || d > h + 1) continue;
      var wrong = u * s < 0; if (wrong) d = Math.min(d, 0.015);   // drawn back over it, not thrown
      W.toWorldDir(b, ax ? d * s : 0, ax ? 0 : d * s, w); p.x += w.x; p.z += w.z; if (wrong) { o.x += w.x; o.z += w.z; }
    }
  }
  function collide(p, o, rad) {
    var g = W.ground(p.x, p.z, p.y + 0.3, 0.6);
    if (g.box && thin(g.box)) {   // (what lies beside the railing, not its top)
      W.toLocal(g.box, p.x, p.z, _loc); var tx = g.box.hx < g.box.hz, sx = tx ? (_loc.x < 0 ? -1 : 1) * (g.box.hx + 0.02) - _loc.x : 0, sz = tx ? 0 : (_loc.z < 0 ? -1 : 1) * (g.box.hz + 0.02) - _loc.z;
      W.toWorldDir(g.box, sx, sz, _w); g = W.ground(p.x + _w.x, p.z + _w.z, p.y + 0.3, 0.6);
    }
    var floor = g.y + rad; _deep = p.y - g.y;
    if (p.y < floor + 0.005) {
      grip(p, o, floor);
    }
    var l = W.near(p.x, p.z, 0.4, _nb), loc = _loc;
    for (var i = 0; i < l.length; i++) {
      var b = l[i]; if (b.nocol || p.y < b.y0 || thin(b)) continue;
      W.toLocal(b, p.x, p.z, loc);
      var r = 0.08, ex = b.hx + r - Math.abs(loc.x), ez = b.hz + r - Math.abs(loc.z);
      if (ex <= 0 || ez <= 0) continue;
      var top = W.topAt(b, loc.z), ey = top + rad - p.y; if (p.y > top - 0.1) _deep = Math.min(_deep, p.y - top);
      if (ey <= 0) continue;   // above the top at this spot (a staircase is one sloping box, so not its top at the middle)
      if (ey < ex && ey < ez) { grip(p, o, top + rad); continue; }   // out by the nearest way: up through the top...
      var w = _w;
      if (ex < ez) W.toWorldDir(b, Math.sign(loc.x) * ex, 0, w); else W.toWorldDir(b, 0, Math.sign(loc.z) * ez, w);   // ...or the nearer side
      p.x += w.x; p.z += w.z;
    }
  }
  // knees, elbows and ankles: a joint on the wrong side of its limb goes back to the line, the ends the other way by as much, so the body as a whole isn't pushed
  function hinge(P, h) {
    var a = P[h[0]], m = P[h[1]], e = P[h[2]];
    _v.subVectors(e, a); _v2.subVectors(P[h[3]], P[h[4]]).normalize(); _v3.crossVectors(_v, _v2);
    var l = _v3.length(), L = _v.length(); if (l < 0.35 * L || l < 1e-4) return;   // the limb lies along the body's width: no telling front from back
    _v3.multiplyScalar(h[5] / l);
    var out = (m.x - a.x) * _v3.x + (m.y - a.y) * _v3.y + (m.z - a.z) * _v3.z + h[6];
    if (out >= 0) return;
    out *= 0.3 * Math.min(1, (l / L - 0.35) * 4); m.addScaledVector(_v3, -out); a.addScaledVector(_v3, out * 0.5); e.addScaledVector(_v3, out * 0.5);
    return true;
  }
  function step(rag, dt) {
    var g = RP.TUNING.gravity * 0.75 * dt * dt, k, p, o, vx, vy, vz;
    var moving = 0, keep = 0.995 - Math.min(0.3, Math.max(0, rag.slow - 0.6) * 0.2);   // the longer a body lies nearly still, the harder it is braked: no limb goes on twitching
    for (var i = 0; i < J.length; i++) {
      k = J[i]; p = rag.p[k]; o = rag.o[k];
      vx = (p.x - o.x) * keep; vy = (p.y - o.y) * keep; vz = (p.z - o.z) * keep;
      o.copy(p); p.x += vx; p.y += vy - g; p.z += vz;
      moving += vx * vx + vy * vy + vz * vz;
    }
    // which way the chest faces (1 up at the sky, -1 down at the ground)
    var P = rag.p, faceY = _v.subVectors(P.shL, P.shR).cross(_v2.subVectors(P.chest, P.pelvis)).normalize().y || 0;
    if (rag.skip) rag.skip.off = true;   // (the bike they came off: they start inside its box)
    rails(rag); _slip = rag.over > 0.4; rag.over = 0;
    for (var it = 0; it < 6; it++) {
      for (i = 0; i < LINKS.length; i++) {
        var a = rag.p[LINKS[i][0]], b = rag.p[LINKS[i][1]], L0 = rag.len[i];
        _v.subVectors(b, a); var L = _v.length() || 1e-4, diff = (L - L0) / L * 0.5;
        var wa = LINKS[i][0] === 'pelvis' || LINKS[i][0] === 'chest' ? 0.6 : 0.5;
        a.addScaledVector(_v, diff * 2 * wa); b.addScaledVector(_v, -diff * 2 * (1 - wa));
      }
      for (i = 0; i < MINL.length; i++) {
        a = rag.p[MINL[i][0]]; b = rag.p[MINL[i][1]];
        _v.subVectors(b, a); L = _v.length() || 1e-4;
        if (L < MINL[i][2]) { diff = (L - MINL[i][2]) / L * 0.5; a.addScaledVector(_v, diff); b.addScaledVector(_v, -diff); }
      }
      for (i = 0; i < HINGE.length; i++) if (hinge(P, HINGE[i]) && it === 2) for (k = 0; k < 3; k++) rag.o[HINGE[i][k]].lerp(P[HINGE[i][k]], 0.1);
      for (i = 0; i < J.length; i++) { k = J[i]; collide(rag.p[k], rag.o[k], k === 'chest' ? RAD.chest - 0.035 * faceY : k === 'pelvis' ? RAD.pelvis - 0.02 * faceY : RAD[k]); if (it === 5 && _deep > 0.7) rag.over += WT[k]; }
      for (i = 0; i < rag.rails.length; i++) rail(rag, rag.rails[i]);
    }
    if (rag.skip) rag.skip.off = false;
    rag.slow = moving < 2e-4 * J.length ? rag.slow + dt : 0;
    rag.still = moving < 1e-6 * J.length ? rag.still + dt : 0;
  }
  function setWorldQuat(bone, q) {
    var pq = bone.parent.getWorldQuaternion(_q2);
    bone.quaternion.copy(pq.invert().multiply(q));
    bone.updateMatrixWorld(true);
  }
  function pose(rag, a) {
    var b = a.bones, p = rag.r;
    // the root follows the pelvis on the ground so culling, LOD and the shadow stay with the body
    if (rag.skip) rag.skip.off = true; a.root.position.set(p.pelvis.x, W.ground(p.pelvis.x, p.pelvis.z, p.pelvis.y).y, p.pelvis.z); if (rag.skip) rag.skip.off = false;
    a.root.updateMatrixWorld(true);
    // pelvis: position + full rotation from the hip frame
    frame(p.pelvis, p.chest, _a.subVectors(p.hiL, p.hiR), _fP);
    _rotP.copy(_fP).multiply(_inv.copy(rag.fPel0).invert());
    b.pelvis.position.copy(b.pelvis.parent.worldToLocal(_a.copy(p.pelvis)));
    setWorldQuat(b.pelvis, _r.copy(_rotP).multiply(rag.q0.pelvis));
    frame(p.pelvis, p.chest, _a.subVectors(p.shL, p.shR), _fC);
    _rotC.copy(_fC).multiply(_inv.copy(rag.fChe0).invert());
    setWorldQuat(b.spine_01, _r.copy(_rotP).slerp(_rotC, 1 / 3).multiply(rag.q0.spine_01));
    setWorldQuat(b.spine_02, _r.copy(_rotP).slerp(_rotC, 2 / 3).multiply(rag.q0.spine_02));
    setWorldQuat(b.spine_03, _r.copy(_rotC).multiply(rag.q0.spine_03));
    if (b.clavicle_l) setWorldQuat(b.clavicle_l, _r.copy(_rotC).multiply(rag.q0.clavicle_l));
    if (b.clavicle_r) setWorldQuat(b.clavicle_r, _r.copy(_rotC).multiply(rag.q0.clavicle_r));
    for (var i = 0; i < SWING.length; i++) {
      var s = SWING[i], bn = b[s[0]]; if (!bn) continue;
      var d = _v.subVectors(p[s[2]], p[s[1]]).normalize();
      // the swing is applied on top of the parent's change, so use the bone's start direction carried by its parent
      var par = s[0].indexOf('upperarm') === 0 ? _rotC : s[0].indexOf('thigh') === 0 ? _rotP : s[0] === 'neck_01' ? _rotC : null;
      _d0.copy(rag.d0[s[0]]); _base.copy(rag.q0[s[0]]);
      if (par) { _d0.applyQuaternion(par); _base.premultiply(par); }
      else {
        // child of a swung bone: its start direction moves with the parent's swing
        bn.parent.getWorldQuaternion(_rel).multiply(_inv.copy(rag.q0[bn.parent.name]).invert());
        _d0.applyQuaternion(_rel); _base.premultiply(_rel);
      }
      _q.setFromUnitVectors(_d0, d);
      setWorldQuat(bn, _q.multiply(_base));
      if (s[0] === 'neck_01' && b.Head) setWorldQuat(b.Head, b.neck_01.getWorldQuaternion(_r).multiply(_inv.copy(rag.q0.neck_01).invert()).multiply(rag.q0.Head));
    }
  }
  // Drawn between simulation steps like everything else: keep() before each step, blend(a) before the frame is drawn.
  // A dead body that has come to rest is posed once more where it stopped and then left alone.
  Rg.keep = function () {
    for (var i = 0; i < Rg.list.length; i++) { var r = Rg.list[i]; if (r.frozen) continue; for (var j = 0; j < J.length; j++) r.pp[J[j]].copy(r.p[J[j]]); }
  };
  Rg.blend = function (a) {
    for (var i = 0; i < Rg.list.length; i++) {
      var r = Rg.list[i]; if (r.frozen && r.posed) continue;
      for (var j = 0; j < J.length; j++) { var k = J[j]; if (r.frozen) r.r[k].copy(r.p[k]); else r.r[k].lerpVectors(r.pp[k], r.p[k], a); }
    }
  };
  // true once a body lies still and has been posed there: nothing about it changes until it is pushed again
  Rg.atRest = function (actor) { return !!(actor.rag && actor.rag.frozen && actor.rag.posed); };
  // blend a living character back into animation (call when it should get up): the actor lines its get-up clip up
  // with the way the body lies (face up or face down) and blends from the ragdoll's pose into it
  Rg.release = function (actor) {
    var rag = actor.rag; if (!rag) return;
    var r = actor.fromRagdoll(rag);
    actor.rag = null;
    Rg.list = Rg.list.filter(function (x) { return x !== rag; });
    return r;
  };
  Rg.update = function (dt) {
    for (var i = 0; i < Rg.list.length; i++) {
      var r = Rg.list[i]; r.t += dt;
      if (r.frozen) continue;
      var sub = dt > 0.02 ? 2 : 1;
      for (var s = 0; s < sub; s++) step(r, dt / sub);
      // a dead body that has stopped is frozen (no more work)
      if (!r.alive && r.still > 1.2) r.frozen = true;
      if (r.t > 12 && !r.alive) r.frozen = true;
    }
  };
  Rg.settled = function (actor) { return actor.rag && (actor.rag.still > 0.5 || actor.rag.t > 3.5) && actor.rag.t > 0.8; };
})();
