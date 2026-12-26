/*
 * Homes to burgle (RP.Home): somebody lives here, and what you meet goes by the clock.
 *
 *   23 to 7    they sleep upstairs. Noise wakes them: running, a creaking stair (keep to the wall, or crouch), broken glass, the cat
 *   18 to 23   they're in, reading in the parlour: come in another way and stay out of their sight
 *   7 to 18    nobody's in. Not for long: they come home a few minutes after you broke in, by the front door
 *
 * Whoever sees you shouts, then telephones (seven seconds); hold them at bay and they don't dial, but they never come to harm. Things to take and
 * the safe: js/rooms/rob.js. The house's own list of who, where and what stands in RP.Home.add below; the rooms are made by tools/rooms/rooms/brownstone.py.
 *   RP.Home.state(id) → { mode: 'asleep' | 'in' | 'out' | 'awake' | 'back', noise: 0..1, sees, rang }
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, H = RP.Home = { all: {} }, _d = new T.Vector3(), SEE = { skip: function (b) { return b.see || b.off; }, res: {} };
  function P() { return RP.G.player; }
  function V(p, y) { return new T.Vector3(p.x, p.y + (y || 0), p.z); }
  function play(n, p, g, rate) { if (RP.Audio.play) RP.Audio.play(n, { pos: p, gain: g == null ? 0.7 : g, rate: rate || 1 }); }
  function sub(h, text, sec) { RP.emit('sub', RP.t(h.o.who.name) + ': ' + RP.t(text), sec || 3); if (h.man && h.man.actor.say) h.man.actor.say(sec || 2); }
  function busy(h) { return !!(RP.G.mission && (h.o.not || []).indexOf(RP.G.mission.id) >= 0); }
  function mode() { var t = RP.Clock.h; return t >= 23 || t < 7 ? 'asleep' : t >= 18 ? 'in' : 'out'; }

  H.add = function (o) {
    var h = H.all[o.id] = { id: o.id, o: o, mode: null, noise: 0, t: 0, away: 0, trod: {}, hinted: false };
    o.room.use = function (r) { h.r = r; prompts(h); }; o.room.leave = function () { h.ids.forEach(RP.Use.del); quit(h); h.r = null; }; o.room.step = function (r, dt) { step(h, dt); }; o.room.frame = function (r, dt) { frame(h, dt); };
    o.room.id = o.id; o.room.rob = Object.assign({ goods: 'goods', sees: function () { return h.sees; }, not: o.not }, o.rob); RP.Rooms.add(o.room);
  };
  H.state = function (id) { var h = H.all[id]; return h && { mode: h.mode, noise: h.noise, sees: !!h.sees, rang: !!h.rang }; };

  // ------------------------------------------------------------------ ways in and out
  function prompts(h) {
    var r = h.r, o = h.o, p = r.points; h.ids = []; h.open = {};
    function use(id, u) { u.id = 'home.' + h.id + '.' + id; h.ids.push(u.id); RP.Use.add(u); }
    function broke(loud) { h.broke = true; RP.emit('crime', { kind: 'burglary', pos: P().pos, by: P(), loud: loud || 0 }); }
    if (o.use) o.use(h); var d = r.parts[o.front]; use('pick', { at: p.step, r: 1.2, rank: 1, hold: 3, get label() { return RP.t('Pick the lock'); }, when: function () { return !!d.locked && !busy(h); }, fn: function () { d.unlock(); play('mech.open', V(p.step, 1), 0.5); broke(); } });
    (o.picks || []).forEach(function (k) { var q = r.parts[k], at = p[k + 'door']; use('pick.' + k, { at: at, r: 1.2, rank: 1, hold: 2.4, get label() { return RP.t('Pick the lock'); }, when: function () { return !!q.locked && !busy(h); }, fn: function () { q.unlock(); play('mech.open', V(at, 1), 0.5); h.noise += 0.08; } }); });
    if (r.parts.sash) {   // the parlour window beside the stoop: up it goes, and in over the sill
      var s = r.parts.sash; function slide() { h.up = true; s.move(0, o.sash, 0); s.boxes.forEach(function (b) { b[0].off = true; }); play('creak', V(p.window, 1), 0.35, 1.5); }
      use('sash', { at: p.ledge, r: 0.9, rank: 2, get hold() { return h.up ? 0.3 : 1.6; }, get label() { return RP.t(h.up ? 'Climb in' : 'Slide the window up'); }, when: function () { return !busy(h); }, fn: function () { if (!h.up) { slide(); return; } broke(); over(p.window, r.yaw); } });
      use('sashout', { at: p.window, r: 1, rank: 0, hold: 0.3, get label() { return RP.t(h.up ? 'Climb out' : 'Slide the window up'); }, when: function () { return !busy(h); }, fn: function () { if (!h.up) { slide(); return; } over(p.ledge, r.yaw + Math.PI); } });
    }
    if (r.parts.portrait) { var f = r.parts.portrait; use('portrait', { at: p.safe, r: 1.1, rank: 3, hold: 0.5, get label() { return RP.t('Swing the portrait aside'); }, when: function () { return !!f.locked; }, fn: function () { f.unlock(); play('creak', V(p.safe, 1.3), 0.3, 1.6); } }); }
    if (o.back) {   // the garden door: bolted inside; over the walls it's a street further
      use('out', { at: p.garden, r: 1.1, rank: 2, hold: 0.8, get label() { return RP.t('Out through the gardens'); }, when: function () { return !busy(h); }, fn: function () { h.bolt = true; play('mech.bolt', V(p.garden, 1), 0.5); far(o.back); } });
      use('in', { at: { x: o.back.x, y: 0.15, z: o.back.z }, r: 1.5, hold: 1.4, get label() { return RP.t('Over the garden walls'); }, when: function () { return !busy(h); }, fn: function () { if (!h.bolt) { h.bolt = true; h.noise += 0.45; broke(); play('creak', null, 0.5); } far({ x: p.garden.x, y: p.garden.y, z: p.garden.z, yaw: r.yaw + Math.PI }); } });
    }
  }
  function put(at) { var p = P(); p.pos.set(at.x, at.y == null ? 0.15 : at.y, at.z); if (p.vel) p.vel.set(0, 0, 0); p.yaw = at.yaw || 0; if (RP.Cam.reset) { RP.Cam.reset(p); } RP.Cam.yaw = p.yaw; }
  function dark(fn) { if (RP.HUD && typeof RP.HUD.fade === 'function') RP.HUD.fade(fn); else fn(); }
  function over(at, yaw) { dark(function () { put({ x: at.x, y: at.y, z: at.z, yaw: yaw }); }); }
  function far(at) { dark(function () { put(at); }); }

  // ------------------------------------------------------------------ who lives here
  function hire(h, at) {
    if (!RP.AI || RP.Chars.ready === false) return null; var o = h.o.who, c = RP.AI.spawnCiv({ x: at.x, y: at.y, z: at.z, yaw: at.yaw }, { kind: o.kind || 'guest', body: o.body, wander: 0 }); c.keep = true; c.room = h.id; h.man = c;
    c.scare = function (from, k) { cow(h); }; c.takeDamage = function () { cow(h); if (!h.hit) { h.hit = true; RP.emit('crime', { kind: 'assault', pos: P().pos, by: P(), victim: c, loud: 15 }); } }; return c;
  }
  function fire(h) { var c = h.man; h.man = null; if (!c) return; c.alive = false; c.actor.root.rotation.x = 0; ['ents', 'civilians'].forEach(function (k) { var L = RP.G[k], i = L ? L.indexOf(c) : -1; if (i >= 0) L.splice(i, 1); }); if (c.actor.dispose) c.actor.dispose(); }
  function cow(h) { if (!h.man) return; if (h.mode === 'asleep') wake(h); h.held = 1.5; if (h.man.state !== 'cower') { h.man.path = null; h.man.state = 'cower'; h.man.speed = 0; if (!h.begged) { h.begged = true; sub(h, h.o.who.beg); } } h.man.cowerT = 1e9; }
  function begin(h) {
    var r = h.r, m = h.mode = mode(), p = r.points; h.noise = 0; h.sees = h.rang = h.broke = h.begged = h.hit = h.hinted = h.dial = h.coming = false; h.round = null; h.go = null; h.held = 0; h.call = null; h.t = 0; h.trod = {}; h.yowl = 0; h.up = false; h.bolt = false; cat(h, false);
    var d = r.parts[h.o.front]; if (d.t < 0.05) d.lock('Locked'); (h.o.picks || []).forEach(function (k) { if (r.parts[k].t < 0.05) r.parts[k].lock('Locked'); }); if (h.o.begin) h.o.begin(h); if (r.parts.sash) { r.parts.sash.move(0, 0, 0); r.parts.sash.boxes.forEach(function (b) { b[0].off = false; }); }
    if (m !== 'out') hire(h, m === 'asleep' ? p.bed : p.sofa); r.light(m === 'in' ? 1 : m === 'out' ? 0.3 : 0.07, 1, 0); if (r.parts.asleep) r.parts.asleep.show(m === 'asleep'); h.on = true;
  }
  function quit(h) { fire(h); h.on = false; h.mode = null; h.sees = false; }
  function cat(h, up) { var q = h.r.parts; if (q.cat) { q.cat.show(!up); q.catup.show(up); } }
  function wake(h) {
    if (h.mode !== 'asleep') return; h.mode = 'awake'; var r = h.r, g = r.points.getup, c = h.man; r.light(0.9, 0.4, 0.3); if (r.parts.asleep) r.parts.asleep.show(false); if (!c) return;
    c.pos.set(g.x, g.y, g.z); c.yaw = g.yaw; c.actor.root.rotation.x = 0; sub(h, h.o.who.wake); h.go = 1.6; h.goal = h.o.round[0];
  }
  function go(h, n, pace) { var c = h.man, q = h.r.points[n]; if (!c || !q) return; c.path = RP.W.path(c.pos.x, c.pos.z, q.x, q.z, 6000, c.pos.y, q.y); c.pathI = c.path && c.path.snapped ? 0 : 1; c.pace = pace || 1.2; c.actor.act && c.actor.act('stand'); }
  // can they see you from where they are?
  function sees(h) {
    var c = h.man, p = P(); if (!c || h.mode === 'asleep' || c.state === 'cower') return false; var dx = p.pos.x - c.pos.x, dz = p.pos.z - c.pos.z, e = Math.hypot(dx, dz), y = p.pos.y + (p.stealth ? 0.85 : 1.5), ey = c.pos.y + (h.mode === 'in' ? 1.15 : 1.55);
    if (e > 11 || Math.abs(p.pos.y - c.pos.y) > 2.6 || RP.Rooms.here !== h.r) return false; if (e > 1.4 && dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw) < e * (p.stealth ? 0.35 : 0.05)) return false;
    _d.set(dx, y - ey, dz); var L = _d.length(); if (L < 0.4) return true; _d.multiplyScalar(1 / L); return !RP.W.ray(c.pos.x, ey, c.pos.z, _d.x, _d.y, _d.z, L - 0.2, SEE);
  }
  function spot(h) {
    if (h.call != null || h.rang) return; h.call = 7; var c = h.man; c.path = null; if (h.mode === 'in') { h.mode = 'awake'; c.actor.act && c.actor.act('stand'); }
    sub(h, h.o.who.shout); RP.emit('crime', { kind: 'burglary', pos: P().pos, by: P(), victim: c, loud: 8 });
  }
  // ------------------------------------------------------------------ what makes a noise
  function hear(h, dt) {
    var p = P(), r = h.r, q = r.loc(p.pos.x, p.pos.z), y = p.pos.y - r.fl, sp = p.speed || 0, near = h.mode === 'asleep' ? (y > 4 ? 1 : 0.35) : 0.6, i;
    if (p.ground !== false && sp > 0.4 && !p.stealth) h.noise += dt * near * (sp > 3.4 ? 0.5 : 0.035); else h.noise = Math.max(0, h.noise - dt * 0.03);
    var s = h.o.creak; if (s && q.x > s.x0 && q.x < s.x1) for (i = 0; i < s.z.length; i++) { var on = Math.abs(q.z - s.z[i]) < 0.13 && y > 1.7; if (on && h.trod.i !== i) { h.trod.i = i; if (q.x < s.wall && sp > 0.15) { h.noise += p.stealth ? 0.12 : 0.34; play('creak', V(p.pos), p.stealth ? 0.35 : 0.8, 1.7 + i * 0.12); if (!h.hinted) { h.hinted = true; RP.emit('sub', RP.t('Old stairs creak in the middle. Keep to the wall.'), 4); } } } else if (!on && h.trod.i === i) h.trod.i = -1; }
    var N = RP.Combat.noises; for (i = 0; i < N.length; i++) { var n = N[i]; if (n.home || n.kind === 'step') continue; n.home = true; if (n.p.distanceTo(p.pos) < 25 && n.r > 6) h.noise += n.r > 40 ? 1 : 0.4; }
    var t = h.o.pet, k = r.at(t.at[0], t.at[1], t.at[2]); h.yowl = Math.max(0, h.yowl - dt); if (!h.yowl && Math.hypot(p.pos.x - k.x, p.pos.z - k.z) < (p.stealth ? t.r / 2 : t.r) && Math.abs(p.pos.y - k.y) < 1 && sp > 0.3) { h.yowl = 25; cat(h, true); play('gull', V(k, 0.3), 0.6, t.rate); if (h.mode === 'asleep' || h.mode === 'in') h.noise += 0.55; RP.emit('sub', (t.name ? RP.t(t.name) + ': ' : '') + RP.t(t.says), 2.5); }
    else if (h.yowl > 0 && h.yowl < 1) cat(h, false);
    h.noise = Math.min(1.2, h.noise);
  }
  function step(h, dt) {
    var r = h.r, p = P(); if (!r || !p) return; if (busy(h)) { if (h.on) quit(h); return; } var d = Math.hypot(p.pos.x - r.x, p.pos.z - r.z), inside = RP.Rooms.here === r;
    if (!h.on) { if (d < 60) begin(h); return; } if (d > 70) { h.away += dt; if (h.away > 4 && d > 70) { quit(h); } return; } h.away = 0;
    var c = h.man; if (!inside && !h.broke && mode() !== h.mode && (h.mode === 'asleep' || h.mode === 'in' || h.mode === 'out')) { quit(h); return; }   // (the hour struck, and nobody has been in)
    if (inside) { h.t += dt; hear(h, dt); }
    if (h.mode === 'out' && h.broke && h.t > h.o.home[0] && !h.coming) { h.coming = true; h.wait = 9; RP.emit('sub', RP.t('A key in the lock. They’re home.'), 3); }
    if (h.coming) { h.wait -= dt; if (h.wait <= 0 && !h.man) { h.coming = false; h.mode = 'back'; var o = r.points.home; hire(h, { x: o.x, y: o.y, z: o.z, yaw: r.yaw }); r.parts[h.o.front].unlock(); r.light(0.9, 0.5, 0.5); h.go = 1.5; h.goal = 'hall'; h.round = h.o.back0.slice(); } }
    if (h.mode === 'asleep' && h.noise >= 1) wake(h);
    if (h.mode === 'in' && h.noise >= 0.8 && c && !h.round) { h.round = h.o.check.slice(); h.mode = 'awake'; h.noise = 0; h.go = 0.8; h.goal = h.round.shift(); sub(h, h.o.who.hm); c.actor.act && c.actor.act('stand'); }
    c = h.man; if (!c) return;
    // they come and look
    if (h.go != null && c.state !== 'cower' && h.call == null) { h.go -= dt; if (h.go <= 0) { h.go = null; go(h, h.goal); } }
    else if ((h.mode === 'awake' || h.mode === 'back') && !c.path && h.call == null && c.state === 'idle') { if (!h.round) h.round = h.o.round.slice(1); if (h.round.length) { h.goal = h.round.shift(); h.go = 2.2; } }
    h.look = (h.look || 0) - dt; if (h.look <= 0) { h.look = 0.15; h.sees = sees(h); if (h.sees && (inside || h.broke)) spot(h); }
    if (h.held > 0) h.held -= dt; else if (c.state === 'cower' && h.held <= 0 && !(p.aiming)) { c.state = 'idle'; h.held = 0; if (h.call == null && !h.rang) h.call = 5; }
    if (h.call != null) {
      if (c.state !== 'cower') { h.call -= dt; c.path = null; c.speed = 0; if (h.sees) c.yaw = M.approachAngle(c.yaw, Math.atan2(p.pos.x - c.pos.x, p.pos.z - c.pos.z), 5, dt); if (h.call < 4.5 && !h.dial) { h.dial = true; c.actor.act && c.actor.act('phone'); } }
      if (h.call <= 0) { h.call = null; h.rang = true; h.dial = false; sub(h, h.o.who.call, 4); if (RP.Police && RP.Police.report) RP.Police.report({ level: 1, x: r.x, z: r.z, clothes: !p.mask, face: !p.mask && h.sees }); }
    }
  }
  function frame(h) {
    var c = h.man; if (!c) return; var a = c.actor; if (h.mode === 'asleep') { var b = h.r.points.bed; c.pos.set(b.x + Math.sin(b.yaw) * 0.98, b.y - 0.23, b.z + Math.cos(b.yaw) * 0.98); c.speed = 0; c.yaw = b.yaw; a.root.rotation.order = 'YXZ'; a.root.rotation.x = -Math.PI / 2 + 0.145; } else { if (a.root.rotation.x) a.root.rotation.x = 0; if (h.mode === 'in' && a.act) a.act('sit'); }
  }

  // ------------------------------------------------------------------ the houses
  // round: where they look once they're up, first place first; check: when they thought they heard something; back0: when they come home. pet: at, how near wakes it
  H.add({ id: 'brownstone', front: 'street', sash: 0.98, picks: ['study'], home: [150], back: { x: -364.6, z: -2015.4, y: 0.15, yaw: 0 }, pet: { at: [1.36, 4.9, 7.7], r: 0.85, says: 'The cat has opinions.', rate: 0.62 }, creak: { x0: 1.88, x1: 2.72, wall: 2.32, z: [5.17, 6.42, 7.67] },
    round: ['top', 'foot', 'hall', 'dining', 'pantry', 'hall', 'top', 'bedside'], check: ['hall', 'dining', 'pantry', 'hall', 'sofa'], back0: ['parlour', 'dining', 'hall', 'top', 'bedside'],
    who: { body: 'nym19', name: 'Mr. Alder', shout: 'Who are you? Get out of my house!', beg: 'Take it! Take the silver! Not the cat!', wake: 'Hello? Is somebody down there?', hm: 'Is that you, Admiral?', call: 'Police? There is a stranger in my house. No, not a cousin.' },
    room: { at: { x: -363.94, z: -2075.24, yaw: 0 }, a: 0, b: 1, flights: [{ line: [[1.75, -3.3], [1.75, -0.5], [1.75, 0.9]], y: [0, 1.62] }, { line: [[2.26, 3.95], [2.26, 8.7]], y: [1.62, 5.02] }] },
    rob: { safe: { cash: [2600, 4200] }, things: { silver: { cash: [380, 520], sec: 1.8, label: 'Take the silver' }, laptop: { cash: [240, 320], sec: 0.8, label: 'Take the laptop' }, jewels: { cash: [900, 1300], sec: 1.2, label: 'Empty the jewel box' } } } });

  // Eight twenty-two Fifth Avenue, over the park. The front way goes past a doorman, who lets a suit by; the groceries go in beside it, through a gate and up the service elevator
  var AT = { x: 597.42, z: -1474.66, yaw: Math.PI / 2 }, UP = 25.89;
  H.add({ id: 'parkflat', front: 'entry', picks: ['service', 'study'], home: [170], pet: { at: [3.05, 0, 6.9], r: 1.5, name: 'Parrot', says: 'Hello, Hale! Hello, Hale! Who’s a good tenant?', rate: 1.45 },
    round: ['hall', 'living', 'kitchen', 'hall', 'laptop', 'living', 'bedside'], check: ['hall', 'kitchen', 'hall', 'sofa'], back0: ['living', 'kitchen', 'hall', 'dressing', 'bedside'],
    who: { body: 'nyf07', name: 'Ms. Lind', shout: 'You are not the framer. Out!', beg: 'Fine. Take the Veil. It’s his, not mine.', wake: 'Biscuit? What is it now?', hm: 'Quiet, Biscuit.', call: 'Front desk? Send the police up to nine. And coffee.' },
    room: { at: AT, lift: UP - 0.15, noWall: true, view: true, a: 0, b: 1 },
    rob: { safe: { cash: [3200, 5200] }, goods: 'art', things: { painting: { cash: [1700, 2300], sec: 2.4, label: 'Take the painting' }, laptop: { cash: [260, 340], sec: 0.8, label: 'Take the laptop' }, watches: { cash: [1200, 1800], sec: 1.4, label: 'Empty the watch drawer' } } },
    use: function (h) { var p = h.r.points; ride(h, 'down', p.vestibule, 'Take the elevator down', 'lift'); ride(h, 'goods', p.landing, 'Take the service elevator down', 'servicelift'); } });
  function lobby() { var r = RP.Rooms.all.parklobby; return r && r.st === 'in' ? r : null; }
  function go2(r, n) { var q = r.points[n]; dark(function () { put({ x: q.x, y: q.y, z: q.z, yaw: q.yaw + (/lift/i.test(n) ? Math.PI : 0) }); play('bell.shop', null, 0.4); }); }
  function ride(h, id, at, label, to) { id = 'home.' + h.id + '.' + id; h.ids.push(id); RP.Use.add({ id: id, at: at, r: 1, rank: 1, get label() { return RP.t(label); }, when: function () { return !!lobby(); }, fn: function () { go2(lobby(), to); } }); }
  function suited() { var p = P(), b = p && p.actor && p.actor.body; return /_suit$/.test(b || '') || String(p && (p.outfit || p.clothes)) === 'suit'; }
  var L = [];
  RP.Rooms.add({ id: 'parklobby', at: AT, b: 0.8, rob: { clerk: { kind: 'doorman', name: 'Doorman' }, bell: 6, hey: 'Evening. Who are we visiting? Nobody? Then we stay down here.', staff: function (q) { return !suited() && q.x > -3.4 && q.z > 7 && q.z < 9.5; } },
    use: function (r) {
      var p = r.points, g = r.parts.service; g.lock('Tradesmen'); L = [];
      function flat() { var f = RP.Rooms.all.parkflat; return f.st === 'in' ? f : null; } function use(id, u) { u.id = 'park.' + id; L.push(u.id); RP.Use.add(u); }
      use('gate', { at: p.servicedoor, r: 1.2, rank: 1, hold: 2.6, get label() { return RP.t('Pick the lock'); }, when: function () { return !!g.locked; }, fn: function () { g.unlock(); play('mech.open', V(p.servicedoor, 1), 0.5); RP.emit('crime', { kind: 'trespass', pos: P().pos, by: P(), loud: 0 }); } });
      use('up', { at: p.lift, r: 1.1, rank: 1, get label() { return RP.t('Take the elevator to nine'); }, when: function () { return !!flat() && !(r.rob && r.rob.alarm); }, fn: function () { if (!suited() && RP.Rob.stop('parklobby')) return; go2(flat(), 'vestibule'); } });
      use('goods', { at: p.servicelift, r: 1.1, rank: 1, get label() { return RP.t('Take the service elevator to nine'); }, when: function () { return !!flat(); }, fn: function () { go2(flat(), 'landing'); } });
    }, leave: function () { L.forEach(RP.Use.del); } });
})();
