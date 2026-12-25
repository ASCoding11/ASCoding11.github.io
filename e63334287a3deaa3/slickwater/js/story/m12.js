/*
 * 12. Safe Deposit (BIBLE.md), the third heist. Three ways to box 219; then it goes wrong the same way each time. The heart of it is step 'bridge': the goal says
 * Get away, everything clears, and nobody says you can turn round. Turn (or pass under the shut bridge) and the goal becomes Go back for her.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, B = 'federalHall', DARK = '#2f5a45', TIME = { loud: 40, clever: 45, quiet: 55 }, HOUR = { loud: 9, clever: 11, quiet: 7 };
  var SUBWAY = { x: 985, z: 5905 }, OVER = K.RIVER.to, FAR = 1150, DOWN = { x: 1650, y: 7, z: 5385 };          // out along the raised road by the river (K.river): FAR m of it, just past the shut Brooklyn Bridge, nobody can go on; DOWN: its other side, there
  var TRAYS = [['a', 9000, 1.8, 6, 5], ['b', 11000, 2.6, 9, 8], ['c', 14000, 3.6, 13, 5], ['d', 18000, 5, 17, 8], ['e', 24000, 7, 21, 5]];
  function mem() { var s = RP.part('story', { flags: {} }); return s.deposit || (s.deposit = { plan: null, friend: null }); }
  function sp(n, f, r) { return K.spot('bank.' + n, B, f, r); }
  // what I need in the bank besides its own places (js/rooms/bank.js), in its own metres: the hall, the vault's boxes, the side door's passage with its brick wall
  K.more.bank = {
    seeguard: [1.4, 0, 10.5, 0.4], seevault: [0, 0, 16.9, 0], seewall: [14.9, 0, 22.6, -1.51], harold: [3.4, 0, 16.4, Math.PI], guard0: [2.8, 0, 10.6, Math.PI], guard1: [-2.6, 0, 14.4, 2.8], teller: [-7.2, 0, 8.2, 1.57],
    basement: [11.4, 0, 22.4, -1.57], basement2: [11.6, 0, 23.8, -2.2], boiler: [10.0, 0, 23.0, -1.57], vault: [0, 0, 23.9, 0], vault2: [1.3, 0, 24.3, 0.3],
    'tray.a': [2.45, 0, 24.5, 1.57], 'tray.b': [-2.45, 0, 24.5, -1.57], 'tray.c': [2.45, 0, 26.4, 1.57], 'tray.d': [-2.45, 0, 26.4, -1.57], 'tray.e': [-2.3, 0, 28.4, -1.57], box219: [0.2, 0, 28.6, 0],
    'exit.front': [0, 0, 1.4, Math.PI], 'exit.back': [12.8, 0, 22.5, 1.6], 'exit.coal': [-8.2, 0, 21.0, -1.57], hatch: [-12.5, 0, -1.8, Math.PI]
  };
  // the gate to the vault is shut until somebody opens it; the round door stands open in banking hours. Harold isn't fooled by a door: nobody gets round by the offices before the plan
  function doors(mm, open, sunday) { K.doors('bank', { gate: open && !sunday ? false : 'Locked', safe: !!sunday && !open, count: open ? false : 'Locked', office: open ? false : 'Locked', cage: open ? false : 'Staff only', manager: open ? false : 'Staff only' }); }
  function mine() { var b = RP.Rooms && RP.Rooms.all && RP.Rooms.all.bank, r = b && b.def.rob; if (r && (r.not || []).indexOf('safe-deposit') < 0) r.not = (r.not || []).concat('safe-deposit'); }   // (the bank's own clerk and prompts have the day off)
  function out(mm) { for (var k in mm.men) K.gone(mm, k); }
  function flags(mm) { ['loud', 'clever', 'quiet'].forEach(function (p) { T.set(p, mm.plan === p); }); ['fenn', 'odell', 'nell'].forEach(function (f) { T.set(f, mm.friend === f); }); }
  function wheels(mm, at) { return K.car(mm, 'duchess', 'coupe', at || K.curb(SUBWAY), DARK); }
  function along() { return K.river().s; }
  // three of Bastion's vans across the raised road, one from this side, one from that: there's a way through if you want it
  function gaps(mm, s, v) {
    if (s > 1000 && !mm.block) { mm.block = true; var P = K.RIVER.P, q, i, l, n = 0, a = {}; for (i = 0; i < P.length - 2; i += 2) { l = Math.hypot(P[i + 2] - P[i], P[i + 3] - P[i + 1]); if (n + l > 1900) break; n += l; }
      var t = (1900 - n) / l; q = RP.Roads.snap(P[i] + (P[i + 2] - P[i]) * t, P[i + 1] + (P[i + 3] - P[i + 1]) * t, Math.atan2(P[i + 2] - P[i], P[i + 3] - P[i + 1]), null, 7); if (!q) return;
      for (i = 0; i < 3; i++) { RP.Roads.at(q.e, q.s + q.dir * i * 55, (i % 2 ? 1 : -1) * 2.9, a); var c = { x: a.x, y: a.y, z: a.z, yaw: q.yaw + Math.PI / 2 }; K.halt(K.car(mm, 'gap' + i, 'bastionVan', c, '#8d9094')); } }
    if (s > 1420 && s < 1900 && mm.block && K.once(mm, 'gap1')) mm.wasHp = v ? v.hp : 0;
    if (s > 2030 && mm.said.gap1 && !mm.gapped) { mm.gapped = true; K.say(mm, v && v.hp < mm.wasHp - 6 ? 'gaphit' : 'gap2'); }
  }
  function wrong(c, d) { return K.curb({ x: K.at(B).x + c, z: K.at(B).z + d }); }
  var DO = { plan: function (p) { K.now.plan = mem().plan = p; }, friend: function (f) { K.now.friend = mem().friend = f; RP.writeSave(); }, time: function (n) { K.now.extra += +n; } };

  K.mission({
    id: 'safe-deposit', num: 12, title: 'Safe Deposit', kind: 'heist', who: 'mara', giver: 'dov', at: B, needs: ['last-stop'], pay: 20000,
    people: ['dov', 'enforcer', 'nell', 'nyf13', 'nyf16', 'odell', 'sentry'],
    blurb: "Key 219 opens a box on Wall Street. Walter's own key to the Quiet Room is in it. Dov used to work there. Dov is in Portugal.",
    setup: function (mm) { var m = mem(); mine(); K.be('mara'); mm.plan = m.plan || 'loud'; mm.friend = m.friend || 'fenn'; mm.take = 0; mm.extra = 0; T.set('turned', false); flags(mm); },
    steps: [
      { id: 'scout', text: 'Look around the bank with Dov', sub: 'Three things: the guard, the vault, the wall.', at: function () { return sp('door', 0, 5); },
        enter: function (mm) {
          K.person(mm, 'dov', sp('outside', 3, 6)); K.person(mm, 'harold', sp('harold', 8, 7), 'sentry'); K.person(mm, 'teller', sp('teller', 7, 8), 'guest'); mm.saw = 0; K.say(mm, 'open');
          [['guard', 'Watch the guard', 6, 7], ['vault', 'Look through the gate', 15, 6], ['wall', 'Look at the side door', -12, 5.4]].forEach(function (q) { K.use(mm, q[0], sp('see' + q[0], q[2], q[3]), q[1], 0.5, function () { mm.saw++; K.say(mm, 'see' + q[0], { then: function () { if (mm.saw >= 3) K.once(mm, 'seeall'); } }); }, function () { return !!mm.said.open; }); });
        },
        check: function (mm, dt) { doors(mm); K.along(mm, 'dov', dt, 2); return !!mm.said.seeall; } },

      { id: 'plan', text: 'Choose how, and who waits outside', film: ['jonah', 'nell', 'odell'], at: null, checkpoint: true,
        enter: function (mm) { out(mm); T.hush(); K.room('diner', function () { K.be('mara', K.spot('diner.booth', 'diner', 0, 5)); ['jonah', 'nell', 'odell'].forEach(function (n, i) { K.face(K.person(mm, n, K.spot('diner.' + n, 'diner', 1.6 + i * 1.1, 6))); }); K.lock(true); K.say(mm, 'plan', { do: DO, then: function () { K.say(mm, 'friend', { do: DO, then: function () { mm.set = true; } }); } }); }); },
        check: function (mm) { if (!mm.set) return false; K.lock(false); flags(mm); return true; } },

      { id: 'masks', plan: 'loud', text: 'Get into the vault', sub: 'Two guards. One gate. Two ducks.', at: function () { return sp('gate', 14, 6); }, checkpoint: true,
        enter: function (mm) {
          out(mm); K.fade(function () { if (RP.Clock) RP.Clock.set(HOUR.loud); K.be('jonah', sp('door', 0, 5)); K.person(mm, 'mara', sp('in', 1.5, 6)); K.person(mm, 'clerk', sp('clerk', 7, 8)); K.guard(mm, 'in0', sp('guard0', 10, 5)); K.guard(mm, 'in1', sp('guard1', 13, 8)); K.say(mm, 'loudin'); mm.set2 = true; });
          K.use(mm, 'gate', sp('gate', 14, 6), 'Force the gate', 5, function () { mm.open = true; }, function () { return K.up(mm, 'in') === 0; });
        },
        check: function (mm) { doors(mm, mm.open); return !!mm.open; } },
      { id: 'rent', plan: 'clever', text: 'Rent the box next door', at: null, checkpoint: true,
        enter: function (mm) { out(mm); mm.extra = 0; K.fade(function () { if (RP.Clock) RP.Clock.set(HOUR.clever); K.be('mara', sp('counter', 5, 5)); K.lock(true); K.face(K.person(mm, 'clerk', sp('clerk', 7, 6))); K.say(mm, 'cleverin', { do: DO, then: function () { mm.open = true; } }); }); },
        check: function (mm) { doors(mm, mm.open); if (!mm.open) return false; K.lock(false); return true; } },
      { id: 'wall', plan: 'quiet', text: 'Dig when the train shakes the street', sub: 'Six bricks. Only while it shakes.', at: function () { return sp('boiler', -10, 8); }, checkpoint: true,
        enter: function (mm) {
          out(mm); if (RP.Clock) RP.Clock.set(HOUR.quiet); K.be('jonah', sp('basement', -13, 7)); K.person(mm, 'mara', sp('basement2', -14, 8)); K.say(mm, 'quietin'); mm.bricks = 0; mm.noise = 0; mm.rum = 0; mm.shake = false;
          (function brick() {
            K.use(mm, 'brick', sp('boiler', -10, 8), 'Take out a brick', 1.6, function () {
              if (!mm.shake) { mm.noise++; K.bark('toosoon'); if (mm.noise === 3) { K.say(mm, 'heard'); mm.extra -= 20; } } mm.bricks++; var n = mm.bricks / 2; if (n === 1 || n === 2 || n === 3) K.say(mm, 'brick' + n); RP.emit('broke', { kind: 'brick', pos: sp('boiler', -10, 8), by: null }); if (mm.bricks < 6) brick();
            });
          })();
        },
        check: function (mm, dt) { doors(mm, false, true); mm.rum -= dt; if (mm.rum <= 0) { mm.shake = !mm.shake; mm.rum = mm.shake ? 7.5 : 4 + (mm.bricks % 3); RP.emit('rumble', mm.shake); } K.meter(mm.shake ? 'Train' : 'Quiet', mm.shake ? mm.rum / 7.5 : 0, !mm.shake); if (mm.bricks < 6) return false; K.meter(null); return true; } },

      { id: 'box', text: 'Open box 219', sub: 'The rest is only money. Until the time is up.', at: function () { return sp('box219', 24, 7); }, checkpoint: true,
        enter: function (mm) {
          out(mm); mm.take = 0; mm.n = 0; mm.got = false; mm.shut = false; mm.time = mm.full = TIME[mm.plan] + mm.extra + (mm.friend === 'fenn' ? 25 : 0) + (mm.friend === 'nell' ? 15 : 0); if (mm.retry || mm.plan !== 'loud') K.be(mm.plan === 'clever' ? 'mara' : 'jonah', sp('vault', 3, 6));
          K.person(mm, mm.plan === 'clever' ? 'jonah' : 'mara', sp('vault2', 1, 7)); K.say(mm, 'vault');
          TRAYS.forEach(function (t) { K.use(mm, 'tray' + t[0], sp('tray.' + t[0], t[3], t[4]), 'Empty the drawer', t[2], function () { mm.take += t[1]; mm.n++; RP.emit('take', mm.take); }, function () { return !mm.shut; }); });
          K.use(mm, 'box', sp('box219', 24, 7), 'Open box 219', 2.5, function () { mm.got = true; mm.shut = true; RP.emit('take', 'key'); K.say(mm, 'found', { then: function () { mm.told = true; } }); });
        },
        check: function (mm, dt) {
          doors(mm, true, mm.plan === 'quiet'); K.along(mm, mm.plan === 'clever' ? 'jonah' : 'mara', dt, 2.2);
          if (!mm.shut) { mm.time -= dt; K.meter('$' + mm.take.toLocaleString('en-US'), Math.max(0, mm.time / mm.full), mm.time < 15); if (mm.time < 14) K.bark('late'); if (mm.time <= 0) { mm.shut = true; K.say(mm, 'shut'); } } else K.meter(null);
          return !!mm.told;
        } },

      { id: 'exit', text: 'Choose a way out', sub: 'The front, the back, or the coal hatch.', at: null, checkpoint: true,
        enter: function (mm) {
          K.meter(null); K.unuse(mm, 'box'); TRAYS.forEach(function (t) { K.unuse(mm, 'tray' + t[0]); }); if (mm.retry) { K.be('mara', sp('vault', 3, 6)); }
          [['front', 'Go out by the front', 0, 5], ['back', 'Go out by the back', 10, 9], ['coal', 'Climb out by the coal hatch', -8, 9]].forEach(function (w) { var at = sp('exit.' + w[0], w[2], w[3]); K.mark(mm, w[0], at, w[1]); K.use(mm, w[0], at, w[1], w[0] === 'coal' ? 2 : 0.4, function () { mm.way = w[0]; ['front', 'back', 'coal'].forEach(function (u) { K.unuse(mm, u); K.unmark(mm, u); }); if (w[0] === 'coal') K.fade(function () { K.be(K.who(), sp('hatch', -12, 5)); }); K.say(mm, w[0]); }); });
        },
        check: function (mm) { doors(mm, true); return !!mm.way; } },

      { id: 'fight', text: 'Reach the subway stairs', at: function () { return K.curb(SUBWAY); }, checkpoint: true,
        enter: function (mm) {
          mm.way = mm.way || 'front'; out(mm); var c = K.curb(B), n = mm.way === 'front' ? 6 : mm.way === 'back' ? 4 : 3, e = K.curb(SUBWAY), other = K.who() === 'mara' ? 'jonah' : 'mara'; if (mm.retry) K.be('mara', sp('street', 4, 5)); other = K.who() === 'mara' ? 'jonah' : 'mara'; K.vest(); n = Math.max(Math.min(n, 3), n - K.tries());
          K.person(mm, other, sp('street2', 2, 6)); for (var i = 0; i < n; i++) { var k = 0.3 + 0.55 * i / n; K.guard(mm, 'st' + i, K.spot('', { x: c.x + (e.x - c.x) * k, z: c.z + (e.z - c.z) * k }, (i % 3 - 1) * 2, i % 2 ? 4.4 : 2.6), { type: i % 3 === 2 ? 'enforcer' : 'sentry' }); }
          K.both(mm, true); K.say(mm, 'fight1'); if (mm.way === 'front') K.wanted({ level: 1 });
        },
        check: function (mm, dt) {
          K.along(mm, K.who() === 'mara' ? 'jonah' : 'mara', dt, 3.5);
          if (K.to(K.curb(SUBWAY)) < 55) K.once(mm, 'fight2'); return K.near(K.curb(SUBWAY), 8);
        } },

      { id: 'throw', text: 'Drive', sub: 'Anywhere but here. They are right behind you.', at: null, checkpoint: true,
        enter: function (mm) {
          K.both(mm, false); T.hush(); out(mm); K.wantedOff(); var v = wheels(mm); if (mm.retry) K.put(v, K.curb(SUBWAY)); K.be('jonah'); K.sit(v); T.as.jonah = null; delete T.as.jonah;
          K.person(mm, 'mara', K.spot('', SUBWAY, -9, 3.4)); [0, 1, 2].forEach(function (i) { K.guard(mm, 'cut' + i, K.spot('', SUBWAY, -15 - i * 3, 3 + i * 0.7)); }); K.say(mm, 'throw');
        },
        check: function (mm) { return mm.said.throw || K.to(K.curb(SUBWAY)) > 60; } },

      // nothing on the screen may say that turning is possible: only the road, the goal and a quiet radio
      { id: 'bridge', sights: false, text: 'Get away', sub: 'Up the river', at: function () { return K.curb(OVER); }, checkpoint: true,
        enter: function (mm) { if (mm.retry) { K.be('jonah'); K.put(wheels(mm), K.curb(SUBWAY)); K.sit(mm.cars.duchess); } K.wantedOff(); K.patrol(false); mm.most = K.to(B); mm.out = 0; mm.turn = null; K.say(mm, 'go'); RP.emit('music', 'release'); },
        check: function (mm, dt) {
          if (mm.turn === 'tower') { var v = K.car0(); if (v) { K.halt(v); if (K.speed() > 0.6) v.ctl = { throttle: 0, brake: 1, steer: 0, hand: 0 }; } if (!mm.said.twice) return false; K.lock(false); if (v) v.ctl = null; return true; }
          if (!mm.said.go) return false; K.fill(mm, dt, mm.said.easy1 ? 26 : 14, mm.said.easy2 ? 'easy3' : mm.said.easy1 ? 'easy2' : 'easy1'); var d = K.to(B), a = along(); mm.most = Math.max(mm.most, d); if (a > 0 && Math.cos(K.car0() ? K.car0().yaw - K.river().yaw : 0) > 0.3) mm.out = Math.max(mm.out, a);
          // (the way out goes round the bank, and once along under the raised road the other way: up there only the metres along it count)
          if (mm.out > 0 && a > 0 ? a < mm.out - 45 : mm.most > 200 && d < mm.most - 120) { mm.turn = 'self'; T.set('turned'); K.say(mm, 'turned'); return true; }
          if (a > FAR || K.near(K.curb(OVER), 60)) { mm.turn = 'tower'; K.lock(true); T.hush(); K.say(mm, 'twice'); } return false;
        },
        fail: function (mm) { return mm.cars.duchess && mm.cars.duchess.dead ? 'The key went into the river with the car' : null; } },

      { id: 'back', sights: false, text: 'Go back for her', at: function () { return K.curb(B); }, checkpoint: true,
        enter: function (mm) {
          var v = wheels(mm), a; K.patrol(false); K.backWay(true); if (mm.retry) { K.be('jonah'); K.put(v, K.curb(DOWN, -0.45)); K.sit(v); } RP.emit('music', 'chase');
          if (mm.turn === 'tower') { a = { x: v.pos.x, y: v.pos.y, z: v.pos.z, yaw: K.river().yaw + Math.PI }; K.put(v, a); K.sit(v); }
          out(mm); K.person(mm, 'mara', sp('steps', 3, 9)); for (var i = 0; i < 5; i++) K.face(K.guard(mm, 'ring' + i, sp('ring' + i, 0 + i * 1.8, 5.5 + (i % 2)), { stay: true }), sp('steps', 3, 9));
          [0, 1].forEach(function (i) { var c = K.car(mm, 'van' + i, 'bastionVan', wrong(i ? 45 : -45, i ? -30 : 40), '#8d9094'); K.drive(mm, c, { to: function () { return v; }, near: 7, speed: 12 + i * 2, wild: 0.5 }); });
        },
        check: function (mm, dt) { if (K.to(B) < 500) K.once(mm, 'back1'); K.fill(mm, dt, mm.said.ret1 ? 15 : 5, 'ret' + (mm.said.ret3 ? 4 : mm.said.ret2 ? 3 : mm.said.ret1 ? 2 : 1)); return K.near(K.curb(B), 15) && !!K.car0(); },
        fail: function (mm) { return mm.cars.duchess.dead ? "Walter's car. And you were nearly there" : null; } },

      { id: 'in', text: '', at: null,
        enter: function (mm) { K.backWay(false); var v = K.car0(); K.halt(v); K.lock(true); T.hush(); ['van0', 'van1'].forEach(function (k) { if (mm.cars[k]) K.halt(mm.cars[k]); }); if (mm.men.mara) K.face(mm.men.mara); K.say(mm, 'told', { then: function () { mm.aboard = true; } }); },
        check: function (mm) { if (!mm.aboard) return false; K.lock(false); return true; } },

      { id: 'off', sights: false, text: 'Up the river. Together', at: function () { return K.curb(OVER); }, checkpoint: true,
        enter: function (mm) {
          if (mm.retry) { K.be('jonah'); K.put(wheels(mm), K.curb(B)); K.sit(mm.cars.duchess); } out(mm); var v = K.car0() || wheels(mm); if (v.hp < 60 && !v.dead) v.hp = 60; T.as.mara = v; v.car = v; mm.stopped = false;
          [0, 1, 2].forEach(function (i) { var c = K.car(mm, 'van' + i, 'bastionVan', wrong(i * 25 - 50, 45), '#8d9094'); K.put(c, wrong(i * 25 - 50, 45)); K.drive(mm, c, { to: function () { return v; }, near: 6, speed: 14 + i, wild: 0.6 }); });
          K.patrol(false); mm.start = 12 + 12 * K.tries() + (T.flag('drove') ? 10 : 0);   // (City Patrol is a few streets behind Bastion: time to get out of this one. Every time they catch you, they start later)
        },
        check: function (mm, dt) {
          var s = along(), v = K.car0(); if (mm.start > 0 && (mm.start -= dt) <= 0) { K.patrol(true); mm.kind = T.flag('drove'); K.wanted({ level: T.flag('drove') ? 1 : 2, car: { kind: 'coupe', color: DARK } }, true); } if (mm.kind && !T.busy(1)) { mm.kind = false; K.once(mm, 'honest'); } gaps(mm, s, v); if (s > 60 && s < 2450 && K.speed() < 1.5) mm.stopped = true; if (s > 40) K.once(mm, 'off1'); if (s < 1300 || s > 2150) K.fill(mm, dt, mm.said.off2 ? 28 : 14, mm.said.off3 ? 'off4' : mm.said.off5 ? 'off3' : mm.said.off2 ? 'off5' : 'off2'); if (!K.near(K.curb(OVER), 45)) return false; return !!K.car0();
        },
        fail: function (mm) { return mm.cars.duchess.dead ? 'So nearly out of there' : null; } },

      { id: 'end', sights: false, text: '',
        enter: function (mm) { K.wantedOff(); ['van0', 'van1', 'van2'].forEach(function (k) { if (mm.cars[k]) K.halt(mm.cars[k]); }); K.say(mm, 'end', { then: function () { mm.over = true; T.save('longkey'); T.save('whoknew'); } }); },
        check: function (mm) { return mm.over; } }
    ],
    reward: function (mm) { return Math.max(4000, mm.take); },
    medals: [
      { id: 'nottwice', text: 'Not twice: turned around by yourself', test: function (mm) { return mm.turn === 'self'; } },
      { id: 'loose', text: 'Loose change: more than $50,000 as well', test: function (mm) { return mm.take > 50000; } },
      { id: 'gus', text: 'The Gus route: the whole raised road without stopping', test: function (mm) { return mm.stopped === false; } }
    ]
  });
})();
