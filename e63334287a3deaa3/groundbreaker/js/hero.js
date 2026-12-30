/*
 * Rafa (GB.Hero): one body with a velocity and a lot of it.
 *
 *   ground  runs                  air   hangs where he is, facing where you look; stops slowly
 *   leap    thrown, not flying    fly   goes where you look, but his way only follows his nose, and every hard turn is paid for in speed
 *   chase   after somebody he has just sent through a building       drop  C held: falls like what he weighs (from high enough, a slam)
 *   dash    a dodge               stun  he is the one going through the building        down  on the floor; hold on, and he gets up
 *
 * The simulation (step, 60 Hz) knows positions, speeds and timers. How it looks (draw) is worked out from those: springs for the lean, the
 * lag of the legs, the bank, and which authored pose shows (poses.js). P.can says which powers have come: they come late (chapters).
 */
(function () {
  'use strict';
  var T = THREE, M = GB.M, G = GB.G, W = GB.W, F = GB.FX, Cam = GB.Cam, C = GB.Combat, B = GB.Bits, V3 = T.Vector3, Q4 = T.Quaternion, H = GB.TUNING.hero, FT = GB.TUNING.foot;
  var UP = new V3(0, 1, 0), AX = new V3(1, 0, 0), AZ = new V3(0, 0, 1), v0 = new V3(), v1 = new V3(), v2 = new V3(), v3 = new V3(), q0 = new Q4(), q1 = new Q4(), q2 = new Q4(), HIP = .95;
  var A = function () { return GB.Audio || { play: function () {}, at: function () {}, loop: function () { return { set: function () {}, stop: function () {} }; } }; };
  // how he stands about: a big man with time, his weight moved seldom and slowly; and with somebody to fight near, low, side on and both fists up (js/stand.js says what each is)
  var DUST = { clip: 'brush1', t: .8, speed: 1.35 };   // (from where the hand starts to move: before that the clip only stands)
  var WAY = { stand: { pose: 'standRafa', full: .92, base: 'idle', habits: ['brush1', 'neck', 'look'], wait: [6, 11], air: [4.6, .06], side: .06, keep: [3, 6.5], go: 1.35, bob: .014, tilt: .07, look: [.46, .18], every: [1.6, 4], held: [1.3, 2.8], quick: .7,
    guard: { pose: 'guardRafa', full: .95, air: [2.4, .055], side: .05, keep: [.9, 2.2], go: .55, bob: .018 } } };
  var ALL = { leap: true, fly: true, boost: true, punch: true, hay: true, chase: true, grab: true, clap: true, slam: true, dodge: true };

  GB.Hero = function (o) {
    o = o || {}; var actor = GB.Chars.spawn('rafa', {}); actor.isPlayer = true; actor.noHabits = true; GB.R.scene.add(actor.root); actor.fists = { l: 0, r: 0 };
    actor.stand = GB.Stand(actor, WAY);   // (before the layers below: they go over it)
    var P = { kind: 'rafa', actor: actor, pos: new V3(), pp: new V3(), vel: new V3(), cpos: new V3(), c: null, v: new V3(), dir: new V3(0, 0, 1), spd: 0, mode: 'ground', yaw: 0, hp: H.hp, hpMax: H.hp, hitR: .55, radius: H.radius, bank: 0, fast: 0, height: 0, dead: false, frozen: false, safe: 0, lagK: .022, mid: HIP,
      can: Object.assign({}, o.can || ALL), skill: o.skill == null ? 1 : o.skill, str: 1, tear: o.tear || 0, hurtMark: 0, rises: 0, risesLeft: 4, held: null, riseK: 0, clapT: 0, dodgeT: 0, hurtT: 9, combo: 0, broken: 0 }; P.c = P.cpos;
    var CATCH = .75, gust = GB.Poses.gust, S = P.S = { dropT: 0, dropG: 9, knockT: 0, catchT: 0, coil: -1, atk: null, hay: -1, fireT: 0, lift: 0, stun: 0, dash: 0, dashD: new V3(), dashS: 0, chase: null, chaseT: 0, hard: 0, soft: 9, turn: 0, boomed: false, furrow: 0, bob: Math.random() * 9, slamV: 0, launchT: 0, fallT: 0, last: null, lastT: 9, chain: 0, combT: 9, buf: 0, jumpB: 0, dodgeB: 0, wob: Math.random() * 9, wind: Math.random() * 9, nose: 0, throwT: 9, upT: 9, air: 0, push: 0, ran: 0, jv: 0, hop: false };
    var acc = new V3(), pv = new V3(), sx = { x: 0, v: 0 }, sz = { x: 0, v: 0 }, sb = { x: 0, v: 0 }, sl = { x: 0, v: 0 }, sn = { x: 0, v: 0 }, flyK = 0, boostK = 0, brakeK = 0, haltK = 0, digK = 0, riseK = 0, overK = 0, rearK = 0, bodyYaw = 0, rollA = 0, knockA = 0, tilt = new Q4(), PO = GB.Poses.P, AN = GB.Anim;
    var hands = actor.handAt = { l: { p: new V3(), w: 0, q: new Q4(), qw: 0, pole: new V3() }, r: { p: new V3(), w: 0, q: new Q4(), qw: 0, pole: new V3() } };

    var ARM = /arm|hand|clav|thumb|index|middle|ring|pinky/, ARMS = AN.mask(function (n) { return ARM.test(n) ? 1 : 0; }), REST = AN.mask(function (n) { return ARM.test(n) ? 0 : 1; }), LEG = /pelvis|thigh|calf|foot|ball/, LEGS = AN.mask(function (n) { return LEG.test(n) ? 1 : 0; }), TOP = AN.mask(function (n) { return LEG.test(n) ? 0 : 1; });

    // ---------------------------------------------------------------- his face, and the crack in his suit: it lights up with whatever he is putting into it
    var blinkT = 2, hotK = 0, frownK = 0, gritK = 0, mouthK = 0, talkT = 0;
    function face1(u, dt, down, fly, knock) {
      if (!u.uHot) return; blinkT -= dt; if (blinkT < -.13) blinkT = M.rnd(1.6, 5); var hay = S.hay >= 0 ? M.sat(S.hay / H.hayT) : 0, coil = S.coil > 0 ? M.sat(S.coil / H.leapT) : 0, load = P.pose === 'haul' || P.pose === 'bear' || P.pose === 'hoist' || P.pose === 'hug' ? 1 : 0, talk = GB.speaker === 'rafa';
      hotK = M.damp(hotK, Math.max(hay, coil * .8, S.chase ? 1 : 0, S.atk && S.atk.kind === 'hay' ? 1 : 0, P.mode === 'drop' ? .8 : 0, load * (.55 + .25 * Math.sin(G.time * 9)), P.mode === 'fly' ? M.smooth(M.inv(H.cruise, H.boost, P.spd)) * .8 : 0, down ? P.riseK || 0 : 0, S.upT < 1.2 ? 1 - S.upT / 1.2 : 0), hay || S.chase ? 14 : 5, dt); u.uHot.value = hotK;
      gritK = M.damp(gritK, knock || P.hurtT < .3 || hay > .15 || load || S.atk || coil > .4 ? 1 : 0, 14, dt); frownK = M.damp(frownK, gritK > .3 || S.chase || G.foes.length && P.can.punch ? 1 : fly ? .45 : down ? .3 : -.1, 8, dt);
      talkT += dt; mouthK = M.damp(mouthK, talk ? .25 + .75 * Math.abs(Math.sin(talkT * 9.1) * Math.sin(talkT * 5.3 + 1)) : 0, 22, dt);
      u.uBlink.value = down && !(P.riseK > .1) ? 1 : blinkT < 0 ? 1 - Math.abs(blinkT + .065) / .065 : 0; u.uGrit.value = talk ? 0 : gritK; u.uFrown.value = frownK; u.uMouth.value = mouthK;
    }

    // ---------------------------------------------------------------- how he is held in the air, mixed by hand
    // flying is never one held shape: the wind works the legs and the rest of him at different times, the chest leads a turn, and the legs come round after it
    // hanging still: a gust carries him from one end (hoverB) through the middle (hover) to the other (hoverC); the back, each arm and the legs have a gust of their own, so when one has got there and rests another is on its way
    function hang(T1, g, mask) { var w = M.clamp((g - .5) * 2.1, -1, 1); AN.mix(T1, w < 0 ? PO.hoverB : PO.hoverC, Math.abs(w), mask); }
    function hanging(T1) { var K = GB.Chars.MASK; AN.copy(T1, PO.hover); hang(T1, gust(S.bob, .62, .6), K.trunk); hang(T1, gust(S.bob + 23, .8, .6), K.armL); hang(T1, gust(S.bob + 47, .7, .6), K.armR); hang(T1, gust(S.bob + 3, .66, .6), LEGS); }
    // the wind has the back, each arm and the legs on clocks of their own, and every gust goes nearly all the way: half a gust in all of them at once looks like none
    function swept(T1, to, k, at, n) { var K = GB.Chars.MASK; AN.mix(T1, to, k * gust(at, n, .6), K.trunk); AN.mix(T1, to, k * gust(at + 23, n * 1.25, .6), K.armL); AN.mix(T1, to, k * gust(at + 47, n * .9, .6), K.armR); AN.mix(T1, to, k * gust(at + 11, n * 1.1, .6), LEGS); }
    function blown(T1, to, k, n) { swept(T1, to, k, S.wind, n); }
    function flying(T1) {
      var k = flyK * (1 - boostK), b = flyK * boostK, t = M.clamp(sb.x / .8, -1, 1), l = M.clamp(sl.x / .8, -1, 1), n = M.clamp(sn.x, -1, 1), s = flyK * (1 - .3 * boostK);
      blown(T1, PO.cruiseB, k, 1.15);
      if (b > .01) blown(T1, PO.boostB, b, 1.35);
      if (Math.abs(n) > .01) AN.mix(T1, n > 0 ? PO.flyUp : PO.flyDn, Math.abs(n) * s);
      if (Math.abs(t) > .01) AN.mix(T1, t < 0 ? PO.flyL : PO.flyR, Math.abs(t) * s, TOP); if (Math.abs(l) > .01) AN.mix(T1, l < 0 ? PO.flyL : PO.flyR, Math.abs(l) * s, LEGS);
      // a turn or a climb is a pose of its own and would hide the wind: some of it goes on top again
      var o = Math.max(Math.abs(t), Math.abs(l), Math.abs(n)); if (o > .01) blown(T1, b > k ? PO.boostB : PO.cruiseB, .5 * o * s, 1.7);
    }
    var airL = actor.layer('air', { rate: 5, smooth: false, pose: function (T1) {
      hanging(T1); var fx = M.clamp(sz.x, -1, 1), sd = M.clamp(sx.x, -1, 1), n = 1 - flyK, bad = 1 - P.skill;
      if (fx > .01) AN.mix(T1, PO.lagF, fx * n); else if (fx < -.01) AN.mix(T1, PO.lagB, -fx * n); if (sd > .01) AN.mix(T1, PO.lagR, sd * .8 * n); else if (sd < -.01) AN.mix(T1, PO.lagL, -sd * .8 * n);
      if (riseK > .01) { if (P.can.fly) { AN.mix(T1, PO.climbA, riseK * n); swept(T1, PO.climbB, riseK * n, S.bob, 1.35); } else AN.mix(T1, PO.rise, riseK * n); AN.mix(T1, PO.leap, riseK * n * (P.can.fly ? M.sat((P.v.y - 18) / 14) : 1)); } if (flyK > .01) { AN.mix(T1, PO.cruise, flyK); if (boostK > .01) AN.mix(T1, PO.boost, boostK * flyK); flying(T1); }
      if (bad > .02) { AN.mix(T1, PO.flailA, bad * .9 * M.sat(P.v.length() / 14)); AN.mix(T1, PO.flailB, bad * M.sat(P.v.length() / 14) * M.smooth(gust(S.bob, 2.6))); } if (brakeK > .01) { AN.mix(T1, PO.brake, brakeK); AN.mix(T1, PO.brakeB, brakeK * M.sat(overK + (1 - overK) * .6 * gust(S.wind, 3)), TOP); AN.mix(T1, PO.brakeB, brakeK * M.sat(M.smooth(overK) + (1 - overK) * .5 * gust(S.wind + 3, 2.6)), LEGS); } if (haltK > .01) { var hw = M.smooth(haltK * 1.5), hs = P.v.length(); AN.mix(T1, PO.brakeC, hw * M.smooth((27 - hs) / 13), TOP); AN.mix(T1, PO.brakeC, hw * M.smooth((22 - hs) / 13), LEGS); AN.mix(T1, PO.brakeD, hw * M.smooth((9.5 - hs) / 7), TOP); AN.mix(T1, PO.brakeD, hw * M.smooth((7.5 - hs) / 6), LEGS); } if (digK > .01) { AN.mix(T1, PO.lagF, digK); AN.mix(T1, PO.airGuard, digK * .7, ARMS); } if (S.push > 0) AN.mix(T1, PO.push, M.smooth(S.push / .2)); } });
    var coilK = 0, hayK = 0;
    var act = {}; ['land3', 'crouchUp', 'coil', 'hayWind', 'slamUp', 'slamFall', 'slamDown', 'hoist', 'cradle', 'knock', 'brake', 'bear', 'sit'].forEach(function (n) { act[n] = actor.layer(n, { pose: PO[n], rate: 7 }); });
    // winding up the big one on his feet: a captured stance, one leg well back and the fist drawn in, sinking as he goes on holding it
    act.hayWind.pose = function (T1) { if (S.hay >= 0) hayK = M.sat(S.hay / H.hayT); if (!P.grounded()) { AN.copy(T1, PO.hayWind); AN.mix(T1, PO.hayAir, M.smooth(hayK * 1.1) * (.5 + .5 * gust(S.bob + 7, 3.6, .5))); return; } { AN.sample(AN.clips.lunge, .02, T1); AN.mix(T1, PO.hayWind, .72, ARMS); AN.mix(T1, PO.coil, .16 * hayK, REST); } AN.mix(T1, PO.hayLoad, M.smooth(hayK * 1.2) * (.42 + .4 * gust(S.bob, 4, .5)), TOP); };
    // the big leap: a quick dip, down into the crouch, and lower the longer it is held, with the strain never letting him settle
    act.coil.pose = function (T1) { if (S.coil >= 0) coilK = M.sat(S.coil / H.leapT); else if (S.launchT > 0) coilK = .5; var k = coilK; AN.copy(T1, PO.coilA); AN.mix(T1, PO.coil, M.smooth(k * 2.4)); AN.mix(T1, PO.coilD, M.smooth((k - .3) / .7)); var e = M.smooth((k - .25) * 2.5); AN.mix(T1, PO.coilE, e * gust(S.bob + 5, 4.2, .5), TOP); AN.mix(T1, PO.coilE, e * gust(S.bob + 9, 3.4, .5), LEGS); };
    // diving at the street: he curls up, throws himself open with both fists back over his head, the wind works at him, and he braces just before he hits
    act.slamFall.pose = function (T1) { var o = M.smooth(S.dropT / .24); AN.copy(T1, PO.tuck); AN.mix(T1, PO.slamFall, o); AN.mix(T1, PO.slamFallB, gust(S.dropT, 3.4) * o); AN.mix(T1, PO.slamDown, .5 * M.smooth(1 - S.dropG / .2)); };
    // knocked away: thrown about by it, never one shape; and then he folds up, swings his feet under him and opens out again
    act.knock.pose = function (T1) { AN.copy(T1, PO.knock); AN.mix(T1, PO.knockB, M.smooth(gust(S.knockT, 4.2)) * M.sat(S.knockT * 5)); };
    var catchL = actor.layer('catch', { rate: 12, pose: function (T1) { var k = 1 - S.catchT / CATCH; AN.copy(T1, PO.knock); AN.mix(T1, PO.tuck, M.smooth(k / .7)); AN.mix(T1, PO.brake, M.smooth((k - .55) / .45)); } });
    // a small jump: the shape goes with how far along its arc he is, laid over the capture inside the move (moves are drawn after the layers): all of him from standing, only the arms at a run
    // the big one on the ground does not stop where it lands: the fist goes on through and across him and the chest turns after it, then the legs push him
    // back up with the arms coming home last. x: seconds since it landed
    actor.thru = function (T1, kind, x) { AN.mix(T1, PO.hayThru, M.smooth((x - .015) / .12), ARMS); AN.mix(T1, PO.hayThru, M.smooth((x - .03) / .15), REST); AN.mix(T1, PO.hayUp, M.smooth((x - .19) / .24), REST); AN.mix(T1, PO.hayUp, M.smooth((x - .24) / .26), ARMS); };
    actor.jumpShape = function (T1, clip, u) { var n = clip === 'hop' ? 'hop' : 'run'; AN.copy(T1, PO[n + 'Rise']); AN.mix(T1, PO[n + 'Top'], M.smooth((u - .12) / .34)); AN.mix(T1, PO[n + 'Down'], M.smooth((u - .56) / .32)); return n === 'hop' ? undefined : ARMS; };
    // down, and the way up: one layer that goes through its four poses as he holds on
    var upL = actor.layer('up', { rate: 9, pose: function (T1) { var k = P.riseK * 3; AN.copy(T1, PO.flat); AN.mix(T1, PO.fours, M.smooth(k)); AN.mix(T1, PO.knee, M.smooth(k - 1)); AN.mix(T1, PO.crouchUp, M.smooth(k - 2)); } });
    // a blow in the air: wind-up (slowing as it goes back), then the hips and back turn in first and the arm comes after them, the
    // whole of it carries on past the mark, and he comes back to a guard. On his feet it is a captured one (swing)
    var TB = AN.pose(), stand = function (T1) { AN.sample(AN.clips.lunge, .02, TB); AN.mix(T1, TB, 1, LEGS); };   // the captured stance under a pose made for the air
    var hitL = actor.layer('hit', { rate: 16, way: {}, pose: function (T1) {
      var a = S.show; if (!a) return; var w = PO[a.a], h = PO[a.b], x = a.t - a.tw; if (x < 0) { AN.copy(T1, w); if (a.legs) stand(T1); return; }
      GB.Poses.strike(T1, w, h, x / a.ts, x - a.ts, a.past, a.arm); if (a.out && x > a.ts) AN.mix(T1, PO[a.out], M.smooth((x - a.ts) / .36));   // `out`: where the blow goes on to, so that nothing holds still
      if (a.legs) stand(T1); if (a.t > a.end - .06 && !a.legs) AN.mix(T1, PO.airGuard, .85 * M.smooth((a.t - a.end + .06) / .22)); } });
    function blow(a, b, tw, ts, hold) { actor.cut(hitL, tw > 5 ? .26 /* held up for a chase: there is time to raise it */ : Math.max(.07, Math.min(.16, tw + (ts || .07)))); S.show = { a: a, b: b, t: 0, tw: tw, ts: ts || .07, end: tw + (ts || .07) + (hold == null ? .2 : hold), past: /hay|end|up/i.test(b) ? .22 : .14, on: true }; hitL.to = 1; hitL.rate = tw > 5 ? 5.5 : tw > .1 ? 12 : 22; }
    // a blow with his feet on the ground. It waits, wound up, while he crosses to whoever it is for
    function swing(n) { if (S.show) S.show.on = false; hitL.to = 0; hitL.rate = 14; S.mv = actor.move(n); if (S.mv) S.mv.at = S.mv.def.hit[0] + .02; }
    function show(n, w, rate) { var l = act[n]; l.to = w; if (rate) l.rate = rate; }

    // ================================================================ the simulation
    P.place = function (x, y, z, yaw) { P.pos.set(x, y, z); P.pp.copy(P.pos); P.vel.set(0, 0, 0); P.v.set(0, 0, 0); P.cpos.set(x, y + HIP, z); P.yaw = bodyYaw = yaw || 0; P.dir.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); P.spd = 0; var g = W.floor(x, y + .5, z); P.mode = y - g.y < .3 && !g.water ? 'ground' : 'air'; if (P.mode === 'ground') P.pos.y = P.pp.y = g.y; S.hop = false; S.hard = S.stun = S.dash = 0; S.atk = S.chase = null; S.coil = S.hay = -1; pv.set(0, 0, 0); actor._fresh = 3; airL.w = P.mode === 'ground' ? 0 : 1; actor.root.position.copy(P.pos); sx.x = sz.x = sb.x = 0; flyK = boostK = brakeK = 0; };
    var fl = {}, wish = new V3(), mid = new V3(), mv = { r: H.radius, breakV: H.breakV, br: 1.25, cost: 2.3, float: .6 };
    P.grounded = function () { return P.mode === 'ground'; };
    function setMode(m) { if (P.mode === m) return; var was = P.mode; P.mode = m; if (m !== 'air') S.hop = false; if (m === 'fly') { P.dir.copy(P.vel.lengthSq() > 144 ? v0.copy(P.vel).normalize() : Cam.fwd); P.spd = Math.max(P.vel.length(), 14); S.boomed = false; S.flyT = 0; } if (m === 'ground') { S.coy = .12; } S.air = 0; GB.emit('heroMode', m, was); }
    P.setMode = setMode;
    function go(dt, br) { mid.copy(P.pos); mid.y += HIP; mv.breakV = P.noBreak ? 0 : S.knock ? H.knockV : H.breakV; mv.cost = S.knock ? 1.6 : 2.3; mv.br = br || 1.25; var R = C.move(mid, P.vel, dt, mv); P.pos.copy(mid); P.pos.y -= HIP; if (R.n) smashed(R.n); return R; }
    function smashed(n) { P.broken += n; Cam.shake(.10 + .03 * n); GB.haptic('hit', .6); GB.R.speed *= .6; A().at('wall', P.cpos, { vol: Math.min(1, .5 + n * .1), k: 3 }); GB.emit('smashed', n, P.cpos); }
    function stick(dt) { var g = W.ground(P.pos.x, P.pos.z, P.pos.y, .5); if (P.pos.y - g.y > .55) { setMode(P.can.fly ? 'air' : 'leap'); P.vel.y = Math.min(0, P.vel.y); } else P.pos.y = P.pos.y < g.y ? M.damp(P.pos.y, g.y, 22, dt) : Math.max(g.y, P.pos.y - 9 * dt); P.height = 0; if (GB.Water && GB.Water.on && P.pos.y < GB.Water.level - .2) { setMode('air'); P.vel.y = 7; } }

    function crack(k) { // the ground pays for the take-off
      var p = P.pos, g = W.floor(p.x, p.y + .4, p.z, fl); if (p.y - g.y > 2.5) { F.ring(P.cpos.x, P.cpos.y, P.cpos.z, .5, 3 + 7 * k, .3, [.95, .96, 1], { n: v0.copy(P.vel).normalize(), a: .5 }); return; } if (g.water) { F.splash(p.x, g.y, p.z, 1 + 2 * k); return; }
      C.impact(v1.copy(p), 0, 1, 0, .08 + .62 * k); B.shove(p, 4 + 9 * k, .35 + .4 * k); if (g.box && g.box.bld && k > .6) GB.City.hit(v1.copy(p).setY(p.y - 1), 2.2, null, { speed: 9 }); A().play(k > .4 ? 'leapL' : 'leapS', { vol: .6 + .4 * k }); Cam.kick(-.05 * k); Cam.punch(9 * k); GB.haptic('boom', k);
    }
    // knees and hips take it: standing, the captured end of a jump; still moving, a dip and an arm out while the legs go straight on
    function land1(into) { if (P.pose || P.held || P.carry) return; var k = M.clamp(.2 + into / 15, .45, 1), mv = Math.hypot(P.vel.x, P.vel.z) > 2.2; actor.move(mv ? 'absorbRun' : 'absorb', { w: mv ? .8 * k : k, speed: M.lerp(1.7, 1, k) }); actor.move('land', { w: mv ? k : .5 * k, stack: true }); }
    function touchdown(into) {
      var p = P.pos, g = W.floor(p.x, p.y + .7, p.z, fl), was = P.mode; if (g.water) { F.splash(p.x, g.y, p.z, M.clamp(into / 14, .5, 4)); P.vel.y = Math.max(P.vel.y, 3); return; } var slam = was === 'drop' && P.can.slam && into > 32; setMode('ground'); p.y = g.y; S.soft = 0; P.vel.y = 0;
      if (into < 17) { land1(into); P.vel.multiplyScalar(.7); F.puff(p.x, p.y + .05, p.z, 3, { s0: .3, s1: 1.2, speed: 1.6 }); A().play('landS'); Cam.kick(-.02); return; }
      var k = M.sat((into - 12) / 60); P.vel.multiplyScalar(slam ? 0 : .3); S.hard = slam ? .62 : .22 + .3 * k; S.dust = S.hard > .3; if (S.dust) { actor.next = DUST; actor._ovs.forEach(function (o) { o.to = 0; }); } S.hardP = slam ? 'slamDown' : 'land3'; C.impact(v1.copy(p), 0, 1, 0, slam ? .4 + .6 * k : k * .8); Cam.kick(-.10, 0, .02); Cam.shake(.3 + .5 * k); GB.haptic('land'); GB.hitstop(slam ? .09 : .03);
      if (slam) { var r = H.slamR * (.65 + .6 * k); C.blast(v1.copy(p).setY(p.y + .5), r, H.slam * P.str * (.6 + .6 * k), { kind: 'slam', force: 34 + 26 * k }); B.shove(p, r + 4, .6 + .5 * k); GB.City.hit(v1.copy(p).setY(p.y + 1), 2 + 3.5 * k, null, { speed: 12 }); A().play('slam'); Cam.punch(9); } else if (k > .5) { B.shove(p, 8, .5); if (g.box && g.box.bld) GB.City.hit(v1.copy(p).setY(p.y - 1), 2.2, null, { speed: 8 }); }
      GB.emit('landed', into, slam);
    }
    function bump(R) { // flat into something that did not break
      if (R.sea || R.into < 6) return; v2.set(R.x, R.y, R.z); if (R.into > 24) { C.impact(mid, R.x, R.y, R.z, M.sat(R.into / 90)); P.vel.addScaledVector(v2, 7); P.vel.y += 2; if (P.mode === 'fly') { setMode('air'); } S.stun = .35 + .3 * M.sat(R.into / 80); S.stunFree = .3; P.spd = 0; GB.haptic('boom', .8); GB.emit('bonk', R.into); } else if (P.mode === 'fly') { var into = -P.dir.dot(v2); if (into > 0) { P.dir.addScaledVector(v2, into + .05).normalize(); P.spd *= 1 - Math.min(.5, into) * .4; } if (Math.random() < .3) F.puff(P.cpos.x, P.cpos.y, P.cpos.z, 1, { s0: .3, s1: 1.4 }); }
    }

    P.step = function (dt) {
      var In = GB.In, ctl = !P.frozen && !P.dead && S.stun <= 0 && P.mode !== 'down', mx = ctl ? In.move.x : 0, my = ctl ? In.move.y : 0, on = function (a) { return ctl && In.down(a); }, hit = function (a) { return ctl && In.pressed(a); }, AU = P.auto; if (AU) { mx = AU.x || 0; my = AU.y || 0; on = function (a) { return !!AU[a]; }; hit = function (a) { var k = AU['_' + a]; AU['_' + a] = false; return !!k; }; }
      P.pp.copy(P.pos); var cy = Cam.yaw, sn = Math.sin(cy), cs = Math.cos(cy), wl; wish.set(sn * my - cs * mx, 0, cs * my + sn * mx); S.wl = wl = wish.length();
      P.clapT -= dt; P.dodgeT -= dt; P.hurtT += dt; P.safe -= dt; S.soft += dt; S.bob += dt; S.wob += dt; S.lift -= dt; S.lastT += dt; S.combT += dt; S.throwT += dt; S.upT += dt; S.air += dt; S.push -= dt; if (S.hard > 0) S.hard -= dt; if (S.stun > 0) S.stun -= dt; if (S.combT > .9) P.combo = 0; if (S.show) { S.show.t += dt; if (S.show.on && (S.show.t > S.show.end || S.show.tw > 5 && !S.chase /* a fist held up for a chase that is over comes down */)) { S.show.on = false; hitL.to = 0; hitL.rate = 4.5; } }
      if (P.hurtT > H.regenDelay && P.mode !== 'down') P.hp = Math.min(P.hpMax, P.hp + H.regen * dt);
      if (P.mode === 'down') { stepDown(dt); P.v.copy(P.pos).sub(P.pp).divideScalar(dt); return; }
      if (S.stun > 0) { stepStun(dt); P.v.copy(P.pos).sub(P.pp).divideScalar(dt); return; }
      C.sight(P); fight(dt, on, hit); var hj = hit('jump'), hd = hit('dodge'); var kd = S.hard > .2 ? 0 : dt; S.jumpB = hj && (P.mode === 'ground' || P.mode === 'leap') ? .3 : S.jumpB - kd; S.dodgeB = hd ? .25 : S.dodgeB - kd;   // pressed a moment too early (still landing, a blow not finished): kept until it can be done
      // ---- a dodge: to the side you are pushing, or back
      if (S.dodgeB > 0 && P.can.dodge && P.dodgeT <= 0 && !S.chase && S.hard < .25) { S.dodgeB = 0; P.dodgeT = H.dodgeCool; S.dash = H.dodgeT; S.dashD.copy(wl > .1 ? wish : v0.copy(Cam.fwd).setY(0).negate()).normalize(); S.dashS = Math.abs(mx) > .4 ? Math.sign(mx) : 0; P.safe = Math.max(P.safe, H.dodgeT * .8); S.hay = -1; S.atk = null; if (P.mode === 'fly') P.vel.addScaledVector(S.dashD, 20); if (P.mode === 'drop') setMode('air'); A().play('whoosh', { vol: .7 }); GB.emit('dodge'); if (P.grounded()) { F.puff(P.pos.x, P.pos.y + .1, P.pos.z, 4, { s0: .3, s1: 1.5, speed: 2 }); actor.move('dodge', { speed: 1.1 }); } }
      if (S.dash > 0 && P.mode !== 'fly') { S.dash -= dt; var dk = H.dodge * (.3 + .7 * M.smooth(S.dash / H.dodgeT * 1.5)); P.vel.x = S.dashD.x * dk; P.vel.z = S.dashD.z * dk; if (P.grounded()) { W.move(P.pos, P.vel.x * dt, P.vel.z * dt, .34, 1.7); stick(dt); } else { P.vel.y = M.damp(P.vel.y, 0, 6, dt); go(dt); } fin(dt); return; } S.dash = Math.max(0, S.dash - dt);
      if (S.chase) { stepChase(dt); fin(dt); return; }
      if (S.atk && S.atk.go) { stepLunge(dt); fin(dt); return; }
      // ---- on the ground
      if (P.grounded()) {
        var busy = S.hard > 0 || S.atk, top = on('sprint') && !P.can.fly ? FT.sprint : FT.run; if (P.slow) top = Math.min(top, P.slow); if (P.held) top *= .8; if (S.coil >= 0 || S.hay >= 0) top = 1.2; if (busy) top = 0; v0.copy(wish).multiplyScalar(top); v0.x -= P.vel.x; v0.z -= P.vel.z; v0.y = 0; var ac = (wl > .05 && !busy ? FT.accel : FT.decel) * dt, dl = v0.length(); if (dl > ac) v0.multiplyScalar(ac / dl); P.vel.x += v0.x; P.vel.z += v0.z; P.vel.y = 0;
        if (S.hard < .2) {
          // Space: a tap is a jump. Held, he goes down on his heels and the road starts to go
          if (S.jumpB > 0 && S.coil < 0 && !S.atk) { S.coil = 0; S.jumpB = 0; }
          if (S.coil >= 0) { var was = S.coil; S.coil = Math.min(H.leapT, S.coil + dt); if (P.can.leap && was < .2 && S.coil >= .2) A().play('coil'); if (P.can.leap && S.coil > .25 && Math.random() < dt * 22) { var a = Math.random() * 6.28, r = .5 + S.coil; F.puff(P.pos.x + Math.cos(a) * r, P.pos.y + .1, P.pos.z + Math.sin(a) * r, 1, { s0: .2, s1: .9, speed: .8 }); B.chunk(P.pos.x + Math.cos(a) * r, P.pos.y + .1, P.pos.z + Math.sin(a) * r, 0, 2 + 3 * S.coil, 0, [.33, .32, .4], .12 + .15 * S.coil); Cam.shake(.02 + .03 * S.coil); } if (!on('jump')) { leap(M.sat((S.coil - .16) / (H.leapT - .16)), my); S.coil = -1; } }
          else if (P.can.fly && (on('sprint')) && !S.atk && S.hay < 0) { S.launchT += dt; if (S.launchT > .09) { S.launchT = 0; P.vel.set(P.vel.x * 1.4, 15, P.vel.z * 1.4); setMode('fly'); P.spd = 24; P.dir.copy(Cam.fwd); if (P.dir.y < .25) { P.dir.y = .25; P.dir.normalize(); } S.lift = .45; S.push = .3; P.pos.y += .15; crack(.22); } } else S.launchT = 0;
        } else S.coil = -1;
        if (P.grounded()) { if (Math.abs(P.vel.x) + Math.abs(P.vel.z) > .01) W.move(P.pos, P.vel.x * dt, P.vel.z * dt, .34, 1.7); stick(dt); } fin(dt); return;
      }
      S.coil = -1;
      // ---- thrown up, no way yet of staying there
      if (P.mode === 'leap') { P.vel.y -= H_G * dt; v0.copy(wish).multiplyScalar(14); P.vel.x += (v0.x - P.vel.x) * (1 - Math.exp(-dt * (wl > .1 ? .7 : .12))); P.vel.z += (v0.z - P.vel.z) * (1 - Math.exp(-dt * (wl > .1 ? .7 : .12))); if (P.can.fly && (on('sprint') || hj)) { setMode('air'); S.jumpB = 0; } land(go(dt), dt); fin(dt); return; }
      // ---- C: he falls. That is all, and it is plenty
      if (P.mode !== 'fly' && on('crouch') && P.can.fly && S.lift <= 0) setMode('drop'); else if (P.mode === 'drop' && !on('crouch')) setMode('air');
      if (P.mode === 'drop') { P.vel.y = Math.max(-H.sink * 9, P.vel.y - 74 * dt); P.vel.x *= 1 - 1.2 * dt; P.vel.z *= 1 - 1.2 * dt; v0.copy(wish).multiplyScalar(16 * dt); P.vel.add(v0); land(go(dt, 1.6), dt); fin(dt); return; }
      if (P.mode === 'air' && on('sprint') && P.can.fly && S.hay < 0 && !S.atk) { setMode('fly'); if (P.spd < 26) { P.spd = 26; P.dir.copy(Cam.fwd); } crack(.12); S.push = .24; A().play('push'); }
      if (P.mode === 'fly' && !on('sprint')) { if (P.spd > 40) { var bk = M.sat((P.spd - 30) / 90); F.ring(P.cpos.x, P.cpos.y, P.cpos.z, 1, 5 + 9 * bk, .3, [1, 1, 1.05], { n: P.dir, a: .55 }); Cam.shake(.08 + .2 * bk); Cam.punch(-3 - 4 * bk); A().play('whoosh', { vol: .5 + .4 * bk, rate: .7 }); GB.haptic('hit', .5 + bk); } setMode('air'); }
      if (P.mode === 'fly') stepFly(dt, mx, my, on); else {
        P.spd = P.vel.length(); var sp = Math.hypot(P.vel.x, P.vel.z), hv = P.held ? H.hover * .7 : S.hay >= 0 ? 4 : H.hover, up = on('jump') ? H.rise : 0; if (S.lift > 0) up = Math.max(up, 4); v0.copy(wish).multiplyScalar(hv); v0.x -= P.vel.x; v0.z -= P.vel.z; v0.y = 0; v0.multiplyScalar(1 - Math.exp(-dt * (sp > hv * 1.2 ? H.stop : wl > .05 ? H.hoverK * 1.55 : H.hoverK))); P.vel.x += v0.x; P.vel.z += v0.z;
        if (S.hop && (up && S.air > .06 || S.atk || S.hay >= 0 || S.stun > 0 || S.dash > 0 || P.held || S.chase || P.vel.y < -14)) S.hop = false;   // a tap of Jump is a jump, up and down again; Jump once more, a blow or the edge of a roof, and he stays up
        if (S.hop) P.vel.y -= H_G * dt; else P.vel.y = M.damp(P.vel.y, up + (up ? 0 : Math.sin(S.bob * 1.5) * .25) + (1 - P.skill) * Math.sin(S.wob * 3.1) * 1.6, P.vel.y > 14 ? 1.15 : P.vel.y < -8 ? 2.2 : up ? 6 : 4, dt); if (!P.can.fly) setMode('leap'); land(go(dt), dt);
      }
      fin(dt);
    };
    var H_G = 30;
    function land(R, dt) { if (R.into > 0 && R.y > .7 && !R.sea) { if (P.mode === 'air' && P.vel.y > -2 && R.into < 3) { var g0 = W.floor(P.pos.x, P.pos.y + .4, P.pos.z, fl); if (P.pos.y - g0.y < .25 && S.lift <= 0) touchdown(R.into); return; } touchdown(R.into); } else if (R.into > 24) bump(R); else { var g = W.floor(P.pos.x, P.pos.y + .4, P.pos.z, fl); if (P.pos.y - g.y < .16 && !g.water && P.vel.y <= .3 && S.lift <= 0) touchdown(-P.vel.y); } }
    function fin(dt) { P.v.copy(P.pos).sub(P.pp).divideScalar(dt); if (P.mode === 'ground') P.height = 0; else P.height = P.pos.y - W.floor(P.pos.x, P.pos.y + .3, P.pos.z, fl).y; }

    // an ordinary jump is a captured one, played by how far along his arc he is, whatever its height (from a run, one leg leads)
    function spring1(v) { if (P.held || P.carry) return; S.jv = v; actor.airU = 0; actor.move(Math.hypot(P.vel.x, P.vel.z) > 2.5 ? 'jump' : 'jumpUp'); }
    function leap(k, my) {
      if (!P.can.leap) { P.vel.y = 6.2; setMode('leap'); P.pos.y += .05; A().play('hop'); spring1(6.2); return; } var v = M.lerp(H.leap0, H.leap, k), f = my > .3 ? .85 : .12; v0.set(Cam.fwd.x, 0, Cam.fwd.z).normalize().multiplyScalar(f * (k > .1 ? 1 : .5)); v0.y = 1; if (my > .3 && Cam.fwd.y > .5) v0.y += Cam.fwd.y; v0.normalize(); P.vel.x = P.vel.x * .5 + v0.x * v; P.vel.z = P.vel.z * .5 + v0.z * v; P.vel.y = v0.y * v; setMode(P.can.fly ? 'air' : 'leap'); S.hop = P.can.fly && k <= 0; if (S.hop) P.vel.y = 10.5; if (S.hop || !P.can.fly && P.vel.y < 17) spring1(P.vel.y); S.lift = S.hop ? 0 : .3; P.pos.y += .08; if (!S.jv) S.push = .24 + .16 * k; if (k > .06) crack(k); else { A().play('hop'); F.puff(P.pos.x, P.pos.y, P.pos.z, 3, { s1: 1.2 }); } GB.emit('leap', k);
    }

    // ---------------------------------------------------------------- flying
    function stepFly(dt, mx, my, on) {
      S.flyT += dt; var look = v0.copy(Cam.fwd), bad = 1 - P.skill, sf = M.sat((P.spd - 25) / (H.boost - 25)), rate = M.lerp(H.turn, H.turnFast, Math.sqrt(sf)) * (1 - .35 * bad); if (mx) { look.addScaledVector(Cam.right, mx * .55).normalize(); }
      if (bad > .02) { look.x += Math.sin(S.wob * 2.3) * .22 * bad; look.y += Math.sin(S.wob * 3.7 + 1) * .2 * bad; look.normalize(); } if (S.lift > 0 && look.y < .2) { look.y = .2; look.normalize(); }
      var ny = Math.asin(M.clamp(P.dir.y, -1, 1)), ang = P.dir.angleTo(look), stp = Math.min(ang, Math.min(rate, ang * 5) * dt); if (ang > 1e-4) { v1.crossVectors(P.dir, look); if (v1.lengthSq() < 1e-8) v1.copy(UP); v1.normalize(); P.dir.applyAxisAngle(v1, stp).normalize(); S.turn = M.damp(S.turn, -v1.y * stp / dt, 9, dt); } else S.turn = M.damp(S.turn, 0, 9, dt); S.nose = M.damp(S.nose, (Math.asin(M.clamp(P.dir.y, -1, 1)) - ny) / dt, 9, dt);
      // what it costs: turning, climbing. What it gives: falling, and W
      P.spd -= H.turnCost * (stp / dt) * P.spd * (.35 + sf) * dt; P.spd -= P.dir.y * (P.dir.y > 0 ? 9 : 17) * dt; var top = P.can.boost ? H.boost : 62; if (P.held) top *= .62; if (P.capV) top = Math.min(top, P.capV);
      if (my > .3 && P.spd < top) P.spd += Math.max(H.push * (1.25 - .6 * P.spd / top), P.spd < H.cruise ? 40 : 0) * dt; else if (my < -.3) P.spd = Math.max(8, P.spd - 58 * dt); else P.spd = M.approach(P.spd, Math.min(H.cruise, top), P.spd > H.cruise ? 7 : 30, dt); if (P.spd > top) P.spd = M.damp(P.spd, top, .8, dt); if (P.spd < 12) P.spd += 26 * dt;
      brakeW = M.damp(brakeW, my < -.3 ? 1 : 0, 9, dt);
      var tv = v1.copy(P.dir).multiplyScalar(P.spd), rise = (on('jump') ? 1 : 0) * 13 - (on('crouch') ? 1 : 0) * 13; tv.y += rise; P.vel.lerp(tv, 1 - Math.exp(-dt * M.lerp(H.slide, H.slideFast, sf)));
      var before = P.vel.length(), R = go(dt, 1.35), after = P.vel.length(); if (R.n) P.spd = Math.max(16, P.spd * M.clamp(after / Math.max(1, before), .3, 1)); else if (R.into > 0) bump(R);
      if (P.mode !== 'fly') return; if (R.sea) { P.dir.y = Math.max(P.dir.y, .03); P.dir.normalize(); }
      // the barrier
      if (P.spd > H.boom && !S.boomed) { S.boomed = true; F.ring(P.cpos.x, P.cpos.y, P.cpos.z, 1, 22, .5, [1.05, 1.08, 1.15], { n: P.dir, a: .75 }); F.ring(P.cpos.x, P.cpos.y, P.cpos.z, .6, 12, .36, [1, 1, 1], { n: P.dir, a: .6, delay: .05 }); for (var i = 0; i < 10; i++) { var a = i / 10 * 6.28; v2.copy(Cam.right).multiplyScalar(Math.cos(a) * 3).addScaledVector(UP, Math.sin(a) * 3); F.puff(P.cpos.x + v2.x, P.cpos.y + v2.y, P.cpos.z + v2.z, 1, { s0: 1.2, s1: 4, speed: 1, vx: v2.x * 5, vy: v2.y * 5, vz: v2.z * 5, col: [1, 1, 1], a: .6, life: .6 }); } Cam.punch(13); Cam.shake(.42); A().play('boom'); GB.haptic('boom', .6); GB.emit('sonic', P.cpos); if (P.height < 40) glassAll(P.cpos, 34); } if (P.spd < H.boom * .75) S.boomed = false;
      // low and fast: the street comes up behind him
      var g = W.floor(P.pos.x, P.pos.y + .3, P.pos.z, fl), h = P.pos.y - g.y; if (P.spd > H.skimV * .7) B.sweep(P.cpos, P.vel, 2.2 + 2.5 * sf); if (h < H.skimY && P.spd > H.skimV) { S.furrow -= P.spd * dt; if (S.furrow <= 0) { S.furrow = 1.9; var k = M.sat(1.25 - h / H.skimY) * (.6 + .7 * sf), yaw = Math.atan2(P.vel.x, P.vel.z); if (g.water) { F.splash(P.pos.x, g.y, P.pos.z, .8 + 1.6 * k); F.foam(P.pos.x, g.y, P.pos.z, 3 + 3 * k, 2.5); } else { if (!g.box) B.furrow(P.pos.x - P.vel.x * .03, g.y, P.pos.z - P.vel.z * .03, yaw, 1 + 1.6 * k); for (var s = -1; s < 2; s += 2) { v2.set(Math.cos(yaw) * s, 0, -Math.sin(yaw) * s); if (Math.random() < .8) B.chunk(P.pos.x + v2.x, g.y + .3, P.pos.z + v2.z, v2.x * M.rnd(3, 9) + P.vel.x * .12, M.rnd(4, 11) * (.5 + k), v2.z * M.rnd(3, 9) + P.vel.z * .12, [.33, .32, .4], M.rnd(.2, .7) * (.6 + k)); F.puff(P.pos.x + v2.x * 1.4, g.y + .4, P.pos.z + v2.z * 1.4, 1, { s0: .8, s1: 4 + 3 * k, speed: 1.5, vx: v2.x * 5 + P.vel.x * .06, vy: 1.5, vz: v2.z * 5 + P.vel.z * .06, col: GB.City.DUST, a: .7, life: 1.5 }); } Cam.shake(.05 + .05 * k); } S.skim = .12; } } S.skim = (S.skim || 0) - dt;
      // anybody in the way
      if (P.can.punch && P.spd > 42) for (i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (!f.alive || f.ghost || f.flungT > 0) continue; if (f.c.distanceTo(P.cpos) < f.r + 1.5) { ram(f); break; } }
    }
    var brakeW = 0;
    function glassAll(p, r) { for (var i = 0, l = GB.City.list; i < l.length; i++) { var b = l[i], cx = M.clamp(p.x, b.x, b.x + b.w), cz = M.clamp(p.z, b.z, b.z + b.d), d = Math.hypot(cx - p.x, cz - p.z); if (d > r || d < .01 || p.y > b.y0 + b.h) continue; F.chips(cx, p.y, cz, (p.x - cx) / d, .2, (p.z - cz) / d, 14, [.72, .92, 1], { speed: 10, size: .9 }); } A().play('glass', { vol: .7 }); }
    function ram(f) { v0.copy(P.vel).normalize(); var k = M.sat(P.spd / H.boost); C.hit(f, H.ram * (.5 + .8 * k) * P.str, { kind: 'ram', from: P.cpos.clone(), dir: v0.clone(), at: f.c.clone(), force: 30 + P.spd * .55 }); C.smack(f.c, v0, .5 + .5 * k); mark(f); blow('airWindR', 'airHitR', .01, .05, .3); P.spd *= .45; P.vel.multiplyScalar(.45); P.safe = Math.max(P.safe, .4); }
    function mark(f) { S.last = f; S.lastT = 0; }

    // ---------------------------------------------------------------- fists, hands
    function after() { var f = S.last; if (!(P.can.chase && f && f.alive && S.lastT < 2.6 && f.flungT > 0 && f.c.distanceTo(P.cpos) > 6 && S.chain < 4)) return false; S.atk = null; S.buf = 0; chase(f); return true; }
    function fight(dt, on, hit) {
      if (P.held) { holding(dt, on, hit); return; } if (P.carry) { return; }
      if (S.clapB > 0) S.clapB -= dt; if (S.atk && P.can.clap && hit('clap')) S.clapB = .5;   // asked for while a blow is still finishing: it comes next
      if (S.atk && !S.atk.go) { var a = S.atk; a.t += dt; if (!a.done && a.t >= a.hit) { a.done = true; strike(a); } if (a.t >= a.dur) S.atk = null; else if (hit('fire')) S.buf = .3; if (S.buf > 0) { S.buf -= dt; if (a.done && a.t > a.hit + .06) { if (after()) return; if (a.kind !== 'hay' && a.kind !== 'clap') { S.buf = 0; S.atk = null; punch(); } } } return; }
      if (S.chase || S.hard > .2) { if (hit('fire')) S.buf = .3; return; }
      if (P.can.punch) {
        if (hit('fire') || S.buf > 0) { S.fireT = 0; if (after()) return; if (S.buf > 0 && !on('fire')) { S.buf = 0; punch(); return; } S.armed = true; S.buf = 0; }
        if (S.armed) { if (on('fire')) { S.fireT += dt; if (P.can.hay && S.fireT > .2 && S.hay < 0) { S.hay = 0; A().play('coil'); } } else { S.armed = false; if (S.hay >= 0) { hay(M.sat(S.hay / H.hayT)); S.hay = -1; GB.emit('haymaker'); } else if (P.mode !== 'fly' || P.spd < 60) punch(); } }
        if (S.hay >= 0) { S.hay = Math.min(H.hayT * 1.3, S.hay + dt); if (S.hay > H.hayT * .9) { if (Math.random() < dt * 30) F.puff(P.cpos.x, P.cpos.y, P.cpos.z, 1, { s0: .3, s1: 1.3, col: [1, .95, .9], a: .4, life: .3 }); Cam.shake(dt * .5); } }
      }
      if (hit('aim') && P.can.grab) { var c = B.nearCar(P.cpos, 6.5), e = C.pick(P, 4.5, 1.2, function (f) { return f.stagT > 0 || f.light; }); if (e) grabFoe(e); else if (c) grabCar(c); else { GB.emit('noGrab'); } }
      if ((hit('clap') || S.clapB > 0) && P.can.clap && P.clapT <= 0) { S.clapB = 0; P.clapT = H.clapCool; S.atk = { kind: 'clap', t: 0, hit: .24, dur: .5 }; blow('clapOpen', 'clapShut', .20, .05, .28); S.show.out = 'clapOut'; S.show.arm = .1; /* the hands meet: no further */ S.show.legs = P.grounded(); A().play('whoosh', { vol: .8, rate: .7 }); if (P.mode === 'fly') setMode('air'); }
    }
    var KEY = ['airWindR', 'airHitR', 'airWindL', 'airHitL'];
    function punch() {
      var f = C.pick(P, P.grounded() ? 7 : P.mode === 'fly' ? 24 : H.reach, 1.0), far = !f && P.can.fly ? C.far(P, H.far, .42) : null; if (far) { f = far; rush(f); }
      var n = P.combo++ % 3, end = n === 2, L = n === 1; S.mv = null; /* the blow before it is over: held on to, a blow in the air wound it back */ S.combT = 0; if (S.lastT > 1) S.chain = 0; if (P.mode === 'fly') setMode('air'); A().play('swing', { rate: M.rnd(.95, 1.1) });
      S.atk = { kind: end ? 'end' : 'jab', f: f, t: 0, hit: end ? .19 : .12, dur: end ? .42 : .27, go: false, side: L ? 'l' : 'r' }; if (P.grounded() && !(end && Cam.fwd.y > .35)) swing(end ? 'haymaker' : L ? 'left' : 'right'); else if (end) blow(big().a, big().b, .115, .09, .215); else blow(L ? 'airWindL' : 'airWindR', L ? 'airHitL' : 'airHitR', .07, .055, .12);
      if (f) { var d = f.c.distanceTo(P.cpos) - f.r - .75; if (d > .4) { S.atk.go = true; S.atk.lt = 0; S.atk.spd = Math.min(150, Math.max(P.vel.length() + 14, d / .22)); S.atk.far = far ? d : 0; } P.yaw = Math.atan2(f.c.x - P.cpos.x, f.c.z - P.cpos.z); } else { v0.copy(Cam.fwd); if (P.grounded()) v0.setY(0).normalize(); P.vel.addScaledVector(v0, 5); }
    }
    // the big blow goes where he looks: up from under, over the top and down, or straight through
    var UPB = { a: 'airWindR', b: 'upHit', how: 'uppercut' }, DOWN = { a: 'slamUp', b: 'slamDown', how: 'over' }, FWD = { a: 'hayWind', b: 'hayHit', how: 'haymaker' };
    function big(y) { y = y == null ? Cam.fwd.y : y; return y > .35 ? UPB : y < -.42 && !P.grounded() ? DOWN : FWD; }
    // off after somebody, fist first: the air cracks where he was
    function rush(f) { v0.subVectors(f.c, P.cpos).normalize(); if (P.grounded()) { P.pos.y += .15; crack(.25); } setMode('air'); F.ring(P.cpos.x, P.cpos.y, P.cpos.z, .5, 5, .3, [1, .98, .94], { n: v0, a: .7 }); P.dir.copy(v0); P.safe = Math.max(P.safe, .2); A().play('push'); Cam.punch(5); GB.emit('rush', f); }
    function hay(k) { var f = C.pick(P, 10 + 8 * k, .9), fr = !f && P.can.fly ? C.far(P, H.far + 15 * k, .42) : null; if (fr) { f = fr; rush(f); } S.combT = 0; S.chain = 0; if (P.mode === 'fly') setMode('air'); S.atk = { kind: 'hay', f: f, k: k, t: .05, hit: .12, dur: .5, go: !!f && f.c.distanceTo(P.cpos) - f.r > 1.2, lt: 0, side: 'r', far: fr ? f.c.distanceTo(P.cpos) : 0, spd: f ? Math.min(150, f.c.distanceTo(P.cpos) / .22) : 0 }; if (P.grounded()) { swing('lunge'); actor.loose(S.mv, act.hayWind); } else blow(big().a, big().b, S.atk.go ? .14 : .05, .06, .3); if (!f) { v0.copy(Cam.fwd); if (P.grounded()) v0.setY(0).normalize(); P.vel.addScaledVector(v0, 12 * k); } A().play('swingL'); P.safe = Math.max(P.safe, .25); }
    // he crosses the gap himself: the fist arrives with the body behind it
    function stepLunge(dt) {
      var a = S.atk, f = a.f; a.lt += dt; if (!f.alive || a.lt > .5) { S.atk = null; return; } v0.subVectors(f.c, P.cpos.copy(P.pos).setY(P.pos.y + HIP)); var d = v0.length() - f.r - .75, sp = Math.max(a.kind === 'hay' ? 62 : 44, a.spd || 0); v0.normalize(); if (a.far) { P.dir.copy(v0); GB.R.speed = Math.max(GB.R.speed, .6); } P.yaw = Math.atan2(v0.x, v0.z);
      if (S.show && S.show.on) { /* the last blow's arm goes back to be wound up for this one, it isn't there all at once */ if (S.show.t > S.show.tw + S.show.ts) actor.cut(hitL, .12); S.show.t = Math.min(S.show.t, S.show.tw * .98); } if (S.mv && S.mv.go !== 1) S.mv.t = Math.min(S.mv.t, S.mv.def.go); if (d < sp * dt * 1.5 + .1) { P.vel.copy(v0).multiplyScalar(Math.max(0, d) / dt * .5); if (P.grounded()) { P.vel.y = 0; W.move(P.pos, P.vel.x * dt, P.vel.z * dt, .34, 1.7); } else go(dt); a.go = false; var wait = .035; if (S.show && S.show.on) S.show.t = S.show.tw; if (S.mv && S.mv.go !== 1) { /* he is there: the rest of the wind-up is run through quickly, not left out, or the arm is behind him in one frame and out in front in the next */ var left = S.mv.at - S.mv.t; wait = M.clamp(left * .75, .05, .08); S.mv.go = 1; S.mv.to = S.mv.at; S.mv.quick = Math.max(1, left / wait); } a.t = a.hit - wait; P.vel.multiplyScalar(.1); return; }
      P.vel.copy(v0).multiplyScalar(sp); if (P.grounded()) { if (v0.y > .3) { setMode(P.can.fly ? 'air' : 'leap'); P.pos.y += .1; } else { P.vel.y = 0; W.move(P.pos, P.vel.x * dt, P.vel.z * dt, .34, 1.7); stick(dt); return; } } go(dt);
    }
    function strike(a) {
      var f = a.f, k = a.k || 0, near; if (a.kind === 'clap') return clap(); if (f && f.alive && f.c.distanceTo(P.cpos) - f.r < 3.2) {
        v0.subVectors(f.c, P.cpos).normalize(); var at = v1.copy(P.cpos).addScaledVector(v0, Math.max(.5, f.c.distanceTo(P.cpos) - f.r * .7)).clone(), dir = v0.clone(), force = 5, m = M.sat((a.far || 0) / 40), how = a.kind === 'jab' ? a.side === 'l' ? 'left' : 'right' : big().how, dmg = H.jab * (1 + .6 * m); force += 15 * m; if (a.kind === 'end' || a.kind === 'hay') { dir.copy(Cam.fwd); if (dir.dot(v0) < 0) dir.copy(v0); if (P.grounded() && dir.y < .12) dir.y = .12; dir.normalize(); if (a.kind === 'end') { force = H.launch; dmg = H.end; } else { force = M.lerp(H.launch * .8, H.launchHay, k); dmg = H.hay * (.45 + .55 * k); } }
        C.hit(f, dmg * P.str, { kind: a.kind, from: P.cpos.clone(), dir: dir, at: at, force: force, k: k, how: how }); if (!f.slips) { C.smack(at, dir, a.kind === 'hay' ? .6 + .4 * k : a.kind === 'end' ? .55 : .12 + .3 * m); if (a.kind !== 'jab') glassAll(at, 9); } Cam.kick(.02, (a.side === 'l' ? -.03 : .03), 0); if (force > 20 && !f.slips) mark(f); return;
      }
      // nobody there: a wall will do
      v0.copy(Cam.fwd); if (P.grounded()) { v0.y = Math.max(v0.y, -.1); v0.normalize(); } var w = W.ray(P.cpos.x, P.cpos.y, P.cpos.z, v0.x, v0.y, v0.z, 3.2 + 2 * k); if (w && a.kind !== 'jab') { v1.set(P.cpos.x, P.cpos.y, P.cpos.z).addScaledVector(v0, w.t + .4); if (w.box && w.box.bld && !P.noBreak) { near = GB.City.hit(v1, a.kind === 'hay' ? 1.4 + 2.8 * k : 1.2, v0.clone(), { speed: 12 + 14 * k }); smashed(near); } else C.impact(v1, -v0.x, -v0.y, -v0.z, .1 + .3 * k); C.smack(v1, v0, .3 + .5 * k); } var c = B.nearCar(P.cpos, 3.2); if (c && a.kind !== 'jab') { B.toss(c, v2.copy(v0).multiplyScalar(26 + 34 * k).setY(v0.y * 30 + 8), 8); c.thrown = true; C.smack(c.p, v0, .5); }
    }
    function clap() {
      v0.copy(Cam.fwd); if (P.grounded() && v0.y < 0) v0.setY(0).normalize(); v1.copy(P.cpos).addScaledVector(v0, 1); C.blast(v1, H.clapR, H.clap * P.str, { kind: 'clap', force: 44, cone: .75, dir: v0.clone() }); for (var i = 0; i < 4; i++) F.ring(v1.x + v0.x * i * 3, v1.y + v0.y * i * 3, v1.z + v0.z * i * 3, .5 + i, 6 + i * 5, .32 + i * .05, [1.05, 1.05, 1.1], { n: v0, a: .7 - i * .1, delay: i * .035 });
      for (i = 0; i < 16; i++) { v2.set(M.rnd(-1, 1), M.rnd(-.6, .8), M.rnd(-1, 1)).multiplyScalar(.45).add(v0).normalize(); F.puff(v1.x + v2.x * 2, v1.y + v2.y * 2, v1.z + v2.z * 2, 1, { s0: .8, s1: 5, speed: 1, vx: v2.x * 34, vy: v2.y * 34, vz: v2.z * 34, col: [.97, .95, .92], a: .5, life: .7 }); }
      for (i = 0; i < B.cars.length; i++) { var c = B.cars[i]; v2.subVectors(c.p, P.cpos); var d = v2.length(); if (d < 18 && c.state !== 'held' && v2.angleTo(v0) < .7) B.toss(c, v2.normalize().multiplyScalar(10 + 22 * (1 - d / 18)).setY(5 + 8 * (1 - d / 18)), 4); } glassAll(P.cpos, 20); GB.hitstop(.06); Cam.shake(.6); Cam.punch(11); A().play('clap'); GB.haptic('boom'); if (!P.grounded()) P.vel.addScaledVector(v0, -12); GB.emit('clap', P.cpos, v0);
    }
    // after them. He is faster than what he has thrown; when he gets there, the next blow goes where you look
    /* The blow a chase will land: the left, then the right, then a big one, or whichever big one he is aiming. It is
       picked before he gets there, so the arm he flies with is the arm he hits with. */
    var CHASE = { left: { a: 'airWindL', b: 'airHitL', tw: .02, ts: .06, how: 'left' }, right: { a: 'airWindR', b: 'airHitR', tw: .02, ts: .06, how: 'right' } };
    [UPB, DOWN, FWD].forEach(function (m) { CHASE[m.how] = { a: m.a, b: m.b, tw: .04, ts: .09, how: m.how }; });
    Object.keys(CHASE).forEach(function (k) { var c = CHASE[k]; c.at = c.tw + c.ts; c.near = 1.9; c.rear = .62; }); CHASE.uppercut.near = 1.35; CHASE.over.rear = .25; CHASE.over.at = .08; /* overhead, the fists meet him halfway down the swing, not at the end of it */
    function chaseBlow(f) {
      v2.copy(Cam.fwd); if (v2.y < -.2 && f.c.y - W.floor(f.c.x, f.c.y, f.c.z, fl).y < 4) v2.y = -.2; v2.normalize();
      var m = big(v2.y); return m === FWD && S.chain < 3 ? S.chain % 2 ? CHASE.left : CHASE.right : CHASE[m.how];
    }
    function chase(f) { S.chase = f; S.chaseB = null; S.chaseOn = false; S.chaseT = 0; S.chain++; S.hay = -1; S.armed = false; if (P.grounded()) { P.pos.y += .1; crack(.3); } setMode('air'); P.safe = Math.max(P.safe, .8); P.spd = Math.max(60, P.vel.length()); A().play('push'); Cam.punch(8); GB.emit('chase', f, S.chain); }
    function stepChase(dt) {
      var f = S.chase; S.chaseT += dt; P.cpos.copy(P.pos).setY(P.pos.y + HIP); v0.subVectors(f.c, P.cpos); var d = v0.length(); v0.divideScalar(d || 1); if (!f.alive || S.chaseT > 1.6) { S.chase = null; P.vel.multiplyScalar(.4); return; }
      P.spd = Math.min(210, P.spd + 260 * dt); var lead = f.vel ? f.vel.length() : 0, B = S.chaseB, gap = Math.max(0, d - (B ? B.near : 1.9)), len = B ? B.at : 0;
      if (S.chaseOn && S.show.t > len - dt / 2) {
        if (gap < 1.6) {
          S.chase = null; P.vel.copy(f.vel || v0).multiplyScalar(.12); chaseBlow(f); var last = S.chain >= 3;
          C.hit(f, (H.chase + S.chain * 7) * P.str, { kind: 'chase', from: P.cpos.clone(), dir: v2.clone(), at: f.c.clone(), force: H.launchChase + S.chain * 6, chain: S.chain, how: B.how }); if (!f.slips) { C.smack(f.c, v2, .55 + S.chain * .15); glassAll(f.c, 9); mark(f); } S.lift = .2; if (last) GB.slow(.3, .5); P.dir.copy(v2); return;
        }
        S.chaseOn = false; S.chaseB = null; /* something held him up on the way: he draws the arm back and goes on */
      }
      if (!S.chaseOn) {
        var N = chaseBlow(f), shut = Math.max(1, P.spd - lead);
        if (gap <= shut * (N.at + .16)) { S.rear = .35; S.rearA = N.rear; } if (gap <= shut * N.at) { blow(N.a, N.b, N.tw, N.ts, .3); S.chaseOn = true; } else if (N !== S.chaseB) blow(N.a, N.b, 9, N.ts, 0);
        S.chaseB = N;
      }
      P.dir.copy(v0);
      if (S.chaseOn) { /* the last few metres take just as long as the blow does, so the fist is out when he gets there */
        P.vel.copy(v0).multiplyScalar(Math.min(P.spd, gap / Math.max(dt, S.chaseB.at - S.show.t))); if (f.vel) P.vel.add(f.vel);
      } else P.vel.copy(v0).multiplyScalar(P.spd);
      go(dt, 1.5); S.ringT = (S.ringT || 0) - dt; if (S.ringT <= 0) { S.ringT = .09; F.ring(P.cpos.x, P.cpos.y, P.cpos.z, 1, 3.4, .22, [1, .98, .95], { n: v0, a: .4 }); }
    }

    // ---- lifting. A car goes over his head; somebody staggered is held by the collar
    function grabCar(c) { P.held = { car: c, t: 0, h: new V3() }; c.state = 'held'; c.v.set(0, 0, 0); c.w.set(0, 0, 0); P.held.h.copy(c.p); A().play('lift'); if (P.mode === 'fly') setMode('air'); GB.emit('lift', c); }
    function grabFoe(f) { P.held = { foe: f, t: 0 }; f.taken = true; A().play('lift'); }
    function drop() { var h = P.held; P.held = null; if (!h) return; if (h.car && h.car.state === 'held') { h.car.state = 'fly'; h.car.v.copy(P.vel); h.car.t = 0; } if (h.foe) h.foe.taken = false; } P.drop = drop;
    function holding(dt, on, hit) {
      var h = P.held; h.t += dt; if (h.foe && !h.foe.alive) { P.held = null; return; }
      if (h.throwT != null) { h.throwT += dt; if (h.throwT >= .13) { P.held = null; S.throwT = 0; v0.subVectors(C.aim.p, h.car ? h.car.p : h.foe.c).normalize(); if (h.car) { B.toss(h.car, v1.copy(v0).multiplyScalar(66 - h.car.kind * 5).setY(v0.y * 60 + 3.5), 7); h.car.thrown = true; h.car.hitF = null; } else { h.foe.taken = false; C.hit(h.foe, 14, { kind: 'throw', dir: v0.clone(), from: P.cpos.clone(), at: h.foe.c.clone(), force: 78 }); mark(h.foe); } Cam.shake(.3); Cam.punch(6); A().play('throw'); GB.haptic('hit'); GB.emit('threw', h.car || h.foe); } return; }
      if (h.t > .25 && (hit('aim') || hit('fire'))) { h.throwT = 0; blow('slamUp', 'heave', .07, .07, .25); }
    }
    function placeHeld() {
      var h = P.held; if (!h) return; var k = M.back(M.sat(h.t / .32)), yaw = bodyYaw; if (h.car) { var c = h.car, K = B.KINDS[c.kind]; v0.set(P.cpos.x, actor.root.position.y + 1.98 + K[0] * 0 + .02, P.cpos.z); c.p.lerpVectors(h.h, v0, k); if (h.t > .4) c.p.copy(v0); c.pp.copy(c.p); q0.setFromAxisAngle(UP, yaw + Math.PI / 2); c.q.slerp(q0, h.t > .4 ? 1 : .2); c.q.multiply(q1.setFromAxisAngle(AZ, -Math.sin(S.bob * 2) * .02)); c.dirty = true; }
      else { v0.set(Math.sin(yaw), 0, Math.cos(yaw)); h.foe.c.copy(P.cpos).addScaledVector(v0, .95); h.foe.c.y += .45; }
    }

    // ---------------------------------------------------------------- being hit, going down, getting up
    P.hurt = function (dmg, h) {
      if (P.dead || P.safe > 0 || P.god || P.mode === 'down') return; dmg *= GB.diff().hurt; P.hp -= dmg; P.hurtT = 0; GB.R.hurt = Math.min(1, GB.R.hurt + dmg / 50); Cam.shake(Math.min(.6, dmg / 45)); P.hurtMark = Math.min(1, P.hurtMark + dmg / 420); if (h.dir) actor.flinch(-h.dir.x, -h.dir.z, h.force > 22 ? 1.35 : .9, h.kind === 'reckon' ? 'over' : h.kind === 'palm' ? 'burst' : null); S.hay = -1; S.atk = null; S.chase = null; S.armed = false; S.coil = -1; S.buf = S.jumpB = S.dodgeB = 0; if (P.held) drop();
      if (h.force > 22) { P.vel.copy(h.dir).multiplyScalar(h.force); if (P.grounded()) { P.pos.y += .2; if (P.vel.y < 4) P.vel.y = 4; } P.mode = 'air'; S.stun = 1.5; S.stunFree = .45; S.knock = 1; P.safe = Math.max(P.safe, .5); C.smack(h.at || P.cpos, h.dir, M.sat(h.force / 90)); } else { if (h.dir) { P.vel.addScaledVector(h.dir, h.force || 0); if (P.grounded() && !P.pose && h.dir.x * Math.sin(bodyYaw) + h.dir.z * Math.cos(bodyYaw) < .2) actor.move((S.ouch = !S.ouch) ? 'hitChest' : 'hitHead'); } A().play('hurt'); if (h.kind === 'mark') P.safe = Math.max(P.safe, .45); }   // (a handful of chalk is one blow, not five)
      GB.haptic('hurt', dmg / 20); GB.emit('hurt', dmg, h); if (P.hp <= 0) { P.hp = 0; if (P.noDown) { P.hp = 1; return; } if (h.force <= 22) { P.vel.y += 3; if (P.grounded()) P.pos.y += .1; P.mode = 'air'; S.stun = 1.2; S.knock = 1; } S.falling = true; }
    };
    function stepStun(dt) {
      S.stunFree -= dt; var sp0 = P.vel.length(); P.vel.y -= (S.falling ? 30 : 14) * dt; P.vel.multiplyScalar(1 - .35 * dt); var R = go(dt, 1.35);
      if (sp0 > 24 && Math.random() < dt * 40) F.puff(P.cpos.x, P.cpos.y, P.cpos.z, 1, { s0: .5, s1: 2.2, col: [.95, .92, .88], a: .5, life: .6 });
      if (R.into > 11 && !R.sea) { C.impact(mid, R.x, R.y, R.z, M.sat(R.into / 80)); P.vel.multiplyScalar(.45); P.vel.addScaledVector(v0.set(R.x, R.y, R.z), 3); }
      if (R.into > 0 && R.y > .7 && P.vel.length() < 14 || R.sea && P.vel.length() < 14) { if (S.falling) { fall(); return; } S.stun = Math.min(S.stun, .12); if (!R.sea) { setMode('ground'); S.hard = .3; S.hardP = 'land3'; } }
      if (S.falling) { if (S.stun <= .05) S.stun = .1; return; } if (S.stunFree <= 0 && P.vel.length() < 34 || S.stun <= 0) { S.stun = 0; if (S.knock) S.catchT = CATCH; S.knock = 0; if (P.mode !== 'ground') setMode(P.can.fly ? 'air' : 'leap'); GB.emit('caught'); if (!S.falling) P.safe = Math.max(P.safe, .7); }
    }
    function fall() { S.falling = false; S.stun = 0; S.knock = 0; P.mode = 'down'; P.riseK = 0; S.downT = 0; S.rel = false; P.vel.set(0, 0, 0); var g = W.floor(P.pos.x, P.pos.y + .6, P.pos.z, fl); P.pos.y = g.y; A().play('down'); GB.emit('playerDown', P.rises); }
    P.fall = fall;
    // down. Hold anything you like; let go and he sinks back. The world goes quiet and nobody helps
    function stepDown(dt) {
      var In = GB.In, on = In.down('use') || In.down('jump') || In.down('fire') || (P.auto && P.auto.up), T1 = H.rise1 * (1 + .28 * Math.min(4, P.rises)); S.downT += dt; P.height = 0; if (P.stay) { P.riseK = Math.min(P.riseK, P.stay === true ? 0 : P.stay); return; }
      if (P.risesLeft <= 0) { if (S.downT > 1.4 && !P.dead) { P.dead = true; GB.emit('playerOut'); } return; } if (S.downT < .55) return; if (on) { var w = P.riseK; P.riseK += dt / T1; if (Math.floor(w * 3) !== Math.floor(P.riseK * 3) && P.riseK < 1) { A().play('effort'); Cam.shake(.12); GB.haptic('hit'); } } else P.riseK = Math.max(0, P.riseK - dt * .5); if (P.riseK >= 1) rise();
    }
    function rise() {
      P.rises++; P.risesLeft--; P.str = Math.min(1.8, P.str + .12); P.tear = Math.min(.62, P.tear + .14); P.hp = P.hpMax * .7; P.hurtT = 0; P.safe = 1.6; P.mode = 'ground'; P.riseK = 0; S.hard = .3; S.hardP = 'crouchUp'; S.upT = 0; C.impact(v1.copy(P.pos), 0, 1, 0, .45); F.ring(P.pos.x, P.pos.y + .4, P.pos.z, 1, 26, .6, [1.2, .55, .35], { look: 1, a: .9 }); C.blast(v1.copy(P.pos).setY(P.pos.y + .8), 15, 14, { kind: 'rise', force: 40 }); B.shove(P.pos, 14, .7); Cam.punch(10); Cam.shake(.6); A().play('rise'); GB.haptic('boom'); GB.emit('rose', P.rises);
    }
    P.revive = function () { P.dead = false; P.hp = P.hpMax; P.safe = 2; P.mode = 'ground'; P.riseK = 0; S.stun = 0; S.falling = false; };

    // ================================================================ how it looks, every frame
    var trails = null, streakT = 0, wind = null, fwdN = new V3();
    P.draw = function (al, dt, real) {
      var pos = actor.root.position; pos.lerpVectors(P.pp, P.pos, al); P.cpos.set(pos.x, pos.y + HIP, pos.z); var gnd = P.grounded(), down = P.mode === 'down', fly = P.mode === 'fly' || S.chase || S.atk && S.atk.go && S.atk.far > 12, sp = P.v.length(), fast = M.sat((sp - 24) / (H.boost - 24)), knock = S.stun > 0 && S.knock; P.fast = M.damp(P.fast, fly ? fast : fast * .4, 5, dt); P.lagK = fly ? .014 : .024; P.mid = down ? .5 : HIP; if (down) P.cpos.y = pos.y + .5;
      if (dt > 0) { v0.subVectors(P.v, pv).divideScalar(Math.max(dt, 1 / 120)); pv.copy(P.v); if (v0.lengthSq() < 9e4) acc.lerp(v0, 1 - Math.exp(-dt * 14)); }
      var sy = Math.sin(bodyYaw), cyy = Math.cos(bodyYaw), az = acc.x * sy + acc.z * cyy, ax = acc.x * -cyy + acc.z * sy, vz = P.v.x * sy + P.v.z * cyy, vx = P.v.x * -cyy + P.v.z * sy;
      M.spring(sz, M.clamp(az * .030 + vz * .034, -1, 1), 7, .55, dt); M.spring(sx, M.clamp(ax * .030 + vx * .034, -1, 1), 7, .55, dt);
      // which way he faces
      var face = Cam.yaw, aim = S.atk || S.hay >= 0; if (fly) face = Math.abs(P.dir.y) > .93 ? bodyYaw : Math.atan2(P.dir.x, P.dir.z); else if (S.atk && S.atk.f) face = P.yaw; else if (knock) face = Math.atan2(-P.vel.x, -P.vel.z); else if (down) face = bodyYaw; else if (gnd && !aim && !P.held) { var hs = Math.hypot(P.vel.x, P.vel.z); face = hs > .6 ? Math.atan2(P.vel.x, P.vel.z) : bodyYaw; } if (P.face != null) face = P.face;
      var before = bodyYaw; bodyYaw = M.dampAngle(bodyYaw, face, fly ? 12 : S.atk ? 26 : gnd ? 13 : 8, dt); actor.root.rotation.y = bodyYaw; if (!S.atk) P.yaw = bodyYaw; P.faceYaw = bodyYaw; var tr = dt > 0 ? M.wrap(bodyYaw - before) / dt : 0;
      // the lean
      flyK = M.damp(flyK, fly || P.mode === 'drop' ? 1 : 0, fly ? (S.push > 0 ? 11 : 7) : 5, dt); var pull = P.mode === 'fly' ? brakeW * M.sat(sp / 30) : !gnd && !knock ? M.sat(-az / 34) * M.sat((sp - 8) / 26) * (1 - M.sat((P.v.y - 6) / 10)) : 0; brakeK = M.damp(brakeK, pull, pull > brakeK ? 12 : 5, dt); haltK = gnd || knock || fly ? M.damp(haltK, 0, 9, dt) : az > 6 ? M.damp(haltK, 0, 5, dt) : Math.max(brakeK, haltK - dt * .55); digK = M.damp(digK, gnd || knock || fly || S.atk ? 0 : M.sat((-vz - 5) / 14) * M.sat(az / 14), 11, dt);   // sent backwards, and stopping himself: he leans into it
      boostK = M.damp(boostK, P.mode === 'fly' ? M.smooth(M.inv(H.cruise * 1.1, H.boost * .75, P.spd)) : S.chase ? 1 : 0, 4, dt); riseK = M.damp(riseK, gnd ? 0 : (P.can.fly ? M.sat((P.v.y - 1.5) / 7) : M.sat((P.v.y - 5) / 12)) * (1 - flyK), S.push > 0 ? 18 : 5, dt);
      overK = 1 - M.sat((sp - 24) / 34); var hp = M.clamp(sz.x * .36, -.5, .5) * (1 - .6 * overK * brakeK) - brakeK * .5 * (1 - flyK) * (1 - M.smooth(overK)) + digK * .62, hr = M.clamp(sx.x * .34, -.5, .5); if (riseK > .02) { var wy = Math.max(6, P.v.y); hp = M.lerp(hp, M.clamp(Math.atan2(vz, wy) * .85, -.5, .9), riseK); hr = M.lerp(hr, M.clamp(Math.atan2(vx, wy) * .85, -.7, .7), riseK); } fwdN.copy(S.chase ? P.dir : sp > 6 ? v0.copy(P.v).normalize() : P.dir); if (P.mode === 'drop') fwdN.set(0, -1, 0); var pf = Math.PI / 2 - Math.asin(M.clamp(fwdN.y, -1, 1)) - .12 * (1 - boostK) - brakeK * 1.0; if (S.rear > 0) S.rear -= dt; rearK = M.damp(rearK, S.rear > 0 ? 1 : 0, S.rear > 0 ? 16 : 5, dt); pf *= 1 - (S.rearA || 0) * rearK; /* he flies lying flat, and a punch goes the way the chest faces: he rears up to throw it, or it would go into the ground */
      M.spring(sb, P.mode === 'fly' ? M.clamp(S.turn * (.55 + .55 * fast), -1.25, 1.25) : 0, 6, .7, dt); M.spring(sl, sb.x, 5, .5, dt); M.spring(sn, P.mode === 'fly' ? M.clamp(S.nose * .6, -1, 1) : 0, 6, .7, dt); S.wind += dt * (1 + .9 * fast); P.bank = sb.x * flyK; rollA = S.dash > 0 && !gnd && S.dashS ? S.dashS * (1 - S.dash / H.dodgeT) * Math.PI * 2 : 0;
      q0.setFromAxisAngle(AX, hp * (gnd ? .12 : 1)); q1.setFromAxisAngle(AZ, hr * (gnd ? .1 : 1) + rollA); q0.multiply(q1); if (P.mode === 'drop') { q1.setFromAxisAngle(AX, (.62 * M.smooth(-P.vel.y / 95) - .22 * M.smooth(S.dropT / .2)) * M.smooth(S.dropG / .16)); } else { q1.setFromAxisAngle(AX, pf); q2.setFromAxisAngle(UP, -sb.x + (fly ? rollA : 0) + (1 - P.skill) * Math.sin(S.wob * 1.9) * .9); q1.multiply(q2); } tilt.copy(q0).slerp(q1, M.smooth(flyK));
      if (P.mode === 'drop') { S.dropT += dt; S.dropG = (P.pos.y - W.floor(P.pos.x, P.pos.y + .6, P.pos.z, fl).y) / Math.max(1, -P.vel.y); } else if (!act.slamFall.w) { S.dropT = 0; S.dropG = 9; } S.knockT = knock ? S.knockT + dt : 0; if (gnd || down || knock || fly || S.atk || P.mode === 'drop') S.catchT = 0; else S.catchT = Math.max(0, S.catchT - dt); catchL.to = S.catchT > .08 ? 1 : 0; catchL.rate = S.catchT > .08 ? 14 : 5;
      if (knock) { knockA += dt * Math.min(11, sp * .16); q1.setFromAxisAngle(AX, -.9 - Math.sin(knockA) * .5); tilt.slerp(q1, .85); } else knockA = 0; if (down) tilt.set(0, 0, 0, 1);
      if (down) { q1.setFromAxisAngle(AX, Math.PI / 2 * (1 - M.smooth(P.riseK * 3))); tilt.multiply(q1); } actor.tilt.slerp(tilt, dt > 0 ? 1 - Math.exp(-dt * (gnd ? 14 : M.lerp(22, 3.5, M.smooth(S.catchT / CATCH * 1.6)))) : 1);
      // which poses show
      airL.to = gnd || down ? 0 : 1; airL.rate = gnd ? 9 : S.push > 0 ? 20 : 7; show('knock', knock ? 1 : 0, 10); show('coil', gnd && S.launchT > 0 ? .75 : gnd && S.coil > .12 ? M.sat(.35 + S.coil / H.leapT) : 0, gnd && S.launchT > 0 ? 14 : S.push > 0 ? 24 : 6); show('land3', gnd && S.hard > .16 && S.hardP === 'land3' ? 1 : 0, S.hardP === 'land3' && S.hard > .16 ? 22 : 4.5); show('slamDown', gnd && S.hard > .2 && S.hardP === 'slamDown' ? 1 : 0, S.hard > .2 ? 30 : 4); show('crouchUp', gnd && S.hard > 0 && (S.hard <= .16 || S.hardP === 'crouchUp') ? .8 : 0, 7); show('hayWind', S.hay >= 0 ? 1 : 0, S.hay >= 0 ? 8 : 20); show('slamFall', P.mode === 'drop' ? 1 : 0, 9); show('hoist', P.held && P.held.car && P.held.throwT == null ? 1 : 0, 9); show('cradle', P.carry ? 1 : 0, 6); upL.to = down ? 1 : 0; upL.rate = down ? 14 : 4;
      if (P.pose !== S.poseWas) { if (S.poseWas) actor.layer('scene').to = 0; if (P.pose) actor.layer('scene', { pose: P.pose === 'hanging' ? hanging : PO[P.pose], to: 1, rate: 4 }); S.poseWas = P.pose; }
      S.facing = P.can.punch && !P.held && !P.pose && C.nearFoe && C.nearFoe(P, S.facing ? 22 : 16); if (G.foes.length) actor._still = 0;   // with someone to fight he doesn't brush his sleeve or roll his neck
    if (S.dust) { if (!actor.next || G.foes.length || (S.hard < .12 && (!gnd || Math.hypot(P.vel.x, P.vel.z) > .3))) { S.dust = false; actor.next = null; } else if (S.hard < .12) actor._still = 99; }   // up from a hard landing with nobody about, he brushes the dust off
      var hv = Math.hypot(P.v.x, P.v.z); if (gnd && !S.atk && !P.pose && !P.held && S.hard <= 0 && S.dash <= 0) { S.ran = hv > 4.6 ? .14 : S.ran - dt; if (S.ran > 0 && az < -12 && (S.wl < .1 || hv < 4)) { S.ran = 0; actor.move(S.wl < .1 ? 'halt' : 'about'); S.abt = wish.x * P.v.x + wish.z * P.v.z < 0; } if (S.wl > .1) { actor.endMove('halt'); var ab = actor.moveOf('about'); if (ab && !ab.fadeOut && wish.x * P.v.x + wish.z * P.v.z > .2 * S.wl) { actor.endMove('about'); if (S.abt) actor.pivot(); } } } else S.ran = 0; actor.drive({ speed: gnd && S.hard < .1 && !(S.atk && !S.atk.go) ? hv : 0, dir: hv > .3 ? M.wrap(Math.atan2(P.v.x, P.v.z) - bodyYaw) : 0, strafe: aim || P.held ? 1 : 0, sprint: gnd && hv > 8 ? 1 : 0, turnRate: tr, accel: gnd && !S.atk && S.hard <= 0 ? M.clamp(az, -30, 30) * .55 : 0, ready: S.facing ? 1 : 0 }); actor.setAim(gnd && !down ? M.clamp(Cam.pitch * .5, -.5, .5) : 0, gnd && !down && !P.pose ? M.clamp(M.wrap(Cam.yaw - bodyYaw), -.9, .9) * .5 : 0); actor.fists.l = actor.fists.r = P.can.punch && (S.atk || S.hay >= 0 || fly || G.foes.length) ? 1 : 0;
      placeHeld(); hands.l.w = hands.r.w = P.held && P.held.car && P.held.throwT == null ? M.sat(P.held.t * 4) : 0; if (hands.l.w) { v0.set(-Math.cos(bodyYaw), 0, Math.sin(bodyYaw)); hands.r.p.copy(P.held.car.p).addScaledVector(v0, .42); hands.l.p.copy(P.held.car.p).addScaledVector(v0, -.42); hands.l.p.y -= .02; hands.r.p.y -= .02; }
      var u = actor.mat.userData.u; u.uTear.value = P.tear; if (u.uPlain) u.uPlain.value = P.plain || 0; u.uHurt.value = Math.max(P.hurtMark, P.tear * .9); face1(u, dt, down, fly, knock);
      if (S.jv) { if ((P.mode === 'leap' || S.hop) && !S.atk && !S.stun) actor.airU = M.sat(.5 - P.vel.y / S.jv * .5); else { S.jv = 0; actor.endMove(/^jump/); } } actor.airborne = !gnd && !down; actor.update(dt); actor.settle(down || gnd && P.pose && P.pose !== 'sit', dt); if (P.after) P.after(dt);
      // what he leaves in the air
      GB.R.speed = M.damp(GB.R.speed, P.mode === 'fly' || S.chase ? M.sat((sp - 40) / 90) : S.stun > 0 && sp > 30 ? .5 : 0, 5, real); GB.R.charge = S.hay >= 0 ? M.sat(S.hay / H.hayT) : M.damp(GB.R.charge || 0, 0, 6, real);
      if (!trails) trails = [F.trail({ col: [1.25, .22, .14], w: .16, life: .42, n: 24, look: 0, a: .85 }), F.trail({ col: [1.15, 1.05, .85], w: .10, life: .55, n: 26, look: 0, a: .7 })]; var tk = !gnd && !down ? M.sat((sp - 26) / 40) : 0; if (tk > .02) { actor.bones.hand_l.getWorldPosition(v0); trails[0].add(v0.x, v0.y, v0.z, tk); actor.bones.foot_r.getWorldPosition(v0); trails[1].add(v0.x, v0.y, v0.z, tk); }
      if (P.spd > H.boom && P.mode === 'fly' && dt > 0) { streakT -= dt; if (streakT <= 0) { streakT = .03; F.puff(P.cpos.x - P.dir.x * 2, P.cpos.y - P.dir.y * 2, P.cpos.z - P.dir.z * 2, 1, { s0: .5, s1: 2.2, speed: .5, col: [1, 1, 1], a: .45, life: .5 }); } }
      F.blob(P.pos.x, W.floor(P.pos.x, P.pos.y + .3, P.pos.z, fl).y, P.pos.z, .55); if (GB.Audio) { if (!wind) wind = GB.Audio.loop('wind'); wind.set(gnd ? 0 : M.sat(sp / 95), .65 + fast * .8); }
      // the dust stays off the two of them
      var ho = S.chase || S.atk && S.atk.f || S.lastT < 1.2 && S.last; F.clr[0].set(P.cpos.x, P.cpos.y, P.cpos.z, 1.7); if (ho && ho.alive) F.clr[1].set(ho.c.x, ho.c.y, ho.c.z, 1.5 * Math.max(1, ho.r * 1.6)); else F.clr[1].w = 0;
      // the camera's place
      var near = !gnd || G.foes.length ? C.nearFoe ? C.nearFoe(P, 45) : null : null, fight = P.can.punch && near; if (!Cam.lockMode) Cam.mode = down ? 'down' : S.chase ? 'chase' : P.mode === 'drop' ? 'slam' : P.mode === 'fly' ? (P.spd > 82 ? 'boost' : 'fly') : P.held ? 'carry' : S.coil > .2 ? 'coil' : fight ? 'fight' : gnd ? P.camMode || 'foot' : 'hover';
    };
    C.nearFoe = function (P, r) { for (var i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (f.alive && !f.ghost && f.c.distanceTo(P.cpos) < r) return f; } return null; };
    P.dispose = function () { actor.dispose(); if (trails) trails.forEach(function (t) { t.end(); }); if (wind) wind.stop(); };
    P.shown = function () { return { mode: P.mode, spd: +P.spd.toFixed(1), hp: P.hp | 0, y: +P.pos.y.toFixed(1), atk: S.atk && S.atk.kind, chase: !!S.chase }; };
    return P;
  };
})();
