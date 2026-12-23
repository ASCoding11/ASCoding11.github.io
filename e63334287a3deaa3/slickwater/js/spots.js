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
  var M = RP.M, G = RP.G, W = RP.W, PI = Math.PI, X = RP.Spots = { LIST: [], n: 0, off: false }, IN = 112, OUT = 150, men = [], lx = 1e9, lz = 1e9, fresh = 0, T = 0, turn = 0;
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
  add({ id: 'tickets', x: -22, z: -160, line: true, n: function (h, r) { return wet() ? 6 : mid(h, 14, 20) ? 22 : mid(h, 10.5, 14) ? (r ? 20 : 11) : 0; }, at: function (i) { var row = Math.floor(i / 9), c = i % 9; if (row > 2) return null; if (row % 2) c = 8 - c; return { x: -28.6 + c * 1.45, z: -158.5 - row * 1.05, yaw: i === 0 ? 0 : i % 9 === 0 ? 0 : row % 2 ? PI / 2 : -PI / 2, pose: ['text', 'idle', 'talk', 'idle', 'text'][i % 5] }; } });
  add({ id: 'redsteps', x: -22, z: -146, n: function (h) { return wet() || mid(h, 2, 8) ? 0 : mid(h, 11, 24) ? 18 : 8; }, at: function (i) { if (i > 23) return null; var row = Math.floor(i / 6), z = -141.2 - row * 3 - (h01(i, 2) < 0.5 ? 0 : 1.2), x = -27 + (i % 6) * 2 + h01(i, 1) * 0.9, y = W.ground(x, z, 9).y; if (y < 0.4 || y > 5) return null; return { x: x, z: z, y: y - 0.12, yaw: (h01(i, 4) - 0.5) * 0.5, pose: 'seat' }; } });
  // lunch out of a paper bag: the library's steps between the lions, Federal Hall's by George Washington's feet
  add({ id: 'library', x: 552, z: 321, n: function (h) { return wet() ? 0 : mid(h, 11.8, 14.2) ? 14 : mid(h, 9, 20) ? 7 : 0; }, at: function (i) { if (i > 15) return null; var r = i % 3, o = 3.5 + r * 1.08, z = 321 - 11 + ((i * 5) % 16) * 1.45 + h01(i, 3) * 0.5; return { x: 545 + o, z: z, y: Math.max(0.15, 1.7 - (o - 2.6 + 0.2) / 0.36 * 0.17), yaw: PI / 2, pose: 'seat' }; } });
  add({ id: 'federalhall', x: 896, z: 5953, n: function (h, r) { return wet() ? 0 : r ? (mid(h, 10, 18) ? 5 : 0) : mid(h, 11.8, 14) ? 12 : mid(h, 9, 18) ? 5 : 0; }, at: function (i) { if (i > 13) return null; var o = 2.4 + (i % 3) * 1.36, s = (i % 2 ? 1 : -1) * (4.2 + Math.floor(i / 2) * 1.25), a = -0.1304, c = Math.cos(a), q = Math.sin(a); return { x: 896.3 + s * c + o * q, z: 5949.6 - s * q + o * c, y: Math.max(0.15, 3.2 - (o - 0.4 + 0.2) / 0.34 * 0.178), yaw: a, pose: 'seat' }; } });
  // cameras out
  group({ id: 'flatiron', x: 606, z: 1732, r: 9, to: [601, 1800], film: 0.6, n: function (h) { return wet() ? 2 : mid(h, 9, 21) ? 9 : 0; } });
  group({ id: 'exchange', x: 886, z: 6000, r: 9, to: [849, 6008], film: 0.6, n: function (h, r) { return mid(h, 9, 19) ? (r ? 5 : 8) : 0; } });
  group({ id: 'duffy', x: -8, z: -118, r: 11, to: [-5, 40], film: 0.65, n: function (h) { return mid(h, 3, 8) ? 0 : wet() ? 6 : 14; } });
  group({ id: 'arch', x: 582, z: 3078, r: 9, to: [584, 3062], film: 0.5, n: function (h) { return wet() ? 1 : mid(h, 9, 23) ? 8 : 0; } });
  // waiting for a train to be called, or for somebody who is late
  group({ id: 'penn', x: -90, z: 985, r: 10, to: [-120, 960], film: 0, n: function (h, r) { return mid(h, 7, 10) || mid(h, 16.5, 19.5) ? (r ? 6 : 12) : mid(h, 6, 24) ? 5 : 1; } });
  group({ id: 'grandcentral', x: 880, z: 290, r: 9, to: [897, 260], film: 0.1, n: function (h, r) { return mid(h, 7, 10) || mid(h, 16.5, 19.5) ? (r ? 5 : 11) : mid(h, 6, 24) ? 5 : 1; } });

  // the benches and chairs of the parks near you: some sit there, the more the finer the hour
  var seats = { id: 'seats', m: [], x: 0, z: 0, many: true, n: function (h) { var k = RP.Parks && RP.Parks.seats ? RP.Parks.seats.length : 0; if (!k || wet()) return 0; return Math.min(26, Math.round(k * 0.3)) * (mid(h, 11.5, 19.5) ? 1 : mid(h, 8, 11.5) || mid(h, 19.5, 22.5) ? 0.6 : mid(h, 6, 8) || h >= 22.5 ? 0.2 : 0.06); } };
  X.LIST.push(seats);
  function seat() {   // a free one, the same ones first
    var L = RP.Parks.seats, F = G.focus, i, j, b = null, bs = 9; for (i = 0; i < 24; i++) { var q = L[Math.floor(Math.random() * L.length)]; if (!q) continue; var d = Math.hypot(q[0] - F.x, q[2] - F.z); if (d < 4) continue; for (j = 0; j < seats.m.length; j++) { var o = seats.m[j].spot; if (o && Math.abs(o.sx - q[0]) + Math.abs(o.sz - q[2]) < 0.8) break; } if (j < seats.m.length) continue; var k = h01(q[0], q[2]) + d / 160; if (k < bs) { bs = k; b = q; } }
    if (!b) return null; var s = Math.sin(b[3]), c = Math.cos(b[3]); return { x: b[0] + s * 0.42, y: b[1], z: b[2] + c * 0.42, sx: b[0], sz: b[2], yaw: b[3], pose: 'seat' };
  }

  // ------------------------------------------------------------------ filling them
  function settle(m, p) { m.state = 'act'; m.until = 1e9; m.t = 0; m.speed = 0; m.face = null; m.yaw = Math.atan2(Math.sin(p.yaw), Math.cos(p.yaw)); m.pose = p.pose; if (p.y != null) { m.fy = m.y = m.pos.y = p.y; m.pos.x = p.x; m.pos.z = p.z; } }
  function take(o, i, p, m) { m.keep = m.extra = m.wild = true; m.spot = { o: o, i: i, p: p, sx: p.sx, sz: p.sz, t: 0, left: 40 + Math.random() * 160 }; o.m.push(m); men.push(m); }
  function forget(m) { var s = m.spot; if (!s) return; var i = s.o.m.indexOf(m); if (i >= 0) s.o.m.splice(i, 1); i = men.indexOf(m); if (i >= 0) men.splice(i, 1); m.spot = null; m.extra = false; m.fy = null; }
  function leave(m) { forget(m); if (!m.gone && (m.state === 'act' || m.state === 'to')) RP.Peds.release(m); else m.keep = m.wild = false; }
  // somebody who walks by anyway, not far, for a place that is in view
  function passer(p) { var L = RP.Peds.list, b = null, bd = 24; for (var i = 0; i < L.length; i++) { var m = L[i]; if (m.keep || m.state !== 'go' || m.mate || m.lead || m.call || m.scene || m.fear > 0) continue; var d = Math.hypot(m.pos.x - p.x, m.pos.z - p.z); if (d < bd) { bd = d; b = m; } } return b; }
  function walkTo(m, p) { RP.Peds.go(m, p.x, p.z, 1.25, function (k, there) { if (!k.spot) return; if (there) settle(k, p); else { k.spot.p = p; k.state = 'act'; k.until = 1e9; leave(k); } }); }
  function room() { return Math.round(RP.Peds.want() * 0.42) - men.length; }
  function fill(o, n) {
    var i, j, p = null, m; if (o.m.length >= n || room() <= 0) return false; if (o.many) { i = 0; p = seat(); } else for (i = 0; i < n + 6; i++) { for (j = 0; j < o.m.length; j++) if (o.m[j].spot.i === i) break; if (j === o.m.length && (p = o.at(i))) break; }
    if (!p) return false; var d = Math.hypot(p.x - G.focus.x, p.z - G.focus.z); if (d > IN + 20 || !RP.Collide.ready(p.x, p.z)) return false;
    if (fresh > 0 || d > 75 || !sees(p.x, 1.3, p.z) && d > 14) { if (!swap()) return false; m = RP.Peds.add({ x: p.x, z: p.z, y: p.y, yaw: p.yaw }, { keep: true, mood: 'stand', pose: p.pose }); if (!m) return false; take(o, i, p, m); settle(m, p); return true; }
    if (Math.random() < 0.25 && (m = passer(p))) { take(o, i, p, m); walkTo(m, p); return true; } return false;
  }
  // one more here is one less elsewhere: somebody out of your sight, or anybody when you have only just come
  function swap() { var L = RP.Peds.list, i, m; if (L.length < RP.Peds.want()) return true; for (i = 0; i < 30; i++) { m = L[Math.floor(Math.random() * L.length)]; if (!m.keep && !m.call && !m.scene && m.state !== 'down' && (fresh > 0 || !m.seen)) { RP.Peds.remove(m); return true; } } return false; }
  // the first in line has their tickets: everybody moves up
  function up(o) { var a = null, i; for (i = 0; i < o.m.length; i++) if (o.m[i].spot.i === 0) a = o.m[i]; if (a) leave(a); for (i = 0; i < o.m.length; i++) { var m = o.m[i], p = o.at(m.spot.i - 1); if (!p || m.state !== 'act') continue; m.spot.i--; m.spot.p = p; walkTo(m, p); } }

  // on Low and on a phone there are fewer people altogether, so fewer here too
  X.want = function (o, h, r) { return Math.round(o.n(h == null ? hour() : h, r == null ? rest() : r) * (RP.touch ? 0.22 : RP.R && RP.R.qname === 'low' ? 0.45 : 1)); };

  RP.sys.add('spots', { order: 43,
    start: function () { lx = 1e9; fresh = 0; },
    clear: function () { while (men.length) { var m = men[0]; forget(m); m.keep = false; } X.LIST.forEach(function (o) { o.m.length = 0; o.on = false; }); X.off = false; X.n = 0; },
    step: function (dt) {
      var F = G.focus, P = RP.Peds, i, o, m; if (!P || !P.list) return; if (Math.hypot(F.x - lx, F.z - lz) > 60) fresh = 5; lx = F.x; lz = F.z; fresh -= dt; if ((T -= dt) > 0) return; T = 0.12; X.n = men.length;
      for (i = men.length - 1; i >= 0; i--) {   // frightened, hit, gone, or a long time there: on with their own lives
        m = men[i]; var s = m.spot, d = Math.hypot(m.pos.x - F.x, m.pos.z - F.z); if (m.gone) { forget(m); continue; } if (m.state !== 'act' && m.state !== 'to') { leave(m); continue; }
        if (d > OUT || s.o.many && d > 85 && !m.seen) { forget(m); P.remove(m); continue; } s.t += 0.12; if (X.off || !s.o.line && s.t > s.left && m.state === 'act') { if (m.seen || d < 30) { if (d < 60) leave(m); else s.t = 0; } else s.t = 0; }
      }
      if (X.off) return; var h = hour(), r = rest(), tries = fresh > 0 ? 40 : 1;
      while (tries-- > 0) {
        o = X.LIST[turn = (turn + 1) % X.LIST.length]; if (!o.many && Math.hypot(o.x - F.x, o.z - F.z) > IN) continue; var n = X.want(o, h, r); fill(o, n);
        if (o.m.length > n + 1) { m = o.m[o.m.length - 1]; if (!m.seen && m.near > 30) { forget(m); P.remove(m); } else if (m.state === 'act') leave(m); }
        if (o.line && fresh <= 0 && o.m.length && G.time > (o.next || 0)) { o.next = G.time + 9 + Math.random() * 12; up(o); }
      }
    } });
})();
