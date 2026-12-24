/* Agent 00X: getting into and out of cars and boats, for everybody (the player, Halcyon's crews, drivers on the road).
 *
 * Doors. A car's shell is one piece per kind of surface, cut into columns exactly at its door lines (cars.js). The first time
 * a door opens, the triangles inside its outline are split off, once per shape, and hang from a hinge at the door's front
 * edge for as long as it stands open. Side 1 is the driver's (the car's left), -1 the other one.
 *   AB.swing(v, side, open)      somebody opens or shuts it; it takes a moment (AB.frame moves it)
 *   AB.door(v, side, k)          the same at once, k 0 shut .. 1 wide open
 *
 * People. All of it is only what is seen: the moment somebody gets in or out the game has them in the seat or on their feet
 * (player.js, pursuit.js, traffic.js), and keeps them from driving or walking off for as long as AB.enter / AB.leave say.
 *   AB.enter(a, v, pos, side)    a: the actor, on their feet at pos. They walk up to the door, in, and across to the wheel if it was
 *                                the wrong door. Returns the seconds until their hands are free to drive
 *   AB.leave(a, v, side, who, more)   who: { pos, yaw } (and rpos, ryaw between steps): where they stand from now on. more: { keep: the door is
 *                                left open, gun: gun in hand all the while, seat: 1 from the driver's seat, -1 from the other }
 *   AB.moving(a, dt)             each frame: draws them on their way; false when they aren't on one (any more)
 *   AB.pose(a, v, side, u, at, yaw, dt, o)   one moment of it, u 0 on their feet at `at` .. 1 in the seat
 *   AB.side(v, pos)              which door somebody at pos takes; AB.place(v, side) where one stands beside it, or null (no room)
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, AB = RP.Aboard = {};

  // ------------------------------------------------------------------ doors
  // the outline seen from the side: z of the back and front edge, the height of the lower edge, of the belt line and of the top,
  // and how far back the front edge runs along the windscreen's pillar by then. x: everything nearer the middle than this stays
  var OUT = AB.OUT = {
    city: { z0: -0.36, z1: 0.72, low: 0.245, belt: 0.90, top: 1.352, zt: 0.16, x: 0.47, wide: 1.15 },
    berlina: { z0: -0.12, z1: 0.84, low: 0.25, belt: 0.945, top: 1.372, zt: 0.32, x: 0.50, wide: 1.1 }
  };
  // a triangle lying across the outline is cut along it
  var SPLIT = new Map(), KEYS = ['position', 'normal', 'uv', 'color'];
  function split(geo, o, side) {
    var key = side > 0 ? 'l' : 'r', c = SPLIT.get(geo); if (!c) SPLIT.set(geo, c = {}); if (c[key]) return c[key];
    var A = KEYS.map(function (k) { return geo.attributes[k]; }), P = A[0].array, I = geo.index.array, n = P.length / 3, more = [], rest = [], door = [];
    // the outline as five straight cuts: a * z + b * y + c > 0 is inside
    var bz = o.zt - o.z1, by = o.top - o.belt, CUT = [[1, 0, -o.z0], [0, 1, -o.low], [0, -1, o.top], [-1, 0, o.z1], [-by, bz, by * o.z1 - bz * o.belt]];
    function num(v, k, j) { var t = A[k].itemSize; return v < n ? A[k].array[v * t + j] : more[v - n][k][j]; }
    function side_(q, v) { return q[0] * num(v, 0, 2) + q[1] * num(v, 0, 1) + q[2]; }
    function between(u, v, t) { more.push(A.map(function (a, k) { var r = []; for (var j = 0; j < a.itemSize; j++) r.push(M.lerp(num(u, k, j), num(v, k, j), t)); return r; })); return n + more.length - 1; }
    function fan(L, out) { for (var i = 2; i < L.length; i++) out.push(L[0], L[i - 1], L[i]); }
    for (var i = 0; i < I.length; i += 3) {
      var L = [I[i], I[i + 1], I[i + 2]]; if ((P[L[0] * 3] + P[L[1] * 3] + P[L[2] * 3]) / 3 * side < o.x) { rest.push(L[0], L[1], L[2]); continue; }
      for (var q = 0; q < 5 && L.length; q++) {
        var D = L.map(function (v) { return side_(CUT[q], v); }), hi = Math.max.apply(null, D), lo = Math.min.apply(null, D); if (lo > -1e-4) continue; if (hi < 1e-4) { fan(L, rest); L = []; break; }
        var a = [], b = []; for (var m = 0; m < L.length; m++) {
          var m2 = (m + 1) % L.length, d = D[m], e = D[m2]; (d >= 0 ? a : b).push(L[m]); if (d >= 0 !== e >= 0) { var w = between(L[m], L[m2], d / (d - e)); a.push(w); b.push(w); }
        }
        fan(b, rest); L = a;
      }
      fan(L, door);
    }
    // the car keeps all its points and gets the new ones on top; the door takes only its own
    function make(ix, all) {
      var g = new T.BufferGeometry(), to = {}, L = [], J = ix; if (!all) { J = ix.map(function (v) { if (to[v] === undefined) { to[v] = L.length; L.push(v); } return to[v]; }); }
      A.forEach(function (a, k) { var t = a.itemSize, m = all ? n + more.length : L.length, r = new Float32Array(m * t), v, j; if (all) { r.set(a.array); for (v = 0; v < more.length; v++) for (j = 0; j < t; j++) r[(n + v) * t + j] = more[v][k][j]; } else for (v = 0; v < m; v++) for (j = 0; j < t; j++) r[v * t + j] = num(L[v], k, j); g.setAttribute(KEYS[k], new T.BufferAttribute(r, t)); });
      g.setIndex(new T.BufferAttribute(new Uint32Array(J), 1)); g.computeBoundingSphere(); return g;
    }
    return (c[key] = door.length ? { rest: make(rest, true), door: make(door) } : { rest: geo, door: null });
  }
  var KIND = ['paint', 'glass', 'trim'];
  AB.door = function (v, side, k) {
    var o = OUT[v.type], g = v.g, u = g.userData, D = u.doors || (u.doors = { l: null, r: null, of: {} }), key = side > 0 ? 'l' : 'r', piv = D[key]; if (!o) return;
    if (k > 0.001 && !piv) {
      piv = D[key] = new T.Group(); piv.name = 'door'; piv.visible = !v.lod; piv.position.set(side * (v.ty.wid / 2 - 0.02), 0, o.z1); g.add(piv);
      KIND.forEach(function (s) { var m = u[s], two; if (!m) return; two = split(D.of[s] || (D.of[s] = RP.Marks.shape(m)), o, side); if (!two.door) return; var q = new T.Mesh(two.door, m.material); q.receiveShadow = true; q.position.copy(piv.position).negate(); piv.add(q); RP.Marks.wear(v, q, two.door); });
      shell(v, D, o);
    }
    if (piv && k <= 0.001) { RP.Marks.free(piv); g.remove(piv); D[key] = null; shell(v, D, o); } else if (piv) piv.rotation.y = -side * o.wide * k;
  };
  // the rest of the car, less the doors that stand open
  function shell(v, D, o) {
    KIND.forEach(function (s) { var m = v.g.userData[s], q = D.of[s]; if (!q || !m) return; if (D.l) q = split(q, o, 1).rest; if (D.r) q = split(q, o, -1).rest; RP.Marks.wear(v, m, q); });
  }
  // doors on the move
  var MOVE = [];
  AB.swing = function (v, side, open) {
    if (!OUT[v.type]) return; for (var i = 0; i < MOVE.length; i++) if (MOVE[i].v === v && MOVE[i].side === side) { MOVE[i].to = open ? 1 : 0; return; }
    if (open) { MOVE.push({ v: v, side: side, k: 0, to: 1 }); RP.Audio.door(v, true); }
  };
  AB.openness = function (v, side) { for (var i = 0; i < MOVE.length; i++) if (MOVE[i].v === v && MOVE[i].side === side) return MOVE[i].k; return 0; };
  AB.frame = function (dt) {
    for (var i = MOVE.length - 1; i >= 0; i--) {
      var d = MOVE[i], v = d.v; if (RP.Vehicles.list.indexOf(v) < 0) { MOVE.splice(i, 1); continue; } if (Math.abs(v.v) > 4 || v.dead) d.to = v.dead ? d.to : 0;   // (driving off throws it shut)
      if (d.k !== d.to) { d.k = M.clamp(d.k + (d.to > d.k ? 1 : -1) * dt / (d.to > d.k ? TN.open : TN.shut), 0, 1); AB.door(v, d.side, M.smooth(d.k)); if (d.k <= 0) RP.Audio.door(v, false); }
      if (d.k <= 0 && !d.to) MOVE.splice(i, 1);
    }
  };
  AB.clear = function () { MOVE.length = 0; };
  // cut the doors of this kind of car now (either one open, and both), not when the first one opens
  AB.prepare = function (type, g) { var o = OUT[type]; if (o) KIND.forEach(function (s) { var m = g.userData[s]; if (m) { split(split(m.geometry, o, 1).rest, o, -1); split(m.geometry, o, -1); } }); };

  // ------------------------------------------------------------------ people
  // everything in the car's own frame: x to its left, y up, z forward
  var TN = AB.TUNE = { walk: 4.6, step: 0.62, hop: 0.6, across: 0.26, lead: 0.12, open: 0.2, shut: 0.24 };
  var RIM = { spider: { y: 0.80, z: -0.40 }, boat: { y: 0.52, z: -0.5 } }, IN = { city: 0.12, berlina: 0.24 };   // the edge to get over, and where; where the doorway is
  var _m = new T.Matrix4(), _p = new T.Vector3(), _h = new T.Vector3(), _f = new T.Vector3(), _k = new T.Vector3(), _o = new T.Vector3(), _q = new T.Quaternion(), _qc = new T.Quaternion(), _q1 = new T.Quaternion(), _q2 = new T.Quaternion(), X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
  function local(v, p, out) { return out.set(p.x, p.y, p.z).applyMatrix4(_m.copy(v.g.matrixWorld).invert()); }
  function fast(x, a, b) { return M.smooth(M.clamp((x - a) / (b - a), 0, 1)); }
  AB.place = function (v, side) {
    var c = Math.cos(v.yaw), s = Math.sin(v.yaw), lx = side * (v.ty.wid / 2 + 0.55), lz = OUT[v.type] ? OUT[v.type].z0 - 0.16 : RIM[v.type] ? RIM[v.type].z : v.ty.doorZ, x = v.pos.x + lx * c + lz * s, z = v.pos.z - lx * s + lz * c;
    var g = W.ground(x, z, v.pos.y + 0.9, 0.6), y = g.y, off = v.box.off; if (Math.abs(y - v.pos.y) > 0.9 || g.water) return null;
    v.box.off = true; var b = W.blocked(x, y + 0.1, z, 0.33, 1.5); v.box.off = off; return b ? null : { x: x, y: y, z: z };
  };
  // the way on foot from (x, z) beside or behind the car to the spot (bx, bz): round its corner if that is in the way
  function round(v, x, z, bx, bz) {
    var w = v.ty.wid / 2 + 0.3, L = v.ty.len / 2, P = [[x, z]]; if (Math.abs(x) < w && Math.abs(z) > L * 0.6) P.push([bx, M.clamp(z, -L - 0.25, L + 0.25)]); else if (x * bx < 0) { var e = z < 0 ? -1 : 1; P.push([x, e * (L + 0.35)], [bx, e * (L + 0.35)]); }
    P.push([bx, bz]); var n = 0; for (var i = 1; i < P.length; i++) n += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); P.len = n; return P;
  }
  AB.side = function (v, pos) {
    v.g.updateMatrixWorld(true); var l = local(v, pos, _p), lx = l.x, lz = l.z, best = 0, bc = 1e9; if (v.ty.water) return lx < 0 ? -1 : 1;
    [1, -1].forEach(function (s) { var d = AB.place(v, s); if (!d) return; var q = local(v, d, _o), c = round(v, lx, lz, q.x, q.z).len + (s < 0 ? 1.4 : 0); if (c < bc) { bc = c; best = s; } }); return best;
  };
  AB.enter = function (a, v, pos, side) {
    v.g.updateMatrixWorld(true); a.way = null; if (!side) return 0.25; var water = v.ty.water, l = local(v, pos, _p), d = water ? null : AB.place(v, side), P, closed = !!OUT[v.type];
    if (water) return aboat(a, v, side, l.x, l.y, l.z); else { if (!d) return 0.25; var lx = l.x, lz = l.z, q = local(v, d, _o); P = round(v, lx, lz, q.x, q.z); }
    var walk = Math.max(closed ? 0.16 : 0.05, Math.min(0.8, P.len / TN.walk)), w = a.way = { v: v, side: side, out: false, t: 0, walk: walk, dur: closed ? TN.step : TN.hop, across: side < 0 ? TN.across : 0, P: P, y: 0, yaw: a.root.rotation.y, sat: false };
    if (closed) w.rest = TN.shut; return walk + w.dur * 0.9 + w.across;
  };
  // into a launch: a leap down from a quay, or out of the water over the side (else the same hop as into an open car)
  function aboat(a, v, side, x, y, z) {
    var w = a.way = { v: v, side: side, seat: 1, out: false, t: 0, walk: 0.05, dur: TN.hop, across: 0, P: Object.assign([[x, z], [x, z]], { len: 0 }), y: y, yaw: a.root.rotation.y, sat: false }, hip = a.height * 0.53;
    if (a.moveOf('swim')) a.endMove('swim');
    if (y > 0.9) {
      w.how = 'leap'; w.g = 18; w.vy = 2.3; w.T = (w.vy + Math.sqrt(w.vy * w.vy + 2 * w.g * Math.max(0, y + hip * 0.4 - 0.44))) / w.g; w.dur = 0.14 + w.T + 0.32; w.k0 = 0.14 / w.dur; w.k1 = (0.14 + w.T) / w.dur; return w.walk + 0.14 + w.T + 0.22;
    }
    if (y < -0.4) { w.how = 'haul'; w.dur = 0.95; RP.FX.splash(a.root.position.x, W.water, a.root.position.z, 0.9); RP.Audio.splash(a.root.position, 0.5); }
    return w.walk + w.dur * 0.9;
  }
  AB.leave = function (a, v, side, who, more) {
    a.way = Object.assign({ v: v, side: side, out: true, t: 0, lead: OUT[v.type] ? TN.lead : 0, dur: OUT[v.type] ? TN.step : TN.hop, who: who, seat: 1 }, more); if (OUT[v.type]) AB.swing(v, side, true); return a.way.lead + a.way.dur * 0.85;
  };
  AB.moving = function (a, dt) {
    var w = a.way; if (!w) return false; var v = w.v, u; if (v.dead && !w.out || v.fly || !v.g.parent) { stop(a); return false; }
    w.t += dt; v.g.updateMatrixWorld(true);
    if (w.out) {
      u = 1 - M.clamp((w.t - w.lead) / w.dur, 0, 1); var who = w.who, at = who.rpos || who.pos; if (u <= 0) { if (!w.keep) AB.swing(v, w.side, false); stop(a); return false; }
      AB.pose(a, v, w.side, u, at, who.ryaw != null ? who.ryaw : who.yaw, dt, w); return true;
    }
    var t = w.t - w.walk, P = w.P, closed = !!OUT[v.type]; if (closed) { if (t > -0.17 && t < w.dur * 0.8) AB.swing(v, w.side, true); else if (t >= w.dur * 0.8) AB.swing(v, w.side, false); }
    if (t < 0) {   // up to the door
      var go = P.len * w.t / w.walk, i = 1, n = 0; for (; i < P.length - 1; i++) { n = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (go <= n) break; go -= n; }
      n = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) || 1; var k = Math.min(1, go / n), x = M.lerp(P[i - 1][0], P[i][0], k), z = M.lerp(P[i - 1][1], P[i][1], k); _o.set(x, w.y, z).applyMatrix4(v.g.matrixWorld);
      var near = P.len * (1 - w.t / w.walk), yw = near > 0.5 ? Math.atan2(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) + v.yaw : v.yaw - w.side * (closed ? 1.05 : 0.6); w.yaw = M.dampAngle(w.yaw, yw, 16, dt);
      a.root.position.set(_o.x, v.ty.water ? _o.y : W.ground(_o.x, _o.z, v.pos.y + 0.6, 0.5).y, _o.z); a.root.rotation.set(0, w.yaw, 0); a.airborne = false; a.setUpper(null, 0.15); a.weaponAim = 0; a.setAim(0, 0);
      a.drive({ speed: P.len / w.walk > 1 ? Math.min(TN.walk, P.len / w.walk) : 0, dir: 0, strafe: 0, ready: 0, stealth: 0, sprint: 0, turnRate: 0, accel: 0 }); a.update(dt); return true;
    }
    u = Math.min(1, t / w.dur); if (t > w.dur + w.across + (w.rest || 0)) { stop(a); return false; }
    var B = P[P.length - 1]; _o.set(B[0], w.y, B[1]).applyMatrix4(v.g.matrixWorld); if (!v.ty.water) _o.y = W.ground(_o.x, _o.z, v.pos.y + 0.6, 0.5).y;
    w.slide = w.across ? fast(t, w.dur, w.dur + w.across) : 0; AB.pose(a, v, w.side, u, { x: _o.x, y: _o.y, z: _o.z }, w.yaw, dt, w); return true;
  };
  AB.stop = stop;
  function stop(a) { var w = a.way; if (!w) return; a.way = null; if (w.how) a.endMove('jump'); if (a.held) a.held.visible = true; a.root.rotation.set(0, a.root.rotation.y, 0); a.root.rotation.order = 'XYZ'; if (w.out) { if (a.fullName === 'sitIdle') a.stopFull(0.15); a.airborne = false; a.root.rotation.y = w.who.yaw; } else if (!w.sat) a.playFull('sitIdle', { fade: 0.15, loop: true, hold: true }); }
  var FOOT = ['l', 'r'];
  AB.pose = function (a, v, side, u, at, yaw, dt, o) {
    var closed = !!OUT[v.type], ty = v.ty, se = ty.seat, R = RIM[v.type] || RIM.spider, out = o.out, b = a.bones, i, e = u * 0.45 + M.smooth(u) * 0.55, sx = (o.seat || side) * se[0]; if (o.slide) sx = M.lerp(sx, se[0], o.slide);
    v.g.matrixWorld.decompose(_f, _qc, _k); var l = local(v, at, _o), ox = l.x, oy = l.y, oz = l.z, hip = a.height * 0.53;
    // the hips: down and in through the doorway, then back into the seat; or up over the side and down
    if (closed) { var zd = IN[v.type], c1 = [side * (ty.wid / 2 + 0.14), oy + hip * 0.84, zd], c2 = [side * (ty.wid / 2 - 0.26), se[1] - 0.02, zd - 0.02]; _h.set(bez(ox, c1[0], c2[0], sx, e), bez(oy + hip, c1[1], c2[1], se[1], e), bez(oz, c1[2], c2[2], se[2], e)); }
    else if (o.how === 'leap') {   // crouch on the edge, through the air, down on bent knees before the seat, and into it
      var y0 = oy + hip - 0.2, tt = (u - o.k0) / (o.k1 - o.k0), ft = M.clamp(tt, 0, 1), dn = M.smooth(M.clamp((u - o.k1) / (1 - o.k1), 0, 1));
      _h.set(M.lerp(ox, sx, ft), tt <= 0 ? oy + hip - 0.2 * M.smooth(u / o.k0) : tt < 1 ? y0 + o.vy * o.T * tt - 0.5 * o.g * o.T * o.T * tt * tt : M.lerp(0.24 + hip * 0.6, se[1], dn) - 0.09 * Math.sin(Math.PI * Math.min(1, dn * 1.6)), M.lerp(M.lerp(oz, se[2] + 0.3, ft), se[2], dn));
    } else if (o.how === 'haul') {   // up the side by both hands, over it on the belly, round into the seat
      var h1 = fast(u, 0, 0.42), h2 = fast(u, 0.34, 0.72), h3 = fast(u, 0.66, 1);
      _h.set(M.lerp(M.lerp(M.lerp(ox, side * 1.3, h1), side * 0.72, h2), sx, h3), M.lerp(M.lerp(M.lerp(oy + hip, 0.5, h1), 1.02, h2), se[1], h3), M.lerp(M.lerp(oz, se[2] + 0.3, h1), se[2], h3));
    } else if (ty.water) _h.set(M.lerp(ox, sx, fast(e, 0.05, 0.9)), M.lerp(oy + hip, se[1], M.smooth(e)), M.lerp(oz, se[2], e));   // up onto the deck beside the seat, a step at a time
    else { var top = Math.max(R.y + 0.36, oy + hip + 0.12), T1 = (top - 0.12 * (oy + hip) - 0.14 * se[1]) / 0.74; _h.set(M.lerp(ox, sx, fast(e, 0.16, 0.86)), bez(oy + hip, T1, T1, se[1], e) - 0.13 * Math.sin(Math.PI * M.clamp(u / 0.2, 0, 1)), M.lerp(oz, se[2], e)); }
    // which way the body is turned and leaned: into a car facing the front and the doorway, out of it facing the street
    var yc = Math.atan2(2 * (_qc.w * _qc.y + _qc.x * _qc.z), 1 - 2 * (_qc.y * _qc.y + _qc.x * _qc.x)), far = M.wrap(yaw - yc), hump = Math.sin(Math.PI * Math.min(1, u)), turn = out ? M.lerp(far, side * (closed ? 0.85 : 0.5) * (1 - fast(u, 0.45, 1)), fast(u, 0, 0.4)) : far * (1 - fast(u, 0.1, closed ? 0.85 : 0.7));
    var roll = side * (closed ? -0.16 * hump : -0.62 * fast(u, 0.02, 0.4) * (1 - fast(u, 0.5, 0.95))), lean = (closed ? 0.5 : -0.12) * hump, look = 0;
    if (ty.water && !o.how) { roll = 0; lean = 0.4 * hump; }
    if (o.how === 'leap') { roll = 0; turn = far * (1 - fast(u, o.k0 * 0.5, o.k1 * 0.8)); lean = 0.42 * fast(u, 0, o.k0) * (1 - fast(tt, 0, 0.3)) + 0.5 * fast(tt, 0.7, 1) * (1 - dn); look = -0.45 * fast(u, 0, o.k0) * (1 - dn); }
    if (o.how === 'haul') { var face = -side * Math.PI / 2; roll = 0; turn = M.lerp(far + M.wrap(face - far) * fast(u, 0, 0.16), 0, fast(u, 0.44, 0.86)); lean = 0.25 * h1 + 0.75 * fast(u, 0.2, 0.45) * (1 - fast(u, 0.5, 0.85)) - 0.25 * h3; look = 0.3 * h2 * (1 - h3); }
    _q.setFromAxisAngle(Y, yc).slerp(_qc, fast(u, 0.2, 0.8)); _q.multiply(_q1.setFromAxisAngle(Z, roll)).multiply(_q1.setFromAxisAngle(Y, turn)).multiply(_q1.setFromAxisAngle(X, lean));
    if (o.how === 'leap' && tt > 0 && !o.up) { o.up = true; a.move('jump'); } if (o.how === 'leap' && tt > 0.92 && o.up !== 1) { o.up = 1; a.endMove('jump'); RP.Audio.step('wood', v.pos, 2.4); }
    if (!out && u > (o.how === 'leap' ? o.k1 - 0.03 : o.how ? 0.6 : 0.28) && !o.sat) { o.sat = true; a.playFull('sitIdle', { fade: 0.24, loop: true, hold: true }); } if (out && u < 0.7 && a.fullName) a.stopFull(0.3);
    a.root.quaternion.copy(_q); a.setUpper(o.gun && a.held ? (a.held.userData.oneHand ? 'holdPistol' : 'holdRifle') : null, 0.15); a.weaponAim = 0; a.reloadU = -1; a.airborne = true; a.setAim(look, 0); a.drive({ speed: 0, dir: 0, strafe: 0, ready: 0, stealth: 0, sprint: 0, turnRate: 0, accel: 0 });
    a.root.position.copy(_h).applyMatrix4(v.g.matrixWorld); a.root.position.y -= 0.75; a.update(dt); if (a._acc) return;
    a.root.updateMatrixWorld(true); b.pelvis.getWorldPosition(_p); a.root.position.add(_k.copy(_h).applyMatrix4(v.g.matrixWorld).sub(_p)); a.root.updateMatrixWorld(true);
    // the feet: the one next to the car goes in first and comes out last; over a side both together
    for (i = 0; i < 2; i++) {
      var near = (i ? -1 : 1) !== side, f = closed || ty.water ? (near ? fast(u, 0.06, 0.52) : fast(u, 0.46, 0.96)) : fast(u, near ? 0.02 : 0.1, near ? 0.76 : 0.84), fx = sx + (i ? -0.11 : 0.13), fz = se[2] + 0.78, fy = ty.water ? 0.36 : 0.26, fw = fast(u, 0, 0.14);
      if (o.how === 'leap') { f = tt > 0 ? 1 : 0; fw = tt <= 0 ? 1 : tt < 0.12 ? 1 - tt / 0.12 : fast(tt, 0.55, 0.98); fy = M.lerp(0.24, 0.36, dn); fz = se[2] + M.lerp(near ? 0.78 : 0.5, 0.78, dn); if (tt < 0.12) f = 0; }
      if (o.how === 'haul') { f = near ? fast(u, 0.44, 0.84) : fast(u, 0.52, 0.94); fw = fast(u, 0.38, 0.5); ox = side * 1.35; oy = -0.2; oz = se[2] + (near ? 0.35 : 0); }
      _f.set(M.lerp(ox + (near ? -0.08 : 0.1) * side, fx, f), M.lerp(oy + 0.09, fy, f) + 4 * f * (1 - f) * (closed ? 0.17 : o.how === 'leap' ? 0 : o.how ? 0.72 : ty.water ? 0.16 : R.y + 0.12 - Math.max(0, oy) * 0.5), M.lerp(oz + (near ? 0.14 : -0.02), fz, f)).applyMatrix4(v.g.matrixWorld);
      b['thigh_' + FOOT[i]].getWorldPosition(_k).add(_p.set(0, 0.7, 1).applyQuaternion(_q)); RP.Chars.ikPole(b['thigh_' + FOOT[i]], b['calf_' + FOOT[i]], b['foot_' + FOOT[i]], _f, _k, fw);
    }
    if (o.gun) return; if (a.held) a.held.visible = false;   // (the gun is put away meanwhile)
    // the hands: one on the door, the other on its way to the wheel; or both on the edge he swings himself over
    var hs = side > 0 ? ['l', 'r'] : ['r', 'l'];
    if (closed) {
      var piv = v.g.userData.doors && v.g.userData.doors[side > 0 ? 'l' : 'r'], q = OUT[v.type]; if (piv && !(o.slide > 0)) { piv.updateMatrixWorld(true); reach(a, hs[0], _f.set(-side * 0.2, q.belt + 0.02, (q.z0 - q.z1) * 0.72).applyMatrix4(piv.matrixWorld), out ? fast(u, 0.35, 0.6) : 0.9 * fast(u, 0, 0.16)); }
    } else if (o.how === 'haul') { var hh = fast(u, 0, 0.12) * (1 - fast(u, 0.56, 0.78)); [-1, 1].forEach(function (s) { reach(a, s * side > 0 ? 'l' : 'r', _f.set(side * 0.93, 0.56, se[2] + 0.3 - s * 0.24).applyMatrix4(v.g.matrixWorld), hh); });
    } else if (!ty.water) { var hw = fast(u, 0, 0.15) * (1 - fast(u, 0.62, 0.9)); reach(a, hs[0], _f.set(side * 0.82, R.y + 0.01, R.z - 0.02).applyMatrix4(v.g.matrixWorld), hw); reach(a, hs[1], _f.set(side * 0.82, R.y + 0.01, R.z + 0.34).applyMatrix4(v.g.matrixWorld), hw); }
    var wh = v.g.userData.wheel; if (wh && (side > 0 || o.slide > 0.4 || o.seat > 0 && !out)) { wh.updateMatrixWorld(true); var g = fast(u, 0.72, 1) * (side > 0 || o.seat > 0 ? 1 : fast(o.slide, 0.4, 1)); reach(a, 'r', _f.set(-0.16, 0.02, 0).applyMatrix4(wh.matrixWorld), g); if (!closed || side < 0) reach(a, 'l', _f.set(0.16, 0.02, 0).applyMatrix4(wh.matrixWorld), g); }
  };
  function bez(a, b, c, d, t) { var s = 1 - t; return s * s * s * a + 3 * s * s * t * b + 3 * s * t * t * c + t * t * t * d; }
  function reach(a, h, to, w) { if (w < 0.01) return; var b = a.bones; b['upperarm_' + h].getWorldPosition(_k).add(_p.set(h === 'l' ? 0.5 : -0.5, -1, -0.1).applyQuaternion(a.root.quaternion)); RP.Chars.ikPole(b['upperarm_' + h], b['lowerarm_' + h], b['hand_' + h], to, _k, w); }
})();
