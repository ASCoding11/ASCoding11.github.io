/*
 * People who are not on their way anywhere (RP.Idlers): on the benches of the streets, at café tables, on stoops, at a bus stop, over a game of chess, with their back against a
 * wall and a phone in the hand. Where a bench stands the streets and parks know (RP.Pool.near); who sits there and when is decided here.
 * Each is somebody of the crowd (js/crowd.js), so they cost what a passer-by costs. When something happens near them they get up and are one
 * of the people on the sidewalk (js/peds.js), who know how to run, duck, fall and complain.
 *
 *   RP.Idlers.list                 { key, kind: 'bench' (in the street) | 'cafe' | 'stoop' | 'bus' | 'chess' | 'wall', h: who (RP.Crowd), x, y, z, yaw }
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
  var ODDS = { bench: [0.42, 0.2, 0.03, 0.03], stoop: [0.3, 0.26, 0.02, 0.02], bus: [0.8, 0.4, 0.08, 0.9], chess: [0.75, 0.08, 0, 0], wall: [0.7, 0.6, 0.08, 0.15], cafe: [0.55, 0.45, 0.02, 0] };
  var SHARE = { bench: 0.45, stoop: 0.4, bus: 0.4, chess: 0.5, wall: 0.2, cafe: 0.4 };
  function odds(kind) { var h = hour(), o = ODDS[kind], a = h >= 1 && h < 6 ? o[2] : h >= 21 || h < 1 ? o[1] : h < 8 ? (o[0] + o[2]) / 2 : o[0]; return M.lerp(a, Math.min(a, o[3]) + (kind === 'bus' ? 0.1 : 0), Math.min(1, wet() * 4)); }
  var KIND = { bench: 'bench', ybench: 'bench', bistro0: 'cafe', bistro1: 'cafe', bistro2: 'cafe', bistro3: 'cafe', stoop0: 'stoop', stoop1: 'stoop', shelter: 'bus', pkchess: 'chess' }, IDS = null;
  // one place for one person, given in the thing's own frame: x to its side, z out of its front; turn: added to its yaw
  function put(S, a, j, kind, n, x, y, z, turn, act, p) {
    var s = a[j + 4], c = Math.cos(a[j + 3]), q = Math.sin(a[j + 3]), X0 = a[j], Z0 = a[j + 2]; x *= s; z *= s;
    S.push({ key: kind + Math.round(X0 * 4) + '_' + Math.round(Z0 * 4) + '_' + n, kind: kind, x: X0 + c * x + q * z, y: a[j + 1] + y, z: Z0 - q * x + c * z, yaw: a[j + 3] + (turn || 0), act: act, p: p == null ? 1 : p, r: hash(X0, Z0, n), sit: act === 'sit' });
  }
  // (sitting, the root is at the feet: 0.45 m in front of the middle of the seat, and the seat 0.46 m above it)
  function things(x, z, r) {
    var P = RP.Pool, S = [], N = P && P.N, k; if (!P || !P.near || !P.id) return S; if (!IDS) { IDS = {}; for (k in KIND) if (P.id[k] != null) IDS[P.id[k]] = k; if (!Object.keys(IDS).length) IDS = null; } if (!IDS) return S;
    P.near(x, z, r, function (s, i) {
      var a = s.a, j = i * N, n = IDS[a[j + 7]], kind = KIND[n], h, m; if (!kind) return; h = hash(a[j], a[j + 2], 0);
      if (kind === 'bench') { for (m = 0; m < 3; m++) put(S, a, j, kind, m, (m - 1) * 0.68, 0, 0.47, 0, 'sit', m === 1 ? h < 0.35 ? 1 : 0 : h < 0.35 ? 0 : 0.8); }
      else if (kind === 'stoop') {   // on the third step, a little to one side so that others get by; a friend on the other side
        var o = RP.Fronts && RP.Fronts.STOOP[n] || { rise: n === 'stoop0' ? 1.55 : 0.95, n: n === 'stoop0' ? 8 : 5, tread: 0.28, land: 0.65 }, up = o.rise / o.n * a[j + 5], edge = o.land + (o.n - 3) * o.tread; put(S, a, j, kind, 0, h < 0.5 ? 0.42 : -0.42, up * 3 - 0.43, edge + 0.33, 0, 'sit'); put(S, a, j, kind, 1, h < 0.5 ? -0.4 : 0.4, up * 3 - 0.43, edge + 0.33, 0, 'sit', 0.35);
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
    for (var turn = 0; turn < 2 && d == null; turn++) {      // (which side of the street's line the houses are on)
      for (i = 0; i < 5; i++) { h = RP.W.ray(_a.x + (i === 1 ? cx : i === 2 ? -cx : 0), y + (i === 3 ? 0.45 : i === 4 ? 1.75 : 1.2), _a.z + (i === 1 ? cz : i === 2 ? -cz : 0), dx, 0, dz, 7); if (!h || h.terrain || Math.abs(h.ny) > 0.2 || /glass|metal|car/.test(h.mat || '') || h.box && (h.box.dyn || h.box.kind === 'car') || h.t < 0.9 || d != null && Math.abs(h.t - d) > 0.06) { d = null; break; } if (d == null) d = h.t; }
      if (d == null) { dx = -dx; dz = -dz; }
    }
    if (d == null) return; var px = _a.x + dx * (d - 0.34), pz = _a.z + dz * (d - 0.34), g = RP.W.ground(px, pz, y + 0.6).y; if (Math.abs(g - y) > 0.25 || RP.W.blocked(px - dx * 0.15, g + 0.1, pz - dz * 0.15, 0.2, 1.5)) return;
    walls[key] = { key: 'wall' + key, kind: 'wall', x: px, y: g, z: pz, yaw: Math.atan2(-dx, -dz), act: hash(e.i, n, 7) < 0.65 ? 'leanText' : 'lean', p: 1, r: hash(e.i, n, 9), sit: false };
  }

  // ------------------------------------------------------------------ coming and going
  // The benches and chairs of the parks are js/spots.js's: whoever sits there walks up and leaves. Chess tables are in its list too: when one of its
  // people makes for a place of ours, ours gets up and goes
  function theirs(s) { var L = RP.Spots && RP.Parks && RP.Parks.seats, i; if (L && s.kind === 'bench') for (i = 0; i < L.length; i++) if (Math.abs(L[i][0] - s.x) + Math.abs(L[i][2] - s.z) < 1.8) return true; return false; }
  function claimed(s) { var P = RP.Peds && RP.Peds.list, i, q; if (!P || !s.sit && s.kind !== 'chess') return false; for (i = 0; i < P.length; i++) if ((q = P[i].spot) && q.p && Math.hypot(q.p.x - s.x, q.p.z - s.z) < 0.55) return true; return false; }
  function far(s) { return Math.hypot(s.x - G.focus.x, s.z - G.focus.z); }
  function sees(s) { return RP.Traffic && RP.Traffic.sees ? RP.Traffic.sees(s.x, s.y + 1.2, s.z) : true; }
  function add(s) {
    var C = RP.Crowd, h = C.add({ x: s.x, y: s.y, z: s.z, yaw: s.yaw, act: s.act, speed: 0, kind: 'guest', carry: s.act === 'text' || s.act === 'phone' || s.kind === 'chess' || s.kind === 'wall' ? null : s.kind === 'stoop' ? (s.r < 0.12 ? 'coffee' : null) : undefined }); if (!h) return false;
    var i = { key: s.key, kind: s.kind, x: s.x, y: s.y, z: s.z, yaw: s.yaw, h: h, e: null, sit: s.sit }; taken[s.key] = i; L.push(i);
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
    X.seen.chess = L.some(function (i) { return i.kind === 'chess'; }); X.seen.bus = L.some(function (i) { return i.kind === 'bus'; }); if (RP.PlaceSound && RP.PlaceSound.seen) RP.PlaceSound.seen.chess = X.seen.chess;
  }
  var wait = 0, begun = 0;
  RP.sys.add('idlers', { order: 41.5,
    start: function () { lx = 1e9; begun = 0; wait = 0; walls = {}; for (var i = 0; i < 160; i++) wall(G.focus.x, G.focus.z, 60); round(true); },
    clear: function () { while (L.length) drop(L[0]); taken = {}; spots = []; walls = {}; X.off = false; },
    step: function (dt) {
      begun += dt; if ((wait -= dt) < 0) { wait = 0.45; for (var j = 0; j < 4; j++) wall(G.focus.x, G.focus.z, 60); round(begun < 2.5); }
      var N = RP.Combat && RP.Combat.noises; if (N && L.length) for (var i = 0; i < N.length; i++) { var n = N[i]; if (n.idl || n.kind !== 'shot' && n.kind !== 'explosion') continue; n.idl = true; alarm(n.p.x, n.p.z, Math.min(70, n.r * 0.75), 3); }
    } });
  RP.on('crash', function (o) { if (o && o.pos && (o.dv || 0) > 5) alarm(o.pos.x, o.pos.z, 14, 1); });
})();
