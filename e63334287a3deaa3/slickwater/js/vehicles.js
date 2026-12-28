/*
 * How cars drive (RP.Vehicles): yours, traffic's and City Patrol's alike. cars.js draws them; parked.js has the ones standing at the kerb.
 *
 *   v = RP.Vehicles.spawn(kind, x, z, yaw, hex, yNear)     yNear: about how high the road is there (a bridge above a street)
 *   v.ctl = { throttle: -1 to 1 (below 0 brakes, then goes backwards), brake: 0 to 1, steer: -1 right to 1 left, hand: 0 or 1 }
 *                                      who drives it sets these; the player's come from the keys, pad or touch. Without ctl it rolls to a stop
 *   v.rail = true; V.place(v, x, y, z, yaw, speed)         moved by its owner along a line, without physics (far traffic). A knock sets rail to
 *                                      false and it goes on as a real car: emits 'crash', and the owner may take it back later
 *   V.seat(v, i, out)                  where somebody sits: 0 the driver, 1 beside them, 2 and 3 behind; the middle of the hips
 *   V.damage(v, amount, x, y, z, nx, nz)  V.mend(v)  V.remove(v)  V.near(p)  V.enter(p, v)  V.exit(p, bail)
 *   V.HANDLING[kind]                   the numbers of each kind (see below)
 * v also has: pos, yaw, pitch, roll, vx, vz (world speed), w (yaw rate), v (speed along its nose), slip (rad between nose and way), steer (rad),
 *   gear, rpm (0 to 1), load, air, screech (0 to 1), hp (0 to 100), dead, burning, tyres [4 of 1 or 0], siren, ind (-1 right, 1 left, 2 both),
 *   bend (rad: a front wheel out of line since a knock), lights (null: by the hour), ty (its measures), h (its drawing), box (what others bump into; box.veh is v), locked, mine.
 *
 * The model: a body on the ground plane (speed and yaw rate) pushed by two axles. An axle's side grip grows with its slip angle, is greatest at
 * 22 degrees and then falls by 19 percent, so a car that lets go still answers. Grip is shared between pulling and turning; the handbrake locks
 * the rear wheels only. Weight sits on four springs, so braking loads the front, a kerb kicks a corner up, and a wheel in the air grips nothing.
 * To forgive: the lock shrinks with speed, the front wheels turn some way into a slide by themselves, and very large slides are damped.
 * Everything is stepped at 60 Hz (V.step); V.frame only draws.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, C = RP.Cars, PI = Math.PI, G9 = 9.81;
  var V = RP.Vehicles = { list: [], TYPES: {}, n: 0 };

  // ------------------------------------------------------------------ what each kind drives like
  // kg · kw engine · a0 the most it pulls away with (m/s²) · top m/s · mu grip · bias: how much of the grip sits at the front (1 even; less
  // runs wide, more swings out) · drive f, r or a · cg how high its weight sits (m) · hz how fast its springs swing, damp · lock (rad) · turn: how
  // eagerly it turns in (1) · aid: how much a rear-driven one holds its engine back in a bend (0 to 1) · wild: how much of
  // its side grip full throttle takes from the driven rear wheels (0.72: hardly a slide; 0.95: the tail comes round). Both only for you: V.play(v) · brake (m/s²) · gears
  var H0 = { kg: 1600, kw: 150, a0: 5.2, top: 53, mu: 1.06, bias: 0.99, drive: 'f', cg: 0.52, hz: 1.5, damp: 0.36, lock: 0.60, turn: 1, brake: 10.2, gears: 6, aid: 0.85, wild: 0.72 };
  V.HANDLING = {
    saloon: {}, cab: { kg: 1660, kw: 135, a0: 4.8, top: 50, hz: 1.25, damp: 0.24, mu: 1.0, bias: 0.97 }, patrol: { kg: 1850, kw: 270, a0: 6.8, top: 62, mu: 1.14, drive: 'a', hz: 1.7, brake: 11.2 },
    suv: { kg: 2250, kw: 225, a0: 5.0, top: 55, mu: 0.98, cg: 0.74, hz: 1.25, damp: 0.3, bias: 0.96, drive: 'a' }, cabsuv: { kg: 2200, kw: 165, a0: 4.4, top: 48, mu: 0.95, cg: 0.76, hz: 1.15, damp: 0.22, bias: 0.95 }, patrolsuv: { kg: 2350, kw: 300, a0: 6.4, top: 58, mu: 1.08, cg: 0.72, hz: 1.45, drive: 'a', brake: 10.8 },
    hatch: { kg: 1180, kw: 92, a0: 4.9, top: 49, mu: 1.04, turn: 1.12, cg: 0.5, hz: 1.7 }, crossover: { kg: 1580, kw: 128, a0: 4.7, top: 51, mu: 1.0, cg: 0.62, hz: 1.4, bias: 0.97 },
    blackcar: { kg: 2050, kw: 260, a0: 5.6, top: 58, mu: 1.04, drive: 'r', hz: 1.2, damp: 0.4 }, pickup: { kg: 2350, kw: 250, a0: 5.0, top: 52, mu: 0.93, drive: 'r', cg: 0.75, hz: 1.3, damp: 0.26, bias: 1.02 }, minivan: { kg: 2000, kw: 190, a0: 4.4, top: 50, mu: 0.95, cg: 0.68, hz: 1.2, damp: 0.25, bias: 0.96 },
    sports: { kg: 1420, kw: 375, a0: 8.8, top: 72, mu: 1.30, drive: 'r', cg: 0.40, hz: 2.2, damp: 0.42, turn: 1.15, brake: 12.6, bias: 1.0, gears: 7, aid: .36, wild: .88 }, muscle: { kg: 1780, kw: 345, a0: 7.6, top: 65, mu: 1.06, drive: 'r', cg: 0.50, hz: 1.6, bias: 1.0, aid: .27, wild: .90 },
    van: { kg: 2500, kw: 140, a0: 3.7, top: 44, mu: 0.88, cg: 0.85, hz: 1.2, damp: 0.24, bias: 0.95, drive: 'r', gears: 5 }, ambulance: { kg: 4300, kw: 260, a0: 4.0, top: 46, mu: 0.88, cg: 1.0, hz: 1.2, damp: 0.28, bias: 0.95, drive: 'r', gears: 5 }, foodtruck: { kg: 4800, kw: 130, a0: 2.6, top: 33, mu: 0.80, cg: 1.15, hz: 1.05, damp: 0.24, bias: 0.93, drive: 'r', gears: 5 },
    boxtruck: { kg: 5600, kw: 160, a0: 2.7, top: 31, mu: 0.80, cg: 1.2, hz: 1.1, damp: 0.26, bias: 0.93, drive: 'r', gears: 5, brake: 8 }, bus: { kg: 13500, kw: 210, a0: 1.7, top: 27, mu: 0.78, cg: 1.15, hz: 0.95, damp: 0.3, bias: 0.93, drive: 'r', gears: 4, brake: 7.4, lock: 0.78 }, garbage: { kg: 17000, kw: 240, a0: 1.7, top: 27, mu: 0.76, cg: 1.3, hz: 1.1, damp: 0.3, bias: 0.93, drive: 'r', gears: 5, brake: 7, lock: 0.72 }, fire: { kg: 18000, kw: 370, a0: 2.3, top: 34, mu: 0.80, cg: 1.3, hz: 1.1, damp: 0.3, bias: 0.94, drive: 'r', gears: 5, brake: 7.6, lock: 0.74 },
    duchess: { kg: 1750, kw: 215, a0: 6.2, top: 55, mu: 0.96, drive: 'r', cg: 0.55, hz: 1.12, damp: 0.24, bias: 0.97, gears: 4, aid: .25, wild: .93 }, armoured: { kg: 6500, kw: 200, a0: 3.0, top: 34, mu: 0.80, cg: 1.1, hz: 1.15, damp: 0.26, bias: 0.94, drive: 'r', gears: 5, brake: 8 },
    motorbike: { kg: 270, kw: 78, a0: 8.6, top: 60, mu: 1.12, drive: 'r', cg: 0.55, hz: 2.0, turn: 1.1, two: true, lock: 0.5 }, ebike: { kg: 120, kw: 2.2, a0: 2.4, top: 12, mu: 0.80, drive: 'r', cg: 0.8, hz: 2.2, two: true, brake: 7.6, lock: 0.6, gears: 1 },
    icecream: { kg: 4400, kw: 130, a0: 2.6, top: 30, mu: 0.80, cg: 1.15, hz: 1.1, damp: 0.24, bias: 0.93, drive: 'r', gears: 5, brake: 8 }, tagtruck: { kg: 5600, kw: 150, a0: 2.6, top: 30, mu: 0.80, cg: 1.2, hz: 1.05, damp: 0.24, bias: 0.93, drive: 'r', gears: 5, brake: 8 },
    schoolbus: { kg: 4900, kw: 190, a0: 3.0, top: 34, mu: 0.84, cg: 1.05, hz: 1.1, damp: 0.24, bias: 0.94, drive: 'r', gears: 5, brake: 8 }, topdeck: { kg: 14500, kw: 210, a0: 1.6, top: 24, mu: 0.74, cg: 1.35, hz: 0.95, damp: 0.3, bias: 0.93, drive: 'r', gears: 5, brake: 7.2 },
    scooter: { kg: 200, kw: 9, a0: 3.4, top: 26, mu: 0.98, drive: 'r', cg: 0.55, hz: 2.0, turn: 1.15, two: true, brake: 9.4, lock: 0.6, gears: 1 }
  };
  // other names for a kind: the missions' own cars, each with its colour (js/story)
  V.ALIAS = {
    taxi: { kind: 'cab' }, coupe: { kind: 'duchess' }, city: { kind: 'saloon' }, bastionTruck: { kind: 'pickup', name: 'Bastion truck', top: 34, a0: 3.6 }, bastionVan: { kind: 'van', name: 'Bastion van' }, armouredVan: { kind: 'armoured' }, cakeVan: { kind: 'van', name: 'Cake van', hex: '#f1efe8' },
    weddingCar: { kind: 'blackcar', name: 'Wedding car', hex: '#eceae4' }, rubbishTruck: { kind: 'garbage' }
  };
  var STAND = { duchess: 'muscle', armoured: 'van' };   // (until that one is in assets/cars)
  // which recorded engine it has (js/motor.js)
  var ENGINE = { speedboat: 'boat', patrol: 'v8', patrolsuv: 'v8', sports: 'sport', muscle: 'v8', duchess: 'v8', pickup: 'v8', van: 'diesel', ambulance: 'diesel', foodtruck: 'diesel', boxtruck: 'diesel', armoured: 'diesel', bus: 'diesel', garbage: 'diesel', fire: 'diesel', motorbike: 'bike', ebike: 'bike', scooter: 'bike', icecream: 'diesel', tagtruck: 'diesel', schoolbus: 'diesel', topdeck: 'diesel' };
  V.type = function (kind) {
    var t = V.TYPES[kind], K = C.kinds[kind], k; if (t) return t; if (!K) { var al = V.ALIAS[kind], bk = al ? (C.kinds[al.kind] ? al.kind : STAND[al.kind]) : STAND[kind], bt = bk && V.type(bk); if (!bt) return null; t = V.TYPES[kind] = {}; for (k in bt) t[k] = bt[k]; if (al) for (k in al) if (k !== 'kind') t[k] = al[k]; t.as = kind; return t; } t = V.TYPES[kind] = {}; for (k in H0) t[k] = H0[k]; var li = V.ALIAS[kind], o = V.HANDLING[kind] || li && V.HANDLING[li.kind] || {}; for (k in o) t[k] = o[k]; if (li) for (k in li) if (k !== 'kind' && k !== 'hex') t[k] = li[k];   // (the story's own cars drive like the kind they're made from)
    t.kind = kind; t.engine = ENGINE[kind] || V.ALIAS[kind] && ENGINE[V.ALIAS[kind].kind] || 'four'; t.name = K.name; t.len = K.L; t.wid = K.W; t.h = K.water ? 0.95 : K.H; t.water = K.water; t.air = K.air; t.wheelR = K.R; t.wb = K.wb; t.track = K.track; t.oz = K.oz || 0; t.seat = K.seat || [0.37, 0.5, -0.12]; t.doorZ = t.seat[2] + 0.28; t.hp = 100; t.P = t.kw * 850 / t.kg;
    t.cd = Math.max(0.0002, (t.P / t.top - 0.14) / (t.top * t.top)); t.kz2 = Math.pow(t.len * 0.285, 2); t.kx2 = Math.pow(t.wid * 0.36, 2); t.ky2 = Math.pow(t.len * 0.27, 2); t.k = Math.pow(2 * PI * t.hz, 2); t.d = 2 * t.damp * 2 * PI * t.hz;
    // circles that stand for the body when it bumps into things: four at the corners, two big ones at the ends, the sides between
    var r = Math.min(0.34, t.wid * 0.3), x = t.wid / 2 - r, z = t.len / 2 - r, R = t.wid / 2 - 0.02, B = t.ball = []; [z, -z].forEach(function (q) { B.push([x, q + t.oz, r], [-x, q + t.oz, r]); B.push([0, (Math.abs(q) + r - R) * (q > 0 ? 1 : -1) + t.oz, R]); });
    var n = Math.ceil(t.len / 1.5); for (var i = 1; i < n; i++) { var zz = -z + 2 * z * i / n + t.oz; B.push([x, zz, r], [-x, zz, r]); } t.reach = Math.hypot(t.wid / 2, t.len / 2 + Math.abs(t.oz)) + 0.1; return t;
  };

  // ------------------------------------------------------------------ in and out of the world
  function hexOf(kind) { return C.colour(kind, Math.random()); }
  V.spawn = function (kind, x, z, yaw, hex, yNear, num) {
    var ty = V.type(kind); if (!ty) { console.error('no such vehicle: ' + kind); return null; } kind = ty.kind; hex = hex || ty.hex || hexOf(kind);
    var y = ty.water ? W.water : W.ground(x, z, (yNear == null ? (W.terrainH ? W.terrainH(x, z) : 0) : yNear) + 1.2).y, g = new T.Group(), wh = new T.Object3D(); g.visible = false; g.userData.wheel = wh; var se = ty.seat; wh.position.set(se[0], se[1] + 0.32, se[2] + 0.42); wh.rotation.order = 'YXZ'; wh.rotation.x = -0.42; g.add(wh);
    var v = { type: kind, ty: ty, g: g, h: null, hex: hex, pos: new T.Vector3(x, y, z), yaw: yaw || 0, vx: 0, vz: 0, w: 0, v: 0, slip: 0, steer: 0, st: 0, vy: 0, pitch: 0, roll: 0, vp: 0, vr: 0, nf: G9 / 2, nr: G9 / 2, air: false, ctl: null, driver: null, hp: 100, dead: false, turn: Math.random() * 6, lift: new Float32Array(10), gnd: new Float32Array(4), gv: new Float32Array(4), load: 0, rpm: 0, gear: 1, cut: 0, screech: 0, ax: 0, ay: 0, tyres: [1, 1, 1, 1], bits: 0, still: 0, asleep: false, rail: false, siren: 0, ind: 0, lights: null, locked: false, dirt: 0.12 + Math.random() * 0.5, lamp: {}, uid: ++V.n };
    v.h = C.add(kind, hex, num); v.num = v.h ? v.h.num : num; if (v.h) C.dirt(v.h, v.dirt); g.position.copy(v.pos); g.rotation.set(0, v.yaw, 0, 'YXZ'); RP.R.scene.add(g); heights(v, true);
    v.box = W.addBox({ x: x, z: z, y0: y + 0.05, y1: y + ty.h, hx: ty.wid / 2, hz: ty.len / 2, yaw: v.yaw, mat: 'car', cover: true, kind: 'car', dyn: true }); v.box.veh = v; v.box.onHit = shot.bind(null, v); sync(v);
    V.list.push(v); return v;
  };
  V.remove = function (v) { var i = V.list.indexOf(v); if (i < 0) return; V.list.splice(i, 1); if (v.g.parent) v.g.parent.remove(v.g); if (v.h) C.free(v.h); v.h = null; W.drop(v.box); if (v.driver) { v.driver.vehicle = null; v.driver = null; } };
  V.clear = function () { while (V.list.length) V.remove(V.list[V.list.length - 1]); };
  V.prewarm = function () {};
  function sync(v) { var t = v.ty, c = Math.cos(v.yaw), s = Math.sin(v.yaw); W.shift(v.box, v.pos.x + s * t.oz, v.pos.z + c * t.oz, v.yaw, v.pos.y + 0.05, v.pos.y + t.h); }
  V.syncBox = sync;
  V.place = function (v, x, y, z, yaw, speed) {
    var d = yaw - v.yaw; v.w = M.wrap(d) * 60; v.pos.set(x, y, z); v.yaw = yaw; v.v = speed; v.vx = Math.sin(yaw) * speed; v.vz = Math.cos(yaw) * speed; v.steer = M.clamp(speed > 0.5 ? Math.atan(v.w * v.ty.wb / speed) : v.steer, -0.6, 0.6); v.turn += speed / 60 / v.ty.wheelR; v.slip = 0; v.asleep = false; sync(v);
  };
  V.seat = function (v, i, out) { var se = v.ty.seat, x = i & 1 ? -se[0] : se[0], z = i > 1 ? (C.kinds[v.type].bench || se[2] - 0.85) : se[2], c = Math.cos(v.yaw), s = Math.sin(v.yaw); return out.set(v.pos.x + x * c + z * s, v.pos.y + se[1] - (C.SUNK[v.type] || 0), v.pos.z - x * s + z * c); };

  // ------------------------------------------------------------------ driving
  var PEAK = 0.384;   // 22 degrees
  function curve(a) { var x = a / PEAK; if (x < 1) return Math.sin(PI / 2 * Math.pow(x, 0.82)); x = Math.min(1, (x - 1) / 1.3); return 1 - 0.19 * x * x * (3 - 2 * x); }
  function lockAt(t, sp, mu) { return Math.min(t.lock, t.wb * mu * G9 / Math.max(1, sp * sp) * 1.05 + 0.26 * t.turn); }
  // whether the tail may come round under power: yours may; whoever else drives keeps to what the road and the story ask of them
  V.play = function (v) { return v.wild || v.driver && v.driver === RP.G.player; };
  // what is left of the engine at its health: nothing to notice down to 70, then less and less, and below 35 it misses now and then
  function health(v, dt) { if (v.hp >= 70) return 1; if (v.hp < 35 && !v.ty.two) { v.missT = (v.missT == null ? 1 : v.missT) - dt; if (v.missT < 0) { v.missT = 0.5 + Math.random() * (0.5 + v.hp * 0.06); v.cut = Math.max(v.cut, 0.10 + Math.random() * 0.16); } } return 0.5 + 0.5 * v.hp / 70; }
  // the ground under each wheel (front left, front right, rear left, rear right)
  function heights(v, now) {
    var t = v.ty, c = Math.cos(v.yaw), s = Math.sin(v.yaw), tw = t.two ? 0 : t.track / 2, zb = t.wb / 2, i, b = v.box, off = b && b.off; if (b) b.off = true;   // (its own bonnet is not ground)
    for (i = 0; i < 4; i++) { if (t.two && (i & 1)) { v.gnd[i] = v.gnd[i - 1]; v.gv[i] = v.gv[i - 1]; continue; } var x = i & 1 ? -tw : tw, z = i < 2 ? zb : -zb, h = W.ground(v.pos.x + x * c + z * s, v.pos.z - x * s + z * c, v.pos.y + 0.5, 0.35).y, o = v.gnd[i]; if (now) { v.gnd[i] = h; v.gv[i] = 0; } else { v.gnd[i] = o + M.clamp(h - o, -0.09, 0.055); v.gv[i] = (v.gnd[i] - o) * 60; } }   // (a tyre climbs a kerb over a few hundredths of a second)
    if (b) b.off = off;
  }
  // a bike knocked over: it tips to the side it was pushed to (v.fallen: 1 or -1), faster the further it leans, bounces once
  // on its handlebar, scrapes to a stop and lies there until somebody gets on it
  function lie(v, dt) {
    var flat = Math.atan(2.2 / v.ty.wid), sp = Math.hypot(v.vx, v.vz), k; v.vr = 0;
    if (v.tip) { v.tip += (3 + 11 * Math.sin(Math.max(0, v.lay))) * dt; v.lay += v.tip * dt; if (v.lay >= flat) { v.lay = flat; v.tip = v.tip > 1.4 ? -v.tip * 0.22 : 0; } v.still = 0; }
    v.roll = -v.fallen * v.lay;
    if (sp > 0) { k = Math.max(0, 1 - 5.5 * dt / sp); v.vx *= k; v.vz *= k; v.w *= 1 - Math.min(1, 4 * dt); }
  }
  V.topple = function (v, side) { if (!v.ty.two || v.driver || v.fallen) return; v.fallen = side < 0 ? -1 : 1; v.lay = -v.roll * v.fallen; v.tip = 1.2; v.asleep = false; v.still = 0; };
  function springs(v, dt) {
    var t = v.ty, tw = t.two ? 0 : t.track / 2, zb = t.wb / 2, sum = 0, mp = 0, mr = 0, nf = 0, nr = 0;
    for (var i = 0; i < 4; i++) {
      var x = i & 1 ? -tw : tw, z = i < 2 ? zb : -zb, flat = v.tyres[i] ? 0 : 0.055, d = v.gnd[i] - flat - (v.pos.y - z * v.pitch + x * v.roll), dv = v.gv[i] - (v.vy - z * v.vp + x * v.vr), f = 0;
      if (d > -0.13) { f = G9 / 4 + t.k * d / 4 + t.d * dv / 4; if (d > 0.09) f += t.k * (d - 0.09) * 1.6; if (f < 0) f = 0; } v.lift[i] = M.clamp(d + flat, -0.10, 0.11);
      sum += f; mp -= z * f; mr += x * f; if (i < 2) nf += f; else nr += f;
    }
    v.vy += (sum - G9 * (sum < 0.5 ? 1.35 : 1)) * dt; v.vp += (mp - v.ax * t.cg * (t.two ? 0.22 : 0.85)) / t.ky2 * dt; v.vr += (mr + v.ay * t.cg * 0.72) / t.kx2 * dt; v.vp *= 1 - 0.8 * dt; v.vr *= 1 - 0.8 * dt;
    v.pos.y += v.vy * dt; v.pitch += v.vp * dt; v.roll += v.vr * dt; v.air = sum < 0.5; v.nf = nf; v.nr = nr;
    // (it can't sink through the road, nor turn over: there is no way to climb out of a car on its roof)
    var low = Math.min(v.gnd[0], v.gnd[1], v.gnd[2], v.gnd[3]) - 0.16; if (v.pos.y < low) { v.pos.y = low; if (v.vy < 0) v.vy = 0; } if (Math.abs(v.pitch) > 0.5) { v.pitch = M.clamp(v.pitch, -0.5, 0.5); v.vp = 0; } if (t.two) { if (v.fallen && !v.driver) lie(v, dt); else { var ln = v.driver || v.ctl || Math.abs(v.v) > 1 ? -Math.atan(M.clamp(v.ay / G9, -1.1, 1.1)) * 0.92 : -0.15; v.vr = 0; v.roll += (ln - v.roll) * Math.min(1, 7 * dt); } } else v.roll = M.clamp(v.roll, -0.42, 0.42);
  }
  function drive(v, dt) {
    var t = v.ty, q = v.ctl, thr = 0, br = 0, st = 0, hand = 0; if (q) { thr = M.clamp(q.throttle || 0, -1, 1); br = M.clamp(q.brake || 0, 0, 1); st = M.clamp(q.steer || 0, -1, 1); hand = q.hand ? 1 : 0; } else br = v.driver ? 0 : 0.35;
    if (v.dead) { thr = 0; br = Math.max(br, 0.12); }
    var s = Math.sin(v.yaw), c = Math.cos(v.yaw), vf = v.vx * s + v.vz * c, vl = v.vx * c - v.vz * s, sp = Math.hypot(vf, vl), mu = t.mu * (1 - 0.18 * M.clamp(RP.Weather ? RP.Weather.wet || 0 : 0, 0, 1)) * (v.soft || 1), back = false;
    if (thr < 0) { if (vf > 0.7) { br = Math.max(br, -thr); thr = 0; } else back = true; } else if (thr > 0 && vf < -0.7) { br = Math.max(br, thr); thr = 0; }
    // the wheel: quick when slow, calmer when fast; in a slide the front wheels swing toward where the car is going
    var beta = sp > 2.5 ? Math.atan2(vl, Math.abs(vf)) : 0, lock = lockAt(t, sp, mu), want = st * lock; if (vf > 4) want += M.clamp(beta, -0.6, 0.6) * M.clamp((Math.abs(beta) - 0.03) * 9, 0, 1) * (0.86 - 0.34 * Math.abs(st) * (st * beta < 0 ? 1 : 0)); want = M.clamp(want, -t.lock, t.lock);
    v.steer += M.clamp(want - v.steer, -1, 1) * Math.min(1, (st ? 9.5 : 12) * dt); var de = v.steer; if (!v.tyres[0]) de += 0.014; if (!v.tyres[1]) de -= 0.014; de += v.bend || 0;
    // the engine: gears by speed, a breath between them
    var top = back ? 11 : t.top, a = 0; var gs = t.gears, gr = 1 + Math.min(gs - 1, Math.floor(gs * Math.pow(M.clamp(sp / t.top, 0, 0.999), 0.72))); if (gr < v.gear && sp > t.top * Math.pow((v.gear - 1) / gs, 1 / 0.72) * 0.90) gr = v.gear;   // (down only well below where it went up)
    if (gr !== v.gear) { if (gr > v.gear && thr > 0.3) v.cut = 0.13; v.gear = gr; } v.cut = Math.max(0, v.cut - dt);
    var g0 = t.top * Math.pow((gr - 1) / gs, 1 / 0.72), g1 = t.top * Math.pow(gr / gs, 1 / 0.72); v.rpm += ((back ? 0.3 + sp / 14 : v.air && thr ? 0.95 : gr === 1 ? 0.14 + 0.8 * Math.max(sp / g1, thr * 0.35) : 0.42 + 0.55 * (sp - g0) / (g1 - g0)) - v.rpm) * Math.min(1, 9 * dt); v.load += (Math.abs(thr) - v.load) * Math.min(1, 8 * dt);
    if (thr && Math.abs(vf) < top) a = Math.min(t.a0, t.P / Math.max(2, Math.abs(vf))) * thr * (v.cut > 0 ? 0.2 : 1) * (back ? 0.62 : 1) * health(v, dt);
    // each axle: what it carries, how it slips, what it gives
    var nf = Math.min(v.nf, 12) * mu * t.bias * (v.tyres[0] && v.tyres[1] ? 1 : 0.72), nr = Math.min(v.nr, 12) * mu * (2 - t.bias) * (v.tyres[2] && v.tyres[3] ? 1 : 0.72), la = t.wb / 2, cd = Math.cos(de), sd = Math.sin(de);
    var lf = (vl + v.w * la) * cd - vf * sd, gf = vf * cd + (vl + v.w * la) * sd, lr = vl - v.w * la, B = Math.min(t.brake * br, Math.abs(vf) / dt * 0.9), bs = nf / Math.max(0.1, nf + nr), sg = vf > 0 ? 1 : vf < 0 ? -1 : 0;
    var wild = V.play(v), give = t.drive === 'r' && wild ? t.wild : 0.72;
    if (t.drive === 'r' && !hand && a > 0) { var ask = Math.min(1, Math.atan2(Math.abs(lr), Math.abs(vf) + 0.6) / PEAK * 1.5); a = Math.min(a, nr * (1 - (wild ? t.aid : Math.max(t.aid, 0.85)) * ask)); }   // it holds the engine back while the rear is busy cornering
    var xf = (t.drive === 'f' ? a : t.drive === 'a' ? a * 0.42 : 0) - sg * B * bs, xr = (t.drive === 'r' ? a : t.drive === 'a' ? a * 0.58 : 0) - sg * B * (1 - bs), idle = sg * Math.min(Math.abs(vf) / dt * 0.5, (thr ? 0 : 0.7) + 0.14 + 14 * Math.abs(v.bend || 0) + t.cd * vf * vf);
    if (v.dead) idle += sg * Math.min(Math.abs(vf) / dt * 0.3, 1.2); var spin = Math.max(0, Math.abs(xf) - nf, Math.abs(xr) - nr);
    xf = M.clamp(xf, -nf, nf); xr = M.clamp(xr, -nr, nr); var sf = nf > 0.01 ? Math.sqrt(1 - 0.72 * xf * xf / (nf * nf)) : 0, sr = nr > 0.01 ? Math.sqrt(1 - (sg * xr > 0 ? give : 0.72) * xr * xr / (nr * nr)) : 0;
    if (hand) { sr *= 0.30; xr = -M.clamp(vf / Math.max(0.5, sp), -1, 1) * Math.min(nr * 0.72, Math.abs(vf) / dt * 0.6); }
    var af = Math.atan2(Math.abs(lf), Math.abs(gf) + 0.6), ar = Math.atan2(Math.abs(lr), Math.abs(vf) + 0.6), yf = -Math.sign(lf) * Math.min(curve(af) * nf * sf, Math.abs(lf) / dt * 0.42), yr = -Math.sign(lr) * Math.min(curve(ar) * nr * sr, Math.abs(lr) / dt * 0.42);
    var Fl = yf * cd + xf * sd + yr, Ff = xf * cd - yf * sd + xr - idle, tq = la * (yf * cd + xf * sd) - la * yr;
    if (t.two) {   // a two-wheeler goes where it is pointed, as far as its tyres hold; the back wheel can be locked, but it never falls over
      var cap = mu * G9 * 0.86 / Math.max(2.5, Math.abs(vf)), go = M.clamp(vf * Math.tan(v.steer) / t.wb, -cap, cap); tq = (go * (hand ? 1.35 : 1) - v.w) * t.kz2 * (v.air ? 0 : 9); Fl = v.air ? 0 : M.clamp(-vl * (hand ? 2.4 : 9), -mu * G9, mu * G9);
    }
    // it goes where the wheel points and no further: the tail settles at once when you let go of a key at speed. It lets go of you for the handbrake, for a real slide and for a bootful of throttle
    if (!hand && !t.two && !v.air && vf > 6) { var most = mu * G9 * 0.95 / vf, wr = M.clamp(vf * Math.tan(st * lock) / t.wb, -most, most), firm = 6 * M.smooth((vf - 6) / 14) * (1 - M.smooth((Math.abs(beta) - 0.16) / 0.16)); v.w += (wr - v.w) * Math.min(1, firm * dt); }
    v.w += tq / t.kz2 * dt; v.w *= 1 - (0.5 + 2.6 * M.clamp((Math.abs(beta) - 0.55) * 2.5, 0, 1)) * dt; if (v.air) v.w *= 1 - 0.3 * dt; if (sp < 0.4 && !thr) v.w *= 0.8;
    if (sp < 0.25 && !thr && !v.air) { v.vx *= 0.7; v.vz *= 0.7; Ff = Fl = 0; }
    v.vx += (Ff * s + Fl * c) * dt; v.vz += (Ff * c - Fl * s) * dt; v.ax += (Ff - v.ax) * Math.min(1, 14 * dt); v.ay += (Fl - v.ay) * Math.min(1, 14 * dt);
    v.yaw = M.wrap(v.yaw + v.w * dt); v.slip = beta; v.v = v.vx * Math.sin(v.yaw) + v.vz * Math.cos(v.yaw);
    var sc = v.air || sp < 3 ? 0 : M.clamp(Math.max(ar - 0.20, af - 0.30, hand && sp > 3 ? 0.35 : 0, br > 0.92 && sp > 6 ? 0.12 : 0, spin * 0.03) * 3.2, 0, 1); v.screech += (sc - v.screech) * Math.min(1, 14 * dt); var off = t.drive === 'r' && t.a0 > 6.5 && thr > 0.95 && !v.air && vf > -0.2 && vf < 8 && v.load > 0.5 && V.play(v) && !(v.soft < 1) ? 0.62 * (1 - vf / 8) : 0; if (off > v.screech) v.screech = off;   // (a strong car pulls away with its back wheels spinning: to be seen and heard, the push is the same)
    var sk = v.air || sp < 1.5 && !(spin > 1) ? 0 : 1, lock = br > 0.92 && sp > 6 ? 0.085 : 0; v.skF = sk * M.clamp(Math.max(af - 0.30, lock) * 3.2, 0, 1); v.skR = Math.max(off, sk * M.clamp(Math.max(ar - 0.20, hand && sp > 3 ? 0.35 : 0, lock, spin * 0.05) * 3.2, 0, 1));   // (what js/skids.js draws: each pair on its own)
  }

  // ------------------------------------------------------------------ bumping into things
  var _near = [], _l = { x: 0, z: 0 }, _n = { x: 0, z: 0 }; _near._raw = true;
  function overlap(b, x, z, r) {   // how deep a circle is in a box; the way out in _n
    W.toLocal(b, x, z, _l); var cx = M.clamp(_l.x, -b.hx, b.hx), cz = M.clamp(_l.z, -b.hz, b.hz), ex = _l.x - cx, ez = _l.z - cz, d2 = ex * ex + ez * ez, nx, nz, pen; if (d2 >= r * r) return 0;
    if (d2 > 1e-8) { var d = Math.sqrt(d2); nx = ex / d; nz = ez / d; pen = r - d; } else { var px = b.hx - Math.abs(_l.x), pz = b.hz - Math.abs(_l.z); if (b.face) { nx = 0; nz = -1; pen = _l.z + b.hz + r; } else if (px < pz) { nx = Math.sign(_l.x) || 1; nz = 0; pen = px + r; } else { nx = 0; nz = Math.sign(_l.z) || 1; pen = pz + r; } }
    W.toWorldDir(b, nx, nz, _n); return pen;
  }
  function bump(v, dt) {
    var t = v.ty, n = 0, big = 0, bx = 0, bz = 0, bnx = 0, bnz = 0, who = null, wmat = null, pre = v.v; W.near(v.pos.x, v.pos.z, t.reach + 0.3, _near); n = W.nearN; if (n < 2) return;   // (its own box is one)
    for (var i = 0; i < n; i++) {
      var b = _near[i]; if (b.veh === v || b.off || b.nocol || b.y0 >= v.pos.y + t.h * 0.9 || b.y1 <= v.pos.y + 0.1) continue; var o = b.veh, bd = Math.hypot(b.x - v.pos.x, b.z - v.pos.z); if (bd > b.r + t.reach + 0.2) continue;
      var c = Math.cos(v.yaw), s = Math.sin(v.yaw), deep = 0, nx = 0, nz = 0, px = 0, pz = 0, B = t.ball;
      for (var k = 0; k < B.length; k++) { var x = v.pos.x + B[k][0] * c + B[k][1] * s, z = v.pos.z - B[k][0] * s + B[k][1] * c, p = overlap(b, x, z, B[k][2]); if (p > deep) { W.toLocal(b, x, z, _l); if (W.topAt(b, M.clamp(_l.z, -b.hz, b.hz)) <= v.pos.y + 0.36) continue; if (b.ramp && W.topAt(b, M.clamp(_l.z, -b.hz, b.hz)) - 1.5 >= v.pos.y + t.h * 0.9) continue; deep = p; nx = _n.x; nz = _n.z; px = x - nx * (B[k][2] - p); pz = z - nz * (B[k][2] - p); } }
      if (!deep) continue; if (b.onCar && b.onCar(v, Math.hypot(v.vx, v.vz), nx, nz)) continue;
      if (b.parked && RP.Parked) { o = RP.Parked.wake(b); if (o) b = o.box; } if (o && o.rail && Math.abs(v.v - o.v) > 0.5) o.rail = false;
      var rx = px - v.pos.x, rz = pz - v.pos.z, im = 1 / t.kg, ii = 1 / (t.kg * t.kz2), a = rz * nx - rx * nz, ux = v.vx + v.w * rz, uz = v.vz - v.w * rx, om = 0, oi = 0, ox = 0, oz = 0, oa = 0;
      if (o) { om = o.rail ? 0 : 1 / o.ty.kg; oi = o.rail ? 0 : 1 / (o.ty.kg * o.ty.kz2); ox = px - o.pos.x; oz = pz - o.pos.z; oa = oz * nx - ox * nz; ux -= o.vx + o.w * oz; uz -= o.vz - o.w * ox; }
      var share = o && !o.rail ? om / (im + om) : 0; v.pos.x += nx * deep * (1 - share); v.pos.z += nz * deep * (1 - share); if (o && share) { o.pos.x -= nx * deep * share; o.pos.z -= nz * deep * share; o.asleep = false; o.still = 0; }
      var vn = ux * nx + uz * nz; if (vn >= 0) continue; var e = vn < -3 ? 0.12 : 0, j = -(1 + e) * vn / (im + om + a * a * ii + oa * oa * oi), tx = -nz, tz = nx, vt = ux * tx + uz * tz, ta = rz * tx - rx * tz, oa2 = oz * tx - ox * tz, jt = M.clamp(-vt / (im + om + ta * ta * ii + oa2 * oa2 * oi), -0.28 * j, 0.28 * j);
      v.vx += (j * nx + jt * tx) * im; v.vz += (j * nz + jt * tz) * im; v.w += (j * a + jt * ta) * ii; if (o && !o.rail) { o.vx -= (j * nx + jt * tx) * om; o.vz -= (j * nz + jt * tz) * om; o.w -= (j * oa + jt * oa2) * oi; }
      var dv = j * im; if (Math.abs(vt) > 4 && RP.FX && RP.FX.sparks && Math.random() < 0.3 && b.mat !== 'dirt' && b.mat !== 'wood') RP.FX.sparks(px, v.pos.y + 0.5, pz, nx, 0.2, nz, 2);
      if (o) { var odv = j * om; if (odv > 1.6) V.damage(o, (odv - 1.6) * 2.4, px, v.pos.y + 0.55, pz, -nx, -nz, odv); if (odv > 1.6) { if (o.ty.two && !o.ctl && !o.rail) V.topple(o, nz * Math.sin(o.yaw) - nx * Math.cos(o.yaw)); o.hit = Math.max(o.hit || 0, odv); if (odv > 2.5) RP.emit('crash', { v: o, with: v, dv: odv, pos: { x: px, y: v.pos.y + 0.5, z: pz } }); } }
      if (dv > big) { big = dv; bx = px; bz = pz; bnx = nx; bnz = nz; who = o; wmat = b.mat; }
    }
    if (big > 1.6) { v.hit = Math.max(v.hit || 0, big); V.damage(v, (big - 1.6) * (v.driver && v.driver === RP.G.player ? 1.5 : 2.4), bx, v.pos.y + 0.55, bz, bnx, bnz, big); if (big > 2.5) RP.emit('crash', { v: v, with: who, dv: big, pos: { x: bx, y: v.pos.y + 0.5, z: bz }, mat: wmat }); }
    v.v = v.vx * Math.sin(v.yaw) + v.vz * Math.cos(v.yaw); if (pre * v.v < 0 && Math.abs(v.v) > 4) { var f = 4 / Math.abs(v.v); v.vx *= f; v.vz *= f; v.v *= f; }
  }

  // ------------------------------------------------------------------ damage
  // (x, y, z): where, in the world; (nx, nz): the way it pushes the car; dv how hard (m/s), for the dent
  V.damage = function (v, amount, x, y, z, nx, nz, dv) {
    v.hp -= amount; var was = v.hp + amount, t = v.ty, c = Math.cos(v.yaw), s = Math.sin(v.yaw);
    if (x != null && v.h) {
      var dx = x - v.pos.x, dz = z - v.pos.z, lx = dx * c - dz * s, lz = dx * s + dz * c, mx = nx * c - nz * s, mz = nx * s + nz * c, ly = M.clamp(y - v.pos.y, 0.3, t.h), dir = Math.abs(mz) > Math.abs(mx) ? (mz < 0 ? 0 : 1) : mx < 0 ? 2 : 3, dep = M.clamp(((dv || amount * 0.4) - 1.2) * 0.021, 0, 0.32);
      if (dep > 0.008) C.dent(v.h, lx, ly, lz, dep, dir); if (RP.Loose && dv > 5) RP.Loose.hit(v, lx, lz, dir, dv); var bits = v.bits, z1 = t.len / 2 + t.oz, z0 = -t.len / 2 + t.oz; dv = dv || 0;
      if (dv > 4.5 && lz > z1 - 0.7 && (dir === 0 || dv > 7)) { if (lx > -0.35) bits |= 1 << 5; if (lx < 0.35) bits |= 1 << 6; } if (dv > 4.5 && lz < z0 + 0.7 && (dir === 1 || dv > 7)) { if (lx > -0.35) bits |= 1 << 7; if (lx < 0.35) bits |= 1 << 8; }
      if (dv > 9 && dir === 0) bits |= 2; if (dv > 9 && dir === 1) bits |= 4; if (dv > 6 && dir > 1) bits |= 1 << (dir === 2 ? 3 : 4); if (dv > 12 && dir < 2 && Math.abs(lx) > t.wid * 0.25) v.tyres[(dir === 0 ? 0 : 2) + (lx > 0 ? 0 : 1)] = 0;
      // a hard knock at a front corner bends its wheel: from then on it pulls to that side and rubs, until it is mended
      if (!t.two && dv > 5 && lz > z1 - 1.5 && Math.abs(lx) > t.wid * 0.22) v.bend = M.clamp((v.bend || 0) + (lx > 0 ? 1 : -1) * Math.min(0.006, (dv - 5) * 0.0008 + 0.001), -0.010, 0.010);
      if (bits !== v.bits) { var glass = (bits & 30) !== (v.bits & 30); v.bits = bits; C.broken(v.h, bits); if (glass && RP.FX && RP.FX.glassBurst) { RP.FX.glassBurst(x, y + 0.3, z, nx, nz); if (RP.Audio && RP.Audio.glass) RP.Audio.glass(v.pos); } }
    }
    if (v.hp <= 0 && was > 0) { v.hp = 0; v.dead = true; v.deadT = 0; v.willBurn = (dv || 0) > 11 || Math.random() < 0.35; RP.emit('wreck', v); if (v.driver && v.driver === RP.G.player) RP.emit('callout', RP.t('The {v} is finished', { v: RP.t(t.name) })); }
    if (v.hp < 0) v.hp = 0;
  };
  V.mend = function (v) { v.hp = 100; v.dead = v.burning = v.burnt = false; v.willBurn = false; v.bits = v.bend = 0; v.tyres = [1, 1, 1, 1]; if (RP.Loose) RP.Loose.mend(v); if (v.h) { C.mend(v.h); C.color(v.h, v.hex); C.dirt(v.h, v.dirt = 0); } v.asleep = false; };
  function shot(v, hit, dir, def) {
    var dmg = def && def.dmg || 10; if (!hit) return; var t = v.ty, c = Math.cos(v.yaw), s = Math.sin(v.yaw), dx = hit.x - v.pos.x, dz = hit.z - v.pos.z, lx = dx * c - dz * s, lz = dx * s + dz * c, ly = hit.y - v.pos.y, i, z1 = t.len / 2 + t.oz;
    for (i = 0; i < 4; i++) if (Math.abs(lz - (i < 2 ? t.wb / 2 : -t.wb / 2)) < t.wheelR && ly < t.wheelR * 1.7 && (lx > 0) === !(i & 1) && Math.abs(lx) > t.wid * 0.3) { if (v.tyres[i]) { v.tyres[i] = 0; v.asleep = false; v.still = 0; if (RP.Audio && RP.Audio.impact) RP.Audio.impact('car', v.pos, 1); } return; }
    var belt = t.h * 0.64, bit = 0; if (ly > belt) bit = Math.abs(lx) > t.wid * 0.36 ? (lx > 0 ? 3 : 4) : lz > 0 ? 1 : 2; else if (ly > t.h * 0.38 && Math.abs(lx) > t.wid * 0.26) bit = lz > z1 - 0.35 ? (lx > 0 ? 5 : 6) : lz < z1 - t.len + 0.35 ? (lx > 0 ? 7 : 8) : 0;
    if (bit) { if (!(v.bits >> bit & 1)) { v.bits |= 1 << bit; if (v.h) C.broken(v.h, v.bits); if (RP.FX && RP.FX.glassBurst) RP.FX.glassBurst(hit.x, hit.y, hit.z, dir ? -dir.x : 0, dir ? -dir.z : 1); } } else if (v.h) C.dent(v.h, lx, ly, lz, 0.012, Math.abs(lz) > t.len * 0.42 ? (lz > 0 ? 0 : 1) : lx > 0 ? 2 : 3);
    V.damage(v, dmg * (v.driver && v.driver === RP.G.player ? 0.16 : 0.3)); if (v.driver && v.driver.alive && ly > belt && v.driver.takeDamage) v.driver.takeDamage(dmg * 0.6, { dir: dir, bullet: true, weapon: def, point: new T.Vector3(hit.x, hit.y, hit.z) });
  }
  // smoke from a third of its health; when it is finished it stops, and may catch fire, which burns itself out
  function ail(v, dt) {
    var t = v.ty, c = Math.cos(v.yaw), s = Math.sin(v.yaw), z = t.len / 2 + t.oz - 0.7, F = RP.FX, near = RP.G.focus ? Math.hypot(RP.G.focus.x - v.pos.x, RP.G.focus.z - v.pos.z) < 120 : true; if (v.dead) v.deadT += dt;
    if (v.dead && v.willBurn && !v.burning && !v.burnt && v.deadT > 3.5) { v.burning = 20; RP.emit('fire', { v: v, pos: v.pos }); if (v.driver && v.driver === RP.G.player) RP.emit('callout', RP.t('It’s on fire. Get out!')); }
    if (v.burning) { v.burning -= dt; if (v.burning <= 0) { v.burning = 0; v.burnt = true; v.bits |= 1023; v.tyres = [0, 0, 0, 0]; v.asleep = false; v.still = 0; if (v.h) { C.broken(v.h, v.bits); C.color(v.h, '#1d1814'); C.dirt(v.h, 1); } } if (v.driver && v.driver.takeDamage) v.driver.takeDamage(9 * dt, { fire: true }); }
    v.puff = (v.puff || 0) - dt; if (v.puff > 0 || !near || !F || !F.dust || v.burnt && v.deadT > 60) return; v.puff = v.burning ? 0.05 : v.dead ? 0.12 : 0.1 + v.hp * 0.008; var x = v.pos.x + s * z + (Math.random() - 0.5) * 0.7 * c, zz = v.pos.z + c * z - (Math.random() - 0.5) * 0.7 * s, y = v.pos.y + t.h * 0.62;
    if (v.burning) { if (F.fire) F.fire(x, y, zz, 1); else { F.dust(x, y, zz, 0, 1, 0, '#ff8a2a', 1, 0.7, 1.4); F.dust(x, y + 0.5, zz, 0, 1, 0, '#191615', 1, 1.3, 1.6); } } else F.dust(x, y, zz, 0, 1, 0, v.dead ? '#262423' : v.hp < 16 ? '#4a4846' : '#a8a6a2', 1, 0.9, 0.7);
  }

  // ------------------------------------------------------------------ people in the way: thrown if they fight, shoved clear if they don't
  var _imp = new T.Vector3();
  function people(v) {
    var E = RP.G.ents, sp = Math.hypot(v.vx, v.vz); if (!E || sp < 0.8) return; var t = v.ty, c = Math.cos(v.yaw), s = Math.sin(v.yaw), hx = t.wid / 2 + 0.3, hz = t.len / 2 + 0.3, ux = v.vx / sp, uz = v.vz / sp;
    for (var i = 0; i < E.length; i++) {
      var e = E[i]; if (!e.pos || e.vehicle || e.car || e === v.driver || e.ghost) continue; var dx = e.pos.x - v.pos.x, dz = e.pos.z - v.pos.z, d2 = dx * dx + dz * dz; if (d2 > 100) continue; var civ = e.team === 'civ' || e.civ;
      if (civ && sp > 3 && !v.rail && e.scare && d2 < 81) e.scare(v.pos, 4); if (d2 > t.reach * t.reach + 1) continue; var lx = dx * c - dz * s, lz = dx * s + dz * c - t.oz; if (Math.abs(lx) > hx || Math.abs(lz) > hz || Math.abs(e.pos.y - v.pos.y) > 1.6) continue;
      if (civ || sp < 4 || !e.alive || !e.takeDamage) { var sd = lx < 0 ? -1 : 1, k = Math.min(0.12, hx - Math.abs(lx) + 0.05); e.pos.x += sd * c * k; e.pos.z -= sd * s * k; if (civ && sp > 4 && !e.bumped) { e.bumped = true; if (e.knock) e.knock(ux * sp, uz * sp); RP.emit('crime', { kind: 'hitrun', pos: v.pos, by: v.driver, victim: e, loud: 40 }); } continue; }
      if (e.state === 'ragdoll' || v.rail && e !== RP.G.player) continue; if (e === RP.G.player && !v.ai && !v.siren && v.ctl == null) continue;
      _imp.set(ux, 0.4, uz); e.takeDamage(sp * (e === RP.G.player ? 3 : 7), { dir: _imp.clone().normalize(), force: Math.min(6, sp * 0.4), from: v.driver, vehicle: true }); if (e === RP.G.player && e.alive && RP.Player && RP.Player.tumble) RP.Player.tumble(e, new T.Vector3(ux * sp * 0.5, 2.5, uz * sp * 0.5)); v.vx *= 0.93; v.vz *= 0.93; if (RP.Audio && RP.Audio.impact) RP.Audio.impact('car', e.pos, 1.5);
    }
  }

  // ------------------------------------------------------------------ the simulation
  function one(v, dt) {
    if (v.hp < 34 || v.burning) ail(v, dt); if (v.rail) return; if (v.ty.water) { RP.Boats.sail(v, dt); bump(v, dt); RP.Boats.shore(v); sync(v); if (v.hit && !(v.driver && v.driver === RP.G.player)) v.hit = 0; return; }
    if (v.ty.air) { RP.Helis.fly(v, dt); bump(v, dt); RP.Helis.walls(v); if (!v.air) people(v); sync(v); if (v.hit && !(v.driver && v.driver === RP.G.player)) v.hit = 0; return; }
    var idle = !v.driver && (!v.ctl || v.dead); if (v.asleep) { if (idle) return; v.asleep = false; }
    var sp = Math.hypot(v.vx, v.vz), n = sp * dt > 0.32 ? 2 : 1, h = dt / n; heights(v); for (var i = 0; i < n; i++) { drive(v, h); v.pos.x += v.vx * h; v.pos.z += v.vz * h; bump(v, h); } springs(v, dt); v.turn += (v.ctl && v.ctl.hand && sp > 1 ? 0 : v.v) * dt / v.ty.wheelR;
    v.softT = (v.softT || 0) - 1; if (v.softT < 0) { v.softT = 8; var m = sp > 2 && !v.air ? W.ground(v.pos.x, v.pos.z, v.pos.y + 0.5, 0.35).mat : 'stone'; v.soft = m === 'dirt' ? 0.74 : m === 'water' ? 0.6 : 1; }
    if (v.pos.y < W.water - 0.9) { if (!v.dead) { v.hp = 0; v.dead = true; v.deadT = 0; v.willBurn = false; } v.vx *= 0.96; v.vz *= 0.96; if (v.driver) { RP.emit('callout', RP.t('Flooded')); V.exit(v.driver); } }
    sync(v); if (sp > 0.8) people(v); if (v.hit && !(v.driver && v.driver === RP.G.player)) v.hit = 0;
    if (idle && sp < 0.05 && Math.abs(v.w) < 0.02 && Math.abs(v.vy) < 0.03 && Math.abs(v.vp) + Math.abs(v.vr) < 0.02) { v.still += dt; if (v.still > 0.6) { v.asleep = true; v.vx = v.vz = v.w = v.v = v.vy = v.vp = v.vr = v.screech = 0; } } else v.still = 0;
  }
  V.step = function (dt) {
    var L = V.list, i, v, p = RP.G.player;
    for (i = 0; i < L.length; i++) { v = L[i]; if (!v.ppos) { v.ppos = v.pos.clone(); v.rpos = v.pos.clone(); } else v.ppos.copy(v.pos); v.pyaw = v.yaw; v.ppitch = v.pitch; v.proll = v.roll; if (v.driver && v.driver === p && v.stepped) { v.stepped = false; continue; } one(v, dt); }
    if (p && p.alive && p.state === 'move' && RP.HUD && !RP.HUD.interact) { var nv = V.near(p); V._near = nv; if (nv) RP.HUD.interact = RP.t(nv.ctl && !nv.driver ? 'Take the {v}' : 'Drive the {v}', { v: RP.t(nv.ty.name) }); } else V._near = null;
    for (i = 0; i < L.length; i++) { v = L[i]; if (v.driver && v.driver.state && (v.driver.state !== 'drive' || !v.driver.alive)) { v.driver.vehicle = null; v.driver = null; v.ctl = null; v.box.see = false; } }
  };
  V.update = V.step;   // (the older loop's name for it)

  // ------------------------------------------------------------------ drawing
  // between two steps (0 to 1): main.js does this for everybody it moves; a test page calls it itself
  V.blend = function (a) {
    for (var i = 0; i < V.list.length; i++) { var e = V.list[i]; if (!e.ppos) { e.ppos = e.pos.clone(); e.rpos = e.pos.clone(); e.pyaw = e.yaw; e.ppitch = e.pitch; e.proll = e.roll; } if (e.ppos.distanceToSquared(e.pos) > 9) { e.rpos.copy(e.pos); e.ryaw = e.yaw; e.rpitch = e.pitch; e.rroll = e.roll; } else { e.rpos.lerpVectors(e.ppos, e.pos, a); e.ryaw = e.pyaw + M.wrap(e.yaw - e.pyaw) * a; e.rpitch = e.ppitch + (e.pitch - e.ppitch) * a; e.rroll = e.proll + (e.roll - e.proll) * a; } }
  };
  var clock = 0, L0 = { head: 0, tail: 0, brake: 0, reverse: 0, left: 0, right: 0, inside: 0, sign: 0, red: 0, blue: 0 };
  // how full a bus is: packed to the shops and offices and home again, a few sleepy people at night. Open-top buses go out in the day; decided once for each
  function load(v) {
    if (v.ride != null) return v.ride; var h = RP.Clock && RP.Clock.h != null ? RP.Clock.h : 13, n = C.loads(v.h.kind), r = (v.uid * 0.618) % 1, full = v.h.kind === 'topdeck' ? (h > 9 && h < 20 ? 0.6 : -0.1) : h > 7 && h < 9.7 || h > 16 && h < 19 ? 0.8 : h > 23 || h < 5.5 ? 0.08 : h > 21 ? 0.25 : 0.5;
    return (v.ride = full < 0 ? -1 : M.clamp(Math.floor((full + (r - 0.5) * 0.55) * n), 0, n - 1));
  }
  function lamps(v) {
    var o = L0, on = !v.dead && (v.driver || v.ctl || v.rail), dark = v.lights != null ? v.lights : RP.night > 0.25 || RP.Weather && RP.Weather.wet > 0.4 ? 1 : 0, bl = clock % 0.72 < 0.38 ? 1 : 0, q = v.ctl;
    o.head = on && dark ? 1 : 0; o.tail = on ? (dark ? 1 : 0.02) : 0; o.brake = on && (q ? (q.brake > 0.05 || q.throttle < 0 && v.v > 0.7 || q.hand) : v.braking) || on && v.rail && v.braking ? 1 : 0; o.reverse = on && v.v < -0.4 && q && q.throttle < 0 ? 1 : 0; o.left = (v.ind === 1 || v.ind === 2) && bl ? 1 : 0; o.right = (v.ind === -1 || v.ind === 2) && bl ? 1 : 0; o.inside = on ? (dark && (v.type === 'bus' || v.type === 'topdeck') ? 2 : 1) : 0; o.sign = on && !v.taken && !(v.driver && v.driver === RP.G.player) ? 1 : 0;
    if ((v.siren || v.beacon) && !v.dead) { var f = (clock * 1.6 + v.uid * 0.37) % 1; o.red = f < 0.10 || f > 0.16 && f < 0.26 || f > 0.32 && f < 0.42 ? 1 : 0; f = (f + 0.5) % 1; o.blue = f < 0.10 || f > 0.16 && f < 0.26 || f > 0.32 && f < 0.42 ? 1 : 0; } else o.red = o.blue = 0; C.lamps(v.h, o);
  }
  // for whoever lights the night: every car with its headlamps on near a point, as [x, y, z of its nose, yaw, half its width] one after
  // the other in out (a Float32Array); gives back how many
  V.beams = function (x, z, r, out) { var n = 0, L = V.list; for (var i = 0; i < L.length && (n + 1) * 5 <= out.length; i++) { var v = L[i]; if (!v.h || !(v.h.l[0] > 0) || (v.bits & 96) === 96) continue; var P = v.rpos || v.pos, a = v.ryaw == null ? v.yaw : v.ryaw, f = v.ty.len / 2 + v.ty.oz, bx = P.x + Math.sin(a) * f, bz = P.z + Math.cos(a) * f; if (Math.abs(bx - x) > r || Math.abs(bz - z) > r) continue; out[n * 5] = bx; out[n * 5 + 1] = P.y + v.ty.h * 0.45; out[n * 5 + 2] = bz; out[n * 5 + 3] = a; out[n * 5 + 4] = v.ty.wid / 2; n++; } return n; };
  // what its lamps do to the street (night.js paints it): two pools of light in one beam, the glow of each lens, and the bar on a roof
  function shine(v, P, d) {
    var N = RP.Night, l = v.h.l; if (!N || !N.glow || v.ty.water) return; if (v.ty.air) return RP.Helis.shine(v, P); var bar = l[8] > 0 || l[9] > 0, night = RP.night > 0.2; if (!bar && (!night || !(l[0] > 0 || l[1] > 0.1))) return;
    var t = v.ty, a = v.ryaw == null ? v.yaw : v.ryaw, s = Math.sin(a), c = Math.cos(a), f = t.len / 2 + t.oz, k = t.len / 2 - t.oz, K = v.h.K, w = t.two ? 0 : K.head ? K.head[0] : t.wid * 0.37, y = P.y + (K.head ? K.head[1] : 0.8), w2 = t.two ? 0 : K.tail ? K.tail[0] : w, y2 = P.y + (K.tail ? K.tail[1] : 0.85), b = v.bits, i, m, n = t.two ? 1 : 2;
    if (night) {
      if (l[0] > 0 && (b & 96) !== 96 && d < 70) N.beam(P.x + s * f, y, P.z + c * f, s, c, 32, 0.34, 3.0, 2.8, 2.45);
      for (i = 0; i < n; i++) { m = i ? -1 : 1; if (l[0] > 0 && !(b >> (i ? 6 : 5) & 1)) N.glow(P.x + s * f + c * w * m, y, P.z + c * f - s * w * m, 0.42, 0.9, 0.87, 0.8); if (l[1] > 0.1 && !(b >> (i ? 8 : 7) & 1)) { var q = l[2] > 0 ? 0.42 : 0.22; N.glow(P.x - s * k + c * w2 * m, y2, P.z - c * k - s * w2 * m, q, 0.9, 0.05, 0.03); } }
    }
    if (bar && d < 110) { var h = P.y + t.h; if (l[8] > 0) { N.spot(P.x + c * 0.4, h, P.z - s * 0.4, 15, 1.3, 0.05, 0.04); N.glow(P.x + c * 0.4, h, P.z - s * 0.4, 0.7, 1, 0.05, 0.05); } if (l[9] > 0) { N.spot(P.x - c * 0.4, h, P.z + s * 0.4, 15, 0.06, 0.16, 1.5); N.glow(P.x - c * 0.4, h, P.z + s * 0.4, 0.7, 0.08, 0.2, 1); } }
  }
  var _look = new T.Vector3();
  var put = null;   // what the driver held, out of sight
  V.frame = function (dt, sdt) {
    var cam = RP.R.camera.position, p = RP.G.player; RP.R.camera.getWorldDirection(_look); clock += sdt == null ? dt : sdt; if (!RP.blend) V.blend(RP.G.alpha == null ? 1 : RP.G.alpha); if (put && !(p && p.vehicle)) { put.visible = true; put = null; }
    for (var i = 0; i < V.list.length; i++) {
      var v = V.list[i], P = v.rpos || v.pos, d = Math.hypot(P.x - cam.x, P.y - cam.y, P.z - cam.z);
      // (its own shape has come: changed when you aren't looking, or soon anyway if it matters which car it is)
      if (v.h && v.h.want && C.due(v.h) && (d > 90 || (P.x - cam.x) * _look.x + (P.z - cam.z) * _look.z < -4 || (v.keep || v.mission || v.driver === p || v.siren) && (v.dueT = (v.dueT || 0) + dt) > 0.5)) { C.free(v.h); v.h = null; v.drawn = -1; }
      if (!v.h) { v.h = C.add(v.type, v.hex, v.num); if (!v.h) continue; C.dirt(v.h, v.dirt); C.broken(v.h, v.bits); }
      var l = v.driver && v.driver === p ? 0 : C.lodAt(d - Math.max(0, v.ty.len / 2 - 2.6), v.h.lvl);   // (a bus is as near as its nearest end)
      if (l > 3.5 && v.h.lvl > 3.5) continue; C.lod(v.h, l); if (l > 3.5) continue;
      if (l < 2) C.wheels(v.h, v.steer, v.turn, v.lift); if (!v.asleep || v.drawn !== l) { C.put(v.h, P.x, P.y, P.z, v.ryaw == null ? v.yaw : v.ryaw, v.rpitch || 0, v.rroll || 0); v.drawn = v.asleep ? l : -1; } lamps(v); C.person(v.h, !v.driver && !v.dead && !v.empty && (v.ctl || v.rail) ? v.uid % 6 : -1); if (C.loads(v.h.kind)) C.riders(v.h, (v.party || v.traffic && !v.driver) && !v.dead ? load(v) : -1); if (d < 160) shine(v, P, d);
      if (v.driver) { v.g.position.copy(P); v.g.rotation.set(v.rpitch || 0, v.ryaw == null ? v.yaw : v.ryaw, v.rroll || 0, 'YXZ'); v.g.userData.wheel.rotation.z = -M.clamp(v.steer * 1.6, -0.7, 0.7); v.g.updateMatrixWorld(true); }
    }
  };

  // ------------------------------------------------------------------ getting in and out
  var _dp = new T.Vector3(), _a = new T.Vector3(), _hl = new T.Vector3(), _hr = new T.Vector3(), _pl = new T.Vector3();
  function door(v, out, sd) { var c = Math.cos(v.yaw), s = Math.sin(v.yaw), lx = (v.ty.wid / 2 + 0.5) * (sd || 1), lz = v.ty.doorZ; return out.set(v.pos.x + lx * c + lz * s, v.pos.y, v.pos.z - lx * s + lz * c); }
  V.door = door;
  V.near = function (p) {
    var best = null, bd = 2.3; for (var i = 0; i < V.list.length; i++) { var v = V.list[i]; if (v.driver || v.dead || Math.abs(v.v) > 3 || Math.abs(v.pos.y - p.pos.y) > (v.ty.water ? 2.6 : 1.8) || Math.abs(v.pos.x - p.pos.x) + Math.abs(v.pos.z - p.pos.z) > 14) continue; W.toLocal(v.box, p.pos.x, p.pos.z, _l); var d = Math.min(door(v, _dp).distanceTo(p.pos), Math.hypot(Math.max(0, Math.abs(_l.x) - v.box.hx), Math.max(0, Math.abs(_l.z) - v.box.hz)) + 0.6); if (d < bd) { bd = d; best = v; } }
    return best;
  };
  V.enter = function (p, v) {
    if (p.state !== 'move' || v.driver || p.st < 0.3) return false;   // (not on the frame you got out)
    if (v.owner && v.owner.eject) v.owner.eject(v, p); v.rail = false; v.fallen = 0; v.asleep = false; v.still = 0; v.siren = 0; v.ind = 0;
    if (p === RP.G.player) { v.used = true; if (v.ty.water && RP.Cam) { RP.Cam.yaw = v.yaw; RP.Cam.pitch = -0.16; } }   // (a boat: look out over the bow, not back at the quay)
    v.driver = p; v.ctl = { throttle: 0, brake: 0, steer: 0, hand: 0 }; p.vehicle = v; RP.Player.setState(p, 'drive'); v.box.see = true;   // (sight goes through the glass to the driver; bullets still hit the bodywork)
    p.speed = 0; p.cover = null; p.reload = null; p.melee = null; p.stealth = false; p.sprinting = false; var D = RP.Weapons && RP.Weapons.DEFS[p.cur];
    if (D && !(D.oneHand && !D.melee) && D.cat !== 'smg') RP.Player.equip(p, RP.Items.slotOf(p, 'pistol') || RP.Items.slotOf(p, 'smg') || 'fists', true);
    if (p.actor) p.actor.playFull('sitIdle', { fade: 0.2, loop: true, hold: true }); if (RP.Audio && !(RP.Doors && RP.Doors.can(v))) RP.Audio.mech('close', p.pos); RP.emit('toast', v.ty.name); RP.emit('enter', v); return true;
  };
  V.exit = function (p, bail) {
    var v = p.vehicle; if (!v) return; if (v.ty.air && v.air && !v.dead && p.alive !== false) { RP.emit('callout', RP.t('Land first')); return; } var c = Math.cos(v.yaw), s = Math.sin(v.yaw), ok = false, t = v.ty, L = [[1, t.doorZ], [-1, t.doorZ], [0, -t.len / 2 - 0.7 + t.oz], [0, t.len / 2 + 0.7 + t.oz]];
    for (var i = 0; i < 4 && !ok && !t.water; i++) { var lx = L[i][0] * (t.wid / 2 + 0.5), lz = L[i][1], x = v.pos.x + lx * c + lz * s, z = v.pos.z - lx * s + lz * c, g = W.ground(x, z, v.pos.y + 1.2).y; if (Math.abs(g - v.pos.y) > 1.3) continue; v.box.off = true; var free = !W.blocked(x, g + 0.05, z, 0.33, 1.7); v.box.off = false; if (free) { p.pos.set(x, g, z); ok = true; } }
    if (t.water && !(ok = RP.Boats.land(v, p.pos))) { p.pos.set(v.pos.x + (t.wid / 2 + 0.5) * c + t.seat[2] * s, W.water - 0.4, v.pos.z - (t.wid / 2 + 0.5) * s + t.seat[2] * c); ok = true; }   // (ashore if there is a quay beside it, else over the side)
    if (!ok) p.pos.set(v.pos.x, v.pos.y + t.h, v.pos.z);   // shut in on every side: out through the roof
    if (p.actor) p.actor.root.rotation.set(0, v.yaw, 0);
    v.driver = null; v.ctl = null; p.vehicle = null; p.yaw = v.yaw; v.box.see = false; if (p.actor) p.actor.stopFull(0.2); RP.Player.setState(p, 'move'); p.vel.set(v.vx, 0, v.vz); var sp = Math.hypot(v.vx, v.vz); if (bail && sp > 5.5 && RP.Player.tumble) RP.Player.tumble(p, p.vel.clone().multiplyScalar(0.6)); if (RP.Audio && !(RP.Doors && RP.Doors.can(v))) RP.Audio.mech('close', p.pos); RP.emit('leave', v);
  };
  V.interact = function (p) { if (p.vehicle) return false; var v = V._near || V.near(p); if (!v && RP.Parked) v = RP.Parked.smash(p); return v ? V.enter(p, v) : false; };
  // your own wheels up or down a kerb: a knock you see, hear and feel in your hands, and a little speed gone, more the faster you take it
  function kerb(v, p, dt) {
    var g = v.was4 || (v.was4 = Array.from(v.gnd)), up = 0, i, sp = Math.hypot(v.vx, v.vz); for (i = 0; i < 4; i++) { up = Math.max(up, Math.abs(v.gnd[i] - g[i])); g[i] = v.gnd[i]; } v.kerbT = Math.max(0, (v.kerbT || 0) - dt);
    if (up < 0.035 || v.kerbT > 0 || sp < 1.5 || v.air) { if (up >= 0.035) v.kerbT = Math.max(v.kerbT, 0.12); return; } v.kerbT = 0.12; var k = M.clamp(sp / 16, 0.15, 1); v.vx *= 1 - 0.035 * k; v.vz *= 1 - 0.035 * k; V.kerbs = (V.kerbs || 0) + 1;
    if (RP.Cam && RP.Cam.shake) RP.Cam.shake(0.16 + 0.34 * k); if (RP.haptic) RP.haptic('hurt', 0.25 + 0.5 * k); if (RP.Audio && RP.Audio.thud) RP.Audio.thud(v.pos, 0.6 + 0.9 * k);
  }
  // the player at the wheel, each step (called by the player's own states)
  V.stepDriver = function (p, dt) {
    if (!p.vehicle) { if (p.actor) p.actor.stopFull(0.2); RP.Player.setState(p, 'move'); return; }   // (it was taken away under the driver)
    var v = p.vehicle, I = RP.In, q = v.ctl || (v.ctl = {}), mx = I.move.x, my = I.move.y; if (I.lastDevice === 'kbm' && Math.abs(Math.abs(mx) - Math.SQRT1_2) < 1e-4 && Math.abs(Math.abs(my) - Math.SQRT1_2) < 1e-4) { mx = Math.sign(mx); my = Math.sign(my); }   // (two keys at once are shortened for walking; a pedal and a wheel don't share)
    q.throttle = my; q.steer = -mx * Math.pow(Math.abs(mx), 0.4);   // (a thumb or a stick: finer near the middle; keys are all or nothing anyway)
    q.brake = 0; q.hand = I.down('jump') ? 1 : 0; if (v.ty.air) { q.lift = q.hand - (I.down('stealth') ? 1 : 0); q.hand = 0; }
    if (p.locked) { q.throttle = q.steer = q.hand = q.lift = 0; q.brake = v.ty.water || v.ty.air ? 0 : 1; }   // (a scene, or the count before a race, holds the car as it holds you on foot)
    one(v, dt); v.stepped = true; if (!v.ty.water && !v.ty.air) kerb(v, p, dt);
    if (v.hit > 1.6) { if (RP.Cam && RP.Cam.shake) RP.Cam.shake(Math.min(0.9, v.hit * 0.06)); if (RP.Audio && RP.Audio.impact) RP.Audio.impact('car', v.pos, Math.min(2, v.hit * 0.18)); if (v.hit > 13) p.takeDamage((v.hit - 11) * 3, {}); } v.hit = 0; if (p.vehicle !== v) return;
    V.seat(v, 0, p.pos); p.pos.y -= 0.63 * ((p.actor && p.actor.height || 1.8) / 1.8) * 1.04; p.yaw = v.yaw; p.speed = 0; p.vel.set(v.vx, 0, v.vz); p.onGround = true; p.noise = Math.abs(v.v) > 2 ? 22 : 8;   // (the sitting clip's hips are 0.63 m above its root)
    if (!p.locked && (I.pressed('enter') || I.pressed('interact') && !(RP.Use && RP.Use.best))) V.exit(p, true);   // (in a scene the same key goes on to the next line, js/talk.js)
  };
  // on two wheels: leaning with the machine, bent to the bars, a foot down when it stands. Where the wrists and ankles go (x is
  // mirrored), how far the back bends, how high the hips sit
  var RIDE = { motorbike: { hand: [0.32, 1.085, 0.295], foot: [0.175, 0.40, -0.20], bend: 0.78, hip: 0.93 }, ebike: { hand: [0.275, 1.09, 0.155], foot: [0.13, 0.385, -0.10], bend: 0.42, hip: 1.01, pedal: 0.12 }, scooter: { hand: [0.29, 1.055, 0.135], foot: [0.12, 0.40, 0.14], bend: 0.12, hip: 0.87 } }, _q1 = new T.Quaternion(), _q2 = new T.Quaternion(), _x = new T.Vector3();
  function bend(b, k) { b.parent.getWorldQuaternion(_q1); _q2.setFromAxisAngle(_x, k); b.quaternion.premultiply(_q1).premultiply(_q2).premultiply(_q1.invert()); b.updateMatrixWorld(true); }
  function ride(p, v, k) {
    var a = p.actor, b = a.bones, g = v.g, sc = (a.height || 1.8) / 1.8, i, sw = M.clamp(v.steer, -0.5, 0.5); g.updateMatrixWorld(true);
    a.root.quaternion.copy(g.quaternion); a.root.position.set(0, k.hip - 0.655 * sc, v.ty.seat[2]).applyMatrix4(g.matrixWorld); a.root.updateMatrixWorld(true); _x.set(1, 0, 0).applyQuaternion(g.quaternion);
    bend(b.spine_01, k.bend * 0.45); bend(b.spine_02, k.bend * 0.35); bend(b.spine_03, k.bend * 0.2); bend(b.neck_01, -k.bend * 0.35); bend(b.Head, -k.bend * 0.35);
    for (i = 0; i < 2; i++) {
      var sd = i ? 'r' : 'l', m = i ? -1 : 1, stand = i === 0 && Math.abs(v.v) < 1.2 && !v.air;
      if (!i || !p.aiming && !(p.hipT > 0)) { _hl.set(m * k.hand[0], k.hand[1], k.hand[2] - m * k.hand[0] * sw).applyMatrix4(g.matrixWorld); b['upperarm_' + sd].getWorldPosition(_pl).add(_a.set(m * 0.7, -0.7, -0.3).applyQuaternion(g.quaternion)); RP.Chars.ikPole(b['upperarm_' + sd], b['lowerarm_' + sd], b['hand_' + sd], _hl, _pl, 1); }
      var t = k.pedal ? v.turn * 0.45 + i * Math.PI : 0; _hl.set(m * k.foot[0], k.foot[1] + (k.pedal ? Math.cos(t) * k.pedal : 0), k.foot[2] + (k.pedal ? Math.sin(t) * k.pedal : 0)).applyMatrix4(g.matrixWorld);
      if (stand) { _hl.set(0.42, 0, 0.02).applyMatrix4(g.matrixWorld); _hl.y = g.position.y + 0.10; } b['thigh_' + sd].getWorldPosition(_pl).add(_a.set(m * 0.35, 0.3, 1).applyQuaternion(g.quaternion)); RP.Chars.ikPole(b['thigh_' + sd], b['calf_' + sd], b['foot_' + sd], _hl, _pl, 1);
    }
  }
  // the driver's hands on the wheel, feet to the pedals (after the actor's pose is made)
  V.pose = function (p) {
    var v = p.vehicle, a = p.actor, b = a.bones, w = v.g.userData.wheel; if (a.held && !(p.actor.isPlayer && (p.aiming || p.hipT > 0 || p.swap))) { a.held.visible = false; put = a.held; } else if (put) { put.visible = true; put = null; }   // (a pistol in the hand only while it is used)
    if (w && RP.Cockpit && RP.Cockpit.v === v) { var ck = RP.Cockpit.shape(v.h.kind); if (ck) { w.position.fromArray(ck.wheel); w.rotation.x = 0.40; w.rotation.z = -M.clamp(v.steer * 1.6, -0.9, 0.9); } } else if (w) w.position.set(v.ty.seat[0], v.ty.seat[1] + 0.32, v.ty.seat[2] + 0.42), w.rotation.x = -0.42;   // (seen from the seat there is a wheel to hold: js/cockpit.js)
    if (!w || !RP.Chars.ikPole) return; if (RIDE[v.type]) return ride(p, v, RIDE[v.type]); var lean = v.ty.air || v.ty.water;
    if (lean) { v.g.updateMatrixWorld(true); a.root.quaternion.copy(v.g.quaternion); a.root.position.set(v.ty.seat[0], v.ty.seat[1] - (C.SUNK[v.type] || 0) - 0.655 * ((a.height || 1.8) / 1.8), v.ty.seat[2]).applyMatrix4(v.g.matrixWorld); a.root.updateMatrixWorld(true); }   // (these heel over far enough to leave a level driver behind)
    w.updateMatrixWorld(true); _hl.set(0.16, 0.02, 0).applyMatrix4(w.matrixWorld); _hr.set(-0.16, 0.02, 0).applyMatrix4(w.matrixWorld); var rq = a.root.quaternion;
    b.upperarm_l.getWorldPosition(_pl).add(_a.set(0.4, -1, 0).applyQuaternion(rq)); RP.Chars.ikPole(b.upperarm_l, b.lowerarm_l, b.hand_l, _hl, _pl, 1);
    var vp = v.rpos || v.pos, vy = v.ryaw != null ? v.ryaw : v.yaw, c = Math.cos(vy), s = Math.sin(vy), se = v.ty.seat, fy = vp.y + se[1] - 0.26;
    for (var i = 0; i < 2; i++) { var sd = i ? 'r' : 'l', lx = se[0] + (i ? -0.11 : 0.13), lz = se[2] + 0.76; if (lean) _hl.set(lx, se[1] - 0.26, lz).applyMatrix4(v.g.matrixWorld); else _hl.set(vp.x + lx * c + lz * s, fy, vp.z - lx * s + lz * c); b['thigh_' + sd].getWorldPosition(_pl).add(_a.set(0, 1, 0.6).applyQuaternion(rq)); RP.Chars.ikPole(b['thigh_' + sd], b['calf_' + sd], b['foot_' + sd], _hl, _pl, 1); }
    if (put === a.held && put) for (i = 1; i < 4; i++) if (b['index_0' + i + '_r'] && b['middle_0' + i + '_r']) b['index_0' + i + '_r'].quaternion.copy(b['middle_0' + i + '_r'].quaternion);   // (the hidden pistol's trigger finger closes round the wheel with the others)
    if (!p.aiming && !(p.hipT > 0)) { b.upperarm_r.getWorldPosition(_pl).add(_a.set(-0.4, -1, 0).applyQuaternion(rq)); RP.Chars.ikPole(b.upperarm_r, b.lowerarm_r, b.hand_r, _hr, _pl, 1); }
  };

  V.drive = drive; V.one = one;
  V.init = function () { if (RP.Saddle) RP.Saddle.down = RP.Saddle.back = 0; /* (the wrists are right in RIDE now) */ for (var k in C.kinds) V.type(k); for (k in V.ALIAS) V.type(k); for (k in STAND) V.type(k); };
  V.paint = function (v, hex) { v.hex = hex; if (v.h) C.color(v.h, hex); };
  RP.sys.add('vehicles', { order: 30, init: V.init, clear: V.clear, step: V.step, frame: V.frame });
})();
