/*
 * 9. Forty-Seven (BIBLE.md), the second heist: look the shop over as a happy couple, one plan, one friend, then grab or go.
 * CASES: [id, dollars, seconds to open, metres in, real]. Deeper is worth more and takes longer; the loan is $58,000; nobody says when to stop.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, J = 'jewelStreet', LOAN = 58000, CLEAR = 800;
  var CASES = [['a', 6000, 1.6, 3, 1], ['b', 7000, 2, 5, 0], ['c', 9000, 2.6, 7, 1], ['d', 11000, 3.4, 9, 1], ['e', 12000, 4.2, 11, 0], ['f', 16000, 5.5, 14, 1], ['g', 20000, 7, 17, 1], ['h', 28000, 9.5, 21, 1]];
  var TIME = { loud: 50, clever: 62, quiet: 75 }, RIDE = { loud: ['truck', 'rubbishTruck', '#4f7a4a'], clever: ['armour', 'armouredVan', '#6f7680'], quiet: ['cab', 'taxi', '#e8b420'] }, HOUR = { loud: 12, clever: 10.5, quiet: 4 };
  function mem() { var s = RP.part('story', { flags: {} }); return s.stones || (s.stones = { plan: null, friend: null }); }
  function sp(n, f, r) { return K.spot('jewel.' + n, J, f, r); }
  // the vault: shut, with Pike and the best case inside, until he's let out. He stands to the side, out of the way of the stones
  (K.more.jewel || (K.more.jewel = {})).inside = [-0.1, 0, 18.7, Math.PI];
  function vault(mm) { K.doors('jewel', { safe: mm.freed ? false : 'Locked' }); }
  function wide() { var r = RP.Rooms && RP.Rooms.all && RP.Rooms.all.jewel, d = r && r.parts && r.parts.safe; if (d && d.open) d.open(1, RP.G.player.pos); }
  function front() { return K.curb({ x: K.at(J).x - 30, z: K.at(J).z }); }
  function ride(mm, at) { var r = RIDE[mm.plan], better = mm.friend === 'odell' && mm.plan !== 'loud'; return K.car(mm, better ? 'odells' : r[0], better ? 'coupe' : r[1], at || front(), better ? '#3b3f46' : r[2]); }
  // the steps of the Public Library, at the lion on their south side (js/city/landmarks/midtown.js): somebody who sits there, z metres along them. js/spots.js seats the crowd farther along
  function step(z) { return { x: 549.79, y: 0.58, z: z, yaw: Math.PI / 2 }; }   // (just behind an edge, and a little into it: the steps are lower than a chair)
  function out(mm) { for (var k in mm.men) K.gone(mm, k); }
  function flags(mm) { ['loud', 'clever', 'quiet'].forEach(function (p) { T.set(p, mm.plan === p); }); ['fenn', 'dov', 'odell'].forEach(function (f) { T.set(f, mm.friend === f); }); }
  var DO = { plan: function (p) { K.now.plan = mem().plan = p; }, friend: function (f) { K.now.friend = mem().friend = f; RP.writeSave(); }, time: function (n) { K.now.extra += +n; }, free: function () { K.now.freeing = true; }, stone: function (n) { K.now.stone = +n; if (!+n) K.now.take = Math.max(0, K.now.take - 4000); }, officer: function () { var o = K.now.men.officer; if (o) { o.path = [{ x: 546.9, z: 333.2 }, { x: 548.3, z: 333.4 }]; o.pathI = 0; o.pace = 1.5; o.wait = 9; o.stuckT = 0; } } };

  K.mission({
    id: 'forty-seven', num: 9, title: 'Forty-Seven', kind: 'heist', who: 'jonah', giver: 'odell', at: 'jewelStreet', needs: ['evidence'], pay: LOAN,
    people: ['dov', 'nell', 'nym19', 'odell', 'patrol'],
    blurb: 'The loan is due on Friday: $58,000. A shop on 47th Street washes money for Hale. So Hale is going to pay himself.',
    wear: function (mm, step) { return mm.plan === 'loud' && /smash|grab|out/.test(step) ? { jonah: { outfit: 'works', mask: 'scarf' }, mara: { mask: 'scarf' } } : mm.plan === 'quiet' && /ceiling|grab/.test(step) ? { mara: { hat: 'beanie', mask: 'scarf' } } : null; },
    setup: function (mm) { var m = mem(); K.be('jonah'); mm.plan = m.plan || 'loud'; mm.friend = m.friend || 'fenn'; mm.take = 0; mm.extra = 0; mm.gun = false; flags(mm); },
    steps: [
      { id: 'scout', text: 'Look around the shop, as a happy couple', sub: 'Three things: the alarm, the real stones, the back way.', at: function () { return sp('door', 0, 5); },
        enter: function (mm) { K.person(mm, 'mara', K.spot('jewel.outside', J, -8, 5)); mm.saw = 0; K.say(mm, 'open'); },
        check: function (mm, dt) {
          if (!mm.inside || mm.men.mara) K.along(mm, 'mara', dt, 1.8);
          if (!mm.inside) {
            if (!(K.near(sp('door', 0, 5), 6) && !K.car0() && mm.said.open)) return false;
            mm.inside = true; K.face(K.person(mm, 'pike', sp('pike', 8, 6))); K.say(mm, 'ring1', { then: function () { K.say(mm, 'ring2'); } });
            [['alarm', 'Look behind the fern', 4, 7], ['cases', "Watch Pike's hands", 11, 5], ['stairs', 'Look at the back stairs', 17, 7]].forEach(function (q) { K.use(mm, q[0], sp(q[0], q[2], q[3]), q[1], 0.5, function () { mm.saw++; K.say(mm, 'see' + q[0]); }); });
          }
          return mm.saw >= 3 && mm.said.ring2 && !T.busy(0);
        } },

      { id: 'plan', text: 'Choose how, and who comes', film: ['mara'], at: null, checkpoint: true,
        enter: function (mm) { out(mm); T.hush(); K.fade(function () { K.be('jonah', K.spot('park.table', 'bryantPark', 0, 6)); K.person(mm, 'mara', K.spot('park.chair', 'bryantPark', 1.4, 6)); K.lock(true); K.say(mm, 'plan', { do: DO, then: function () { K.say(mm, 'friend', { do: DO, then: function () { mm.set = true; } }); } }); }); },
        check: function (mm) { if (!mm.set) return false; K.lock(false); flags(mm); return true; } },

      { id: 'smash', plan: 'loud', text: 'Garbage collection', sub: 'Through the front. Speed helps.', at: function () { return sp('window', 0, 4); }, checkpoint: true,
        enter: function (mm) { out(mm); K.patrol(false); if (RP.Clock) RP.Clock.set(HOUR.loud); var v = K.car(mm, 'truck', 'rubbishTruck', K.curb('bryantPark'), RIDE.loud[2]); K.put(v, K.curb('bryantPark')); K.be('jonah'); K.sit(v); T.as.mara = v; },
        check: function (mm, dt) { var s = K.curb(sp('window', 0, 4)); if (K.speed() > 3) K.fill(mm, dt, 9, mm.said.smash1 ? 'smash2' : 'smash1'); if (K.to(s) > 11) return false; K.say(mm, 'loudin'); K.patrol(true); RP.emit('broke', { kind: 'shopfront', pos: sp('window', 0, 4), by: mm.cars.truck }); K.halt(mm.cars.truck); return true; },
        fail: function (mm) { return mm.cars.truck.dead ? 'Collection day is cancelled' : null; } },
      { id: 'count', plan: 'clever', text: 'Let Dov inspect', at: null, checkpoint: true,
        enter: function (mm) { out(mm); mm.extra = 0; K.fade(function () { if (RP.Clock) RP.Clock.set(HOUR.clever); K.be('jonah', sp('counter', 6, 5)); K.lock(true); K.person(mm, 'mara', sp('counter2', 5, 6)); K.person(mm, 'dov', sp('counter3', 7, 5.4)); K.face(K.person(mm, 'pike', sp('pike', 8, 6))); K.say(mm, 'cleverin', { do: DO, then: function () { mm.done = true; } }); }); },
        check: function (mm) { if (!mm.done) return false; K.lock(false); return true; } },
      { id: 'ceiling', plan: 'quiet', text: 'Go down through the ceiling', at: function () { return sp('workshop', 10, 7); }, checkpoint: true,
        enter: function (mm) { out(mm); if (RP.Clock) RP.Clock.set(HOUR.quiet); K.be('mara', sp('stairtop', 2, 7)); T.as.jonah = null; delete T.as.jonah; K.say(mm, 'quietin'); K.use(mm, 'cut', sp('workshop', 10, 7), 'Lift the boards', 3.5, function () { mm.hole = true; RP.emit('broke', { kind: 'floor', pos: sp('workshop', 10, 7), by: null }); }); },
        check: function (mm) { return mm.hole && mm.said.quietin; } },

      { id: 'grab', text: 'Take what you can. Leave when you like', sub: 'The loan is $58,000. The back of the shop is worth the most.', at: function () { return sp('door', 0, 5); }, checkpoint: true,
        enter: function (mm) {
          out(mm); T.hush(); mm.take = 0; mm.n = 0; mm.gone = false; mm.caseless = 0; mm.time = mm.full = TIME[mm.plan] + (mm.friend === 'fenn' ? 25 : 0) + mm.extra; mm.pikeAt = mm.full * 0.75; if (mm.retry && RP.Clock) RP.Clock.set(HOUR[mm.plan]); K.be('mara', sp('in', 1, 5)); ride(mm); if (mm.retry || mm.plan !== 'loud') K.put(ride(mm), front()); T.as.jonah = ride(mm);
          if (mm.friend === 'dov' || mm.plan === 'clever') K.person(mm, 'dov', sp('dov', 2, 7));
          CASES.forEach(function (c) { K.use(mm, 'case' + c[0], sp('case.' + c[0], c[3], 6), 'Open the case', c[2], function () {
            if (!c[4]) { if (mm.friend === 'dov') { K.bark('fake'); return; } mm.take += Math.round(c[1] * 0.4); } else mm.take += Math.round(c[1] * (mm.friend === 'dov' ? 1.35 : 1)); mm.n++; RP.emit('take', mm.take);
            if (mm.n === 1) K.bark('first'); if (mm.take >= LOAN && !mm.rich) { mm.rich = true; K.bark('enough'); } else if (mm.take > LOAN * 1.35) K.bark('more');
          }, c[0] === 'h' ? function () { return !!mm.freed; } : undefined); });
          K.use(mm, 'leave', sp('door', 0, 5), 'Go', 0, function () { mm.gone = true; }, function () { return mm.n > 0; });
        },
        check: function (mm, dt) {
          vault(mm); mm.time -= dt; K.meter('$' + mm.take.toLocaleString('en-US'), Math.max(0, mm.time / mm.full), mm.time < 15);
          if (mm.time < mm.pikeAt && !mm.pikeUp) { mm.pikeUp = true; K.say(mm, 'pike', { do: DO }); }
          if (mm.freeing && !mm.freed && !mm.vault) { mm.vault = true; K.person(mm, 'pike', sp('inside', 21, 7)); K.use(mm, 'vault', sp('vault', 19, 7), 'Open the vault', 4, function () { mm.freed = true; vault(mm); wide(); T.set('freed'); mm.take += 15000; K.say(mm, 'opened'); }); }
          if (mm.time < 14) K.bark('late'); if (mm.time <= 0 && !mm.loud2) { mm.loud2 = true; K.wanted({ level: 2, clothes: 'coat' }); for (var i = 0; i < 2; i++) K.guard(mm, 'cop' + i, sp('street' + i, -6 + i * 12, 3)); }
          return mm.gone;
        } },

      { id: 'out', text: 'Get clear', at: null, checkpoint: true,
        enter: function (mm) {
          CASES.forEach(function (c) { K.unuse(mm, 'case' + c[0]); }); K.unuse(mm, 'leave'); K.unuse(mm, 'vault'); K.meter(null); out(mm); T.hush(); var v = ride(mm); if (mm.retry) { if (RP.Clock) RP.Clock.set(HOUR[mm.plan]); K.put(v, front()); mm.take = mm.take || LOAN; } K.be('jonah'); K.sit(v); T.as.mara = v; v.car = v; if (mm.plan === 'clever' || mm.friend === 'dov') T.as.dov = v; K.say(mm, 'out');
          var car = { kind: mm.cars.odells ? 'coupe' : mm.plan === 'loud' ? 'truck' : 'van', color: '#808080' }, lv = mm.plan === 'loud' ? 2 : mm.loud2 ? 2 : mm.plan === 'clever' && !mm.freed ? 1 : 0; if (lv) K.wanted({ level: lv, car: car }); mm.clear = 0;
        },
        check: function (mm, dt) { if (mm.said.out && K.heat() === 0) K.fill(mm, dt, 14, mm.said.road ? 'road2' : 'road'); mm.clear = K.heat() === 0 && K.to(J) > CLEAR && K.car0() ? mm.clear + dt : 0; return mm.clear > 1.5 && !T.busy(1); } },

      { id: 'steps', sights: false, text: '', at: null, checkpoint: true,
        enter: function (mm) {
          out(mm); mm.ate = false; if (mm.retry) mm.take = mm.take || LOAN; T.hush(); K.halt(K.car0());
          mm.set = 0; K.fade(function () { if (K.now !== mm) return; delete T.as.mara; delete T.as.dov; if (RP.Clock) RP.Clock.set(12.8); K.be('jonah', step(333.8)); K.lock(true); mm.set = 1; });
        },
        check: function (mm) {
          if (!mm.set || K.going) return false; var p = RP.G.player, o = mm.men.officer;
          if (mm.set === 1) {                                                          // (only once the steps are there: the cut can take a while)
            mm.set = 2; K.sitting(mm, 'mara', step(332.6)); K.person(mm, 'officer', { x: 546.9, y: 1.7, z: 328.8, yaw: 0 }); p.yaw = Math.PI / 2; if (p.actor && p.actor.act) p.actor.act('sit', { fade: 0 });
            if (RP.Cam) { RP.Cam.yaw = -Math.PI / 2 + 0.5; RP.Cam.pitch = -0.06; }      // (from the sidewalk: the two of them, the lion, the columns)
            K.say(mm, 'steps', { do: DO, then: function () { K.say(mm, 'officer', { do: DO, then: function () { mm.ate = true; } }); } });
          }
          p.pos.y = step(0).y; p.pos.x = step(0).x; if (o && !(o.path && o.path.length)) K.face(o, step(333.4)); if (!mm.ate) return false; if (p.actor && p.actor.act) p.actor.act(null, { fade: 0 }); K.lock(false); return true;
        } },

      { id: 'end', text: '', film: ['odell', 'mara', 'nell'],
        enter: function (mm) { out(mm); K.room('garage', function () { var v = K.car0(); if (v) K.halt(v); K.be('jonah', K.spot('garage.bench', 'garage', 0, 5)); ['mara', 'odell', 'nell'].forEach(function (n, i) { K.face(K.person(mm, n, K.spot('garage.' + n, 'garage', 1.5 + i, 6))); }); K.say(mm, 'end', { then: function () { mm.over = true; T.save('loanback'); if (mm.freed) T.save('pikefree'); } }); }); },
        check: function (mm) { return mm.over; } }
    ],
    reward: function (mm) { return Math.max(5000, mm.take); },
    medals: [
      { id: 'sixty', text: 'Sixty seconds: in and out inside a minute', test: function (mm) { return mm.full - mm.time <= 60 && mm.take > 0; } },
      { id: 'gentle', text: 'Gentle: no weapon drawn', test: function (mm) { return !mm.gun; } },
      { id: 'peak', text: "Pike's peak: let him out, and got paid", test: function (mm) { return !!mm.freed; } },
      { id: 'glass', text: 'Told the glass from the diamonds', test: function (mm) { return mm.stone === 1; } }
    ]
  });
  RP.on('shot', function (by) { var mm = K.now; if (mm && mm.id === 'forty-seven' && by === RP.G.player) mm.gun = true; });
})();
