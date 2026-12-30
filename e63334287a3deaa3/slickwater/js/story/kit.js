/*
 * What the missions are written with (RP.Story, short K): one small layer between the story and the rest of the game, so a
 * mission says "Pete follows the player badly" and only this file knows which calls that takes. Everything a mission puts into the
 * world goes through here and is taken out again by K.clear(mm).
 *
 *   K.at('garage') or K.at({x, z})        a place · K.near(place, r) is the player there · K.to(place) metres from the player
 *   K.spot('loan.desk', 'chinatown', f, r)  a spot in a room, or a stand-in on the sidewalk outside · K.curb(place) where to park
 *   K.car(mm, 'duchess', 'coupe', {x, z, yaw}, '#hex')     a car of the mission's, the same one when asked again (while it runs)
 *   K.in(v) the player is in it · K.sit(v) puts them in · K.off(v) metres away from it · K.speed()
 *   K.person(mm, 'nell', {x, z, yaw}, look)  somebody who can talk · K.guard(mm, name, {x, z}, opts) · K.up(mm, prefix) how many still stand
 *   K.along(mm, 'dov', dt, gap)  that person comes along with you on foot (call it every step)
 *   K.drive(mm, v, { to: fn or place, near: m, speed: m/s, wild: 0..1, trail: follow the way it went })   somebody drives it there, by the streets, until K.halt(v)
 *   K.say(mm, 'open', { do: {...}, then })   a scene of this mission; mm.said.open is true once it is over · K.bark(name)
 *   K.use(mm, id, place, label, hold, fn, when)   an E prompt · K.mark(mm, id, place, name) a second mark on the map · K.unmark
 *   K.wanted({ level, car, color, x, z, easy })   City Patrol gets a description · K.heat() · K.forget('car' | 'clothes' | 'face')
 *   K.who() 'mara' or 'jonah' · K.be('mara', place) switch · K.both(mm, on) may the player switch by themselves
 *   K.meter('Room', 0..1, warn) or K.meter(null) · K.lock(on) no moving for a moment · K.fade(fn) a cut · K.room('garage', fn) a cut to a room
 *
 *   K.shot({x,y,z}, {x,y,z} or fn, fov, drift) the story's own camera while K.lock(true) holds the player · K.shot(null)
 *   K.dark(0..1) lamps out, below 0 too bright · K.load(14) the player carries so many kilos · K.holds(mm, 'bag') something in their hands · a step with film: ['mara'] is a talk shown as in a film (still: true: only while you are held) · a step with plan: 'loud' is only for mm.plan === 'loud'
 *
 * WHAT IT ASKS OF THE OTHER PARTS (each is used when it's there; the plain stand-in here keeps the mission playable till then):
 *   RP.Police.report({ level, x, z, car: {kind, color}, clothes, easy }), .forget(what), .clear(), .level, .seen    (street life)
 *   RP.Switch.to(who, {x, z, yaw}), .allow(on)  and the event 'switched' (who)                                       (action)
 *   RP.HUD.meter(name, 0..1, warn), RP.HUD.fade(fn)                                                                  (screens)
 *   v.ctl = { throttle, steer, brake, hand } on a car that has no driver (v.ai left alone)                           (cars)
 *   player.load = kilos carried (slower, no climbing over about 10)                                                 (action)
 *   RP.Vehicles.paint(v, '#hex') · RP.Rooms.spot('loan.desk') -> {x, y, z, yaw} or null                              (cars, rooms)
 */
(function () {
  'use strict';
  var K = RP.Story = {}, T = RP.Talk, M = RP.M, G = RP.G;
  K.list = [];
  // a mission: K.mission({...}) is RP.missions.register with the tidying done for you (setup, clear and the voices)
  // Mercy. Whoever is caught or wrecks the car comes back to a chase that gives them a bit more room every time: City Patrol starts looking later,
  // from the third go with one unit fewer, and the car shrugs off more. K.tries(): how many times this step has been lost in a row.
  var lost = { id: '', step: -1, n: 0 };
  function count(mm, i) { if (lost.n && lost.id === mm.id && i <= lost.step && (mm.on || mm.retry)) return; if (lost.n) lost = { id: '', step: -1, n: 0 }; }   // (until the step you lost is behind you)
  RP.on('mission', function (id, what) { var mm = K.now; if (what !== 'fail' || !mm || mm.id !== id) return; lost = { id: id, step: mm.step, n: lost.id === id && lost.step === mm.step ? Math.min(4, lost.n + 1) : 1 }; });
  RP.on('mission', function (id, what) { var d = RP.missions.list[id]; if (what === 'done' && d && K.wantedOff) { K.wantedOff(); if (RP.Alert && RP.Alert.reset) RP.Alert.reset(); } });      // a job that's done is done: nobody goes on searching over its ending
  K.tries = function () { return lost.n; };
  K.vest = function () { var p = G.player; if (K.tries() && p) p.armour = Math.max(p.armour || 0, 35 * Math.min(2, K.tries())); };      // (lost it here once already: something under the coat)
  K.mission = function (o) {
    var set = o.setup, clr = o.clear;
    o.setup = function (mm) { mm.said = {}; mm.cars = {}; mm.men = {}; mm.uses = []; mm.marks = []; mm.t = 0; K.now = mm; T.ready(o.id); if (!mm.step && G.player && G.player.cur && G.player.cur !== 'fists' && RP.Player && RP.Player.equip) RP.Player.equip(G.player, 'fists', true); if (set) set(mm); pack(mm); };   // (nobody delivers soup with a pistol out)
    o.clear = function (mm) { if (clr) clr(mm || K.now); K.clear(mm || K.now); };
    // mm.retry: this step is the first of its run and not the mission's first, so the player comes from a checkpoint
    o.steps.forEach(function (s, i) {
      var f = s.enter, c0 = s.check, c, at = s.at, bad = s.fail, on = function (mm) { return !s.plan || mm && mm.plan === s.plan; };
      s.enter = function (mm) { if (!on(mm)) return; mm.retry = i > 0 && !mm.on; count(mm, i); mm.on = true; mm.stepT = mm.t; if (f) f(mm); };
      s.check = function (mm, dt) { return into && into.mm === mm ? false : c0(mm, dt); }; c = s.check;   // (not while the room they start in is still coming)
      if (!s.plan) return;                                                     // plan: 'loud' = a step of that way of doing it only; the others walk straight through it
      s.check = function (mm, dt) { return !on(mm) || c(mm, dt); }; if (at) s.at = function () { return on(K.now) ? typeof at === 'function' ? at() : at : null; }; if (bad) s.fail = function (mm) { return on(mm) ? bad(mm) : null; };
    });
    K.list.push(o.id); RP.missions.register(o); return o;
  };
  K.clear = function (mm) { K.wrong = false;
    if (!mm) return; var dw = mm.doors, d, dr; for (d in dw) { dr = RP.Rooms.all[d.split('.')[0]].parts[d.slice(d.indexOf('.') + 1)]; if (dr && dw[d]) { dr.want = 0; dr.lock(dw[d]); } } mm.doors = null; T.hush(); cut(); K.shot(null); K.dark(0); K.holds(mm, null); K.load(0); K.meter(null); K.lock(false); K.both(mm, false); K.wantedOff(); K.patrol(true); (mm.uses || []).forEach(RP.Use.del); (mm.marks || []).forEach(RP.Marks.del); (mm.uses || []).length = (mm.marks || []).length = 0;
    var me = car(), k; for (k in mm.cars) { var v = mm.cars[k]; if (v === me) { v.keep = false; v.left = G.time || 1; } else if (RP.Vehicles.list.indexOf(v) >= 0) RP.Vehicles.remove(v); } mm.cars = {};
    (mm.lots || []).forEach(function (l) { l.drop(); }); mm.lots = []; for (k in mm.heals) { var h = mm.heals[k]; if (h && !h.gone) { h.gone = true; if (h.g && h.g.parent) h.g.parent.remove(h.g); if (h.hl && h.hl.parent) h.hl.parent.remove(h.hl); } } mm.heals = null;
    unclothe(); for (k in mm.men) K.gone(mm, k); T.as = {}; drivers.length = 0; if (K.now === mm) K.now = null;
  };
  // ------------------------------------------------------------------ where
  function car() { var p = G.player; return p ? p.car || p.vehicle || null : null; }
  function here() { var v = car(); return v ? v.pos : G.player.pos; }
  K.at = function (p) { if (typeof p === 'function') p = p(); if (typeof p !== 'string') return p; var o = inRoom(p) || RP.PLACES[p]; if (!o) throw new Error('no place ' + p); return o; };
  K.to = function (p) { p = K.at(p); var h = here(); return Math.hypot(h.x - p.x, h.z - p.z); };
  // what my scenes call a place, and what the room calls it
  var SAME = { 'shop.clever': 'tailor.fitting', 'shop.tailor': 'tailor.seller', 'shop.loud': 'bodyshop.bar', 'shop.weld': 'bodyshop.welder', 'shop.quiet': 'hardware.rope', 'diner.nell': 'diner.counter', 'diner.jonah': 'diner.booth2', 'diner.odell': 'diner.till', 'diner.dov': 'diner.booth2', 'diner.door': 'diner.in', 'garage.jonah': 'garage.crew1', 'garage.dov': 'garage.crew0', 'garage.car': 'garage.mara', 'garage.seat': 'garage.odell', 'garage.door': 'garage.in', 'garage.duchess': 'garage.bay1' };
  // a spot inside a room (RP.Rooms), or, while there is no such room, f metres along and r metres right of the street in front of `base`
  // K.more: places my scenes add to a room, in its own metres [x (to the left as you walk in), y, z, yaw]. K.POINTS (points.js): the room's own, known before it has come in.
  K.more = {}; function inRoom(name) {
    var R = RP.Rooms, i = name.indexOf('.'), id = name.slice(0, i), n = name.slice(i + 1), r = i > 0 && R && R.all && R.all[id], q, a; if (!r || !r.at) return null; if (!K.POINTS || !K.POINTS[id]) return R.spot(name);
    q = r.points && r.points[n]; if (!q) { q = K.more[id] && K.more[id][n] || K.POINTS[id][n]; if (!q) return null; a = r.at(q[0], q[1], q[2]); q = { x: a.x, y: a.y, z: a.z, yaw: q[3] + r.yaw }; } return { x: q.x, y: q.y, z: q.z, yaw: q.yaw, room: q.kind === 'street' || /^(out|outside)$/.test(n) ? null : id };
  }
  K.spot = function (name, base, f, r) { var o = inRoom(name) || SAME[name] && inRoom(SAME[name]), q; if (!o && RP.Sets && RP.Sets.spot) { q = String(name).split('.'); o = RP.Sets.spot(q[0], q[1]); } if (o) return o; var c = K.curb(base), s = Math.sin(c.yaw), k = Math.cos(c.yaw); f = f || 0; r = r == null ? 4.5 : r; return { x: c.x + s * f - k * r, y: c.y, z: c.z + k * f + s * r, yaw: c.yaw + Math.PI / 2 }; };
  K.near = function (p, r) { return K.to(p) < r; };
  K.off = function (v) { return Math.hypot(here().x - v.pos.x, here().z - v.pos.z); };
  K.by = function (p, dx, dz) { p = K.at(p); return { x: p.x + dx, z: p.z + dz, yaw: p.yaw || 0 }; };
  // on from a past b: as far again as k says (1: at b)
  K.past = function (a, b, k) { return Object.assign({}, b, { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }); };
  // a parking place on the street nearest to p, on its right hand side
  K.curb = function (p, yaw) { p = K.at(p); var s = RP.Roads && RP.Roads.snap(p.x, p.z, yaw, null, p.y || 0); if (!s) return { x: p.x, z: p.z, yaw: yaw || 0 }; return { x: s.x, y: s.y, z: s.z, yaw: s.yaw }; };
  // the raised road along the East River, from its foot at South Street up to the park: metres along it (-1: not on it) and the way it goes there
  var RIVER = { from: { x: 1240, z: 6395 }, to: { x: 3016, z: 4226 }, P: null };
  // the kerb so many metres further on, on the way from here to a place (null when it's nearer than that)
  K.ahead = function (to, m) {
    var h = here(), g = K.at(to), r = RP.Roads.route(h.x, h.z, g.x, g.z, h.y || 0, g.y || 0), s = 0, P, i, l; if (!r || r.L < m + 60) return null; P = r.P;
    for (i = 0; i < P.length - 2; i += 2) { l = Math.hypot(P[i + 2] - P[i], P[i + 3] - P[i + 1]); if (s + l > m && l > 0.01) { var t = (m - s) / l; return K.curb({ x: P[i] + (P[i + 2] - P[i]) * t, y: h.y || 0, z: P[i + 1] + (P[i + 3] - P[i + 1]) * t }, Math.atan2(P[i + 2] - P[i], P[i + 3] - P[i + 1])); } s += l; } return null;
  };
  K.river = function (p) {
    if (!RIVER.P) { var r = RP.Roads.route(RIVER.from.x, RIVER.from.z, RIVER.to.x, RIVER.to.z, 3, 0); if (!r) return { s: -1, yaw: 0 }; RIVER.P = r.P; }
    var P = RIVER.P, s = 0, b = { s: -1, yaw: 0 }, bd = 40; p = p || (car() ? car().pos : here());
    for (var i = 0; i < P.length - 2; i += 2) { var dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], l = Math.hypot(dx, dz) || 1e-6, t = Math.max(0, Math.min(1, ((p.x - P[i]) * dx + (p.z - P[i + 1]) * dz) / l / l)), d = Math.hypot(P[i] + dx * t - p.x, P[i + 1] + dz * t - p.z); if (d < bd) { bd = d; b.s = s + l * t; b.yaw = Math.atan2(dx, dz); } s += l; } return b;
  };
  K.RIVER = RIVER;
  // K.wrong: back the way you came. No map sends anybody the wrong way down a one-way road (it would say to go on, 4 km, and round), so for one step (mission 12) the line on the
  // map, and whoever K.drive drives, goes back down it. Only while a mission says so
  K.wrong = false;
  function way(x, z, gx, gz, y0, y1) {
    var q = K.wrong && K.river({ x: x, z: z }); if (!q || q.s < 30 || K.river({ x: gx, z: gz }).s > 0) return RP.Roads.route(x, z, gx, gz, y0, y1);
    var rest = RP.Roads.route(1201, 6424, gx, gz, 0, 0), P = RIVER.P, s = 0, back = [], i; if (!rest) return null;
    for (i = 0; i < P.length - 2; i += 2) { if (s > q.s - 8) break; back.unshift(P[i], P[i + 1]); s += Math.hypot(P[i + 2] - P[i], P[i + 3] - P[i + 1]); }
    return { P: [x, z].concat(back, rest.P), L: q.s + rest.L, E: [] };
  }
  function mapToo() {
    var S = RP.Gps, find = S && S.find; if (!find || find.story) return;
    S.find = function (x0, z0, x1, z1, foot) {
      var a = K.wrong && !foot && K.river({ x: x0, z: z0 }).s > 30 && way(x0, z0, x1, z1, 7, 0); if (!a) return find.apply(S, arguments);
      for (var P = a.P, m = [0], i = 2; i < P.length; i += 2) m.push(m[m.length - 1] + Math.hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1])); return { P: P, S: m, L: m[m.length - 1], turns: [], to: { x: x1, z: z1 }, foot: false };
    }; S.find.story = true;
  }
  K.backWay = function (on) { K.wrong = !!on; mapToo(); if (RP.Gps && RP.Gps.again) RP.Gps.again(); };
  // ------------------------------------------------------------------ cars
  K.type = function (t) { var V = RP.Vehicles.TYPES; return V[t] ? t : V.city ? 'city' : Object.keys(V)[0]; };   // (a car that isn't built yet: something that drives)
  K.car = function (mm, id, type, at, color) {
    var v = mm.cars[id]; if (v && !v.dead && RP.Vehicles.list.indexOf(v) >= 0) return v; if (v && RP.Vehicles.list.indexOf(v) >= 0) RP.Vehicles.remove(v); at = K.at(at);
    room(at); (RP.Vehicles.list || []).slice().forEach(function (u) { if (u.mission === mm.id && u.left && !u.keep && !u.driver && u !== car() && Math.hypot(u.pos.x - at.x, u.pos.z - at.z) < 60) RP.Vehicles.remove(u); });   // (left at the last go: or two of the same stand side by side)
    v = mm.cars[id] = RP.Vehicles.spawn(K.type(type), at.x, at.z, at.yaw || 0, color, at.y); if (v) { v.mission = mm.id; v.keep = true; } return v;
  };
  // a story's car takes only part of every knock (v.tough: the share it shrugs off), so a mission is lost by wrecking it, not by city traffic.
  // tough 1: battered, never beaten
  // the car the two of them sat in is a wreck and the mission goes on: say that any other will do, and whoever came along gets into that one
  function wreck(mm, dt) {
    var u = car(), k; if (u && !u.dead) { if (mm.wreck) { for (k in T.as) if (T.as[k] === mm.wreck) T.as[k] = u; mm.wreck = null; } mm.rode = u; mm.wreckT = 0; return; }
    if (!mm.rode || !mm.rode.dead) return; mm.wreck = mm.rode; if (mm.wreckT < 0) return; if ((mm.wreckT = (mm.wreckT || 0) + dt) > 2.5) { mm.wreckT = -1; K.tip('That car is finished. Any other will do'); }
  }
  function spare(mm) { for (var k in mm.cars) { var v = mm.cars[k], t = Math.max(v.tough == null ? 0.6 : v.tough, lost.n ? Math.min(0.92, 0.68 + lost.n * 0.08) : 0); if (v.dead) continue; if (v.hpWas != null && v.hp < v.hpWas) v.hp += (v.hpWas - v.hp) * t; if (t >= 1 && v.hp < 100) v.hp = Math.max(v.hp, 100); v.hpWas = v.hp; } }
  // parked cars nobody has touched make room for one of ours: otherwise it stands bumper to bumper and can't leave
  function room(at) { (RP.Vehicles.list || []).slice().forEach(function (u) { if (!u.keep && !u.mission && !u.used && !u.driver && !u.driven && !(u.traffic && Math.abs(u.v) > 1) && Math.hypot(u.pos.x - at.x, u.pos.z - at.z) < 11) RP.Vehicles.remove(u); }); if (RP.Parked && RP.Parked.clearAt) RP.Parked.clearAt(at.x, at.z, 8); }   // (nor anything parked: it would stand between you and the job's car)
  K.put = function (v, at) { at = K.at(at); room(at); var dk = at.y == null && RP.Roads && RP.Roads.deck && RP.Roads.deck(at.x, at.z, (v.pos.y || 0) + 3); if (dk != null && dk !== false) at = { x: at.x, y: dk, z: at.z, yaw: at.yaw }; v.pos.x = at.x; v.pos.z = at.z; if (at.y != null) v.pos.y = at.y; v.yaw = at.yaw || 0; v.v = 0; if (v.vel && v.vel.x != null) v.vel.x = v.vel.z = 0; if (v.g) { v.g.position.set(v.pos.x, v.pos.y, v.pos.z); v.g.rotation.y = v.yaw; } };
  K.in = function (v) { return !!v && car() === v; };
  K.car0 = car;
  K.speed = function () { var v = car(); if (!v) return Math.hypot(G.player.vel.x, G.player.vel.z); return v.vel ? Math.hypot(v.vel.x, v.vel.z) : Math.abs(v.v || 0); };
// somewhere else in the city: the streets there have to come in first (RP.Game.go, with the picture dark). Near by, or without the real game: at once
  function trip(at, fn) {
    var p = G.player, far = RP.Game && RP.Game.go && Math.hypot(here().x - at.x, here().z - at.z) > 110; if (K.going) { if (at) K.going.at = at; if (fn) K.going.fn = fn; return; }
    if (!far) { if (at && p.pos.set) { if (car()) RP.Vehicles.exit(p); p.pos.set(at.x, at.y == null ? ground(at) : at.y, at.z); if (at.yaw != null) p.yaw = at.yaw; } if (fn) fn(); return; }
    var mm = K.now, go = K.going = { at: at, fn: fn }; Promise.resolve().then(function hop() {                // (after this step's enter has said everything it wants)
      var a = go.at; return RP.Game.go({ x: a.x, y: a.y, z: a.z, yaw: a.yaw }, { then: function () { if (K.now !== mm) { K.going = null; return; } if (go.at !== a && Math.hypot(go.at.x - a.x, go.at.z - a.z) > 110) return; settle(mm); K.going = null; if (go.fn) go.fn(); } }).then(function () { if (K.going === go) return hop(); });
    });
  }
  function ground(at) { return RP.W && RP.W.ground ? RP.W.ground(at.x, at.z, 1.6).y : 0; }
  // what was put there before the streets were in stands on them now
  function settle(mm) { var k, o; for (k in mm.cars) { o = mm.cars[k]; o.pos.y = RP.W.ground(o.pos.x, o.pos.z, (o.pos.y || 0) + 1.6).y; if (o.g) o.g.position.y = o.pos.y; } for (k in mm.men) { o = mm.men[k]; o.pos.y = RP.W.ground(o.pos.x, o.pos.z, (o.pos.y || 0) + 1.6).y; } }
  // you and the view turn to what the job is about (a car at the curb behind you), when it stands near and you are on foot
  K.toward = function (at) {
    var p = G.player, dx = at.x - p.pos.x, dz = at.z - p.pos.z; if (car() || Math.hypot(dx, dz) > 45) return;
    p.yaw = Math.atan2(dx, dz); if (p.face != null) p.face = p.yaw; if (RP.Cam && RP.Cam.reset) RP.Cam.reset(p);
  };
  K.sit = function (v) { var p = G.player, was = car(); if (was === v && !K.going) return; trip({ x: v.pos.x, y: v.pos.y, z: v.pos.z, yaw: v.yaw }, function () { if (car() && car() !== v) RP.Vehicles.exit(p); if (was && was !== v && was.left && was.mission && was.mission === v.mission) RP.Vehicles.remove(was); p.st = 1; if (p.state && p.state !== 'move' && !car() && RP.Player.setState) RP.Player.setState(p, 'move'); if (car() !== v) RP.Vehicles.enter(p, v); p.st = 1; }); };
  // The dull middle of a long way is left out. Ask it on every step of the game: once nobody is speaking, you sit in v and the law is off you, it goes dark and you're at the
  // wheel further on, at that kerb (at has its yaw). True once that's done, or when you're nearer the goal than that already. A step's enter sets mm.hop: 0, or 2 to begin there.
  // also(was): what else has to be moved, and where you were
  K.hop = function (mm, v, at, to, also) {
    if (mm.hop === 2) return true; to = K.at(to); if (K.to(to) < Math.hypot(at.x - to.x, at.z - to.z) + 60) { mm.hop = 2; return true; }
    if (mm.hop || !K.in(v) || T.busy() || K.heat() > 0) return false; mm.hop = 1;
    K.fade(function () {
      if (K.now !== mm || v.dead) return; var h = here(), was = { x: h.x, z: h.z }; RP.Vehicles.exit(G.player);   // (out of it first: while you sit in it you're where it is, and the city there would never be fetched)
      K.put(v, K.curb(at, at.yaw)); K.sit(v); mm.hop = 2; if (also) also(was);
    });
    return false;
  };
  K.paint = function (v, c) { v.color = c; if (RP.Vehicles.paint) RP.Vehicles.paint(v, c); };
  // Whoever drives a mission's car. The way there comes from RP.Roads.route, asked again as the goal moves; steering looks a few metres ahead
  // along it; it slows for bends and for what stands in front. wild: how hard they take it (0 like a learner, 1 like the police).
  var drivers = [];
  K.drive = function (mm, v, o) { K.halt(v); var d = { v: v, o: o, P: null, i: 2, t: 0, stuck: 0, back: 0 }; v.driven = d; drivers.push(d); return d; };
  K.halt = function (v) { drivers = drivers.filter(function (d) { return d.v !== v; }); if (v) { v.driven = null; v.ctl = { throttle: 0, steer: 0, brake: 1, hand: 0 }; } };
  // where the player has just been, a crumb every 4 m (the last 600 m): who follows them picks it up where they are, instead of
  // working out a way of their own round the one-way streets
  var crumbs = []; function crumb() { var h = here(), n = crumbs.length, l = n ? Math.hypot(crumbs[n - 2] - h.x, crumbs[n - 1] - h.z) : 99; if (l < 4) return; if (l > 40) crumbs.length = 0; crumbs.push(h.x, h.z); if (crumbs.length > 300) crumbs.splice(0, 2); }
  function crumbsFrom(x, z, g) {
    var n = crumbs.length, best = 26, at = -1, i, q; if (n < 6 || Math.hypot(crumbs[n - 2] - g.x, crumbs[n - 1] - g.z) > 12) return null;
for (i = n - 2; i >= 0; i -= 2) { q = Math.hypot(crumbs[i] - x, crumbs[i + 1] - z); if (q < best) { best = q; at = i; } if (best < 14) break; }   // (the newest near them: they may have been round the block twice)
    return at < 0 ? null : [x, z].concat(at > n - 4 ? [g.x, g.z] : crumbs.slice(at + 2));
  }
  function goal(o) { var g = typeof o.to === 'function' ? o.to() : K.at(o.to); return g.pos || g; }
  function stepDriver(d, dt) {
    var v = d.v, o = d.o, g = goal(o), sp = v.vel ? Math.hypot(v.vel.x, v.vel.z) : Math.abs(v.v || 0), x = v.pos.x, z = v.pos.z, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), c = v.ctl || (v.ctl = {});
    var dist = Math.hypot(g.x - x, g.z - z); d.dist = dist; d.t -= dt;
    if (o.pause > 0) { o.pause -= dt; c.throttle = 0; c.brake = 1; c.steer = 0; return; }
    // a new way only when there's a reason: the goal has moved, or the car is well off the old one. (Asked again all the time, it changes its mind at every ramp)
    if (o.trail && d.P) {                                                      // somebody following: the very way the other one went, not a cleverer one
      var e = d.P.length; if (Math.hypot(d.P[e - 2] - g.x, d.P[e - 1] - g.z) > 4) d.P.push(g.x, g.z); if (d.i > 160) { d.P.splice(0, d.i - 4); d.i = 4; }
      if (d.t <= 0) for (e = d.P.length - 2; e > d.i + 8; e -= 2) if (Math.hypot(d.P[e] - x, d.P[e + 1] - z) < 14) { d.i = e; break; }   // (the leader came by here again: leave the lap out)
      if (d.t <= 0) { d.t = 0.8; if (Math.hypot(d.P[d.i] - x, d.P[d.i + 1] - z) > (d.last || 0) + 25) d.P = null; }
    } else if (d.t <= 0) { d.t = 0.8; if (d.P && (Math.hypot(d.gx - g.x, d.gz - g.z) > Math.max(12, dist * 0.12) || Math.hypot(d.P[d.i] - x, d.P[d.i + 1] - z) > (d.last || 0) + 25)) d.P = null; }
    if (d.P) { var pi = Math.max(2, d.i); d.last = Math.hypot(d.P[pi] - d.P[pi - 2], d.P[pi + 1] - d.P[pi - 1]); }
    if (!d.P && o.trail) { d.P = crumbsFrom(x, z, g); if (d.P) { d.i = 2; d.L = d.P.length * 2; d.gx = g.x; d.gz = g.z; } }
    if (!d.P) { d.gx = g.x; d.gz = g.z; var r = dist > 25 && RP.Roads && way(x, z, g.x, g.z, v.pos.y, g.y || 0); d.P = r && r.P.length > 3 ? iron(r.P) : [x, z, g.x, g.z]; d.i = 2; d.L = r ? r.L : dist; }
    // the point to steer at: so far along the way from where the car is
    var P = d.P, look = 5 + sp * 0.55, n = P.length; while (d.i < n - 2 && ((P[d.i] - x) * (P[d.i] - P[d.i - 2]) + (P[d.i + 1] - z) * (P[d.i + 1] - P[d.i - 1]) < 0 || Math.hypot(P[d.i] - x, P[d.i + 1] - z) < 3)) d.i += 2;
    var i = d.i, left = look, px = x, pz = z, sg = Math.hypot(P[i] - x, P[i + 1] - z); while (sg < left && i < n - 2) { left -= sg; px = P[i]; pz = P[i + 1]; i += 2; sg = Math.hypot(P[i] - px, P[i + 1] - pz); }
    var k = sg > 0.01 ? Math.min(1, left / sg) : 1, ax = px + (P[i] - px) * k, az = pz + (P[i + 1] - pz) * k, ahead = blocked(v, fx, fz, 6 + sp * 0.9, d.fed > 0), w;
    if (by && !(o.near && dist < o.near + 8)) {                                // past it on the side the lane is: aim for the gap there
      var af = Math.max(1, (ax - x) * fx + (az - z) * fz), al = ((ax - x) * fz - (az - z) * fx) * Math.min(1, by.f / af), sd = al >= by.l - 0.2 ? 1 : -1; if (Math.abs(al - by.l) < 2.6) { al = by.l + sd * 2.6; ax = x + fx * by.f + fz * al; az = z + fz * by.f - fx * al; } else by = null;
    } else by = null;
    w = M.wrap ? M.wrap(Math.atan2(ax - x, az - z) - v.yaw) : wrap(Math.atan2(ax - x, az - z) - v.yaw);
    var wild = o.wild == null ? 0.5 : o.wild, bend = Math.abs(w), want = Math.min(o.speed || 14, bend > 0.9 ? 4 + 3 * wild : bend > 0.35 ? 7 + 5 * wild : 99);
    if (o.near && dist < o.near) want = 0; else if (o.near) want = Math.min(want, 2 + (dist - o.near) * 0.6);
    if (by) want = Math.min(want, 8); if (ahead < 99) want = Math.min(want, Math.max(0, (ahead - 5.5) * 0.7));
    var stood = by && sp < 0.8;
    if (d.fed > 0) d.fed -= dt; if (d.queue > 5) { d.queue = 0; d.fed = 10; d.back = 1.3; }                             // (had enough: back a little, and round)
    d.queue = sp > 4 ? 0 : (d.queue || 0) + (ahead < 99 && sp < 1 && !(o.near && dist < o.near + 8) ? dt : 0);
    // stuck against something: back out with the wheel the other way, then go on
    // (measured by where it gets to: a car pushing at a wall shakes, so its speed is never quite nothing)
    if (d.ax == null || Math.hypot(x - d.ax, z - d.az) > 2.5) { if (d.ax != null && d.back <= 0) d.tries = Math.max(0, (d.tries || 0) - 0.25); d.ax = x; d.az = z; d.stuck = 0; } else if (want > 2 || stood) d.stuck += dt;
    if (d.stuck > 2.4) { d.tries = (d.tries || 0) + 1; d.back = 1.6; d.stuck = 0; d.t = 0; if (d.tries > 3 && v !== car()) { d.tries = 0; d.back = 0; lift(v, P, d.i); } }
    if (d.back > 0) { d.back -= dt; d.stuck = 0; c.throttle = -0.7; c.brake = 0; c.steer = -Math.sign(w || 1); return; }
    c.steer = Math.max(-1, Math.min(1, w * 1.9)); c.throttle = want > sp ? Math.min(1, (want - sp) * 0.5 + 0.12) : 0; c.brake = want < sp - 0.8 ? Math.min(1, (sp - want) * 0.25) : 0; c.hand = 0;
  }
  // a way can have a tiny loop where a street meets the wide end of a bridge (200 degrees of turning within 45 m, 160 within 20, or nearly a full turn within 75, as at the Brooklyn Bridge): take out the points
  // that make it, but never the last one before a long straight: that's the one on the bridge
  function bend(P, a, b, c) { var ux = P[b] - P[a], uz = P[b + 1] - P[a + 1], wx = P[c] - P[b], wz = P[c + 1] - P[b + 1]; return Math.hypot(ux, uz) < 0.5 || Math.hypot(wx, wz) < 0.5 ? 0 : Math.abs(Math.atan2(ux * wz - uz * wx, ux * wx + uz * wz)); }
  function hook(sum, len) { return sum > 3.5 && len <= 45 || sum > 2.8 && len <= 20 && len > 0 || sum > 5 && len <= 75; }
  // the foot of the Brooklyn Bridge: the map's streets meet there in a knot (and its ramp has walls): up Centre Street and sharp right
  function foot(P) { for (var i = 2; i < P.length - 6; i += 2) if (Math.hypot(P[i] - 1067, P[i + 1] - 5221) < 3 && Math.hypot(P[i + 2] - 1059, P[i + 3] - 5228) < 3) { var a = i; while (a > 2 && Math.hypot(P[a - 2] - 1070, P[a - 1] - 5267) < 12) a -= 2; P.splice(a, i + 4 - a, 1050, 5263, 1052, 5243, 1057, 5232, 1066, 5230); break; } return P; }
  function iron(P) {
    P = foot(P.slice()); for (var go = 0, i = 2; i < P.length - 2 && go < 60; i += 2) {
      var sum = 0, len = 0, j = i; for (; j < P.length - 2; j += 2) { if (j > i) { len += Math.hypot(P[j] - P[j - 2], P[j + 1] - P[j - 1]); if (len > 75) break; } sum += bend(P, j - 2, j, j + 2); if (hook(sum, len)) break; }
      if (!hook(sum, len) || j >= P.length - 2) continue;
      var best = -1, k, cut = i; for (k = i; k <= j; k += 2) { if (k === j && j > i && Math.hypot(P[j + 2] - P[j], P[j + 3] - P[j + 1]) > 30) break;      // the one the way gets straightest without
        var a = k - 4, d = k + 4, was = bend(P, k - 2, k, k + 2) + (a >= 0 ? bend(P, a, k - 2, k) : 0) + (d < P.length ? bend(P, k, k + 2, d) : 0), now = (a >= 0 ? bend(P, a, k - 2, k + 2) : 0) + (d < P.length ? bend(P, k - 2, k + 2, d) : 0);
        if (was - now > best) { best = was - now; cut = k; }
      }
      P.splice(cut, 2); go++; i = Math.max(0, i - 8);
    } return P;
  }
  K.iron = iron;
  // four goes and still there: back on the road, a little further along its way
  function lift(v, P, i) { i = Math.min(i, P.length - 2); var o = RP.Roads && RP.Roads.snap(P[i], P[i + 1], v.yaw, null, v.pos.y) || { x: P[i], z: P[i + 1], yaw: v.yaw }; if (i + 2 < P.length) o = { x: o.x, y: o.y, z: o.z, yaw: Math.atan2(P[i + 2] - P[i], P[i + 3] - P[i + 1]) }; K.put(v, o); }
  function wrap(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
  // the nearest car ahead, in m; `by`: the nearest empty one that just stands there, so far ahead (f) and to the left (l)
  var by = null, _by = { f: 0, l: 0 };
  function blocked(v, fx, fz, far, fed) {   // (fed up: waited long enough behind somebody at a light who isn't moving)
    var L = RP.Vehicles.list, best = 99, near = 99; by = null; for (var i = 0; i < L.length; i++) {
      var u = L[i]; if (u === v) continue; var dx = u.pos.x - v.pos.x, dz = u.pos.z - v.pos.z, f = dx * fx + dz * fz, l = dx * fz - dz * fx, a = Math.abs(l); if (f < 0.5 || f > Math.max(far, 18) || a > 2.6) continue;
      if ((fed || !u.driver && !u.driven && !u.traffic) && Math.abs(u.v || 0) < 0.3) { if (f < near) { near = _by.f = f; _by.l = l; by = _by; } if (a < 1.5 && f < 5) best = Math.min(best, f); } else if (a < 1.7 && f < far) best = Math.min(best, f);
    } return best;
  }
  // ------------------------------------------------------------------ people
  // who has which body (js/chars.js; tools/people/who.py lists them): the cast have their own; everybody else with a name keeps the same New Yorker's all through the game
  var BODY = K.BODY = { stroud: 'nym15', pete: 'nym22', cole: 'nym14', philippa: 'nyf07', bestman: 'nym18', clerk: 'nyf16', teller: 'nyf13', desk: 'nyf14', gus: 'nym07', pike: 'nym19', auctioneer: 'nym17', seller: 'nym10', someone: 'nym20',
    finch: 'nym23', cyril: 'nym16', buyer: 'nyf06', bernard: 'nym12', milton: 'nym03', alma: 'nyf10', lou: 'nym01', stan: 'nym25', theo: 'nym07', ruth: 'nyf17', ida: 'nyf17', winnie: 'nyf18', otto: 'nym09', edith: 'nyf18', marisol: 'nyf10' };
  var KIND = { officer: 'patrol', boyle: 'patrolf', bastion: 'sentry', guard: 'sentry', captain: 'enforcer', crew: 'nym21' };
  function face(id, look) { var n = String(id).replace(/\d+$/, ''); if (BODY[n]) return { kind: 'guest', body: BODY[n] }; n = KIND[n] || KIND[look] || look || n; return /^(ny|patrolf)/.test(n) ? { kind: n === 'patrolf' ? 'patrol' : 'guest', body: n } : { kind: n }; }
  // out in the street, a place inside a wall (narrow pavements): the nearest one beside it. In a room the places are measured
  function beside(at) {
    var W = RP.W, y = at.y || 0, d, i, x, z, g; if (at.room || !W || Math.abs(y - (W.terrainH ? W.terrainH(at.x, at.z) : 0)) > 6 || !W || !W.blocked || RP.Rooms && RP.Rooms.here) return at;
    g = W.ground(at.x, at.z, y + 1.4).y; if (g > y - 0.6 && g < y + 0.6 && g !== y) { at = Object.assign({}, at, { y: g }); y = g; }   // (the kerb is 15 cm: nobody stands up to the ankles in the pavement)
    if (!W.blocked(at.x, y + 0.05, at.z, 0.3, 1.6)) return at;
    for (d = 0.5; d < 3; d += 0.5) for (i = 0; i < 12; i++) { x = at.x + Math.sin(i * Math.PI / 6) * d; z = at.z + Math.cos(i * Math.PI / 6) * d; g = W.ground(x, z, y + 1.4).y; if (g > y - 0.05 && g < y + 0.5 && !W.blocked(x, g + 0.05, z, 0.35, 1.6)) return Object.assign({}, at, { x: x, y: g, z: z }); }
    return at;
  }
  // the same again once the street is there: after a cut they are put down before it has come
  function feet(mm, dt) {
    if ((mm.feetT = (mm.feetT || 0) - dt) > 0) return; mm.feetT = 0.3; for (var k in mm.men) { var e = mm.men[k], q; if (!e || !e.pos || e.alive === false || e.ko || e.inAt || e.speed > 0.05 || e.vehicle || e.state && !/^(idle|post|patrol)$/.test(e.state) || e.actor && e.actor._act) continue; q = beside(e.pos); if (q !== e.pos) { e.pos.x = q.x; e.pos.y = q.y; e.pos.z = q.z; } }
  }
  K.person = function (mm, id, at, look, o) {
    var e = mm.men[id]; if (e && e.alive !== false) return e; at = beside(K.at(at)); o = Object.assign({ wander: 0 }, face(id, look), o || {});
    e = mm.men[id] = RP.AI.spawnCiv({ x: at.x, y: at.y, z: at.z, yaw: at.yaw || 0 }, o); if (!e) return null; if (o.calm !== false && e.scare) e.scare = function () {}; if (at.room) e.inAt = at; if (T.NAMES[id]) T.as[id] = e; return e;
  };
  // somebody on a chair: `at` is where the feet are, facing away from the seat (js/motion.js, 'sit')
  K.sitting = function (mm, id, at, look) {
    at = K.at(at); var e = K.person(mm, id, at, look); if (!e) return null; e.seat = { x: at.x, y: at.y, z: at.z, yaw: at.yaw || 0 }; keep(e); if (e.actor && e.actor.act) e.actor.act('sit', { fade: 0 }); return e;
  };
  function keep(e) { var s = e.seat; if (s && e.state !== 'flee') { e.pos.x = s.x; e.pos.z = s.z; e.yaw = s.yaw; if (s.y != null && Math.abs(e.pos.y - s.y) < 0.3) e.pos.y = s.y; } }   // (js/ai.js turns people who have nothing to do, and pushes them off what is solid)
  function seats(mm) { for (var k in mm.men) if (mm.men[k].seat) keep(mm.men[k]); }
  K.guard = function (mm, id, at, o) {
    var e = mm.men[id]; if (e) return e; at = beside(K.at(at)); o = o || {}; e = mm.men[id] = RP.AI.spawnGuard(o.type || 'sentry', { x: at.x, y: at.y, z: at.z, yaw: at.yaw || 0 }, o); if (e) { e.foe = true; e.post = { x: at.x, z: at.z, yaw: at.yaw || 0 }; if (at.room) e.inAt = at; } return e;
  };
  // a box with a red cross on it, for a step that can turn into a fight. One per name, gone with the mission
  K.heal = function (mm, id, at) { if (!RP.Items || !RP.Items.pickup) return; mm.heals = mm.heals || {}; var it = mm.heals[id]; if (it && !it.gone) return; at = K.at(at); mm.heals[id] = RP.Items.pickup('health', at.x, at.z, at.y); };
  K.rouse = function (g) { if (g && g.pos && RP.AI.alertGuard && G.player.pos.clone) RP.AI.alertGuard(g, G.player.pos, false); return g; };      // he knows you're here, and comes
  K.floor = function (g) { if (!g || !g.alive || g.ko) return; if (RP.AI.takenDown && g.actor && g.actor.playFull) RP.AI.takenDown(g, { yaw: g.yaw }); if (g.alive) { g.ko = true; g.alive = false; } };   // down, without the player
  function strayed(m) { var q = m.post, h = here(); return !!q && Math.hypot(m.pos.x - q.x, m.pos.z - q.z) > 40 && Math.hypot(m.pos.x - h.x, m.pos.z - h.z) > 35; }   // (run off after somebody: nobody has to go and look for them)
  K.up = function (mm, pre, by, r) { var n = 0, m; by = by && (by.pos || by); for (var k in mm.men) if (k.indexOf(pre) === 0 && (m = mm.men[k]) && m.alive && !m.ko && !strayed(m) && (!by || Math.hypot(m.pos.x - by.x, m.pos.z - by.z) < r)) n++; return n; };
  K.gone = function (mm, id) { var e = mm.men[id]; if (!e) return; delete mm.men[id]; if (T.as[id] === e) delete T.as[id]; e.alive = false; ['ents', 'guards', 'civilians'].forEach(function (k) { var L = G[k]; if (L) { var i = L.indexOf(e); if (i >= 0) L.splice(i, 1); } }); if (e.actor && e.actor.dispose) e.actor.dispose(); };
  // a free place near somebody, behind them if there is one: never on the other side of a wall
  function back(p, W) {
    for (var d = 3; d > 0.9; d -= 1) for (var i = 0; i < 7; i++) { var a = p.yaw + Math.PI + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.9, x = p.pos.x + Math.sin(a) * d, z = p.pos.z + Math.cos(a) * d; if (!W || !W.blocked || !W.blocked(x, p.pos.y, z, 0.35, 1.7) && W.los(p.pos.x, p.pos.y + 1.2, p.pos.z, x, p.pos.y + 1.2, z)) return { x: x, z: z }; }
    return { x: p.pos.x, z: p.pos.z };
  }
  // somebody who comes along on foot, `gap` metres behind: walks, or runs when you do; left far behind, turns up again behind your back
  K.along = function (mm, id, dt, gap) {
    var m = mm.men[id], p = G.player, W = RP.W; if (!m || car() || K.going) return; gap = gap || 2.4; var dx = p.pos.x - m.pos.x, dz = p.pos.z - m.pos.z, r = Math.hypot(dx, dz);
    if (r > 32) { var b = back(p, W); m.pos.x = b.x; m.pos.z = b.z; if (W && W.ground) m.pos.y = W.ground(m.pos.x, m.pos.z, p.pos.y + 1).y; m.path = null; return; }
    if (!RP.AI.stepCivs || !W || !W.path) { if (r > gap) { var s = Math.min(6, r - gap + 1) * dt; m.pos.x += dx / r * s; m.pos.z += dz / r * s; } return; }
    m.lagT = (m.lagT || 0) - dt; m.wait = 9; m.pace = r > 7 ? 5.6 : r > gap + 1.4 ? 3.6 : 1.7; if (r < gap) { m.path = null; if (r > 0.3) m.yaw += wrap(Math.atan2(dx, dz) - m.yaw) * Math.min(1, dt * 4); return; }
    if (m.lagT <= 0) { m.lagT = 0.35; var P = p.pos.y > 90 ? null : W.path(m.pos.x, m.pos.z, p.pos.x, p.pos.z, 2500, m.pos.y); m.path = P && P.length > 1 ? P : [{ x: p.pos.x, z: p.pos.z }]; m.pathI = P && P.length > 1 && !P.snapped ? 1 : 0; m.stuckT = 0; }
  };
  K.face = function (e, at) { if (!e) return; at = at || here(); e.yaw = Math.atan2(at.x - e.pos.x, at.z - e.pos.z); };
  // things that stand about for this mission only, out of the Yards part's models: fn(lot) with +z along the street from the kerb at p, f metres on
  K.dress = function (mm, id, p, f, fn) {
    mm.lots = mm.lots || []; if (!RP.Yard || !RP.Yard.lot || mm.lots.some(function (l) { return l.id === id; })) return null; var c = K.curb(p), L;
    try { L = RP.Yard.lot('story ' + id, { x: c.x + Math.sin(c.yaw) * f, z: c.z + Math.cos(c.yaw) * f, yaw: c.yaw }); fn(L); L.done(); L.near(true); L.id = id; mm.lots.push(L); } catch (e) { console.error(e); } return L;
  };
  function soon(fn) { if (RP.after) RP.after(0.02, fn); else fn(); }
  // the end of a job: out of the car, and face to face with somebody. face: the way they look (they don't turn round), for whoever sits
  K.meet = function (mm, id, at, gap, face, side) {
    var m = K.person(mm, id, at); at = K.at(at); var a = face == null ? at.yaw || 0 : face, x = at.x + Math.sin(a) * (gap || 2.2), z = at.z + Math.cos(a) * (gap || 2.2);
    K.fade(function () { if (K.now !== mm) return; if (car()) K.halt(car()); trip({ x: x, y: at.y, z: z, yaw: a + Math.PI }, function () { soon(function () { if (K.now === mm && RP.Cam && RP.Cam.reset) { RP.Cam.reset(G.player); RP.Cam.yaw += side || 0.62; } }); }); }); if (m) m.yaw = a;   // (from the side, or you'd stand in front of them)
    return m;
  };
  // Clothes for a part: a mission's wear(mm, step) says who has what on in which step ({ mara: { outfit: 'suit' } }, js/wear.js; a step by its id), so it is
  // right after a retry and after switching too. What the player chose at the mirror comes back by itself: a step that doesn't name somebody, or the end
  var BARE = { outfit: 'own', hat: null, mask: null, glasses: null };
  function clothe(mm) {
    var d = mm.def, p = G.player, st = d.steps[mm.step], w, k; if (!d.wear || !st || !p || !p.actor || !p.actor.wear) return; w = d.wear(mm, st.id) || {}; mm.worn = mm.worn || {};
    function on(e, who) { var a = e && e.actor, c = w[who] || null, s = JSON.stringify(c); if (!a || !a.wear || a._story === s || !c && !a._story) return; a._story = c ? s : null; put(a, c); }
    on(p, K.who()); for (k in mm.men) if (k === 'mara' || k === 'jonah') on(mm.men[k], k);
  }
  // their files on the way as soon as the mission begins, so nobody is seen changing
  function pack(mm) { var d = mm.def || {}; if (!d.wear || !RP.Chars || !RP.Chars.fetchOutfit) return; d.steps.forEach(function (s) { var w = d.wear(mm, s.id) || {}, k; for (k in w) if (w[k] && w[k].outfit) RP.Chars.fetchOutfit(k, w[k].outfit).catch(function () {}); }); }
  function put(a, c) {
    var v = c && c.velvet, w = Object.assign({}, BARE, c), q; delete w.velvet; q = a.wear(w); if (q && q.then) q.then(function () { if (v && !a.gone && /suit/.test(a.body)) a.model.traverse(velvet); }).catch(function (e) { console.error(e); }); if (!c && RP.Locker) RP.Locker.person(a);
  }
  // the suit nobody has ever bought: the same one, with its dark cloth in green (the shirt, the skin and the shoes keep their own)
  var GREEN = {};
  function velvet(o) {
    if (!o.isSkinnedMesh || !/^(Body|LOD\d)$/.test(o.name) || !o.material || !o.material.onBeforeCompile) return; var m = o.material, c = GREEN[m.uuid]; if (m.velvet) return;
    if (!c) {
      c = GREEN[m.uuid] = m.clone(); c.velvet = true; c.userData = m.userData; c.defines = m.defines; c.customProgramCacheKey = function () { return m.customProgramCacheKey() + ' velvet'; };
      c.onBeforeCompile = function (sh, r) { m.onBeforeCompile.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', 'if (vMat.x < 0.5 && vRestY > 0.085) { float l = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)); diffuseColor.rgb = mix(vec3(0.014, 0.078, 0.036) * (0.5 + l * 10.0), diffuseColor.rgb, smoothstep(0.10, 0.22, l)); }\n#include <roughnessmap_fragment>'); };
    }
    o.material = c;
  }
  function unclothe() { var a = G.player && G.player.actor; if (a && a._story && a.wear) { a._story = null; put(a, null); } }
  // ------------------------------------------------------------------ talk, prompts, marks
  K.say = function (mm, scene, o) { o = o || {}; var then = o.then; o.then = function (y) { mm.said[scene] = true; if (then) then(y); }; if (!T.S[mm.id + '/' + scene]) { console.error('[story] no scene ' + scene); o.then(false); return null; } return T.play(mm.id + '/' + scene, o); };
  K.once = function (mm, scene, o) { mm.begun = mm.begun || {}; if (mm.begun[scene]) return false; mm.begun[scene] = true; K.say(mm, scene, o); return true; };
  // how much a passenger minded the last quarter of a second: 0, a little for braking hard, a lot for a knock
  K.jolt = function (mm, dt) { mm.jt = (mm.jt || 0) + dt; if (mm.jt < 0.25) return 0; var sp = K.speed(), l = ((mm.jv == null ? sp : mm.jv) - sp) / mm.jt; mm.jt = 0; mm.jv = sp; return l > 25 ? 0.15 : l > 9 ? 0.035 : 0; };
  K.fill = function (mm, dt, wait, scene) { mm.still = T.busy() ? 0 : (mm.still || 0) + dt; if (mm.still > wait && K.once(mm, scene)) mm.still = 0; };          // after so many quiet seconds, somebody says something
  K.bark = function (n) { return T.bark(n); };
  K.use = function (mm, id, at, label, hold, fn, when) { id = mm.id + '.' + id; if (mm.uses.indexOf(id) < 0) mm.uses.push(id); RP.Use.add({ id: id, at: typeof at === 'function' ? at : K.at(at), r: 2.2, label: label, hold: hold || 0, fn: function (p) { K.unuse(mm, id); fn(p); }, when: when, rank: 2 }); };
  K.unuse = function (mm, id) { if (id.indexOf(mm.id + '.') !== 0) id = mm.id + '.' + id; RP.Use.del(id); var i = mm.uses.indexOf(id); if (i >= 0) mm.uses.splice(i, 1); };
  K.mark = function (mm, id, at, name, icon) { id = mm.id + '.' + id; if (mm.marks.indexOf(id) < 0) mm.marks.push(id); var o = { id: id, name: name, icon: icon || 'dot' }; if (typeof at === 'function') o.at = at; else { at = K.at(at); o.x = at.x; o.z = at.z; } RP.Marks.add(o); };
  K.unmark = function (mm, id) { id = mm.id + '.' + id; RP.Marks.del(id); var i = mm.marks.indexOf(id); if (i >= 0) mm.marks.splice(i, 1); };
  K.tip = function (en) { RP.emit('toast', en); };
  // you are where you should be: is anybody after you? Ask it last, on arrival. It says so, or a player sits on the goal and wonders why nothing happens
  K.calm = function () { if (K.heat() === 0) return true; var mm = K.now; if (mm && !(mm.calmT > mm.t)) { mm.calmT = mm.t + 14; K.tip(K.seen() ? 'They can still see you. Lose them first' : 'They are still looking for you. Get away from here first'); } return false; };
  K.meter = function (name, v, warn) { if (name && K.metered && K.metered[0] !== name && RP.HUD && RP.HUD.meter) RP.HUD.meter(K.metered[0], null); K.metered = name ? [name, v, !!warn] : null; if (RP.HUD && RP.HUD.meter) RP.HUD.meter(name, v, warn); else bar(name, v, warn); };
  K.fade = function (fn) {                                                                              // dark, fn, light again (Screens' own once RP.HUD.fade is a function)
    if (RP.HUD && typeof RP.HUD.fade === 'function') return RP.HUD.fade(fn); var f = typeof document !== 'undefined' && document.getElementById && document.getElementById('fade'); if (f && f.classList) { f.classList.add('on'); RP.after(0.5, function () { f.classList.remove('on'); }); } fn();
  };
  // how dark it is where the player is: 0 as it is, up to 1; below 0 too bright. (A room's own lamps, or, without a room, a shade over the picture under the HUD)
  var shade = null; K.dark = function (k) {
    var r = RP.Rooms && RP.Rooms.here; if (r && r.light) { r.light(k <= 0 ? 1 - k : 1 - k, 0, 0.25); k = 0; } if (typeof document === 'undefined' || !document.body || !document.body.appendChild || !shade && !k) return;
    if (!shade) { shade = document.createElement('div'); shade.style.cssText = 'position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0;transition:opacity .25s'; document.body.appendChild(shade); }
    if (k) shade.style.background = k > 0 ? 'radial-gradient(circle at 50% 55%,rgba(4,8,20,.72),rgba(2,4,10,.98) 70%)' : '#fff6dc'; shade.style.opacity = String(Math.min(1, Math.abs(k)));
  };
  // a cut to a room: dark, there, wait until the room stands (its spots are only known then), fn, light
  var blind = null; function cover(on) { if (typeof document === 'undefined' || !document.body || !document.body.appendChild || !blind && !on) return; if (!blind) { blind = document.createElement('div'); blind.style.cssText = 'position:fixed;inset:0;z-index:5;pointer-events:none;background:#000;transition:opacity .3s'; document.body.appendChild(blind); } blind.style.opacity = on ? '1' : '0'; if (document.body.classList) document.body.classList.toggle('blind', !!on); }
  K.room = function (id, fn) {
    var mm = K.now; K.fade(function () { if (K.now !== mm) return; var R = RP.Rooms; cover(true); trip(K.curb(id), function () { if (!R || !R.all || !R.all[id] || R.ready(id)) { cover(false); return fn(); } K.going = { room: id, t: 0, fn: fn, mm: mm }; }); });
  };
  // put into a room that is still coming (a checkpoint, a cut): dark, and held there until its floor is
  var into = null; function await_(at) { into = at.room && RP.Rooms && RP.Rooms.all[at.room] && !RP.Rooms.ready(at.room) ? { at: at, mm: K.now, t: 0 } : null; if (into) cover(true); }
  K.black = function () { return !!into || !!(K.going && K.going.room); };   // behind the black, until the room is in: nobody begins to speak there (js/talk.js)
  function hold(dt) {
    var w = into, p = G.player, k, m; if (!w) return false; if (w.mm !== K.now || !p) { into = null; cover(false); return false; } if (K.going || RP.Switch && RP.Switch.busy) return true; w.t += dt; var ok = RP.Rooms.ready(w.at.room);
    if (!car() && p.pos.set) { p.pos.set(w.at.x, w.at.y, w.at.z); if (p.vel && p.vel.set) p.vel.set(0, 0, 0); if (w.at.yaw != null) p.yaw = w.at.yaw; } for (k in w.mm.men) { m = w.mm.men[k]; if (m.inAt && m.pos && m.pos.set) m.pos.set(m.inAt.x, m.inAt.y, m.inAt.z); }
    if (!ok && w.t < 15) return true; into = null; cover(false); return false;
  }
  function roomStep(dt) { var g = K.going; g.t += dt; if (K.now !== g.mm) { K.going = null; cover(false); return; } if (!RP.Rooms.ready(g.room) && g.t < 15) return; K.going = null; cover(false); g.fn(); }
  // the doors of a room as a scene wants them: K.doors('bank', { gate: true (locked) or 'a line why', safe: false (open) }). Again and again, since a room comes and goes
  K.doors = function (id, o) { var r = RP.Rooms && RP.Rooms.all && RP.Rooms.all[id], k, p, w; if (!r || r.st !== 'in') return; for (k in o) { p = r.parts[k]; if (!p) continue; if (K.now) { w = K.now.doors || (K.now.doors = {}); if (!((id + '.' + k) in w)) w[id + '.' + k] = p.locked || false; } if (o[k]) { if (p.want) p.want = 0; p.lock(o[k]); } else if (p.locked) p.unlock(); } };
  K.load = function (kg) { if (G.player) G.player.load = kg || 0; };                                    // what they carry: the action part makes them slower for it
  // something in their hands while they walk (js/motion.js, carry): K.holds(mm, 'bag'), K.holds(mm, 'cake', null, 14) as heavy as 14 kg, K.holds(mm, null) when it is given away. In a car, in a fall or with a gun out it isn't seen
  var inHand = null, AWAY = /^(drive|ride|dead|ragdoll|getup|swim|ladder|climb)$/;
  K.holds = function (mm, what, hex, kg) { if (mm) mm.holds = what ? [what, hex || null, kg || 0] : null; hand(); };
  function hand() {
    var p = G.player, a = p && p.actor, j = K.now || K.errands && K.errands.now, w = j && j.holds, on = w && a && a.carry && p.alive !== false && !p.vehicle && !AWAY.test(p.state);
    if (inHand && (!on || inHand[0] !== a || inHand[1] !== w)) { if (inHand[0].carry && !inHand[0].dead) inHand[0].carry(null); if (inHand[1][2]) K.load(0); inHand = null; }
    if (on && !inHand) { if (p.cur && p.cur !== 'fists' && !(RP.Alert && RP.Alert.level > 0) && RP.Player && RP.Player.equip) RP.Player.equip(p, 'fists', true); if (w[2]) K.load(w[2]); a.carry(w[0], w[1]); inHand = [a, w]; }
  }
  // the story's own camera while the player can't move: from one point, looking at another ({x, y, z}, or a function giving one), fov degrees up and down on a wide screen;
  // drift: metres a second it creeps nearer. K.shot(null) gives the view back. Everything in the corners goes, what is said and the answers stay
  // (and with goal the goal does too, for a scene in which there is something to do)
  var shot = null, hooked = false, css = null;
  K.shot = function (from, to, fov, drift, goal) {
    if (typeof THREE === 'undefined' || !RP.Cam || !RP.Cam.update || !RP.R || !RP.R.camera || typeof document === 'undefined' || !document.body) return;
    if (!css) { css = document.createElement('style'); css.textContent = 'body.shot #bl,body.shot #tl,body.shot #tr,body.shot #br,body.shot #speed,body.shot #objMark,body.shot #cross,body.shot #place,body.shot #way,body.shot #hint,body.shot #prompt:not(.scene),body.shot #radioTag,body.shot #touch>:not(#tPause):not(#tUse):not(#tJump){visibility:hidden!important}body.shot.goal #tl{visibility:visible!important}'; document.head.appendChild(css); }
    var c = RP.R.camera; if (!from) { if (shot) { shot = null; document.body.classList.remove('shot', 'goal'); c.fov = RP.Cam.fov; c.updateProjectionMatrix(); RP.Cam.reset(G.player); } return; }
    if (!hooked) { hooked = true; var up = RP.Cam.update; RP.Cam.update = function (dt, p) { up(dt, p); if (!shot) return; if (!K.now || !K.locked) return K.shot(null); if (RP.Through) RP.Through.off();
      var a = typeof shot.from === 'function' ? shot.from() : shot.from, b = typeof shot.to === 'function' ? shot.to() : shot.to, k; shot.t += dt; k = Math.min(0.35, shot.t * shot.drift / Math.max(1, Math.hypot(b.x - a.x, b.z - a.z))); c.position.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k); c.lookAt(b.x, b.y, b.z);
      c.fov = shot.fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); if (p.actor && p.actor.root) p.actor.root.visible = true; }; }
    shot = { from: from, to: to, fov: fov || 40, drift: drift || 0, t: 0 }; document.body.classList.add('shot'); document.body.classList.toggle('goal', !!goal);
  };
  // somebody you talk to, from the first side with nothing in the way
  function free(a, b) {   // no car and not the player between them
    function by(o, r) { var dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1.15, ((o.x - a.x) * dx + (o.z - a.z) * dz) / (dx * dx + dz * dz))); return Math.hypot(a.x + dx * t - o.x, a.z + dz * t - o.z) < r; }
    if (RP.Parked && RP.Parked.clearAt) RP.Parked.clearAt(b.x, b.z, 3.5); return !(G.player && by(G.player.pos, 0.7)) && !(RP.Vehicles && RP.Vehicles.list || []).some(function (v) { return by(v.pos, 1.7); });
  }
  K.look = function (e, far) {
    if (!e || !e.pos) return; far = far || 2.5; var y = e.yaw || 0, a = [0.35, -0.35, 0.8, -0.8, 1.3, -1.3, 0], i, q, dx, dz, h = { x: e.pos.x, y: e.pos.y + 1.42, z: e.pos.z };
    for (i = 0; i < a.length; i++) { dx = Math.sin(y + a[i]); dz = Math.cos(y + a[i]); q = { x: h.x + dx * far, y: h.y + 0.2, z: h.z + dz * far }; if (free(h, q) && (!RP.W || !RP.W.ray || !RP.W.ray(h.x + dx * 0.4, h.y, h.z + dz * 0.4, dx, 0.05, dz, far, {}))) break; }
    K.shot(q, h, 38, 0.05);
  };
  // A talk you only listen to: a step with film: ['mara', 'odell'] holds you and shows it the way a film does. First everybody in it, then whoever speaks. It waits for a cut to a room,
  // for you to be out of the car and for the police to be off your back, and gives the controls back when the step is over.
  var film = null;
  // somebody stands in the way of the camera at a, looking at b, or right in front of it (skip: who is being looked at)
  function hides(a, b, skip) { var L = [G.player], k, dx = b.x - a.x, dz = b.z - a.z, q = dx * dx + dz * dz || 1; for (k in film.mm.men) L.push(film.mm.men[k]); return L.some(function (e) { if (!e || !e.pos || skip.indexOf(e) >= 0) return false; var t = ((e.pos.x - a.x) * dx + (e.pos.z - a.z) * dz) / q, n = Math.hypot(e.pos.x - a.x, e.pos.z - a.z); if (n < 0.6 || n < 1.5 && t * Math.sqrt(q) > n * 0.55) return true; t = Math.max(0, Math.min(1, t)); return Math.hypot(a.x + dx * t - e.pos.x, a.z + dz * t - e.pos.z) < 0.42; }); }
  function open(a, b) { var dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = Math.hypot(dx, dy, dz); return !RP.W || !RP.W.ray || !RP.W.ray(a.x, a.y, a.z, dx / l, dy / l, dz / l, l, {}); }
  function cars(a, b) { return (RP.Vehicles && RP.Vehicles.list || []).some(function (v) { var dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1.1, ((v.pos.x - a.x) * dx + (v.pos.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a.x + dx * t - v.pos.x, a.z + dz * t - v.pos.z) < 1.8; }); }
  function stuck(q) { var W = RP.W; return !!(W && W.blocked && W.blocked(q.x, q.y - 0.25, q.z, 0.3, 0.5)); }   // the camera inside something (a parked car)
  function head(e) { return { x: e.pos.x, y: e.pos.y + 1.45, z: e.pos.z }; }
  function side(q, c, w) { var a = Math.atan2(c.x - q.x, c.z - q.z) + w; return { x: q.x + Math.sin(a) * 1.8, y: q.y - 0.1, z: q.z + Math.cos(a) * 1.8 }; }   // (no post or cupboard right in front of the lens)
  function wide() {
    var p = G.player, L = [p].concat(film.L.filter(function (e) { return Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 4.2; })), c = { x: 0, y: L[0].pos.y + 1.2, z: 0 }, r = 0, best = null, n = -1, a0, a, d, q, k; if (!L[1]) return false; a0 = Math.atan2(L[1].pos.x - p.pos.x, L[1].pos.z - p.pos.z); L.forEach(function (e) { c.x += e.pos.x / L.length; c.z += e.pos.z / L.length; }); L.forEach(function (e) { r = Math.max(r, Math.hypot(e.pos.x - c.x, e.pos.z - c.z)); });
    [1.2, -1.2, 1.7, -1.7, 0.8, -0.8, 2.3, -2.3].forEach(function (o) { for (d = Math.min(5, 2 + r * 1.5); d > 2; d -= 0.8) { a = a0 + o; q = { x: c.x + Math.sin(a) * d, y: c.y + 0.45, z: c.z + Math.cos(a) * d }; if (cars(c, q) || stuck(q) || !open(q, { x: c.x, y: c.y, z: c.z }) || !open(q, side(q, c, 0.35)) || !open(q, side(q, c, -0.35))) continue; k = L.filter(function (e) { return open(head(e), q) && !hides(q, e.pos, [e]); }).length + d * 0.06; if (k > n + 0.01) { n = k; best = q; } } });
    if (!best || n < 2) return false; film.q = best; K.shot(best, c, 46, 0.05); return true;
  }
  function close(e) {
    var h = head(e), y = e.yaw || 0, a = [0.62, -0.62, 0.4, -0.4, 0.85, -0.85, 1.15, -1.15], i, d, q; if (e.pos.y > G.player.pos.y + 3) return false;
    for (d = 2.3; d > 1.4; d -= 0.4) for (i = 0; i < a.length; i++) { q = { x: h.x + Math.sin(y + a[i]) * d, y: h.y + 0.12, z: h.z + Math.cos(y + a[i]) * d }; if (open(h, q) && !cars(h, q) && !stuck(q) && !hides(q, e.pos, [e])) { film.q = q; K.shot(q, { x: h.x, y: h.y - 0.05, z: h.z }, 36, 0.04); return true; } }
    return false;
  }
  function cut() { var f = film; if (!f) return; film = null; K.shot(null); K.lock(f.was && K.locked);   /* (a step that let you go at its end has let you go) */ if (f.p) f.p.ghost = f.ghost; if (f.gun && f.p.alive !== false && f.p.cur === 'fists' && !inHand) RP.Player.equip(f.p, f.gun, true); }
  function filming(mm, dt) {
    var st = mm.def.steps[mm.step], p = G.player, l, e; if (film && (film.mm !== mm || film.st !== st || film.p !== p)) cut(); if (!st || !st.film) return;
    if (!film) {
      if (!T.run || st.still && !K.locked || p.vehicle || p.state !== 'move' || RP.Police && RP.Police.level > 0) return; var L = st.film.map(function (n) { return mm.men[n]; }).filter(function (e) { return e && e.pos && e.alive !== false && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 9 && Math.abs(e.pos.y - p.pos.y) < 1.5; }); if (!L.length) return;
      film = { mm: mm, st: st, L: L, p: p, x: p.pos.x, y: p.pos.y, z: p.pos.z, t: 0, was: !!K.locked, ghost: p.ghost, who: null }; K.lock(true); p.ghost = true; if (p.cur && p.cur !== 'fists' && RP.Player && RP.Player.equip) { film.gun = p.cur; RP.Player.equip(p, 'fists', true); }   // (nobody chats with a pistol in hand)
      if (p.vel) p.vel.set(0, 0, 0); p.yaw = Math.atan2(L[0].pos.x - p.pos.x, L[0].pos.z - p.pos.z); film.wide = wide(); film.line = l = T.now; if (film.wide) return; e = l && !l.l.via && (p.who === l.l.who ? p : mm.men[l.l.who]); if (e && close(e)) film.who = e; else if (!close(L[0])) K.look(L[0], 2.4); return;
    }
    if (Math.hypot(p.pos.x - film.x, p.pos.y - film.y, p.pos.z - film.z) > 1.5) { cut(); return; }   // (put down somewhere else: it begins anew there)
    film.idle = T.run ? 0 : (film.idle || 0) + dt; if (film.idle > (st.still ? 0.1 : 0.8) || film.idle && !K.locked) { cut(); return; }   // (said and done, and the step goes on)
    if (film.q && (film.look = (film.look || 0) + dt) > 0.25) { film.look = 0; if (stuck(film.q)) { film.q = null; if (film.who ? close(film.who) : wide()) film.t = 0; } }   // (a car that has turned up round the camera)
    film.t += dt; l = T.now; if (!l || l === film.line || film.t < 1.2) return; film.line = l; e = l.l.via ? null : p.who === l.l.who ? p : mm.men[l.l.who] || null; if (e && e !== p && film.L.indexOf(e) < 0) e = null;
    if (e === film.who) return; if (e ? close(e) : film.wide && wide()) { film.who = e; film.t = 0; }
  }
  K.filmed = function () { return !!film; };
  K.lock = function (on) { K.locked = !!on; if (G.player) G.player.locked = !!on; };
  var el = null; function bar(name, v, warn) {
    if (typeof document === 'undefined' || !document.body) return; if (!name) { if (el) el.style.display = 'none'; return; }
    if (!el) { el = document.createElement('div'); el.setAttribute('data-noi18n', ''); el.style.cssText = 'position:fixed;left:50%;top:124px;transform:translateX(-50%);width:220px;z-index:25;color:#fff;font:600 13px system-ui,sans-serif;text-align:center;text-shadow:0 1px 2px #000;pointer-events:none'; el.innerHTML = '<span></span><div style="height:6px;margin-top:4px;background:#0008;border-radius:3px"><i style="display:block;height:6px;border-radius:3px"></i></div>'; document.body.appendChild(el); }
    el.style.display = 'block'; el.firstChild.textContent = RP.t(name); var i = el.lastChild.firstChild; i.style.width = Math.round(Math.max(0, Math.min(1, v)) * 100) + '%'; i.style.background = warn ? '#e2604a' : '#f2c14e';
  }
  // ------------------------------------------------------------------ City Patrol, or, until there is one, a circle to get out of
  var W = K.stand = { on: false, x: 0, z: 0, t: 0 };
  K.heat = function () { return RP.Police ? RP.Police.level | 0 : W.on ? 1 : 0; };
  K.seen = function () { return RP.Police ? !!RP.Police.seen : false; };
  K.wanted = function (o, now) { var mm = K.now, h; if (!now && mm && lost.n) { if (lost.n > 1 && o.level > 1) o.level--; mm.grace = 6 + lost.n * 5; mm.report = o; K.quietly(false); return; } h = here(); o.x = o.x == null ? h.x : o.x; o.z = o.z == null ? h.z : o.z; if (RP.Police) return RP.Police.report(o); W.on = true; W.x = o.x; W.z = o.z; W.t = 0; W.r = o.easy ? 220 : 320; W.car = !!o.car; };
  K.forget = function (what) { if (RP.Police) return RP.Police.forget(what); if (what === 'car' && W.car || what === 'all') W.on = false; };
  K.quietly = function (on) { if (RP.Police) RP.Police.off = !on; };
  K.patrol = function (on) { if (K.now) { K.now.grace = 0; K.now.report = null; } K.quietly(on); };                                    // a scene that a dented fender shouldn't end (K.clear brings them back)
  K.wantedOff = function () { if (RP.Police) { if (RP.Police.clear) RP.Police.clear(); } else W.on = false; };
  // ------------------------------------------------------------------ the two of them
  K.who = function () { return G.player && G.player.who || 'jonah'; };
  // are we in a scene: a step with nothing to do but listen? (tips wait until it is over)
  K.scene = function () { var mm = K.now, st = mm && mm.def && mm.def.steps[mm.step]; return !!(st && st.text === ''); };
  K.be = function (who, at) { if (at) at = K.at(at); if (at) await_(at); if (K.who() === who && !at) return; if (RP.Switch) { bare = K.now; RP.Switch.to(who, at); } else { var p = G.player; if (at) trip(at); p.who = who; wear(who); RP.emit('switched', who); } delete T.as[who]; };
  // until RP.Switch is there: the player's body is the one of whoever you are
  function wear(who) {
    var p = G.player, a, old = p && p.actor; if (RP.Switch || !old || !old.root || !RP.Chars || !RP.Chars.spawn || (p.worn || 'mara') === who) return; a = RP.Chars.spawn(who); if (!a) return;
    a.isPlayer = true; RP.R.scene.add(a.root); a.root.position.copy(old.root.position); a.root.rotation.copy(old.root.rotation); p.actor = a; p.worn = who; old.dispose(); if (RP.Player.refit) RP.Player.refit(p);
  }
  K.both = function (mm, on) { K.may = !!on; if (RP.Switch && RP.Switch.allow) RP.Switch.allow(!!on); };
  // whoever the mission turns you into starts with empty hands, unless there's trouble already: nobody talks to somebody with a pistol out
  var bare = null; RP.on('switched', function (w) { delete T.as[w]; if (bare && bare === K.now && !(RP.Alert && RP.Alert.level > 0) && G.player && G.player.cur !== 'fists' && RP.Player && RP.Player.equip) RP.Player.equip(G.player, 'fists', true); bare = null; });

  RP.sys.add('story', { order: 81, start: function () { if (G.player) wear(G.player.who || 'jonah'); }, step: function (dt) {
    var mm = K.now, i; if (inHand || (mm || K.errands && K.errands.now)) hand(); if (K.going && K.going.room) roomStep(dt); if (hold(dt) || !mm || !G.player || K.going) return; mm.t += dt; crumb(); clothe(mm); feet(mm, dt); filming(mm, dt); spare(mm); wreck(mm, dt); seats(mm); if (mm.grace > 0 && (mm.grace -= dt) <= 0) { K.quietly(true); if (mm.report) K.wanted(mm.report, true); mm.report = null; } for (i = 0; i < drivers.length; i++) if (!drivers[i].v.dead) stepDriver(drivers[i], dt);
    if (W.on) { W.t = K.near(W, W.r) ? 0 : W.t + dt; if (W.t > 3) W.on = false; }
  } });
})();
