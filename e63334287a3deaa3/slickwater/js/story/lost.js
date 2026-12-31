/*
 * Lost Property (BIBLE.md 7), after 10. Dust to Dust, which is where they learned what the corner under Grand Central can do. One room, js/rooms/concourse.js, and all of it: the corner
 * that whispers, the office with everything anybody ever left on a train, the crowd, and three ways out.
 * Hale's sixty-two notices to leave have been "delivered to a counter": Lost Property. Two of his guards say so in one corner, and you stand in the other. Then you have to describe the box
 * to Edith, who has never given anybody the wrong umbrella. Nothing on the screen tells you the answers; after a miss, Fenn does. On the way out, whoever walks among people isn't looked at.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, G = RP.G, B = 'grandCentral', STREET = { x: 888.4, y: 0.15, z: 211 }, HOME = { x: 1210, y: 0, z: 1620 }, LOOK = -1.7;
  function room() { return RP.Rooms && RP.Rooms.all && RP.Rooms.all.concourse; }
  function inside() { return !!RP.Rooms && !!RP.Rooms.here && RP.Rooms.here === room(); }
  function sp(n, f) { return K.spot('concourse.' + n, B, f || 0, 6); }
  // x: + is Vanderbilt Avenue, z: + is the tracks
  K.more.concourse = {
    lyle: [-5.1, 0, 1.9, -2.3], boyd: [-4.2, 0, 3.1, -2.5], edith: [29.9, 0, 6.75, 0], desk: [29.7, 0, 8.7, 3.14],
    ear: [4.5, 0, 1.5, 2.2],
    a0: [-19, 0, 20, 1.6], a1: [0, 0, 18, 1.6], a2: [20, 0, 15.6, 1.6], a3: [9, 0, 24, 3.1], b0: [20, 0, 35, 0], b1: [20.5, 0, 28.5, 1.6], b3: [7, 0, 36, 0]   // (one comes across the hall to the office and goes back again: that is the moment. One keeps to the stairs up to Vanderbilt Avenue, the near door)
  };
  // your nose in the corner, and over your shoulder the two of them, forty feet away
  function look() { var p = G.player, q = sp('ear', 24), r = room(); p.pos.x = q.x; p.pos.z = q.z; p.yaw = q.yaw || 0; if (r && RP.Cam && RP.Cam.reset) { RP.Cam.reset(p); RP.Cam.yaw = r.yaw + LOOK; } }
  function hide(mm) { ['lyle', 'boyd'].forEach(function (k) { K.gone(mm, k); }); }
  function talkers(mm) { if (inside() || !room()) { if (!mm.men.lyle) K.person(mm, 'lyle', sp('lyle', 30), 'sentry'); if (!mm.men.boyd) K.person(mm, 'boyd', sp('boyd', 31), 'sentry'); } }
  function edith(mm) { if (!mm.men.edith && (inside() || !room())) K.person(mm, 'edith', sp('edith', 14)); }
  function crowded() { var L = RP.Concourse && RP.Concourse.folk, p = G.player.pos; return !!L && L.some(function (h) { return !h.hid && Math.abs(h.pos.y - p.y) < 1 && Math.hypot(h.pos.x - p.x, h.pos.z - p.z) < 4; }); }
  function ask(mm) {
    K.use(mm, 'desk', sp('desk', 12), mm.wrong ? 'Try Edith again' : 'Ring the bell', 0, function () {
      T.set('wrong', false); K.lock(true); if (mm.men.edith) K.face(mm.men.edith);
      function go() { K.say(mm, 'ask', { do: { wrong: function () { T.set('wrong', true); } }, then: function () { K.lock(false); if (T.flag('wrong')) { mm.wrong++; K.say(mm, 'hint'); ask(mm); } else mm.got = true; } }); }
      if (mm.said.hello) go(); else K.say(mm, 'hello', { then: go });
    });
  }
  function wheels(mm) { if (!K.car0() && !(mm.cars.ride && !mm.cars.ride.dead && K.off(mm.cars.ride) < 120)) { var c = K.curb(STREET); if (mm.cars.ride) K.put(mm.cars.ride, c); else K.car(mm, 'ride', 'saloon', c, '#5a4a3f'); } }
  var SAY = { edith: function () { K.now.end = 'edith'; }, hale: function () { K.now.end = 'hale'; }, lobby: function () { K.now.end = 'lobby'; } };

  K.mission({ id: 'lost-property', num: 0, kind: 'side', giver: 'fenn', people: ['sentry', 'nyf18', 'nyf10', 'nym09', 'nyf06'], title: 'Lost Property', at: STREET, needs: ['dust-to-dust'], pay: 1200,
    blurb: 'Two of Hale\'s guards tell each other secrets in a corner of Grand Central, because nobody is near enough to hear. It is the wrong corner for that.',
    medals: [{ id: 'right', text: 'Described it right the first time', test: function (mm) { return mm.got && !mm.wrong; } }, { id: 'quiet', text: 'Out of the station, and nobody saw', test: function (mm) { return !mm.seen; } }],
    setup: function (mm) { mm.wrong = 0; mm.got = mm.seen = mm.heard = mm.ear = false; T.set('her', K.who() === 'mara'); T.set('wrong', false); },
    steps: [
      { id: 'corner', text: 'Listen in the other corner', sub: 'Theirs is taken. Stand across from it, under the low vault.', at: function () { return inside() || !room() ? sp('ear', 24) : { x: 888.4, y: 0.15, z: 207.2 }; },
        enter: function (mm) {
          if (RP.Clock && (RP.Clock.h < 16.5 || RP.Clock.h > 17.5)) K.fade(function () { RP.Clock.set(17); }); K.say(mm, 'open');
          mm.listen = function () { K.use(mm, 'corner', sp('ear', 24), 'Listen to the wall', 0, function () { mm.ear = true; look(); K.say(mm, 'men', { then: function (y) { if (y !== false && mm.ear) mm.heard = true; } }); }, function () { return !!mm.said.open && !G.player.vehicle; }); }; mm.listen();
        },
        check: function (mm) {
          talkers(mm); if (mm.heard) return true;
          if (mm.ear && K.to(sp('ear', 24)) > 3) { mm.ear = false; T.hush(); K.bark('lost'); mm.listen(); }      // (out of the corner, it is only a hall with two men in it)
          if (!mm.ear && !mm.shy && mm.men.lyle && inside() && K.near(mm.men.lyle.pos, 3)) { mm.shy = true; K.bark('private'); } return false;
        } },
      { id: 'desk', sights: false, text: 'Ask for it at Lost Property', sub: 'You have to know what it looks like.', checkpoint: true, at: function () { return inside() || !room() ? sp('desk', 12) : { x: 888.4, y: 0.15, z: 207.2 }; },
        enter: function (mm) { K.unuse(mm, 'corner'); mm.got = false; K.lock(false); if (mm.retry) K.be(K.who(), sp('mouth', 18)); K.once(mm, 'go'); ask(mm); },
        check: function (mm) { edith(mm); if (mm.men.lyle && K.to(sp('desk', 12)) < 9) hide(mm); return mm.got; } },
      { id: 'leave', sights: false, text: 'Leave the station', sub: 'Any of the three doors. Next to other people, nobody looks at you.', checkpoint: true, at: function () { return inside() || !room() ? sp('lex', 2) : null; },
        enter: function (mm) {
          hide(mm); K.unuse(mm, 'desk'); K.lock(false); if (mm.retry) K.be(K.who(), sp('desk', 12)); K.say(mm, 'coming');
          function beat(L) { return L.map(function (n) { var q = sp(n, 8); return { x: q.x, z: q.z, yaw: q.yaw, wait: 2.5 }; }); }
          K.guard(mm, 'man0', sp('a0', 9), { calm: true, fists: true, patrol: beat(['a1', 'a2', 'a3', 'a0']) }); K.guard(mm, 'man1', sp('b0', 9), { calm: true, fists: true, patrol: beat(['b1', 'b0', 'b3', 'b0']) });
        },
        check: function (mm) {
          if (crowded() && K.speed() < 3.4) G.player.graceT = Math.max(G.player.graceT || 0, G.time + 0.5);
          if (!mm.seen) for (var k in mm.men) if (/^man/.test(k) && mm.men[k].state === 'combat') { mm.seen = true; K.bark('seen'); }
          return room() ? !inside() : K.near(sp('lex', 2), 3);
        } },
      { id: 'home', text: 'Take the letters to Third Avenue', sub: 'The office closes at six.', checkpoint: true, at: function () { return mm0() || K.curb(HOME); },
        enter: function (mm) { ['man0', 'man1', 'edith'].forEach(function (k) { K.gone(mm, k); }); mm.n = 0; wheels(mm); K.wantedOff(); K.patrol(false); K.say(mm, mm.seen ? 'outseen' : 'out'); },
        check: function (mm, dt) {
          if (!mm.men.marisol && K.to(K.curb(HOME)) < 60) {
            var c = K.curb(HOME), at = function (f, r) { return { x: c.x + Math.sin(c.yaw) * f - Math.cos(c.yaw) * r, y: c.y, z: c.z + Math.cos(c.yaw) * f + Math.sin(c.yaw) * r, yaw: c.yaw + Math.PI / 2 }; };
            K.person(mm, 'marisol', at(4.3, 9)); K.person(mm, 'tenant0', at(6, 9.8), 'nym09'); K.person(mm, 'tenant1', at(1.2, 9.9), 'nyf06');
            K.use(mm, 'give', function () { return mm.men.marisol && mm.men.marisol.pos; }, 'Hand over the letters', 0, function () { var p = G.player, m = mm.men.marisol.pos; K.lock(true); p.yaw = Math.atan2(m.x - p.pos.x, m.z - p.pos.z); if (RP.Cam && RP.Cam.reset) { RP.Cam.reset(p); RP.Cam.yaw = p.yaw + 0.5; } K.face(mm.men.marisol); K.say(mm, 'end', { do: SAY, then: function () { mm.over = true; } }); }, function () { return !G.player.vehicle; });
          }
          if (!mm.men.marisol && !T.busy()) { K.fill(mm, dt, mm.n ? 26 : 6, 'ride' + Math.min(3, mm.n + 1)); if (mm.said['ride' + (mm.n + 1)]) mm.n++; }
          if (!mm.over) return false; K.lock(false); return true;
        } }
    ] });
  function mm0() { var m = K.now && K.now.men && K.now.men.marisol; return m ? m.pos : null; }
})();
