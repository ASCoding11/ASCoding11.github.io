/*
 * Paste (BIBLE.md 7), after 8. Evidence: one job through the two rooms that have a show in them, the Monarch (js/rooms/monarch.js) and The Cellar (js/rooms/cellar.js).
 * Hale has lent a star a necklace, and is about to have it stolen, with a girl of nineteen to blame. So it has to be stolen before that. The way to it is over the stage, in the
 * middle of the number: when the eight hold their arms up and stand, whoever still moves is the only thing eleven rows can look at. mm.s: the seconds of the number, the room's own.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, G = RP.G, B = 'timesSquare', LONG = 63, STREET = { x: -205.1, y: 0.15, z: 66 }, DOWN = { x: -6.2, y: 0.15, z: 2790.8 };
  var HOLDS = [[14, 16], [26, 28], [38, 40], [54, 60]];                        // (when the eight stand: spot() in js/rooms/monarch.js)
  function room(id) { return RP.Rooms && RP.Rooms.all && RP.Rooms.all[id]; }
  function inside(id) { return !!RP.Rooms && RP.Rooms.here === room(id) && !!RP.Rooms.here; }
  function sp(n, f) { return K.spot('monarch.' + n, B, f || 0, 6); }
  K.more.monarch = { window: [0, 0.95, 27.9, 0] };                              // (in front of the automat's little windows)
  function gem(on) { var r = room('monarch'), q = r && r.parts && r.parts['loot.necklace']; if (q && q.show) q.show(on); }
  function show(mm, dt) {                                                      // the number: it begins as soon as there are eight people to dance it
    var M = RP.Monarch; if (M && room('monarch')) { if (!mm.up) { mm.up = M.t >= 0 || M.begin(); if (mm.up) M.t = 4; return; } mm.s = M.t < 0 ? LONG + 1 : M.t; } else mm.s += dt;
  }
  function onStage() { var r = room('monarch'), p = G.player.pos, q; if (!inside('monarch') || !r.loc) return false; q = r.loc(p.x, p.z); return q.z > 20.5 && q.z < 28.5 && Math.abs(q.x) < 7.6 && p.y - r.points.stage.y > -0.3; }
  function watch(mm, dt) {
    show(mm, dt); var s = mm.s, still = HOLDS.some(function (h) { return s > h[0] + 0.55 && s < h[1]; }), soon = HOLDS.some(function (h) { return s > h[0] - 0.8 && s < h[1]; });
    mm.hold = soon; if (onStage()) { if (soon && !mm.told) { mm.told = true; K.bark('still'); } if (still && K.speed() > 0.7) { mm.sus += dt * 1.1; mm.slip = true; } else mm.sus = Math.max(0, mm.sus - dt * 0.03); }
    K.meter(onStage() || mm.sus > 0.02 ? 'The front rows' : null, Math.min(1, mm.sus), still || mm.sus > 0.6);
  }
  function caught(mm) { return mm.sus >= 1 ? 'Eleven rows are looking at you. Three of them are clapping' : mm.s > LONG ? 'The curtain came down. You were on the wrong side of it' : null; }
  function wheels(mm) { if (!K.car0() && !(mm.cars.ride && !mm.cars.ride.dead && K.off(mm.cars.ride) < 120)) { var c = K.curb(STREET); if (mm.cars.ride) K.put(mm.cars.ride, c); else K.car(mm, 'ride', 'saloon', c, '#3f5a52'); } }
  var SAY = { wear: function () { K.now.end = 'wear'; }, mail: function () { K.now.end = 'mail'; }, keep: function () { K.now.end = 'keep'; } };

  K.mission({ id: 'paste', num: 0, kind: 'side', giver: 'vera', people: ['nym09'], title: 'Paste', at: STREET, needs: ['evidence'], pay: 900,
    blurb: 'The star of the Monarch has a necklace she would like stolen, and one minute a night when nobody is looking at it.',
    medals: [{ id: 'still', text: 'Stage presence: stood still every time', test: function (mm) { return !!mm.had && !mm.slip; } }, { id: 'wear', text: 'Nobody can steal it now', test: function (mm) { return mm.end === 'wear'; } }],
    setup: function (mm) { mm.s = 0; mm.sus = 0; mm.up = mm.slip = mm.told = mm.key = mm.had = mm.sat = false; T.set('her', K.who() === 'mara'); },
    clear: function () { gem(true); },
    steps: [
      { id: 'seat', text: 'Take a seat at the Monarch', at: function () { return inside('monarch') || !room('monarch') ? sp('seat') : STREET; },
        enter: function (mm) { K.say(mm, 'open'); K.use(mm, 'seat', sp('seat'), 'Sit down and wait for the dark', 0, function () { K.fade(function () { mm.sat = true; }); }, function () { return !!mm.said.open && !G.player.vehicle; }); },
        check: function (mm) { if (inside('monarch')) gem(true); return mm.sat; } },
      { id: 'key', sights: false, text: 'Get the key from the automat', sub: 'When the dancers stand still, you stand still.', checkpoint: true, at: function () { return sp('window'); },
        enter: function (mm) {
          K.unuse(mm, 'seat'); mm.s = 0; mm.sus = 0; mm.up = mm.key = mm.slip = mm.told = false; if (mm.retry) { if (RP.Monarch && RP.Monarch.t >= 0) RP.Monarch.t = LONG + 2; K.be(K.who(), sp('seat')); } gem(true); K.say(mm, 'dark');
          K.use(mm, 'key', sp('window'), 'Open the little door', 2.4, function () { mm.key = true; });
        },
        check: function (mm, dt) { watch(mm, dt); return mm.key; }, fail: caught },
      { id: 'neck', sights: false, text: 'Get the necklace from her dressing room', sub: 'Off the stage on the left, before the curtain.', at: function () { return sp('necklace', 8); },
        enter: function (mm) { K.once(mm, 'pie'); K.use(mm, 'neck', sp('necklace', 8), 'Take the necklace', 1.2, function () { mm.had = true; gem(false); }); },
        check: function (mm, dt) { watch(mm, dt); return mm.had; }, fail: caught },
      { id: 'out', sights: false, text: 'Leave by the stage door', at: function () { return inside('monarch') || !room('monarch') ? sp('stagedoor', 14) : null; },
        enter: function (mm) { K.unuse(mm, 'neck'); K.meter(null); K.say(mm, 'got'); }, check: function () { return room('monarch') ? !inside('monarch') : K.near(sp('stagedoor', 14), 3); } },
      { id: 'down', text: 'Take it to The Cellar', sub: 'A man called Otto is listening to the band.', checkpoint: true, at: function () { var m = K.now.men.otto; return m ? m.pos : DOWN; },
        enter: function (mm) { mm.had = true; mm.n = 0; wheels(mm); },
        check: function (mm, dt) {
          var r = room('cellar'); if (!mm.men.otto && (r ? inside('cellar') && RP.Rooms.ready('cellar') : K.to(DOWN) < 30)) {
            K.sitting(mm, 'otto', K.spot('cellar.g2', DOWN, 3, 5));
            K.use(mm, 'otto', function () { return mm.men.otto && mm.men.otto.pos; }, 'Show Otto the necklace', 0, function () { K.lock(true); K.say(mm, 'end', { do: SAY, then: function () { mm.over = true; } }); }, function () { return !G.player.vehicle; });
          }
          if (!mm.men.otto) { K.fill(mm, dt, mm.n ? 32 : 7, 'ride' + Math.min(4, mm.n + 1)); if (mm.said['ride' + (mm.n + 1)]) mm.n++; } if (!mm.over) return false; K.lock(false); return true;
        } }
    ] });
})();
