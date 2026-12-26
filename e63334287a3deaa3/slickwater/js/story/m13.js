/*
 * 13. Three Stories (BIBLE.md): the same lie told to three friends with three addresses; the cameras; the captain's phone; Odell. Hardly any action, on purpose:
 * it comes straight after the loudest mission. Which address went to whom is the player's choice, and where it all goes on is the one Odell got.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, WHERE = { A: 'tompkins', B: 'seaport', C: 'littleItaly' }, DARK = '#2f5a45';
  function sp(n, f, r) { return K.spot('diner.' + n, 'diner', f, r); }
  function mem() { var s = RP.part('story', { flags: {} }); return s.three || (s.three = { odell: 'C' }); }
  function trap() { return K.curb(WHERE[mem().odell]); }
  function own(mm, at) { return K.car(mm, 'own', 'hatch', at || K.curb('diner'), '#5b6b7c'); }
  function post(f, r) { var c = trap(), s = Math.sin(c.yaw), k = Math.cos(c.yaw); return { x: c.x + s * f - k * r, y: c.y, z: c.z + k * f + s * r, yaw: c.yaw + Math.PI / 2 }; }
  var DO = {
    tell: function (a) { var mm = K.now, w = a.split('-'); mm.told[w[0]] = w[1]; T.set('told' + w[1]); if (w[0] === 'odell') { mem().odell = w[1]; RP.writeSave(); } },
    sharp: function () { K.now.sharp++; }, wrong: function () { K.now.wrong++; }, blown: function () { blow(K.now); }, phone: function () { K.now.phone = 'asked'; }, sit: function () { K.now.sat = true; }, walk: function () { K.now.walked = true; }
  };
  // is one of his men looking this way
  function watched(mm) { var p = RP.G.player.pos; return ['man0', 'man1', 'man2'].some(function (k) { var m = mm.men[k]; if (!m || !m.alive || m.ko) return false; var x = p.x - m.pos.x, z = p.z - m.pos.z, d = Math.hypot(x, z); return d < 11 && (x * Math.sin(m.yaw) + z * Math.cos(m.yaw)) / (d || 1) > 0.6; }); }
  function blow(mm) { if (mm.blown) return; mm.blown = true; for (var k in mm.men) if (mm.men[k].foe && RP.AI.alertGuard && RP.G.player.pos.clone) RP.AI.alertGuard(mm.men[k], RP.G.player.pos, true); }
  function behind(e) { var p = RP.G.player.pos, dx = p.x - e.pos.x, dz = p.z - e.pos.z, r = Math.hypot(dx, dz) || 1; return (dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw)) / r < -0.2; }

  K.mission({
    id: 'three-stories', num: 13, title: 'Three Stories', kind: 'story', who: 'mara', giver: 'fenn', at: 'diner', needs: ['safe-deposit'], pay: 2000,
    people: ['dov', 'enforcer', 'nell', 'odell', 'sentry'],
    blurb: 'Bastion was parked outside before anybody went in. Six people knew. So: three friends, three addresses, one lie.',
    setup: function (mm) { K.be('mara'); mm.told = {}; mm.sharp = 0; mm.wrong = 0; ['A', 'B', 'C'].forEach(function (k) { T.set('told' + k, false); }); if (RP.Clock) RP.Clock.set(19.5); },
    steps: [
      { id: 'tell', film: ['dov', 'nell', 'odell'], still: true, text: 'Tell three friends three addresses', sub: 'A different one each. Be careful how.', at: null,
        enter: function (mm) {
          K.person(mm, 'jonah', sp('booth', 0, 5)); K.say(mm, 'open');
          [['dov', 'booth2', 5, 6, 'Talk to Dov'], ['nell', 'counter', 2, 8, 'Talk to Nell'], ['odell', 'yard', -8, 6, 'Talk to Odell']].forEach(function (q) {
            var at = sp(q[1], q[2], q[3]); K.person(mm, q[0], at); K.mark(mm, q[0], at, T.NAMES[q[0]]);
            K.use(mm, q[0], at, q[4], 0, function () { K.unmark(mm, q[0]); K.face(mm.men[q[0]]); K.lock(true); K.say(mm, q[0] + '1', { do: DO, then: function () { K.lock(false); } }); }, function () { return !!mm.said.open && !T.busy(1); });
          });
        },
        check: function (mm) { return !!(mm.said.dov1 && mm.said.nell1 && mm.said.odell1); } },

      { id: 'watch', text: 'Watch the cameras with Fenn', sub: 'Which van is Bastion? They do everything properly.', at: null, checkpoint: true,
        enter: function (mm) {
          K.lock(false); if (mm.retry) { K.be('mara', sp('booth', 0, 5)); mm.told = { odell: mem().odell }; } K.person(mm, 'jonah', sp('booth', 0, 5)); K.gone(mm, 'odell'); var o = mem().odell, others = ['A', 'B', 'C'].filter(function (k) { return k !== o; }), seq = [others[0], others[1], others[0], o];
          K.lock(true); K.say(mm, 'watch', { then: function next() { var i = mm.cam = (mm.cam || 0) + 1; if (K.now !== mm) return; if (i > 4) { K.say(mm, 'known', { then: function () { mm.known = true; } }); return; } RP.emit('camera', { place: seq[i - 1], cam: i }); K.say(mm, 'place' + seq[i - 1], { prio: 2, then: function () { if (K.now === mm) K.say(mm, 'cam' + i, { do: DO, then: next }); } }); } });
        },
        check: function (mm) { if (!mm.known) return false; K.lock(false); RP.emit('camera', null); return true; } },

      { id: 'there', text: 'Go to the address you made up', at: function () { return trap(); }, checkpoint: true,
        enter: function (mm) { K.lock(false); if (RP.Clock) RP.Clock.set(21); var v = own(mm); if (mm.retry) { K.be('mara', sp('door', 0, 5)); K.put(v, K.curb('diner')); } },
        check: function (mm, dt) { if (K.car0()) K.fill(mm, dt, mm.said.drive2 ? 20 : 13, ['drive1', 'drive2', 'drive5', 'drive3', 'drive4'].filter(function (n) { return !mm.said[n]; })[0] || 'drive4'); if (!K.near(trap(), 60)) return false; return true; } },

      { id: 'phone', text: "Get the captain's phone", sub: 'Take it, talk it out of him, or neither.', at: function () { return post(4, 5); }, checkpoint: true,
        enter: function (mm) {
          mm.blown = false; mm.phone = null; if (mm.retry) { K.be('mara', post(-34, 5)); } var c = K.guard(mm, 'captain', post(4, 5), { type: 'enforcer', stay: true, passive: true }); T.as.captain = c;   // (they're waiting for somebody, not for you: until there's a weapon out, or a hand in a pocket and somebody looking)
          K.face(K.guard(mm, 'man0', post(10, 7), { stay: true, passive: true }), post(22, 7)); K.face(K.guard(mm, 'man1', post(-2, 8), { stay: true, passive: true }), post(-14, 8)); K.guard(mm, 'man2', post(9, 5), { passive: true, patrol: [post(8, 5), post(26, 5)] }); var v = K.car(mm, 'van', 'bastionVan', post(6, 1.2), '#8d9094'); K.put(v, Object.assign(post(6, 1.2), { yaw: trap().yaw }));
          [-6, -13].forEach(function (f, i) { var u = K.car(mm, 'cover' + i, i ? 'hatch' : 'suv', post(f, 1.2), i ? '#6d2f2f' : '#2f3b4a'); K.put(u, Object.assign(post(f, 1.2), { yaw: trap().yaw })); K.halt(u); }); K.heal(mm, 'box', post(-15, 5.5));   // (somewhere to be if it goes wrong)
          function up() { return c.alive && !c.ko; }
          K.use(mm, 'steal', function () { return c.pos; }, 'Take the phone from his pocket', 1.6, function () { if (watched(mm)) return blow(mm); mm.phone = 'stolen'; K.unuse(mm, 'ask'); K.unuse(mm, 'pick'); }, function () { return up() && c.state !== 'combat' && behind(c); });
          K.use(mm, 'ask', function () { return c.pos; }, 'Talk to the captain', 0, function () { K.unuse(mm, 'steal'); K.lock(true); K.face(c); T.hush(); K.say(mm, 'talk1', { do: DO, then: function () { K.lock(false); } }); }, function () { return up() && c.state !== 'combat' && !behind(c); });
          K.use(mm, 'pick', function () { return c.pos; }, 'Pick up the phone', 0.6, function () { mm.phone = 'fight'; K.unuse(mm, 'ask'); K.unuse(mm, 'steal'); }, function () { return !up(); });
        },
        check: function (mm, dt) { var c = mm.men.captain, p = RP.G.player; if (!mm.blown && !mm.phone && c && p.cur !== 'fists' && RP.Weapons && K.near(c.pos, 22) && !p.vehicle) blow(mm); if (!mm.phone && K.near(post(4, 5), 30)) { K.once(mm, 'waiting'); if (c && c.alive && !c.ko && c.state !== 'combat' && mm.said.waiting) K.fill(mm, dt, 9, mm.said.wait2 ? 'wait3' : 'wait2'); } return !!mm.phone && !T.busy(2); } },

      { id: 'calls', text: 'Read the calls', sub: 'Away from here first.', at: null, checkpoint: true,
        enter: function (mm) { K.lock(false); ['steal', 'ask', 'pick'].forEach(function (u) { K.unuse(mm, u); }); if (mm.retry) K.be('mara', post(-60, 5)); },
        check: function (mm) { if (!mm.begun || !mm.begun.calls) { if (K.near(post(4, 5), 45)) return false; K.once(mm, 'calls'); } return !!mm.said.calls; } },

      // the cut is the point: nobody drives anywhere with that in their hand
      { id: 'garage', text: '', film: ['odell', 'jonah'], at: null, checkpoint: true,
        enter: function (mm) {
          for (var k in mm.men) K.gone(mm, k); K.room('garage', function () {
            if (RP.Clock) RP.Clock.set(23.5); var v = K.car(mm, 'duchess', 'coupe', K.curb('garage'), DARK); K.put(v, K.curb('garage')); K.be('mara', K.spot('garage.car', 'garage', 1, 3.4)); K.lock(true); K.person(mm, 'odell', K.spot('garage.seat', 'garage', -0.6, 3)); K.person(mm, 'jonah', K.spot('garage.door', 'garage', -6, 6)); K.face(mm.men.jonah, mm.men.odell.pos); K.face(mm.men.odell); RP.emit('music', 'none');
            K.say(mm, 'garage', { do: DO, then: function () { mm.over = true; } });
          });
        },
        check: function (mm) { if (!mm.over) return false; K.lock(false); T.save('odellknown'); return true; } }
    ],
    medals: [
      { id: 'poker', text: 'Poker: gave nobody a reason to wonder', test: function (mm) { return !mm.sharp; } },
      { id: 'eyes', text: 'Good eyes: named the van first time', test: function (mm) { return mm.cam > 4 && !mm.wrong; } },
      { id: 'stayed', text: 'Stayed: sat down', test: function (mm) { return !!mm.sat; } }
    ]
  });
})();
