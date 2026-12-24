/*
 * Camera (RP.Cam): orbits freely round the player without turning them; pulls into a closer right-shoulder view when
 * aiming, widens with a little motion when sprinting, shifts to the open side in cover, goes to a scope view with the
 * sniper rifle, and V switches to first person. It never passes through walls (casts from the player's axis pull it
 * in and it keeps a margin from every wall); when that leaves it on top of the player, the player isn't drawn.
 * Aim assist lives here too (assist, C.magnet). Its one rule: the player's hand always wins. It helps the view onto a
 * target and never holds it there: a look that points away gets no slowdown and no pull from that very frame, ends a
 * snap or a lock, and a target left behind isn't taken hold of again for a moment. Four settings: Full (snap and
 * follow), Partial (a short snap on aim, then only help on the way on), Light (help on the way on, no snap), Off.
 * The numbers are per device (AA): a mouse needs far less than a stick or a thumb, and never moves by itself.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, TU = RP.TUNING;
  var C = RP.Cam = { yaw: 0, pitch: -0.12, dist: TU.camDist, fov: TU.camFov, side: 1, shoulder: TU.camShoulder, h: TU.camHeight, fp: false, scoped: false, lock: null, kickP: 0, kickY: 0, shakeK: 0 };
  var pivot = new T.Vector3(), want = new T.Vector3(), cur = new T.Vector3(), first = true;
  // what the camera stays clear of, and by how much: not see-through things (railings, glass), low things or thin
  // posts (lamp posts and palm trunks pass through the view instead of throwing it forward)
  var CAM_R = 0.22, CAST = { noWater: true, skip: function (b) { return b.see || b.y1 - b.y0 < 0.6 || Math.min(b.hx, b.hz) < 0.2; } };
  var _from = new T.Vector3(), _to = new T.Vector3(), _lo = new T.Vector3(), _nb = [], _pl = { x: 0, z: 0 }, _pw = { x: 0, z: 0 };
  // move a point out of any box it is inside or within r of, by the shortest way (a side, the top, or down from under a ceiling)
  function pushOut(pos, r) {
    for (var pass = 0; pass < 2; pass++) {
      var l = W.near(pos.x, pos.z, r + 0.05, _nb), moved = false;
      for (var i = 0; i < l.length; i++) {
        var b = l[i]; if (CAST.skip(b)) continue;
        W.toLocal(b, pos.x, pos.z, _pl);
        var ex = b.hx + r - Math.abs(_pl.x), ez = b.hz + r - Math.abs(_pl.z); if (ex <= 0 || ez <= 0) continue;
        var ey = W.topAt(b, M.clamp(_pl.z, -b.hz, b.hz)) + r - pos.y, eb = pos.y - (b.y0 - r); if (ey <= 0 || eb <= 0) continue;
        var m = Math.min(ex, ez, ey, eb); moved = true;
        if (m === ey) pos.y += ey;
        else if (m === eb) pos.y -= eb;
        else { if (m === ex) W.toWorldDir(b, (_pl.x < 0 ? -1 : 1) * ex, 0, _pw); else W.toWorldDir(b, 0, (_pl.z < 0 ? -1 : 1) * ez, _pw); pos.x += _pw.x; pos.z += _pw.z; }
      }
      if (!moved) break;
    }
  }

  C.reset = function (p) { C.yaw = p.yaw; C.pitch = -0.1; first = true; C.lock = null; C._near = null; C._wasAim = false; _lk.x = _lk.y = 0; C.recP = C.recY = 0; C.kickP = C.kickY = 0; };
  // recoil: the view climbs with each shot; 65 % of the climb is given back a moment after the last shot (so a burst
  // settles back near where it started), 35 % stays for the player to pull down
  C.kick = function (dp, dy) { C.kickP += dp; C.kickY += dy; C.recP = (C.recP || 0) + dp * 0.65; C.recY = (C.recY || 0) + dy * 0.65; C.recHold = 0.09; };
  C.shake = function (k) { if (RP.settings.camShake) C.shakeK = Math.min(1.5, C.shakeK + k); };
  // a shot pushes the view back a touch (degrees of field of view, gone in a tenth of a second): weight, not shake
  C.punch = function (deg) { C.fovK = Math.min(5, (C.fovK || 0) + deg); };

  C.aimRay = function () {
    var cam = RP.R.camera, dir = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    return { o: cam.position.clone(), dir: dir };
  };
  // where on the sight line the world starts to count: level with the player, so walls between camera and player aren't hit
  C.aimStart = function (ray, out) {
    var p = RP.G.player, o = ray.o, d = ray.dir;
    var skip = Math.max(0, (p.pos.x - o.x) * d.x + (p.pos.y + 1.4 - o.y) * d.y + (p.pos.z - o.z) * d.z);
    return out.copy(o).addScaledVector(d, skip);
  };
  // the first thing the crosshair ray meets (world or a person), skipping the player and points behind the shoulder
  C.aimPoint = function (ray, maxT) {
    var p = RP.G.player, d = ray.dir, o = C.aimStart(ray, new T.Vector3());
    var h = W.ray(o.x, o.y, o.z, d.x, d.y, d.z, maxT, { skip: RP.Combat.yours.skip });
    var e = RP.Combat.hitEnts(o, d, h ? h.t : maxT, p);
    if (e) return e.point;
    if (h) return new T.Vector3(h.x, h.y, h.z);
    return o.addScaledVector(d, maxT);
  };

  // ---- aim assist
  function targets(p) {
    var cam = RP.R.camera, list = [];
    RP.G.guards.forEach(function (g) {
      if (!g.alive) return;
      var c = g.actor.chest(new T.Vector3()); c.y += 0.05;
      var d = c.distanceTo(cam.position), def = RP.Weapons.DEFS[p.cur];
      var range = def.range && def.range[1] ? def.range[1] * 1.3 : 60;
      if (d > range) return;
      var sp = c.clone().project(cam);
      if (sp.z > 1 || Math.abs(sp.x) > 1 || Math.abs(sp.y) > 1) return;
      if (!W.los(cam.position.x, cam.position.y, cam.position.z, c.x, c.y, c.z) && !W.los(p.pos.x, p.pos.y + 1.5, p.pos.z, c.x, c.y, c.z)) return;
      // r: about a metre round the target at its range, on screen (in the same units as sx, sy)
      var r = M.clamp(1.1 / (d * Math.tan(cam.fov * Math.PI / 360)), 0.05, 0.3);
      list.push({ g: g, c: c, sx: sp.x * cam.aspect, sy: sp.y, d: d, r: r });
    });
    return list;
  }
  // Turn the view toward c so it ends up under the crosshair (the centre of the screen). The camera orbits the pivot
  // over the shoulder, so turning it also moves it: the angles are worked out from where the camera will be once
  // it has turned and settled into the aim view (a few rounds of angle -> position -> angle), not from where it is
  // now. Aiming from its current spot (still pulling in from the hip view when assist snaps) and with a fixed 2
  // degree nudge to the side left the target well right of the crosshair.
  // max: at most this many radians of turn (a pull that may only add to the player's own)
  function aimAt(c, k, dt, max) {
    var cam = RP.R.camera, ox = cam.position.x, oy = cam.position.y, oz = cam.position.z, y = 0, pch = 0;
    var settle = !C.fp && !C.scoped && C._gD != null, n = settle ? 4 : 1;
    for (var i = 0; i < n; i++) {
      var dx = c.x - ox, dy = c.y - oy, dz = c.z - oz;
      y = Math.atan2(dx, dz); pch = Math.atan2(dy, Math.hypot(dx, dz));
      if (i === n - 1) break;
      // where update() puts the camera for this yaw and pitch: across from the pivot to the shoulder, then back
      var S = Math.max(0, Math.abs(C._gSh) - (C.shCut || 0)) * (C._gSh < 0 ? -1 : 1), L = Math.max(0.05, C._gD - (C.dCut || 0)), cp = Math.cos(pch);
      ox = cur.x - Math.cos(y) * S - Math.sin(y) * cp * L; oy = cur.y - Math.sin(pch) * L; oz = cur.z + Math.sin(y) * S - Math.cos(y) * cp * L;
    }
    // camera looks along (sin yaw, ., cos yaw): adjust yaw/pitch toward the target
    var ny = M.wrap(M.dampAngle(C.yaw, y, k, dt) - C.yaw), np = M.damp(C.pitch, pch, k, dt) - C.pitch, tn = Math.hypot(ny, np);
    if (max != null && tn > max) { ny *= max / tn; np *= max / tn; }
    C.yaw += ny; C.pitch += np;
  }
  // Per device. cone: how far from the crosshair a target may be for a snap (times its size on screen r, and at most
  // coneMax); snap: seconds it may last; slow: the look's speed right beside a target when moving toward it; pull: how
  // much a look toward a target is helped along (a share of the player's own turn); follow: how fast the view keeps up
  // with a target while the thumb rests (only a stick or a thumb, and only on the run or firing); mag: how far from a
  // body's middle line a round may still be bent to it, in metres [aimed, from the hip].
  var AA = {
    kbm:   { cone: 0.8, coneMax: 0.14, snap: 0.12, slow: 0.82, pull: 0,    follow: 0,   mag: [0.32, 0.45] },
    pad:   { cone: 1.5, coneMax: 0.3,  snap: 0.18, slow: 0.55, pull: 0.35, follow: 3.4, mag: [0.45, 0.65] },
    touch: { cone: 1.6, coneMax: 0.32, snap: 0.18, slow: 0.6,  pull: 0.4,  follow: 3.6, mag: [0.5, 0.7] }
  };
  C.AA = AA;
  var LEFT = 0.6;   // s: a target the player has moved off isn't taken hold of again for this long
  var _lk = { x: 0, y: 0 };
  // which way the look goes against the way to a target, both on screen: 1 straight at it, -1 straight away
  function toward(lx, ly, t) { var L = Math.hypot(lx, ly) * Math.hypot(t.sx, t.sy); return L > 1e-9 ? (lx * t.sx + ly * t.sy) / L : -1; }
  // Runs before the frame's look is applied (it sets that look's slowdown, C.friction).
  function assist(p, dt) {
    var I = RP.In, mode = RP.settings.targeting, A = AA[I.lastDevice] || AA.kbm, lx = p.wheelOpen ? 0 : I.look.x, ly = p.wheelOpen ? 0 : -I.look.y, hand = Math.hypot(lx, ly);
    // the look of the last tenth of a second or so: one shaky frame doesn't count as a change of mind
    var ks = Math.exp(-dt * 12); _lk.x = _lk.x * ks + lx; _lk.y = _lk.y * ks + ly;
    // firing from the hip: while the trigger is held, and for about half a second after a shot (clicked pistol shots)
    var dw = RP.Weapons.DEFS[p.cur], firing = !p.aiming && p.hipT > 0 && (I.down('fire') || p.hipT > 0.6);
    C.friction = 1;
    if ((!p.aiming && !firing) || mode === 'free' || dw.melee || dw.cat === 'throw' || p.wheelOpen) { C.lock = null; C._wasAim = p.aiming; C._near = null; return; }
    var list = targets(p), now = RP.G.time, full = mode === 'assistFull', best = null, bs;
    list.forEach(function (t) { t.s = Math.hypot(t.sx, t.sy); t.left = t.g._aaLeft > now && t.g._aaLeft < now + 2; });
    // on aim: the target the crosshair is on or right beside, and never one the player is moving away from
    if (!p.aiming) C.lock = null;
    if (p.aiming && C._wasAim === false && mode !== 'freeAssist') {
      bs = 9;
      list.forEach(function (t) {
        if (t.left || t.s >= bs || t.s > Math.min(A.coneMax, t.r * A.cone)) return;
        if (Math.hypot(_lk.x, _lk.y) > 0.004 && toward(_lk.x, _lk.y, t) < -0.2) return;
        bs = t.s; best = t;
      });
      if (best) C.lock = { g: best.g, t: 0, away: 0 };
    }
    C._wasAim = p.aiming;
    if (C.lock) {
      var L = C.lock, tg = null; list.forEach(function (t) { if (t.g === L.g) tg = t; });
      if (!tg) { C.lock = null; return; }
      L.t += dt;
      if (full && L.t > 0.2 && Math.abs(lx) / Math.max(dt, 1e-3) > 6) {   // a quick flick takes the next target on that side
        var nxt = null, nd = 9;
        list.forEach(function (t) { var dx = t.sx - tg.sx; if (t.g !== L.g && !t.left && Math.sign(dx) === Math.sign(lx) && Math.abs(dx) < nd) { nd = Math.abs(dx); nxt = t; } });
        if (nxt) { C.lock = { g: nxt.g, t: 0, away: 0 }; return; }
      }
      // Any look of the player's own is left alone, frame by frame; more than a hand's shake of it (1 degree, or half
      // of one during the snap) lets go. Resting, the shake is forgotten.
      if (hand > 1e-5) {
        L.away += tg.s > 0.02 && toward(lx, ly, tg) > 0.3 ? 0 : hand;
        if (L.away > (L.t < A.snap ? 0.009 : 0.0175)) { L.g._aaLeft = now + LEFT; C.lock = null; }
        return;
      }
      L.away = Math.max(0, L.away - dt * 0.03);
      if (!full && L.t > A.snap + 0.02) { C.lock = null; return; }
      aimAt(L.g.actor.chest(_tc).setY(_tc.y + (full ? 0.05 : 0)), L.t < A.snap ? 28 : 14, dt);
      return;
    }
    // Beside a target. Moving toward him the look slows a little, so a sweep settles on him instead of running past, and
    // on a stick or a thumb the turn is helped along toward him. Moving any other way there is nothing.
    bs = 1;
    list.forEach(function (t) { var k = t.s / t.r; if (k < bs) { bs = k; best = t; } });
    if (C._near && (!best || best.g !== C._near) && toward(_lk.x, _lk.y, C._nearT) < 0) C._near._aaLeft = now + LEFT;   // moved off him
    C._near = best ? best.g : null; C._nearT = best;
    if (!best || best.left) return;
    var light = mode === 'freeAssist' ? 0.6 : 1;
    if (hand > 1e-5) {
      var w = M.clamp((toward(lx, ly, best) - 0.3) / 0.4, 0, 1) * M.smooth(M.clamp((1 - bs) / 0.5, 0, 1));
      if (best.s < 0.012) w = 0;   // already there
      if (w <= 0) return;
      C.friction = M.lerp(1, A.slow, w * (0.5 + 0.5 * light));
      if (A.pull) aimAt(best.c, 9, dt, hand * A.pull * w * light);
    } else if (A.follow && (p.speed > 0.5 || I.down('fire'))) aimAt(best.c, A.follow * (1 - bs) * light, dt);
  }
  var _tc = new T.Vector3();

  // Bullet magnetism: a shot whose sight line only just misses a guard (AA.mag metres from the line between his hips and
  // his head; the body itself reaches about 0.22) goes to the nearest point of that line, pulled a little toward the
  // chest (a ray bent only part of the way still misses the body, so it is all or nothing). A line already on the body
  // is left alone, so aimed head shots stay head shots; either way the shot counts as assisted (k) and the player's code
  // tightens its spread. Nobody the player has moved off, or is moving away from, draws a round. -> { dir, k } or null.
  var _m0 = new T.Vector3(), _m1 = new T.Vector3(), _m2 = new T.Vector3(), _m3 = new T.Vector3(), _mw = new T.Vector3();
  var BODY = 0.22;
  C.magnet = function (p, ray) {
    if (RP.settings.targeting === 'free') return null;
    var o = ray.o, dr = ray.dir, best = null, bk = 1, bm = 0, bp = new T.Vector3(), A = AA[RP.In.lastDevice] || AA.kbm, now = RP.G.time;
    var R0 = A.mag[p.aiming ? 0 : 1] * (RP.settings.targeting === 'freeAssist' ? 0.8 : 1), cam = RP.R.camera;
    RP.G.guards.forEach(function (g) {
      if (!g.alive || g.ghost || !g.actor.bones.pelvis) return;
      var a0 = g.actor.bones.pelvis.getWorldPosition(_m0), a1 = g.actor.head(_m1);
      // closest points between the sight line (o + t dr) and the segment a0..a1
      _mw.subVectors(o, a0); var u = _m2.subVectors(a1, a0), b = dr.dot(u), c = u.dot(u), dd = dr.dot(_mw), e = u.dot(_mw);
      var den = c - b * b, s = den > 1e-6 ? M.clamp((e - b * dd) / den, 0, 1) : 0, t = b * s - dd;
      if (t < 1.5 || t > 120) return;
      var q = _m3.copy(a0).addScaledVector(u, s), miss = q.distanceTo(_mw.copy(o).addScaledVector(dr, t));
      var R = Math.min(R0, t * 0.105), k = miss / R;
      if (k >= bk) return;
      if (miss > BODY) {
        if (g._aaLeft > now && g._aaLeft < now + 2) return;
        var sp = _mw.copy(q).project(cam); if (Math.hypot(_lk.x, _lk.y) > 0.004 && toward(_lk.x, _lk.y, { sx: sp.x * cam.aspect, sy: sp.y }) < -0.2) return;
      }
      if (!W.los(o.x, o.y, o.z, q.x, q.y, q.z) && !W.los(p.pos.x, p.pos.y + 1.5, p.pos.z, q.x, q.y, q.z)) return;
      bk = k; bm = miss; best = g; bp.copy(q).lerp(g.actor.chest(_m2), 0.3);
    });
    if (!best) return null;
    if (bm < BODY) return { dir: dr.clone(), k: 1, g: best };   // already on him
    return { dir: bp.sub(o).normalize(), k: 1, g: best };
  };

  // On a narrow screen the view keeps the vertical angle a wide one has, which left a phone held upright only about 31
  // degrees across: there the vertical angle widens, by up to a third, toward what a 4:3 screen shows across
  function narrowFov(f, asp) {
    if (!(asp < 4 / 3)) return f;
    return Math.min(f * 1.33, 2 * Math.atan(Math.tan(f * Math.PI / 360) * (4 / 3) / asp) * 180 / Math.PI);
  }
  C.narrowFov = narrowFov;
  var KICK = 0.5 / (1 - Math.exp(-0.5));   // how far a kick climbs in all, times its size: as it always was at 60 frames a second
  C.update = function (dt, p) {
    var I = RP.In, d = RP.Player.def(p);
    // look
    assist(p, dt);
    var fr = C.friction || 1;
    // the look slows with the zoom, by the ratio of the views' tangents, so the crosshair crosses a target at the same
    // rate on screen whether at the hip, down the sights or through a scope
    var baseFov = narrowFov(TU.camFov + (RP.settings.fov || 0), RP.R.camera.aspect), cf = RP.R.camera.fov;
    var aimSlow = Math.min(1, Math.tan(cf * Math.PI / 360) / Math.tan(baseFov * Math.PI / 360));
    if (p.aiming) fr *= RP.settings.aimSens || 1;
    if (!p.wheelOpen) { C.yaw -= I.look.x * aimSlow * fr; C.pitch -= I.look.y * aimSlow * fr; }
    // pulling down against the climb uses up what would have been given back
    if (C.recP > 0 && I.look.y > 0) C.recP = Math.max(0, C.recP - I.look.y * aimSlow * fr);
    // recoil kicks the view up; it recovers
    // (what a frame adds is what it takes off the kick, so a gun climbs as far at 30 frames a second as at 60)
    var kd = Math.exp(-dt * 30), ku = (1 - kd) * KICK; C.pitch += C.kickP * ku; C.yaw += C.kickY * ku; C.kickP *= kd; C.kickY *= kd;
    if (C.recHold > 0) C.recHold -= dt;
    else if (C.recP || C.recY) { var rk = 1 - Math.exp(-dt * 6.5), rp = (C.recP || 0) * rk, ry = (C.recY || 0) * rk; C.pitch -= rp; C.yaw -= ry; C.recP -= rp; C.recY -= ry; if (Math.abs(C.recP) < 1e-5) C.recP = 0; if (Math.abs(C.recY) < 1e-5) C.recY = 0; }
    C.pitch = M.clamp(C.pitch, -1.35, 1.2);
    // mode targets
    var aim = p.aimW, sprint = p.sprinting ? 1 : 0, cover = p.cover && !p.cover.entering ? 1 : 0;
    C.scoped = p.aiming && d.scope && p.aimW > 0.85;
    var dist = M.lerp(TU.camDist, TU.aimDist, aim), fov = M.lerp(TU.camFov, TU.aimFov, aim) + (RP.settings.fov || 0);
    var sh = M.lerp(TU.camShoulder, TU.aimShoulder, aim), h = M.lerp(TU.camHeight, TU.aimHeight, aim);
    if (d.zoom) fov = M.lerp(fov, fov * d.zoom, aim);   // a fitted scope brings the view closer
    if (sprint) { dist = M.lerp(dist, TU.sprintDist, 0.8); fov = M.lerp(fov, TU.sprintFov, 0.8); }
    if (cover && !p.aiming) { dist = TU.coverDist; if (p.cover.low) h -= 0.35; }
    if (p.stealth && !p.aiming) h -= 0.25;
    // a fist fight is seen from further back and above, or your own back hides the man in front of you; with the look left
    // alone the view swings round until he stands beside you in it rather than behind you
    var br = C.brawl = M.damp(C.brawl || 0, RP.AI.squad.brawl && d.melee && !p.aiming && !p.vehicle && p.alive ? 1 : 0, 3.5, dt);
    if (br > 0.01) {
      dist = M.lerp(dist, TU.brawlDist, br); h = M.lerp(h, TU.brawlHeight, br); sh = M.lerp(sh, TU.brawlShoulder, br);
      C._idleB = Math.abs(I.look.x) + Math.abs(I.look.y) > 1e-4 ? 0 : (C._idleB || 0) + dt;
      if (p.foe && p.foe.alive && C._idleB > 0.7) {
        var fo = M.wrap(C.yaw - Math.atan2(p.foe.pos.x - p.pos.x, p.foe.pos.z - p.pos.z)), fw = (fo < 0 ? -1 : 1) * M.clamp(Math.abs(fo), 0.38, 2);
        C.yaw += M.clamp((fw - fo) * 1.6, -0.8, 0.8) * dt; C.pitch = M.damp(C.pitch, -0.14, 1.2, dt);
      }
    }
    if (p.state === 'ragdoll' || p.state === 'dead') { dist = 4; h = 0.8; }
    if (p.vehicle) {
      // chase view: further back and higher, wider with speed; swings in behind the car when the look is left alone
      var vs = Math.abs(p.vehicle.v) / p.vehicle.ty.top;
      dist = (p.vehicle.ty.water ? 9 : 6.2) + vs * 1.6 - aim * 2.2; h = 1.55 + (p.vehicle.ty.water ? 0.9 : 0.35); sh = aim * 0.5; fov = M.lerp(fov, 40 + (RP.settings.fov || 0), aim) + vs * M.lerp(9, 5, aim);   // (aiming brings a car behind you closer)
      C._idleLook = Math.abs(I.look.x) + Math.abs(I.look.y) > 1e-4 || p.aiming ? 0 : (C._idleLook || 0) + dt;
      // (into a bend it looks a little ahead of the bonnet, not out of the far window)
      var lead = p.vehicle.v < -1 ? Math.PI : M.clamp(p.vehicle.v / (p.vehicle.ty.wb || p.vehicle.ty.len * 0.5) * Math.tan(p.vehicle.steer || 0) * 0.5, -0.42, 0.42);
      if (C._idleLook > 0.9 && Math.abs(p.vehicle.v) > 2) { C.yaw = M.dampAngle(C.yaw, p.vehicle.yaw + lead, 2.6, dt); C.pitch = M.damp(C.pitch, -0.16, 1.5, dt); }
    }
    // shoulder side: in cover, the side the player faces; otherwise right
    var side = cover ? (p.cover.side > 0 ? -1 : 1) : 1;
    C.side = M.damp(C.side, side, 6, dt);
    // a narrow screen (a phone held upright) brings the shoulder in, so the player isn't at the edge of the view; less
    // when aiming, so the body stays clear of the crosshair
    var na = RP.R.camera.aspect / 1.3; if (na < 1) sh *= M.clamp(na, M.lerp(0.35, 0.6, aim), 1);
    // a mission about watching somebody ahead (def.clearView, mission 4) asks for more room beside the player on an upright
    // screen, where his own back would hide a man in line with the view: further over the shoulder and a little up, eased
    var gm = RP.G.mission, cv = gm && gm.def && gm.def.clearView;
    C.clearW = cv ? M.damp(C.clearW || 0, RP.R.camera.aspect < 0.8 && !cover && !p.vehicle && p.alive && cv(gm) ? 1 : 0, 3, dt) : 0;
    if (C.clearW > 0.001) { var cw = C.clearW * (1 - aim) * (1 - br); sh = M.lerp(sh, 0.6, cw); h += 0.16 * cw; }
    C._gSh = sh * side; C._gD = dist;   // where the camera is heading (aimAt aims from there)
    C.dist = M.damp(C.dist, dist, 9, dt); C.fov = M.damp(C.fov, fov, 10, dt); C.shoulder = M.damp(C.shoulder, sh, 9, dt); C.h = M.damp(C.h, h, 8, dt);
    var cam = RP.R.camera;
    var pit = C.pitch - 0.17 * br;   // (in a fist fight looking down on it a little more)
    var fwd = new T.Vector3(Math.sin(C.yaw) * Math.cos(pit), Math.sin(pit), Math.cos(C.yaw) * Math.cos(pit));
    var right = new T.Vector3(-Math.cos(C.yaw), 0, Math.sin(C.yaw));
    var tgtPos = p.state === 'ragdoll' || p.state === 'dead' ? p.actor.pelvis(new T.Vector3()) : (p.rpos || p.pos);   // where the player is drawn this frame
    pivot.set(tgtPos.x, (p.state === 'ragdoll' || p.state === 'dead' ? tgtPos.y - 0.6 : tgtPos.y) + C.h, tgtPos.z);
    if (first) { cur.copy(pivot); first = false; C.shCut = 0; C.dCut = 0; C.loCut = 0; C.shIn = 0; C.tooClose = false; }
    // the pivot follows smoothly vertically (stairs), tightly horizontally
    cur.x = pivot.x; cur.z = pivot.z; cur.y = M.damp(cur.y, pivot.y, 14, dt);
    if (C.fp || C.scoped) {
      // first person / scope: at the eyes
      var eye = p.actor.head(new T.Vector3()); eye.y += 0.08; eye.addScaledVector(new T.Vector3(Math.sin(C.yaw), 0, Math.cos(C.yaw)), 0.14);
      cam.position.copy(eye);
      cam.fov = C.scoped ? 14 : 72;
      p.actor.root.visible = C.scoped ? false : true;
      // no head of your own in view (the run leans it past the eye): the head bone shrinks to nothing, taking the face,
      // hair and eyes with it; its position (the eye) is unchanged
      if (p.actor.bones.Head) p.actor.bones.Head.scale.setScalar(0.001);
    } else {
      if (p.actor.bones.Head && p.actor.bones.Head.scale.x !== 1) p.actor.bones.Head.scale.setScalar(1);
      // Keep the camera out of walls, with room for the near plane (it reaches 13 to 16 cm out to the corners of the
      // view, so a camera that merely isn't inside a wall still shows through it along one edge of the screen).
      // `cur` is on the player's own axis, which is never inside a wall, so both casts start in clear air (a cast that
      // starts inside a wall doesn't see that wall): sideways to the shoulder first (a wall on that side brings the
      // camera in over the head), then back from there. The camera comes in at once and goes back out eased, so
      // walking past a pillar doesn't snap the view out again.
      var sSide = C.shoulder * C.side, sgn = sSide < 0 ? -1 : 1, sAbs = Math.abs(sSide), cut;
      var hs = sAbs > 0.02 ? W.ray(cur.x, cur.y, cur.z, right.x * sgn, 0, right.z * sgn, sAbs + CAM_R, CAST) : null;
      cut = hs ? sAbs - Math.max(0, hs.t - CAM_R) : 0;
      // Both ways can be clear with the end of a wall between the two of you (you in a doorway, the camera along the other
      // side of the wall): then the shoulder comes in, eased, and the camera is straight behind you. Worked out for where the
      // camera would stand, not for where it is, or it would swing in and out
      var end = false;
      if (sAbs > 0.1 && aim < 0.5 && !p.vehicle && p.state !== 'dead' && p.state !== 'ragdoll') {
        _from.copy(cur).addScaledVector(right, sgn * Math.max(0, sAbs - cut)); var h0 = W.ray(_from.x, _from.y, _from.z, -fwd.x, -fwd.y, -fwd.z, C.dist + CAM_R, CAST);
        _lo.copy(_from).addScaledVector(fwd, -(h0 ? Math.max(0.05, h0.t - CAM_R) : C.dist)).sub(cur); var l0 = _lo.length() || 1; end = l0 > 1 && !!W.ray(cur.x, cur.y, cur.z, _lo.x / l0, _lo.y / l0, _lo.z / l0, l0 - 0.05, CAST);
      }
      C.shIn = M.damp(C.shIn || 0, end ? sAbs : 0, end ? 12 : 5, dt); if (C.shIn > cut) cut = C.shIn;
      C.shCut = cut > C.shCut ? cut : M.damp(C.shCut, cut, 6, dt);
      _from.copy(cur).addScaledVector(right, sgn * Math.max(0, sAbs - C.shCut));
      want.copy(_from).addScaledVector(fwd, -C.dist);
      // sprint: a little bob
      if (sprint && p.speed > 4) want.y += Math.sin(RP.G.time * 11) * 0.035;
      _to.subVectors(want, _from); var L = _to.length(); _to.divideScalar(L || 1);
      var hit = W.ray(_from.x, _from.y, _from.z, _to.x, _to.y, _to.z, L + CAM_R, CAST);
      cut = hit ? L - Math.max(0.05, hit.t - CAM_R) : 0;
      // something broad whose top is just under the view (the pier at the foot of a stair, the roof of a car) would fill
      // the lower half of it and hide the player: the camera comes in over it, eased, to no less than a metre behind
      var lc = 0;
      if (!p.vehicle && p.state !== 'dead' && p.state !== 'ragdoll') {
        _lo.subVectors(want, cur); var ll = _lo.length() || 1, lo = W.ray(cur.x, cur.y - 0.42, cur.z, _lo.x / ll, _lo.y / ll, _lo.z / ll, ll + CAM_R, CAST);
        if (lo) lc = Math.max(0, L - Math.max(1, L * (lo.t - CAM_R) / ll));
      }
      C.loCut = M.damp(C.loCut || 0, lc, lc > (C.loCut || 0) ? 14 : 5, dt); if (C.loCut > cut) cut = C.loCut;
      C.dCut = cut > C.dCut ? cut : M.damp(C.dCut, cut, 7, dt);
      want.copy(_from).addScaledVector(_to, Math.max(0.05, L - C.dCut));
      pushOut(want, CAM_R * 0.9);
      // with the camera almost on top of him (backed against a wall), the player's own head would fill the view
      var hd = want.distanceTo(cur);
      C.tooClose = !p.vehicle && p.state !== 'dead' && p.state !== 'ragdoll' && hd < (C.tooClose ? 0.8 : 0.62);
      p.actor.root.visible = !C.tooClose;
      var gy = W.terrainH(want.x, want.z) + 0.25; if (want.y < gy) want.y = gy;
      // over water the view stays above the surface (looking up while swimming used to dip it under, where there is no
      // water to see, only the dry sea bed)
      if (gy < 0.25 && want.y < 0.5) want.y = 0.5;
      cam.position.copy(want);
      C.fovK = (C.fovK || 0) * Math.exp(-dt * 16);
      cam.fov = narrowFov(C.fov + C.fovK, cam.aspect);
    }
    // look direction
    var look = cam.position.clone().add(fwd);
    cam.up.set(0, 1, 0);
    cam.lookAt(look);
    // shake
    if (C.shakeK > 0.001) {
      var s = C.shakeK * C.shakeK * 0.05, t = RP.G.time * 40;
      cam.rotateX(Math.sin(t * 1.1) * s); cam.rotateY(Math.sin(t * 0.9 + 1) * s); cam.rotateZ(Math.sin(t * 1.3 + 2) * s * 0.5);
      C.shakeK *= Math.exp(-dt * 5);
    }
    if (sprint && p.speed > 4 && !C.fp) cam.rotateZ(Math.sin(RP.G.time * 5.5) * 0.004 + M.clamp(-(p.turnRate || 0) * 0.01, -0.02, 0.02));
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  };
})();
