/*
 * What hangs off a car after a crash, and falls off it (RP.Loose): the bumpers, the bonnet, the boot lid and the front doors. js/vehicles.js says where it was hit and how hard; the first
 * hard knock tears one end of a bumper off, which then drags along the road with sparks, or throws the bonnet open; a second one, or the wind, takes it off
 * altogether. Then it is a thing of its own that flies, tumbles, lies in the street and is kicked away by whoever drives into it, until it is old or far away.
 * Which parts a car has lost is in v.bits (1 << 10 front bumper, 11 rear, 12 bonnet, 13 boot lid, 14 left door, 15 right door), so it is still without them when it comes back into view.
 * How they are drawn: C.pieceOf in js/cars.js. Where they are cut: tools/cars/loose.mjs.
 *   RP.Loose.hit(v, lx, lz, dir, dv)   (V.damage)   RP.Loose.off(v, w, fly)  part w off now: hanging, or gone   RP.Loose.mend(v)   RP.Loose.list
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, C = RP.Cars, L = RP.Loose = { list: [], most: 14, old: 75 }, BIT = { 1: 1 << 10, 2: 1 << 11, 4: 1 << 12, 8: 1 << 13, 16: 1 << 14, 32: 1 << 15 }, rnd = function (a, b) { return a + Math.random() * (b - a); };
  var _m = new T.Matrix4(), _a = new T.Matrix4(), _b = new T.Matrix4(), _q = new T.Quaternion(), _p = new T.Vector3(), _v = new T.Vector3(), _r = new T.Vector3(), _w = new T.Vector3(), _e = new T.Euler(), ONE = new T.Vector3(1, 1, 1), near = []; near._raw = true;
  // a part's middle and half its size, in the car's metres
  function size(K, w) {
    var k = K.loose, nose = K.oz + K.L / 2, tail = K.oz - K.L / 2, lo = Math.min(0.24, K.R * 0.62);
    if (w === 4) { var b = k.b; return { c: [0, K.R + (K.belt || K.H * 0.66) * 0.5 + 0.06, (b[0] + b[1]) / 2], h: [b[2], 0.05, (b[1] - b[0]) / 2] }; }
    if (w === 8) { var t = k.t, ht = (K.belt || K.H * 0.66) - t[1]; return { c: [0, t[1] + ht * 0.6, (t[0] + tail) / 2], h: [t[2], Math.max(0.08, ht * 0.4), (t[0] - tail) / 2] }; }
    if (w > 8) { var D = doorway(K); return { c: [(w === 16 ? 1 : -1) * (K.W / 2 - 0.09), (D.y0 + D.y1) / 2, (D.z0 + D.z1) / 2], h: [0.09, (D.y1 - D.y0) / 2, (D.z1 - D.z0) / 2] }; }
    var z0 = w === 1 ? k.f[0] : tail, z1 = w === 1 ? nose : k.r[0], y = w === 1 ? k.f[1] : k.r[1]; return { c: [0, (lo + y) / 2, w === 1 ? z1 - 0.22 : z0 + 0.22], h: [K.W / 2 * 0.94, (y - lo) / 2, Math.min(0.30, (z1 - z0) / 2)] };
  }
  function doorway(K) { if (K.way) return K.way; var o = { y0: 9, y1: 0, z0: 9, z1: -9 }, be = K.belt || K.H * 0.66; K.door.forEach(function (p) { o.y0 = Math.min(o.y0, p[1]); o.y1 = Math.max(o.y1, p[1]); o.z0 = Math.min(o.z0, p[0]); if (p[1] < be + 0.02) o.z1 = Math.max(o.z1, p[0]); }); return K.way = o; }
  function has(v, w) { return v.h && v.h.K.loose && (w !== 4 || v.h.K.loose.b) && (w !== 8 || v.h.K.loose.t) && (w < 16 || v.h.K.door && v.h.K.door.length <= 10) && !(v.bits & BIT[w]) && !(v.bits & 512); }
  function on(v, w) { for (var i = 0; i < L.list.length; i++) if (L.list[i].v === v && L.list[i].w === w) return L.list[i]; return null; }
  function drop(i) { C.pieceFree(L.list[i].P); L.list.splice(i, 1); }

  L.off = function (v, w, fly, side) {
    var o = on(v, w); if (o) { if (fly) let_go(o); return o; } if (!has(v, w)) return null; if (L.list.length >= L.most) { var far = 0; L.list.forEach(function (q, i) { if (!q.v && (L.list[far].v || q.t > L.list[far].t)) far = i; }); drop(far); }
    var P = C.pieceOf(v.h, w); if (!P) return null; v.bits |= BIT[w]; C.broken(v.h, v.bits); var z = size(v.h.K, w);
    o = { P: P, w: w, v: v, t: 0, side: w > 8 ? w === 16 ? 1 : -1 : side || (Math.random() < 0.5 ? 1 : -1), a: 0, av: 0, want: 0, c: new T.Vector3(z.c[0], z.c[1], z.c[2]), h: z.h, pos: new T.Vector3(), q: new T.Quaternion(), vel: new T.Vector3(), w3: new T.Vector3(), life: rnd(14, 30), nap: 0, snd: 0 }; L.list.push(o); if (fly) let_go(o); return o;
  };
  // where the whole car would have to stand for the hanging part to be where it is
  function hang(o) {
    var K = o.v.h.K, x, y, z; if (o.w === 4) { x = 0; y = o.c.y + 0.03; z = K.loose.b[0]; _e.set(-o.a, 0, o.side * 0.05 * Math.min(1, o.a), 'YXZ'); }
    else if (o.w === 8) { x = 0; y = o.c.y + o.h[1]; z = K.loose.t[0]; _e.set(o.a, 0, o.side * 0.04 * Math.min(1, o.a), 'YXZ'); }
    else if (o.w > 8) { var sd = o.w === 16 ? 1 : -1; x = o.c.x; y = o.c.y; z = doorway(K).z1; _e.set(0, -sd * o.a, -sd * 0.05 * Math.min(1, o.a * 2), 'YXZ'); }
    else { x = -o.side * o.h[0]; y = o.c.y + o.h[1] * 0.7; z = o.c.z; _e.set(0, (o.w === 1 ? 1 : -1) * o.side * o.a * 0.8, -o.side * o.a, 'YXZ'); }
    _a.compose(_p.set(x, y, z), _q.setFromEuler(_e), ONE); _b.makeTranslation(-x, -y, -z); return _m.copy(o.v.h.m).multiply(_a).multiply(_b);
  }
  function let_go(o) {
    var v = o.v; hang(o); _m.decompose(_p, o.q, _v); o.pos.copy(o.c).applyMatrix4(_m); o.v = null; o.t = 0; o.nap = 0; var s = Math.sin(v.yaw), c = Math.cos(v.yaw), sp = Math.hypot(v.vx, v.vz), up = o.w === 4 ? 1.2 + sp * 0.14 : rnd(0.2, 0.6) + Math.min(1.4, sp * 0.08), f = o.w === 1 ? 1 : o.w === 2 || o.w === 8 ? -1 : 0;
    o.vel.set(v.vx * 0.8 + s * f * 1.4 + c * o.side * rnd(0.3, 1.6), up, v.vz * 0.8 + c * f * 1.4 - s * o.side * rnd(0.3, 1.6)); o.w3.set(rnd(-1, 1), rnd(-1.5, 1.5), rnd(-1, 1)); if (o.w === 4) o.w3.addScaledVector(_w.set(c, 0, -s), -1.2 - sp * 0.15); o.from = v; if (RP.Audio && RP.Audio.play) RP.Audio.play('clang', { pos: o.pos, gain: 0.5, ref: 6 });
  }

  L.hit = function (v, lx, lz, dir, dv) {
    if (!v.h || !v.h.K.loose || dv < 5 || dir > 3) return;
    if (dir > 1) { var dw = dir === 2 ? 16 : 32, D = v.h.K.door ? doorway(v.h.K) : null; var by = 0.9 + Math.max(0, dv - 8) * 0.08; if (!D || dv < 6.5 || lz < D.z0 - by || lz > D.z1 + by) return; if (on(v, dw)) L.off(v, dw, true); else { o = L.off(v, dw, dv > 14); if (o && o.v) o.av = 1 + dv * 0.12; } return; }
    var w = dir === 0 ? 1 : 2, side = lx > 0 ? 1 : -1, o = on(v, w);
    if (o) { if (dv > 6 || o.t > 1) L.off(v, w, true); } else if (dv > 6) L.off(v, w, dv > 12.5, side);
    if (dir === 0 && dv > 8) { o = on(v, 4); if (o) { if (dv > 9) L.off(v, 4, true); } else { o = L.off(v, 4, dv > 16, side); if (o && o.v) o.av = 3 + dv * 0.2; } }
    if (dir === 1 && dv > 8) { o = on(v, 8); if (o) { if (dv > 9) L.off(v, 8, true); } else { o = L.off(v, 8, dv > 16, side); if (o && o.v) o.av = 3 + dv * 0.2; } }
  };
  L.mend = function (v) { for (var i = L.list.length; i--;) if (L.list[i].v === v) drop(i); };
  L.clear = function () { while (L.list.length) drop(0); };

  function ride(o, dt) {   // hanging on its car
    var v = o.v, sp = Math.hypot(v.vx, v.vz); o.t += dt;
    if (o.w === 4) { var want = 0.16 + 0.95 * M.smooth(((v.v || 0) - 4) / 20) + (sp > 3 ? Math.sin(o.t * 23) * 0.012 * Math.min(1, sp / 15) : 0); o.av += ((want - o.a) * 60 - o.av * 7) * dt; o.a = M.clamp(o.a + o.av * dt, 0.05, 1.25); if ((v.v || 0) > 24) o.life -= dt * 5; }
    else if (o.w === 8) { var open = 0.10 + 0.85 * (1 - M.smooth(((v.v || 0) - 3) / 20)) + (sp > 3 ? Math.sin(o.t * 19) * 0.02 * Math.min(1, sp / 15) : 0); o.av += ((open - o.a) * 50 - o.av * 5) * dt; o.a = M.clamp(o.a + o.av * dt, 0.03, 1.2); }   // (its springs hold a lid up, the wind presses it down)
    else if (o.w > 8) {   // a door without its lock swings: out in a bend the other way, forward when you brake, shut in the wind
      var out = -(v.v || 0) * (v.w || 0) * o.side, slow = o.was == null ? 0 : M.clamp((o.was - (v.v || 0)) / dt, -14, 14); o.was = v.v || 0; o.av += ((out * Math.cos(o.a) + slow * Math.sin(o.a)) * 1.1 - 0.02 * o.was * Math.abs(o.was) * Math.sin(o.a) - o.av * 1.3) * dt; o.a += o.av * dt;
      if (o.a < 0.05 || o.a > 1.2) { if (Math.abs(o.av) > 1.5 && RP.Audio && RP.Audio.impact) RP.Audio.impact('car', v.pos, 0.2); o.a = M.clamp(o.a, 0.05, 1.2); o.av *= -0.25; } if (sp > 12) o.life -= dt * o.a * 2; }
    else {   // the loose end falls until it touches the road, and drags
      var most = Math.asin(Math.min(0.5, Math.max(0.05, o.c.y - o.h[1] - 0.03 + (v.lean ? 0 : 0)) / (o.h[0] * 1.9))); o.av -= -9 * dt; o.a += o.av * dt; if (o.a > most) { o.a = most; o.av = sp > 2 ? -rnd(0.1, 0.55) * Math.min(1, sp / 9) : Math.abs(o.av) > 0.4 ? -o.av * 0.3 : 0; if (sp > 4 && RP.FX && RP.FX.sparks && Math.random() < 0.45) { _p.set(o.side * o.h[0] * 0.92, 0.03, o.c.z).applyMatrix4(v.h.m); RP.FX.sparks(_p.x, _p.y + 0.03, _p.z, -v.vx / sp * 0.6, 0.25, -v.vz / sp * 0.6, 2); } }
      if (sp > 3) o.life -= dt; }
    if (o.life < 0 && sp > 5) { let_go(o); return; }
  }
  // the ground under a part, not the roof of the car it came off
  function road(p) { var g, B = [], i; for (i = 0; i < 3; i++) { g = RP.W.ground(p.x, p.z, p.y + 0.3, 0.3); if (!g.box || !g.box.veh) break; B.push(g.box); g.box.off = true; } for (i = 0; i < B.length; i++) B[i].off = false; return g; }
  // a thing of its own: a flat box, whose corners feel the road
  function fall(o, dt) {
    o.t += dt; if (o.nap > 0.5) return kicked(o); var K = RP.W, x0 = o.pos.x, z0 = o.pos.z, low = 0, g, i; o.vel.y -= 9.8 * dt; o.pos.addScaledVector(o.vel, dt); var wl = o.w3.length(); if (wl > 14) o.w3.multiplyScalar(14 / wl); if (wl > 1e-4) { _q.setFromAxisAngle(_v.copy(o.w3).normalize(), Math.min(wl, 14) * dt); o.q.premultiply(_q); o.q.normalize(); }
    g = road(o.pos); var gy = g.y, wide = Math.max(o.h[0], o.h[2]), I = 2.4 / (wide * wide + 0.12), touch = 0;
    for (i = 0; i < 8; i++) {
      _r.set(i & 1 ? o.h[0] : -o.h[0], i & 2 ? o.h[1] : -o.h[1], i & 4 ? o.h[2] : -o.h[2]).applyQuaternion(o.q); var d = gy - (o.pos.y + _r.y); if (d <= 0) continue; touch++; low = Math.max(low, d); _v.copy(o.w3).cross(_r).add(o.vel); if (_v.y > 0) continue;
      var rx = _r.x, rz = _r.z, k = 1 / (1 + I * (rx * rx + rz * rz)), j = -_v.y * k * (_v.y < -1.2 ? 1.28 : 1), hs = Math.hypot(_v.x, _v.z) || 1, fr = Math.min(0.5 * j, hs * k * 0.5); _w.set(-_v.x / hs * fr, j, -_v.z / hs * fr); o.vel.add(_w); o.w3.addScaledVector(_v.copy(_r).cross(_w), I);
      if (j > 1.2 && o.t - o.snd > 0.18) { o.snd = o.t; if (RP.Audio && RP.Audio.impact) RP.Audio.impact('car', o.pos, Math.min(0.5, j * 0.12)); if (hs > 4 && RP.FX && RP.FX.sparks) RP.FX.sparks(o.pos.x + rx, gy + 0.03, o.pos.z + rz, 0, 0.4, 0, 3); }
    }
    if (low > 0) { o.pos.y += low * 0.9; var f = Math.exp(-dt * 1.6); o.vel.x *= f; o.vel.z *= f; o.w3.multiplyScalar(Math.exp(-dt * 2.6)); }
    // a wall: back it comes
    K.near(o.pos.x, o.pos.z, 0.6, near); for (i = 0; i < K.nearN; i++) { var b = near[i]; if (b.veh || b.nocol || b.y1 < o.pos.y - 0.05 || b.y0 > o.pos.y + 0.1 || b.y1 - gy < 0.25) continue; K.toLocal(b, o.pos.x, o.pos.z, _p); if (Math.abs(_p.x) > b.hx + 0.1 || Math.abs(_p.z) > b.hz + 0.1) continue; o.pos.x = x0; o.pos.z = z0; o.vel.x *= -0.3; o.vel.z *= -0.3; break; }
    if (touch && o.vel.lengthSq() < 0.05 && o.w3.lengthSq() < 0.12) o.nap += dt; else o.nap = 0;
  }
  // lying in the road: a car that drives into it knocks it along
  function kicked(o) {
    var V = RP.Vehicles.list, i, v, dx, dz, sp; for (i = 0; i < V.length; i++) {
      v = V[i]; dx = o.pos.x - v.pos.x; dz = o.pos.z - v.pos.z; if (dx * dx + dz * dz > 16) continue; sp = Math.hypot(v.vx, v.vz); if (sp < 2) continue; var c = Math.cos(v.yaw), s = Math.sin(v.yaw); if (Math.abs(dx * c - dz * s) > v.ty.wid / 2 + 0.3 || Math.abs(dx * s + dz * c) > v.ty.len / 2 + 0.3 || Math.abs(o.pos.y - v.pos.y) > 1.2) continue;
      if (o.hitBy === v && o.t - o.hitT < 1.2) continue; o.hitBy = v; o.hitT = o.t; var l = dx * c - dz * s; o.vel.set(v.vx * 0.6 + c * Math.sign(l || 1) * 1.5, Math.min(2.2, 0.5 + sp * 0.08), v.vz * 0.6 - s * Math.sign(l || 1) * 1.5); o.w3.set(rnd(-2, 2), rnd(-4, 4), rnd(-2, 2)); o.nap = 0; if (RP.Audio && RP.Audio.impact) RP.Audio.impact('car', o.pos, 0.45); return;
    }
  }
  L.step = function (dt) { for (var i = L.list.length; i--;) { var o = L.list[i]; if (o.v) { if (!o.v.h || o.v.h.i < 0 || o.v.gone || o.v.bits & 512) { drop(i); continue; } ride(o, dt); } else fall(o, dt); } };
  L.frame = function () {
    var c = RP.R.camera.position, i, o, d; for (i = L.list.length; i--;) {
      o = L.list[i]; if (o.v) { if (!o.v.h || o.v.h.i < 0) { drop(i); continue; } var h = o.v.h; d = Math.hypot(h.m.elements[12] - c.x, h.m.elements[14] - c.z); C.piecePut(o.P, hang(o), d); continue; }
      d = o.pos.distanceTo(c); if (d > 130 || o.t > L.old && d > 25) { drop(i); continue; } _a.compose(o.pos, o.q, ONE); _b.makeTranslation(-o.c.x, -o.c.y, -o.c.z); C.piecePut(o.P, _m.copy(_a).multiply(_b), d);
    }
  };
  RP.sys.add('loose', { order: 30.7, clear: L.clear, step: L.step, frame: L.frame });
})();
