/*
 * Chapter 1, The last feast. Save points: 0 the hall · 1 the yard · 2 the slipway · 3 the clay flats · 4 the point.
 * Everything Magni will ever be able to do is in here once, so that chapter 2 has something to take away.
 */
(function () {
  'use strict';
  var T = THREE, V3 = T.Vector3, M = TW.M, G = TW.G, K = TW.Kit, F = TW.FX, W = TW.W, C = TW.Combat, S = function (id, o) { return TW.say(id, o); }, A = function (n, p, o) { if (TW.Audio) { if (p) TW.Audio.at(n, p, o); else TW.Audio.play(n, o); } }; TW.Levels = TW.Levels || {};
  var HX = -2, HZ = -28, HY = 7.4;

  TW.Levels[1] = function () {
    var L = { id: 1, people: ['modi', 'jotun', 'jotunb', 'drengr', 'weaver', 'fisher'], atmos: 'feast', water: { level: 0, swell: .55, chop: .8 }, storm: true, bounds: { x0: -66, x1: 78, z0: -56, z1: 160 }, assets: function (p) { return K.load('ch1', p).then(function (l) { L.lv = l; }); } };
    var P, modi, lv, shut = null, guests = [], stats = { thrown: 0, floored: 0 }, off = [], offs = function (e, f) { off.push(TW.on(e, f)); };
    L.build = function () { lv = K.use(L, L.lv); var N = TW.Finds.put; N('c1a', 'stone', -18, -32, 1.4); N('c1b', 'stone', 29, -21, -2.2); N('c1c', 'stone', -23, 64, 1.7); N('h1', 'chest', 31, 13, -1.6); N('h2', 'chest', -27, 30, 1.4); N('h3', 'chest', -23, 118, 2.2); K.nav(); if (TW.Clay && TW.Clay.load) return TW.Clay.load(); };
    L.end = function () { off.forEach(function (f) { if (typeof f === 'function') f(); }); };

    // ---------------------------------------------------------------- the hall doors: held open by a hammer, and shut without it
    var doorK = 1, doorTo = 1; function doors(k) { if (lv.dyn.door0) lv.dyn.door0.rotation.y = 1.45 * k; if (lv.dyn.door1) lv.dyn.door1.rotation.y = -1.45 * k; }
    function shutDoors(now) { doorTo = 0; if (now) doorK = 0; if (!shut) shut = W.addBox({ x: HX, z: HZ + 15.1, y0: HY, y1: HY + 2.3, hx: 1.05, hz: .12, yaw: 0, mat: 'wood', kind: 'wall' }); K.nav(); }
    L.draw = function (dt) { if (Math.abs(doorK - doorTo) > .001) { var b = doorK; doorK = M.approach(doorK, doorTo, 4.5, dt); doors(doorK); if (doorK === 0 && b > 0) { A('doorSlam', new V3(HX, HY + 1, HZ + 15)); TW.Cam.shake(.3); F.puff(HX, HY + .2, HZ + 15, 8, { s1: 2, speed: 2 }); } } if (L.each) L.each(dt); };
    // out of doors the wind and the sea, indoors the fire
    L.step = function (dt) { var inn = P.pos.x > HX - 6.5 && P.pos.x < HX + 6.2 && P.pos.z > HZ - 15 && P.pos.z < HZ + 15; if (inn !== P.inside) { P.inside = inn; K.amb(inn ? { amHall: guests.length ? .5 : .15, amFire: .5 } : { amSea: .45, amWind: .4, amFire: .25 }); if (TW.Audio) TW.Audio.space(inn ? 'room' : 'sea'); } };

    // people in the hall, eating
    function guest(kind, tx, side, yaw, pose) { var x = HX + tx, z = HZ + side, m = TW.Foes.friend(kind, x, HY, z, { yaw: yaw }); K.seat(m, x, HY + .06, z, yaw); K.pose(m, pose || 'eat'); K.now(m); guests.push(m); return m; }
    function run() { guests.forEach(function (m, i) { K.unseat(m); m.go(HX - 3.5 + (i % 4) * 2.2, HZ - 13.4 + (i % 2) * .8, 4.6); m.script = function () { if (!m.path) { if (!m.hid) { m.hid = true; K.pose(m, 'crouchUp', 1, 4); } m.want = 0; } return true; }; }); }
    function leg(m) { var p = TW.Props.make('leg'); p.userData.single = true; p.scale.setScalar(.8); m.a ? m.a.hold(p) : m.actor.hold(p); return p; }

    L.begin = function () {
      // the roof: the camera stays under it while he is under it
      TW.Cam.lid = function (x, z) { return P && P.inside && Math.abs(z - HZ) < 15 && Math.abs(P.pos.x - HX) < 5.9 ? HY + 8.4 - 5.4 * Math.min(1, Math.abs(x - HX) / 6.5) - .15 : 1e9; };
      var cp = L.opts.cp || 0, s; P = G.player = TW.Hero({}); L.lv.data.extra.iron.forEach(function (p, i, l) { var o = { p: new V3(p[0], p[1], p[2]), r: .3, links: [] }, I = TW.Storm.iron; if (i) { o.links.push(I[I.length - 1]); I[I.length - 1].links.push(o); } I.push(o); });
      offs('playerDown', function () { if (G.level === L) TW.Menu.fail(); }); offs('threw', function () { stats.thrown++; }); offs('ko', function (f) { if (f.big > 1.2) stats.floored++; });
      var c = P.can; c.bolt = cp > 2; c.whirl = cp > 2; c.slam = cp > 1; c.belt = false; c.throw = cp > 0; doors(1); L.sky = cp > 2 ? undefined : false; barks();
      if (cp > 0) { shutDoors(true); doors(0); lv.boxes.forEach(function (b) { if (b.dyn === 'wall') { b.off = true; lv.dyn.wall.visible = false; } }); K.nav(); }
      if (!cp) { K.spot('seat'); lv.data.spots.seat[2] = HZ - 5.45; lv.data.spots.modi[2] = HZ - 4.5; } s = K.spot(['seat', 'yard', 'slip', 'clayIn', 'point'][cp]); P.place(s.x, cp ? null : HY, s.z, s.yaw); TW.Cam.snap(s.yaw, -.08); if (cp > 2) P.hammer.n = 3; var ms = cp ? { x: s.x - Math.cos(s.yaw) * 2, z: s.z - 1.5 } : K.spot('modi'); modi = TW.Foes.friend('modi', ms.x, null, ms.z, { yaw: s.yaw, say: 'modi' }); K.along(modi, { near: 4 }); if (cp) modi.arm('spear');
      K.bank('vo1'); TW.run(function* () { if (cp < 1) yield* hall(); if (cp < 2) yield* yard(); if (cp < 3) yield* slip(); if (cp < 4) yield* clay(); yield* point(); }, 'ch');
    };

    function barks() { offs('caught', function (D) { if (D > 14 && Math.random() < .10) S('x_c' + M.pick([1, 2, 3, 4]), { soft: 1, gap: 40 }); }); offs('bark', function () { S('x_g' + M.pick([1, 2, 3, 4]), { soft: 1, gap: 45 }); }); offs('noCharge', function () { S('x_no' + M.pick([1, 2]), { soft: 1, gap: 14 }); }); offs('hurt', function () { if (P.hp < 32) S('x_low' + M.pick([1, 2]), { soft: 1, gap: 25 }); }); }

    // ================================================================ 1 the hall
    function* hall() {
      K.music('feast'); P.hammer.lay(HX - 1.0, HY + .02, HZ + 14.55); P.frozen = true; var sx = P.pos.x, sz = P.pos.z, yw = -Math.PI / 2, lg = leg(P); P.actor.held = lg; P.poseW = { eat: 1 }; P.lift = -.46; P.face = yw; P.seat = true; chew(yw); P.noFeet = true; K.seat(modi, modi.pos.x, HY + .06, modi.pos.z, yw); K.pose(modi, 'sit'); K.now(modi);
      guest('drengr', -3.65, -8.7, Math.PI / 2); guest('weaver', -3.65, -5.2, Math.PI / 2, 'sit'); guest('fisher', -3.65, -1.4, Math.PI / 2); guest('drengr', 3.65, -9.6, -Math.PI / 2, 'sit');
      var big = [[-3.6, 6.4, 'jotun', 2.4], [-1.2, 9.4, 'jotunb', 3.1], [2.2, 8.2, 'jotun', -2.6], [3.8, 11.8, 'jotunb', -2.9]].map(function (e) { return TW.Foes.man(e[2], HX + e[0], HY, HZ + e[1], { yaw: Math.PI + e[3] * .1, weapon: null, hp: 150, tag: 'h1', hush: true, brain: TW.Foes.IDLE }); });
      TW.fade(1, .01); K.scene(true); K.shot([HX - 1.4, HY + 4.6, HZ + 13.2], [HX, HY + 1.4, HZ - 6], 52, { to: [HX - .6, HY + 2.0, HZ + 1.5], t: 7 }); TW.fade(0, 1.6); yield 1.2; TW.Hud.card('Chapter 1', 'The last feast', 3.6); yield 1.6;
      var a = S('c1_01'); yield 2.6; K.shot([HX + .7, HY + 1.5, HZ - 5.9], [HX + 3.6, HY + 1.1, HZ - 4.98], 42, { to: [HX + 1.1, HY + 1.45, HZ - 5.6], t: 9 }); yield a; yield S('c1_02'); yield S('c1_03'); yield .3;
      K.shot([HX + 3.1, HY + 1.75, HZ - 6.6], [HX + 1.4, HY + 1.6, HZ + 9], 38, { to: [HX + 2.8, HY + 1.7, HZ - 6.0], t: 7 }); yield S('c1_04'); yield S('c1_05'); K.shot([HX + 1.9, HY + 1.3, HZ - 3.7], [HX + 3.6, HY + 1.16, HZ - 4.5], 32); yield S('c1_06');
      // they stand up; the benches go over
      K.music('fight'); big.forEach(function (m, i) { m.want = Math.PI + (i - 1.5) * .12; }); K.shot([HX - .8, HY + .7, HZ + 2.2], [HX + .2, HY + 2.1, HZ + 9.4], 46, { to: [HX - .3, HY + .75, HZ + 1.0], t: 6 }); A('benchOver', big[0].pos); var gl = F.hold({ pos: new V3(HX + .4, HY + 2.6, HZ + 6.6), k: 26, col: [1, .62, .32], r: 12 }); TW.Cam.shake(.25); TW.emit('line', 'g', 'giant'); big[1].a.setIdle('talk', .2); yield S('c1_07'); F.drop(gl);
      K.shot([HX + 1.7, HY + 1.25, HZ - 6.2], [HX + 3.5, HY + 1.18, HZ - 5.5], 34); yield S('c1_08'); K.shot([HX - 2.4, HY + .75, HZ + 12.6], [HX - .9, HY + .5, HZ + 14.6], 36, { to: [HX - 2.1, HY + .7, HZ + 12.9], t: 3 }); yield 1.5; K.shot([HX + 1.4, HY + 1.35, HZ - 4.6], [HX + 3.6, HY + 1.12, HZ - 4.98], 40); yield S('c1_09'); yield S('c1_10');
      // up from the table
      P.poseW = null; P.handWant = null; P.lift = 0; P.seat = false; P.noFeet = false; P.face = null; P.actor.hold(null); if (lg.parent) lg.parent.remove(lg); P.place(HX + 1.9, HY, HZ - 3.4, 0); TW.Cam.snap(0, -.06); K.unseat(modi); modi.pos.set(HX + 2.4, HY, HZ - 8.4); modi.arm('spear'); run(); P.frozen = false; K.scene(false);
      P.can.throw = false; big.forEach(function (m, i) { m.brain = TW.Foes.FIGHT; m.o.hush = i > 1; }); G.foes.forEach(function (f) { f.a.setIdle(null, .2); }); K.keep({ z0: HZ - 14.4, z1: HZ + 14.7, say: 'Finish here first' });
      TW.Hud.goal('Throw out the guests', { n: 0, of: 11 }); var down = 0, cnt = TW.on('ko', function (f) { if (f.friend || down >= 11) return; down++; TW.Hud.goal('Throw out the guests', { n: down, of: 11 }); if (down === 5) S('c1_14'); if (down === 2) S('c1_12'); }); off.push(cnt); K.learn('{fire} strikes. {dodge} gets you out of the way', 'strike', 9); var t = 0; yield function (dt) { t += dt; return TW.Foes.alive('h1') < 4 || t > 14; }; big[2].o.hush = big[3].o.hush = false; yield .6;
      // the hammer
      P.can.throw = true; TW.Hud.mark('ham', function () { return P.home() ? null : P.hammer.p; }, { label: 'Your hammer', kind: 'go' }); var got = K.learn('Hold out your hand: {aim} calls the hammer', 'caught', 60); yield function () { return P.hammer.st !== 'stuck'; }; S('c1_11', { now: 1 }); shutDoors(); TW.Hud.unmark('ham'); yield got; TW.slow(.5, .5); yield .8; TW.Hud.tip('{aim} throws it. {aim} again brings it back, through anything in the way', 9); S('c1_13');
      K.wave([['jotun', HX - 2.8, HZ + 12.6, { weapon: null, hp: 190 }], ['jotunb', HX + 2.4, HZ + 12.8, { weapon: 'greataxe', hp: 190 }], ['jotun', HX - 3.8, HZ + 8.8, { weapon: 'club', hp: 190 }]], 'h2').forEach(rise); yield K.left('h2', 1); yield function () { return TW.Foes.alive() <= 2; };
      K.wave([['jotun', HX - 2.8, HZ - 12.4, { hp: 200 }], ['jotunb', HX + 2.8, HZ + 12.4, { hp: 200 }], ['jotunb', HX - 1.2, HZ + 12.8, { hp: 200 }], ['jotun', HX + 1.4, HZ + 9.4, { hp: 200 }]], 'h3').forEach(rise); yield K.clear(); cnt && cnt(); TW.Hud.goal('Throw out the guests', { n: 11, of: 11 }); yield 1.2;
      // out through the wall
      var g = K.spot('gap'), hole = lv.boxes.filter(function (b) { return b.dyn === 'wall'; })[0]; TW.Hud.goal('Get outside'); TW.Hud.mark('wall', new V3(g.x, HY + 1.7, g.z), { label: 'Not much of a wall', kind: 'go' }); TW.Hud.tip('The doors have jammed. That wall looks thin', 8); yield function () { return hole.off; }; TW.Hud.tip(null); TW.Hud.unmark('wall'); breakWall(g); yield S('c1_15'); yield S('c1_16'); K.keep({ z0: -44, z1: 36.5, x0: -30, x1: 34, say: 'Finish here first' }); TW.Hud.mark('yard', new V3(11, 7.4, -12), { kind: 'go' }); TW.Hud.goal('Get outside'); yield K.at({ x: 9, z: -14 }, 7); TW.Hud.unmark('yard');
    }
    // the leg of whatever it was, up to the mouth and down again
    function E_() { return TW.nowWho === 'magni'; }
    function chew(yw) { var q = new T.Quaternion(), m4 = new T.Matrix4(), g = new V3(), mo = new V3(), f = new V3(Math.sin(yw), 0, Math.cos(yw)), r = new V3(-Math.cos(yw), 0, Math.sin(yw)), up = new V3(0, 1, 0); P.handWant = function (h) { P.actor.head(mo); var c = Math.sin(G.time * 1.1), k = E_() ? 0 : M.sat(c * 2.2 + .4); mo.addScaledVector(f, .13 + .10 * (1 - k)); mo.y += -.04 - .24 * (1 - k); g.copy(mo).addScaledVector(r, .25).addScaledVector(f, .12); g.y -= .10; m4.lookAt(mo, g, up); q.setFromRotationMatrix(m4); h.r.w = 1; h.r.p.copy(g); h.r.tool = q; h.l.w = 0; }; }
    function rise(m, i) { m.o.hush = true; A('gruntG', m.pos, { delay: i * .1 }); F.puff(m.pos.x, HY + .1, m.pos.z, 5, { s1: 1.4 }); TW.after(.35 + i * .3, function () { m.o.hush = false; }); }
    function breakWall(g) { for (var i = 0; i < 12; i++) { var m = TW.Props.make(i % 4 === 3 ? 'shield' + (1 + i % 3) : 'plank'); m.position.set(g.x + .1, HY + .4 + (i % 5) * .5, g.z - 1.5 + i * .27); TW.R.scene.add(m); TW.Foes.toss(m, new V3(M.rnd(4, 11), M.rnd(1, 5), M.rnd(-3, 3)), M.rnd(8, 14), { r: .05 }); } F.puff(g.x, HY + 1.2, g.z, 14, { s0: .6, s1: 3, speed: 4, a: .5, col: [.5, .42, .34] }); TW.Cam.shake(.5); A('wallBreak', g.v); TW.slow(.35, .5); }

    // ================================================================ 2 the yard: bend it, pin them, shake the ground
    function* yard() {
      K.save(1); clearHall(); K.music('fight'); K.keep({ z0: -44, z1: 37, x0: -30, x1: 34, say: 'Finish here first' }); TW.Hud.goal('Clear the yard'); var sh = { shield: true, hp: 260, D: { turn: 1.7 } };
      var one = K.wave([['jotun', 9, 9, Object.assign({ weapon: 'club' }, sh)], ['jotunb', 3, 11, Object.assign({}, sh)]], 'y1'), two = K.wave([['jotunb', -5, 24.5, { hush: false }], ['jotunb', 9.5, 25, {}]], 'y2'); two.forEach(function (m) { m.o.area = { x0: -12, x1: 16, z0: 23.4, z1: 32 }; }); yield .8; S('c1_20'); S('c1_21'); yield S('c1_22');
      K.learn('A shield stops a straight throw. Throw past it and turn your view: the hammer follows. Or call it back through them', 'none', 12); var bent = false, o1 = TW.on('hit', function (f, d, h) { if (!bent && f.shield && /hammer|back/.test(h.kind) && !f.blocked) { bent = true; S('c1_23', { soft: 1 }); S('c1_24'); } }); off.push(o1); yield K.left('y1', 0); yield .8;
      // pin
      TW.Hud.tip('Hold {aim} until it glows, then let go: it nails a big one to the spot', 12); var pin = false; off.push(TW.on('pinned', function () { if (!pin) { pin = true; S('c1_25'); } })); K.wave([['jotun', 21, 19, { hp: 380 }]], 'y2'); yield K.clear('y2'); o1(); yield .6;
      // the slam
      P.can.slam = true; K.wave([['jotun', -10, 6, sh], ['jotunb', -11, 14, sh], ['jotun', 14, 3, { hp: 200 }]], 'y3'); yield 1.4; yield function () { return G.foes.filter(function (f) { return f.alive && f.c.distanceTo(P.cpos) < 7; }).length >= 2; }; TW.slow(.3, .8); K.learn('{slam} brings the ground up. Shields drop. From a jump it is bigger', 'slam', 25); S('c1_26', { soft: 1 }); yield K.left('y3', 1); K.wave([['jotunb', 13, 16, sh], ['jotun', 2, 27, { hp: 200 }], ['jotunb', 5, 30, sh]], 'y3'); yield K.clear('y3'); yield 1.4;
      // one that runs, and one that stands at the back
      K.wave([['bull', 4, 32, { hush: true }]], 'y4').forEach(function (m) { m.chT = 1.6; TW.after(1.2, function () { m.o.hush = false; }); }); S('c1_27', { now: 1 }); S('c1_28'); K.learn('It can only run straight. {dodge} at the last moment, or let it meet a wall', 'crashed', 16); yield K.clear('y4'); yield 1.2;
      K.wave([['caller', 13, 32], ['jotun', 4, 27, { hp: 210 }], ['jotunb', 11, 25, { hp: 210 }]], 'y5'); S('c1_29'); TW.Hud.tip('The one with the antlers brings up the ice, and looks after the others. Go for it first', 11); yield K.clear('y5'); yield 1;
      TW.Hud.goal('Down to the slipway'); TW.Hud.mark('slip', K.spot('slip').v.clone().setY(5), { kind: 'go' }); K.keep({ z0: -20, z1: 78, x0: -30, x1: 44, say: 'Finish here first' }); yield K.at('slip', 9); TW.Hud.unmark('slip');
    }
    function clearHall() { guests.forEach(function (m) { if (!m.gone) m.dispose(); }); guests = []; }

    // ================================================================ 3 the slipway: iron, salt water and lightning; then the arrows
    var links = [];
    function rope(list) { list.forEach(function (m, i) { m.links = [list[i - 1], list[i + 1]].filter(Boolean); if (i) links.push(K.chain(function () { return list[i - 1].c; }, function () { return m.c; }, { len: 5.4, n: 18, r: .085, floor: true })); }); return list; }
    function* slip() {
      K.save(2); K.music('fight'); K.keep({ z0: 34, z1: 78, x0: -30, x1: 40, deep: 1.1, say: 'Finish here first' }); L.sky = undefined; TW.Hud.goal('Hold the slipway');
      var row = rope(K.wave([['jotun', 33, 54, { hp: 240 }], ['jotunb', 34.5, 57.5, { hp: 240 }], ['jotun', 35, 61, { hp: 240 }], ['jotunb', 34.5, 64.5, { hp: 240 }], ['jotun', 33, 68, { hp: 240 }]], 's1')); row.forEach(function (m) { m.o.hush = true; m.D = Object.assign({}, m.D, { run: 2.4, hurl: null }); });
      if (!TW.save.done[1] || !L.opts.cp) { K.scene(true); K.shot([14, 5.0, 55], [34, .8, 61], 44, { to: [19, 3.2, 56], t: 9 }); yield S('c1_30'); K.shot([17.5, 3.6, 58], [15.8, 3.2, 50.4], 42); P.place(14.5, null, 52, 1.2); TW.Cam.snap(1.35, -.1); yield S('c1_31'); yield S('c1_32'); K.scene(false); }
      P.can.bolt = true; P.hammer.n = 3; row.forEach(function (m) { m.o.hush = false; }); S('c1_33'); var lb = K.learn('Look at one of them. {bolt} brings the lightning down: it runs along iron and through water', 'bolt', 40); yield function () { return lb() || TW.Foes.alive('s1') < 2; }; yield 2.5; S('c1_34', { soft: 1 }); yield K.left('s1', 1); links.forEach(K.unchain); links = [];
      K.wave([['jotun', 30, 49, { hp: 220 }], ['jotunb', 31, 71, { hp: 220 }], ['bull', 29, 60]], 's1'); yield K.left('s1', 1);
      // archers on the ship
      P.can.whirl = true; P.hammer.n = 3; var bow = []; for (var i = 0; i < 5; i++) { var m = TW.Foes.man('jotunb', 48.6 + (i % 2) * .7, .1, 56.4 + i * 2.8, { yaw: -Math.PI / 2, weapon: 'bow', hp: 95, tag: 's2', brain: archer }); m.D = Object.assign({}, m.D, { turn: 6 }); m.shootT = 1.6 + i * .5; m.noPin = true; bow.push(m); } S('c1_35', { now: 1 }); TW.Hud.goal('Send their arrows back'); K.learn('Hold {whirl}: arrows go back to whoever sent them. It eats lightning, and hitting things feeds it', 'whirl', 25); var back = 0, o2 = TW.on('deflect', function () { if (++back === 3) S('c1_36', { soft: 1 }); }); off.push(o2); yield K.clear('s2'); yield K.clear('s1'); o2(); yield 1;
      TW.Hud.goal('See what they are building'); TW.Hud.mark('clay', K.spot('clayIn').v.clone().setY(6), { kind: 'go' }); K.keep({ z0: 34, z1: 122, x0: -34, x1: 40, say: 'Finish here first' }); yield K.at('clayIn', 6); TW.Hud.unmark('clay');
    }
    // stands on a deck and shoots: draws, holds, lets go
    function archer(m, dt) { m.stop(); m.turnTo(P.pos.x, P.pos.z); m.want = Math.atan2(P.pos.x - m.pos.x, P.pos.z - m.pos.z); if (G.cine || P.dead) return; m.shootT -= dt; m.strafe = true; if (m.shootT < .7 && !m.att) { m.att = { hurl: true, t: 0, at: .7, done: false }; } if (m.att) m.att.t += dt; if (m.shootT <= 0) { m.shootT = M.rnd(2.4, 3.6) / TW.diff().acc; if (m.att) m.att.done = true; TW.after(.3, function () { m.att = null; }); var from = new V3(m.aim.x, m.aim.y + .2, m.aim.z), to = P.cpos.clone().addScaledVector(P.v, from.distanceTo(P.cpos) / 34 * .8), t = from.distanceTo(to) / 34; to.y += .1 + 4.5 * t * t; var d = to.sub(from).normalize(), e = .018 / TW.diff().acc; d.x += M.rnd(-e, e); d.y += M.rnd(-e, e); from.addScaledVector(d, .9); C.shoot({ p: from, d: d.normalize(), speed: 34, dmg: 7, kind: 'arrow', prop: 'arrow', mine: false, r: .3, life: 3, grav: 9, by: m }); A('bow', from); } }

    // ================================================================ 4 Clay-Shin
    function* clay() {
      K.save(3); K.keep({ z0: 80, z1: 123, x0: -30, x1: 16, say: 'Finish here first' }); P.can.whirl = P.can.bolt = P.can.slam = true; var s = K.spot('clay'), b; if (!TW.Clay) { console.warn('no Clay yet'); return; }
      b = TW.Clay({ x: s.x, z: s.z + 4, yaw: Math.PI }); K.music('clay'); K.scene(true); b.hush = true; K.shot([-2, 6.4, 79], [-7, 7.2, 106], 44, { to: [-3.4, 6.0, 86], t: 10 }); yield S('c1_40'); K.shot([-9.5, 5.1, 98], [-7, 9.6, 108], 58, { to: [-8.5, 5.1, 97], t: 7 }); yield S('c1_41'); K.shot([-1, 6.2, 90], [-7, 5.9, 107], 34, { to: [-2, 6.0, 91], t: 8 }); yield S('c1_42'); TW.Cam.snap(s.yaw + Math.PI, 0); P.place(-5, null, 87, -.1); TW.Cam.snap(-.1, .05); K.scene(false); b.hush = false;
      TW.Hud.boss(b, 'Clay-Shin'); TW.Hud.goal('Break its shins'); var st = 0, on1 = TW.on('clayDone', function () { b.done = true; }); yield function () { var p = b.parts; b.stage = !p.shield.alive ? 2 : !p.shinL.alive && !p.shinR.alive ? 1 : 0; if (b.stage !== st) { st = b.stage; if (st === 1) { S('c1_43', { now: 1 }); TW.Hud.goal('Break the shield'); } if (st === 2) { S('c1_44', { now: 1 }); TW.Hud.goal('Crack the stone in its chest'); } } return b.done; }; if (typeof on1 === 'function') on1();
      TW.Hud.boss(null); TW.Hud.goal(null); K.music(null, 2); yield 1.4; K.scene(true); var h = b.pos || s.v; K.shot([h.x + 6, 6.2, h.z - 11], [h.x, 7.2, h.z], 48, { to: [h.x + 5, 6.0, h.z - 10], t: 12 }); P.place(h.x + .8, null, h.z - 6.2, 0); P.yaw = 0; yield S('c1_45'); K.shot([h.x + 2.2, 6.0, h.z - 3.2], [h.x + .8, 5.8, h.z - 6.2], 38); yield S('c1_46'); K.shot([h.x + 2.4, 5.6, h.z - 7.5], [h.x, 8.2, h.z], 40); yield S('c1_47'); yield S('c1_48'); K.scene(false); TW.Cam.snap(0, .12);
      TW.Hud.goal('It has given up'); b.last = true; TW.Hud.tip('{fire}, if you must. Or walk on', 12); TW.Hud.mark('pt', K.spot('point').v.clone().setY(12), { kind: 'go' }); K.keep({ z0: 80, z1: 149, x0: -30, x1: 16 }); var on2 = TW.on('strike', function () { if (!b.gone && Math.hypot(b.pos.x - P.pos.x, b.pos.z - P.pos.z) < 4.6) TW.after(.16, function () { if (!b.gone) b.shatter(new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw))); }); }), t9 = 0; yield function (dt) { t9 += dt || 1 / 60; return b.gone || Math.hypot(b.pos.x - P.pos.x, b.pos.z - P.pos.z) > 12 && t9 > 4; }; if (typeof on2 === 'function') on2(); TW.Hud.tip(null); yield 1.2;
      TW.Hud.goal('Up to the point'); TW.Hud.mark('pt', K.spot('point').v.clone().setY(12), { kind: 'go' }); K.keep({ z0: 80, z1: 149, x0: -30, x1: 16 }); yield K.at('point', 7); TW.Hud.unmark('pt');
    }

    // ================================================================ 5 the throw
    function* point() {
      K.save(4); K.music(null, 3); K.keep({ z0: 120, z1: 148.2, x0: -13, x1: 13 }); TW.Hud.goal(null); P.can.strike = P.can.bolt = P.can.whirl = P.can.slam = false; var s = K.spot('edge'), r = TW.Foes.friend('jotunb', 5, .5, 196, { yaw: 0, say: 'none' }), rz = 200, rx = 4; r.ride = function (m) { rz += 5.2 / 60; rx = 4 + 1.6 * Math.sin(rz * .12); m.pos.set(rx, .42, rz); m.yaw = m.want = 0; m.vel.set(0, 0, 5.2); m.speed = 5.2; }; r.noBlob = true;
      if (!P.home()) { P.hammer.call(); yield function () { return P.home(); }; } K.scene(true); P.place(0, null, 143.6, 0); modi.stop(); modi.pos.set(2.2, W.ground(2.2, 144, 20, 1).y, 143.9); modi.pp.copy(modi.pos); modi.yaw = modi.want = .1; TW.Cam.snap(0, -.12);
      K.shot([-3.2, 12.4, 138.5], [2, 4.6, 196], 40, { to: [-2.4, 12.1, 139.6], t: 14 }); yield S('c1_50'); K.shot([1.0, 11.7, 146.6], [.4, 11.55, 143.6], 38); yield S('c1_51'); yield S('c1_52'); K.shot([-1.6, 11.6, 145.6], [2.0, 11.4, 143.9], 36); yield S('c1_53'); yield S('c1_54'); K.scene(false);
      // the game puts it in your hand
      P.camMode = 'last'; P.slow = 1.6; P.can.throw = true; TW.Hud.goal('He is running home'); TW.Hud.tip('{aim}', 60); var gone = false, oo = TW.on('threw', function () { gone = true; }), wait = 0, said = false; off.push(oo); yield function (dt) { wait += dt; if (wait > 1 && !said && P.S.wind > .2) { said = true; S('c1_55'); } return gone; }; oo(); if (!said) S('c1_55'); TW.Hud.tip(null); TW.Hud.goal(null); P.can.throw = false; P.frozen = true;
      // over the ice, past him, and on
      var h = P.hammer, from = h.p.clone(); h.quiet(); h.st = 'away'; if (h.mesh.parent) h.mesh.parent.remove(h.mesh); TW.R.scene.add(h.mesh); h.mesh.visible = true; K.scene(true); G.noPause = false; var t = 0, hp = new V3(), tr = F.trail({ col: [.8, 1.2, 2.4], w: .22, life: .5, n: 40, look: 3, a: .8, gap: .01 }), hum = TW.Audio.loop('hum'), pass = false, run = true;
      L.each = function (dt) { if (!run) return; t += dt; var u = t / 5.2, z = from.z + 11 * t + 21 * t * t; hp.set(M.lerp(from.x, 1.6, M.sat(t / 2)), M.lerp(from.y, 2.2, M.smooth(M.sat(t / 1.6))) + M.sat((t - 2.4) / 3) * 16, z); h.mesh.position.copy(hp); h.mesh.rotation.set(-t * 27, 0, 0); tr.add(hp.x, hp.y, hp.z, 1); if (hum) hum.set(M.clamp(1.1 - t * .2, 0, 1), 1.05 - t * .06); if (!pass && z > rz) { pass = true; r._duck = true; F.ring(hp.x, hp.y, hp.z, .3, 5, .4, [1.2, 1.8, 3], { n: new V3(0, 0, 1), a: .6 }); A('whooshB'); for (var i = 0; i < 6; i++) F.puff(hp.x + M.rnd(-3, 3), .5, hp.z + M.rnd(-4, 4), 2, { s1: 2.4, speed: 3 }); } };
      var eye = new V3(), aim = new V3(); TW.Cam.cine = { cut: 1, fov: 56, pos: function () { var k = M.sat((t - 2.5) / 1.5); eye.set(hp.x + .9 + 1.5 * t, hp.y + .55 + .9 * t, Math.min(hp.z - 3.2 - 1.6 * t * t, 262)); return eye; }, at: function () { return aim.set(hp.x * .7, hp.y, hp.z + 4); } }; TW.slow(.55, 1.6); yield function () { return t > 5.4; }; run = false; tr.end(); if (hum) hum.stop(); h.mesh.visible = false; A('distant', null, { vol: .3 });
      L.each = null; r.dispose(); K.amb({ amSea: .3, amWind: .25 }); K.shot([-2.6, 11.7, 138.6], [1.2, 9.5, 180], 38, { to: [-2.2, 11.6, 139.4], t: 16 }); P.pose = null; P.lookYaw = 0; yield 1.0; yield S('c1_56'); yield S('c1_57'); yield 1.2; yield S('c1_58'); yield S('c1_59'); yield 1.6;
      // something hits back
      var far = new V3(30, 6, 1050); F.glow(far.x, far.y, far.z, 120, [1.6, 2.2, 3.4], .5); TW.R.flash.add(new V3(.10, .13, .18)); yield 1.4; A('thunder3', null, { vol: 1 }); TW.Cam.shake(.35); yield 1.2; yield S('c1_60'); K.scene(false); TW.Cam.snap(0, -.05); P.camMode = 'last';
      // calling, and nothing coming
      var press = 0, k = 0; P.frozen = true; TW.Hud.goal('Call it back'); L.each = function (dt) { TW.Hud.press('aim', 'Call it back', 0); if (TW.In.pressed('aim')) hit(); }; function hit() { if (k > 0) return; k = .8; press++; A('call'); P.S.callT = 0; P.poseW = { reach: 0 }; P.actor.layers.call.w = 1; TW.haptic('fire'); if (press === 1) S('c1_61', { now: 1 }); } offs('drawn', function (dt) { k -= dt; }); L.step2 = null;
      var w = 0; yield function (dt) { w += dt; return press >= 3 || w > 16; }; TW.Hud.press(null); L.each = null; TW.Hud.goal(null); yield .6;
      // the stars move
      K.amb({ amSea: .12 }); K.music('tide'); K.scene(true); var tide = K.tide({ x: 0, z: 1000, w: 1900, h: 46, foamCol: [.5, .58, .62] }), zz = 1000, stars = []; tide.spray = 0; tide.k = .25; for (var i = 0; i < 46; i++) stars.push([M.rnd(-520, 520), M.rnd(4, 30), M.rnd(2, 7), M.rnd(0, 6)]);
      L.each = function (dt) { zz -= dt * (zz > 500 ? 62 : 74); tide.k = M.approach(tide.k, 1, .16, dt); tide.mesh.position.z = zz; for (var i = 0; i < stars.length; i++) { var q = stars[i], up = q[1] * tide.k * 1.6; if (zz > 330) F.glow(q[0], up + 2, zz - 8, q[2] * (zz / 800), [.5, .62, .8], .05); } F.wind.z = -26 * (1 - zz / 1000); F.wind.x = 0; };
      K.shot([-1.4, 11.7, 139.4], [6, 13, 400], 30, { at: [4, 22, 400], t: 10 }); yield S('c1_62'); yield .8; yield S('c1_63'); K.shot([1.8, 11.7, 147.2], [.8, 11.7, 143.6], 36, { to: [1.6, 11.6, 146.6], t: 4 }); yield .9; K.shot([-1.6, 11.2, 137.6], [3, 26, 300], 52, { at: [2, 34, 260], t: 4 }); tide.spray = 1; A('wave', null, { vol: 1 }); yield S('c1_64');
      modi.script = null; yield function () { TW.Cam.shake(.02); return zz < 176; }; TW.fade(1, .35); A('splashL'); yield .5; L.each = null; tide.dispose(); K.amb({}); F.wind.set(6, 0, 3); K.scene(false); G.cine = true; yield 1.4; TW.Menu.done([['Hammers thrown', stats.thrown], ['Giants floored', stats.floored]]);
    }
    return L;
  };
})();
