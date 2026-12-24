/*
 * Robbing a room (RP.Rob). A room asks for it with rob: { ... } in RP.Rooms.add:
 *
 *   rob: { clerk: { kind: 'guest', at: 'clerk' }, till: { at: 'till', cash: [120, 260] }, safe: { at: 'safe', cash: [900, 1500] },
 *          cases: { a: [500, 2], ... } (dollars, seconds; parts 'case.a' and 'case.a.loot', point 'case.a'), not: ['mission'] (which brings its own),
 *          things: { silver: { at: 'silver', part: 'loot.silver', cash: [180, 260], sec: 1.6, label: 'Take the silver' } } (lying about: into your pocket with them),
 *          hours: function () { true while the clerk is at work } (left out: always),
 *          sees: function () { true while somebody of the room's own, who isn't the clerk, sees you },
 *          fuse: 'fuse', staff: function (q) { q: {x, z} in the room; true where customers may not be }, bell: 6 (seconds until somebody rings) }
 *
 * and names in the room's own data: points 'clerk', 'till', 'safe', 'fuse'; parts of kind 'camera' (they turn, see and can be shot out), 'break'
 * (glass that a bullet or a fist breaks), 'safe' (the door), 'dial', 'cash' (what lies in it).
 *
 * What the clerk or a camera doesn't see is nobody's business: the back way, the fuse box first and a quiet hand at the dial get you out with no
 * bell at all. Point a gun and the clerk gives you the till, but rings as soon as you look away. Money comes back after a quarter of an hour.
 * Events: 'crime' (DESIGN.md) · 'broke' · 'robbed' { room, what: 'till' | 'safe', n, quiet }. RP.Rob.state(id): { alarm, seen, face, power }.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, REFILL = 15 * 60e3, X = RP.Rob = { on: null }, list = [], save = null, _o = new T.Vector3(), _d = new T.Vector3();
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
  function part() { return save || (save = RP.part('rooms', { t: {} })); }
  function full(r, w) { var t = part().t[r.id + '.' + w]; return !t || Date.now() - t > REFILL || Date.now() < t; }
  function took(r, w) { part().t[r.id + '.' + w] = Date.now(); RP.writeSave(); }
  function crime(kind, o, loud) { var p = RP.G.player; RP.emit('crime', { kind: kind, pos: p.pos, by: p, victim: o && o.clerk || null, loud: loud }); }
  function say(o, text, sec) { if (o.clerk && (!o.quietT || o.said !== text)) { o.said = text; o.quietT = 3; RP.emit('sub', RP.t(o.c.clerk.name || 'Clerk') + ': ' + RP.t(text), sec || 3); if (o.clerk.actor.say) o.clerk.actor.say(sec || 2); } }
  // nothing solid between two places
  function clear(ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); var L = _d.length(); if (L < 0.3) return true; _d.multiplyScalar(1 / L); var h = RP.W.ray(ax, ay, az, _d.x, _d.y, _d.z, L - 0.2, SEE); return !h; }
  var SEE = { skip: function (b) { return b.see || b.off; }, res: {} };
  function armed(p) { return RP.Weapons && RP.Weapons.DEFS[p.cur] && !RP.Weapons.DEFS[p.cur].melee; }

  // ------------------------------------------------------------------ a room with something to take
  function open(r) {
    var o = { r: r, c: r.def.rob, t: 0, bell: null, alarm: 0, seen: false, face: false, power: true, clerk: null, cams: [], ids: [], boxes: [], quietT: 0, warn: 0 }, p = r.points; r.rob = o; list.push(o);
    r.partL.forEach(function (q) {
      if (q.kind === 'camera') { var at = r.at(q.q.at[0], 0, q.q.at[2]), c = { p: q, x: at.x + Math.sin(q.q.yaw + r.yaw) * 0.2, z: at.z + Math.cos(q.q.yaw + r.yaw) * 0.2, y: q.q.at[1] + 0.1, k: o.cams.length * 1.7, a: 0, dead: false }; c.box = RP.W.addBox({ x: c.x, z: c.z, y0: c.y - 0.13, y1: c.y + 0.13, hx: 0.13, hz: 0.2, yaw: q.q.yaw + r.yaw, mat: 'metal', kind: 'camera', see: true, room: r.id }); c.box.onHit = function () { blind(o, c); }; o.boxes.push(c.box); o.cams.push(c); }
      if (q.kind === 'break') q.boxes.forEach(function (b) { b[0].onHit = function (h) { smash(o, q, h); }; });
    });
    var k, not = o.c.not; function use(id, at, u) { if (!at) return; var w = u.when; if (not) u.when = function (a) { return !(RP.G.mission && not.indexOf(RP.G.mission.id) >= 0) && (!w || w(a)); };   // (a mission that uses this room has its own prompts and people)
       id = 'rob.' + r.id + '.' + id; o.ids.push(id); u.id = id; u.at = { x: at.x, y: at.y, z: at.z }; RP.Use.add(u); }
    if (o.c.till) use('till', p[o.c.till.at || 'till'], { r: 1.0, hold: 2, rank: 1, get label() { return RP.t('Empty the till'); }, when: function () { return full(r, 'till'); }, fn: function () { till(o, false); } });
    if (o.c.till && p.counter) use('give', p.counter, { r: 1.5, rank: 2, get label() { return RP.t('Take the money'); }, when: function () { return o.offer && full(r, 'till'); }, fn: function () { till(o, true); } });
    if (o.c.snack && p.counter) use('snack', p.counter, { r: 1.5, get label() { return RP.t(o.c.meal || 'Buy a sandwich') + ' · $' + o.c.snack; }, when: function (w) { return o.clerk && !o.fear && !o.alarm && w.hp < (w.maxHp || 100); }, fn: function (w) { if (RP.Cash.pay(o.c.snack, 'sandwich')) { w.hp = Math.min(w.maxHp || 100, w.hp + (o.c.heal || 35)); say(o, o.c.enjoy || 'Enjoy it. The pickle is on the house.'); } } });
    if (o.c.safe) {
      use('safe', p[o.c.safe.at || 'safe'], { r: 1.1, get label() { return RP.t('Try the safe'); }, when: function () { return !X.on && !o.wait && r.parts.safe && !r.parts.safe.want && full(r, 'safe'); }, fn: function () { dial(o); } });
      use('loot', p[o.c.safe.loot || o.c.safe.at || 'safe'], { r: 1.1, hold: 0.8, rank: 0, get label() { return RP.t('Take what is inside'); }, when: function () { return r.parts.safe && r.parts.safe.t > 0.6 && full(r, 'safe'); }, fn: function () { loot(o); } });
      if (r.parts.cash && !full(r, 'safe')) { r.parts.cash.show(false); r.parts.safe.want = r.parts.safe.t = 1; r.parts.safe.dir = 1; r.parts.safe.turn(r.parts.safe.q.swing); if (r.parts.dial) r.parts.dial.show(false); }
    }
    if (o.c.fuse) use('fuse', p[o.c.fuse], { r: 1.3, hold: 1, get label() { return o.power ? RP.t('Cut the power') : RP.t('Power on'); }, fn: function () { power(o, !o.power); } });
    // things that lie about
    for (k in o.c.things || {}) (function (k) {
      var c = o.c.things[k], q = r.parts[c.part || 'loot.' + k]; if (q && !full(r, k)) q.show(false);
      use('thing.' + k, p[c.at || k], { r: 1.2, hold: c.sec || 1.2, get label() { return RP.t(c.label); }, when: function () { return full(r, k) && (!q || q.g.visible); }, fn: function () {
        var n = Math.round((c.cash[0] + Math.random() * (c.cash[1] - c.cash[0])) / 5) * 5, seen = eye(o); took(r, k); if (q) q.show(false); RP.Audio.play && RP.Audio.play(c.snd || 'keys.jingle', { gain: 0.5 }); RP.Cash.add(n, o.c.goods || 'goods'); mark(o); crime(seen ? 'robbery' : 'burglary', o, seen ? 15 : 0); RP.emit('robbed', { room: r.id, what: k, n: n, quiet: !seen && !o.alarm });
      } });
    })(k);
    // glass cases with something in them: break it, then clear it out
    for (k in o.c.cases || {}) (function (k) {
      var q = r.parts['case.' + k], g = r.parts['case.' + k + '.loot'], c = o.c.cases[k]; if (!q || !g) return; if (!full(r, k)) { g.show(false); q.show(false); q.broken = true; }
      use('case.' + k, p['case.' + k], { r: 1.3, get hold() { return c[1]; }, get label() { return RP.t('Clear out the case'); }, when: function () { return q.broken && full(r, k); }, fn: function () { stones(o, k, c[0]); } });
    })(k);
    r.partL.forEach(function (q) { if (q.kind !== 'break') return; var c = q.boxes[0] && q.boxes[0][0]; if (c) use('smash.' + q.name, { x: c.x, y: c.y0, z: c.z }, { r: 1.5, hold: 0.4, rank: -1, get label() { return RP.t('Break the glass'); }, when: function () { return !q.broken; }, fn: function () { smash(o, q, { x: c.x, y: (c.y0 + c.y1) / 2, z: c.z, nx: 0, nz: 1 }); } }); });
  }
  function shut(o) {
    if (X.on && X.on.o === o) close(false); o.ids.forEach(RP.Use.del); RP.W.drop(o.boxes); if (o.clerk) bye(o); if (o.alarm) RP.Audio.alarm(false); list.splice(list.indexOf(o), 1); o.r.rob = null;
  }
  // ------------------------------------------------------------------ the clerk
  function hire(o) {
    var at = o.r.points[o.c.clerk.at || 'clerk']; if (!at || !RP.AI || !RP.Chars.ready && RP.Chars.ready !== undefined) return; var c = RP.AI.spawnCiv({ x: at.x, y: at.y, z: at.z, yaw: at.yaw }, { kind: o.c.clerk.kind || 'guest', body: o.c.clerk.body, wander: 0 }); c.keep = true; c.room = o.r.id; o.clerk = c; o.home = at;
    c.scare = function () { threat(o); }; c.takeDamage = function () { threat(o); if (!o.hit) { o.hit = true; crime('assault', o, 15); } };
  }
  function bye(o) { var c = o.clerk; o.clerk = null; c.alive = false; ['ents', 'civilians'].forEach(function (k) { var L = RP.G[k], i = L ? L.indexOf(c) : -1; if (i >= 0) L.splice(i, 1); }); if (c.actor.dispose) c.actor.dispose(); }
  function threat(o) {
    var c = o.clerk; if (!c) return; c.state = 'cower'; c.cowerT = 1e9; c.speed = 0; o.held = 1.2; if (o.fear) return;
    o.fear = true; o.offer = full(o.r, 'till'); if (o.bell == null) o.bell = o.c.bell || 6; say(o, o.offer ? 'Take it! It is only the float!' : 'There is nothing left to take!'); crime('robbery', o, 0); mark(o);
  }
  // ------------------------------------------------------------------ what you do
  function mark(o) { o.crimeT = 1.5; }   // (an offence: what a camera sees in the next moment or two is a face)
  function caught(o, why) { mark(o); if (eye(o)) { o.seen = true; if (!o.alarm && o.bell == null) { o.bell = Math.min(3, o.c.bell || 6); say(o, why); } } }
  function till(o, given) {
    var c = o.c.till.cash, n = Math.round((c[0] + Math.random() * (c[1] - c[0])) / 5) * 5, seen = given || eye(o); took(o.r, 'till'); o.offer = false; RP.Audio.play && RP.Audio.play('drawer', { pos: at3(o.r.points.till, 1), gain: 0.7 }); RP.Cash.add(n, 'till');
    if (!given) caught(o, 'Hey! That is my till!'); crime(seen ? 'robbery' : 'theft', o, seen ? 15 : 0); RP.emit('robbed', { room: o.r.id, what: 'till', n: n, quiet: !seen });
  }
  function loot(o) {
    var c = o.c.safe.cash, n = Math.round((c[0] + Math.random() * (c[1] - c[0])) / 10) * 10; took(o.r, 'safe'); if (o.r.parts.cash) o.r.parts.cash.show(false); RP.Cash.add(n, 'safe'); caught(o, 'The safe! They are in the safe!'); crime('burglary', o, 0); RP.emit('robbed', { room: o.r.id, what: 'safe', n: n, quiet: !o.seen && !o.alarm });
  }
  function stones(o, k, n) { took(o.r, k); o.r.parts['case.' + k + '.loot'].show(false); RP.Audio.play && RP.Audio.play('keys.jingle', { gain: 0.6 }); RP.Cash.add(n, o.c.goods || 'jewels'); caught(o, o.c.plea || 'Not the sapphires!'); crime('robbery', o, 0); RP.emit('robbed', { room: o.r.id, what: 'case', n: n, quiet: !o.seen && !o.alarm }); }
  X.stop = function (id) { var r = RP.Rooms.all[id], o = r && r.rob; if (!o || !o.clerk || o.fear) return false; o.quietT = 0; say(o, o.c.hey || 'Hey! Staff only back there!'); return true; };   // whoever stands behind the counter won't have it
  X.smash = function (id, name) { var r = RP.Rooms.all[id], q = r && r.rob && r.parts[name]; if (q) smash(r.rob, q, { x: 0, y: 0, z: 0, nx: 0, nz: 1 }); };
  function smash(o, q, h) {
    if (q.broken) return; q.broken = true; q.show(false); RP.W.navStale = true; var b = q.boxes[0] && q.boxes[0][0], p = b ? { x: b.x, y: (b.y0 + b.y1) / 2, z: b.z } : h; for (var i = 0; i < 3; i++) RP.FX.glassBurst(p.x + (i - 1) * 0.5 * Math.cos(b ? b.yaw : 0), p.y, p.z - (i - 1) * 0.5 * Math.sin(b ? b.yaw : 0), h.nx || 0, h.nz || 0);
    RP.Audio.glass(new T.Vector3(p.x, p.y, p.z)); RP.emit('broke', { kind: 'glass', pos: p, by: RP.G.player }); crime('damage', o, 20); caught(o, 'You are paying for that!');
  }
  function blind(o, c) { if (c.dead) return; c.dead = true; c.p.tilt(0.7); RP.FX.sparks(c.x, c.y, c.z, 0, -1, 0, 14); RP.Audio.impact('metal', new T.Vector3(c.x, c.y, c.z), 0.8); }
  function power(o, on) { o.power = on; o.r.light(on ? 1 : 0.16, 0, 0.12);   // (what the street and the battery lamp over the door leave)
     RP.Audio.mech('open', at3(o.r.points[o.c.fuse], 1.4)); if (!on) { if (o.alarm) { o.alarm = 0; RP.Audio.alarm(false); } if (!o.fear) say(o, 'Not again. Hello? Anybody touch the fuses?'); } }
  function at3(p, y) { return new T.Vector3(p.x, p.y + (y || 0), p.z); }
  // who sees you now: the clerk ('clerk'), a camera ('camera') or nobody (null)
  function eye(o) {
    var p = RP.G.player, y = p.pos.y + (p.stealth ? 0.9 : 1.5), c = o.clerk; o.cam = null;
    if (o.power) o.cams.forEach(function (k) { if (k.dead) return; var dx = p.pos.x - k.x, dz = p.pos.z - k.z, d = Math.hypot(dx, dz), a = k.p.q.yaw + o.r.yaw + k.a; if (d < 9.5 && (dx * Math.sin(a) + dz * Math.cos(a)) > d * 0.8 && clear(k.x, k.y - 0.15, k.z, p.pos.x, y, p.pos.z)) o.cam = k; });
    if (c && c.alive && c.state !== 'cower') { var ex = p.pos.x - c.pos.x, ez = p.pos.z - c.pos.z, e = Math.hypot(ex, ez), dark = o.power || RP.night < 0.4 ? 12 : 3.5; if (e < dark && (e < 1.6 || ex * Math.sin(c.yaw) + ez * Math.cos(c.yaw) > e * (p.stealth ? 0.35 : -0.1)) && clear(c.pos.x, c.pos.y + 1.55, c.pos.z, p.pos.x, y, p.pos.z)) return 'clerk'; }
    if (o.c.sees && o.c.sees()) return 'owner'; return o.cam ? 'camera' : null;
  }
  function ring(o) {
    o.bell = null; if (!o.power) { say(o, 'The bell is dead! Help!'); crime('robbery', o, 25); return; } o.alarm = 45; RP.Audio.alarm(true); crime('robbery', o, 90); if (RP.Police && RP.Police.report) { var p = RP.G.player; RP.Police.report({ level: 2, x: p.pos.x, z: p.pos.z, clothes: o.face && !p.mask }); }
  }
  X.state = function (id) { for (var i = 0; i < list.length; i++) if (list[i].r.id === id) { var o = list[i]; return { alarm: o.alarm > 0, bell: o.bell, seen: o.seen, face: o.face, power: o.power, fear: !!o.fear, eye: RP.G.player ? eye(o) : null }; } return null; };

  function step(o, dt) {
    var p = RP.G.player, r = o.r, c = o.clerk, inside = RP.Rooms.here === r; if (!p) return; o.quietT = Math.max(0, o.quietT - dt); o.wait = Math.max(0, (o.wait || 0) - dt);
    var d = inside ? 0 : Math.hypot(p.pos.x - r.x, p.pos.z - r.z), shut = !!(o.c.hours && !o.c.hours()); var busy = o.c.not && RP.G.mission && o.c.not.indexOf(RP.G.mission.id) >= 0; if (busy) { if (c) { bye(o); c = null; } o.bell = null; return; } if (shut && c && !o.fear) { bye(o); c = null; } if (!c && o.c.clerk && d < 32 && !shut) { hire(o); c = o.clerk; } else if (c && d > 45) { bye(o); c = null; o.fear = o.offer = o.hit = false; o.bell = null; }
    o.t -= dt; if (o.t <= 0) {
      o.t = 0.15; var e = inside && p.alive !== false ? eye(o) : null; o.eye = e;
      if (c && inside) {
        if (armed(p) && p.aiming) { var a = RP.Cam.aimRay(); _o.set(c.pos.x, c.pos.y + 1.2, c.pos.z).sub(a.o).normalize(); if (_o.dot(a.dir) > 0.95 && c.pos.distanceTo(p.pos) < 12) threat(o); }
        if (c.state !== 'cower') { var to = Math.atan2(p.pos.x - c.pos.x, p.pos.z - c.pos.z), near = c.pos.distanceTo(p.pos) < 6 && e === 'clerk'; o.look = near ? to : o.home.yaw; }
        // somewhere customers don't go
        if (o.c.staff && e === 'clerk' && !o.fear && o.c.staff(r.loc(p.pos.x, p.pos.z))) { o.warn += 0.15; if (o.warn > 0.3 && !o.told) { o.told = true; say(o, o.c.hey || 'Hey! Staff only back there!'); } if (o.warn > 5 && o.bell == null && !o.alarm) { crime('trespass', o, 0); o.bell = 1; } } else if (o.warn > 0) { o.warn = Math.max(0, o.warn - 0.05); if (!o.warn) o.told = false; }
      }
      if (o.crimeT > 0 && o.cam) o.face = true;
    }
    if (o.crimeT > 0) o.crimeT -= dt; if (o.held > 0) o.held -= dt;
    if (c && o.look != null && c.state !== 'cower') c.yaw = M.approachAngle ? M.approachAngle(c.yaw, o.look, 5, dt) : o.look;
    if (o.bell != null && !(o.held > 0)) { o.bell -= dt; if (o.bell <= 0) ring(o); }
    if (o.alarm > 0) { o.alarm -= dt; if (o.alarm <= 0) { o.alarm = 0; RP.Audio.alarm(false); if (c && o.fear && !inside) { c.state = 'idle'; o.fear = false; } } }
    o.cams.forEach(function (k) { if (k.dead || !o.power) return; k.k += dt * 0.35; var s = Math.sin(k.k) * 0.75; if (Math.abs(s - k.a) > 0.004) { k.a = s; k.p.turn(s); } });
  }

  X.know = {};   // rooms whose plans the player has read (js/rooms/library.js)
  // ------------------------------------------------------------------ the dial: turn it (left, right), stop where it clicks, three times
  var el = null, g = null, W0 = 300;
  function dial(o) {
    var h = hash(o.r.id + RP.Clock.day), p = RP.G.player; X.on = { o: o, v: 0, s: 0, n: 0, T: [8 + h % 34, 5 + (h >>> 8) % 40, 6 + (h >>> 16) % 38], hold: 0, t: 0, glow: 0, last: 0, was: p.locked, done: 0 }; for (var i = 1; i < 3; i++) if (Math.abs(X.on.T[i] - X.on.T[i - 1]) < 7) X.on.T[i] = (X.on.T[i] + 17) % 50;
    if (X.know && X.know[o.r.id]) { X.on.n = 1; X.on.v = X.on.T[0]; }   // (you have seen the plans at the library: the first number is done)
    p.locked = true; p.vel && p.vel.set && p.vel.set(0, 0, 0);
    if (!el) { el = document.createElement('div'); el.id = 'robDial'; el.style.cssText = 'position:fixed;left:50%;bottom:max(27vh,112px);transform:translateX(-50%);z-index:20;pointer-events:none;text-align:center;white-space:nowrap;font:600 15px/1.35 system-ui,sans-serif;color:#f6f1e7;text-shadow:0 1px 3px #000'; el.innerHTML = '<canvas width="600" height="600" style="width:min(280px,44vh);height:min(280px,44vh);display:block;margin:0 auto 6px"></canvas><div></div>'; document.body.appendChild(el); g = el.firstChild.getContext('2d'); }
    el.style.display = ''; el.lastChild.textContent = RP.t(RP.touch ? 'Turn it with the stick. Stop where it clicks. Jump: leave' : 'Turn it with A and D. Stop where it clicks. E: leave'); draw();
  }
  function close(won) {
    var q = X.on, p = RP.G.player; if (!q) return; X.on = null; if (p) p.locked = q.was || false; if (el) el.style.display = 'none'; q.o.wait = 0.6;
    if (won) { var s = q.o.r.parts.safe; if (q.o.r.parts.dial) q.o.r.parts.dial.show(false); s.unlock(); RP.Audio.play && RP.Audio.play('mech.open', { pos: at3(q.o.r.points.safe, 0.4), gain: 1, rate: 0.7 }); RP.emit('door', q.o.r.id, 'safe', 1); }
  }
  X.near = function () { var q = X.on; if (!q || q.n > 2) return 0; var d = Math.abs(((q.v - q.T[q.n]) % 50 + 75) % 50 - 25); return M.clamp(1 - d / 4, 0, 1); };
  function turn(dt) {
    var q = X.on, I = RP.In, x = I.move.x, p = RP.G.player; if (!p || p.alive === false || p.state === 'ragdoll' || q.o.fail) { close(false); return; } q.t += dt; if (q.done) { q.done -= dt; draw(); if (q.done <= 0) close(true); return; }
    if (q.t > 0.35 && (I.pressed('interact') || I.pressed('jump'))) { close(false); return; }
    x = Math.abs(x) < 0.2 ? 0 : x; q.s = M.approach ? M.approach(q.s, x * 13, x ? 2.4 : 14, dt) : x * 13; if (!x && Math.abs(q.s) < 0.4) q.s = 0; q.v = (q.v + q.s * dt + 50) % 50;
    var k = X.near(), n = Math.floor(q.v); if (n !== q.last) { q.last = n; var at = at3(q.o.r.points.safe, 0.4); if (k > 0.75) { RP.Audio.play && RP.Audio.play('mech.hammer', { gain: 0.9, prio: 8 }); if (RP.haptic) RP.haptic('tick'); } else RP.Audio.ui('tick'); }
    q.glow = Math.max(k > 0.75 ? 1 : 0, q.glow - dt * 3);
    if (k > 0.75 && !q.s) { q.hold += dt; if (q.hold > 0.55) { q.hold = 0; q.n++; RP.Audio.mech('bolt', at3(q.o.r.points.safe, 0.4)); if (RP.haptic) RP.haptic('hit'); if (q.n > 2) q.done = 0.7; } } else q.hold = 0;
    draw();
  }
  function draw() {
    var q = X.on, k = X.near(), i, a, R = 236, s = q.glow * Math.sin(q.t * 70) * 3; g.clearRect(0, 0, 600, 600); g.save(); g.translate(300 + s, 300);
    g.fillStyle = 'rgba(12,16,18,.62)'; g.beginPath(); g.arc(0, 0, 290, 0, 7); g.fill(); g.save(); g.rotate(-q.v / 50 * 6.28318); g.fillStyle = '#e9e4d6'; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.fillStyle = g.strokeStyle = '#17191b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 34px system-ui,sans-serif';
    for (i = 0; i < 50; i++) { a = i / 50 * 6.28318; g.save(); g.rotate(a); g.lineWidth = i % 5 ? 3 : 6; g.beginPath(); g.moveTo(0, -R + 6); g.lineTo(0, -R + (i % 5 ? 24 : 34)); g.stroke(); if (i % 5 === 0) g.fillText(i, 0, -R + 58); g.restore(); }
    g.fillStyle = '#2a2f31'; g.beginPath(); g.arc(0, 0, 118, 0, 7); g.fill(); g.strokeStyle = '#8f9697'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 112, 0, 7); g.stroke(); g.fillStyle = '#c9cfcf'; g.fillRect(-10, -98, 20, 196); g.restore();
    g.fillStyle = k > 0.75 ? '#ffd35a' : '#d4372a'; g.beginPath(); g.moveTo(0, -R + 2); g.lineTo(-17, -R - 38); g.lineTo(17, -R - 38); g.fill(); if (q.hold > 0) { g.strokeStyle = '#ffd35a'; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 268, -1.5708, -1.5708 + q.hold / 0.55 * 6.28318); g.stroke(); }
    for (i = 0; i < 3; i++) { g.fillStyle = i < q.n ? '#7fd38a' : 'rgba(246,241,231,.25)'; g.beginPath(); g.arc((i - 1) * 42, 156, 13, 0, 7); g.fill(); } g.restore();
    var d = q.o.r.parts.dial; if (d) { d.lay(); d.g.matrix.multiply(_m.makeRotationZ(q.v / 50 * 6.28318)); d.g.updateMatrixWorld(true); }
  }
  var _m = new T.Matrix4();

  RP.sys.add('rob', { order: 71,
    init: function () { RP.on('roomin', function (id) { var r = RP.Rooms.all[id]; if (r && r.def.rob && !r.rob) open(r); }); RP.on('roomout', function (id) { var r = RP.Rooms.all[id]; if (r && r.rob) shut(r.rob); }); },
    clear: function () { if (X.on) { X.on = null; if (el) el.style.display = 'none'; } save = null; list.slice().forEach(function (o) { if (o.clerk) o.clerk = null; if (o.alarm) RP.Audio.alarm(false); var r = o.r; o.ids.forEach(RP.Use.del); RP.W.drop(o.boxes); list.splice(list.indexOf(o), 1); r.rob = null; }); },
    start: function () { RP.Rooms.list.forEach(function (r) { if (r.st === 'in' && r.def.rob && !r.rob) open(r); }); },
    step: function (dt) { for (var i = list.length - 1; i >= 0; i--) step(list[i], dt); if (X.on && RP.Rooms.here !== X.on.o.r) close(false); if (X.on) turn(dt); }
  });
})();
