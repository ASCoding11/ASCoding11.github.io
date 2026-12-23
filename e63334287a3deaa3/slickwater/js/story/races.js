/*
 * Races (BIBLE.md 7). First to a place wins, and which way you go is your business: no gates, no walls, everybody else's traffic. The others drive the
 * City's own streets the way anybody does (K.drive), and crash like anybody. Fenn does the commentary, on a radio that isn't hers.
 * They are side jobs in the mission runner (kind 'side'), so there's a mark at the start, a medal or two, and Try again.
 * A race: { id, title, blurb, needs, from, to, pay, ride: the car that is there for you, them: [[who, kind, hex, m/s]] }. Its lines: lines/races.js.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk;
  function left(o, to) { var r = RP.Roads.route(o.x, o.z, to.x, to.z, o.y || 0, to.y || 0); return r ? r.L : Math.hypot(o.x - to.x, o.z - to.z); }
  function pace(q) { return q[3] - 1.3 * K.tries(); }   // whoever has just lost to them finds them a little tired
  function race(r) {
    // side by side as far as the street allows: one behind another at the kerb, yours in front
    function slot(i) { var c = K.curb(r.from), f = -i * 8.5; return { x: c.x + Math.sin(c.yaw) * f, y: c.y, z: c.z + Math.cos(c.yaw) * f, yaw: c.yaw }; }
    function goal() { return K.curb(r.to); }
    K.mission({
      id: r.id, num: 0, title: r.title, kind: 'side', giver: 'fenn', at: r.from, needs: r.needs, pay: r.pay, blurb: r.blurb,
      setup: function (mm) { mm.place = 0; mm.ask = 0; },
      steps: [
        { id: 'line', text: 'Get in. Any car will do', sub: 'There is one at the line for you, if you came without.', at: function () { return K.curb(r.from); },
          enter: function (mm) {
            var mine = K.car0(); if (!mine || mine.dead) { K.car(mm, 'ride', r.ride[0], slot(0), r.ride[1]); } else K.put(mine, slot(0));
            r.them.forEach(function (q, i) { K.halt(K.car(mm, q[0], q[1], slot(i + 1), q[2])); }); K.say(mm, 'open');
          },
          check: function (mm) { return !!K.car0() && !!mm.said.open && K.to(K.curb(r.from)) < 40; } },
        { id: 'race', text: 'Be there first', sub: 'Any way you like.', at: function () { return goal(); }, checkpoint: true,
          enter: function (mm) {
            var v = K.car0(); if (!v || v.dead) v = K.car(mm, 'ride', r.ride[0], slot(0), r.ride[1]); K.put(v, slot(0)); if (!K.car0()) K.sit(v); K.lock(true); K.halt(v); mm.mine = v; RP.G.player.yaw = v.yaw; if (RP.Cam && RP.Cam.reset) RP.Cam.reset(RP.G.player); mm.count = 3.4; mm.off = false; mm.gap = 0; mm.d = {}; mm.in = null; mm.ask = 0; mm.was = 0;
            r.them.forEach(function (q, i) { var c = K.car(mm, q[0], q[1], slot(i + 1), q[2]); K.put(c, slot(i + 1)); K.halt(c); });
          },
          check: function (mm, dt) {
            var v = K.car0(), g = goal(), n = r.them.length, i, q, c;
            if (!mm.off) { var w = Math.ceil(mm.count); mm.count -= dt; if (Math.ceil(mm.count) !== w && mm.count > 0) RP.HUD.count(Math.ceil(mm.count)); if (mm.count > 0) return false;
              mm.off = true; K.lock(false); if (v) v.ctl = null; RP.HUD.count(0); K.say(mm, 'go'); r.them.forEach(function (q) { var c = mm.cars[q[0]]; mm.d[q[0]] = K.drive(mm, c, { to: goal, speed: pace(q), wild: q[4] == null ? 0.8 : q[4] }).o; }); return false; }
            // how far everybody still has, one of them at a time; whoever is far ahead takes it easy, whoever is far behind doesn't
            if ((mm.tick = (mm.tick || 0) - dt) <= 0) {
              mm.tick = 0.5; i = mm.ask++ % (n + 1); if (i === n) mm.me = left(RP.G.player.pos, g); else { q = r.them[i]; c = mm.cars[q[0]]; mm[q[0] + 'L'] = c && !c.dead ? left(c.pos, g) : 1e6; if (mm.me != null) mm.d[q[0]].speed = pace(q) + Math.max(-9, Math.min(4, (mm[q[0] + 'L'] - mm.me) / 60)); }
              var best = 1e6; r.them.forEach(function (q) { if (mm[q[0] + 'L'] != null) best = Math.min(best, mm[q[0] + 'L']); }); if (mm.me != null && best < 1e6) mm.gap = best - mm.me;
            }
            K.meter(mm.gap >= 0 ? 'In front' : 'Behind', Math.max(0.03, Math.min(1, 0.5 + mm.gap / 800)), mm.gap < -150);
            if (mm.me != null && Math.abs(mm.gap) > 40) { var s = Math.sign(mm.gap); if (mm.was && s !== mm.was && !T.busy()) K.bark(s > 0 ? 'ahead' : 'behind'); mm.was = s; }
            var next = ['way1', 'way2', 'way3', 'way4'].filter(function (k) { return !mm.said[k]; })[0]; if (next) K.fill(mm, dt, 24, next);
            else if (T.busy()) mm.hush = 0; else if ((mm.hush = (mm.hush || 0) + dt) > 35 && mm.me != null) { mm.hush = 0; K.bark(mm.gap > 0 ? 'ahead' : 'behind'); }
            if (v && K.near(g, 18)) { K.meter(null); return true; }
            r.them.forEach(function (q) { var c = mm.cars[q[0]]; if (!mm.in && c && !c.dead && Math.hypot(c.pos.x - g.x, c.pos.z - g.z) < 16) mm.in = q[0]; });
            return false;
          },
          fail: function (mm) { return mm.in ? r.lost[mm.in] : null; } },
        { id: 'end', text: '', at: null, enter: function (mm) { mm.dent = mm.mine && mm.mine.hp != null ? mm.mine.hp / (mm.mine.maxHp || 100) : 1; r.them.forEach(function (q) { if (mm.cars[q[0]]) mm.d[q[0]].speed = q[3]; }); T.hush(); K.say(mm, 'won', { then: function () { mm.over = true; } }); }, check: function (mm) { return mm.over; } }
      ],
      medals: [{ id: 'far', text: 'Two clear blocks in front at the end', test: function (mm) { return mm.gap >= 160; } }, { id: 'clean', text: 'Hardly a scratch on yours', test: function (mm) { return mm.dent > 0.9; } }]
    });
  }

  race({ id: 'race-pete', title: 'Pete’s Day Off', needs: ['slow-tail'], from: 'unionSquare', to: 'columbusCircle', pay: 700, ride: ['hatch', '#3d6b8f'], them: [['pete', 'crossover', '#b8742e', 17]],
    blurb: 'Pete says he could catch you if it wasn’t for the paperwork. Today there’s no paperwork.', lost: { pete: 'Pete won. He keeps asking if you’re all right' } });
  race({ id: 'race-river', title: 'River or Avenue', needs: ['dust-to-dust'], from: 'meatpacking', to: 'battery', pay: 1100, ride: ['muscle', '#7a2f2f'], them: [['crew', 'rubbishTruck', '#4f7a4a', 16], ['pete', 'crossover', '#b8742e', 18]],
    blurb: 'The crew of the garbage truck have heard you can drive. They would like to see that from the front.', lost: { crew: 'You were beaten by a garbage truck', pete: 'Pete won. He would like that in writing' } });
  race({ id: 'race-dov', title: 'Dov, Briefly', needs: ['forty-seven'], from: 'guggenheim', to: 'grandCentral', pay: 1300, ride: ['sports', '#d8d8d2'], them: [['dov', 'saloon', '#8a8f94', 19, 0.6]],
    blurb: 'Dov has worked out that if you never stop for anything, you get there sooner. He wants to check.', lost: { dov: 'Dov won. He has made a chart' } });
  race({ id: 'race-all', title: 'Everybody', needs: ['race-pete', 'race-river', 'race-dov'], from: 'stMarks', to: 'federalHall', pay: 2500, ride: ['sports', '#1f3b2d'], them: [['pete', 'crossover', '#b8742e', 18], ['dov', 'saloon', '#8a8f94', 19, 0.6], ['crew', 'rubbishTruck', '#4f7a4a', 17]],
    blurb: 'Down through the old streets, all of them, all at once. Fenn is selling tickets.', lost: { pete: 'Pete won. He is crying a bit', dov: 'Dov won. The chart was right', crew: 'You were beaten by a garbage truck. Again' } });
})();
