/*
 * Places where people belong (RP.Spots): the line at the ticket booth, the red steps, lunch in front of the library, benches in the
 * parks, whoever photographs the Flatiron. One table (LIST) says where, when and how many; the rest of this file fills it.
 *
 * Nobody pops up: when you come to a place it is already full (they are put there out of your sight, or while you are far away or have
 * just arrived), and while you watch, passers-by do it: they walk up, get in line or sit down, and somebody else gets up and goes on.
 * They count as part of the crowd (js/peds.js), so there aren't more people to draw, only more of them where they should be.
 *
 *   RP.Spots.LIST     { id, x, z, n(h, rest) how many now, at(i) → { x, y?, z, yaw, pose } the i-th place or null, line: true for a line that moves up }
 *   RP.Spots.want(o)  how many should be at one now (fewer on Low and on a phone)
 *   RP.Spots.n        how many are at such places now
 *   RP.Spots.off      true: nobody goes to one (a mission)
 * rest: 0 a working day, 1 Saturday, 2 Sunday. pose: 'idle' 'text' 'phone' 'talk', and 'seat' 'film' 'lean' 'leanText'. y: how high their feet are, where the ground doesn't say.
 */
(function () {
  'use strict';
  var M = RP.M, G = RP.G, W = RP.W, PI = Math.PI, X = RP.Spots = { LIST: [], n: 0, off: false }, IN = 112, OUT = 150, men = [], lx = 1e9, lz = 1e9, fresh = 0, T = 0, turn = 0, lows = 0;
  function h01(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }   // (the same every time)
  function hour() { return RP.Clock ? RP.Clock.h : 13; }
  function rest() { return RP.Traffic && RP.Traffic.rest ? RP.Traffic.rest() : 0; }
  function wet() { return RP.Weather && RP.Weather.wet > 0.3; }
  function mid(h, a, b) { return h >= a && h < b; }
  function sees(x, y, z) { return RP.Traffic && RP.Traffic.sees ? RP.Traffic.sees(x, y, z) : true; }
  function add(o) { o.m = []; X.LIST.push(o); }

  // people about a point, looking at something: tries spots round it until it has solid open ground
  function group(o) {
    var P = {}; o.at = function (i) {
      if (P[i] !== undefined && P[i]) return P[i]; for (var k = 0; k < 8; k++) { var a = h01(i * 7 + k, o.x) * PI * 2, r = o.r * Math.sqrt(h01(i + 3 * k, o.z)), x = o.x + Math.sin(a) * r, z = o.z + Math.cos(a) * r, g = W.ground(x, z, (o.y || 0) + 1.5); if (Math.abs(g.y - (o.y || 0.15)) > 0.4 || W.blocked(x, g.y + 0.3, z, 0.4, 1.2) || road(x, z)) continue; var q = h01(i, 5); return (P[i] = { x: x, z: z, yaw: Math.atan2(o.to[0] - x, o.to[1] - z) + (h01(i, 9) - 0.5) * 0.7, pose: q < o.film ? 'film' : q < o.film + 0.2 ? 'text' : 'idle' }); } return null;
    }; add(o);
  }
  function road(x, z) { return RP.City && RP.City.kind ? RP.City.kind(x, z) === 0 : false; }

  // ------------------------------------------------------------------ the places
  // Times Square: the line for half-price tickets goes to and fro in front of the windows, and the red steps above them
  function TS() { return RP.TimesSquare || { seats: [], stands: [], queue: [] }; }   // (js/city/landmarks/timessquare.js: [x, y, z, yaw] of every place)
  add({ id: 'tickets', x: -22, z: -160, line: true, n: function (h, r) { return wet() ? 6 : mid(h, 14, 20) ? 20 : mid(h, 10.5, 14) ? (r ? 20 : 11) : 0; }, at: function (i) { var Q = TS().queue, q = Q[i], P = ['text', 'idle', 'talk', 'idle', 'text']; if (!Q.length || i > Q.length + 8) return null; var x, z, w; if (q) { x = q[0]; z = q[2]; w = q[3]; } else { q = Q[Q.length - 1]; x = q[0] + (i - Q.length) * 1.45; z = q[2] - 1.15; w = -PI / 2; } if (W.blocked(x, 0.5, z, 0.25, 1.1)) x += 0.55; return { x: x, z: z, yaw: w, pose: P[i % 5] }; } });
  add({ id: 'redsteps', x: -20, z: -146, n: function (h) { return wet() || mid(h, 2, 8) ? 0 : mid(h, 18, 24) ? 38 : mid(h, 11, 18) ? 28 : 10; }, at: function (i) { var L = TS().seats, q = L[(i * 31) % (L.length || 1)]; return q && i < L.length ? { x: q[0] + Math.sin(q[3]) * 0.42, z: q[2] + Math.cos(q[3]) * 0.42, y: q[1], yaw: q[3], pose: 'seat' } : null; } });
  // on the two flights of steps that fan out before the general in Union Square, in twos and threes with a gap between, clear of the rails (js/city/parks/union.js, stairs: the middle, the radii, the height of a step)
  var GEN = [834.1, 2397.5], FAN = []; [19.5, 34.5].forEach(function (r, f) {
    var d = 0.8 / (r + 0.5), i, a; for (i = 0, a = -0.98; a < 0.98; i++, a += d) { if (h01(i / 3 | 0, r) < 0.35 || i % 3 === 2 && h01(i, r) < 0.6 || [-0.62, -0.12, 0.42, 0.95].some(function (q) { return Math.abs(a - q) * r < 0.7; })) { if (i % 3 === 2) a += d; continue; } FAN.push([GEN[0] + Math.sin(a) * (r + 0.5), 0.94 - f * 0.64, GEN[1] + Math.cos(a) * (r + 0.5), a]); if (i % 3 === 2) a += d; }
  });
  function inFan(q) { var r = Math.hypot(q[0] - GEN[0], q[2] - GEN[1]); return q[2] > GEN[1] && r > 19 && r < 36 && Math.abs(Math.atan2(q[0] - GEN[0], q[2] - GEN[1]) - q[3]) < 0.01; }   // (the park's own list has some of the same steps)
  add({ id: 'fansteps', x: GEN[0], z: GEN[1] + 22, n: function (h) { return wet() ? 0 : mid(h, 11.5, 20.5) ? 30 : mid(h, 8.5, 11.5) || mid(h, 20.5, 24) ? 12 : 0; }, at: function (i) { var k = i / 3 | 0, n = Math.floor(FAN.length / 3), q = i < n * 3 ? FAN[((k * 7) % n) * 3 + i % 3] : null; return q ? { x: q[0] + Math.sin(q[3]) * 0.42, z: q[2] + Math.cos(q[3]) * 0.42, sx: q[0], sz: q[2], y: q[1], yaw: q[3], pose: 'seat' } : null; } });

  // on the rim of the fountain in Washington Square, facing out, in twos and threes, clear of its four posts (js/city/parks/washington.js: the middle, the rim's radius and height)
  var RIM = []; (function () { for (var i = 0; i < 48; i++) { var a = i / 48 * PI * 2; if (i % 5 > 2 || Math.abs((a + PI / 4) % (PI / 2)) < 0.12 || Math.abs((a + PI / 4) % (PI / 2) - PI / 2) < 0.12) continue; RIM.push([580.2 + Math.sin(a) * 11.55, 0.55, 3116.5 + Math.cos(a) * 11.55, a]); } })();
  add({ id: 'fountain', x: 580.2, z: 3116.5, n: function (h) { return wet() ? 0 : mid(h, 12, 20.5) ? 20 : mid(h, 9, 12) || mid(h, 20.5, 23.5) ? 9 : 0; }, at: function (i) { var q = RIM[(i * 7) % RIM.length]; return i < RIM.length ? { x: q[0] + Math.sin(q[3]) * 0.42, z: q[2] + Math.cos(q[3]) * 0.42, sx: q[0], sz: q[2], y: q[1], yaw: q[3], pose: 'seat' } : null; } });
  add({ id: 'lookup', x: -19, z: -119, n: function (h) { return mid(h, 3, 8) ? 0 : wet() ? 3 : 8; }, at: function (i) { var q = TS().stands[i]; return q ? { x: q[0], z: q[2], yaw: q[3], pose: i % 3 === 2 ? 'idle' : 'film' } : null; } });
  // they sell bus tours and comedy shows to whoever slows down
  add({ id: 'sellers', x: -14, z: -40, n: function (h) { return wet() || !mid(h, 10, 22) ? 0 : 5; }, at: function (i) { var o = X.PLAZAS[6], q = o && o.P[(i * 3 + 1) % (o.P.length || 1)]; return i < 7 && q && open(q.x + 1.2, q.z, o) ? { x: q.x + 1.2, z: q.z, yaw: i * 1.7, pose: 'talk', body: ['nym22', 'nym24', 'nym10', 'nyf11', 'nym12'][i % 5] } : null; } });
  // lunch out of a paper bag: the library's steps between the lions, Federal Hall's by George Washington's feet
  add({ id: 'library', x: 552, z: 321, n: function (h) { return wet() ? 0 : mid(h, 11.8, 14.2) ? 14 : mid(h, 9, 20) ? 7 : 0; }, at: function (i) { if (i > 15) return null; var r = i % 3, o = 3.5 + r * 1.08, z = 321 - 11 + ((i * 5) % 16) * 1.45 + h01(i, 3) * 0.5; return { x: 545 + o, z: z, y: Math.max(0.15, 1.7 - (o - 2.6 + 0.2) / 0.36 * 0.17), yaw: PI / 2, pose: 'seat' }; } });
  add({ id: 'federalhall', x: 896, z: 5953, n: function (h, r) { return wet() ? 0 : r ? (mid(h, 10, 18) ? 5 : 0) : mid(h, 11.8, 14) ? 12 : mid(h, 9, 18) ? 5 : 0; }, at: function (i) { if (i > 13) return null; var o = 2.4 + (i % 3) * 1.36, s = (i % 2 ? 1 : -1) * (4.2 + Math.floor(i / 2) * 1.25), a = -0.1304, c = Math.cos(a), q = Math.sin(a); return { x: 896.3 + s * c + o * q, z: 5949.6 - s * q + o * c, y: Math.max(0.15, 3.2 - (o - 0.4 + 0.2) / 0.34 * 0.178), yaw: a, pose: 'seat' }; } });
  // cameras out
  group({ id: 'flatiron', x: 606, z: 1732, r: 9, to: [601, 1800], film: 0.6, n: function (h) { return wet() ? 2 : mid(h, 9, 21) ? 9 : 0; } });
  group({ id: 'exchange', x: 886, z: 6000, r: 9, to: [849, 6008], film: 0.6, n: function (h, r) { return mid(h, 9, 19) ? (r ? 5 : 8) : 0; } });
  group({ id: 'bull', x: 757, z: 6215, r: 9, to: [758.6, 6224.9], film: 0.65, n: function (h, r) { return wet() ? 2 : mid(h, 9, 19) ? (r ? 14 : 10) : mid(h, 19, 23) ? 4 : 0; } });
  group({ id: 'duffy', x: -8, z: -118, r: 11, to: [-5, 40], film: 0.65, n: function (h) { return mid(h, 3, 8) ? 0 : wet() ? 6 : 14; } });
  group({ id: 'arch', x: 582, z: 3078, r: 9, to: [584, 3062], film: 0.5, n: function (h) { return wet() ? 1 : mid(h, 9, 23) ? 8 : 0; } });
  // waiting for a train to be called, or for somebody who is late
  group({ id: 'penn', x: -90, z: 985, r: 10, to: [-120, 960], film: 0, n: function (h, r) { return mid(h, 7, 10) || mid(h, 16.5, 19.5) ? (r ? 6 : 12) : mid(h, 6, 24) ? 5 : 1; } });
  group({ id: 'grandcentral', x: 880, z: 290, r: 9, to: [897, 260], film: 0.1, n: function (h, r) { return mid(h, 7, 10) || mid(h, 16.5, 19.5) ? (r ? 5 : 11) : mid(h, 6, 24) ? 5 : 1; } });

  // ------------------------------------------------------------------ the plazas: people who cross them, and people who stand and talk
  // Each has a net of open points that see each other, found on the ground itself a few at a time; those who cross go from one to the next
  // and mostly straight on. They'd stay empty otherwise, since everybody else keeps to the sidewalks (js/peds.js).
  function busy(h, r) { return (mid(h, 11.8, 14.2) || mid(h, 16.5, 20) ? 1 : mid(h, 8, 11.8) ? 0.6 : mid(h, 14.2, 16.5) ? 0.8 : mid(h, 20, 23.5) ? 0.7 : 0.08) * (wet() ? 0.3 : 1) * (r ? 0.9 : 1); }
  function open(x, z, o, y) { var k = RP.City.kind(x, z); if (!(k === 6 || k === 5 || k === 11 || k === 1 || o.grass && k === 4)) return false; var g = W.ground(x, z, 3); return g.y > 0 && g.y < 2.4 && !(y != null && Math.abs(g.y - y) > 0.3) && !W.blocked(x, g.y + 0.3, z, 0.4, 1.2); }
  function clear(a, b, o) { var d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.6), i, y = W.ground(a.x, a.z, 3).y; for (i = 1; i < n; i++) { var x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if (!open(x, z, o, y)) return false; y = W.ground(x, z, 3).y; } return Math.abs(y - W.ground(b.x, b.z, 3).y) < 0.3; }
  function net(o) {   // one more point, at most, each time
    var t = o.tried++, x = o.x + (h01(t, o.x) - 0.5) * 2 * o.hx, z = o.z + (h01(t, o.z + 3) - 0.5) * 2 * o.hz, i, q, d; if (!RP.Collide.ready(x, z)) { if (o.max < 900) o.max++; return; }   // (too far off yet: another one instead)
    for (i = 0; i < o.P.length; i++) if (Math.hypot(o.P[i].x - x, o.P[i].z - z) < 6) return; if (!open(x, z, o)) return; var p = { x: x, z: z, to: [] };
    for (i = 0; i < o.P.length; i++) { q = o.P[i]; d = Math.hypot(q.x - x, q.z - z); if (d < 15 && q.to.length < 7 && clear(p, q, o)) { p.to.push(q); q.to.push(p); } } o.P.push(p);
  }
  function plaza(id, x, z, hx, hz, cross, talk, grass) {
    var o = { id: id, x: x, z: z, hx: hx, hz: hz, grass: grass, P: [], tried: 0, max: Math.min(260, Math.round(hx * hz / 14)), walk: true, n: function (h, r) { return cross * busy(h, r); } }; add(o); X.PLAZAS.push(o);
    add({ id: id + ' talk', low: true, x: x, z: z, n: function (h, r) { return Math.round(talk * busy(h, r)); }, at: function (i) {   // in twos and threes, facing each other
      var c = Math.floor(i / 5) * 2 + (i % 5 > 1 ? 1 : 0), k = i % 5 > 1 ? i % 5 - 2 : i % 5, m = i % 5 > 1 ? 3 : 2, q = o.P[Math.floor(h01(c, x) * Math.min(o.P.length, 14))]; if (!q || o.tried < 30) return null; var a = h01(c, 7) * 6.28 + k * PI * 2 / m, R = m === 2 ? 0.5 : 0.68, cx = q.x + (h01(c, 3) - 0.5) * 4, cz = q.z + (h01(c, 4) - 0.5) * 4, px = cx + Math.sin(a) * R, pz = cz + Math.cos(a) * R;
      return open(px, pz, o) ? { x: px, z: pz, yaw: a + PI, pose: k === 0 ? 'talk' : k === 1 ? 'listen' : h01(c, 9) < 0.4 ? 'text' : 'listen' } : null; } });
  }
  X.PLAZAS = [];
  plaza('bryant', 390, 321, 72, 48, 30, 40, true); plaza('sixth', 236, -390, 34, 95, 26, 10); plaza('herald', 258, 825, 30, 62, 20, 8); plaza('greeley', 291, 990, 30, 58, 16, 6);
  plaza('unionsouth', 800, 2425, 62, 52, 24, 14); plaza('madisonsouth', 625, 1750, 58, 55, 22, 8); plaza('timessq', -8, -60, 32, 72, 32, 15); plaza('timessq2', -4, 80, 30, 68, 28, 12); plaza('washington', 565, 3116, 58, 55, 24, 22);
  // is a street's sidewalk right here, with nothing in between?
  function curb(p) {
    var l = RP.Roads.near(p.x, p.z, 16), i, e, a = {}, d; for (i = 0; i < l.length; i++) { e = l[i].e; if (e.kind !== 'street' || e.deck) continue; d = l[i].side > 0 ? e.wr : e.wl; if (l[i].d > d + 7) continue; RP.Roads.at(e, l[i].s, (l[i].side > 0 ? 1 : -1) * (d + 2.5), a); var n = Math.ceil(Math.hypot(a.x - p.x, a.z - p.z)), j, k; for (j = 1; j < n; j++) { k = RP.City.kind(p.x + (a.x - p.x) * j / n, p.z + (a.z - p.z) * j / n); if (k === 11 || k === 4) break; } if (j >= n) return true; } return false;
  }
  function still(o, p) { if (open(p.x, p.z, o)) return true; p.to.forEach(function (q) { q.to.splice(q.to.indexOf(p), 1); }); p.to.length = 0; o.P.splice(o.P.indexOf(p), 1); return false; }   // (tables and planters come later than the ground)
  function from(o) { var F = G.focus, i, p; for (i = 0; i < 6; i++) { p = o.P[Math.floor(Math.random() * o.P.length)]; if (p && p.to.length && Math.hypot(p.x - F.x, p.z - F.z) < 95 && still(o, p)) return { x: p.x, z: p.z, yaw: Math.random() * 6.28, pose: 'idle', at: p }; } return null; }
  function stroll(m) {   // on to the next point, seldom back
    var s = m.spot, p = s.p.at, b = null, bs = -9, i; s.legs = (s.legs || 0) + 1; for (i = p.to.length - 1; i >= 0; i--) { var q = p.to[i]; if (!still(s.o, q)) continue; var w = Math.atan2(q.x - p.x, q.z - p.z), k = (s.w == null ? 0 : Math.cos(w - s.w)) + Math.random() * 0.7; if (k > bs) { bs = k; b = q; s.w2 = w; } }
    if (b && !clear(p, b, s.o)) { p.to.splice(p.to.indexOf(b), 1); i = b.to.indexOf(p); if (i >= 0) b.to.splice(i, 1); if (p.to.length) { s.legs--; stroll(m); return; } b = null; }   // (something stands there by now)
    if (b && s.legs > 14 && s.legs < 60) { if (!curb(p)) { if (!m.seen && m.near > 25) { forget(m); RP.Peds.remove(m); return; } } else b = null; }   // on their way out they stay on the paths as far as the sidewalk
    if (!b || s.legs > 59) { if (curb(p)) leave(m, true); else if (!m.seen && m.near > 25) { forget(m); RP.Peds.remove(m); } else { m.state = 'act'; m.until = 1e9; m.pose = 'text'; s.left = s.t + 20; } return; } s.w = s.w2; s.p.at = b; RP.Peds.go(m, b.x + (Math.random() - 0.5) * 0.4, b.z + (Math.random() - 0.5) * 0.4, m.top * 0.95, function (k, there) { if (k.spot) { if (there) stroll(k); else { k.state = 'act'; k.until = 1e9; leave(k); } } });
  }

  // the benches and chairs of the parks near you: some sit there, the more the finer the hour (most of all where RP.Peds.full says so: Bryant Park at lunch, Washington Square after noon)
  var seats = { id: 'seats', m: [], x: 0, z: 0, many: true, n: function (h) { var k = RP.Parks && RP.Parks.seats ? RP.Parks.seats.length : 0; if (!k || wet()) return 0; var full = RP.Peds.full() > 0.12 || RP.Outings && RP.Outings.up; return Math.min(full ? 48 : 26, Math.round(k * (full ? 0.6 : 0.3))) * (mid(h, 11.5, 19.5) ? 1 : mid(h, 8, 11.5) || mid(h, 19.5, 22.5) ? 0.6 : mid(h, 6, 8) || h >= 22.5 ? 0.2 : 0.06); } };
  X.LIST.push(seats);
  function idler(x, z) { var I = RP.Idlers && RP.Idlers.list, i; if (I) for (i = 0; i < I.length; i++) if (Math.hypot(I[i].x - x, I[i].z - z) < 0.6) return true; return false; }   // (somebody plays chess there)
  function seat() {   // a free one, the same ones first
    var L = RP.Parks.seats, F = G.focus, i, j, b = null, bs = 99, reach = RP.Peds.full() > 0.12 || RP.Outings && RP.Outings.up ? 35 : 160;   // (in a full park the chairs around you first)
    for (i = 0; i < 24; i++) { var q = L[Math.floor(Math.random() * L.length)]; if (!q || inFan(q)) continue; var d = Math.hypot(q[0] - F.x, q[2] - F.z); if (d < 4 || idler(q[0], q[2])) continue; for (j = 0; j < seats.m.length; j++) { var o = seats.m[j].spot; if (o && (Math.abs(o.sx - q[0]) + Math.abs(o.sz - q[2]) < 0.8 || Math.hypot(o.p.x - q[0] - Math.sin(q[3]) * 0.42, o.p.z - q[2] - Math.cos(q[3]) * 0.42) < 0.7)) break; } if (j < seats.m.length) continue; var k = h01(q[0], q[2]) + d / reach; if (k < bs) { bs = k; b = q; } }
    if (!b) return null; var s = Math.sin(b[3]), c = Math.cos(b[3]); return { x: b[0] + s * 0.42, y: b[1], z: b[2] + c * 0.42, sx: b[0], sz: b[2], yaw: b[3], pose: 'seat' };
  }

  // Dinner in the street: the tables in the parking lane (js/city/dining.js), four chairs to a floor, and the small ones along the houses (js/city/shops.js, table), two; by the hour; in the rain only where there is a roof.
  // They sit in twos, and nobody takes a chair in front of you; when the hour is over they get up and go, a few at a time
  var DC = [[-1.27, 1], [-0.23, -1], [0.23, 1], [1.27, -1]], WC = [[-0.62, 1], [0.62, -1]], tabs = [], tx = 1e9, tz = 1e9, tt = 0, dk = null;
  function supper(h, r) { return mid(h, 18.5, 22) ? 0.62 : mid(h, 17, 18.5) || mid(h, 22, 23.5) ? 0.34 : r && mid(h, 11, 15) ? 0.5 : mid(h, 11.8, 14.2) ? 0.42 : mid(h, 11, 17) ? 0.14 : 0; }
  function tables() {
    var F = G.focus, P = RP.Pool, N = P && P.N; if (!P || !P.near || !P.id || G.time < tt && Math.hypot(F.x - tx, F.z - tz) < 12) return tabs; tt = G.time + 5; tx = F.x; tz = F.z; tabs = [];
    if (!dk) { dk = {}; [0, 1, 2].forEach(function (k) { if (P.id['deck' + k] != null) dk[P.id['deck' + k]] = k + 1; }); [0, 1].forEach(function (k) { if (P.id['stable' + k] != null) dk[P.id['stable' + k]] = 9; }); } var rain = wet();
    P.near(F.x, F.z, 80, function (S, i) {
      var a = S.a, j = i * N, k = dk[a[j + 7]], n; if (!k || rain && k !== 2) return; var c = Math.cos(a[j + 3]), q = Math.sin(a[j + 3]), C = k === 9 ? WC : DC, z = k === 9 ? 0.62 : 0.95, y = a[j + 1] + (k === 9 ? 0 : 0.15);
      function one(l) { var u = l[0] + l[1] * 0.42; return { x: a[j] + c * u + q * z, y: y, z: a[j + 2] - q * u + c * z, sx: a[j] + c * l[0] + q * z, sz: a[j + 2] - q * l[0] + c * z, yaw: a[j + 3] + l[1] * PI / 2, pose: 'seat' }; }
      for (n = 0; n < C.length; n += 2) tabs.push([one(C[n]), one(C[n + 1])]);
    });
    return tabs;
  }
  function had(q) { for (var i = 0; i < diners.m.length; i++) { var o = diners.m[i].spot; if (o && Math.abs(o.sx - q.sx) + Math.abs(o.sz - q.sz) < 0.4) return true; } return false; }
  var diners = X.diners = { id: 'diners', m: [], x: 0, z: 0, many: true, stay: true, n: function (h, r) { var k = supper(h, r); return k ? Math.min(34, Math.round(tables().length * 2 * k)) : 0; }, pick: function () {
    var L = tabs, i, b = null, F = G.focus; for (i = 0; i < 14; i++) { var t = L[Math.floor(Math.random() * L.length)]; if (!t) return null; var d = Math.hypot(t[0].x - F.x, t[0].z - F.z); if (d < 4) continue; var u = had(t[0]), v = had(t[1]); if (u && v) continue; if (u || v) return u ? t[1] : t[0]; if (!b || d < b.d) b = { d: d, p: t[i % 2] }; } return b && b.p; } };
  X.LIST.push(diners);

  // ------------------------------------------------------------------ what belongs to one street, at its own hour
  // o: on (the street's name), near [x, z] (a place on that block), sd 1 or -1 (which side), dir (which way it runs on from there, along the street as it is drawn), n(h, rest)
  //   how 'line'   along the houses, one behind the other, everybody moves up now and then     (step: how far apart, 0.85 m)
  //       'knots'  in twos and threes who face each other, by the wall and now and then by the curb     (step: 5 m)
  //       'row'    one by one with their backs to the houses     (step: 1.6 m)
  // Only where the sidewalk is wide enough to get by; on a narrow one, in twos flat along the houses. pose: what they do, in turn. body: who
  function street(o) {
    var L = null, tried = 0, K = o.how, gap = o.step || (K === 'line' ? 0.85 : K === 'knots' ? 5 : 1.6), dir = o.dir || 1, max = o.max || 26, POSE = o.pose || (K === 'line' ? ['text', 'idle', 'talk', 'listen', 'text', 'idle', 'phone'] : K === 'row' ? ['text', 'idle', 'text', 'phone'] : ['talk', 'listen', 'idle']);
    function lay() {
      var R = RP.Roads, h = R.near(o.near[0], o.near[1], 45).filter(function (q) { return q.e.name === o.on && q.e.kind === 'street'; }).sort(function (a, b) { return a.d - b.d; })[0], a = {}, c = {}, s, i, w, r; if (!h) return []; var e = h.e, out = []; w = RP.Peds.side(e, o.sd);
      function put(s, off, yaw, k) { R.at(e, s, o.sd * (w.half + off), a); if (!RP.Collide.ready(a.x, a.z)) return null; var g = W.ground(a.x, a.z, 1.6); if (road(a.x, a.z) || W.blocked(a.x, g.y + 0.3, a.z, 0.3, 1.2)) return false; return { x: a.x, z: a.z, yaw: yaw, pose: POSE[k % POSE.length], body: o.body && o.body[(k * 5 + 1) % o.body.length] }; }
      for (s = M.clamp(h.s, 8, e.L - 8), i = 0; s > 7 && s < e.L - 7 && out.length < max; s += dir * gap, i++) {
        r = RP.Peds.range(w, s); if (r[2] < (K === 'knots' ? 0.8 : 1.4)) continue; R.at(e, s, 0, c); var along = c.yaw + (dir > 0 ? PI : 0), q, k;
        if (K === 'line') { q = put(s, r[1] + 0.12, along + (h01(i, o.near[0]) - 0.5) * 0.5, i); if (q === null) return null; if (q) out.push(q); continue; }
        if (K === 'row') { q = put(s + (h01(i, 3) - 0.5) * 0.6, r[1] + 0.12, 0, i); if (q === null) return null; if (q) { q.yaw = Math.atan2(c.x - q.x, c.z - q.z) + (h01(i, 5) - 0.5) * 0.8; out.push(q); } continue; }
        var slim = r[2] < 2.2, m = slim || h01(i, o.near[1]) < 0.55 ? 2 : 3, rad = m === 2 ? 0.45 : 0.6, set = [], off = r[2] > 3.4 && h01(i, 8) < 0.3 ? r[0] + 0.35 : r[1] - rad + 0.15, t = slim ? 0.2 : h01(i, 2) * 6.28; if (slim) off = r[1] + 0.2; for (k = 0; k < m; k++) { var b = t + k * PI * 2 / m; q = put(s + Math.cos(b) * rad, off + Math.sin(b) * rad, 0, k); if (q === null) return null; if (q) set.push(q); }
        if (set.length === m) { var mx = 0, mz = 0; set.forEach(function (p) { mx += p.x / m; mz += p.z / m; }); set.forEach(function (p) { p.yaw = Math.atan2(mx - p.x, mz - p.z); out.push(p); }); }
      }
      return out;
    }
    add({ id: o.id, x: o.near[0], z: o.near[1], line: K === 'line', slow: o.slow, low: K !== 'line', street: true, n: function (h, r) { return wet() ? Math.round(o.n(h, r) * (o.wet == null ? 0.3 : o.wet)) : o.n(h, r); }, at: function (i) { if (!L && G.time > tried) { tried = G.time + 1; L = lay(); } return L && L[i] || null; } });
  }
  X.street = street; var SUIT = ['nym14', 'nym15', 'nym16', 'nym17', 'nym18', 'nym19', 'nyf13', 'nyf14', 'nyf15', 'nyf16'];
  function day() { return RP.Clock ? RP.Clock.day % 7 : 3; }
  // the theatres: in at a quarter to eight, out after half past ten; two matinees a week; Mondays dark (as js/citysound.js has it)
  function show(h) { var d = day(); if (d === 1) return 0; if (d === 0) return mid(h, 14.1, 15.1) ? 1 : 0; return mid(h, 18.9, 20.1) || (d === 3 || d === 6) && mid(h, 13, 14.1) ? 1 : 0; }
  function out(h) { var d = day(); if (d === 1) return 0; if (d === 0) return mid(h, 17.3, 18) ? 1 : 0; return mid(h, 22.4, 23.3) || (d === 3 || d === 6) && mid(h, 16.5, 17.2) ? 1 : 0; }
  function night(h, r, a, b) { return mid(h, a, 24) || mid(h, 0, b) ? (r || day() === 5 ? 1 : 0.65) : 0; }
  street({ id: 'theatre 45', on: 'W 45 St', near: [-180, -14], sd: 1, dir: 1, how: 'line', n: function (h) { return show(h) * 24; } });
  street({ id: 'theatre 44', on: 'W 44 St', near: [-180, 66], sd: 1, dir: 1, how: 'line', n: function (h) { return show(h) * 20; } });
  street({ id: 'stage door', on: 'W 45 St', near: [-215, -14], sd: -1, dir: 1, how: 'knots', step: 3, pose: ['film', 'talk', 'listen'], n: function (h) { return out(h) * 18; } });
  // before the doors one can go in at: in twos who talk, and one who waits for somebody. P: [x, z, which way the two stand from each other, or for one the way they look, true for one]; the door itself stays free
  function door(id, P, n) {
    var L = []; P.forEach(function (q) { if (q[3]) { L.push({ x: q[0], z: q[1], yaw: q[2], pose: 'text' }); return; } [1, -1].forEach(function (k) { L.push({ x: q[0] + Math.sin(q[2]) * 0.47 * k, z: q[1] + Math.cos(q[2]) * 0.47 * k, yaw: q[2] + (k > 0 ? PI : 0), pose: k > 0 ? 'talk' : 'listen' }); }); });
    add({ id: id, x: P[0][0], z: P[0][1], low: true, n: function (h, r) { return Math.min(L.length, wet() ? Math.round(n(h, r) * 0.4) : n(h, r)); }, at: function (i) { var p = L[i]; return p && !W.blocked(p.x, W.ground(p.x, p.z, 1.6).y + 0.3, p.z, 0.25, 1.2) ? p : null; } });
  }
  door('monarch', [[-201.2, 66.4, 1.3], [-209.4, 66.2, 0.4], [-212.6, 65.2, 0.2, true], [-198.3, 65.6, 1.9], [-215.4, 66.6, 1.1]], function (h) { return show(h) * 9 || out(h) * 7; });   // (js/rooms/monarch.js, 44th Street)
  door('cellar', [[-5, 2793.6, 0.2], [-5.4, 2796.4, 1.7, true], [-4.9, 2784.6, 0.5], [-5, 2799, 2.6]], function (h, r) { return mid(h, 19.5, 22) ? 7 : mid(h, 22, 24) || mid(h, 0, r ? 3 : 1.5) ? 3 : 0; });   // (js/rooms/cellar.js, Seventh Avenue South)
  // dealers in stones settle it on the sidewalk, and on the phone
  street({ id: 'jewels', on: 'W 47 St', near: [540, -173], sd: 1, dir: 1, how: 'knots', body: SUIT.slice(0, 6), pose: ['talk', 'listen', 'phone'], n: function (h, r) { return mid(h, 10, 17.5) ? (r ? 4 : 15) : 0; } });
  street({ id: 'jewels too', on: 'W 47 St', near: [540, -173], sd: -1, dir: 1, how: 'knots', body: SUIT.slice(0, 6), pose: ['phone', 'talk', 'listen'], n: function (h, r) { return mid(h, 10, 17.5) ? (r ? 2 : 10) : 0; } });
  // half of 32nd Street waits for a table
  street({ id: 'koreatown', on: 'W 32 St', near: [420, 1047], sd: 1, dir: 1, how: 'knots', step: 3.6, pose: ['text', 'talk', 'listen'], n: function (h, r) { return mid(h, 18.5, 24) ? (r ? 20 : 16) : mid(h, 0, 2) ? 10 : mid(h, 12, 14) ? 7 : 0; } });
  // outside the bars
  street({ id: 'st marks', on: "St Mark's Pl", near: [1500, 2926], sd: 1, dir: 1, how: 'knots', step: 4.5, n: function (h, r) { return Math.round(16 * night(h, r, 20, 2.5)); } });
  street({ id: 'ludlow', on: 'Ludlow St', near: [1822, 3740], sd: 1, dir: -1, how: 'knots', step: 4, n: function (h, r) { return Math.round(20 * night(h, r, 21, 3.5)); } });
  street({ id: 'orchard', on: 'Orchard St', near: [1753, 3727], sd: -1, dir: 1, how: 'knots', step: 5, n: function (h, r) { return Math.round(14 * night(h, r, 21, 3)); } });
  street({ id: 'macdougal', on: 'MacDougal St', near: [390, 3380], sd: 1, dir: -1, how: 'knots', step: 4, n: function (h, r) { return Math.round(18 * night(h, r, 20, 2.5)); } });
  street({ id: 'christopher', on: 'Christopher St', near: [87, 3019], sd: 1, dir: 1, how: 'knots', step: 4.5, n: function (h, r) { return Math.round(16 * night(h, r, 19, 2.5)); } });
  street({ id: 'av a', on: 'Av A', near: [1855, 2985], sd: -1, dir: -1, how: 'knots', step: 6, n: function (h, r) { return Math.round(12 * night(h, r, 21, 3)); } });
  street({ id: 'ninth av', on: '9 Av', near: [-563, -120], sd: 1, dir: 1, how: 'knots', step: 6, n: function (h, r) { return Math.round(14 * night(h, r, 18.5, 1)); } });
  // the clubs of the Meatpacking District: a rope, and a list you aren't on
  street({ id: 'club', on: 'W 14 St', near: [-580, 2449], sd: 1, dir: -1, how: 'line', slow: true, n: function (h, r) { return Math.round(24 * night(h, r, 22.5, 3)); } });
  // a slice at one in the morning, eaten standing
  street({ id: 'slice', on: 'Carmine St', near: [215, 3390], sd: 1, dir: 1, how: 'knots', step: 2.6, max: 12, n: function (h, r) { return Math.round(11 * night(h, r, 21.5, 3)); } });
  // parents before a school, five minutes early
  street({ id: 'school 78', on: 'E 78 St', near: [1000, -2669], sd: 1, dir: -1, how: 'row', step: 1.3, n: function (h, r) { return r ? 0 : mid(h, 14.6, 15.4) ? 16 : mid(h, 7.9, 8.5) ? 8 : 0; } });
  street({ id: 'school 11', on: 'W 11 St', near: [240, 2713], sd: 1, dir: -1, how: 'row', step: 1.4, n: function (h, r) { return r ? 0 : mid(h, 14.6, 15.4) ? 14 : mid(h, 7.9, 8.5) ? 7 : 0; } });
  // ten minutes off the trading floor
  street({ id: 'floor', on: 'Broad St', near: [885, 6040], sd: 1, dir: -1, how: 'knots', body: SUIT, pose: ['phone', 'talk', 'listen'], n: function (h, r) { return r ? 0 : mid(h, 9.5, 16.5) ? 10 : mid(h, 16.5, 18.5) ? 14 : 0; } });
  // SoHo stands in line for shoes, Mulberry Street for pastry, Houston Street for a sandwich, Bayard Street for dumplings
  street({ id: 'drop', on: 'Greene St', near: [752, 3800], sd: 1, dir: 1, how: 'line', slow: true, n: function (h, r) { return mid(h, 9.5, 14) ? (r ? 24 : 12) : mid(h, 14, 18) && r ? 12 : 0; } });
  street({ id: 'pastry', on: 'Mulberry St', near: [1207, 4200], sd: -1, dir: -1, how: 'line', n: function (h, r) { return mid(h, 19, 23) ? (r ? 14 : 9) : r && mid(h, 13, 19) ? 9 : 0; } });
  street({ id: 'sandwich', on: 'E Houston St', near: [1770, 3509], sd: 1, dir: -1, how: 'line', n: function (h, r) { return mid(h, 12, 15) ? (r ? 20 : 10) : mid(h, 18.5, 23) ? (r ? 18 : 10) : 0; } });
  street({ id: 'dumplings', on: 'Mott St', near: [1318, 4610], sd: 1, dir: -1, how: 'line', n: function (h, r) { return mid(h, 11.5, 14) || mid(h, 17.5, 21) ? (r ? 13 : 9) : 0; } });
  // the galleries open their new shows together: wine on the sidewalk
  street({ id: 'opening', on: 'W 24 St', near: [-880, 1675], sd: 1, dir: -1, how: 'knots', step: 3.4, n: function (h) { return day() === 4 && mid(h, 18, 20.6) ? 24 : 0; } });
  // Canal Street haggles
  street({ id: 'canal', on: 'Canal St', near: [978, 4435], sd: 1, dir: 1, how: 'knots', step: 3.2, n: function (h, r) { return mid(h, 11, 19.5) ? (r ? 18 : 13) : 0; } });

  // Who waits at a bus stop is js/idlers.js's; who gets in and out of the bus, js/stops.js's.

  // ------------------------------------------------------------------ filling them
  function settle(m, p) { if (p.at) { m.yaw = p.yaw; m.state = 'act'; m.until = 1e9; stroll(m); return; } m.state = 'act'; m.until = 1e9; m.t = 0; m.speed = 0; m.face = null; m.yaw = Math.atan2(Math.sin(p.yaw), Math.cos(p.yaw)); m.pose = p.pose; if (p.y != null) { m.fy = m.y = m.pos.y = p.y; m.pos.x = p.x; m.pos.z = p.z; } }
  function take(o, i, p, m) { m.keep = m.extra = m.wild = true; m.spot = { o: o, i: i, p: p, sx: p.sx, sz: p.sz, t: 0, left: 40 + Math.random() * 160 }; o.m.push(m); men.push(m); if (loose(o)) lows++; }
  function forget(m) { var s = m.spot; if (!s) return; var i = s.o.m.indexOf(m); if (i >= 0) s.o.m.splice(i, 1); if (loose(s.o)) lows--; i = men.indexOf(m); if (i >= 0) men.splice(i, 1); m.spot = null; m.extra = false; m.fy = null; }
  function leave(m, out) {
    var i, j, o, q, b = null, bd = 14, d; if (!out && !m.gone && m.state === 'act' && m.fear <= 0 && !curb(m.pos)) for (i = 0; i < X.PLAZAS.length; i++) {   // up from a bench: by the paths
      o = X.PLAZAS[i]; if (Math.abs(m.pos.x - o.x) > o.hx || Math.abs(m.pos.z - o.z) > o.hz) continue; for (j = 0; j < o.P.length; j++) { q = o.P[j]; d = Math.hypot(q.x - m.pos.x, q.z - m.pos.z); if (d < bd && q.to.length && free(m.pos, q)) { bd = d; b = q; } }
      if (b) { forget(m); take(o, 0, { x: b.x, z: b.z, yaw: 0, pose: 'idle', at: b }, m); m.spot.legs = 10; walkTo(m, m.spot.p); return; }
      if (!X.off) { if (!m.seen && m.near > 20) { forget(m); RP.Peds.remove(m); } else m.spot.t = 0; return; }   // (no way out but through the flowers: not now)
    }
    forget(m); if (!m.gone && (m.state === 'act' || m.state === 'to')) RP.Peds.release(m); else m.keep = m.wild = false; }
  // somebody who walks by anyway, not far, for a place that is in view
  function passer(p) { var L = RP.Peds.list, b = null, bd = 24; for (var i = 0; i < L.length; i++) { var m = L[i]; if (m.keep || m.state !== 'go' || m.mate || m.lead || m.call || m.scene || m.fear > 0) continue; var d = Math.hypot(m.pos.x - p.x, m.pos.z - p.z); if (d < bd) { bd = d; b = m; } } return b && free(b.pos, p) ? b : null; }
  function free(a, b) { var d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.7), i; for (i = 1; i < n; i++) { var x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if (road(x, z) || RP.City.kind(x, z) === 11 && RP.City.kind(b.x, b.z) !== 11 || W.blocked(x, W.ground(x, z, 3).y + 0.4, z, 0.3, 1.1)) return false; } return true; }
  function walkTo(m, p) { RP.Peds.go(m, p.x, p.z, 1.25, function (k, there) { if (!k.spot) return; if (there) settle(k, p); else { k.spot.p = p; k.state = 'act'; k.until = 1e9; leave(k); } }); }
  function loose(o) { return o.many || o.walk || o.low; }
  // a place, or null when whoever stood there would be inside a post, a car or a wall. From the street up: W.ground() gives the top of a post, and above that all is free
  function place(p) { return p && p.y == null && W.blocked(p.x, (RP.City && RP.City.floor ? Math.max(0, RP.City.floor(p.x, p.z)) : 0.15) + 0.35, p.z, 0.22, 1.1) ? null : p; }
  function room(o) { var w = RP.Peds.want(), all = Math.round(w * 0.66) - men.length; return loose(o) ? Math.min(all, Math.round(w * (RP.Peds.full() > 0.12 ? 0.52 : 0.36)) - lows) : Math.min(all, Math.round(w * 0.55) - men.length + lows); }   // (lines and steps, and plazas and benches, each have a share; a third at least walk down the street)
  function fill(o, n) {
    var i, j, p = null, m; if (o.m.length >= n || room(o) <= 0) return false; if (o.many || o.walk) { i = 0; p = place(o.walk ? from(o) : o.pick ? o.pick() : seat()); } else for (i = 0; i < n + 6; i++) { for (j = 0; j < o.m.length; j++) if (o.m[j].spot.i === i) break; if (j === o.m.length && (p = place(o.at(i)))) break; }
    if (!p) return false; var d = Math.hypot(p.x - G.focus.x, p.z - G.focus.z); if (d > IN + 20 || !RP.Collide.ready(p.x, p.z)) return false;
    if (fresh > 4.2 || d > 75 || !sees(p.x, 1.3, p.z) && d > 14) { if (!swap()) return false; m = RP.Peds.add({ x: p.x, z: p.z, y: p.y, yaw: p.yaw }, { keep: true, mood: 'stand', pose: p.pose, body: p.body }); if (!m) return false; take(o, i, p, m); settle(m, p); return true; }
    if (!o.stay && Math.random() < 0.25 && (m = passer(p))) { take(o, i, p, m); walkTo(m, p); return true; } return false;
  }
  // one more here is one less elsewhere: somebody out of your sight, or anybody when you have only just come
  X.swap = swap; function swap() { var L = RP.Peds.list, i, m; if (L.length < RP.Peds.room()) return true; for (i = 0; i < 30; i++) { m = L[Math.floor(Math.random() * L.length)]; if (!m.keep && !m.call && !m.scene && m.state !== 'down' && (fresh > 4.2 || !m.seen)) { RP.Peds.remove(m); return true; } } return false; }
  // the first in line has their tickets: everybody moves up
  function up(o) { var a = null, i; for (i = 0; i < o.m.length; i++) if (o.m[i].spot.i === 0) a = o.m[i]; if (a) leave(a); for (i = 0; i < o.m.length; i++) { var m = o.m[i], j = m.spot.i, p = null; if (m.state !== 'act') continue; while (j > 0 && !(p = place(o.at(--j)))); if (!p) continue; m.spot.i = j; m.spot.p = p; walkTo(m, p); } }

  // on Low and on a phone there are fewer people altogether, so fewer here too
  X.want = function (o, h, r) { if (o.one) return o.n(h == null ? hour() : h, r == null ? rest() : r); return Math.round(o.n(h == null ? hour() : h, r == null ? rest() : r) * (RP.touch ? 0.22 : RP.R && RP.R.qname === 'low' ? 0.45 : 1)); };

  function here(o) { return o.many || Math.hypot(o.x - G.focus.x, o.z - G.focus.z) <= IN; }
  RP.sys.add('spots', { order: 43,
    start: function () { lx = 1e9; fresh = 0; },
    clear: function () { while (men.length) { var m = men[0]; forget(m); m.keep = false; } X.LIST.forEach(function (o) { o.m.length = 0; o.on = false; }); X.off = false; X.n = lows = 0; },
    step: function (dt) {
      var F = G.focus, P = RP.Peds, i, o, m; if (!P || !P.list) return; if (Math.hypot(F.x - lx, F.z - lz) > 60) fresh = 5; lx = F.x; lz = F.z; fresh -= dt; if ((T -= dt) > 0) return; T = fresh > 4.2 ? 0 : 0.12; X.n = men.length;
      for (i = men.length - 1; i >= 0; i--) {   // frightened, hit, gone, or a long time there: on with their own lives
        m = men[i]; var s = m.spot, d = Math.hypot(m.pos.x - F.x, m.pos.z - F.z); if (m.gone) { forget(m); continue; } if (m.state !== 'act' && m.state !== 'to') { leave(m); continue; }
        if (d > OUT || (s.o.many || s.o.walk) && d > 85 && !m.seen) { forget(m); P.remove(m); continue; } s.t += 0.12; if (d < 80 && s.t > (s.ok || 0) && m.state === 'act') { s.ok = s.t + 4; if (s.p.y == null && W.blocked(m.pos.x, m.pos.y + 0.35, m.pos.z, 0.2, 1.1)) { if (m.seen) leave(m); else { forget(m); P.remove(m); } continue; } } if (s.o.stay) { s.t = 0; continue; } if (X.off || !s.o.line && s.t > s.left && m.state === 'act') { if (m.seen || d < 30) { if (d < 60) leave(m); else s.t = 0; } else s.t = 0; }
      }
      if (X.off) return; var h = hour(), r = rest(), tries = fresh > 0 ? 40 : 2, t0 = performance.now();
      if (fresh > 0) for (i = 0; i < X.LIST.length; i++) { o = X.LIST[i]; if (o.many || o.walk || o.low || !here(o)) continue; while (performance.now() - t0 < 2.5 && fill(o, X.want(o, h, r))); }   // you have just come: the lines and the steps first
      while (tries-- > 0 && performance.now() - t0 < 2.5) {
        for (i = 0; i < X.LIST.length; i++) if (here(o = X.LIST[turn = (turn + 1) % X.LIST.length])) break; if (i === X.LIST.length) break; if (o.walk && o.tried < o.max) { net(o); if (fresh > 0) net(o); } var n = X.want(o, h, r); fill(o, n);
        if (o.m.length > n + 1 && !(o.stay && G.time < (o.next || 0) && G.time > (o.next || 0) - 20)) { m = o.m[o.m.length - 1]; if (o.stay) o.next = G.time + 9 / (o.m.length - n); if (!m.seen && m.near > 30) { forget(m); P.remove(m); } else if (m.state === 'act') leave(m); }
        if (o.line && fresh <= 0 && o.m.length && G.time > (o.next || 0)) { o.next = G.time + (o.slow ? 16 : 9) + Math.random() * 12; up(o); }
      }
    } });
})();
