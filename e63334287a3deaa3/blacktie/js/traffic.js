/*
 * Traffic (RP.Traffic): bystanders' cars driving both ways along the coast road (RP.map.driveLine), keeping right.
 *   - They follow their lane by steering at a point ahead, slow for bends, and brake for anything in the lane ahead
 *     (you, other cars, guards, bystanders), with a toot of the horn when you stand in their way.
 *   - Cars appear and leave out of sight in a window around the player (how many depends on the quality preset). Where their
 *     road ends in view (mission 3 begins beside its western end) they pull over at the kerb, one behind the other, and wait.
 *   - F by a slow or stopped one pulls the driver out: they run off (unhurt, like every bystander) and the car is yours.
 *   - Shooting a car, ramming it, or a fight nearby (alert 3+) makes the driver pull over to the edge of the road, get out
 *     and run along it, so that the road stays open.
 * Traffic runs on the 7 m coast road only, not down the bowl town's narrow street.
 * Drivers are ordinary bystander actors seated with the player's driving pose (RP.Vehicles.pose). Missions turn
 * traffic on with `traffic: true` (free roam and the coast-road chase).
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W;
  var TR = RP.Traffic = { list: [], on: false };
  var COUNT = { low: 4, medium: 7, high: 10 }, LANE = 1.65, EDGE = 1.6, WINDOW = 260, END = 26, ROOM = 8;   // (LANE: metres from the middle of the road; EDGE: how many times that when it pulls over; END: how far before the end of the road the first one stops, ROOM: from one to the next)
  var line = null, cum = null;
  var TYPES = ['city', 'city', 'berlina', 'spider'];
  var COLS = { city: ['#c8402f', '#e9e2cf', '#7fb2c4', '#e2b23a', '#3d6b4f', '#2d3f6b', '#9b9ea3'], berlina: ['#6b6e72', '#d9d4c6', '#4d5a50', '#7a3b2e', '#8a8f93'],   // (black ones are Halcyon's)
    spider: ['#8f1d22', '#1c2a3f', '#d9d4c6', '#1d1d1f'] };

  function prep() {
    line = RP.map && RP.map.driveLine;
    if (!line || line.length < 2) { line = null; return false; }
    cum = [0];
    for (var i = 1; i < line.length; i++) cum.push(cum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    // traffic keeps to the coast road itself (7 m); the bowl town's narrow hairpin street is left to the player
    var last = line.length - 1; while (last > 1 && (line[last][3] || 7) < 7) last--;
    TR.len = cum[last];
    return true;
  }
  // the line at arc length s: point, road height and heading (toward increasing s)
  function at(s, out) {
    s = M.clamp(s, 0, TR.len);
    var lo = 0, hi = cum.length - 1;
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid; }
    var a = line[lo], b = line[hi], t = (s - cum[lo]) / Math.max(1e-6, cum[hi] - cum[lo]);
    out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t;
    out.y = a[2] != null && b[2] != null ? a[2] + (b[2] - a[2]) * t : null;
    out.w = (t < 0.5 ? a[3] : b[3]) || 7;
    out.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
    return out;
  }
  // arc length of the closest point on the line to (x, z), searching segments i0..i1
  function sOf(x, z, i0, i1) {
    var best = 0, bd = 1e18;
    i0 = Math.max(0, i0 || 0); i1 = Math.min(line.length - 2, i1 == null ? line.length - 2 : i1);
    for (var i = i0; i <= i1; i++) {
      var a = line[i], b = line[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
      var t = l2 > 0 ? M.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1) : 0;
      var px = a[0] + dx * t - x, pz = a[1] + dz * t - z, d = px * px + pz * pz;
      if (d < bd) { bd = d; best = cum[i] + t * Math.sqrt(l2); }
    }
    return best;
  }
  function segOf(s) { var lo = 0, hi = cum.length - 1; while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid; } return lo; }
  // the lane: right of the direction of travel (right of a heading h is (-cos h, sin h))
  var _p = {}, _q = {};
  function lanePoint(s, dir, out, side) {
    at(s, out); var h = out.yaw + (dir < 0 ? Math.PI : 0), k = LANE * (out.w / 7) * (side == null ? 1 : side);
    out.x += -Math.cos(h) * k; out.z += Math.sin(h) * k; out.h = h;
    return out;
  }
  function visible(x, y, z) {
    var cam = RP.R.camera, d = cam.position.distanceTo(_v.set(x, y, z));
    if (d < 60) return true;
    if (d > 170) return false;
    _fr.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    return _fr.containsPoint(_v.setY(y + 1));
  }
  var _v = new T.Vector3(), _fr = new T.Frustum(), _m = new T.Matrix4();

  TR.visible = visible;
  // ------------------------------------------------------------------ cars in and out
  // TR.shut = [from, to] (metres along the road): closed to traffic (a road block). Nobody turns up there, and whoever comes to it
  // draws in at the side and waits
  TR.shut = null;
  function shut(s, by) { return !!TR.shut && s > TR.shut[0] - by && s < TR.shut[1] + by; }
  TR.empty = function () { TR.list.slice().forEach(function (v) { if (shut(v.traffic.s, 20) && !visible(v.pos.x, v.pos.y, v.pos.z)) despawn(v); }); };
  // whoever would come by a place in the next t seconds isn't there (a film's camera stands in the road, js/cine.js)
  TR.keepOff = function (x, z, t) {
    if (!line || !TR.list.length) return; var s = sOf(x, z);
    TR.list.slice().forEach(function (v) { var q = v.traffic, d = (s - q.s) * q.dir; if (d > -14 && d < q.cruise * 1.2 * t + 14) despawn(v); });
  };
  function spawnAt(s, dir) {
    if (shut(s, 45)) return null;
    var lp = lanePoint(s, dir, _p);
    // room to appear: no car within 14 m
    for (var i = 0; i < RP.Vehicles.list.length; i++) { var o = RP.Vehicles.list[i]; if (Math.hypot(o.pos.x - lp.x, o.pos.z - lp.z) < 14) return null; }
    if (RP.G.guards.concat(RP.G.civilians).some(function (g) { return !g.seat && Math.hypot(g.pos.x - lp.x, g.pos.z - lp.z) < 7 && !(lp.y != null && Math.abs(g.pos.y - lp.y) > 5); })) return null;   // (nor anybody standing there)
    var type = TYPES[Math.floor(Math.random() * TYPES.length)], cols = COLS[type];
    var v = RP.Vehicles.spawn(type, lp.x, lp.z, lp.h, cols[Math.floor(Math.random() * cols.length)]);
    if (!v) return null;
    // stand on the road itself (on the viaduct and in the tunnels the ground query alone would find the valley or the hill)
    if (lp.y != null) { v.pos.y = W.ground(lp.x, lp.z, lp.y + 1.2, 1.6).y; RP.Vehicles.syncBox(v); }
    var a = RP.Chars.spawn('guest'); RP.R.scene.add(a.root);
    a.playFull('sitIdle', { fade: 0, loop: true, hold: true });
    v.traffic = { dir: dir, s: s, cruise: 10.5 + Math.random() * 4, a: a, waitT: 0, hornT: 0, stuck: 0, panic: 0 };
    v.v = v.traffic.cruise * 0.7;
    TR.list.push(v);
    return v;
  }
  // metres to the end of its road, and to the place at the kerb where it stops there: behind whoever has the places before it
  function left(t) { return t.dir > 0 ? TR.len - t.s : t.s; }
  function toKerb(v, t) {
    var d = left(t); if (t.berth == null) { if (d > 90) return 1e9; for (t.berth = 0; TR.list.some(function (o) { return o !== v && o.traffic.dir === t.dir && o.traffic.berth === t.berth; }); t.berth++); }
    return d - END - t.berth * ROOM;
  }
  function waiting(dir) { return TR.list.filter(function (o) { return o.traffic.dir === dir && o.traffic.berth != null; }).length; }
  function despawn(v) {
    var t = v.traffic;
    if (t && t.a) t.a.dispose();
    RP.Vehicles.remove(v);
    var i = TR.list.indexOf(v); if (i >= 0) TR.list.splice(i, 1);
  }
  // the driver gets out on their side and runs; the car is left where it stands, ready to take
  // (taken: the side the one who takes it comes in by; the driver leaves by the other door if there is room)
  TR.eject = function (v, from, taken) {
    var t = v.traffic; if (!t) return;
    var AB = RP.Aboard, sd = taken && AB.place(v, -taken) ? -taken : taken || 1, d = AB.place(v, sd) || AB.place(v, sd = -sd) || { x: v.pos.x - Math.sin(v.yaw) * 2.8, y: v.pos.y, z: v.pos.z - Math.cos(v.yaw) * 2.8, none: true };
    var cv = RP.AI.spawnCiv({ x: d.x, z: d.z, y: d.y, yaw: v.yaw + sd * Math.PI / 2 }, { actor: t.a, wander: 0 });
    if (d.none || !cv) t.a.stopFull(0.15);
    if (cv) {
      if (!d.none) cv.outT = AB.leave(t.a, v, sd, cv, { keep: !taken });
      cv.scare(from || v.pos, 5);
      // along the edge of the road, away from the trouble, and down there
      var f = from || v.pos, on = (v.pos.x - f.x) * Math.sin(at(t.s, _q).yaw) + (v.pos.z - f.z) * Math.cos(_q.yaw), e = lanePoint(t.s + (on >= 0 ? 1 : -1) * (10 + Math.random() * 6), t.dir, _q, EDGE + 0.2), way = W.navOk(e.x, e.z) && W.path(cv.pos.x, cv.pos.z, e.x, e.z, 3000, v.pos.y);
      if (way) { cv.path = way; cv.pathI = way.snapped ? 0 : 1; cv.fleeT = 9; }
    }
    v.traffic = null; v.v = 0;
    var i = TR.list.indexOf(v); if (i >= 0) TR.list.splice(i, 1);
    TR.left.push(v);
  };
  TR.left = [];

  TR.clear = function () {
    TR.list.slice().forEach(despawn); TR.list = []; TR.left = [];
  };
  TR.start = function (mission) {
    TR.clear();
    TR.on = !!(mission && mission.traffic) && prep();
    if (!TR.on) return;
    var p = RP.G.player, sP = sOf(p.pos.x, p.pos.z), n = COUNT[RP.R.qname] || 6, tries = 0;
    while (TR.list.length < n && tries++ < 40) {
      var s = sP + (Math.random() * 2 - 1) * WINDOW * 0.8;
      if (s < 25 || s > TR.len - 25 || Math.abs(s - sP) < (mission.quiet || 30)) continue;
      var dir = Math.random() < 0.5 ? 1 : -1; if (dir > 0 ? s > TR.len - 60 : s < 60) dir = -dir; spawnAt(s, dir);   // (nobody sets out for an end that is right there)
    }
    TR._spawnT = 0;
  };

  TR.update = function (dt) {
    if (!TR.on || !line) return;
    var p = RP.G.player; if (!p) return;
    var sP = sOf(p.pos.x, p.pos.z), n = COUNT[RP.R.qname] || 6;
    // leave: far along the road or at its ends, out of sight
    for (var i = TR.list.length - 1; i >= 0; i--) {
      var v = TR.list[i], t = v.traffic;
      var seen = visible(v.pos.x, v.pos.y, v.pos.z), gone = Math.abs(t.s - sP) > WINDOW + 20 || v.dead;
      if (t.berth != null && toKerb(v, t) < 25) { t.away = seen ? 0 : (t.away || 0) + dt; gone = gone || t.away > 6; }   // (at the end of its road: not because you look away for a moment)
      if (gone && !seen) despawn(v);
    }
    // abandoned cars far behind are tidied away too
    for (i = TR.left.length - 1; i >= 0; i--) {
      var o = TR.left[i];
      if (o.driver) { o.mine = true; o.away = 0; continue; }
      // one left standing in the road is gone after 10 s out of sight (one you have driven keeps until you are well away)
      o.away = visible(o.pos.x, o.pos.y, o.pos.z) || o.pos.distanceTo(p.pos) < (o.mine ? 90 : 25) ? 0 : (o.away || 0) + dt;
      if (o.away > 10) { RP.Vehicles.remove(o); TR.left.splice(i, 1); continue; }
      if (o.pos.distanceTo(p.pos) > 220 && !visible(o.pos.x, o.pos.y, o.pos.z)) { RP.Vehicles.remove(o); TR.left.splice(i, 1); }
    }
    // arrive: ahead of or behind the player along the road, out of sight
    TR._spawnT -= dt;
    if (TR.list.length < n && TR._spawnT <= 0) {
      TR._spawnT = 0.5;
      var s = sP + (Math.random() < 0.5 ? -1 : 1) * (110 + Math.random() * (WINDOW - 110));
      if (s > 25 && s < TR.len - 25) {
        var lp = lanePoint(s, 1, _q);
        var way = (s > sP ? -1 : 1) * (Math.random() < 0.65 ? 1 : -1);   // mostly coming toward the player
        if (waiting(way) < 2 && !visible(lp.x, lp.y != null ? lp.y : p.pos.y, lp.z)) spawnAt(s, way);
      }
    }
  };

  // ------------------------------------------------------------------ driving (called by RP.Vehicles.update)
  function ahead(v, t, look) {
    // the nearest thing in this car's lane ahead: returns the gap in metres (Infinity when clear)
    var c = Math.cos(v.yaw), s = Math.sin(v.yaw), fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), half = v.ty.len / 2, gap = Infinity, who = null;
    t.whoObj = null;
    function test(x, z, y, rad, halfLen, what, obj) {
      if (Math.abs(y - v.pos.y) > 3) return;
      if (t.passT > 0 && obj && obj === t.passing) return;
      var dx = x - v.pos.x, dz = z - v.pos.z, fw = dx * fx + dz * fz, lat = -dx * c + dz * s;
      if (fw < 0 || fw > look + half + halfLen) return;
      if (Math.abs(lat) > v.ty.wid / 2 + rad + 0.35) return;
      var g = fw - half - halfLen; if (g < gap) { gap = g; who = what; t.whoObj = obj; }
    }
    var p = RP.G.player;
    if (p && p.alive) { if (p.vehicle) { if (p.vehicle !== v) test(p.vehicle.pos.x, p.vehicle.pos.z, p.vehicle.pos.y, p.vehicle.ty.wid / 2, p.vehicle.ty.len / 2, 'player', p.vehicle); } else test(p.pos.x, p.pos.z, p.pos.y, 0.4, 0.4, 'player'); }
    RP.Vehicles.list.forEach(function (o) { if (o !== v && o !== (p && p.vehicle)) test(o.pos.x, o.pos.z, o.pos.y, o.ty.wid / 2, o.ty.len / 2, 'car', o); });
    RP.G.guards.forEach(function (g) { if (g.alive && !g.seat) test(g.pos.x, g.pos.z, g.pos.y, 0.4, 0.4, 'person'); });
    RP.G.civilians.forEach(function (cv) { test(cv.pos.x, cv.pos.z, cv.pos.y, 0.4, 0.4, 'person'); });
    t.who = who;
    return gap;
  }
  // a chase coming this way: you with Halcyon after you, or one of their cars
  function chase(v) {
    var L = RP.Pursuit.cars(), c = RP.G.player && RP.G.player.vehicle; if (!L.length) return false; if (c) L.push(c);
    return L.some(function (f) {
      var dx = v.pos.x - f.pos.x, dz = v.pos.z - f.pos.z, d = Math.hypot(dx, dz); if (f === v || Math.abs(f.v) < 10 || d > 75 || Math.abs(v.pos.y - f.pos.y) > 9) return false;
      return d < 14 || (dx * Math.sin(f.yaw) + dz * Math.cos(f.yaw)) * Math.sign(f.v) > d * 0.3;
    });
  }
  TR.step = function (v, dt) {
    var t = v.traffic, V = RP.Vehicles, p = RP.G.player;
    t.s = sOf(v.pos.x, v.pos.z, segOf(t.s) - 2, segOf(t.s) + 2);
    if (v.dead) { TR.eject(v, v.pos); return; }   // a wreck: the driver climbs out and runs
    // nudged in a timed job: the driver brakes, sounds the horn and goes on (a car left in the lane costs a run a minute)
    if (t.bump > 0) {
      t.bump -= dt; v.hit = 0; V.drive(v, dt, Math.abs(v.v) > 0.5 ? -1 : 0, 0, Math.abs(v.v) < 3); seat(v, t, dt); return;
    }
    // trouble: shot at, rammed, or a fight close by: stop and get out
    if (t.panic > 0 || (RP.Alert.level >= 3 && p && !p.vehicle && p.pos.distanceTo(v.pos) < 45)) {
      t.panic = Math.max(t.panic, 0.01); t.pullT = (t.pullT || 0) + dt;
      // to the edge of the road while the car still goes that way, then out
      var e = lanePoint(t.s, t.dir, _p, EDGE), off = Math.hypot(e.x - v.pos.x, e.z - v.pos.z), g = lanePoint(t.s + t.dir * (3.5 + Math.abs(v.v) * 0.6), t.dir, _p, EDGE), turn = M.wrap(Math.atan2(g.x - v.pos.x, g.z - v.pos.z) - v.yaw);
      if (off > 0.55 && Math.abs(turn) < 1 && t.pullT < 3.2 && !v.wall && ahead(v, t, 3) > 1.2) {
        V.drive(v, dt, v.v > 7 ? -0.7 : v.v > 5 ? -0.2 : 0.7, M.clamp(turn * 2.6, -1, 1), false);
      } else { t.pullT = 9; V.drive(v, dt, Math.abs(v.v) > 0.5 ? -1 : 0, 0, Math.abs(v.v) < 3); if (Math.abs(v.v) < 1.2) { v.hit = 0; TR.eject(v, t.from); return; } }
      V.hitPeople(v); v.hit = 0; seat(v, t, dt); return;
    }
    // lane target: a point ahead along the road, further at speed
    // overtaking a car stopped in the lane (abandoned or parked): out into the other lane until past it
    t.passT = Math.max(0, (t.passT || 0) - dt);
    // a chase coming through: over to the side of the road, slower, one blast on the horn
    if ((t.chT = (t.chT || 0) - dt) <= 0) { t.chT = 0.15; var ch = chase(v); if (ch && !t.ch && !(t.hootT > RP.G.time)) { t.hootT = RP.G.time + 6; RP.Audio.horn(v.pos, 0.55, false, v.type); } t.ch = ch; }
    var gate = TR.shut ? (t.dir > 0 ? TR.shut[0] - t.s : t.s - TR.shut[1]) : 1e9, held = gate < 70 && gate > -30;   // (metres to a stretch closed to traffic)
    var kerb = toKerb(v, t), stop = kerb < 40;   // (the end of its road)
    t.aside = M.approach(t.aside || 0, t.ch || held || stop ? 1 : 0, t.ch || held ? 1.8 : 0.4, dt);
    // the bend coming: heading change over the next 30 m. It steers for a point ahead in its lane, nearer in a bend, or it would cut the corner into the wall
    var h0 = at(t.s, _q).yaw, h1 = at(t.s + t.dir * 30, _q).yaw, bend = Math.abs(M.wrap(h1 - h0)), hn = at(t.s - t.dir * 8, _q).yaw, near = Math.max(bend, Math.abs(M.wrap(h1 - hn)));
    var sp = Math.abs(v.v), look = (7 + sp * 0.7) * (1 - 0.5 * M.clamp(near, 0, 1)), lp = lanePoint(t.s + t.dir * look, t.dir, _p, t.passT > 0 ? -1 : 1 + 0.45 * t.aside);
    var err = M.wrap(Math.atan2(lp.x - v.pos.x, lp.z - v.pos.z) - v.yaw);
    // speed: cruise, less for the bend, less again for anything ahead
    var want = Math.min(t.cruise, M.clamp(16 - bend * 13, 5.5, 16), M.lerp(16, 6, t.aside));
    if (held) want = Math.min(want, Math.max(0, (gate - 2) * 0.4));
    if (stop) want = Math.min(want, kerb < 0.5 ? 0 : 1 + kerb * 0.4);
    var gap = ahead(v, t, 6 + sp * 1.3);
    if (gap < Infinity) want = Math.min(want, Math.max(0, (gap - 2.2) * 0.85));
    // a car standing in the lane (abandoned, parked, the player's car nose to nose with us, a Halcyon car): after a
    // moment go round it in the other lane, backing off first if we are touching; a queue of traffic is waited out longer
    var blk = t.who ? t.whoObj : null;
    if (gap < 10 && blk && blk.ty && Math.abs(blk.v) < 0.5 && t.passT <= 0 && !stop) {
      t.blockT = (t.blockT || 0) + dt;
      if (t.blockT > (blk.traffic ? 5 : 2)) { t.passing = blk; t.passT = 6; t.blockT = 0; t.backT = gap < 2 ? 1.1 : 0; }
    } else if (t.passT <= 0) t.blockT = 0;
    if (t.passT > 0) want = Math.min(want, 7);
    if (t.backT > 0) {
      t.backT -= dt;
      V.drive(v, dt, -0.8, -M.clamp(err * 2.4, -1, 1), false); V.hitPeople(v); v.hit = 0; seat(v, t, dt); return;
    }
    // someone standing in front: wait, then sound the horn
    if (gap < 9 && t.who === 'player' && !(p && p.vehicle) && sp < 1) {
      t.waitT += dt; t.hornT -= dt;
      if (t.waitT > 1.3 && t.hornT <= 0) { RP.Audio.horn(v.pos, t.waitT > 5 ? 0.9 : 0.22, t.waitT <= 5, v.type); t.hornT = 2.5 + Math.random() * 2; }
    } else t.waitT = 0;
    var thr = v.v < want - 0.4 ? M.clamp((want - v.v) / 3, 0.3, 1) : v.v > want + 0.4 ? -M.clamp((v.v - want) / 3, 0.25, 1) : 0;
    if (Math.abs(err) > 2) thr = Math.min(thr, 0.2);
    V.drive(v, dt, thr, M.clamp(err * 2.4, -1, 1), want < 0.3 && sp < 0.6);
    V.hitPeople(v);
    // a hard knock (the player's car, a wall) or a long hold-up: an annoyed driver gives up and leaves the car
    if (v.hit > 3) RP.Audio.crash(v.pos, v.hit * 0.11); if (v.hit > 6) TR.hit(v, v.pos.clone(), true);
    v.hit = 0;
    t.stuck = sp < 0.5 && gap === Infinity && !held ? t.stuck + dt : 0;
    if (t.stuck > 8 && !visible(v.pos.x, v.pos.y, v.pos.z)) { despawn(v); return; }
    seat(v, t, dt);
  };
  // the driver in the seat, hands on the wheel (as the player is placed in player.js)
  var _fake = { vehicle: null, actor: null };
  function seat(v, t, dt) {
    var a = t.a; if (!a) return;
    var c = Math.cos(v.yaw), s = Math.sin(v.yaw), se = v.ty.seat;
    a.root.position.set(v.pos.x + se[0] * c + se[2] * s, v.pos.y + se[1] - 0.63 * (a.height / 1.8) * 1.04, v.pos.z - se[0] * s + se[2] * c);
    a.root.rotation.y = v.yaw;
    a.setVisible(v.lod !== 2);
    if (v.lod === 2) return;
    a.weaponAim = 0; a.reloadU = -1; a.airborne = true;
    a.drive({ speed: 0, dir: 0, strafe: 0, stealth: 0, sprint: 0, turnRate: 0, accel: 0 });
    a.setAim(0, 0); a.update(dt);
    if (a.lodLevel === 0) { _fake.vehicle = v; _fake.actor = a; RP.Vehicles.pose(_fake); }
  }
  // each frame: the driver moves with the car as it is drawn between simulation steps (main.js blend)
  TR.reseat = function (v) {
    var t = v.traffic, a = t && t.a; if (!a || v.lod === 2) return;
    var c = Math.cos(v.ryaw), s = Math.sin(v.ryaw), se = v.ty.seat;
    a.root.position.set(v.rpos.x + se[0] * c + se[2] * s, v.rpos.y + se[1] - 0.63 * (a.height / 1.8) * 1.04, v.rpos.z - se[0] * s + se[2] * c);
    a.root.rotation.y = v.ryaw;
  };
  // a bullet in the bodywork, or a knock (`nudge`): the driver panics, except when nudged in a job
  TR.hit = function (v, from, nudge) {
    var t = v.traffic, m = RP.G.mission; if (!t) return;
    if (nudge && m && m.def.job && !v.dead && !(t.panic > 0)) { if (!(t.bump > 0)) { t.bump = 1.2; RP.Audio.horn(v.pos, 0.22, true, v.type); } return; }
    t.panic = 1; t.from = from;
  };
})();
