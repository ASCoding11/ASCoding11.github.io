/*
 * People who are not on their way anywhere (RP.Idlers): on the benches of the streets, at café tables, on stoops, at a bus stop, over a game of chess, with their back against a
 * wall and a phone in the hand, before a shop window, having their picture taken. Friends talk by turns, chess players move their pieces. Where a bench stands the streets and parks know (RP.Pool.near); who sits there and when is decided here.
 * Each is somebody of the crowd (js/crowd.js), so they cost what a passer-by costs. When something happens near them they get up and are one
 * of the people on the sidewalk (js/peds.js), who know how to run, duck, fall and complain.
 *
 *   RP.Idlers.list                 { key, kind: 'bench' (in the street) | 'cafe' | 'stoop' | 'bus' | 'chess' | 'wall' | 'window' | 'photo' | 'door' (a doorman), h: who (RP.Crowd), x, y, z, yaw }
 *   RP.Idlers.rouse(i, from, k)    this one gets up and is a passer-by from now on (gives it back: RP.Peds' m), frightened if k > 0
 *   RP.Idlers.near(x, z, r)        how many there are round a place · RP.Idlers.seen { chess, bus }: true while some are drawn (sound)
 *   RP.Idlers.off = true           nobody new sits down (a mission that wants the street to itself)
 */
(function () {
  'use strict';
  var G = RP.G, M = RP.M, X = RP.Idlers = { list: [], off: false, seen: { chess: false, bus: false } }, L = X.list;
  var Q = { low: [9, 55], medium: [26, 90], high: [42, 115] }, spots = [], taken = {}, lx = 1e9, lz = 1e9, look = 0, first = true;
  function qn() { return Q[RP.R && RP.R.qname] || Q.medium; }
  // the same number for the same place, so that a bench has the same people when you come back a minute later
  function hash(x, z, n) { var s = Math.sin(x * 12.9898 + z * 78.233 + n * 37.719) * 43758.5453; return s - Math.floor(s); }
  function hour() { return RP.Clock ? RP.Clock.h : 12; }
  function wet() { return RP.Weather ? RP.Weather.rain : 0; }

  // ------------------------------------------------------------------ where, and how likely by day, at night, in the rain
  //            by day, late (after 21), night (after 1), rain
  var ODDS = { bench: [0.42, 0.2, 0.03, 0.03], stoop: [0.3, 0.26, 0.02, 0.02], bus: [0.8, 0.4, 0.08, 0.9], chess: [0.75, 0.08, 0, 0], wall: [0.7, 0.6, 0.08, 0.15], window: [0.6, 0.25, 0, 0.1], photo: [0.6, 0.15, 0, 0], cafe: [0.55, 0.45, 0.02, 0], door: [0.95, 0.95, 0.35, 0.9] };
  var SHARE = { bench: 0.45, stoop: 0.4, bus: 0.4, chess: 0.5, wall: 0.2, window: 0.2, photo: 0.16, cafe: 0.4, door: 0.2 };
  function odds(kind) { var h = hour(), o = ODDS[kind], a = h >= 1 && h < 6 ? o[2] : h >= 21 || h < 1 ? o[1] : h < 8 ? (o[0] + o[2]) / 2 : o[0]; return M.lerp(a, Math.min(a, o[3]) + (kind === 'bus' ? 0.1 : 0), Math.min(1, wet() * 4)); }
  var KIND = { bench: 'bench', ybench: 'bench', bistro0: 'cafe', bistro1: 'cafe', bistro2: 'cafe', bistro3: 'cafe', stoop0: 'stoop', stoop1: 'stoop', shelter: 'bus', pkchess: 'chess', canopy: 'door' }, IDS = null;
  // one place for one person, given in the thing's own frame: x to its side, z out of its front; turn: added to its yaw
  function put(S, a, j, kind, n, x, y, z, turn, act, p) {
    var s = a[j + 4], c = Math.cos(a[j + 3]), q = Math.sin(a[j + 3]), X0 = a[j], Z0 = a[j + 2]; x *= s; z *= s;
    S.push({ key: kind + Math.round(X0 * 4) + '_' + Math.round(Z0 * 4) + '_' + n, kind: kind, x: X0 + c * x + q * z, y: a[j + 1] + y, z: Z0 - q * x + c * z, yaw: a[j + 3] + (turn || 0), act: act, p: p == null ? 1 : p, r: hash(X0, Z0, n), sit: act === 'sit', set: kind + Math.round(X0 * 4) + '_' + Math.round(Z0 * 4), n: n, tx: X0, ty: a[j + 1], tz: Z0, tyaw: a[j + 3] });
  }
  // (sitting, the root is at the feet: 0.45 m in front of the middle of the seat, and the seat 0.46 m above it)
  function things(x, z, r) {
    var P = RP.Pool, S = [], N = P && P.N, k; if (!P || !P.near || !P.id) return S; if (!IDS) { IDS = {}; for (k in KIND) if (P.id[k] != null) IDS[P.id[k]] = k; if (!Object.keys(IDS).length) IDS = null; } if (!IDS) return S;
    P.near(x, z, r, function (s, i) {
      var a = s.a, j = i * N, n = IDS[a[j + 7]], kind = KIND[n], h, m; if (!kind) return; h = hash(a[j], a[j + 2], 0);
      if (kind === 'bench') { for (m = 0; m < 3; m++) put(S, a, j, kind, m, (m - 1) * 0.68, 0, 0.47, 0, 'sit', m === 1 ? h < 0.35 ? 1 : 0 : h < 0.35 ? 0 : 0.8); }
      else if (kind === 'door') put(S, a, j, kind, 0, h < 0.5 ? -0.9 : 0.9, 0, 0.75, (h - 0.5) * 0.7, 'stand');
      else if (kind === 'stoop') {   // on the third step, a little to one side so that others get by; a friend on the other side
        var o = RP.Fronts && RP.Fronts.STOOP[n] || { rise: n === 'stoop0' ? 1.55 : 0.95, n: n === 'stoop0' ? 8 : 5, tread: 0.28, land: 0.65 }, up = o.rise / o.n * a[j + 5], edge = o.land + (o.n - 3) * o.tread; put(S, a, j, kind, 0, h < 0.5 ? 0.42 : -0.42, up * 3 - 0.43, edge + 0.33, h < 0.5 ? -0.3 : 0.3, 'sit'); put(S, a, j, kind, 1, h < 0.5 ? -0.4 : 0.4, up * 3 - 0.43, edge + 0.33, h < 0.5 ? 0.3 : -0.3, 'sit', 0.55); put(S, a, j, kind, 2, h < 0.5 ? -0.25 : 0.25, 0, edge + 1.75, Math.PI, 'stand', 0.3); for (m = 1; m < 4; m++) S[S.length - m].r = h;
      } else if (kind === 'bus') {
        put(S, a, j, kind, 0, -1.05, 0, 0.09, 0, 'sit', 0.7); put(S, a, j, kind, 1, 0.2, 0, 0.09, 0, 'sit', 0.6); [[-1.7, 0.75, 1.2], [-0.5, 0.95, -0.4], [0.9, 0.8, 0.5], [-2.9, 0.3, 1.4], [-3.6, 0.7, 1.7]].forEach(function (q, i) { put(S, a, j, kind, 2 + i, q[0], 0, q[1], q[2] + (hash(a[j], a[j + 2], i) - 0.5), ['stand', 'text', 'stand', 'phone', 'text'][i], 0.75 - i * 0.12); });
      } else if (kind === 'cafe') {   // (the chairs as J.bistro in js/city/furniture.js puts them: two, and a third under a parasol)
        [[0.05, 0.62, Math.PI + 0.2, 0.9], [-0.12, -0.6, -0.25, 0.75], [0.66, -0.1, -1.7, 0.5]].slice(0, /[23]$/.test(n) ? 3 : 2).forEach(function (q, i) { put(S, a, j, kind, i, q[0] + Math.sin(q[2]) * 0.42, 0, q[1] + Math.cos(q[2]) * 0.42, q[2], 'sit', q[3]); S[S.length - 1].r = h; });
      } else if (kind === 'chess') {   // two play, now and then a third looks on
        for (m = 0; m < 2; m++) { var t = m * Math.PI; put(S, a, j, kind, m, Math.sin(t) * 0.36, 0, Math.cos(t) * 0.36, t + Math.PI, 'sit'); S[S.length - 1].r = h; } put(S, a, j, kind, 2, 1.15, 0, 0.35, -Math.PI / 2 - 0.3, 'stand', 0.3);
      }
    });
    return S;
  }
  // a plain stretch of wall by the sidewalk: looked for from the middle of the sidewalk, a few tries a turn
  var _a = { x: 0, y: 0, z: 0, yaw: 0 }, walls = {}, wallN = 0;
  function wall(x, z, r) {
    var R = RP.Roads, N = R && R.near ? R.near(x, z, Math.min(r, 70)) : []; if (!N.length) return; var e = N[Math.floor(Math.random() * N.length)].e; if (e.kind !== 'street' && e.kind !== 'park' || e.deck || e.far || e.L < 40) return; var n = Math.floor(Math.random() * (e.L - 24) / 12), sd = Math.random() < 0.5 ? 1 : -1, key = e.i + '_' + n * sd + (sd > 0 ? 'r' : 'l'); if (walls[key] !== undefined) return;
    R.at(e, 12 + n * 12 + hash(e.i, n, 3) * 6, sd * ((sd > 0 ? e.wr : e.wl) + 1.8), _a); if (Math.hypot(_a.x - G.focus.x, _a.z - G.focus.z) > 60 || !RP.City.at(_a.x, _a.z)) return; var K = RP.City.kind(_a.x, _a.z); walls[key] = null; if (++wallN > 900) { walls = {}; wallN = 0; } if (K !== 1 && K !== 6) return;
    var y = RP.W.ground(_a.x, _a.z, 1.5).y, t = _a.yaw + sd * Math.PI / 2, dx = Math.sin(t), dz = Math.cos(t), cx = Math.cos(t) * 0.45, cz = -Math.sin(t) * 0.45, d = null, i, h; if (hash(e.i, n, 5) > 0.5) { dx = -dx; dz = -dz; }
    for (var turn = 0, gl = 0; turn < 2 && d == null; turn++) { gl = 0;      // (which side of the street's line the houses are on)
      for (i = 0; i < 5; i++) { h = RP.W.ray(_a.x + (i === 1 ? cx : i === 2 ? -cx : 0), y + (i === 3 ? 0.45 : i === 4 ? 1.75 : 1.2), _a.z + (i === 1 ? cz : i === 2 ? -cz : 0), dx, 0, dz, 7); if (!h || h.terrain || Math.abs(h.ny) > 0.2 || /metal|car/.test(h.mat || '') || h.box && (h.box.dyn || h.box.kind === 'car') || h.t < 0.9 || d != null && Math.abs(h.t - d) > 0.06) { d = null; break; } if (/glass/.test(h.mat || '')) gl++; if (d == null) d = h.t; }
      if (d != null && gl && gl < 4) d = null; if (d == null) { dx = -dx; dz = -dz; }
    }
    if (d == null) return; var pane = gl > 3 || !RP.Scars ? null : RP.Scars.pane(_a.x + dx * d, y + 1.5, _a.z + dz * d, dx, 0, dz), shop = gl > 3 || !!(pane && pane.shop && pane.u1 - pane.u0 > 0.9 && pane.y0 < y + 1.2), q = shop ? 0.75 : 0.34,   /* (a glass front from top to bottom, or a shop's window behind which there is something to see) */ px = _a.x + dx * (d - q), pz = _a.z + dz * (d - q), g = RP.W.ground(px, pz, y + 0.6).y; if (Math.abs(g - y) > 0.25 || RP.W.blocked(px - dx * 0.15, g + 0.1, pz - dz * 0.15, 0.2, 1.5)) return;
    if (shop) { walls[key] = { key: 'window' + key, kind: 'window', x: px, y: g, z: pz, yaw: Math.atan2(dx, dz) + (hash(e.i, n, 8) - 0.5) * 0.5, act: 'stand', p: 1, r: hash(e.i, n, 9), sit: false, bag: hash(e.i, n, 4) < 0.6 }; return; }
    // somebody has their picture taken in front of a handsome wall: one stands a step out from it, the other at the curb with a phone
    if (d > 2.6 && hash(e.i, n, 6) < (px > -60 && px < 640 && pz > 3720 && pz < 4560 ? 0.55 : 0.1)) {
      var out = Math.min(d - 0.9, 2.9), ax = _a.x + dx * (d - 0.8), az = _a.z + dz * (d - 0.8), bx = ax - dx * out, bz = az - dz * out, by = RP.W.ground(bx, bz, y + 0.6).y; if (Math.abs(by - y) < 0.2 && !RP.W.blocked(bx, by + 0.1, bz, 0.25, 1.5)) {
        var set = 'photo' + key, o = { key: set + 'a', kind: 'photo', x: ax, y: g, z: az, yaw: Math.atan2(-dx, -dz), act: 'stand', p: 1, r: hash(e.i, n, 9), sit: false, set: set, n: 0 }; walls[key] = o; walls[key + 'b'] = { key: set + 'b', kind: 'photo', x: bx, y: by, z: bz, yaw: Math.atan2(dx, dz), act: 'film', p: 1, r: o.r, sit: false, set: set, n: 1 }; return;
      }
    }
    walls[key] = { key: 'wall' + key, kind: 'wall', x: px, y: g, z: pz, yaw: Math.atan2(-dx, -dz), act: hash(e.i, n, 7) < 0.65 ? 'leanText' : 'lean', p: 1, r: hash(e.i, n, 9), sit: false };
  }

  // ------------------------------------------------------------------ coming and going
  // The benches and chairs of the parks are js/spots.js's: whoever sits there walks up and leaves. Chess tables are in its list too: when one of its
  // people makes for a place of ours, ours gets up and goes
  function theirs(s) { var L = RP.Spots && RP.Parks && RP.Parks.seats, i; if (L && s.kind === 'bench') for (i = 0; i < L.length; i++) if (Math.abs(L[i][0] - s.x) + Math.abs(L[i][2] - s.z) < 1.8) return true; return false; }
  function claimed(s) { var P = RP.Peds && RP.Peds.list, i, q; if (!P || !s.sit && s.kind !== 'chess') return false; for (i = 0; i < P.length; i++) if ((q = P[i].spot) && q.p && Math.hypot(q.p.x - s.x, q.p.z - s.z) < (s.kind === 'chess' ? 0.4 : 0.55)) return true; return false; }
  function far(s) { return Math.hypot(s.x - G.focus.x, s.z - G.focus.z); }
  function sees(s) { return RP.Traffic && RP.Traffic.sees ? RP.Traffic.sees(s.x, s.y + 1.2, s.z) : true; }
  function add(s) {
    var C = RP.Crowd, h = C.add({ x: s.x, y: s.y, z: s.z, yaw: s.yaw, act: s.act, speed: 0, kind: s.kind === 'door' ? 'doorman' : 'guest', brolly: s.kind === 'door' ? true : undefined, carry: s.kind === 'door' ? null : s.act === 'text' || s.act === 'phone' || s.kind === 'chess' || s.kind === 'wall' || s.kind === 'photo' || s.kind === 'cafe' ? null : s.bag ? 'bag' : s.kind === 'stoop' ? (s.r < 0.12 ? 'coffee' : null) : undefined }); if (!h) return false;
    var i = { key: s.key, kind: s.kind, x: s.x, y: s.y, z: s.z, yaw: s.yaw, h: h, e: null, sit: s.sit, s: s }; taken[s.key] = i; L.push(i);
    h.onNear = function (q, a) { ent(i, a); }; h.onFar = function () { unent(i); }; return true;
  }
  // near you they can be hit, pushed and shot at like anybody
  function ent(i, a) {
    var T = THREE, e = i.e = { civ: true, ped: true, idler: true, team: 'civ', alive: true, radius: 0.3, pos: new T.Vector3(i.x, i.y, i.z), yaw: i.yaw, speed: 0, state: 'act', actor: a };
    e.takeDamage = function (n, o) { var m = X.rouse(i, null, 0); if (m) m.takeDamage(n, o); }; e.knock = function (vx, vz) { var m = X.rouse(i, null, 0); if (m) m.knock(vx, vz); }; e.scare = function (from, k) { X.rouse(i, from, k == null ? 3 : k); }; G.ents.push(e);
  }
  function unent(i) { var k = G.ents.indexOf(i.e); if (k >= 0) G.ents.splice(k, 1); if (i.e) { i.e.gone = true; i.e.actor = null; } i.e = null; }
  function drop(i) { var k = L.indexOf(i); if (k < 0) return; L.splice(k, 1); delete taken[i.key]; unent(i); i.h.onNear = i.h.onFar = null; RP.Crowd.remove(i.h); }
  X.rouse = function (i, from, k) {
    var P = RP.Peds, h = i.h, a = h.actor, pose = null, b, m; if (L.indexOf(i) < 0) return null; if (!P || !P.add) { drop(i); return null; }
    if (a) { a.root.updateMatrixWorld(true); pose = { q: {}, p: a.bones.pelvis.getWorldPosition(new THREE.Vector3()), w: a.bones.pelvis.getWorldQuaternion(new THREE.Quaternion()) }; for (b in a.bones) pose.q[b] = a.bones[b].quaternion.clone(); }
    var keep = { body: h.body, tint: h.tint, size: h.size }, y = RP.W.ground(i.x, i.z, i.y + 0.8).y; drop(i); i.until = G.time + 90; taken[i.key] = i;          // (nobody takes the place at once)
    RP.Crowd.again = keep; try { m = P.add({ x: i.x, y: y, z: i.z, yaw: i.yaw }, { mood: 'stand', body: keep.body }); if (!m.h && P.list.indexOf(m) >= 0) m.body = keep.body; } finally { RP.Crowd.again = null; }
    if (m.actor && pose) { m.actor._blendFrom = pose.q; m.actor._blendT = m.actor._blendMax = 0.55; m.actor._blendPelW = pose.p; m.actor._blendPelQ = pose.w; }   // (out of the seat, not from one picture to the next)
    P.release(m); if (k > 0 && from) m.scare(from, k); return m;
  };
  function alarm(x, z, r, k) { for (var n = L.length - 1; n >= 0; n--) { var i = L[n], d = i ? Math.hypot(i.x - x, i.z - z) : 1e9; if (d < r) X.rouse(i, { x: x, y: 0, z: z }, d > r * 0.6 ? Math.max(1, k - 1) : k); } }
  X.near = function (x, z, r) { var n = 0; L.forEach(function (i) { if (Math.hypot(i.x - x, i.z - z) < r) n++; }); return n; };

  function round(fill) {
    var q = qn(), f = G.focus, k, s, n = 0; if (!RP.Crowd || !RP.Crowd.ready() || !RP.City) return;
    if (Math.hypot(f.x - lx, f.z - lz) > 9 || look-- < 0) { lx = f.x; lz = f.z; look = 12; spots = things(f.x, f.z, q[1]); for (k in walls) if (walls[k]) spots.push(walls[k]); spots.forEach(function (s) { s.d = far(s); }); spots = spots.filter(function (s) { return s.d < q[1]; }); spots.sort(function (a, b) { return a.d - b.d; }); }
    for (k in taken) if (taken[k].until && taken[k].until < G.time) delete taken[k];
    for (n = L.length - 1; n >= 0; n--) if (far(L[n]) > q[1] * 1.2 || L[n].h && wet() > 0.3 && L[n].kind !== 'bus' && !sees(L[n])) drop(L[n]);
    for (n = L.length - 1; n >= 0; n--) if (claimed(L[n])) { if (fill || !sees(L[n])) drop(L[n]); else X.rouse(L[n], null, 0); }
    if (X.off) return; var o = {}, has = {}, many = Math.round(q[0] * (RP.touch ? 0.6 : 1) * (RP.Peds ? Math.min(1, RP.Peds.density) : 1)), hr = Math.floor(hour() / 2);
    L.forEach(function (i) { has[i.kind] = (has[i.kind] || 0) + 1; });      // (of each kind only so many, so that a street has some of everything)
    for (n = 0; n < spots.length && L.length < many; n++) {
      s = spots[n]; if (taken[s.key] || (has[s.kind] || 0) >= Math.ceil(many * SHARE[s.kind])) continue; if (o[s.kind] == null) o[s.kind] = odds(s.kind); if (((s.r + hr * 0.618) % 1) > o[s.kind]) continue; if (s.p < 1 && hash(s.x, s.z, 11 + hr) > s.p) continue;
      if (theirs(s) || claimed(s)) continue;
      if (!fill && s.d < q[1] * 0.75 && sees(s)) continue; if (s.d < 3) continue; if (!add(s)) break; has[s.kind] = (has[s.kind] || 0) + 1;
    }
    X.seen.chess = L.some(function (i) { return i.kind === 'chess'; }) || !!(men && men.n); X.seen.bus = L.some(function (i) { return i.kind === 'bus'; }); if (RP.PlaceSound && RP.PlaceSound.seen) RP.PlaceSound.seen.chess = X.seen.chess;
  }
  // ------------------------------------------------------------------ those who are there together: talk, a game of chess, cups on the table
  var T = THREE, sets = {}, cups = null, men = null, _m = new T.Matrix4(), _q = new T.Quaternion(), _q2 = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3(), _c = new T.Color(), UP = new T.Vector3(0, 1, 0), PIECES = 96, CUPS = 24, TABLES = { low: 1, medium: 3, high: 3 };
  function head(i) { var v = i.eye || (i.eye = new T.Vector3()), b = i.h.actor && i.h.actor.bones.Head; if (b) b.getWorldPosition(v); else v.set(i.x, i.y + (i.sit ? 1.2 : 1.6), i.z); return v; }
  // one talks, the others look at them; then somebody else does
  function chat(g, dt) {
    var A = g.who.filter(function (i) { return i.h.actor; }), i, a; if (A.length < 2) return; if ((g.t -= dt) > 0) return; if (Math.random() < 0.25 && g.by) { g.by = null; g.t = 1 + Math.random() * 3; return; }
    var by = A[Math.floor(Math.random() * A.length)]; if (by === g.by) by = A[(A.indexOf(by) + 1) % A.length]; g.by = by; g.t = 2.2 + Math.random() * 4.5; for (i = 0; i < A.length; i++) { a = A[i].h.actor; if (!a.speak) continue; a.speak(A[i] === by ? g.t - 0.4 : 0); if (a.lookAt) a.lookAt(head(A[i] === by ? A[(i + 1) % A.length] : by)); }
  }
  // openings by the book (Italian, Spanish, Queen's Gambit, Sicilian, King's Indian, French), and then they sit and think. from, to: file 0..7, rank 1..8
  var GAMES = [
    'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6 b1d2 a7a6 c4b3 c5a7 h2h3 h7h6 d2f1 c8e6 f1g3 d8d7 b3e6 d7e6 c1e3 a7e3 f2e3 e6d7 d1e2',
    'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8 h2h3 c6a5 b3c2 c7c5 d2d4 d8c7',
    'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8 g1f3 h7h6 g5h4 b7b6 c4d5 f6d5 h4e7 d8e7 c3d5 e6d5 a1c1 c8e6',
    'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1e3 e7e5 d4b3 c8e6 f2f3 f8e7 d1d2 e8g8 e1c1 b8d7 g2g4 b7b5',
    'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5 e1g1 b8c6 d4d5 c6e7 f3e1 f6d7 e1d3 f7f5',
    'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 e4e5 f6d7 f2f4 c7c5 g1f3 b8c6 c1e3 c5d4 f3d4 f8c5 d1d2 e8g8'
  ].map(function (s) { return s.split(' '); });
  function sq(s) { return (s.charCodeAt(0) - 97) + (s.charCodeAt(1) - 49) * 8; }
  function setUp(g) { g.board = {}; for (var f = 0; f < 8; f++) { var k = 'rnbqkbnr'[f]; g.board[f] = [k, 0]; g.board[8 + f] = ['p', 0]; g.board[48 + f] = ['p', 1]; g.board[56 + f] = [k, 1]; } g.turn = 0; g.no = g.no == null ? Math.floor(hash(g.s.tx, g.s.tz, 23) * GAMES.length) : (g.no + 1) % GAMES.length; g.game = GAMES[g.no]; }
  function apply(g, m) { var a = sq(m), b = sq(m.slice(2)); var k = g.board[a][0] === 'k' && Math.abs(b - a) === 2, r = k && (b > a ? [a + 3, a + 1] : [a - 4, a - 1]); g.board[b] = g.board[a]; delete g.board[a]; if (r) { g.board[r[1]] = g.board[r[0]]; delete g.board[r[0]]; } }
  function place(g, q, out) { var x = (3.5 - q % 8) * -0.055, z = (3.5 - Math.floor(q / 8)) * 0.055, s = g.s, c = Math.cos(s.tyaw), n = Math.sin(s.tyaw); return out.set(s.tx + c * x + n * z, s.ty + 0.753, s.tz - n * x + c * z); }
  function chess(g, dt) {
    if (!g.board) { setUp(g); for (var i = Math.floor(hash(g.s.tx, g.s.tz, 21) * 17); i > 0; i--) apply(g, g.game[g.turn++]); g.t = 2 + Math.random() * 6; }
    if (!g.mv) { if ((g.t -= dt) > 0 || g.who.filter(function (i) { return i.s.n < 2; }).length < 2) return; if (g.turn >= g.game.length) { if (!g.end) { g.end = true; g.t = 45; return; } g.end = false; setUp(g); g.t = 3; return; } g.mv = { m: g.game[g.turn], t: 0, at: new T.Vector3() }; }
    var v = g.mv, w = g.who.filter(function (i) { return i.s.n === g.turn % 2; })[0], a = w && w.h.actor, u; v.t += dt; place(g, sq(v.m), _p); u = M.clamp((v.t - 0.9) / 0.8, 0, 1); if (u > 0) { _p.lerp(place(g, sq(v.m.slice(2)), _s), M.smooth(u)); _p.y += Math.sin(u * Math.PI) * 0.06; } v.at.copy(_p);
    if (a && a.reach) { _s.copy(_p); _s.y += 0.045; a.reach(_s, v.t < 0.8 ? v.t / 0.8 : v.t < 1.8 ? 1 : 1 - (v.t - 1.8) / 0.8); if (a.lookAt) a.lookAt(v.at); }
    if (v.t > 2.6) { if (a && a.reach) a.reach(null); apply(g, v.m); g.turn++; g.mv = null; g.t = 5 + Math.random() * 14; g.who.forEach(function (i) { if (i.h.actor && i.h.actor.lookAt) i.h.actor.lookAt(g.mid || (g.mid = new T.Vector3(g.s.tx, g.s.ty + 0.76, g.s.tz))); }); }
  }
  // the six pieces as they are turned and carved for parks: a foot, a stem, a collar and what tells them apart. They look along -z (the horse)
  function pieces() {
    function turned(P, n) { return new T.LatheGeometry(P.map(function (p) { return new T.Vector2(p[0], p[1]); }), n || 10); }
    function join(L) { var P = [], N = [], I = []; L.forEach(function (g) { var b = P.length / 3, p = g.attributes.position, n = g.attributes.normal, i; for (i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); } if (g.index) for (i = 0; i < g.index.count; i++) I.push(b + g.index.getX(i)); else for (i = 0; i < p.count; i++) I.push(b + i); }); var o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setIndex(I); return o; }
    function box(x, y, z, w, h, d) { var g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); return g; }
    var foot = [[0.0185, 0], [0.0185, 0.006], [0.0135, 0.0095], [0.0135, 0.012]], out = {}, i, L;
    out.p = join([turned([[0.0165, 0], [0.0165, 0.006], [0.009, 0.012], [0.0062, 0.027], [0.0112, 0.0295], [0.006, 0.0315], [0.0098, 0.037], [0.0085, 0.043], [0.0001, 0.047]], 9)]);
    L = [turned(foot.concat([[0.0098, 0.018], [0.0088, 0.036], [0.0135, 0.040], [0.0135, 0.047], [0.0095, 0.047], [0.0095, 0.045], [0.0001, 0.045]]))]; for (i = 0; i < 5; i++) { var a = i / 5 * Math.PI * 2, b = box(0, 0.049, 0.0113, 0.0072, 0.0062, 0.0042); b.rotateY(a); L.push(b); } out.r = join(L);
    out.b = join([turned(foot.concat([[0.0082, 0.020], [0.0058, 0.040], [0.0118, 0.0425], [0.0062, 0.0455], [0.0098, 0.053], [0.0085, 0.060], [0.0035, 0.067], [0.0036, 0.0695], [0.0001, 0.072]]))]);
    out.q = join([turned(foot.concat([[0.0088, 0.022], [0.0062, 0.048], [0.0128, 0.0505], [0.0070, 0.0535], [0.0090, 0.066], [0.0135, 0.0755], [0.0095, 0.0755], [0.0040, 0.079], [0.0042, 0.0825], [0.0001, 0.085]]))]);
    out.k = join([turned(foot.concat([[0.0092, 0.022], [0.0066, 0.052], [0.0134, 0.0545], [0.0074, 0.0575], [0.0092, 0.070], [0.0122, 0.0785], [0.0060, 0.0825], [0.0001, 0.083]])), box(0, 0.089, 0, 0.0034, 0.014, 0.0034), box(0, 0.0905, 0, 0.0105, 0.0034, 0.0034)]);
    // the horse: its outline from the side (x is ahead), cut from a board and rounded, on a turned foot
    var H = [[-0.0105, 0.012], [-0.0125, 0.024], [-0.0115, 0.037], [-0.0070, 0.048], [-0.0015, 0.0535], [0.0005, 0.0595], [0.0030, 0.0535], [0.0080, 0.0490], [0.0135, 0.0420], [0.0172, 0.0368], [0.0165, 0.0322], [0.0125, 0.0305], [0.0080, 0.0345], [0.0035, 0.0345], [0.0070, 0.0270], [0.0098, 0.0190], [0.0100, 0.012]], S = new T.Shape(); H.forEach(function (p, i) { if (i) S.lineTo(p[0], p[1]); else S.moveTo(p[0], p[1]); });
    var h = new T.ExtrudeGeometry(S, { depth: 0.0062, bevelEnabled: true, bevelThickness: 0.0028, bevelSize: 0.0016, bevelOffset: -0.0012, bevelSegments: 2, curveSegments: 1 }); h.translate(0, 0, -0.0031); h.rotateY(Math.PI / 2); out.n = join([turned(foot.concat([[0.0125, 0.0135], [0.0001, 0.0135]])), h]); return out;
  }
  function build() {
    var low = !RP.R.q.shadow, one = function (geo, mat, n, name) { var o = new T.InstancedMesh(geo, mat, n); o.setColorAt(0, new T.Color(1, 1, 1)); o.count = 0; o.visible = false; o.frustumCulled = false; o.castShadow = !low; o.name = name; RP.R.scene.add(o); return o; };
    var set = pieces(), nv = 0, ni = 0; for (var k in set) { nv += set[k].attributes.position.count; ni += set[k].index.count; }
    men = new T.BatchedMesh(PIECES, nv, ni, new T.MeshStandardMaterial({ roughness: 0.42 })); men.name = 'chessmen'; men.frustumCulled = false; men.perObjectFrustumCulled = false; men.sortObjects = false; men.castShadow = !low; men.visible = false; men.kinds = {}; men.n = 0; RP.R.scene.add(men);
    for (k in set) men.kinds[k] = men.addGeometry(set[k]); for (k = 0; k < PIECES; k++) { men.addInstance(men.kinds.p); men.setColorAt(k, _c.setRGB(1, 1, 1)); men.setVisibleAt(k, false); }
    cups = one(RP.Motion.geo('coffee', '#c9b79a'), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), CUPS, 'cups');
  }
  X.sets = function () { return sets; };
  function together(dt) {
    var k, g, i, F = G.focus; for (k in sets) sets[k].who.length = 0; for (i = 0; i < L.length; i++) { var s = L[i].s; if (!s.set) continue; g = sets[s.set] || (sets[s.set] = { kind: L[i].kind, s: s, who: [], t: Math.random() * 3 }); g.who.push(L[i]); g.d = Math.hypot(s.x - F.x, s.z - F.z); }
    // (at a chess table Street life's people play too: js/spots.js seats them)
    var P = RP.Peds && RP.Peds.list; if (P) spots.forEach(function (s) { if (s.kind !== 'chess' || s.n > 1 || far(s) > 16) return; var g = sets[s.set]; if (g && g.who.some(function (w) { return w.s === s; })) return; for (var i = 0, m; i < P.length; i++) { m = P[i]; if (!m.spot || m.state !== 'act' || m.pose !== 'seat' || Math.hypot(m.pos.x - s.x, m.pos.z - s.z) > 0.3) continue; if (!g) g = sets[s.set] = { kind: 'chess', s: s, who: [], t: 2 }; g.d = far(s); g.who.push({ h: m, s: s, kind: 'chess', x: s.x, y: s.y, z: s.z, sit: true }); break; } });
    var tables = [], nc = 0, np = 0; for (k in sets) { g = sets[k]; if (!g.who.length) { delete sets[k]; continue; } if (g.kind === 'chess') { if (g.d < 16 && g.s.tx != null) tables.push(g); } else if (g.kind === 'stoop' || g.kind === 'cafe' || g.kind === 'bench') chat(g, dt); }
    tables.sort(function (a, b) { return a.d - b.d; }); tables.length = Math.min(tables.length, TABLES[RP.R.qname] || 3);
    tables.forEach(function (g) { chess(g, dt); _q.setFromAxisAngle(UP, g.s.tyaw); _q2.setFromAxisAngle(UP, g.s.tyaw + Math.PI); for (var q in g.board) { if (np >= PIECES) return; var e = g.board[q]; if (g.mv && sq(g.mv.m) === +q) _p.copy(g.mv.at); else place(g, +q, _p); men.setGeometryIdAt(np, men.kinds[e[0]]); men.setMatrixAt(np, _m.compose(_p, e[1] ? _q2 : _q, _s.setScalar(1))); men.setVisibleAt(np, true); men.setColorAt(np++, e[1] ? _c.setRGB(0.035, 0.03, 0.028) : _c.setRGB(0.62, 0.53, 0.38)); } });
    for (i = 0; i < L.length && nc < CUPS; i++) { s = L[i].s; if (L[i].kind !== 'cafe' || s.d > 45 && far(s) > 45 || hash(s.x, s.z, 31) > 0.75) continue; var dx = s.x - Math.sin(s.yaw) * 0.42 - s.tx, dz = s.z - Math.cos(s.yaw) * 0.42 - s.tz, l = Math.hypot(dx, dz) || 1; _p.set(s.tx + dx / l * 0.2 + dz / l * 0.09, s.ty + 0.782, s.tz + dz / l * 0.2 - dx / l * 0.09); cups.setMatrixAt(nc, _m.compose(_p, _q.setFromAxisAngle(UP, s.r * 6), _s.setScalar(1))); cups.setColorAt(nc++, _c.setRGB(1, 1, 1)); }
    for (i = np; i < men.n; i++) men.setVisibleAt(i, false); men.n = np; men.visible = np > 0;
    [[cups, nc]].forEach(function (p) { p[0].count = p[1]; p[0].visible = p[1] > 0; if (p[1]) p[0].instanceMatrix.needsUpdate = p[0].instanceColor.needsUpdate = true; });
  }
  var wait = 0, begun = 0;
  RP.sys.add('idlers', { order: 41.5, init: build, frame: function (dt, sdt) { if (men) together(sdt == null ? dt : sdt); },
    start: function () { sets = {}; lx = 1e9; begun = 0; wait = 0; walls = {}; for (var i = 0; i < 160; i++) wall(G.focus.x, G.focus.z, 60); round(true); },
    clear: function () { while (L.length) drop(L[0]); taken = {}; spots = []; walls = {}; X.off = false; },
    step: function (dt) {
      begun += dt; if ((wait -= dt) < 0) { wait = 0.45; for (var j = 0; j < 4; j++) wall(G.focus.x, G.focus.z, 60); round(begun < 2.5); }
      var N = RP.Combat && RP.Combat.noises; if (N && L.length) for (var i = 0; i < N.length; i++) { var n = N[i]; if (n.idl || n.kind !== 'shot' && n.kind !== 'explosion') continue; n.idl = true; alarm(n.p.x, n.p.z, Math.min(70, n.r * 0.75), 3); }
    } });
  RP.on('crash', function (o) { if (o && o.pos && (o.dv || 0) > 5) alarm(o.pos.x, o.pos.z, 14, 1); });
})();
