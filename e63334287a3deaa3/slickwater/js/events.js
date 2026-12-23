/*
 * Small things that happen in the street (RP.Events). One at a time, a minute or so apart, never the same one twice in ten minutes, never during
 * a job or while City Patrol is after you. Each is a little scene you can walk past, watch or step into.
 *
 *   Events.list              what there is: { id, when(h, district), wide, start(e), step(e, dt) }
 *   Events.now               the scene that is on, or null. Events.off = true: none (a mission that wants the street to itself)
 *   Events.wipe()            all of it away at once
 *   Events.start('purse')    this one, now (tests); true if a place was found · Events.stop() it breaks up and everybody goes their way
 *
 * A scene (e) is put together with e.person, e.car, e.prop, e.use, e.say, e.talk and e.pay, and whatever it made is taken away again when you
 * can't see it any more. A shot, a crash or a car through the middle breaks it up. The words are in js/es/life.js in Spanish.
 */
(function () {
  'use strict';
  var T = THREE, G = RP.G, M = RP.M, PI = Math.PI, X = RP.Events = { list: [], now: null, off: false, last: {}, count: 0 }, clock = 0, wait = 35, UID = 0;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function one(l) { return l[Math.floor(Math.random() * l.length)]; }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }
  function me() { var p = G.player; return p.vehicle ? p.vehicle.pos : p.pos; }
  function sees(x, y, z) { return RP.Traffic && RP.Traffic.sees ? RP.Traffic.sees(x, y, z) : false; }
  function to(a, b) { return Math.atan2(b.x - a.x, b.z - a.z); }

  // ------------------------------------------------------------------ things to put there: boxes and tubes in one mesh, one draw each
  var MAT = null, GEO = {};
  function build(L) {
    var pos = [], nor = [], col = [], c = new T.Color(), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(); L.forEach(function (o) {
      var g = (o.r != null ? new T.CylinderGeometry(o.r, o.r2 == null ? o.r : o.r2, o.h, o.n || 10) : new T.BoxGeometry(o.w, o.h, o.d)).toNonIndexed(); g.applyMatrix4(m.compose(new T.Vector3(o.x || 0, o.y || 0, o.z || 0), q.setFromEuler(e.set(o.rx || 0, o.ry || 0, o.rz || 0)), new T.Vector3(1, 1, 1)));
      c.copy(RP.col ? RP.col(o.c) : c.set(o.c)); var P = g.attributes.position, N = g.attributes.normal; for (var i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(c.r, c.g, c.b); } g.dispose();
    });
    var b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); b.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return b;
  }
  var SHAPE = {
    bag: [{ w: 0.32, h: 0.22, d: 0.13, y: 0.11, c: '#7c2f33' }, { w: 0.34, h: 0.07, d: 0.15, y: 0.2, c: '#5e2226' }, { w: 0.05, h: 0.04, d: 0.02, y: 0.17, z: 0.08, c: '#d8b45a' }, { w: 0.02, h: 0.2, d: 0.02, x: -0.12, y: 0.32, c: '#5e2226' }, { w: 0.02, h: 0.2, d: 0.02, x: 0.12, y: 0.32, c: '#5e2226' }, { w: 0.26, h: 0.02, d: 0.02, y: 0.42, c: '#5e2226' }],
    wallet: [{ w: 0.12, h: 0.025, d: 0.09, y: 0.015, c: '#5a3a22' }, { w: 0.1, h: 0.012, d: 0.05, y: 0.033, z: 0.01, c: '#7fae7a' }],
    buckets: [{ r: 0.17, r2: 0.14, h: 0.36, x: -0.36, y: 0.18, z: 0.42, c: '#e8e6df', n: 14 }, { r: 0.17, r2: 0.14, h: 0.36, x: 0, y: 0.18, z: 0.56, c: '#e06a2c', n: 14 }, { r: 0.17, r2: 0.14, h: 0.36, x: 0.36, y: 0.18, z: 0.42, c: '#e8e6df', n: 14 }, { w: 0.42, h: 0.42, d: 0.4, y: 0.21, z: -0.05, c: '#3b6ea8' }, { r: 0.12, r2: 0.1, h: 0.14, x: 0.8, y: 0.07, z: 0.85, c: '#2f7d4f' }],
    couch: [{ w: 1.95, h: 0.3, d: 0.85, y: 0.28, c: '#5a7f6b' }, { w: 1.95, h: 0.5, d: 0.22, y: 0.62, z: -0.32, c: '#547764' }, { w: 0.22, h: 0.3, d: 0.85, x: -0.9, y: 0.52, c: '#4d6d5c' }, { w: 0.22, h: 0.3, d: 0.85, x: 0.9, y: 0.52, c: '#4d6d5c' }, { w: 0.76, h: 0.1, d: 0.58, x: -0.39, y: 0.47, z: 0.08, c: '#658c77' }, { w: 0.76, h: 0.1, d: 0.58, x: 0.39, y: 0.47, z: 0.08, c: '#658c77' }],
    crates: [{ w: 0.5, h: 0.4, d: 0.4, y: 0.2, c: '#b58a55' }, { w: 0.46, h: 0.36, d: 0.4, x: 0.55, y: 0.18, ry: 0.3, c: '#a97f4c' }, { w: 0.44, h: 0.34, d: 0.36, x: 0.06, y: 0.57, ry: 0.2, c: '#bd9360' }],
    table: [{ w: 0.95, h: 0.04, d: 0.55, y: 0.86, c: '#2a5b45' }, { w: 0.04, h: 0.86, d: 0.04, x: -0.42, y: 0.43, z: -0.22, c: '#4a4f57' }, { w: 0.04, h: 0.86, d: 0.04, x: 0.42, y: 0.43, z: -0.22, c: '#4a4f57' }, { w: 0.04, h: 0.86, d: 0.04, x: -0.42, y: 0.43, z: 0.22, c: '#4a4f57' }, { w: 0.04, h: 0.86, d: 0.04, x: 0.42, y: 0.43, z: 0.22, c: '#4a4f57' }, { r: 0.035, r2: 0.048, h: 0.1, x: -0.22, y: 0.93, c: '#c23b30' }, { r: 0.035, r2: 0.048, h: 0.1, x: 0, y: 0.93, c: '#c23b30' }, { r: 0.035, r2: 0.048, h: 0.1, x: 0.22, y: 0.93, c: '#c23b30' }],
    light: [{ r: 0.02, h: 2.3, y: 1.15, c: '#22252b' }, { r: 0.018, h: 1, x: 0.2, y: 0.32, rz: 0.75, c: '#22252b' }, { r: 0.018, h: 1, x: -0.2, y: 0.32, rz: -0.75, c: '#22252b' }, { w: 0.62, h: 0.42, d: 0.1, y: 2.4, c: '#22252b' }, { w: 0.54, h: 0.34, d: 0.02, y: 2.4, z: 0.06, c: '#fff4d8' }],
    camera: [{ r: 0.022, h: 1.35, y: 0.66, c: '#1c1f24' }, { r: 0.018, h: 1.3, x: 0.24, y: 0.58, rz: 0.42, c: '#1c1f24' }, { r: 0.018, h: 1.3, x: -0.24, y: 0.58, rz: -0.42, c: '#1c1f24' }, { w: 0.18, h: 0.24, d: 0.42, y: 1.46, c: '#23272e' }, { r: 0.07, h: 0.2, y: 1.46, z: 0.3, rx: PI / 2, c: '#111317' }, { r: 0.12, h: 0.06, y: 1.68, z: -0.06, rz: PI / 2, c: '#23272e' }]
  };
  function mesh(name) { if (!MAT) MAT = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }); var m = new T.Mesh(GEO[name] || (GEO[name] = build(SHAPE[name])), MAT); m.castShadow = m.receiveShadow = RP.R.qname !== 'low'; return m; }

  // ------------------------------------------------------------------ a place for it: a stretch of sidewalk not far off, better out of sight, better ahead of you
  var _o = { x: 0, y: 0, z: 0, yaw: 0 };
  function find(wide, lo, hi) {
    var R = RP.Roads, D = RP.Peds, c = me(), p = G.player, yaw = p.vehicle ? p.vehicle.yaw : p.yaw, L = R.near(c.x, c.z, hi), b = null, bs = -1e9; for (var k = 0; k < 46 && L.length; k++) {
      var h = one(L), e = h.e, sd = Math.random() < 0.5 ? 1 : -1; if (e.kind !== 'street' || !e.ok || e.deck || e.L < 45) continue; var w = D.side(e, sd); if (!D.good(w)) continue; var s = rnd(14, e.L - 14); D.at(w, s, 0.6, _o); var x = _o.x, z = _o.z, d = Math.hypot(x - c.x, z - c.z); if (d < lo || d > hi || D.quiet(x, z)) continue;
      R.at(e, s, 0, _o); var ry = _o.yaw, n = 0, i; for (i = 0; i < 4; i++) { D.at(w, s + (i - 1.5) * 2, i % 2 ? 0.25 : 0.9, _o); if (!RP.W.blocked(_o.x, _o.y + 0.5, _o.z, 0.3, 1.2) && RP.City.kind(_o.x, _o.z) !== 0) n++; } D.at(w, s, 0, _o); var ax = _o.x, az = _o.z; D.at(w, s, 1, _o); if (n < 4 || Math.hypot(ax - _o.x, az - _o.z) < wide - 1.9 || !RP.Collide.ready(x, z)) continue;
      var see = sees(x, 1.4, z); if (see && d < 58) continue; var sc = Math.cos(Math.atan2(x - c.x, z - c.z) - yaw) * 2 + (see ? 0 : 1) - Math.abs(d - 48) / 30 + Math.random(); if (sc > bs) { bs = sc; b = { e: e, w: w, s: s, sd: sd, yaw: ry, x: x, z: z }; }
    } return b;
  }

  // ------------------------------------------------------------------ a scene and what it is made with
  function Scene(def, at) { this.def = def; this.id = def.id; this.at = at; this.x = at.x; this.z = at.z; this.men = []; this.cars = []; this.props = []; this.uses = []; this.t = 0; this.st = ''; this.over = false; this.n = ++UID; this.lines = []; this.lineT = 0; }
  var S = Scene.prototype;
  // so many metres along the street from the middle of it, f across the sidewalk: 0 the curb, 1 the house wall
  S.spot = function (along, f) { var a = this.at, o = { x: 0, y: 0, z: 0, yaw: 0 }; RP.Peds.at(a.w, a.s + along, f, o); o.y = RP.W.ground(o.x, o.z, o.y + 1.2).y; return o; };
  S.lane = function (along) { var e = this.at.e, F = this.at.sd > 0 ? e.f : e.r, back = !F.length, L = back ? (this.at.sd > 0 ? e.r : e.f) : F, off = L[0], i, o = { x: 0, y: 0, z: 0, yaw: 0 }; for (i = 1; i < L.length; i++) if (L[i] * this.at.sd > off * this.at.sd) off = L[i]; var dir = (this.at.sd > 0) !== back ? 1 : -1; RP.Roads.at(e, this.at.s + along * dir, off, o); if (dir < 0) o.yaw += PI; return o; };
  S.person = function (p, o) { o = o || {}; o.keep = true; o.mood = o.mood || 'stand'; var m = RP.Peds.add(p, o); m.scene = this; if (o.yaw != null) m.yaw = o.yaw; if (o.face) { m.face = o.face; m.yaw = to(m.pos, o.face); } this.men.push(m); return m; };
  S.car = function (kind, p, hex) { var v = RP.Vehicles.spawn(kind, p.x, p.z, p.yaw, hex || null, p.y); if (!v) return null; v.keep = true; v.scene = this; this.cars.push(v); return v; };
  S.prop = function (name, p, yaw) { var g = mesh(name); g.position.set(p.x, p.y, p.z); g.rotation.y = yaw == null ? p.yaw || 0 : yaw; RP.R.scene.add(g); this.props.push(g); return g; };
  S.unprop = function (g) { var i = this.props.indexOf(g); if (i >= 0) this.props.splice(i, 1); RP.R.scene.remove(g); };
  S.use = function (k, at, label, hold, fn, when) { var id = 'event.' + k, e = this; if (this.uses.indexOf(id) < 0) this.uses.push(id); RP.Use.add({ id: id, at: at, r: 2, label: RP.t(label), hold: hold, rank: 1, when: function (p) { return p.state === 'move' && !p.vehicle && (!when || when()); }, fn: function (p) { e.unuse(k); e.lines.length = 0; fn(p); } }); };
  S.unuse = function (k) { var id = 'event.' + k, i = this.uses.indexOf(id); if (i >= 0) { this.uses.splice(i, 1); RP.Use.del(id); } };
  S.say = function (m, s) { if (m && !m.gone && m.state !== 'down' && m.near < 24) RP.Peds.say(m, s, true); };
  // lines one after the other while you're near enough to hear them
  S.talk = function (L, gap) { this.lines = L.slice(); this.gap = gap || 3.4; this.lineT = 0.3; };
  S.pay = function (n, why) { RP.Cash.add(n, why || 'street'); X.paid = (X.paid || 0) + n; };
  S.near = function (o) { return G.player.vehicle ? 99 : dist(G.player.pos, o.pos || o.position || o); };
  S.fine = function (m) { return !m.gone && m.state !== 'down' && m.state !== 'getup' && m.state !== 'flee' && m.state !== 'cower'; };
  // back to their own lives
  S.free = function (m) { var i = this.men.indexOf(m); if (i < 0) return; this.men.splice(i, 1); m.scene = null; if (!m.gone) RP.Peds.release(m); };
  S.done = function () { if (this.over) return; this.over = true; this.t1 = clock; this.lines.length = 0; this.uses.slice().forEach(function (id) { RP.Use.del(id); }); this.uses.length = 0; if (this.snd) { this.snd.stop(0.6); this.snd = null; } while (this.men.length) this.free(this.men[0]); this.cars.forEach(function (v) { v.blink = v.ind = 0; }); };
  // somebody gets in and drives off, back into the traffic
  S.drive = function (v, m) { if (m) { var i = this.men.indexOf(m); if (i >= 0) this.men.splice(i, 1); RP.Peds.remove(m); } var j = this.cars.indexOf(v); if (j < 0 || v.driver) return; v.blink = v.ind = 0; v.keep = false; if (RP.Traffic.give(v, {})) { this.cars.splice(j, 1); v.scene = null; if (RP.Audio.play) RP.Audio.play('car.shut', { pos: v.pos, gain: 0.5 }); } else { v.left = true; } };
  S.wipe = function () { this.done(); this.props.forEach(function (g) { RP.R.scene.remove(g); }); this.props.length = 0; this.cars.forEach(function (v) { if (v.unit) v.unit = false; if (!v.driver && RP.Vehicles.list.indexOf(v) >= 0) RP.Vehicles.remove(v); else v.keep = false; }); this.cars.length = 0; };
  function add(o) { X.list.push(o); }
  function day(h) { return h > 7.5 && h < 19.5; }

  // ------------------------------------------------------------------ 1 · somebody grabs a bag and runs
  add({ id: 'purse', wide: 2.6, when: function (h) { return h > 8 && h < 23; }, start: function (e) {
    e.vic = e.person(e.spot(0, 0.4)); e.thief = e.person(e.spot(-1.6, 0.7), { fem: false }); e.bag = e.prop('bag', e.vic.pos, 0); e.vic.pose = 'text'; e.hold = e.vic;
  }, step: function (e, dt) {
    var v = e.vic, m = e.thief; if (e.hold) carry(e.bag, e.hold);
    if (!e.st) { if (dist(me(), v.pos) < 27 && sees(v.pos.x, 1.4, v.pos.z) || e.t > 45) { e.st = 'run'; e.hold = m; m.from = { x: v.pos.x, y: 0, z: v.pos.z }; m.run = 4.7; m.top = 1.6; RP.Peds.flee(m); m.until = 1e9; v.pose = 'idle'; e.say(v, 'My bag! Stop them! That’s my bag!'); if (RP.Audio.scream && v.near < 60) RP.Audio.scream(v.pos, v.fem); } }
    else if (e.st === 'run') { m.until = 1e9; if (m.state !== 'flee' && m.state !== 'down' && m.state !== 'getup' && m.state !== 'cross') { m.fear = 3; RP.Peds.flee(m); } if (m.state === 'down') { e.st = 'drop'; e.hold = null; var g = RP.W.ground(m.pos.x + 0.6, m.pos.z, m.pos.y + 1).y; e.bag.position.set(m.pos.x + 0.6, g, m.pos.z); e.free(m); e.use('bag', { x: e.bag.position.x, y: g, z: e.bag.position.z }, 'Pick up the bag', 0, function () { e.unprop(e.bag); e.bag = null; e.st = 'have'; RP.emit('callout', RP.t('Give it back, or walk away with it')); e.use('back', function () { return v.pos; }, 'Give the bag back', 0, function () { e.say(v, one(['You’re an angel. Here, please, take this.', 'You ran after them? For my bag? Take this. Please.'])); e.pay(60, 'thanks'); e.done(); }); }); } else if (dist(m.pos, me()) > 120 && !sees(m.pos.x, 1.4, m.pos.z)) { e.unprop(e.bag); e.bag = null; RP.Peds.remove(m); e.done(); } if (e.t % 4 < dt) e.say(v, 'Somebody stop them!'); }
    else if (e.st === 'drop') { if (v.state === 'act' && dist(v.pos, e.bag.position) > 3 && v.near < 90) RP.Peds.go(v, e.bag.position.x, e.bag.position.z, 2.2, function (k) { k.state = 'act'; k.until = 1e9; }); }
    else if (e.st === 'have' && dist(me(), v.pos) > 55) { e.pay(90, 'found'); RP.emit('crime', { kind: 'theft', pos: v.pos, by: G.player, victim: v }); e.done(); }
  } });
  function carry(g, m) { var s = Math.sin(m.yaw), c = Math.cos(m.yaw); g.position.set(m.pos.x - c * 0.32, m.pos.y + 0.55, m.pos.z + s * 0.32); g.rotation.y = m.yaw + PI / 2; }

  // ------------------------------------------------------------------ 2 · a hold-up against a wall: stop it, or ask for a share
  add({ id: 'holdup', wide: 2.4, when: function (h) { return h > 19 || h < 6; }, start: function (e) { e.vic = e.person(e.spot(0, 0.95)); e.man = e.person(e.spot(1.4, 0.55), { fem: false, face: e.vic.pos }); e.man.pose = 'talk'; e.vic.face = e.man.pos; e.vic.pose = 'cower';
    e.use('cut', function () { return e.man.pos; }, 'Ask for a share', 1.2, function () { e.say(e.man, 'What? Fine. Fine! Half. Now get lost.'); e.pay(120, 'share'); RP.emit('crime', { kind: 'robbery', pos: e.man.pos, by: G.player, victim: e.vic, loud: 14 }); e.away(); }); e.away = function () { var m = e.man, v = e.vic, f = { x: G.player.pos.x, y: 0, z: G.player.pos.z }; e.done(); m.from = v.from = f; m.fear = v.fear = 3; RP.Peds.flee(m); if (v.state !== 'down') RP.Peds.flee(v); };
  }, step: function (e) {
    var m = e.man, v = e.vic, p = G.player; if (e.st) return; if (m.near < 16 && !e.lines.length && !e.told) { e.told = true; e.talk([[m, 'Phone. Wallet. Nice and slow.'], [v, 'Okay! Okay! Just take it!'], [m, 'The watch as well. Come on, come on.']], 3); }
    if (m.state === 'down' || m.hits > 0 || p.aiming && !p.vehicle && m.near < 14 && RP.W.los(p.pos.x, p.pos.y + 1.5, p.pos.z, m.pos.x, m.pos.y + 1.3, m.pos.z)) { e.st = 'saved'; e.lines.length = 0; if (m.state !== 'down') { m.from = { x: p.pos.x, y: 0, z: p.pos.z }; e.free(m); m.fear = 3; RP.Peds.flee(m); } else e.free(m); v.pose = 'idle'; e.unuse('cut'); v.face = p.pos; RP.after(1.4, function () { if (e.over) return; e.say(v, 'I thought that was it. Here, it’s all I’ve got on me. Thank you.'); if (v.near < 30) e.pay(80, 'thanks'); e.done(); }); }
    else if (v.state === 'down') e.away(); else if (e.t > 60 && m.near > 18) e.away();
  } });

  // ------------------------------------------------------------------ 3 · a drummer on buckets, and people who stop to listen
  add({ id: 'drummer', wide: 3.4, when: function (h, d) { return h > 10 && h < 23 && (d === 'midtown' || d === 'village' || d === 'china'); }, start: function (e) {
    var a = e.spot(0, 0.95), c = e.spot(0, 0), y = to(a, c), i; a.yaw = y; e.kit = e.prop('buckets', a, y); e.man = e.person({ x: a.x, y: a.y, z: a.z, yaw: y }); e.man.pose = 'sit'; e.man.brave = true; for (i = 0; i < 4; i++) { var q = e.spot(-1.8 + i * 1.2, i % 2 ? 0.1 : 0.25); e.person(q, { face: e.man.pos }).pose = i === 1 ? 'text' : i === 3 ? 'listen' : 'idle'; }
    e.can = { x: a.x + Math.cos(y) * 0.8 + Math.sin(y) * 0.85, y: a.y, z: a.z - Math.sin(y) * 0.8 + Math.cos(y) * 0.85 }; e.tips = 0; tip(e);
  }, step: function (e, dt) { var A = RP.Audio; if (!e.snd && A.loop && (e.sT = (e.sT || 0) - dt) < 0) { e.sT = 1.5; e.snd = A.loop('score.drums', { pos: e.man.pos, gain: 0.55, ref: 5, bus: 'fx' }); } if (e.man.state === 'down' || !e.fine(e.man) || e.t > 200 && e.man.near > 45) e.done(); } });
  function tip(e) { e.use('tip', e.can, 'Drop $2 in the can', 0, function () { if (!RP.Cash.pay(2, 'tip')) return; e.tips++; if (RP.Audio.play) RP.Audio.play('coins', { pos: e.can, gain: 0.6 }); e.say(e.man, ['Thank you, thank you! This one’s for you!', 'You again! You’ve got rhythm, I can tell!', 'Two more and I buy a fourth bucket!'][Math.min(2, e.tips - 1)]); RP.after(3, function () { if (!e.over && e.tips < 4) tip(e); }); }); }

  // ------------------------------------------------------------------ 4 · a broken-down cab with its hood steaming
  add({ id: 'breakdown', wide: 1.6, when: function () { return true; }, start: function (e) {
    var l = e.lane(0); if (sees(l.x, 1, l.z)) return false; e.v = e.car('cab', l); if (!e.v) return false; e.v.blink = 2; var s = Math.sin(l.yaw), c = Math.cos(l.yaw), f = e.v.ty.len / 2; e.hood = { x: l.x + s * (f + 0.7), y: l.y, z: l.z + c * (f + 0.7) }; e.man = e.person({ x: l.x + s * (f + 0.9) - c * 0.9, y: l.y, z: l.z + c * (f + 0.9) + s * 0.9, yaw: l.yaw + PI }, { face: { x: l.x + s * (f - 0.6), z: l.z + c * (f - 0.6) } }); e.man.pose = 'phone';
    e.use('fix', e.hood, 'Have a look at the engine', 3.5, function () { e.st = 'ok'; e.v.blink = 0; if (RP.Audio.play) RP.Audio.play('eng.start', { pos: e.v.pos, gain: 0.7 }); e.say(e.man, 'It runs! Forty-one years I drive, it never listens to me. Here!'); e.pay(40, 'thanks'); RP.after(2.6, function () { if (e.over) return; e.drive(e.v, e.man); e.done(); }); });
  }, step: function (e, dt) {
    var v = e.v; if (v.driver || e.man.state === 'down') { e.done(); return; } if (!e.st) { v.blink = 2; if ((e.pf = (e.pf || 0) - dt) < 0 && RP.Props.fx) { e.pf = 0.16; var f = v.ty.len / 2 - 0.7, s = Math.sin(v.yaw), c = Math.cos(v.yaw), q = rnd(-0.5, 0.5); RP.Props.fx.puff(0, v.pos.x + s * f + c * q, v.pos.y + 1.02, v.pos.z + c * f - s * q, rnd(-0.2, 0.2), rnd(0.9, 1.5), rnd(-0.2, 0.2), 2.2, 0.18, 0.5, -0.1, 0.8); } if (e.man.near < 12 && !e.told) { e.told = true; e.talk([[e.man, 'Yes, I’m still here. No, it’s still smoking.'], [e.man, 'What do you mean, two hours?']], 5); } if (e.t > 240 && e.man.near > 60) e.done(); }
  } });

  // ------------------------------------------------------------------ 5 · two drivers and one small dent
  add({ id: 'argument', wide: 1.6, when: function (h) { return h > 7 && h < 23; }, start: function (e) {
    var a = e.lane(0), b = e.lane(-6.1); if (sees(a.x, 1, a.z)) return false; e.a = e.car(one(['saloon', 'hatch', 'cab']), a); e.b = e.car(one(['crossover', 'minivan', 'van']), b); if (!e.a || !e.b) return false; e.a.blink = e.b.blink = 2; var s = Math.sin(a.yaw), c = Math.cos(a.yaw), k = e.at.sd * (1), side = Math.sign((e.x - a.x) * c - (e.z - a.z) * s) || k, g = -3.05, X1 = a.x + s * g + c * side * 1.75, Z1 = a.z + c * g - s * side * 1.75;
    e.m = e.person({ x: X1 + s * 0.65, y: a.y, z: Z1 + c * 0.65 }); e.n = e.person({ x: X1 - s * 0.65, y: a.y, z: Z1 - c * 0.65 }); e.m.face = e.n.pos; e.n.face = e.m.pos; e.m.yaw = to(e.m.pos, e.n.pos); e.n.yaw = to(e.n.pos, e.m.pos); e.m.pose = e.n.pose = 'talk';
    e.use('calm', { x: X1, y: a.y, z: Z1 }, 'Calm them down', 1.6, function () { e.talk([[e.n, 'You know what? They’re right. It’s a bumper.'], [e.m, 'It was a nice bumper. …Fine. Drive safe.']], 2.4); e.st = 'calm'; e.t = 0; });
  }, step: function (e) {
    if (e.m.near < 15 && !e.told) { e.told = true; e.talk([[e.m, 'You were on the phone! I saw you on the phone!'], [e.n, 'You stopped at a green light!'], [e.m, 'There was a pigeon!'], [e.n, 'A pigeon. You stopped for a pigeon.'], [e.m, 'Look at that dent!'], [e.n, 'That dent is older than I am!']], 3.2); }
    if (e.st === 'calm') { if (e.t > 5.5) { e.drive(e.a, e.m); e.drive(e.b, e.n); e.done(); } return; } if (e.m.state === 'down' || e.n.state === 'down' || e.a.driver || e.b.driver) { e.done(); return; }
    if (e.told && !e.lines.length && !e.st && e.t > 40) { e.st = 'shove'; e.n.knock(Math.sin(e.m.yaw) * 2.4, Math.cos(e.m.yaw) * 2.4); } if (e.t > 200 && e.m.near > 50) e.done();
  } });

  // ------------------------------------------------------------------ 6 · a chase, and for once it isn't about you
  add({ id: 'chase', far: true, when: function () { return !!(RP.Police && RP.Police.pilot); }, start: function (e) {
    var c = me(), p = G.player, L = RP.Roads.near(c.x, c.z, 130), b = null, k, P = RP.Police; for (k = 0; k < 40 && !b; k++) { var h = one(L); if (!h || h.d < 66 || h.e.kind !== 'street' || !h.e.ok || h.e.L < 60) continue; var dir = h.e.f.length ? 1 : -1, off = dir > 0 ? h.e.f[0] : h.e.r[0], s = h.e.L / 2, o = { x: 0, y: 0, z: 0, yaw: 0 }, o2 = { x: 0, y: 0, z: 0, yaw: 0 }; RP.Roads.at(h.e, s, off, o); RP.Roads.at(h.e, s - dir * 13, off, o2); if (sees(o.x, 1, o.z) || !RP.Collide.ready(o.x, o.z) || RP.Vehicles.list.some(function (v) { return dist(v.pos, o) < 7 || dist(v.pos, o2) < 7; })) continue; if (dir < 0) { o.yaw += PI; o2.yaw += PI; } b = [o, o2]; }
    if (!b) return false; var r = e.car(one(['muscle', 'sports', 'saloon']), b[0]), q = e.car('patrol', b[1]); if (!r || !q) { return false; } r.ai = q.ai = true; q.siren = 'wail'; r.hurry = q.hurry = true; [r, q].forEach(function (v) { v.vx = Math.sin(v.yaw) * 12; v.vz = Math.cos(v.yaw) * 12; }); e.r = P.pilot(r); e.q = P.pilot(q); e.leg = 0; e.trail = [q.pos.x, q.pos.z, r.pos.x, r.pos.z]; e.go = { x: c.x + Math.sin(p.yaw) * 12, z: c.z + Math.cos(p.yaw) * 12 }; e.dir = Math.atan2(c.x - b[0].x, c.z - b[0].z);
  }, step: function (e, dt) {
    var r = e.r.v, q = e.q.v, P = RP.Police; if (!r || !q || r.driver || q.driver) { e.done(); return; } var c = me(), d = dist(r.pos, c); if (e.leg === 0 && (dist(r.pos, e.go) < 30 || e.t > 30)) { e.leg = 1; e.go = { x: r.pos.x + Math.sin(e.dir) * 320, z: r.pos.z + Math.cos(e.dir) * 320 }; }
    // the patrol car takes the way the other one took
    var t = e.trail, n = t.length; if (Math.hypot(t[n - 2] - r.pos.x, t[n - 1] - r.pos.z) > 4) t.push(r.pos.x, r.pos.z); e.q.P = t; e.q.gx = r.pos.x; e.q.gz = r.pos.z; e.q.far = false;
    if (!P.steer(e.r, e.go.x, e.go.z, 19, false, dt) || !P.steer(e.q, r.pos.x, r.pos.z, Math.min(22, dist(r.pos, q.pos) * 0.8), false, dt)) { e.done(); return; } q.siren = dist(q.pos, c) < 60 ? 'yelp' : 'wail'; if (!e.told && d < 45) { e.told = true; RP.emit('sub', RP.t('Patrol radio: ') + RP.t('Still on them. Would somebody please get in front of this car?'), 3); }
    if (e.t > 14 && d > 150 && dist(q.pos, c) > 130 && !sees(r.pos.x, 1, r.pos.z) && !sees(q.pos.x, 1, q.pos.z) || e.t > 95) { e.wipe(); }
  } });

  // ------------------------------------------------------------------ 7 · a film crew, and you're in the picture
  add({ id: 'film', wide: 3, when: function (h) { return h > 8 && h < 24; }, start: function (e) {
    var a = e.spot(-1.1, 0.5), b = e.spot(1.1, 0.5), c = e.spot(5, 0.45), mid = e.spot(0, 0.5), d = e.spot(5.6, 0.9), l1 = e.spot(3, 0.05), l2 = e.spot(3, 1); e.mid = { pos: mid }; e.a = e.person(a, { fem: true, face: b }); e.b = e.person(b, { fem: false, face: a }); e.a.pose = e.b.pose = 'talk'; e.prop('camera', c, to(c, mid)); var o = e.spot(5.8, 0.42); e.op = e.person(o, { face: mid }); e.dir = e.person(d, { face: mid }); e.dir.pose = 'idle'; e.prop('light', l1, to(l1, mid)); e.prop('light', l2, to(l2, mid)); e.lit = [l1, l2]; e.cut = 0; e.next = 6;
    e.use('extra', function () { return e.dir.pos; }, 'Ask for a part', 0, function () { e.say(e.dir, 'You walk like you’ve never walked before. I love it. Fifty dollars. Go stand over there.'); e.pay(50, 'extra'); });
  }, step: function (e, dt) {
    if (!e.fine(e.dir) || !e.fine(e.a) || !e.fine(e.b)) { e.done(); return; } if (RP.night > 0.2 && RP.Night && RP.Night.spot) RP.Night.spot(e.x, e.mid.pos.y + 1.5, e.z, 5, 1.6, 1.5, 1.2); if ((e.next -= dt) < 0) { e.next = 16; if (e.dir.near < 20) e.talk([[e.dir, 'Quiet, please! And… action!'], [e.a, 'You said you’d never come back to this street.'], [e.b, 'I said I’d never come back for you. I came for the bagels.'], [e.dir, 'Cut! Again. More bagel.']], 3); }
    if (e.near(e.mid) < 1.9 && !(e.shy > clock)) { e.shy = clock + 9; e.lines.length = 0; e.next = 8; e.cut++; e.say(e.dir, ['Cut! Who is that? Who is that person?', 'Cut! You again! Walk around, there’s a whole city!', 'Cut. You know what? Keep it. The critics will call it brave.'][Math.min(2, e.cut - 1)]); } if (e.t > 240 && e.dir.near > 50) e.done();
  } });

  // ------------------------------------------------------------------ 8 · two visitors who hold the map the wrong way up
  var SIGHTS = [['the Brooklyn Bridge', 5238], ['Central Park', -1900], ['the Empire State Building', 900], ['Wall Street', 5900], ['the big museum on Fifth', -2700]];
  add({ id: 'tourists', wide: 2.2, when: day, start: function (e) {
    var a = e.spot(0, 0.4), b = e.spot(0.8, 0.4), L = SIGHTS.filter(function (s) { return Math.abs(s[1] - a.z) > 700; }); e.go = one(L); e.up = e.go[1] < a.z; e.a = e.person(a, { fem: true }); e.b = e.person(b, { fem: false }); e.a.pose = 'text'; e.b.face = e.a.pos; e.b.yaw = to(b, a); e.b.pose = 'idle';
    function tell(up) { e.unuse('up'); e.unuse('down'); var ok = up === e.up; e.say(e.a, ok ? 'Oh, thank you! See? I told you it was that way.' : 'Really? The map says… well, you live here.'); if (ok) e.pay(10, 'thanks'); var m = e.a, n = e.b; e.done(); RP.Peds.go(m, m.pos.x + (up ? 0 : 0), m.pos.z + (up ? -4 : 4), 1.4); RP.Peds.go(n, n.pos.x, n.pos.z + (up ? -4 : 4), 1.4); }
    e.use('up', function () { return e.a.pos; }, 'Point uptown', 0, function () { tell(true); }, function () { return e.told; }); e.use('down', function () { return e.b.pos; }, 'Point downtown', 0, function () { tell(false); }, function () { return e.told; });
  }, step: function (e) { if (e.a.near < 5 && !e.told) { e.told = true; e.a.face = e.b.face = G.player.pos; e.a.pose = 'talk'; RP.Peds.say(e.a, RP.t('Excuse me! Which way is {p}? Uptown or downtown?', { p: RP.t(e.go[0]) }), true); } if (!e.fine(e.a) || !e.fine(e.b) || e.t > 200 && e.a.near > 40) e.done(); } });

  // ------------------------------------------------------------------ 9 · movers, and a couch that won't
  add({ id: 'movers', wide: 3, when: function (h) { return h > 7 && h < 20; }, start: function (e) {
    var l = e.lane(0); if (sees(l.x, 1, l.z)) return false; e.v = e.car('boxtruck', l) || e.car('van', l); if (!e.v) return false; e.v.blink = 2; var c = e.spot(0, 0.35); e.couch = e.prop('couch', c, c.yaw); e.prop('crates', e.spot(3, 0.2)); e.a = e.person(e.spot(-1.5, 0.35), { face: c }); e.b = e.person(e.spot(1.55, 0.35), { face: c }); e.a.pose = 'talk'; e.b.pose = 'listen';
    e.use('lift', { x: c.x, y: c.y, z: c.z }, 'Give them a hand', 3, function () { e.st = 'ok'; e.unprop(e.couch); if (RP.Audio.thud) RP.Audio.thud(e.v.pos, 1); e.say(e.a, 'Three people! That’s all it ever needed! Here, for the back pain.'); e.pay(30, 'work'); RP.after(3, function () { if (e.over) return; RP.Peds.remove(e.b); e.drive(e.v, e.a); e.done(); }); });
  }, step: function (e) { if (e.a.near < 11 && !e.told) { e.told = true; e.talk([[e.a, 'You lift, I say when.'], [e.b, 'You always say when. I never say when.'], [e.a, 'Fine. Say when.'], [e.b, '…My back hurts.']], 3.1); } if (e.v.driver || !e.fine(e.a) || !e.fine(e.b)) e.done(); else if (!e.st && e.t > 240 && e.a.near > 50) { e.drive(e.v, e.a); e.done(); } } });

  // ------------------------------------------------------------------ 10 · three cups, one ball, no chance
  add({ id: 'cups', wide: 3, when: function (h, d) { return h > 10 && h < 22 && d !== 'uptown'; }, start: function (e) {
    var c = e.spot(0, 0.75), a = e.spot(0, 1), out = e.spot(0, 0), y = to(a, out); e.table = e.prop('table', c, y); e.man = e.person({ x: c.x - Math.sin(y) * 0.6, y: c.y, z: c.z - Math.cos(y) * 0.6, yaw: y }, { face: out }); e.man.pose = 'talk'; e.man.wild = false; for (var i = 0; i < 3; i++) e.person(e.spot(-1.1 + i * 1.1, 0.25 + (i % 2) * 0.1), { face: c }).pose = i === 1 ? 'talk' : 'idle';
    e.use('cups', { x: c.x, y: c.y, z: c.z }, 'Say where the ball really is', 1.1, function () { e.st = 'out'; e.talk([[e.men[2], 'Wait. It’s in their sleeve?'], [e.man, 'Forty bucks, and you never saw me. Deal? Deal.']], 2.2); RP.after(3.4, function () { if (e.over) return; e.pay(40, 'hush'); var m = e.man; e.free(m); m.from = { x: G.player.pos.x, y: 0, z: G.player.pos.z }; m.fear = 3; RP.Peds.flee(m); RP.after(1.5, function () { e.done(); }); }); });
  }, step: function (e) { if (e.st) return; if (e.man.near < 10 && !e.told) { e.told = true; e.talk([[e.man, 'Follow the ball, follow the ball! Everybody watches, nobody sees!'], [e.men[1], 'The left one! No. The middle!'], [e.man, 'So close! You were so close!']], 3.3); } if (!e.fine(e.man) || e.t > 200 && e.man.near > 45) e.done(); } });

  // ------------------------------------------------------------------ 11 · a wallet on the ground, and the person it belongs to
  add({ id: 'wallet', wide: 1.8, when: function (h) { return h > 7 && h < 23; }, start: function (e) { e.man = e.person(e.spot(0, 0.5), { yaw: e.at.yaw }); e.man.pose = 'text'; }, step: function (e) {
    var m = e.man; if (!e.st) { if (m.near < 20) { e.st = 'walk'; e.w = e.prop('wallet', m.pos, m.yaw + 0.6); m.keep = true; m.pose = 'idle'; m.state = 'go'; RP.Peds.join(m, to(me(), m.pos)); e.use('wallet', { x: m.pos.x, y: m.pos.y, z: m.pos.z }, 'Pick up the wallet', 0, function () { e.unprop(e.w); e.st = 'have'; RP.emit('callout', RP.t('Give it back, or walk away with it')); e.use('back', function () { return m.pos; }, 'Hand it back', 0, function () { m.keep = true; RP.Peds.act(m, 'talk', 4, G.player.pos); e.say(m, one(['My wallet! In this city? I’m calling my mother.', 'You could have kept that. You know that, right? Here.'])); e.pay(20, 'thanks'); RP.after(3.6, function () { e.done(); }); }); }); } else if (e.t > 120) e.done(); }
    else if (e.st === 'have' && dist(me(), m.pos) > 60) { e.pay(55, 'found'); e.done(); } else if (e.st === 'walk' && (e.t > 90 || m.near > 90)) e.done(); } });

  // ------------------------------------------------------------------ 12 · somebody asks somebody something
  add({ id: 'proposal', wide: 3, when: function (h, d) { return h > 11 && h < 23 && d !== 'finance'; }, start: function (e) { var a = e.spot(-0.55, 0.5), b = e.spot(0.55, 0.5); e.a = e.person(a, { face: b }); e.b = e.person(b, { face: a }); e.a.pose = 'talk'; e.b.pose = 'listen'; e.pals = [e.person(e.spot(-3.6, 0.9), { face: a }), e.person(e.spot(-4.3, 0.7), { face: a })]; e.pals[0].pose = 'text'; }, step: function (e) {
    if (!e.fine(e.a) || !e.fine(e.b)) { e.done(); return; } if (!e.st && e.a.near < 17) { e.st = 'ask'; e.t = 0; e.a.pose = 'hide'; e.talk([[e.a, 'I had a whole speech. I practiced on the subway. A stranger said yes.'], [e.a, 'So. Will you marry me?'], [e.b, '…'], [e.b, 'Yes! Obviously yes! Get up, that sidewalk is disgusting!']], 3.4); }
    if (e.st === 'ask' && e.t > 11.5) { e.st = 'yes'; e.a.pose = e.b.pose = 'talk'; e.pals.forEach(function (m) { m.pose = 'talk'; }); RP.Peds.near(e.x, e.z, 14, function (m) { if (!m.keep && m.state === 'go' && !m.mate && !m.lead) RP.Peds.act(m, Math.random() < 0.6 ? 'text' : 'talk', rnd(4, 9), e.a.pos); }); e.say(e.pals[1], 'They said yes! That’s my cousin! They said yes!'); } if (e.st === 'yes' && e.t > 24 || e.t > 240) e.done(); } });

  // ------------------------------------------------------------------ 13 · a parking ticket being written
  add({ id: 'ticket', wide: 1.8, when: function (h) { return h > 8 && h < 21; }, start: function (e) {
    var l = e.lane(0), f; if (sees(l.x, 1, l.z)) return false; e.v = e.car(one(['saloon', 'hatch', 'sports', 'van']), l); if (!e.v) return false; e.v.blink = 2; var s = Math.sin(l.yaw), c = Math.cos(l.yaw), sd = Math.sign((e.x - l.x) * c - (e.z - l.z) * s) || 1; f = function (a, q) { return { x: l.x + s * a + c * sd * q, y: l.y, z: l.z + c * a - s * sd * q }; }; e.cop = e.person(e.spot(1.3, 0.05), { body: one(['patrol1', 'patrol2', 'patrolf']), face: f(1.2, 0) }); e.cop.pose = 'text'; e.man = e.person(e.spot(-0.1, 0.12), { face: e.cop.pos }); e.man.pose = 'talk';
    e.use('ticket', function () { return e.cop.pos; }, 'Ask the officer for directions', 1.4, function () { e.st = 'ok'; e.lines.length = 0; RP.Peds.act(e.cop, 'talk', 1e9, G.player.pos); e.say(e.cop, 'Two blocks down, then left. Then… hey. HEY! Come back here with that car!'); RP.after(1.8, function () { if (e.over) return; e.drive(e.v, e.man); e.pay(20, 'thanks'); }); RP.after(6, function () { e.done(); }); });
  }, step: function (e) { if (e.st) return; if (e.man.near < 12 && !e.told) { e.told = true; e.talk([[e.man, 'Two minutes! I was in there two minutes!'], [e.cop, 'The sign says no minutes.'], [e.man, 'What sign?'], [e.cop, 'The one you parked on.']], 3); } if (e.v.driver || !e.fine(e.man) || !e.fine(e.cop) || e.t > 240 && e.man.near > 50) e.done(); } });

  // ------------------------------------------------------------------ when, and which
  function free() { var p = G.player; return p && p.alive && !G.over && !X.off && !RP.Peds.quiet(me().x, me().z) && !RP.Run.cur && !(RP.Police && RP.Police.level > 0) && !(RP.Alert && RP.Alert.level > 0) && !RP.W.indoor(p.pos.x, p.pos.y + 1, p.pos.z); }
  X.start = function (id) {
    var d = X.list.filter(function (o) { return o.id === id; })[0]; if (!d || X.now && !X.now.over) return false; if (X.now) left.push(X.now); X.now = null; var at = d.far ? { x: me().x, z: me().z } : find(d.wide || 2, 30, 82); if (!at) return false;
    if (!d.far) RP.Peds.near(at.x, at.z, 9, function (m) { if (!m.keep && !m.actor && !sees(m.pos.x, 1.4, m.pos.z)) RP.Peds.remove(m); });   // (room for it: whoever stood just there, unseen, is somewhere else)
    var e = new Scene(d, at), ok = d.start(e); if (ok === false) { e.over = false; e.men.slice().forEach(function (m) { RP.Peds.remove(m); }); e.men.length = 0; e.wipe(); return false; } X.now = e; X.last[id] = clock; X.count++; return true;
  };
  X.stop = function () { if (X.now) X.now.done(); };
  function next() {
    var h = RP.Clock ? RP.Clock.h : 13, k = RP.Traffic.district(me().x, me().z), L = X.list.filter(function (o) { return clock - (X.last[o.id] == null ? -1e9 : X.last[o.id]) > 600 && (!o.when || o.when(h, k)); }); if (!L.length) return false; L.sort(function (a, b) { return (X.last[a.id] || -1e6) - (X.last[b.id] || -1e6) + rnd(-500, 500); }); return X.start(L[0].id) || L[1] && X.start(L[1].id);
  }
  // what a scene leaves standing goes when you don't see it. It never holds up the next one
  var left = [], leftT = 0;
  function tidy() {
    var c = me(), i, k; for (k = left.length - 1; k >= 0; k--) { var e = left[k];
      for (i = e.props.length - 1; i >= 0; i--) { var g = e.props[i].position; if (dist(g, c) > 14 && !sees(g.x, g.y + 0.5, g.z) || dist(g, c) > 120) e.unprop(e.props[i]); }
      for (i = e.cars.length - 1; i >= 0; i--) { var v = e.cars[i]; if (RP.Vehicles.list.indexOf(v) < 0) e.cars.splice(i, 1); else if (v.driver || v === G.player.vehicle) { v.keep = false; e.cars.splice(i, 1); } else if (dist(v.pos, c) > 22 && !sees(v.pos.x, 1, v.pos.z) || dist(v.pos, c) > 170) { RP.Vehicles.remove(v); e.cars.splice(i, 1); } }
      if (!e.props.length && !e.cars.length) left.splice(k, 1); }
  }
  // everything away at once
  X.wipe = function () { if (X.now) X.now.wipe(); X.now = null; while (left.length) left.pop().wipe(); };
  function step(dt) {
    clock += dt; if ((leftT -= dt) < 0) { leftT = 0.5; tidy(); } var e = X.now; if (!e) { if ((wait -= dt) < 0) { wait = free() ? next() ? 5 : 4 : 6; } return; } e.t += dt; var c = me(), d = dist(c, e), i, m;
    if (!e.over) {
      // something loud: it's over, and they run
      var N = RP.Combat.noises, loud = null; for (i = 0; N && i < N.length; i++) if ((N[i].kind === 'shot' || N[i].kind === 'explosion') && dist(N[i].p, e) < 38) loud = N[i].p; for (i = 0; i < e.men.length; i++) { m = e.men[i]; if (m.gone) { e.men.splice(i--, 1); } }
      if (loud) { var L = e.men.slice(); e.done(); L.forEach(function (m) { if (m.state !== 'down') m.scare({ x: loud.x, y: 0, z: loud.z }, 4); }); }
      else { e.def.step(e, dt); if (!e.over && e.lines.length && (e.lineT -= dt) < 0) { var l = e.lines.shift(); e.lineT = e.gap; if (e.men.indexOf(l[0]) >= 0 && l[0].near < 16) e.say(l[0], l[1]); } if (d < 24) e.met = true; if (!e.over && !e.def.far && (d > 175 || !e.met && e.t > 70)) e.done();   // (nobody came: it's over, and there's room for the next)
        if (!e.over && !e.def.far && RP.Run.cur && d > 60) e.done(); }
      }
    if (e.over) { wait = rnd(40, 85); if (e.props.length || e.cars.length) left.push(e); X.now = null; }
  }
  RP.sys.add('events', { order: 52, start: function () { wait = 35; }, clear: function () { X.wipe(); X.off = false; }, step: step });
})();
