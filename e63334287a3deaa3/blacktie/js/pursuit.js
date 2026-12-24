/*
 * The pursuit (RP.Pursuit): Halcyon's saloons on your tail, and the two men in each.
 *
 * Who: a driver and a gunner, both ordinary guards (RP.G.guards) who happen to sit in a car; g.seat says where. While they do, this
 * file moves them, poses them, takes their wounds and lets the gunner shoot. Once they get out, guards.js has them like anybody else.
 * v.men: everybody sitting in a car, dead or alive; v.crew: the living ones it is still driven by (null: nobody drives it any more).
 * v.ai: what the car is about. It stays with it: v.ai.out says they have got out.
 * Where: the road as a line with a point every 2 m (RD): how far along it something is (s), how far to the right of its middle going
 * east, towards the sea (n), how much room there is to each side, and how fast each place can be taken.
 * What a car is doing (v.ai.role):
 *   tail    behind you, some way back
 *   side    draws level and leans on you: it swings out (the warning), then in. On your left, its gunner has you at his window
 *   front   overtakes and stays ahead of you for a while, the gunner shooting back
 *   bump    runs into the back of you
 *   spin    you hit it well: it slides round, then comes on again
 *   wild    nobody at the wheel any more
 *   halt    you have stopped, or are on foot: it pulls up short of you, and they get out
 * One car at a time does more than follow; the others wait until it has had its go (D.turn).
 * How to be rid of one: shoot the driver through the glass, or the car until it burns; blow it up; or shove it into the rock, or over
 * the parapet, while it leans on you. One left far behind and out of sight turns up again nearer.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, V = RP.Vehicles;
  var PU = RP.Pursuit = {};
  // seconds, metres, metres a second; [least, most] where a value is drawn anew each time; { easy, normal, hard } where it is told apart
  var TN = PU.TUNE = {
    hp: 125, driver: 60,                                             // a saloon's health; its driver's (times the difficulty's)
    help: { grip: 1.4, accel: 1.25, brake: 1.15, top: 1.1 },         // what they get on top of a saloon's own (V.drive)
    late: { d: 30, accel: 2, top: 1.4, grip: 1.7 },                  // more, while they are that far back, or drawing level
    lat: 12.5, slow: 8.5,                                            // the bends as they take them: sideways, and braking before them
    gap: [9, 17, 25],                                                // clear metres behind you: the first car, the second, the third
    beside: 2.3, swing: 2.85, into: 0.9,                             // from your middle to its middle: drawn level, swinging out, coming in
    go: [5, 8], rest: { easy: [5, 8], normal: [2.4, 4.4], hard: [1, 2.6] },
    again: { easy: [14, 20], normal: [8, 13], hard: [5, 9] },        // after one is lost, the next
    start: 5.5,                                                      // from your setting off: no shots and no blows for that long
    gun: { to: 44, best: 15, at: 2, burst: [4, 6], pause: [0.7, 1.25], pace: { easy: 1.35, normal: 1, hard: 0.85 }, out: [2.6, 4.6], rest: [0.8, 1.7], heat: 0.42, hit: 0.32, head: 0.28, dmg: { easy: 0.26, normal: 0.34, hard: 0.48 } },
    lost: { far: 125, out: 70, t: 3.5 }                              // left so far behind, or so far and unseen for so long: put back nearer
  };
  function level() { var d = RP.settings.difficulty; return d === 'hard' || d === 'easy' ? d : 'normal'; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function rng(r) { return rnd(r[0], r[1]); }
  function say(g, key) { if (g && g.alive) RP.AI.say(g, key); }

  // ==================================================================================== the road
  // west of the road's first point they come along the waterfront's paving
  var FRONT = [[-40, 15.6, 2.8], [-32, 15, 2.6], [-25, 16.4, 2.6], [-18, 19.1, 2.6], [-12, 19, 2.6], [-4, 17.8, 2.6], [8, 16.8, 2.6]], ST = 2, RD = null;
  function road() {
    var L = RP.map && RP.map.driveLine; if (!L || L.length < 2) return null; if (RD && RD.L === L) return RD;
    var P = FRONT.concat(L), cum = [0], i, k, a, b, n, rx = [], rz = [];
    for (i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    n = Math.floor(cum[cum.length - 1] / ST) + 1;
    var R = { L: L, n: n, s0: -cum[FRONT.length], X: new Float32Array(n), Z: new Float32Array(n), Y: new Float32Array(n), H: new Float32Array(n), up: new Float32Array(n), down: new Float32Array(n), room: [] };
    R.s1 = R.s0 + (n - 1) * ST;
    for (i = 0, k = 1; i < n; i++) {
      while (k < cum.length - 1 && cum[k] < i * ST) k++;
      a = P[k - 1]; b = P[k]; var t = (i * ST - cum[k - 1]) / ((cum[k] - cum[k - 1]) || 1); rx.push(a[0] + (b[0] - a[0]) * t); rz.push(a[1] + (b[1] - a[1]) * t); R.Y[i] = a[2] + (b[2] - a[2]) * t;
    }
    for (i = 0; i < n; i++) { var x = 0, z = 0, w = Math.min(2, i, n - 1 - i); for (k = -w; k <= w; k++) { x += rx[i + k]; z += rz[i + k]; } R.X[i] = x / (2 * w + 1); R.Z[i] = z / (2 * w + 1); }   // (its corners rounded off)
    for (i = 0; i < n; i++) { a = Math.max(0, i - 1); b = Math.min(n - 1, i + 1); R.H[i] = Math.atan2(R.X[b] - R.X[a], R.Z[b] - R.Z[a]); }
    // what each place can be taken at, and slowing down for it in time: going east (up) and going west (down)
    for (i = 0; i < n; i++) { a = Math.max(0, i - 2); b = Math.min(n - 1, i + 2); R.up[i] = R.down[i] = Math.min(44, Math.sqrt(TN.lat * (b - a) * ST / Math.max(0.005, Math.abs(M.wrap(R.H[b] - R.H[a]))))); }
    for (i = n - 2; i >= 0; i--) R.up[i] = Math.min(R.up[i], Math.sqrt(R.up[i + 1] * R.up[i + 1] + 2 * TN.slow * ST));
    for (i = 1; i < n; i++) R.down[i] = Math.min(R.down[i], Math.sqrt(R.down[i - 1] * R.down[i - 1] + 2 * TN.slow * ST));
    return (RD = R);
  }
  function idx(s) { return M.clamp(Math.round((s - RD.s0) / ST), 0, RD.n - 1); }
  // the place at s, n metres to the right of the middle (going east)
  function at(s, n, out) {
    var f = M.clamp((s - RD.s0) / ST, 0, RD.n - 1.001), i = Math.floor(f), t = f - i, h = RD.H[i] + M.wrap(RD.H[i + 1] - RD.H[i]) * t;
    out.x = RD.X[i] + (RD.X[i + 1] - RD.X[i]) * t - Math.cos(h) * n; out.z = RD.Z[i] + (RD.Z[i + 1] - RD.Z[i]) * t + Math.sin(h) * n; out.y = RD.Y[i] + (RD.Y[i + 1] - RD.Y[i]) * t; out.h = h; return out;
  }
  // where along it something is; hint: the point it was at last (the town's hairpins lie close together, one above the other)
  function where(P, hint, out) {
    var a = hint == null ? 0 : Math.max(0, hint - 14), e = hint == null ? RD.n - 1 : Math.min(RD.n - 1, hint + 14), b = a, bd = 1e12, i, dx, dy, dz, q;
    for (i = a; i <= e; i++) { dx = P.x - RD.X[i]; dz = P.z - RD.Z[i]; dy = (P.y - RD.Y[i]) * 1.6; q = dx * dx + dz * dz + dy * dy; if (q < bd) { bd = q; b = i; } }
    if (hint != null && (bd > 400 || (b === a && a > 0) || (b === e && e < RD.n - 1))) return where(P, null, out);
    var h = RD.H[b], sn = Math.sin(h), cs = Math.cos(h); dx = P.x - RD.X[b]; dz = P.z - RD.Z[b];
    out.i = b; out.s = RD.s0 + b * ST + M.clamp(dx * sn + dz * cs, -1.5, 1.5); out.n = -dx * cs + dz * sn; out.h = h; out.dy = P.y - RD.Y[b]; return out;
  }
  // how far to the left and to the right of the middle a saloon's own middle can go there: walls, banks, drops. (Worked out when first asked)
  var CLEAR = { noWater: true, skip: function (b) { return !!(b.veh || b.dyn); } };
  function room(s) {
    var i = idx(s), r = RD.room[i]; if (r) return r;
    var x = RD.X[i], z = RD.Z[i], h = RD.H[i], y = W.ground(x, z, RD.Y[i] + 0.3, 0.3).y; r = [0, 0];   // (looked for from low down: a car standing there is no ground)
    for (var k = 0; k < 2; k++) {
      var dx = -Math.cos(h) * (k ? 1 : -1), dz = Math.sin(h) * (k ? 1 : -1), hit = W.ray(x, y + 0.55, z, dx, 0, dz, 8, CLEAR), lim = hit ? hit.t : 8, was = y, n, q;
      for (n = 0.5; n <= lim; n += 0.5) { q = W.ground(x + dx * n, z + dz * n, was + 0.3, 0.3).y; if (Math.abs(q - was) > 0.36) break; was = q; }
      r[k] = Math.max(0, Math.min(lim, n - 0.5) - 1.05);
    }
    return (RD.room[i] = r);
  }
  PU.road = function () { return road() && { at: at, where: where, room: room, get s0() { return RD.s0; }, get s1() { return RD.s1; }, up: RD.up, idx: idx }; };

  // ==================================================================================== who is where, once a step
  // PL: you, along the road (dir: 1 going east, -1 west; still: seconds you have hardly moved). D: whose go it is, when the next car comes
  var PL, D, _w = {}, _p = {}, _last = -1, _ran = -1, _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3();
  PU.clear = function () { PL = { i: null, s: 0, n: 0, h: 0, v: 0, dir: 1, still: 0, off: 0, rode: 0 }; D = { turn: null, t0: 0, next: 2.2, rest: 3.5, sent: 0, lost: 0, guns: 0, tidy: 2, calm: 0, line: -9 }; _last = _ran = -1; };
  PU.clear();
  function along(v, h) { var a = v.yaw - v.slip - h; return Math.cos(a) * v.v + v.kx * Math.sin(h) + v.kz * Math.cos(h); }
  function survey(dt) {
    var now = RP.G.time, p = RP.G.player, car = p.vehicle, o = car || p;
    if (dt && _ran !== now) {   // (the clocks by themselves: whoever only asks where you are, PU.you, may well come first in a step)
      _ran = now; PL.still = car && !car.dead && Math.abs(car.v) > 2.2 ? 0 : PL.still + dt; if (car && Math.abs(car.v) > 4) PL.rode += dt; D.rest -= dt;
    }
    if (_last === now) return; _last = now;
    where(o.pos, PL.i, _w); PL.i = _w.i; PL.s = _w.s; PL.n = _w.n; PL.h = _w.h; PL.off = Math.max(Math.abs(_w.n), Math.abs(_w.dy) * 2);
    PL.v = car ? along(car, _w.h) : 0; if (PL.v > 4) PL.dir = 1; else if (PL.v < -4) PL.dir = -1;
    var g = 0; V.list.forEach(function (c) {
      if (c.gone || c.fly || c.ty.water) return;
      if (!(Math.abs(c.v) < 0.01 && !c.crew && c._rt <= now && c._rt > now - 1)) { where(c.pos, c._ri, _w); c._ri = _w.i; c._rs = _w.s; c._rn = _w.n; c._rh = _w.h; c._rt = now; }
      c._rv = along(c, c._rh); var h = c.yaw - c.slip; c._ox = c._vx || 0; c._oz = c._vz || 0; c._vx = Math.sin(h) * c.v + c.kx; c._vz = Math.cos(h) * c.v + c.kz;
      if (c.men) c.men.forEach(function (m) { if (m.alive && m.seat.burst > 0) g++; });
    });
    D.guns = g; if (D.turn && (!D.turn.crew || D.turn.dead || D.turn.ai.role === 'tail' || D.turn.ai.role === 'halt')) endTurn();
    D.rank = PU.cars().sort(function (a, b) { return Math.abs(PL.s - a._rs) - Math.abs(PL.s - b._rs); });
  }
  PU.you = function () { if (road()) survey(0); return PL; };   // (where you are along the road: s, n, h, v, dir, off)
  function endTurn() { D.turn = null; D.rest = rng(TN.rest[level()]) * (RP.G.time - D.t0 < 3 ? 0.35 : 1); }
  // the cars that are after you, with somebody in them
  PU.cars = function () { return V.list.filter(function (v) { return v.crew && !v.dead; }); };
  // clear metres from a car's nose to your tail; less than nothing when it is level with you or ahead
  function gapTo(v) { var c = RP.G.player.vehicle; return PL.dir * (PL.s - v._rs) - (v.ty.len + (c ? c.ty.len : 0.6)) / 2; }

  // ==================================================================================== a car and its men
  // a man in a seat. drive: at the wheel; else beside it, at the right-hand window
  function man(v, type, drive, weapon) {
    var off = v.box.off; v.box.off = true;
    var g = RP.AI.spawnGuard(type, { x: v.pos.x, y: v.pos.y, z: v.pos.z, yaw: v.yaw }, { weapon: weapon }); v.box.off = off;
    board(g, v, drive); g.fromCar = true; return g;
  }
  function board(g, v, drive) {
    g.seat = { v: v, drive: drive, side: drive ? 1 : -1, lean: 0, back: false, shown: 0, burst: 0, duckT: 0, spell: rng(TN.gun.out), wait: 0, turn: 0, look: 0, slump: 0 };
    g.vehicle = v; g.state = 'combat'; g.aware = 1; g.act = null; g.speed = 0; g.crouch = 0; g.path = null; g.react = 0;
    if (drive) { g.hp = g.maxHp = TN.driver * RP.diff().hp; g.armour = 0; }
    g.actor.root.rotation.order = 'YXZ'; g.actor.playFull('sitIdle', { fade: 0, loop: true, hold: true }); g.actor.airborne = true; if (g.model) g.model.visible = !drive;
    (v.men = v.men || []).push(g); (v.crew = v.crew || []).push(g); v.box.see = true; place(g);
  }
  PU.board = board;
  // where he sits, for the rest of the game: his feet's height under the seat, so that his middle is where a man's is
  function place(g) {
    var v = g.seat.v, se = v.ty.seat, c = Math.cos(v.yaw), s = Math.sin(v.yaw), k = g.seat.lean, x = g.seat.side * (se[0] + 0.42 * k), z = se[2];
    g.pos.set(v.pos.x + x * c + z * s, v.pos.y + se[1] - 0.63 + 0.28 * k, v.pos.z - x * s + z * c); g.yaw = v.yaw;
  }
  // a saloon at s along the road. o: { n, dir, speed, gunner, weapon }
  function saloon(s, o) {
    at(s, o.n || 0, _p); var x = _p.x, z = _p.z, v = V.spawn('berlina', x, z, _p.h + (o.dir < 0 ? Math.PI : 0), null, _p.y); if (!v) return null;
    v.hp = v.full = TN.hp * (level() === 'easy' ? 0.8 : 1); v.v = o.speed || 0;
    v.ai = { team: 'guard', alive: true, pos: v.pos, out: false, role: 'tail', t: 0, len: 0, dir: o.dir || 1, n: o.n || 0, off: rnd(-0.8, 0.8), side: -1, ph: 0, phT: 0, heat: 0, loose: 0, ramT: -9, ramK: 0, touchT: -9, stuckT: 0, backT: 0, far: 0, seenT: RP.G.time, spun: 0 };
    man(v, 'sentry', true, 'corsa'); man(v, o.gunner || 'enforcer', false, o.weapon || 'vespa');
    where(v.pos, null, _w); v._ri = _w.i; v._rs = _w.s; v._rn = _w.n; v._rh = _w.h; v._rt = RP.G.time; v._rv = v.v; return v;
  }
  var _fr = new T.Frustum(), _m = new T.Matrix4();
  function inView(x, y, z) {
    var c = RP.R.camera, d = Math.hypot(c.position.x - x, c.position.y - y, c.position.z - z); if (d < 16) return true; if (d > 240) return false;
    _fr.setFromProjectionMatrix(_m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); if (!_fr.containsPoint(_a.set(x, y + 0.8, z))) return false;
    return W.los(c.position.x, c.position.y, c.position.z, x, y + 1.2, z);
  }
  // somewhere on the road that many metres behind you (further, if it must be) where no car stands, and none can be seen to appear
  function behindYou(gap, but) {
    var best = null;
    for (var k = 0; k < 2 && best == null; k++) for (var d = gap; d < gap + 100; d += 8) {
      var s = PL.s - PL.dir * d * (k ? -1 : 1); if (s < RD.s0 + 4 || s > RD.s1 - 4) break;
      at(s, 0, _p); if (V.list.some(function (o) { return o !== but && !o.gone && Math.hypot(o.pos.x - _p.x, o.pos.z - _p.z) < 7.5 && Math.abs(o.pos.y - _p.y) < 4; })) continue;
      if (best == null) best = s; if (!inView(_p.x, _p.y, _p.z)) return s;
    }
    return best;
  }
  // one more of them, that many metres behind you
  PU.send = function (behind) {
    if (!road() || !RP.G.player) return null; _last = -1; survey(0);
    var s = behindYou(behind); if (s == null) s = M.clamp(PL.s - PL.dir * behind, RD.s0 + 4, RD.s1 - 4);
    var dir = s <= PL.s ? 1 : -1, late = D.lost > 1 || RP.Alert.level >= 4 && D.sent > 1;
    return saloon(s, { dir: dir, speed: Math.min((dir > 0 ? RD.up : RD.down)[idx(s)], Math.max(9, PL.v * dir + 3)), gunner: late ? 'elite' : 'enforcer', weapon: late ? 'tern' : 'vespa' });
  };
  // keeps `want` of them after you while you drive (missions.js calls it each step)
  PU.direct = function (dt, want) {
    var p = RP.G.player, car = p && p.vehicle; if (!p || !road()) return; survey(dt); tidy(dt);
    if (!car || car.dead || car.ty.water || !p.alive || PU.cars().length >= want) return;
    if ((D.next -= dt) > 0) return;
    if (!PU.send(D.sent ? rnd(48, 66) : 36)) { D.next = 1.5; return; }
    D.sent++; D.next = PU.cars().length < want ? rnd(4, 7) : rng(TN.again[level()]);
    radio(D.sent === 1 ? 'They are on the coast road, heading east!' : D.lost ? 'We have lost a car. Sending the next one.' : 'Second car, close up on them!');
  };
  function radio(line) { if (RP.G.time - D.line < 5) return; D.line = RP.G.time; RP.Audio.radio(); RP.emit('sub', 'Radio: ' + line, 3); }
  // wrecks, empty cars and men on foot left well behind are gone once nobody can see them
  function tidy(dt) {
    if ((D.tidy -= dt) > 0) return; D.tidy = 1.1; var p = RP.G.player;
    V.list.slice().forEach(function (v) {
      if (!v.ai || v.crew || v.driver || v.ai.post) return; var d = v.pos.distanceTo(p.pos); if (d < 170 || inView(v.pos.x, v.pos.y, v.pos.z)) return;
      (v.men || []).forEach(away); v.men = null; V.remove(v);
    });
    RP.G.guards.slice().forEach(function (g) { if (g.fromCar && !g.seat && g.pos.distanceTo(p.pos) > 150 && !inView(g.pos.x, g.pos.y, g.pos.z)) away(g); });
  }
  function away(g) {
    RP.AI.release(g); g.alive = false; g.ghost = true; g.actor.dispose(); RP.Rag.list = RP.Rag.list.filter(function (r) { return r.actor !== g.actor; });
    [RP.G.guards, RP.G.ents].forEach(function (l) { var i = l.indexOf(g); if (i >= 0) l.splice(i, 1); });
  }

  // ==================================================================================== driving
  var HELP = { grip: 1, accel: 1, brake: 1, top: 1 };
  // toward the place n metres right of the road's middle, at `want` metres a second along it.
  // o: cut, how fast it may change its place across the road; look, how far ahead it steers at; brave, bends taken faster; touch, it means to hit
  // you; push, all it has got
  function go(v, q, dt, n, want, o) {
    var dir = q.dir, sp = Math.abs(v.v), late = o && o.push || gapTo(v) > TN.late.d && q.role === 'tail', r = room(v._rs + dir * 3), f = room(v._rs + dir * (7 + sp * 0.5)), H = TN.help;
    HELP.grip = late ? TN.late.grip : H.grip; HELP.brake = H.brake; HELP.accel = late ? TN.late.accel : H.accel; HELP.top = late ? TN.late.top : H.top;
    var w = round(v, q, M.clamp(n, -Math.min(r[0], f[0]), Math.min(r[1], f[1])), want, o && o.touch); want = w.want;
    q.n = M.approach(q.n, w.n, o && o.cut || 3.6, dt);
    want = Math.min(want, (dir > 0 ? RD.up : RD.down)[idx(v._rs + dir * 2.5)] * (o && o.brave || 1));
    at(v._rs + dir * (o && o.look || 5.5 + sp * 0.42), q.n, _p);
    var dx = _p.x - v.pos.x, dz = _p.z - v.pos.z, L = Math.hypot(dx, dz), err = M.wrap(Math.atan2(dx, dz) - v.yaw), st, thr, hb = false;
    // held up by something, or facing the wrong way with no room to come round: back off with the wheel over
    q.stuckT = want > 4 && sp < 0.9 ? q.stuckT + dt : Math.max(0, q.stuckT - dt * 2);
    if (q.stuckT > 0.7 || (Math.abs(err) > 1.9 && sp < 2.5 && v.wall)) { q.backT = 1.15; q.stuckT = 0; }
    if (q.backT > 0) { q.backT -= dt; V.drive(v, dt, -0.9, -M.clamp(err * 2, -1, 1), false, HELP); V.hitPeople(v); return; }
    if (Math.abs(err) > 1.4) { st = Math.sign(err); thr = sp < 7 ? 0.6 : -0.6; hb = sp > 7; }   // (round it goes)
    else {
      st = M.clamp(Math.atan(2 * v.ty.wb * Math.sin(err) / Math.max(4, L)) / M.lerp(0.62, 0.11, M.clamp(sp / (v.ty.top * HELP.top), 0, 1)), -1, 1);
      thr = v.v < want - 0.3 ? M.clamp((want - v.v) / 2.5, 0.2, 1) : v.v > want + 0.6 ? -M.clamp((v.v - want) / 5, 0.12, 1) : 0.12;
    }
    V.drive(v, dt, thr, st, hb, HELP); V.hitPeople(v);
  }
  // what stands or comes in its way: past it on the side with room, or slower until there is
  var _r = { n: 0, want: 0 };
  function round(v, q, n, want, touch) {
    var dir = q.dir, sp = Math.max(0, v._rv * dir), mine = RP.G.player.vehicle, i, o; q.block = 99;
    for (i = 0; i < V.list.length; i++) {
      o = V.list[i]; if (o === v || o.gone || o.fly || o.ty.water || o._rs == null || (o === mine && (touch || q.role !== 'tail'))) continue;
      var a = Math.abs(M.wrap(o.yaw - o._rh)), wide = Math.abs(Math.sin(a)) * o.ty.len / 2 + Math.abs(Math.cos(a)) * o.ty.wid / 2, deep = Math.abs(Math.cos(a)) * o.ty.len / 2 + Math.abs(Math.sin(a)) * o.ty.wid / 2;
      var d = dir * (o._rs - v._rs) - deep - v.ty.len / 2, ov = dir * o._rv, close = sp - ov; if (d < -4 || d > 8 + sp * 1.7 || Math.abs(o.pos.y - v.pos.y) > 4) continue;
      if (close < 0.4 && d > 3) continue; var t = d / Math.max(1, close); if (t > 2.8) continue;
      var need = wide + v.ty.wid / 2 + 0.3; if (Math.abs(q.n - o._rn) < need && Math.abs(n - o._rn) < need || Math.abs(n - o._rn) < need) {
        q.block = Math.min(q.block, d); if (o === mine) { if (d < 3) want = Math.min(want, ov + Math.max(-4, (d - 3) * 1.5)); continue; }
        var r = room(o._rs), l = o._rn - need, h = o._rn + need, okl = l > -r[0] - 0.15, okh = h < r[1] + 0.15, to = okl && okh ? (Math.abs(l - v._rn) < Math.abs(h - v._rn) ? l : h) : okl ? l : okh ? h : null;
        if (to == null) want = Math.min(want, Math.max(o.driver || o.crew || o.traffic ? 0 : 5.5, ov + (d - 2.5) * 0.9)); else n = to;   // (a wreck, or a car left standing, is shouldered aside)
      }
      if (Math.abs(v._rn - o._rn) < need - 0.25 && d < 5 + close * 0.6) want = Math.min(want, Math.max(o.driver || o.crew || o.traffic ? 1.5 : 5.5, ov + Math.max(0, d - 1) * 1.6));   // not clear of it yet
    }
    _r.n = n; _r.want = want; return _r;
  }

  // ------------------------------------------------------------------ what it is about
  function role(q, name, len) { q.role = name; q.t = 0; q.ph = 0; q.lev = 0; q.phT = 0; q.len = len || 0; q.t0 = RP.G.time; }
  function stopped(p) { return !p.vehicle || p.vehicle.ty.water ? true : PL.still > 2.6; }
  var _o = {};
  function opt(cut, look, brave, touch, push) { _o.cut = cut; _o.look = look; _o.brave = brave; _o.touch = touch; _o.push = push; return _o; }
  var DO = {
    tail: function (v, q, p, dt) {
      if (stopped(p)) { role(q, 'halt'); return DO.halt(v, q, p, dt); }
      q.dir = PL.dir; var g = gapTo(v), k = Math.max(0, D.rank.indexOf(v)), vP = PL.v * PL.dir, back = TN.gap[Math.min(2, k)], n = PL.n * 0.5 + q.off * (k ? 1.6 : 1), want = vP + M.clamp(0.55 * (g - back), -10, 16);
      if (g < 1) { n = PL.n + (PL.n > 0 ? -1 : 1) * 2.5; want = vP - (Math.abs(v._rn - PL.n) > 1.9 ? 6 : 1); if (g < -4.6 && vP < 6) want = 4; }   // past you, or level: out of your way first, then lets you by
      go(v, q, dt, n, Math.max(want, 3), opt(g > 25 ? 4.5 : 2.6, 0, g > 40 ? 1.12 : 1));
      // his go
      if (!D.turn && D.rest <= 0 && RP.RoadBlock.ahead() > 120 && PL.rode > TN.start && k < 2 && g < (k ? 40 : 30) && g > 1 && vP > 8 && v.hp > v.full * 0.12) attack(v, q);
    },
    // level with you, then into you
    side: function (v, q, p, dt) {
      if (!p.vehicle) return role(q, 'tail');   // (you have jumped, or been thrown, out of it meanwhile)
      var ds = PL.dir * (v._rs - PL.s), vP = PL.v * PL.dir, len = (v.ty.len + p.vehicle.ty.len) / 2; if (q.t > (q.ph ? q.len : 8) || vP < 6 || ds > 30 || ds < -60 || q.block < 26) return role(q, 'tail');
      var lat = TN.beside, off = PL.dir * (v._rn - PL.n) * q.side, near = Math.abs(ds) < 2.9 && off > 1.5 && off < 3.6; q.phT += dt;
      if (q.ph === 0) { if (near) { if (!q.lev) { q.lev = 1; q.t = 0; } q.ph = 1; q.phT = 0; q.hold = q.side < 0 ? rnd(1.3, 2.5) : rnd(0.7, 1.4); } }
      else if (q.ph === 1) { if (Math.abs(ds) > 7) q.ph = 0; else if (q.phT > q.hold && near) { q.ph = 2; q.phT = 0; say(v.crew[0], 'ram'); } }
      else if (q.ph === 2) { lat = TN.swing; if (q.phT > 0.36) { q.ph = 3; q.phT = 0; q.touchT = -9; } }
      else { lat = TN.into; if (q.phT > 0.75 || RP.G.time - q.touchT < 0.1 && q.phT > 0.2) { q.ph = 1; q.phT = 0; q.hold = rnd(1, 2.2); } }
      var want = vP + M.clamp(1.15 * (0.4 - ds), -9, 11); if (ds < -len && off < 1.9) want = Math.min(want, vP + 1.5);   // (out of your lane first)
      go(v, q, dt, PL.n + PL.dir * q.side * lat, want, opt(q.ph === 3 ? 9 : q.ph === 2 ? 5 : 4, q.ph >= 2 ? 4.5 + v.v * 0.25 : 5 + v.v * 0.36, 1.18, true, ds < -1));
    },
    // past you, and in front of you
    front: function (v, q, p, dt) {
      if (!p.vehicle) return role(q, 'tail');
      var ds = PL.dir * (v._rs - PL.s), vP = PL.v * PL.dir, len = (v.ty.len + p.vehicle.ty.len) / 2, to = len + q.lead; if (q.t > q.len || vP < 6 || ds > 45 || ds < -60 || (ds < len + 1 && q.ph === 1 && q.t > 3)) return role(q, 'tail');
      if (q.ph === 0 && ds > len + 2.5) { q.ph = 1; q.t = Math.min(q.t, q.len - 5); }
      if (q.ph === 0 && q.block < 20) return role(q, 'tail');
      var off = PL.dir * (v._rn - PL.n) * q.side, want = vP + (q.ph ? M.clamp(0.7 * (to - ds), -7, 9) : M.clamp(0.9 * (to - ds), 3.5, 11)); if (ds < -len && off < 1.9) want = Math.min(want, vP + 1.5);
      go(v, q, dt, q.ph ? PL.n + Math.sin(RP.G.time * 1.1 + q.off * 9) * 0.7 : PL.n + PL.dir * q.side * (TN.beside + 0.15), want, opt(q.ph ? 2.2 : 4, 0, 1.2, true, !q.ph));
    },
    bump: function (v, q, p, dt) {
      var g = gapTo(v), vP = PL.v * PL.dir, hit = q.touchT > q.t0; if (q.t > 3.4 || vP < 6 || (hit && RP.G.time - q.touchT > 0.25)) return role(q, 'tail');
      go(v, q, dt, PL.n + q.off * 0.6, g > 0 ? vP + 6.5 : vP + 3, opt(5, 5 + v.v * 0.34, 1.18, true, true));
    },
    spin: function (v, q, p, dt) {
      HELP.grip = 0.7; HELP.brake = HELP.accel = HELP.top = 1; V.drive(v, dt, 0, q.wst, true, HELP); V.hitPeople(v); if (q.t > q.len && Math.abs(v.v) < 9 || q.t > 3) { q.n = v._rn; role(q, 'tail'); }
    },
    // his foot still on the pedal for a moment, the wheel going where it will
    wild: function (v, q, p, dt) {
      if (q.honk > 0 && (q.hornT = (q.hornT || 0) - dt) <= 0) { q.honk--; q.hornT = 0.95; RP.Audio.horn(v.pos, 0.9, false, v.type); }
      HELP.grip = HELP.brake = HELP.accel = HELP.top = 1; V.drive(v, dt, q.t < 0.6 ? 0.5 : 0, q.wst * Math.min(1, q.t * 2.2), false, HELP); V.hitPeople(v); var sp = Math.abs(v.v);
      if (v.hit > 7 && sp + v.hit > 11) return V.kill(v, 'crash');
      if (q.t > 2.6 && sp > 11) return V.kill(v, 'crash');
      if (sp < 3 && q.t > 0.8) { if (v.crew.length) { role(q, 'halt'); q.now = true; } else done(v); }
    },
    // short of you, across the road, and out
    halt: function (v, q, p, dt) {
      var k = Math.max(0, D.rank.indexOf(v)), to = PL.s - v._rs, rem = Math.abs(to) - (p.vehicle ? 11 : 14) - k * 6.5, sp = Math.abs(v.v);
      if (!stopped(p) && !q.now) return role(q, 'tail');
      if (Math.abs(to) > 2) q.dir = to > 0 ? 1 : -1; if (q.now) rem = 0;
      if (rem < 4 && sp > 6 && !q.wst2) q.wst2 = v._rn * q.dir > 0 ? 1 : -1;
      if (rem < 4 && q.wst2) { V.drive(v, dt, sp > 9 ? -0.6 : 0, q.wst2, true); V.hitPeople(v); } else if (rem <= 0.5) { V.drive(v, dt, sp > 0.6 ? -1 : 0, 0, sp < 3); V.hitPeople(v); }
      else go(v, q, dt, k % 2 ? -1.4 : 1.2, Math.min(27, Math.sqrt(2 * 6.5 * rem) + 0.6), opt(3, 0, 1));
      q.lag = sp < 0.8 ? (q.lag || 0) + dt : 0;
      if (q.lag > (rem < 6 ? 0.12 : 1.6) || rem < -8 && sp < 2) { role(q, 'leave'); say(v.crew[0], 'out'); v.crew.forEach(function (g, i) { g.seat.wait = i * 0.28; }); }
    },
    leave: function (v, q, p, dt) {   // (one door for two: one after the other)
      V.drive(v, dt, 0, 0, true); v.crew.slice().forEach(function (g) { var s = g.seat; if (s.wait > 0) { s.wait -= dt; return; } if (s.lean > 0.05) return;
      var w = door(v, s.side) ? s.side : door(v, -s.side) ? -s.side : s.side, T0 = RP.G.time; q.gate = q.gate || {}; if (q.gate[w] > T0) return; q.gate[w] = T0 + 0.8; onFoot(g, w); });
      if (!v.crew || !v.crew.length) done(v, true); }
  };
  // is that lane beside you free for the next few seconds? (traffic coming the other way, or in the way)
  function open(side) {
    var n = PL.n + PL.dir * side * TN.beside; return !V.list.some(function (o) {
      if (o.gone || o.fly || o.ty.water || o.crew || o === RP.G.player.vehicle || o._rs == null || Math.abs(o._rn - n) > 1.9) return false; var d = PL.dir * (o._rs - PL.s); return d > -12 && d < (o._rv * PL.dir < 2 ? 85 : 40) && Math.abs(o.pos.y - RP.G.player.pos.y) < 6;
    });
  }
  function attack(v, q) {
    var a = room(PL.s + PL.dir * 14), b = room(PL.s + PL.dir * 30), lo = -Math.min(a[0], b[0]), hi = Math.min(a[1], b[1]), left = PL.dir > 0 ? PL.n - TN.beside > lo : PL.n + TN.beside < hi, right = PL.dir > 0 ? PL.n + TN.beside < hi : PL.n - TN.beside > lo, r = Math.random(), gun = v.crew.length > 1, l0 = left, r0 = right; left = left && open(-1); right = right && open(1);
    if ((l0 || r0) && !left && !right) { D.rest = 0.7; return; }   // (not now)
    var side = left && right ? (Math.random() < (gun ? 0.68 : 0.5) ? -1 : 1) : left ? -1 : right ? 1 : 0, n = q.went || ''; q.side = side || 1;
    if (!side || r < 0.1 && n !== 'bump') role(q, 'bump', 3.4);
    else if (gun && r < (n === 'front' ? 0.3 : 0.55)) { role(q, 'front', rnd(8, 11)); q.lead = rnd(8, 13); say(v.crew[0], 'front'); }
    else { role(q, 'side', rng(TN.go)); say(v.crew[v.crew.length - 1], 'side'); }
    q.went = q.role; D.turn = v; D.t0 = RP.G.time;
  }

  // called by V.update for every car with a crew
  PU.step = function (v, dt) {
    var q = v.ai, p = RP.G.player; if (!p || !road()) { V.drive(v, dt, 0, 0, true); v.hit = 0; return; }
    survey(dt); q.t += dt; v.hit = 0;
    // its speed across the road before this step (towards the sea): what it brings into a wall
    var lx = -Math.cos(v._rh), lz = Math.sin(v._rh), out = v._vx * lx + v._vz * lz, x = v._vx, z = v._vz;
    (DO[q.role] || DO.tail)(v, q, p, dt); if (!v.crew || v.dead) { v.hit = 0; return; }
    if (v.hit > 3) RP.Audio.crash(v.pos, v.hit * 0.11);
    walled(v, q, out, x, z); if (!v.crew || v.dead) { v.hit = 0; return; } v.hit = 0;
    if (q.loose > 0) q.loose = Math.max(0, q.loose - dt * 0.12);
    lag(v, q, p, dt);
    v.men.slice().forEach(function (g) { if (!g.seat) return; place(g); if (g.alive) alive(v, q, g, p, dt); });
  };
  // against the wall: harmless enough, unless you put it there, or nobody holds the wheel
  function walled(v, q, out, x, z) {
    var now = RP.G.time, yours = now - q.ramT < 0.6, w = v.wall; if (!(w || v.hit > 2.5) || !(yours || q.role === 'wild')) return;
    if (w && w.kind === 'parapet' && Math.abs(out) > 3.4) {   // over it, if there is a drop behind
      var d = Math.sign(out), lx = -Math.cos(v._rh) * d, lz = Math.sin(v._rh) * d, on = x * Math.sin(v._rh) + z * Math.cos(v._rh), far = Math.max(6.8, Math.abs(out) * 1.1);   // (the bank slopes for some metres first: it has to clear that)
      if (W.ground(v.pos.x + lx * 7.5, v.pos.z + lz * 7.5, v.pos.y + 1).y < v.pos.y - 3.5) { if (yours) v.by = RP.G.player; return V.fling(v, Math.sin(v._rh) * on * 0.85 + lx * far, 4.4, Math.cos(v._rh) * on * 0.85 + lz * far); }
    }
    if (now - (q.crushT || -9) < 0.9) return; q.crushT = now;
    V.harm(v, 16 + 4.5 * Math.min(6, q.ramK), yours ? RP.G.player : v.by); RP.FX.sparks(v.pos.x, v.pos.y + 0.6, v.pos.z, 0, 0.6, 0, 22); RP.Audio.crash(v.pos, 1);
    if (!v.dead && v.crew && q.role !== 'wild' && (q.ramK > 3.2 || Math.random() < 0.5)) spinOut(v, q);
  }
  function spinOut(v, q) { role(q, 'spin', rnd(1, 1.7)); q.wst = Math.random() < 0.5 ? -1 : 1; v.kw = M.clamp(v.kw + q.wst * 2.2, -2.8, 2.8); q.loose = 0; q.spun++; say(v.crew[0], 'hit'); }
  // knocked together with your car (V's knock): rel, how fast you met
  PU.rammed = function (v, mine, rel) {
    var q = v.ai, now = RP.G.time; if (!q || !v.crew) return; q.touchT = now; if (rel < 1.6) return;
    var dx = v.pos.x - mine.pos.x, dz = v.pos.z - mine.pos.z, l = Math.hypot(dx, dz) || 1, a = ((mine._vx || 0) * dx + (mine._vz || 0) * dz) / l, b = -((v._vx || 0) * dx + (v._vz || 0) * dz) / l; if (a < b - 0.4) return;   // (it ran into you, not you into it)
    var tail = dx * Math.sin(v.yaw) + dz * Math.cos(v.yaw) > 1 && Math.abs(v.v) > 6;   // (from behind: its back steps out)
    if (now - q.ramT > 0.6) q.ramK = 0; q.ramT = now; q.ramK = Math.max(q.ramK, rel); q.loose += Math.max(0, rel - 1.4) * 0.15 + (tail ? 0.14 : 0); v.by = RP.G.player;
    if (q.loose > 1 && q.role !== 'spin' && q.role !== 'wild') spinOut(v, q);
  };
  // left far behind and out of sight: it turns up again not so far behind
  function lag(v, q, p, dt) {
    if (q.role !== 'tail' || !p.vehicle) return; var g = gapTo(v), L = TN.lost, d = Math.abs(PL.s - v._rs); if (d < L.out && Math.abs(v.v) > 3) { q.far = 0; return; }
    q.far = d > L.far ? L.t : q.far + dt; if (q.far < L.t || d < 30 || inView(v.pos.x, v.pos.y, v.pos.z)) return;
    var s = behindYou(g > 0 ? 48 : 60, v); if (s == null) return; at(s, 0, _p); q.far = 0; if (inView(_p.x, _p.y, _p.z)) return;
    q.dir = s <= PL.s ? 1 : -1; v.pos.set(_p.x, W.ground(_p.x, _p.z, _p.y + 1.2).y, _p.z); v.yaw = _p.h + (q.dir < 0 ? Math.PI : 0); v.slip = v.kx = v.kz = v.kw = v.steer = 0; v.v = Math.max(8, Math.min(PL.v * q.dir, (q.dir > 0 ? RD.up : RD.down)[idx(s)])); q.n = 0; v._ri = null; where(v.pos, null, _w); v._ri = _w.i; v._rs = _w.s; v._rn = _w.n; v._rh = _w.h;
  }

  // ==================================================================================== the men in it
  function alive(v, q, g, p, dt) {
    var s = g.seat, now = RP.G.time; g.speed = 0; g.supp = Math.max(0, g.supp - 0.6 * dt); g.fireCd -= dt; s.hurt = Math.max(0, (s.hurt || 0) - dt);
    if ((g.think -= dt) <= 0) { g.think = 0.18; var c = p.actor.chest(_a); g.sees = p.alive && c.distanceTo(v.pos) < 95 && W.los(v.pos.x, v.pos.y + 1.2, v.pos.z, c.x, c.y, c.z); if (g.sees) { q.seenT = now; if (RP.Alert.enabled) RP.Alert.seen(p.pos); } }
    var dx = p.pos.x - v.pos.x, dz = p.pos.z - v.pos.z, rel = M.wrap(Math.atan2(dx, dz) - v.yaw); s.rel = rel; s.dist = Math.hypot(dx, dz);
    if (!s.drive) gunner(v, q, g, p, dt, rel, s.dist);
  }
  // Out of the right-hand window he covers what is ahead, to the right and behind (r: 0 ahead, less than nothing to the right). He is
  // out a moment before his first round, and sits back in now and then, to load, or when rounds come close
  function gunner(v, q, g, p, dt, rel, d) {
    var s = g.seat, F = TN.gun, now = RP.G.time, r = rel > 2.9 ? rel - 6.283 : rel, back = r < -1.95;
    if (g.reloadT > 0 && (g.reloadT -= dt) <= 0) { g.reloadT = 0; g.mag = g.def.mag; }
    var want = r < 0.42 && g.sees && d < F.to && p.alive && PL.rode + (p.vehicle ? 0 : 9) > TN.start && !(s.duckT > now) && !(g.reloadT > 0) && (q.role === 'tail' || q.role === 'side' || q.role === 'front' || q.role === 'bump');
    if (g.supp > 0.85 || s.hurt > 0) { s.duckT = Math.max(s.duckT, now + rnd(0.7, 1.4)); g.supp = 0.4; want = false; }
    if (back !== s.back) { if (s.lean < 0.06) s.back = back; else want = false; }                        // (turns round inside)
    if (Math.sin(v.pitch || 0) > 0.6 || Math.abs(v.kw) > 1.2) want = false;
    s.lean = M.approach(s.lean, want ? 1 : 0, 1 / (want ? 0.42 : 0.3), dt); s.shown = s.lean >= 1 ? s.shown + dt : 0;
    q.heat = M.clamp(q.heat + (s.shown > 0 && g.sees ? F.heat * RP.diff().acc : -0.3) * dt, 0, 1);
    if (s.shown > s.spell && !(s.burst > 0)) { s.duckT = now + rng(F.rest); s.spell = rng(F.out); return; }
    if (s.shown < 0.25 || g.fireCd > 0) return;
    if (!(s.burst > 0)) { if (D.guns >= F.at) { g.fireCd = 0.2; return; } s.burst = Math.round(rng(F.burst)); D.guns++; }
    shoot(v, q, g, p, d); s.burst--; if (--g.mag <= 0) { s.burst = 0; g.reloadT = 1.8; s.duckT = now + 1.9; say(g, 'reload'); }
    g.fireCd = s.burst > 0 ? 60 / g.def.rpm : rng(F.pause) * F.pace[level()];
  }
  function shoot(v, q, g, p, d) {
    var s = g.seat, F = TN.gun, car = p.vehicle, c = Math.cos(v.yaw), sn = Math.sin(v.yaw), lx = -1.02, lz = s.back ? -0.45 : 0.02, eye = new T.Vector3(v.pos.x + lx * c + lz * sn, v.pos.y + 1.36, v.pos.z - lx * sn + lz * c), to = _b;
    // on target more and more of the time once he has you, less the further you are
    var k = M.clamp((q.heat - 0.28) / 0.72, 0, 1), pk = F.hit * RP.diff().acc * (0.25 + 0.75 * k) * (k > 0 ? 1 : 0) * (d < F.best ? 1 : M.clamp(1 - (d - F.best) / (F.to - F.best) * 0.75, 0.2, 1));
    if (Math.random() < pk) {
      if (car && Math.random() > F.head) { var a = rnd(-0.4, 0.4) * car.ty.len, y = car.yaw; to.set(car.pos.x + Math.sin(y) * a, car.pos.y + rnd(0.35, 0.68), car.pos.z + Math.cos(y) * a); } else p.actor.chest(to);
    } else {   // past you: beside, short of you into the road, or over your head
      p.actor.chest(to); var b = Math.atan2(to.x - eye.x, to.z - eye.z), w = rnd(1, 2.3) * (Math.random() < 0.5 ? -1 : 1); to.x += Math.cos(b) * w; to.z -= Math.sin(b) * w; to.y += rnd(-0.9, 1);
    }
    var dir = to.clone().sub(eye).normalize(), mz = g.model ? g.model.userData.muzzle.getWorldPosition(new T.Vector3()) : eye.clone(); if (mz.distanceToSquared(eye) > 4) mz.copy(eye).addScaledVector(dir, 0.6);
    RP.Combat.fire(g, eye, dir, g.def, { spread: 0.2, dmgMul: F.dmg[level()], muzzle: mz }); RP.FX.muzzle(mz, dir, false); RP.Audio.shot(g.def.snd, mz.clone(), { by: g }); g.actor.playUpper('fire', { fade: 0.03, speed: 1.3 });
  }

  // ------------------------------------------------------------------ wounds
  // (AI.damage hands over anything that hits a man in a seat)
  PU.hurt = function (g, amt, info) {
    if (!g.alive) return; var s = g.seat, v = s.v, his = !!info.from && info.from.team === 'player'; if (his) v.by = info.from;
    if (g.armour > 0 && info.region === 'torso') { var ab = Math.min(g.armour, amt * 0.5); g.armour -= ab; amt -= ab; }
    g.hp -= amt; if (info.dir) g.actor.flinch(-info.dir.x, -info.dir.z, Math.min(1.2, amt / 30)); if (g.hp <= 0) return die(g, info);
    RP.Audio.hurt(g); g.fireCd = Math.max(g.fireCd, 0.35); s.burst = 0; if (!s.drive && amt > 8) s.hurt = 0.5; if (s.drive && v.crew && v.ai.role !== 'wild') v.kw += rnd(-0.7, 0.7);   // (he jerks the wheel)
  };
  // dead: leaning out he drops from the window onto the road; inside he slumps where he sits
  function die(g, info) {
    var s = g.seat, v = s.v, p = RP.G.player; info = info || {};
    if (s.lean > 0.35 && !v.fly) {
      var c = Math.cos(v.yaw), sn = Math.sin(v.yaw), a = g.actor; unseat(g); a.airborne = false; a._vel = new T.Vector3(v._vx || 0, 0.4, v._vz || 0);
      RP.Rag.start(a, new T.Vector3(-c * 2.1, 0.9, sn * 2.1), info.point || null, { dead: true, from: v.box }); RP.AI.kill(g, info);
    } else {
      RP.AI.release(g); g.hp = 0; g.alive = false; g.state = 'dead'; g.found = true; g.downAt = RP.G.time; s.lean = 0; s.burst = 0; if (g.model) g.model.visible = false; if (v.crew) v.crew = v.crew.filter(function (o) { return o !== g; });
      RP.emit('guardDown', g, info); if (info.from && info.from === p) { p.kills++; RP.Alert.event('kill', g); }
    }
    if (s.drive && v.crew && !v.dead && !v.fly) { var q = v.ai; role(q, 'wild'); q.wst = (Math.random() < 0.5 ? -1 : 1) * rnd(0.12, 0.42); q.honk = 4; q.hornT = 0.25; if (v.crew[0]) say(v.crew[0], 'hit'); }
    else if (v.crew && !v.crew.length && !v.dead) { if (Math.abs(v.v) < 3) done(v); }
  }
  function unseat(g) {
    var v = g.seat.v; g.seat = null; g.vehicle = null; if (v.men) v.men = v.men.filter(function (o) { return o !== g; }); if (v.crew) v.crew = v.crew.filter(function (o) { return o !== g; });
  }
  // nobody drives it any more
  function done(v, out) { v.crew = null; if (v.ai) v.ai.out = true; v.box.see = false; if (D.turn === v) endTurn(); }
  // out by that door, and from then on he is on his own feet beside it (seen climbing out meanwhile: Aboard). Out of a car that
  // still rolls he throws himself clear, and picks himself up
  function onFoot(g, way) {
    var s = g.seat, v = s.v, sd = way || s.side, d = door(v, sd) || door(v, sd = -sd), a = g.actor, p = RP.G.player, sp = Math.abs(v.v);
    if (!d) { d = { x: v.pos.x - Math.sin(v.yaw) * 3, y: v.pos.y, z: v.pos.z - Math.cos(v.yaw) * 3 }; sd = 0; }
    unseat(g); g.pos.set(d.x, d.y, d.z); g.ppos = null; g.yaw = Math.atan2(p.pos.x - d.x, p.pos.z - d.z); if (g.model) g.model.visible = true;
    g.post.x = d.x; g.post.z = d.z; g.state = 'idle'; g.act = null; g.think = 0; RP.AI.alertGuard(g, p.pos, true);
    if (sd && sp > 2.5 && a.lodLevel < 2) {
      RP.Aboard.swing(v, sd, true); a.airborne = false; a._vel = new T.Vector3(Math.sin(v.yaw) * v.v * 0.8, 0, Math.cos(v.yaw) * v.v * 0.8); RP.Rag.start(a, new T.Vector3(sd * Math.cos(v.yaw) * 2.8, 1.4, -sd * Math.sin(v.yaw) * 2.8), null, { from: v.box }); g.down = true; g.downT = 1 + Math.random() * 0.6;
    } else if (sd) g.outT = RP.Aboard.leave(a, v, sd, g, { keep: true, gun: !s.drive, seat: s.side });
    else { a.airborne = false; a.root.rotation.set(0, g.yaw, 0); a.stopFull(0.2); }
  }
  var door = RP.Aboard.place;
  // the car is done for (V.kill, V.fling). Going slowly, they jump out and leave it to burn; at speed it goes over
  PU.lost = function (v, how) {
    var q = v.ai, men = (v.crew || []).slice(), by = v.by; D.lost++; D.next = Math.max(D.next, rng(TN.again[level()])); if (D.turn === v) endTurn();
    if (how === 'blast') return;   // (V.blow is next: burnt)
    if (how !== 'edge' && how !== 'crash' && Math.abs(v.v) < 9 && men.length) { v.fuse = 4.6; men.forEach(function (g) { g.seat.lean = 0; onFoot(g); }); done(v); return; }
    men.forEach(function (g) { die(g, { from: by || null, car: true, dir: new T.Vector3(0, 1, 0) }); });
    if (how !== 'edge') { v.fuse = rnd(1.5, 2.6); if (Math.abs(v.v) > 7) V.roll(v, v.kw + v.steer + (Math.random() - 0.5) * 0.2 > 0 ? -1 : 1, Math.abs(v.v) > 20 ? 3 : Math.random() < 0.5 ? 1 : 2); }
    done(v);
  };
  // its tank has gone up: whoever was still in it
  PU.burnt = function (v) { (v.men || []).slice().forEach(function (g) { if (g.alive) { g.seat.lean = 0; die(g, { from: v.by || null, explosion: true }); } g.seat.hid = true; }); if (v.crew) done(v); };
  // you take a car with somebody dead in it: he is pulled out first
  PU.empty = function (v) { (v.men || []).slice().forEach(function (g) { var d = door(v, g.seat.side) || door(v, -g.seat.side), a = g.actor; if (!d || g.alive) return; unseat(g); a.airborne = false; a.root.position.set(d.x, d.y + 0.2, d.z); a._vel = new T.Vector3(); a.setVisible(true); RP.Rag.start(a, new T.Vector3(0, 0.4, 0), null, { dead: true }); }); v.men = null; };

  // ==================================================================================== drawn, each frame
  // In his seat, or out of the window from the hips up: tipped over the sill, legs still in the car. Everything goes by the car as it is
  // drawn (its slope, its lean, lying on its roof)
  var _q = new T.Quaternion(), _q1 = new T.Quaternion(), _q2 = new T.Quaternion(), _s = new T.Vector3(), AX = new T.Vector3(0, 0, 1), UP = new T.Vector3(0, 1, 0), fake = { vehicle: null, actor: null };
  // the legs of a man not at the wheel: feet on the floor in front of him, drawn in as he pushes himself up; turned round, he kneels on his seat
  function legs(v, a, sd, k, back) {
    var b = a.bones, se = v.ty.seat, w = v.g.matrixWorld;
    for (var i = 0; i < 2; i++) {
      var c = i ? 'r' : 'l', x = sd * (se[0] + 0.04 * k) + (back ? (i ? 0.1 : -0.1) : (i ? -0.11 : 0.11));
      if (back) { _a.set(x, se[1] - 0.02, se[2] + 0.2); _b.set(x, se[1] - 0.25, se[2] - 0.7); } else { _a.set(x, 0.29, se[2] + 0.76 - 0.26 * k); _b.set(x, se[1] + 0.9, se[2] + 0.8); }
      RP.Chars.ikPole(b['thigh_' + c], b['calf_' + c], b['foot_' + c], _a.applyMatrix4(w), _b.applyMatrix4(w), 1);
    }
  }
  PU.frame = function (g, dt) {
    var s = g.seat, v = s.v, a = g.actor, p = RP.G.player, show = v.lod !== 2 && !v.gone && !s.hid; a.setVisible(show); if (!show) return;
    var k = M.smooth(s.lean), se = v.ty.seat, hh = 0.63 * (a.height / 1.8) * 1.04, sd = s.side;
    v.g.updateMatrixWorld(true); v.g.matrixWorld.decompose(_c, _q, _s);
    s.turn = M.dampAngle(s.turn, s.drive ? 0 : s.back ? sd * 2.6 : sd * M.clamp(Math.abs(Math.min(0, s.rel || 0)) * 0.4, 0, 0.6) * k, 9, dt);
    _q1.setFromAxisAngle(AX, -sd * 0.58 * k); _q2.setFromAxisAngle(UP, s.turn); _q1.multiply(_q2);   // (over the sill, then round in the seat)
    _a.set(sd * (se[0] + 0.17 * k), se[1] + 0.25 * k, se[2] + (s.back ? -0.1 : 0.06) * k); _b.set(0, -hh, 0).applyQuaternion(_q1); _a.add(_b);
    a.root.quaternion.copy(_q).multiply(_q1); a.root.position.copy(_a).applyQuaternion(_q).add(_c);
    var hot = g.alive && p && !s.drive && k > 0.55, up = null, yaw = 0, pitch = 0;
    if (g.alive && p) {
      a.chest(_a); p.actor.chest(_b); yaw = M.wrap(Math.atan2(_b.x - _a.x, _b.z - _a.z) - a.root.rotation.y); pitch = M.clamp(Math.atan2(_b.y - _a.y, Math.max(0.5, Math.hypot(_b.x - _a.x, _b.z - _a.z))), -0.9, 0.9);
      if (!s.drive) up = hot ? 'aimIdle' : 'holdRifle';
    } else s.slump = M.damp(s.slump, 1, 5, dt);
    a.setUpper(up, 0.16); a.weaponAim = hot ? 1 : 0; a.weaponPitch = hot ? pitch : 0; a.reloadU = -1; a.airborne = true;
    a.drive({ speed: 0, dir: 0, strafe: 0, stealth: 0, sprint: 0, turnRate: 0, accel: 0 });
    if (g.alive) a.setAim(hot ? pitch : 0, hot ? M.clamp(yaw, -1.5, 1.5) : M.clamp(yaw, -1, 1) * (s.drive ? 0.45 : 0.6)); else a.setAim(-1.15 * s.slump, sd * 0.25 * s.slump);
    a.update(dt); if (a.lodLevel > 1 || a._acc) return;
    if (s.drive && g.alive) { fake.vehicle = v; fake.actor = a; V.pose(fake); } else legs(v, a, sd, k, s.back);
  };
})();
