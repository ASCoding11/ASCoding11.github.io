/*
 * 14. Closing Time (BIBLE.md): two minutes to get Odell's garage ready, three ways in, and Stroud reading four pages. What was got ready is what happens:
 * the truck keeps two out, the oil fells the first ones in, the window costs them a man, Nell's soup hits somebody now and then, Dov does the lights.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, H = 'garage', PREP = 120, READ = 210, DARK = '#2f5a45', AWAY = 150;
  var JOBS = [['doors', 'roller', 0, 5, 'Push the truck across the door', 3], ['oil', 'in', 2, 7, 'Pour the good oil on the ramp', 2], ['window', 'wardrobe', -6, 9, 'Block the window', 2.4], ['soup', 'nell', 6, 8, 'Ask Nell about the soup', 0], ['lights', 'light', -3, 6, 'Give Dov the lights', 0]];
  function sp(n, f, r) { return K.spot('garage.' + n, H, f, r); }
  function street(f, r) { var c = K.curb(H), s = Math.sin(c.yaw), k = Math.cos(c.yaw); return { x: c.x + s * f - k * r, y: c.y, z: c.z + k * f + s * r, yaw: c.yaw + Math.PI / 2 }; }
  function crew(mm) { [['nell', 'nell', 6, 8], ['dov', 'crew0', -3, 7], ['odell', 'odell', 3, 9]].forEach(function (q) { K.person(mm, q[0], sp(q[1], q[2], q[3])); }); K.person(mm, K.who() === 'mara' ? 'jonah' : 'mara', sp(K.who() === 'mara' ? 'crew1' : 'mara', 1, 7)); }
  function up(mm) { return K.up(mm, 'w'); }
  var drop = K.floor;
  function wave(mm, n) {
    mm.wave = n; mm.waveT = 0; mm.slipped = false; var d = mm.done, many = n === 1 ? 5 - (d.doors ? 2 : 0) : n === 2 ? 4 - (d.window ? 1 : 0) : T.flag('petefriend') ? 3 : 4, at = n === 1 ? function (i) { return street(-4 + i * 2.4, 3); } : n === 2 ? function (i) { return sp('bed', -7 + i * 1.3, 9 + i % 2); } : function (i) { return sp('stash', 8 + i * 1.3, 9 + i % 2); };
    K.say(mm, 'wave' + n); for (var i = 0; i < many; i++) { var a = at(i); K.rouse(K.guard(mm, 'w' + n + i, { x: a.x + (i % 2) * 0.9, y: a.y, z: a.z + (i >> 1) * 0.9, yaw: a.yaw }, { type: n > 1 && i === 1 ? 'enforcer' : 'sentry' })); }
    if (n === 2 && d.window && T.flag('bearhome')) K.bark('beargot'); if (n === 3 && T.flag('petefriend')) K.say(mm, 'petesent');
  }
  function pages(mm, dt) { mm.read += dt; var p = Math.min(4, 1 + Math.floor(mm.read / (READ / 4))); if (mm.read < READ) K.meter(RP.t('Page {n} of 4', { n: p }), (mm.read % (READ / 4)) / (READ / 4), p === 4); else K.meter(null); if (p > mm.page && !T.busy(2)) { mm.page = p; K.say(mm, 'page' + p); } }
  function first(mm, pre) { for (var k in mm.men) if (k[0] === pre && mm.men[k].alive && !mm.men[k].ko) return mm.men[k]; return null; }

  K.mission({
    id: 'closing-time', num: 14, title: 'Closing Time', kind: 'story', who: 'mara', giver: 'odell', at: H, needs: ['three-stories'], pay: 0,
    people: ['dov', 'enforcer', 'nell', 'odell', 'sentry'],
    blurb: 'Hale has stopped being polite. An eviction, on a Friday night, with forty guards and a lectern.',
    setup: function (mm) { K.be('mara'); mm.done = {}; mm.soups = 0; mm.read = 0; mm.page = 0; if (RP.Clock) RP.Clock.set(21); },
    clear: function () { K.dark(0); },
    steps: [
      { id: 'ready', text: 'Get the garage ready', sub: 'What you do now is what happens later.', at: null,
        enter: function (mm) {
          crew(mm); mm.left = PREP; K.both(mm, true); K.say(mm, 'open');
          JOBS.forEach(function (j) { var at = sp(j[1], j[2], j[3]); K.mark(mm, j[0], at, j[4]); K.use(mm, j[0], at, j[4], j[5], function () { mm.done[j[0]] = true; T.set(j[0]); K.unmark(mm, j[0]); K.say(mm, j[0]); if (Object.keys(mm.done).length === JOBS.length) mm.left = Math.min(mm.left, 12); }); });
        },
        check: function (mm, dt) { if (!mm.said.open) return false; mm.left -= dt; K.meter('They are coming', Math.max(0, mm.left / PREP), mm.left < 20); if (mm.left < 10) K.once(mm, 'ready'); return mm.left <= 0; } },

      { id: 'hold', text: 'Hold the garage', sub: 'Until he has finished reading, or longer.', at: null, checkpoint: true,
        enter: function (mm) {
          JOBS.forEach(function (j) { K.unuse(mm, j[0]); K.unmark(mm, j[0]); }); if (mm.retry) { mm.done = { doors: 1, oil: 1, soup: 1, lights: 1 }; K.be('mara', sp('mara', 1, 7)); } crew(mm); K.gone(mm, 'odell'); K.both(mm, true); mm.read = 0; mm.page = 0; mm.gap = 0; mm.soupT = 9; mm.darkT = 14; wave(mm, 1);
        },
        check: function (mm, dt) {
          pages(mm, dt); mm.waveT += dt; var d = mm.done, g;
          if (mm.wave === 1 && d.oil && !mm.slipped && mm.waveT > 3) { mm.slipped = true; drop(first(mm, 'w')); K.bark('slip'); }
          if (d.soup && up(mm)) { mm.soupT -= dt; if (mm.soupT < 0) { mm.soupT = 13; g = first(mm, 'w'); if (g) { drop(g); mm.soups++; K.bark('splash'); RP.emit('soup', g.pos); } } }
          if (d.lights) { mm.darkT -= dt; if (mm.darkT < 0) { mm.dim = !mm.dim; mm.darkT = mm.dim ? 6 : 12; K.dark(mm.dim ? 0.55 : 0); for (var k in mm.men) if (mm.men[k].foe && mm.men[k].ty) { var y = mm.men[k]; if (!y.ty.lit) y.ty = Object.assign({}, y.ty, { lit: y.ty.sight }); y.ty.sight = mm.dim ? 5 : y.ty.lit; } if (up(mm)) K.bark('dark'); } }
          if (up(mm)) { mm.gap = 0; return false; } mm.gap += dt; if (mm.wave === 1) K.once(mm, 'breath'); if (mm.gap < 6 || T.busy(2)) return false; if (mm.wave < 3) { wave(mm, mm.wave + 1); mm.gap = 0; return false; }
          mm.early = mm.read < READ; return true;
        } },

      { id: 'fetch', film: ['odell'], still: true, text: 'Go and get Odell', at: function () { return street(26, 4.5); }, checkpoint: true,
        enter: function (mm) {
          K.meter(null); K.dark(0); K.both(mm, false); mm.dim = false; var v = K.car(mm, 'duchess', 'coupe', street(30, 0), DARK); K.put(v, Object.assign(street(30, 0), { yaw: K.curb(H).yaw })); var t = K.car(mm, 'tow', 'bastionTruck', street(38, 0), '#8d9094'); K.put(t, Object.assign(street(38, 0), { yaw: K.curb(H).yaw }));
          [[8, 'saloon', '#4b5a66'], [14.5, 'van', '#8a8274'], [21, 'hatch', '#6d3f38']].forEach(function (q, i) { var c = K.car(mm, 'cover' + i, q[1], street(q[0], 0), q[2]); K.put(c, Object.assign(street(q[0], 0), { yaw: K.curb(H).yaw })); });   // three parked cars to get closer behind
          K.be('jonah', mm.retry ? street(0, 5) : undefined); K.gone(mm, 'jonah'); K.person(mm, 'odell', street(27, 3)); K.say(mm, 'truck'); [0, 1, 2].forEach(function (i) { K.guard(mm, 'x' + i, street(29 + i * 2.5, 3.5 + (i % 2) * 2), { type: i === 1 ? 'enforcer' : 'sentry' }); });
          K.use(mm, 'arm', function () { return mm.men.odell ? mm.men.odell.pos : street(27, 3); }, 'Take his arm', 0.8, function () { mm.arm = true; K.lock(true); if (mm.men.odell) K.face(mm.men.odell); K.say(mm, 'fetch', { then: function () { K.lock(false); } }); }, function () { return K.up(mm, 'x', mm.men.odell || street(27, 3), 15) === 0; });   // (one who has run off after somebody else doesn't count)
        },
        check: function (mm) { if (K.up(mm, 'x') && K.near(street(26, 4.5), 25) && !T.busy()) K.bark('holding'); return !!mm.said.fetch; } },

      { id: 'out', text: "Everybody to Nell's", sub: 'Get away from the garage. All of you.', at: function () { return K.curb('diner'); }, checkpoint: true,
        enter: function (mm) {
          K.lock(false); if (mm.retry) { K.be('jonah', street(24, 5)); K.person(mm, 'odell', street(25, 6)); } ['mara', 'nell', 'dov'].forEach(function (n, i) { K.gone(mm, n); K.person(mm, n, street(20 - i * 1.3, 5 + i % 2)); }); K.say(mm, 'out');
          for (var i = 0; i < 4; i++) K.rouse(K.guard(mm, 'y' + i, street(-14 - i * 2, 4 + i % 2)));
        },
        check: function (mm, dt) { K.along(mm, 'odell', dt, 2); K.along(mm, 'mara', dt, 3); K.along(mm, 'nell', dt, 4); K.along(mm, 'dov', dt, 5); if (mm.said.out && !K.near(street(0, 0), 45)) K.once(mm, 'sign'); return (K.to(K.curb(H)) > AWAY || K.near('diner', 20)) && !!mm.said.sign; } },

      { id: 'diner', text: '', film: ['jonah', 'nell', 'odell', 'dov'], at: null, checkpoint: true,
        enter: function (mm) {
          for (var k in mm.men) K.gone(mm, k); K.room('diner', function () { if (RP.Clock) RP.Clock.set(2); K.be('mara', K.spot('diner.booth', 'diner', 0, 5)); K.lock(true); [['jonah', 'jonah'], ['nell', 'counter'], ['odell', 'till'], ['dov', 'in']].forEach(function (q, i) { K.face(K.person(mm, q[0], K.spot('diner.' + q[1], 'diner', 1.5 + i, 6))); }); K.say(mm, 'diner', { then: function () { mm.over = true; } }); });
        },
        check: function (mm) { if (!mm.over) return false; K.lock(false); T.save('evicted'); return true; } }
    ],
    medals: [
      { id: 'ready', text: 'Good and ready: all five jobs done in time', test: function (mm) { return Object.keys(mm.done).length === JOBS.length; } },
      { id: 'soup', text: 'Soup: three of them had some', test: function (mm) { return mm.soups >= 3; } },
      { id: 'page', text: 'Page four: they gave up before he had finished', test: function (mm) { return !!mm.early; } }
    ]
  });
})();
