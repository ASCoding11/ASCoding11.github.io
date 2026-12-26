/* Idle Garage Tycoon cars and people: the driving model, and the life of the lot (customer cars, staff, buyers).
   GH.Cars.step(state, stats, input, dt, world) is plain maths (node can run it to time the race courses):
     state { x, z, yaw, vx, vz, steer, yawRate, rpm, gear, braking, slip }; forward is (sin yaw, cos yaw).
     stats come from core.driveStats(uid) (top in m/s before SCALE). input { thr -1..1, steer -1..1 (right +), hand }.
   GH.Cars.Life(world, scene, core) draws what core.S says: each customer car drives in from the road, waits in the
   queue, pulls into its bay, and leaves; mechanics stand at their bays and work; buyers look at display cars. */
(function (root) {
  'use strict';
  var GH = root.GH = root.GH || {};
  var Cars = GH.Cars = {};
  var SCALE = Cars.SCALE = 0.75;   // driveStats top speed -> world speed (the town is small)

  Cars.newState = function (x, z, yaw) { return { x: x, z: z, yaw: yaw || 0, vx: 0, vz: 0, steer: 0, yawRate: 0, rpm: 0, gear: 1, braking: false, slip: 0, impact: 0, roll: 0, pitch: 0, speed: 0 }; };
  Cars.step = function (s, st, inp, dt, world) {
    var fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), rx = -fz, rz = fx;
    var f = s.vx * fx + s.vz * fz, l = s.vx * rx + s.vz * rz;
    var road = !world || world.isRoad(s.x, s.z) || world.onLot(s.x, s.z);
    var top = st.top * SCALE * (road ? 1 : 0.45 + 0.5 * st.off), grip = st.grip * (road ? 1 : 0.8);
    var thr = inp.thr || 0, f0 = f;
    s.braking = false;
    if (thr > 0) {
      if (f < -0.5) { f = Math.min(0, f + st.brake * thr * dt); s.braking = true; }
      else { var k = Math.max(0, 1 - (f / top) * (f / top)); f += st.acc * thr * (0.35 + 0.65 * k) * dt * (f < top ? 1 : 0); }
    } else if (thr < 0) {
      if (f > 0.5) { f = Math.max(0, f + st.brake * thr * dt); s.braking = true; }
      else f = Math.max(-top * 0.3, f + st.acc * 0.6 * thr * dt);
    } else {
      var drag = (1.0 + 0.004 * f * f) * dt; f = Math.abs(f) <= drag ? 0 : f - Math.sign(f) * drag;
    }
    if (f > top) f -= (f - top) * Math.min(1, 2 * dt);
    if (inp.hand) { var hb = st.brake * 0.45 * dt; f = Math.abs(f) <= hb ? 0 : f - Math.sign(f) * hb; s.braking = true; grip *= 0.32; }
    s.steer += ((inp.steer || 0) - s.steer) * Math.min(1, dt * 7);
    var speed = Math.abs(f), maxYaw = 1.75 * st.hand;
    var yr = -s.steer * maxYaw * Math.min(1, speed / 5) / (1 + speed / (st.top * SCALE) * 0.55) * (f >= 0 ? 1 : -1);
    // grip limit: past it the car slides (understeer) instead of turning harder
    var need = Math.abs(f * yr), lim = grip * 15;
    if (need > lim && !inp.hand) yr *= lim / need;
    s.yawRate = yr; s.yaw += yr * dt;
    l *= Math.exp(-grip * 9 * dt);
    if (inp.hand) l -= f * yr * 0.35 * dt * 4;
    s.slip = Math.abs(l);
    fx = Math.sin(s.yaw); fz = Math.cos(s.yaw); rx = -fz; rz = fx;
    s.vx = fx * f + rx * l; s.vz = fz * f + rz * l;
    s.x += s.vx * dt; s.z += s.vz * dt;
    s.impact = 0;
    if (world) {   // three circles along the car
      var len = st.len || 4.4, r = (st.wid || 1.9) / 2 + 0.05;
      for (var i = -1; i <= 1; i++) {
        var o = i * (len / 2 - r) * 0.95, px = s.x + fx * o, pz = s.z + fz * o;
        var c = world.collide(px, pz, r, s.extra);
        if (c.hit) {
          s.x += c.x - px; s.z += c.z - pz;
          var vn = s.vx * c.nx + s.vz * c.nz;
          if (vn < 0) { s.vx -= c.nx * vn * 1.25; s.vz -= c.nz * vn * 1.25; s.impact = Math.max(s.impact, -vn); s.vx *= 0.9; s.vz *= 0.9; }
        }
      }
    }
    s.speed = s.vx * fx + s.vz * fz;
    // engine: five gears over the top speed
    var tf = Math.min(0.999, Math.abs(s.speed) / (st.top * SCALE));
    s.gear = 1 + Math.floor(tf * 5); s.rpm = 0.22 + 0.78 * ((tf * 5) % 1) * (0.6 + 0.4 * Math.abs(thr));
    if (Math.abs(s.speed) < 0.5) s.rpm = 0.18 + 0.4 * Math.abs(thr);
    // body roll and pitch for the look
    s.roll += ((-s.speed * yr * 0.012) - s.roll) * Math.min(1, dt * 6);
    s.pitch += (((s.speed - f0) / Math.max(dt, 1e-3) * -0.004) - s.pitch) * Math.min(1, dt * 5);
    s.roll = Math.max(-0.1, Math.min(0.1, s.roll)); s.pitch = Math.max(-0.06, Math.min(0.06, s.pitch));
    return s;
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = Cars; return; }

  // ======================================================================================================
  // The life of the lot (browser only)
  var D = GH.DATA, M = GH.models;
  // Cars keep to the right: in on x 28, out on x 24, and a lane each way between the waiting rows and in front of the bays.
  var ENTRY = [{ x: 64, z: 45 }, { x: 28, z: 45 }], LANE = 1.4, TOBAY = -19.2, FROMBAY = -16.8, GAP = 5.4;
  // A big business serves more cars a second than the lanes can carry. Past ROLL moving cars (or when one is stuck) a car
  // pops out where it is and in again where it is going, instead of driving through the others.
  var ROLL = 10;
  Cars.Life = function (world, scene, core) {
    var L = world.L, LF = {}, vis = {}, leaving = [], people = {}, disp = {}, gal = {}, restoCar = null, restoKey = '', studio = null;
    var root = new THREE.Group(); scene.add(root);
    LF.root = root;

    // ---- customer cars
    function routeTo(v, to, from) {
      var p = [], x = v.x, z = v.z;
      if (from === 'road') p = v.path.length && z < 44 ? [] : ENTRY.slice();   // (already round the corner)
      else if (from === 'queue') {
        // the front row drives straight across to the bays (not from x 18.8: your own car stands there); the back row reverses out
        if (to.kind === 'bay' && Math.abs(z + 8) < 1.5 && x < 16) { v.path = [{ x: x, z: TOBAY }, { x: to.x, z: TOBAY }, { x: to.x, z: to.z }]; v.face = to.face; return; }
        p.push({ x: x, z: LANE, back: Math.abs(z) > 4 });
      }
      else if (from === 'bay') p.push({ x: x, z: FROMBAY, back: true });
      if (to.kind === 'queue') { if (from === 'road') p.push({ x: 28, z: -LANE }); p.push({ x: to.x, z: -LANE }, { x: to.x, z: to.z }); }
      else if (to.kind === 'bay') { if (from !== 'bay') { if (from === 'queue') p.push({ x: 28, z: LANE }); p.push({ x: 28, z: TOBAY }); } p.push({ x: to.x, z: TOBAY }, { x: to.x, z: to.z }); }
      else if (to.kind === 'exit') { if (from === 'way') p.push(z > -14 ? { x: 24, z: Math.max(z, LANE) } : { x: x, z: FROMBAY }); if (z <= -14 || from !== 'way') p.push({ x: 24, z: FROMBAY }); p.push({ x: 24, z: 51 }, { x: -280, z: 51 }); }
      v.path = p; v.face = to.face;
    }
    function targetOf(c, qi) {
      if (c.st === 'arrive' || c.st === 'wait') { var q = L.QUEUE[Math.min(qi, L.QUEUE.length - 1)]; return { kind: 'queue', x: q.x, z: q.z, face: q.z < 0 ? Math.PI : 0, key: 'q' + qi }; }
      if (c.st === 'bay' || c.st === 'pay') { var b = L.BAYS[c.bay] || L.BAYS[0]; return { kind: 'bay', x: b.x, z: b.z, face: Math.PI, key: 'b' + c.bay }; }
      return { kind: 'exit', key: 'x' };
    }
    // the car in front (within GAP metres, on the way this one is going), or null
    function ahead(v, ux, uz, all) {
      var best = null, bd = GAP;
      for (var i = 0; i < all.length; i++) {
        var u = all[i]; if (u === v || u.hop) continue;
        var rx = u.x - v.x, rz = u.z - v.z, a = rx * ux + rz * uz;
        var turn = Math.abs(Math.sin(u.yaw) * uz - Math.cos(u.yaw) * ux);   // 0 the same way, 1 right across: a crossing car takes up its length
        if (a < 0.4 || a > bd || Math.abs(rx * uz - rz * ux) > 1.95 + turn * 1.2) continue;
        if (u.yields === v && u.id < v.id) continue;   // both waiting for each other: the one that came first goes
        bd = a; best = u;
      }
      return best && { u: best, d: bd };
    }
    function pop(v) { if (!v.hop) v.hop = { out: true, k: 1 }; v.path = []; }
    function popping(v, dt, cars) {   // true while it is on its way in or out
      var h = v.hop; if (!h) return false; if (v.gone) return true;
      if (h.out) { h.k = Math.max(0, h.k - dt / 0.2); if (h.k <= 0) { h.out = false; if (v.where === 'exit') { v.gone = true; v.g.visible = false; return true; } placeAt(v, v.dest); } }
      else if (h.k > 0 || !cars.some(function (u) { return u !== v && !(u.hop && u.hop.k <= 0) && Math.abs(u.x - v.x) < 2.2 && Math.abs(u.z - v.z) < 4.8; })) h.k = Math.min(1, h.k + dt / 0.25);
      var s = Math.max(0.001, h.k); v.g.scale.set(s, s, s); v.g.visible = h.k > 0; v.g.position.set(v.x, (v.lift || 0) + world.stand(v, v.x, v.z), v.z); v.g.rotation.y = v.yaw;
      if (!h.out && h.k >= 1) v.hop = null;
      return true;
    }
    function placeAt(v, t) { v.x = t.x; v.z = t.z; v.yaw = t.face || 0; v.path = []; v.where = t.kind; v.key = t.key || ''; v.dest = t; }
    // send a car to its next place: driving, or popping over when the lanes are full or it never got to the last one
    function go(v, t, rolling) {
      var from = v.path.length && v.where === 'bay' ? 'way' : v.where;   // (paid before it got there: it turns round where it is)
      v.where = t.kind; v.dest = t;
      if (v.hop || rolling >= ROLL) { if (v.hop && !v.hop.out) v.hop.out = true; pop(v); return; }
      v.path = v.path.length && from !== 'road' ? [] : v.path; routeTo(v, t, from);
    }
    LF.sync = function (dt, first) {
      var S = core.S, seen = {}, taken = {};
      // a waiting car keeps its space until a bay is free; a new one takes the first empty space
      S.cust.forEach(function (c) { var w = vis[c.id]; if (w && w.slot != null) { if (c.st === 'arrive' || c.st === 'wait') taken[w.slot] = 1; else w.slot = null; } });
      function slotFor(v) { if (v && v.slot != null) return v.slot; for (var i = 0; i < L.QUEUE.length - 1 && taken[i]; i++); taken[i] = 1; if (v) v.slot = i; return i; }
      var cars = leaving.slice(), rolling = 0; for (var id in vis) cars.push(vis[id]);
      cars.forEach(function (v) { if (v.path.length && !v.hop) rolling++; });
      S.cust.forEach(function (c) {
        seen[c.id] = 1;
        var waits = c.st === 'arrive' || c.st === 'wait', v = vis[c.id], qi = waits ? slotFor(v) : 0, t = targetOf(c, qi);
        if (!v) {
          v = vis[c.id] = { id: c.id, g: M.car(c.model, {}, { colour: c.col }), x: 0, z: 0, yaw: 0, path: [], key: '', where: 'road', spin: 0, sp: 0, slot: waits ? qi : null };
          root.add(v.g);
          if (first || c.st !== 'arrive') placeAt(v, t.kind === 'exit' ? { x: 24, z: FROMBAY, kind: 'bay' } : t);
          else {
            v.x = ENTRY[0].x; v.z = ENTRY[0].z; v.yaw = -Math.PI / 2; v.where = 'road';
            if (rolling >= ROLL || cars.some(function (u) { return Math.abs(u.x - v.x) < GAP && Math.abs(u.z - v.z) < 2; })) { placeAt(v, t); v.hop = { out: false, k: 0 }; v.g.visible = false; } else rolling++;
          }
          cars.push(v);
          if (c.vip) { var tag = M.sign('vip', 256, 96, function (x, w, h) { M.rr(x, 6, 6, w - 12, h - 12, 20); x.fillStyle = '#d8b04a'; x.fill(); x.fillStyle = '#1d2b44'; x.font = '900 52px Nunito, system-ui'; x.textAlign = 'center'; x.fillText('VIP', w / 2, 66); }); tag.scale.set(1.6, 0.6, 1); tag.position.y = 2.6; v.g.add(tag); }
          if (c.lucky) { var word = window.BackRoomLang ? BackRoomLang.t('LUCKY') : 'LUCKY', lt = M.sign('lucky ' + word, 320, 110, function (x, w, h) { M.rr(x, 6, 6, w - 12, h - 12, 26); var g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#ffb31f'); g.addColorStop(0.5, '#fff27a'); g.addColorStop(1, '#ffb31f'); x.fillStyle = g; x.fill(); x.lineWidth = 6; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#8a3a00'; x.font = '900 56px Nunito, system-ui'; x.textAlign = 'center'; x.fillText('★ ' + word + ' ★', w / 2, 74, w - 30); }); lt.scale.set(2.4, 0.82, 1); lt.position.y = c.vip ? 3.3 : 2.7; v.g.add(lt); v.luckyTag = lt; }
        }
        if (t.key !== v.key) { v.key = t.key; go(v, t, rolling); if (v.path.length && !v.hop) rolling++; }
        v.c = c;
      });
      for (id in vis) if (!seen[id]) { var v = vis[id]; if (v.where !== 'exit') go(v, { kind: 'exit' }, rolling); leaving.push(v); delete vis[id]; }
      function move(v) {
        v.yields = null;
        if (popping(v, dt, cars)) return;
        if (v.path.length) {
          var p = v.path[0], dx = p.x - v.x, dz = p.z - v.z, d = Math.sqrt(dx * dx + dz * dz);
          var rest = d; for (var i = 1; i < v.path.length; i++) rest += Math.hypot(v.path[i].x - v.path[i - 1].x, v.path[i].z - v.path[i - 1].z);
          var want = v.where === 'exit' ? (v.z > 40 ? 20 : 13) : Math.max(7, Math.min(22, rest / 3));
          if (v.path.length === 1 && v.where !== 'exit') want = Math.min(want, 2 + d * 1.5);
          // keep a car's length behind the one in front; stuck for a few seconds, pop over (so the lanes never lock up)
          if (d > 0.05) {
            var f = ahead(v, dx / d, dz / d, cars);
            if (f) { v.yields = f.u; want = Math.min(want, Math.max(0, (f.d - 4.9) * 4)); if (want < 1 && (v.stuck = (v.stuck || 0) + dt) > 2.5) { v.stuck = 0; pop(v); return; } if (want < v.sp) v.sp = Math.max(want, v.sp - 40 * dt); }
            else v.stuck = 0;
          }
          v.sp += (want - v.sp) * Math.min(1, dt * 3);
          // give way to your car if it is parked (or stopped) in the way; after a few seconds squeeze past
          var B = LF.block;
          if (B && d > 0.05) { var ax = v.x + dx / d * 3.2, az = v.z + dz / d * 3.2; if (Math.hypot(ax - B.x, az - B.z) < 2.6 && (v.blocked = (v.blocked || 0) + dt) < 3) { v.sp = 0; } else if (Math.hypot(ax - B.x, az - B.z) >= 2.6) v.blocked = 0; }
          var step = Math.min(d, v.sp * dt);
          if (d > 0.05) { var ty = Math.atan2(dx, dz) + (p.back ? Math.PI : 0), dy = ty - v.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; v.yaw += dy * Math.min(1, dt * 7) * Math.min(1, v.sp / 3); v.x += dx / d * step; v.z += dz / d * step; v.spin = p.back ? -step : step; v.steer = Math.max(-1, Math.min(1, dy)); }
          if (d - step < 0.05) v.path.shift();
        } else {
          v.sp = 0; v.spin = 0; v.steer = 0;
          if (v.dest && v.dest.face != null) { var dy2 = v.dest.face - v.yaw; while (dy2 > Math.PI) dy2 -= Math.PI * 2; while (dy2 < -Math.PI) dy2 += Math.PI * 2; v.yaw += dy2 * Math.min(1, dt * 4); }
        }
        v.g.position.set(v.x, (v.lift || 0) + world.stand(v, v.x, v.z, dt), v.z); v.g.rotation.y = v.yaw;
        M.animateCar(v.g, v.spin, v.steer || 0, 0, 0, v.path.length && v.sp < 3);
      }
      for (id in vis) move(vis[id]);
      for (id in vis) { var lv = vis[id]; if (lv.c && lv.c.lucky && Math.random() < dt * 6) world.sparkle(lv.x + (Math.random() - 0.5) * 2, 1.4, lv.z + (Math.random() - 0.5) * 2, 1, [0xffd21f, 0xfff27a, 0xffffff], 0.4); if (lv.luckyTag) lv.luckyTag.position.y = (lv.c.vip ? 3.3 : 2.7) + Math.abs(Math.sin(Date.now() / 250)) * 0.2; }
      leaving = leaving.filter(function (v) { move(v); if (v.gone || (!v.path.length && !v.hop)) { root.remove(v.g); return false; } return true; });
      // the lift raises the car in bay 0 while it's worked
      var b0 = core.bayList()[0];
      for (id in vis) { var vv = vis[id], target = core.has('lift') && vv.c && vv.c.st === 'bay' && vv.c.bay === 0 && !vv.path.length && vv.c.work > 0 ? 0.7 : 0; vv.lift = (vv.lift || 0) + (target - (vv.lift || 0)) * Math.min(1, dt * 2); }
      void b0;
    };
    LF.arrived = function (bay) { for (var id in vis) { var v = vis[id]; if (v.c && v.c.st === 'bay' && v.c.bay === bay) return !v.path.length && !v.hop; } return false; };
    LF.carCircles = function () { var out = []; for (var id in vis) { var v = vis[id]; if (v.hop) continue; out.push({ x: v.x + Math.sin(v.yaw) * 1.1, z: v.z + Math.cos(v.yaw) * 1.1, r: 1.0 }, { x: v.x - Math.sin(v.yaw) * 1.1, z: v.z - Math.cos(v.yaw) * 1.1, r: 1.0 }); } return out; };
    LF.carOf = function (custId) { return vis[custId]; };

    // ---- people
    function person(key, kind, seed) {
      var p = people[key];
      if (!p) { p = people[key] = { g: M.person(kind, seed), x: 0, z: 0, yaw: 0, ph: Math.random() * 6, tx: null, tz: null, work: false, born: true }; root.add(p.g); }
      p.used = true; return p;
    }
    // People ease up to walking speed and slow as they arrive, turn smoothly instead of snapping round, and pop in
    // with a little overshoot when they are hired or walk on to the lot.
    function walkTo(p, x, z, dt, faceX, faceZ) {
      if (p.born) { p.x = x; p.z = z; p.born = false; p.grow = 0; p.face = p.yaw; world.puff(x, 0.4, z, 6, 0xffffff, 1.2); }
      var dx = x - p.x, dz = z - p.z, d = Math.sqrt(dx * dx + dz * dz), top = 3.6, want = d > 0.1 ? Math.min(top, 0.9 + d * 2.2) : 0;
      p.sp = (p.sp || 0) + (want - (p.sp || 0)) * Math.min(1, dt * 7);
      if (d > 0.1) { var st = Math.min(d, p.sp * dt); p.x += dx / d * st; p.z += dz / d * st; p.yaw = Math.atan2(dx, dz); p.moving = 1; }
      else { p.sp = 0; p.moving = Math.max(0, (p.moving || 0) - dt * 4); if (faceX != null) p.yaw = Math.atan2(faceX - p.x, faceZ - p.z); }
    }
    function draw(p, dt) {
      var going = p.moving > 0.5 ? Math.min(1, (p.sp || 0) / 3) : 0;
      p.amt = (p.amt || 0) + (going - (p.amt || 0)) * Math.min(1, dt * 9);
      p.ph += dt * (p.amt > 0.1 ? 3 + 6.2 * p.amt : p.work ? 6 : 2);
      if (p.face == null) p.face = p.yaw;
      var dy = p.yaw - p.face; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; p.face += dy * Math.min(1, dt * 11);
      p.g.position.set(p.x, 0, p.z); p.g.rotation.y = p.face;
      M.animatePerson(p.g, p.ph, p.amt, p.work && p.amt < 0.2);
      M.posePerson(p.g, p.moving > 0.5 ? null : p.pose, p.ph); p.g.position.y += world.stand(p, p.x, p.z, dt);
      var k = 1;
      if (p.grow != null && p.grow < 1) { p.grow = Math.min(1, p.grow + dt / 0.38); var e = p.grow - 1; k = 1 + 2.7 * e * e * e + 1.7 * e * e; }   // ease out, with a small overshoot
      if (p.pop > 0) { p.pop -= dt; k *= 1 + Math.sin(Math.max(0, p.pop) / 0.45 * Math.PI) * 0.35; }
      p.g.scale.set(k, k, k);
    }
    // a helper goes about their work (walking to x, z), unless they are slacking: then they nap, play on their phone,
    // lean on something, or once there is a break room, sit on its bench. p.hk is the helper's key in core.
    var slackers = {}, benchN = 0, valetJob = null, foremanTo = null;
    function helper(p, key, x, z, dt, fx, fz) {
      p.hk = key; var s = slackers[key];
      if (!s) { p.pose = null; p.slk = false; walkTo(p, x, z, dt, fx, fz); return true; }
      // a break: helpers close to the break room go and sit on its bench; the rest have a coffee where they are
      if (!p.slk) { p.slk = true; p.bench = !!L.BREAK && Math.hypot(p.x - L.BREAK.x, p.z - L.BREAK.z) < 16; }
      if (s.kind === 'break' && !p.bench) { walkTo(p, p.x, p.z, dt); p.pose = 'coffee'; p.work = false; return false; }
      if (s.kind === 'break' && L.BREAK) {
        var n = benchN++, bx = L.BREAK.x - 0.6 + (n % 3) * 0.6, bz = L.BREAK.z + (n >= 3 ? 1.6 : 0);
        walkTo(p, bx, bz, dt, bx, bz + 5); p.pose = n >= 3 ? 'nap' : 'sit';
      } else { walkTo(p, p.x, p.z, dt); p.pose = s.kind; }
      p.work = false; return false;
    }
    LF.people = function (dt) {
      var S = core.S, k;
      for (k in people) people[k].used = false;
      slackers = {}; benchN = 0; core.slackers().forEach(function (x) { slackers[x.key] = x; });
      // the cashier behind the register, ringing it up while there is money in it
      for (var ci = 0, nh = core.staffCount('cashier'); ci < nh; ci++) { var cp = person('c' + ci, 'cashier'); if (helper(cp, 'cashier:' + ci, L.REG.x - 0.8 + ci * 1.6, L.REG.z - 1.3, dt, L.REG.x - 0.8 + ci * 1.6, L.REG.z + 4)) cp.work = S.till > 0 && cp.moving < 0.5; }
      // the valet waits on the cars' lane and runs to each bay as a waiting car is brought in
      if (valetJob && (valetJob.t -= dt) <= 0) valetJob = null;
      for (ci = 0, nh = core.staffCount('valet'); ci < nh; ci++) {   // (past three, the Extra Hands stand a step back from the others)
        var vp = person('va' + ci, 'valet'), vb = valetJob && ci === 0 ? L.BAYS[valetJob.bay] : null, vx = -4 + (ci % 3) * 9 + (ci > 2 ? 2 : 0), vz = ci > 2 ? -14 : -15.5;
        if (helper(vp, 'valet:' + ci, vb ? vb.x - 2.4 : vx, vb ? vb.z + 5.5 : vz, dt, vb ? vb.x : vx, vb ? vb.z : -30)) vp.work = false;
      }
      // the detailer polishes the car that just finished, then waits by the front of the bays
      for (ci = 0, nh = core.staffCount('detailer'); ci < nh; ci++) {
        var dp = person('d' + ci, 'detailer'), busy = core.detailBusy(ci) > 0 && dp.bay != null ? L.BAYS[dp.bay] : null, dx0 = -22 + (ci % 3) * 14 + (ci > 2 ? 2.4 : 0);
        if (helper(dp, 'detailer:' + ci, busy ? busy.x + 1.8 : dx0, busy ? busy.z + 2.6 : -15.5, dt, busy ? busy.x : dx0, busy ? busy.z : -30)) dp.work = !!busy && dp.moving < 0.5;
      }
      // the foreman walks to whoever is slacking, or to the upgrade they just bought, or patrols the bays
      if (core.staffCount('foreman') > 0) {
        var fp = person('fo0', 'foreman'), fs = null;
        for (k in slackers) { var sp = people[pkey(k)]; if (sp && sp.hk === k) { fs = sp; break; } }
        if (foremanTo && (foremanTo.t -= dt) <= 0) foremanTo = null;
        if (!fs && !foremanTo && (fp.tx == null || Math.hypot(fp.tx - fp.x, fp.tz - fp.z) < 0.3)) { var nb = core.bays(), bb = L.BAYS[Math.floor(Math.random() * nb)]; fp.tx = bb.x + 3.2; fp.tz = bb.z + 6; }
        var ft = fs ? { x: fs.x + 1.2, z: fs.z + 1.2 } : foremanTo || { x: fp.tx, z: fp.tz };
        fp.hk = 'foreman:0'; fp.pose = null; walkTo(fp, ft.x, ft.z, dt, fs ? fs.x : ft.x, fs ? fs.z : ft.z - 4); fp.work = !!foremanTo && fp.moving < 0.5;
      }
      // more foremen (Extra Hands) walk the bays
      for (ci = 1, nh = core.staffCount('foreman'); ci < nh; ci++) {
        var f2 = person('fo' + ci, 'foreman'); if (f2.tx == null || Math.hypot(f2.tx - f2.x, f2.tz - f2.z) < 0.3) { var b2 = L.BAYS[Math.floor(Math.random() * core.bays())]; f2.tx = b2.x - 3 + ci; f2.tz = b2.z + 7 + ci; }
        f2.pose = null; walkTo(f2, f2.tx, f2.tz, dt); f2.work = false;
      }
      // mechanics at their bays
      var bl = core.bayList();
      bl.forEach(function (b) {
        if (!b.staffed) return;
        var p = person('m' + b.i, 'mechanic'), bay = L.BAYS[b.i], working = !!(b.cust && b.cust.t > 1.2 && LF.arrived(b.i));
        var side = b.cust ? (b.cust.job === 'tire' ? -1.6 : 1.6) : 2.6;
        if (helper(p, 'mechanic:' + b.i, bay.x + side, bay.z + (working ? 1.4 : 4.5), dt, bay.x, bay.z)) p.work = working && p.moving < 0.5;
      });
      // assistants (mechanics past the number of bays, core.mechAssist) work the other side of a bay
      for (ci = 0, nh = core.staffCount('mechanic') - bl.length; ci < nh; ci++) {
        var ab = bl[ci % bl.length], a0 = L.BAYS[ab.i], ap = person('ma' + ci, 'mechanic'), aw = !!(ab.cust && ab.cust.t > 1.2 && LF.arrived(ab.i));
        ap.pose = null; walkTo(ap, a0.x + (ab.cust && ab.cust.job === 'tire' ? 1.6 : -1.6), a0.z + (aw ? 0.6 : 5.5), dt, a0.x, a0.z); ap.work = aw && ap.moving < 0.5;
      }
      // salespeople by the desk, or with a buyer
      var deals = S.buyers.filter(function (b) { return b.st === 'deal'; });
      for (var i = 0, ns = core.staffCount('sales'); i < ns; i++) {
        var p = person('s' + i, 'sales'), b = deals[i], spot = b ? dispSpot(b.uid) : null;
        var ok = spot ? helper(p, 'sales:' + i, spot.x + 2.2, spot.z + 2, dt, spot.x, spot.z) : helper(p, 'sales:' + i, L.DESK.x - 2 + i * 1.5, L.DESK.z + 1.4, dt, L.DESK.x, L.DESK.z + 6);
        if (ok) p.work = !!spot && p.moving < 0.5;
      }
      // buyers by the cars they like
      S.buyers.forEach(function (b) {
        var spot = dispSpot(b.uid); if (!spot) return;
        var p = person('b' + b.id, 'buyer', b.id); walkTo(p, spot.x - 2.4, spot.z + 2.2, dt, spot.x, spot.z); p.work = false;
        p.buyer = b.id; p.ready = b.t >= 2;
      });
      // restorers round the restoration car
      if (core.has('resto')) for (i = 0, ns = core.staffCount('restorer'); i < ns; i++) { var r = person('r' + i, 'restorer'), a = i / 4 * Math.PI * 2 + (i > 3 ? 1.4 : 0.6); if (helper(r, 'restorer:' + i, L.RESTO.x + Math.cos(a) * 3, L.RESTO.z + Math.sin(a) * 3.4, dt, L.RESTO.x, L.RESTO.z)) r.work = !!S.resto && !core.restoreReady() && r.moving < 0.5; }
      if (core.has('parts')) for (i = 0, ns = core.staffCount('factory'); i < ns; i++) { var f = person('f' + i, 'factory'); walkTo(f, -150 - 12 + i * 4, -10 + 12.5, dt, -150 - 12 + i * 4, -10); f.work = true; }
      // gallery visitors
      var nGal = core.allCars().filter(function (c) { return c.gal; }).length;
      for (i = 0; i < Math.min(5, nGal); i++) {
        var v = person('v' + i, 'visitor', i * 37 + 5);
        if (v.tx == null || Math.hypot(v.tx - v.x, v.tz - v.z) < 0.2) { var gs = L.GAL[Math.floor(Math.random() * Math.min(6, nGal))]; v.tx = gs.x + (Math.random() - 0.5) * 5; v.tz = gs.z + 2.8; v.wait = 2 + Math.random() * 4; }
        if ((v.wait -= dt) <= 0) walkTo(v, v.tx, v.tz, dt); else walkTo(v, v.x, v.z, dt);
      }
      for (k in people) { var q = people[k]; if (!q.used) { q.out = (q.out == null ? 0.2 : q.out) - dt; if (q.out <= 0) { world.puff(q.x, 0.4, q.z, 4, 0xffffff, 1); M.drop(q.g); delete people[k]; } else { var qs = q.out / 0.2; q.g.scale.set(qs, qs, qs); } } else { q.out = null; draw(q, dt); } }
    };
    function pkey(hk) { var q = hk.split(':'), m = { mechanic: 'm', sales: 's', restorer: 'r', factory: 'f', cashier: 'c', valet: 'va', detailer: 'd', foreman: 'fo' }; return (m[q[0]] || q[0]) + q[1]; }
    // where a helper stands now ({ x, z } or null), by their key in core ('mechanic:0')
    LF.helperAt = function (hk) { var p = people[pkey(hk)]; return p && p.hk === hk ? p : null; };
    LF.pop = function (hk) { var p = LF.helperAt(hk); if (p) { p.pop = 0.45; p.pose = null; } };
    LF.valetGo = function (bay) { valetJob = { bay: bay, t: 2.6 }; };
    LF.detailGo = function (i, bay) { var p = people['d' + i]; if (p) p.bay = bay; };
    LF.foremanGo = function (x, z) { foremanTo = { x: x, z: z, t: 3 }; };
    LF.buyerNear = function (x, z, r) {
      var best = null, bd = r * r;
      for (var k in people) { var p = people[k]; if (p.buyer == null) continue; var d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (d < bd) { bd = d; best = p; } }
      return best;
    };
    LF.peopleCircles = function () { var out = []; for (var k in people) out.push({ x: people[k].x, z: people[k].z, r: 0.35 }); return out; };

    // ---- display, gallery and restoration cars
    function dispSpot(uid) { var i = core.S.stock.findIndex(function (c) { return c.uid === uid; }); return i >= 0 && i < core.displays() ? L.DISP[i] : null; }
    LF.dispSpot = dispSpot;
    function keyOf(c) { return c.uid + ':' + c.id + ':' + JSON.stringify(c.c); }
    LF.statics = function (t) {
      var S = core.S, want = {};
      S.stock.slice(0, core.displays()).forEach(function (c, i) {
        var k = 'd' + i + keyOf(c); want[k] = 1;
        if (!disp[k]) { var g = M.car(c.id, c.c); var p = L.DISP[i]; g.position.set(p.x, i >= 10 ? 0.27 : i >= 2 && i < 6 ? 0.3 : world.floorAt(p.x, p.z) || 0.12, p.z); g.rotation.y = i < 2 || i >= 6 ? 0.35 : -0.35; root.add(g); disp[k] = g; world.puff(p.x, 0.5, p.z, 8, 0xffffff, 3); }
      });
      var shown = core.onShow(); world.galLight(Math.min(6, shown.length));
      shown.forEach(function (c, i) {
        var k = 'g' + i + keyOf(c); want[k] = 1;
        if (!disp[k]) { var g = M.car(c.id, c.c); var p = L.GAL[i]; g.position.set(p.x, (p.y || 0) + 0.3, p.z); g.rotation.y = p.yaw != null ? p.yaw : 0.5; root.add(g); disp[k] = g; }
      });
      for (var k in disp) if (!want[k]) { root.remove(disp[k]); delete disp[k]; }
      for (k in disp) if (k[0] === 'g' && +k.split(':')[0].slice(1) < 6) disp[k].rotation.y = 0.5 + Math.sin(t * 0.3 + k.length) * 0.4;
      // the car being restored: its look follows the stage
      var r = S.resto, rk = r ? r.uid + ':' + r.stage : '';
      if (rk !== restoKey) {
        if (restoCar) root.remove(restoCar);
        restoCar = null; restoKey = rk;
        if (r) {
          var st = r.stage, cols = ['#6e5640', '#9a6a46', '#a8aeb4', '#a8aeb4'], looks = { finish: st < 4 ? 2 : 0, wheels: st >= 3 ? 1 : 0 };
          restoCar = M.car(r.id, looks, st < 4 ? { colour: cols[st] } : {});
          restoCar.userData.noFar = true;   // (its flat tyres and lean are set on the parts)
          if (st < 3) restoCar.userData.wheels.forEach(function (w) { w.spin.scale.set(1, 0.82, 0.82); w.spin.position.y = -0.05; });
          if (st === 0) restoCar.userData.body.rotation.z = 0.04;
          restoCar.position.set(L.RESTO.x, world.floorAt(L.RESTO.x, L.RESTO.z) || 0.12, L.RESTO.z); restoCar.rotation.y = 0.2; root.add(restoCar);
          world.puff(L.RESTO.x, 0.8, L.RESTO.z, st ? 14 : 4, st === 4 ? 0xff7a1a : 0xffffff, 4);
        }
      }
      if (studio) studio.rotation.y = t * 0.4;
    };
    var studioKey = '';
    LF.studioCar = function (c) {   // (asked twice a second while the menu is open: the same car stays)
      var k = c ? c.uid + JSON.stringify(c.c) : ''; if (k === studioKey) return; studioKey = k;
      if (studio) { root.remove(studio); studio = null; }
      if (!c) return;
      studio = M.car(c.id, c.c); studio.position.set(L.STUDIO.x, 0.32, L.STUDIO.z); root.add(studio);
    };
    LF.update = function (dt, t, first) { LF.sync(dt, first); LF.people(dt); LF.statics(t); };
    return LF;
  };
})(typeof window !== 'undefined' ? window : globalThis);
