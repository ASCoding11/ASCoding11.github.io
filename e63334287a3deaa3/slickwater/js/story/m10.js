/*
 * 10. Dust to Dust (BIBLE.md): cut off a rubbish truck, hold the car level beside it, find one tin in forty, lose Bastion. Then the tape, and nothing on the screen but the road; and what
 * can't be said in a car is said to a wall, in the whispering arch under Grand Central (js/rooms/arch.js). It has four corners. Saves: drove (Marlow helps in 12) or tapelent (she brings it back in 16).
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, GREEN = '#4f7a4a', DARK = '#2f5a45', BARGE = 'chelseaPiers', BESIDE = 9, HOLD = 5;       // m from the truck that counts as beside it; s to hold it there
  var START = { x: 1330, z: 3900 };
  function truck(mm, at) { var t = K.car(mm, 'truck', 'rubbishTruck', at || K.curb(START), GREEN); T.as.crew = t; t.car = t; return t; }
  function roll(mm, t, slow) { K.drive(mm, t, { to: K.curb(BARGE), near: 6, speed: slow ? 7.5 : 8, wild: 0.2 }); }
  function duchess(mm, at) { return K.car(mm, 'duchess', 'coupe', at || K.curb('diner'), DARK); }
  function by(t, f) { return { x: t.pos.x + Math.sin(t.yaw) * f, z: t.pos.z + Math.cos(t.yaw) * f, yaw: t.yaw }; }
  function bastion(mm) { [0, 1].forEach(function (i) { K.drive(mm, K.car(mm, 'b' + i, 'bastionTruck', K.curb(by(mm.cars.duchess, -70 - i * 25), mm.cars.duchess.yaw), '#8d9094'), { to: function () { return mm.cars.duchess; }, near: 6, speed: 14 + i, wild: 0.5 }); }); }
  function barge(mm) { var t = mm.cars.truck, b = K.at(BARGE); return mm.go !== false && Math.hypot(t.pos.x - b.x, t.pos.z - b.z) < 60 ? 'The barge has gone. With him on it' : null; }
  function mood() { return T.flag('crewfed') ? 'crewfed' : T.flag('crewrobbed') ? 'crewrobbed' : 'crewplain'; }

  K.more.arch = { star1: [1.15, 0, 11.1, Math.PI], star3: [0.1, 0, 8.3, 0] };

  K.mission({
    id: 'dust-to-dust', num: 10, title: 'Dust to Dust', kind: 'story', who: 'jonah', giver: 'nell', at: 'diner', needs: ['forty-seven'], pay: 1000,
    people: ['marlow', 'nell'],
    blurb: "Nell's nephew has tidied the diner. He has thrown out the bottles, the old papers and a coffee tin. That coffee tin.",
    setup: function (mm) { K.be('jonah'); mm.wrong = 0; mm.hurt = false; },
    steps: [
      { id: 'chase', text: 'Cut off the garbage truck', sub: 'It has a route to do. You do not.', at: function () { var t = K.now.cars.truck; return t ? { x: t.pos.x, z: t.pos.z, r: 10 } : null; },
        enter: function (mm) { K.face(K.person(mm, 'nell', K.spot('street', 'diner', 2, 4.5))); K.face(K.person(mm, 'mara', K.spot('street2', 'diner', 3.4, 5))); duchess(mm); truck(mm); K.say(mm, 'open', { do: { go: function () { mm.go = true; roll(mm, mm.cars.truck); } } }); },
        check: function (mm, dt) {
          if (!mm.go) return false; var v = K.car0(), t = mm.cars.truck; if (v && !mm.off) { mm.off = true; K.gone(mm, 'mara'); T.as.mara = v; v.car = v; K.say(mm, 'drive'); }
          if (mm.said.drive) K.fill(mm, dt, mm.said.way2 ? 38 : 20, ['way1', 'way2', 'way3', 'way4', 'way5'].filter(function (n) { return !mm.said[n]; })[0] || 'way6'); return !!v && K.off(t) < 16;
        },
        fail: function (mm) { return mm.cars.truck.dead ? 'You hit the truck. With him in it' : barge(mm); } },

      { id: 'level', text: 'Hold the car beside the truck', sub: 'Close, and at its speed. Mara is on the roof.', at: null, checkpoint: true,
        enter: function (mm) {
          if (mm.retry) { var t = truck(mm); K.put(t, K.curb(START)); K.put(duchess(mm), by(t, -14)); K.sit(mm.cars.duchess); } var v = K.car0(); T.as.mara = v; if (v) v.car = v; roll(mm, truck(mm), true); mm.held = 0; T.hush(); K.say(mm, mood());
        },
        check: function (mm, dt) {
          var v = K.car0(), t = mm.cars.truck; if (!v) return false; var d = K.off(t), same = Math.abs(K.speed() - (t.vel ? Math.hypot(t.vel.x, t.vel.z) : Math.abs(t.v || 0))) < 3.2, on = d < BESIDE + (mood() === 'crewfed' ? 2.5 : 0) && same;
          mm.held = Math.max(0, mm.held + (on ? dt : -dt * 0.5)); K.meter('Level', Math.min(1, mm.held / HOLD), !on); if (!on && d < 30 && !T.busy()) K.bark('level');
          if (mm.held >= HOLD && !mm.leapt && !T.busy(2)) { mm.leapt = true; K.meter(null); K.say(mm, 'leap', { prio: 3, do: { leap: function () { RP.emit('leap', 'mara', t); } } }); } return !!mm.said.leap;
        },
        fail: function (mm) { return mm.cars.truck.dead ? 'You hit the truck. With him in it' : barge(mm); } },

      { id: 'tins', text: 'Find him', sub: 'Forty tins. His wore a seat belt.', at: null, checkpoint: true,
        enter: function (mm) {
          var t = truck(mm); if (mm.retry) K.put(t, K.curb(START)); roll(mm, t, true); mm.jonahs = K.car0() || duchess(mm); if (mm.retry) K.put(mm.jonahs, by(t, -14)); K.be('mara', by(t, -2)); K.lock(true); T.as.jonah = null; delete T.as.jonah; mm.round = 0; mm.found = false; mm.press = 0; K.drive(mm, mm.jonahs, { to: function () { return t; }, near: 11, speed: 14, wild: 0.3, trail: true }); look(mm);
        },
        check: function (mm, dt) { var t = mm.cars.truck, p = RP.G.player, b = by(t, -2); p.pos.x = b.x; p.pos.z = b.z; p.pos.y = (t.pos.y || 0) + 1.4; mm.press += dt; if (mm.press > 15) { mm.press = 0; RP.emit('press', t); } K.meter('Press', mm.press / 15, mm.press > 11); if (!mm.found) return false; K.meter(null); return true; } },

      { id: 'off', text: 'Lose Bastion', at: null, checkpoint: true,
        enter: function (mm) {
          K.lock(false); var v = mm.jonahs || duchess(mm); mm.cars.duchess = mm.cars.duchess || v; if (mm.retry) { K.put(v, K.curb(START)); } K.halt(v); K.be('jonah'); K.sit(v); T.as.mara = v; v.car = v; if (mm.cars.truck) roll(mm, mm.cars.truck); K.say(mm, 'back', { then: function () { K.say(mm, 'bastion'); } }); bastion(mm); mm.clear = 0;
        },
        check: function (mm, dt) {
          var near = 999; ['b0', 'b1'].forEach(function (k) { var b = mm.cars[k]; if (b && !b.dead) near = Math.min(near, K.off(b)); }); mm.clear = near > 130 && K.heat() === 0 ? mm.clear + dt : 0;
          if (mm.clear > 2 && mm.said.bastion && !mm.away) { mm.away = true; ['b0', 'b1'].forEach(function (k) { if (mm.cars[k]) K.halt(mm.cars[k]); }); K.say(mm, 'lostthem'); } return !!mm.said.lostthem;
        },
        fail: function (mm) { return mm.cars.duchess && mm.cars.duchess.dead ? "Walter's car. With Walter in it" : null; } },

      // no goal but this, no meter, no police: the road, and him
      { id: 'tape', sights: false, text: 'Listen', sub: 'Nobody is after you. Just drive.', at: null, checkpoint: true,
        enter: function (mm) {
          if (mm.retry) { K.put(duchess(mm), K.curb(START)); K.be('jonah'); K.sit(mm.cars.duchess); } var v = K.car0(); T.as.mara = v; if (v) v.car = v; ['truck', 'b0', 'b1'].forEach(function (k) { var c = mm.cars[k]; if (c && K.off(c) > 60) { K.halt(c); RP.Vehicles.remove(c); delete mm.cars[k]; } });
          K.wantedOff(); RP.emit('tape', true); mm.drove = 0; mm.long = 0;
          K.say(mm, 'tape', { do: { clock: function () { RP.emit('clockwind', K.car0()); } }, then: function () { mm.heard = true; mm.after = mm.t; T.save('tape'); } });
        },
        check: function (mm, dt) { if (K.speed() > 3) mm.drove += dt; mm.long += dt; if (!mm.heard) return false; return mm.t > mm.after + 2.5; } },

      { id: 'under', sights: false, text: 'Take Mara to Grand Central', sub: 'She has something to say, and not in a car', at: function () { return K.curb('arch'); }, checkpoint: true,
        enter: function (mm) { if (mm.retry) { K.put(duchess(mm), K.curb(START)); K.be('jonah'); K.sit(mm.cars.duchess); } var v = K.car0(); T.as.mara = v; if (v) v.car = v; RP.emit('tape', false); K.say(mm, 'where'); },
        check: function (mm, dt) { if (!mm.said.where) return false; if (K.speed() > 3) K.fill(mm, dt, mm.said.under1 ? 17 : 8, ['under1', 'under2', 'under3', 'under4', 'under5'].filter(function (n) { return !mm.said[n]; })[0] || 'under5'); return K.near(K.curb('arch'), 22) && K.speed() < 3 && !T.busy(); },
        fail: function (mm) { return mm.cars.duchess && mm.cars.duchess.dead ? "Walter's car. With Walter in it" : null; } },

      // one corner each, and the wall between them
      { id: 'corner', sights: false, text: 'Go to your corner', sub: 'Across from hers. Nose to the wall', at: function () { var mm = K.now, q; if (!mm || !mm.said.corners || mm.walled) return null; q = K.spot('arch.jonah', 'arch', -4, 6); return { x: q.x, y: q.y, z: q.z, r: 1 }; }, checkpoint: true,
        enter: function (mm) {
          K.patrol(false); mm.inArch = true; mm.over = mm.walled = false;
          K.room('arch', function () {
            var v = K.car0(), at = function (n, f, r) { return K.spot('arch.' + n, 'arch', f, r); }; if (v) K.halt(v); K.be('jonah', at('in', 0, 4)); K.person(mm, 'mara', at('mara', 5, 4)); K.say(mm, 'corners');
            K.use(mm, 'wall', at('jonah', -4, 6), 'Talk to the wall', 0, function () { mm.walled = true; }, function () { return !!mm.said.corners; });
          });
        },
        check: function (mm) { return mm.walled; } },

      { id: 'wall', sights: false, text: '', at: null,
        enter: function (mm) {
          var p = RP.G.player, at = function (n, f, r) { return K.spot('arch.' + n, 'arch', f, r); }, c = at('jonah', -4, 6); p.pos.x = c.x; p.pos.z = c.z; p.yaw = c.yaw || 0; if (RP.Cam && RP.Cam.reset) { RP.Cam.reset(p); RP.Cam.yaw = p.yaw + 0.5; } K.lock(true); T.hush();
          K.say(mm, 'wall', { do: {
            // (one cut: Marlow and Jonah on the star in the middle, Mara still in her corner)
            turn: function () { K.fade(function () {
              if (K.now !== mm) return; var a = at('star1', 1, 7), m; p.pos.x = a.x; p.pos.z = a.z; K.person(mm, 'marlow', at('star3', 3, 8)); m = mm.men.marlow; p.yaw = Math.atan2(m.pos.x - p.pos.x, m.pos.z - p.pos.z);
              ['marlow', 'mara'].forEach(function (k) { K.face(mm.men[k], k === 'mara' ? m.pos : null); }); if (RP.Cam && RP.Cam.reset) { RP.Cam.reset(p); RP.Cam.yaw = p.yaw + 0.42; }
            }); },
            left: function () { K.fade(function () { K.gone(mm, 'marlow'); K.face(mm.men.mara); }); }
          }, then: function () { mm.over = true; } });
        },
        check: function (mm) { if (!mm.over) return false; K.lock(false); K.patrol(true); return true; } }
    ],
    medals: [
      { id: 'recycling', text: 'Recycling: nobody hurt', test: function (mm) { return !mm.hurt; } },
      { id: 'one', text: 'One go: the first tin was him', test: function (mm) { return !mm.wrong; } },
      { id: 'long', text: 'The long way: heard the tape to the end while driving', test: function (mm) { return mm.heard && mm.drove > mm.long * 0.7; } }
    ]
  });
  function look(mm) { if (K.now !== mm || mm.found) return; mm.press = 0; mm.round++; K.say(mm, mm.round % 2 ? 'tins1' : 'tins2', { do: { wrong: function () { mm.wrong++; }, right: function () { mm.right = true; } }, then: function () { if (mm.right) mm.found = true; else look(mm); } }); }
  RP.on('down', function (e, by) { var mm = K.now; if (mm && mm.id === 'dust-to-dust' && by === RP.G.player) mm.hurt = true; });
})();
