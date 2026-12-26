/*
 * Patrol (SR.Levels.patrol): a night on the coast with everything the rig can do, once chapter 3 is finished. Kit takes the rig off its
 * frame on the lighthouse gallery and steps off the rail. Then the calls come in, one after another, until it gets light:
 *   lights  fly a course of light gates            raid    gunboats, to be sunk before they get where they are going
 *   ferry   mines in front of the Marigold         swarm   storm lanterns, in waves
 *   mast    a storm mast running again             shore   Wreckers on the quay at Porthveor
 *   giant   a second Breakwater (every third night, after chapter 5)
 * A lamp burns while a call is being answered; finish before it goes out and it is kept. Lamps kept over all nights earn paint.
 * Saved in SR.save.best.patrol = { nights, lamps (all of them, ever), most (in one night), runs: { course: best seconds } }.
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, G = SR.G, W = SR.W, F = SR.FX, R = SR.R, C = SR.Combat, Cam = SR.Cam, V3 = T.Vector3, PI = Math.PI, HPI = PI / 2, Lv = SR.Levels, X = Lv.tools, K = Lv.coast, tween = X.tween, shot = X.shot, drift = X.drift, scene = Lv.scene, follow = K.follow;
  var say = function (id, o) { return SR.say(id, o); }, snd = function (n, o) { if (SR.Audio) SR.Audio.play(n, o); }, at = function (n, p, o) { if (SR.Audio) SR.Audio.at(n, p, o); }, music = function (n, f) { if (SR.Audio) SR.Audio.music(n, f); }, heat = function (k) { if (SR.Audio) SR.Audio.heat(k); }, vec = function (x, y, z) { return new V3(x, y, z); }, P0 = vec(0, 0, 0), P1 = vec(0, 0, 0), P2 = vec(0, 0, 0), P3 = vec(0, 0, 0), sea = function (x, z) { return SR.Water.height(x, z); };

  // the courses, gate by gate [x, y, z]; which way a gate faces comes from its neighbours. par: seconds the lamp burns, from the first gate
  var RUNS = K.RUNS = {
    gut: { name: 'The Gut', par: 44, from: [-352, 13, 74], p: [[-262, 24, -8], [-140, 17, -96], [-12, 15, -150], [-6, 22, -262], [-100, 30, -352], [-262, 24, -352], [-420, 19, -330], [-596, 24, -276], [-720, 20, -243], [-850, 17, -256], [-1000, 17, -250], [-1128, 30, -205], [-1070, 44, -92], [-880, 34, -40], [-600, 24, 4]] },
    cliffs: { name: 'The cliffs', par: 44, from: [-398, 15, 196], p: [[-468, 34, 366], [-578, 30, 470], [-628, 26, 580], [-548, 22, 652], [-400, 30, 650], [-262, 20, 690], [-150, 16, 742], [-46, 34, 676], [92, 52, 612], [226, 32, 556], [336, 18, 556], [414, 15, 598], [484, 28, 638], [560, 54, 640], [640, 64, 602], [700, 42, 520], [752, 24, 430], [856, 26, 356], [985, 46, 262]] },
    rocks: { name: 'The outer rocks', par: 60, from: [-288, 14, 8], p: [[150, 60, -380], [268, 34, -500], [384, 26, -566], [494, 22, -640], [462, 22, -756], [410, 26, -856], [330, 34, -990], [262, 30, -1140], [150, 34, -1218], [40, 30, -1140], [-16, 24, -990], [6, 36, -850], [-96, 28, -700], [-196, 22, -545], [-270, 24, -412], [-420, 19, -330], [-548, 26, -214], [-400, 36, -118], [-322, 40, -6]] }
  };
  function gatesOf(p) { return p.map(function (q, i) { var a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; return [q[0], q[1], q[2], Math.atan2(b[0] - a[0], b[2] - a[2])]; }); }
  var best = function () { var b = SR.save.best = SR.save.best || {}; return b.patrol = b.patrol || { nights: 0, lamps: 0, most: 0, runs: {} }; };

  Lv.patrol = function () {
    var B = best(), num = B.nights, big = !!SR.save.done[5] && num % 3 === 2, night = plan(num), P, st = null, tr = null, now = -1, lamp = null, kept = [], list = [], gates = null, boats = [], ferry = null, mines = [], tower = [], strikes = K.strikes(), b = null, sky = 0, call = 0, safe = null, stat = { ko: 0, down: 0, runs: [] }, spot = null, calm = true, lampK = 0;
    var L = Lv._coast({ begin: begin, step: step, draw: draw, end: end, level: { atmos: 'home', makes: ['gates', 'chanlight', 'marigold', function (add) { var m = K.made([K.box(.1, .1, .1, 9, 0, 0, 0)]); add(m, function () { m.geometry.dispose(); }); }], people: ['kitsuit', 'hand', 'lampman', 'stoker', 'foreman'], rigs: ['kittiwake', 'wisp', 'gunboat', 'props'].concat(big ? ['breakwater'] : []) } });

    // six calls: an easy one while it is still light, four in the storm, and the way home
    function plan(n) {
      if (!n) return ['gut', 'raid', 'swarm', 'ferry', 'mast']; var run = ['cliffs', 'rocks', 'gut'][(n - 1) % 3], l = ['raid', 'swarm', 'ferry', 'mast', 'shore', 'raid'], o = [run], i; l.sort(function () { return Math.random() - .5; });
      for (i = 0; i < l.length && o.length < 5; i++) if (o.indexOf(l[i]) < 0) o.push(l[i]); if (big) o[4] = 'giant'; return o;
    }
    function all(on) { ['beam', 'sprat', 'storm', 'dash', 'fly', 'melee', 'fire', 'jump'].forEach(function (k) { P.can[k] = !!on; }); }
    function goal(s, p, o) { SR.Hud.goal(s, o && o.n); if (p) SR.Hud.mark('goal', p, o); else SR.Hud.unmark('goal'); }
    function put(x, y, z, yaw) { P.place(x, y, z, yaw); Cam.snap(yaw, 0); P.auto = null; P.face = null; P.pose = null; P.frozen = false; P.adrift = false; P.safe = Math.max(P.safe, .6); }
    function near(p, d) { return P.cpos.distanceTo(p) < d; }

    function begin() {
      SR.Hud.show(true); SR.Guard.on = false; if (SR.Audio) { SR.Audio.through('mor', 'radio'); SR.Audio.through('den', 'radio'); }
      L.on('ko', function () { stat.ko++; }); K.praise(L); L.on('playerDown', function () { SR.run(down, 'down'); });
      P = G.player = SR.Bird(); all(true); if (L.opts.cp) { P.place(-330, 30, 40, PI); Cam.snap(PI, 0); now = L.opts.cp - 2; } SR.Hud.extra = lamps; SR.Hud.below(34); SR.run(story, 'story');
    }
    function end() { if (gates) gates.end(); if (tr) tr.end(); if (ferry) ferry.end(); tower.forEach(function (t) { t.end(); }); SR.Hud.extra = null; }

    function* story() {
      if (!L.opts.cp) yield* start(); music('fly', 2); calm = false; spot = null;
      for (now = Math.max(0, now + 1); now < night.length; now++) {
        if (now === 1) { R.weather('storm', 16); SR.after(5, function () { say('x_p14', { soft: 1 }); }); } yield now ? 3.4 : 1.2; if (now === 1) L.storm = true;
        var k = night[now], f = RUNS[k] ? lights : { raid: raid, swarm: swarm, ferry: escort, mast: mast, shore: shore, giant: giant }[k]; safe = null; yield* f(k); SR.Hud.tip(null); K.unmark(); done();
      }
      yield* home();
    }
    // every call has its lamp. k: what is left in it, 1 .. 0. par: its seconds (none: the call itself says how fast it goes, and what stands in it: n). lost: seconds that going down has cost. why: what put it out
    function light(par) { lamp = { k: 1, par: par || 0, on: false, t: 0, n: par || null, lost: 0, why: null }; }
    function dark(why) { if (!lamp || lamp.why) return; lamp.k = 0; lamp.why = why; snd('lampsOut', { vol: .6 }); SR.Hud.toast('The lamp went out'); SR.Hud.toast(why, 1); }
    function done() {
      var won = lamp && lamp.k > 0; kept[now] = won ? 1 : -1; goal(null); heat(0); if (won) { snd('lampOn', { vol: .8 }); var spare = lamp.par - lamp.t; SR.Hud.toast(!lamp.par ? 'Lamp kept' : spare < 2 ? 'Lamp kept, only just' : SR.t('Lamp kept, {n} seconds to spare', { n: Math.floor(spare) }), 1); if (kept.filter(function (x) { return x > 0; }).length === 1) say('x_p21', { soft: 1 }); } else { var late = lamp && lamp.par ? Math.ceil(lamp.t - lamp.par) : 0; if (late > 0) SR.Hud.toast(late < 2 ? 'One second too late' : SR.t('{n} seconds too late', { n: late }), 1); say('x_p19', { soft: 1 }); } lamp = null; list = []; strikes.list.length = 0; sky = 0;
    }

    // ================================================================ off the gallery
    var DECK = vec(-332, 57.18, 126.7); function loc(x, y, z) { return vec(DECK.x - x, DECK.y + y, DECK.z - z); }
    function swap() { if (!st) return; st.dispose(); var i = G.actors.indexOf(st); if (i >= 0) G.actors.splice(i, 1); st = null; P.actor.root.visible = true; }
    function* start() {
      P.place(DECK.x, DECK.y, DECK.z, PI); P.frozen = true; P.actor.root.visible = false; P.god = true; st = SR.Build.statue('kittiwake', DECK.x, DECK.y, DECK.z, PI, { body: true, pose: false }); tr = SR.SuitUp.trap(st, { step: .66 }); st.suit.want.visor = 1; var glow = st.suit.mat.userData.u.uGlow.value; music('home', 1); SR.fade(1, .01);
      yield* scene(function* () {
        // plates spread like wings, and Kit in front of them looking at the weather
        SR.fade(0, .8); drift(loc(.9, 2.35, 3.7), loc(.35, 2.05, 3.0), loc(0, 1.15, 0), loc(0, 1.20, .1), 4.4, 52); yield .5; say('x_p1'); yield 2.5; var h = tr.shut(1); yield .34; follow(loc(-1.25, 1.75, 2.1), loc(-.95, 1.6, 1.7), function () { return loc(0, 1.18, .1); }, 1.6, 46); yield function () { return h.body; };
        glow[0].w = 6.5; st.suit.want.shade = 1; F.light(loc(0, 1.35, .6), 4, .6, [1, .8, .45], 5); snd('charge', { vol: .6 }); yield .30; st.suit.want.shade = 0; shot(loc(.34, 1.70, 1.22), loc(0, 1.63, 0), 30); yield h; yield .16; st.suit.want.visor = 0; snd('suitVisor'); yield .42; glow[3].w = 5; snd('suitPower'); yield .5;
        // open the doors again, and there is only the rail
        tr.away(.7); st.suit.want.vane = 1; drift(loc(.75, 4.5, -.55), loc(.35, 4.0, -.2), loc(0, .6, .9), loc(0, 0, 1.7), 2.4, 66); yield .7; say('x_p20'); yield .95; leap(); yield .42; shot(loc(1.7, -5.5, 5.6), function () { return P1.copy(P.cpos); }, 60); yield 1.05;
        // down past the lamp, past the tower, and the ground coming
        shot(function () { return P0.set(P.cpos.x + .5, P.cpos.y + 3.4, P.cpos.z + 1.6); }, function () { return P1.set(P.cpos.x, P.cpos.y - 3, P.cpos.z - 1.2); }, 74); yield function () { return P.cpos.y < 33; }; pull(); yield .25; shot(vec(-326.5, W.terrainH(-326.5, 82) + 1.1, 82), function () { return P1.copy(P.cpos); }, 62); yield 1.35;
      });
      swap(); if (tr) { tr.whole(); tr.draw(); } P.god = false; var r = RUNS[night[0]], u = r.from, w = Math.atan2(r.p[0][0] - u[0], r.p[0][2] - u[2]); put(u[0], u[1], u[2], w); P.vel.set(Math.sin(w) * 52, 0, Math.cos(w) * 52); Cam.snap(w, .03); P.auto = { y: 1, sprint: 1 }; SR.run(function* () { var t = 0, In = SR.In; yield function (dt) { t += dt; return t > 2.4 || t > .25 && (In.move.x || In.move.y || In.down('sprint') || In.down('jump') || In.down('fire')); }; if (P.auto) P.auto = null; }, 'hand'); SR.Hud.card(SR.t('Night {n}', { n: num + 1 }), '', 2.2);
    }
    function leap() { swap(); P.place(DECK.x, DECK.y + .02, DECK.z - .5, PI); P.frozen = false; P.adrift = true; P.vel.set(0, 6.8, -10.5); P.mode = 'air'; Cam.snap(PI, -.9); snd('whoosh'); }
    function pull() { P.adrift = false; Cam.snap(PI, -.42); P.auto = { y: 1, sprint: 1 }; snd('jetKick'); snd('sonic', { vol: .5 }); F.glow(P.cpos.x, P.cpos.y - 1, P.cpos.z, 4, [1.2, 2.4, 5], .16); F.light(P.cpos, 20, .4, [.5, .75, 1], 26); tween(.9, function (k) { Cam.snap(PI, -.42 + .30 * k); }); }

    // ================================================================ lights to fly through, against a lamp
    function* lights(id) {
      var r = RUNS[id], t0 = null, old = B.runs[id], g; goal(r.name, null, { n: { n: 0, of: r.p.length } }); light(r.par * (SR.settings.difficulty === 'easy' ? 1.25 : SR.settings.difficulty === 'hard' ? .88 : 1)); say('x_p4', { soft: 1 }); safe = function () { var q = g.at(); return [q.x, q.y + 6, q.z]; };
      gates = g = K.gates(L, gatesOf(r.p), { each: function (i, last) { SR.Hud.goal(r.name, { n: i, of: r.p.length }); if (i === 1) { t0 = G.time; lamp.on = true; heat(.5); } if (last) lamp.on = false; } }); SR.Hud.mark('goal', function () { return g.at(); }); yield function () { return g.done; }; SR.Hud.unmark('goal');
      var t = G.time - t0; stat.runs.push([r.name, t, id]); if (!old || t < old) { B.runs[id] = Math.round(t * 10) / 10; SR.writeSave(); if (old) say('x_p5', { soft: 1 }); } SR.Hud.toast(SR.t('{t} seconds', { t: t.toFixed(1) }) + (old && t < old ? '  ' + SR.t('Best yet') : old ? '  ' + SR.t('Best {t}', { t: old.toFixed(1) }) : '')); yield 1.4; g.off = true; SR.after(2, function () { if (gates === g) { g.end(); gates = null; } });
    }

    // ================================================================ gunboats
    // [where they come from, where they turn, where they are going]
    var RAID = [{ a: [-196, -560], z: [-292, 0], say: 'x_p7', what: 'Penny Light' }, { a: [1080, 60], m: [520, 500], z: [424, 572], say: 'x_p6', what: 'Porthveor' }];
    function* raid() {
      var q = RAID[num % 2 ^ (now & 1)], n = Math.min(6, 3 + (num >> 1)), dx = q.z[0] - q.a[0], dz = q.z[1] - q.a[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len; light(); lamp.on = true; say(q.say, { soft: 1 });
      boats = []; for (var i = 0; i < n; i++) { var o = (i - (n - 1) / 2) * 34, back = (i % 2) * 40, rt = q.m ? [[q.m[0] - uz * o * .3, q.m[1] + ux * o * .3], q.z] : [[q.z[0] - uz * o * .8, q.z[1] + ux * o * .8]]; boats.push(SR.Foes.boat(q.a[0] - uz * o - ux * back, q.a[1] + ux * o - uz * back, { yaw: Math.atan2(rt[0][0] - q.a[0], rt[0][1] - q.a[1]), route: rt, speed: 10.5 })); }
      var alive = function () { return boats.filter(function (x) { return x.alive; }); }, c = vec(0, 0, 0), left = n; goal('Sink the gunboats', function () { var a = alive(); if (!a.length) return null; c.set(0, 0, 0); a.forEach(function (x) { c.add(x.c); }); return c.multiplyScalar(1 / a.length).setY(8); }, { n: { n: 0, of: n }, near: 200 }); SR.Hud.mark('home', vec(q.z[0], 12, q.z[1]), { label: q.what, col: '#a9dcec' });
      if (num) SR.after(6, function () { if (alive().length) lanterns(2, c.x, 40, c.z, 30); }); heat(.5);
      yield function () { var a = alive(), d = 1e9; a.forEach(function (x) { d = Math.min(d, Math.hypot(x.pos.x - q.z[0], x.pos.z - q.z[1])); }); if (a.length && lamp.k > 0) { lamp.k = M.sat((d - 45) / (len - 45)); lamp.n = Math.min(lamp.n || 1e3, Math.max(0, d - 45) / 10.5); if (!lamp.k) dark(SR.t('They got to {place}', { place: SR.T(q.what) })); } if (a.length !== left) { left = a.length; SR.Hud.goal('Sink the gunboats', { n: n - left, of: n }); } K.marks(a.concat(list), 420); return !left; };
      SR.Hud.unmark('home'); if (lamp.k > 0) say('x_p17', { soft: 1 }); goal(null); yield* K.rest(list, 14); yield 1.2;
    }
    // storm lanterns, down out of the cloud
    function shoal(n, x, y, z) { list = list.concat(SR.Foes.shoal(n, x, Math.max(40, y), z).list); }
    function lanterns(n, x, y, z, r) { for (var i = 0; i < n; i++) { var a = i / n * 6.283 + M.rnd(-.3, .3); list.push(SR.Foes.wisp(x + Math.cos(a) * r * 1.5, Math.max(16, y) + M.rnd(70, 96), z + Math.sin(a) * r * 1.5, {})); } }

    // ================================================================ the Marigold, and what is in front of her
    var LANE = { a: [560, -300], z: [425, 520] };
    function spiked() { var p = [[new T.SphereGeometry(.95, 16, 11), 9, 0, 0, 0, 0, 0, 0, .5], [new T.CylinderGeometry(.985, .985, .13, 18), 10, 0, 0, 0, 0, 0, 0, .7]], d = vec(0, 0, 0), i; for (i = 0; i < 12; i++) { var a = i * 2.4, y = 1 - (i + .5) / 6, s = Math.sqrt(1 - y * y); d.set(Math.cos(a) * s, y, Math.sin(a) * s); p.push([new T.CylinderGeometry(.075, .11, .34, 7), i & 1 ? 9 : 3, d.x * 1.06, d.y * 1.06, d.z * 1.06, new T.Quaternion().setFromUnitVectors(vec(0, 1, 0), d), 0, 0, .6]); } return SR.Rig.bake(p); }
    function* escort() {
      var dx = LANE.z[0] - LANE.a[0], dz = LANE.z[1] - LANE.a[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len, hits = 0, n = 0, i, j, geo = spiked(), mat = K.made([[new T.BoxGeometry(.01, .01, .01), 9, 0, 0, 0]]).material, off = SR.on('levelClear', function () { off(); geo.dispose(); }); say('x_p8', { soft: 1 }); SR.after(6.5, function () { say('x_p9', { soft: 1 }); }); light(); lamp.on = true; lamp.two = true;
      if (ferry) ferry.end(); ferry = K.Hull(L, 'marigold', LANE.a[0], LANE.a[1], Math.atan2(ux, uz), 48, 4.6); ferry.s = 0; ferry.v = 9.5; ferry.lit = [-15, -9, -3, 3, 9].map(function (z) { return F.halo({ pos: vec(0, 0, 0), s: .9, far: .006, col: [3.2, 2.0, .8], k: .6, max: 3, z: z }); }); var e0 = ferry.end; ferry.end = function () { e0(); ferry.lit.forEach(function (h) { F.drop(h); }); };
      ferry.move = function (dt) { ferry.s += ferry.v * dt; if (ferry.s > len - 30) ferry.v = Math.max(0, ferry.v - dt * 1.2); ferry.p.x = LANE.a[0] + ux * ferry.s; ferry.p.z = LANE.a[1] + uz * ferry.s; ferry.heel = M.damp(ferry.heel, 0, 1.2, dt); ferry.step(dt); };
      // five patches of them across her way, close enough together that one sets off the next
      for (i = 0; i < 5; i++) for (j = 0; j < 5; j++) { var s = 165 + i * 118 + M.rnd(-14, 14) + (j % 2) * 13, o = (j - 2) * 12.5 + M.rnd(-3, 3); mine(LANE.a[0] + ux * s - uz * o, LANE.a[1] + uz * s + ux * o, geo, mat); }
      n = mines.length; var left = function () { return mines.filter(function (m) { return m.alive; }); }, last = n, bar = { alive: true, hpK: function () { return 1 - hits / 4; } }, half = false; SR.Hud.boss(bar, 'The Marigold', true); goal('Clear the mines', function () { var l = left(), m = null, d = 1e9; l.forEach(function (x) { if (x.d < d) { d = x.d; m = x; } }); return m ? P3.copy(m.c).setY(6) : null; }, { n: { n: 0, of: n }, near: 60 }); SR.Hud.tip('Hold {sprat} and sweep it across the mines, then let go', 9, function () { return left().length < n - 5; });
      heat(.4); safe = function () { return [ferry.p.x + uz * 40, 34, ferry.p.z - ux * 40]; };
      yield function (dt) {
        var l = left(); l.forEach(function (m) { var rx = m.c.x - ferry.p.x, rz = m.c.z - ferry.p.z, a = rx * ux + rz * uz, c = Math.abs(rx * uz - rz * ux); m.d = a; if (a < 27 && a > -26 && c < 7.2) { m.go(.01); hits++; if (lamp.k > 0) { lamp.k = Math.max(0, 1 - hits / 2); if (!lamp.k) dark('Two mines have hit her'); } ferry.heel = (rx * uz - rz * ux > 0 ? 1 : -1) * .2; ferry.v = Math.max(5, ferry.v - 1.5); at('ferryGroan', m.c, { k: 4 }); snd('ferryHorn', { vol: .5 }); } else if (a < -30) { m.pass = true; } });
        l = l.filter(function (m) { return m.alive && !m.pass; }); if (l.length !== last) { last = l.length; SR.Hud.goal('Clear the mines', { n: n - last, of: n }); } if (!half && last < n * .55) { half = true; if (num) shoal(Math.min(12, 7 + num), ferry.p.x + ux * 130, 60, ferry.p.z + uz * 130); else lanterns(4, ferry.p.x + ux * 60, 34, ferry.p.z + uz * 60, 34); } K.marks(list, 420); return !last;
      };
      mines.forEach(function (m) { if (m.alive) m.go(M.rnd(.1, 1)); }); goal(null); SR.Hud.boss(null); yield* K.rest(list, 16); if (!hits) say('x_p18', { soft: 1 }); else snd('ferryHorn', { vol: .4 }); yield 1.6;
    }
    function mine(x, z, geo, mat) {
      var m = new T.Mesh(geo, mat), c = vec(x, 0, z), f = { kind: 'mine', c: c, aim: c, pos: c, vel: vec(0, 0, 0), r: 1.5, half: .7, hp: 14, hpMax: 14, alive: true, lockMax: 1, team: 'wreckers', quiet: true, d: 1e9, g: m, t: Math.random() * 9, h: F.halo({ pos: vec(x, 1, z), s: .34, far: .010, max: 3, col: [5, .8, .3], k: 1, flick: 0 }) }; m.castShadow = true; m.rotation.set(M.rnd(-.4, .4), Math.random() * 6, 0); L.root.add(m); mines.push(f); G.foes.push(f);
      f.move = function (dt) { if (!f.alive) return; f.t += dt; c.y = sea(x, z) + .22; m.position.copy(c); m.rotation.z = Math.sin(f.t * .9) * .16; f.h.pos.set(x, c.y + 1.15, z); f.h.k = Math.sin(f.t * 5) > .3 ? 1.3 : .12; if (f.fuse != null && (f.fuse -= dt) <= 0) f.blow(); else if (P && !P.dead && !P.god && P.cpos.distanceTo(c) < 4.4) { P.hurt(16, { kind: 'debris', from: c.clone(), dir: P0.subVectors(P.cpos, c).normalize().clone(), at: P.cpos.clone(), force: 13 }); f.blow(); } };
      f.go = function (t) { if (f.fuse == null || f.fuse > t) f.fuse = t; }; f.hurt = function (d) { f.hp -= d; if (f.hp <= 0) f.go(.001); };
      f.blow = function () { if (!f.alive) return; f.alive = false; f.gone = true; f.team = 'gone'; F.drop(f.h); m.removeFromParent(); G.foes = G.foes.filter(function (q) { return q !== f; }); F.boom(c, 5.4, { noMark: true }); F.splash(x, c.y, z, 4.4); F.light(c, 26, .35, [1, .7, .35], 34); F.ring(x, c.y + .3, z, 1, 13, .5, [.7, .72, .7], { look: 1, a: .5 }); at(Math.random() < .5 ? 'boom' : 'boomL', c, { k: 4, rate: M.rnd(.85, 1.2) }); Cam.quake(c, 7); mines.forEach(function (q) { if (q !== f && q.alive) { var d = q.c.distanceTo(c); if (d < 15.5) q.go(.10 + d * .012); } }); SR.emit('ko', f, { kind: 'blast' }); };
    }

    // ================================================================ storm lanterns
    function* swarm() {
      var c = [vec(20, 78, -330), vec(-600, 80, -90), vec(260, 74, 120)][(num + now) % 3], waves = [5, 10, 11 + Math.min(4, num)], w, n = 0, of = waves.reduce(function (a, x) { return a + x; }, 0); goal('Storm lanterns', c, { n: { n: 0, of: of }, near: 40 }); say('x_p10', { soft: 1 }); light(78); yield function () { return near(c, 150); }; SR.Hud.unmark('goal'); lamp.on = true; sky = 1; heat(.8); var caught = false; L.on('stormCatch', function () { caught = true; }); SR.Hud.tip('Hold {storm} and let the lightning find you: it jumps to everything near', 9, function () { return caught; }, 'once'); safe = function () { return [c.x, c.y, c.z]; };
      for (w = 0; w < waves.length; w++) { if (w) { var a = Cam.yaw + M.rnd(-.5, .5); shoal(10, P.pos.x + Math.sin(a) * 125, P.pos.y + 38, P.pos.z + Math.cos(a) * 125); heat(1); } lanterns(waves[w] - (w ? 10 : 0), P.pos.x + P.vel.x, P.pos.y + 12, P.pos.z + P.vel.z, M.rnd(56, 84)); var base = n, tot = n + waves[w], was = -1; yield function () { var l = K.marks(list), d = tot - l; if (d !== was) { was = d; SR.Hud.goal('Storm lanterns', { n: Math.max(0, d), of: of }); } return l <= (w < waves.length - 1 ? 1 : 0); }; n = tot; }
      lamp.on = false; yield 1.4;
    }

    // ================================================================ a storm mast, where the engine was
    function* mast() {
      var i = (num + 1) % 3, t; if (!tower.length) { tower = [0, 1, 2].map(function (j) { return K.tower(L, j); }); tower.forEach(function (q, j) { if (j !== i) q.lie(); }); } t = tower[i]; if (!t.alive) { yield* swarm(); return; }
      say('x_p11', { soft: 1 }); light(95); goal('Break the storm mast', t.mid, { near: 90 }); t.posts.forEach(function (q, j) { t.g.localToWorld(P0.set(q[0], .02, q[1])); var m = SR.Foes.man('lampman', P0.x, 8.8, P0.z, { yaw: t.g.rotation.y + (j ? PI : 0), lampLen: 10 }); t.men.push(m); list.push(m); }); lanterns(3 + Math.min(4, num), t.base.x, 60, t.base.z, 44);
      safe = function () { var a = Math.atan2(t.out.x, t.out.z); return [t.base.x + Math.sin(a) * 130, 46, t.base.z + Math.cos(a) * 130]; }; yield function () { return near(t.mid, 260); }; lamp.on = true; heat(.8); sky = .5; SR.Hud.tip('Three coils on every mast. Blast them, or sweep the Big Light across them', 8); var n = 3; yield function () { var l = t.left(); if (l !== n) { n = l; SR.Hud.goal('Break the storm mast', { n: 3 - l, of: 3 }); } K.marks(list.concat(t.coils.map(function (k) { return k.f; })), 260); return !t.alive; };
      lamp.on = false; goal(null); say('c5_07', { soft: 1 }); yield* K.rest(list, 14); yield function () { return t.state === 2 && t.tm > 1.5; };
    }

    // ================================================================ on foot, or nearly
    function* shore() {
      var s = function (n) { return L.spots[n]; }, c = vec(s('square')[0], 5, s('square')[2]), area = { x0: 392, x1: 462, z0: 704, z1: 752 }, who = [['lampman', 'sq0'], ['hand', 'sq1'], ['stoker', 'sq2'], ['lampman', 'sq3'], ['hand', 'sq4'], ['stoker', 'sq5'], ['hand', 'sq6'], ['foreman', 'sq7'], ['lampman', 'roof1'], ['lampman', 'roof2']]; say('x_p12', { soft: 1 }); light(70); goal('Clear the quay', c, { n: { n: 0, of: who.length }, near: 30 });
      list = who.map(function (r) { var q = s(r[1]), roof = /roof/.test(r[1]); return SR.Foes.man(r[0], q[0], roof ? q[1] : W.ground(q[0], q[2], 4.5, 3) == null ? q[1] : q[1], q[2], { yaw: q[3], hush: true, hatch: r[0] === 'hand', lift: r[1] === 'roof2' ? .14 : 0, area: roof ? { x0: q[0] - 1, x1: q[0] + 1, z0: q[2] - 1, z1: q[2] + 1 } : area }); }); safe = function () { return [430, 26, 664]; };
      var hurt = false; list.forEach(function (m) { m.onHurt = function () { hurt = true; }; }); yield function () { return hurt || near(c, 44); }; lamp.on = true; heat(.9); SR.Hud.unmark('goal'); list.forEach(function (m) { m.o.hush = false; }); SR.emit('bark', list[7], 'fight'); var dived = false; L.on('landed', function (v, d) { if (d) dived = true; }); SR.Hud.tip('{melee} from the air: come down on top of them', 9, function () { return dived; }, 'once'); var n = who.length, first = list.slice(); yield function () { K.marks(list); var l = first.filter(function (m) { return m.alive; }).length; if (l !== n) { n = l; SR.Hud.goal('Clear the quay', { n: first.length - l, of: first.length }); } return !l; };
      lamp.on = false; SR.slow(.25, .7); yield 1.5;
    }

    // ================================================================ the other one
    function* giant() {
      var c = vec(K.WALL.x, 20, K.WALL.z), tied = false; if (!tower.length) { tower = [0, 1, 2].map(function (j) { return K.tower(L, j); }); tower.forEach(function (q) { q.lie(); }); } else tower.forEach(function (q) { if (q.alive) q.lie(); });
      say('x_p13', { soft: 1 }); light(210); goal('Something large', c, { near: 60 }); yield function () { return near(c, 300); }; SR.Hud.unmark('goal'); goal(null); b = SR.Breakwater(c.x, c.z, { yaw: Math.atan2(P.pos.x - c.x, P.pos.z - c.z), floor: -6 }); b.rise(5.5); music('fight', 1); heat(1); safe = function () { var a = b.yaw + (Math.random() < .5 ? 1 : -1) * .9; return [b.pos.x + Math.sin(a) * 118, 34, b.pos.z + Math.cos(a) * 118]; };
      yield function () { return b.mode === 'stalk'; }; W.nav = null; lamp.on = true; SR.Hud.boss(b, 'The Breakwater'); SR.Hud.goal('Take it apart'); L.on('bwTie', function () { if (!tied) { tied = true; SR.Hud.tip('Hold on!', 4); } }); var t = 0, last = 0, left = K.apart(L, b); yield function (dt) { t += dt; if (t > 30 && b.live() === 2 && b.heldT > 30) b.heldT = 0; if (t - last > 1) { last = t; left(); } return b.stage !== 'body' && b.told; };
      SR.Hud.goal('Put out her light'); yield function () { return b.stage === 'last'; }; SR.Hud.goal('Hold the other end of it'); SR.Hud.tip('Hold {storm}', 99); yield function () { return b.tied >= 1; }; SR.Hud.goal('Give it back'); SR.Hud.tip('{beam}: give it back', 99); yield function () { return b.stage === 'dead'; }; lamp.on = false; goal(null); SR.Hud.tip(null); SR.Hud.boss(null); music('fly', 3); yield 6;
    }

    // ================================================================ first light
    function* home() {
      now = night.length; R.weather('dawn', 14); L.storm = false; music('home', 3); yield 2.2; say('x_p15'); var c = vec(-332, 59, 130), p = P.pos, d = Math.hypot(p.x - c.x, p.z - c.z), n = d < 320 ? 0 : M.clamp(Math.round(d / 150), 2, 9), l = [], i, a; lamp = null;
      for (i = 1; i <= n; i++) { var k = i / (n + 1), y = M.lerp(Math.max(26, p.y * .6), 40, k); P0.set(M.lerp(p.x, c.x, k), y, M.lerp(p.z, c.z, k)); var g = W.floor(P0.x, 300, P0.z, {}); if (g && g.y > y - 14) P0.y = g.y + 18; l.push([P0.x, P0.y, P0.z]); }
      // over whatever stands between one light and the next, not through it
      for (i = 1; i < l.length; i++) { var A = l[i - 1], Z = l[i], top = 0; for (var j = 0; j <= 10; j++) { var e = W.floor(M.lerp(A[0], Z[0], j / 10), 300, M.lerp(A[2], Z[2], j / 10), {}); if (e) top = Math.max(top, e.y + 16); } A[1] = Math.max(A[1], top); Z[1] = Math.max(Z[1], top); }
      if (n) { a = Math.atan2(l[n - 1][0] - c.x, l[n - 1][2] - c.z); l.push([c.x + Math.sin(a) * 34, 58, c.z + Math.cos(a) * 34]); gates = K.gates(L, gatesOf(l), {}); goal('Follow the lights home', gates.at); yield function () { return near(c, 60) || gates.done; }; gates.off = true; }
      goal('Come in on the gallery', vec(c.x, 58.4, c.z), { near: 5 }); say('x_p16', { soft: 1 }); yield function () { return near(vec(c.x, 58.4, c.z), 9.5); }; goal(null); SR.Hud.extra = null;
      var won = kept.filter(function (x) { return x > 0; }).length; B.nights++; B.lamps += won; B.most = Math.max(B.most, won); SR.writeSave();
      yield* scene(function* () { P.god = true; SR.fade(1, .35); yield .4; put(DECK.x, DECK.y, DECK.z - .75, PI); P.frozen = true; P.face = PI; if (gates) { gates.end(); gates = null; } P.visor = 1; P.pose = 'ease'; follow(loc(3.6, 1.3, 5.4), loc(-1.4, 1.75, 5.9), function () { return P1.copy(P.cpos).setY(P.cpos.y + .45); }, 9, 38); SR.fade(0, .8); yield 1.6; yield say('x_p3'); yield 1.4; SR.fade(1, 1); yield 1.1; });
      SR.fade(1, .02); P.frozen = true; P.god = true; yield .3; var rows = [['Lamps kept', won + ' / ' + night.length], ['Out cold, sunk or in pieces', stat.ko]]; stat.runs.forEach(function (r) { rows.push([r[0], r[1].toFixed(1) + ' s']); }); rows.push(['Times down', stat.down], ['Nights on patrol', B.nights], ['Lamps, all nights', B.lamps]); put(-328.6, DECK.y, 132.1, 1); P.face = 1; SR.Menu.done(rows, { a: .6, d: 4.7 });
    }

    // down, and straight back up
    // what it costs: one charge, and a third of the lamp's time. On Hard, the lamp
    function toll() { P.charge = Math.max(0, P.charge - 1); if (!lamp || !lamp.on || !(lamp.k > 0)) return; if (SR.settings.difficulty === 'hard') dark('On Hard, going down puts it out'); else if (lamp.par) { lamp.t += lamp.par / 3; lamp.lost += lamp.par / 3; if (lamp.t < lamp.par) SR.Hud.toast(SR.t('Going down cost {n} seconds', { n: Math.round(lamp.par / 3) }), 1); } }
    function* down() {
      stat.down++; SR.Hud.tip(null); SR.Hud.lost(true); SR.Hud.card('', 'The rig is down', 2.2); say(stat.down % 2 ? 'x_down1' : 'x_down2', { soft: 1 }); G.noPause = true; yield 1.0; if (!P.dead) { G.noPause = false; SR.Hud.lost(false); return; } SR.fade(1, .9); yield 1.15; P.revive(); toll(); P.S.stun = 0; C.missiles.length = 0; strikes.list.length = 0; if (b && b.stage !== 'dead') { if (b.stage === 'last') { b.strikes.length = b.waves.length = 0; b.mt = 0; b.L.m = 'seek'; } else b.again(); }
      var q = safe ? safe() : [P.pos.x, 46, P.pos.z], c = SR.Hud.marks.goal, m = c && (typeof c.pos === 'function' ? c.pos() : c.pos), g = W.floor(q[0], 300, q[2], {}); put(q[0], Math.max(q[1], g ? g.y + 12 : 0), q[2], m ? Math.atan2(m.x - q[0], m.z - q[2]) : b ? Math.atan2(b.pos.x - q[0], b.pos.z - q[2]) : P.yaw); P.vel.set(0, 0, 0); P.safe = 3; P.stormT = 0; G.noPause = false; SR.Hud.lost(false); SR.fade(0, .5);
    }

    // the night's lamps along the top of the glass: kept, gone out, burning, still to come. The one that burns is large, with the seconds it has left inside (the Marigold's: in two halves, one for each mine she can take)
    function lamps(g, w, h, U) {
      var n = night.length, u = Math.max(.8, U), bos = SR.Hud.kl && /bos/.test(SR.Hud.kl), y = (bos ? 80 : 66) * u + (w < 760 && h > 480 ? 14 : 0), cur = lamp && now >= 0 && now < n ? now : -1, i; for (i = 0; i < n; i++) {
        var on = i === cur, x = w / 2 + (i - (n - 1) / 2) * 27 * u + (cur < 0 || on ? 0 : i < cur ? -15 * u : 15 * u), r = (on ? 14.5 : 5) * u, a = on && lamp.k <= 0 ? -1 : kept[i]; g.lineWidth = 1.8 * u; if (on) { clock(g, x, y, r, u); continue; }
        g.beginPath(); g.arc(x, y, r, 0, 6.284); if (a > 0) { g.globalAlpha = 1; g.fillStyle = '#ffc65c'; g.fill(); g.globalAlpha = .25; g.beginPath(); g.arc(x, y, r * 2.1, 0, 6.284); g.fill(); } else { g.globalAlpha = a < 0 ? .75 : .5; g.strokeStyle = a < 0 ? '#d8583c' : '#f6eddc'; g.stroke(); if (a < 0) { g.beginPath(); g.moveTo(x - r * .6, y + r * .6); g.lineTo(x + r * .6, y - r * .6); g.stroke(); } }
      } g.globalAlpha = 1;
    }
    function clock(g, x, y, r, u) {
      var k = M.sat(lampK), out = lamp.k <= 0, low = !out && lamp.on && (lamp.n != null ? lamp.n < 10 : k < .6), wait = !lamp.on, R0 = r + 3.2 * u, c = out ? '#d8583c' : low ? '#ff7a45' : '#ffc65c', t = G.time, s;
      g.globalAlpha = .58; g.fillStyle = '#0a1013'; g.beginPath(); g.arc(x, y, r + 5.6 * u, 0, 6.284); g.fill(); g.globalAlpha = .28; g.strokeStyle = '#f6eddc'; g.lineWidth = 4 * u; g.beginPath(); g.arc(x, y, R0, 0, 6.284); g.stroke();
      if (!out) { g.globalAlpha = (wait ? .13 : .24) + .08 * Math.sin(t * 11) * Math.sin(t * 4.3); g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.284); g.fill(); g.globalAlpha = wait ? .5 : low ? .72 + .28 * Math.abs(Math.sin(t * 7)) : 1; g.strokeStyle = c; g.beginPath(); if (lamp.two) for (s = 0; s < 2; s++) { if (s && k < .75) break; g.moveTo(x + Math.cos(HPI + .2 + s * PI) * R0, y + Math.sin(HPI + .2 + s * PI) * R0); g.arc(x, y, R0, HPI + .2 + s * PI, HPI - .2 + PI + s * PI); } else g.arc(x, y, R0, -HPI, -HPI + 6.283 * k); g.stroke(); }
      s = out ? lamp.par && lamp.t > lamp.par ? '+' + Math.min(99, Math.ceil(lamp.t - lamp.par)) : '' : lamp.n != null ? String(Math.ceil(lamp.n)) : '';
      if (s) { g.globalAlpha = wait ? .62 : 1; g.fillStyle = out || low ? c : '#fff6e2'; g.font = '700 ' + Math.round((s.length > 2 ? 16 : 20) * u) + "px 'Barlow Condensed',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y + u); }
      else if (out) { g.globalAlpha = .9; g.strokeStyle = c; g.lineWidth = 2.4 * u; g.beginPath(); g.moveTo(x - r * .5, y + r * .5); g.lineTo(x + r * .5, y - r * .5); g.stroke(); }
      else { g.globalAlpha = .8 + .2 * Math.sin(t * 11) * Math.sin(t * 4.3); g.fillStyle = '#ffd98a'; g.beginPath(); g.moveTo(x, y - 8.5 * u); g.quadraticCurveTo(x + 7 * u, y + u, x + 4.6 * u, y + 4.6 * u); g.quadraticCurveTo(x, y + 9 * u, x - 4.6 * u, y + 4.6 * u); g.quadraticCurveTo(x - 7 * u, y + u, x, y - 8.5 * u); g.fill(); }
    }

    // ================================================================ every step, every frame
    // the clock of a lamp. It runs on when the lamp is out, to say how late it was; the last ten seconds can be heard
    function tick(dt) {
      if (!lamp || !lamp.on) return; var was = lamp.was; if (lamp.par) { lamp.t += dt; lamp.n = Math.max(0, lamp.par - lamp.t); if (lamp.k > 0) { lamp.k = lamp.n / lamp.par; if (!lamp.k) dark(lamp.t - lamp.lost < lamp.par ? SR.t('Going down cost {n} seconds', { n: Math.round(lamp.lost) }) : 'Out of time'); } }
      if (lamp.k > 0 && was != null && lamp.n < 10 && Math.ceil(lamp.n) < Math.ceil(was)) snd('uiTick', { vol: .7 }); lamp.was = lamp.n;
    }
    function step(L_, dt) {
      strikes.step(dt); tower.forEach(function (t) { t.step(dt); }); mines.forEach(function (m) { m.move(dt); }); if (ferry) ferry.move(dt); if (gates && P && !P.dead && !gates.off) gates.step(P); tick(dt);
      // the sky joins in where the lanterns are
      if (sky && L.storm && P && !P.dead && !G.cine) { call -= dt; if (call <= 0) { call = M.rnd(2.4, 4.2) / sky; strikes.call(P.cpos.x + P.v.x * .9 + M.rnd(-34, 34), P.cpos.z + P.v.z * .9 + M.rnd(-34, 34), { t: 1.25, dmg: 18 }); } }
    }
    function draw(L_, dt, real, al) { al = al == null ? 1 : al; if (gates) gates.draw(dt); if (ferry) { ferry.draw(al); ferry.lit.forEach(function (h) { ferry.g.localToWorld(h.pos.set(0, 5.4, h.z)); }); } lampK = lamp ? M.damp(lampK, lamp.k, 9, real) : 1; }
    L.peek = function () { return { night: night, now: now, lamp: lamp, kept: kept, list: list, boats: boats, ferry: ferry, mines: mines, tower: tower, b: b, gates: gates, stat: stat }; };   // for the test pilots
    L.scenes = { start: start, home: home, escort: escort }; return L;
  };
})();
