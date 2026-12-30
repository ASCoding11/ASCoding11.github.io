/*
 * 16. The Quiet Room (BIBLE.md), the last heist. What mission 15 found (part 'story'.tower.found) is what there is to choose from: a way up, a reason, a way down.
 *   lift: the service lift, and the shaft · cradle: up the outside, and down it · power: Fenn's fire · desk: Stroud's form · guards: one guard fewer · next: come in halfway · stairs: 20 s more inside
 * Everything high up stands at its real height (tower.js). The heart is step 'locks': whoever you aren't holds. There is a prompt to go and help them, and it is the wrong one.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, H = 'haleMeridian', DARK = '#2f5a45', A = K.tower, CASH = 57000, LOADS = 8, DEEDS = [40, 25, 25, 25, 25, 24, 24, 24], INSIDE = 105;
  var FOOT = K.RIVER.from, PARK = { x: 2979, z: 3870 };                     // the way home at dawn: down the raised road by the river, from the park to its foot
  var LIT = 12;                 // up there nothing has a window: it's noon as far as the light goes, or people would be black shapes at 4 a.m.
  var FROM = 'flatiron';          // the drive starts here, not at the diner: 9 km of night traffic is six minutes with nothing in them
  var KITUP = { lift: ['koreatown', 'Fetch the overalls'], out: ['empireState', 'Fetch the climbing gloves'], front: ['garden', 'Fetch the dustbin lids'] };
  var KITDN = { cradle: ['bryantPark', 'Fetch a new rope'], shaft: ['timesSquare', 'Fetch the brake pads'], front: ['rockefeller', 'Fetch forty umbrellas'] };
  var TURNS = [{ who: 'jonah', at: 'lockA', hold: 4, say: 'turn1', men: 0 }, { who: 'mara', at: 'lockB', hold: 7, say: 'turn2', men: 4 }, { who: 'jonah', at: 'lockA', hold: 8, say: 'turn3', men: 4 }];
  function mem() { var s = RP.part('story', { flags: {} }); return s.quiet || (s.quiet = { up: 'front', why: 'block', down: 'front', kit: {} }); }
  function found() { var s = RP.part('story', { flags: {} }); return s.tower && s.tower.found || { lift: 1, cradle: 1, power: 1, guards: 1 }; }
  function out(mm) { for (var k in mm.men) K.gone(mm, k); }
  function wheels(mm, at) { return K.car(mm, 'duchess', 'coupe', at || K.curb(H), DARK); }
  function flags(mm) {
    var f = found(), m = mm.m; ['lift', 'guards', 'desk', 'power', 'stairs', 'next', 'cradle'].forEach(function (k) { T.set('f_' + k, !!f[k]); });
    ['lift', 'out', 'front'].forEach(function (k) { T.set('up' + k, m.up === k); }); ['fire', 'block', 'form'].forEach(function (k) { T.set(k, m.why === k); }); ['cradle', 'shaft', 'front'].forEach(function (k) { T.set('dn' + k, m.down === k); });
  }
  var DO = { up: function (v) { mem().up = v; }, why: function (v) { mem().why = v; }, down: function (v) { mem().down = v; }, noise: function (n) { K.now.slips = (K.now.slips || 0) + +n; } };
  function aisle() { return K.past(K.spot('diner.booth', 'diner', 0, 5), K.spot('diner.booth2', 'diner', 1, 5), 2.2); }   // in the diner, on past the second booth (the back room is out of everybody's sight)
  function street(f, r) { return K.spot('tower.x', H, f, r); }
  function lift() { return K.spot('tower.lift', H, 8, 9); }                                                                             // (the real one, at the back of the lobby)
  function lobby(mm, id, n, f, r) { K.guard(mm, id, K.spot('tower.' + n, H, f, r)); }                                                    // one who waits inside
  // a delivery van left across the sidewalk between you and them, and a health box behind it
  function shelter(mm, f, r, back) { var at = Object.assign(street(f, r), { yaw: K.curb(H).yaw + Math.PI / 2 }), v = K.car(mm, 'shelter', 'van', at, '#c9c4b6'); if (v) { v.tough = 1; K.put(v, at); K.halt(v); } K.heal(mm, 'box' + f, street(f - (back || 4), r + (back ? 0 : 2))); }
  function squad(mm, pre, n, f0, calm) { n = Math.max(Math.min(n, 2), n - K.tries()); for (var i = 0; i < n; i++) { var g = K.guard(mm, pre + i, street(f0 + (i % 4) * 2.6, 5 + (i >> 2) * 2 + i % 2), { type: i % 3 === 2 ? 'enforcer' : 'sentry' }); if (!calm) K.rouse(g); } }
  function creep(m, to, dt, v) { var dx = to.x - m.pos.x, dz = to.z - m.pos.z, r = Math.hypot(dx, dz); m.yaw = Math.atan2(dx, dz); if (r > 1.1) { m.pace = v; if (RP.AI.stepCivs) { m.wait = 9; m.path = [{ x: to.x - dx / r, z: to.z - dz / r }]; m.pathI = 0; m.stuckT = 0; } else { m.pos.x += dx / r * v * dt; m.pos.z += dz / r * v * dt; } } else m.path = null; return r; }
  function along() { return K.river().s; }

  K.mission({
    id: 'the-quiet-room', num: 16, title: 'The Quiet Room', kind: 'heist', who: 'jonah', giver: 'mara', at: 'diner', needs: ['the-viewing'], pay: 0,
    people: ['dov', 'enforcer', 'fenn', 'hale', 'marlow', 'nell', 'odell', 'sentry'],
    blurb: 'Ten past four in the morning. Two locks, thirty feet apart, turned together. Walter built a door that only opens for two people.',
    wear: function (mm, step) { var o = { outfit: 'works' }; return mm.m && mm.m.up === 'lift' && /uplift|white/.test(step) ? { mara: o, jonah: o } : null; },   // (the cleaners lend them theirs)
    setup: function (mm) { mm.m = mem(); mm.plan = mm.from >= 9 ? 'dn' + mm.m.down : 'up' + mm.m.up; mm.slips = 0; mm.letgo = 0; mm.loads = 0; mm.deeds = 0; mm.cash = 0; if (mm.from >= 9) { mm.deeds = mm.m.deeds || 40; mm.cash = mm.m.cash || 0; mm.letgo = mm.m.letgo || 0; } flags(mm); },
    clear: function () { A.clear(); K.dark(0); RP.emit('music', 'on'); },
    steps: [
      { id: 'plan', sights: false, text: '', film: ['jonah', 'nell', 'odell', 'dov', 'fenn'], at: null,
        enter: function (mm) { mm.m.kit = {}; K.room('diner', function () { if (RP.Clock) RP.Clock.set(1); K.be('mara', K.spot('diner.booth', 'diner', 0, 5)); K.lock(true); ['jonah', 'nell', 'odell', 'dov', 'fenn'].forEach(function (n, i) { K.face(K.person(mm, n, n === 'fenn' ? aisle() : K.spot('diner.' + (n === 'dov' ? 'in' : n), 'diner', 1.4 + i, 6 + i % 2))); }); K.say(mm, 'plan', { do: DO, then: function () { mm.set = true; } }); }); },
        check: function (mm) { if (!mm.set || !mm.said.plan || T.busy(1)) return false; K.lock(false); mm.plan = 'up' + mm.m.up; flags(mm); RP.writeSave(); return true; } },

      { id: 'drive', text: 'Drive to Hale Meridian', sub: 'Two things on the way would help. You can do without.', at: function () { return K.curb(H); }, checkpoint: true,
        enter: function (mm) {
          out(mm); var v = wheels(mm, K.curb(FROM)); K.put(v, K.curb(FROM)); if (RP.Clock) RP.Clock.set(1.7); K.be('jonah', { x: v.pos.x, y: v.pos.y, z: v.pos.z, yaw: v.yaw }); K.sit(v); T.as.mara = v; T.as.dov = v; v.car = v; K.say(mm, 'drive'); mm.m.kit = {}; mm.fillT = 0;
          [['kitup', KITUP[mm.m.up]], ['kitdown', KITDN[mm.m.down]]].forEach(function (q) { var at = K.curb(q[1][0]); K.mark(mm, q[0], at, q[1][1]); });
        },
        check: function (mm, dt) {
          if (mm.said.drive) K.fill(mm, dt, 20, mm.said.drive5 ? 'drive6' : mm.said.drive4 ? 'drive5' : mm.said.drive3 ? 'drive4' : mm.said.drive2 ? 'drive3' : 'drive2');
          [['kitup', KITUP[mm.m.up]], ['kitdown', KITDN[mm.m.down]]].forEach(function (q) { if (!mm.m.kit[q[0]] && K.near(K.curb(q[1][0]), 14) && K.speed() < 3 && mm.said.drive) { mm.m.kit[q[0]] = 1; K.unmark(mm, q[0]); RP.emit('take', q[0]); K.say(mm, q[0]); } });
          return mm.said.drive && K.near(K.curb(H), 14) && K.speed() < 2;
        },
        fail: function (mm) { return mm.cars.duchess.dead ? 'Not the Duchess. Not tonight' : null; } },

      { id: 'sandwich', text: '', film: ['mara', 'nell'], at: null, checkpoint: true,
        enter: function (mm) { K.unmark(mm, 'kitup'); K.unmark(mm, 'kitdown'); K.halt(K.car0()); K.fade(function () { if (RP.Clock) RP.Clock.set(2.67); K.be('jonah', Object.assign(street(-8, -17.2), { yaw: Math.PI })); K.lock(true); K.face(K.person(mm, 'mara', street(-6.4, -17.7))); K.face(K.person(mm, 'nell', street(-9.3, -18.3))); K.say(mm, 'sandwich', { then: function () { mm.ate = true; } }); }); },
        check: function (mm) { if (!mm.ate) return false; K.lock(false); return true; } },

      // ---------------------------------------------------------------- up, one of three
      { id: 'uplift', plan: 'uplift', text: 'Ride up with the cleaning', sub: 'Say something a cleaner would say.', at: null, checkpoint: true,
        enter: function (mm) {
          out(mm); mm.fl = 1; mm.want = 20; mm.stop = 0; K.fade(function () { A.show('car'); if (RP.Clock) RP.Clock.set(LIT); K.be('jonah', A.at('car')); K.lock(true); K.face(K.person(mm, 'mara', A.at('car2'))); K.face(K.person(mm, 'guard', A.at('car3'), 'guard')); mm.in = true; });
        },
        check: function (mm, dt) {
          if (!mm.in) return false; if (mm.fl < mm.want) { mm.fl = Math.min(mm.want, mm.fl + dt * 4.2); K.meter(RP.t('Floor {n}', { n: Math.floor(mm.fl) }), mm.fl / 94); return false; }
          if (mm.want === 94) { K.lock(false); K.meter(null); A.show('car', false); return true; } var n = mm.stop + 1; if (K.once(mm, 'lift' + n, { do: DO })) return false; if (!mm.said['lift' + n]) return false; mm.stop = n; if (n === 1 && mm.m.kit.kitup) mm.stop = 2; mm.want = mm.stop === 3 ? 94 : mm.stop === 2 ? 70 : 45; return false;
        } },
      { id: 'upout', plan: 'upout', text: 'Wind the cradle up the last eleven floors', sub: 'Not while the wind is blowing.', at: null, checkpoint: true,
        enter: function (mm) {
          out(mm); mm.h = mm.goalH = 330; mm.wind = 5; mm.gust = false; mm.turns = 0; K.fade(function () { A.ride(330); K.be('jonah', A.at('cradle')); K.person(mm, 'mara', A.at('cradle2')); K.say(mm, 'out1'); mm.in = true;
            (function wind() { K.use(mm, 'wind', function () { return A.at('cradle2'); }, 'Wind it up', 1.5, function () { if (mm.gust) { mm.slips++; mm.goalH = Math.max(330, mm.goalH - 3); K.bark('gust'); } else { mm.turns++; mm.goalH += 6.4; if (mm.turns === 4) K.once(mm, 'out2'); } if (mm.turns < 8) wind(); }); })(); });
        },
        check: function (mm, dt) {
          if (!mm.in) return false; mm.wind -= dt; if (mm.wind <= 0) { mm.gust = !mm.gust; mm.wind = mm.gust ? (mm.m.kit.kitup ? 2.6 : 4.5) : 6.5; if (mm.gust) { K.bark('gust'); RP.emit('rumble', true); } }
          mm.h += Math.sign(mm.goalH - mm.h) * Math.min(Math.abs(mm.goalH - mm.h), dt * 3); A.ride(mm.h); A.tilt(mm.gust ? Math.sin(mm.wind * 5) * 0.5 : 0); K.meter(mm.gust ? 'Wind' : 'Still', mm.gust ? 1 : 1 - mm.wind / 6.5, mm.gust);
          if (mm.turns < 8 || mm.goalH - mm.h > 0.1 || !mm.said.out1) return false; K.meter(null); return true;
        } },
      { id: 'upfront', plan: 'upfront', text: 'Get to the elevator', at: function () { return lift(); }, checkpoint: true,
        enter: function (mm) { out(mm); K.lock(false); K.be('jonah', street(-14, 6)); K.person(mm, 'mara', street(-15, 7)); shelter(mm, -10.5, 6.5); K.vest(); squad(mm, 'g', 5 - (mm.m.why === 'block' ? 2 : 1) - (mm.m.kit.kitup ? 1 : 0), 3); lobby(mm, 'g8', 'row8', 6, 8); lobby(mm, 'g9', 'row1', 10, 8); K.both(mm, true); K.say(mm, 'front1'); K.use(mm, 'lift', lift(), 'Call the elevator', 1.2, function () { mm.called = true; K.say(mm, 'front2'); }, function () { return K.up(mm, 'g') === 0; }); },
        check: function (mm, dt) { K.along(mm, K.who() === 'jonah' ? 'mara' : 'jonah', dt, 3); if (!mm.said.front2) return false; K.both(mm, false); return true; } },

      // ---------------------------------------------------------------- the top
      { id: 'white', text: 'Cross the white room', sub: 'To the round door. They listen: keep low, and stay away from them.', at: null, checkpoint: true,
        enter: function (mm) {
          out(mm); mm.noise = 0; mm.in = false; K.meter(null); RP.emit('music', 'none');
          K.fade(function () { A.show('cradle', false); A.show('car', false); A.show('white'); A.door(0); var e = A.at('entry'), f = found(); if (f.next) e.z -= 4; if (RP.Clock) RP.Clock.set(LIT); K.be('jonah', e); K.person(mm, 'mara', { x: e.x + 1, y: e.y, z: e.z + 0.8, yaw: e.yaw }); var n = 4 - (f.guards ? 1 : 0) - (mm.m.why === 'form' ? 1 : 0); for (var i = 0; i < n; i++) K.person(mm, 'w' + i, A.at('guard' + (3 - i)), 'guard'); K.say(mm, 'shoes'); mm.in = true; });
        },
        check: function (mm, dt) {
          if (!mm.in) return false; K.along(mm, 'mara', dt, 1.8); var s = K.speed(), near = 9, k; for (k in mm.men) if (k[0] === 'w') { var g = mm.men[k], a = A.at('guard' + (3 - +k.slice(1))); near = Math.min(near, K.to(g.pos)); g.yaw = a.yaw + Math.sin((mm.t || 0) * 0.5 + +k[1] * 2) * 1.1; }
          mm.noise = Math.max(0, mm.noise + dt * ((s > 2.5 ? (s - 2.5) * 0.24 : -0.22) + (near < 2.6 ? 0.55 : 0))); if (mm.noise > 0.55) K.bark('shh'); K.meter('Sound', mm.noise, mm.noise > 0.6); return K.near(A.at('door'), 2.6) && !!mm.said.shoes;
        },
        fail: function (mm) { return mm.noise >= 1 ? 'They heard you. In socks' : null; } },

      { id: 'four', text: '', film: ['hale', 'mara'], at: null, checkpoint: true,
        enter: function (mm) {
          out(mm); K.meter(null); K.fade(function () { A.show('white'); A.door(0); if (RP.Clock) RP.Clock.set(LIT); var c = A.at('chair'); K.be('jonah', { x: c.x - 1, y: c.y, z: c.z + 1.8, yaw: Math.PI }); K.lock(true); K.person(mm, 'mara', { x: c.x + 0.4, y: c.y, z: c.z + 2.2, yaw: Math.PI }); K.person(mm, 'hale', { x: c.x + 0.3, y: c.y, z: c.z, yaw: 0 });
            K.say(mm, 'four', { do: DO, then: function () { K.say(mm, 'four2', { then: function () { mm.sat = true; } }); } }); });
        },
        check: function (mm) { if (!mm.sat) return false; K.lock(false); return true; } },

      { id: 'locks', text: 'Turn it, and hold', sub: 'Stay on your lock until it opens. Let go only to help.', at: null, checkpoint: true,
        enter: function (mm) {
          A.show('white'); A.door(0); if (RP.Clock) RP.Clock.set(LIT); out(mm); mm.turn = -1; mm.opened = false; K.person(mm, 'hale', A.at('chair')); K.say(mm, 'wake'); mm.next = function () {
            mm.turn++; var t = TURNS[mm.turn], o = t && (t.who === 'mara' ? 'jonah' : 'mara'), k; for (k in mm.men) if (k !== 'hale') K.gone(mm, k); if (!t) { mm.holds = true; K.say(mm, 'opened', { then: function () { mm.opened = true; } }); return; }
            K.be(t.who, A.at(t.at)); K.person(mm, o, A.at(t.at === 'lockA' ? 'lockB' : 'lockA')); for (k = 0; k < t.men; k++) { var a = A.at('far'); K.person(mm, 'm' + k, { x: a.x - k * 0.5, y: a.y, z: a.z + (k % 2) * 1.2, yaw: a.yaw }, 'guard'); } K.say(mm, t.say); hold(mm, t, o);
          }; mm.next();
        },
        check: function (mm, dt) {
          var t = TURNS[mm.turn], o = t && mm.men[t.who === 'mara' ? 'jonah' : 'mara'], k, d = 9; if (o) for (k in mm.men) if (/^m\d/.test(k)) d = Math.min(d, creep(mm.men[k], o.pos, dt, 1.5)); if (t && t.men) K.meter(t.who === 'mara' ? 'Jonah is holding' : 'Mara is holding', 0.25 + 0.75 * Math.min(1, d / 9), d < 2.5);
          if (mm.holds) { K.meter(null); mm.swing = Math.min(1, (mm.swing || 0) + dt / 4); A.door(mm.swing * mm.swing * (3 - 2 * mm.swing)); if (mm.men.hale) K.face(mm.men.hale, A.at('door')); } return !!mm.opened && mm.swing >= 1;
        } },

      { id: 'boxes', text: 'Take what you can carry', sub: 'Eight armfuls. Nobody will tell you of what.', at: null, checkpoint: true,
        enter: function (mm) {
          A.show('white'); A.door(1); if (RP.Clock) RP.Clock.set(LIT); out(mm); mm.m.letgo = mm.letgo; mm.loads = mm.deeds = mm.cash = mm.nd = 0; mm.look = false; mm.time = mm.full = INSIDE + (found().stairs ? 20 : 0); K.be('jonah', A.at('inside')); K.person(mm, 'mara', Object.assign(A.at('inside'), { x: A.at('inside').x + 1.2 })); K.say(mm, 'inside');
          for (var i = 0; i < 8; i++) shelf(mm, i); (function bag() { K.use(mm, 'cash', { x: 210.6, y: 380, z: -1029.4 }, 'Take an armful of money', 1.6, function () { mm.loads++; mm.cash += CASH; RP.emit('take', mm.cash); K.bark('cash'); K.load(mm.loads * 4); if (mm.loads < LOADS) bag(); }, function () { return room(mm); }); })();
        },
        check: function (mm, dt) {
          K.along(mm, 'mara', dt, 2); if (mm.said.inside) mm.time -= dt; var full = mm.loads >= LOADS || mm.time <= 0; if (!mm.look) K.meter(full ? RP.t('{n} deeds', { n: mm.deeds }) : RP.t('{n} deeds', { n: mm.deeds }) + ' · $' + mm.cash.toLocaleString('en-US'), full ? 0 : mm.time / mm.full, mm.time < 20);
          // the block is always saved: the first forty can't be left behind
          if (full && !mm.look && mm.said.inside && !T.busy(1)) { if (!mm.deeds) { mm.deeds = DEEDS[0]; mm.nd = 1; A.empty(0); K.say(mm, 'box1'); return false; } mm.look = true; K.meter(null); K.mark(mm, 'wall', A.at('door'), 'Look at the door'); K.use(mm, 'wall', A.at('door'), 'Look at the inside of the door', 0, function () { K.unmark(mm, 'wall'); K.lock(true); K.say(mm, 'door', { then: function () { mm.told = true; } }); }); }
          if (!mm.told) return false; K.lock(false); mm.m.deeds = mm.deeds; mm.m.cash = mm.cash; RP.writeSave(); mm.plan = 'dn' + mm.m.down; return true;
        } },

      // ---------------------------------------------------------------- down, one of three
      { id: 'dncradle', plan: 'dncradle', text: 'Ride the cradle down', sub: 'Keep it level: let out the rope on the high side.', at: null, checkpoint: true,
        enter: function (mm) {
          out(mm); mm.in = false; mm.h = 380; mm.lean = 0; mm.drift = 1; mm.dT = 5; mm.jolt = 0; K.fade(function () { A.show('white', false); if (RP.Clock) RP.Clock.set(5.6); RP.emit('music', 'release'); A.ride(380); K.be('jonah', A.at('cradle')); K.person(mm, 'mara', A.at('cradle2')); K.say(mm, 'cradle1'); mm.in = true;
            [['west', -2.1, 1], ['east', 2.1, -1]].forEach(function rope(q) { K.use(mm, q[0], function () { return { x: 201 + q[1], y: A.y, z: -981.2 }; }, 'Let out this rope', 0.5, function () { mm.lean = Math.max(-1, Math.min(1, mm.lean + q[2] * 0.55)); rope(q); }); }); });
        },
        check: function (mm, dt) {
          if (!mm.in) return false; mm.dT -= dt; if (mm.dT < 0) { mm.dT = 4 + (Math.floor(mm.h) % 5); mm.drift = Math.floor(mm.h) % 2 ? 1 : -1; } mm.lean += mm.drift * dt * (mm.m.kit.kitdown ? 0.11 : 0.17); if (Math.abs(mm.lean) > 0.62) K.bark('tilt'); if (Math.abs(mm.lean) >= 1) { mm.jolt++; mm.lean *= 0.35; mm.h -= 0; RP.emit('rumble', true); }
          mm.h = Math.max(0.35, mm.h - dt * (Math.abs(mm.lean) > 0.7 ? 1.6 : 5)); A.ride(mm.h); A.tilt(mm.lean); K.meter('Level', 1 - Math.abs(mm.lean), Math.abs(mm.lean) > 0.62); if (mm.h < 260) K.once(mm, 'cradle2'); if (mm.h < 130) K.once(mm, 'yoghurt'); if (mm.h > 0.4) return false; K.meter(null); mm.view = true; return true;
        } },
      { id: 'dnshaft', plan: 'dnshaft', text: 'Fall slowly', sub: 'Shout to Dov when the bar is in the red.', at: null, checkpoint: true,
        enter: function (mm) {
          out(mm); mm.in = false; mm.h = 94; mm.fall = 0; mm.jolt = 0; K.fade(function () { A.show('white', false); A.show('car'); if (RP.Clock) RP.Clock.set(LIT); RP.emit('music', 'chase'); K.be('jonah', A.at('car')); K.person(mm, 'mara', A.at('car2')); K.say(mm, 'shaft1'); mm.in = true;
            (function brake() { K.use(mm, 'brake', A.at('car'), 'Shout "Brake!"', 0, function () { if (mm.fall > 0.62) { mm.fall = 0.08; K.bark('brake'); RP.emit('rumble', true); } else { K.bark('brakelate'); mm.fall = Math.min(1, mm.fall + 0.1); } brake(); }, function () { return mm.fall > 0.3; }); })(); });
        },
        check: function (mm, dt) {
          if (!mm.in || !mm.said.shaft1) return false; mm.fall += dt / (mm.m.kit.kitdown ? 7 : 5); if (mm.fall >= 1) { mm.jolt++; mm.fall = 0.1; K.bark('brakelate'); RP.emit('rumble', true); } mm.h -= dt * (0.6 + mm.fall * 5.5); K.meter(RP.t('Floor {n}', { n: Math.max(1, Math.floor(mm.h)) }), mm.fall, mm.fall > 0.62); if (mm.h < 32) K.once(mm, 'shaft2'); if (mm.h > 1) return false; K.meter(null); return true;
        } },
      { id: 'dnfront', plan: 'dnfront', text: 'Out through the lobby', at: function () { return K.curb(H); }, checkpoint: true,
        enter: function (mm) { out(mm); mm.in = false; K.fade(function () { A.show('white', false); RP.emit('music', 'chase'); K.be('jonah', K.spot('tower.lift', H, -22, 9)); K.person(mm, 'mara', K.spot('tower.lifts', H, -23, 8)); K.heal(mm, 'desk', K.spot('tower.desk', H, -24, 9)); K.both(mm, true); shelter(mm, 7, 6.5, -4); K.vest(); lobby(mm, 'g0', 'row8', 17, 4); if (!K.tries()) lobby(mm, 'g1', 'door', 18, 5); squad(mm, 'g2', 1, 12); ['g0', 'g1'].forEach(function (n) { if (mm.men[n]) K.rouse(mm.men[n]); }); squad(mm, 'h', mm.m.kit.kitdown ? 3 : 4, -22, true); mm.wave = 0; if (K.tries()) mm.said.lobby1 = true; K.say(mm, K.tries() === 1 ? 'lobbytip' : 'lobby1'); mm.in = true; mm.inT = mm.t; }); },
        check: function (mm, dt) { if (!mm.in) return false; K.along(mm, K.who() === 'jonah' ? 'mara' : 'jonah', dt, 3); if (!mm.wave && (!K.up(mm, 'g') || mm.t > mm.inT + 40)) { mm.wave = 1; for (var i = 0; i < 5; i++) if (mm.men['h' + i]) K.rouse(mm.men['h' + i]); }   // (two inside, one outside the door; the others stand far down the sidewalk until those are down)
          if (!mm.said.lobby1 || !mm.wave || K.up(mm, 'g') + K.up(mm, 'h') > 1 || !K.near(K.curb(H), 14)) return false; K.both(mm, false); return true; } },

      // ---------------------------------------------------------------- after
      { id: 'street', sights: false, text: '', at: null, checkpoint: true,
        enter: function (mm) {
          out(mm); mm.in = false; K.meter(null); K.fade(function () { A.clear(); K.load(0); if (RP.Clock) RP.Clock.set(6); var v = wheels(mm); K.put(v, K.curb(H)); K.be('jonah', { x: v.pos.x, y: v.pos.y, z: v.pos.z, yaw: v.yaw }); K.sit(v); K.lock(true); T.as.mara = v; v.car = v; K.face(K.person(mm, 'marlow', street(4, 5.4))); K.say(mm, 'street', { then: function () { mm.gone = true; } }); });
        },
        check: function (mm) { if (!mm.gone) return false; K.lock(false); return true; } },
      { id: 'dawn', sights: false, text: 'Home', sub: 'Down the river.', at: function () { return K.curb(FOOT, -0.45); }, checkpoint: true,
        enter: function (mm) { out(mm); mm.in = false; K.fade(function () { if (RP.Clock) RP.Clock.set(6.6); RP.emit('music', 'on'); var c = K.curb(PARK, 0), v = wheels(mm, c); K.put(v, c); K.be('jonah', { x: v.pos.x, y: v.pos.y, z: v.pos.z, yaw: v.yaw }); K.sit(v); T.as.mara = v; v.car = v; mm.in = true; mm.off = 0; }); },
        check: function (mm, dt) { if (!mm.in) return false; if (K.speed() > 5) mm.off += dt; if (mm.off > 14) K.once(mm, 'dawn'); var s = along(); return !!mm.said.dawn && (s >= 0 && s < 900 || K.near(K.curb(FOOT, -0.45), 45) || mm.off > 100); } },
      { id: 'tin', sights: false, text: '', film: ['jonah', 'nell', 'marlow', 'odell'], at: null, checkpoint: true,
        enter: function (mm) {
          T.set('all', mm.deeds >= 212); T.set('most', mm.deeds < 212 && mm.deeds > 110); T.set('few', mm.deeds <= 110); K.halt(K.car0()); K.room('diner', function () { if (RP.Clock) RP.Clock.set(12); K.be('mara', K.spot('diner.booth', 'diner', 0, 5)); K.lock(true); [['jonah', 'booth2'], ['nell', 'counter'], ['marlow', 'till'], ['odell', '']].forEach(function (q, i) { K.face(K.person(mm, q[0], q[1] ? K.spot('diner.' + q[1], 'diner', 1.5 + i, 6) : aisle())); }); K.say(mm, 'tin', { then: function () { mm.over = true; } }); });
        },
        check: function (mm) { if (!mm.over) return false; K.lock(false); T.save('deeds', mm.deeds); T.save('evicted', false); T.save('quietroom'); return true; } }
    ],
    reward: function (mm) { return mm.cash; },
    medals: [
      { id: 'two', text: 'It took two: neither of you let go', test: function (mm) { return !mm.letgo; } },
      { id: 'every', text: 'Every box: all two hundred and twelve', test: function (mm) { return mm.deeds >= 212; } },
      { id: 'view', text: 'With a view: went down by the cradle', test: function (mm) { return mm.m.down === 'cradle'; } }
    ]
  });

  // your lock; and the wrong thing to do, standing where you can see it
  function hold(mm, t, o) {
    K.use(mm, 'lock', A.at(t.at), t.men ? 'Hold on' : 'Turn it, and hold', t.hold, function () { K.unuse(mm, 'help'); K.unmark(mm, 'help'); mm.next(); });
    if (t.men) { var c = A.at('chair'), at = { x: c.x + (t.at === 'lockA' ? -1.4 : 1.4), y: c.y, z: c.z - 5 }; K.mark(mm, 'help', at, o === 'jonah' ? 'Help Jonah' : 'Help Mara'); K.use(mm, 'help', at, o === 'jonah' ? 'Let go and help Jonah' : 'Let go and help Mara', 0, function () { mm.letgo++; K.unuse(mm, 'lock'); K.bark('letgo'); var k, a = A.at('far'); for (k in mm.men) if (/^m\d/.test(k)) { mm.men[k].pos.x = a.x; mm.men[k].pos.z = a.z; } K.unmark(mm, 'help'); K.be(t.who, A.at(t.at)); hold(mm, t, o); }); }
  }
  function room(mm) { return !mm.look && mm.loads < LOADS && mm.time > 0; }
  function shelf(mm, i) { K.use(mm, 'box' + i, A.at('shelf' + i), 'Take a box of deeds', 1.6, function () { mm.loads++; mm.deeds += DEEDS[mm.nd]; mm.nd++; A.empty(i); RP.emit('take', 'deeds'); K.load(mm.loads * 4); K.say(mm, 'box' + mm.nd); }, function () { return room(mm); }); }
})();
