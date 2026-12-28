/*
 * Ragdolls (SR.Rag): a Verlet particle body on the character's joints (pelvis, chest, head, shoulders, elbows,
 * hands, hips, knees, feet, toes) held by distance constraints with cross-braces for the torso, colliding with the
 * ground and the world's boxes. The skeleton is posed from the particles each frame by swinging each bone from its
 * pose at the moment the ragdoll started. Used for deaths, explosions, car hits, strong melee and big falls; a living
 * character gets up again (SR.Rag.release blends the bones back into animation).
 * No physics library: the Verlet step is a few dozen lines and plenty for a body falling over on stairs and walls.
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, W = SR.W;
  var Rg = SR.Rag = { list: [] };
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
  // how far each joint sits inside the body: a body lies ON the ground, not half in it. The spine runs nearer the
  // back than the chest, so the two torso joints rest lower face up than face down (step() adds that).
  var RAD = { pelvis: 0.105, chest: 0.12, head: 0.1, shL: 0.07, elL: 0.045, haL: 0.035, shR: 0.07, elR: 0.045, haR: 0.035,
    hiL: 0.09, knL: 0.06, ftL: 0.05, toL: 0.035, hiR: 0.09, knR: 0.06, ftR: 0.05, toR: 0.035 };
  // How thick this body really is at each joint, behind (b) and in front (f), measured once from its mesh: a stout man with a
  // tank on his back, a coat and boots all reach further than RAD, and lay that far into the ground.
  // For each joint: the bones whose skin counts, how far above or below it, and the most it may stand off.
  var SKIN = { pelvis: [['pelvis', 'spine_01', 'spine_02', 'thigh_l', 'thigh_r'], .18, .25], chest: [['spine_02', 'spine_03', 'clavicle_l', 'clavicle_r'], .22, .34], head: [['Head', 'neck_01'], .14, .2],
    shL: [['upperarm_l', 'clavicle_l'], .08, .15], shR: [['upperarm_r', 'clavicle_r'], .08, .15], hiL: [['thigh_l'], .14, .18], hiR: [['thigh_r'], .14, .18],
    knL: [['thigh_l', 'calf_l'], .1, .13], knR: [['thigh_r', 'calf_r'], .1, .13], ftL: [['calf_l', 'foot_l'], .09, .13], ftR: [['calf_r', 'foot_r'], .09, .13], toL: [['ball_l'], .09, .07], toR: [['ball_r'], .09, .07],
    elL: [['upperarm_l', 'lowerarm_l'], .08, .09], elR: [['upperarm_r', 'lowerarm_r'], .08, .09], haL: [['lowerarm_l', 'hand_l'], .08, .07], haR: [['lowerarm_r', 'hand_r'], .08, .07] };
  var girths = {};
  function girth(actor) {
    if (girths[actor.body]) return girths[actor.body];
    var out = { b: {}, f: {} }, got = false;
    actor.meshes.forEach(function (me) {
      if (!me.isSkinnedMesh || !me.visible) return;
      var sk = me.skeleton, pos = me.geometry.attributes.position, si = me.geometry.attributes.skinIndex, sw = me.geometry.attributes.skinWeight, at = {}, idx = {}, i, j;
      sk.bones.forEach(function (bn, n) { at[bn.name] = new T.Vector3().setFromMatrixPosition(new T.Matrix4().copy(sk.boneInverses[n]).invert()); idx[bn.name] = n; });
      if (!at.pelvis || !at.spine_03 || !at.upperarm_l) return; got = true;
      var up = at.spine_03.clone().sub(at.pelvis), side = at.upperarm_l.clone().sub(at.upperarm_r), fwd = side.clone().cross(up).normalize(); up.normalize();
      // (the mesh's own units to metres: the chest is as far from the hips here as on the man in the world)
      var k = actor.bones.spine_03.getWorldPosition(new T.Vector3()).distanceTo(actor.bones.pelvis.getWorldPosition(_v3)) / at.spine_03.distanceTo(at.pelvis);
      // every bone counts as the nearest one above it that is named in SKIN (face bones are the head's)
      var named = {}; Object.keys(SKIN).forEach(function (q) { SKIN[q][0].forEach(function (n) { named[n] = 1; }); });
      var as = sk.bones.map(function (bn) { while (bn && !named[bn.name]) bn = bn.parent; return bn && bn.name; });
      var v = new T.Vector3(), mine = {};
      for (i = 0; i < pos.count; i++) {
        var best = si.getX(i), w = sw.getX(i); if (sw.getY(i) > w) { w = sw.getY(i); best = si.getY(i); } if (sw.getZ(i) > w) best = si.getZ(i);
        var n = as[best]; if (!n) continue; v.fromBufferAttribute(pos, i).applyMatrix4(me.bindMatrix);
        (mine[n] || (mine[n] = [])).push(v.x, v.y, v.z);
      }
      for (var q in SKIN) {
        var o = at[SRC[q]].clone(); if (q === 'head') o.addScaledVector(up, 0.1 / k);
        for (i = 0; i < SKIN[q][0].length; i++) {
          var l = mine[SKIN[q][0][i]]; if (!l) continue;
          for (j = 0; j < l.length; j += 3) {
            v.set(l[j], l[j + 1], l[j + 2]).sub(o); if (Math.abs(v.dot(up)) * k > SKIN[q][1] || Math.abs(v.dot(side)) / side.length() * k > 0.2) continue;
            var z = v.dot(fwd) * k; out.f[q] = Math.min(SKIN[q][2], Math.max(out.f[q] || 0, z - 0.005)); out.b[q] = Math.min(SKIN[q][2], Math.max(out.b[q] || 0, -z - 0.005));
          }
        }
      }
    });
    if (out.f.head) out.f.head += 0.025; // (a face on the ground turns on the chin and nose)
    if (out.b.ftL) { out.b.ftL += 0.02; out.b.ftR += 0.02; } // (and a heel rolls out to one side)
    return got ? (girths[actor.body] = out) : out;
  }
  // bone -> [joint at its origin, joint it points to]
  var SWING = [['upperarm_l', 'shL', 'elL'], ['lowerarm_l', 'elL', 'haL'], ['upperarm_r', 'shR', 'elR'], ['lowerarm_r', 'elR', 'haR'],
    ['thigh_l', 'hiL', 'knL'], ['calf_l', 'knL', 'ftL'], ['foot_l', 'ftL', 'toL'], ['thigh_r', 'hiR', 'knR'], ['calf_r', 'knR', 'ftR'], ['foot_r', 'ftR', 'toR'], ['neck_01', 'chest', 'head']];
  var _v = new T.Vector3(), _v2 = new T.Vector3(), _v3 = new T.Vector3(), _q = new T.Quaternion(), _q2 = new T.Quaternion(), _m = new T.Matrix4();
  // scratch for pose() and collide(): they run for every falling body, every frame and every step
  var _at = new T.Vector3(), _a = new T.Vector3(), _d0 = new T.Vector3(), _fP = new T.Quaternion(), _fC = new T.Quaternion(), _rotP = new T.Quaternion(), _rotC = new T.Quaternion(),
    _r = new T.Quaternion(), _inv = new T.Quaternion(), _base = new T.Quaternion(), _rel = new T.Quaternion(), _loc = { x: 0, z: 0 }, _w = { x: 0, z: 0 };

  // Nobody who is thrown flies like a plank: until a second after they came down knees, elbows and back give way, every limb by its own measure, by soft
  // springs, so they swing. A blow from in front folds the body round it, one from behind leaves the legs trailing; the feet come apart, and
  // shoulders that are not hit quite in the middle turn (push). Whoever lies draws a knee up along the floor, not into it.
  var LIMB = [['hiL', 'knL', 'ftL'], ['hiR', 'knR', 'ftR'], ['shL', 'elL', 'haL'], ['shR', 'elR', 'haR']], GIVE = 1.1, _fr = new T.Vector3(), _sd = new T.Vector3(), rub = true;
  function facing(P) { return _fr.subVectors(P.shL, P.shR).cross(_v2.subVectors(P.chest, P.pelvis)).normalize(); }
  function loosen(rag, imp) {
    var P = rag.p, b = imp && imp.lengthSq() > 1 ? -M.clamp(_v.copy(imp).setY(0).normalize().dot(facing(P)), -1, 1) : 0, near = Math.random() < .5 ? 0 : 1;
    rag.give = { t: 0, bend: b, want: LIMB.map(function (l, i) { var full = P[l[0]].distanceTo(P[l[1]]) + P[l[1]].distanceTo(P[l[2]]); return full * (i > 1 ? M.rnd(.6, .92) : i === near ? M.rnd(.56, .7) : M.rnd(.74, .92)); }), knee: [M.rnd(.5, .72), M.rnd(.5, .72)], apart: M.rnd(.3, .5) };
  }
  function pull(a, b, want, k, wa, more) { _v.subVectors(b, a); var L = _v.length() || 1e-4, d = L - want; if (more ? d >= 0 : d <= 0) return 0; d *= k / L; a.addScaledVector(_v, d * wa); b.addScaledVector(_v, d * (wa - 1)); return d * L; }
  function give(rag, dt) {
    var g = rag.give, P = rag.p, s, i, l, d, lie; g.t += rag.low ? dt : dt * .1; s = M.sat((GIVE - g.t) / .5); if (s <= 0) { rag.give = null; return; } facing(P); lie = rag.low ? M.smooth(M.inv(.35, .8, Math.abs(_fr.y))) : 0;
    _sd.subVectors(P.hiL, P.hiR).setY(0).normalize(); _fr.multiplyScalar(1 - lie);
    for (i = 0; i < 4; i++) { l = LIMB[i]; d = pull(P[l[0]], P[l[2]], g.want[i], .034 * s, .2); if (i < 2 && d) { _v3.copy(_fr).addScaledVector(_sd, i ? -lie : lie); P[l[1]].addScaledVector(_v3, d * .7); P[l[2]].addScaledVector(_v3, -d * .35); } }
    if (g.bend > .2) { pull(P.chest, P.knL, g.knee[0], .03 * s * g.bend, .35); pull(P.chest, P.knR, g.knee[1], .03 * s * g.bend, .35); }
    pull(P.ftL, P.ftR, g.apart, .05 * s, .5, true); pull(P.knL, P.knR, g.apart * .8, .05 * s, .5, true);
  }

  function frame(a, b, c, out) {   // orthonormal basis: up = a->b, right = c (left-right), as a quaternion
    var up = _v.subVectors(b, a).normalize(), rt = _v2.copy(c).normalize();
    var fw = _v3.crossVectors(rt, up).normalize(); rt.crossVectors(up, fw).normalize();
    _m.makeBasis(rt, up, fw); return out.setFromRotationMatrix(_m);
  }
  Rg.start = function (actor, impulse, at, opts) {
    if (actor.rag) { Rg.push(actor, impulse, at); return actor.rag; }
    actor.root.updateMatrixWorld(true);
    // p: joints now, o: joints a step ago as the Verlet step keeps them, pp / r: last step's joints and the in-between ones that are drawn
    var b = actor.bones, rag = { actor: actor, p: {}, o: {}, pp: {}, r: {}, q0: {}, d0: {}, t: 0, still: 0, alive: !(opts && opts.dead), frozen: false, posed: false };
    J.forEach(function (j) {
      var bn = b[SRC[j]], p = bn.getWorldPosition(new T.Vector3());
      if (j === 'head') p.addScaledVector(new T.Vector3(0, 1, 0).applyQuaternion(actor.root.quaternion), 0.1);
      rag.p[j] = p; rag.o[j] = p.clone().sub(actor._vel ? actor._vel.clone().multiplyScalar(1 / 60) : new T.Vector3());
      rag.pp[j] = p.clone(); rag.r[j] = p.clone();
    });
    rag.girth = girth(actor); rag.rad = {};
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
    if (imp.lengthSq() > 9) { if (!rag.give || rag.give.t > .4) loosen(rag, imp); if (at) { _a.subVectors(rag.p.shL, rag.p.shR).multiplyScalar(M.rnd(-.5, .5)); at = _at.copy(at).add(_a); } }
    if (rag.frozen) { rag.frozen = false; rag.posed = false; rag.still = 0; rag.t = Math.min(rag.t, 9); }   // a body at rest moves again when shot or caught in a blast
    J.forEach(function (j) {
      var k = at ? Math.max(0.25, 1 - rag.p[j].distanceTo(at) / 1.2) : 1;
      rag.o[j].addScaledVector(imp, -k / 60);
    });
  };
  // drawn along at v by something that has hold of its chest (k: how completely): the rest trails behind, off its feet. With `all` every joint goes at v
  var GRIP = { chest: 1, shL: .9, shR: .9, head: .5, pelvis: .5 };
  Rg.drag = function (actor, v, k, all) { var rag = actor.rag; if (!rag) return; rag.still = 0; rag.t = Math.min(rag.t, 1); J.forEach(function (j) { _a.copy(rag.p[j]).addScaledVector(v, -1 / 60); rag.o[j].lerp(_a, all ? k : k * (GRIP[j] || .08)); }); };
  var _nb = [], slam = { v: 0, x: 0, z: 0, on: false };   // the hardest run into a wall this step (m/s) and the way the wall faces
  function wall(p, o, nx, nz) { if (!slam.on) return; var v = ((o.x - p.x) * nx + (o.z - p.z) * nz) * 60; if (v > slam.v) { slam.v = v; slam.x = nx; slam.z = nz; } }
  var onFloor = false;
  function collide(p, o, rad) {
    var g = W.ground(p.x, p.z, p.y + 0.3, 0.6), sea = SR.Water ? SR.Water.height(p.x, p.z) - 0.12 : -1e9;
    if (g.y < sea && p.y < sea) { p.y += (sea - p.y) * 0.12; o.x += (p.x - o.x) * 0.06; o.z += (p.z - o.z) * 0.06; o.y += (p.y - o.y) * 0.2; return; }   // afloat
    var floor = g.y + rad;
    if (p.y < floor + 0.005) {
      var dx = p.x - o.x, dz = p.z - o.z;
      // on the ground: a joint that has moved less than 3 mm this step stays where it was (static friction; without
      // it the solver walks a body that rests on a few joints slowly across the floor and it never comes to rest),
      // and one that is sliding loses most of its motion along the ground
      // (faster than about a metre a second it is a skid, and skids go on for a bit)
      var dd = dx * dx + dz * dz;
      if (dd < 9e-6) { p.x = o.x; p.z = o.z; }
      else if (p.y < floor) { var sk = dd > 3e-4 ? (rub ? .93 : 1) : 0.55; o.x = p.x - dx * sk; o.z = p.z - dz * sk; }
      onFloor = true;
      if (p.y < floor) { p.y = floor; if (o.y < p.y) o.y = p.y + (p.y - o.y) * 0.2; }
    }
    var l = W.near(p.x, p.z, 0.4, _nb), loc = _loc;
    for (var i = 0; i < l.length; i++) {
      var b = l[i]; if (b.nocol || p.y < b.y0) continue;
      W.toLocal(b, p.x, p.z, loc);
      var r = 0.08, ex = b.hx + r - Math.abs(loc.x), ez = b.hz + r - Math.abs(loc.z);
      if (ex <= 0 || ez <= 0) continue;
      var top = W.topAt(b, loc.z), ey = top + rad - p.y;
      if (ey <= 0) continue;   // above the top at this spot (a staircase is one sloping box, so not its top at the middle)
      if (ey < ex && ey < ez) { p.y = top + rad; continue; }   // out by the nearest way: up through the top...
      var w = _w;
      if (ex < ez) W.toWorldDir(b, Math.sign(loc.x) * ex, 0, w); else W.toWorldDir(b, 0, Math.sign(loc.z) * ez, w);   // ...or the nearer side
      var wl = Math.hypot(w.x, w.z); if (wl > 1e-6) wall(p, o, w.x / wl, w.z / wl); p.x += w.x; p.z += w.z;
    }
    // tunnels: the rock on both sides and overhead
    if (W.cave) {
      var cd = W.caveD(p.x, p.z), R = rad + 0.05;
      if (cd < R) { var gx = W.caveD(p.x + 0.2, p.z) - W.caveD(p.x - 0.2, p.z), gz = W.caveD(p.x, p.z + 0.2) - W.caveD(p.x, p.z - 0.2), gl = Math.hypot(gx, gz) || 1e-6; gx /= gl; gz /= gl; wall(p, o, gx, gz); p.x += gx * (R - cd); p.z += gz * (R - cd); }
      var cl = W.ceiling(p.x, p.z) - R; if (p.y > cl && cl > g.y + 0.5) p.y = cl;
    }
  }
  // how far joint k is held off the ground, the body facing faceY (1 the sky, -1 the ground, 0 upright or on its side)
  function thick(rag, k, faceY) {
    var r = k === 'chest' ? RAD.chest - 0.035 * faceY : k === 'pelvis' ? RAD.pelvis - 0.02 * faceY : RAD[k], g = faceY > 0 ? rag.girth.b[k] : rag.girth.f[k];
    if (g > r) r += (g - r) * M.smooth(M.inv(.3, .8, Math.abs(faceY)));
    return (rag.rad[k] = r);
  }
  function step(rag, dt) {
    var g = SR.TUNING.gravity * 0.75 * dt * dt, k, p, o, vx, vy, vz;
    var moving = 0;
    for (var i = 0; i < J.length; i++) {
      k = J[i]; p = rag.p[k]; o = rag.o[k];
      vx = (p.x - o.x) * 0.995; vy = (p.y - o.y) * 0.995; vz = (p.z - o.z) * 0.995;
      o.copy(p); p.x += vx; p.y += vy - g; p.z += vz;
      moving += vx * vx + vy * vy + vz * vz;
    }
    if (rag.give) give(rag, dt);
    // which way the chest faces (1 up at the sky, -1 down at the ground)
    var P = rag.p, faceY = _v.subVectors(P.shL, P.shR).cross(_v2.subVectors(P.chest, P.pelvis)).normalize().y || 0;
    slam.v = 0; rag.low = false;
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
      for (i = 0; i < J.length; i++) { k = J[i]; slam.on = it === 0 && i < 3; rub = it === 0; onFloor = false; collide(rag.p[k], rag.o[k], thick(rag, k, faceY)); if (onFloor && i < 2) rag.low = true; }
    }
    if (slam.v > (rag.wall || 0)) { rag.wall = slam.v; rag.wx = slam.x; rag.wz = slam.z; }   // whoever owns the body reads it and sets it back to 0
    rag.still = moving < 1e-6 * J.length ? rag.still + dt : 0;
  }
  function setWorldQuat(bone, q) {
    var pq = bone.parent.getWorldQuaternion(_q2);
    bone.quaternion.copy(pq.invert().multiply(q));
    bone.updateMatrixWorld(true);
  }
  // the joints as they are drawn: up out of the raised paving where they are on it (the body itself falls onto the floor under it, as before)
  function walked(rag) {
    var p = rag.r, q = rag.d || (rag.d = {}), any = false;
    for (var i = 0; i < J.length; i++) { var k = J[i], up = W.rise(p[k].x, p[k].y - (rag.rad[k] || RAD[k] || .05), p[k].z); (q[k] || (q[k] = p[k].clone())).copy(p[k]).y += up; if (up) any = true; }
    return any ? q : p;
  }
  function cullAt(a, at) {
    var list = a.meshes || [];
    for (var i = 0; i < list.length; i++) { var m = list[i]; if (!m.boundingSphere) continue; if (at) m.worldToLocal(m.boundingSphere.center.copy(at)); else m.boundingSphere.center.set(0, 0.9, 0); }
  }
  function pose(rag, a) {
    var b = a.bones, p = walked(rag);
    // the root follows the pelvis on the ground so culling, LOD and the shadow stay with the body
    a.root.position.set(p.pelvis.x, W.ground(p.pelvis.x, p.pelvis.z, p.pelvis.y).y, p.pelvis.z);
    a.root.updateMatrixWorld(true);
    // but over the sea, or anywhere high up, that ground is far below him, and three.js drops a skinned mesh whose
    // sphere is out of the picture: men thrown off a sinking boat were never seen. The spheres go with his hips.
    cullAt(a, p.pelvis);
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
      if (s[0] === 'neck_01' && b.Head) {
        setWorldQuat(b.Head, b.neck_01.getWorldQuaternion(_r).multiply(_inv.copy(rag.q0.neck_01).invert()).multiply(rag.q0.Head));
        // (the spine as drawn need not end where the particles' does: a head drawn lower than the particle that
        // the ground holds up would be in the ground, so the neck lifts it to there)
        var hd = b.Head.getWorldPosition(_at); hd.addScaledVector(_v3.set(0, 0.1, 0).applyQuaternion(_r.copy(rag.q0.Head).invert().premultiply(b.Head.getWorldQuaternion(_rel))).normalize(), 0.1);
        if (hd.y < p.head.y) {
          var nk = bn.getWorldPosition(_a); _q.setFromUnitVectors(hd.sub(nk).normalize(), _d0.subVectors(p.head, nk).normalize());
          setWorldQuat(bn, _q.multiply(bn.getWorldQuaternion(_base)));
        }
      }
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
    actor.rag = null; cullAt(actor, null);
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
