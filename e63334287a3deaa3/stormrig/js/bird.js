/*
 * Kittiwake: flying it (SR.Bird). One body with a velocity, in one of a few ways of moving:
 *
 *   ground  runs              air   hangs and slides on its jets, facing where you look
 *   fly     goes where you look, turning no faster than its speed allows: cruise, then flat out
 *   dash    a short hard burst sideways, untouchable      lunge  a punch that crosses the gap      dive  a fist-first drop
 *   push    both palms against something huge: P.push = { p: where the middle of the body goes, yaw, k: how hard 0..1, hl, hr: the palms, up: true to hold it overhead }
 *   tuck   P.tuck = 1: wings folded, and somebody held close in front of the lamp   reach   P.reach = { l, r: { p: a point in the world, w: 0..1, fd, pm: which way fingers and palm point (or not), pole: where the elbow is (or not) } }: hands led by a scene   glass   P.wear(SR.Bird.glass()): the Penny Light's own glass for a lens
 *
 * When things go badly: P.weak (0..1) jets that cut out and half the speed · P.lame (m/s) a dead rig, dragged along on foot ·
 * P.dark no light, no jets, nothing on the glass · P.slump sat on the floor · P.darts sprats that only stun
 *
 * The simulation (step, 60 Hz) only knows positions, speeds and timers. How it looks (draw, every frame) is worked out from
 * those: springs for the lean, the lag of the legs, the bank, and which authored pose is showing. Weapons are in here too,
 * because where the hands go and what comes out of them are one thing; what the shots then hit is SR.Combat's business.
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, G = SR.G, W = SR.W, F = SR.FX, Cam = SR.Cam, C = SR.Combat, V3 = T.Vector3, Q4 = T.Quaternion, TF = SR.TUNING.fly;
  var UP = new V3(0, 1, 0), AX = new V3(1, 0, 0), AZ = new V3(0, 0, 1), v0 = new V3(), v1 = new V3(), v2 = new V3(), v3 = new V3(), q0 = new Q4(), q1 = new Q4(), q2 = new Q4(), eu = new T.Euler(0, 0, 0, 'YXZ'), HIP = .95;
  var A = function () { return SR.Audio || NOA; }, NOA = { play: function () {}, at: function () {}, loop: function () { return { set: function () {}, stop: function () {} }; } };
  var BLUE = [1.1, 2.3, 5.5];

  SR.Bird = function (o) {
    o = o || {};
    var actor = SR.Chars.spawn('kitsuit', {}), suit = SR.Suit.wear(actor, 'kittiwake', { livery: SR.save.livery }); actor.isPlayer = true; actor.atRest = true; actor.noHabits = true; SR.R.scene.add(actor.root); actor.fists = { l: 0, r: 0 };
    var P = { kind: 'bird', actor: actor, suit: suit, pos: new V3(), pp: new V3(), vel: new V3(), cpos: new V3(), c: null, v: new V3(), dir: new V3(0, 0, 1), spd: 0, mode: 'air', yaw: 0, hp: TF.hp, hpMax: TF.hp, hitR: .62, radius: TF.radius, bank: 0, fast: 0, charge: TF.charge, chargeMax: TF.charge,
      dead: false, frozen: false, safe: 0, locks: [], spratT: 0, stormT: 0, dashCool: 0, height: 0, can: { beam: true, sprat: true, storm: true, dash: true, fly: true, melee: true, fire: true }, lagK: .022, hurtT: 9, side: 0 }; P.c = P.cpos;
    var S = { mv: 'blow', combo: 0, fin: false, hop: 0, wl: null, wlK: 0, wo: 0, wn: new V3(), skidT: 0, slid: false, fireT: 0, hand: 0, kick: { l: 9, r: 9 }, armW: 0, coil: -1, coilK: 0, dashT: 0, dashD: new V3(), dashS: 0, launchT: 0, hardT: 0, softT: 9, stun: 0, beam: 0, beamT: 0, beamP: new V3(), beamOn: false, storm: 0, stormT: 0, drink: 0, lunge: null, lungeT: 0, lungeD: 0, blow: 9, flare: 0, punchT: 9, punchS: 1, diveT: 0, diveTo: new V3(), painting: false, paintT: 0, volley: [], volleyT: 0, turn: 0, skim: 0, idle: 0, boomed: false, coyote: 0, wasFly: 0, bobT: Math.random() * 9 };
    P.S = S;
    // springs of the look: lean by acceleration, leg lag, bank
    var acc = new V3(), pv = new V3(), sx = { x: 0, v: 0 }, sz = { x: 0, v: 0 }, sb = { x: 0, v: 0 }, sp = { x: 0, v: 0 }, flyK = 0, skimK = 0, boostK = 0, brakeK = 0, brA = 0, openK = 0, open1 = 0, riseK = 0, gathK = 0, sinkK = 0, reachK = 0, pushK = 0, lungeK = 0, pushT = 1.12, GQ = new T.Quaternion().setFromAxisAngle(UP, Math.PI / 2), airW = 1, bodyYaw = 0, rollA = 0, hoverPitch = 0, jetK = 0, tilt = new Q4(), ys = { x: 0, v: 0 }, tOff = new Q4(), tRaw = new Q4(), tT = 0, tT0 = 1, gndW = null, blowW = 0, hardW = false, diveW = false;
    suit.mat.userData.u.uHero.value.setRGB(.085, .125, .175);   // a thin rim of sky on the suit: against a dark sea one still sees where one is
    var ht = { p: { x: 0, v: 0 }, r: { x: 0, v: 0 }, y: { x: 0, v: 0 } }, HITS = ['hitF', 'hitB', 'hitL', 'hitR'], SOOTY = { blast: 60, blow: 60, flame: 55, slag: 50, spit: 70, shell: 60, flare: 45, arc: 90, debris: 140 }; S.reT = 9; S.reK = 0;   // how a blow throws the whole of it
    var PO = SR.Poses.P, AN = SR.Anim, hands = actor.handAt = { l: { p: new V3(), w: 0, q: new Q4(), qw: 1, pole: new V3() }, r: { p: new V3(), w: 0, q: new Q4(), qw: 1, pole: new V3() } }, palm = { l: SR.Chars.palmOf('kitsuit', 'l'), r: SR.Chars.palmOf('kitsuit', 'r') };

    // ---------------------------------------------------------------- the poses of the air, mixed by hand
    // The four arm bones of that mix, held to a speed an arm can really move at. A weight that starts at full speed (the flight
    // taking over from a sink, the flare coming out of one) swung them 30 degrees in a frame: they gather pace, and keep up.
    var ARMS = [], armAt = -2, frameN = 0, armDt = 0, ARM_V = 8.5 * Math.PI / 180 * 60, ARM_A = ARM_V * 30, aQ = new Q4(), aT = new Q4();
    AN.bones.forEach(function (n, i) { if (/^(upperarm|lowerarm)_[lr]$/.test(n)) ARMS.push({ k: i * 4, q: new Q4(), v: 0 }); });
    function leaving() { return P.mode === 'air' && flyK > .02; }   // (out of flight: the arms are thrown open while the body is still coming up)
    function easeArms(T1, snap) {
      var fresh = snap || armAt < frameN - 1; armAt = frameN;
      for (var i = 0; i < ARMS.length; i++) {
        var a = ARMS[i]; aT.fromArray(T1.q, a.k);
        if (fresh) { a.q.copy(aT); a.v = 0; continue; }
        var d = a.q.angleTo(aT);
        if (d > 1e-4 && armDt > 0) { var v = Math.min(d / armDt, leaving() ? ARM_V * 2 : ARM_V, a.v + ARM_A * armDt, Math.sqrt(2 * ARM_A * d)); a.q.rotateTowards(aT, v * armDt); a.v = v; } else if (armDt > 0) a.v = 0;
        a.q.toArray(T1.q, a.k);
      }
    }
    // A landing slide lets go of its arms onto whatever he does next. Blended with a running arm they can be more than half a turn apart, and the blend then takes the
    // other way round, a swing in three frames. So through the slide and just after it the drawn arms follow no faster than 11 degrees a frame
    // (also when the slide runs out over an edge). In the air the body tips over, the upper arm swings on it and the elbow opens, all at once and the same way: added up, the forearm went
    // round far faster than any one of them. So there each arm bone is also held to a speed of its own against his heading, whatever carries it
    var SL = [], slideT = 0, SL_V = 11 * Math.PI / 180 * 60, AIR_V = 11.5 * Math.PI / 180 * 60, OUT_V = 12 * Math.PI / 180 * 60, sR = new Q4(), sP = new Q4(), sW = new Q4(), sO = new Q4(), sA = new V3(), sB = new V3(); ['upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r'].forEach(function (n) { SL.push({ n: n, q: new Q4(), w: new Q4() }); });
    function slideArms(dt) {
      slideT = actor._fresh > 0 ? 0 : S.skidT > 0 ? .35 : slideT - dt; var free = !(actor._fresh > 0) && !actor.moves.length && !(S.armW > .1), ease = slideT > 0 && free, air = !grounded() && free && dt > 0, out = leaving(), most = (out ? 1.7 * OUT_V : AIR_V) * dt;
      for (var i = 0; i < SL.length; i++) { var a = SL[i], b = actor.bones[a.n]; if (!ease) a.q.copy(b.quaternion); else { a.q.rotateTowards(b.quaternion, SL_V * dt); b.quaternion.copy(a.q); } }
      sR.copy(actor.root.quaternion).invert();
      for (i = 0; i < SL.length; i++) {
        a = SL[i]; b = actor.bones[a.n]; b.parent.getWorldQuaternion(sP).premultiply(sR); sW.copy(sP).multiply(b.quaternion);
        var far = a.w.angleTo(sW); if (!air || far <= (out ? OUT_V * dt : most)) { a.w.copy(sW); continue; }
        sO.copy(a.w); far = Math.min(far, most); a.w.rotateTowards(sW, far);
        // (coming out of flight the arm also turns about its own length, which nobody sees: held to one speed for both it came up late. So there only what it swings is held)
        if (out) { sA.copy(b.children[0].position).normalize(); sB.copy(sA).applyQuaternion(sO); var sw = sB.angleTo(sA.applyQuaternion(a.w)); if (sw > OUT_V * dt) a.w.copy(sO).rotateTowards(sW, far * OUT_V * dt / sw); }
        b.quaternion.copy(sP.invert()).multiply(a.w); a.q.copy(b.quaternion); ease = true;
      }
      if (ease) { actor.bones.upperarm_l.updateMatrixWorld(true); actor.bones.upperarm_r.updateMatrixWorld(true); }
    }
    // (before the armour is put on him: after it, the plates go where the arm would have been and the bare sleeve goes another way)
    var plates = actor.after; actor.after = function (dt) { slideArms(dt); plates(dt); };
    var airL = actor.layer('air', { rate: 5, smooth: false, pose: function (T1, ly, who) {
      AN.copy(T1, PO.hover); AN.mix(T1, PO.hoverB, .5 + .5 * Math.sin(S.bobT * .9)); var fx = M.clamp(sz.x, -1, 1), sd = M.clamp(sx.x, -1, 1), n = 1 - flyK;
      if (fx > .01) AN.mix(T1, PO.lagF, fx * n); else if (fx < -.01) AN.mix(T1, PO.lagB, -fx * n); if (sd > .01) AN.mix(T1, PO.lagR, sd * .8 * n); else if (sd < -.01) AN.mix(T1, PO.lagL, -sd * .8 * n);
      if (riseK > .01) AN.mix(T1, PO.rise, riseK * n); if (gathK > .01) AN.mix(T1, PO.gather, gathK * n); if (sinkK > .01) AN.mix(T1, PO.sink, sinkK * n); if (reachK > .01) AN.mix(T1, PO.reach, reachK * n); if (flyK > .01) { AN.mix(T1, PO.cruise, flyK); if (boostK > .01) AN.mix(T1, PO.boost, boostK * flyK); } if (brA > .01) AN.mix(T1, PO.brake, brA); if (openK > .01) AN.mix(T1, PO.flare, openK * (1 - brA));
      if (HOV.l > .01) AN.mix(T1, PO.lagL, Math.min(1, HOV.l)); if (HOV.r > .01) AN.mix(T1, PO.lagR, Math.min(1, HOV.r)); if (HOV.br > .01) AN.mix(T1, PO.brake, .55 * HOV.br); if (HOV.dn > .01) AN.mix(T1, PO.sink, .45 * HOV.dn); easeArms(T1, who._snap); } });
    // two that never hold still: thrown head over heels, and held in a claw
    var LIVE = { flail: function (T1) { AN.copy(T1, PO.flailA); AN.mix(T1, PO.flailB, .5 + .5 * Math.sin(S.bobT * 11)); }, struggle: function (T1) { var t = S.bobT, k = Math.sin(t * 7.3) + .5 * Math.sin(t * 12.1 + 1); AN.copy(T1, PO.strugA); AN.mix(T1, PO.strugB, M.smooth(.5 + .42 * k)); },
      // a blow, by the time left until it lands (S.blow, less than nothing before that): drawn back, landed, swung on through
      blow: function (T1) { var h = S.punchS > 0 ? 'R' : 'L', n = S.mv, k = M.smooth(M.inv(-.085, -.004, S.blow)), c = M.smooth(M.inv(.03, n === 'blow' ? .20 : .17, S.blow)); AN.copy(T1, PO[n + 'A' + h]); if (k > .001) AN.mix(T1, PO[n + 'B' + h], k); if (c > .001) AN.mix(T1, PO[n + 'C' + h], c); },
      // feet first against a wall: reaching for it, folded up on it, and off it again (S.wl.t: seconds since the boots met it)
      wall: function (T1) { var t = S.wl ? S.wl.t : WALL + .2, k = M.smooth(M.inv(-.01, .075, t)), c = M.smooth(M.inv(WALL - .05, WALL + .05, t)); AN.copy(T1, PO.wallO); if (k > .001) AN.mix(T1, PO.wallL, k); if (c > .001) AN.mix(T1, PO.wallP, c); },
      // coming down hard: pressed right into it, then up to the held shape (S.softT: seconds since the boots met the ground)
      land3: function (T1) { var k = gndW ? 1 - M.smooth(M.inv(.05, .30, S.softT)) : 0; AN.copy(T1, PO.land3); if (k > .001) AN.mix(T1, PO.land3Hit, k); } }, WALL = .24;
    var act = {}; ['land3', 'load', 'crouchUp', 'leap', 'wind', 'beam', 'storm', 'drink', 'paint', 'volley', 'dive', 'brace', 'stand', 'ease', 'push', 'drag', 'slump', 'hitF', 'hitB', 'hitL', 'hitR', 'flail', 'struggle', 'jolt', 'fall', 'skid', 'blow', 'wall'].forEach(function (n) { act[n] = actor.layer(n, { pose: LIVE[n] || PO[n], rate: 7 }); });
    // A hard landing and a landing slide lie with whatever is under them: fist, feet and knee were made for flat ground, so on a slope the whole
    // drawing is turned about the soles to the slope (drawing only). A ledge or a wall beside him is not a slope: the gentler
    // of the two sides is taken, and none at all where they disagree
    var lieQ = new THREE.Quaternion(), lieN = new V3(), lieG = new THREE.Vector2(), lieK = 0, LIE = .5;
    function lieDown(dt, w) {
      lieK = w < lieK ? Math.max(w, lieK - 8 * dt) : M.damp(lieK, w, 30, dt);   // (he leans with it at once, and comes up off it over an eighth of a second)
      if (lieK < .002) { actor.lie = actor.plane = null; return; }
      var x = P.pos.x, z = P.pos.z, y = W.floor(x, P.pos.y + .6, z).y;
      function top(px, pz) { var f = W.floor(px, y + .6, pz).y; return f + W.rise(px, f, pz); }   // (the slope as it is drawn)
      var t0 = top(x, z); function side(dx, dz) { var a = (top(x + dx, z + dz) - t0) / LIE, b = (t0 - top(x - dx, z - dz)) / LIE; return a * b > 0 ? Math.abs(a) < Math.abs(b) ? a : b : 0; }
      // and his arms are thrown out, and one leg back, most of a metre: with a wall there the drawing moves off it (between two walls the side pushes cancel)
      var s = Math.sin(actor.root.rotation.y), c = Math.cos(actor.root.rotation.y);
      function push(dx, dz) { var h = W.ray(x, y + .2, z, dx, 0, dz, 1.2); return h && h.box ? M.clamp(.78 - h.t, 0, .28) : 0; }
      actor.nudge = (push(c, -s) - push(-c, s)) * lieK; actor.nudgeZ = push(-s, -c) * lieK;
      var gx = side(LIE, 0), gz = side(0, LIE), k = Math.min(1, .7 / Math.max(.001, Math.hypot(gx, gz))) * lieK;
      actor.plane = lieG.set(gx * k, gz * k); lieN.set(-gx * k, 1, -gz * k).normalize().applyAxisAngle(UP, -actor.root.rotation.y); actor.lie = lieQ.setFromUnitVectors(UP, lieN);
    }
    function show(n, w, rate, up) { var l = act[n]; l.to = w; if (rate) l.rate = rate; l.mask = up ? SR.Chars.MASK.upper : null; l.space = null; }

    // ---------------------------------------------------------------- the body's own weight
    // Each leg, each arm and the back hang on a spring of their own: they lag when the jets surge, swing on when they stop, are thrown about by a blow, and in a
    // hover they never quite keep still. Only the look: this turns the bones after the poses are mixed (a.flex in chars.js)
    var FX = {}, LIMB = ['tl', 'tr', 'sl', 'sr', 'kl', 'kr', 'al', 'ar', 'ol', 'or', 'bp', 'br', 'hy', 'tn', 'tf'], bq = new T.Quaternion(), qf = new T.Quaternion(), fo = new V3(), XL = new V3(), YU = new V3(), ZF = new V3();
    [[6.4, .30], [7.6, .34], [5.6, .36], [6.6, .36], [8.5, .42], [9.8, .42], [8.2, .38], [9.4, .38], [7.4, .4], [8.6, .4], [8.8, .5], [8, .5], [7, .8], [11, .75], [5.5, .42]].forEach(function (e, i) { FX[LIMB[i]] = { x: 0, v: 0, w: e[0], z: e[1] }; });
    function soft(x) { return x / (1 + Math.abs(x)); }
    // The air of fast flight is not even. It rocks and lifts the whole of them a little all the time, and every few seconds there is a hole in it: a shoulder drops, the legs go the other way and it is caught again.
    // Half as much while aiming, a third with Screen shake off. Only the drawn body: where the hero is, what is hit and where shots go stay the same
    // Straight up from a hover: for a tenth of a second the body is drawn in, then it is pushed out, and it goes a little too far before it settles. The going itself
    // starts with the press; only the look has a windup. Not again within half a second, so tapping the button does not make a jumping jack of them
    var CL = { t: 9, on: false, rest: 0 };
    function climb(dt, gnd, fly) {
      var want = !gnd && !fly && P.mode === 'air' && S.wantUp && !(S.leap > 0), k; CL.rest -= dt; if (CL.on && !want && !gnd && !fly && riseK > .5) { FX.kl.v += 2.6; FX.kr.v += 1.8; FX.ol.v += 1.8; FX.or.v -= 1.8; FX.bp.v += 1.1; }   /* let off the climb: the knees ride up, the arms float out */ if (want && !CL.on && CL.rest <= 0 && P.v.y < 5) { CL.t = 0; CL.rest = .5; } CL.on = want; var was = CL.t; CL.t += dt;
      if (gnd || fly) CL.t = 9; else if (was < .1 && CL.t >= .1) { S.flare = Math.max(S.flare || 0, .8); FX.bp.v -= 2.2; FX.kl.v -= 3; FX.kr.v -= 3; FX.ol.v -= 2; FX.or.v += 2; ht.p.v -= 1.1; }
      gathK = M.damp(gathK, CL.t < .1 ? 1 : 0, CL.t < .1 ? 26 : 15, dt); k = gnd ? 0 : M.sat((P.v.y - 2) / 6) * (1 - flyK); riseK = M.damp(riseK, k, k > riseK ? 9 : 4.5, dt);
    }
    var AIR = { k: 0, r: 0, p: 0, x: 0, y: 0, t: 2 };
    // Hanging still in the air he is never quite still: he breathes, looks about, and the wind shoves him (hard in a storm, lightly on a calm day) and he catches
    // himself: braced against a gust from in front, legs swung under him for one from the side, a drop and a push back up. Only the drawn body, as in fast flight
    var HOV = { k: 0, t: .8, g: 9, kind: 0, s: 1, a: 0, lt: 1.5, look: 0, l: 0, r: 0, br: 0, dn: 0, x: { x: 0, v: 0 }, y: { x: 0, v: 0 } };
    function hang(dt) {
      var H = HOV, still = P.mode === 'air' && !P.dead && !P.grip && !P.pose && !P.push && !P.tuck && !P.reach && flyK < .2 && S.armW < .2 && !(S.storm > 0) && !(S.beam > 0) && !(S.coil >= 0) && Math.hypot(P.v.x, P.v.z) < 2.5 && Math.abs(P.v.y) < 2;
      H.k = M.damp(H.k, still ? 1 : 0, still ? 2 : 9, dt); H.g += dt; var d = Math.min(dt, 1 / 30), storm = !!(G.level && G.level.storm);
      if (still && (H.t -= dt) <= 0) {
        H.t = M.rnd(1.5, 2.9) * (storm ? .8 : 1.25); H.g = 0; H.kind = (H.kind + (Math.random() < .5 ? 1 : 2)) % 3; H.s = -H.s; var a = H.a = (storm ? 1 : .55) * M.rnd(.75, 1.1) * (SR.settings.shake === false ? .35 : 1), s = H.s;
        if (H.kind === 0) { ht.r.v += s * a * 1.1; H.x.v += s * a * .55; FX.ol.v += s * a * 2.4; FX.or.v += s * a * 2.4; FX.sl.v -= s * a * 1.7; FX.sr.v -= s * a * 1.4; FX.br.v -= s * a * .9; }
        else if (H.kind === 1) { ht.p.v -= a * .9; FX.al.v += a * 2; FX.ar.v += a * 1.6; FX.tl.v -= a * 1.6; FX.tr.v -= a * 1.2; FX.bp.v -= a * 1.1; }
        else { H.y.v -= a * .7; FX.kl.v += a * 3; FX.kr.v += a * 2.2; FX.ol.v -= a * 1.8; FX.or.v += a * 1.8; ht.r.v += s * a * .4; }
      }
      // the catch: into the pose that answers the gust, held a moment, and out of it
      var e = H.a * H.k * M.smooth(M.inv(.06, .34, H.g)) * (1 - M.smooth(M.inv(.6, 1.5, H.g)));
      H.l = H.kind === 0 && H.s > 0 ? e : 0; H.r = H.kind === 0 && H.s < 0 ? e : 0; H.br = H.kind === 1 ? e : 0; H.dn = H.kind === 2 ? e : 0;
      if (still && (H.lt -= dt) <= 0) { H.lt = M.rnd(1.6, 3.6); H.look = H.look ? 0 : (Math.random() < .5 ? -1 : 1) * M.rnd(.25, .5); }
      if (dt > 0) { M.spring(H.x, 0, 3.6, .45, d); M.spring(H.y, 0, 4.2, .5, d); }
    }
    function nz(t, k) { return (Math.sin(t * 1.7 + k) + .6 * Math.sin(t * 2.93 + k * 2.1) + .4 * Math.sin(t * 4.71 + k * 3.7)) * .5; }
    function breeze(dt) {
      var A = AIR, t = S.bobT, k = A.k = M.damp(A.k, P.mode !== 'fly' || P.push ? 0 : flyK * (.75 + .45 * P.fast) * (1 - .5 * M.sat(S.armW)) * (SR.settings.shake === false ? .35 : 1), 4, dt);
      A.r = k * .055 * nz(t * .9, 1); A.p = k * .03 * nz(t * .8, 4); A.x = k * .11 * nz(t * .6, 7); A.y = k * .08 * nz(t * .7, 9); if ((A.t -= dt) > 0) return; A.t = M.rnd(1.7, 4.4); if (k < .3) return;
      var s = Math.random() < .5 ? -1 : 1, a = k * M.rnd(.6, 1.1); ht.r.v += s * a * 1.15; ht.p.v += a * M.rnd(-.35, .35); FX.sl.v -= s * a * 1.5; FX.sr.v -= s * a * 1.3; FX.br.v -= s * a * .8; FX.ol.v += s * a * 1.4; FX.or.v += s * a * 1.4; FX[s > 0 ? 'kl' : 'kr'].v += a * 2.2;
    }
    var swK = 1;
    function swing(k, to, dt) { var s = FX[k]; if (dt > 0) M.spring(s, to, s.w, s.z, dt); return s.x * swK; }   // (swK: what they still hold goes with the air's pose; left in, both legs sprang back in one picture as it ended)
    function bend(n, ax, a) { if (Math.abs(a) > .002) SR.Chars.rotWorld(actor.bones[n], qf.setFromAxisAngle(ax, a)); }
    actor.flex = function (dt) {
      if (S.armW > .1) { var kk = Math.exp(-S.kick.l * 11) - Math.exp(-S.kick.r * 11); if (Math.abs(kk) > .02) { bend('spine_02', UP, kk * .11); bend('spine_03', UP, kk * .15); } }   // every shot takes a shoulder back
      var n = airL.w, h = n * (1 - flyK), t = S.bobT, d = Math.min(dt, 1 / 30), i, s; bq.copy(actor.root.quaternion).multiply(actor.tilt); XL.set(1, 0, 0).applyQuaternion(bq); YU.set(0, 1, 0).applyQuaternion(bq); ZF.set(0, 0, 1).applyQuaternion(bq);
      if (n < .01) { // on foot only the dead suit has any of this: it sways from boot to boot and the arms swing like clappers
        if (!(P.lame && !P.slump)) return; var a = actor.phase * 6.2832, k = Math.min(1, P.v.length() / .9), c = Math.cos(a - .5), e = Math.sin(a - .9); bend('spine_01', ZF, .11 * c * k); bend('spine_02', XL, .05 * Math.cos(a * 2) * k); bend('Head', ZF, -.10 * c * k); bend('Head', XL, .06 * Math.cos(a * 2 + 1) * k); bend('upperarm_l', XL, .26 * e * k); bend('upperarm_r', XL, -.26 * e * k); bend('lowerarm_l', XL, -.12 * (1 + e) * k); bend('lowerarm_r', XL, -.12 * (1 - e) * k); return; }
      swK = M.smooth(n);
      // what pulls at them: the push the body is getting, the other way round, and the air it moves through
      fo.copy(acc).multiplyScalar(-.021).addScaledVector(P.v, -.028 * (1 - flyK)); var g = n * M.lerp(1, .34, flyK) * (1 - .7 * pushK), fz = soft(fo.dot(ZF)), fx = soft(fo.dot(XL)), fy = soft(fo.dot(YU) * 1.3), up = Math.max(0, fy), idle = h * (1 - .6 * M.sat(P.v.length() / 14)) * (1 - .85 * riseK), fast = P.fast, wob = flyK * (.045 + .02 * fast), aw = AIR.k, lk;
      for (i = 0; i < 2; i++) {
        s = i ? 'r' : 'l'; lk = i ? -1 : 1; var ph = i * 2.6 + .5 * Math.sin(t * .31 + i), th = swing('t' + s, g * (-fz * .95 - up * .5) + idle * .085 * Math.sin(t * 1.13 + ph) + wob * (.75 + .6 * nz(t * .7, 3 + i)) * Math.sin(t * (6.1 - i * .7) + i * 3.14), d), sd = swing('s' + s, g * fx * .75 + idle * .035 * Math.sin(t * .74 + ph) + aw * .035 * nz(t * 1.1, 5 + i), d), kn = swing('k' + s, g * (Math.max(0, fz) * .35 + up * .95 + Math.max(0, -fz) * .30) + idle * .13 * (1 + Math.sin(t * .97 + 1.1 + ph)) + wob * .8 * (.75 + .6 * nz(t * .7, 3 + i)) * Math.sin(t * (6.1 - i * .7) + i * 3.14 - 1), d);
        bend('thigh_' + s, XL, th); bend('thigh_' + s, ZF, sd); bend('calf_' + s, XL, Math.max(-.07, kn)); bend('foot_' + s, XL, .35 * Math.max(0, kn));
        bend('upperarm_' + s, XL, swing('a' + s, -g * fz * .55 + idle * .06 * Math.sin(t * .91 + ph * 1.7) + aw * .06 * nz(t * 1.6, 11 + i * 2), d)); bend('upperarm_' + s, ZF, swing('o' + s, g * (fx * .45 + lk * up * .55) + idle * .06 * lk * Math.sin(t * .83 + ph) + aw * .05 * nz(t * 1.4, 17 + i * 2), d));
      }
      var bp = swing('bp', g * fz * .24 + idle * .03 * Math.sin(t * .8) + aw * .035 * nz(t * 1.1, 21), d), br = swing('br', -g * fx * .22 + idle * .028 * Math.sin(t * .61 + 1) + aw * .045 * nz(t, 25), d); bend('spine_01', XL, bp * .45); bend('spine_01', ZF, br * .45); bend('spine_03', XL, bp * .55); bend('spine_03', ZF, br * .55); bend('Head', XL, -bp * .6); bend('Head', ZF, -br * .6);
      var br2 = HOV.k * Math.sin(t * 1.9); bend('spine_02', XL, -.028 * br2); bend('spine_03', XL, -.035 * br2); bend('Head', XL, .045 * br2); bend('upperarm_l', ZF, .045 * br2); bend('upperarm_r', ZF, -.045 * br2);   // breathing
      var hy = swing('hy', flyK > .1 ? flyK * (1 - .6 * M.sat(S.armW)) * M.clamp(-S.turn * .34, -.5, .5) : HOV.k * HOV.look, d); bend('neck_01', UP, hy * .4); bend('Head', UP, hy * .6); if (aw > .02) { bend('Head', YU, -(AIR.r + ht.r.x) * .7 * flyK); bend('Head', XL, -(AIR.p + ht.p.x) * .7 * flyK); }
      // a turn in flight is led from the top: the chest rolls into it ahead of the hips and curves toward it, and the legs come after, late, and swing once past straight
      var T1n = flyK > .1 ? flyK * (1 - .8 * M.sat(S.armW)) * M.clamp(-S.turn * .55, -1, 1) : 0, ld = swing('tn', T1n, d), tf = swing('tf', T1n, d);
      bend('spine_02', YU, -ld * .16); bend('spine_03', YU, -ld * .20); bend('spine_02', ZF, -ld * .12); bend('spine_03', ZF, -ld * .14);
      for (i = 0; i < 2; i++) { s = i ? 'r' : 'l'; var inner = M.sat(i ? -tf : tf); bend('thigh_' + s, ZF, tf * .24); bend('calf_' + s, XL, inner * .5); bend('upperarm_' + s, ZF, (i ? -1 : 1) * M.sat(i ? -ld : ld) * .42); }
    };

    // ================================================================ the simulation
    // so much higher or lower between two steps, and nothing else about them changes (behind a cloud: SR.Clouds.hide)
    P.shift = function (y) { for (var tn in trail) trail[tn].end(); trail = {}; P.pos.y += y; P.pp.y += y; P.cpos.y += y; };
    P.place = function (x, y, z, yaw) { for (var tn in trail) trail[tn].end(); trail = {}; P.pos.set(x, y, z); P.pp.copy(P.pos); P.vel.set(0, 0, 0); P.cpos.set(x, y + HIP, z); P.yaw = bodyYaw = yaw || 0; P.dir.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); P.spd = 0; AIR.k = 0; var g = W.floor(x, y + .5, z); P.mode = y - g.y < .3 && !g.water ? 'ground' : 'air'; if (P.mode === 'ground') P.pos.y = P.pp.y = g.y; S.hardT = S.stun = S.beam = S.storm = S.dashT = 0; S.lunge = null; S.wl = null; S.wlK = S.wo = S.skidT = S.hop = 0; S.slid = false; pv.set(0, 0, 0); actor._fresh = 3; airW = airL.w = P.mode === 'ground' ? 0 : 1; actor.root.position.copy(P.pos); sx.x = sz.x = sb.x = 0; flyK = boostK = brakeK = brA = openK = open1 = 0; suit.stamp++; };
    var tc = { n: 0 }, fl = {}, wish = new V3(), mid = new V3(), flat = new V3();
    function grounded() { return P.mode === 'ground'; }
    // how far round the roll of a side dash is, 0..1: it is wound up and comes to rest, where at one even speed it started and stopped dead and the hips popped
    function rolled(u) { var a = .22, d = .38, v = 1 / (1 - (a + d) / 2); return u < a ? v * u * u / (2 * a) : u > 1 - d ? 1 - v * (1 - u) * (1 - u) / (2 * d) : v * (u - a / 2); }
    function setMode(m) { if (P.mode === m) return; var was = P.mode; P.mode = m; if (m !== 'fly' && m !== 'dive') S.tiE = 1; S.tti = 9; if (m === 'fly') { v0.copy(P.vel); var vl = v0.length(); if (vl > 1) v0.divideScalar(vl); if (vl < 20 || v0.dot(Cam.fwd) < .5) { P.dir.copy(Cam.fwd); P.spd = Math.max(18, vl * M.sat(v0.dot(Cam.fwd))); } else { P.dir.copy(v0); P.spd = vl; } S.wasFly = 0; S.boomed = false; } if (was === 'fly') S.wasFly = P.spd; if (m === 'ground') S.coyote = .1; else S.load = 0; SR.emit('birdMode', m, was); }
    function solidMove(dt) { // the ball at the body's middle through the world, in steps shorter than itself
      var L = P.vel.length() * dt, n = Math.max(1, Math.ceil(L / .4)), hit = null, sh = dt / n; mid.copy(P.pos); mid.y += HIP;
      for (var i = 0; i < n; i++) { mid.addScaledVector(P.vel, sh); W.touch(mid, P.radius, tc); if (tc.n) { var into = -(P.vel.x * tc.x + P.vel.y * tc.y + P.vel.z * tc.z); if (into > 0) { P.vel.x += tc.x * into; P.vel.y += tc.y * into; P.vel.z += tc.z * into; if (!hit || into > hit.into) hit = { into: into, x: tc.x, y: tc.y, z: tc.z, box: tc.box, mat: tc.mat }; } } }
      if (SR.Water && SR.Water.on) { var s = SR.Water.height(mid.x, mid.z) + .75; if (mid.y < s) { var dn = -P.vel.y; if (dn > 0) { P.vel.y = Math.max(P.vel.y, 0); if (!hit) hit = { into: dn, x: 0, y: 1, z: 0, water: true }; } mid.y = M.damp(mid.y, s, 18, dt); if (mid.y < s - .5) mid.y = s - .5; } }
      P.pos.copy(mid); P.pos.y -= HIP; return hit;
    }
    function takeoff(k) { var p = P.pos; F.ring(p.x, p.y + .1, p.z, .5, 4.5 * k, .45, [.6, .57, .52], { look: 1, a: .5 }); F.puff(p.x, p.y + .1, p.z, 7 * k, { s0: .4, s1: 2.6, speed: 4 * k, col: [.42, .4, .37], area: .4 }); F.glow(p.x, p.y + (SR.R.post ? .1 : .9), p.z, (SR.R.post ? 3.4 : 2.2) * k, [1, 2, 4.4], .16);   // (with no bloom to soften it, the ground cuts a low flash off along a ruled line)
      A().play('jetKick', { vol: .7 * k }); Cam.kick(-.03 * k); SR.haptic('fire', 1.4); }
    // which way the ground he came down on faces, one axis at a time, so the broken stone lies along a slope (at a step or an edge it stays flat)
    function drawnAt(x, y, z) { var f = W.floor(x, y, z).y; return f + W.rise(x, f, z); }   // (the ground as it is seen)
    function lieX(p, dx, dz) { var e = .8, y0 = drawnAt(p.x, p.y + 1.2, p.z), a = drawnAt(p.x + dx * e, p.y + 1.2, p.z + dz * e) - y0, b = y0 - drawnAt(p.x - dx * e, p.y + 1.2, p.z - dz * e); return Math.abs(a - b) > .15 || Math.abs(a + b) > 1.6 * e ? 0 : -(a + b) / (2 * e); }
    function touchdown(into, dive) {
      var p = P.pos, g = W.floor(p.x, p.y + .6, p.z, fl); setMode('ground'); p.y = g.water ? p.y : g.y; var hard = into > 15 || dive, hs = Math.hypot(P.vel.x, P.vel.z), keen = wish.lengthSq() > .1, slip = !hard && hs > (keen ? 12.5 : 8.5), kv = dive ? .15 : hard ? Math.min(.4, 9 / hs) : slip || keen ? Math.min(.92, 20 / hs) : .6; P.vel.x *= kv; P.vel.z *= kv; P.vel.y = 0; S.softT = 0; S.slid = hs * kv > 5; if (slip) {   // (fast enough it slides; at a run it runs on)
        S.skidT = M.clamp(hs * .034, .34, .7); S.skidS = -S.skidS || 1; A().play('scrape', { vol: .8 }); Cam.kick(-.03); SR.haptic('land', .6); }
      if (!hard) { F.puff(p.x, p.y + .05, p.z, 4, { s0: .3, s1: 1.4, speed: 1.6, area: .3 }); A().play('landS'); Cam.kick(-.02); return; }
      S.hardT = dive ? .72 : .6; var r = dive ? TF.slamR : 5; F.ring(p.x, p.y + .12, p.z, .6, r * 1.15, .5, [.62, .58, .5], { look: 1, a: .65 }); if (dive) F.ring(p.x, p.y + .2, p.z, .4, r * .9, .28, [1.6, 3, 6], { a: .5 }); F.chips(p.x, p.y + .1, p.z, 0, 1, 0, dive ? 26 : 12, [.17, .155, .14], { speed: 9, size: 1.4 }); F.puff(p.x, p.y + .1, p.z, dive ? 16 : 9, { s0: .6, s1: 3.6, speed: 5, col: [.42, .39, .35], area: .6 }); if (!g.water) F.mark(p.x, drawnAt(p.x, p.y + 1.2, p.z), p.z, lieX(p, 1, 0), 1, lieX(p, 0, 1), dive ? 6 : 3, dive ? -.6 : -.4, 40, g.mat); Cam.kick(-.10, 0, .02); Cam.shake(dive ? .75 : .45); Cam.punch(dive ? 10 : 5); SR.haptic('land'); A().play(dive ? 'slam' : 'landH'); SR.hitstop(dive ? .07 : .03);
      if (dive) { Cam.level(-.20, .62); F.arcs(p.x, p.y + .5, p.z, 3, 6); F.light(P.cpos, 40, .4, [.5, .75, 1], 26); C.blast(v0.copy(p).setY(p.y + .4), TF.slamR, TF.slam, { kind: 'dive', force: 15, los: false }); P.charge = Math.min(P.chargeMax, P.charge + .12); } else C.blast(v0.copy(p).setY(p.y + .4), 4, 24, { kind: 'slam', force: 8 }); SR.emit('landed', into, dive);
    }

    P.step = function (dt) {
      var In = SR.In, ctl = !P.frozen && !P.dead && S.stun <= 0, mx = ctl ? In.move.x : 0, my = ctl ? In.move.y : 0, on = function (a) { return ctl && In.down(a); }, hit = function (a) { return ctl && In.pressed(a); }, ask = function (a) { if (!ctl || P.auto || !In.want(a)) return false; In.spend(a); return true; }; if (P.frozen || P.dead) In.forget(); if (P.auto) { mx = P.auto.x || 0; my = P.auto.y || 0; var AU = P.auto; on = function (a) { return !!AU[a]; }; hit = function () { return false; }; }
      P.over = S.lunge && S.hump ? 2.4 : 0; if (S.wl && (P.dead || P.adrift || S.wl.t < 0 && P.mode !== 'fly')) S.wl = null; P.pp.copy(P.pos); var cy = Cam.yaw, sn = Math.sin(cy), cs = Math.cos(cy), wl; wish.set(sn * my - cs * mx, 0, cs * my + sn * mx); wl = wish.length();
      if (SR.Use && ctl && !P.auto && SR.Use.list.length) SR.Use.step(dt, P); P.dashCool -= dt; P.spratT -= dt; P.stormT -= dt; P.hurtT += dt; S.softT += dt; S.punchT += dt; S.blow += dt; S.stun -= dt; P.safe -= dt; S.bobT += dt; S.kick.l += dt; S.kick.r += dt; if (S.hardT > 0) S.hardT -= dt; if (S.skidT > 0) { S.skidT = grounded() ? S.skidT - dt : 0; if (S.skidT > .1) grind(); } if (S.slid) hold(wl); P.charge = Math.min(P.chargeMax, P.charge + TF.chargeRegen * dt * (P.sky || 1)); if (P.hurtT > TF.regenDelay && !P.dead) P.hp = Math.min(P.hpMax, P.hp + TF.regen * dt);
      if (P.dead) { P.vel.y -= 16 * dt; P.vel.x *= 1 - dt; P.vel.z *= 1 - dt; var dh = solidMove(dt); if (dh && dh.into > 4 && !S.fell) { S.fell = true; F.sparks(P.pos.x, P.pos.y + .3, P.pos.z, 0, 1, 0, 24); F.puff(P.pos.x, P.pos.y, P.pos.z, 8, { s1: 3 }); Cam.shake(.6); A().play('landH'); } setAir(dt); return; }
      if (P.adrift) { P.vel.y = Math.max(-52, P.vel.y - 15 * dt); solidMove(dt); setAir(dt); return; }
      weapons(dt, on, hit, ask); if (P.push) { S.wl = null; stepPush(dt); return; } if (S.wl && stepWall(dt)) { setAir(dt); return; } if (P.weak) sputter(dt);
      var firing = S.armW > .3 || S.beam > 0, busy = S.beam > 0 || S.storm > 0;
      // ---- a burst to the side: tap Shift with A, S or D
      if (hit('sprint') && P.can.dash && P.dashCool <= 0 && !busy && S.hardT < .3 && (Math.abs(mx) > .5 && my < .5 || my < -.4)) { S.dashT = TF.dashT; P.dashCool = TF.dashCool; S.dashD.copy(wish).normalize(); S.dashS = Math.abs(mx) > Math.abs(my) ? Math.sign(mx) : 0; S.dashB = my < -.4; P.safe = TF.dashT * .85; S.lunge = null; if (P.mode === 'fly') setMode('air'); if (grounded()) P.pos.y += .05; burst(S.dashD); if (C.shake(P)) SR.emit('shaken'); A().play('dash'); SR.haptic('fire', 1.4); Cam.punch(4); }
      if (S.dashT > 0) { S.dashT -= dt; var dk = .35 + .65 * M.smooth(S.dashT / TF.dashT * 1.6); v0.copy(S.dashD).multiplyScalar(TF.dash * dk); P.vel.x = v0.x; P.vel.z = v0.z; if (grounded()) { W.move(P.pos, P.vel.x * dt, P.vel.z * dt, .34, 1.75); stick(dt); } else { P.vel.y = M.damp(P.vel.y, 0, 6, dt); solidMove(dt); } setAir(dt); return; }
      // ---- the punch that closes the gap
      if (S.lunge) { stepLunge(dt); setAir(dt); return; }
      if (P.mode === 'dive') { stepDive(dt); setAir(dt); return; }
      // ---- ground
      if (grounded()) {
        var sp0 = firing ? 4.4 : on('sprint') ? TF.sprint : TF.run; if (S.load > 0) sp0 *= .4; if (S.hardT > 0 || busy || S.coil >= 0) sp0 = S.hardT > 0 ? 0 : 2.2; if (P.lame) sp0 = P.slump ? 0 : P.lame * (1 + .34 * Math.cos((actor.phase - .13) * 6.2832)); actor.limp = M.damp(actor.limp || 0, P.lame && !P.slump ? 1 : 0, 4, dt); if (P.planted) sp0 = 0; flat.copy(wish).multiplyScalar(sp0); var ac = (P.lame ? 2.6 : S.skidT > 0 && wl > .05 ? 21 : wl > .05 ? TF.accel : 30) * dt; v0.set(flat.x - P.vel.x, 0, flat.z - P.vel.z); var dl = v0.length(); if (dl > ac) v0.multiplyScalar(ac / dl); P.vel.x += v0.x; P.vel.z += v0.z; P.vel.y = 0;
        if (S.hardT < .3 && !busy) { if (S.load > 0) { S.load -= dt; if (S.load <= 0) { S.load = 0; setMode('air'); P.vel.y = 10; S.liftT = .25; S.leap = .5; takeoff(.8); P.pos.y += .06; } } else if (hit('jump') && P.can.jump !== false) { S.load = .1; A().play('hatch', { vol: .4, rate: 1.5 }); } else if (on('sprint') && my > -.3 && P.can.fly && (wl < .3 || my > .45) && In.held('sprint') > .13 || (P.auto && P.auto.sprint)) { S.launchT += dt; if (S.launchT > .1) { P.vel.set(P.vel.x * 1.4, 13, P.vel.z * 1.4); setMode('fly'); P.spd = 26; P.dir.copy(Cam.fwd); if (P.dir.y < .22) { P.dir.y = .22 + (.0 - Math.min(0, P.dir.y)) * .1; P.dir.normalize(); } S.liftT = .5; S.leap = .35; P.pos.y += .12; takeoff(1.25); Cam.punch(7); A().play('launch'); S.launchT = 0; } } else S.launchT = 0; }
        if (grounded()) { if (Math.abs(P.vel.x) + Math.abs(P.vel.z) > .01) W.move(P.pos, P.vel.x * dt, P.vel.z * dt, .34, 1.75); stick(dt); } setAir(dt); return;
      }
      // ---- flying
      S.liftT = (S.liftT || 0) - dt;
      if (P.mode === 'air' && on('sprint') && P.can.fly && !busy && my > -.3 && !(Math.abs(mx) > .5 && my < .5) && S.stun <= 0) { setMode('fly'); if (P.spd < 30) { P.spd = Math.max(P.spd, 30); burst(P.dir); Cam.punch(5); A().play('jetKick', { vol: .9 }); } }
      if (P.mode === 'fly' && (!on('sprint') || busy)) setMode('air');
      if (P.mode === 'fly') {
        S.wasFly += 0; var look = Cam.fwd, sf = M.sat((P.spd - 20) / (TF.boost - 20)), rate = M.lerp(TF.turn, TF.turnFast, sf); v0.copy(look); edge(dt); lid(dt); if (over() > 0) { v0.y = Math.min(v0.y, steep()); v0.normalize(); } if (S.liftT > 0 && v0.y < .18) { v0.y = .18; v0.normalize(); } var ang = P.dir.angleTo(v0), stp = Math.min(ang, Math.min(rate, ang * 5.5) * dt); if (ang > 1e-4) { v1.crossVectors(P.dir, v0); if (v1.lengthSq() < 1e-8) v1.copy(UP); v1.normalize(); P.dir.applyAxisAngle(v1, stp).normalize(); S.turn = -v1.y * stp / dt * Math.sign(1); } else S.turn = 0;
        S.flyT = (S.flyT || 0) + dt; var dn = -P.dir.y, top = M.lerp(TF.cruise, TF.boost, M.smooth(Math.min(1, S.flyT / TF.ramp))); top += dn > 0 ? (TF.dive - TF.boost) * dn * M.sat(S.flyT) : top * dn * .28; if (firing) top *= .82; if (P.weak) top *= 1 - .66 * P.weak; P.spd = M.damp(P.spd, top, P.spd < top ? 1.9 : .9, dt); if (P.spd < TF.cruise * .85 && !P.weak) P.spd = Math.min(top, P.spd + 34 * dt);
        P.side = M.damp(P.side, mx * TF.strafe, 4, dt); var rise = (on('jump') ? 1 : 0) - (on('crouch') ? 1 : 0); S.vup = M.damp(S.vup || 0, rise * 14, 4, dt); P.vel.copy(P.dir).multiplyScalar(P.spd).addScaledVector(Cam.right, P.side); P.vel.y += S.vup;
        S.boomT = (S.boomT || 0) - dt; if (P.spd > TF.boost * .93 && !S.boomed && S.boomT <= 0) { S.boomed = true; S.boomT = 5; F.ring(P.cpos.x, P.cpos.y, P.cpos.z, .5, 6.5, .5, [.86, .9, .94], { n: P.dir, a: .42, look: 1 }); Cam.punch(9); Cam.shake(.28); A().play('sonic'); SR.haptic('boom', .5); SR.emit('sonic'); } if (P.spd < TF.boost * .7) S.boomed = false;
        ahead(); var h = solidMove(dt); if (h) crash(h, dt); if (P.spd > 52) through();
      } else {
        S.flyT = 0; P.side = 0; S.turn = 0; S.vup = 0; var hv = firing || S.coil >= 0 || S.painting ? TF.hoverAim : TF.hover; if (busy) hv = 1.5; if (P.weak) hv *= 1 - .4 * P.weak; if (S.hardT > 0) hv *= .3; var up = busy ? 0 : on('jump') ? TF.rise : on('crouch') ? -TF.sink : 0, spd = Math.hypot(P.vel.x, P.vel.z), g = W.floor(P.pos.x, P.pos.y + .3, P.pos.z, fl); P.height = P.pos.y - g.y; S.wantUp = up > 0; if (up < 0 && P.height < 5 && !g.water) up = -Math.max(2.6, P.height * 2.6); if (S.liftT > 0) up = Math.max(up, 5); if (over() > 0) up = Math.min(up, M.lerp(TF.rise, -4, over())); edge(dt);
        flat.copy(wish).multiplyScalar(hv); v0.set(flat.x - P.vel.x, 0, flat.z - P.vel.z); var k2 = spd > hv * 1.25 ? TF.brake : wl > .05 ? TF.hoverK * 1.5 : 2.3; v0.multiplyScalar(1 - Math.exp(-k2 * dt)); P.vel.x += v0.x; P.vel.z += v0.z; P.vel.y = M.damp(P.vel.y, up + (up ? 0 : Math.sin(S.bobT * 1.5) * .22), Math.abs(P.vel.y) > 14 ? 3 : 5, dt);
        if (g.water && P.height < 1.2 && up <= 0) P.vel.y = Math.max(P.vel.y, (1.2 - P.height) * 4);
        if (!busy && P.height > .8) offWall(dt);
        var vyb = P.vel.y, h2 = solidMove(dt); g = W.floor(P.pos.x, P.pos.y + .4, P.pos.z, fl); P.height = P.pos.y - g.y;
        if (h2 && h2.water) { if (h2.into > 9) F.splash(P.pos.x, P.pos.y, P.pos.z, 1.4); } else if (P.height < .22 && up <= 0 && !g.water && (S.liftT || 0) <= 0) touchdown(-vyb); else if (h2 && h2.into > 20) crash(h2, dt);
      }
      setAir(dt);
    };
    // hanging in the air with a wall at the back there is no room for the eye: it sat in the hero's neck, and whoever one aimed at was behind a shoulder. So the jets'
    // own wash off the wall carries them clear of it, as far as the eye needs (2.4 m), if there is anywhere to go. Not in an alley
    var HOUSE = { noWater: true, skip: function (b) { return b.lattice || Math.min(b.hx, b.hz) < .25 && (Math.max(b.hx, b.hz) < .4 || b.y1 - b.y0 < .5); } };   // (ironwork, posts and beams are no walls)
    function offWall(dt) {
      var x = -Math.sin(Cam.yaw), z = -Math.cos(Cam.yaw), h = W.ray(P.cpos.x, P.cpos.y, P.cpos.z, x, 0, z, 2.4, HOUSE); if (!h) return; var gap = 2.4 - h.t, l = Math.hypot(h.nx, h.nz), nx = l > .3 ? h.nx / l : -x, nz = l > .3 ? h.nz / l : -z;
      if (W.ray(P.cpos.x, P.cpos.y, P.cpos.z, nx, 0, nz, 1.2 + gap, HOUSE)) return; var v = Math.min(4.5, gap * 4) - (P.vel.x * nx + P.vel.z * nz); if (v > 0) { v *= 1 - Math.exp(-9 * dt); P.vel.x += nx * v; P.vel.z += nz * v; }
    }
    // Above a hundred knots the suit goes straight through a lantern: that is tin and glass, and this is plate with two jets behind it. (A little wider than the shoulders: it asks for nerve, not for a
    // steady hand.) It costs next to no speed, and pays a little charge
    function through() {
      for (var i = 0; i < G.foes.length; i++) {
        var f = G.foes[i]; if (f.kind !== 'wisp' || !f.alive || f.ghost) continue; v0.copy(f.c).sub(P.pp); v0.y -= HIP; v1.subVectors(P.pos, P.pp); var k = M.sat(v0.dot(v1) / Math.max(1e-6, v1.lengthSq())); if (v0.addScaledVector(v1, -k).lengthSq() > 4.4) continue;
        var at = f.c.clone(); C.hit(f, 200, { kind: 'ram', from: P.cpos.clone(), dir: P.dir.clone(), at: at, force: 12 }); P.spd *= .97; P.safe = Math.max(P.safe, .3); P.charge = Math.min(P.chargeMax, P.charge + .06); F.arcs(at.x, at.y, at.z, 1.8, 5); F.ring(at.x, at.y, at.z, .4, 5, .34, [.8, .9, 1.1], { n: P.dir, a: .5, look: 1 }); SR.hitstop(.045); Cam.shake(.34); Cam.kick(.03, 0, M.rnd(-.05, .05)); Cam.punch(6); SR.haptic('hit', 1.5); A().play('punch'); SR.emit('ram', f);
      }
    }
    // A wall dead ahead, and no turning any more: the legs come round for it a fifth of a second before (S.wl.t runs up to nothing and on from it)
    var AIRY = { noWater: true };
    function ahead() {
      var w = S.wl; if (w && w.t >= 0) w = null; S.wl = null; if (P.spd < 34) return; v1.copy(P.vel).divideScalar(P.vel.length() || 1); var h = W.ray(P.pos.x, P.pos.y + HIP, P.pos.z, v1.x, v1.y, v1.z, P.spd * .21 + P.radius, AIRY); if (!h || h.box && h.box.smash || h.ny > .55 || h.ny < -.55) return; var c = -(v1.x * h.nx + v1.y * h.ny + v1.z * h.nz); if (c < .66 || c * P.spd < 34) return;
      w = w || { n: new V3(), p: new V3(), t: 0 }; w.n.set(h.nx, h.ny, h.nz).normalize(); w.p.set(P.pos.x + v1.x * h.t, P.pos.y + HIP + v1.y * h.t, P.pos.z + v1.z * h.t); w.t = -Math.max(.001, (h.t - P.radius / c) / P.spd); S.wl = w;
    }
    // on the wall: knees folded, held for a moment by nothing but the speed, and off it again. Whoever is looking away from it by then with Shift down goes that way at once
    function stepWall(dt) {
      var w = S.wl; if (w.t < 0) return false; if (P.mode !== 'air' || P.grip || P.pose) { S.wl = null; return false; } var was = w.t; w.t += dt;
      if (w.t < WALL) { P.vel.set(0, 0, 0); return true; }
      if (was < WALL) {
        var n = w.n; F.puff(w.p.x, w.p.y - .5, w.p.z, 5, { s0: .3, s1: 1.8, speed: 2.4, col: [.4, .38, .35] }); A().play('jetKick', { vol: .8 }); SR.haptic('fire', 1.2);
        if (!P.frozen && !P.auto && SR.In.down('sprint') && P.can.fly && Cam.fwd.dot(n) > .12) { S.stun = 0; P.vel.copy(Cam.fwd).multiplyScalar(44); setMode('fly'); P.dir.copy(Cam.fwd); P.spd = 44; burst(P.dir); Cam.punch(8); A().play('launch', { vol: .7 }); solidMove(dt); return true; }
        P.vel.copy(n).multiplyScalar(11); P.vel.y += 4; S.liftT = .16; burst(n); }
      if (w.t > WALL + .3) S.wl = null; return false;
    }
    // held against the side of something: goes where P.push says, as fast as it goes
    function stepPush(dt) { if (P.mode !== 'air') setMode('air'); v0.copy(P.push.p).sub(P.pos); v0.y -= HIP; P.vel.copy(v0).multiplyScalar((1 - Math.exp(-13 * dt)) / dt); P.pos.addScaledVector(P.vel, dt); P.height = P.pos.y - W.floor(P.pos.x, P.pos.y + .3, P.pos.z, fl).y; P.v.copy(P.vel); }
    // the jets come and go
    function sputter(dt) { S.cut = (S.cut || 0) - dt; S.cutT = (S.cutT == null ? 1.4 : S.cutT) - dt; if (S.cutT <= 0) { S.cut = M.rnd(.16, .46); S.cutT = S.cut + M.rnd(.8, 2.1); A().play('empty', { vol: .7, rate: M.rnd(.7, .9) }); A().play('zapWall', { vol: .3, rate: .7 }); Cam.kick(.02, M.rnd(-.02, .02), M.rnd(-.03, .03)); F.arcs(P.cpos.x, P.cpos.y, P.cpos.z, .7, 3); F.puff(P.cpos.x, P.cpos.y, P.cpos.z, 3, { s0: .2, s1: 1.5, col: [.1, .1, .1], a: .6 }); } if (S.cut > 0 && !grounded()) { P.vel.y -= 26 * P.weak * dt; if (P.mode === 'fly') { S.vup = M.damp(S.vup || 0, -9 * P.weak, 6, dt); P.spd *= 1 - .9 * P.weak * dt; } } }
    // how far into the cloud we are (0 .. 1): nobody flies through the ceiling. And at the edge of the chart the gale turns you round
    function over() { var c = G.level && G.level.top || SR.Clouds.lid(); return G.level && G.level.top ? M.sat((P.pos.y - c) / 45) : M.sat((P.pos.y - c + 60) / 105); }
    // up there the view comes down with the suit: held up against it, the suit used to turn over on its head in front of a picture of the sky
    function steep() { var k = over(); return G.level && G.level.top ? M.lerp(.25, -.16, k) : M.lerp(1, -.14, M.smooth(k)); }
    function lid(dt) { var k = over(); if (k <= 0) { S.lidT = (S.lidT || 0) - dt; return; } var to = Math.asin(M.clamp(steep(), -1, 1)); if (Cam.pitch > to) Cam.pitch += (to - Cam.pitch) * (1 - Math.exp(-(2 + 5 * k) * dt)); if (k > .3 && !(G.level && G.level.top) && (S.lidT || 0) <= 0) { S.lidT = 14; SR.Hud.toast('Too thin to climb higher'); } }
    function edge(dt) {
      S.edgeT = (S.edgeT || 0) - dt; var B = W.bounds, C0 = W.ring; if (C0) { ring(C0, dt); return; } if (W.road || !B || B.x1 - B.x0 < 900) return; var q = 150, x = M.sat((P.pos.x - B.x1 + q) / 110) - M.sat((B.x0 + q - P.pos.x) / 110), z = M.sat((P.pos.z - B.z1 + q) / 110) - M.sat((B.z0 + q - P.pos.z) / 110), k = Math.min(1, Math.hypot(x, z)); if (k <= 0) return;
      var d = M.wrap(Cam.yaw - Math.atan2(x, z)); if (Math.abs(d) < 2.3) Cam.yaw += (d < 0 ? -1 : 1) * k * 2.4 * dt; if (k > .3) { v1.set(-x, 0, -z).normalize(); if (P.mode === 'air') P.vel.addScaledVector(v1, 60 * k * dt); if (S.edgeT <= 0) { S.edgeT = 12; SR.Hud.toast('The gale turns you back'); } }
    }
    // inside the storm wall: W.ring = { x, z, r }. The wind takes hold of you, and hands you back
    function ring(c, dt) {
      var x = P.pos.x - c.x, z = P.pos.z - c.z, d = Math.hypot(x, z), k = M.sat((d - c.r + 34) / 40); if (k <= 0) return; x /= d; z /= d; var a = M.wrap(Cam.yaw - Math.atan2(x, z)); if (P.mode === 'fly' && Math.abs(a) < 2.0) Cam.yaw += (a < 0 ? -1 : 1) * k * k * 3.4 * dt; v1.set(-x, 0, -z); if (P.mode === 'air') P.vel.addScaledVector(v1, 95 * k * dt); if (d > c.r) { P.pos.x -= x * (d - c.r) * Math.min(1, dt * 7); P.pos.z -= z * (d - c.r) * Math.min(1, dt * 7); } if (k > .4 && Math.random() < dt * 26 * k) F.p({ x: P.cpos.x + x * M.rnd(2, 14) + M.rnd(-9, 9), y: P.cpos.y + M.rnd(-7, 7), z: P.cpos.z + z * M.rnd(2, 14) + M.rnd(-9, 9), vx: z * 40, vy: 2, vz: -x * 40, life: .8, s0: 3, s1: 9, r: .12, g: .14, b: .17, a: .4, tile: F.TILE.BILLOW, look: 1 }); if (k > .5 && S.edgeT <= 0) { S.edgeT = 9; Cam.shake(.4); A().play('stormWall', { vol: .5 }); }
    }
    function stick(dt) { var g = W.ground(P.pos.x, P.pos.z, P.pos.y, .5); if (P.pos.y - g.y > .55) { setMode('air'); P.vel.y = 0; } else P.pos.y = P.pos.y < g.y ? M.damp(P.pos.y, g.y, 22, dt) : Math.max(g.y, P.pos.y - 9 * dt); P.height = 0; if (SR.Water && SR.Water.on && P.pos.y < SR.Water.level - .2) { setMode('air'); P.vel.y = 6; } }
    function setAir(dt) { P.v.copy(P.pos).sub(P.pp).divideScalar(dt); if (P.mode !== 'air' && P.mode !== 'ground') P.height = P.pos.y - W.floor(P.pos.x, P.pos.y + .3, P.pos.z, fl).y; }
    // (the flames themselves jump out and go along: a flash would stay behind as a ball of light)
    function burst(d) { S.flare = 1; F.light(P.cpos, 9, .16, [.45, .7, 1], 10); F.ring(P.cpos.x, P.cpos.y, P.cpos.z, .3, 3, .32, [.84, .88, .94], { n: d, a: .4, look: 1 }); }
    // what flying into things costs: never the last of the hull, and nothing on Easy
    function smack(d, h) { if (P.god || P.safe > 0 || SR.settings.difficulty === 'easy') return; d = Math.min(d, P.hp - 12); if (d > 1) P.hurt(d, { kind: 'crash', dir: v2.set(h.x, h.y, h.z).clone(), at: P.cpos.clone(), force: 0 }); }
    function crash(h, dt, mv) {
      var k = h.into, p = mid; if (h.water) { S.skim = .12; if (k > 26) { var hard = M.sat((k - 45) / 45); F.splash(P.pos.x, SR.Water.height(P.pos.x, P.pos.z), P.pos.z, 3 + 2.5 * hard); Cam.shake(.4 + .4 * hard); A().play('splashL'); P.spd *= .55 - .2 * hard; if (hard > 0) { SR.hitstop(.05 * hard); smack(4 + 14 * hard, h); } } P.dir.y = Math.max(P.dir.y, .02); P.dir.normalize(); return; }
      var x = p.x - h.x * P.radius, y = p.y - h.y * P.radius, z = p.z - h.z * P.radius; if (h.box && h.box.smash && P.spd > 24) { h.box.smash(P); P.spd *= .92; return; }
      if (k > 34 && P.mode === 'fly' && k > P.spd * .62) { // flat into it: the suit takes it, the wall does not
        if (h.y > .75) { P.vel.set(P.dir.x * 6, -k, P.dir.z * 6); touchdown(k); return; } P.spd = 0; P.vel.set(h.x, h.y, h.z).multiplyScalar(9); P.vel.y += 3; setMode('air'); S.stun = .42; if (!mv && Math.abs(h.y) < .6) { S.wl = { n: new V3(h.x, h.y, h.z).normalize(), p: new V3(x, y, z), t: 0 }; P.vel.set(0, 0, 0); } F.sparks(x, y, z, h.x, h.y, h.z, 30, { speed: 13 }); F.puff(x, y, z, 10, { s0: .6, s1: 3.4, speed: 4, col: [.4, .38, .35] }); F.chips(x, y, z, h.x, h.y, h.z, 16, [.18, .17, .15], { speed: 9 }); F.mark(x, y, z, h.x, h.y, h.z, 4.4, -.55, 40, h.box && h.box.mat); Cam.shake(.7); Cam.kick(.06, 0, .05); A().play('landH'); SR.haptic('boom', .8); if (k > 45) { SR.hitstop(.05); smack(6 + (k - 45) * .3, h); } return; }
      if (P.mode === 'fly') { v0.set(h.x, h.y, h.z); var into = -P.dir.dot(v0); if (into > 0) { P.dir.addScaledVector(v0, into + .04).normalize(); P.spd *= 1 - Math.min(.5, into) * .5; } }
      if (k > 3 && Math.random() < .7) { F.sparks(x, y, z, h.x, h.y, h.z, 4 + k * .3, { speed: 7 }); if (Math.random() < .3) A().play('scrape', { vol: .5 }); Cam.shake(Math.min(.12, k * .008)); }
    }

    // ---------------------------------------------------------------- fists
    // where one goes: on a giant the nearest place that can be hurt, on anybody else the middle of them. f.leap: come from further off
    var gr = new V3(); function grip(f) { var q = f.grip && f.grip(P.cpos, gr); if (q) return q; gr.copy(f.c); return f.r; }
    function melee() {
      var A0 = C.aim, best = null, bs = 1e9; if (P.mode !== 'ground' && (P.height > 5 && Cam.pitch < -.42 || P.height > 9 && !near())) { startDive(); return; }
      for (var i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (!f.alive || f.ghost) continue; var r = grip(f); v0.subVectors(gr, P.cpos); var d = v0.length() - r, a = v0.normalize().angleTo(Cam.fwd); if (d > TF.lunge + (f.leap || 0) || a > .9) continue; var s = d + a * 14; if (s < bs && W.los(P.cpos.x, P.cpos.y, P.cpos.z, gr.x, gr.y, gr.z)) { bs = s; best = f; } }
      // (three in a row, and the third one throws them: up from the hip off the ground, both fists down from overhead in the air)
      S.combo = S.punchT < 1.05 ? S.combo + 1 : 0; var fin = S.fin = S.combo === 2; if (fin) S.combo = -1; if (best) grip(best); S.mv = best && best.rag && grounded() && gr.y < P.pos.y + .72 && gr.y > P.pos.y - .6 ? 'low' : !fin ? 'blow' : grounded() ? 'up' : 'ham';   // (and down on one knee for whoever is lying there already)
      S.punchT = 0; S.punchS = -S.punchS; if (best) { S.lunge = best; S.lungeT = 0; bs = grip(best); S.lungeD = M.clamp((gr.distanceTo(P.cpos) - bs - .95) / 52, fin || S.mv === 'low' ? .19 : .11, .34); S.hump = best.hump ? best.hump(P.cpos) : 0; S.blow = -S.lungeD; P.safe = Math.max(P.safe, .5); if (P.mode === 'fly') setMode('air'); grip(best); burst(v0.subVectors(gr, P.cpos).normalize()); A().play('dash', { vol: .7 }); } else { S.blow = fin ? -.15 : -.09; A().play('whoosh', fin ? { rate: .8 } : null); v0.copy(Cam.fwd).setY(0).normalize(); P.vel.addScaledVector(v0, 6); }
      function near() { for (var i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (!f.alive) continue; var r = grip(f); if (gr.distanceTo(P.cpos) - r < TF.lunge + (f.leap || 0)) return true; } return false; }
    }
    P.melee = melee;
    // the way there takes as long as the arm needs (S.lungeD), so the fist and the one who is hit meet on the same step, however near they stood
    function stepLunge(dt) {
      var f = S.lunge, fr = grip(f); S.lungeT += dt; v0.copy(gr).sub(P.pos); v0.y -= HIP; var low = S.mv === 'low' && grounded(); if (low) v0.y = 0; var d = v0.length(), reach = low ? .72 : fr + .95, go = d - reach, left = S.lungeD - S.lungeT; P.yaw = Math.atan2(v0.x, v0.z);
      if (go <= .04 + (f.vel ? f.vel.length() * dt * 1.3 : 0) && left <= dt * .5 || S.lungeT > S.lungeD + .3) { S.lunge = null; S.blow = 0; if (d <= reach + .8 && f.alive) { v0.normalize(); if (v0.y < .1) v0.y = .1; var at = v1.copy(P.pos).setY(P.pos.y + 1.25).addScaledVector(v0, d - fr * .7).clone(); if (low) at.copy(gr); var fin = S.fin, up = S.mv === 'up'; C.hit(f, TF.punch * (fin ? 1.5 : 1), { kind: 'punch', from: P.cpos.clone(), dir: v0.clone().setY(up ? 1.1 : low ? .3 : fin ? -.35 : v0.y + .25).normalize(), at: at, force: fin ? 22 : 15, thrown: up ? [13, .7] : fin ? [21, .16] : null }); if (fin) finish(at, v0, up); F.arcs(at.x, at.y, at.z, 1.6, 4); F.p({ x: at.x, y: at.y, z: at.z, life: .06, s0: 1.6, s1: 2.4, r: 3.4, g: 5, b: 8, tile: F.TILE.FLASH }); F.ring(at.x, at.y, at.z, .2, 2.2, .3, [.7, .74, .8], { n: v0, a: .4, look: 1 }); F.sparks(at.x, at.y, at.z, v0.x, v0.y, v0.z, 18, { speed: 12 }); F.light(at, 26, .2, [.6, .8, 1], 14); SR.hitstop(fin ? .13 : .085); Cam.shake(fin ? .6 : .38); Cam.kick(.03, S.punchS * .03, S.punchS * .03); Cam.punch(-3); A().play('punch'); SR.haptic('hit', 1.4); recoil(f, v0, 5); return; } P.vel.multiplyScalar(.12); return; }
      v0.normalize(); S.lungeA = M.clamp(1.0 - Math.asin(M.clamp(v0.y, -1, 1)) * .9, -.2, 2.3); P.vel.copy(v0).multiplyScalar(M.clamp(go / Math.max(dt, left), 0, 62)); if (S.hump && S.lungeT < S.lungeD * .5) P.vel.y += S.hump * Math.PI * Math.cos(Math.PI * S.lungeT / S.lungeD) / S.lungeD; if (grounded()) { P.vel.y = 0; if (Math.abs(v0.y) > .35) { setMode('air'); P.pos.y += .1; } else { W.move(P.pos, P.vel.x * dt, P.vel.z * dt, .34, 1.75); stick(dt); return; } } solidMove(dt);
    }
    // iron on stone: sparks and dust off the boot that is out in front
    // nobody slides off an edge they did not steer for (a step down, that is: a slope of up to 35 degrees is not one)
    function hold(wl) {
      var sp = Math.hypot(P.vel.x, P.vel.z); if (!grounded() || sp < 3 || wl > .05) { S.slid = false; return; } var d = Math.max(.4, sp * .05) / sp, e = W.ground(P.pos.x + P.vel.x * d, P.pos.z + P.vel.z * d, P.pos.y, .5); if (P.pos.y - e.y > .5 + d * sp * .7) { P.vel.x *= .6; P.vel.z *= .6; }
    }
    // the slide is seen from behind: a fan of hot grit off the boot and a wall of dust left standing where he has been
    function grind() {
      var b = actor.bones[S.skidS < 0 ? 'ball_r' : 'ball_l'], sp = Math.hypot(P.vel.x, P.vel.z); if (!b || sp < 5) return; b.getWorldPosition(v0); var k = 1 / sp, fast = sp > 12; F.sparks(v0.x, drawnAt(v0.x, P.pos.y + 1.2, v0.z) + .05, v0.z, P.vel.x * k * .5, .9, P.vel.z * k * .5, fast ? 6 : 3, { speed: 4 + sp * .4, spread: 1, size: 1.8 });
      if ((S.skidP = (S.skidP || 0) + 1) % 2 === 0) F.puff(v0.x, P.pos.y + .1, v0.z, fast ? 2 : 1, { s0: .45, s1: 2.6, speed: 1.6, a: .55, col: [.5, .47, .42], area: .5 });
    }
    function finish(at, d, up) {
      F.ring(at.x, at.y, at.z, .3, 4.6, .42, [.86, .9, .98], { n: d, a: .5, look: 1 }); F.sparks(at.x, at.y, at.z, d.x * .4, up ? 1 : -.7, d.z * .4, 26, { speed: 15 }); F.arcs(at.x, at.y, at.z, 2.2, 3); S.flare = 1; Cam.punch(-3); A().play('jetKick', { vol: .7, rate: .85 }); A().play('landH', { vol: .5, rate: 1.2 });
      if (grounded()) { F.ring(P.pos.x, P.pos.y + .1, P.pos.z, .5, 3.6, .4, [.6, .57, .52], { look: 1, a: .5 }); F.puff(P.pos.x, P.pos.y + .1, P.pos.z, 6, { s0: .3, s1: 1.4, speed: 4.6, a: .45, col: [.42, .4, .37], area: .6 }); }
    }
    // A fist on something that moves (a gunboat makes eleven metres a second): whoever stopped dead there was run over by her cabin. They come off it backwards and up, and go along with it
    function recoil(f, d, k) { if (grounded() || !f.grip) { P.vel.multiplyScalar(.12); return; } P.vel.set(-d.x, 0, -d.z).normalize().multiplyScalar(k); P.vel.y = 2.6 + k * .3; if (S.hump) { P.vel.multiplyScalar(.3); P.vel.y = 10; } if (f.vel) { P.vel.x += f.vel.x; P.vel.z += f.vel.z; } S.liftT = S.hump ? .34 : .16; S.hump = 0; }   // (from astern the cabin is at their back: up, then)
    // over water a dive is for what floats there: it follows it, and comes down on it instead of into the sea where it was a second ago
    function under(f) { if (!f || !f.alive || !f.grip || !W.floor(f.c.x, f.c.y, f.c.z, fl).water) return null; var r = grip(f); return r && P.cpos.y - gr.y > 1.5 && gr.distanceTo(P.cpos) < 80 ? r : null; }
    function startDive() { var s = C.aim, g; v0.subVectors(s.p, P.cpos); if (v0.y > -4 || s.t > 160) { v0.copy(Cam.fwd).setY(0).normalize().multiplyScalar(6); g = W.floor(P.pos.x + v0.x, P.pos.y, P.pos.z + v0.z, fl); S.diveTo.set(P.pos.x + v0.x, g.y, P.pos.z + v0.z); } else S.diveTo.copy(s.p); S.diveF = under(s.foe) ? s.foe : under(s.lock) ? s.lock : null; setMode('dive'); S.diveT = 0; P.safe = 2; Cam.punch(6); A().play('diveCry'); }
    // down on top of it, feet and fist: as hard as on a quay, and up again
    function board(f, d, l) {
      var at = v1.copy(P.pos).addScaledVector(d, l).clone(); setMode('air'); C.hit(f, TF.slam, { kind: 'dive', from: P.cpos.clone(), dir: d.clone(), at: at, force: 15 }); C.blast(at, TF.slamR * .7, TF.slam * .6, { kind: 'dive', force: 12, skip: f }); F.arcs(at.x, at.y, at.z, 2.4, 6); F.p({ x: at.x, y: at.y, z: at.z, life: .06, s0: 2.4, s1: 3.6, r: 3.4, g: 5, b: 8, tile: F.TILE.FLASH }); F.ring(at.x, at.y, at.z, .4, 5, .34, [1.6, 3, 6], { a: .5, n: UP }); F.sparks(at.x, at.y, at.z, 0, 1, 0, 26, { speed: 15, size: 1.3 }); F.light(at, 40, .3, [.6, .8, 1], 22);
      P.charge = Math.min(P.chargeMax, P.charge + .12); P.safe = .5; S.diveF = null; S.hump = 0; recoil(f, d, 4); P.vel.y = 9; S.liftT = .3; Cam.level(-.20, .62); Cam.kick(-.08, 0, .02); Cam.shake(.6); Cam.punch(8); SR.hitstop(.08); SR.haptic('land', 1.2); A().play('slam'); SR.emit('landed', P.spd, true);
    }
    function stepDive(dt) {
      S.diveT += dt; var df = S.diveF, dr = df && under(df); if (dr) S.diveTo.copy(gr); else S.diveF = null; v0.copy(S.diveTo).sub(P.pos); v0.y -= .4; var d = v0.length(); v0.normalize(); P.dir.copy(v0); if (S.diveT < .2) { P.vel.multiplyScalar(1 - 6 * dt); P.vel.y = M.damp(P.vel.y, 7, 9, dt); solidMove(dt); return; }      // a breath at the top
      P.spd = M.damp(P.vel.length(), 105, 5, dt); if (dr && d < dr + .9 + P.spd * dt) { board(df, v0, d - dr * .7); return; } P.vel.copy(v0).multiplyScalar(P.spd); var h = solidMove(dt), g = W.floor(P.pos.x, P.pos.y + .8, P.pos.z, fl); S.tti = g.water && !dr ? 9 : Math.min(d, (P.pos.y - g.y) / Math.max(.1, -v0.y)) / Math.max(20, P.spd); if (h || d < P.spd * dt * 1.5 || P.pos.y - g.y < .4 || S.diveT > 3) { if (g.water || h && h.water) { setMode('air'); F.splash(P.pos.x, g.y, P.pos.z, 4); F.ring(P.pos.x, g.y + .2, P.pos.z, .5, 10, .5, [.7, .78, .8], { look: 1, a: .6 }); C.blast(P.pos, TF.slamR, TF.slam, { kind: 'dive', force: 12 }); P.vel.set(0, 12, 0); S.liftT = .4; Cam.shake(.6); A().play('splashL'); } else touchdown(P.spd, true); P.safe = .4; }
    }

    // ---------------------------------------------------------------- weapons
    var o1 = new V3(), d1 = new V3();
    function muzzle(s, out) { out.copy(suit.fist[s]); out.y -= P.up || 0; return out; }   // (from where the fist is, not where it is drawn on the paving)
    function weapons(dt, on, hit, ask) {
      // a press is remembered until the body is free for it (ask: In.want), a click shorter than the arm takes to come up fires all the same
      if (hit('fire')) S.tap = .4; S.tap = Math.max(0, (S.tap || 0) - dt);
      var aim = C.sight(P), can = P.can, busy = S.beam > 0 || S.storm > 0 || S.lunge || P.mode === 'dive' || S.dashT > 0 || S.hardT > .25;
      // sparkcasters: left, right, left, right
      var fire = (on('fire') || S.tap > 0) && can.fire && !busy && S.coil < 0; S.fireT -= dt; S.want = fire ? 1 : Math.max(0, (S.want || 0) - dt * 2.2); S.upT = S.want > 0 ? (S.upT || 0) + dt : 0; if (fire && S.armW > .9 && (hands[S.hand ? 'l' : 'r'].w > .8 || S.upT > .16) && S.fireT <= 0) { S.fireT = 1 / TF.boltRate; S.tap = 0; S.hand ^= 1; bolt(S.hand ? 'r' : 'l', false); }
      // held in both hands, then let go
      if ((on('aim') || S.coil >= 0 && S.coil < .24) && can.fire && !busy) { if (S.coil < 0) { S.coil = 0; A().play('coil'); } S.coil = Math.min(TF.heavyT * 1.6, S.coil + dt); S.want = 1; } else if (S.coil >= 0) { if (S.coil > .22 && !busy) { bolt('l', true, M.sat(S.coil / TF.heavyT)); bolt('r', true, M.sat(S.coil / TF.heavyT)); v0.copy(Cam.fwd).multiplyScalar(-7 * S.coil / TF.heavyT); if (!grounded()) P.vel.add(v0); Cam.kick(.05, 0, 0); Cam.punch(6); Cam.shake(.24); SR.haptic('boom', .5); } S.coil = -1; S.want = .55; }
      S.armW = M.approach(S.armW, S.want > 0 ? 1 : 0, S.want > 0 ? 15 : 3.2, dt);
      // sprats: hold to paint, let go to send
      if (can.sprat && P.spratT <= 0 && !busy && on('sprat')) { if (!S.painting) { S.painting = true; S.paintT = 0; P.locks.length = 0; A().play('paintOn'); } S.paintT -= dt; if (S.paintT <= 0) paint(); } else if (S.painting) { S.painting = false; if (!busy) volley(); else P.locks.length = 0; }
      if (S.volley.length) { S.volleyT -= dt; if (S.volleyT <= 0) { S.volleyT = .055; var m = S.volley.shift(); sprat(m); } } P.locks = P.locks.filter(function (f) { return f.alive; });
      if (can.melee && !busy && ask('melee')) melee();
      if (can.beam && !busy && ask('beam')) { if (P.charge >= 1) { S.beam = .001; S.beamT = 0; S.beamOn = false; P.charge -= 1; A().play('beamWind'); SR.emit('beamStart'); } else { A().play('empty'); SR.emit('noCharge'); } }
      if (S.beam > 0) stepBeam(dt);
      if (S.storm > 0) stepStorm(dt, on); else if (can.storm && P.stormT <= 0 && !busy && G.level && G.level.storm && !(SR.Use && SR.Use.near) && ask('storm')) { S.storm = .001; S.stormT = 0; A().play('stormCall'); }
    }
    // out of the casters: a small star at the glove, gone after two or three pictures, and a few needles ahead of it. Nothing big or round: that hid the one who fires
    function flash(p, d, k) {
      var s = k ? .52 + .3 * k : .46, i; F.p({ x: p.x + d.x * .14, y: p.y + d.y * .14, z: p.z + d.z * .14, vx: P.v.x, vy: P.v.y, vz: P.v.z, life: k ? .05 : .045, s0: s, s1: s * 1.3, r: 2.6, g: 4.7, b: 9.5, tile: F.TILE.FLASH, rot: M.rnd(0, 6.28) }); var g = k ? .8 : .45; F.p({ x: p.x, y: p.y, z: p.z, vx: P.v.x, vy: P.v.y, vz: P.v.z, life: .06, s0: g, s1: g * 1.4, r: .5, g: 1, b: 2.3, tile: F.TILE.GLOW });
      for (i = 0; i < (k ? 7 : 3); i++) { var v = M.rnd(16, 34) * (k ? 1.4 : 1); F.p({ x: p.x, y: p.y, z: p.z, vx: d.x * v + P.v.x + M.rnd(-6, 6), vy: d.y * v + P.v.y + M.rnd(-6, 6), vz: d.z * v + P.v.z + M.rnd(-6, 6), life: M.rnd(.07, .13), s0: k ? .05 : .028, r: 2.4, g: 4.4, b: 8.5, tile: F.TILE.STREAK, mode: 1, stretch: .028 }); }
    }
    // what is strong about a charged one is round the hero, not on top of them: a front of air thrown out of its way, and thin rings where it went, one after the other, as far as it goes
    function front(p, d, k) { F.ring(p.x + d.x * .5, p.y + d.y * .5, p.z + d.z * .5, .2, .75 + .75 * k, .17, [.5, .95, 2.1], { n: d, a: .34 }); for (var i = 0; i < 4; i++) { var q = [7, 17, 33, 58][i]; F.ring(p.x + d.x * q, p.y + d.y * q, p.z + d.z * q, .12, (.7 + q * .024) * (.6 + .5 * k), .42, [.6, 1.2, 2.7], { n: d, a: .75, delay: q / TF.boltSpeed }); } }
    function bolt(s, heavy, k) {
      var wall = false; muzzle(s, o1); if (W.ray(P.cpos.x, P.cpos.y + .4, P.cpos.z, v0.subVectors(o1, P.cpos).normalize().x, v0.y, v0.z, o1.distanceTo(P.cpos), { noWater: true })) { o1.copy(P.cpos).setY(P.cpos.y + .4); wall = true; } C.lead(o1, TF.boltSpeed, v1); d1.subVectors(v1, o1).normalize(); if (d1.dot(Cam.fwd) < .3) d1.copy(Cam.fwd); if (heavy) { d1.x += M.rnd(-.004, .004); d1.y += M.rnd(-.004, .004); d1.normalize(); }
      var shot = C.shoot({ p: o1, d: d1, speed: TF.boltSpeed, dmg: heavy ? TF.heavy * (.35 + .65 * k) : TF.bolt, kind: heavy ? 'heavy' : 'bolt', heavy: heavy, r: heavy ? .5 : .24, home: C.aim.foe || C.aim.lock, homeK: heavy ? 3 : 2, blast: heavy && k > .8 ? 3.4 : 0, force: heavy ? 12 : 4 }); S.kick[s] = 0; if (heavy && s === 'r') front(o1, d1, k); if (muz.length < 8) muz.push({ s: s, heavy: heavy, k: k, d: d1.clone(), p: wall ? o1.clone() : null, shot: shot });
      if (!heavy) { Cam.kick(.0035, s === 'l' ? .002 : -.002, 0); A().play('bolt', { rate: M.rnd(.95, 1.06) }); SR.haptic('fire', .8); } else A().play('heavy'); SR.emit('shot', o1, heavy);
    }
    // what is seen at the glove is put there when this picture has posed the hand: the step that fires only knows where the hand was in the last one, a metre behind in fast flight
    var muz = [];
    function muzzles() {
      for (var i = 0; i < muz.length; i++) { var m = muz[i], p = m.p || suit.fist[m.s]; flash(p, m.d, m.heavy ? .5 + .5 * m.k : 0); if (P.v.lengthSq() < 400) F.arcs(p.x, p.y, p.z, m.heavy ? .9 : .32, 1);   // (a crackle stays where it is made: fast, it would hang in the air behind)
        F.light(p, m.heavy ? 22 : 9, .1, [.5, .75, 1], m.heavy ? 16 : 9); if (!m.p && m.shot) m.shot.muz = { ref: actor.root.position, off: p.clone().sub(actor.root.position) }; }
      muz.length = 0;
    }
    function paint() {
      S.paintT = .085; if (P.locks.length >= TF.spratMax) return; var best = null, bs = 1e9, far = false; for (var i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (!f.alive || f.ghost || f.far === false) continue; v0.subVectors(f.aim || f.c, Cam.pos); var L = v0.length(); var a = v0.divideScalar(L).angleTo(Cam.fwd); if (a > .3) continue; if (L > TF.spratRange) { far = far || L < 900 && a < .2; continue; } var n = 0; for (var j = 0; j < P.locks.length; j++) if (P.locks[j] === f) n++; var need = Math.min(f.lockMax || 6, Math.ceil(f.hp / (TF.sprat * .8))); if (n >= need) continue; var s = a * 3 + n * .6 + L * .001; if (s < bs && W.los(Cam.pos.x, Cam.pos.y, Cam.pos.z, (f.aim || f.c).x, (f.aim || f.c).y, (f.aim || f.c).z)) { bs = s; best = f; } } if (best) { P.locks.push(best); A().play('lock', { rate: 1 + P.locks.length * .035 }); } P.tooFar = far && !P.locks.length;   // the only ones in view are out of reach: the glass says so
    }
    function volley() { var n = P.locks.length; S.volley = n ? P.locks.slice() : [null, null, null, null]; S.volleyT = .06; S.volN = 0; S.volP = C.aim.p.clone(); P.locks.length = 0; P.spratT = TF.spratCool * (n > 5 ? 1 : .75); S.volShow = .7; A().play('hatch'); SR.emit('volley', n); }
    function sprat(f) { var s = S.volN++ % 2 ? 'r' : 'l', by = suit.rig.by['sprat_' + s]; suit.at('sprat_' + s, by.def.pivot, o1); v0.copy(UP).multiplyScalar(13).addScaledVector(Cam.fwd, 6).addScaledVector(Cam.right, (s === 'r' ? 1 : -1) * M.rnd(3, 9)).add(v1.copy(P.vel).multiplyScalar(.7)); v0.y += M.rnd(-2, 3); C.launch({ p: o1, v: v0, foe: f, to: f ? null : v1.copy(S.volP).add(v2.set(M.rnd(-2, 2), M.rnd(-1, 1), M.rnd(-2, 2))).clone(), dmg: P.darts ? 90 : TF.sprat, r: 3.6, dart: !!P.darts, speed: P.darts ? 60 : 95 }); F.puff(o1.x, o1.y, o1.z, 2, { s0: .2, s1: 1.1, a: .5, col: [.8, .78, .76] }); A().play('sprat', { rate: M.rnd(.92, 1.1), vol: .7 }); Cam.kick(.006); SR.haptic('fire'); }
    // the Big Light
    function stepBeam(dt) {
      S.beam += dt; var t = S.beam, big = P.big > 1 ? P.big : 1; if (!S.beamOn) { if (t > TF.beamWind * (big > 1 ? .55 : 1)) { S.beamOn = true; S.beamT = 0; A().play('beamFire'); Cam.shake(.6); Cam.punch(13); Cam.kick(.05); SR.hitstop(.05); if (SR.settings.flashes) SR.R.flash.set(.16, .13, .08); SR.haptic('boom'); if (big > 1) { Cam.punch(9); F.light(suit.lens, 180, .7, [.7, .85, 1], 90); A().play('thunder'); } if (!grounded()) P.vel.addScaledVector(Cam.fwd, -9); } return; }
      S.beamT += dt; o1.copy(suit.lens); o1.y -= P.up || 0; var near = C.aim.foe ? null : C.near(.055); d1.subVectors(P.beamAt || (near ? near.aim || near.c : C.aim.p), o1);   // (it bends up to three degrees toward somebody)
      if (d1.length() < 3 || d1.normalize().dot(Cam.fwd) < .5 && !P.beamAt) d1.copy(Cam.fwd); S.beamD = S.beamD || new V3(); if (S.beamT <= dt * 1.5) S.beamD.copy(d1); S.beamD.lerp(d1, 1 - Math.exp(-13 * dt)).normalize(); if (!grounded()) P.vel.addScaledVector(S.beamD, -5 * dt);
      S.burnT = (S.burnT || 0) - dt; var hot = S.burnT <= 0 ? 3 : 0; if (hot) S.burnT = .03; var ex = C.pierce(o1, S.beamD, TF.beamLen, 1.15 * big, function (f, ft, part) { v2.copy(o1).addScaledVector(S.beamD, ft); C.hit(f, TF.beamDps * dt, { kind: 'beam', from: o1, dir: S.beamD.clone(), at: v2.clone(), force: 7, part: part, tick: true }); if (hot-- > 0) burn(v2, S.beamD, (f.trace ? 1 : .6) * (big > 1 ? 1.5 : 1)); });
      S.beamOpen = ex.t > TF.beamLen - 1;   // nothing in its way
      S.beamP.copy(o1).addScaledVector(S.beamD, ex.t); var e = S.beamP; Cam.shake(dt * 1.5); SR.haptic('beam'); S.beamFx = (S.beamFx || 0) - dt; if (S.beamFx <= 0) { S.beamFx = .045; if (ex.wall) { var w = ex.wall; F.sparks(e.x, e.y, e.z, w.nx, w.ny, w.nz, 10, { speed: 15, size: 1.4 }); F.puff(e.x, e.y, e.z, 2, { s0: .8, s1: 4, speed: 3, col: [.3, .28, .26] }); F.mark(e.x, e.y, e.z, w.nx, w.ny, w.nz, 2.6, 1, 18); F.chips(e.x, e.y, e.z, w.nx, w.ny, w.nz, 3, [.18, .16, .14], { speed: 11 }); if (w.box && w.box.hit) w.box.hit(TF.beamDps * .045, 'beam', e, S.beamD); } else if (ex.wet) { var fs = Math.min(2.6, 1 + ex.t / 70); F.steam(e.x, e.y, e.z, v2.set(M.rnd(-2, 2), 8 + 5 * fs, M.rnd(-2, 2)), 5, 2.6 * fs); F.splash(e.x, e.y, e.z, 1.5 * fs); S.foamN = ((S.foamN || 0) + 1) % 3; if (!S.foamN) F.foam(e.x, e.y, e.z, 3.4 * fs, 5); F.p({ x: e.x, y: e.y + .5, z: e.z, life: .09, s0: 9 * fs, s1: 10 * fs, r: 1.5, g: .82, b: .30, tile: F.TILE.GLOW, mode: 2 }); } F.light(e, 26, .12, [1, .72, .34], 14); along(o1, S.beamD, ex.t, big); C.blast(e, 3.2, 22, { kind: 'beam', force: 6 }); }
      SR.emit('beam', o1, S.beamD, ex.t, dt); if (S.beamT > TF.beamT * (big > 1 ? 1.25 : 1)) { S.beam = 0; S.beamOn = false; P.big = 1; A().play('beamEnd'); SR.emit('beamEnd'); }
    }
    // on its way it lights the sea under it (three of the water's own lamps, carried along it), and rings run along it
    var seaL = null; function along(o, d, far, big) {
      var H = SR.Water, i, l, t; if (!seaL && H && H.on) { seaL = [0, 1, 2].map(function () { return { p: [0, 0, 0], col: P.glass ? [1.5, .60, .15] : [1.4, .84, .32], k: 0 }; }); seaL.forEach(function (l) { H.lamps.push(l); }); H.pick(); }
      if (seaL) for (i = 0; i < 3; i++) { l = seaL[i]; t = Math.min(far, 170) * [.07, .32, .78][i]; l.p[0] = o.x + d.x * t; l.p[1] = o.y + d.y * t; l.p[2] = o.z + d.z * t; t = l.p[1] - H.level; l.k = t > .3 ? [1, 3.6, 7][i] * Math.min(1.8, big) * M.sat(1.25 - t / 30) : 0; }   // (from high up it would only be a brown stain)
      // (each ring stays where it is born; one after the other, further out each time, they run)
      S.ringN = ((S.ringN || 0) + 1) % 3; if (!S.ringN && far > 8) { t = 3 + (S.beamT * 85) % Math.min(56, far - 5); var rr = (.42 + t * .024) * Math.sqrt(big); F.ring(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t, rr, rr * 2.1, .3, P.glass ? [1.9, .74, .2] : [1.7, .98, .34], { n: d, a: .55 }); }
    }
    function unlit() { if (seaL) seaL.forEach(function (l) { var i = SR.Water.lamps.indexOf(l); if (i >= 0) SR.Water.lamps.splice(i, 1); }); if (seaL) SR.Water.pick(); seaL = null; }
    // where the Big Light goes in: a white heart, drawn a little toward the eye (what it hits would hide it), hot metal thrown back, and its light on all that is near
    function burn(p, d, k) {
      v3.subVectors(SR.R.camera.position, p); var l = v3.length() || 1, z = k * (.4 + .6 * Math.min(1, l / 26)); v3.multiplyScalar(Math.min(2.4 * k, l * .3) / l).add(p); F.glow(v3.x, v3.y, v3.z, M.rnd(2.2, 3.4) * z, [4.6, 2.9, 1.1], .045, 1.1); F.glow(v3.x, v3.y, v3.z, M.rnd(7, 9) * z, [.5, .25, .07], .05, 1);
      F.sparks(p.x, p.y, p.z, -d.x * .8, -d.y * .8 + .25, -d.z * .8, 6, { speed: 23 * k, size: 2.1 * k, spread: .95, life: 1.3 }); if (Math.random() < .3) F.light(p, 16 * k, .14, [1, .68, .32], 13);   // (its light reaches a few metres, no more: over thirty it turned the whole of a giant white)
    }
    // the storm catch: fist up, wait for it
    function stepStorm(dt, on) {
      S.storm += dt; S.stormT += dt; if (P.tether) { S.stormT = .5; P.vel.multiplyScalar(1 - 3 * dt); if (!P.auto && !on('storm') && !SR.touch) S.storm = 0; return; } if (S.drink > 0) { S.drink -= dt; if (S.drink <= 0) S.storm = 0; return; } P.vel.multiplyScalar(1 - 2.5 * dt); if (Math.random() < dt * 16) { var f = suit.fist.r; v0.set(f.x + M.rnd(-9, 9), f.y + M.rnd(4, 14), f.z + M.rnd(-9, 9)); F.bolt(v0, f, { w: .05, life: .1, k: .6 }); } if (S.stormT > .4 && !P.auto && !on('storm') && !SR.touch) { S.storm = 0; P.stormT = 1; return; }
      if (S.stormT > 1.05) { var fi = suit.fist.r; v0.set(fi.x + M.rnd(-40, 40), Math.min(SR.R.atmos.ceil[0] * .7, fi.y + 260), fi.z + M.rnd(-40, 40)); F.bolt(v0, fi, { w: .66, thin: .30, near: 34, life: .44, fork: 7, k: 1.5, col: [1.6, 2.6, 5], flick: .045 }); v0.x += M.rnd(-30, 30); v0.z += M.rnd(-30, 30); F.bolt(v0, fi, { w: .24, thin: .5, near: 26, life: .62, fork: 4, k: 1.1 }); F.p({ x: fi.x, y: fi.y, z: fi.z, life: .07, s0: 2.1, s1: 2.9, r: 2.4, g: 4.2, b: 8, tile: F.TILE.FLASH, rot: M.rnd(0, 6.28) }); F.ring(fi.x, fi.y, fi.z, .4, 9, .42, [.7, 1.4, 3], { face: true, a: .8 }); SR.R.strike(v1.subVectors(fi, Cam.pos).setY(Math.abs(v1.y) + 6), .9); if (SR.settings.flashes) SR.R.flash.set(.10, .12, .17); F.light(fi, 40, .6, [.65, .8, 1], 60); A().play('thunder'); A().play('charge'); Cam.shake(.85); Cam.punch(9); SR.hitstop(.09); SR.haptic('boom'); S.drink = .95; P.stormT = TF.stormT; P.charge = P.chargeMax; P.hp = Math.min(P.hpMax, P.hp + 70); P.safe = 1.2;
        leap(); SR.emit('stormCatch'); }
    }
    // what the lightning does next: into everything close to the hero (or into the nearest lantern in sight, if none is), and from lantern to lantern through a whole shoal of them
    function leap() {
      var hit = [], i, e, d, bd = 62, next = null; for (i = 0; i < G.foes.length && hit.length < 7; i++) { e = G.foes[i]; if (e.alive && !e.ghost && e.c.distanceTo(P.cpos) < 26) hit.push(e); }
      if (!hit.some(function (f) { return f.kind === 'wisp'; })) { G.foes.forEach(function (f) { if (f.kind !== 'wisp' || !f.alive || f.ghost || (d = f.c.distanceTo(P.cpos)) > bd || !W.los(P.cpos.x, P.cpos.y, P.cpos.z, f.c.x, f.c.y, f.c.z)) return; bd = d; next = f; }); if (next) hit.push(next); }
      hit.forEach(function (f) { zap(f, P.cpos); }); var now = hit.filter(function (f) { return f.kind === 'wisp'; }); if (now.length) SR.run(function* () {
        while (now.length && hit.length < 20) { yield .055; var on = []; now.forEach(function (f) { G.foes.forEach(function (q) { if (hit.length < 20 && q.kind === 'wisp' && q.alive && !q.ghost && hit.indexOf(q) < 0 && q.c.distanceTo(f.c) < 5.5) { hit.push(q); on.push(q); zap(q, f.c); } }); }); now = on; }
      }, 'leap');
    }
    function zap(f, from) { F.bolt(from, f.c, { w: .16, life: .3, fork: 1 }); C.hit(f, 60, { kind: 'arc', from: from.clone(), dir: v1.subVectors(f.c, from).normalize().clone(), at: f.c.clone(), force: 8 }); }
    P.catchStorm = function () { S.storm = .001; S.stormT = 0; };

    // ---------------------------------------------------------------- being hit
    P.hurt = function (dmg, h) {
      if (P.dead || P.safe > 0 || P.god) return; dmg *= SR.diff().hurt * SR.ease() * (S.beam > 0 ? .5 : 1); P.hp -= dmg; P.hurtT = 0; SR.R.hurt = Math.min(1, SR.R.hurt + dmg / 45); Cam.shake(Math.min(.5, dmg / 40)); if (h && h.dir) { react(h.dir, dmg); Cam.kick(-.01, 0, (h.dir.x * Cam.right.x + h.dir.z * Cam.right.z) * -.03); if (grounded()) { if (dmg > 4 && h.kind !== 'bullet') { P.vel.addScaledVector(h.dir, Math.min(4.2, .9 + dmg * .16)); S.shoveT = .45; } } else if (h.force && dmg > 12) P.vel.addScaledVector(h.dir, h.force * .8); P.soot = Math.min(1, P.soot + dmg / (SOOTY[h.kind] || 260)); if (h.at) F.sparks(P.cpos.x - h.dir.x * .4, P.cpos.y + M.rnd(-.3, .5), P.cpos.z - h.dir.z * .4, -h.dir.x, .3, -h.dir.z, 5); } A().play('hurt', { vol: Math.min(1, .3 + dmg / 30) }); SR.haptic('hurt', dmg / 20); SR.emit('hurt', dmg, h); suit.shake = 1;
      if (P.hp <= 0) { P.hp = 0; P.dead = true; S.fell = false; S.beam = S.storm = 0; S.lunge = null; setMode('air'); P.vel.y = Math.max(P.vel.y, 3); F.boom(P.cpos, 3, { noMark: true }); A().play('down'); SR.emit('playerDown'); }
    };
    // what a blow does to the body: d is the way it goes. A bullet twitches a shoulder; from about 8 up the whole of it folds, arches or is thrown aside, and swings back
    function react(d, dmg) {
      var gr = grounded(), s = Math.sin(bodyYaw), c = Math.cos(bodyYaw), f = d.x * s + d.z * c, l = d.x * c - d.z * s, q = Math.hypot(f, l) || 1, k = M.clamp(dmg / 34 * (gr ? 1.7 : 1), .12, 1); f /= q; l /= q; ht.p.v += f * k * 8; ht.r.v -= l * k * 8; ht.y.v += (Math.random() < .5 ? -1 : 1) * k * (2 + 3 * Math.abs(l)); actor.flinch(d.x, d.z, Math.min(1, .4 + k)); LIMB.forEach(function (n) { if (n !== 'hy') FX[n].v += M.rnd(-1, 1) * 9 * k; });   // (not the turn of the head: `flinch` has that)
     
      // (off the ground a shot from in front or behind is all pitch and arms, which from the camera is next to nothing: the blow rolls him over and drops him on the jets too)
      if (!gr && dmg >= 8) { var side = Math.abs(l) > .35 ? (l > 0 ? -1 : 1) : Math.random() < .5 ? -1 : 1; ht.r.v += side * k * 7; HOV.y.v -= k * 3.2; HOV.x.v -= side * k * 2.2; }   // (in his own frame: the way his head goes)
      if (dmg < (gr ? 3 : 8) || S.reT < .16 && k <= S.reK) return; S.reP = Math.abs(f) > Math.abs(l) * .8 ? f < 0 ? 'hitF' : 'hitB' : l > 0 ? 'hitR' : 'hitL'; S.reT = 0; S.reK = Math.min(1, .45 + k * .6);
    }
    // thrown: a fist the size of a van has things to say about where you were going
    P.knock = function (v, stun) { S.lunge = null; S.wl = null; S.dashT = 0; S.coil = -1; S.painting = false; if (grounded()) P.pos.y += .1; if (P.mode !== 'air') setMode('air'); P.vel.copy(v); S.liftT = .2; S.stun = stun || .35; var L = v.length(); if (L > 15) { v0.crossVectors(UP, v).normalize(); S.tmb = { x: v0.x, z: v0.z, t: 0, d: Math.min(.95, S.stun + .30), n: L > 38 ? 2 : 1 }; } };   // (fast enough, it goes head over heels, until the jets have it again)
    // it flew into something that moves: n is the way out
    P.bump = function (n, into) { mid.copy(P.pos); mid.y += HIP; if (into > 5) crash({ into: into, x: n.x, y: n.y, z: n.z }, SR.STEP, true); };
    P.soot = 0;   // (0..1: fire and shot leave it on the paint, the rain takes it off again)
    P.revive = function () { P.dead = false; P.hp = P.hpMax; P.safe = 2; S.fell = false; };

    // ================================================================ how it looks, every frame
    var fwdN = new V3(), trail = {}, streakT = 0, jetCol = [1.2, 2.5, 6], wind = null, jets = null, coilS = null, beamS = null, seaS = null, wake = null;
    P.draw = function (al, dt, real) {
      var pos = actor.root.position; pos.lerpVectors(P.pp, P.pos, al); var up = actor.up = P.up = W.riseTo(grounded() && S.skidT > .1 ? null : P.up, pos.x, pos.y, pos.z, dt); pos.y += grounded() ? suit.lift : 0; P.cpos.set(pos.x, pos.y + HIP, pos.z); pos.y += up;   // (drawn up onto the paving: the camera and everything that is worked out from him stay where they were)
      var gnd = grounded(), fly = P.mode === 'fly', fast = M.sat((P.v.length() - 24) / (TF.boost - 24)); P.fast = M.damp(P.fast, fly ? fast : fast * .4, 5, dt); P.lagK = fly ? .016 : .024;
      // acceleration, felt in the body's own frame
      if (dt > 0) { v0.subVectors(P.v, pv).divideScalar(Math.max(dt, 1 / 120)); pv.copy(P.v); if (v0.lengthSq() < 4e4) acc.lerp(v0, 1 - Math.exp(-dt * 14)); }
      var sy = Math.sin(bodyYaw), cyy = Math.cos(bodyYaw), az = acc.x * sy + acc.z * cyy, ax = acc.x * -cyy + acc.z * sy, vz = P.v.x * sy + P.v.z * cyy, vx = P.v.x * -cyy + P.v.z * sy;
      M.spring(sz, M.clamp(az * .030 + vz * .034, -1, 1), 7, .55, dt); M.spring(sx, M.clamp(ax * .030 + vx * .034, -1, 1), 7, .55, dt);
      // which way the body faces: with the view in the air or with a weapon up, otherwise the way it runs
      var firing = S.armW > .05 || S.beam > 0 || S.painting, face = Cam.yaw; if (fly) face = Math.atan2(P.dir.x, P.dir.z); if (fly && Math.abs(P.dir.y) > .93) face = Cam.yaw; S.shoveT = Math.max(0, (S.shoveT || 0) - dt); if (gnd && !firing && S.shoveT > 0) face = bodyYaw; else if (gnd && !firing) { var hs = Math.hypot(P.vel.x, P.vel.z); face = hs > .6 ? Math.atan2(P.vel.x, P.vel.z) : S.hardT > 0 ? bodyYaw : bodyYaw; } if (S.lunge || S.dashT > 0 && gnd) face = S.lunge ? P.yaw : bodyYaw; var wl = S.wl && S.wl.t >= 0 ? S.wl : null; if (wl) face = Math.atan2(-wl.n.x, -wl.n.z); if (P.push) face = P.push.yaw; if (P.face != null) face = P.face;
      var before = bodyYaw; if (gnd && !firing && !S.lunge && dt > 0) { ys.x = bodyYaw; bodyYaw = M.spring(ys, bodyYaw + M.wrap(face - bodyYaw), 19, 1, dt); } else { bodyYaw = M.dampAngle(bodyYaw, face, S.lunge || wl ? 28 : fly ? 12 : gnd ? 11 : 9, dt); ys.v = dt > 0 ? M.wrap(bodyYaw - before) / dt : 0; } actor.root.rotation.y = bodyYaw; P.yaw = bodyYaw; var tr = dt > 0 ? M.wrap(bodyYaw - before) / dt : 0;
      // the lean: a little with the speed in a hover, all the way over when flying, back on the heels to stop
      if (diveW && P.mode !== 'dive' && !fly) flyK = 0; diveW = P.mode === 'dive'; flyK = M.damp(flyK, fly || diveW ? 1 : 0, fly ? S.leap > 0 ? 4 : 6.5 : 5, dt); var pull = !fly && !gnd ? M.sat(-az / 38) * M.sat(P.v.length() / 26) : 0; brakeK = M.damp(brakeK, pull, pull > brakeK ? 12 : 3.4, dt); brA = M.damp(brA, brakeK, 18, dt); var op = fly || gnd || diveW ? 0 : M.smooth(M.inv(.1, .45, flyK)); open1 = M.damp(open1, op, op > open1 ? 40 : 16, dt); openK = M.damp(openK, open1, open1 > openK ? 40 : 16, dt);   /* for the poses only: eased in twice, so no arm starts at full speed */ boostK = M.damp(boostK, fly ? M.smooth(M.inv(TF.cruise * 1.02, TF.boost * .95, P.spd)) : 0, 4, dt); climb(dt, gnd, fly); var dn = gnd || fly || P.mode === 'dive' || P.grip ? 0 : M.sat((-P.v.y - 1.2) / 6); sinkK = M.damp(sinkK, dn, dn > sinkK ? 7 : 4, dt); reachK = M.damp(reachK, dn * (1 - M.smooth(M.inv(.6, 3.2 + .12 * Math.max(0, -P.v.y), P.height))) * (fl0.water ? 0 : 1), 12, dt);
      var hp = M.clamp(sz.x * .36, -.5, .5) * (1 - brakeK) - brakeK * .38, hr = M.clamp(sx.x * .34, -.5, .5), pf; fwdN.copy(P.mode === 'dive' ? P.dir : P.v.lengthSq() > 9 ? v0.copy(P.v).normalize() : P.dir); pf = Math.PI / 2 - Math.asin(M.clamp(fwdN.y, -1, 1)) - (P.mode === 'dive' ? 0 : .13 * (1 - boostK)); var feet = P.mode === 'dive' ? M.smooth(1 - S.tti / .19) : 0; if (feet > 0) pf = M.lerp(pf, .12, feet);   // out of a dive the legs swing through just before the ground
      M.spring(sb, fly ? M.clamp(-S.turn * (.42 + .5 * fast) - P.side * .045, -1.25, 1.25) : 0, 6.5, .75, dt); if (S.dashT > 0 && S.dashS && !gnd) rollA = S.dashS * rolled(1 - S.dashT / TF.dashT) * Math.PI * 2; else rollA = 0; P.bank = sb.x * flyK * -1;
      q0.setFromAxisAngle(AX, hp * (gnd ? .15 : 1)); q1.setFromAxisAngle(AZ, hr * (gnd ? .15 : 1)); q0.multiply(q1); breeze(dt); hang(dt); if (AIR.k > .002 || AIR.on || HOV.k > .002 || HOV.on) { AIR.on = AIR.k > .002; HOV.on = HOV.k > .002; actor.shift.set((AIR.on ? AIR.x : 0) + HOV.k * HOV.x.x, (AIR.on ? AIR.y : 0) + HOV.k * HOV.y.x, 0); } q2.setFromAxisAngle(AX, pf + AIR.p); q1.setFromAxisAngle(UP, -sb.x + AIR.r); q2.multiply(q1); q0.slerp(q2, M.smooth(flyK)); pushK = M.damp(pushK, P.push ? 1 - .72 * M.sat(S.storm * 4) : 0, 5, dt); if (P.push) pushT = P.push.up ? -.10 : 1.12; if (pushK > .004) { q2.setFromAxisAngle(AX, pushT); q0.slerp(q2, M.smooth(pushK)); } lungeK = M.damp(lungeK, S.lunge && !gnd ? 1 : 0, S.lunge ? 18 : 6, dt); if (lungeK > .004) { q2.setFromAxisAngle(AX, S.lungeA || 1); q0.slerp(q2, M.smooth(lungeK)); } var wk = !S.wl || gnd || P.dead ? 0 : S.wl.t < 0 ? M.smooth(1 + S.wl.t / .2) : 1 - M.smooth(M.inv(WALL, WALL + .25, S.wl.t)); S.wlK = wk > S.wlK ? wk : M.damp(S.wlK, wk, 9, dt); if (S.wlK > .004) { q2.setFromAxisAngle(AX, -.20); q0.slerp(q2, S.wlK); } var hb = S.mv !== 'ham' || gnd || !S.lunge && S.blow > .5 ? 0 : (-.34 + 1.22 * M.smooth(M.inv(-.07, .045, S.blow))) * M.smooth(M.inv(-.19, -.10, S.blow)) * (1 - M.smooth(M.inv(.20, .5, S.blow))); if (Math.abs(hb) > .003) { q1.setFromAxisAngle(AX, hb); q0.multiply(q1); } if (S.dashB && S.dashT > 0 && !gnd) { q1.setFromAxisAngle(AX, -Math.PI * 2 * M.smooth(1 - S.dashT / TF.dashT)); q0.premultiply(q1); } if (rollA) { q1.setFromAxisAngle(AZ, rollA); q0.premultiply(q1); } if (P.dead) { S.tum = (S.tum || 0) + dt * (S.fell ? 0 : 4); q1.setFromAxisAngle(AX, Math.min(1.45, S.tum)); q0.premultiply(q1); } else if (P.adrift) { S.tum = P.back ? M.damp(S.tum || 0, -P.back, 2.2, dt) : (S.tum || 0) - dt * P.adrift; q1.setFromAxisAngle(AX, S.tum); q0.multiply(q1); if (!P.back) { q1.setFromAxisAngle(AZ, S.tum * .37); q0.multiply(q1); } } else S.tum = 0; if (dt > 0) { var st = Math.min(dt, 1 / 30); M.spring(ht.p, 0, 8.6, .30, st); M.spring(ht.r, 0, 8.0, .30, st); M.spring(ht.y, 0, 9.4, .36, st); } var gk = gnd ? .4 : 1; if (P.grip || P.pose === 'jolt') { ht.p.v += M.rnd(-1, 1) * 60 * dt; ht.r.v += M.rnd(-1, 1) * 60 * dt; }
      if (Math.abs(ht.p.x) + Math.abs(ht.r.x) + Math.abs(ht.y.x) > .002) { q1.setFromAxisAngle(AX, M.clamp(ht.p.x, -1.1, 1.1) * gk); q0.premultiply(q1); q1.setFromAxisAngle(AZ, M.clamp(ht.r.x, -1.1, 1.1) * gk); q0.premultiply(q1); q1.setFromAxisAngle(UP, ht.y.x * gk); q0.premultiply(q1); }
      if (S.tmb) { var tb = S.tmb; tb.t += dt; var tu = Math.min(1, tb.t / tb.d), cy1 = Math.cos(bodyYaw), sy1 = Math.sin(bodyYaw); v2.set(tb.x * cy1 - tb.z * sy1, 0, tb.x * sy1 + tb.z * cy1).normalize(); q1.setFromAxisAngle(v2, Math.PI * 2 * tb.n * (1 - Math.pow(1 - tu, 1.9))); q0.premultiply(q1); if (tu >= 1 || gnd || fly || P.dead) { S.tmb = null; if (!gnd && !fly && !P.dead) { S.catchT = .34; burst(UP); A().play('jetKick', { vol: .8 }); } } }
      var tj = tRaw.angleTo(q0), own = rollA || S.tmb || P.dead || P.adrift || S.dashB && S.dashT > 0; tRaw.copy(q0); if ((S.tiE || tj > .4) && !own) { tOff.copy(q0).invert().premultiply(actor.tilt); tT = tT0 = M.lerp(.13, .30, M.sat(tj / 2.5)); } S.tiE = 0; if (tT > 0) { tT -= dt; q1.identity().slerp(tOff, M.smooth(Math.max(0, tT / tT0))); q0.premultiply(q1); }
      actor.tilt.copy(q0); var hard = gnd && S.hardT > .16 || feet > .35; if (gndW !== gnd || blowW !== S.punchS || hardW !== hard) { actor.ease(gndW !== gnd ? .14 : .10); gndW = gnd; blowW = S.punchS; hardW = hard; }   // nothing jumps when the ground or the next blow changes what is played
      // poses
      airL.to = gnd ? 0 : 1; airL.rate = gnd ? 7 : 9; actor.airborne = !gnd; var hop = gnd && S.mv === 'up' && S.blow >= 0 && S.blow < .46 ? Math.sin(Math.PI * S.blow / .46) : 0; hop = S.hop = Math.max(hop, S.hop > .01 ? M.damp(S.hop, 0, 13, dt) : 0); if (hop) pos.y += .62 * hop; if (!gnd) S.hopUp = false; else if (hop > .4) S.hopUp = true; else if (S.hopUp && hop < .2) { S.hopUp = false; actor.dip(3.4); } actor.noFootIK = gnd && (S.hardT > .16 || !!S.lunge || hop > .04 || S.mv === 'low' && S.blow < .34 || S.skidT > .1); actor.tread = gnd; actor.rise = gnd ? suit.lift : 0;
      show('land3', hard ? 1 : 0, hard ? 16 : 3.4); show('crouchUp', gnd && (S.hardT > 0 && S.hardT < .3 || S.softT < .2) && !hard ? .9 : 0, 9); show('load', gnd && !hard && (S.load > 0 || S.launchT > 0) ? 1 : 0, gnd ? 15 : 11); S.leap = Math.max(0, (S.leap || 0) - dt); show('leap', S.leap > 0 && !gnd ? 1 : 0, S.leap > 0 ? 16 : 3.6);
      S.reT += dt; S.catchT = Math.max(0, (S.catchT || 0) - dt); if (S.catchT > 0) brakeK = M.damp(brakeK, .9, 14, dt); for (var hi = 0; hi < 4; hi++) { var hn = HITS[hi], hw = S.reP === hn && S.reT < .75 && !S.tmb ? S.reK * (fly ? .55 : gnd ? .8 : 1) * (S.reT < .10 ? 1 : Math.exp(-(S.reT - .10) * 6.5)) : 0; show(hn, hw, hw > act[hn].w ? 26 : 9, gnd); } show('flail', S.tmb && S.tmb.t < S.tmb.d * .8 ? .95 : 0, 11); show('struggle', P.grip ? 1 : 0, 10); show('wind', S.beam > 0 && !S.beamOn ? 1 : 0, 6, gnd); show('beam', S.beamOn ? 1 : 0, 13, gnd); show('storm', S.storm > 0 && S.drink <= 0 ? 1 : 0, 6, gnd); show('drink', S.drink > .12 ? 1 : 0, 14, gnd); show('paint', S.painting ? 1 : 0, 7, gnd || fly); S.volShow = Math.max(0, (S.volShow || 0) - dt); show('volley', S.volShow > .1 && !fly ? 1 : 0, 9, gnd); show('dive', P.mode === 'dive' && S.diveT > .12 && feet < .35 ? 1 : 0, 11, gnd); var bt = S.mv === 'blow' ? .26 : .34; show('blow', S.lunge || S.blow < bt ? 1 : 0, S.blow < bt ? 26 : 4.6); show('wall', S.wlK > .02 && !gnd ? S.wl && S.wl.t >= 0 && S.wl.t < WALL + .12 ? 1 : S.wlK : 0, 30); act.skid.pose = S.skidS < 0 ? PO.skidL : PO.skid; show('skid', gnd && S.skidT > 0 ? M.sat(S.skidT / .3) : 0, !gnd || S.skidT > .3 ? 6 : 11); show('brace', S.coil >= 0 && !fly && !gnd ? .85 : 0, 6); show('stand', P.pose === 'stand' ? 1 : 0, 3); show('jolt', P.pose === 'jolt' ? 1 : 0, 20); show('fall', P.pose === 'fall' ? 1 : 0, 6); show('ease', gnd && P.pose === 'ease' && !P.slump ? .72 : 0, 3); show('push', P.push && !P.push.up && !(S.storm > 0) ? 1 : 0, 6); show('drag', P.lame && !P.slump ? .92 : 0, 3, true); show('slump', P.slump ? 1 : 0, 2.2); if (P.slump) actor.noFootIK = true;
      var hs2 = gnd ? Math.hypot(P.v.x, P.v.z) : 0, mv = hs2 > .3 ? Math.atan2(P.v.x, P.v.z) : bodyYaw; actor.noGive = S.load > 0 || S.launchT > 0 || S.hardT > 0; actor.drive({ speed: Math.min(hs2, TF.sprint), dir: M.wrap(mv - bodyYaw), strafe: firing || S.shoveT > 0 ? 1 : 0, ready: firing || S.fightT > 0 ? 1 : 0, stealth: 0, sprint: hs2 > 7 ? 1 : 0, turnRate: tr, accel: az * .3 });
      var ap = Cam.pitch, ay = M.wrap(Cam.yaw - bodyYaw); if (fly) { ap = .55; ay = M.clamp(ay, -.6, .6); } else if (gnd && !firing) { ap *= .4; ay = M.clamp(ay, -.9, .9) * .4; } actor.attend = M.damp(actor.attend || 0, P.watch ? .8 : 0, 5, dt); if (P.watch) { var wt = actor.toward(P.watch); ap = wt[0]; ay = wt[1]; } actor.aimW = S.hardT > 0 || P.mode === 'dive' || S.beam > 0 ? .3 : 1; actor.setAim(M.clamp(ap, -.9, .9), M.clamp(ay, -1.1, 1.1));
      lieDown(dt, gnd && !P.dead && !fly ? S.skidT > .1 ? 1 : act.land3.w : 0);   // (the slide lies down for as long as the pose has the legs to itself)
      // the arms
      arm('l', dt); arm('r', dt); actor.fists.l = M.damp(actor.fists.l, S.armW > .3 || boostK > .5 || hard || S.beam > 0 || S.blow < .3 ? .95 : 0, S.blow < .3 ? 30 : 12, dt); actor.fists.r = M.damp(actor.fists.r, S.armW > .3 || boostK > .5 || hard || S.beam > 0 || S.storm > 0 || P.mode === 'dive' || S.blow < .3 ? .95 : 0, S.blow < .3 ? 30 : 12, dt);
      // what opens
      var w = suit.want; w.vane = gnd ? 0 : fly ? .35 + .5 * M.sat(Math.abs(sb.x)) + (P.spd > 60 ? -.25 * boostK : .15) : .62 + brakeK * .5; if (S.dashT > 0) w.vane = 1.1; if (P.tuck) w.vane = -.05; w.flap = gnd ? 0 : fly ? .25 : .7 + brakeK * .4; w.pod = gnd ? 0 : 1; suit.podA = M.damp(suit.podA || 0, fly ? 0 : -.55 - brakeK * .5 + sz.x * .3, 8, dt); w.fork = S.armW > .1 || S.coil >= 0 || S.storm > 0 ? 1 : 0; w.shade = S.beam > 0 ? 1 : S.painting ? .3 : 0; w.hatch = S.painting || S.volley.length || S.volShow > .25 ? 1 : 0; w.visor = P.visor || 0; suit.steer = sb.x; suit.shake = M.damp(suit.shake || 0, fast * .6 + (S.beam > 0 ? 1 : 0), 6, dt);
      P.soot = Math.max(0, P.soot - dt / (P.hp < P.hpMax ? 60 : 16)); suit.mat.userData.u.uSoot.value = M.damp(suit.mat.userData.u.uSoot.value, P.soot, 7, dt);
      frameN++; armDt = dt; actor.update(dt); if (S.wl && S.wlK > .02 || Math.abs(S.wo) > .003) onWall(S.wlK > .02 ? S.wl : null, dt); muzzles(); glow(dt); effects(dt, gnd, fly, fast); mode(gnd, fly, dt); sounds(dt, gnd, fly, fast);
    };
    // no boot goes into the wall, and while they are on it both of them stand on it: the whole body is moved out or in by what is missing
    // (S.wo: how far, along S.wn. It is let go of little by little)
    function onWall(w, dt) {
      var d = 9, b = actor.bones; if (w) { S.wn.copy(w.n); ['l', 'r'].forEach(function (s) { b['foot_' + s].getWorldPosition(v0).sub(w.p); d = Math.min(d, v0.dot(w.n) - .135); if (b['ball_' + s]) { b['ball_' + s].getWorldPosition(v0).sub(w.p); d = Math.min(d, v0.dot(w.n) - .075); } }); }
      S.wo = w && (d < 0 || w.t >= 0 && w.t < WALL) ? -M.clamp(d, -1.2, .5) : M.damp(S.wo, 0, 15, dt); actor.root.position.addScaledVector(S.wn, S.wo); actor.root.updateMatrixWorld(true); suit.points();
    }
    function arm(s, dt) { // the forearm along the aim, thrown back by every shot
      var h = hands[s], sg = s === 'l' ? 1 : -1; if (P.reach && P.reach[s]) { h.w = P.reach[s].w; h.p.copy(P.reach[s].p); if (P.reach[s].pole) h.pole.copy(P.reach[s].pole); else h.pole.set(sg * .7, -.8, -.25); h.qw = P.reach[s].fd ? 1 : 0; if (h.qw) SR.Chars.handQ('kitsuit', s, P.reach[s].fd, P.reach[s].pm, h.q); return; } if (P.push) { var on = S.storm > 0 && s === 'r' ? 0 : 1; h.w = M.damp(h.w, on, 9, dt); h.p.copy(P.push['h' + s]); h.pole.set(sg * .8, -.2, P.push.up ? -.1 : -.55); v1.set(Math.sin(P.push.yaw), 0, Math.cos(P.push.yaw)); if (P.push.up) basisQ(q1, v1, UP); else basisQ(q1, UP, v1); basisQ(q2, palm[s].fd, palm[s].palm); h.q.copy(q1).multiply(q2.invert()); h.qw = .75; return; }
      var w = S.armW, coil = S.coil >= 0 ? M.sat(S.coil / TF.heavyT) : 0, k = S.kick[s], rec = k < .035 ? k / .035 : Math.exp(-(k - .035) * 8); if (S.beam > 0 || S.storm > 0 || S.lunge || S.painting && S.coil < 0) w = 0; h.w = M.damp(h.w, w, w > h.w ? 36 : 11, dt); if (h.w < .004) { h.w = 0; return; }
      var b = actor.bones['upperarm_' + s]; b.getWorldPosition(v0); v1.subVectors(C.aim.p, v0); if (v1.length() < 2.5 || v1.normalize().dot(Cam.fwd) < .2) v1.copy(Cam.fwd); d1.copy(v1); if (!S.armL) { actor.bones['lowerarm_' + s].getWorldPosition(v2); actor.bones['hand_' + s].getWorldPosition(v3); S.armL = [v0.distanceTo(v2), v2.distanceTo(v3)]; } var U = S.armL[0], cc = M.smooth(coil * 3), reach = M.lerp(.55 * U + S.armL[1] * .97, .46 - coil * .06, cc) - rec * .27;
      h.p.copy(v0).addScaledVector(v1, reach).addScaledVector(Cam.right, -sg * (M.lerp(.80 * U, coil * .10 - .03, cc) + rec * .12)).addScaledVector(Cam.up, M.lerp(-.10 * U, .02 - coil * .05, cc) + rec * .25); h.pole.set(sg * M.lerp(1, .75, cc), M.lerp(-.22, -.62, cc) + rec * .6, M.lerp(.10, -.25, cc)); v1.addScaledVector(Cam.up, rec * .45).normalize();   // (back, up and out, the elbow lifting and the wrist thrown up: it has to read from behind)
      var H = palm[s]; v2.copy(Cam.right).multiplyScalar(sg * (1 - coil * .7)).addScaledVector(Cam.up, -.55 + coil * 1.2).addScaledVector(v1, coil * .9); basisQ(q1, v1, v2); basisQ(q2, H.fd, H.palm); h.q.copy(q1).multiply(q2.invert()); h.qw = .9;
    }
    var bm = new T.Matrix4(), bx = new V3(), by = new V3(), bz = new V3(); function basisQ(out, a, h) { bz.copy(a).normalize(); bx.crossVectors(h, bz).normalize(); by.crossVectors(bx, bz); return out.setFromRotationMatrix(bm.makeBasis(bz, by, bx)); }

    // the lens can come out of the breast, and something else can go in
    P.wear = function (glass) { if (P.glass && P.glass !== glass) P.glass.removeFromParent(); P.glass = glass || null; core.on = suit.rig.by.socket.on = suit.rig.by.shade_l.on = suit.rig.by.shade_r.on = !glass; var w = !!glass; lensB.col = lensH.col = w ? [2.7, 1.05, .20] : [2.2, 1.4, .55]; lensL.col = w ? [1, .44, .12] : [1, .72, .36]; if (glass) { SR.R.scene.add(glass); glass.traverse(function (o) { o.userData.keep = true; }); } };
    P.lens = function (on) { P.bare = !on; core.on = !!on && !P.glass; if (P.glass) P.glass.visible = !!on; };
    function seat() { var g = P.glass; if (!g) return; g.visible = !P.bare && actor.root.visible; g.position.copy(suit.lens).addScaledVector(suit.chestF, -.012); v0.set(0, 1, 0); basisQ(q1, suit.chestF, v0); g.quaternion.copy(q1).multiply(GQ); g.mat.userData.u.uGlow.value[0].set(1, .42, .10, suit.mat.userData.u.uGlow.value[0].w * 1.25); }
    function glow(dt) { // the lens, the forks, the bars up the spine, the visor
      var g = suit.mat.userData.u, u = g.uGlow.value, coil = S.coil >= 0 ? M.sat(S.coil / TF.heavyT) : 0, bw = S.beam > 0 ? S.beamOn ? 9 : 1 + 6 * M.sat(S.beam / TF.beamWind) : P.push ? 2.4 * P.push.k : 0, fl2 = P.dark ? 1 - P.dark : P.dead ? Math.random() * .4 : P.weak && S.cut > 0 ? Math.random() * .5 : 1; u[0].w = M.damp(u[0].w, (2.1 + Math.sin(S.bobT * 2.1) * .25 + bw * 2.2) * fl2, 10, dt); u[1].w = M.damp(u[1].w, (S.armW * 1.1 + coil * 7 + (S.storm > 0 ? 3 : 0) + Math.max(Math.exp(-S.kick.l * 9), Math.exp(-S.kick.r * 9)) * 3) * fl2, 20, dt); u[2].w = (2.2 + (S.drink > 0 ? 5 * S.drink : 0)) * fl2; u[3].w = (1.5 + (S.painting ? 1 : 0)) * fl2; g.uCharge.value = P.charge / P.chargeMax; g.uFlash.value = M.damp(g.uFlash.value, S.drink > .75 ? .22 : 0, 12, dt); SR.R.charge = M.damp(SR.R.charge, S.beam > 0 && !S.beamOn ? .8 : S.drink > 0 ? .7 : 0, 6, dt);
    }
    var lensB = F.halo({ pos: new V3(), s: 2.6, col: [2.2, 1.4, .55], k: 0 }), lensH = F.halo({ pos: suit.lens, s: .9, col: [2.2, 1.4, .55], k: 0, far: .01 }), lensL = F.hold({ pos: new V3(), k: 0, col: [1, .72, .36], r: 9, own: true }), core = suit.rig.by.core, jl = { pos: P.cpos, k: 0, col: [.55, .75, 1], r: 9, own: true }; F.hold(jl);
    function effects(dt, gnd, fly, fast) {
      var j = suit.jet, jd = suit.jetD, thrust = gnd ? 0 : .55 + fast * .7 + M.sat(acc.length() / 60) * .5 + (S.dashT > 0 ? 1 : 0) + riseK * .5; if (P.push) thrust = .7 + 1.5 * P.push.k; if (P.dead) thrust = Math.random() < .2 ? .5 : 0; if (P.weak) thrust *= S.cut > 0 ? Math.random() * .3 : .7; if (P.dark) thrust *= 1 - P.dark; if (S.flare > 0) { S.flare = Math.max(0, S.flare - dt / .24); thrust += 1.7 * S.flare; } jetK = M.damp(jetK, thrust, S.flare > 0 ? 34 : 14, dt); P.jetK = jetK; var fl = .85 + .3 * Math.random();
      if (S.drink > 0 && dt > 0 && Math.random() < dt * 34) { var bn = M.pick(['hand_r', 'lowerarm_r', 'upperarm_r', 'spine_03', 'upperarm_l', 'hand_l', 'thigh_l', 'calf_r', 'foot_l']); actor.bones[bn].getWorldPosition(v0); F.arcs(v0.x, v0.y, v0.z, .34, 1); if (Math.random() < .5) F.bolt(suit.fist.r, v0, { w: .045, life: .08, jag: .22, k: .9 }); }   // it runs down the whole of the suit
      var facing = M.smooth(.5 + 1.4 * v0.subVectors(SR.R.camera.position, suit.lens).normalize().dot(suit.chestF)); var bk = S.beam > 0 ? S.beamOn ? 6 : 4 * M.sat(S.beam / TF.beamWind) : 0; var eye = SR.R.camera.position.distanceTo(suit.lens), nr = M.sat((eye - .7) / 4.3), fr = M.sat((eye - 6) / 24); var none = P.bare || !actor.root.visible;   // (a rig nobody sees sheds no light: in a scene it waits where the one that is seen stands)
      lensH.k = P.dead || P.dark || none ? 0 : (P.tuck ? .4 : 1) * facing * (.04 + .13 * nr + .36 * fr + Math.min(2, bk)); lensH.s = .8 + (S.beam > 0 ? .55 : 0); var bd = S.beamOn && S.beamD ? S.beamD : suit.chestF; lensB.k = bk * (S.beamOn ? .2 : .10) * M.sat(-1.4 * v0.dot(bd) - .25); lensB.s = S.beam > 0 ? 1.1 : 2.6; lensB.pos.copy(suit.lens).addScaledVector(bd, .75);   // (from behind: it stands beyond the body, which is a dark shape against it)
 var lo = G.cine && !P.tuck ? suit.s.visor.x : 0; lensL.pos.copy(suit.lens).addScaledVector(suit.chestF, .55 * lo); lensL.pos.y += .12 * lo; lensL.k = none ? 0 : (S.beam > 0 ? 7 : 1.1 - .55 * lo) * (1 - (P.dark || 0));   // (in a scene, with the face free, it lights the face)
      seat(); jl.k = none && !P.bare ? 0 : (jetK * 1.5 + (S.coil >= 0 ? 4 : 0)) * (P.tuck ? .15 : 1);
      if (seaL && !S.beamOn) unlit();
      if (dt > 0) {
        if (S.beam > 0 && !S.beamOn) { var wk = M.sat(S.beam / TF.beamWind); F.p({ x: suit.lens.x + bd.x * .3, y: suit.lens.y + bd.y * .3, z: suit.lens.z + bd.z * .3, vx: P.v.x, vy: P.v.y, vz: P.v.z, life: .05, s0: (.4 + .95 * wk * wk) * M.rnd(.85, 1.15), r: 3.4 * wk, g: 2.1 * wk, b: .75 * wk, tile: F.TILE.FLASH, rot: S.bobT * 7 + M.rnd(0, .5) }); }
        if (S.beam > 0 && !S.beamOn) for (var i = 0; i < 3; i++) { v0.set(M.rnd(-1, 1), M.rnd(-1, 1), M.rnd(-1, 1)).normalize().multiplyScalar(M.rnd(1.4, 3)); F.p({ x: suit.lens.x + v0.x, y: suit.lens.y + v0.y, z: suit.lens.z + v0.z, vx: -v0.x * 3.4 + P.v.x, vy: -v0.y * 3.4 + P.v.y, vz: -v0.z * 3.4 + P.v.z, life: .27, s0: .05, s1: .015, r: 7, g: 4.4, b: 1.4, tile: F.TILE.STREAK, mode: 1, stretch: .035 }); }
        // close to the ground or the sea, the jets show on it
        var h = P.height; if (!gnd && h < 5 && !P.dead && !P.tuck) { var fy = P.pos.y - h, wet = fl2water(); S.wash = (S.wash || 0) - dt * (1.4 - h * .2) * (fly ? 1.8 : 1); if (S.wash <= 0) { S.wash = .055; if (wet) { if (P.v.length() < 18) { F.ring(P.pos.x, fy + .08, P.pos.z, .4, 3.4, .8, [.6, .68, .7], { tile: F.TILE.RIPPLE, look: 1, a: .3 }); F.spray(P.pos.x, fy + .1, P.pos.z, M.rnd(-4, 4), 2.4, M.rnd(-4, 4), .7, 1); } } else F.puff(P.pos.x, fy + .1, P.pos.z, 1, { s0: .4, s1: 2.3, speed: 2.6, a: .32, col: [.45, .42, .38], area: .5 }); } }
        // and fast and low, it tears the sea open: the air it pushes splits the water a few metres ahead
        var sk = !gnd && !P.dead && !P.tuck && h < 5 && fl2water() ? M.sat(1.15 - h / 4.4) * M.sat((Math.hypot(P.v.x, P.v.z) - 14) / 14) : 0; skimK = M.damp(skimK, sk, 9, dt); if (sk > .03 || wake) { if (!wake) wake = SR.Wake({ half: .5, high: 2.3, wide: 3.4, w0: .9, w1: 4.4, life: 3.4 }); var vh = Math.hypot(P.v.x, P.v.z) || 1, rp = actor.root.position, ah = Math.min(6, vh * .085); wake.at(rp.x + P.v.x / vh * ah, rp.z + P.v.z / vh * ah, P.v.x / vh, P.v.z / vh, sk); if (sk > .03) { F.skim(S, P.pos.x + P.v.x / vh * ah * .7, P.pos.y - h, P.pos.z + P.v.z / vh * ah * .7, P.v.x, P.v.z, sk, dt); Cam.shake(dt * .5 * sk); } }
        // air going past
        if (fast > .15) { var low = SR.R.post ? 1 : 4; streakT += dt * (10 + 46 * fast) * (low > 1 ? 2.5 : 1);   // (on Low there is no blur to say how fast this is, so the air has to)
          while (streakT > 1) { streakT--; v1.copy(P.v).normalize(); v0.set(M.rnd(-1, 1), M.rnd(-1, 1), M.rnd(-1, 1)); v0.addScaledVector(v1, -v0.dot(v1)).normalize().multiplyScalar(low > 1 ? M.rnd(2.6, 9) : M.rnd(3.2, 15)).addScaledVector(v1, M.rnd(34, 70)).add(SR.R.camera.position); F.p({ x: v0.x, y: v0.y, z: v0.z, vx: -v1.x * 30, vy: -v1.y * 30, vz: -v1.z * 30, life: .7, s0: low > 1 ? .045 : .022, r: .9 * fast * low, g: 1.0 * fast * low, b: 1.15 * fast * low, tile: F.TILE.STREAK, mode: 1, stretch: .11 + .1 * fast, fade: .12 }); } }
        // streamers off the boots, vapour off the shoulders in a hard turn
        var on = !gnd && P.v.length() > 17 && !P.dead && !(P.dark >= 1); if (on && !trail.l) { trail.l = F.trail({ col: [.55, 1.15, 2.8], w: .042, life: .42, n: 30, gap: .012, near: 5 }); trail.r = F.trail({ col: [.55, 1.15, 2.8], w: .042, life: .42, n: 30, gap: .012, near: 5 }); trail.vl = F.trail({ col: [.8, .85, .92], w: .07, life: .55, n: 26, look: 2, a: .28, gap: .02 }); trail.vr = F.trail({ col: [.8, .85, .92], w: .07, life: .55, n: 26, look: 2, a: .28, gap: .02 }); } if (on) { var vk = M.sat(fast * .6 + Math.abs(sb.x) * .9 - .25); trail.l.add(j.l.x, j.l.y, j.l.z, .55 - .2 * fast); trail.r.add(j.r.x, j.r.y, j.r.z, .55 - .2 * fast); trail.vl.add(j.bl.x, j.bl.y, j.bl.z, vk); trail.vr.add(j.br.x, j.br.y, j.br.z, vk); } else if (trail.l) { for (var n in trail) trail[n].end(); trail = {}; }
        if (P.hp < P.hpMax * .35 && Math.random() < dt * 9) { F.puff(P.cpos.x, P.cpos.y + .2, P.cpos.z, 1, { s0: .2, s1: 1.4, col: [.12, .12, .12], a: .5 }); if (Math.random() < .3) F.arcs(P.cpos.x + M.rnd(-.3, .3), P.cpos.y + M.rnd(-.3, .5), P.cpos.z, .5, 1); }
      }
      if (gnd || P.height < 14) F.blob(actor.root.position.x, P.pos.y - (gnd ? 0 : P.height) + (gnd ? P.up : 0), actor.root.position.z, 1.15 + (gnd ? 0 : P.height * .12), gnd ? 1.86 : 0, 1.15, actor);
      function fl2water() { return fl0.water; }
    }
    var fl0 = {}, LENS = [0, .28, 1.2, 3.6]; // jets and the Big Light are drawn with the other ribbons
    P._off = SR.on('ribbons', function () {
      if (!actor.root.visible) return; W.floor(P.pos.x, P.pos.y + .3, P.pos.z, fl0); if (jetK > .02) { // out of the soles in a hover; the faster it goes, the more the air lays them back along the way it came. Seen end on, as from behind, they thin out: the one who flies is not to vanish in them
        var j = suit.jet, jd = suit.jetD, i = 0, sp = P.v.length(), lay = M.sat((sp - 7) / 34) * .95, thin; ['l', 'r', 'bl', 'br'].forEach(function (k) { var L = (k.length > 1 ? .55 : .78) * jetK * (.8 + .4 * Math.random()) * (1 + .5 * lay), w = (k.length > 1 ? .065 : .085) * (1 - .3 * lay); v1.copy(jd[k]); if (lay > 0) v1.multiplyScalar(1 - lay).addScaledVector(P.v, -lay / sp).normalize(); v2.subVectors(SR.R.camera.position, j[k]).normalize(); thin = Math.abs(v2.dot(v1)); thin = Math.min(1, jetK * 1.6) * (1 - .74 * thin * thin * thin); v0.copy(j[k]).addScaledVector(v1, L); F.flame(j[k], v0, w * 1.9, [.5, 1.1, 3], thin, 0); v0.copy(j[k]).addScaledVector(v1, L * .6); F.flame(j[k], v0, w * .85, [3.6, 4.8, 7.4], thin, 0); }); }
      if (S.coil >= 0) { var ck = M.sat(S.coil / TF.heavyT); ['l', 'r'].forEach(function (s) { var f = suit.fist[s]; F.glow(f.x, f.y, f.z, .24 + ck * .24, [.7 * ck, 1.5 * ck, 3.6 * ck], .035, .8); if (Math.random() < ck * .22) F.arcs(f.x, f.y, f.z, .26, 1); }); if (ck > .4 && Math.random() < ck * .5) F.bolt(suit.fist.l, suit.fist.r, { w: .035, life: .06, jag: .22, k: .8 }); }
      if (S.beamOn) beamShape();
    });
    // the Big Light: thin where it leaves the lens, hottest where it goes in, and two threads wound round it all the way. (nr, out: the beam and the glow round it swell out of the lens over the
    // first hand's breadth: at full strength from the first point on they begin with a straight edge)
    function beamShape() {
      var big = P.big > 1 ? P.big : 1, e = S.beamP, k = Math.min(1, S.beamT * 9) * Math.min(1, (TF.beamT * (big > 1 ? 1.25 : 1) - S.beamT) * 6), o = suit.lens, n = 14, i, far = v0.subVectors(e, o).length(), q = S.bq || (S.bq = []); if (!S.bv) S.bv = new Float32Array(n * 3);
      for (i = 0; i < n; i++) { var u = i / (n - 1); u = Math.min(u * u, (LENS[i] || 1e4) / Math.max(far, .1)); q[i] = i ? (n - 1) * Math.sqrt(u) : 0; if (!i) u = 0; S.bv[i * 3] = o.x + (e.x - o.x) * u; S.bv[i * 3 + 1] = o.y + (e.y - o.y) * u; S.bv[i * 3 + 2] = o.z + (e.z - o.z) * u; }
      var ww = ((big > 1 ? .95 : .46) + .07 * Math.sin(S.bobT * 71)) * k * big, open = S.beamOpen, wide = function (i) { var u = q[i] / (n - 1); return 1 + (big > 1 ? 1.3 : 4.6) * Math.min(1.4, u * u * far / 90); }, ramp = big > 1 ? 10 : 7, nr = function (i) { return i ? k * (.3 + .7 * M.smooth(q[i] / 6)) * (open ? M.smooth((n - 1 - q[i]) / 4) : 1) : 0; }, out = function (i) { var u = q[i] / (n - 1); return nr(i) * M.smooth(u * u * far / (big > 1 ? 9 : 5)); };
      if (big > 1) { // the storm goes with it
        for (i = 0; i < 3; i++) { var u0 = Math.random() * .7, u1 = u0 + M.rnd(.08, .28), rr = ww * M.rnd(.8, 1.7); v0.lerpVectors(o, e, u0); v1.lerpVectors(o, e, Math.min(1, u1)); v0.x += M.rnd(-rr, rr); v0.y += M.rnd(-rr, rr); v0.z += M.rnd(-rr, rr); v1.x += M.rnd(-rr, rr); v1.y += M.rnd(-rr, rr); v1.z += M.rnd(-rr, rr); F.bolt(v0, v1, { w: .16, life: .09, fork: 1, k: 1.5, jag: .12, col: [1.8, 2.8, 5.4] }); }
        F.strip(S.bv, n, function (i) { return ww * 1.7 * (.06 + .94 * M.smooth(q[i] / 11)) * wide(i); }, [.8, 1.7, 4.6], function (i) { return out(i) * .42; }, 0); }
      if (P.glass) fringe(n, ww, out, wide, ramp); F.strip(S.bv, n, function (i) { return ww * (.09 + .91 * M.smooth(q[i] / ramp)) * wide(i); }, big > 1 ? [5.2, 3.7, 1.7] : P.glass ? [5.4, 2.7, .62] : [5.2, 3.3, 1.15], nr, 1); F.strip(S.bv, n, function (i) { return ww * 2.9 * (.06 + .94 * M.smooth(q[i] / (ramp + 1))) * wide(i); }, P.glass ? [.85, .33, .07] : [.80, .46, .14], function (i) { return out(i) * (big > 1 ? .5 : .75); }, 0);
      threads(o, v0.subVectors(e, o).normalize(), Math.min(far, 70), .10 * big, .024 * big, P.glass ? [[5, 1.0, .25], [1.6, .9, 5]] : [[5, 2.6, .6], [5, 2.6, .6]], k * .8, 1.15, -31);
      if (!open) F.glow(e.x, e.y, e.z, 3.4 * k, [3.6, 2.3, .9], .035, 1);
    }
    // two bright threads wound round a line that starts at o and runs along d: r wide at its start, wider by `more` a metre
    var HX = 64, hx = new Float32Array(HX * 3), hb = new V3(), hw = new V3(); function threads(o, d, len, r, more, cols, al, turn, spin) {
      hb.set(0, 1, 0); if (Math.abs(d.y) > .9) hb.set(1, 0, 0); hb.cross(d).normalize(); hw.crossVectors(d, hb); for (var s = 0; s < 2; s++) { for (var i = 0; i < HX; i++) { var u = i / (HX - 1), z = .5 + (len - .5) * u * (.35 + .65 * u), a = z * turn / (1 + z * .035) + F.time.value * spin + s * Math.PI, q = r + z * more, c = Math.cos(a) * q, w = Math.sin(a) * q; hx[i * 3] = o.x + d.x * z + hb.x * c + hw.x * w; hx[i * 3 + 1] = o.y + d.y * z + hb.y * c + hw.y * w; hx[i * 3 + 2] = o.z + d.z * z + hb.z * c + hw.z * w; } F.strip(hx, HX, function (i) { var u = i / (HX - 1); return (.03 + .10 * u) * (r > .15 ? 2 : 1); }, cols[s], function (i) { var u = i / (HX - 1); return al * Math.min(1, u * 9) * (1 - u) ; }, 0); }
    }
    // old cut glass splits its light: a red edge above, a violet one below
    function fringe(n, ww, nr, wide, ramp) { var q = S.bq, b = S.fv || (S.fv = new Float32Array(n * 3)); [[1, [2.6, .30, .08]], [-1, [.55, .30, 2.4]]].forEach(function (f) { for (var i = 0; i < n; i++) { var w = ww * .62 * f[0] * (.09 + .91 * M.smooth(q[i] / ramp)) * wide(i); b[i * 3] = S.bv[i * 3] + Cam.up.x * w; b[i * 3 + 1] = S.bv[i * 3 + 1] + Cam.up.y * w; b[i * 3 + 2] = S.bv[i * 3 + 2] + Cam.up.z * w; } F.strip(b, n, function (i) { return ww * .62 * (.09 + .91 * M.smooth(q[i] / ramp)) * wide(i); }, f[1], nr, 0); }); }
    function mode(gnd, fly, dt) { var m = gnd ? 'ground' : 'hover'; if (fly) m = boostK > .35 ? 'boost' : 'fly'; if (S.coil >= .12) m = 'aim'; if (S.beam > 0) m = P.big > 1 ? 'bigbeam' : 'beam'; if (S.storm > 0) m = P.tether ? 'duel' : 'storm'; if (P.mode === 'dive') m = 'slam'; if (P.push) m = S.storm > 0 ? 'storm' : 'push'; if (P.lame) m = 'lame'; if (!P.camMode) Cam.mode = m; Cam.look = S.coil >= 0 ? .62 : S.beam > 0 ? .5 : 1; SR.R.speed = M.damp(SR.R.speed, fly ? fly && P.fast * .85 : S.dashT > 0 ? .5 : P.mode === 'dive' ? .8 : 0, 5, dt); Cam.zoom = 0; }
    function sounds(dt, gnd, fly, fast) { if (!SR.Audio) return; if (!wind) { wind = SR.Audio.loop('wind'); jets = SR.Audio.loop('jet'); coilS = SR.Audio.loop('coilHum'); beamS = SR.Audio.loop('beamLoop'); seaS = SR.Audio.loop('rain'); } wind.set(M.sat(P.v.length() / 75) * .85, .7 + fast * .75); jets.set(gnd ? 0 : Math.min(1, .16 + jetK * .3), .8 + fast * .55 + riseK * .1); coilS.set(S.coil >= 0 ? .5 * M.sat(S.coil / TF.heavyT) : S.beam > 0 && !S.beamOn ? .6 : 0, .7 + (S.coil >= 0 ? S.coil : S.beam)); beamS.set(S.beamOn ? .9 : 0, 1); seaS.set(skimK * .7, 1.1 + .35 * fast); }
    actor.onStep = function (s, at, sp) { if (!grounded()) return; var hv = P.lame ? 1 : M.sat((P.v.length() - 2) / 6); A().play('stepMetal', { vol: .35 + .3 * hv, rate: P.lame ? .72 : M.rnd(.9, 1.05) }); if (hv > .3) A().play('stomp', { vol: .16 + .22 * hv, rate: 1.35 }); if (P.lame) { Cam.kick(-.008, (s === 'l' ? 1 : -1) * .004, (s === 'l' ? 1 : -1) * .006); F.puff(at.x, at.y + .05, at.z, 1, { s0: .15, s1: .8, a: .25 }); } };
    P.dispose = function () { P._off(); unlit(); actor.dispose(); suit.dispose(); if (P.glass) { P.glass.removeFromParent(); if (P.glass.dispose) P.glass.dispose(); } F.drop(lensH); F.drop(lensB); F.drop(lensL); F.drop(jl); for (var n in trail) trail[n].end(); if (wake) wake.end(); [wind, jets, coilS, beamS, seaS].forEach(function (s) { if (s) s.stop(); }); SR.R.speed = SR.R.charge = 0; };
    return P;
  };
  // a bull's-eye out of the Penny Light: steps cut in rings, a bite out of one edge, a crack across it, and a brass hoop bent for it a minute ago. It faces +Z
  SR.R.makes.glass = function (add) { var m = SR.Bird.glass(); add(m, m.dispose); };
  SR.Bird.glass = function () {
    var R0 = .076, p = [[0, 0], [R0, 0], [R0, .011]], i, r = [.076, .064, .052, .040, .027]; for (i = 0; i < 4; i++) { p.push([r[i] - .0006, .0125], [r[i + 1] + .0012, .025 - i * .0012], [r[i + 1], .0128]); } p.push([.026, .021], [.020, .0262], [.011, .0295], [0, .0305]);
    var g = new T.LatheGeometry(p.map(function (q) { return new T.Vector2(q[0], q[1]); }), 48).toNonIndexed(), a = g.attributes.position, v = new V3(); for (i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); var th = Math.atan2(v.x, v.z), q = Math.hypot(v.x, v.z), lim = 1; if (th > .35 && th < 1.5) lim = .60 + .30 * Math.abs(Math.sin(th * 7.3)) + .10 * Math.sin(th * 23); if (q > R0 * lim) { v.x *= R0 * lim / q; v.z *= R0 * lim / q; } a.setXYZ(i, v.x, v.z, v.y); } g.computeVertexNormals();
    // (turned from lying flat to facing +Z, which turns every triangle inside out: swap them back)
    for (i = 0; i < a.count; i += 3) { for (var c = 0; c < 3; c++) { var t = a.getComponent(i, c); a.setComponent(i, c, a.getComponent(i + 1, c)); a.setComponent(i + 1, c, t); } } g.computeVertexNormals();
    var parts = [[g, 7, 0, 0, 0, 0, 0, 0, 0], [new T.TorusGeometry(.0785, .0058, 8, 40, 4.75), 4, 0, 0, .009, 0, 0, 1.62, .8]], bar = function (x, y, l, w, an, z) { parts.push([new T.BoxGeometry(l, w, .010), z, x, y, z === 4 ? .014 : .0235, 0, 0, an, .6]); }; bar(-.030, -.012, .046, .0016, .52, 13); bar(.006, .004, .034, .0015, .22, 13); bar(.034, -.004, .032, .0013, -.70, 13); bar(.012, .022, .026, .0011, 1.25, 13); bar(-.075, .012, .022, .009, 0, 4); bar(.020, -.074, .022, .009, 1.57, 4); bar(-.030, .070, .022, .009, 1.95, 4);
    var mt = SR.Rig.material({ dirt: .2, key: 'g', facet: true, zones: { 7: { c: 0x7f9c8d, r: .05, k: 1, m: .1 }, 4: { w: .8 } } }), m = new T.Mesh(SR.Rig.bake(parts), mt); m.mat = mt; mt.userData.u.uWet = SR.R.wet; mt.userData.u.uGlow.value[0].set(1, .42, .10, 0); m.dispose = function () { m.geometry.dispose(); mt.dispose(); }; return m;
  };
})();
