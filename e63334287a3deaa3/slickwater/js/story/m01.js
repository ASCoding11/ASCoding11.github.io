/* 1. Borrowed Time (BIBLE.md, part 4 and mission 1): out of the tow pound in Walter's car, away from two kinds of trouble, then the way Walter wrote down for his own funeral: Broadway, City Hall, Trinity, the Seaport, and home under the shut bridge. */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, DUST = '#77756f', GREEN = '#1f3d2e';
  var CAR = { x: 2693.7, z: 4605.7, yaw: -2.509 }, GATE = { x: 2664.2, z: 4565.4, yaw: -2.509, r: 8 }, PETE = { x: 2688.5, z: 4604, yaw: 1.23 }, WASH = 'carWash';
  function lady(mm) { var v = K.car(mm, 'duchess', 'duchess', CAR, mm.washed ? GREEN : DUST); v.tough = 0.9; return v; }   // (the first drive of the game: nobody should lose it to a taxi)
  function wreck(mm) { var d = mm.cars.duchess; return d && d.dead ? "You wrecked your father's hearse" : mm.left > 40 ? 'You left the Duchess behind' : null; }
  // away from her for long: she's not a bicycle
  function mind(mm, dt) { var d = mm.cars.duchess; if (!d || K.in(d) || K.off(d) < 45) { mm.left = 0; return; } mm.left = (mm.left || 0) + dt; if (mm.left > 6) K.bark('away'); }
  // a retry puts you back in her, whole, where the step begins
  function back(mm, at) { mm.left = 0; if (!mm.retry) return; var d = lady(mm); K.put(d, K.curb(at)); K.paint(d, mm.washed ? GREEN : DUST); K.sit(d); }

  // the way he wrote down, a goal at a time (Broadway only goes downtown, and South Street brings you back)
  var HALL = { x: 813, z: 5215, r: 16 }, TRINITY = { x: 776, z: 5925, r: 16 }, SOUTH = { x: 1470, z: 5768, r: 16 }, SLIP = { x: 1970, z: 5043, r: 16 };
  var hoots = 0; RP.on('horn', function () { hoots++; });
  function leg(o) {
    return { id: o.id, text: o.text, sub: o.sub, at: function () { return K.at(o.at); }, checkpoint: true,
      enter: function (mm) { if (mm.retry) mm.washed = mm.toured = true; back(mm, o.from); mm.chat = mm.t + 3; mm.still = 0; hoots = 0; K.patrol(false); if (o.enter) o.enter(mm); },     // (they have lost her: from here on it's a drive with your father's list, and a dent in a taxi doesn't end it)
      check: function (mm, dt) { mind(mm, dt); if (K.in(mm.cars.duchess) && K.heat() === 0 && mm.t > mm.chat) o.talk(mm, dt); return o.done ? o.done(mm, dt) : K.in(mm.cars.duchess) && K.near(o.at, 24); }, fail: wreck };
  }

  K.mission({
    id: 'borrowed-time', num: 1, title: 'Borrowed Time', kind: 'story', who: 'jonah', giver: 'odell', at: 'pier36', needs: [], pay: 400,
    people: ['nell', 'nym22', 'odell'],
    blurb: "It is Walter's funeral, and he wanted one last ride in his own car. His car is in the tow pound.",
    setup: function (mm) { mm.dirt = 0; mm.touched = false; lady(mm); K.person(mm, 'pete', PETE, 'guard', { calm: false }); },
    steps: [
      { id: 'out', text: 'Get the Duchess out of the pound', sub: { keys: 'Go! The gate is closing: go through it, or through the fence.', pad: 'Right trigger to go. The gate is closing: go through it, or through the fence.', touch: 'Hold Go. The gate is closing: go through it, or through the fence.' }, at: GATE,
        enter: function (mm) {
          K.sit(lady(mm)); K.lock(true); mm.free = false; var go = function () { if (mm.free) return; mm.free = true; mm.t0 = mm.t; K.lock(false); K.bark('gate'); }; mm.go = go;
          K.say(mm, 'open', { do: { go: go, show: function () { mm.shown = true; RP.emit('scene', 'show'); }, catch: function () { RP.emit('scene', 'engine'); } }, then: go });
        },
        check: function (mm) { if (!mm.free && mm.shown && RP.In && RP.In.move && RP.In.move.y > 0.5) { T.hush(); mm.go(); } return mm.free && (K.to(CAR) > 60 || K.near(GATE, 8)); } },

      { id: 'truck', text: 'Lose the Bastion truck', sub: 'It is heavy and slow. Any sharp corner beats it.', at: function () { return K.at(WASH); }, checkpoint: true,   // (the way to the wash from here on: outside the gate a new player sees only pavement)
        enter: function (mm) {
          back(mm, GATE); mm.truckT = 0; var t = K.car(mm, 'truck', 'bastionTruck', { x: 2685.6, z: 4591.8, yaw: -2.509 }, '#8d9094'); K.drive(mm, t, { to: function () { return RP.G.player; }, near: 9, speed: 17, wild: 0.35 }); K.say(mm, 'truck');
        },
        check: function (mm, dt) {
          var t = mm.cars.truck; mind(mm, dt); mm.truckT += dt; if (mm.truckT > 12) K.bark('ram'); mm.farT = K.off(t) > 110 ? (mm.farT || 0) + dt : 0;
          if (!mm.shook && (t.dead || mm.farT > 2.5 || mm.truckT > 75)) { mm.shook = true; K.halt(t); T.hush(); K.say(mm, 'truckdone'); } return !!mm.said.truckdone;       // (after 75 s Pete manages it by himself)
        }, fail: wreck },

      { id: 'patrol', text: 'Get away from City Patrol', sub: 'They are looking for a gray coupe. Get out of sight, or wash her on Allen Street.', at: null, checkpoint: true,
        enter: function (mm) {
          back(mm, GATE); mm.washing = false; mm.hint = mm.t + 40; K.wanted({ level: 1, easy: true, car: { kind: 'coupe', color: DUST } }); K.say(mm, 'patrol'); K.mark(mm, 'wash', WASH, 'Car wash', 'wash');
        },
        check: function (mm, dt) {
          mind(mm, dt); var d = mm.cars.duchess; if (K.seen()) { mm.touched = true; K.bark('seen'); } if (mm.t > mm.hint) { mm.hint = mm.t + 35; K.bark('nag'); }
          if (!mm.washed && !mm.washing && K.in(d) && K.near(WASH, 7) && K.speed() < 5) {
            mm.washing = true; K.lock(true); K.say(mm, 'wash', { do: { wash: function () { mm.washed = true; K.paint(d, GREEN); K.forget('car'); RP.emit('scene', 'wash'); } }, then: function () { mm.washing = false; K.lock(false); } });
          }
          if (mm.washing || K.heat() > 0) return false; K.unmark(mm, 'wash'); if (!mm.washed) K.say(mm, 'lost'); return true;
        }, fail: wreck },

      leg({ id: 'hall', sights: false, text: 'Drive the way Walter wrote down', sub: { keys: 'First down Broadway, past City Hall. It says to honk: H.', pad: 'First down Broadway, past City Hall. It says to honk.', touch: 'First down Broadway, past City Hall. It says to honk.' }, at: HALL, from: WASH,
        talk: function (mm, dt) { K.once(mm, 'plan'); K.fill(mm, dt, 9, mm.said.ticket ? 'hands' : mm.said.clock ? 'ticket' : mm.said.taxi ? 'clock' : mm.said.napkins ? 'taxi' : mm.said.streets ? 'napkins' : 'streets'); },
        done: function (mm, dt) {
          var d = mm.cars.duchess; if (!K.in(d)) return false; if (K.near(HALL, 130) && hoots) mm.hooted = true; if (!K.near(HALL, 26) && !(mm.by && !K.near(HALL, 60))) return false; mm.by = true;
          if (!mm.hooted && K.near(HALL, 60)) { if (!mm.byT) K.tip('Honk. It is on his list'); mm.byT = (mm.byT || 0) + dt; if (mm.byT < 15) return false; }     // (yours to do, on a phone and a pad as well. Jonah does it only for those who wait, or drive on)
          T.set('hooted', !!mm.hooted); if (!mm.hooted && RP.Audio) RP.Audio.horn(d.pos, 0.5, true); T.hush(); K.say(mm, 'hoot'); return true;
        } }),

      leg({ id: 'trinity', text: 'Straight down Broadway', sub: 'Past Trinity Church. Hats off.', at: TRINITY, from: HALL, talk: function (mm, dt) { K.fill(mm, dt, 8, 'broadway'); } }),

      leg({ id: 'south', text: 'Around to the Seaport', sub: 'Bowling Green, then the river.', at: SOUTH, from: TRINITY, talk: function (mm, dt) { K.once(mm, 'church'); K.fill(mm, dt, 7, mm.said.loan ? 'five' : 'loan'); } }),

      leg({ id: 'river', text: 'Up South Street', sub: 'Under the raised road, with the windows down.', at: SLIP, from: SOUTH, talk: function (mm, dt) { K.once(mm, 'fish'); K.fill(mm, dt, 5, 'shut'); } }),

      leg({ id: 'home', text: 'Take the Duchess to the garage', sub: 'It is under the Manhattan Bridge.', at: function () { var g = K.curb('garage'); return { x: g.x, z: g.z, r: 9 }; }, from: SLIP,
        talk: function (mm, dt) { K.once(mm, 'sister'); K.fill(mm, dt, 3, 'last'); },
        done: function (mm) { if (!K.near(K.curb('garage'), 11)) return false; if (K.heat() > 0) { K.bark('heat'); return false; } return K.in(mm.cars.duchess) && K.speed() < 3; } }),

      { id: 'arrive', text: '', checkpoint: true,
        enter: function (mm) {
          if (mm.retry) mm.washed = true; back(mm, 'garage'); K.lock(true); T.hush(); var g = K.curb('garage'), s = Math.sin(g.yaw), c = Math.cos(g.yaw), at = function (f, r) { return { x: g.x + s * f - c * r, y: g.y, z: g.z + c * f + s * r, yaw: g.yaw + Math.PI }; };
          var d = mm.cars.duchess; if (d.hp < 75) T.set('dented'); mm.hp = d.hp; K.person(mm, 'odell', at(4, 3)); K.person(mm, 'nell', at(6, 4.5)); K.person(mm, 'mara', at(8, 2.2));
          for (var i = 0; i < 8; i++) K.person(mm, 'mourner' + i, at(9 + (i >> 2) * 1.3, 3.5 + (i % 4) * 0.9), 'guest');
          K.say(mm, 'arrive', { do: { people: function () { RP.emit('scene', 'arrive'); }, mara: function () { K.face(mm.men.mara); }, tin: function () { RP.emit('scene', 'tin'); } }, then: function () { K.lock(false); mm.over = true; } });
        },
        check: function (mm) { return mm.over; } }
    ],
    medals: [
      { id: 'presentable', text: 'Presentable: the Duchess hardly dented', test: function (mm) { return mm.hp >= 85; } },
      { id: 'late', text: 'Late, but not that late: under 9:00', test: function (mm) { return mm.t < 540; } },
      { id: 'scenic', text: 'Never seen by City Patrol after the first report', test: function (mm) { return !mm.touched; } }
    ]
  });
})();
