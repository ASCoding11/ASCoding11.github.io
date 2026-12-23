/*
 * Magni (TW.Hero): the body the player lives in, with the hammer, with an oar, or with nothing.
 *
 *   left mouse  strike: across, back, over the top      right mouse  throw (hold: draw, aim); again while it is out: call it back
 *   F  lightning     Q (hold)  the whirl     V  the slam     R  the belt     Space  jump     C  dodge     Shift  run
 *
 * P.can says which powers are there; P.arm(name) changes what is in the hand: hammer, fists, oar, axe, smith, plate ...
 * Everything is felt twice: once by whoever is hit and once by the one who hits. The throw takes a step, the catch gives it back.
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M, G = TW.G, W = TW.W, F = TW.FX, C = TW.Combat, Cam = TW.Cam, V3 = T.Vector3, Q4 = T.Quaternion, TK = TW.TUNING.hero, TH = TW.TUNING.hammer, TB = TW.TUNING.belt;
  var v0 = new V3(), v1 = new V3(), v2 = new V3(), v3 = new V3(), q0 = new Q4(), UP = new V3(0, 1, 0), _l = { x: 0, z: 0 };
  function A(n, o) { if (TW.Audio) TW.Audio.play(n, o); } function AT(n, p, o) { if (TW.Audio) TW.Audio.at(n, p, o); }
  // each blow: clip, speed, damage, how it is dealt, how it is felt. stop: seconds the world holds its breath
  var S3 = TH.strike, ARMS = {
    hammer: { reach: TH.reach, blows: [{ mv: 'swing', sp: 1.18, dmg: S3[0], kind: 'strike', stop: .05, yaw: -.03 }, { mv: 'gunWhip', sp: 1.0, dmg: S3[1], kind: 'strike', stop: .05, yaw: .03 }, { mv: 'chop', sp: 1.0, dmg: S3[2], kind: 'heavy', stop: .1, yaw: 0, over: true }] },
    fists: { reach: 1.7, blows: [{ mv: 'jab', sp: 1, dmg: 11, kind: 'punch', stop: .03, yaw: .02 }, { mv: 'cross', sp: 1, dmg: 14, kind: 'punch', stop: .035, yaw: -.02 }, { mv: 'hook', sp: 1, dmg: 20, kind: 'shove', stop: .06, yaw: .03 }] },
    oar: { reach: 3.3, prop: 'oar', wide: 1.5, blows: [{ mv: 'bigSwing', sp: .95, dmg: 20, kind: 'oar', stop: .05, yaw: -.03 }, { mv: 'chop', sp: .85, dmg: 28, kind: 'oar', stop: .08, yaw: 0, over: true }] },
    axe: { reach: 2.1, prop: 'axe', single: true, blows: [{ mv: 'swing', sp: 1.1, dmg: 20, kind: 'strike', stop: .045, yaw: -.03 }, { mv: 'chop', sp: 1.05, dmg: 30, kind: 'heavy', stop: .07, yaw: 0, over: true }] },
    smith: { reach: 2, prop: 'smithhammer', single: true, blows: [{ mv: 'chop', sp: 1.1, dmg: 14, kind: 'strike', stop: .04, yaw: 0 }] }
  };

  TW.Hero = function (o) {
    o = o || {}; var who = o.body || 'magni', actor = TW.Chars.spawn(who, {}); actor.isPlayer = true; actor.noHabits = true; TW.R.scene.add(actor.root);
    var P = { kind: 'hero', isHero: true, actor: actor, pos: new V3(), pp: new V3(), vel: new V3(), cpos: new V3(), v: new V3(), dir: new V3(0, 0, 1), mode: 'ground', yaw: 0, hp: TK.hp, hpMax: TK.hp, hitR: .55, radius: TW.TUNING.radius, height: 0, fast: 0, bank: 0, lagK: .03, floorY: true, mid: 1, dead: false, frozen: false, safe: 0, hurtT: 9, spd: 0, belt: 0, beltT: 0, can: { strike: true, throw: true, bolt: true, whirl: true, slam: true, belt: true, jump: true, dodge: true, run: true }, armName: 'hammer', hammer: null, gear: {} }; P.c = P.cpos;
    var S = P.S = { air: false, fall: 0, y0: 0, blow: null, combo: 0, comboT: 0, draw: 0, wind: 0, rel: 9, rec: 9, callT: 9, whirl: 0, wa: 0, wT: 0, slam: 0, slamDone: false, bolt: 0, dodge: 0, dodgeC: 0, stun: 0, fightT: 0, queue: 0, landT: 9, dust: 0, beltUp: 9, swingT: null, sprintT: 0 }, bodyYaw = 0, In, act = {}, hands = { r: { p: new V3(), q: new Q4(), w: 0, qw: 0, pole: new V3(-.6, -.6, -.4) }, l: { p: new V3(), q: new Q4(), w: 0, qw: 0, pole: new V3(.6, -.6, -.4) } };
    P.hands = hands; ['heavy', 'throwWind', 'throwOut', 'call', 'caught', 'whirl', 'storm', 'slamUp', 'slamDown', 'burst', 'slump', 'kneel', 'stand', 'lift', 'haulA', 'haulB', 'rowF', 'rowB', 'sit', 'eat', 'drive', 'stagger', 'pinned'].forEach(function (n) { act[n] = actor.layer(n, { pose: TW.Poses.P[n], rate: 10 }); });
    function show(n, w, r, mask) { var l = act[n]; l.to = w; if (r) l.rate = r; if (mask !== undefined) l.mask = mask; } P.show = show; var UPPER = TW.Chars.MASK.upper;
    var tools = {};

    // ---------------------------------------------------------------- what is in the hand
    if (o.hammer !== false) { P.hammer = TW.Hammer({}); P.hammer.own(P); } else P.armName = 'fists';
    P.arm = function (n) {
      if (P.armName === n) return; var d = ARMS[n]; if (P.hammer && n !== 'hammer' && P.hammer.st === 'hand') P.hammer.away(); actor.hold(null); P.armName = n; S.blow = null; S.combo = 0;
      if (n === 'hammer') { if (!P.hammer) P.hammer = TW.Hammer({}); P.hammer.own(P); return; } if (n === 'axe') { if (!P.axe) P.axe = TW.Hammer({ name: 'axe', keep: false, grav: .55, speed: 26, range: 40, dmg: 46, kind: 'axe', bend: 1.2 }); P.axe.own(P); return; }
      if (d && d.prop) { if (!tools[d.prop]) { tools[d.prop] = TW.Props.make(d.prop); if (d.single) tools[d.prop].userData.single = true; } actor.hold(tools[d.prop]); }
    };
    // the thing that flies, if there is one, and whether it is at home
    function flyer() { return P.armName === 'hammer' ? P.hammer : P.armName === 'axe' ? P.axe : null; } P.flyer = flyer; P.home = function () { var f = flyer(); return !f || f.st === 'hand' || f.st === 'whirl'; };
    function arms() { return P.home() ? ARMS[P.armName] || ARMS.fists : ARMS.fists; } var ready = P.can;
    P.hand = function (out) { actor.bones.hand_r.getWorldPosition(out); return out; };
    P.caught = function (D) {
      S.rec = 0; S.callT = 9; S.catchK = M.clamp(D / 24, .45, 1); act.caught.w = 1; act.call.w = 0; act.throwOut.w = 0; P.hand(v0); F.glow(v0.x, v0.y, v0.z, 1.1, [1.6, 2.4, 4.6], .1); F.ring(v0.x, v0.y, v0.z, .1, 1.5, .2, [1.1, 1.7, 3], { face: true, a: .7 }); F.sparks(v0.x, v0.y, v0.z, 0, .4, 0, 8, { col: [2.4, 4.4, 8], speed: 5 }); F.light(v0, 16, .14, [.6, .8, 1], 8);
      TW.hitstop(.075); Cam.kick(-.016 * S.catchK, .03 * S.catchK, -.02); Cam.punch(-2.6 * S.catchK); Cam.shake(.16 * S.catchK); A('catch', { rate: M.rnd(.96, 1.04) }); TW.haptic('land', .8); if (!S.air && P.spd < 3) { P.vel.x -= Math.sin(P.yaw) * 2.6 * S.catchK; P.vel.z -= Math.cos(P.yaw) * 2.6 * S.catchK; } if (!S.air) F.puff(P.pos.x, P.pos.y + .05, P.pos.z, 2, { s0: .15, s1: .8, a: .3 }); TW.emit('caught', D);
    };
    P.earn = function (ch, dmg) { if (P.hammer) { var b4 = Math.floor(P.hammer.n); P.hammer.n = Math.min(TH.charges, P.hammer.n + ch); if (Math.floor(P.hammer.n) > b4) { TW.emit('charge', P.hammer.n); A('charged'); } } if (dmg && P.beltT <= 0 && P.can.belt) { var f = P.belt; P.belt = Math.min(1, P.belt + dmg * TB.fill); if (P.belt >= 1 && f < 1) { TW.emit('beltFull'); A('beltFull'); } } };
    function power() { return P.beltT > 0 ? TB.k : 1; }

    P.place = function (x, y, z, yaw) { P.pos.set(x, y == null ? W.ground(x, z, W.terrainH(x, z) + 1.3, 0).y : y, z); P.pp.copy(P.pos); P.vel.set(0, 0, 0); P.v.set(0, 0, 0); P.yaw = bodyYaw = yaw || 0; actor.root.position.copy(P.pos); actor.root.rotation.y = bodyYaw; actor._fresh = 3; P.cpos.copy(P.pos).setY(P.pos.y + 1); S.fall = 0; S.air = false; S.blow = null; S.slam = S.bolt = S.stun = S.dodge = S.whirl = S.wind = S.draw = 0; };

    // ---------------------------------------------------------------- who is in front
    var tg = { d: 0, p: null, c: null }; function target(f) { tg.p = null; tg.c = f.c; if (!f.near) { tg.d = Math.hypot(f.c.x - P.cpos.x, f.c.z - P.cpos.z) - f.r; return tg; } tg.d = 1e9; if (f.parts) for (var k in f.parts) { var q = f.parts[k]; if (!q.alive || q.ghost || !q.weak) continue; var e = f.near(P.cpos, q); if (e < tg.d) { tg.d = e; tg.p = q; tg.c = q.c; } } if (!tg.p) tg.d = f.near(P.cpos); return tg; }
    function reach(r, half, cb) { var n = 0; for (var i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (!f.alive || f.ghost) continue; var t = target(f); v0.subVectors(t.c, P.cpos); var a = Math.abs(M.wrap(Math.atan2(v0.x, v0.z) - P.yaw)); if (t.d > r || a > half && t.d > .4 || Math.abs(v0.y) > 2.2 + (f.half || 0) + f.r) continue; cb(f, t.d, t.c, t.p); n++; } return n; }
    function smash(r, dmg, kind) { var d = new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); for (var y = .5; y < 1.9; y += .5) { var h = W.ray(P.pos.x, P.pos.y + y, P.pos.z, d.x, 0, d.z, r); if (h && h.box) { var at = new V3(h.x, h.y, h.z), n = new V3(h.nx, h.ny, h.nz), b = h.box; if (b.smash) b.smash(P, kind, at, d); else if (b.hit) b.hit(dmg, kind, at, d); return { box: b, at: at, n: n }; } } return null; }
    function smashAll(r, kind) { W.near(P.pos.x, P.pos.z, r, []).forEach(function (b) { if (b.off || !b.smash || b.y0 > P.pos.y + 2.4 || b.y1 < P.pos.y) return; W.toLocal(b, P.pos.x, P.pos.z, _l); if (Math.hypot(Math.max(0, Math.abs(_l.x) - b.hx), Math.max(0, Math.abs(_l.z) - b.hz)) < r) b.smash(P, kind, new V3(b.x, (b.y0 + b.y1) / 2, b.z), new V3(b.x - P.pos.x, 0, b.z - P.pos.z).normalize()); }); }

    // ================================================================ every step
    P.step = function (dt) {
      In = TW.In; var ctl = !P.frozen && !P.dead && S.stun <= 0 && !G.cine, mx = ctl ? In.move.x : 0, my = ctl ? In.move.y : 0, on = function (a) { return ctl && In.down(a); }, hit = function (a) { return ctl && In.pressed(a); }, up = function (a) { return In.released(a); }; if (P.auto) { mx = P.auto.x || 0; my = P.auto.y || 0; on = function (a) { return !!P.auto[a]; }; hit = function (a) { var h = !!P.auto[a] && P.auto[a] !== 2; if (h) P.auto[a] = 2; return h; }; }
      P.pp.copy(P.pos); S.stun -= dt; P.safe -= dt; S.comboT -= dt; S.rel += dt; S.rec += dt; S.callT += dt; S.landT += dt; S.dodgeC -= dt; S.queue -= dt; S.fightT -= dt; S.beltUp += dt; P.hurtT += dt; if (!P.dead && P.hurtT > TK.regenAfter) P.hp = Math.min(P.hpMax, P.hp + TK.regen * dt);
      if (P.ride) { P.ride(P, dt); P.vel.set(0, 0, 0); P.v.copy(P.pos).sub(P.pp).divideScalar(dt); P.spd = 0; P.cpos.set(P.pos.x, P.pos.y + 1, P.pos.z); S.air = false; S.fall = 0; if (!P.rideArms) { if (TW.Use && ctl) TW.Use.step(dt, P); C.sight(P); if (P.hammer) P.hammer.step(dt); return; } }   // sat in a boat; stood in a chariot, with both arms free (rideArms), everything above the belt goes on as usual
      if (P.beltT > 0) { P.beltT -= dt; P.belt = Math.max(0, P.beltT / TB.t); if (P.beltT <= 0) { P.belt = 0; TW.emit('beltOff'); A('beltOff'); } }
      if (TW.Use && ctl) TW.Use.step(dt, P); C.sight(P); var fl = flyer(), home = P.home(), cy = Cam.yaw, sn = Math.sin(cy), cs = Math.cos(cy); if (fl) fl.k = power();
      v0.set(sn * my - cs * mx, 0, cs * my + sn * mx); if (P.auto && P.auto.to) { v0.set(P.auto.to.x - P.pos.x, 0, P.auto.to.z - P.pos.z); if (v0.length() < (P.auto.near || .3)) v0.set(0, 0, 0); else v0.normalize(); } var wx = v0.x, wz = v0.z, wl = Math.min(1, v0.length()), busy = S.slam > 0 || S.dodge > 0 || S.bolt > 0;
      // ---- strike
      if (hit('fire') && ready.strike) S.queue = .32; if (S.blow) stepBlow(dt); if (S.queue > 0 && (!S.blow || S.blow.t > S.blow.at + .10) && !busy && S.whirl <= 0 && S.wind <= 0) { S.queue = 0; blow(); }
      // ---- throw and call. One button: it is thrown when you let go, and called when you press
      if (fl && ready.throw) {
        if (hit('aim')) { if (!home) { if (fl.o.keep && fl.call()) { S.callT = 0; S.fightT = 2.5; TW.haptic('fire'); } S.wind = 0; } else if (!busy && S.whirl <= 0) { S.wind = .001; S.draw = 0; S.blow = null; } }
        if (S.wind > 0) { S.wind += dt; S.fightT = 2; var d0 = S.draw; S.draw = Math.min(1, Math.max(0, S.wind - .12) / TH.draw); if (S.draw >= 1 && d0 < 1) { A('drawn'); P.hand(v1); F.glow(v1.x, v1.y + .25, v1.z, .8, [1, 1.6, 3], .12); TW.haptic('tick'); } if (!on('aim') && S.wind > .13) { throwIt(); } else if (busy && S.dodge > 0) S.wind = 0; }
      }
      if (hit('bolt') && ready.bolt && !busy && P.hammer && !(TW.Use && TW.Use.near && In.dev === 'pad')) { if (P.hammer.n >= 1 || P.free) { S.bolt = .001; S.boltDone = false; S.blow = null; S.wind = 0; S.fightT = 2; S.boltAway = !home; A('raise'); } else { A('empty'); TW.emit('noCharge'); } } if (S.bolt > 0) stepBolt(dt);
      if (on('whirl') && ready.whirl && home && P.armName === 'hammer' && !busy && (P.hammer.n > .02 || P.beltT > 0 || P.free)) { if (S.whirl <= 0 && S.wTired !== true) startWhirl(); } if (!on('whirl')) S.wTired = false; if (S.whirl > 0) stepWhirl(dt, on('whirl'));
      if (hit('slam') && ready.slam && home && !busy && S.whirl <= 0) { S.slam = .001; S.slamDone = false; S.slamY = P.pos.y; S.slamAir = S.air; S.blow = null; S.wind = 0; S.fightT = 2; if (!S.air) { S.air = true; S.fall = 6.4; S.y0 = P.pos.y; } else S.fall = Math.max(S.fall, 2); A('slamUp'); } if (S.slam > 0) { S.slam += dt; if (!S.slamDone && S.slam > .30 && S.air) S.fall = Math.min(S.fall, -19); if (S.slamDone && S.slam > S.slamEnd) S.slam = 0; if (S.slam > 4) S.slam = 0; }
      if (hit('belt') && ready.belt && P.beltT <= 0 && P.belt >= 1) girdle();
      // ---- dodge
      if (hit('dodge') && ready.dodge && !S.air && S.dodge <= 0 && S.dodgeC <= 0 && S.slam <= 0) { if (S.whirl > 0) endWhirl(); S.dodge = .001; S.blow = null; S.wind = 0; S.bolt = 0; var dy = wl > .1 ? Math.atan2(wx, wz) : P.yaw + Math.PI; S.dd = new V3(Math.sin(dy), 0, Math.cos(dy)); S.roll = wl > .1 && P.spd > 3.5; P.safe = Math.max(P.safe, TK.dodgeSafe); if (S.roll || Math.abs(M.wrap(dy - P.yaw)) < .9) { P.yaw = dy; actor.move('roll', { speed: 1.35 }); S.roll = true; } else { actor.st.dir = M.wrap(dy - bodyYaw); actor.move('dodge', { speed: 1.05 }); } A('roll'); F.puff(P.pos.x, P.pos.y + .05, P.pos.z, 3, { s0: .15, s1: .9, a: .3 }); TW.emit('dodge'); }
      if (S.dodge > 0) { S.dodge += dt; if (S.dodge > (S.roll ? .46 : TK.dodgeT)) { S.dodge = 0; S.dodgeC = TK.dodgeCool; } }
      if (P.ride) { P.vel.set(0, 0, 0); if (P.hammer) P.hammer.step(dt); return; }
      // ---- the legs
      var run = on('sprint') && ready.run && my > -.2 && S.wind <= 0 && S.whirl <= 0; S.sprint = run && wl > .4 && !busy; if (S.sprint) S.fightT = Math.min(S.fightT, .25); var top = P.slow ? P.slow : S.bolt > 0 && !S.air ? 1.2 : S.slam > 0 ? 3 : S.wind > .12 ? TK.aim : S.whirl > 0 ? 3.6 : S.blow ? 1.6 : S.sprint ? TK.sprint : TK.run * (.35 + .65 * wl); if (P.beltT > 0) top *= 1.08;
      var ac = (wl > .05 ? TK.accel : TK.decel) * (S.air ? .35 : 1) * dt; v1.set(wx * top - P.vel.x, 0, wz * top - P.vel.z);
      if (S.dodge > 0) { var ds = TK.dodge * (1 - .55 * M.smooth(S.dodge / .42)); P.vel.x = S.dd.x * ds; P.vel.z = S.dd.z * ds; } else if (S.blow && S.blow.push && S.blow.t < S.blow.at) { P.vel.set(S.blow.push.x, 0, S.blow.push.z); } else { var dl = v1.length(); if (dl > ac) v1.multiplyScalar(ac / dl); P.vel.x += v1.x; P.vel.z += v1.z; }
      var fight = S.fightT > 0 || S.wind > 0 || S.whirl > 0 || S.bolt > 0, face = P.face != null ? P.face : S.dodge > 0 ? P.yaw : S.blow && S.blow.yaw != null ? S.blow.yaw : fight ? Cam.yaw : wl > .1 ? Math.atan2(wx, wz) : P.yaw; P.yaw = M.approachAngle(P.yaw, M.dampAngle(P.yaw, face, S.blow ? 26 : TK.turn, dt), 14, dt);
      // ---- the ground, and leaving it
      if (hit('jump') && ready.jump && !S.air && S.slam <= 0 && S.dodge <= 0) { S.air = true; S.fall = TK.jump * (P.beltT > 0 ? 1.35 : 1); S.y0 = P.pos.y; S.landT = 9; actor.move(P.spd > 2 ? 'jump' : 'jumpUp'); A('jump'); }
      var b4x = P.pos.x, b4z = P.pos.z; if (Math.abs(P.vel.x) + Math.abs(P.vel.z) > .001) W.move(P.pos, P.vel.x * dt, P.vel.z * dt, P.radius, 1.8); if (P.fence) P.fence(P);
      var g = W.ground(P.pos.x, P.pos.z, P.pos.y, .5); if (S.air || P.pos.y > g.y + .6) { if (!S.air) { S.air = true; S.fall = 0; S.y0 = P.pos.y; } S.fall -= TW.TUNING.gravity * dt; var rise = S.fall * dt; if (rise > 0) { var hd = W.ray(P.pos.x, P.pos.y + 1.7, P.pos.z, 0, 1, 0, rise + .15); if (hd) { S.fall = 0; rise = 0; } } P.pos.y += rise; S.y0 = Math.max(S.y0, P.pos.y); if (P.pos.y <= g.y) { P.pos.y = g.y; S.air = false; land(-S.fall, S.y0 - g.y); S.fall = 0; } } else P.pos.y = P.pos.y < g.y ? M.damp(P.pos.y, g.y, 18, dt) : Math.max(g.y, P.pos.y - 6 * dt); P.height = P.pos.y - g.y; P.floor = g.mat;
      P.v.copy(P.pos).sub(P.pp).divideScalar(dt); P.spd = Math.hypot(P.v.x, P.v.z); P.cpos.set(P.pos.x, P.pos.y + 1, P.pos.z);
      if (P.hammer) P.hammer.step(dt); if (P.axe) { var ax = P.axe; ax.step(dt); // it lies where it fell, and is picked up by walking over it; one lost in the sea comes in with the next wave
        if (P.armName === 'axe' && !P.frozen && !G.cine && ax.t > .5 && (ax.st === 'stuck' && Math.hypot(ax.p.x - P.pos.x, ax.p.z - P.pos.z) < 1.5 && Math.abs(ax.p.y - P.pos.y) < 2.6 || ax.st === 'sunk' && ax.t > 4)) { if (ax.st === 'sunk') F.splash(P.pos.x, P.pos.y, P.pos.z, .5); ax.own(P); S.rec = .1; act.caught.w = .6; A('pull', { vol: .6 }); TW.emit('axeBack'); } }
      if (P.beltT > 0 && P.spd > 5) reach(.6, 1, function (f) { if (f._bump && G.time - f._bump < .8 || !f.throwBy) return; f._bump = G.time; v2.subVectors(f.c, P.cpos).setY(.5).normalize(); C.hit(f, 20, { kind: 'slam', from: P.cpos.clone(), dir: v2.clone(), at: f.c.clone(), force: 12 }); Cam.shake(.2); });
    };

    // ---------------------------------------------------------------- strikes
    function nearest(maxD, cone) { var best = null, bs = 1e9, want = In.move.y || In.move.x ? Math.atan2(Math.sin(Cam.yaw) * In.move.y - Math.cos(Cam.yaw) * In.move.x, Math.cos(Cam.yaw) * In.move.y + Math.sin(Cam.yaw) * In.move.x) : Cam.yaw; for (var i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (!f.alive || f.ghost) continue; var t = target(f); v0.subVectors(t.c, P.cpos); var d = Math.max(0, t.d), a = Math.min(Math.abs(M.wrap(Math.atan2(v0.x, v0.z) - Cam.yaw)), Math.abs(M.wrap(Math.atan2(v0.x, v0.z) - want))); if (d > maxD || a > cone || Math.abs(v0.y) > 3.2) continue; var s = d + a * 3.5; if (s < bs) { bs = s; best = { f: f, c: t.c.clone(), d: d }; } } return best; }
    function blow() {
      var a = arms(); if (S.comboT <= 0 || S.combo >= a.blows.length) S.combo = 0; var hot = S.rec < TH.catchT && P.armName === 'hammer' && P.home(), b = hot ? Object.assign({}, a.blows[2], { dmg: S3[2] * 1.5, hot: true, stop: .12 }) : a.blows[S.combo]; S.combo = hot ? 0 : (S.combo + 1) % a.blows.length; var m = actor.move(b.mv, { speed: b.sp * (P.beltT > 0 ? 1.1 : 1) }); if (!m) return; act.caught.w = act.caught.to = 0; var sp = m.speed, best = nearest(a.reach + TH.lunge, 1.15);
      S.blow = { b: b, a: a, t: 0, at: m.def.hit[0] / sp + .015, dur: m.dur / sp, done: false, yaw: best ? null : Cam.yaw }; if (best) { v0.subVectors(best.c, P.cpos).setY(0); S.blow.yaw = Math.atan2(v0.x, v0.z); var L = v0.length(), go = M.clamp(best.d - a.reach * .45, 0, TH.lunge) / S.blow.at; v0.divideScalar(L || 1); S.blow.push = v0.clone().multiplyScalar(Math.min(go, 13)); } S.fightT = 2.4; A(a === ARMS.fists ? 'whooshS' : b.over ? 'whooshB' : 'whoosh', { rate: M.rnd(.92, 1.08) }); TW.emit('strike', S.combo);
    }
    function stepBlow(dt) {
      var p = S.blow, b = p.b, a = p.a; p.t += dt; if (!p.done && p.t >= p.at) {
        p.done = true; var fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), n = 0, best = null, k = power(), blocked = false, kind = b.kind;
        reach(a.reach, b.over ? .75 : a.wide || 1.25, function (f, d, c, part) { v2.subVectors(c, P.cpos).setY(b.over ? .1 : .3).normalize(); var at = v3.copy(P.cpos).lerp(c, d < .4 ? .6 : .75).clone(); at.y = M.lerp(P.cpos.y + .3, c.y, .5); var r = C.hit(f, b.dmg * k * (n ? .75 : 1), { kind: kind, from: P.cpos.clone(), dir: v2.clone(), at: at, force: b.over ? 16 : 9, part: part, over: b.over }); if (f.blocked) blocked = true; n++; best = best || at; if (P.hammer && P.armName === 'hammer') P.earn(TH.perStrike, b.dmg * k); });
        var w = n ? null : smash(a.reach * .85, b.dmg * k, kind); if (b.over && !w && n < 1 && a !== ARMS.fists) { v1.set(P.pos.x + fx * 1.4, P.pos.y, P.pos.z + fz * 1.4); ground(v1, .7); }
        if (n) { felt(best, fx, fz, b, k, blocked); if (b.hot) { F.ring(best.x, best.y, best.z, .3, 4, .3, [1.4, 2.3, 4.4], { face: true, a: .7 }); C.blast(best, 3, 26 * k, { kind: 'slam', force: 11 }); F.arcs(best.x, best.y, best.z, 1.6, 5); A('heavyCatch'); TW.emit('hotStrike'); } }
        else if (w) { var wood = /wood/.test(w.box.mat); F.chips(w.at.x, w.at.y, w.at.z, w.n.x, .3, w.n.z, 8, wood ? [.3, .21, .13] : [.24, .23, .22]); F.sparks(w.at.x, w.at.y, w.at.z, w.n.x, .3, w.n.z, wood ? 2 : 8); if (!w.box.smash) F.mark(w.at.x, w.at.y, w.at.z, w.n.x, w.n.y, w.n.z, .6, -.4, 20); Cam.shake(.14); TW.hitstop(.03); AT(wood ? 'hamWood' : 'hamStone', w.at, { vol: .7 }); }
      }
      if (p.t > p.dur * .80) { S.blow = null; S.comboT = .45; }
    }
    function felt(at, fx, fz, b, k, blocked) { var h = P.armName === 'hammer' && P.home(), s = b.over ? 1.5 : 1; v2.set(fx, .1, fz); F.ring(at.x, at.y, at.z, .15, 1.7 * s, .17, h ? [1.5, 2, 2.8] : [.9, .85, .75], { n: v2, a: .75 }); if (blocked) F.sparks(at.x, at.y, at.z, -fx, .5, -fz, 16, { speed: 8 }); else F.sparks(at.x, at.y, at.z, fx, .4, fz, (h ? 12 : 3) * s, { col: h ? [3, 4.6, 8] : [3, 2.4, 1.4], speed: 9 * s }); F.puff(at.x, at.y, at.z, 3 * s, { s0: .2, s1: 1.2 * s, speed: 2.4, a: .34, col: [.72, .76, .8] }); if (h) F.light(at, 10 * s, .1, [.7, .85, 1], 7); TW.hitstop(b.stop); Cam.shake((b.over ? .34 : .17) * Math.min(1.4, k)); Cam.kick(b.over ? -.05 : .008, b.yaw, b.yaw * -.8); if (b.over) Cam.punch(-2.4); A(blocked ? 'block' : h ? b.over ? 'hitB' : 'hit' : 'thud', { rate: M.rnd(.93, 1.07) }); TW.haptic(b.over ? 'land' : 'hammer'); }
    function ground(p, k) { F.chips(p.x, p.y + .05, p.z, 0, 1, 0, 9 * k, [.2, .19, .17], { speed: 5 }); F.puff(p.x, p.y + .05, p.z, 5 * k, { s0: .25, s1: 1.4, speed: 2, a: .4 }); F.mark(p.x, W.ground(p.x, p.z, p.y + .3, .5).y, p.z, 0, 1, 0, 1.1 * k, -.35, 25); F.ring(p.x, p.y + .08, p.z, .2, 2 * k, .25, [.6, .6, .58], { look: 1, a: .5 }); Cam.shake(.2 * k); AT('hamStone', p); }

    // ---------------------------------------------------------------- the throw
    function throwIt() {
      var f = flyer(), full = S.draw >= 1, from = v2; S.wind = 0; S.rel = 0; act.throwOut.w = .55; act.throwWind.to = 0; actor.bones.upperarm_r.getWorldPosition(from); from.addScaledVector(Cam.fwd, .55); from.y += .12; C.lead(from, f.o.speed, v1); v1.sub(from); if (v1.length() < 2.2) v1.copy(Cam.fwd); v1.normalize(); if (v1.dot(Cam.fwd) < .5) v1.copy(Cam.fwd); var fr = from.clone(), dr = v1.clone(); // the release: a beat into the motion, so the arm is seen to do it
      if (W.ray(P.cpos.x, P.cpos.y + .4, P.cpos.z, v0.subVectors(fr, P.cpos).normalize().x, v0.y, v0.z, fr.distanceTo(P.cpos))) fr.copy(P.cpos).setY(P.cpos.y + .4); f.toss(fr, dr, { full: full, k: power() }); S.draw = 0; S.fightT = 2.5; Cam.kick(-.02, -.012, .012); Cam.punch(full ? 4 : 2.4); Cam.shake(full ? .14 : .07); TW.haptic('fire', 1.2); if (!S.air) { P.vel.x += Math.sin(Cam.yaw) * 2.8; P.vel.z += Math.cos(Cam.yaw) * 2.8; F.puff(P.pos.x, P.pos.y + .05, P.pos.z, 2, { s0: .15, s1: .8, a: .3 }); } TW.emit('threw', full);
    }
    P.throwNow = function (full) { S.draw = full ? 1 : 0; throwIt(); };

    // ---------------------------------------------------------------- lightning
    function stepBolt(dt) {
      S.bolt += dt; if (!S.boltDone && S.bolt > .22) {
        S.boltDone = true; if (!P.free) P.hammer.n = Math.max(0, P.hammer.n - 1); var foe = null, at; if (S.boltAway && P.hammer.st !== 'hand' && P.hammer.st !== 'away') { at = P.hammer.p.clone(); if (P.hammer.foe && P.hammer.foe.alive) foe = P.hammer.foe; }
        else { foe = C.aim.foe || C.aim.lock; if (!foe) { var bs = .42; G.foes.forEach(function (f) { if (!f.alive || f.ghost) return; v0.subVectors(f.c, Cam.pos); var L = v0.length(); if (L > 44) return; var a = Math.acos(M.clamp(v0.dot(Cam.fwd) / L, -1, 1)) + L * .003; if (a < bs && W.los(P.cpos.x, P.cpos.y + .6, P.cpos.z, f.c.x, f.c.y + .4, f.c.z)) { bs = a; foe = f; } }); } if (foe) at = (foe.aim || foe.c).clone(); else { at = C.aim.p.clone(); if (at.distanceTo(P.cpos) > 46) { at.copy(P.cpos).addScaledVector(Cam.fwd, 40); at.y = W.floor(at.x, at.y + 4, at.z, {}).y; } } P.hand(v1); F.bolt(v1, v2.copy(v1).add(v0.set(M.rnd(-2, 2), 14, M.rnd(-2, 2))), { w: .12, life: .2, jag: .12, fork: 1 }); F.arcs(v1.x, v1.y + .3, v1.z, .8, 4); }
        TW.Storm.strike(at, { foe: foe, dmg: TH.bolt * power(), k: P.beltT > 0 ? 1.35 : 1 }); Cam.kick(.03, 0, 0); Cam.punch(5); TW.hitstop(.05);
      } if (S.bolt > .52) S.bolt = 0;
    }
    // ---------------------------------------------------------------- the whirl: it goes round on its strap
    var wloop = null, wtr = null, wp = new V3(), wpp = new V3(); function startWhirl() { S.whirl = .001; S.wT = 0; S.wN = 0; S.blow = null; S.wind = 0; P.hammer.st = 'whirl'; wtr = F.trail({ col: [.75, .92, 1.25], w: .26, life: .12, n: 30, look: 0, a: .55, gap: .002 }); if (TW.Audio) wloop = TW.Audio.loop('whirl'); A('raise'); actor.hold(null); TW.R.scene.add(P.hammer.mesh); wpp.set(0, 0, 0); TW.emit('whirl', true); }
    function endWhirl() { if (S.whirl <= 0) return; S.whirl = 0; if (wtr) { wtr.end(); wtr = null; } if (wloop) { wloop.stop(); wloop = null; } if (P.hammer.st === 'whirl') { P.hammer.st = 'hand'; actor.hold(P.hammer.mesh); S.rec = .12; act.caught.w = .5; } TW.emit('whirl', false); }
    function stepWhirl(dt, held) {
      S.whirl += dt; S.fightT = 1.5; if (P.beltT <= 0 && !P.free) P.hammer.n = Math.max(0, P.hammer.n - dt / TH.whirlT); if (!held || P.dead || S.stun > 0 || P.hammer.n <= 0 && P.beltT <= 0 && !P.free) { if (held) S.wTired = true; endWhirl(); return; } S.wT -= dt; if (wloop) wloop.set(.9, M.lerp(.6, 1.15, M.sat(S.whirl / .5)));
      if (S.whirl > .16 && S.wT <= 0) { S.wT = 1 / TH.whirlRate; var n = 0; for (var i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (!f.alive || f.ghost) continue; var t = target(f); if (t.d > TH.whirlR || Math.abs(t.c.y - P.cpos.y) > 2.2 + (f.half || 0)) continue; v2.subVectors(t.c, P.cpos).setY(.25).normalize(); var at = v3.copy(P.cpos).lerp(t.c, .8).clone(); C.hit(f, TH.whirl * power(), { kind: 'whirl', from: P.cpos.clone(), dir: v2.clone(), at: at, force: 6, part: t.p }); F.sparks(at.x, at.y + .3, at.z, v2.x, .4, v2.z, 7, { col: [3, 4.6, 8], speed: 9 }); n++; } if (n) { TW.hitstop(.022); Cam.shake(.09); A('hit', { vol: .6, rate: M.rnd(1.05, 1.2) }); TW.haptic('hammer', .7); P.earn(0, TH.whirl * n * .5); } W.near(P.pos.x, P.pos.z, 2.2, []).forEach(function (b) { if (b.smash && b.frail && !b.off) b.smash(P, 'whirl', new V3(b.x, b.y0 + .5, b.z), v2.set(0, 0, 1).clone()); }); }
      // nothing in the air gets past it
      for (i = 0; i < C.shots.length; i++) { var s = C.shots[i]; if (s.mine !== false || s.p.distanceTo(P.cpos) > 2.9) continue; s.mine = true; s.back = true; s.dmg *= 2.2; s.t = 0; s.o.copy(s.p); s.vy = 0; if (s.by && s.by.alive) { s.d.subVectors(s.by.aim || s.by.c, s.p).normalize(); s.speed = Math.max(s.speed, 40); } else s.d.negate(); F.sparks(s.p.x, s.p.y, s.p.z, s.d.x, .3, s.d.z, 10, { speed: 10 }); F.ring(s.p.x, s.p.y, s.p.z, .1, 1.2, .15, [1.4, 1.9, 2.8], { face: true, a: .8 }); AT('deflect', s.p, { rate: M.rnd(.9, 1.15) }); Cam.shake(.06); TW.emit('deflect', s); }
    }
    // ---------------------------------------------------------------- the slam
    function slam(drop) {
      var hi = M.sat((drop - 1.4) / 3), r = M.lerp(TH.slamR, TH.slamHigh, hi) * (P.beltT > 0 ? 1.25 : 1), k = power(), fx = Math.sin(P.yaw) * .7, fz = Math.cos(P.yaw) * .7, x = P.pos.x + fx, y = P.pos.y, z = P.pos.z + fz; F.ring(x, y + .12, z, .5, r * 1.15, .45, [.62, .62, .6], { look: 1, a: .7 }); F.ring(x, y + .18, z, .4, r * .85, .24, [1.6, 2.2, 3.6], { a: .7 }); F.chips(x, y + .1, z, 0, 1, 0, 24, [.2, .19, .17], { speed: 9, size: 1.4 }); F.puff(x, y + .1, z, 14, { s0: .6, s1: 3.2, speed: 5, area: .5, a: .5 }); F.mark(x, W.ground(x, z, y + .3, .5).y, z, 0, 1, 0, 3 + hi * 1.5, -.4, 45); F.light(v1.set(x, y + 1.6, z), 44, .2, [.65, .8, 1], 14); C.blast(v0.set(x, y + .5, z), r, TH.slam * k, { kind: 'slam', force: 14 }); smashAll(2.4, 'slam'); if (TW.Storm.pool(P.cpos)) F.splash(x, y, z, 2.6);
      Cam.shake(.6 + .25 * hi); Cam.punch(7 + 4 * hi); Cam.kick(-.08); TW.hitstop(.07); A('slam'); TW.haptic('boom'); TW.emit('noise', P.pos, 50, P); TW.emit('landed', 20, true); TW.emit('slam', r); if (P.hammer) P.earn(.05, 0);
    }
    function land(into, drop) { S.landT = 0; actor.endMove(/^jump/); if (S.slam > 0 && !S.slamDone) { S.slamDone = true; S.slamEnd = S.slam + .46; slam(drop); return; } var k = M.clamp(into / 9, .4, 1.8); actor.move(into > 12 ? 'hardLand' : 'land'); Cam.kick(-.018 * k); F.puff(P.pos.x, P.pos.y + .04, P.pos.z, 3 * k, { s0: .15, s1: .9 * k, a: .35 }); A('land', { vol: .4 + .3 * k }); TW.emit('landed', into, false); if (into > 17 && !P.god) P.hurt((into - 16) * 5, { kind: 'fall' }); }
    // ---------------------------------------------------------------- the belt
    function girdle() { P.beltT = TB.t; S.beltUp = 0; P.hp = Math.min(P.hpMax, P.hp + 40); act.burst.w = 0; F.ring(P.cpos.x, P.pos.y + .1, P.cpos.z, .4, 7, .5, [1.8, 1.4, .8], { a: .6 }); F.ring(P.cpos.x, P.cpos.y, P.cpos.z, .3, 4, .35, [2.4, 1.8, .9], { face: true, a: .5 }); F.chips(P.pos.x, P.pos.y + .1, P.pos.z, 0, 1, 0, 18, [.2, .19, .17], { speed: 6 }); F.puff(P.pos.x, P.pos.y + .1, P.pos.z, 10, { s1: 2.6, speed: 4 }); C.blast(P.cpos, 4, 20, { kind: 'slam', force: 11 }); Cam.shake(.6); Cam.punch(9); TW.slow(.4, .4); A('belt'); TW.haptic('boom'); TW.emit('beltOn'); }

    // ---------------------------------------------------------------- being hurt
    P.hurt = function (dmg, h) {
      h = h || {}; if (P.dead || P.god || P.safe > 0 && h.kind !== 'fall' && h.kind !== 'sea') return; dmg *= TW.diff().hurt * (P.beltT > 0 ? .5 : 1) * (S.whirl > .15 && h.kind === 'blow' ? .4 : 1); if (h.kind === 'blow') P.safe = .5; P.hp -= dmg; P.hurtT = 0; TW.R.hurt = Math.min(1, TW.R.hurt + dmg / 38); Cam.shake(Math.min(.45, dmg / 40));
      if (h.dir) { Cam.kick(-.01, 0, (h.dir.x * Cam.right.x + h.dir.z * Cam.right.z) * -.03); F.puff(P.cpos.x - h.dir.x * .3, P.cpos.y + .3, P.cpos.z - h.dir.z * .3, 3, { s0: .15, s1: .8, a: .35 }); actor.flinch(h.dir.x, h.dir.z, Math.min(1, .4 + dmg / 30)); if (dmg > 13 && P.beltT <= 0 && S.whirl <= .15 && S.slam <= 0) { S.stun = .28; S.blow = null; S.wind = 0; P.vel.addScaledVector(v0.copy(h.dir).setY(0), 5 + dmg * .08); actor.playFull('hit', { fade: .05, speed: 1.5 }); } } A('hurt', { vol: Math.min(1, .4 + dmg / 40), rate: M.rnd(.94, 1.06) }); TW.haptic('hurt', dmg / 26); TW.emit('hurt', dmg, h);
      if (P.hp <= 0) { if (P.noDown) { P.hp = 1; return; } P.hp = 0; P.dead = true; endWhirl(); S.blow = null; S.wind = S.bolt = S.slam = 0; if (P.hammer && P.hammer.st !== 'hand' && P.hammer.st !== 'away') P.hammer.call(); A('down'); TW.emit('playerDown'); }
    };
    P.revive = function () { P.dead = false; P.hp = P.hpMax; P.safe = 1.6; S.stun = 0; S.air = false; S.fall = 0; if (P.hammer) P.hammer.n = Math.max(1, P.hammer.n); };
    P.knock = function (v, stun) { endWhirl(); S.air = true; S.fall = v.y; P.vel.set(v.x, 0, v.z); S.y0 = P.pos.y; S.stun = Math.max(S.stun, stun || .5); S.blow = null; S.wind = S.bolt = S.slam = 0; actor.move('jumpUp'); };
    P.stopAll = function () { endWhirl(); S.blow = null; S.wind = S.bolt = S.slam = S.dodge = S.draw = 0; S.fightT = 0; };

    // ================================================================ drawn
    var tip = new V3(), swing = null, breath = 0;
    P.draw = function (al, dt) {
      var pos = actor.root.position; pos.lerpVectors(P.pp, P.pos, al); if (P.lift) pos.y += P.lift; var gy = pos.y; P.cpos.set(pos.x, gy + 1, pos.z); var b4 = bodyYaw; bodyYaw = M.dampAngle(bodyYaw, P.yaw, 30, dt); actor.root.rotation.y = bodyYaw; var tr = dt > 0 ? M.wrap(bodyYaw - b4) / dt : 0, sp = P.spd, mv = sp > .25 ? Math.atan2(P.v.x, P.v.z) : bodyYaw, fight = S.fightT > 0 || S.wind > 0 || S.whirl > 0, fl = flyer();
      actor.airborne = S.air || P.noFeet || S.slam > 0; actor.drive({ speed: S.air || P.seat ? 0 : sp, dir: M.wrap(mv - bodyYaw), strafe: fight ? 1 : 0, ready: 0, stealth: P.sneak ? 1 : 0, sprint: S.sprint ? 1 : 0, turnRate: tr, accel: 0 });
      var mov = sp > .9 || S.air, m = mov ? UPPER : null, pose = P.pose; show('heavy', pose || S.sprint ? 0 : P.armName === 'hammer' && P.home() ? .13 : 0, 5, UPPER);
      show('throwWind', S.wind > 0 ? M.lerp(.8, 1, S.draw) : 0, S.wind > 0 ? 17 : 26, m); show('throwOut', S.rel < .16 ? 1 : S.rel < .30 ? .55 : 0, S.rel < .16 ? 40 : 9, m); show('call', !P.home() && fl && fl.o.keep && (fl.st === 'shake' || fl.st === 'back') ? 1 : 0, 24, m); show('caught', S.rec < .05 ? 1 : 0, S.rec < .05 ? 60 : 6.5, m);
      show('whirl', S.whirl > 0 ? 1 : 0, 14, m); show('storm', S.bolt > 0 && S.bolt < .42 ? 1 : 0, S.bolt < .22 ? 18 : 8, m); show('slamUp', S.slam > 0 && !S.slamDone ? 1 : 0, 13, null); show('slamDown', S.slamDone && S.slam > 0 && S.slam < S.slamEnd - .16 ? 1 : 0, S.slam > 0 ? 34 : 9, null); show('burst', S.beltUp < .55 ? 1 : 0, S.beltUp < .55 ? 16 : 6, m); show('slump', P.dead || pose === 'slump' ? 1 : 0, 3);
      ['kneel', 'stand', 'lift', 'haulA', 'haulB', 'rowF', 'rowB', 'sit', 'eat', 'drive', 'stagger', 'pinned'].forEach(function (n) { var w = pose === n ? 1 : P.poseW && P.poseW[n] || 0; show(n, w, P.poseRate || 4, P.poseUpper ? UPPER : null); });
      actor.aimW = S.blow || S.slam > 0 || pose ? .2 : S.rec < .3 ? .5 : 1; var ay = M.wrap((P.lookYaw != null ? P.lookYaw : Cam.yaw) - bodyYaw); actor.setAim(M.clamp(Cam.pitch * (fight ? .9 : .45), -.6, .6), M.clamp(ay, -.8, .8) * (fight ? 1 : .45) * (Math.abs(ay) > 2.2 ? 0 : 1)); arm(dt, fl); actor.fists = P.home() && P.armName !== 'fists' ? null : { l: S.blow ? 1 : .35, r: S.blow ? 1 : .25 }; actor.update(dt); if (P.hammer) P.hammer.draw(al, dt); if (P.axe) P.axe.draw(al, dt); effects(dt, gy); mode(dt); if (!P.noShadow) F.blob(pos.x, gy, pos.z, 1.15);
    };
    function arm(dt, fl) { // the hand goes out to meet it: along the line it will come in by
      actor.handAt = hands; var h = hands.r, w = fl && fl.o.keep && (fl.st === 'back' || fl.st === 'shake') ? 1 : 0; if (P.handWant) { P.handWant(hands, dt); return; } h.w = w ? M.damp(h.w, .85, 26, dt) : M.damp(h.w, 0, 30, dt); hands.l.w = M.damp(hands.l.w, 0, 14, dt); if (h.w < .01) { h.w = 0; return; } if (w) { actor.bones.upperarm_r.getWorldPosition(v0); v1.subVectors(fl.p, v0); if (v1.lengthSq() < .5) return; v1.normalize(); var f = v2.set(Math.sin(bodyYaw), 0, Math.cos(bodyYaw)), d = v1.dot(f); if (d < .1) { v1.addScaledVector(f, .1 - d + .35).normalize(); } h.p.copy(v0).addScaledVector(v1, .60); h.qw = 0; }
    }
    function effects(dt, gy) {
      if (S.whirl > 0) { // round it goes, dipping a little in front
        var spd = M.lerp(9, 27, M.sat(S.whirl / .35)), n = 4, me = P.hammer.mesh, r = M.lerp(.9, 1.75, M.sat(S.whirl / .3)); P.hand(v0); for (var i = 0; i < n; i++) { S.wa += spd * dt / n; wp.set(P.cpos.x + Math.sin(S.wa) * r, P.cpos.y + .52 + .16 * Math.sin(S.wa - bodyYaw + 2), P.cpos.z + Math.cos(S.wa) * r); if (dt > 0) wtr.add(wp.x, wp.y, wp.z, 1); } v1.subVectors(wp, v0).normalize(); q0.setFromUnitVectors(v2.set(0, 0, 1), v1); me.visible = true; me.quaternion.copy(q0); me.position.copy(wp).addScaledVector(v1, -.30); v2.copy(me.position).addScaledVector(v1, -.14); F.line(v0, v2, .018, [.10, .07, .045], 1, 2); P.hammer.p.copy(wp); P.hammer.pp.copy(wp); F.ring(P.cpos.x, P.cpos.y + .5, P.cpos.z, r + .1, r + .25, .05, [.35, .45, .62], { a: .22 }); if (Math.random() < dt * 14) F.arcs(wp.x, wp.y, wp.z, .5, 1); if (Math.random() < dt * 26) F.puff(P.pos.x + M.rnd(-1.6, 1.6), gy + .05, P.pos.z + M.rnd(-1.6, 1.6), 1, { s0: .15, s1: .9, a: .22, speed: 1.4 }); }
      // the blow leaves a line in the air
      var held = actor.held, hot = S.blow && S.blow.t > S.blow.at - .11 && S.blow.t < S.blow.at + .10; if (hot && held && held.userData.tip) { if (!swing) swing = F.trail({ col: P.armName === 'hammer' ? S.blow.b.hot ? [1.6, 2.6, 5] : [.7, .82, 1] : [.5, .5, .48], w: P.armName === 'hammer' ? .34 : .14, life: .16, n: 24, look: 0, a: .5, gap: .001 }); held.updateMatrixWorld(true); held.userData.tip.getWorldPosition(tip); swing.add(tip.x, tip.y, tip.z, 1); } else if (swing) { swing.end(); swing = null; }
      if (P.hammer && P.hammer.n >= 1 && P.home() && P.armName === 'hammer' && Math.random() < dt * 1.3 * P.hammer.n && held) { held.userData.muzzle.getWorldPosition(tip); F.arcs(tip.x, tip.y, tip.z, .34, 1); }
      if (S.wind > 0 && S.draw >= 1 && held && held.userData.tip && Math.random() < dt * 20) { held.userData.tip.getWorldPosition(tip); F.arcs(tip.x, tip.y, tip.z, .3, 1); }
      if (P.beltT > 0) { if (Math.random() < dt * 30) F.p({ x: P.pos.x + M.rnd(-1.3, 1.3), y: gy + .05, z: P.pos.z + M.rnd(-1.3, 1.3), vx: 0, vy: M.rnd(1, 3), vz: 0, life: M.rnd(.3, .7), s0: M.rnd(.04, .1), s1: .03, r: .2, g: .18, b: .16, grav: -1, tile: F.TILE.CHIP, look: 3, spin: 6 }); if (Math.random() < dt * 12) F.glow(P.cpos.x, P.cpos.y - .02, P.cpos.z, .7, [.5, .36, .14], .12); }
      if (S.sprint && !S.air) { S.dust -= dt; if (S.dust < 0) { S.dust = .16; if (P.floor !== 'wood') F.puff(P.pos.x, gy + .04, P.pos.z, 1, { s0: .12, s1: .7, a: .22, speed: .8 }); } }
    }
    function mode(dt) {
      if (!P.camMode) Cam.mode = S.wind > .13 ? 'aim' : S.whirl > 0 ? 'whirl' : S.slam > 0 ? 'slam' : S.bolt > 0 ? 'bolt' : S.sprint ? 'run' : S.fightT > 0 || G.foes.some(near) ? 'fight' : 'hero'; else Cam.mode = P.camMode; Cam.look = S.wind > .13 ? .7 : 1; TW.R.speed = M.damp(TW.R.speed, S.sprint ? .12 : 0, 5, dt); P.fast = M.damp(P.fast, S.sprint ? .25 : 0, 5, dt); TW.R.charge = M.damp(TW.R.charge || 0, P.beltT > 0 ? .5 : 0, 5, dt);
    }
    function near(f) { return f.alive && !f.ghost && f.c.distanceTo(P.cpos) < 15; }
    actor.onStep = function (s, at) { var sf = P.floor || 'dirt'; TW.emit('step', sf, P.spd, at); AT('step_' + (/wood|plank/.test(sf) ? 'wood' : /stone|rock/.test(sf) ? 'stone' : /snow|ice/.test(sf) ? 'snow' : /sand|pebble/.test(sf) ? 'shingle' : /water/.test(sf) ? 'water' : 'earth'), at, { vol: M.clamp(.16 + P.spd * .06, .1, .6), rate: M.rnd(.92, 1.08) }); if (P.spd > 5) Cam.kick(-.0028, (s === 'l' ? 1 : -1) * .0016, 0); };
    P.dispose = function () { endWhirl(); if (P.hammer) P.hammer.dispose(); if (P.axe) P.axe.dispose(); actor.dispose(); };
    return P;
  };
  TW.Hero.ARMS = ARMS;
})();
