/*
 * 3. Wedding Cake (BIBLE.md): four tiers across the Village, then a speech and a lock at the same time.
 * The speech is the game of this mission. `room` (0 to 1) is how many are looking at Jonah. It drains; his answers fill it. Mara has three pins
 * to hold, and while her hand is in the case a room under half full starts to notice her (`sus`). So: talk it up, switch, pick, switch back.
 * Whoever you aren't playing goes on by themselves: Jonah says small things, Mara picks slowly, and stops while people look.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, TABLE = 'washingtonArch';
  var C = { knock: 0.02, slide: 8.5, slideK: 0.1 };                          // share of the cake lost per m/s of a knock; m/s2 sideways it stands; share lost a second at twice that
  var S = { drain: 0.013, drainAlone: 0.032, pin: 7, slow: 2.6, safe: 0.5, notice: 0.13, calm: 0.05, late: 170 };   // a second: room lost while you talk, while he's alone; s a pin takes, times that by herself; room she's safe above; how fast they notice, forget; s until the real best man
  function van(mm, at) { return K.car(mm, 'van', 'cakeVan', K.curb(at), '#e9e6dc'); }
  function plaza(f, r) { return K.by(TABLE, r, f); }                             // the round square south of the arch

  function feel(mm, dt) {                                                      // what the cake feels: the van's own change of speed, a little smoothed
    var v = mm.cars.van, fx, fz; if (!v) return; if (v.vel) { fx = v.vel.x; fz = v.vel.z; } else { fx = Math.sin(v.yaw) * (v.v || 0); fz = Math.cos(v.yaw) * (v.v || 0); }
    if (mm.vx != null && dt > 0) { var a = Math.min(30, Math.hypot(fx - mm.vx, fz - mm.vz) / dt); mm.g += (a - mm.g) * Math.min(1, 7 * dt); } mm.vx = fx; mm.vz = fz;
    if (mm.g > C.slide && K.in(v)) { mm.cake -= (mm.g / C.slide - 1) * C.slideK * dt; K.bark('slide'); mm.smooth = 0; } else if ((mm.smooth += dt) > 25 && K.speed() > 6) { mm.smooth = 0; K.bark('neat'); }
    mm.cake = Math.max(0, mm.cake); K.meter('Cake', mm.cake, mm.cake < 0.45);
  }
  RP.on('crash', function (e) { var mm = K.now; if (mm && mm.id === 'wedding-cake' && mm.riding && e && e.v === mm.cars.van) { mm.cake -= Math.max(0, (e.dv || 0) - 1) * C.knock; mm.g = 0; } });

  function round(mm) {                                                         // one round of the speech after another
    if (mm.over3) return; mm.n++; var s = mm.n <= 5 ? 'say' + mm.n : 'more';
    K.say(mm, s, { do: { room: function (n) { mm.room = Math.max(0, Math.min(1, mm.room + n / 100)); } }, then: function () { mm.pause = mm.n < 5 ? 1.2 : 3.5; } });
  }
  function finish(mm, how) { if (mm.over3) return; mm.over3 = how; T.hush(); K.unuse(mm, 'pin'); K.both(mm, false); K.meter(null); mm.got = how !== 'caught' && mm.pins >= 3; K.say(mm, how, { do: { run: function () { mm.run = true; } }, then: function () { mm.run = true; } }); }

  // ---- Great Jones Street: three ushers, one of them hungry
  var MEET = { x: 1140, z: 3309 }, FROM = { x: 1215, z: 3313 }, GUN = 'corsa';
  function face(e, a) { e.yaw = Math.atan2(a.x - e.pos.x, a.z - e.pos.z); if (e.post) e.post.yaw = e.yaw; }
  function kerb() { if (RP.Parked && RP.Parked.clearAt) [4, 11, 18].forEach(function (f) { var o = K.spot('', MEET, f, 1); RP.Parked.clearAt(o.x, o.z, 6); }); }   // nobody parks where they stand
  function usher(mm, i) { var e = K.guard(mm, 'usher' + i, K.spot('', MEET, 12 + i * 0.8, 0.2 + i * 1.7), { type: 'crook', kind: 'guest', body: ['nym18', 'nym14', 'nym19'][i], name: i === 2 ? 'Gerald' : 'Usher', passive: true }), a = K.curb(MEET); if (e) { face(e, a); T.as[i === 2 ? 'usher2' : i ? 'usher1' : 'usher'] = e; } return e; }
  // out of the car, and the three of them in the picture: from beside your own shoulder, not from behind the car
  function meet(mm) {
    var v = K.car0(), p = RP.G.player, q = K.spot('', MEET, 7.5, 1.5), y = q.y || 0; if (v) { K.halt(v); RP.Vehicles.exit(p); K.put(v, K.curb(MEET)); }
    K.be('jonah', { x: q.x, y: q.y, z: q.z, yaw: K.curb(MEET).yaw }); K.lock(true); kerb(); for (var k in mm.men) if (mm.men[k].pos) face(mm.men[k], q); var a = K.spot('', MEET, 5.4, 3.1), b = K.spot('', MEET, 13, 1.5); K.shot({ x: a.x, y: y + 1.85, z: a.z }, { x: b.x, y: y + 1.25, z: b.z }, 46, 0.08);
  }
  function rouse(g) { if (!g || !g.alive || g.ko) return; g.passive = false; if (RP.AI.alertGuard) RP.AI.alertGuard(g, RP.G.player.pos, true); }
  function brawl(mm) { if (mm.fight) return; mm.fight = true; K.once(mm, 'fight'); [0, 1, 2].forEach(function (i) { if (i < 2 || !mm.sent) rouse(mm.men['usher' + i]); }); }
  function sitdown(mm) { var g = mm.men.usher2; if (!g) return; T.set('geraldate'); delete mm.men.usher2; mm.men.gerald = g; g.passive = true; if (g.actor && g.actor.act) g.actor.act('sit', { fade: 0.4 }); }
  function arm(mm) { var p = RP.G.player; if (mm.armed) return; mm.armed = true; mm.own = !!(p.inv && p.inv[GUN]); if (RP.Player && RP.Player.give) RP.Player.give(p, GUN, 36); }
  function disarm(mm) { var p = RP.G.player; if (!mm.armed || mm.own || !p.inv) return; mm.armed = false; if (p.cur === GUN && RP.Player.equip) RP.Player.equip(p, 'fists', true); delete p.inv[GUN]; }

  K.mission({
    id: 'wedding-cake', num: 3, title: 'Wedding Cake', kind: 'story', who: 'jonah', giver: 'nell', at: 'diner', needs: ['lunch-rush'], pay: 900,
    people: ['nell', 'nyf07', 'nym14', 'nym18', 'nym19'],
    blurb: "Hale's lawyer marries under the Washington Square Arch today, with forty stolen buildings in a case under the table. The cake is ours.",
    setup: function (mm) { mm.cake = 1; mm.g = 0; mm.smooth = 0; K.be('jonah'); },
    steps: [
      { id: 'ride', text: 'Drive the cake to Washington Square', sub: 'Hard corners and hard braking cost sugar.', at: function () { var a = K.at(TABLE); return { x: a.x, z: a.z - 22, r: 14 }; }, checkpoint: true,
        enter: function (mm) {
          var v = van(mm, 'diner'); if (mm.retry) { mm.cake = 1; K.sit(v); } mm.riding = true; mm.drove = 0; mm.vx = null; if (!mm.retry) K.person(mm, 'nell', K.spot('street', 'diner', 3, 4));
          mm.called = false; T.as.mara = v; v.car = v; if (!mm.retry) K.toward(v.pos);                             // (she's in the back, so she is always near enough to be heard)
          K.say(mm, 'open');
        },
        check: function (mm, dt) {
          var v = mm.cars.van; feel(mm, dt); if (K.in(v)) { mm.drove += K.speed() * dt; if (mm.drove > 60) K.once(mm, 'ride'); }
          if (!mm.called && mm.drove > 1100) { mm.called = true; if (T.flag('decoyvan')) { K.wantedOff(); K.patrol(false); K.say(mm, 'decoy'); } else { K.say(mm, 'van'); K.wanted({ level: 1, easy: true, car: { kind: 'van', color: '#e9e6dc' } }); } }
          return K.in(v) && K.near({ x: K.at(TABLE).x, z: K.at(TABLE).z - 22 }, 18) && K.speed() < 3 && K.calm();
        },
        fail: function (mm) { var v = mm.cars.van; return v && v.dead ? 'The cake went down with the van' : null; } },

      { id: 'carry', text: 'Carry in the cake', at: function () { return plaza(34, 4); }, checkpoint: true,
        enter: function (mm) {
          mm.riding = false; K.patrol(true); delete T.as.mara; if (mm.retry) K.be('jonah', plaza(0, 0)); K.meter(null); K.holds(mm, 'cake', null, 14); if (mm.cake < 0.45) T.set('ruined');
          K.person(mm, 'cole', plaza(30, 0), 'guest'); K.person(mm, 'philippa', plaza(30, 1.4), 'guest'); K.person(mm, 'guest', plaza(37, 5), 'guest'); K.person(mm, 'mara', plaza(20, 6));
          for (var i = 0; i < 22; i++) K.person(mm, 'g' + i, { x: K.at(TABLE).x - 9 + (i % 8) * 2.5, z: K.at(TABLE).z + 38.4 + (i >> 3) * 1.4, yaw: Math.PI }, 'guest');
          K.say(mm, 'arrive'); K.use(mm, 'cake', plaza(34, 4), 'Put the cake down', 1.2, function () { mm.down = true; K.holds(mm, null); });
        },
        check: function (mm) { return mm.down; } },

      { id: 'speech', text: 'Keep them looking at Jonah until Mara has the case open', sub: { keys: 'Change over: {switch}. As Mara, hold {interact} at the lock. She is safe while the room is more than half full.', pad: 'Change over: {switch}. As Mara, hold {interact} at the lock. She is safe while the room is more than half full.', touch: 'The button with two heads changes over. She is safe above half.' }, at: null, checkpoint: true,
        enter: function (mm) {
          if (mm.retry) { ['cole', 'philippa', 'guest'].forEach(function (k, i) { K.person(mm, k, plaza(30 + i, i * 1.4), 'guest'); }); }
          mm.room = 0.55; mm.sus = 0; mm.pins = 0; mm.pin = 0; mm.n = 0; mm.pause = 0; mm.talkT = 0; mm.over3 = null; mm.run = false; mm.low = 1; mm.speaking = false;
          var mic = plaza(28, -3), cs = plaza(31, 3); mic.yaw = 0; mm.mic = mic; mm.lock = cs; K.be('jonah', mic); K.person(mm, 'mara', cs);
          K.say(mm, 'mistake', { do: { speech: function () { mm.speaking = true; K.both(mm, true); round(mm); } } });
        },
        check: function (mm, dt) {
          if (!mm.speaking) return false; if (mm.over3) { K.unuse(mm, 'lock'); return mm.run; } mm.talkT += dt; var me = K.who(), her = me === 'mara';
          if (her !== mm.wasHer) { mm.wasHer = her; if (her) { K.use(mm, 'lock', mm.lock, 'Pick the lock', 99, function () {}); K.gone(mm, 'mara'); T.as.jonah = K.person(mm, 'jonah', mm.mic); } else { K.unuse(mm, 'lock'); K.gone(mm, 'jonah'); K.person(mm, 'mara', mm.lock); } }
          mm.room = Math.max(0, mm.room - (her ? S.drainAlone : S.drain) * dt); if (mm.talkT > 6) mm.low = Math.min(mm.low, mm.room);
          // the lock: hers to hold, or she goes on by herself and stops while they look
          var hand = false; if (her) hand = K.near(mm.lock, 2.6) && RP.In.down('interact'); else hand = mm.room > S.safe;
          if (hand && mm.pins < 3) { mm.pin += dt / (S.pin * (her ? 1 : S.slow)); if (mm.pin >= 1) { mm.pin = 0; mm.pins++; if (mm.pins < 3) K.once(mm, 'pin' + mm.pins); } }
          mm.sus = Math.max(0, Math.min(1, mm.sus + (hand && mm.room < S.safe ? S.notice * (1.6 - mm.room) : -S.calm) * dt));
          if (her) K.meter(mm.pins < 3 ? 'Lock' : null, (mm.pins + mm.pin) / 3, mm.room < S.safe); else K.meter('The room', mm.room, mm.room < S.safe);
          if (mm.room < 0.35) K.bark('drift');
          if (mm.sus >= 1) { finish(mm, 'caught'); return false; } if (mm.pins >= 3) { if (!mm.told3) { mm.told3 = true; T.hush(); K.say(mm, 'pin3', { then: function () { finish(mm, 'bestman'); } }); } return false; }
          if (mm.talkT > S.late + (T.flag('bestcards') ? 60 : 0)) { finish(mm, 'bestman'); return false; }
          if (!T.busy(1)) { mm.pause -= dt; if (mm.pause <= 0) round(mm); } return false;
        } },

      { id: 'getaway', text: 'Take the wedding car and get away', sub: 'It has eleven tin cans tied to it. Everyone can hear you.', at: function () { var c = K.now && K.now.cars.limo; return !c || c.dead || K.car0() ? null : { x: c.pos.x, y: c.pos.y, z: c.pos.z, r: 3 }; }, checkpoint: true,
        enter: function (mm) {
          if (mm.got == null) mm.got = true; mm.cans = 11; mm.canT = null; mm.goneT = 0; mm.next = 0; K.meter(null); var c = K.car(mm, 'limo', 'weddingCar', K.curb({ x: K.at(TABLE).x + 25, z: K.at(TABLE).z - 20 }), '#f4f1ea'); if (mm.retry) { K.be('jonah'); K.sit(c); }
          K.say(mm, 'car'); K.gone(mm, 'mara'); T.as.mara = c; c.car = c;
        },
        check: function (mm, dt) {
          var c = mm.cars.limo, v = K.car0(); if (!v) return false; if (v !== c) mm.cans = 0; T.as.mara = v; v.car = v;
          if (mm.canT == null) { mm.canT = 0; K.wanted({ level: 1, car: { kind: 'saloon', color: '#f4f1ea' } }); } mm.canT += dt;
          if (mm.cans > 0) {                                                      // while they rattle, the Patrol always knows
            if (mm.canT > 4) K.once(mm, 'cans', { then: function () { if (mm.cans > 0) K.use(mm, 'cut', function () { return RP.G.player.pos; }, 'Mara cuts the cans', 3, function () { mm.cans = 0; }); } });
            var curb = RP.City && RP.City.kind && RP.City.kind(v.pos.x, v.pos.z), up = curb === 1 || curb === 3 || curb === 6; if (up && !mm.wasUp && K.speed() > 6) mm.cans -= 4; mm.wasUp = up;
            mm.next -= dt; if (mm.next <= 0) { mm.next = 5; K.wanted({ level: 1, noise: true }); if (mm.cans > 0) RP.emit('scene', 'cans', mm.cans); } K.meter('Tin cans', Math.max(0, mm.cans) / 11);
            if (mm.cans <= 0) { K.unuse(mm, 'cut'); mm.quiet = mm.canT; K.meter(null); if (v === c) K.once(mm, 'cansoff'); } return false;
          }
          mm.goneT = K.heat() === 0 ? mm.goneT + dt : 0; return mm.goneT > 1.5 && K.to(TABLE) > 250;
        },
        fail: function (mm) { return mm.cars.limo && mm.cars.limo.dead && !K.car0() && K.heat() > 0 && K.near(TABLE, 60) ? 'They got you at the altar' : null; } },

      // the groom wants his things back: the first gunfight of the story, with his own gun out of his own glovebox. What you tell his ushers says how many of the three you fight
      { id: 'cole', text: 'Say no to the groom on Great Jones Street', sub: 'His ushers are waiting. All three of them.', at: function () { return K.curb(MEET); }, checkpoint: true,
        enter: function (mm) {
          var c = K.car(mm, 'limo', 'weddingCar', K.curb({ x: K.at(TABLE).x + 25, z: K.at(TABLE).z - 20 }), '#f4f1ea'); if (mm.got == null) mm.got = true; T.set('gotbook', mm.got); T.set('geraldate', false);
          RP.emit('scene', 'cans', 0); K.wantedOff(); K.patrol(false); K.be('jonah'); if (mm.retry) { K.put(c, K.curb(FROM)); K.sit(c); } K.vest(); mm.cutT = 0; kerb(); mm.met = mm.fight = mm.sent = false; T.as.mara = K.car0() || c; T.as.mara.car = T.as.mara;
          for (var i = 0; i < 3; i++) usher(mm, i); K.car(mm, 'theirs', 'saloon', K.spot('', MEET, 21, 0.4), '#1d1f24'); K.say(mm, mm.retry ? 'cole2' : 'cole1', { then: function () { if (!mm.retry) K.say(mm, 'cole2', { then: function () { arm(mm); } }); else arm(mm); } });
        },
        check: function (mm, dt) {
          var v = K.car0(), g; if (v) { T.as.mara = v; v.car = v; }
          if (mm.cutT < 1 && (mm.cutT += dt) >= 1) { RP.emit('scene', 'cans', 0); kerb(); }   // (a car set down here again has its tins back on)
          if (!mm.met) { if (K.to(K.curb(MEET)) < 13 && K.speed() < 2.5) { mm.met = true; T.hush(); arm(mm); meet(mm); K.say(mm, 'men', { do: { look: function () { K.look(mm.men.usher, 2.9); }, look2: function () { K.look(mm.men.gerald || mm.men.usher2, 2.7); }, eats: function () { sitdown(mm); }, goes: function () { mm.sent = true; mm.back = 16; }, all: function () {} }, then: function () { K.shot(null); K.lock(false); brawl(mm); } }); } else if (K.up(mm, 'usher') < 3 || mm.hit) { mm.met = true; arm(mm); brawl(mm); } return false; }
          if (mm.sent && mm.men.usher2 && !mm.home) { mm.back -= dt; if (mm.back > 0) K.go(mm.walk || (mm.walk = {}), mm.men.usher2, K.spot('', MEET, 40, 4), 4, dt); else { mm.home = true; K.once(mm, 'back'); rouse(mm.men.usher2); } }
          if (!mm.fight) return false; for (var k in mm.men) { g = mm.men[k]; if (/^usher/.test(k) && (!g.alive || g.ko) && !g.said) { g.said = true; K.bark('sit'); } }
          return K.up(mm, 'usher') === 0 && !(mm.sent && !mm.home) || K.to(K.curb(MEET)) > 170;
        } },

      { id: 'end', text: '', film: ['mara', 'gerald', 'usher2'], enter: function (mm) { disarm(mm); if (!mm.got) mm.payOff = 400; K.say(mm, mm.got ? 'end' : 'endlost', { then: function () { mm.over = true; } }); }, check: function (mm) { return mm.over; } }
    ],
    reward: function (mm) { return 900 - (mm.payOff || 0); },
    medals: [
      { id: 'tiers', text: 'Four tiers: most of the cake got there', test: function (mm) { return mm.cake >= 0.8; } },
      { id: 'eye', text: 'Not a dry eye: the room never under half', test: function (mm) { return mm.got && mm.low >= 0.5; } },
      { id: 'quiet', text: 'Quiet couple: rid of the cans in 30 seconds', test: function (mm) { return mm.quiet != null && mm.quiet <= 30; } }
    ]
  });
})();
