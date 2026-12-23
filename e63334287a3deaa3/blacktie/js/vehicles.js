/*
 * Vehicles (RP.Vehicles): cars and a motorboat you can drive, GTA-style.
 *   F (or Use on a phone) by a door gets in; W/S throttle and brake/reverse, A/D steer, Space handbrake, F gets out
 *   (bails out with a tumble above 20 km/h). One-handed guns and SMGs fire from the driver's seat (aim with the
 *   right button, as on foot). Guards hit at speed go flying; bystanders are shoved clear and never hurt.
 * Every make and model is invented (Lucciola city car, Brezza Spider, Marea launch); no real cars, badges or brands.
 *
 * Model: made in code, front toward +Z (RP.Cars: cars.js for the three cars, craft.js for the launch).
 * Handling: an arcade bicycle model: speed along the heading, steering lock that shrinks with speed, a slip angle that
 * opens when cornering force passes the tyres' grip or the handbrake is on (the tail steps out, speed scrubs off).
 * The body follows the ground under its four wheels (pitch and roll), falls when the ground drops away, and is moved
 * as two circles (front and rear axle) through RP.W so walls and kerbs turn it realistically. A parked or driven car
 * is also a box in RP.W (cover, bullets, people), moved through the broad-phase grid as it goes.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W;
  var V = RP.Vehicles = { list: [] };
  var CELL = 8;   // RP.W's broad-phase cell (world.js)

  V.TYPES = {
    city:   { name: 'Lucciola', len: 3.45, wid: 1.56, h: 1.42, wheelR: 0.28, wb: 2.25, track: 1.32, top: 27, accel: 6.2, brake: 15, grip: 0.95, seat: [0.36, 0.56, -0.25], doorZ: -0.1, cols: ['#c8402f', '#e9e2cf', '#7fb2c4', '#e2b23a', '#3d6b4f'] },
    spider: { name: 'Brezza Spider', len: 4.15, wid: 1.74, h: 1.16, wheelR: 0.32, wb: 2.45, track: 1.46, top: 46, accel: 10.5, brake: 19, grip: 1.2, open: true, seat: [0.38, 0.4, -0.62], doorZ: -0.4, cols: ['#8f1d22', '#1c2a3f', '#d9d4c6', '#1d1d1f'] },
    berlina: { name: 'Halcyon saloon', len: 4.4, wid: 1.76, h: 1.44, wheelR: 0.31, wb: 2.7, track: 1.5, top: 40, accel: 8, brake: 17, grip: 1.05, seat: [0.38, 0.54, -0.2], doorZ: -0.1, cols: ['#15171a', '#1d2026'] },
    boat:   { name: 'Marea launch', len: 6.4, wid: 2.1, h: 1.1, top: 19, accel: 5.5, brake: 5, grip: 0.6, water: true, seat: [0.4, 0.66, -0.62], doorZ: -0.6, cols: ['#6b4026'] }
  };

  // ------------------------------------------------------------------ models (their shapes: cars.js, craft.js)
  // merge a group's direct mesh children by material (one draw call per material); `skip` meshes stay as they are
  function mergeChildren(g, skip) {
    var by = new Map(), drop = [];
    g.children.forEach(function (o) {
      if (!o.isMesh || (skip && skip.indexOf(o) >= 0)) return;
      o.updateMatrix(); var geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); geo.applyMatrix4(o.matrix);
      ['uv', 'uv1', 'uv2', 'color'].forEach(function (k) { if (geo.attributes[k] && k !== 'uv') geo.deleteAttribute(k); });
      if (!geo.attributes.uv) geo.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
      if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(geo); drop.push(o);
    });
    drop.forEach(function (o) { g.remove(o); });
    by.forEach(function (list, mat) {
      var n = 0; list.forEach(function (q) { n += q.attributes.position.count; });
      var P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), k = 0;
      list.forEach(function (q) { P.set(q.attributes.position.array, k * 3); N.set(q.attributes.normal.array, k * 3); U.set(q.attributes.uv.array, k * 2); k += q.attributes.position.count; });
      var mg = new T.BufferGeometry(); mg.setAttribute('position', new T.BufferAttribute(P, 3)); mg.setAttribute('normal', new T.BufferAttribute(N, 3)); mg.setAttribute('uv', new T.BufferAttribute(U, 2));
      var m = new T.Mesh(mg, mat); m.castShadow = true; g.add(m);
    });
    return g;
  }
  V.mergeChildren = mergeChildren;

  // ------------------------------------------------------------------ spawn
  // the model alone (a THREE.Group, nose toward +z). The shapes and paints are made once and shared by every car on the road
  V.model = function (type, hex) { return RP.Cars.model(type, hex || V.TYPES[type].cols[0]); };
  // with the light shape shown past FAR_D, and the one that casts the shadow
  function modelCopy(type, hex) { var g = V.model(type, hex), far = g.userData.far = RP.Cars.far(type, hex); g.add(far); g.add(g.userData.shade = RP.Cars.shade(type)); return g; }
  // make every road vehicle's shapes ahead of time (at a mission's start, behind the fade), so none is built mid-drive
  V.prewarm = function () { for (var k in V.TYPES) if (!V.TYPES[k].water) V.TYPES[k].cols.forEach(modelCopy.bind(null, k)); };
  V.spawn = function (type, x, z, yaw, hex, yNear) {   // yNear: the road's height there, where a bridge or viaduct is above the land
    var ty = V.TYPES[type]; if (!ty) return null;
    hex = hex || ty.cols[Math.floor(Math.random() * ty.cols.length)];
    var g = modelCopy(type, hex);
    var y = ty.water ? W.water : W.ground(x, z, (yNear == null ? (W.terrainH ? W.terrainH(x, z) : 0) : yNear) + 1.2).y;   // on the street, not on a roof above it
    var v = { type: type, ty: ty, g: g, pos: new T.Vector3(x, y, z), yaw: yaw || 0, v: 0, slip: 0, steer: 0, vy: 0, pitch: 0, roll: 0, air: false, driver: null, hp: 100, spinA: 0, bobT: Math.random() * 6 };
    g.position.copy(v.pos); g.rotation.set(0, v.yaw, 0, 'YXZ');
    RP.R.scene.add(g);
    v.box = W.addBox({ x: x, z: z, y0: y - (ty.water ? 0.5 : 0), y1: y + ty.h, hx: ty.wid / 2, hz: ty.len / 2, yaw: v.yaw, mat: 'car', cover: !ty.water, kind: 'car', dyn: true });
    v.box._cells = cellsOf(v.box); v.box.veh = v;
    // bullets on the bodywork: sparks, damage; a finished car smokes and its engine dies
    v.box.onHit = function (hit, dir, def) {
      if (v.dead) return; v.hp -= (def && def.dmg || 10) * (v.ai ? 0.55 : 0.22); if (v.hp <= 0) kill(v);
      if (v.traffic && RP.Traffic) RP.Traffic.hit(v, v.pos.clone().addScaledVector(dir || _a.set(0, 0, 1), -10));
      // through the glass (or over the side of an open car or the launch): the driver is hit too
      var belt = v.ty.water ? 0.5 : v.ty.open ? 0.72 : 0.88;
      if (v.driver && v.driver.alive && hit && hit.y > v.pos.y + belt && v.driver.takeDamage) {
        v.driver.takeDamage((def && def.dmg || 10) * 0.6, { dir: dir, bullet: true, weapon: def, point: new T.Vector3(hit.x, hit.y, hit.z) });
      }
    };
    V.list.push(v); return v;
  };
  function kill(v) {
    v.dead = true; v.hp = 0;
    if (v.driver) RP.emit('callout', RP.t('The {v} is finished', { v: RP.t(v.ty.name) }));
    if (v.ai && !v.ai.out) bailOut(v);
  }
  // the crew of a wrecked or cornered Halcyon car get out and fight on foot
  function bailOut(v) {
    v.ai.out = true;
    var c = Math.cos(v.yaw), s = Math.sin(v.yaw);
    [1, -1].forEach(function (sd, i) {
      var x = v.pos.x + sd * (v.ty.wid / 2 + 0.7) * c, z = v.pos.z - sd * (v.ty.wid / 2 + 0.7) * s;
      var g = RP.AI.spawnGuard(i ? 'sentry' : 'enforcer', { x: x, z: z, y: v.pos.y, yaw: v.yaw });
      if (g && RP.AI.alertGuard) RP.AI.alertGuard(g, RP.G.player.pos, false);
    });
  }
  // ---- pursuit: Halcyon cars follow the driving line after the player, close in, and a passenger fires bursts
  V.chaser = function (behind) {
    var line = RP.map && RP.map.driveLine, p = RP.G.player; if (!line || !p) return null;
    var pi = nearestIdx(line, p.pos.x, p.pos.z, 0, line.length - 1), i = pi, d = 0;
    while (i > 0 && d < behind) { d += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); i--; }
    var a = line[i], b = line[Math.min(line.length - 1, i + 1)];
    var v = V.spawn('berlina', a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1]), null, a[2]);
    v.ai = { team: 'guard', alive: true, pos: v.pos, idx: i, gunT: 2 + Math.random() * 2, burst: 0, stuck: 0 }; v.hp = 160; v.v = 14;
    return v;
  };
  function nearestIdx(line, x, z, i0, i1) { var best = i0, bd = 1e9; for (var i = i0; i <= i1; i++) { var d = (line[i][0] - x) * (line[i][0] - x) + (line[i][1] - z) * (line[i][1] - z); if (d < bd) { bd = d; best = i; } } return best; }
  var CGUN = { name: 'Car gun', dmg: 8, range: [40, 110], minFrac: 0.5, snd: 'smg', cat: 'smg' };
  function stepAI(v, dt) {
    var a = v.ai, p = RP.G.player, line = RP.map.driveLine;
    if (v.dead || a.out || !p || !p.alive) { drive(v, dt, 0, 0, true); return; }
    a.idx = nearestIdx(line, v.pos.x, v.pos.z, Math.max(0, a.idx - 2), Math.min(line.length - 1, a.idx + 4));
    var pIdx = nearestIdx(line, p.pos.x, p.pos.z, 0, line.length - 1), dP = Math.hypot(p.pos.x - v.pos.x, p.pos.z - v.pos.z);
    var onFoot = !p.vehicle, tx, tz, want;
    if (dP < 16 && Math.abs(p.pos.y - v.pos.y) < 4) { tx = p.pos.x; tz = p.pos.z; want = onFoot ? 0 : Math.abs(p.vehicle.v) + 3; }      // close: go for the player
    else {
      // steer for a point about 16 m further along the line (by distance: the line's points are 10-26 m apart, and
      // two points ahead cut every bend onto the hillside)
      var ahead = pIdx >= a.idx, st2 = ahead ? 1 : -1, ti = a.idx, acc = 0;
      while (ti + st2 >= 0 && ti + st2 < line.length && acc < 16) { acc += Math.hypot(line[ti + st2][0] - line[ti][0], line[ti + st2][1] - line[ti][1]); ti += st2; }
      tx = line[ti][0]; tz = line[ti][1];
      want = M.clamp((p.vehicle ? Math.abs(p.vehicle.v) : 4) + (dP - 14) * 0.3, 7, v.ty.top * 0.92);
      if (!ahead) { want = 9; }
    }
    // the player on foot nearby: pull up and get out
    if (onFoot && dP < 26) { drive(v, dt, 0, 0, true); if (Math.abs(v.v) < 1.5) bailOut(v); return; }
    var err = M.wrap(Math.atan2(tx - v.pos.x, tz - v.pos.z) - v.yaw);
    if (Math.abs(err) > 2.2) { drive(v, dt, -0.7, -Math.sign(err), false); }     // facing the wrong way: back round
    else { want *= M.clamp(1.25 - Math.abs(err) * 0.9, 0.35, 1); drive(v, dt, v.v < want ? 1 : (v.v > want + 3 ? -0.6 : 0), M.clamp(err * 2.2, -1, 1), false); }
    hitPeople(v);
    // stuck against something: reverse out
    a.stuck = Math.abs(v.v) < 0.6 ? a.stuck + dt : 0; if (a.stuck > 2.5) { v.v = -5; a.stuck = 0; }
    // the passenger's gun
    a.gunT -= dt;
    if (a.burst > 0) {
      a.shotT -= dt;
      if (a.shotT <= 0) {
        a.shotT = 0.09; a.burst--;
        _a.set(v.pos.x, v.pos.y + 1.15, v.pos.z); _b.set(p.pos.x, p.pos.y + 1.0, p.pos.z).sub(_a).normalize();
        v.box.off = true; RP.Combat.fire(a, _a.clone().addScaledVector(_b, 1.2), _b.clone(), CGUN, { spread: 3.2 + Math.abs(v.v) * 0.12 + (p.vehicle ? Math.abs(p.vehicle.v) * 0.1 : 0), dmgMul: 0.6 }); v.box.off = false;
        RP.FX.muzzle(_a.clone().addScaledVector(_b, 1.2), _b, false); RP.Audio.shot('smg', _a.clone(), { gain: 0.8 });
        if (a.burst === 0) a.gunT = 1.7 + Math.random() * 1.7;
      }
    } else if (a.gunT <= 0 && dP < 75 && W.los(v.pos.x, v.pos.y + 1.2, v.pos.z, p.pos.x, p.pos.y + 1.1, p.pos.z)) { a.burst = 4 + Math.floor(Math.random() * 4); a.shotT = 0; }
    if (v.hit > 8) { v.hp -= v.hit * 2; if (v.hp <= 0) kill(v); } v.hit = 0;
  }
  // take one vehicle out of the world (traffic leaving)
  V.remove = function (v) {
    if (v.g.parent) v.g.parent.remove(v.g); v.box.off = true;
    (v.box._cells || []).forEach(function (k) { var l = W.grid[k]; if (l) { var i = l.indexOf(v.box); if (i >= 0) l.splice(i, 1); } });
    var i = V.list.indexOf(v); if (i >= 0) V.list.splice(i, 1);
  };
  V.clear = function () {
    V.list.forEach(function (v) { if (v.g.parent) v.g.parent.remove(v.g); v.box.off = true; });
    V.list = []; _one = null; stopEngine(); RP.Sea.calm();
  };
  function cellsOf(b) {
    var out = [], gx0 = Math.floor((b.x - b.r) / CELL), gx1 = Math.floor((b.x + b.r) / CELL), gz0 = Math.floor((b.z - b.r) / CELL), gz1 = Math.floor((b.z + b.r) / CELL);
    for (var gx = gx0; gx <= gx1; gx++) for (var gz = gz0; gz <= gz1; gz++) out.push(gx + ',' + gz);
    return out;
  }
  // move the vehicle's RP.W box (through the broad-phase grid when it crosses cells)
  function syncBox(v) {
    var b = v.box; b.x = v.pos.x; b.z = v.pos.z; b.yaw = v.yaw; b.c = Math.cos(v.yaw); b.s = Math.sin(v.yaw);
    b.y0 = v.pos.y - (v.ty.water ? 0.5 : 0); b.y1 = v.pos.y + v.ty.h;
    var cells = cellsOf(b), old = b._cells;
    if (cells.join('|') === old.join('|')) return;
    old.forEach(function (k) { var l = W.grid[k]; if (l) { var i = l.indexOf(b); if (i >= 0) l.splice(i, 1); } });
    cells.forEach(function (k) { (W.grid[k] = W.grid[k] || []).push(b); });
    b._cells = cells;
  }

  // ------------------------------------------------------------------ getting in and out
  function doorPoint(v, out) { var c = Math.cos(v.yaw), s = Math.sin(v.yaw), lx = v.ty.wid / 2 + 0.55, lz = v.ty.doorZ; return out.set(v.pos.x + lx * c + lz * s, v.pos.y, v.pos.z - lx * s + lz * c); }
  var _dp = new T.Vector3(), _a = new T.Vector3(), _b = new T.Vector3();
  V.near = function (p) {
    var best = null, bd = 2.3;
    V.list.forEach(function (v) {
      if (v.driver || v.dead || (v.ai && !v.ai.out) || (v.traffic && Math.abs(v.v) > 3)) return;
      var d = Math.min(doorPoint(v, _dp).distanceTo(p.pos), Math.hypot(v.pos.x - p.pos.x, v.pos.z - p.pos.z) - v.ty.wid / 2);
      if (Math.abs(v.pos.y - p.pos.y) < (v.ty.water ? 2.6 : 1.8) && d < bd) { bd = d; best = v; }   // (a launch rides 1.7 m under a quay and bobs)
    });
    return best;
  };
  V.enter = function (p, v) {
    if (p.state !== 'move' || v.driver || p.st < 0.3) return false;   // (not on the frame you got out)
    if (v.traffic && RP.Traffic) RP.Traffic.eject(v, p.pos);           // the driver is pulled out and runs
    v.driver = p; p.vehicle = v; RP.Player.setState(p, 'drive');
    v.box.see = true;   // sight passes through the glass to the driver (bullets still hit the bodywork; see onHit)
    p.speed = 0; p.cover = null; p.reload = null; p.melee = null; p.stealth = false; p.sprinting = false;
    // only one-handed guns and SMGs can be used at the wheel
    var d = RP.Weapons.DEFS[p.cur];
    if (!(d.oneHand && !d.melee) && d.cat !== 'smg') {
      var alt = RP.Items.slotOf(p, 'pistol') || RP.Items.slotOf(p, 'smg');
      RP.Player.equip(p, alt || 'fists', true);
    }
    p.actor.playFull('sitIdle', { fade: 0.2, loop: true, hold: true });
    RP.Audio.mech('close', p.pos); startEngine(v);
    RP.emit('toast', v.ty.name);
    return true;
  };
  V.exit = function (p, bail) {
    var v = p.vehicle; if (!v) return;
    var c = Math.cos(v.yaw), s = Math.sin(v.yaw), ok = false, y = v.pos.y;
    // out of the driver's side if there is room, else the other side, else over the back
    [[1, v.ty.doorZ], [-1, v.ty.doorZ], [0, -v.ty.len / 2 - 0.8]].some(function (o) {
      var lx = o[0] * (v.ty.wid / 2 + 0.6), lz = o[1], x = v.pos.x + lx * c + lz * s, z = v.pos.z - lx * s + lz * c;
      var g = W.ground(x, z, v.pos.y + 1.2);
      if (v.ty.water ? (g.y > W.water - 0.25 && g.y < v.pos.y + 1.6) : (!g.water && Math.abs(g.y - v.pos.y) < 1.3)) {
        v.box.off = true; var free = !W.blocked || !W.blocked(x, z, 0.35, g.y); v.box.off = false;
        if (free) { p.pos.set(x, g.y, z); ok = true; return true; }
      }
      return false;
    });
    if (!ok) { if (v.ty.water) { RP.emit('callout', 'Get alongside a quay first'); return; } p.pos.set(v.pos.x + (v.ty.wid / 2 + 0.6) * c, y, v.pos.z - (v.ty.wid / 2 + 0.6) * s); }
    v.driver = null; p.vehicle = null; p.yaw = v.yaw; v.box.see = false;
    p.actor.stopFull(0.2); RP.Player.setState(p, 'move');
    p.vel.set(Math.sin(v.yaw) * v.v, 0, Math.cos(v.yaw) * v.v);
    if (bail && Math.abs(v.v) > 5.5 && RP.Player.tumble) RP.Player.tumble(p, p.vel.clone().multiplyScalar(0.6));
    RP.Audio.mech('close', p.pos); stopEngine();
  };

  // ------------------------------------------------------------------ driving
  var _w = { x: 0, z: 0 }, _g = {}, _f = new T.Vector3(), _r = new T.Vector3();
  // Ground rising steeper than about 35 degrees is a wall to a car, and like any wall it is slid along: `at` (an axle that
  // was at x0, z0) keeps only the part of its step that runs across the slope. Returns how squarely it was met, 0 to 1.
  function hillside(at, x0, z0, y0, yRef) {
    var mx = at.x - x0, mz = at.z - z0, run = Math.hypot(mx, mz); if (run < 1e-4) return 0;
    if ((W.ground(at.x, at.z, yRef, 0.5).y - y0) / run <= 0.7) return 0;
    var e = 0.7, gx = W.terrainH(at.x + e, at.z) - W.terrainH(at.x - e, at.z), gz = W.terrainH(at.x, at.z + e) - W.terrainH(at.x, at.z - e), gl = Math.hypot(gx, gz);
    if (gl < 0.1) { at.x = x0; at.z = z0; return 1; }
    gx /= gl; gz /= gl; _w.x = -gx; _w.z = -gz; var into = mx * gx + mz * gz; if (into <= 0) return 0;
    at.x -= gx * into * 1.15; at.z -= gz * into * 1.15;
    if ((W.ground(at.x, at.z, yRef, 0.5).y - y0) / run > 0.9) { at.x -= gx * 0.12; at.z -= gz * 0.12; if ((W.ground(at.x, at.z, yRef, 0.5).y - y0) / run > 0.9) { at.x = x0 - gx * 0.02; at.z = z0 - gz * 0.02; } }
    return into / run;
  }
  function drive(v, dt, thr, st, hb) {
    var ty = v.ty, top = ty.top;
    if (v.dead) { thr = 0; hb = true; }
    // throttle, brake, reverse
    if (thr > 0.05) { if (v.v < -0.5) v.v += ty.brake * dt; else v.v += ty.accel * thr * (1 - M.clamp(v.v / top, 0, 1) * 0.92) * dt; }
    else if (thr < -0.05) { if (v.v > 0.6) v.v -= ty.brake * -thr * dt; else v.v = Math.max(-top * 0.28, v.v + ty.accel * 0.7 * thr * dt); }
    var drag = (ty.water ? 0.9 : 0.35) + 0.0022 * v.v * v.v + (hb ? 7 : 0);
    v.v -= Math.sign(v.v) * Math.min(Math.abs(v.v), drag * dt);
    if (v.air) thr = 0;
    // steering: less lock at speed; slip opens past the grip limit or on the handbrake
    var sp = Math.abs(v.v), lock = M.lerp(0.62, 0.11, M.clamp(sp / top, 0, 1));
    v.steer = M.damp(v.steer, st * lock, ty.water ? 3 : 9, dt);
    var wb = ty.wb || ty.len * 0.5, yawRate = v.air ? 0 : v.v / wb * Math.tan(v.steer) * (ty.water ? M.clamp(sp / 4, 0, 1) : 1);
    var latA = Math.abs(v.v * yawRate), limit = 9.5 * ty.grip * (hb ? 0.45 : 1);
    var over = Math.max(0, latA - limit) / limit;
    var slipT = (over > 0 || hb && sp > 4 ? Math.sign(yawRate) * Math.min(0.6, 0.18 + over * 0.6) : 0) * (ty.water ? 1.6 : 1);
    v.slip = M.damp(v.slip, slipT, slipT ? 3.5 : 5, dt);
    if (hb && sp > 4) yawRate *= 1.35;
    if (Math.abs(v.slip) > 0.05) v.v -= Math.sign(v.v) * Math.abs(v.slip) * 9 * dt;
    v.yaw += yawRate * dt;
    v.screech = Math.abs(v.slip) > 0.14 && sp > 6 && !ty.water;
    // move as two circles (front and rear axle) so walls and kerbs turn the body
    var head = v.yaw - v.slip, dx = Math.sin(head) * v.v * dt, dz = Math.cos(head) * v.v * dt, half = (ty.wb || ty.len * 0.6) / 2, rad = ty.wid / 2 + 0.05;
    _f.set(v.pos.x + Math.sin(v.yaw) * half, v.pos.y, v.pos.z + Math.cos(v.yaw) * half); _r.set(v.pos.x - Math.sin(v.yaw) * half, v.pos.y, v.pos.z - Math.cos(v.yaw) * half);
    var fx = _f.x + dx, fz = _f.z + dz, rx = _r.x + dx, rz = _r.z + dz;
    v.box.off = true; _w.x = _w.z = 0;
    if (ty.water) {
      // open water only: piers, breakwaters, rocks and other boats turn the hull along themselves; the shore and shallows stop it
      _f.y = _r.y = W.water - 0.5; var bump = null;
      W.move(_f, dx, dz, rad, 1.3, 0.05); if (W.lastHit.box) { bump = 1; _w.x = W.lastHit.nx; _w.z = W.lastHit.nz; } W.move(_r, dx, dz, rad, 1.3, 0.05); if (W.lastHit.box) bump = 1;
      var gf = W.ground(_f.x, _f.z, W.water + 0.3).y, gr = W.ground(_r.x, _r.z, W.water + 0.3).y;
      if (gf > W.water - 0.45 || gr > W.water - 0.45) { _f.set(fx - dx, 0, fz - dz); _r.set(rx - dx, 0, rz - dz); _w.x = _w.z = 0; v.v *= -0.25; v.hit = Math.abs(v.v); }
      else if (bump) { var bk = M.clamp((Math.hypot(_f.x - fx, _f.z - fz) + Math.hypot(_r.x - rx, _r.z - rz)) / Math.max(1e-3, sp * dt), 0, 1); if (bk > 0.35 && sp * bk > 3) v.hit = sp * bk * 0.7; v.v *= 1 - 0.6 * bk * bk; }
      // the wake (sea.js), and drops thrown up at the bow
      RP.Sea.wake(v); v.wakeT = (v.wakeT || 0) - dt;
      if (sp > 5 && v.wakeT <= 0 && RP.G.player && RP.G.player.pos.distanceTo(v.pos) < 60) { v.wakeT = 0.03; RP.FX.spray(v, M.clamp(sp / 16, 0.3, 1)); }
    } else {
      var fy0 = W.ground(_f.x, _f.z, v.pos.y + 0.7, 0.5).y, ry0 = W.ground(_r.x, _r.z, v.pos.y + 0.7, 0.5).y;
      var ox0 = _f.x, oz0 = _f.z, ox1 = _r.x, oz1 = _r.z;
      _f.y = fy0; _r.y = ry0;   // each axle from its own ground: on a steep road the middle's height put the front one inside the hill
      if (W.move(_f, dx, dz, rad, 1.2, 0.32)) { _w.x = W.lastHit.nx; _w.z = W.lastHit.nz; } var hitBox = W.lastHit.box; W.move(_r, dx, dz, rad, 1.2, 0.32); hitBox = hitBox || W.lastHit.box;
      // no driving up hillsides and cliffs (see hillside above)
      // (stairs and kerbs are boxes and are handled by the step height above; this is the terrain itself)
      if (!v.air) {
        var sq = Math.max(hillside(_f, ox0, oz0, fy0, v.pos.y + 0.7), hillside(_r, ox1, oz1, ry0, v.pos.y + 0.7));
        if (sq > 0) { if (sq > 0.5 && sp > 3) v.hit = sp * sq * 0.6; v.v *= 1 - 0.6 * sq * sq; }
      }
      var lost = Math.hypot(_f.x - fx, _f.z - fz) + Math.hypot(_r.x - rx, _r.z - rz);
      if (lost > 0.02 * Math.max(1, sp * dt * 20)) {
        var hitK = M.clamp(lost / Math.max(1e-3, sp * dt), 0, 1);
        // an impact is speed lost at once: only a real hit (more than 3 m/s gone) shakes and damages the car;
        // leaning on a wall or scraping a parapet just slows it
        if (hitK > 0.35 && sp * hitK > 3) {
          // the player's car is tougher than the rest (it has to last a chase); a car you hit takes the knock too
          v.hit = sp * hitK; v.hp -= (sp * hitK - 3) * (v.driver === RP.G.player ? 0.4 : 0.8); if (v.hp <= 0 && !v.dead) kill(v);
          var ov = hitBox && hitBox.veh;
          if (ov && ov !== v && !ov.ty.water) {
            ov.hit = Math.max(ov.hit || 0, sp * hitK); ov.hp -= (sp * hitK - 3) * 0.6; if (ov.hp <= 0 && !ov.dead) kill(ov);
            ov.v = M.clamp(ov.v + Math.cos(ov.yaw - v.yaw) * sp * hitK * 0.35, -6, Math.max(ov.v, 14));   // shunted along its own heading (not flung backwards down the road)
            if (Math.abs(ov.v) < 7) { ov.box.off = true; W.move(ov.pos, dx * 0.5, dz * 0.5, ov.ty.wid / 2, 1.2, 0.32); ov.box.off = false; }   // and out of the way a little
            if (ov.traffic && RP.Traffic) RP.Traffic.hit(ov, v.pos.clone(), true);
          }
        }
        v.v *= 1 - (hitBox && hitBox.veh ? 0.5 : 0.7) * hitK * hitK;   // (squarely: stopped in a few frames; at a slant: a scrape, and the wall turns you along it)
      }
    }
    v.pos.x = (_f.x + _r.x) / 2; v.pos.z = (_f.z + _r.z) / 2;   // (its own box stays out of the ground queries below: a low car would climb onto itself)
    var ny = Math.atan2(_f.x - _r.x, _f.z - _r.z); v.yaw += M.wrap(ny - v.yaw);
    // met at a slant, a wall or a bank turns the car along itself (nose first, going forward)
    if ((_w.x || _w.z) && v.v > 0.5) {
      var hx = Math.sin(v.yaw), hz = Math.cos(v.yaw), dn = hx * _w.x + hz * _w.z;
      if (dn < -0.03 && dn > -0.85) v.yaw += M.clamp(M.wrap(Math.atan2(hx - _w.x * dn, hz - _w.z * dn) - v.yaw), -2.4 * dt, 2.4 * dt);
    }
    // the ground under the wheels: height, pitch, roll; falling
    if (ty.water) {
      float(v, dt, sp, v.steer * sp * 0.035);
    } else {
      var hf = W.ground(_f.x, _f.z, v.pos.y + 0.7, 0.5, _g).y, hr = W.ground(_r.x, _r.z, v.pos.y + 0.7, 0.5, _g).y;
      var c = Math.cos(v.yaw), s = Math.sin(v.yaw), tw = ty.track / 2;
      var hl = W.ground(v.pos.x + c * tw, v.pos.z - s * tw, v.pos.y + 0.7, 0.5, _g).y, hrr = W.ground(v.pos.x - c * tw, v.pos.z + s * tw, v.pos.y + 0.7, 0.5, _g).y;
      var gy = (hf + hr) / 2;
      // a wheel hangs only so far: past that the car rests on the others (one over an edge or up a bank had laid it on its side, sunk in the road)
      if (Math.abs(hf - hr) > ty.wb * 0.9) { gy = Math.max(hf, hr) - ty.wb * 0.45; if (hf > hr) hr = hf - ty.wb * 0.9; else hf = hr - ty.wb * 0.9; }
      hl = M.clamp(hl, gy - 0.22, gy + 0.22); hrr = M.clamp(hrr, gy - 0.22, gy + 0.22);
      if (v.pos.y > gy + 0.25) { v.air = true; v.vy -= 9.8 * 1.6 * dt; v.pos.y += v.vy * dt; if (v.pos.y <= gy) { v.pos.y = gy; if (v.vy < -6) { v.hit = -v.vy; v.hp -= -v.vy * 2; } v.vy = 0; v.air = false; } }
      else { v.air = false; v.vy = 0; v.pos.y = M.damp(v.pos.y, gy, 22, dt); }
      var pt = Math.atan2(hr - hf, ty.wb), rl = Math.atan2(hl - hrr, ty.track);
      v.lie = v.lie || [0, 0]; v.lie[0] = pt; v.lie[1] = rl;   // how the road lies under it (fx.js: the dark beneath the car)
      v.pitch = M.damp(v.pitch, v.air ? v.pitch : pt - M.clamp((v.v - (v._lv || 0)) / Math.max(dt, 1e-3), -20, 20) * 0.004, 10, dt);
      v.roll = M.damp(v.roll, v.air ? v.roll : rl - M.clamp(v.v * yawRate * 0.012, -0.12, 0.12), 10, dt);
      if (hf < W.water - 0.35 && hr < W.water - 0.35) { v.dead = true; v.v = 0; if (v.driver) { RP.emit('callout', 'Flooded'); V.exit(v.driver); } }
    }
    v._lv = v.v;
    v.box.off = false;
  }
  // a hull on the swell: at speed the bow lifts and it leans into the turn
  var _ride = {};
  function float(v, dt, sp, lean) {
    RP.Sea.ride(v.pos.x, v.pos.z, v.yaw, 2.4, 0.85, _ride); v.bobT += dt;
    v.pos.y = M.damp(v.pos.y, W.water + _ride.y + Math.sin(v.bobT * 1.3) * 0.02 + Math.min(0.22, sp * 0.012), 9, dt);
    v.pitch = M.damp(v.pitch, _ride.pitch - Math.min(0.14, sp * 0.008) + Math.sin(v.bobT * 1.1) * 0.012, 4, dt); v.roll = M.damp(v.roll, _ride.roll + lean + Math.sin(v.bobT * 0.8) * 0.02, 4, dt);
  }
  // people in the way
  function hitPeople(v) {
    var pl = RP.G.player;
    var sp = Math.abs(v.v); if (sp < 0.8) return;
    var c = Math.cos(v.yaw), s = Math.sin(v.yaw), hx = v.ty.wid / 2 + 0.3, hz = v.ty.len / 2 + 0.3, dir = Math.sign(v.v);
    function local(e) { var dx = e.pos.x - v.pos.x, dz = e.pos.z - v.pos.z; _a.set(dx * c - dz * s, 0, dx * s + dz * c); return Math.abs(_a.x) < hx && Math.abs(_a.z) < hz && Math.abs(e.pos.y - v.pos.y) < 1.6; }
    RP.G.guards.forEach(function (g) {
      if (!g.alive || !local(g)) return;
      var imp = new T.Vector3(Math.sin(v.yaw) * dir, 0.45, Math.cos(v.yaw) * dir).multiplyScalar(Math.min(9, sp * 0.7));
      if (sp > 4 && !v.traffic) { g.takeDamage(sp * 7, { dir: imp.clone().normalize(), force: Math.min(6, sp * 0.4), from: v.driver, vehicle: true }); v.v *= 0.9; RP.Cam.shake(0.25); RP.Audio.impact && RP.Audio.impact('car', g.pos, 1.5); }
      else { g.pos.x += Math.sign(_a.x || 1) * c * 0.06; g.pos.z -= Math.sign(_a.x || 1) * s * 0.06; }
    });
    // a Halcyon car into the player on foot
    if (v.ai && pl && pl.alive && !pl.vehicle && pl.state !== 'ragdoll' && local(pl) && sp > 4) {
      pl.takeDamage(sp * 3.5, { dir: new T.Vector3(Math.sin(v.yaw) * dir, 0, Math.cos(v.yaw) * dir) });
      if (pl.alive && RP.Player.tumble) RP.Player.tumble(pl, new T.Vector3(Math.sin(v.yaw) * dir * sp * 0.5, 2.5, Math.cos(v.yaw) * dir * sp * 0.5));
      v.v *= 0.7;
    }
    RP.G.civilians.forEach(function (cv) {
      if (!v.traffic && cv.pos.distanceTo(v.pos) < 9 && sp > 3 && cv.scare) cv.scare(v.pos, 4);
      if (!local(cv)) return;
      var sd = Math.sign(_a.x || 1); cv.pos.x += sd * c * (hx - Math.abs(_a.x) + 0.05); cv.pos.z -= sd * s * (hx - Math.abs(_a.x) + 0.05);   // shoved clear, never hurt
    });
  }

  // the driver each frame (called from the player's state machine)
  V.stepDriver = function (p, dt) {
    var v = p.vehicle, I = RP.In;
    var thr = I.move.y, st = -I.move.x, hb = I.down('jump');
    drive(v, dt, thr, st, hb); hitPeople(v);
    if (v.hit > 3) { RP.Cam.shake(Math.min(0.9, v.hit * 0.05)); RP.Audio.impact && RP.Audio.impact('car', v.pos, Math.min(2, v.hit * 0.15)); if (v.hit > 17) p.takeDamage((v.hit - 8) * 1.4, {}); }   // (a big smash hurts; scrapes and knocks don't)
    v.hit = 0;
    // the player rides in the seat
    var c = Math.cos(v.yaw), s = Math.sin(v.yaw), se = v.ty.seat;
    p.pos.set(v.pos.x + se[0] * c + se[2] * s, v.pos.y + se[1] - 0.63 * (p.actor.height / 1.8) * 1.04, v.pos.z - se[0] * s + se[2] * c);   // seat height is where the hips sit (the sitting clip's hips are 0.63 m above its root)
    p.yaw = v.yaw; p.speed = 0; p.vel.set(Math.sin(v.yaw) * v.v, 0, Math.cos(v.yaw) * v.v); p.onGround = true;
    p.noise = Math.abs(v.v) > 2 ? 22 : 8;
    if (I.pressed('enter') || I.pressed('interact')) V.exit(p, true);
  };
  // level of detail by camera distance: 0 the full car, 1 one mesh, 2 not drawn. A full car is some 16,000 triangles: beyond
  // 9 m Low draws only the nearest one so (_one, given up only to one that is clearly nearer)
  var FAR_D = { low: 21, medium: 50, high: 80 }, _one = null;
  function setLod(v, lvl) {
    if (v.lod === lvl) return; v.lod = lvl;
    var g = v.g, far = g.userData.far;
    g.visible = lvl < 2;
    g.children.forEach(function (c) { c.visible = c === far ? lvl === 1 : c === g.userData.shade ? lvl < 2 : lvl === 0; });
  }
  V.update = function (dt) {
    var p = RP.G.player, cam = RP.R.camera, qn = RP.R.qname, farD = FAR_D[qn] || 50;
    var low = qn === 'low', od = 1e9; if (low) { if (_one && (_one.driver === p || V.list.indexOf(_one) < 0)) _one = null; if (_one) od = cam.position.distanceTo(_one.pos) - 2; V.list.forEach(function (v) { var d = v === _one || v.driver === p ? 1e9 : cam.position.distanceTo(v.pos); if (d < od) { od = d; _one = v; } }); }
    var hideD = Math.max(160, ((RP.B && RP.B.range && RP.B.range.civ) || 240) * 1.5);
    for (var i = 0; i < V.list.length; i++) {
      var v = V.list[i];
      var cd = cam.position.distanceTo(v.pos);
      setLod(v, v.driver === p || (cd < farD && (!low || cd < 9 || v === _one)) ? 0 : cd < hideD ? 1 : 2);
      if (v.traffic && RP.Traffic) RP.Traffic.step(v, dt);
      else if (v.ai && !v.driver) stepAI(v, dt);   // (a saloon the player has taken is theirs to drive)
      else if (!v.driver && (Math.abs(v.v) > 0.05 || v.air)) { drive(v, dt, 0, 0, true); hitPeople(v); v.hit = 0; }   // rolls to a stop
      else if (!v.driver && v.ty.water && cd < 200) float(v, dt, 0, 0);   // lies at its berth
      if (v.dead && !v.ty.water) { v.smokeT = (v.smokeT || 0) - dt; if (v.smokeT <= 0) { v.smokeT = 0.14; RP.FX.dust(v.pos.x + Math.sin(v.yaw) * 1.3, v.pos.y + 0.9, v.pos.z + Math.cos(v.yaw) * 1.3, 0, 1, 0, '#2b2b2b', 1, 1.1, 0.8); } }
      var g = v.g; g.position.copy(v.pos); g.rotation.set(v.pitch, v.yaw, v.roll, 'YXZ');
      v.spinA += v.v * dt / (v.ty.wheelR || 1);
      for (var k = 0; k < g.userData.wheels.length; k++) { var w = g.userData.wheels[k]; w.spin.rotation.x = v.spinA; if (w.front) w.piv.rotation.y = v.steer; }
      if (g.userData.wheel) g.userData.wheel.rotation.z = -v.steer * 2.2;
      // lamps on while somebody drives it; the brake lamps when it slows (held a moment, so they don't flicker)
      if (v.lod === 0 && dt > 0) { var sp1 = Math.abs(v.v); if (sp1 < (v.sp0 || 0) - 1.6 * dt - 1e-4) v.brT = 0.22; else v.brT = Math.max(0, (v.brT || 0) - dt); v.sp0 = sp1; RP.Cars.lamps(g, !v.dead && (v.driver || v.traffic || v.ai), !v.dead && v.brT > 0); }
      syncBox(v);
    }
    // prompt
    if (p && p.alive && p.state === 'move' && !RP.HUD.interact) { var nv = V.near(p); V._near = nv; if (nv) RP.HUD.interact = RP.t(nv.ty.water || nv.traffic ? 'Take the {v}' : 'Drive the {v}', { v: RP.t(nv.ty.name) }); } else V._near = null;
    // a driver who was killed or thrown out leaves the car
    V.list.forEach(function (v) { if (v.driver && (v.driver.state !== 'drive' || !v.driver.alive)) { v.driver.vehicle = null; v.driver = null; v.box.see = false; stopEngine(); } });
    engine(p && p.vehicle, dt);
  };
  V.drive = drive; V.hitPeople = hitPeople; V.syncBox = syncBox;
  V.interact = function (p) { if (p.vehicle) return false; var v = V._near || V.near(p); return v ? V.enter(p, v) : false; };

  // the driver's hands on the wheel (called after the actor's pose is made)
  var _hl = new T.Vector3(), _hr = new T.Vector3(), _pl = new T.Vector3();
  V.pose = function (p) {
    var v = p.vehicle, a = p.actor, b = a.bones, w = v.g.userData.wheel; if (!w || !RP.Chars.ikPole) return;
    w.updateMatrixWorld(true);
    _hl.set(0.16, 0.02, 0).applyMatrix4(w.matrixWorld); _hr.set(-0.16, 0.02, 0).applyMatrix4(w.matrixWorld);
    var rq = a.root.quaternion;
    b.upperarm_l.getWorldPosition(_pl).add(_a.set(0.4, -1, 0).applyQuaternion(rq)); RP.Chars.ikPole(b.upperarm_l, b.lowerarm_l, b.hand_l, _hl, _pl, 1);
    // feet to the pedals, knees up (the sitting clip is a chair; a car seat is lower with the legs out in front)
    var vp = v.rpos || v.pos, vy = v.ryaw != null ? v.ryaw : v.yaw;
    var c = Math.cos(vy), sn = Math.sin(vy), se = v.ty.seat, fy = vp.y + (v.ty.water ? 0.36 : 0.26);
    ['l', 'r'].forEach(function (sd, i) {
      var lx = se[0] + (i ? -0.11 : 0.13), lz = se[2] + 0.78;
      _hl.set(vp.x + lx * c + lz * sn, fy, vp.z - lx * sn + lz * c);
      b['thigh_' + sd].getWorldPosition(_pl).add(_a.set(0, 1, 0.6).applyQuaternion(rq));
      RP.Chars.ikPole(b['thigh_' + sd], b['calf_' + sd], b['foot_' + sd], _hl, _pl, 1);
    });
    w.updateMatrixWorld(true); _hl.set(0.16, 0.02, 0).applyMatrix4(w.matrixWorld);
    if (!p.aiming && !(p.hipT > 0)) { b.upperarm_r.getWorldPosition(_pl).add(_a.set(-0.4, -1, 0).applyQuaternion(rq)); RP.Chars.ikPole(b.upperarm_r, b.lowerarm_r, b.hand_r, _hr, _pl, 1); }
  };

  // ------------------------------------------------------------------ engine sound
  var eng = null;
  function startEngine(v) {
    var ctx = RP.Audio && RP.Audio.ctx; if (!ctx || eng) return;
    try {
      var o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      o1.type = 'sawtooth'; o2.type = 'square'; lp.type = 'lowpass'; lp.frequency.value = 500; g.gain.value = 0;
      o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(RP.Audio.sfxBus || ctx.destination); o1.start(); o2.start();
      eng = { o1: o1, o2: o2, lp: lp, g: g, water: !!v.ty.water };
    } catch (e) { eng = null; }
  }
  function stopEngine() { if (!eng) return; try { eng.g.gain.setTargetAtTime(0, RP.Audio.ctx.currentTime, 0.1); var e = eng; setTimeout(function () { try { e.o1.stop(); e.o2.stop(); } catch (x) {} }, 500); } catch (x) {} eng = null; }
  function engine(v, dt) {
    if (!eng || !v) return;
    var ctx = RP.Audio.ctx, sp = Math.abs(v.v), top = v.ty.top;
    // revs rise through four "gears"
    var gr = Math.min(3, Math.floor(sp / top * 4)), inGear = (sp / top * 4) - gr, rev = 0.25 + 0.75 * inGear;
    var f = (eng.water ? 38 : 46) + rev * (eng.water ? 50 : 95) + gr * 6;
    eng.o1.frequency.setTargetAtTime(f, ctx.currentTime, 0.06); eng.o2.frequency.setTargetAtTime(f * 0.5, ctx.currentTime, 0.06);
    eng.lp.frequency.setTargetAtTime(350 + rev * 900 + Math.abs(RP.In.move.y) * 500, ctx.currentTime, 0.08);
    eng.g.gain.setTargetAtTime((0.05 + 0.05 * Math.abs(RP.In.move.y)) * (RP.settings.volume == null ? 1 : RP.settings.volume), ctx.currentTime, 0.1);
  }
})();
