/*
 * Two people (RP.Switch): Mara and Jonah, one of them you. Each has a body, health, vest and guns of their own, and is better at some things:
 *   Mara   steps and climbs lighter: quieter, up a wall faster, through a lock quicker
 *   Jonah  hits harder, carries more, and at the wheel has a moment when everything slows (hold the crouch button)
 *
 *   RP.Switch.to(who, at)     be them, at once (the picture follows: it lifts off one and comes down on the other). at: {x, y, z, yaw}, or
 *                             left out: where they are, if the story or the street has them standing somewhere, else where you are
 *   RP.Switch.allow(on)       may the player change by themselves (the 'switch' action, or N)? Outside missions they always may
 *   RP.Switch.who()           'mara' or 'jonah'          RP.Switch.busy   the picture is on its way (the controls rest)
 *   RP.Switch.join(at) .leave()   the other one is there, comes along, gets in beside you and helps in a fight; or no longer
 *   event 'switched' (who, before)
 * Saved in 'two': what the one you are not has on them, and where they were left. What you have is in 'you' as before (js/main.js).
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, G = RP.G, S = RP.Switch = { busy: false, may: true, mate: null, slow: 1 };
  var KIT = { jonah: { cur: 'corsa', inv: { corsa: [15, 45, 0], fists: [0, 0, 0] } }, mara: { cur: 'hush', inv: { hush: [10, 40, 0], volt: [2, 6, 0], fists: [0, 0, 0] } } };
  // strong: blows and what they can carry; nimble: climbing; quiet: the noise of their steps; hands: locks
  var CAN = { mara: { strong: 0.9, nimble: 1.3, quiet: 0.6, hands: 1.7 }, jonah: { strong: 1.35, nimble: 1, quiet: 1, hands: 1 } };
  var carry = null;
  function other(w) { return w === 'mara' ? 'jonah' : 'mara'; }
  function two() { return RP.part('two', { mara: null, jonah: null }); }
  function state(w) { var o = two(); return o[w] || (o[w] = { hp: 100, armour: 0, kit: JSON.parse(JSON.stringify(KIT[w])), at: null }); }
  S.who = function () { return G.player && G.player.who || RP.part('you', {}).who || 'jonah'; };
  // who a new body is for (player.js, create): whoever you were a moment ago, else whoever the save says
  S.next = function () { var y = RP.part('you', {}); if (!y.kit) { delete RP.save.two; return y.who || 'jonah'; } return carry || y.who || 'jonah'; };   // (no kit: a new game, whoever you were in the one before)
  S.gifts = function (p) { var c = CAN[p.who] || CAN.jonah; p.strong = c.strong; p.nimble = c.nimble; p.quiet = c.quiet; p.hands = c.hands; var L = RP.Use.all.kerb; if (L) L.hold = 1.9 / c.hands; };

  // ------------------------------------------------------------------ changing over
  function kitOf(p) { var k = { cur: p.cur, inv: {} }, i; for (i in p.inv) k.inv[i] = [p.inv[i].mag, p.inv[i].reserve, p.inv[i].mods || 0]; return k; }
  function wear(p, k) {
    p.inv = {}; for (var id in k.inv) { var e = k.inv[id]; RP.Player.give(p, id, 0); if (p.inv[id]) { p.inv[id].mag = +e[0] || 0; p.inv[id].reserve = +e[1] || 0; if (e[2]) p.inv[id].mods = e[2]; } }
    if (!p.inv.fists) RP.Player.give(p, 'fists', 0); if (!p.inv.coin) RP.Player.give(p, 'coin', 6); if (!p.inv[p.throwId]) p.throwId = 'coin'; p.prevW = 'fists'; RP.Player.equip(p, p.inv[k.cur] ? k.cur : 'fists', true);
  }
  function free(p) { return p.alive && !p.vehicle && p.state === 'move' && p.onGround && !p.swap && !p.takedown; }
  // what the one you are not has on them, and where they were left: a copy, for a checkpoint (js/missions.js); pockets(o) puts it back
  S.pockets = function (o) { var w = other(S.who()); if (o) two()[w] = JSON.parse(JSON.stringify(o)); else return JSON.parse(JSON.stringify(state(w))); };
  function round(at) { var p = G.player; return Math.hypot(at.x - p.pos.x, at.z - p.pos.z); }
  // somebody the story has put there to stand for them
  function stand(w) { var a = RP.Talk && RP.Talk.as && RP.Talk.as[w]; return a && a.actor && a.pos && a.alive !== false ? a : null; }

  S.to = function (who, at) {
    var p = G.player; if (!p || !CAN[who]) return false; var was = p.who, far, mate = S.mate, a, me = { x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: p.yaw }; if (was === who) { if (at) place(p, at); return true; }
    var them = state(who), st = stand(who); if (!at && mate && mate.who === who) at = { x: mate.pos.x, y: mate.pos.y, z: mate.pos.z, yaw: mate.yaw, car: mate.car }; if (!at && st) at = { x: st.pos.x, y: st.pos.y, z: st.pos.z, yaw: st.yaw };
    far = at && !at.car && round(at) > 110; begin(at, far);
    // what this one has on them stays with them
    var mine = state(was); mine.hp = Math.max(1, Math.round(p.hp)); mine.armour = Math.round(p.armour); mine.kit = kitOf(p);
    var car = p.vehicle, beside = mate && mate.who === who; if (beside) { S.mate = null; drop(mate); }
    if (at && !at.car && car && round(at) > 1) RP.Vehicles.exit(p);
    a = RP.Player.body(p, who); p.who = who; p.hp = M.clamp(+them.hp || 100, 40, RP.TUNING.maxHealth); p.armour = +them.armour || 0; wear(p, them.kit || KIT[who]); S.gifts(p);
    var y = RP.part('you', {}); y.who = who; y.kit = kitOf(p); y.armour = Math.round(p.armour);
    if (at && !at.car && !far) place(p, at);
    // the one you were stands where you stood; in a mission the story says who is where
    if (beside && at.car && car) { S.mate = person(was, me, a); board(S.mate, car); }
    else if (at && !far && !RP.Run.cur && !car) { S.mate = person(was, me, a); S.mate.follow = beside ? mate.follow : false; }
    else { a.dispose(); mine.at = !RP.Run.cur ? me : null; }
    p.godT = 2; RP.after(1.4, function () { p.godT = 0; }); RP.emit('switched', who, was);
    if (far) RP.Game.go({ x: at.x, y: at.y, z: at.z, yaw: at.yaw }).then(function () { them.at = null; fly.wait = false; if (!RP.Run.cur) { mine.at = me; } });
    return true;
  };
  function place(p, at) { var y = at.y == null ? W.ground(at.x, at.z, 1.6).y : at.y; if (p.vehicle) RP.Vehicles.exit(p); p.pos.set(at.x, y, at.z); p.vel.set(0, 0, 0); p.ppos = null; p.onGround = true; p.fallStart = y; if (at.yaw != null) p.yaw = at.yaw; RP.Cam.reset(p); W.navStale = true; }

  // the player asks for it
  S.may = true; S.allow = function (on) { S.may = !!on; };
  S.ask = function () {
    var p = G.player, w = other(S.who()), them, st; if (!p || S.busy || G.loading || G.over || RP.Run.cur && !S.may) return no('Not right now'); if (!p.vehicle && !free(p)) return false;
    if (S.mate && S.mate.who === w) return S.mate.down > 0 ? no('They need a moment') : S.to(w);
    if ((st = stand(w))) { var ok = S.to(w); return ok; } if (RP.Run.cur) return no('Not right now');
    if (RP.Alert.level > 0 || RP.Police && RP.Police.level > 0) return no('Not while they are after you');
    them = state(w); var g = RP.PLACES.garage; return S.to(w, them.at || { x: g.door[0], z: g.door[1], yaw: g.door[2] });
  };
  function no(t) { RP.emit('callout', RP.t(t)); return false; }

  // ------------------------------------------------------------------ the picture: up from one, down to the other
  // kinds: 'slide' (they are a few steps apart: straight across), 'lift' (up, over, down), 'cut' (a ceiling in the way: at once, with a small push)
  var fly = { on: false, t: 0, len: 1, kind: 'cut', p0: new T.Vector3(), q0: new T.Quaternion(), wait: false, h: 20, f0: 60 }, _p = new T.Vector3(), _q = new T.Quaternion(), _qa = new T.Quaternion(), _m = new T.Matrix4(), _t = new T.Vector3(), _u = new T.Vector3(), _top = new T.Vector3();
  function open(x, y, z, h) { return !W.ray(x, y, z, 0, 1, 0, h); }
  // the nearest place with open sky over it and nothing between here and there (under a bridge, an awning, a tree): [x, z] or null
  function sky(x, y, z, h) {
    if (open(x, y, z, h)) return [x, z]; for (var r = 3; r <= 12; r += 3) for (var i = 0; i < 8; i++) { var a = i * 0.7854 + r, sx = x + Math.sin(a) * r, sz = z + Math.cos(a) * r; if (open(sx, y, sz, h) && !W.ray(x, y, z, Math.sin(a), 0, Math.cos(a), r)) return [sx, sz]; } return null;
  }
  function begin(at, far) {
    var c = RP.R.camera, d = at && !at.car ? round(at) : 0; fly.on = true; fly.t = 0; fly.p0.copy(c.position); fly.q0.copy(c.quaternion); fly.f0 = c.fov; fly.d = d; fly.wait = far; S.busy = true;
    fly.h = M.clamp(13 + d * 0.22, 15, 40); fly.yaw0 = RP.Cam.yaw; fly.a = d >= 7 && sky(c.position.x, c.position.y + 0.2, c.position.z, fly.h); fly.b = far ? null : d >= 7 && sky(at.x, (at.y || 0) + 2.2, at.z, fly.h); var up = far ? fly.a : fly.a && fly.b;
    fly.kind = d < 0.5 ? 'cut' : d < 7 ? 'slide' : up ? 'lift' : 'cut'; fly.len = fly.kind === 'cut' ? 0.3 : fly.kind === 'slide' ? 0.45 : d < 45 ? 1.45 : 1.6; if (RP.Audio.mech) RP.Audio.mech('swing', G.player.pos);
  }
  // looking straight down, the way ahead at the top of the picture
  function down(from, yaw, q) { _t.set(from.x, from.y - 1, from.z); _u.set(Math.sin(yaw), 0, Math.cos(yaw)); _m.lookAt(from, _t, _u); return q.setFromRotationMatrix(_m); }
  function ease(k) { k = M.clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function frame(dt) {
    S.slowFrame(dt); var p = G.player; if (!fly.on || !p) return; RP.HUD.interact = null; var c = RP.R.camera, L = fly.len, k; if (!fly.wait || fly.t < L * 0.42) fly.t += Math.min(dt, 0.05); if (fly.t >= L && !G.loading) { fly.on = S.busy = false; return; }
    if (fly.kind === 'cut') { c.fov += 7 * (1 - ease(fly.t / L)); c.updateProjectionMatrix(); c.updateMatrixWorld(true); return; }
    if (G.loading && fly.kind === 'lift') { c.position.set(fly.a ? fly.a[0] : fly.p0.x, fly.p0.y + fly.h, fly.a ? fly.a[1] : fly.p0.z); down(c.position, fly.yaw0, c.quaternion); c.updateMatrixWorld(true); return; }
    _p.copy(c.position); _q.copy(c.quaternion); k = fly.t / L;
    if (fly.kind === 'slide') { k = ease(k); c.position.lerpVectors(fly.p0, _p, k); c.position.y += Math.sin(k * Math.PI) * 0.5; c.quaternion.copy(fly.q0).slerp(_q, k); }
    else {
      var A = 0.42, B = fly.d < 45 ? 0.6 : 0.42;                              // up until A; across until B (further than that: a cut, from one roof height to the same one); then down
      var ax = fly.a ? fly.a[0] : fly.p0.x, az = fly.a ? fly.a[1] : fly.p0.z, bx = fly.b ? fly.b[0] : _p.x, bz = fly.b ? fly.b[1] : _p.z, e;
      if (k < A) { k = k / A; k = k * k * (2 - k); e = ease(k * 2.5); c.position.set(M.lerp(fly.p0.x, ax, e), fly.p0.y + fly.h * k, M.lerp(fly.p0.z, az, e)); down(c.position, fly.yaw0, _qa); c.quaternion.copy(fly.q0).slerp(_qa, ease(k * 1.6)); }
      else if (k < B) { k = ease((k - A) / (B - A)); _top.set(ax, fly.p0.y + fly.h, az); _u.set(bx, _p.y + fly.h, bz); c.position.lerpVectors(_top, _u, k); down(c.position, fly.yaw0 + M.wrap(RP.Cam.yaw - fly.yaw0) * k, c.quaternion); }
      else { k = (k - B) / (1 - B); k = 1 - (1 - k) * (1 - k) * (1 + k); down(_p, RP.Cam.yaw, _qa); e = ease((k - 0.6) / 0.4); c.position.set(M.lerp(bx, _p.x, e), _p.y + fly.h * (1 - k), M.lerp(bz, _p.z, e)); c.quaternion.copy(_qa).slerp(_q, ease((k - 0.3) / 0.7)); }
    }
    c.updateMatrixWorld(true);
  }

  // ------------------------------------------------------------------ the other one, there with you
  function person(who, at, actor) {
    var a = actor || RP.Chars.spawn(who); a.isPlayer = false; if (!a.root.parent) RP.R.scene.add(a.root); a.stopFull(0.1); a.setAim(0, 0); a.weaponAim = 0; var k = state(who).kit, id = k && k.inv[k.cur] && k.cur !== 'fists' ? k.cur : 'corsa', d = RP.Weapons.DEFS[id]; if (!d || d.melee || d.taser || d.cat === 'throw') { id = 'corsa'; d = RP.Weapons.DEFS.corsa; }
    var m = { who: who, actor: a, team: 'player', mate: true, alive: true, radius: RP.TUNING.radius, pos: new T.Vector3(at.x, at.y == null ? W.ground(at.x, at.z, 1.6).y : at.y, at.z), yaw: at.yaw || 0, moveYaw: at.yaw || 0, speed: 0, path: null, pathI: 0, repath: 0, stuckT: 0, hp: 100, down: 0, def: d, fireCd: 1, burst: 0, foe: null, follow: true, crouch: 0, uid: 9000, ty: { aggr: 0.6 }, cover: null, atCover: false, peek: 0, peekT: 0, coverT: 0 };
    m.crowd = function (c) { return crowd(m, c); };
    m.takeDamage = function (amt, info) { if (m.down > 0 || info && info.from && info.from.team === 'player') return; m.hp -= amt; if (info && info.dir) a.flinch(-info.dir.x, -info.dir.z, 0.7, info.part || info.region, info.point); if (m.hp <= 0) { m.down = 9; m.hp = 100; m.speed = 0; tell(m, 'Down! Give me a second!'); } };
    m.suppress = function () {}; m.scare = function () {}; a.root.position.copy(m.pos); a.root.rotation.y = m.yaw; a.root.visible = true; G.ents.push(m); return m;
  }
  // which cover suits the two of you: near you, not yours, not between you and what you are shooting at, nor right in your picture
  function crowd(m, c) {
    var p = G.player, x = c.x - p.pos.x, z = c.z - p.pos.z, d = Math.hypot(x, z), s = d > 9 ? (d - 9) * 1.2 : 0, f = m.foe; if (d < 1.8) s += 8;
    if (f) { var fx = f.pos.x - p.pos.x, fz = f.pos.z - p.pos.z, fl = Math.hypot(fx, fz) || 1, along = (x * fx + z * fz) / fl, off = Math.abs(x * fz - z * fx) / fl; if (along > -3.2 && off < 1.3) s += 7; if (along > fl * 0.6) s += 6; }
    return s;
  }
  function uncover(m) { if (m.cover && m.cover.taken === m) m.cover.taken = null; m.cover = null; m.atCover = false; m.peek = 0; m.crouch = 0; }
  function drop(m) { uncover(m); var i = G.ents.indexOf(m); if (i >= 0) G.ents.splice(i, 1); m.alive = false; hold(m, false); m.actor.dispose(); }
  function hold(m, on) { if (!!m.model === on) return; m.model = on ? RP.Weapons.model(m.def.id) : null; m.actor.hold(m.model); }
  function board(m, v) { uncover(m); m.car = v; hold(m, false); m.actor.playFull('sitIdle', { fade: 0, loop: true, hold: true }); m.actor.root.visible = !v.ty.two; }
  function tell(m, t) { RP.emit('sub', (RP.Talk && RP.Talk.NAMES[m.who] || m.who) + ': ' + RP.t(t), 2.2); }
  S.join = function (at) { var p = G.player, w = other(S.who()); if (S.mate) return S.mate; at = at || { x: p.pos.x - Math.sin(p.yaw) * 2, z: p.pos.z - Math.cos(p.yaw) * 2, yaw: p.yaw }; var n = W.navSnap ? W.navSnap(at.x, at.z, 8) : -1, N = W.nav; if (n >= 0 && !W.navOk(at.x, at.z)) at = { x: N.x0 + n % N.nx + 0.5, z: N.z0 + (n / N.nx | 0) + 0.5, yaw: at.yaw }; return S.mate = person(w, at); };
  S.leave = function () { var m = S.mate; if (!m) return; S.mate = null; drop(m); };
  var useMate = { id: 'mate', r: 2.2, rank: -1, label: 'Come along', at: function () { return S.mate && !S.mate.car && !(S.mate.down > 0) ? S.mate.pos : null; }, when: function (p) { return p.state === 'move' && !RP.Run.cur && RP.Alert.level === 0; }, fn: function () { var m = S.mate; m.follow = !m.follow; tell(m, m.follow ? 'Right behind you.' : 'I\'ll wait here.'); } };
  var _c = new T.Vector3(), _d = new T.Vector3(), _e = new T.Vector3(), MATE = { spread: 1.6, dmgMul: 0.7 };
  function mateStep(m, p, dt) {
    var v = p.vehicle, dx, dz, d;
    if (m.car) {
      if (v === m.car) { RP.Vehicles.seat(v, 1, m.pos); m.pos.y -= 0.63 * ((m.actor.height || 1.8) / 1.8) * 1.04; m.yaw = v.yaw; return; }
      var c = m.car; m.car = null; m.actor.stopFull(0.2); m.actor.root.visible = true; RP.Vehicles.door(c, m.pos, -1); if (W.blocked(m.pos.x, m.pos.y, m.pos.z, 0.33, 1.6)) RP.Vehicles.door(c, m.pos, 1); m.pos.y = W.ground(m.pos.x, m.pos.z, c.pos.y + 1.2).y; m.ppos = null; m.path = null;
    }
    if (m.down > 0) { uncover(m); m.down -= dt; m.speed = 0; if (m.down <= 0) { m.path = null; tell(m, 'I\'m fine. Mostly.'); } return; }
    dx = p.pos.x - m.pos.x; dz = p.pos.z - m.pos.z; d = Math.hypot(dx, dz);
    if (v && m.follow && d < 14 && Math.abs(v.v) < 9) { board(m, v); return; }
    if (d > 75) { state(m.who).at = { x: m.pos.x, y: m.pos.y, z: m.pos.z, yaw: m.yaw }; S.leave(); return; }     // left behind: they wait there
    // a fight: shoots at whoever is up, a few rounds at a time, never as well as you do
    if ((m.lookT = (m.lookT || 0) - dt) <= 0) {
      m.lookT = 0.4; m.foe = null; m.blind = false; var bd = 34, bb = 26, hid = null, L = G.guards, H = m.actor.chest(_c); for (var i = 0; i < L.length; i++) { var g = L[i]; if (!g.alive || g.ko || g.out || g.down || g.state !== 'combat') continue; var q = g.pos.distanceTo(m.pos); if (q < bd && W.los(H.x, H.y + 0.25, H.z, g.pos.x, g.pos.y + 1.25, g.pos.z)) { bd = q; m.foe = g; } else if (q < bb) { bb = q; hid = g; } }
      if (!m.foe && hid) { m.foe = hid; m.blind = true; if (!(m.asideT > 0) && Math.random() < 0.2) { m.asideT = 1.1; m.aside = Math.random() < 0.5 ? 1 : -1; } }     // they are behind something: keep their heads down, and look for an angle
    }
    var f = m.foe; if (f && (!f.alive || f.ko || f.down)) f = m.foe = null; hold(m, !!f || m.calmT > 0); m.calmT = f ? 3 : Math.max(0, (m.calmT || 0) - dt);
    // behind something, near you: down, up for a few rounds, down again
    m.coverT -= dt; if (!f || d > 16) uncover(m);
    else if (m.coverT <= 0 || m.cover && m.cover.taken !== m || m.atCover && RP.AI.broken(m, f.pos)) { var was = m.cover, nc; uncover(m); nc = RP.AI.pickCover(m, f.pos); if (nc && Math.hypot(nc.x - p.pos.x, nc.z - p.pos.z) < 14) { m.cover = nc; nc.taken = m; if (nc === was) m.atCover = true; else m.path = null; } m.coverT = nc ? 6 + Math.random() * 5 : 1.5; }
    var want = f ? 7 : m.follow ? 2.6 : 1e9, cv = m.cover, hide = false;
    if (cv && !m.atCover) {
      var go = RP.AI.goTo(m, cv.x, cv.z, dt); RP.AI.moveBody(m, go.dx, go.dz, 4.6, dt, false); if (go.d < 0.45 || go.d < 1.4 && m.stuckT > 0.8) { m.atCover = true; m.peek = 0; m.peekT = 0.2 + Math.random() * 0.5; } else if (m.stuckT > 1.5) { m.badCover = cv; m.stuckT = 0; uncover(m); }
    } else if (cv) {
      if ((m.peekT -= dt) <= 0) { m.peek = m.peek ? 0 : 1; m.burst = 0; m.peekT = m.peek ? 1.7 + Math.random() : 1 + Math.random() * 1.2; }
      var pt = m.peek && RP.AI.peekAt(cv) || cv, ox = pt.x - m.pos.x, oz = pt.z - m.pos.z, od = Math.hypot(ox, oz); if (od > 0.12) RP.AI.moveBody(m, ox / od, oz / od, Math.min(2.6, od * 6), dt, false); else m.speed = M.approach(m.speed, 0, 14, dt); hide = !m.peek || od > 0.5; m.crouch = cv.low && !m.peek ? 1 : 0;
    } else if (d > want + (m.speed > 0.5 ? 0 : 1.2)) { var mv = RP.AI.goTo(m, p.pos.x, p.pos.z, dt); RP.AI.moveBody(m, mv.dx, mv.dz, d > 9 ? 6 : d > 5 ? 4 : 1.7, dt, !f); }
    else if (m.asideT > 0 && f) { m.asideT -= dt; var fx = f.pos.x - m.pos.x, fz = f.pos.z - m.pos.z, fl = Math.hypot(fx, fz) || 1, nx = fz / fl * m.aside, nz = -fx / fl * m.aside; if (!W.navOk(m.pos.x + nx, m.pos.z + nz)) m.aside = -m.aside; else RP.AI.moveBody(m, nx, nz, 2.6, dt, false); }
    else { m.speed = M.approach(m.speed, 0, 9, dt); m.path = null; if (!f && d < 1 && d > 0.01) W.move(m.pos, -dx / d * dt, -dz / d * dt, m.radius, 1.7); if (!f && d < 8) m.yaw = M.approachAngle(m.yaw, Math.atan2(dx, dz), 3, dt); }
    m.pos.y = W.ground(m.pos.x, m.pos.z, m.pos.y + 0.4).y;
    if (!f) return; m.yaw = m.moveYaw = M.approachAngle(m.yaw, Math.atan2(f.pos.x - m.pos.x, f.pos.z - m.pos.z), 8, dt); m.fireCd -= dt;
    if (m.fireCd <= 0 && m.model && !hide && m.speed < 3) {
      m.model.userData.muzzle.getWorldPosition(_d); f.actor.chest(_e); if (m.blind) _e.y = f.pos.y + 1.45; _e.sub(_d).normalize(); if (_e.x * p.pos.x - _e.x * _d.x + _e.z * p.pos.z - _e.z * _d.z > 0 && line(p, _d, _e) < 0.6) { m.fireCd = 0.3; m.asideT = 0.9; if (cv && m.peek) { m.badCover = cv; m.coverT = 0; } m.aside = m.aside || (Math.random() < 0.5 ? 1 : -1); return; }     // (not past your ear: a few steps to the side first)
      RP.Combat.fire(m, _d.clone(), _e.clone(), m.def, MATE); m.burst++; m.fireCd = m.burst % (m.blind ? 2 : 3) ? Math.max(0.22, 60 / m.def.rpm) : 1.3 + Math.random() * (m.blind ? 2 : 1);
    }
  }
  function line(p, o, d) { var x = p.pos.x - o.x, z = p.pos.z - o.z; return Math.abs(x * d.z - z * d.x) / (Math.hypot(d.x, d.z) || 1); }
  function mateFrame(m, dt) {
    var a = m.actor; if (m.car && m.car.g) { a.root.position.copy(m.pos); a.root.position.add(m.car.g.position).sub(m.car.pos); a.root.rotation.set(m.car.rpitch || 0, m.car.ryaw == null ? m.car.yaw : m.car.ryaw, m.car.rroll || 0, 'YXZ'); a.update(dt); return; }
    a.root.position.copy(m.rpos || m.pos); a.root.rotation.set(0, m.ryaw != null ? m.ryaw : m.yaw, 0); var one = m.def.oneHand, f = m.foe && m.model && !(m.atCover && !m.peek); a.setIdle(m.down > 0 ? 'cower' : m.crouch && m.speed < 0.3 ? 'hide' : null); a.setUpper(f ? one ? 'aimPistol' : 'aimIdle' : m.model ? one ? 'holdPistol' : 'holdRifle' : null, 0.2);
    a.drive({ speed: m.speed, dir: M.wrap(m.moveYaw - m.yaw), strafe: m.foe ? 1 : 0, ready: m.foe ? 1 : 0, stealth: m.crouch || 0, sprint: m.speed > 5 ? 1 : 0, turnRate: 0, goal: m.want || 0 });
    if (f) { m.foe.actor.chest(_c); a.chest(_d); var up = Math.atan2(_c.y - _d.y, Math.hypot(_c.x - _d.x, _c.z - _d.z)); a.setAim(up, 0); a.weaponAim = 1; a.weaponPitch = up; } else { a.setAim(0, 0); a.weaponAim = 0; a.weaponPitch = 0; }
    a.update(dt);
  }
  // near where the other one was left, and the street is in: there they stand
  var lookT = 0;
  function meet(p, dt) {
    if ((lookT -= dt) > 0 || S.mate || RP.Run.cur || G.loading || p.vehicle && Math.abs(p.vehicle.v) > 12) return; lookT = 0.7; var w = other(p.who), s = two()[w]; if (!s || !s.at || round(s.at) > 55 || !RP.Collide.ready(s.at.x, s.at.z)) return; S.mate = person(w, s.at); S.mate.follow = false; s.at = null;
  }

  // ------------------------------------------------------------------ Jonah at the wheel: hold the crouch button and there is time to think
  var slow = false;
  function slowStep(p, dt) {
    var v = p.vehicle, on = p.who === 'jonah' && v && RP.In.down('stealth') && Math.abs(v.v) > 4 && (slow ? S.slow > 0 : S.slow > 0.25) && !p.wheelOpen;
    if (on !== slow) { slow = !!on; if (!p.wheelOpen) G.scale = slow ? 0.38 : 1; RP.emit('slowtime', slow); }
  }
  S.slowFrame = function (dt) {   // (in real seconds: 3 to use, 12 to come back)
    var p = G.player, was = S.slow; if (G.paused || !p) return; if (slow && (!p.vehicle || !p.alive)) { slow = false; if (!p.wheelOpen) G.scale = 1; RP.emit('slowtime', false); }
    S.slow = M.clamp(S.slow + (slow ? -dt / 3 : dt / 12), 0, 1); var show = p.vehicle && p.who === 'jonah' && S.slow < 1; if (show || S.shown) RP.HUD.meter('Focus', show ? S.slow : null, S.slow < 0.25); S.shown = show; if (slow) { RP.R.camera.fov -= 4; RP.R.camera.updateProjectionMatrix(); }
  };

  // with the sights up, no offers to pick the lock of the car beside you
  RP.sys.add('sights', { order: 88, step: function () { var p = G.player, b = RP.Use.best; if (p && p.aimW > 0.4 && !p.vehicle && (b ? b.id === 'kerb' : RP.Vehicles._near)) RP.HUD.interact = null; } });
  RP.sys.add('switch', { order: 59,
    start: function () { S.gifts(G.player); RP.Use.add(useMate); if (!RP.Run.cur) S.may = true; },
    step: function (dt) {
      var p = G.player; if (!p) return; if (S.asked || RP.In.pressed('switch')) { S.asked = false; S.ask(); }
      if (RP.Use.all.kerb && p.hands && Math.abs(RP.Use.all.kerb.hold - 1.9 / p.hands) > 0.01) S.gifts(p); if (!RP.Use.all.mate) RP.Use.add(useMate); useMate.label = S.mate && S.mate.follow ? 'Wait here' : 'Come along';
      slowStep(p, dt); if (S.mate) mateStep(S.mate, p, dt); else meet(p, dt);
    },
    frame: function (dt, sdt, on) { if (S.mate && on && sdt) mateFrame(S.mate, sdt); if (on) frame(dt); },
    clear: function () { carry = G.player ? G.player.who : null; if (S.mate) { if (!RP.Run.cur) state(S.mate.who).at = { x: S.mate.pos.x, y: S.mate.pos.y, z: S.mate.pos.z, yaw: S.mate.yaw }; S.mate.actor.dispose(); S.mate = null; } if (!fly.wait) { fly.on = false; S.busy = false; } slow = false; S.slow = 1; }
  });
  RP.on('mission', function (id, what) { if (what === 'start') { S.may = false; if (S.mate) S.leave(); } else if (what !== 'step' && what !== 'fail') S.may = true; });
})();
