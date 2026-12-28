/*
 * Combat (RP.Combat): shared by the player and the guards.
 *  - Entities (player, guards, guests) register in RP.G.ents: { actor, pos (feet), team ('player'|'guard'|'civ'),
 *    alive, radius, takeDamage(amount, info) }. Hit tests use capsules built from the skeleton each shot:
 *    head (x3 damage), torso (x1), arms and legs (x0.5). Guests can't be hurt (they flee instead).
 *  - Bullets are hit-scan with a tracer; damage falls off with range per weapon. Shotguns fire pellets. The stun gun reaches 8.5 m.
 *  - What is thrown (frag, smoke, flash, door charge, brick) flies, bounces and rests in the fixed update.
 *  - Every shot, explosion and fight makes a noise event the AI can hear (RP.Combat.noises).
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W;
  var C = RP.Combat = { noises: [], projs: [] };
  var D2R = Math.PI / 180;

  // ------------------------------------------------------------------ hit capsules
  var SEGS = [   // region, bone a, bone b, radius, damage multiplier
    ['head', 'Head', null, 0.13, 3], ['torso', 'pelvis', 'spine_03', 0.2, 1], ['torso', 'spine_03', 'neck_01', 0.17, 1],
    ['arm', 'upperarm_l', 'lowerarm_l', 0.065, 0.5], ['arm', 'lowerarm_l', 'hand_l', 0.055, 0.5], ['arm', 'upperarm_r', 'lowerarm_r', 0.065, 0.5], ['arm', 'lowerarm_r', 'hand_r', 0.055, 0.5],
    ['leg', 'thigh_l', 'calf_l', 0.095, 0.5], ['leg', 'calf_l', 'foot_l', 0.075, 0.5], ['leg', 'thigh_r', 'calf_r', 0.095, 0.5], ['leg', 'calf_r', 'foot_r', 0.075, 0.5]
  ];
  var _a = new T.Vector3(), _b = new T.Vector3(), _o = new T.Vector3(), _d = new T.Vector3();
  // ray against a capsule (segment a-b, radius r) and a ball: the distance, or -1. Plain numbers: this runs for every body near every bullet
  function rayCapsule(o, d, a, b, r) {
    var bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, ox = o.x - a.x, oy = o.y - a.y, oz = o.z - a.z;
    var baba = bx * bx + by * by + bz * bz, bard = bx * d.x + by * d.y + bz * d.z, baoa = bx * ox + by * oy + bz * oz, rdoa = d.x * ox + d.y * oy + d.z * oz, oaoa = ox * ox + oy * oy + oz * oz;
    var A = baba - bard * bard, B = baba * rdoa - baoa * bard, Cc = baba * oaoa - baoa * baoa - r * r * baba, h = B * B - A * Cc;
    if (h < 0 || A < 1e-9) return -1;
    var t = (-B - Math.sqrt(h)) / A, y = baoa + t * bard; if (y > 0 && y < baba) return t > 0 ? t : -1;
    return raySphere(o, d, y <= 0 ? a : b, r);
  }
  function raySphere(o, d, c, r) {
    var x = o.x - c.x, y = o.y - c.y, z = o.z - c.z, b = x * d.x + y * d.y + z * d.z, h = b * b - (x * x + y * y + z * z) + r * r;
    if (h < 0) return -1; var t = -b - Math.sqrt(h); return t > 0 ? t : -1;
  }
  // the nearest body along a ray -> { ent, t, region, mult, point } or null
  C.hitEnts = function (o, d, maxT, ignore) {
    var bt = maxT, be = null, br = null, bm = 1, ents = RP.G.ents, t, s;
    for (var i = 0; i < ents.length; i++) {
      var e = ents[i]; if (e === ignore || e.ghost) continue;
      if (e.hitSphere) { if (!e.alive) continue; t = raySphere(o, d, e.hitSphere.c, e.hitSphere.r); if (t > 0 && t < bt) { bt = t; be = e; br = 'body'; bm = 1; } continue; }   // big simple targets
      if (!e.actor) continue;
      var x = e.pos.x - o.x, y = e.pos.y + 1 - o.y, z = e.pos.z - o.z, t0 = x * d.x + y * d.y + z * d.z; if (t0 < -1 || t0 > bt + 1.5) continue;   // how near the line passes his middle
      if (x * x + y * y + z * z - t0 * t0 > 1.96) continue;
      var bn = e.actor.bones;
      for (s = 0; s < SEGS.length; s++) {
        var S = SEGS[s], A = bn[S[1]]; if (!A) continue; A.getWorldPosition(_a);
        if (!S[2]) { _a.y += 0.09; t = raySphere(o, d, _a, S[3]); } else { bn[S[2]].getWorldPosition(_b); t = rayCapsule(o, d, _a, _b, S[3]); }
        if (t > 0 && t < bt) { bt = t; be = e; br = S[0]; bm = S[4]; }
      }
    }
    return be ? { ent: be, t: bt, region: br, mult: bm, point: new T.Vector3(o.x + d.x * bt, o.y + d.y * bt, o.z + d.z * bt) } : null;
  };

  // ------------------------------------------------------------------ bullets
  // C.fire(shooter, origin, dir (unit), def, { spread, suppressed, dmgMul }) -> { point, ent, region } of the round, or of the pellet that mattered most
  var UPY = new T.Vector3(0, 1, 0), UPX = new T.Vector3(1, 0, 0), _u = new T.Vector3(), _v = new T.Vector3(), _bd = new T.Vector3(), _hp = new T.Vector3(), _np = new T.Vector3(), _end = new T.Vector3();
  var _wh = {};     // (W.ray gives back the same object every time, and the dust asks it whether the sun gets there: keep our own copy)
  var _on = new T.Vector3();
  function now2(g) { var t = RP.G.time, n = t - (g._trT == null ? -9 : g._trT) > 0.3 ? 0 : g._trN + 1; g._trT = t; g._trN = n; return n; }   // which round of the burst this is
  // what a round meets. Where a room's window has been shot out it goes on through the frame
  var _past = [], PASS = { skip: function (b) { return b.thru || _past.indexOf(b) >= 0; } };
  function flight(o, d, maxT) { var h = W.ray(o.x, o.y, o.z, d.x, d.y, d.z, maxT, W.SHOT); if (!h || !h.box || !h.box.room || !RP.Scars) return h; _past.length = 0; while (h && h.box && h.box.room && _past.length < 6 && RP.Scars.open(h, d)) { _past.push(h.box); h = W.ray(o.x, o.y, o.z, d.x, d.y, d.z, maxT, PASS); } return h; }
  C.fire = function (shooter, origin, dir, def, opts) {
    opts = opts || {};
    var pellets = def.pellets || 1, last = null, tan = Math.tan((opts.spread || 0) * D2R), maxT = def.reach || (def.range ? def.range[1] * 2.2 : 300), fall = 0, ents = RP.G.ents;
    _u.crossVectors(dir, Math.abs(dir.y) < 0.95 ? UPY : UPX).normalize(); _v.crossVectors(_u, dir);
    for (var p = 0; p < pellets; p++) {
      _bd.copy(dir); if (tan > 0) { var a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * tan; _bd.addScaledVector(_u, Math.cos(a) * r).addScaledVector(_v, Math.sin(a) * r).normalize(); }
      var wh = flight(origin, _bd, maxT), eh = C.hitEnts(origin, _bd, wh ? wh.t : maxT, shooter);
      if (eh) {
        var on = shooter.team === 'player' && !def.taser && (def.cat === 'rifle' || def.cat === 'sniper'); if (on) wh = wh ? Object.assign(_wh, wh) : null;   // (hurting somebody may cast a ray of its own)
        _end.copy(eh.point); fall = def.range ? M.clamp((eh.t - def.range[0]) / Math.max(1, def.range[1] - def.range[0]), 0, 1) : 0; var d = _bd.clone();   // (kept by whoever is hit)
        if (def.taser && eh.ent.zap) eh.ent.zap(def.taser, { from: shooter, dir: d, point: eh.point, region: eh.region, weapon: def });
        else eh.ent.takeDamage(def.dmg * (1 - fall * (1 - (def.minFrac || 0.5))) * eh.mult * (opts.dmgMul || 1), { from: shooter, dir: d, point: eh.point, region: eh.region, weapon: def, bullet: true, force: (def.pellets ? 1.4 : def.dmg > 80 ? 4 : def.dmg > 50 ? 2.8 : 1.8) });
        RP.FX.impact({ x: _end.x, y: _end.y, z: _end.z, nx: -d.x, ny: -d.y, nz: -d.z, mat: eh.ent.hitMat || 'flesh' }, d.x, d.y, d.z);
        if (!last || !last.ent || !eh.ent.alive || eh.region === 'head') last = { point: eh.point, ent: eh.ent, region: eh.region };
        // a rifle round goes on through: whoever stands behind takes over half of it, or the wall there shows it
        if (on) {
          _on.copy(eh.point).addScaledVector(_bd, 0.05); var e2 = C.hitEnts(_on, _bd, wh ? wh.t - eh.t : 40, eh.ent); if (e2 && (e2.ent === shooter || e2.ent.team === 'player' || e2.ent.team === 'civ')) e2 = null;
          if (e2) { e2.ent.takeDamage(def.dmg * 0.55 * e2.mult * (opts.dmgMul || 1), { from: shooter, dir: d, point: e2.point, region: e2.region, weapon: def, bullet: true, force: 1.4 }); RP.FX.impact({ x: e2.point.x, y: e2.point.y, z: e2.point.z, nx: -d.x, ny: -d.y, nz: -d.z, mat: e2.ent.hitMat || 'flesh' }, d.x, d.y, d.z); _end.copy(e2.point); }
          else if (wh && wh.t - eh.t < 12) { if (RP.Scars) RP.Scars.by = shooter; RP.FX.impact(wh, _bd.x, _bd.y, _bd.z, {}); _end.set(wh.x, wh.y, wh.z); }
        }
      } else {
        if (wh) { wh = Object.assign(_wh, wh); _end.set(wh.x, wh.y, wh.z); if (RP.Scars) RP.Scars.by = shooter; if (!def.taser) RP.FX.impact(wh, _bd.x, _bd.y, _bd.z, { heavy: def.dmg > 50, quiet: p > 2 }); if (wh.box && wh.box.onHit) wh.box.onHit(wh, _bd, def); }
        else _end.copy(origin).addScaledVector(_bd, Math.min(maxT, 220));
        if (!last) last = { point: _end.clone() };
      }
      // one round in three leaves a streak from a gun that keeps firing, the first of a burst always; every one of a single shot's
      if (p === 0 ? !def.auto || now2(shooter) % 3 === 0 : p % 3 === 0) RP.FX.tracer(origin, _end);
      // a round that goes past somebody's head: you hear it crack, they keep down
      if (p === 0 && !def.taser) { var L = _end.distanceTo(origin); for (var i = 0; i < ents.length; i++) {
        var e = ents[i]; if (e === shooter || !e.alive || !e.suppress || eh && eh.ent === e) continue; _hp.set(e.pos.x, e.pos.y + 1.5, e.pos.z); var t = _np.subVectors(_hp, origin).dot(_bd); if (t < 1 || t > L + 1) continue;
        var miss = _np.copy(origin).addScaledVector(_bd, t).distanceTo(_hp); if (miss > 1.5) continue; if (e.team === 'player') RP.Audio.whiz(_np); e.suppress(1 - miss / 1.5, shooter);
      } }
    }
    C.noise(origin, def.taser ? 9 : opts.suppressed ? 18 : def.cat === 'sniper' ? 120 : def.cat === 'shotgun' ? 95 : 80, 'shot', shooter);
    return last;
  };

  // ------------------------------------------------------------------ noise (for guard hearing)
  C.noise = function (pos, radius, kind, src) {
    C.noises.push({ p: pos.clone(), r: radius, kind: kind, src: src, t: RP.G.time });
    if (C.noises.length > 40) C.noises.shift();
  };

  // ------------------------------------------------------------------ melee: hit the best target in a cone in front
  C.melee = function (attacker, reach, coneDeg, dmg, opts) {
    opts = opts || {};
    var fwd = new T.Vector3(Math.sin(attacker.yaw), 0, Math.cos(attacker.yaw)), best = null, bs = -1;
    RP.G.ents.forEach(function (e) {
      if (e === attacker || !e.alive || e.team === attacker.team && !opts.any) return;
      // people in the street: only the player's own blows, never the staff and the people a job put there (keep), never one on the ground
      var civ = e.team === 'civ'; if (civ && !(opts.street && e.ped && !e.keep && e.state !== 'down')) return;
      var to = e.pos.clone().sub(attacker.pos); var dy = to.y; to.y = 0;
      var d = to.length(); if (d > reach + e.radius || Math.abs(dy) > 1.2) return;
      var ang = Math.acos(M.clamp(to.normalize().dot(fwd), -1, 1)) / D2R;
      if (ang > coneDeg / 2 && d > 0.6) return;
      var sc = 1 - ang / 180 - d * 0.2 - (civ ? 10 : 0);   // an enemy in reach always comes first
      if (sc > bs || !best) { bs = sc; best = e; }
    });
    if (best) {
      var dir = best.pos.clone().sub(attacker.pos).setY(0).normalize();
      var p = best.pos.clone(); p.y += 1.3;
      best.takeDamage(dmg, { from: attacker, dir: dir, point: p, region: 'torso', part: opts.part || 'torso', melee: true, force: opts.knock || 1, weapon: opts.weapon });
      RP.Audio.punch(p, opts.blade ? 0.7 : 1);
      RP.FX.dust(p.x, p.y, p.z, dir.x, 0.2, dir.z, '#d9d1c2', 3, 0.1, 1);
      C.noise(attacker.pos, opts.quiet ? 4 : 10, 'fight', attacker);
    }
    return best;
  };

  // ------------------------------------------------------------------ explosions
  C.explode = function (pos, radius, dmg, owner) {
    RP.FX.explosion(pos, radius);
    C.noise(pos, 160, 'explosion', owner);
    var pp = RP.G.player, pd = pp ? pp.pos.distanceTo(pos) : 1e9;
    if (pd < radius * 4) RP.haptic('boom', 1.2 - pd / (radius * 4));   // felt as well as heard
    RP.G.ents.forEach(function (e) {
      if (!e.alive && !(e.actor && e.actor.rag)) return;
      var c = e.pos.clone(); c.y += 1; var d = c.distanceTo(pos);
      if (d > radius) return;
      // walls shield
      if (!W.los(pos.x, pos.y + 0.4, pos.z, c.x, c.y, c.z)) return;
      var k = 1 - d / radius;
      var dir = c.clone().sub(pos).normalize();
      if (e.team !== 'civ') e.takeDamage(dmg * k * k + 5, { from: owner, dir: dir, point: c, region: 'torso', explosion: true, force: 6 + 10 * k });
      else if (e.scare) e.scare(pos, 3);
    });
    if (RP.Cam) RP.Cam.shake(Math.max(0, 1 - pos.distanceTo(RP.R.camera.position) / (radius * 6)) * 1.4);
  };

  // a flash can: whoever looks its way, with nothing between, is blind and deaf for some seconds (less with the back turned)
  C.flash = function (pos, radius, owner) {
    C.noise(pos, 70, 'explosion', owner); RP.Audio.explosion(pos, 0.35); RP.FX.light(pos, 60, 0.18, '#dfe8ff'); RP.FX.flashBurst(pos);
    var cam = RP.R.camera, cd = cam.position.distanceTo(pos), look = cam.getWorldDirection(_a).dot(_b.subVectors(pos, cam.position).normalize());
    if (cd < radius * 1.6 && W.los(pos.x, pos.y + 0.2, pos.z, cam.position.x, cam.position.y, cam.position.z)) { var k = (1 - cd / (radius * 1.6)) * (look > 0.3 ? 1 : 0.35); RP.FX.white = Math.max(RP.FX.white || 0, k); RP.Audio.dip(0.15 + 0.6 * (1 - k), 1 + k * 3); }
    RP.G.ents.forEach(function (e) {
      if (!e.alive || !e.actor || e.team === 'player') return; var d = e.pos.distanceTo(pos); if (d > radius || !W.los(pos.x, pos.y + 0.3, pos.z, e.pos.x, e.pos.y + 1.5, e.pos.z)) return;
      if (e.dazzle) e.dazzle((1 - d / radius * 0.6) * (Math.cos(e.yaw - Math.atan2(pos.x - e.pos.x, pos.z - e.pos.z)) > -0.2 ? 5 : 2.2)); else if (e.scare) e.scare(pos, 4);
    });
  };

  // ------------------------------------------------------------------ projectiles: frag, sticky, smoke, launcher grenade, rocket
  C.throwProj = function (kind, owner, pos, vel, def) {
    var m = RP.GunModels.build(kind); m.position.copy(pos); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); RP.R.scene.add(m);
    var p = { kind: kind, owner: owner, p: pos.clone(), v: vel.clone(), m: m, t: 0, def: def, fuse: def.fuse || 0, stuck: false, bounces: 0 };
    C.projs.push(p);
    return p;
  };
  C.detonateSticky = function (owner) {
    var any = false;
    C.projs.forEach(function (p) { if (p.kind === 'sticky' && p.owner === owner && !p.dead) { p.boom = true; any = true; } });
    return any;
  };
  C.step = function (dt) {
    for (var i = C.projs.length - 1; i >= 0; i--) {
      var p = C.projs[i]; p.t += dt;
      if (!p.stuck) {
        p.v.y -= 9.8 * dt; var L = p.v.length() * dt;
        if (L > 0) {
          var d = _bd.copy(p.v).normalize(), h = W.ray(p.p.x, p.p.y, p.p.z, d.x, d.y, d.z, L + 0.05), eh = C.hitEnts(p.p, d, h ? h.t : L + 0.05, p.owner), hard = L / dt;
          if (eh) {
            p.p.copy(eh.point).addScaledVector(d, -0.05);
            if (p.kind === 'sticky') { p.stuck = true; p.stuckEnt = eh.ent; p.off = eh.point.clone().sub(eh.ent.pos); }
            else { if (p.kind === 'coin') { if (!p.rang) { p.rang = true; RP.Player.lure(p.owner, p.p, 14); } } else if (hard > 5 && !p.struck) { p.struck = true; var br = p.kind === 'brick'; eh.ent.takeDamage((br ? p.def.dmg : 4) * (eh.region === 'head' ? 1.8 : 1) * Math.min(1, hard / 14), { from: p.owner, dir: d.clone(), point: eh.point, region: eh.region, weapon: p.def, melee: br, thrown: true, force: br ? 2.2 : 0.6 }); RP.Audio.punch(p.p, 0.8); if (p.owner === RP.G.player) RP.emit('hitmark', eh.ent.alive ? 'hit' : 'kill'); } p.v.multiplyScalar(-0.12); }
          } else if (h) {
            h = Object.assign(_wh, h);
            p.p.set(h.x + h.nx * 0.04, h.y + h.ny * 0.04, h.z + h.nz * 0.04);
            if (h.box && h.box.onHit && hard > 6 && !p.broke) { p.broke = true; h.box.onHit(h, d, p.def); }
            if (p.kind === 'sticky') { p.stuck = true; p.p.x -= h.nx * 0.02; p.p.y -= h.ny * 0.02; p.p.z -= h.nz * 0.02; p.m.rotation.set(0, 0, 0); if (h.ny < 0.7) p.m.rotation.set(Math.PI / 2, Math.atan2(h.nx, h.nz), 0, 'YXZ'); }
            else {
              var vn = p.v.x * h.nx + p.v.y * h.ny + p.v.z * h.nz, br2 = p.kind === 'brick';
              p.v.x -= h.nx * vn * (br2 ? 1.18 : 1.45); p.v.y -= h.ny * vn * (br2 ? 1.18 : 1.45); p.v.z -= h.nz * vn * (br2 ? 1.18 : 1.45); p.v.multiplyScalar(0.55);
              if (p.kind === 'coin') { if (p.bounces++ < 3) RP.Audio.play('coins', { pos: p.p, gain: 0.5 / p.bounces, len: 0.35 }); if (!p.rang) { p.rang = true; RP.Player.lure(p.owner, p.p, 14); } }
              else if (p.bounces++ < 4 && Math.abs(vn) > 1.5) { RP.Audio.impact(h.mat === 'water' ? 'water' : br2 ? 'stone' : 'metal', p.p, 0.4); if (br2) { RP.FX.dust(p.p.x, p.p.y, p.p.z, h.nx, h.ny, h.nz, '#a5654c', 4, 0.12, 1.4); C.noise(p.p, 16, 'knock', p.owner); } }
              if (h.water) { p.v.multiplyScalar(0.2); if (!p.wet) { p.wet = true; RP.FX.splash(p.p.x, p.p.y, p.p.z, 0.8); } }
            }
          } else p.p.addScaledVector(p.v, dt);
        }
      } else if (p.stuckEnt) p.p.copy(p.stuckEnt.pos).add(p.off);
      p.m.position.copy(p.p);
      if (!p.stuck) { var spn = Math.min(1, p.v.length() / 4) * dt; p.m.rotation.x += spn * 9; p.m.rotation.z += spn * 5; }
      if (p.fuse && p.t >= p.fuse) p.boom = true;
      if (p.kind === 'brick' && p.t > 0.4 && p.v.lengthSq() < 0.35) p.boom = true;
      if (p.boom || p.t > (p.kind === 'coin' ? 8 : 30)) {
        if (p.kind === 'coin') { RP.R.scene.remove(p.m); C.projs.splice(i, 1); continue; }
        if (p.kind === 'smoke') { RP.FX.smokeCloud(p.p, p.def.radius, 20); RP.Audio.impact('dirt', p.p, 1); C.noise(p.p, 14, 'smoke', p.owner); }
        else if (p.kind === 'flash') C.flash(p.p, p.def.radius, p.owner);
        else if (p.kind === 'brick') { if (RP.Items.dropWeapon) { var bi = RP.Items.dropWeapon('brick', p.p, null, { mag: 0, reserve: 1 }, p.m.rotation.y); if (bi) bi.noAuto = true; } }
        else C.explode(p.p.clone().add(new T.Vector3(0, 0.15, 0)), p.def.radius || 5, p.def.dmg || 100, p.owner);
        RP.R.scene.remove(p.m); C.projs.splice(i, 1);
      }
    }
    // forget old noises
    var now = RP.G.time;
    for (i = C.noises.length - 1; i >= 0; i--) if (now - C.noises[i].t >= 1.2) C.noises.splice(i, 1);
  };
})();
