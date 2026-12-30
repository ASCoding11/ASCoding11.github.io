/*
 * The end of chapter 2 (the coast, by night): out of the top of the shaft like a cork, too high, and into the storm. Lightning finds
 * the rig, the rig fills up, and what fills up has to go somewhere: six gunboats, spread round half the horizon, and they shoot back.
 * Then a long way down, and the lifeboat.
 * SR.Levels[2] is this place when the save point is 7; levels/boil.js comes here with SR.Menu.swap(7).
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, G = SR.G, F = SR.FX, R = SR.R, C = SR.Combat, Cam = SR.Cam, V3 = T.Vector3, PI = Math.PI, Lv = SR.Levels, X = Lv.tools, K = Lv.coast, tween = X.tween, shot = X.shot, drift = X.drift, head = X.head, scene = Lv.scene, follow = K.follow;
  var say = function (id, o) { return SR.say(id, o); }, snd = function (n, o) { if (SR.Audio) SR.Audio.play(n, o); }, at = function (n, p, o) { if (SR.Audio) SR.Audio.at(n, p, o); }, vec = function (x, y, z) { return new V3(x, y, z); }, P0 = vec(0, 0, 0), P1 = vec(0, 0, 0), P2 = vec(0, 0, 0), P3 = vec(0, 0, 0), UP = vec(0, 1, 0), sea = function (x, z) { return SR.Water.height(x, z); };
  // the same storm as the raid's, at night: no gold left in it
  var NIGHT = { sun: [-.62, .3, -.36], sunCol: '#8fb4dc', sunI: .8, zenith: '#0a121d', horizon: '#33485a', ground: '#070b10', hemiSky: '#5b7ba4', hemiGround: '#1c242d', hemiI: 1.0, fog: '#1d2a36', beams: .2,
    cloud: { cov: .07, soft: .45, scale: 1.25, k: 1, lit: [.10, .13, .175], dark: [.012, .018, .030] }, look: { exp: 1.36, lift: 1.12, sat: 1.02, cool: [-.02, .003, .04], warm: [1.04, 1, .92], con: 1.1, vig: .38, bloom: .17, glow: 1 } };

  // the gunboats: where from, and which way round the lifeboat they go. The first two are the ones the scene shows, coming straight at it
  var FLEET = [[-738, 556, -1], [-746, 634, 1], [-790, 462, -1], [-684, 690, 1], [-926, 482, 1], [-986, 572, -1]], ZAP = .8, CHARGE = 10,
    CRAWL = [['upperarm_l', 'hand_l'], ['spine_03', 'upperarm_l'], ['spine_03', 'upperarm_r'], ['pelvis', 'calf_l'], ['pelvis', 'calf_r'], ['pelvis', 'spine_03'], ['calf_l', 'foot_l'], ['calf_r', 'foot_r'], ['Head', 'upperarm_l'], ['Head', 'spine_02']];

  Lv._crown = function () {
    var P, fl = null, boat = null, crew = [], guns = [], men = [], lid = [], rattle = 0, load = 0, zapT = 0, hook = null, shell = 0, sunk = false, boil = 0, spotW = null, key = null, keyAt = [.1, 3.7, 5.7], SH = vec(-898, 67.3, 774), FALL = vec(-852, 0, 628), TOP = 187,
      hitT = 0, last = null, downed = 0, lan = { open: false, k: 1, on: false, d: vec(0, 0, 0), e: vec(0, 0, 0), fx: 0, used: false, hum: null, cv: new Float32Array(42), nt: 0 },
      L = Lv._coast({ begin: begin, step: step, draw: draw, end: end, nav: false, level: { atmos: 'storm', people: ['hand', 'lampman', 'morwenna', 'jago'], rigs: ['kettle', 'gunboat', 'props'] } });

    function begin() {
      R.setAtmos('storm', NIGHT); SR.Guard.on = false; SR.fade(1, .01); P = G.player = SR.Kettle({}); for (var n in P.can) P.can[n] = false; P.frozen = true; P.god = true; P.noLamp = true; P.place(SH.x, 40, SH.z, PI * .82); P.actor.root.visible = false; P.steam = 1; if (SR.Audio) { SR.Audio.music(null, 1); SR.Audio.through('mor', 'horn'); }
      // planks over the hole, and nothing at all under them
      var g = new T.CircleGeometry(2.7, 28); g.rotateX(-PI / 2); var m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0x010203, fog: false })); m.position.set(SH.x, SH.y - .05, SH.z); L.root.add(m);
      for (var i = -4; i <= 4; i++) { var b = K.made([K.box(.54, .08, 2 * Math.sqrt(8.1 - i * i * .36) + .3, 0, 0, 0, 0)]); b.position.set(SH.x + i * .6, SH.y + .05, SH.z + M.rnd(-.12, .12)); b.rotation.y = M.rnd(-.03, .03); b.p0 = b.position.clone(); L.root.add(b); lid.push(b); }
      SR.run(story, 'story');
    }
    function* story() {
      yield .15; yield* scene(function* () { yield* out(); yield* strike(); yield* boats(); }, 'crown'); ready(); yield* letGo(); yield* down(); yield* found();
      SR.Menu.done([['Gunboats, by lightning', downed + ' / ' + guns.length], ['Knocked cold', SR.Menu.kos || '–']], { yaw: .5, d: 7.6, h: .8, fov: 37, c: function (o) { return o.set(FALL.x + 1.1, 1.35, FALL.z - .8); } });
    }

    // ================================================================ out
    function* out() {
      men = [['lampman', -.7, -3.5, 0, .23], ['hand', -3.4, .5, PI / 2, .26]].map(function (r) { return SR.Foes.man(r[0], SH.x + r[1], SR.W.terrainH(SH.x + r[1], SH.z + r[2]) + r[4], SH.z + r[2], { lift: r[4], yaw: r[3], hush: true, brain: SR.Foes.IDLE }); }); men[1].watch = function () { return men[0]; };
      SR.fade(0, 1.1); drift(vec(SH.x - 8.6, 67.0, SH.z - 8.8), vec(SH.x - 7.4, 66.9, SH.z - 7.5), vec(SH.x + .4, 69.9, SH.z), vec(SH.x + .1, 69.1, SH.z), 4.6, 46); yield 1.0; snd('whistle', { vol: .16, rate: .60 }); yield 1.1; say('c2_39'); yield .7; snd('whistle', { vol: .32, rate: .78 }); rattle = .25; yield .75;
      // it is coming from under the boards
      shot(vec(SH.x + .5, 67.62, SH.z - 1.2), head(men[0], -.10), 46); men[0].watch = SH; men[1].watch = SH; tween(1.5, function (k) { rattle = .25 + .75 * k; }); snd('whistle', { vol: .75, rate: 1.0 }); yield 1.05; men[1].go(SH.x - 9, SH.z - 3, 4.4, .5); yield .45;
      shot(vec(SH.x - 10.6, 66.9, SH.z - 7.6), function () { return P1.set(M.lerp(SH.x, P.actor.root.position.x, .8), M.clamp(P.actor.root.position.y + .6, 70.2, 300), M.lerp(SH.z, P.actor.root.position.z, .8)); }, 62); yield .35; burst(); SR.slow(.22, .95); yield 1.9;
    }
    function burst() {
      rattle = 0; snd('boomL'); snd('jetSteam', { rate: .7 }); snd('whistle', { rate: 1.25 }); snd('shaftGo'); SR.hitstop(.07); Cam.shake(1); F.light(P0.copy(SH).setY(69.5), 15, .6, [1, .70, .40], 26); for (var i = 0; i < 70; i++) { var a = Math.random() * 6.28; F.steam(SH.x + Math.cos(a) * 1.4, SH.y + .3, SH.z + Math.sin(a) * 1.4, P1.set(Math.cos(a) * M.rnd(1, 12), M.rnd(6, 34), Math.sin(a) * M.rnd(1, 12)), 1, M.rnd(1.6, 3.4)); }
      F.ring(SH.x, SH.y + .3, SH.z, 1, 13, .55, [.75, .8, .86], { look: 1, a: .7 }); F.chips(SH.x, SH.y + .3, SH.z, 0, 1, 0, 50, [.34, .26, .17], { speed: 17, size: 1.8 }); lid.forEach(function (b, n) { SR.Foes.toss(b, P1.set((n - 4) * 1.7 + M.rnd(-2, 2), M.rnd(14, 27), M.rnd(-8, 8)), 30, { ws: M.rnd(3, 8), r: .12 }); }); lid = [];
      men.forEach(function (m) { P2.subVectors(m.pos, SH).setY(0).normalize().setY(.5).normalize(); m.out({ kind: 'blast', from: SH.clone(), dir: P2.clone(), at: m.c.clone(), force: 13 }, true); }); fl = { m: 'up', t: 0, v: 36, x: SH.x, y: SH.y - 1, z: SH.z, jet: 1 }; P.actor.root.visible = true; P.pos.set(fl.x, fl.y, fl.z); P.pp.copy(P.pos); P.pose = 'stand'; P.face = 2.5;
    }

    // ================================================================ up, and what is up there
    function rel(x, y, z) { var p = vec(0, 0, 0); return function () { return p.copy(P.actor.root.position).add(P3.set(x, y, z)); }; }
    function* strike() {
      if (!fl) burst(); shot(rel(4.2, 7.4, 3.0), rel(-1.0, -3, -1.4), 62); yield function () { return fl.v < 15; }; say('c2_40'); fl.jet = .4; snd('vent'); yield function () { return fl.v < 3; }; fl.jet = 0; snd('vent', { rate: .7, vol: .6 }); yield function () { return fl.v < .4; }; fl.m = 'hang'; fl.t = 0;
      // nothing under it, nothing over it
      shot(rel(1.5, 1.5, -3.1), rel(0, 1.35, 0), 40); yield 1.35;
      shot(vec(fl.x - 26, fl.y - 15, fl.z - 25), rel(3, 11, 2), 56); yield .55; load = .02; zapT = 1.35; bang(true); tween(1.6, function (k) { load = Math.max(.02, k); }); yield 1.5;
      shot(rel(1.15, 1.75, -2.25), rel(-.05, 1.50, 0), 34); say('c2_41'); yield 3.1;
    }
    // one stroke of it, down through the rig
    function bang(first) {
      var p = P.cpos; P0.set(p.x + M.rnd(-46, 46), 385, p.z + M.rnd(-46, 46)); P1.copy(p).setY(p.y + 1.05); F.bolt(P0, P1, { w: first ? 3.4 : 1.7, life: first ? .5 : .2, fork: 7, k: first ? 2.4 : 1.7, flick: .05, jag: .12 }); if (first) R.strike(P2.subVectors(P0, R.camera.position), .34); F.light(p, first ? 110 : 36, .26, [.7, .85, 1], 90); F.glow(P1.x, P1.y, P1.z, first ? 16 : 8, [2.4, 3.2, 5], .22); if (first && SR.settings.flashes) R.flash.set(.16, .2, .3);
      if (first) { snd('lightningBig'); snd('stormCatch'); SR.hitstop(.13); Cam.shake(.8); SR.haptic('boom'); } else { snd('zapFoe', { vol: .5, rate: M.rnd(.7, 1.1) }); Cam.shake(.2); }
    }

    // ================================================================ who is down there
    function place() {
      if (boat) return; boat = K.Hull(L, 'lifeboat', -796, 594, -1.2, 12, 1.7); boat.lamp = F.cone({ pos: vec(0, 0, 0), dir: vec(0, 0, 1), len: 120, spread: .06, col: [2.2, 2.0, 1.6], k: .7 }); boat.h = F.halo({ pos: boat.lamp.pos, s: 1.4, far: .014, max: 5, col: [5, 4.6, 3.8], k: 1 }); boat.look = vec(-840, 0, 622); boat.v = 5; boat.move = function (dt) { boat.p.x += Math.sin(boat.yaw) * boat.v * dt; boat.p.z += Math.cos(boat.yaw) * boat.v * dt; boat.step(dt); };
      crew = [['morwenna', 'mor', -.52, 1.46, 4.2], ['jago', 'jago', .50, 1.58, 4.8]].map(function (r) { var m = SR.Foes.friend(r[0], boat.p.x, 2, boat.p.z, { say: r[1] }); K.aboard(m, boat, r[2], r[3], r[4], 0); return m; }); spotW = { p: [boat.look.x, 1.5, boat.look.z], col: [1, .92, .74], k: 0 }; SR.Water.lamps.push(spotW);
      guns = FLEET.map(function (r, i) { var w = i < 2 ? [[-806, i ? 622 : 566], [-900, i ? 640 : 600]] : round(r[0], r[1], r[2]), g = SR.Foes.boat(r[0], r[1], { yaw: Math.atan2(w[0][0] - r[0], w[0][1] - r[1]), route: w, hush: true, speed: i < 2 ? 5.5 : 13, hp: 1, lit: 28 }); g.crew = i < 3 ? 1 : 0; return g; });
    }
    // round and round it, like dogs: the next twelve marks of the ring somebody is on (and never up the beach)
    function round(x, z, way) { var a = Math.atan2(z - 600, x + 836), r = M.clamp(Math.hypot(x + 836, z - 600), 84, 150), l = []; for (var i = 1; i < 13; i++) { var b = a + way * i * .52, q = M.lerp(r, 104, Math.min(1, i / 5)); l.push([-836 + Math.cos(b) * q, Math.min(690, 600 + Math.sin(b) * q)]); } return l; }
    function* boats() {
      place(); var b = boat.p; shot(function () { return boat.at(2.1, 3.3, 7.8, P0); }, function () { return P1.set(b.x + 30, 1.8, b.z - 5); }, 42); shell = .12; yield 1.9; shot(rel(1.3, 1.25, -2.5), rel(-.1, 1.62, 0), 30); yield .35; say('c2_43'); yield 1.35;
    }
    // their shells, walking up to the lifeboat
    function shells(dt) {
      shell -= dt; if (shell > 0) return; var l = guns.filter(function (g) { return g.alive; }); if (!l.length) return; shell = M.rnd(.35, .8) * Math.max(.6, 2 / l.length); var g = l[Math.floor(Math.random() * l.length)], a = Math.random() * 6.28, r = M.rnd(5.5, 13); P0.set(g.c.x + Math.sin(g.yaw) * 5.2, g.c.y - .1, g.c.z + Math.cos(g.yaw) * 5.2); P1.set(boat.p.x + Math.cos(a) * r, 0, boat.p.z + Math.sin(a) * r); F.tracer(P0, P1, .12, [6, 3.6, 1.4]); F.glow(P0.x, P0.y, P0.z, 3, [7, 4, 1.4], .08); F.splash(P1.x, 0, P1.z, 2.6); at('boatGun', P0); at('splashM', P1); boat.heel = M.rnd(-.12, .12); SR.after(.25, function () { if (boat) boat.heel = 0; });
    }

    // ================================================================ it has to go somewhere
    function ready() {
      place(); men.forEach(function (m) { if (!m.gone) { m.dispose(); m.gone = true; } }); men = []; lid.forEach(function (b) { b.removeFromParent(); }); lid = []; rattle = 0; load = 1; zapT = 0; P.actor.root.visible = true; P.pose = null; fl = { m: 'fall', t: 0, v: -1, x: -878, y: TOP, z: 716, x0: -878, z0: 716, y0: TOP, jet: 0 }; P.pos.set(fl.x, fl.y, fl.z); P.pp.copy(P.pos); P.face = null; shell = Math.max(shell, .3); SR.fade(0, .2); SR.Hud.show(true); Cam.sideK = -2.4; Cam.distK = 1.3; Cam.snap(2.21, -.62); lan.open = true;
      // (it is this script that moves the rig, not its own step: without this the gunners would aim at somebody who hangs still)
      var own = P.step; P.step = function (dt) { own.call(P, dt); if (fl && fl.m === 'fall') P.v.set(0, fl.v, 0); };
      // they shoot back. It does not break the rig, but every shell that finds it knocks some of the storm out of it, and the rig down
      guns.forEach(function (g) { g.o.hush = false; g.o.sure = 1.6; g.fireT = M.rnd(.3, 1.6); if (g.o.speed < 13) { g.o.speed = 13; g.route = round(g.pos.x, g.pos.z, FLEET[guns.indexOf(g)][2]); g.ri = 0; } }); P.hurt = function (d, h) { if (!fl || fl.m !== 'fall' || G.cine || hitT > 0) return; hitT = 1.1; fl.v -= 5; lan.k = Math.max(0, lan.k - .03); Cam.shake(.5); R.hurt = Math.min(1, R.hurt + .3); P.actor.flinch(h && h.dir ? h.dir.x : 0, h && h.dir ? h.dir.z : 1, 1.4); snd('hurt', { vol: .7 }); SR.haptic('hurt', .5); F.sparks(P.cpos.x, P.cpos.y, P.cpos.z, 0, 1, 0, 10, { speed: 9 }); SR.emit('hurt', d, h); };
      P.can.punch = true;   // (the button a phone lets it go with)
      if (SR.Audio) SR.Audio.music('fly', .4);
    }
    function left() { return guns.filter(function (g) { return g.alive; }).length; }
    function* letGo() {
      SR.Hud.tip('Hold {fire}. Sweep it across the gunboats', 9, function () { return !left(); }); var t = 0, dry = 0, n = -1; guns.forEach(function (g, i) { SR.Hud.mark('g' + i, function () { return SR.Hud.seen(g, 'c'); }, { kind: 'foe', up: 3 }); });
      yield function (dt) { hitT -= dt; if (left() !== n) { n = left(); SR.Hud.goal('Let it go', { n: guns.length - n, of: guns.length }); } guns.forEach(function (g, i) { if (!g.alive) SR.Hud.unmark('g' + i); }); if (!n) t += dt; if (lan.k <= 0) dry += dt; return fl.y < 30 || t > .75 || dry > .8; };
      downed = guns.length - left(); SR.Hud.goal(null); SR.Hud.tip(null); guns.forEach(function (g, i) { SR.Hud.unmark('g' + i); g.o.hush = true; }); lan.open = false; P.can.punch = false;
    }
    function lance(dt) {
      var on = lan.open && lan.k > 0 && (SR.In.down('fire') || SR.In.down('aim') || SR.In.down('beam')) && !G.cine, a = P.suit.fist.r; if (on && !lan.on) { lan.used = true; lan.d.copy(Cam.fwd); snd('lightningNear'); snd('beamFire', { rate: 1.2 }); Cam.punch(9); Cam.kick(.05); SR.hitstop(.04); SR.haptic('boom'); if (SR.settings.flashes) R.flash.set(.02, .026, .04); lan.hum = SR.Audio && SR.Audio.loop('beamLoop'); if (lan.hum) lan.hum.set(.9, 1.35); }
      if (!on && lan.on) { snd('beamEnd'); if (lan.hum) lan.hum.stop(); lan.hum = null; } lan.on = on; if (!on) return;
      lan.k = Math.max(0, lan.k - dt / CHARGE); load = .2 + .8 * lan.k; var A = C.aim, q = A.lock || A.foe; P1.subVectors(q ? q.c : A.p, a).normalize(); if (P1.dot(Cam.fwd) < .4) P1.copy(Cam.fwd); lan.d.lerp(P1, 1 - Math.exp(-15 * dt)).normalize();
      var ex = C.pierce(P0.copy(a), lan.d, 700, 6.5, function (f) { f._z = (f._z || 0) + dt; f.shots = 0; f.fireT = Math.max(f.fireT, .9); if (Math.random() < .5) F.arcs(f.c.x + M.rnd(-2, 2), f.c.y, f.c.z + M.rnd(-4, 4), 1.6 + f._z, 3); if (f._z > ZAP && f.alive) { last = f; f.hurt(1e5, { kind: 'arc', from: a.clone(), dir: lan.d.clone(), at: f.c.clone(), force: 9 }); jump(f); } }); lan.e.copy(a).addScaledVector(lan.d, ex.t); var e = lan.e; Cam.shake(dt * 2.2); SR.haptic('beam'); fl.v = M.damp(fl.v, -1.5, 2.2, dt);
      lan.fx -= dt; if (lan.fx <= 0) { lan.fx = .05; F.steam(e.x, e.y, e.z, P2.set(0, 11, 0), 5, 4.2); if (ex.wet) F.splash(e.x, 0, e.z, 2.8); else F.sparks(e.x, e.y, e.z, 0, 1, 0, 12, { speed: 16, size: 1.6 }); F.light(e, 130, .12, [.62, .82, 1], 60); F.glow(e.x, e.y + .6, e.z, 11, [1.6, 2.4, 4.4], .07); for (var i = 0; i < 2; i++) { var an = Math.random() * 6.28, r = M.rnd(9, 24); F.bolt(P2.copy(e).setY(e.y + .5), P3.set(e.x + Math.cos(an) * r, e.y + .4, e.z + Math.sin(an) * r), { w: .35, life: .14, fork: 3, k: 1.1, jag: .22 }); } }
    }

    // and it does not stop at one: from a boat that goes up it jumps over the water to the next
    function jump(f) {
      var q = null, bd = 150; guns.forEach(function (g) { var d = g.alive ? g.c.distanceTo(f.c) : 1e9; if (d < bd) { bd = d; q = g; } }); if (!q) return; q._z = Math.min(ZAP * .9, (q._z || 0) + ZAP * .4); F.bolt(P2.copy(f.c), P3.copy(q.c), { w: 1.2, life: .45, fork: 6, k: 1.9, jag: .13, flick: .05 }); F.arcs(q.c.x, q.c.y, q.c.z, 3, 6); F.light(q.c, 70, .3, [.62, .82, 1], 60); at('zapFoe', q.c, { k: 3 });
    }

    // ================================================================ a long way down
    function splash() {
      if (sunk) return; sunk = true; var x = FALL.x, z = FALL.z; fl = { m: 'under' }; P.actor.root.visible = false; F.surge(x, sea(x, z), z, 2.6, 9); F.splash(x, 0, z, 5); snd('splashL'); snd('boomL', { vol: .5, rate: .7 }); Cam.shake(.7); for (var i = 0; i < 4; i++) F.ring(x, .2, z, 1 + i, 14 + i * 5, 1.6 + i * .3, [.5, .58, .62], { tile: F.TILE.RIPPLE, look: 1, a: .45, delay: i * .12 }); boil = 1; zapT = 0;
      if (load > .04) { // what is left goes into the water, and so do they
        snd('lightningBig', { rate: .9 }); if (SR.settings.flashes) R.flash.set(.13, .16, .24); F.light(P0.set(x, 3, z), 240, .5, [.6, .8, 1], 120); for (i = 0; i < 16; i++) { var a = i / 16 * 6.28, r = M.rnd(40, 90); F.bolt(P0.set(x, .5, z), P1.set(x + Math.cos(a) * r, .4, z + Math.sin(a) * r), { w: .55, life: .6, fork: 5, k: 1.2, jag: .16 }); } } load = 0;
      guns.forEach(function (g, i) { if (g.alive) SR.after(.35 + i * .3, function () { if (g.alive) g.hurt(1e5, { kind: 'arc', from: FALL.clone(), dir: vec(0, 1, 0), at: g.c.clone(), force: 9 }); }); });
    }
    function* down() {
      Cam.sideK = null; Cam.distK = 1; var won = !left();
      yield* scene(function* () {
        if (won) { fl.v = 0; var q = last || guns[0]; shot(function () { return boat.at(2.1, 3.3, 7.8, P0); }, function () { return P1.set(q.c.x, 2.4, q.c.z); }, 42); crew.forEach(function (m) { m.watch = function () { return q.c; }; }); yield 1.5; }
        P.face = 2.4; if (!fl) fl = { m: 'fall' }; fl.m = 'fall'; fl.x0 = fl.x = FALL.x - 5; fl.z0 = fl.z = FALL.z + 14; fl.y0 = fl.y = 74; fl.v = -17; P.pos.set(fl.x, fl.y, fl.z); P.pp.copy(P.pos); if (SR.Audio) SR.Audio.music(null, 1.2); shot(rel(1.0, 6.2, 1.8), rel(-.2, -2, -.6), 58); yield function () { return fl.y < 36; };
        shot(vec(FALL.x + 19, 2.3, FALL.z - 12), function () { return P1.set(FALL.x, Math.max(2.2, P.actor.root.position.y * .82), FALL.z); }, 50); yield function () { return sunk; }; yield 2.0;
      }); splash(); P.actor.root.visible = false; SR.hush();
    }

    // ================================================================ and somebody looking
    function* found() {
      var x = FALL.x, z = FALL.z, s0 = vec(x - 8.4, 1.5, z + 5.2); place(); if (SR.Audio) SR.Audio.music('home', 2.5);
      boat.put(x + 34, z - 13, -PI / 2 + .28); boat.v = 0; boat.yaw = -PI / 2 + .28; boat.heel = 0; boat.move = function (dt) { var d = boat.p.x - (x + 5.2), v = M.clamp(d * .42, 0, 9.5); boat.v = v; boat.p.x -= v * dt; boat.p.z = M.lerp(z - 2.7, z - 13, M.sat(d / 29)); boat.yaw = -PI / 2 + .28 * M.sat(d / 29); boat.step(dt); }; boat.look.set(x + 9, 0, z + 12); crew.forEach(function (m) { m.watch = function () { return FALL; }; });
      yield* scene(function* () {
        follow(s0, vec(x - 7.6, 1.45, z + 4.6), function () { return P1.set(x + 7, 1.7, z - 2); }, 5, 44); tween(2.3, function (k) { boat.look.set(M.lerp(x + 9, x - 5, k), 0, M.lerp(z + 12, z - 4, Math.sin(k * 2.6))); }); yield 2.35; tween(.7, function (k) { boat.look.set(M.lerp(x - 5, x, k), 0, M.lerp(z - 2, z, k)); }); yield .5; var mor = crew[0], jago = crew[1]; key = F.hold({ pos: vec(0, 0, 0), k: 1.7, col: [1, .80, .55], r: 4.5 }); say('c2_42'); X.point(mor, FALL, 3.4); shot(function () { return boat.at(-1.95, 3.14, 5.45, P0); }, head(mor, -.06), 34); yield 2.2;
        // over the rail, looking at black water
        shot(function () { return boat.at(-1.15, 4.05, 1.95, P0); }, function () { return P1.set(x + 1.2, 1.25, z - .2); }, 52); yield 1.15; toss(); yield function () { return hook.on; };
        shot(afloat(x + .6, z + 7.6, 1.5), function () { return P1.set(M.lerp(x, boat.p.x, .55), 1.7, boat.p.z); }, 48); yield 1.0; say('c2_44'); keyAt = [1.9, 2.5, 6.2]; shot(function () { return boat.at(2.62, 2.46, 5.9, P0); }, function () { return boat.at(.30, 3.02, 4.55, P1); }, 35); yield 1.6;   // from below, as Kit would see them: whoever looks down at the water has a face from there
        // one brass helmet, the right way up
        rise(); shot(afloat(x + 1.7, z + 2.9, 1.15), rel(.2, 1.62, 0), 36); yield 2.5; Cam.snap(PI / 2, .55); shot(function () { return boat.at(1.05, 3.15, 2.5, P0); }, rel(0, 1.72, 0), 34); yield 2.3; follow(vec(x - 6.5, 2.9, z + 7.5), vec(x - 8, 3.6, z + 9), function () { return P1.set(x + 2.4, 1.6, z - 1); }, 4, 42); yield 1.7; SR.fade(1, 1.5); yield 1.6;
      }, 'rescue'); if (key) F.drop(key); key = null; SR.fade(1, .01); SR.Hud.show(false);
      // (skipped or not: Kit at her side, on the hook, and she lies still)
      if (!hook) toss(); if (fl.m !== 'float') rise(); boat.put(x + 5.2, z - 2.7, -PI / 2); boat.yaw = -PI / 2;
    }
    // a camera that goes up and down with the sea, so the sea never goes over it
    function afloat(x, z, h) { var p = vec(x, h, z), y = null; return function () { var s = sea(x, z) + h; y = y == null ? s : M.lerp(y, s, .1); return p.set(x, y, z); }; }
    // it is one of us who throws the line
    function rail(out) { return boat.at(1.62, 1.95, 2.0, out); }
    function toss() { hook = { t: 0, on: false, p: vec(FALL.x, -.6, FALL.z) }; P.S.hook = { m: 'held', p: hook.p, t: 0 }; fl = { m: 'wait' }; F.splash(FALL.x, 0, FALL.z, 1.4); at('hookOut', FALL, { k: 3 }); snd('whooshS'); }
    function rise() { fl = { m: 'float', y: -2.6 }; P.actor.root.visible = true; P.face = PI * .5; P.pos.set(FALL.x, -2.6, FALL.z); P.pp.copy(P.pos); P.noLamp = false; hook.reel = SR.Audio && SR.Audio.loop('reel'); if (hook.reel) hook.reel.set(.6, .8); }

    // ================================================================ every step
    function step(L_, dt) {
      if (fl) flight(dt); lance(dt); if (boat) boat.move(dt); if (shell > 0 && boat && !sunk) shells(dt); if (zapT > 0) { var b = zapT; zapT -= dt; if (Math.floor(b / .17) !== Math.floor(zapT / .17)) bang(false); }
      if (hook && boat) { hook.t += dt; rail(P0); if (!hook.on) { var k = Math.min(1, hook.t / .55); hook.p.set(M.lerp(FALL.x, P0.x, k), M.lerp(-.4, P0.y, k) + Math.sin(k * PI) * 2.6, M.lerp(FALL.z, P0.z, k)); if (k >= 1) { hook.on = true; at('hookHit', P0, { k: 3 }); at('clank', P0, { rate: .6, k: 3 }); F.sparks(P0.x, P0.y, P0.z, 0, 1, 0, 16, { speed: 7 }); Cam.shake(.35); boat.heel = -.34; crew.forEach(function (m) { m.a.move('stagger'); }); tween(1.6, function (q) { boat.heel = -.34 + .16 * q; }); } } else hook.p.copy(P0); }
      if (boil > 0) { boil = Math.max(0, boil - dt * .02); if (Math.random() < dt * 26) { var a = Math.random() * 6.28, r = Math.random() * 1.5; P0.set(FALL.x + Math.cos(a) * r, 0, FALL.z + Math.sin(a) * r); P0.y = sea(P0.x, P0.z); F.steam(P0.x, P0.y, P0.z, P1.set(0, 2.2, 0), 1, 1.6); if (Math.random() < .5) F.foam(P0.x, P0.y, P0.z, M.rnd(.8, 1.8), 1.4); if (Math.random() < .3) F.spray(P0.x, P0.y, P0.z, 0, 2.4, 0, .5, 1); } }
    }
    function flight(dt) {
      var f = fl, p = P.pos; f.t = (f.t || 0) + dt; if (f.m === 'under' || f.m === 'wait') { p.set(FALL.x, -5, FALL.z); }
      else if (f.m === 'up') { f.v -= (f.t < 2.4 ? 3 : 9.5) * dt; f.y += Math.max(0, f.v) * dt; var k = M.smooth(f.t / 5.6); f.x = M.lerp(SH.x, -878, k); f.z = M.lerp(SH.z, 716, k); p.set(f.x, f.y, f.z); }
      else if (f.m === 'hang') { f.y -= .7 * dt; p.set(f.x, f.y, f.z); if (load > 0) { P.S.boil = .5; P.S.boiled = true; } }
      else if (f.m === 'fall') { if (!lan.on) f.v = M.damp(f.v, G.cine ? -30 : -15, .8, dt); f.y += f.v * dt; var u = M.sat(1 - f.y / f.y0); f.x = M.lerp(f.x0, FALL.x, u); f.z = M.lerp(f.z0, FALL.z, u); p.set(f.x, f.y, f.z); if (f.y < .3) splash(); }
      else if (f.m === 'float') { f.y = M.damp(f.y, -1.12, 1.6, dt); f.s = f.s == null ? sea(FALL.x, FALL.z) : M.lerp(f.s, sea(FALL.x, FALL.z), .1); p.set(FALL.x, f.y + f.s, FALL.z); if (Math.random() < dt * 40 * M.sat(1.2 - f.t * .3)) F.spray(p.x + M.rnd(-.4, .4), Math.max(.3, p.y + M.rnd(1, 2)), p.z + M.rnd(-.4, .4), M.rnd(-1, 1), .2, M.rnd(-1, 1), .4, 1); }
      P.vel.set(0, 0, 0); P.S.fall = 0; P.S.air = f.m !== 'float'; P.ride = P.S.air && f.m !== 'under' && f.m !== 'wait' ? f.m : null; P.S.y0 = p.y; P.steam = f.m === 'up' ? M.sat(1.1 - f.t / 5) : f.m === 'float' ? .4 : Math.max(load, .03); if (f.m === 'up' && f.t < 1.6) F.light(P0.copy(p).setY(p.y - .4), 9, .05, [1, .68, .36], 12); if (f.jet > 0) for (var i = 0; i < 3; i++) { F.steam(p.x + M.rnd(-.3, .3), p.y + .1, p.z + M.rnd(-.3, .3), P1.set(M.rnd(-2, 2), -13, M.rnd(-2, 2)), f.jet > .7 ? 1 : Math.random() < .4 ? 1 : 0, 1.9); } if (f.m === 'up' && f.t < 3 && Math.random() < dt * 40) F.p({ x: SH.x + M.rnd(-1, 1), y: SH.y + .5, z: SH.z + M.rnd(-1, 1), vx: M.rnd(-1, 1), vy: M.rnd(12, 26), vz: M.rnd(-1, 1), life: M.rnd(2, 3.6), s0: 1.4, s1: M.rnd(6, 10), r: .62, g: .66, b: .72, a: .5, drag: .9, tile: F.TILE.SMOKE + (Math.random() < .5 ? 0 : 1), look: 1, spin: M.rnd(-.5, .5), wind: .6 });
    }
    function draw(L_, dt, real, al) {
      // the fist that lets it go
      var h = P.actor.handAt.r; if (lan.open || h.w > .01) { h.w = M.damp(h.w, lan.open ? lan.on ? 1 : .55 : 0, 10, dt || .001); P.actor.bones.upperarm_r.getWorldPosition(P0); P1.subVectors(C.aim.p, P0).normalize(); if (P1.dot(Cam.fwd) < .3) P1.copy(Cam.fwd); h.p.copy(P0).addScaledVector(P1, .56); h.pole.set(-.9, -.5, -.2); if (lan.open) P.face = Cam.yaw; }
      if (boat) { boat.draw(al); boat.g.localToWorld(boat.lamp.pos.set(0, 3.55, .9)); boat.lamp.dir.subVectors(boat.look, boat.lamp.pos).normalize(); if (key) boat.at(keyAt[0], keyAt[1], keyAt[2], key.pos); spotW.p[0] = boat.look.x; spotW.p[2] = boat.look.z; spotW.k = 9; }
      if (dt <= 0) return; lid.forEach(function (b, i) { b.position.copy(b.p0); if (rattle) { b.position.y += Math.abs(Math.sin(G.time * (31 + i * 3))) * .09 * rattle; b.rotation.z = Math.sin(G.time * (27 + i * 5)) * .03 * rattle; if (Math.random() < dt * 9 * rattle) F.steam(b.position.x + .3, SH.y + .1, SH.z + M.rnd(-2.8, 1.2), P1.set(0, 3.5 * rattle, 0), 1, .9); } });
      if (load > 0) { var c = P.cpos, g = P.suit.mat.userData.u.uGlow.value[0], u = P.suit.mat.userData.u; g.x = M.lerp(1, .7, load); g.y = M.lerp(.7, 1.1, load); g.z = M.lerp(.35, 2.2, load); g.w = 3 + 5 * load + Math.random() * 2; u.uFlash.value = Math.max(u.uFlash.value, .035 * load * Math.random()); if (Math.random() < dt * 16 * load) F.arcs(c.x + M.rnd(-.5, .5), c.y + M.rnd(-.8, .9), c.z + M.rnd(-.5, .5), .34, 1);
        if (Math.random() < dt * 40 * load) { var bn = P.actor.bones, on = CRAWL[Math.floor(Math.random() * CRAWL.length)]; if (bn[on[0]] && bn[on[1]]) { bn[on[0]].getWorldPosition(P0); bn[on[1]].getWorldPosition(P1); P2.subVectors(R.camera.position, c).normalize().multiplyScalar(.34); P0.add(P2); P1.add(P2); F.bolt(P0, P1, { w: .045, life: .10, fork: 2, k: 1.1, jag: .26 }); } }   // it crawls over the rig from one place to the next
        if (Math.random() < dt * 5 * load) { P0.set(c.x + M.rnd(-.4, .4), c.y + M.rnd(-.4, .9), c.z + M.rnd(-.4, .4)); F.bolt(P0, P1.copy(P0).add(P2.set(M.rnd(-2.6, 2.6), M.rnd(-1.8, 2.2), M.rnd(-2.6, 2.6))), { w: .06, life: .12, fork: 3, k: 1.1 }); } F.light(c, 4 * load, .06, [.6, .8, 1], 12); }
    }
    L.offR = SR.on('ribbons', function () {
      if (!lan.on) return; var a = P.suit.fist.r, e = lan.e, n = 14, i; for (i = 0; i < n; i++) { var u = i / (n - 1); u *= u; lan.cv[i * 3] = a.x + (e.x - a.x) * u; lan.cv[i * 3 + 1] = a.y + (e.y - a.y) * u; lan.cv[i * 3 + 2] = a.z + (e.z - a.z) * u; } var w = .34 + .10 * Math.sin(G.time * 83); F.strip(lan.cv, n, function (j) { return w * 3.0 * (.03 + .97 * M.smooth(j / 11)); }, [.16, .36, 1.1], .6, 0); F.strip(lan.cv, n, function (j) { return w * (.07 + .93 * M.smooth(j / 11)); }, [2.2, 3.1, 5.2], 1, 1); F.glow(a.x, a.y, a.z, .5, [1.6, 2.3, 4], .035, 1);
      // the stroke itself, and what jumps about round it
      if (G.time >= lan.nt || G.time < lan.nt - 1) { lan.nt = G.time + .032; F.bolt(P2.copy(e), a, { w: .40, life: .055, fork: 7, k: 1.35, jag: .035, near: 30, bend: .05, back: 1 }); for (i = 0; i < 3; i++) F.bolt(P2.copy(e).add(P3.set(M.rnd(-9, 9), 0, M.rnd(-9, 9))), a, { w: .15, life: .055, fork: 2, k: 1.1, jag: .075, near: 24, bend: .13, back: 1 }); }
    });
    function end() { L.offR(); SR.Hud.extra = null; if (lan.hum) lan.hum.stop(); if (hook && hook.reel) hook.reel.stop(); if (spotW) { var i = SR.Water.lamps.indexOf(spotW); if (i >= 0) SR.Water.lamps.splice(i, 1); } if (boat) { boat.end(); F.drop(boat.lamp); F.drop(boat.h); } }
    L.scenes = { out: out, strike: strike, boats: boats, found: found }; L.peek = function () { return { fl: fl, lan: lan, guns: guns, boat: boat, crew: crew, sunk: sunk, load: load }; }; return L;
  };
})();
