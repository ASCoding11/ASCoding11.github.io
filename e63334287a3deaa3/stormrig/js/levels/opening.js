/*
 * How the game opens, once, for somebody who has never finished chapter 1 (SR.Levels._opening, used by SR.Levels[1]): about a minute from
 * the end of the story, in the rig that chapter 3 builds, with everything it can do. Past the lighthouse, storm lanterns, two gunboats, the
 * storm wall; then a stroke of lightning, black, "Eleven days earlier", and the mine (SR.Menu.swap). Seen or not: SR.save.best.open. It can be
 * flown again from the list of chapters (SR.Menu.fresh).
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, G = SR.G, F = SR.FX, R = SR.R, C = SR.Combat, Cam = SR.Cam, V3 = T.Vector3, Lv = SR.Levels, X = Lv.tools, K = Lv.coast, shot = X.shot, scene = Lv.scene;
  var say = function (id, o) { return SR.say(id, o); }, snd = function (n, o) { if (SR.Audio) SR.Audio.play(n, o); }, heat = function (k) { if (SR.Audio) SR.Audio.heat(k); }, vec = function (x, y, z) { return new V3(x, y, z); }, P0 = vec(0, 0, 0), P1 = vec(0, 0, 0), P2 = vec(0, 0, 0), P3 = vec(0, 0, 0);

  Lv._opening = function () {
    var P, wall = null, list = [], strikes = K.strikes(), sky = 0, call = 1, over = false, YAW = 2.69, WC = K.WALL;
    var L = Lv._coast({ begin: begin, step: step, draw: function (L_, dt) { if (wall) wall.draw(dt); }, end: function () { if (wall) wall.end(); L.w = null; }, nav: false, level: { atmos: 'storm', storm: true, people: ['kit', 'hand', 'lampman'], rigs: ['kittiwake', 'wisp', 'gunboat', 'props'] } }); L.quiet = true;   // quiet: the loading screen does not name the chapter yet

    function begin() {
      SR.Hud.show(true); SR.Guard.on = false; wall = L.w = K.wall(L); L.on('playerDown', function () { SR.run(end, 'end'); }); P = G.player = SR.Bird(); P.wear(SR.Bird.glass()); ['beam', 'sprat', 'storm', 'dash', 'fly', 'melee', 'fire', 'jump'].forEach(function (k) { P.can[k] = true; });
      P.place(-400, 61, 344, 2.783); Cam.snap(2.783, 0); if (SR.Audio) SR.Audio.music('eye', 1); heat(0); SR.fade(1, .01); SR.run(story, 'story'); if (SR.Mat.warm) SR.Mat.warm('mine');
    }
    function goal(s, p, o) { SR.Hud.goal(s, o && o.n); if (p) SR.Hud.mark('goal', p, o); else SR.Hud.unmark('goal'); }

    function* story() {
      yield* scene(function* () {
        // the gallery, the weather, and something going past
        P.god = true; P.frozen = true; shot(vec(-329.6, 58.75, 127.6), vec(-30, 150, -1150), 54); yield .3; SR.fade(0, .9); yield say('c1_f1'); P.frozen = false; P.place(-355.2, 61.6, 224, 2.783); Cam.snap(2.783, 0); P.auto = { x: 0, y: 1, sprint: 1 }; P.vel.set(Math.sin(2.783) * 86, 0, Math.cos(2.783) * 86); snd('whoosh', { vol: .7 });
        yield function () { return P.cpos.z < 131; }; snd('sonic'); snd('bwSwipe', { rate: 1.4, vol: .6 }); Cam.shake(.8); shot(vec(-329.6, 58.75, 127.6), function () { return P1.copy(P.cpos).lerp(P2.set(150, 120, -1150), .12); }, 54); say('c1_f2', { soft: 1 }); yield 1.25;
        // who it is
        var fx = Math.sin(YAW), fz = Math.cos(YAW), t = 0; P.place(-402, 5.2, -50, YAW); Cam.snap(YAW, .02); P.auto = { x: 0, y: 1, sprint: 1 }; P.vel.set(fx * 80, 0, fz * 80); shot(function () { t += 1 / 60; var k = M.smooth(M.sat((t - .5) / 1.7)), a = YAW + .42 + 2.35 * k, d = 4.4 + 1.5 * k; return P0.set(P.cpos.x + Math.sin(a) * d, Math.max(SR.Water.height(P.cpos.x, P.cpos.z) + 1.2, P.cpos.y - .4 + 1.7 * k), P.cpos.z + Math.cos(a) * d).clone(); }, function () { return P1.set(P.cpos.x + fx * 1.5, P.cpos.y + .15, P.cpos.z + fz * 1.5); }, 58); yield .4; say('c1_f3', { soft: 1 }); yield 2.35;
      });
      P.frozen = false; P.place(-330, 24, -190, YAW); P.vel.set(Math.sin(YAW) * 70, 0, Math.cos(YAW) * 70); Cam.snap(YAW, .02); P.auto = null; P.god = false; P.safe = 1.5; sky = .5; heat(.4); goal('Clear a way through'); // how to fly stays up until that has been done for a while (or seven seconds have gone by), and only then how to shoot
      var flown = 0, clock = 0, fly = function (dt) { clock += dt; if (P.mode === 'fly') flown += dt; return flown > 1.8; }; SR.Hud.tip('Hold {sprint} to fly. Point where you want to go', 9, function () { return flown > 1.8; });
      yield function (dt) { fly(dt); return clock > 1.6; }; wave(4, 150, 30); say('x_p2', { soft: 1 }); yield function (dt) { return fly(dt) && clock > 3.1 || clock > 7; }; SR.Hud.tip('Hold {fire}: blast them', 9, SR.In.tried('fire')); yield* until(15, 0);
      list = list.concat(K.shoal(10, 140, P.pos.distanceTo(P2.set(WC.x, 30, WC.z)) < 720 ? Math.atan2(P.dir.x, P.dir.z) + Math.PI : null, { hp: 18 })); heat(.7); SR.Hud.tip('Hold {sprat}, sweep it across all of them, and let go', 12, SR.In.tried('sprat', 2)); yield* until(17, 1); SR.Hud.tip(null);
      // two boats, and a very large lamp
      var a = Math.atan2(WC.x - P.pos.x, WC.z - P.pos.z), b = []; if (P.pos.distanceTo(P2.set(WC.x, 30, WC.z)) < 760) a += Math.PI; [-1, 1].forEach(function (s) { var x = P.pos.x + Math.sin(a) * 135 + Math.cos(a) * s * 24, z = P.pos.z + Math.cos(a) * 135 - Math.sin(a) * s * 24; b.push(SR.Foes.boat(x, z, { yaw: a + Math.PI, speed: 7, route: [[P.pos.x + Math.cos(a) * s * 40, P.pos.z - Math.sin(a) * s * 40], [x, z]] })); }); list = list.concat(b); P.charge = P.chargeMax; say('c1_f4', { soft: 1 }); goal('Sink the gunboats'); heat(.85); SR.Hud.tip('{beam}: the Big Light. Sweep it across both of them', 12, function () { return P.S.beam > 1; }); yield* until(20, 0); SR.Hud.tip(null);
      sky = 1.4; heat(1); goal('Go through the wall', function () { var a = Math.atan2(P.pos.x - WC.x, P.pos.z - WC.z); return P3.set(WC.x + Math.sin(a) * 440, 62, WC.z + Math.cos(a) * 440); }, { label: 'The storm wall', near: 0 }); L.w = null; SR.Hud.tip('Hold {sprint} to fly', 5, function () { return P.mode === 'fly'; });
      yield function () { return wall.at(P.cpos) < 640; }; R.weather('wall', 1.6); say('c1_f5', { soft: 1 }); yield function () { var d = wall.at(P.cpos); if (d < 590) SR.Clouds.hide(M.sat((590 - d) / 80)); return d < 500; }; yield* end();
    }
    function wave(n, d, r) { var a = Math.atan2(P.dir.x, P.dir.z); if (P.pos.distanceTo(P2.set(WC.x, 30, WC.z)) < 720) a += Math.PI; for (var i = 0; i < n; i++) { var u = (i / (n - 1 || 1) - .5) * 1.5; list.push(SR.Foes.wisp(P.pos.x + Math.sin(a + u * .5) * d + Math.cos(a) * u * r, Math.max(16, P.pos.y + 6 + (i % 3) * 7), P.pos.z + Math.cos(a + u * .5) * d - Math.sin(a) * u * r, { hp: 18 })); } }
    // until no more than n are left, or it has gone on long enough
    function* until(sec, n) { var t = 0; yield function (dt) { t += dt; list = list.filter(function (x) { return x.alive; }); K.marks(list, 420); return list.length <= n || t > sec; }; }

    // the stroke. Everything stops, and it is eleven days ago
    function* end() {
      if (over) return; var only = SR.Menu.fresh === 'only'; over = true; SR.Menu.fresh = false; SR.save.best.open = 1; SR.writeSave(); G.noPause = true; SR.stopScripts('story'); SR.run(function* () {
        goal(null); SR.Hud.tip(null); K.unmark(); P.god = true; sky = 0; SR.slow(.3, .9); P2.copy(P.cpos); P0.set(P2.x + (WC.x - P2.x) * .4, 190, P2.z + (WC.z - P2.z) * .4); for (var i = 0; i < 3; i++) F.bolt(P0, P2, { w: .5 - i * .12, life: .34, fork: 3, k: 5, col: [3, 4, 6] }); F.light(P2, 14, .4, [.7, .85, 1], 60); if (SR.settings.flashes) R.flash.set(.2, .24, .3); snd('lightningBig'); snd('thunder'); Cam.shake(1); SR.haptic('heavy'); P.adrift = true; P.charge = 0; P.dark = 1; yield .16; SR.fade(1, .10); if (SR.Audio) SR.Audio.music(null, .3); heat(0); yield .35; SR.Hud.bars && SR.Hud.bars(false); yield 1.5; P.frozen = true; if (only) { G.noPause = false; setTimeout(SR.Menu.title, 0); return; } SR.Hud.card('', 'Eleven days earlier', 3); yield 2.7;
        G.noPause = false; SR.Menu.swap(0, true);
      }, 'end');
    }
    function step(L_, dt) {
      strikes.step(dt); if (!P || P.dead || over || G.cine || !sky) return; call -= dt; if (call <= 0) { call = M.rnd(2.6, 4.6) / sky; strikes.call(P.cpos.x + P.v.x * .9 + M.rnd(-46, 46), P.cpos.z + P.v.z * .9 + M.rnd(-46, 46), { t: 1.3, dmg: 14 }); }
    }
    L.peek = function () { return { list: list, wall: wall, over: over }; }; return L;
  };
  var one = Lv[1]; Lv[1] = function () { return !SR.Menu.cp && (SR.Menu.fresh || !SR.save.best.open && !SR.save.done[1]) ? Lv._opening() : one(); };
})();
