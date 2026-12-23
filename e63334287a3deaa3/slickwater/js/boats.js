/*
 * Boats (RP.Boats): how a hull moves, and where they lie. A boat is one of RP.Vehicles' vehicles (ty.water), so getting in, damage, bullets,
 * the camera, the knots on the HUD and the engine's sound are all the same as for a car; vehicles.js calls sail() instead of its tyres.
 *
 *   .sail(v, dt)    one step on the water: throttle, rudder, drag, the swell under it (RP.Sea.ride), its wake and spray
 *   .shore(v)       quays, piers and beaches are solid: anything where the ground stands higher than its keel
 *   .land(v, out)   the nearest place to step ashore, or false
 *   .AT             the moorings: [x, z, yaw, colour]; a boat lies at each one near you
 *
 * The feel: it digs in and lifts its nose until about 9 m/s, then climbs out and planes; it turns by swinging its stern out, leaning into the
 * bend, and slides wide when fast. It has no brakes: astern slows it, and letting go lets the river do it. The hand brake cuts the engine and
 * throws the stern round.
 */
(function () {
  'use strict';
  var W = RP.W, M = RP.M, V = RP.Vehicles, B = RP.Boats = {}, _r = { y: 0, pitch: 0, roll: 0 }, _g = {};
  V.HANDLING.speedboat = { kg: 1500, kw: 186, a0: 4.4, top: 24, mu: 1, drive: 'r', cg: 0.4, hz: 1, damp: 0.5, gears: 1 };
  // The game ends in the middle of the East River (RP.Roads.over) and at the outer ends of the map. limit(): metres past the nearest end
  // (below 0: still in), and in B.out the way back in. hold(): the fastest you may still go outward is what you could stop from before the
  // line at `ease` m/s²; past it you are carried back
  var out = B.out = { x: 0, z: 0 };
  function past(x, z) { var a = RP.Roads && RP.Roads.over ? RP.Roads.over(x, z) : -1e9; return Math.max(a, -2180 - x, -5260 - z, z - 7060); }
  B.limit = function (x, z) { var d = past(x, z); if (d > -300) { var gx = past(x + 4, z) - past(x - 4, z), gz = past(x, z + 4) - past(x, z - 4), l = Math.hypot(gx, gz) || 1; out.x = -gx / l; out.z = -gz / l; } return d; };
  B.hold = function (v, from, ease, dt) {
    var d = B.limit(v.pos.x, v.pos.z); if (d < -from) { v.edge = 0; return 0; } var go = -(v.vx * out.x + v.vz * out.z), may = d < 0 ? Math.sqrt(2 * ease * -d) * M.clamp(-d / 6, 0, 1) : -Math.min(9, 2 + d * 0.5), over = go - may, k = M.clamp(1 + d / from, 0, 1);
    var push = Math.max(over > 0 ? Math.min(over, ease * 2.2 * dt) : 0, k * k * 1.2 * dt); v.vx += out.x * push; v.vz += out.z * push; if (d > -from * 0.3 && (go > -1 || d > 0)) { var a = M.wrap(Math.atan2(out.x, out.z) - v.yaw); v.w += M.clamp(a, -1, 1) * 2.4 * dt; } v.edge = k; return k;
  };
  function bell(x) { return Math.exp(-x * x); }

  B.sail = function (v, dt) {
    var t = v.ty, q = v.ctl, thr = q && !v.dead ? M.clamp((q.throttle || 0) - (q.brake || 0), -1, 1) : 0, st = q ? M.clamp(q.steer || 0, -1, 1) : 0, hand = q && q.hand ? 1 : 0; if (hand) thr = 0;
    var s = Math.sin(v.yaw), c = Math.cos(v.yaw), vf = v.vx * s + v.vz * c, vl = v.vx * c - v.vz * s, sp = Math.hypot(vf, vl), plane = M.smooth(M.clamp((vf - 6) / 6, 0, 1)), hump = bell((vf - 6.5) / 2.6), S = RP.Sea;
    if (S && S.ride) S.ride(v.pos.x, v.pos.z, v.yaw, t.len * 0.36, t.wid * 0.4, _r); else _r.y = _r.pitch = _r.roll = 0;
    var rest = W.water + _r.y + 0.14 * plane + 0.13 * hump - (v.dead ? 0.12 : 0), wet = v.pos.y < rest + 0.16;
    // its engine and the river's drag; a hull that is still climbing out of its own hole drags most
    var push = wet ? thr * t.a0 * (thr < 0 ? 0.55 : 1 - 0.35 * M.clamp(vf / t.top, 0, 1)) * (v.hp < 30 ? 0.6 : 1) : 0; if (thr < 0 && vf < -4) push = 0;
    var drag = wet ? 0.12 * vf / (1 + Math.abs(vf) / 6) + 0.00374 * vf * Math.abs(vf) * 576 / (t.top * t.top) + 0.7 * bell((vf - 5.5) / 2.5) * M.clamp(vf, 0, 1) : 0;
    var Ff = push - drag, hold = wet ? 0.7 + 1.1 * M.clamp(sp / 12, 0, 1) - 0.8 * hand : 0, Fl = -M.clamp(vl * hold, -8, 8);
    v.vx += (Ff * s + Fl * c) * dt; v.vz += (Ff * c - Fl * s) * dt; if (!thr && sp < 0.12) { v.vx *= 0.98; v.vz *= 0.98; }
    // the rudder is the propeller's stream: little without speed or throttle
    v.steer += (st * 0.5 - v.steer) * Math.min(1, 6 * dt); var bite = Math.min(1, Math.abs(vf) / 7 * 0.7 + Math.abs(thr) * 0.5), want = v.steer * 2 * Math.min(0.95, 9.6 / Math.max(4, Math.abs(vf))) * bite * (vf < -0.4 ? -1 : 1) * (1 + 0.45 * hand);
    if (wet) v.w += (want - v.w) * Math.min(1, 2.4 * dt); v.yaw = M.wrap(v.yaw + v.w * dt);
    // up and down on the swell; off the top of a wave it flies a little and slaps down
    v.vy += (wet ? (rest - v.pos.y) * 34 - v.vy * 6.5 : -9.8) * dt; v.pos.y += v.vy * dt; if (v.pos.y < W.water - 0.6) { v.pos.y = W.water - 0.6; v.vy = Math.max(0, v.vy); }
    var slap = v.air && wet && v.vy < -0.9; v.air = !wet; v.ax += (Ff - v.ax) * Math.min(1, 6 * dt); v.ay += (Fl - v.ay) * Math.min(1, 6 * dt); var chop = 1 + plane * 0.8;
    var k = Math.min(1, (wet ? 5.5 : 1.2) * dt); v.pitch += (_r.pitch * chop - 0.10 * hump - 0.035 * plane - M.clamp(v.ax, -3, 3) * 0.008 - v.pitch) * k; v.roll += (_r.roll * chop - M.clamp(v.w * vf * 0.042, -0.36, 0.36) - v.roll) * k;
    v.v = v.vx * Math.sin(v.yaw) + v.vz * Math.cos(v.yaw); v.slip = sp > 2 ? Math.atan2(vl, Math.abs(vf)) : 0; v.gear = 1; v.screech = 0; v.rpm += ((q && !v.dead ? 0.12 + 0.55 * Math.abs(thr) + 0.33 * M.clamp(sp / t.top, 0, 1) + (wet ? 0 : 0.2) : 0) - v.rpm) * Math.min(1, 4 * dt); v.load += (Math.abs(thr) - v.load) * Math.min(1, 6 * dt); v.asleep = false;
    v.pos.x += v.vx * dt; v.pos.z += v.vz * dt;
    if (B.hold(v, 40, 7.2, dt) && q && v.driver === RP.G.player && !v.told) { v.told = true; RP.emit('callout', RP.t('The current is too strong here')); } else if (!v.edge) v.told = false;
    if (v.moor && !q) { var m = v.moor; v.vx += (m[0] - v.pos.x) * 0.8 * dt - v.vx * 0.9 * dt; v.vz += (m[1] - v.pos.z) * 0.8 * dt - v.vz * 0.9 * dt; v.w += M.wrap(m[2] - v.yaw) * 0.6 * dt; v.w *= 1 - dt; }
    if (sp > 1.2 && S && S.wake) S.wake(v); var F = RP.FX, f = RP.G.focus || v.pos; if (F && F.spray && wet && vf > 5 && Math.abs(f.x - v.pos.x) + Math.abs(f.z - v.pos.z) < 130) { v.sprT = (v.sprT || 0) - dt; if (v.sprT <= 0) { v.sprT = 0.05; F.spray(v, M.clamp((vf - 4) / 12, 0.2, 1.1) * (1 + Math.abs(v.w) * 0.5)); } }
    if (slap && F && F.splash) { F.splash(v.pos.x + s * 1.6, W.water, v.pos.z + c * 1.6, 1.4); if (RP.Audio && RP.Audio.impact) RP.Audio.impact('water', v.pos, 1); }
  };

  // ------------------------------------------------------------------ the shore
  var HULL = [[0, 3.45], [0.62, 2.7], [-0.62, 2.7], [1.12, 1.3], [-1.12, 1.3], [1.22, -0.8], [-1.22, -0.8], [1.15, -3.0], [-1.15, -3.0], [0, -3.4]], DIR = []; for (var a = 0; a < 8; a++) DIR.push([Math.cos(a * Math.PI / 4), Math.sin(a * Math.PI / 4)]);
  function solid(x, z) { return W.ground(x, z, W.water + 2.7, 0.05, _g).y > W.water - 0.45; }
  B.shore = function (v) {
    if (Math.hypot(v.vx, v.vz) < 0.02 && Math.abs(v.w) < 0.02 && v.ashore === false) return; var S = RP.Sea; if (S && S.land && !S.land(v.pos.x, v.pos.z) && !S.land(v.pos.x + 5, v.pos.z) && !S.land(v.pos.x - 5, v.pos.z) && !S.land(v.pos.x, v.pos.z + 5) && !S.land(v.pos.x, v.pos.z - 5)) return;
    var t = v.ty, kz = t.kz2, was = v.box.off, big = 0, bx, bz, nx0, nz0, sx = t.wid / 2.44, sz = t.len / 7.35; v.box.off = true; v.ashore = false;
    for (var i = 0; i < HULL.length; i++) {
      var c = Math.cos(v.yaw), s = Math.sin(v.yaw), lx = HULL[i][0] * sx, lz = HULL[i][1] * sz, x = v.pos.x + lx * c + lz * s, z = v.pos.z - lx * s + lz * c; if (!solid(x, z)) continue;
      var nx = 0, nz = 0, k, d; for (d = 0.5; d < 2.6 && !nx && !nz; d += 0.7) for (k = 0; k < 8; k++) if (!solid(x + DIR[k][0] * d, z + DIR[k][1] * d)) { nx += DIR[k][0]; nz += DIR[k][1]; }
      var l = Math.hypot(nx, nz); if (l < 0.05) { nx = v.pos.x - x; nz = v.pos.z - z; l = Math.hypot(nx, nz) || 1; } nx /= l; nz /= l; for (d = 0.06; d < 1.6 && solid(x + nx * d, z + nz * d); d += 0.08) { }
      v.pos.x += nx * d; v.pos.z += nz * d; v.ashore = true; var rx = x - v.pos.x, rz = z - v.pos.z, al = rz * nx - rx * nz, ux = v.vx + v.w * rz, uz = v.vz - v.w * rx, vn = ux * nx + uz * nz; if (vn >= 0) continue;
      var j = -(vn < -2 ? 1.18 : 1) * vn / (1 + al * al / kz), tx = -nz, tz = nx, ta = rz * tx - rx * tz, jt = M.clamp(-(ux * tx + uz * tz) / (1 + ta * ta / kz), -0.3 * j, 0.3 * j);
      v.vx += j * nx + jt * tx; v.vz += j * nz + jt * tz; v.w += (j * al + jt * ta) / kz; if (j > big) { big = j; bx = x; bz = z; nx0 = nx; nz0 = nz; }
    }
    v.box.off = was; if (big > 1.8) { v.hit = Math.max(v.hit || 0, big); V.damage(v, (big - 1.8) * 1.6, bx, v.pos.y + 0.5, bz, nx0, nz0, big); if (big > 2.5) RP.emit('crash', { v: v, with: null, dv: big, pos: { x: bx, y: v.pos.y + 0.5, z: bz }, mat: 'stone' }); }
    v.v = v.vx * Math.sin(v.yaw) + v.vz * Math.cos(v.yaw);
  };
  B.land = function (v, out) {
    var t = v.ty, c = Math.cos(v.yaw), s = Math.sin(v.yaw), best = 1e9; v.box.off = true;
    for (var o = 0.45; o < 2.4 && best > 1e8; o += 0.45) for (var i = 0; i < 12; i++) {
      var sd = i & 1 ? -1 : 1, lz = i > 9 ? (sd > 0 ? t.len / 2 + o : -t.len / 2 - o) : t.seat[2] + [0, 1.4, -1.4, 2.6, -2.6][i >> 1], lx = i > 9 ? 0 : sd * (t.wid / 2 + o), x = v.pos.x + lx * c + lz * s, z = v.pos.z - lx * s + lz * c, g = W.ground(x, z, W.water + 2.9, 0.2, _g).y; if (g < W.water - 0.3 || W.blocked(x, g + 0.05, z, 0.33, 1.7)) continue;
      var d = Math.hypot(lx, lz - t.seat[2]); if (d < best) { best = d; out.set(x, g, z); }
    }
    v.box.off = false; return best < 1e8;
  };

  // ------------------------------------------------------------------ moorings
  B.AT = [
    [-1236, 2083, -1.047, '#16324f'], [2691, 4654, 2.356, '#e9e7e0'], [294, 6418, 0.524, '#8c1a1c'], [-498, 4267, 0.524, '#20242a'], [1647, 5497, 2.618, '#20242a'], [1821, 577, 2.88, '#16324f'], [2373, 2107, -1.833, '#e9e7e0'], [-693, 3136, 0.262, '#8c1a1c']
  ];
  var lie = [], last = [], wait = 0;
  function keep(dt) {
    if ((wait -= dt) > 0) return; wait = 0.4; var p = RP.G.focus; if (!p) return;
    for (var i = 0; i < B.AT.length; i++) {
      var m = B.AT[i], v = lie[i], d = Math.hypot(m[0] - p.x, m[1] - p.z); if (v && V.list.indexOf(v) < 0) v = lie[i] = null;
      if (!v) { if (d < 260 && (d > 90 || !(last[i] < 260)))   // (never in plain view, unless you have only just got here)
        { v = lie[i] = V.spawn('speedboat', m[0], m[1], m[2], m[3]); if (v) { v.moor = m; v.dirt = 0.15; v.lights = 0; } } }
      else if (v.used || !v.moor) { if (d > 320) lie[i] = null; } else if (d > 320) { V.remove(v); lie[i] = null; } last[i] = d;
    }
  }
  RP.on('enter', function (v) { if (!v || !v.moor) return; v.moor = null; v.lights = null; RP.emit('crime', { kind: 'theft', pos: v.pos, by: v.driver, victim: null, loud: 10 }); });
  RP.sys.add('boats', { order: 31, step: keep, clear: function () { lie.length = last.length = 0; wait = 0; } });
})();
