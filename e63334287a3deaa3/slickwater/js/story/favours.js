/*
 * Marlow's favours (BIBLE.md 7), after 8. Evidence. She can't ask, so she loses a file on a bench; the city's tip line pays. Three, each a question of its own:
 *   favour-stamp  a man on foot who hears shoes: stand still when he turns round · favour-tow  her own car, out of the pound of mission 1: ask Pete, or go
 *   favour-door   an old man who must not notice that you're losing a van. Lines: lines/favours.js; {?her} there is Mara. mm.told: you told her the truth
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, G = RP.G;
  function on(p, f, r) { return K.spot('', p, f, r == null ? 4.4 : r); }
  function at(p, f) { var c = K.curb(p); return { x: c.x + Math.sin(c.yaw) * f, y: c.y, z: c.z + Math.cos(c.yaw) * f, yaw: c.yaw }; }
  function start(mm) { T.set('her', K.who() === 'mara'); mm.told = false; }
  var SAY = { told: function () { K.now.told = true; }, read: function () { T.set('read', true); }, nice: function () { K.now.nice = true; }, bell: function () { K.now.bell = true; } };
  function wheels(mm, p) { if (!K.car0() && !(mm.cars.ride && !mm.cars.ride.dead && K.off(mm.cars.ride) < 120)) { if (mm.cars.ride) K.put(mm.cars.ride, p); else K.car(mm, 'ride', 'saloon', p, '#5b6470'); } }
  // on the pavement of the way from a to b, s metres along it
  function way(a, b) { a = K.curb(a); b = K.curb(b); var r = RP.Roads.route(a.x, a.z, b.x, b.z, a.y || 0, b.y || 0), P = r ? r.P : [a.x, a.z, b.x, b.z]; return function (s) { for (var i = 0; i < P.length - 2; i += 2) { var l = Math.hypot(P[i + 2] - P[i], P[i + 3] - P[i + 1]); if (s <= l && l > 0.01) { var t = s / l, w = Math.atan2(P[i + 2] - P[i], P[i + 3] - P[i + 1]), c = K.curb({ x: P[i] + (P[i + 2] - P[i]) * t, y: a.y, z: P[i + 1] + (P[i + 3] - P[i + 1]) * t }, w); return { x: c.x - Math.cos(c.yaw) * 4.4, y: c.y, z: c.z + Math.sin(c.yaw) * 4.4, yaw: c.yaw }; } s -= l; } return on(b, 0); }; }
  function step(mm, m, g, pace, dt) {                                          // on foot to g, round what's in the way
    m.wait = 9; m.pace = pace; if (!RP.AI.stepCivs || !RP.W || !RP.W.path) { var dx = g.x - m.pos.x, dz = g.z - m.pos.z, l = Math.hypot(dx, dz) || 1, s = Math.min(l, pace * dt); m.pos.x += dx / l * s; m.pos.z += dz / l * s; return; }
    if ((mm.hop = (mm.hop || 0) - dt) > 0) return; mm.hop = 0.5; var P = RP.W.path(m.pos.x, m.pos.z, g.x, g.z, 2500, m.pos.y); m.path = P && P.length > 1 ? P : [{ x: g.x, z: g.z }]; m.pathI = P && P.length > 1 && !P.snapped ? 1 : 0; m.stuckT = 0;
  }
  K.way = way; K.go = step;                                                    // (js/story/strangers.js uses both)
  // the last step of all three: Marlow on her bench, not meeting anybody
  function bench(p, enter) {
    return { id: 'end', sights: false, text: '', at: null, enter: function (mm) { K.meter(null); K.lock(true); seat(mm, p); var c = K.curb(p), m = K.meet(mm, 'marlow', on(p, 2, 6), 2.1, c.yaw + Math.PI / 2); if (m && m.actor && m.actor.playFull) m.actor.playFull('sitIdle', { loop: true, hold: true }); if (enter) enter(mm); K.say(mm, 'end', { do: SAY, then: function () { mm.over = true; } }); },
      check: function (mm) { if (!mm.over) return false; K.lock(false); return true; } };
  }
  function seat(mm, p) { K.dress(mm, 'bench ' + p, p, 2, function (L) { L.add('ybench', -6.05, 0, Math.PI / 2, { solid: false }); }); }
  function favour(o) { K.mission(Object.assign({ num: 0, kind: 'side', giver: 'marlow', medals: [{ id: 'told', text: 'Told her the truth', test: function (mm) { return mm.told; } }] }, o)); }

  // ------------------------------------------------------------------ 1: a notary who hears shoes
  var A = 'cityHall', B = 'federalHall', LONG = 210, W = null;
  favour({ id: 'favour-stamp', people: ['marlow', 'nym23'], title: 'Walking Distance', at: A, needs: ['evidence'], pay: 600, blurb: 'Detective Marlow has lost a file on a bench. She is very careless. It is about a notary who knows her face, and doesn’t know yours.',
    steps: [
      { id: 'file', text: 'Find the file on the bench', at: function () { return on(A, 2, 5.6); },
        enter: function (mm) { start(mm); seat(mm, A); K.say(mm, 'open'); K.use(mm, 'file', on(A, 2, 5.6), 'Pick up the file', 0.4, function () { K.say(mm, 'file', { then: function () { mm.read = true; } }); }, function () { return !!mm.said.open && !G.player.vehicle; }); },
        check: function (mm) { return mm.read; } },
      { id: 'tail', sights: false, text: 'Follow him on foot', sub: 'When he turns around, stand still.', checkpoint: true, at: function () { return K.now.men.finch ? K.now.men.finch.pos : on(A, 4); },
        enter: function (mm) { K.unuse(mm, 'file'); W = way(A, B); K.gone(mm, 'finch'); var g = W(22); K.person(mm, 'finch', g); mm.s = 22; mm.sus = 0; mm.turn = 9; mm.look = 0; mm.lost = 0; mm.hop = 0; },
        check: function (mm, dt) {
          var m = mm.men.finch; if (!m) return false; var d = K.to(m.pos), v = K.speed(), g;
          if (mm.look > 0) {                                                   // he has turned round
            mm.look -= dt; m.path = null; m.wait = 9; if (mm.look < 2.5) { K.face(m); if (d < 45 && (v > 0.7 || G.player.vehicle)) mm.sus += dt * 0.75; } if (mm.look <= 0) mm.turn = 7 + Math.random() * 5;
          } else {
            mm.turn -= dt; mm.sus = Math.max(0, mm.sus - dt * 0.05); if (mm.turn <= 0 && mm.s < LONG - 12) { mm.look = 3.2; if (!T.busy()) K.bark('turn'); return false; }
            g = W(mm.s); if (Math.hypot(g.x - m.pos.x, g.z - m.pos.z) < 7) { mm.s = Math.min(LONG, mm.s + 9); g = W(mm.s); } step(mm, m, g, 1.75, dt);
            mm.stuck = mm.sx != null && Math.hypot(mm.sx - m.pos.x, mm.sz - m.pos.z) < 1 ? (mm.stuck || 0) + dt : 0; if (!mm.stuck) { mm.sx = m.pos.x; mm.sz = m.pos.z; } if (mm.stuck > 6) { mm.stuck = 0; mm.s = Math.min(LONG, mm.s + 9); if (d > 25) { m.pos.x = g.x; m.pos.z = g.z; } }
            if (d < 30) K.fill(mm, dt, 5, ['walk1', 'walk2', 'walk3'][Math.min(2, Math.floor(mm.s / 65))]);
          }
          if (d < 5) mm.sus += dt * 0.4; mm.lost = d > 65 ? mm.lost + dt : 0; K.meter('He hears you', Math.min(1, mm.sus), mm.sus > 0.6);
          g = W(LONG); if (mm.s < LONG || Math.hypot(g.x - m.pos.x, g.z - m.pos.z) > 8 && mm.t - (mm.t1 = mm.t1 || mm.t) < 25) return false; m.path = null; K.meter(null); return true;
        },
        fail: function (mm) { return mm.sus >= 1 ? 'He has run home, and locked the door. Twice' : mm.lost > 9 ? 'You lost him' : G.player.vehicle && K.now.men.finch && K.to(K.now.men.finch.pos) < 25 ? 'He heard a car' : null; } },
      { id: 'talk', sights: false, text: 'Go up to him', checkpoint: true, at: function () { return K.now.men.finch ? K.now.men.finch.pos : null; },
        enter: function (mm) { if (!W) W = way(A, B); K.face(K.person(mm, 'finch', W(LONG))); mm.envelope = false; }, check: function (mm) { var m = mm.men.finch; if (m && !mm.begun2 && K.to(m.pos) < 9 && !G.player.vehicle) { mm.begun2 = true; K.face(m); K.say(mm, 'stop', { then: function () { mm.envelope = true; } }); } return mm.envelope; } },
      { id: 'back', text: 'Take it to the bench by the river', checkpoint: true, at: 'seaport', enter: function (mm) { wheels(mm, K.curb(G.player.pos)); }, check: function (mm, dt) { K.fill(mm, dt, 8, 'back1'); return K.near(on('seaport', 2), 16) && K.speed() < 2 && !T.busy(1); } },
      bench('seaport')
    ] });

  // ------------------------------------------------------------------ 2: her own car
  function P(n) { return K.spot('pound.' + n, { x: 2693.7, y: 0, z: 4605.7 }, n === 'out' ? 60 : 0, n === 'car' ? 0 : 6); }
  function grey(mm) { return K.car(mm, 'grey', 'saloon', P('car'), '#7d8185'); }
  favour({ id: 'favour-tow', people: ['marlow', 'nym22'], title: 'Eleven Tickets', at: function () { return P('out'); }, needs: ['favour-stamp'], pay: 700, blurb: 'A detective’s car has been towed. She can’t report it: she would be the one taking the report. You know the way in.',
    steps: [
      { id: 'pete', text: 'Get the gray sedan out of the pound', sub: 'You could just ask.', at: function () { var m = K.now.men.pete; return m ? m.pos : P('pete'); },
        enter: function (mm) { start(mm); T.set('read', false); grey(mm); K.face(K.person(mm, 'pete', P('pete'), 'guard')); mm.bell = mm.nice = mm.asked = false; K.say(mm, 'open');
          K.use(mm, 'pete', function () { return mm.men.pete && mm.men.pete.pos; }, 'Talk to Pete', 0, function () { K.face(mm.men.pete); K.say(mm, 'pete', { do: SAY, then: function () { mm.asked = true; } }); }, function () { return !G.player.vehicle && !!mm.said.open; }); },
        check: function (mm) { if (K.in(mm.cars.grey)) { if (!mm.nice) mm.bell = true; return true; } return false; },
        fail: function (mm) { return mm.cars.grey && mm.cars.grey.dead ? 'She only had the one car' : null; } },
      { id: 'out', text: 'Drive it out', checkpoint: true, at: function () { return P('out'); },
        enter: function (mm) { K.unuse(mm, 'pete'); K.sit(grey(mm)); if (mm.bell) { RP.emit('alarm', 'pound'); K.wanted({ level: 1, car: { kind: 'saloon', color: '#7d8185' } }); } },
        check: function (mm, dt) { K.fill(mm, dt, 1.5, 'inside'); return K.in(mm.cars.grey) && K.to({ x: 2693.7, z: 4605.7 }) > 110; }, fail: function (mm) { return mm.cars.grey && mm.cars.grey.dead ? 'She only had the one car' : null; } },
      { id: 'seat', text: 'Bring it to the bench', sub: 'In one piece. She has only the one.', checkpoint: true, at: function () { return on('littleItaly', 2); },
        enter: function (mm) { if (mm.retry) K.sit(grey(mm)); },
        check: function (mm, dt) {
          if (!K.in(mm.cars.grey)) return false; if (K.heat() === 0) { if (!mm.said.seat) K.fill(mm, dt, 5, 'seat'); else K.fill(mm, dt, 16, mm.said.tail1 ? 'tail2' : 'tail1'); }
          return !!mm.said.seat && K.near(on('littleItaly', 2), 18) && K.speed() < 1.5 && K.heat() === 0 && !T.busy(1);
        }, fail: function (mm) { return mm.cars.grey && mm.cars.grey.dead ? 'She only had the one car' : null; } },
      bench('littleItaly')
    ] });
  // ------------------------------------------------------------------ 3: a man of doors
  var D = 'lincolnCenter', E = 'bryantPark', FREE = 9;
  function chase(mm) { K.drive(mm, K.car(mm, 'van', 'bastionTruck', at(D, -46), '#8d9094'), mm.go = { to: function () { return K.car0() || G.player; }, near: 16, speed: 14.5, wild: 0.4, trail: true }); }
  favour({ id: 'favour-door', people: ['marlow', 'nym16'], title: 'A Man of Doors', at: D, needs: ['favour-tow'], pay: 800, blurb: 'Cyril opened the same door for forty-one years, and he remembers who came through it. Bastion would like him not to.',
    steps: [
      { id: 'word', text: 'Find Cyril', at: function () { return K.now.men.cyril ? K.now.men.cyril.pos : on(D, 6); },
        enter: function (mm) { start(mm); K.face(K.person(mm, 'cyril', on(D, 6))); wheels(mm, at(D, -8)); K.say(mm, 'open'); K.use(mm, 'word', function () { return mm.men.cyril && mm.men.cyril.pos; }, 'Hold the door for him', 0, function () { K.face(mm.men.cyril); K.say(mm, 'word', { then: function () { mm.met = true; } }); }, function () { return !!mm.said.open && !G.player.vehicle; }); },
        check: function (mm, dt) { if (!mm.met) return false; var v = K.car0(), m = mm.men.cyril; if (!mm.toldIn) { mm.toldIn = true; RP.HUD && RP.HUD.objective && RP.HUD.objective('Get in the car with him', ''); } if (!v) { if (m) K.along(mm, 'cyril', dt, 2); return false; } return K.speed() < 1.5; } },
      { id: 'ride', text: 'Lose the van, gently', sub: 'He must not notice. Turn often, and don’t brake hard.', checkpoint: true, at: function () { return K.now.free ? on(E, 2) : null; },
        enter: function (mm) { K.unuse(mm, 'word'); if (!K.car0()) K.sit(mm.cars.ride || K.car(mm, 'ride', 'saloon', at(D, -8), '#5b6470')); mm.care = 1; mm.v0 = 0; mm.out = 0; mm.free = false; mm.back = 0; mm.said.shake = mm.said.shake2 = false; mm.n = 0; if (mm.cars.van) K.put(mm.cars.van, at(D, -46)); chase(mm); },
        check: function (mm, dt) {
          var v = K.car0(); if (!v) return false; if (T.as.cyril !== v) { K.gone(mm, 'cyril'); T.as.cyril = v; v.car = v; }
          var sp = K.speed(), l = K.jolt(mm, dt), d = mm.cars.van ? K.off(mm.cars.van) : 999; if (l) { mm.care -= l; if (!T.busy()) K.bark('rough'); } else mm.care = Math.min(1, mm.care + dt * 0.012); K.meter('Cyril’s heart', Math.max(0, mm.care), mm.care < 0.5);
          if (!mm.free && mm.back > 0) {                                           // lost it once. It comes back
            if (!T.busy()) mm.back -= dt; if (mm.back <= 0) { var b = K.curb({ x: v.pos.x - Math.sin(v.yaw) * 75, y: v.pos.y, z: v.pos.z - Math.cos(v.yaw) * 75 }, v.yaw); K.car(mm, 'van', 'bastionTruck', b, '#8d9094'); K.put(mm.cars.van, b); chase(mm); mm.out = 0; mm.still = 0; K.bark('again'); }
          } else if (!mm.free) {
            mm.out = d > 130 ? mm.out + dt : 0; if (mm.out > FREE) { mm.out = 0; K.halt(mm.cars.van); if (!mm.said.shake) { mm.back = 14; K.say(mm, 'shake'); } else { mm.free = true; K.say(mm, 'shake2'); if (RP.HUD && RP.HUD.objective) RP.HUD.objective('Bring him to Marlow', 'Gently.'); } }
          }
          mm.still = T.busy() ? 0 : (mm.still || 0) + dt; if (mm.n < 3 && mm.still > [5, 14, 16][mm.n]) { mm.n++; mm.still = 0; K.say(mm, 'ride' + mm.n); }
          return mm.free && !!mm.said.shake2 && K.near(on(E, 2), 18) && sp < 1.5 && !T.busy(1);
        },
        fail: function (mm) { var v = K.car0(); return v && v.dead ? 'Cyril is taking the bus' : mm.care <= 0 ? 'Cyril would like to walk, please' : null; } },
      bench(E, function (mm) { delete T.as.cyril; K.person(mm, 'cyril', on(E, 4)); })
    ], clear: function () { delete T.as.cyril; } });
})();
