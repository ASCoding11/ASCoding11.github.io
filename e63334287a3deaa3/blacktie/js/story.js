/*
 * The films (js/cine.js plays them; how a shot is written down is at the top of that file): what is shown and what is said as a
 * mission opens, and its last shot. Places are map metres; every camera here was chosen from pictures taken on the spot, and a
 * change to a place that is filmed needs another look at its film (tests/film-check.js finds a camera inside something, not a dull one).
 * Words: short, dry, in the Bureau's voice; Spanish in es.js. Never give away what the mission asks the player to find out.
 * An opening is about 20 seconds (owner's wish, December 2026: less story), and `recap` is its two lines for whoever skips it.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, C = RP.Cine, PI = Math.PI;

  // the focus shifts from a metres to b metres while the shot goes from k0 to k1 (0 to 1)
  function shift(a, b, k0, k1) { return function (S, k) { var t = M.smooth((k - k0) / (k1 - k0)); return 1 / (1 / a + (1 / b - 1 / a) * t); }; }
  // the look goes from a to b while the (eased) shot goes from k0 to k1
  function turn(a, b, k0, k1) { return function (S, k, out) { var t = M.smooth((k - k0) / (k1 - k0)); return out.set(M.lerp(a[0], b[0], t), M.lerp(a[1], b[1], t), M.lerp(a[2], b[2], t)); }; }
  // at somebody who moves, `up` metres above their feet
  function at(e, up) { return function (S, k, out) { var q = e.rpos || e.pos; return out.set(q.x, q.y + up, q.z); }; }
  // the camera waits, looking at a place, until somebody has walked into the picture, and then goes along with them
  function until(e, up, x, y, z, k0, k1) { return function (S, k, out) { var q = e.rpos || e.pos, t = M.smooth((k - k0) / (k1 - k0)); return out.set(M.lerp(x, q.x, t), M.lerp(y, q.y + up, t), M.lerp(z, q.z, t)); }; }

  // the focus stays on somebody
  function on(e) { return function () { return RP.R.camera.position.distanceTo(e.pos); }; }
  // the one of a list nearest to a place
  function near(L, x, z) { return L.slice().sort(function (a, b) { return Math.hypot(a.pos.x - x, a.pos.z - z) - Math.hypot(b.pos.x - x, b.pos.z - z); })[0]; }

  // the launch for a last shot: the one the player is in, or the nearest; under way from there, the player at the wheel
  function launch(S, x, z, yaw, speed) {
    var p = S.p, v = p.vehicle && p.vehicle.ty.water && !p.vehicle.dead ? p.vehicle : near(RP.Vehicles.list.filter(function (b) { return b.ty.water && !b.dead && !b.gone; }), p.pos.x, p.pos.z) || S.car('boat', x, z, yaw);
    S.lend(v); v.pos.set(x, W.water, z); v.yaw = yaw; v.pitch = v.roll = 0; v.v = speed; v.ppos = v.rpos = null; S.wheel(v); return v;
  }

  // ------------------------------------------------------------------ 1. Lemon Light
  C.film('villa', {
    recap: ['Halcyon\'s fixer is giving a party. Everybody who owes him is written down in one ledger.',
      'It is on the desk in his study. Take it. Don\'t wake the house.'],
    open: function (S) {
      var p = S.p, v = S.v;
      v.man = S.lend(near(S.who('enforcer'), -184, 58)); v.guard = S.lend(near(S.who('sentry').concat(S.who('elite')), -173, 29)); v.wait = S.who('waiter').map(function (w) { return S.lend(w); });
      return { mid: [-160, 24, 30], shots: [
        // the headland from the sea, the party lit up on it
        { t: 4.8, title: true, dark: [0.9, 0], fov: [38, 36], cam: [[-92, 31, 84], [-108, 34, 78]], look: [[-168, 29, 57], [-170, 27, 50]] },
        // among the guests: one of Halcyon's men steps out of the way
        { t: 4.8, fov: 33, sharp: [shift(2.5, 5, 0.26, 0.5), 1.1], cam: [[-184.35, 25.5, 62.5], [-183.75, 25.52, 62.7]], look: [[-181.6, 25.3, 57.4], [-181.2, 25.3, 57.4]],
          on: function () { S.at(v.man, -182.95, 60.35, 0.5); v.went = false; v.wait.forEach(function (w, i) { S.at(w, -186 + i * 9, 47 + i * 3, 0); S.walk(w, [[-170 + i * 5, 43 + i * 5]], 1.25, { end: false }); }); },
          step: function (S, dt, t) { if (t > 1.3 && !v.went) { v.went = true; S.walk(v.man, [[-184.6, 59.6], [-189, 57]], 1.35, { start: true, end: false }); } },
          cap: [[0.3, 4.6, 'Radio: Halcyon\'s fixer is giving a party. He writes down everybody who owes him.']] },
        // the ledger on his desk, in the lamp's light; then up to his door, where somebody looks in
        { t: 5.2, ease: 'both', fov: 36, sharp: [shift(1.3, 9, 0.44, 0.62), 1], cam: [[-178.3, 25.46, 19.42], [-178.56, 25.2, 19.05]], look: turn([-177.72, 24.87, 20.42], [-174.75, 25.3, 26], 0.2, 0.9),
          on: function () { v.book = v.book || S.add(RP.Items.book('ledger')); v.book.position.set(-177.74, 24.85, 20.38); v.book.rotation.y = PI + 0.22; S.at(v.guard, -171.4, 28.5, -PI / 2, 24.05); v.on = 0; },
          step: function (S, dt, t) { if (t > 1 && !v.on) { v.on = 1; S.walk(v.guard, [[-172.6, 28], [-174.1, 27.3]], 1.35, { face: PI }); } },
          cap: [[0.2, 2.6, 'Radio: His ledger is on the desk in his study.'], [2.8, 5, 'Radio: Take it. Don\'t wake the house.']] },
        // below the garden, under the lemons: the agent walks into the picture, out from under the rocks
        { t: 4.8, home: true, ease: 'both', me: true, fov: 40, cam: [[-144.75, 17.4, -19.7], [-144.7, 17.6, -19]], look: until(p, 1.25, -146.7, 17.75, -13, 0.06, 0.5),
          on: function () { S.at(p, -145.8, -19, 0); S.walk(p, [[-145.95, -17], [-146, -14]], 1.4, { face: -0.65 }); } }
      ] };
    },
    // from across the bay: the party goes on up there, and the launch is on its way out into the last of the light
    close: function (S) {
      var clean = RP.G.mission.unseen;
      return { mid: [-160, 20, 70], results: 4.8, shots: [
        { t: 9, ease: 'out', fov: [40, 42], cam: [[-101, 23, 122], [-93, 20, 130]], look: [[-176, 15, 82], [-181, 13, 88]],
          on: function () { S.drive(launch(S, -176, 97, -0.5, 8), [[-183, 107], [-200, 114], [-222, 117], [-250, 118]], 9, { end: true }); },
          cap: [[0.4, 4.6, clean ? 'Radio: Nobody saw you. Nobody even looked up from the buffet.' : 'Radio: They know your face now. No matter. We have his book.']] }
      ] };
    }
  });

  // ------------------------------------------------------------------ 2. Saint's Square: still quiet, and about not to be
  C.film('piazza', {
    recap: ['Our contact asked to meet somewhere quiet. Halcyon heard about it first.',
      'They are up in the cathedral porch. There is one way down, and Halcyon is standing on it.'],
    open: function (S) {
      var p = S.p, v = S.v; v.con = S.civ('civm1', 29.95, -17.6, PI / 2, { y: 13, tint: '#8fa9bf' });
      return { mid: [4, 5, -18], mood: 1, shots: [
        // over the roofs: the cathedral at the head of its steps
        { t: 4.6, title: true, dark: [0.9, 0], fov: [42, 40], cam: [[-50, 32.5, -49], [-43, 29, -44]], look: [[34, 17.6, -20], [33, 16, -21]] },
        // the square: a couple talking, and four men who haven't come for the coffee
        { t: 4.9, fov: 30, sharp: [shift(5.5, 11, 0.2, 0.4), 1], cam: [[8.9, 5.75, -17.7], [8.5, 5.75, -18.1]], look: [[0.4, 6.1, -29.4], [1.4, 6.15, -28]],
          on: function () {
            v.men = v.men || ['enforcer', 'sentry', 'sentry', 'enforcer'].map(function (t) { return S.man(t, -2, -34, 0); });
            [[0.9, -30.4], [-1.2, -30.8], [2.1, -32.4], [-0.6, -33]].forEach(function (q, i) { S.at(v.men[i], q[0], q[1], 0.7); S.walk(v.men[i], [[q[0] + 3.6, q[1] + 4.4], [q[0] + 7, q[1] + 8.4], [q[0] + 12, q[1] + 11]], 1.5, { end: false }); });
            v.two = v.two || [S.civ('civf2', 4.6, -21.4, 0.9, { talk: true }), S.civ('civm3', 5.5, -20.9, -2.2, { talk: true, tint: '#c9d6e8' })]; v.saw = 0;
          },
          step: function (S, dt, t) { if (t > 1 && !v.saw) { v.saw = 1; v.two[0].talk = v.two[1].talk = false; S.turn(v.two[1], -2.6); S.turn(v.two[0], -2.5); } if (t > 2 && v.saw < 2) { v.saw = 2; S.walk(v.two[0], [[3.4, -19], [0.6, -15.6]], 1.5, { start: true, end: false }); S.walk(v.two[1], [[4.4, -18.4], [1.6, -14.8]], 1.5, { start: true, end: false }); } },
          cap: [[0.3, 4.7, 'Radio: Our contact asked to meet somewhere quiet. Halcyon heard about it first.']] },
        // up in the porch, behind a column
        { t: 2.9, fov: 34, sharp: [2.6, 1], cam: [[31.75, 14.55, -15.05], [31.6, 14.65, -15.25]], look: [[29.4, 14.2, -18.6], [29.2, 14.15, -18.8]],
          on: function () { S.at(v.con, 29.95, -17.75, PI / 2, 13); v.con.pose = 'listen'; v.saw = 0; },
          step: function (S, dt, t) { if (t > 0.6 && !v.saw) { v.saw = 1; S.walk(v.con, [[30.05, -18.35]], 0.7, { start: true, face: -1.9 }); } },
          cap: [[0.1, 2.8, 'Radio: So they are up in the cathedral porch.']] },
        // and what can be seen from there: the way down, and who is standing at the foot of it
        { t: 3.6, fov: [40, 37], cam: [[28.7, 14.75, -19.1], [28.3, 14.7, -19.2]], look: [[7, 3.6, -21.4], [7.4, 4, -21.2]],
          on: function () { v.men.forEach(function (g, i) { S.at(g, 4.4 - i % 2 * 0.9, -24.9 + i * 2.7, PI / 2, 5); S.walk(g, [[8.6 - i % 2 * 0.5, -25 + i * 2.9]], 1.35, { face: PI / 2 }); }); },
          cap: [[0.1, 3.5, 'Radio: There is one way down, and Halcyon is standing on it.']] },
        // the agent on the waterfront, on the way to the gate
        { t: 4.8, home: true, ease: 'both', me: true, fov: 42, cam: [[-2.6, 3.5, 20.4], [-1.4, 3.7, 18.4]], look: at(p, 1.3),
          on: function () { S.at(p, -0.55, 16.1, PI); S.walk(p, [[0.1, 13.6], [0.5, 11]], 1.4, { face: PI }); } }
      ] };
    },
    // the two of them go off along the porch, and the square is quiet again
    close: function (S) {
      var p = S.p, con = RP.G.mission.contact || S.civ('civm1', 30.6, -20.6, PI, { y: 13, tint: '#8fa9bf' });
      return { mid: [18, 9, -20], results: 4.8, shots: [
        { t: 9.5, ease: 'both', fov: [40, 42], cam: [[21.8, 12.9, -23], [18.8, 12.1, -21], [9.4, 8.6, -18.8], [3.4, 6.5, -18.2]], look: [[29.8, 14.3, -23], [30, 15.4, -21.4], [30, 17.4, -20.4]],
          on: function () {
            S.calm(); S.lend(con); con.actor.hero = true; con.pose = null; p.actor.hold && RP.Player.equip(p, 'fists', true); p.swap = null;
            S.at(con, 30.7, -20.3, PI, 13); S.at(p, 30.1, -19.2, PI, 13); S.walk(con, [[30.9, -23], [31.1, -27.3]], 1.3, { face: PI }); S.walk(p, [[30.2, -22], [30.3, -27]], 1.3, { face: PI }); S.v.in = 0;
          },
          step: function (S, dt, t) { if (t > 7.2 && !S.v.in) { S.v.in = 1; S.hide(con); S.hide(p); } },
          cap: [[0.4, 4, 'Radio: The crypt, then. Mind your head.']] }
      ] };
    }
  });

  // ------------------------------------------------------------------ 3. Coast Road
  C.film('chase', {
    recap: ['The fixer knows his ledger is gone. Two cars have just left the villa.',
      'Take the Brezza Spider on the waterfront, and drive east to the launch at the next town.'],
    open: function (S) {
      var p = S.p, v = S.v;
      return { mid: [-14, 4, 24], mood: 1, shots: [
        // along the cliffs, towards the far town
        { t: 4.8, title: true, dark: [0.9, 0], fov: 38, mid: [880, 30, 0], cam: [[712, 58, 134], [790, 54, 122]], look: [[846, 28, 6], [904, 31, 6]] },
        // the villa's road: two of Halcyon's saloons, flat out
        { t: 4.5, fov: [36, 40], cam: [[-57.3, 5.35, 28.2], [-57.1, 5.3, 28.1]], look: [[-72, 6.9, 30.6], [-68, 6.2, 28.8]],
          on: function () {
            if (!v.cars) { v.cars = [0, 1].map(function (i) { var c = S.car('berlina', i ? -126.5 : -115, i ? 29.6 : 35.4, i ? 1.05 : 1.45, i ? '#1b1c20' : '#15171c', i ? 19.8 : 15.6); S.crew(c, 'sentry', true); S.crew(c, 'enforcer', false); return c; }); }
            v.cars.forEach(function (c, i) { S.drive(c, (i ? [[-117, 34.8]] : []).concat([[-98, 36.6], [-85, 34.2], [-72, 29.6 - i * 0.8], [-60, 25.2 - i * 0.7], [-48, 21.4], [-28, 15.6], [-6, 16.6]]), 17); });
          }, off: function () { v.cars.forEach(function (c) { S.gone(c); }); },
          cap: [[0.2, 4.3, 'Radio: The fixer has looked at his desk. Two cars have just left the villa.']] },
        // the Spider at the kerb
        { t: 4.4, fov: 38, sharp: [4.6, 0.8], cam: [[33.5, 3.5, 14.5], [32.3, 3.6, 14.7]], look: [[29.3, 3.35, 17.9], [28.5, 3.4, 17.8]],
          on: function () { S.road(33, 15, 6); S.at(p, 11.5, 19.6, PI / 2); S.walk(p, [[18, 19.3], [25, 18.9]], 1.6, { end: false }); },
          cap: [[0.2, 4.2, 'Radio: There is a Brezza Spider on the waterfront with the keys in it.']] },
        { t: 4.9, home: true, ease: 'both', me: true, fov: 42, cam: [[16.4, 3.4, 21.6], [17.6, 3.7, 20.8]], look: at(p, 1.3),
          on: function () { S.at(p, 17.4, 19.2, PI / 2); S.walk(p, [[20.4, 18.8], [23, 18.4]], 1.45, { face: 1.7 }); },
          cap: [[0.3, 4, 'Radio: East, along the coast, to the launch at the next town.']] }
      ] };
    },
    // the launch comes at you with the town behind it, goes by, and on towards the islands
    close: function (S) {
      var v = S.v;
      return { mid: [1360, 4, 150], results: 5.8, shots: [
        { t: 11, fov: [40, 36], me: true, cam: [[1369.5, 1.75, 178], [1369.2, 1.95, 178.5]], look: function (S, k, out) { var q = v.boat.rpos || v.boat.pos; return out.set(q.x, q.y + 1.5, q.z); },
          on: function () { v.boat = launch(S, 1357.5, 128, 0, 12); S.drive(v.boat, [[1358.5, 150], [1360, 178], [1362, 215], [1364, 248]], 13, { end: true }); },
          cap: [[0.5, 5.4, 'Radio: No boats. All that money, and nobody at Halcyon thought to buy a boat.']] }
      ] };
    }
  });

  // ------------------------------------------------------------------ 4. Forty Paces: a morning at the market
  C.film('tail', {
    recap: ['The ledger repeats one entry: a courier, paid in cash every market day. That is today.',
      'Find him in the crowd, and let him lead you.'],
    open: function (S) {
      var p = S.p, v = S.v, TL = RP.Tail;
      return { mid: [6, 4, 14], mood: 0, shots: [
        { t: 4.6, title: true, dark: [0.9, 0], fov: [40, 38], cam: [[-33, 26, 57], [-25, 21, 50]], look: [[12, 3, 12], [14, 3, 14]] },
        // a stall on the waterfront: the fruit, then the people behind it
        { t: 4.9, fov: 32, sharp: [shift(2.6, 14, 0.3, 0.55), 1], cam: [[-18.7, 4.55, 20.2], [-17.9, 4.6, 19.7]], look: [[-13.6, 3.9, 19.9], [-9, 3.9, 19]],
          on: function () {
            v.a = v.a || [S.civ('civf1', -9, 17.5, 0, { tint: '#ffffff' }), S.civ('civm1', -9.8, 18.3, 0, { tint: '#c9d6e8' }), S.civ('civf3', 2, 18.8, 0, { tint: '#ead9c4' })];
            S.walk(v.a[0], [[-14, 17.2], [-20, 17]], 1.25, { end: false }); S.walk(v.a[1], [[-14.6, 18], [-21, 17.9]], 1.25, { end: false }); S.walk(v.a[2], [[-6, 18.4], [-14, 18]], 1.35, { end: false });
          },
          cap: [[0.3, 4.7, 'Radio: The ledger repeats one entry: the same courier, every market day, in cash.']] },
        // the crowd at the height of a hand: hats, cases, trousers. Never all three on one man
        { t: 4.4, fov: 31, sharp: [5, 0.9], cam: [[3.3, 3.3, 21.4], [4.4, 3.3, 21.3]], look: [[4.4, 3.4, 14], [5.5, 3.4, 14]],
          on: function () {
            if (!v.b) {
              v.b = [S.civ('civm1', 8, 17, 0, { tint: '#c9d6e8' }), S.civ('civm3', 0, 16.3, 0, { tint: '#a9b79a' }), S.civ('civf2', 10.6, 15.6, 0), S.civ('civm2', -2.6, 15.1, 0, { tint: '#b9c6d2' })];
              TL.carry(v.b[0], TL.caseMesh()); TL.hat(v.b[0]); TL.hat(v.b[1]); TL.carry(v.b[3], TL.caseMesh());
            }
            S.walk(v.b[0], [[4, 16.9], [-4, 16.8]], 1.3, { end: false }); S.walk(v.b[1], [[6, 16.2], [14, 16]], 1.2, { end: false }); S.walk(v.b[2], [[5, 15.5], [-4, 15.3]], 1.35, { end: false }); S.walk(v.b[3], [[5, 14.9], [13, 14.8]], 1.4, { end: false });
          },
          cap: [[0.2, 4, 'Radio: Somewhere in that crowd he is about to be paid.']] },
        // off the launch, onto the quay
        { t: 4.9, home: true, ease: 'both', me: true, fov: 42, cam: [[36.9, 3.5, 55.8], [36, 3.6, 53.4]], look: at(p, 1.3),
          on: function () { S.at(p, 33, 52, PI); S.walk(p, [[33.2, 50], [33.6, 47]], 1.35, { face: PI }); },
          cap: [[0.3, 3.8, 'Radio: Find him, and let him lead you.']] }
      ] };
    },
    // two endings: the case, now in the agent's hand, going off through the crowd; or the door she went in by
    close: function (S) {
      var p = S.p, v = S.v, m = RP.G.mission, mine = m.end === 'case', all = function (x, z) { RP.G.civilians.forEach(function (c) { if (c !== m.tl.him && c !== m.tl.aud && Math.hypot(c.pos.x - x, c.pos.z - z) < 40) c.away = false; }); };
      return { mid: [14, 4, 14], results: 5, shots: [ mine ?
        { t: 9.5, fov: [36, 34], me: true, sharp: [[2.3, 7], 0.9],
          cam: function (S, k, out) { var e = k < 0.4 ? k : 0.4 + 0.2 * (1 - Math.pow(1 - (k - 0.4) / 0.6, 3)); return out.set(-13.2 + 1.3 * 9.5 * e, 3.3 + 0.75 * M.smooth(k * 1.6 - 0.5), 15.95 + 0.25 * k); },
          look: function (S, k, out) { var q = p.rpos || p.pos, e = M.smooth(k * 1.8 - 0.5); return out.set(q.x + 0.12 * (1 - e), q.y + M.lerp(0.66, 1.05, e), q.z - 0.3 * (1 - e)); },
          on: function () {
            all(0, 16); if (!m.tl.has) RP.Tail.carry(p, RP.Tail.caseMesh()); S.at(p, -11, 17.1, PI / 2); S.walk(p, [[-4, 17.2], [6, 16.7], [16, 16.4]], 1.3, { end: false });
            v.b = [S.civ('civf3', 3, 15.6, 0), S.civ('civm3', 7.5, 18.1, 0), S.civ('civf2', 11, 15.2, 0), S.civ('civm1', -15, 15.2, 0)];
            S.walk(v.b[0], [[-6, 15.3], [-20, 15.4]], 1.3, { end: false }); S.walk(v.b[1], [[-4, 18.5], [-20, 18.2]], 1.2, { end: false }); S.walk(v.b[2], [[-4, 14.6], [-20, 14.6]], 1.35, { end: false }); S.walk(v.b[3], [[-4, 14.8], [14, 14.6]], 1.55, { end: false });
          } } :
        { t: 10, ease: 'out', fov: [38, 32], me: true, sharp: ['look', 0.7], cam: [[31.4, 4.5, 18.4], [33.3, 4.55, 16.3]], look: [[36.1, 4.4, 10.6], [36.5, 4.5, 10.6]],
          on: function () { all(36, 14); S.at(p, 30.6, 14.2, PI / 2); S.walk(p, [[35.9, 13.6]], 1.35); v.on = 0; },
          step: function (S, dt, t) { if (t > 2.6) S.gaze(p, t < 6.2 ? 0.95 : 0); if (t > 6.6 && !v.on) { v.on = 1; S.walk(p, [[44, 13.1], [54, 14]], 1.35, { start: true, end: false }); } } }
      ] };
    }
  });

  // ------------------------------------------------------------------ 5. The Blue Door
  C.film('door', {
    recap: ['Nora kept Halcyon\'s books for six years, and sent us every page. They have noticed.',
      'She is behind the blue door on the seafront. Get her out.'],
    open: function (S) {
      var p = S.p, v = S.v;
      return { mid: [6, 4, 12], mood: 1, shots: [
        { t: 4.8, title: true, dark: [0.9, 0], fov: [36, 34], cam: [[-12, 15, 178], [2, 12.5, 160]], look: [[6, 17, -10], [8, 16, -10]] },
        // the seafront: two men who look at every door
        { t: 5.2, fov: 31, sharp: [function () { return v.men ? on(v.men[0])() : 12; }, 1], cam: [[21, 3.75, 17.9], [20.6, 3.75, 17.6]], look: [[8.5, 4.1, 13.4], [9.6, 4.1, 13.5]],
          on: function () {
            v.men = v.men || [S.man('sentry', 2, 13.6, PI / 2), S.man('enforcer', 0.4, 14.8, PI / 2)]; S.at(v.men[0], 6.6, 13, PI / 2); S.at(v.men[1], 4.8, 14.6, PI / 2);
            S.walk(v.men[0], [[12, 13.4], [20, 14.6]], 1.35, { end: false }); S.walk(v.men[1], [[11, 14.9], [19, 16.2]], 1.35, { end: false });
          },
          cap: [[0.2, 5, 'Radio: Nora kept Halcyon\'s books for six years, and sent us every page. They have noticed.']] },
        // the door
        { t: 4.8, fov: [36, 33], sharp: ['look', 0.8], cam: [[32.4, 4.5, 17.4], [33.4, 4.55, 16]], look: [[36.4, 4.45, 10.6], [36.5, 4.5, 10.6]],
          on: function () { S.at(v.men[0], 31.4, 14.4, PI / 2); S.walk(v.men[0], [[36, 13.6], [43, 13]], 1.35, { end: false }); S.at(v.men[1], 28.6, 13.6, PI / 2); S.walk(v.men[1], [[35, 13], [42, 12.4]], 1.35, { end: false }); },
          cap: [[0.2, 4.6, 'Radio: She is behind the blue door on the seafront. They have walked past it twice.']] },
        { t: 4.9, home: true, ease: 'both', me: true, fov: 42, cam: [[-32.4, 3.5, 18], [-30.2, 3.7, 17.3]], look: at(p, 1.3),
          on: function () { S.at(p, -27.2, 15.6, PI / 2); S.walk(p, [[-25, 15.3], [-22, 15]], 1.35, { face: PI / 2 }); },
          cap: [[0.3, 4, 'Radio: She cannot fight, but she knows every stair in this town.']] }
      ] };
    },
    // "I want to see the lights come on": the two of them in the last of the sun; then it is gone, the launch lies adrift with its
    // bow to the town, and they do: the street lamps first, then one room after the other
    close: function (S) {
      var v = S.v, drift = function () { var n = RP.G.mission.tl.nora; if (n) { n.pos.copy(v.boat.pos); n.ppos = n.rpos = null; } };
      return { mid: [4, 6, 20], results: 11, shots: [
        { t: 4.6, fov: [40, 38], me: true, mid: [-35, 2, 119], dark: [0, 0.7], cam: [[-30.2, 2.15, 115.6], [-30.9, 2.05, 115.2]], look: [[-35.6, 1.35, 119.8], [-35.7, 1.4, 119.9]],
          on: function () { v.boat = launch(S, -35, 119, PI - 0.3, 0.6); v.boat.film = function (c, dt) { RP.Vehicles.drive(c, dt, 0, 0, false); }; }, step: drift },
        { t: 12, ease: 'both', fov: [42, 38], me: true, dark: [0.8, 0], cam: [[-37.4, 1.75, 122.7], [-37.7, 2.1, 124]], look: [[-22.6, 1.5, 90], [-23.4, 2.3, 90]],
          on: function () { RP.Sky.evening(0.6, 0, 0.05); },
          step: function (S, dt, t) { drift(); RP.Sky.evening(0.6 + 0.4 * M.smooth(t / 9), 1.6 * M.smooth((t - 2.6) / 7.5), 0.05 + 3 * M.smooth((t - 1.8) / 0.9)); } }
      ] };
    }
  });
})();
