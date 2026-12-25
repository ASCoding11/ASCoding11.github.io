/*
 * 7. Keep It Running (BIBLE.md): wait outside a bank, drive away from it hard, then learn that the Patrol only looks for what it was told:
 * the car, the suit, two men. Take those away and walk past them.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, B = 'stockExchange', UNDER = { x: 1959, z: 5059 }, DOWN = -0.88, MARKET = { x: 1452, z: 5751 }, BLUE = '#5b8fc2', WHITE = '#d9d8d0', WALK = 2.7, LEAD = 170;    // m the pickup stands from trouble before you may swap
  // lunchtime at the fish hall: who is eating, who is cooking, who can't decide (x, z and yaw in the room's own space)
  var EATERS = ['nym13', 'nyf12', 'nym24', 'nyf05', 'nym16', 'nyf10'], SEATS = [[7.2, 9.7, 1.57], [7.2, 11.5, 1.57], [10.72, 9.4, -1.57], [10.72, 10.3, -1.57], [10.72, 11.7, -1.57]];
  function lunch(mm) {
    var r = RP.Rooms && RP.Rooms.ready && RP.Rooms.ready('seaport') && RP.Rooms.all.seaport; if (!r || mm.lunch) return; mm.lunch = true;
    SEATS.forEach(function (s, i) { var a = r.at(s[0], 0, s[1]); K.sitting(mm, 'eater' + i, { x: a.x, y: a.y, z: a.z, yaw: r.yaw + s[2], room: 'seaport' }, EATERS[i]); });
    K.person(mm, 'monger', K.spot('seaport.clerk'), 'nym10'); K.person(mm, 'cook', K.spot('seaport.chef'), 'nym21'); K.person(mm, 'picky', K.spot('seaport.fruit'), EATERS[5]);
  }
  function car(mm) { return K.car(mm, 'first', 'hatch', K.curb(B), BLUE); }
  function dov(mm, v) { K.gone(mm, 'dov'); T.as.dov = v; v.car = v; }
  function clean(mm) { return mm.jacket && !mm.ran; }

  K.mission({
    id: 'keep-it-running', num: 7, title: 'Keep It Running', kind: 'story', who: 'jonah', giver: 'nell', at: B, needs: ['golden-gull'], pay: 1800,
    people: ['dov', 'patrol'], later: EATERS.concat('nym10', 'nym21'),
    blurb: "Nell's cousin Dov is an accountant at Hale's bank. He is giving notice at noon. He has asked for a car with the engine on.",
    setup: function (mm) { K.be('jonah'); mm.hp = 100; mm.ran = false; },
    steps: [
      { id: 'wait', text: 'Wait outside with the engine running', at: function () { var c = K.curb(B); return { x: c.x, z: c.z, r: 9 }; },
        enter: function (mm) { if (RP.Clock) RP.Clock.set(11.9); K.sit(car(mm)); mm.sat = 0; mm.block = false; K.say(mm, 'open'); },
        check: function (mm, dt) {
          var by = K.near(K.curb(B), 14), v = K.car0(); if (!by) { mm.away = true; } if (by && v && K.speed() < 2) mm.sat += dt; mm.stay = mm.stay || 9;
          if (mm.sat > 5 && mm.said.open && !mm.met) { mm.met = true; var c = K.curb(B); K.face(K.person(mm, 'officer', { x: c.x + Math.cos(c.yaw) * 2.2, z: c.z - Math.sin(c.yaw) * 2.2 }, 'officer')); mm.away = false; K.say(mm, 'officer', { do: { block: function () { mm.block = true; mm.away = false; } } }); }
          if (mm.block && mm.away && by && K.speed() < 2) { mm.block = false; } if (!mm.said.officer || mm.block || !by) return false;
          mm.stay -= dt; if (mm.stay < 0 && !mm.bang) { mm.bang = true; K.say(mm, 'chair', { do: { smash: function () { RP.emit('broke', { kind: 'glass', pos: K.at(B), by: null }); RP.emit('thing', 'chair', K.spot('bank.chair', B, 4, 6)); K.person(mm, 'dov', K.spot('bank.door', B, 1, 6)); } } }); }
          return !!mm.said.chair;
        },
        fail: function (mm) { return mm.cars.first.dead ? 'It is not running any more' : null; } },

      { id: 'run', text: 'Get Dov away from here', sub: 'City Patrol and Bastion both know this car.', at: function () { var c = K.curb(UNDER, DOWN); return { x: c.x, z: c.z, r: 10 }; }, checkpoint: true,
        enter: function (mm) {
          var v = car(mm); if (mm.retry) { K.put(v, K.curb(B)); K.sit(v); } mm.sat = 0; K.gone(mm, 'officer'); mm.t0 = mm.t; mm.chair = false; T.set('chair', false);
          K.use(mm, 'chair', K.spot('bank.chair', B, 4, 6), 'Save the chair', 0.8, function () { mm.chair = true; T.set('chair'); RP.emit('thing', 'chair', null); });
          K.patrol(false); mm.start = 7 + 8 * K.tries();   // (the officer has to get back to his car first)
          [0, 1].forEach(function (i) { var c = K.curb({ x: K.at(B).x - 90 - i * 40, z: K.at(B).z - 60 }); K.drive(mm, K.car(mm, 'bastion' + i, 'bastionTruck', c, '#8d9094'), { to: function () { return RP.G.player; }, near: 6, speed: 14 + i, wild: 0.5 }); });
        },
        check: function (mm, dt) {
          if (mm.start > 0 && (mm.start -= dt) <= 0) { K.patrol(true); K.wanted({ level: K.tries() ? 1 : 2, easy: true, car: { kind: 'hatch', color: BLUE }, clothes: 'suit' }, true); } var v = mm.cars.first, u = K.car0(); mm.hp = Math.min(mm.hp, v.hp == null ? 100 : v.hp / (v.maxHp || 100) * 100); if (!u) return false;
          if (!mm.said.intheback) { dov(mm, u); K.once(mm, 'intheback'); } else { T.as.dov = u; K.once(mm, 'crimes'); if (mm.said.crimes && K.speed() > 3) K.fill(mm, dt, 10, mm.said.crimes2 ? 'crimes3' : 'crimes2'); }
          if (K.heat() > 0 && K.seen() && K.to(K.curb(UNDER, DOWN)) < 130 && !mm.said.notyet) { T.hush(); K.say(mm, 'notyet', { prio: 2 }); K.tip('They can still see you. Lose them first'); }   // (whoever stops with them behind him is arrested: said before he brakes)
          if (K.to(K.curb(UNDER, DOWN)) > 14) return false; var far = 999; ['bastion0', 'bastion1'].forEach(function (k) { var b = mm.cars[k]; if (b && !b.dead) far = Math.min(far, K.off(b)); });
          if (K.speed() > 3) { mm.hid = 0; return false; } if (!K.seen() && far > LEAD) return true;
          mm.hid = K.seen() ? 0 : (mm.hid || 0) + dt; if (mm.hid > 8) return true; if (!mm.told) { mm.told = true; K.tip('They can still see you. Lose them first'); } return false;
        },
        fail: function (mm) { return mm.cars.first.dead ? 'Nell is going to want that car back' : null; } },

      { id: 'change', text: 'Become somebody else', sub: 'Jacket off, then into the white pickup.', at: function () { var v = K.now.said.swap && K.now.cars.pickup; return v ? { x: v.pos.x, z: v.pos.z, r: 3 } : null; }, checkpoint: true,
        enter: function (mm) {
          K.unuse(mm, 'chair'); K.tip('City Patrol looks for what it was told, and nothing else'); ['bastion0', 'bastion1'].forEach(function (k) { if (mm.cars[k]) { K.halt(mm.cars[k]); if (K.off(mm.cars[k]) > 60) { RP.Vehicles.remove(mm.cars[k]); delete mm.cars[k]; } } }); var c = K.curb(UNDER, DOWN);
          if (mm.retry) K.be('jonah', { x: c.x + 2, z: c.z }); var p = K.car(mm, 'pickup', 'pickup', { x: c.x + Math.sin(c.yaw) * 10, z: c.z + Math.cos(c.yaw) * 10, yaw: c.yaw }, WHITE); K.person(mm, 'dov', { x: c.x + Math.cos(c.yaw) * 3, z: c.z - Math.sin(c.yaw) * 3 }); T.hush();
          K.say(mm, 'swap', { do: { jacket: function () { mm.jacket = true; K.forget('clothes'); RP.emit('dress', 'shirt', 'dov'); }, tie: function () { mm.tie = true; RP.emit('dress', 'open', 'dov'); } } }); mm.pick = p;
        },
        check: function (mm) { if (!mm.said.swap || !K.in(mm.cars.pickup)) return false; K.forget('car'); dov(mm, mm.cars.pickup); return true; },
        fail: function (mm) { return mm.cars.pickup.dead ? 'The dullest car in New York, and it is on fire' : null; } },

      { id: 'dull', text: 'Drive to the Seaport. Dully', at: function () { var c = K.curb(MARKET); return { x: c.x, z: c.z, r: 9 }; }, checkpoint: true,
        enter: function (mm) { var c = K.curb(UNDER, DOWN), v = K.car(mm, 'pickup', 'pickup', c, WHITE); if (mm.retry) { mm.jacket = true; K.sit(v); dov(mm, v); } K.say(mm, 'quietride'); if (RP.Chars && RP.Chars.need) RP.Chars.need.apply(RP.Chars, EATERS.concat('nym10', 'nym21')).catch(function () {}); },
        check: function (mm, dt) { if (mm.said.quietride && K.speed() > 3) K.fill(mm, dt, 20, 'quietride2'); return K.near(K.curb(MARKET), 10) && K.speed() < 3 && !T.busy(1); } },

      { id: 'past', text: 'Walk past them to the benches', sub: 'Walk. You like fish.', at: function () { var s = K.spot('seaport.bench', MARKET, 46, 7); return { x: s.x, z: s.z, r: 4 }; }, checkpoint: true,
        enter: function (mm) {
          if (mm.retry) { mm.jacket = true; } K.be('jonah', K.spot('seaport.gate', MARKET, 0, 6)); mm.ran = mm.seen2 = mm.lunch = false; var d = K.person(mm, 'dov', K.spot('seaport.gate2', MARKET, -1.4, 7)); mm.dov = d; if (d) d.follow = true;
          K.face(K.person(mm, 'officer', K.spot('seaport.stall', MARKET, 22, 9), 'officer')); K.person(mm, 'officer2', K.spot('seaport.stall2', MARKET, 23.5, 9), 'officer'); K.say(mm, 'walk');
        },
        check: function (mm, dt) {
          lunch(mm);
          var p = RP.G.player, d = mm.men.dov, o = mm.men.officer; if (d) { var dx = p.pos.x - d.pos.x, dz = p.pos.z - d.pos.z, r = Math.hypot(dx, dz); if (r > 1.6 && !(d.go && d.go(p.pos))) { var s = Math.min(3.4, r - 1.4) * dt; d.pos.x += dx / r * s; d.pos.z += dz / r * s; d.yaw = Math.atan2(dx, dz); } }
          var far = o ? Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) : 99; if (far < 14 && mm.said.walk) K.once(mm, 'hum');
          if (!mm.ran && far < 13 && K.speed() > WALK && !K.car0()) { mm.ran = true; T.hush(); K.say(mm, 'spotted'); K.wanted({ level: 1, clothes: 'shirt' }); }
          return K.near(K.spot('seaport.bench', MARKET, 46, 7), 5) && !T.busy(1) && K.calm();
        } },

      { id: 'end', text: '', film: ['dov'], enter: function (mm) { K.gone(mm, 'officer'); K.gone(mm, 'officer2'); var a = K.spot('seaport.bench', MARKET, 46, 7); if (mm.retry) K.be('jonah', a); K.face(K.person(mm, 'dov', K.spot('seaport.bench2', MARKET, 47.5, 7))); K.say(mm, 'end', { then: function () { mm.over = true; T.save('dov'); } }); }, check: function (mm) { return mm.over; } }
    ],
    medals: [
      { id: 'nobody', text: 'Nobody we know: past the officers with nothing left to know you by', test: function (mm) { return clean(mm); } },
      { id: 'owner', text: 'One owner: the first car not even scratched', test: function (mm) { return mm.hp >= 97; } },
      { id: 'severance', text: "Severance: you went back for Dov's chair", test: function (mm) { return !!mm.chair; } }
    ]
  });
  RP.on('crash', function () { var mm = K.now; if (mm && mm.id === 'keep-it-running' && mm.said.intheback) K.bark('ouch'); });
})();
