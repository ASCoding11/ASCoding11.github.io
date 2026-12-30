/*
 * 15. The Viewing (BIBLE.md): Hale shows Mara his tower and never leaves her side. Three reasons for him to look away (Dov, Jonah, the plumbing), seven things worth
 * seeing while he does; four are enough, and each is a choice in the last heist (saved in part 'story'.tower.found). Then the longest walk in the game.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, H = 'haleMeridian', AWAY = 13, NEED = 4, DARK = '#1d1f24';
  // id, the spot, stand-in f and r, the prompt
  var THINGS = [['lift', 6, 6, 'Look at the elevators'], ['guards', 13, 8.5, 'Read the guards\' schedule'], ['desk', 19, 6, 'Look at the desk'], ['power', 25, 9, 'Feel the cable'], ['stairs', 31, 6, 'Look at the service stairs'], ['next', 36, 9, 'Look in the closet'], ['cradle', 42, 6, 'Look at the cradle']];
  function sp(n, f, r) { return K.spot('tower.' + n, H, f, r); }
  K.more.tower = { start: [0, 0, 6.6, 0], host: [1.3, 0, 8.8, 3.14], helper: [-1.6, 0, 7.6, 0.6] };   // (deep enough into the lobby for the camera to be inside as well)
  function mem() { var s = RP.part('story', { flags: {} }); return s.tower || (s.tower = { found: {} }); }
  function n(mm) { return Object.keys(mm.found).length; }
  var DO = { believe: function (v) { K.now.belief = Math.min(1, K.now.belief + v / 100); }, caught: function () { K.now.caught++; K.now.belief = Math.max(0, K.now.belief - 0.15); }, sayit: function () { K.now.saidit = true; T.set('said'); } };
  function look(mm, q) {
    K.use(mm, q[0], sp(q[0], q[1], q[2]), q[3], 1.8, function () {
      if (mm.away <= 0) { mm.caught++; mm.belief = Math.max(0, mm.belief - 0.2); K.bark('watching'); look(mm, q); return; }       // he saw: nothing gained, try again when he isn't looking
      mm.found[q[0]] = 1; K.unmark(mm, q[0]); K.say(mm, 'see' + q[0]);
    });
  }
  function reason(mm, id, label, scene, at) { K.use(mm, id, at, label, 0.3, function () { mm.busy = true; K.say(mm, scene, { then: function () { if (K.now === mm) { mm.busy = false; mm.away = AWAY; mm.turned = false; if (mm.men.hale) mm.men.hale.yaw += Math.PI; } } }); }, function () { return !mm.busy && mm.away <= 0 && !T.busy(1); }); }

  K.mission({
    id: 'the-viewing', num: 15, title: 'The Viewing', kind: 'story', who: 'jonah', giver: 'mara', at: 'columbusCircle', needs: ['closing-time'], pay: 0,
    people: ['dov', 'fenn', 'hale', 'marlow', 'nell', 'sentry'],
    blurb: 'Mara Quill has nine dollars. Madame Ottoline Elevata, of Zurich, has rather more, and would like to see the top floor.',
    setup: function (mm) { K.be('jonah'); mm.found = {}; mm.belief = 0.5; mm.caught = 0; mm.away = 0; mm.busy = false; mm.rough = 0; if (RP.Clock) RP.Clock.set(17); T.set('smooth', false); T.set('said', false); T.set('seven', false); },
    wear: function (mm, step) { return step === 'board' ? null : { mara: { outfit: 'suit', glasses: 'dark' }, jonah: { outfit: 'suit', hat: 'door' } }; },   // (madame, and her driver)
    clear: function () { K.tower.clear(); },
    steps: [
      { id: 'arrive', sights: false, text: 'Drive Madame Elevata to the tower', sub: 'Gently. Rich people never brake.', at: function () { return K.curb(H); },
        enter: function (mm) { var v = K.car(mm, 'black', 'blackcar', K.curb('columbusCircle'), DARK); K.sit(v); T.as.mara = v; T.as.dov = v; v.car = v; K.say(mm, 'open'); mm.sp = 0; },
        check: function (mm, dt) {
          var s = K.speed(), v = mm.cars.black, d = Math.abs(s - mm.sp) / Math.max(dt, 0.01); mm.sp = s; if (d > 7.5) mm.rough += dt; if (v.hp < (mm.hp || 100) - 2) mm.rough += 0.6; mm.hp = v.hp; K.meter('Smooth', Math.max(0, 1 - mm.rough / 2.5), mm.rough > 1.6);
          if (mm.said.open) K.once(mm, 'drivewell'); if (!K.near(K.curb(H), 12) || s > 1.5 || !mm.said.open) return false; mm.smooth = mm.rough < 1.6; T.set('smooth', mm.smooth); if (mm.smooth) mm.belief += 0.15; K.meter(null); return true;
        },
        fail: function (mm) { return mm.cars.black.dead ? 'Madame Elevata will not be taking the bus' : null; } },

      { id: 'round', text: 'Find out how the tower works', sub: 'Seven things. Four are enough. Not while he is looking.', at: null, checkpoint: true,
        enter: function (mm) {
          K.meter(null); T.hush(); mm.found = {}; mm.away = 0; mm.busy = false; K.halt(K.car0() || {}); K.fade(function () {
            K.be('mara', sp('start', 0, 5)); K.person(mm, 'hale', sp('host', 2.5, 6)); K.person(mm, 'dov', sp('helper', -1, 7)); K.face(mm.men.hale); K.say(mm, 'meet', { do: DO });
            THINGS.forEach(function (q) { look(mm, q); K.mark(mm, q[0], sp(q[0], q[1], q[2]), q[3]); });
            reason(mm, 'faint', 'Nod to Dov', 'faint', function () { return mm.men.dov ? mm.men.dov.pos : sp('dov', -1, 7); }); reason(mm, 'park', 'Call Jonah', 'park', sp('phone', 9.5, 10)); reason(mm, 'plumb', 'Ask about the plumbing', 'plumb', sp('pipes', 28, 3.4));
            K.use(mm, 'up', sp('lifts', 46, 7), 'Go up to the terrace', 0.6, function () { mm.up = true; }, function () { return n(mm) >= NEED && !T.busy(1); });
          });
        },
        check: function (mm, dt) {
          if (!mm.men.hale) return false; if (mm.away > 0) { mm.away -= dt; K.meter('He is looking away', Math.max(0, mm.away / AWAY), mm.away < 4); if (mm.away <= 0) { mm.away = 0; K.bark('backagain'); } } else { K.along(mm, 'hale', dt, 2.2); K.meter('Hale believes you', mm.belief, mm.belief < 0.35); }     // (he keeps up while a reason is only starting: he has lines in it)
          if (mm.men.dov) K.along(mm, 'dov', dt, 4);
          // used up every reason and still short: Dov will faint again. He's good at it
          if (!mm.busy && mm.away <= 0 && n(mm) < NEED && !T.busy(0)) { var u = RP.Use.all, id = mm.id + '.'; if (!u[id + 'faint'] && !u[id + 'park'] && !u[id + 'plumb']) reason(mm, 'faint', 'Nod to Dov', 'faint', function () { return mm.men.dov ? mm.men.dov.pos : sp('dov', -1, 7); }); }
          return !!mm.up;
        } },

      { id: 'terrace', sights: false, text: 'Hear him out', film: ['hale'], at: null, checkpoint: true,
        enter: function (mm) {
          K.meter(null); THINGS.forEach(function (q) { K.unuse(mm, q[0]); K.unmark(mm, q[0]); }); ['faint', 'park', 'plumb', 'up'].forEach(function (u) { K.unuse(mm, u); }); if (mm.retry) mm.found = Object.assign({}, mem().last || { lift: 1, guards: 1, power: 1, cradle: 1 }); mem().last = Object.assign({}, mm.found);
          K.fade(function () { K.gone(mm, 'dov'); K.gone(mm, 'hale'); K.tower.show('terrace'); K.be('mara', K.tower.at('terrace')); K.lock(true); K.person(mm, 'hale', K.tower.at('terrace2')); K.face(mm.men.hale); RP.emit('music', 'none'); K.say(mm, 'terrace', { do: DO, then: function () { K.fade(function () { K.tower.show('terrace', false); K.tower.show('car'); K.gone(mm, 'hale'); K.be('mara', K.tower.at('car')); K.face(K.person(mm, 'hale', K.tower.at('car2'))); K.say(mm, 'knew', { then: function () { mm.down = true; } }); }); } }); });
        },
        check: function (mm) {
          if (!mm.down) return false; K.lock(false); K.tower.clear(); if (mm.saidit) ['cradle', 'next', 'stairs', 'desk', 'power', 'guards', 'lift'].filter(function (k) { return mm.found[k]; }).slice(0, 2).forEach(function (k) { delete mm.found[k]; }); mem().found = Object.assign({}, mm.found); T.set('seven', n(mm) >= 7); RP.writeSave(); return true;
        } },

      { id: 'leave', sights: false, text: 'Walk out', sub: 'Do not run.', at: function () { return sp('street', -34, 5); }, checkpoint: true,
        enter: function (mm) {
          if (mm.retry) { mm.found = Object.assign({}, mem().found); mm.down = true; } K.lock(false); K.gone(mm, 'hale'); K.be('mara', sp('lifts', 46, 7)); for (var i = 0; i < 12; i++) K.face(K.person(mm, 'row' + i, sp('row' + i, 42 - i * 6, i % 2 ? 4 : 10), i % 3 ? 'bastion' : 'guest'), sp('x', 42 - i * 6, 7)); K.person(mm, 'marlow', sp('marlow', -8, 8)); K.say(mm, 'walk1');
        },
        check: function (mm) { if (K.speed() > 3.4) { mm.ran = true; K.bark('norun'); } if (mm.men.marlow && K.near(mm.men.marlow.pos, 5)) { if (K.once(mm, 'marlow')) K.face(mm.men.marlow); } return K.near(sp('street', -34, 5), 6) && !T.busy(2); } },

      { id: 'board', text: '', film: ['jonah', 'nell', 'fenn'], at: null, checkpoint: true,
        enter: function (mm) { if (mm.retry) { mm.found = Object.assign({}, mem().found); } for (var k in mm.men) K.gone(mm, k); K.room('diner', function () { if (RP.Clock) RP.Clock.set(23); K.be('mara', K.spot('diner.booth', 'diner', 0, 5)); K.lock(true); [['jonah', 'booth2'], ['nell', 'counter'], ['fenn', 'till']].forEach(function (q, i) { K.face(K.person(mm, q[0], K.spot('diner.' + q[1], 'diner', 1.5 + i, 6))); }); K.say(mm, 'board', { then: function () { mm.over = true; } }); }); },
        check: function (mm) { if (!mm.over) return false; K.lock(false); T.save('viewed'); return true; } }
    ],
    medals: [
      { id: 'seven', text: 'Seven for seven: found everything', test: function (mm) { return n(mm) >= 7 || mm.saidit && n(mm) >= 5; } },
      { id: 'nine', text: 'Nine dollars: never caught looking', test: function (mm) { return !mm.caught; } },
      { id: 'said', text: 'Said it', test: function (mm) { return !!mm.saidit; } }
    ]
  });
})();
