/*
 * Combat (RP.Combat): shared by the player and the guards.
 *  - Entities (player, guards, guests) register in RP.G.ents: { actor, pos (feet), team ('player'|'guard'|'civ'),
 *    alive, radius, takeDamage(amount, info) }. Hit tests use capsules built from the skeleton each shot:
 *    head (x3 damage), torso (x1), arms and legs (x0.65). Guests can't be hurt (they flee instead).
 *  - Bullets are hit-scan with a tracer; damage falls off with range per weapon. Shotguns fire pellets.
 *  - Grenades, rockets, launcher grenades and sticky charges are simple projectiles stepped in the fixed update.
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
    ['arm', 'upperarm_l', 'lowerarm_l', 0.065, 0.65], ['arm', 'lowerarm_l', 'hand_l', 0.055, 0.65], ['arm', 'upperarm_r', 'lowerarm_r', 0.065, 0.65], ['arm', 'lowerarm_r', 'hand_r', 0.055, 0.65],
    ['leg', 'thigh_l', 'calf_l', 0.095, 0.65], ['leg', 'calf_l', 'foot_l', 0.075, 0.65], ['leg', 'thigh_r', 'calf_r', 0.095, 0.65], ['leg', 'calf_r', 'foot_r', 0.075, 0.65]
  ];
  var _a = new T.Vector3(), _b = new T.Vector3(), _o = new T.Vector3(), _d = new T.Vector3();
  // ray vs capsule (segment a-b, radius r): returns t or -1
  function rayCapsule(o, d, a, b, r) {
    var ba = b.clone().sub(a), oa = o.clone().sub(a);
    var baba = ba.dot(ba), bard = ba.dot(d), baoa = ba.dot(oa), rdoa = d.dot(oa), oaoa = oa.dot(oa);
    var A = baba - bard * bard, B = baba * rdoa - baoa * bard, Cc = baba * oaoa - baoa * baoa - r * r * baba, h = B * B - A * Cc;
    if (h >= 0 && A > 1e-9) {
      var t = (-B - Math.sqrt(h)) / A, y = baoa + t * bard;
      if (y > 0 && y < baba && t > 0) return t;
      var oc = y <= 0 ? oa : o.clone().sub(b);
      B = d.dot(oc); Cc = oc.dot(oc) - r * r; h = B * B - Cc;
      if (h > 0) { t = -B - Math.sqrt(h); if (t > 0) return t; }
    }
    return -1;
  }
  function raySphere(o, d, c, r) {
    var oc = o.clone().sub(c), b = oc.dot(d), cc = oc.dot(oc) - r * r, h = b * b - cc;
    if (h < 0) return -1; var t = -b - Math.sqrt(h); return t > 0 ? t : -1;
  }
  // nearest entity hit along a ray
  C.hitEnts = function (o, d, maxT, ignore) {
    var best = null, bt = maxT, ents = RP.G.ents;
    for (var i = 0; i < ents.length; i++) {
      var e = ents[i]; if (e === ignore || e.ghost || (ignore && ignore.team === 'guard' && e.team === 'guard' && e.actor)) continue;   // (guards' rounds pass their own men)
      if (e.hitSphere) {   // big simple targets (the helicopter)
        if (!e.alive) continue;
        var ts = raySphere(o, d, e.hitSphere.c, e.hitSphere.r); if (ts > 0 && ts < bt) { bt = ts; best = { ent: e, t: ts, region: 'body', mult: 1 }; }
        continue;
      }
      if (!e.actor) continue;
      // broad phase: distance from the ray to the body's centre
      _o.copy(e.pos); _o.y += 1;
      var t0 = _o.clone().sub(o).dot(d); if (t0 < -1 || t0 > bt + 1.5) continue;
      var perp = o.clone().addScaledVector(d, t0).distanceTo(_o); if (perp > 1.4) continue;
      var bn = e.actor.bones;
      for (var s = 0; s < SEGS.length; s++) {
        var S = SEGS[s], A = bn[S[1]]; if (!A) continue;
        A.getWorldPosition(_a);
        var t;
        if (!S[2]) { _a.addScaledVector(new T.Vector3(0, 1, 0), 0.09); t = raySphere(o, d, _a, S[3]); }
        else { bn[S[2]].getWorldPosition(_b); t = rayCapsule(o, d, _a.clone(), _b.clone(), S[3]); }
        if (t > 0 && t < bt) { bt = t; best = { ent: e, t: t, region: S[0], mult: S[4] }; }
      }
    }
    if (best) best.point = o.clone().addScaledVector(d, best.t);
    return best;
  };

  // Bullets go through balustrades and railings, as you can see through them, both ways; only the one the player has taken cover
  // behind still keeps other people's out. (Feet, thrown and launched things and the camera meet them as before.) For W.ray's skip
  C.through = function (b, shooter) {
    if (b.veh && shooter && (shooter.seat && shooter.seat.v === b.veh || shooter.cover && shooter.cover.box === b)) return true;   // (a man leaning out of a car doesn't hit the car he sits in, nor one shooting over a bonnet that car)
    var p = RP.G.player; return (b.kind === 'balustrade' || b.kind === 'railing') && !(p && p.cover && p.cover.box === b && shooter !== p);
  };
  C.theirs = { noWater: true, skip: function (b) { return C.through(b, null); } }; C.yours = { noWater: true, skip: function (b) { return C.through(b, RP.G.player); } };

  // ------------------------------------------------------------------ bullets
  // C.fire(shooter, origin, dir (unit), def, opts) -> {point, ent?} ; opts.muzzle: where the tracer starts, when not at origin
  C.fire = function (shooter, origin, dir, def, opts) {
    opts = opts || {};
    var pellets = def.pellets || 1, last = null, gaps = { skip: function (b) { return C.through(b, shooter); } };
    for (var p = 0; p < pellets; p++) {
      var d = dir.clone();
      if (pellets > 1 || opts.spread) {
        var sp = (opts.spread || 0) * D2R, a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * Math.tan(sp);
        var up = Math.abs(d.y) < 0.95 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0);
        var u = new T.Vector3().crossVectors(d, up).normalize(), v = new T.Vector3().crossVectors(u, d);
        d.addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r).normalize();
      }
      var maxT = def.range ? def.range[1] * 2.2 : 300;
      var wh = W.ray(origin.x, origin.y, origin.z, d.x, d.y, d.z, maxT, gaps);
      var eh = C.hitEnts(origin, d, wh ? wh.t : maxT, shooter), cr = !eh && wh && wh.box && wh.box.veh, pane = 1;
      // one of Halcyon's cars: above the doors a round goes in through the glass, to whoever sits there
      if (cr && cr.crew && wh.y > cr.pos.y + RP.Vehicles.belt(cr)) {
        var into = new T.Vector3(wh.x, wh.y, wh.z), who = C.hitEnts(into, d, 3.4, shooter);
        if (who && who.ent.seat && who.ent.seat.v === cr) { who.t += wh.t; eh = who; pane = 0.85; RP.FX.glassBurst(into.x, into.y, into.z, wh.nx || 0, wh.nz || 0); }
      }
      var end;
      if (eh) {
        end = eh.point;
        var dist = eh.t, fall = def.range ? M.clamp((dist - def.range[0]) / Math.max(1, def.range[1] - def.range[0]), 0, 1) : 0;
        var dmg = def.dmg * (1 - fall * (1 - (def.minFrac || 0.5))) * (eh.region === 'head' ? eh.ent.headMult || eh.mult : eh.mult) * (opts.dmgMul || 1) * pane;
        eh.ent.takeDamage(dmg, { from: shooter, dir: d, point: end, region: eh.region, weapon: def, bullet: true, force: (def.pellets ? 1.4 : def.dmg > 80 ? 4 : 1.8) });
        RP.FX.impact({ x: end.x, y: end.y, z: end.z, nx: -d.x, ny: -d.y, nz: -d.z, mat: eh.ent.hitMat || 'flesh' }, d.x, d.y, d.z);
        last = { point: end, ent: eh.ent, region: eh.region };
      } else if (wh) {
        end = new T.Vector3(wh.x, wh.y, wh.z);
        RP.FX.impact(wh, d.x, d.y, d.z, { heavy: def.dmg > 50 });
        if (wh.box && wh.box.onHit) wh.box.onHit(wh, d, def, shooter, opts.dmgMul || 1);
        last = { point: end };
      } else {
        end = origin.clone().addScaledVector(d, Math.min(maxT, 220));
        last = { point: end };
      }
      if (p === 0) RP.FX.tracer(opts.muzzle || origin, end, shooter);
      var pl = RP.G.player;
      if (p === 0 && shooter === pl && RP.AI.nearMiss) RP.AI.nearMiss(origin, d, end.distanceTo(origin));   // (a guard it goes past, or lands by, ducks or wakes up)
      // near-miss: a crack past the player's head
      if (pl && shooter !== pl && pl.alive && !(eh && eh.ent === pl)) {
        var hp = pl.pos.clone(); hp.y += 1.6;
        var tt = hp.clone().sub(origin).dot(d);
        if (tt > 0 && tt < (end.distanceTo(origin))) { var miss = origin.clone().addScaledVector(d, tt).distanceTo(hp); if (miss < 1.5) { RP.Audio.whiz(origin.clone().addScaledVector(d, tt)); if (pl.suppress) pl.suppress(1 - miss / 1.5); } }
      }
    }
    var loud = def.snd === 'sniper' || def.cat === 'heavy' ? 120 : def.cat === 'shotgun' ? 95 : 80;
    if (opts.suppressed) loud = 18;
    C.noise(origin, loud, 'shot', shooter);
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
      if (e.team === 'civ') return;
      var to = e.pos.clone().sub(attacker.pos); var dy = to.y; to.y = 0;
      var d = to.length(); if (d > reach + e.radius || Math.abs(dy) > 1.2) return;
      var ang = Math.acos(M.clamp(to.normalize().dot(fwd), -1, 1)) / D2R;
      if (ang > coneDeg / 2 && d > 0.6) return;
      var sc = 1 - ang / 180 - d * 0.2;
      if (sc > bs) { bs = sc; best = e; }
    });
    if (best) {
      var dir = best.pos.clone().sub(attacker.pos).setY(0).normalize();
      var p = best.pos.clone(); p.y += 1.3;
      var info = { from: attacker, dir: dir, point: p, region: 'torso', melee: true, force: opts.knock || 1, weapon: opts.weapon };
      best.takeDamage(dmg, info); C.stopped = info.stopped || null;   // ('block' or 'dodge': it did not get through)
      if (C.stopped === 'dodge') return best;
      RP.Audio.punch(p, C.stopped ? 'block' : opts.blade ? 'slash' : dmg >= 20 ? 'punch.hard' : 'punch');
      RP.FX.dust(p.x, p.y, p.z, dir.x, 0.2, dir.z, '#d9d1c2', 3, 0.1, 1);
      C.noise(attacker.pos, opts.quiet ? 4 : 10, 'fight', attacker);
    }
    return best;
  };

  // ------------------------------------------------------------------ explosions
  // (but: a car whose tank this is. It is a bigger fire than its reach, and spares nobody but the car itself)
  C.explode = function (pos, radius, dmg, owner, but) {
    RP.FX.explosion(pos, but ? radius * 1.35 : radius);
    C.noise(pos, 160, 'explosion', owner);
    var pp = RP.G.player, pd = pp ? pp.pos.distanceTo(pos) : 1e9;
    if (pd < radius * 4) RP.haptic('boom', 1.2 - pd / (radius * 4));   // felt as well as heard
    RP.G.ents.forEach(function (e) {
      if (!e.alive && !(e.actor && e.actor.rag) || e.seat) return;   // (men in a car: the car takes it, V.blast)
      var c = e.pos.clone(); c.y += 1; var d = c.distanceTo(pos);
      if (d > radius) return;
      // walls shield
      if (!W.los(pos.x, pos.y + 0.4, pos.z, c.x, c.y, c.z)) return;
      // the full force over the inner third, then less and less out to the edge (it fell off so fast that a grenade had to
      // land within a metre and a half of a man to put him down); the guards' own are filled lighter, and so is a wreck coming
      // down; your own costs you half
      var k = 1 - d / radius, hurt = Math.min(1, 1.5 * k) * (!owner || owner.team === 'guard' ? 0.6 : owner === e ? 0.5 : 1) * (e.vehicle ? 0.4 : 1);
      var dir = c.clone().sub(pos).normalize();
      if (e.team !== 'civ') e.takeDamage(dmg * hurt + 5, { from: owner, dir: dir, point: c, region: 'torso', explosion: true, force: e.vehicle ? 4 : 6 + 10 * k });
      else if (e.scare) e.scare(pos, 3);
    });
    RP.Vehicles.blast(pos, radius, dmg, owner, but); RP.RoadBlock.blast(pos, radius, owner);
    if (RP.Cam) RP.Cam.shake(Math.max(0, 1 - pos.distanceTo(RP.R.camera.position) / (radius * 6)) * 1.4);
  };

  // ------------------------------------------------------------------ projectiles: frag, sticky, smoke, launcher grenade, rocket
  var projGeo = null, projMat = {};
  C.throwProj = function (kind, owner, pos, vel, def) {
    if (!projGeo) {
      projGeo = { frag: new T.SphereGeometry(0.045, 8, 6), sticky: new T.BoxGeometry(0.08, 0.05, 0.06), smoke: new T.CylinderGeometry(0.03, 0.03, 0.12, 8), grenade: new T.SphereGeometry(0.03, 8, 6), rocket: new T.CylinderGeometry(0.035, 0.035, 0.6, 8).rotateX(Math.PI / 2) };
      projMat.frag = new T.MeshStandardMaterial({ color: RP.col('#3f4a36'), roughness: 0.6 }); projMat.sticky = new T.MeshStandardMaterial({ color: RP.col('#b59a3a') });
      projMat.smoke = new T.MeshStandardMaterial({ color: RP.col('#9aa0a6'), metalness: 0.8, roughness: 0.4 }); projMat.grenade = projMat.frag; projMat.rocket = new T.MeshStandardMaterial({ color: RP.col('#3f4a36') });
    }
    var m = new T.Mesh(projGeo[kind], projMat[kind]); m.castShadow = true; m.position.copy(pos); RP.R.scene.add(m);
    var p = { kind: kind, owner: owner, p: pos.clone(), v: vel.clone(), m: m, t: 0, def: def, fuse: def.fuse || 0, stuck: false, still: false, lay: 0, bounces: 0 };
    C.projs.push(p);
    if (kind === 'rocket') p.trail = 0;
    return p;
  };
  C.detonateSticky = function (owner) {
    var any = false;
    C.projs.forEach(function (p) { if (p.kind === 'sticky' && p.owner === owner && !p.dead) { p.boom = true; any = true; } });
    return any;
  };
  // off whatever it met (h): most of the speed is gone each time, in water nearly all, and on anything like a floor it soon
  // lies still. Returns how hard it hit (m/s)
  function bounce(p, h) {
    var v = p.v, o = p.p, vn = v.x * h.nx + v.y * h.ny + v.z * h.nz, k = h.water ? 0.11 : 0.55, x = h.x + h.nx * 0.04, y = h.y + h.ny * 0.04, z = h.z + h.nz * 0.04, up = h.ny;
    v.set((v.x - 1.45 * vn * h.nx) * k, (v.y - 1.45 * vn * h.ny) * k, (v.z - 1.45 * vn * h.nz) * k); p.still = up > 0.6 && v.lengthSq() < 0.12;
    // (in a corner, off one face can be into the other: then it stays where it was. One that got into a wall climbed up inside it)
    var dx = x - o.x, dy = y - o.y, dz = z - o.z, L = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (L > 1e-5 && !W.ray(o.x, o.y, o.z, dx / L, dy / L, dz / L, L)) o.set(x, y, z);
    return Math.abs(vn);
  }
  // ---- where something thrown by hand would go. C.flight runs C.step's own flight ahead of time, so what is drawn is what
  // will happen (in open air it looks four steps ahead at once, near something it goes step by step). way: P its points
  // (x, y, z, x, ...), n how many numbers of it are used, end where it goes off, first what it met first {x, y, z, up, run:
  // metres flown by then}, or null
  C.way = function () { return { P: new Float32Array(360), n: 0, end: new T.Vector3(), first: null, v: new T.Vector3(), to: new T.Vector3(), near: false, ok: true }; };
  var _fq = { p: new T.Vector3(), v: new T.Vector3() }, DT = 1 / 60, GR = 9.8;
  C.flight = function (kind, at, vel, way) {
    var q = _fq, p = q.p, v = q.v, P = way.P, t = 0, max = kind === 'frag' ? RP.Weapons.DEFS.frag.fuse : 5, run = 0, i, h, L, dx, dy, dz, vy;
    function mark() { if (way.n < P.length - 2) { P[way.n++] = p.x; P[way.n++] = p.y; P[way.n++] = p.z; } }
    p.copy(at); v.copy(vel); q.still = false; way.n = 0; way.first = null; mark();
    while (t < max) {
      for (vy = v.y, dy = 0, i = 0; i < 4; i++) { vy -= GR * DT; dy += vy * DT; }
      dx = v.x * 4 * DT; dz = v.z * 4 * DT; L = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (!way.first && !W.ray(p.x, p.y, p.z, dx / L, dy / L, dz / L, L + 0.12)) { p.x += dx; p.y += dy; p.z += dz; v.y = vy; t += 4 * DT; run += L; mark(); continue; }
      for (i = 0; i < 4; i++) {
        v.y -= GR * DT; t += DT; L = v.length(); if (L < 1e-5) continue;
        h = W.ray(p.x, p.y, p.z, v.x / L, v.y / L, v.z / L, L * DT + 0.05);
        if (!h) { p.addScaledVector(v, DT); run += L * DT; continue; }
        if (!way.first) way.first = { x: h.x, y: h.y, z: h.z, up: h.ny, run: run };
        if (kind === 'sticky') { p.set(h.x, h.y, h.z); t = max; break; }
        bounce(q, h); mark();
        if (q.still) { t = max; break; }
      }
      mark();
    }
    way.end.copy(p); return way;
  };
  // the speed that carries it from `at` to `to` when it leaves `ang` above level (no more than `top`); into v
  function lob(at, to, ang, top, v) {
    var dx = to.x - at.x, dz = to.z - at.z, d = Math.sqrt(dx * dx + dz * dz) || 1e-3, c = Math.cos(ang), q = d * Math.tan(ang) + at.y - to.y;
    var s = Math.max(1.5, q > 0.02 ? Math.min(top, Math.sqrt(GR * d * d / (2 * c * c * q))) : top);
    v.set(dx / d * c * s, Math.sin(ang) * s + GR * DT / 2, dz / d * c * s); return s;
  }
  // The way to `to`: a comfortable lob if nothing is in it, else flatter (under an arch, through a door), else higher. It
  // rolls on a little after it lands, so the lob is aimed short by that much. near: something close to the hand stops it
  var _tt = new T.Vector3(), _w2 = null;
  C.throwTo = function (kind, at, to, way) {
    var top = kind === 'sticky' ? 13 : 15, d = Math.hypot(to.x - at.x, to.z - at.z), el = Math.atan2(to.y - at.y, Math.max(d, 0.5)), A = M.clamp(0.74 + el * 0.5, 0.5, 1.35);
    var L = [A, Math.max(el + 0.12, A * 0.6), Math.max(el + 0.06, A * 0.28), (A + 1.4) / 2], best = null, i, s, f, far, e, w = _w2 = _w2 || C.way();
    way.to.copy(to);
    for (i = 0; i < L.length; i++) {
      s = lob(at, to, L[i], top, w.v); C.flight(kind, at, w.v, w); f = w.first;
      // how far along the way it got before it met anything, of what it should have
      far = !f ? 1 : Math.hypot(f.x - at.x, f.z - at.z) / Math.max(0.3, s < top ? d : Math.min(d, s * s / GR * Math.sin(2 * L[i])));
      if (!best || far > best.far + 0.02) { best = { far: far, ang: L[i], top: s >= top }; swap(way, w); }
      if (far > 0.86 || d - far * d < 1) break;
    }
    f = way.first;
    if (kind !== 'sticky' && !best.top && f && f.up > 0.5) {
      e = Math.hypot(way.end.x - to.x, way.end.z - to.z);
      if (e > 0.3) {
        _tt.set(to.x - (way.end.x - to.x) * Math.min(1, 2.5 / e), to.y, to.z - (way.end.z - to.z) * Math.min(1, 2.5 / e));
        lob(at, _tt, best.ang, top, w.v); C.flight(kind, at, w.v, w);
        if (Math.hypot(w.end.x - to.x, w.end.z - to.z) < e) { swap(way, w); f = way.first; }
      }
    }
    way.near = !!(f && f.run < 1.6 && d > 3);
    return way;
  };
  function swap(a, b) { ['P', 'n', 'end', 'first', 'v'].forEach(function (k) { var x = a[k]; a[k] = b[k]; b[k] = x; }); }
  // what the crosshair means to somebody about to throw: the ground there, also below a wall or a man it is on; a sticky
  // charge goes for the spot itself. What he stands right behind and can throw over (the wall he crouches at, a parked van)
  // is looked past. Out of reach it is thrown that way as far as it will go
  C.OVER = 2.1;   // m above his feet: what he can still reach over
  var _past = [], PAST = { skip: function (b) { return _past.indexOf(b) >= 0; } };
  C.throwSpot = function (kind, out) {
    var p = RP.G.player, ray = RP.Cam.aimRay(), d = ray.dir, o = RP.Cam.aimStart(ray, out), h, e, pt; _past.length = 0;
    do h = W.ray(o.x, o.y, o.z, d.x, d.y, d.z, 60, PAST);
    while (h && h.box && kind !== 'sticky' && h.box.y1 < p.pos.y + C.OVER && Math.hypot(h.x - p.pos.x, h.z - p.pos.z) < 2.2 && _past.push(h.box) < 4);
    e = C.hitEnts(o, d, h ? h.t : 60, p); if (e) out.copy(e.point); else if (h) out.set(h.x, h.y, h.z); else out.addScaledVector(d, 60);
    pt = out; if (kind === 'sticky') return out;
    var l = Math.hypot(d.x, d.z) || 1, g = W.ground(pt.x - d.x / l * 0.2, pt.z - d.z / l * 0.2, pt.y + 0.25, 0.2), drop = pt.y - g.y;
    if (drop > 0.12 && drop < 2.4) out.set(pt.x - d.x / l * 0.2, g.y, pt.z - d.z / l * 0.2);
    return out;
  };

  C.step = function (dt) {
    for (var i = C.projs.length - 1; i >= 0; i--) {
      var p = C.projs[i]; p.t += dt;
      if (p.still) { if (++p.lay % 10 === 0 && !W.ray(p.p.x, p.p.y, p.p.z, 0, -1, 0, 0.12)) p.still = false; }   // (what it lay on may drive off)
      else if (!p.stuck) {
        var grav = p.kind === 'rocket' ? 0.4 : 9.8;
        p.v.y -= grav * dt;
        var step = p.v.clone().multiplyScalar(dt), L = step.length();
        if (L > 0) {
          var d = step.clone().divideScalar(L);
          var h = W.ray(p.p.x, p.p.y, p.p.z, d.x, d.y, d.z, L + 0.05);
          var eh = (p.kind === 'rocket' || p.kind === 'grenade' || p.kind === 'sticky') ? C.hitEnts(p.p, d, h ? h.t : L + 0.05, p.owner) : null;
          if (eh) { if (p.kind === 'sticky') { p.stuck = true; p.stuckEnt = eh.ent; p.off = eh.point.clone().sub(eh.ent.pos); } else p.boom = true; p.p.copy(eh.point); }
          else if (h) {
            if (p.kind === 'rocket' || p.kind === 'grenade') { p.boom = true; p.p.set(h.x, h.y, h.z); }
            else if (p.kind === 'sticky') { p.stuck = true; p.p.set(h.x + h.nx * 0.03, h.y + h.ny * 0.03, h.z + h.nz * 0.03); }
            else {
              var hm = h.mat, vn = bounce(p, h);
              if (p.bounces++ < 4 && vn > 1.5) { if (hm === 'water') RP.Audio.impact('water', p.p, 0.8); else RP.Audio.mech('clink', p.p); }
            }
          } else p.p.add(step);
        }
        if (p.kind === 'rocket') {
          RP.FX.dust(p.p.x, p.p.y, p.p.z, -p.v.x * 0.02, 0.1, -p.v.z * 0.02, '#cfcac2', 1, 0.25, 0.3);
          RP.FX.light(p.p, 2, 0.05);
          if (p.t > 6) p.boom = true;
        }
      } else if (p.stuckEnt) p.p.copy(p.stuckEnt.pos).add(p.off);
      p.m.position.copy(p.p);
      if (p.kind === 'rocket') p.m.lookAt(p.p.clone().add(p.v));
      else if (!p.stuck && !p.still) { p.m.rotation.x += dt * 8; p.m.rotation.z += dt * 5; }
      if (p.fuse && p.t >= p.fuse && (p.kind !== 'smoke' || p.bounces || p.t > 5)) p.boom = true;   // (smoke: once it is down)
      if (p.boom || p.t > 30) {
        if (p.kind === 'smoke') { RP.FX.smokeCloud(p.p, p.def.radius, 20); RP.Audio.puff(p.p); C.noise(p.p, 14, 'smoke', p.owner); }
        else C.explode(p.p.clone().add(new T.Vector3(0, 0.15, 0)), p.def.radius || 5, p.def.dmg || 100, p.owner);
        RP.R.scene.remove(p.m); C.projs.splice(i, 1);
      }
    }
    // forget old noises
    var now = RP.G.time;
    C.noises = C.noises.filter(function (n) { return now - n.t < 1.2; });
  };
})();
