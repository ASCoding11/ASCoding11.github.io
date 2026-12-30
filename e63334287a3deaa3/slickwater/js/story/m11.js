/*
 * 11. Last Stop (BIBLE.md): get Fenn out of a closed station. Ask for dark and you get ten seconds of it, then five of very bright. Mara goes in the dark, Jonah
 * hits in the light, and you switch between them. Until there is a room called 'station' it happens in the park above it, at night, with the same lamps.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, H = 'cityHall', DARK = 10, BRIGHT = 5, TRAIN = 15, NEXT = { x: 1010, z: 5480 };       // NEXT: where the tunnel comes up
  var GUARDS = [[11, 5], [19, 8], [27, 5], [36, 8], [44, 5.5]];
  function sp(n, f, r) { return K.spot('station.' + n, H, f, r); }
  // up in the street, on the square east of City Hall: the stairs are the real ones of the open station (js/rooms/station.js comes up there too)
  var UP = { stairs: { x: 1031, y: 0.15, z: 5272, yaw: 3.1 }, grating: { x: 1009, y: 0.15, z: 5284, yaw: 1.6 }, train: { x: 1036, y: 0.15, z: 5280, yaw: 1.6 }, jonah: { x: 1003, y: 0.15, z: 5303, yaw: 0.6 }, top0: { x: 1028, y: 0.15, z: 5278, yaw: -0.9 }, top1: { x: 1035, y: 0.15, z: 5275, yaw: 1.2 } };
  // the lamps: 'on' (ask when you like), 'dark' for ten seconds, 'trip': too bright, and nobody can ask
  function lamps(mm, how) {
    mm.lamp = how; mm.lampT = how === 'dark' ? DARK : how === 'trip' ? BRIGHT : 0; mm.warned = mm.moan = false; K.dark(how === 'dark' ? 0.8 : how === 'trip' ? -0.25 : 0.25); RP.emit('lamps', how);
    for (var k in mm.men) { var g = mm.men[k]; if (!g.ty) continue; if (!g.ty.lit) { g.ty = Object.assign({}, g.ty, { lit: g.ty.sight }); } g.ty.sight = how === 'dark' ? 4 : how === 'trip' ? g.ty.lit * 1.3 : g.ty.lit * 0.75; }
  }
  function ask(mm) {
    K.use(mm, 'dark', function () { return RP.G.player.pos; }, 'Ask Fenn for dark', 0, function () { mm.asked = (mm.asked || 0) + 1; K.bark(K.who() === 'mara' ? 'askm' : 'askj'); lamps(mm, 'dark'); ask(mm); },
      function () { return mm.lamp === 'on'; });
  }
  function tick(mm, dt) {
    if (mm.lamp === 'on') { K.meter(null); return; } mm.lampT -= dt; var d = mm.lamp === 'dark'; K.meter(d ? 'Dark' : 'Bright', Math.max(0, mm.lampT / (d ? DARK : BRIGHT)), !d || mm.lampT < 3);
    if (d && mm.lampT < DARK - 1.6 && !mm.moan) { mm.moan = true; K.bark('gdark'); } if (d && mm.lampT < 2.2 && !mm.warned) { mm.warned = true; K.bark('trips'); } if (mm.lampT <= 0) lamps(mm, d ? 'trip' : 'on');
  }
  function watch(mm) { for (var k in mm.men) { var g = mm.men[k]; if (g.foe && g.alive && !g.ko && g.state === 'combat' && !mm.seen) { mm.seen = true; K.say(mm, 'spotted'); } } }
  function off(mm) { K.dark(0); K.meter(null); K.unuse(mm, 'dark'); ['breaker1', 'breaker2'].forEach(function (b) { K.unuse(mm, b); K.unmark(mm, b); }); mm.lamp = null; }
  function down(mm, way) { if (mm.way) return; mm.way = way; ['grating', 'train', 'stairs'].forEach(function (u) { K.unuse(mm, u); }); T.hush(); K.say(mm, 'by' + (way === 'grating' ? 'grate' : way), { then: function () { mm.in = true; } }); }
  function fenn(mm, at) { return K.person(mm, 'fenn', at); }

  K.mission({
    id: 'last-stop', num: 11, title: 'Last Stop', kind: 'story', who: 'mara', giver: 'fenn', at: 'parkRow', needs: ['dust-to-dust'], pay: 6000,
    people: ['fenn', 'nym15', 'nym20', 'sentry'],
    blurb: "Fenn went to read Hale's meter in the oldest closed station in the city. Bastion went too. Fenn is in a closet.",
    setup: function (mm) { K.be('mara'); mm.seen = false; mm.try = 1; if (RP.Clock) RP.Clock.set(22.5); },
    clear: function () { K.dark(0); },
    steps: [
      { id: 'down', text: 'Get down to the closed station', sub: 'There is more than one way in.', at: function () { return UP.stairs; },
        enter: function (mm) {
          K.person(mm, 'jonah', UP.jonah); K.guard(mm, 'top0', UP.top0); K.guard(mm, 'top1', UP.top1); K.say(mm, 'open', { then: function () { K.say(mm, 'grate'); } });
          K.use(mm, 'stairs', UP.stairs, 'Go down the stairs', 0, function () { down(mm, 'stairs'); }); K.use(mm, 'grating', UP.grating, 'Lift the grating', 2.5, function () { down(mm, 'grating'); });
          K.use(mm, 'train', UP.train, 'Stay on the last train', 1.2, function () { down(mm, 'train'); });
        },
        check: function (mm, dt) { K.along(mm, 'jonah', dt, 2.4); if (!mm.way && mm.said.grate) K.fill(mm, dt, 9, 'round'); watch(mm); return !!mm.in; } },

      { id: 'lights', text: 'Reach the signal cabin', sub: 'Two breakers hold the door, one at each end. Ten seconds of dark, then five of very bright.', at: function () { var m = K.now; return m.pulled >= 2 ? sp('cabin', 52, 7) : null; }, checkpoint: true,
        enter: function (mm) {
          K.fade(function () {
            ['jonah', 'top0', 'top1'].forEach(function (n) { K.gone(mm, n); }); K.be('mara', sp('platform', 2, 6)); T.as.jonah = null; delete T.as.jonah; GUARDS.forEach(function (g, i) { K.guard(mm, 'p' + i, sp('guard' + i, g[0], g[1])); }); lamps(mm, 'on'); ask(mm); mm.pulled = 0;
            [['breaker1', 47, -8], ['breaker2', 9, -9]].forEach(function (b, i) { var at = sp(b[0], b[1], b[2]); K.mark(mm, b[0], at, 'Breaker'); K.use(mm, b[0], at, 'Pull the breaker', 3, function () { K.unmark(mm, b[0]); mm.pulled++; K.say(mm, 'pull' + mm.pulled); }); });
          }); K.both(mm, true); K.say(mm, 'lamps');
        },
        check: function (mm, dt) { if (!mm.lamp) return false; tick(mm, dt); watch(mm); if (K.near(sp('table', 40, 6), 5)) K.once(mm, 'table'); return mm.pulled >= 2 && K.near(sp('cabin', 52, 7), 3) && !T.busy(2); } },

      { id: 'cabin', text: 'Tell Fenn the password', at: null, checkpoint: true,
        enter: function (mm) { off(mm); K.both(mm, false); K.lock(true); T.hush(); K.dark(0.25); if (mm.retry) K.be('mara', sp('cabin', 52, 7)); var o = { do: { opened: function () { mm.open = true; } } }; (function again(n) { K.say(mm, 'door' + n, { do: o.do, then: function () { if (K.now === mm) { if (mm.open || n >= 3) mm.open = mm.out = true; else { mm.try = n + 1; again(n + 1); } } } }); })(1); },
        check: function (mm) { if (!mm.out || T.busy(2)) return false; K.lock(false); return true; } },

      { id: 'train', text: 'Get across before the train', at: function () { return sp('far', 56, -9); }, checkpoint: true,
        enter: function (mm) { K.lock(false); K.dark(0.25); if (mm.retry) K.be('mara', sp('cabin', 52, 7)); fenn(mm, sp('cabindoor', 54, 7)); K.person(mm, 'stroud', sp('stroud', 20, 6)); K.say(mm, 'train'); mm.train = TRAIN; mm.run = false; },
        check: function (mm, dt) {
          K.along(mm, 'fenn', dt, 2); if (T.run && T.run.key === mm.id + '/train' && !mm.run && mm.t - mm.stepT < 7) return false; mm.run = true; mm.train -= dt; K.meter('Train', Math.max(0, mm.train / TRAIN), mm.train < 5);
          var over = K.near(sp('far', 56, -9), 4); if (!over && mm.train > 0) return false; mm.across = over; K.meter(null); RP.emit('train', sp('far', 56, -5)); return true;
        } },

      { id: 'away', text: 'Follow the tunnel up to the street', at: function () { var r = RP.Rooms && RP.Rooms.all.station, p = RP.G.player.pos; return r && r.has && r.has(p.x, p.z, p.y) ? sp('way', 60, -9) : K.curb(NEXT); }, checkpoint: true,   // (first the mouth of the tunnel, then the street it comes up in)
        enter: function (mm) {
          K.gone(mm, 'stroud'); if (mm.retry) { K.be('mara', sp('far', 56, -9)); mm.across = true; } fenn(mm, sp('far', 54, -9)); K.dark(0); K.say(mm, mm.across ? 'across' : 'late');
          for (var k in mm.men) if (k[0] === 'p') { K.gone(mm, k); } if (!mm.across) [0, 1, 2].forEach(function (i) { var g = K.guard(mm, 'late' + i, sp('late' + i, 40 - i * 2, 4 + i)); if (g && RP.AI.alertGuard && RP.G.player.pos.clone) RP.AI.alertGuard(g, RP.G.player.pos, false); });
        },
        check: function (mm, dt) { K.along(mm, 'fenn', dt, 2); K.fill(mm, dt, 5, mm.said.tunnel1 ? 'tunnel2' : 'tunnel1'); if (!K.near(K.curb(NEXT), 14)) return false; T.hush(); return true; } },   // (what they say about the train belongs in the tunnel: up in the street it is over)

      { id: 'end', text: '', film: ['fenn', 'jonah', 'someone'],
        enter: function (mm) { for (var k in mm.men) if (mm.men[k].foe) K.gone(mm, k); mm.took = mm.t; K.wantedOff(); K.gone(mm, 'fenn'); K.fade(function () {   // (all of them on the pavement, not between the parked cars)
          if (K.now !== mm) return; K.be('mara', K.spot('', NEXT, 0, 2.7)); K.face(K.person(mm, 'fenn', K.spot('', NEXT, 1.7, 2.3))); K.face(K.person(mm, 'jonah', K.spot('', NEXT, 1.4, 3.4))); K.face(K.person(mm, 'someone', K.spot('', NEXT, 3.4, 3), 'guest'));
          K.say(mm, 'end', { then: function () { mm.over = true; T.save('partner'); T.save('tenpast'); } }); }); },
        check: function (mm) { return mm.over; } }
    ],
    medals: [
      { id: 'lamplighter', text: 'Lamplighter: nobody saw a face', test: function (mm) { return !mm.seen; } },
      { id: 'doors', text: 'Mind the doors: came in by train', test: function (mm) { return mm.way === 'train'; } },
      { id: 'rails', text: 'Off the rails: done in under 7 minutes', test: function (mm) { return (mm.took || mm.t) < 420; } }
    ]
  });
})();
