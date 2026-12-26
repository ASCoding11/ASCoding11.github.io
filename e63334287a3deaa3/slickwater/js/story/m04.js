/* 4. Slow Tail (BIBLE.md): the worst tail in New York follows you, and you mustn't lose him. Then four guards on a staircase, and a van. */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk;
  var SPOTS = [{ x: 2095, z: 4365, n: 'Seward Park' }, { x: 1515, z: 4490, n: 'The arch of the Manhattan Bridge' }, { x: 1470, z: 4826, n: 'The gate on Chatham Square' }], ROOF = { x: 1244, z: 4640 }, YARD = 'pier36', VAN = { x: 2712.2, z: 4620.7, yaw: -0.94 };
  var EAR = 34, NEED = 10, LOST = 160;                                         // m from a place Fenn can hear him; s of it; m from you that he's lost you
  function pete(mm) { var v = K.car(mm, 'tail', 'bastionVan', mm.petePos || K.curb({ x: 1985, z: 4440 }), '#8d9094'); K.person(mm, 'pete', { x: v.pos.x, z: v.pos.z }, 'guard'); mm.men.pete.car = v; return v; }
  function follow(mm) { return K.drive(mm, mm.cars.tail, mm.tail = { to: function () { return K.car0() || RP.G.player; }, near: 13, speed: 9.5, wild: 0.2, trail: true }); }

  // turning round in a narrow street takes him half a minute of kerb. If nobody is looking, he has managed it after five seconds
  function turned(mm, dt, v, far) {
    var d = v.driven, c = RP.R && RP.R.camera, near = mm.nose && Math.hypot(v.pos.x - mm.nose.x, v.pos.z - mm.nose.z) < 5;
    if (!d || !d.P || mm.lost || mm.tail.pause > 0 || far < 18 || !near) { mm.nose = { x: v.pos.x, z: v.pos.z }; mm.noseT = 0; return; }
    if ((mm.noseT += dt) < 5) return;
    if (c && c.matrixWorld) { var e = c.matrixWorld.elements; if ((v.pos.x - e[12]) * -e[8] + (v.pos.z - e[14]) * -e[10] > -2) return; }   // (in front of the camera: no tricks)
    var i = Math.min(d.P.length - 4, d.i + 2); if (i < 0) return; var x = d.P[i], z = d.P[i + 1];
    if ((RP.Vehicles.list || []).some(function (o) { return o !== v && Math.hypot(o.pos.x - x, o.pos.z - z) < 6; })) return;
    K.put(v, { x: x, z: z, yaw: Math.atan2(d.P[i + 2] - x, d.P[i + 3] - z) }); mm.nose = null; mm.noseT = 0;
  }

  // the way leads to the ear that is nearest, and stays with it until it has heard enough (nowhere while Pete is lost: he has his own mark)
  function near() {
    var mm = K.now, b = 1e9; if (!mm || !mm.heard || mm.lost) return null; if (mm.ear && mm.heard[mm.ear.i] < NEED) return mm.ear; mm.ear = null;
    SPOTS.forEach(function (s, i) { if (mm.heard[i] >= NEED || K.to(s) >= b) return; b = K.to(s); var c = K.curb(s); mm.ear = { i: i, x: c.x, y: c.y, z: c.z, r: 6 }; }); return mm.ear;
  }

  K.mission({
    id: 'slow-tail', num: 4, title: 'Slow Tail', kind: 'story', who: 'jonah', giver: 'odell', at: 'diner', needs: ['wedding-cake'], pay: 1200,
    people: ['fenn', 'nell', 'nym22', 'sentry'],
    blurb: 'Bastion has put its best man on following you. He is following you at nine miles an hour. Whatever you do, do not lose him.',
    setup: function (mm) { K.be('jonah'); mm.heard = [0, 0, 0]; mm.losses = 0; },
    steps: [
      { id: 'notice', text: 'Get in a car and let the gray van follow you', at: null,
        enter: function (mm) { pete(mm); K.car(mm, 'mine', 'hatch', K.curb('diner'), '#3d6b8f'); K.say(mm, 'open'); },
        check: function (mm) { return !!K.car0() && mm.said.open; } },

      { id: 'tail', text: 'Lead the van past Fenn’s three ears', sub: 'A quarter of a minute near each. Do not lose him. He is not good at this.', at: near, checkpoint: true,
        enter: function (mm) {
          if (mm.retry) { K.sit(K.car(mm, 'mine', 'hatch', K.curb('diner'), '#3d6b8f')); } pete(mm); follow(mm); mm.stall = mm.t + 32; mm.lost = false; K.patrol(false); K.say(mm, 'fenn');   // (you have to stop and wait for Pete: a dent may not end that in handcuffs)
          SPOTS.forEach(function (s, i) { s.curb = K.curb(s); if (mm.heard[i] < NEED) K.mark(mm, 'ear' + i, s.curb, s.n, 'ear'); });
        },
        check: function (mm, dt) {
          var v = mm.cars.tail, far = K.off(v), d; if (!mm.lost) mm.tail.speed = 9.5 + Math.max(0, Math.min(6, (far - 28) * 0.14));   // (he does try)
          mm.men.pete.pos.x = v.pos.x; mm.men.pete.pos.z = v.pos.z;
          if (!mm.lost) {
            if (far > LOST * 0.65) K.bark('losing'); mm.farT = far > LOST ? (mm.farT || 0) + dt : 0;
            if (mm.farT > 4) { mm.lost = true; mm.losses++; K.halt(v); K.say(mm, 'lost'); K.mark(mm, 'pete', function () { return v.pos; }, 'Pete', 'van'); }
          } else if (far < 32) { mm.lost = false; K.unmark(mm, 'pete'); follow(mm); mm.stall = mm.t + 25; K.bark('found'); }
          if (!mm.lost) { if (mm.t > mm.stall && far < 45) { mm.stall = mm.t + 46 + (mm.losses % 3) * 5; mm.tail.pause = 5.5; if (!T.busy(1)) K.say(mm, 'stall'); } else if (!T.busy(0)) K.say(mm, 'pete'); }
          turned(mm, dt, v, far);
          var on = -1; SPOTS.forEach(function (s, i) {
            if (mm.heard[i] >= NEED) return; d = Math.min(Math.hypot(v.pos.x - s.x, v.pos.z - s.z), Math.hypot(v.pos.x - s.curb.x, v.pos.z - s.curb.z)); if (d > EAR || mm.lost) return;   /* (from the mark as well: parked right on it, he stopped behind you half a metre too far off, and nothing ever began) */ on = i; mm.heard[i] += dt;
            if (mm.heard[i] >= NEED) { K.unmark(mm, 'ear' + i); mm.done = (mm.done || 0) + 1; K.say(mm, mm.done > 2 ? 'spot3' : 'near' + i, { prio: 2, then: function () { if (mm.done >= 3) mm.found = true; } }); }
          });
          K.meter(on >= 0 ? 'Listening' : null, on >= 0 ? mm.heard[on] / NEED : 0); return !!mm.found;
        },
        fail: function (mm) { return mm.cars.tail.dead ? "You broke Pete's van. He was so happy" : null; } },

      { id: 'go', text: 'Get to Fenn before Bastion do', sub: 'The corner of Bayard Street', at: { x: ROOF.x, z: ROOF.z, r: 16 }, checkpoint: true,
        enter: function (mm) { K.patrol(true); K.meter(null); T.hush(); K.halt(mm.cars.tail); K.say(mm, 'guns', { do: { gun: function () { mm.gun = true; if (RP.Player && RP.Player.give) RP.Player.give(RP.G.player, 'corsa', 30); } } }); },
        check: function (mm) { return K.near(ROOF, 18) && (mm.gun || mm.said.guns); } },

      { id: 'roof', text: 'Get Fenn off the roof', sub: 'Two guards on the stairs, more further up. The fuse box is by the trash cans.', at: function () { return K.spot('noodle.roof', ROOF, 12, 6); }, checkpoint: true,
        enter: function (mm) {
          if (mm.retry) { K.be('jonah', K.spot('noodle.door', ROOF, -14, 4)); if (RP.Player && RP.Player.give) RP.Player.give(RP.G.player, 'corsa', 30); } mm.shots = mm.shots || 0; mm.fenn = false; K.say(mm, 'stairs');
          mm.more = false; for (var i = 0; i < 2; i++) stair(mm, i); K.tank.on(mm); K.gone(mm, 'fenn'); K.halt(mm.cars.tail); K.gone(mm, 'pete');
          K.use(mm, 'fuse', K.spot('noodle.fuse', ROOF, -9, 5.5), 'Pull the fuses', 1, function () { mm.dark = true; K.once(mm, 'dark'); RP.emit('lights', 'noodle', false); for (var k in mm.men) if (/^stair/.test(k)) mm.men[k].blind = 12; });
          // her chair is warm and she isn't in it: she's in the water tank. And somebody has followed you up the stairs, a long way behind
          var calm = function () { return K.up(mm, 'stair') === 0 || !fighting(mm); };
          K.use(mm, 'desk', K.spot('noodle.roof', ROOF, 12, 5.5), 'Look for Fenn', 0, function () {
            T.hush(); K.wantedOff(); K.patrol(false); K.say(mm, 'empty');       // (nobody looks for you up here: this is their one quiet minute)
            K.mark(mm, 'tank', K.tank.at('ladder'), 'Water tank', 'dot');
            K.use(mm, 'tank', K.tank.at('ladder'), 'Knock on the water tank', 0, function () {
              K.unmark(mm, 'tank'); T.hush(); K.say(mm, 'roof', { do: {
                out: function () { K.face(K.person(mm, 'fenn', K.tank.at('fenn'))); },
                pete: function () { K.face(K.person(mm, 'pete', K.tank.at('pete'), 'guard')); var p = RP.G.player, m = mm.men.pete; p.yaw = Math.atan2(m.pos.x - p.pos.x, m.pos.z - p.pos.z); if (RP.Cam && RP.Cam.reset) { RP.Cam.reset(p); RP.Cam.yaw = p.yaw - 0.4; } },
                gone: function () { K.fade(function () { K.gone(mm, 'pete'); }); }
              }, then: function () { mm.fenn = true; } });
            }, function () { return !!mm.said.empty; });
          }, calm);
        },
        check: function (mm, dt) {
          for (var k in mm.men) { var g = mm.men[k]; if (/^stair/.test(k) && !g.alive && !g.said) { g.said = true; K.bark('hurt'); } if (g.blind > 0) g.blind -= dt; }
          if (!mm.more && !mm.fenn && K.up(mm, 'stair') === 0) { mm.more = true; T.hush(); K.bark('more'); (T.flag('named') ? [2, 3, 4] : [2, 3]).forEach(function (i) { var g = stair(mm, i); if (g && RP.AI.alertGuard) RP.AI.alertGuard(g, RP.G.player.pos, false); }); }   // (two at a time: the others were eating)
          return mm.fenn;
        } },

      { id: 'yard', text: "Take Bastion's big radio van", sub: 'Pier 36. Ram the gate, climb it, or call them up and be Pete.', at: function () { var y = K.at(YARD); return { x: y.x, z: y.z, r: 60 }; }, checkpoint: true,
        enter: function (mm) {
          if (mm.retry) K.sit(K.car(mm, 'mine', 'hatch', K.curb(ROOF), '#3d6b8f')); else if (!K.car0()) K.car(mm, 'mine', 'hatch', K.curb(ROOF), '#3d6b8f');
          K.patrol(true); K.gone(mm, 'fenn'); K.gone(mm, 'pete'); mm.there = false; RP.emit('door', 'yard', false); K.car(mm, 'big', 'bastionVan', VAN, '#e4e6e8'); for (var i = 0; i < 6; i++) K.guard(mm, 'yard' + i, RP.Sets && RP.Sets.spot('pound', 'yard' + i) || VAN, { calm: true });
        },
        check: function (mm, dt) {
          if (!mm.there && K.speed() > 3) K.fill(mm, dt, mm.said.drive ? 24 : 14, mm.said.drive2 ? 'drive3' : mm.said.drive ? 'drive2' : 'drive');
          if (!mm.there && K.near(YARD, 100)) {
            T.hush();
            mm.there = true; K.say(mm, 'yard', { do: { gate: function () { mm.trick = true; RP.emit('door', 'yard', true); for (var k in mm.men) if (/^yard/.test(k)) mm.men[k].passive = true; }, alarm: function () { mm.alarm = true; for (var k in mm.men) if (/^yard/.test(k) && RP.AI.alertGuard) RP.AI.alertGuard(mm.men[k], RP.G.player.pos, false); } } });
          }
          return K.in(mm.cars.big);
        },
        fail: function (mm) { return mm.cars.big.dead ? 'That was the radio' : null; } },

      { id: 'away', text: 'Get the van away from there', at: null, checkpoint: true,
        enter: function (mm) {
          var b = K.car(mm, 'big', 'bastionVan', mm.retry ? K.curb(YARD) : VAN, '#e4e6e8'); if (mm.retry) K.sit(b); T.hush(); K.say(mm, 'away'); mm.awayT = 0;
          if (!mm.trick) [0, 1].forEach(function (i) { K.drive(mm, K.car(mm, 'chase' + i, 'bastionTruck', K.curb({ x: 2657 + i * 12, z: 4555 - i * 11 }), '#8d9094'), { to: function () { return RP.G.player; }, near: 5, speed: 15 + i, wild: 0.5 }); });
        },
        check: function (mm, dt) { var near = Math.min(K.to(YARD) / 2, mm.cars.chase0 && !mm.cars.chase0.dead ? K.off(mm.cars.chase0) : 999, mm.cars.chase1 && !mm.cars.chase1.dead ? K.off(mm.cars.chase1) : 999); mm.awayT = near > 110 ? mm.awayT + dt : 0; return K.in(mm.cars.big) && mm.awayT > 2.5; },
        fail: function (mm) { return mm.cars.big.dead ? 'That was the radio' : null; } },

      { id: 'end', text: '', film: ['fenn', 'nell'],
        enter: function (mm) {
          K.room('diner', function () { var v = mm.cars.big; if (v) K.halt(v); K.be('jonah', K.spot('diner.booth', 'diner', 0, 5)); K.person(mm, 'fenn', K.spot('diner.booth2', 'diner', 1.5, 5)); K.person(mm, 'nell', K.spot('diner.counter', 'diner', 2.5, 4)); K.face(mm.men.fenn); K.face(mm.men.nell); K.say(mm, 'end', { then: function () { mm.over = true; } }); });
        },
        check: function (mm) { return mm.over; } }
    ],
    medals: [
      { id: 'shepherd', text: 'Good shepherd: never lost Pete', test: function (mm) { return !mm.losses; } },
      { id: 'clean', text: 'Hands clean: nobody shot', test: function (mm) { return !mm.shots; } },
      { id: 'number', text: 'Wrong number: got the van by radio', test: function (mm) { return !!mm.trick; } }
    ]
  });
  function stair(mm, i) { if (i > 3) { var a = K.spot('noodle.stair3', ROOF, 11, 6.1); return K.guard(mm, 'stair' + i, { x: a.x + Math.sin(a.yaw || 0) * 1.1, y: a.y, z: a.z + Math.cos(a.yaw || 0) * 1.1, yaw: a.yaw }); } return K.guard(mm, 'stair' + i, K.spot('noodle.stair' + i, ROOF, 2 + i * 3, 4.5 + (i % 2) * 1.6)); }
  function fighting(mm) { for (var k in mm.men) if (/^stair/.test(k) && mm.men[k].alive && mm.men[k].state === 'combat') return true; return false; }
  RP.on('shot', function (by) { var mm = K.now, p = RP.G.player; if (mm && mm.id === 'slow-tail' && p && (!by || by === p || by.who === p.who && by.team === 'player')) mm.shots = (mm.shots || 0) + 1; });
})();
