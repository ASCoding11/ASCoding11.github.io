/*
 * Riders in the bike lanes (RP.Couriers): deliveries on electric bikes, along the green lanes that RP.Paint knows (kinds 21 one way, 24 both ways).
 * Each is an 'ebike' of RP.Vehicles moved along its lane (v.rail), so traffic, people and the player meet it like any other vehicle. A rider keeps to
 * the lane, stops at red, waits for people, passes what stands in the lane, and at a corner goes on into the next bike lane, or along the kerb to one.
 *
 *   RP.Couriers.list      [{ v, e: piece of street, dir, s: metres along it, off: metres right of its middle, sp, why }]
 *   RP.Couriers.want()    how many there should be round here now · .off = true: no new ones (a mission)
 */
(function () {
  'use strict';
  var M = RP.M, G = RP.G, X = RP.Couriers = { list: [], off: false, came: 0 }, L = X.list, MANY = { low: 2, medium: 5, high: 8 }, FAR = 200, tick = 0, _q = { x: 0, y: 0, z: 0, yaw: 0 }, OWNER = { eject: eject };
  //         by the hour: lunch and dinner
  var DAY = [0.4, 0.25, 0.1, 0.1, 0.1, 0.1, 0.2, 0.35, 0.5, 0.5, 0.6, 0.9, 1, 1, 0.8, 0.6, 0.6, 0.8, 1, 1, 1, 0.9, 0.7, 0.5];
  function R() { return RP.Roads; }
  X.want = function () { var F = G.focus, h = Math.floor(RP.Clock ? RP.Clock.h : 12) % 24, south = F.z > -1250 ? 1 : 0.5; if (X.off || RP.Traffic && RP.Traffic.density === 0) return 0; return Math.round((MANY[RP.R.qname] || 5) * (DAY[h] || 0.5) * south * (RP.touch ? 0.7 : 1)); };

  // where a rider going this way keeps on a street: the middle of its bike lane, metres to the right of the street's middle; null: there is none
  function lane(e, dir) {
    var o = RP.Paint && RP.Paint.of(e), i, b; if (!o || !e.ok || e.kind !== 'street' || e.L < 25) return null;
    for (i = 0; i < o.B.length; i++) { b = o.B[i]; if (b[0] === 21 && b[3] === dir) return b[1]; if (b[0] === 24) return b[1] + dir * b[2] / 4; } return null;
  }
  function beside(e, dir) { var l = dir > 0 ? e.f : e.r; return l.length ? dir > 0 ? Math.max.apply(null, l) + 0.9 : Math.min.apply(null, l) - 0.9 : null; }   // (no bike lane: at the right of the last traffic lane)
  // the way on at the end of a street: a bike lane before none, straight on before a turn
  function onward(r) {
    var N = R().next(r.e, r.dir), b = null, bs = -9; N.forEach(function (q) {
      if (q.back || !q.e.ok || q.e.kind !== 'street') return; var o = lane(q.e, q.dir), k = (o != null ? 3 : 0) - Math.abs(q.turn) * 1.5 + Math.random() * 0.8; if (o == null && (o = beside(q.e, q.dir)) == null) return; if (o != null && k > bs) { bs = k; b = { e: q.e, dir: q.dir, off: o, turn: q.turn, own: lane(q.e, q.dir) != null }; }
    }); return b;
  }
  function room(e, dir, end) { return Math.max(end ? dir > 0 ? e.sb : e.sa : dir > 0 ? e.sa : e.sb, 3.5); }   // (from the junction's middle to where the street begins)
  function at(e, dir, s, off, out) { R().at(e, dir > 0 ? s : e.L - s, off, out); if (dir < 0) out.yaw += Math.PI; return out; }   // (s here: metres ridden along this street)

  function come() {
    var F = G.focus, near = R().near(F.x, F.z, FAR * 0.8), t = [], i; if (!near.length) return; for (i = 0; i < near.length; i++) [1, -1].forEach(function (d) { var o = lane(near[i].e, d); if (o != null) t.push([near[i].e, d, o]); }); if (!t.length) return;
    var q = t[Math.floor(Math.random() * t.length)], e = q[0], a = room(e, q[1]), s = a + Math.random() * Math.max(1, e.L - a - room(e, q[1], true) - 8); at(e, q[1], s, q[2], _q); var d = Math.hypot(_q.x - F.x, _q.z - F.z); if (d < 30 || d > FAR - 20) return;
    if (RP.City.at && !RP.City.at(_q.x, _q.z) || RP.Traffic && d < 110 && RP.Traffic.sees(_q.x, 1.2, _q.z)) return; var V = RP.Vehicles; for (i = 0; i < V.list.length; i++) if (Math.hypot(V.list[i].pos.x - _q.x, V.list[i].pos.z - _q.z) < 9) return;
    var v = V.spawn('ebike', _q.x, _q.z, _q.yaw, null, _q.y); if (!v) return; v.rail = true; v.owner = OWNER; v.courier = true; X.came++;
    L.push({ v: v, e: e, dir: q[1], s: s, off: q[2], sp: 5, top: 5.6 + Math.random() * 2.4, on: null, link: null, u: 0, why: '', held: 0, side: 0, aim: 0, gone: 0 });
  }
  function drop(r) { var i = L.indexOf(r); if (i >= 0) L.splice(i, 1); r.v.owner = null; }
  X.THROW = 2.4;
  // knocked off, or pulled off: the bike is anybody's now
  function off(r, how) {
    var v = r.v, P = RP.Peds, m = null, who = RP.Saddle && RP.Saddle.who ? RP.Saddle.who(v) : null; drop(r); v.rail = false; v.ctl = null; v.empty = true; if (P && P.add) { var c = Math.cos(v.yaw), s = Math.sin(v.yaw), d = -1, h = Math.hypot(v.vx, v.vz), f = h > 0.1 ? Math.min(7, Math.max(1.5, h)) / h : 0;
    if (how === 'hit') { d = (v.vx - s * r.sp) * c - (v.vz - c * r.sp) * s; d = Math.abs(d) < 0.2 ? (v.uid % 2 ? 1 : -1) : d < 0 ? -1 : 1; RP.Vehicles.topple(v, d); d = v.fallen || d; }   // (which side the knock came from: they go down away from it)
    var sit = how === 'hit' && RP.Saddle && RP.Saddle.sit, o = sit ? 0 : 0.7, sp = sit ? r.sp : 0, w = sit ? X.THROW : 1.2;   // (off the saddle, at the speed they rode)
    m = P.add({ x: v.pos.x + d * c * o, z: v.pos.z - d * s * o, yaw: v.yaw }, how === 'hit' ? { mood: 'stand', body: who, asIs: true } : { mood: 'angry', at: G.player && G.player.pos, robbed: true, body: who, asIs: true }); if (m && how === 'hit') { m.speed = sp; P.down(m, v.vx * f - s * sp + d * c * w, v.vz * f - c * sp - d * s * w, 0, sit ? function (a) { sit(v, a); } : null); if (m.actor && m.actor.rag) m.actor.rag.skip = v.box; m.keep = false; } } return m;
  }
  function eject(v, pos) { for (var i = 0; i < L.length; i++) if (L[i].v === v) { var m = off(L[i], 'robbed'); v.empty = false; v.stolen = true; RP.emit('crime', { kind: 'carjack', pos: v.pos, by: G.player, victim: m, loud: 18, vehicle: v }); return; } }

  // free metres ahead: people, vehicles and other riders in a strip as wide as the bike
  var _tr = {};
  function ahead(r, x, z, yaw, half) {
    var s = Math.sin(yaw), c = Math.cos(yaw), g = 99, V = RP.Vehicles.list, i, o; r.block = null;
    function see(px, pz, w, l, who) { var dx = px - x, dz = pz - z, f = dx * s + dz * c - l - 0.9, d = Math.abs(dx * c - dz * s); if (f > -0.6 - l && f < g && f < 16 && d < half + w) { g = Math.max(0, f); r.block = who; } }
    for (i = 0; i < V.length; i++) { o = V[i]; if (o === r.v || o.ty.water || o.ty.air || Math.abs(o.pos.x - x) > 28 || Math.abs(o.pos.z - z) > 28) continue; var al = Math.abs(Math.cos(o.yaw - yaw)), ac = Math.sqrt(Math.max(0, 1 - al * al)); see(o.pos.x, o.pos.z, o.ty.wid / 2 * al + o.ty.len / 2 * ac, o.ty.len / 2 * al + o.ty.wid / 2 * ac, o); }
    for (i = 0; i < G.ents.length; i++) { o = G.ents[i]; if (o.pos && !o.vehicle && !o.inCar && Math.abs(o.pos.x - x) < 17 && Math.abs(o.pos.z - z) < 17) see(o.pos.x, o.pos.z, 0.3, 0.3, o); }
    var P = RP.Parcels && RP.Parcels.list; if (P) for (i = 0; i < P.length; i++) if (!P[i].v && Math.abs(P[i].x - x) < 17 && Math.abs(P[i].z - z) < 17) { RP.Parcels.spot(P[i], _tr); see(_tr.x, _tr.z, 0.75, 0.75, P[i]); }
    return g;
  }
  function ride(r, dt) {
    var v = r.v, e = r.e, top = r.top, end = e.L - room(e, r.dir, true), left = end - r.s, g, why = ''; if (!r.on && !r.link && left < 40) { r.on = onward(r); if (!r.on) r.on = { none: true }; }
    if (r.link) top = Math.min(top, Math.abs(r.link.turn) > 0.5 ? 3.6 : 6); else {
      if (left < 14 && r.on && Math.abs(r.on.turn || 0) > 0.5) top = Math.min(top, 3.6 + left * 0.25);
      var n = R().N[r.dir > 0 ? e.b : e.a], c = R().ends(e, r.dir), stop = left - 1.6, red = c === 'lights' && R().signal(n, e, G.time) !== 'go' && (R().signal(n, e, G.time) !== 'amber' || stop > r.sp * r.sp / 5); if (red && stop > -1 && stop < 40) { top = Math.min(top, Math.sqrt(Math.max(0, 2 * 1.8 * stop))); if (stop < 2) why = 'light'; } else if (c === 'stop' && stop < 8) top = Math.min(top, 2.5);
      if (r.on && r.on.none) { top = Math.min(top, Math.sqrt(Math.max(0, 2 * 1.8 * (left - 2)))); why = 'end'; }
    }
    if ((tick + v.uid) % 3 === 0) r.free = ahead(r, v.pos.x, v.pos.z, v.yaw, 0.55); g = r.free == null ? 99 : r.free; if (g < 14) { var o = r.block, sp = o && (o.v != null ? Math.abs(o.v) : o.speed) || 0; top = Math.min(top, Math.sqrt(Math.max(0, 2 * 2.2 * (g - 0.9))) + (o && o.v != null ? sp * 0.8 : 0)); if (g < 2.5) why = why || 'block'; }
    r.why = why; r.sp += M.clamp(top - r.sp, -4.5 * dt, 1.5 * dt); if (r.sp < 0.05 && top < 0.05) r.sp = 0;   // (only who means to stop: one step from a standstill is less than that)
    // something stands in the lane: round it, on the side of the traffic, then back
    r.held = why === 'block' && r.sp < 0.4 ? r.held + dt : Math.max(0, r.held - dt * 0.5); if (r.held > 2.5 && !r.aim && !r.link) { r.aim = r.off * r.dir > 0 ? -1.7 * r.dir : 1.7 * r.dir; r.back = r.s + 13; r.held = 0; } if (r.aim && r.s > r.back) r.aim = 0;
    r.side += M.clamp(r.aim - r.side, -1.1 * dt, 1.1 * dt); r.s += r.sp * dt;
    if (r.link) {   // over the junction: a curve from where one lane ends to where the next begins
      var k = r.link, u; r.u += r.sp * dt; u = Math.min(1, r.u / k.L); var a = (1 - u) * (1 - u), b = 2 * u * (1 - u), d = u * u, a1 = 1 - u, x = a * k.x0 + b * k.xm + d * k.x1, z = a * k.z0 + b * k.zm + d * k.z1, yaw = Math.atan2(a1 * (k.xm - k.x0) + u * (k.x1 - k.xm), a1 * (k.zm - k.z0) + u * (k.z1 - k.zm)); set(r, x, k.y0 + (k.y1 - k.y0) * u, z, yaw, dt);
      if (u >= 1) { r.e = k.to.e; r.dir = k.to.dir; r.off = k.to.off; r.s = room(r.e, r.dir); r.link = null; r.on = null; r.side = r.aim = 0; } return;
    }
    if (r.s >= end && r.on && !r.on.none) { var p = at(e, r.dir, end, r.off + r.side, {}), q = at(r.on.e, r.on.dir, room(r.on.e, r.on.dir), r.on.off, {}), w = Math.hypot(q.x - p.x, q.z - p.z), sn = Math.sin(p.yaw), cs = Math.cos(p.yaw), f = (q.x - p.x) * sn + (q.z - p.z) * cs; f = Math.abs(r.on.turn) > 0.5 ? Math.max(1, f) : w / 2; r.link = { x0: p.x, z0: p.z, y0: p.y, x1: q.x, z1: q.z, y1: q.y, xm: Math.abs(r.on.turn) > 0.5 ? p.x + sn * f : (p.x + q.x) / 2, zm: Math.abs(r.on.turn) > 0.5 ? p.z + cs * f : (p.z + q.z) / 2, L: Math.max(1, w * (Math.abs(r.on.turn) > 0.5 ? 1.12 : 1)), turn: r.on.turn, to: r.on }; r.u = 0; return; }
    at(e, r.dir, Math.min(r.s, end), r.off + r.side, _q); set(r, _q.x, _q.y, _q.z, _q.yaw, dt);
  }
  function set(r, x, y, z, yaw, dt) { var v = r.v, was = v.yaw; RP.Vehicles.place(v, x, y, z, M.dampAngle(v.yaw, yaw, 7, dt), r.sp); v.braking = r.sp < 0.1; v.roll = M.damp(v.roll || 0, M.clamp(-M.wrap(v.yaw - was) / dt * r.sp * 0.09, -0.35, 0.35), 6, dt); v.pitch = 0; }

  X.step = function (dt) {
    if (!RP.Roads || !RP.Vehicles || !G.focus) return; tick++; var i, r, F = G.focus;
    for (i = L.length - 1; i >= 0; i--) {
      r = L[i]; var v = r.v; if (RP.Vehicles.list.indexOf(v) < 0) { L.splice(i, 1); continue; } if (v.driver || v.dead) { drop(r); v.rail = false; continue; } if (!v.rail) { off(r, 'hit'); continue; }
      ride(r, dt); if ((tick + i) % 20) continue; var d = Math.hypot(v.pos.x - F.x, v.pos.z - F.z), seen = d < FAR && RP.Traffic && RP.Traffic.sees(v.pos.x, v.pos.y + 1.2, v.pos.z); r.gone = seen ? 0 : r.gone + 20 / 60; if (v.keep || v.mission) continue;
      if (d > FAR + 40 || r.gone > 4 && d > 120 || r.gone > 2 && d > 25 && (r.why === 'end' || r.why === 'block' && r.sp < 0.1) || r.gone > 3 && d > 40 && L.length > X.want()) { drop(r); RP.Vehicles.remove(v); }
    }
    if (tick % 15 === 0 && L.length < X.want() && RP.Cars.has('ebike') && RP.Cars.left() > RP.Cars.KEPT / 2) for (i = 0; i < 4 && L.length < X.want(); i++) come();
  };
  X.clear = function () { L.slice().forEach(function (r) { drop(r); }); };
  RP.sys.add('couriers', { order: 40.6, step: X.step, clear: X.clear });
})();
