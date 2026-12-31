/*
 * People on a way of their own (RP.Outings), whom the sidewalks alone would not give you:
 *   trains   commuters who come out of Penn Station and Grand Central in the morning and go back in after work
 *   river    runners and bicycles on the path along the Hudson, beside West Street and the Henry Hudson
 *   line     people who stroll along the High Line and the walk of the Brooklyn Bridge, singly and in twos; some stop to look or take a picture
 *   ice      the ice-cream truck at a park's corner on warm hours, with its line (the line itself is one of js/spots.js's)
 *   carts    a line at the food carts (js/city/props.js puts them), longest at noon where the offices are, and somebody behind the open ones
 * All of them count as part of the crowd (js/peds.js): one more here is one less where nobody looks. Frightened or hit, they are
 * passers-by like any other.
 *
 *   RP.Outings.DOORS  { id, door: [[x, z]], gate: [[[x, z], [x, z]]], to: [[x, z]] }   out of a door, straight through a gate, to the sidewalk
 *   RP.Outings.TRUCKS [x, z, yaw]     the curb is on its right
 *   RP.Outings.men, .bikes, .out, .in (how many so far)      RP.Outings.off = true: nobody new (a mission)
 */
(function () {
  'use strict';
  var RP = window.RP, G = RP.G, W = RP.W, M = RP.M, PI = Math.PI, X = RP.Outings = { men: [], bikes: [], out: 0, in: 0, off: false }, men = X.men, bikes = X.bikes, T = 0;
  function hour() { return RP.Clock ? RP.Clock.h : 13; }
  function rest() { return RP.Traffic && RP.Traffic.rest ? RP.Traffic.rest() : 0; }
  function wet() { return RP.Weather && RP.Weather.wet > 0.3; }
  function far(x, z) { return Math.hypot(x - G.focus.x, z - G.focus.z); }
  function sees(x, z) { return RP.Traffic.sees(x, 1.3, z); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function less() { return RP.touch ? 0.25 : RP.R && RP.R.qname === 'low' ? 0.5 : 1; }
  // up between two hours and down again, a quarter of an hour each way
  function hump(h, a, b) { return M.clamp(Math.min(h - a, b - h) * 4, 0, 1); }
  function hold(m, o) { m.keep = m.extra = m.wild = true; m.outing = o; men.push(m); }
  function free(i, gone) { var m = men[i]; men.splice(i, 1); m.outing = null; m.extra = false; if (gone) { m.keep = false; if (!m.gone) RP.Peds.remove(m); } else if (!m.gone && (m.state === 'to' || m.state === 'act')) RP.Peds.release(m); else m.keep = m.wild = false; }

  // ------------------------------------------------------------------ the two stations
  X.DOORS = [   // (gate: the straight way through, between the columns)
    { id: 'penn', door: [[-97, 998], [-92, 998.5], [-89.5, 998.5]], gate: [[[-94, 992], [-90, 974]], [[-90, 992], [-84, 974]]], to: [[-98, 957], [-70, 957], [-60, 957], [-84, 957]] },
    { id: 'grandcentral', door: [[876, 206.5], [895, 206.5], [914, 206.5]], gate: [846, 848, 850, 871, 883, 896, 910, 922, 936, 938, 940].map(function (x) { return [[x, 209.5], [x, 225]]; }), to: [[830, 226], [852, 226], [880, 226], [902, 226], [922, 226], [938, 226]] }];
  // people a minute, out of the doors and into them
  X.flow = function (h, r) { var a = hump(h, 6.8, 10), b = hump(h, 16.3, 19.8), day = hump(h, 6, 24), k = (r ? 0.35 : 1) * less(); return [(a * 44 + b * 6 + day * 4) * k, (a * 8 + b * 44 + day * 4) * k]; };
  function way(a, b) { var d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 0.6), i; for (i = 1; i < n; i++) { var x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; if (W.blocked(x, W.ground(x, z, 2).y + 0.4, z, 0.3, 1.1)) return false; } return true; }
  function near(L, a) { var b = 0, bd = 1e9; for (var i = 0; i < L.length; i++) { var d = Math.hypot(L[i][1][0] - a[0], L[i][1][1] - a[1]); if (d < bd) { bd = d; b = i; } } return b; }
  function route(s, a) {   // out to the sidewalk, or in from a
    if (!s.ways || !s.ways.length && G.time > s.look) { s.look = G.time + 5; s.ways = s.gate.filter(function (g) { return way(g[0], g[1]); }); } if (!s.ways.length) return null;
    for (var i = 0; i < 9; i++) { var g = a ? s.ways[(near(s.ways, a) + (i >> 2)) % s.ways.length] : pick(s.ways), d = pick(s.door), e = a || pick(s.to); if (way(d, g[0]) && way(g[0], g[1]) && way(g[1], e)) return a ? [g[1], g[0], d] : [d, g[0], g[1], e]; } return null;
  }
  function walk(m, L) {
    var p = L.shift(); RP.Peds.go(m, p[0] + (Math.random() - 0.5) * 0.5, p[1] + (Math.random() - 0.5) * 0.6, Math.min(1.9, m.top * 1.12), function (k, there) {
      var i = men.indexOf(k); if (i < 0) return; if (there && L.length) { walk(k, L); return; } if (there && k.outing.home) { X.in++; free(i, true); } else free(i); });
  }
  function leave(s) { var L = route(s), m; if (!L || men.length > 44 * less() + 6 || !RP.Spots.swap()) return; m = RP.Peds.add({ x: L[0][0], z: L[0][1], yaw: Math.atan2(L[1][0] - L[0][0], L[1][1] - L[0][1]) }, { keep: true, mood: 'stand' }); if (!m) return; X.out++; hold(m, { s: s }); L.shift(); walk(m, L); }
  function enter(s) {   // somebody who comes by on the sidewalk
    var P = RP.Peds.list, b = null, bd = 45, i, m, d, L; for (i = 0; i < P.length; i++) { m = P[i]; if (m.keep || m.state !== 'go' || m.mate || m.lead || m.dog || m.dg || m.call || m.scene || m.fear > 0 || RP.City.kind(m.pos.x, m.pos.z) === 0) continue; var g = (s.ways || s.gate)[near(s.ways || s.gate, [m.pos.x, m.pos.z])] || s.gate[0]; d = Math.hypot(m.pos.x - g[1][0], m.pos.z - g[1][1]); if (d < bd && Math.random() < 0.6) { bd = d; b = m; } }
    if (!b) return; L = route(s, [b.pos.x, b.pos.z]); if (!L) return; for (d = 0; d < 1; d += 0.05) if (RP.City.kind(M.lerp(b.pos.x, L[0][0], d), M.lerp(b.pos.z, L[0][1], d)) === 0) return; hold(b, { s: s, home: true }); walk(b, L);
  }
  function trains(dt) { for (var i = 0; i < X.DOORS.length; i++) { var s = X.DOORS[i], g = s.gate[0][0]; if (far(g[0], g[1]) > 95 || !RP.Collide.ready(g[0], g[1])) continue; var f = X.flow(hour(), rest()); s.a = Math.min(2, (s.a || 0) + f[0] / 60 * dt); s.b = Math.min(2, (s.b || 0) + f[1] / 60 * dt); if (s.a >= 1) { s.a--; leave(s); } if (s.b >= 1) { s.b--; enter(s); } } }

  // ------------------------------------------------------------------ the path by the river: found from the ground itself, beside the highway's downtown lanes
  var STEP = 8, edge = null, path = {}, busy = 0;
  function roads() { edge = {}; RP.Roads.E.forEach(function (e) { if (e.kind !== 'highway' || !/^(West St|Henry Hudson Pkwy)$/.test(e.name || '')) return; for (var s = 0; s <= e.L; s += 4) { var p = RP.Roads.at(e, s, 0, {}), k = Math.round(p.z / STEP); if (p.x < 700 && (edge[k] == null || p.x < edge[k])) edge[k] = p.x; } }); }
  function spot(k) {   // the middle of the path at this height of the map, or null
    if (path[k] !== undefined) return path[k]; if (edge[k] == null) return (path[k] = null); var z = k * STEP, x = edge[k], i, a = null, c; if (!RP.City.at(x, z) || !RP.City.at(x - 40, z)) return null;
    for (i = 0; i < 44; i += 0.5) { c = RP.City.kind(x - i, z); if (c === 255) break; if (c === 5) { if (a == null) a = i; } else if (a != null) { if (i - a >= 2.5) break; a = null; } if (a != null && i - a > 4.5) break; } if (a == null || c === 255) return (path[k] = null);
    x -= (a + i) / 2; return (path[k] = { x: x, z: z, w: (i - a) / 2 });
  }
  function joined(k, d) { var a = spot(k), b = spot(k + d); return a && b && Math.abs(a.x - b.x) < 7 ? b : null; }
  function lane(k, d, off, out) { var a = spot(k), n = spot(k + 1) || a, p = spot(k - 1) || a, tx = n.x - p.x, tz = n.z - p.z || 1, l = Math.hypot(tx, tz), o = off * d; out.x = a.x - tz / l * o; out.z = a.z + tx / l * o; return out; }   // (everybody keeps to the right)
  function clear(x, z) { return !W.blocked(x, W.ground(x, z, 2).y + 0.4, z, 0.35, 1.1); }
  X.runners = function (h) { return Math.round((hump(h, 5.7, 10) * 11 + hump(h, 10, 16.5) * 5 + hump(h, 16.5, 21) * 11 + 0.4) * (rest() && h > 8 ? 1.3 : 1) * (wet() ? 0.3 : 1) * less()); };
  function begin(fresh, run) {   // a place on the path nobody sees, or far off
    var c = Math.round(G.focus.z / STEP), k = c + Math.round((Math.random() - 0.5) * 24), d = Math.random() < 0.5 ? 1 : -1, a = spot(k); if (!a || !joined(k, d) || far(a.x, a.z) > 105 || !RP.Collide.ready(a.x, a.z)) return null; if (!fresh && far(a.x, a.z) < 70 && sees(a.x, a.z)) return null;
    var p = lane(k, d, run ? Math.max(0.5, a.w - 0.9) : 0.6, {}); if (!clear(p.x, p.z)) return null; p.k = k; p.d = d; return p;
  }
  function next(m) { var o = m.outing, b = joined(o.k, o.d), p; if (!b) return false; o.k += o.d; p = lane(o.k, o.d, Math.max(0.5, b.w - 0.9), {}); m.gx = p.x; m.gz = p.z; m.t = 0; return true; }
  function run(m) { RP.Peds.go(m, m.pos.x, m.pos.z, m.outing.sp, function (k) { if (men.indexOf(k) >= 0) again(k); }); }
  function again(m) {   // held up, or off the path: from where they are, on to the next point
    var o = m.outing, k = Math.round(m.pos.z / STEP), a = spot(k), i = men.indexOf(m); if (!m.seen || !a || Math.abs(a.x - m.pos.x) > 14) { free(i, !m.seen || m.near > 60); return; } o.k = k; run(m); if (!next(m)) { o.d = -o.d; if (!next(m)) free(i, m.near > 60); }
  }
  function jog(fresh) {
    var p = begin(fresh, true), m, o; if (!p || !RP.Spots.swap()) return; m = RP.Peds.add({ x: p.x, z: p.z, yaw: p.d > 0 ? 0 : PI }, { keep: true, mood: 'stand', body: pick(RUN()) || null }); if (!m) return; o = { run: true, k: p.k, d: p.d }; hold(m, o); if (m.h) m.h.carry = null;
    o.sp = 2.95 + Math.random() * 0.8; run(m); if (!next(m)) free(men.indexOf(m), true);
  }
  var kit = null; function RUN() { return kit || (kit = RP.Chars.KINDS.guest.filter(function (n) { return RP.Peds.WEAR[n] === 'sport'; })); }
  var OWNER = { eject: function (v, p) { var i, b = null; for (i = 0; i < bikes.length; i++) if (bikes[i].v === v) b = i; if (b == null) return; bikes.splice(b, 1); var m = RP.Peds.add({ x: v.pos.x + Math.cos(v.yaw) * 1.1, z: v.pos.z - Math.sin(v.yaw) * 1.1, yaw: v.yaw }, { mood: 'run', at: p && p.pos || v.pos, robbed: true }); v.owner = null; v.stolen = true; RP.emit('crime', { kind: 'carjack', pos: v.pos, by: G.player, victim: m || null, loud: 25, vehicle: v }); } };
  function cycle(fresh) {
    var p = begin(fresh, false), v; if (!p) return; for (var i = 0; i < bikes.length; i++) if (Math.hypot(bikes[i].v.pos.x - p.x, bikes[i].v.pos.z - p.z) < 9) return; v = RP.Vehicles.spawn('ebike', p.x, p.z, p.d > 0 ? 0 : PI, null, W.ground(p.x, p.z, 2).y); if (!v) return; v.rail = true; v.owner = OWNER; bikes.push({ v: v, k: p.k, d: p.d, sp: 5, top: 4.6 + Math.random() * 2.2, x: p.x, z: p.z });
  }
  function ahead(b, fx, fz) { var L = G.ents, i, g = 99, q, dx, dz, f; for (i = 0; i < L.length; i++) { q = L[i]; if (!q.pos || q.vehicle || q.alive === false && !q.down) continue; dx = q.pos.x - b.x; dz = q.pos.z - b.z; f = dx * fx + dz * fz; if (f > 0 && f < 12 && Math.abs(dx * fz - dz * fx) < 0.85) g = Math.min(g, f); } for (i = 0; i < bikes.length; i++) { q = bikes[i]; if (q === b) continue; dx = q.x - b.x; dz = q.z - b.z; f = dx * fx + dz * fz; if (f > 0 && f < 12 && Math.abs(dx * fz - dz * fx) < 0.6) g = Math.min(g, f - 1); } return g; }
  var _p = {}; function ride(dt) {
    for (var i = bikes.length - 1; i >= 0; i--) {
      var b = bikes[i], v = b.v; if (v.dead || !v.h || v.driver) { bikes.splice(i, 1); continue; }
      if (!v.rail) { bikes.splice(i, 1); v.owner = null; v.left = G.time; var m = RP.Peds.add({ x: v.pos.x + Math.cos(v.yaw), z: v.pos.z - Math.sin(v.yaw), yaw: v.yaw }, { mood: 'angry' }); if (m && m.knock) m.knock(v.vx * 0.4, v.vz * 0.4); continue; }   // (off it goes: they get up and say what they think)
      var n = joined(b.k, b.d); if (!n) { if (!sees(v.pos.x, v.pos.z) || far(v.pos.x, v.pos.z) > 70) { bikes.splice(i, 1); RP.Vehicles.remove(v); } else { b.d = -b.d; b.k -= b.d; } continue; }
      lane(b.k + b.d, b.d, 0.6, _p); var dx = _p.x - b.x, dz = _p.z - b.z, l = Math.hypot(dx, dz); if (l < 1.2 || dx * Math.sin(v.yaw) + dz * Math.cos(v.yaw) < 0 && l < 5) { b.k += b.d; continue; }
      var yaw = M.dampAngle(v.yaw, Math.atan2(dx, dz), 3, dt), fx = Math.sin(yaw), fz = Math.cos(yaw), g = ahead(b, fx, fz), want = Math.min(b.top, Math.max(0, (g - 2) * 1.1)); b.sp = M.damp(b.sp, want, want < b.sp ? 5 : 1.2, dt); if (b.sp < 0.05) b.sp = 0; b.x += fx * b.sp * dt; b.z += fz * b.sp * dt;
      RP.Vehicles.place(v, b.x, W.ground(b.x, b.z, v.pos.y + 0.6).y, b.z, yaw, b.sp); v.v = b.sp;
    }
  }
  function river(fresh) {
    var h = hour(), n = 0, i, near = X.byRiver = spot(Math.round(G.focus.z / STEP)); if (near && Math.abs(near.x - G.focus.x) > 100) near = X.byRiver = null;
    for (i = men.length - 1; i >= 0; i--) if (men[i].outing.run) n++; for (i = bikes.length - 1; i >= 0; i--) { var v = bikes[i].v, d = far(v.pos.x, v.pos.z); if (d > 130 || d > 80 && !sees(v.pos.x, v.pos.z)) { bikes.splice(i, 1); RP.Vehicles.remove(v); } }
    if (!near || X.off) return; var w = X.runners(h); for (i = 0; i < (fresh ? 12 : 1); i++) { if (n < w) { jog(fresh); n = 0; men.forEach(function (m) { if (m.outing.run) n++; }); } if (bikes.length < Math.ceil(w * 0.45)) cycle(fresh); }
  }

  // ------------------------------------------------------------------ the ice-cream truck
  X.TRUCKS = [[235, -1145.7, PI * 1.5], [784, 2449.8, PI * 1.5], [279.2, 303, PI]];
  function open(h) { return hump(h, 11, 21.5) > 0 && !wet(); }
  X.TRUCKS.forEach(function (t, n) {   // the line stands along the truck, from its window to the back
    var s = Math.sin(t[2]), c = Math.cos(t[2]); function at(f, r) { return { x: t[0] + s * f - c * r, z: t[1] + c * f + s * r }; }
    RP.Spots.LIST.push({ id: 'ice' + n, m: [], x: t[0], z: t[1], line: true, slow: true, n: function (h, r) { return t.v && open(h) ? (h > 12 && h < 19 ? (r ? 7 : 5) : 3) : 0; }, at: function (i) {
      if (!t.v || i > 9) return null; var p = i < 1 ? at(0.2, 1.95) : at(0.2 - i * 1.15, 2.35 + 0.12 * Math.sin(i * 2.3)); if (W.blocked(p.x, W.ground(p.x, p.z, 2).y + 0.35, p.z, 0.25, 1.1)) return null; p.yaw = i < 1 ? t[2] + PI / 2 : t[2]; p.pose = i < 1 ? 'idle' : ['text', 'idle', 'idle', 'text', 'phone'][i % 5]; return p; } });
  });
  function trucks() {
    X.TRUCKS.forEach(function (t) {
      var d = far(t[0], t[1]), v = t.v; if (v) { if (v.dead || v.driver || !v.h || Math.hypot(v.pos.x - t[0], v.pos.z - t[1]) > 1.5) { t.v = null; t.gone = G.time + 600; if (!v.driver) v.left = G.time; return; } if (d > 190 || !open(hour()) && (d > 60 && !sees(t[0], t[1]))) { RP.Vehicles.remove(v); t.v = null; } return; }
      if (X.off || d > 150 || d < 12 || !open(hour()) || t.gone > G.time || !RP.Collide.ready(t[0], t[1]) || d < 100 && G.time - came > 1.5 && sees(t[0], t[1])) return;
      var L = RP.Vehicles.list, i; for (i = 0; i < L.length; i++) if (Math.hypot(L[i].pos.x - t[0], L[i].pos.z - t[1]) < 4.5 + L[i].ty.len / 2) return; var s = Math.sin(t[2]), c = Math.cos(t[2]); for (i = -5; i < 6; i += 2.5) if (RP.Parked) RP.Parked.clearAt(t[0] + s * i, t[1] + c * i, 3.2);
      t.v = RP.Vehicles.spawn('icecream', t[0], t[1], t[2], null, 0);
    });
  }

  // ------------------------------------------------------------------ lunch: a line at each of the nearest food carts. The counter is on its -z side
  X.CARTS = [];
  X.hungry = function (h, r, k) { var office = k === 'midtown' || k === 'finance'; if (wet()) return hump(h, 11.5, 14) ? 2 : 0; return r || !office ? hump(h, 11, 21) ? 2 : 0 : h >= 11.8 && h < 14 ? 8 : h >= 11 && h < 15 ? 4 : hump(h, 7.5, 20) ? 2 : 0; };
  function cart(n) {
    var t = { a: null }, key = 'cart' + n; X.CARTS.push(t);
    function at(x, z) { var a = t.a, s = Math.sin(a.yaw), c = Math.cos(a.yaw); return { x: a.x + x * c + z * s, z: a.z - x * s + z * c }; }
    function fits(p) { return RP.City.kind(p.x, p.z) !== 0 && !W.blocked(p.x, W.ground(p.x, p.z, 2).y + 0.35, p.z, 0.25, 1.1); }
    t.line = { id: key, m: [], x: 0, z: 1e6, line: true, slow: true, n: function (h, r) { return t.a ? X.hungry(h, r, RP.Traffic.district(t.a.x, t.a.z)) : 0; }, at: function (i) {   // one at the counter, the rest along the sidewalk, on the side with room
      if (!t.a || i > 9) return null; var f = t.a.deep + 0.45; if (t.side == null) { var u, a = 0, b = 0; for (u = 1; u < 7; u++) { if (fits(at(u * 1.05, -f - 0.35))) a++; if (fits(at(-u * 1.05, -f - 0.35))) b++; } t.side = a >= b ? 1 : -1; }
      var p = i < 1 ? at(0, -f) : at(t.side * i * 1.05, -f - 0.35 - 0.1 * Math.sin(i * 2.1)); if (!fits(p)) return null; p.yaw = i < 1 ? t.a.yaw : t.a.yaw - t.side * PI / 2; p.pose = i < 1 ? 'talk' : ['idle', 'text', 'idle', 'text', 'phone'][i % 5]; return p; } };
    t.man = { id: key + ' man', one: true, m: [], x: 0, z: 1e6, n: function (h) { return t.a && t.a.open && !wet() && hump(h, 7.5, 21) ? 1 : 0; }, at: function (i) { if (!t.a || i) return null; var p = at(0, t.a.deep + 0.35); if (!fits(p)) return null; p.yaw = t.a.yaw + PI; p.pose = 'idle'; p.body = ['nym22', 'nym24', 'nym10', 'nyf11', 'nym12'][n % 5]; return p; } };
    RP.Spots.LIST.push(t.line, t.man);
  }
  for (var ci = 0; ci < 3; ci++) cart(ci);
  function carts() {
    if (!RP.Pool || !RP.Pool.near) return; var L = [], N = RP.Pool.N; RP.Pool.near(G.focus.x, G.focus.z, 85, function (s, i) { var a = s.a, j = i * N, nm = RP.Pool.models[a[j + 7]].name; if (!/^cart[01]$/.test(nm) || !(a[j + 4] > 0)) return; L.push({ x: a[j], z: a[j + 2], yaw: a[j + 3], open: nm === 'cart0', deep: nm === 'cart0' ? 0.43 : 1.05, d: far(a[j], a[j + 2]) }); });
    L.sort(function (a, b) { return a.d - b.d; }); X.CARTS.forEach(function (t) { if (t.a && !L.some(function (q) { return q.x === t.a.x && q.z === t.a.z; })) set(t, null); });
    X.CARTS.forEach(function (t) { if (t.a || t.line.m.length || t.man.m.length) return; for (var i = 0; i < L.length; i++) { var q = L[i]; if (!X.CARTS.some(function (o) { return o.a && o.a.x === q.x && o.a.z === q.z; })) { set(t, q); break; } } });
  }
  function set(t, a) { t.a = a; t.side = null; t.line.x = t.man.x = a ? a.x : 0; t.line.z = t.man.z = a ? a.z : 1e6; if (!a) t.line.m.concat(t.man.m).forEach(function (m) { m.spot.left = 0; }); }

  // ------------------------------------------------------------------ up on the High Line and the Brooklyn Bridge. The middle of each walk every metre or two, [x, z, height]: js/city/parks/highline.js and railyard.js, js/city/eastriver.js;
  // on the bridge also [.., tx, tz, further out]: which way it runs there, and how far to the side, since the walk goes round both sides of a tower's middle pier
  var LINES = null, on = -1, LN = null;
  X.strollers = function (h, r) { return Math.round((hump(h, 7, 22.5) * 6 + hump(h, 10.5, 20.5) * (r ? 28 : 19)) * (wet() ? 0.25 : 1) * less()); };
  X.decks = decks; function decks() {
    if (LINES) return LINES; if (!RP.Parks || !RP.Parks.lineWalk || !RP.Bridges || !RP.Bridges.list.length) return null; LINES = [RP.Parks.lineWalk()];
    var B = RP.Bridges, b = B.list.filter(function (w) { return w.d.style === 'brooklyn'; })[0], T = 755.4, L = [], s; if (!b) return LINES;
    function add(s, out) { var q = b.at(s); L.push([q.x, q.z, q.y + B.lift('brooklyn', s), q.tx, q.tz, out || 0]); }
    for (s = 18; s < T - 12.5; s += 2) add(s); add(T - 11.8); add(T - 9.7); add(T - 9.7, 3); for (s = -7; s < 8; s += 2) add(T + s, 3.4); add(T + 9.7, 3); add(T + 9.7); add(T + 11.8); for (s = T + 14; s < (b.e.shut || 990) - 5; s += 2) add(s); LINES.push(L); return LINES;
  }
  function side(k, d, off, out, L) {   // everybody keeps to the right
    L = L || LN; var a = L[k], n = L[Math.min(L.length - 1, k + 1)], p = L[Math.max(0, k - 1)], tx = a[3] == null ? n[0] - p[0] : a[3], tz = a[3] == null ? n[1] - p[1] : a[4], l = Math.hypot(tx, tz) || 1; off += a[5] || 0; out.x = a[0] - tz / l * off * d; out.z = a[1] + tx / l * off * d; out.y = a[2]; return out;
  }
  function room(p) { return RP.Collide.ready(p.x, p.z) && !W.blocked(p.x, p.y + 0.4, p.z, 0.3, 1.1); }
  function onward(m) {   // the next point at least two metres on
    var o = m.outing, k = o.k, p = null; for (var i = 0; i < 8; i++) { k += o.d; if (k < 0 || k >= o.L.length) return false; p = side(k, o.d, o.off, {}, o.L); if (Math.hypot(p.x - m.pos.x, p.z - m.pos.z) > (o.L[k][5] === 3 || o.L[k - o.d] && o.L[k - o.d][5] === 3 && !o.L[k][5] || o.L[k + o.d] && o.L[k + o.d][5] === 3 && !o.L[k][5] ? 0.95 : 2)) break; }   // (no corner of the way round a tower is left out)
    if (Math.hypot(p.x - m.pos.x, p.z - m.pos.z) > 9 || !room(p)) return false; o.k = k; o.y0 = m.y; o.y1 = p.y; o.l = Math.hypot(p.x - m.pos.x, p.z - m.pos.z); m.gx = p.x; m.gz = p.z; m.t = 0; return true;
  }
  function pace(m) { RP.Peds.go(m, m.pos.x, m.pos.z, m.outing.sp, function (k) { if (men.indexOf(k) >= 0) resume(k); }); }
  function resume(m) { var o = m.outing; m.after = null; if (!o || !o.line) return; var y = m.fy; pace(m); m.fy = y; if (onward(m)) return; o.d = -o.d; if (!onward(m)) free(men.indexOf(m), true); }
  function place(k, d, off, sp, body) {
    var p = side(k, d, off, {}), m; if (!room(p) || !RP.Spots.swap()) return null; m = RP.Peds.add({ x: p.x, y: p.y, z: p.z, yaw: Math.atan2(LN[k][0] - LN[k - d][0], LN[k][1] - LN[k - d][1]) }, { keep: true, mood: 'stand', body: body || null }); if (!m) return null;
    m.fy = p.y; hold(m, { line: true, L: LN, k: k, d: d, off: off, sp: sp }); resume(m); return m.gone ? null : m;
  }
  function shown(k, d, off) { var p = side(k, d, off, {}); return far(p.x, p.z) < 80 && RP.Traffic.sees(p.x, p.y + 1.3, p.z); }   // (where they would stand, not the middle of the walk: beside a tower that is another view)
  function stroll(fresh) {
    var k = on + Math.round((Math.random() - 0.5) * 100), d = Math.random() < 0.5 ? 1 : -1, sp = 0.85 + Math.random() * 0.4, a = LN[k]; if (!a || !LN[k - d] || !LN[k + d] || far(a[0], a[1]) > 100 || !fresh && (shown(k, d, 0.35) || shown(k, d, 1))) return;
    if (place(k, d, 0.35, sp) && Math.random() < 0.55) place(k, d, 1, sp);      // (two side by side go at one pace)
  }
  function walks(fresh) {
    var A = decks(), i, j, n = 0, b = 75, d, L; if (!A) return; on = -1; for (j = 0; j < A.length; j++) for (L = A[j], i = 0; i < L.length; i += 3) if ((d = far(L[i][0], L[i][1])) < b) { b = d; on = i; LN = L; } X.up = on >= 0 && G.player && Math.abs(G.player.pos.y - LN[on][2]) < 3; if (on < 0 || X.off) return;
    for (i = men.length - 1; i >= 0; i--) if (men[i].outing.line) n++; var w = X.strollers(hour(), rest()) * (X.up ? LN === A[1] ? 1.6 : 1 : 0.4); for (i = 0; i < (fresh ? 30 : 1); i++) if (n < w) { stroll(fresh); n = 0; men.forEach(function (m) { if (m.outing.line) n++; }); }
  }
  function far2(m, p) { return Math.hypot(m.pos.x - p.x, m.pos.z - p.z); }
  function lineStep(i, m, o, dt) {
    var st = m.state; if (far(m.pos.x, m.pos.z) > 125) { free(i, true); return; } if (st === 'down' || st === 'getup' || st === 'dive' || st === 'cower' || st === 'film' && !(m.from && far2(m, m.from) < 10)) return;   // (whoever films so close would back away from it, off the side of the deck: they run too)
    if (st === 'act') { if (!m.after || m.until > 1e8) resume(m); return; }
    if (st !== 'to') {   // frightened, they hurry on along the walk, away from it: there is no other way than along it
      var P = G.player, a = o.L[o.k]; o.sp = 3.2 + Math.random() * 0.8; o.fast = 14; if (P) { var u = side(o.k, 1, 0, {}, o.L), v = o.L[Math.min(o.L.length - 1, o.k + 1)]; o.d = (v[0] - u.x) * (a[0] - P.pos.x) + (v[1] - u.z) * (a[1] - P.pos.z) >= 0 ? 1 : -1; } m.fear = 0; resume(m); return;
    }
    if (o.fast && (o.fast -= dt) <= 0) { o.fast = 0; o.sp = m.gs = 1 + Math.random() * 0.3; }
    var d = Math.hypot(m.gx - m.pos.x, m.gz - m.pos.z); m.fy = M.lerp(o.y1, o.y0, M.clamp(d / (o.l || 1), 0, 1)); if ((o.slow = m.speed < 0.3 ? (o.slow || 0) + dt : 0) > 4) { o.slow = 0; o.d = -o.d; resume(m); return; }
    if (d < 0.9) { if (!o.fast && m.near < 60 && Math.random() < 0.035) { var c = side(o.k, o.d, 9, {}, o.L), q = Math.random(); RP.Peds.act(m, q < 0.45 ? 'film' : q < 0.7 ? 'text' : 'idle', 5 + Math.random() * 9, { x: c.x, z: c.z }); m.after = resume; } else if (!onward(m)) { if (m.seen && m.near < 80) resume(m); else free(i, true); } }
  }

  var lx = 1e9, lz = 1e9, came = 0;
  RP.sys.add('outings', { order: 44,
    start: function () { lx = 1e9; X.off = false; if (!edge) roads(); },
    clear: function () { X.DOORS.forEach(function (s) { s.ways = null; }); while (men.length) free(0, true); bikes.splice(0).forEach(function (b) { RP.Vehicles.remove(b.v); }); X.TRUCKS.forEach(function (t) { if (t.v && !t.v.driver) RP.Vehicles.remove(t.v); t.v = null; t.gone = 0; }); X.CARTS.forEach(function (t) { set(t, null); }); X.off = false; X.byRiver = null; },
    step: function (dt) {
      if (!RP.Peds || !RP.Peds.list || !edge) return; var F = G.focus; if (Math.hypot(F.x - lx, F.z - lz) > 60) came = G.time; lx = F.x; lz = F.z; if (bikes.length) ride(dt);
      for (var i = men.length - 1; i >= 0; i--) { var m = men[i], o = m.outing; if (m.gone) { free(i); continue; } if (o.line) { lineStep(i, m, o, dt); continue; } if (!o.run && (o.t = (o.t || 0) + dt) < 75 && m.t > 5 && m.speed > 0.3) m.t = 5; if (m.state !== 'to' && m.state !== 'act') { free(i); continue; } if (far(m.pos.x, m.pos.z) > 125) { free(i, true); continue; } if (o.run && (m.state === 'act' || (o.slow = m.speed < 0.8 ? (o.slow || 0) + dt : 0) > 4)) { o.slow = 0; if (m.state === 'to') o.d = -o.d; again(m); continue; } if (o.run && m.state === 'to' && Math.hypot(m.gx - m.pos.x, m.gz - m.pos.z) < 3.2 && !next(m)) { if (m.seen && m.near < 80) { o.d = -o.d; if (!next(m)) free(i); } else free(i, true); } }
      if ((T += dt) < 0.25) return; var q = T; T = 0; busy = (busy + 1) % 4; if (!X.off) trains(q); if (busy === 1) { river(G.time - came < 1.5); walks(G.time - came < 1.5); } if (busy === 3) trucks(); if (busy === 2 && !X.off) carts();
    } });
})();
