/* 2. Lunch Rush (BIBLE.md): Mara takes soup to three offices and leaves with who bought her father's loan. Three rooms, three ways of
   getting something: a lock, a lie (or a window, or a tray), and being looked straight through. */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, LAW = { x: 1012, z: 5470 };
  var RUN = 13;                                        // m/s a hot lunch expects of you, plus a minute to find the door
  function bike(mm, at) { return K.car(mm, 'bike', 'ebike', K.curb(at, at.yaw), '#c9522f'); }
  // the middle of the long rides is left out (K.hop): where each goes on, 550 m from its door, and 750 m from Doyers Street
  var NEAR = { one: { x: 1517, z: 4795.3, yaw: 5.314 }, two: { x: 987.3, z: 4744.1, yaw: 6.204 }, bend: { x: 1458.5, z: 4940, yaw: 2.985 } }, TAIL = { x: 1450.6, z: 4989.4, yaw: 3 };   // (TAIL: Bastion's truck, 50 m behind you there)
  function onto(mm, at) { var b = bike(mm, at), p = b.pos; if (K.who() !== 'mara') K.be('mara', { x: p.x, y: p.y, z: p.z, yaw: b.yaw }); K.sit(b); }   // a retry begins there, on the bike
  function chase(mm) { K.drive(mm, mm.cars.bastion0, { to: function () { return RP.G.player; }, near: 9, speed: 10.6, wild: 0.5 }); }
  function metres(a, b) { var r = RP.Roads && RP.Roads.route(a.x, a.z, b.x, b.z); return r ? r.L : 1300; }
  function leg(mm, from, to) { mm.hotT = metres(K.at(from), K.at(to)) / RUN + 60; mm.wasCold = false; }
  function soup(mm, dt) { if (mm.hotT == null || mm.wasCold) return; mm.hotT -= dt; K.meter('Soup', Math.max(0, mm.hotT / 150), mm.hotT < 25); if (mm.hotT <= 0) { mm.wasCold = true; mm.cold = (mm.cold || 0) + 1; K.meter(null); K.bark('cold'); } }
  function given(mm, here) { mm.hotT = null; K.meter(null); K.holds(mm, here ? 'bag' : null, '#a98558'); }   // (here: she still has it in her hand)
  // the elbow of Doyers Street: Winnie's chair stands under the barber's pole of number 15, and whoever runs by can't see round the corner until he's round it
  var DOY = { x: 1404.9, z: 4725.0, yaw: 2.06 };
  function low(x, z) { var W = RP.W; return W && W.ground ? W.ground(x, z, (W.terrainH ? W.terrainH(x, z) : 0) + 1.4).y : 0; }
  function chair(f, r) { var s = Math.sin(DOY.yaw), c = Math.cos(DOY.yaw), x = DOY.x + s * f + c * r, z = DOY.z + c * f - s * r; return { x: x, y: low(x, z), z: z, yaw: DOY.yaw }; }
  function shop(mm) {
    K.person(mm, 'winnie', chair(-0.75, 1));   // (behind the chair, both feet on the sidewalk)
    mm.lots = mm.lots || []; if (!RP.Yard || !RP.Yard.lot || mm.lots.some(function (l) { return l.id === 'chair'; })) return;
    try { var q = chair(-0.3, 0), L = RP.Yard.lot('story chair', { x: q.x, z: q.z, yaw: q.yaw }); L.add('foldchair', 0, 0, 0, { y: q.y }); L.done(); L.near(true); L.id = 'chair'; mm.lots.push(L); } catch (e) { console.error(e); }
  }
  function sit() { var p = RP.G.player; if (p.vel) p.vel.set(0, 0, 0); if (p.cur && p.cur !== 'fists' && RP.Player.equip) RP.Player.equip(p, 'fists', true); if (p.actor && p.actor.act) p.actor.act('sit', { fade: 0 }); }
  function runby(mm, dt) {                                                       // two men, off round the corner and past her nose
    if (!mm.by) return; mm.by.forEach(function (h, n) { var m = mm.men[n ? 'guard1' : 'guard']; if (m) K.go(h, m, n ? { x: 1396, z: 4695 } : { x: 1393, z: 4694 }, 5, dt); });
  }
  function tip(mm, id, at) { K.use(mm, 'tip' + id, at, 'Take the envelope', 0, function () { mm.tips = (mm.tips || 0) + 1; RP.Cash.add(40, 'tip'); }); }
  // what is left out counts as ridden, at the speed a hot lunch expects (and never leaves you too little to make it)
  function cool(mm, was, near, to) { var left = metres(near, to); mm.hotT = Math.min(mm.hotT, Math.max(left / RUN + 12, mm.hotT - Math.max(0, metres(was, to) - left) / RUN)); }
  function ride(o) {
    return { id: o.id, text: o.text, sub: o.sub, at: function () { var a = K.spot(o.spot, o.to); return { x: a.x, y: a.y, z: a.z, r: 7 }; }, checkpoint: true,
      enter: function (mm) { var near = NEAR[o.id]; mm.hop = mm.retry || !near ? 2 : 0; if (mm.retry && near) onto(mm, near); else if (mm.retry || o.first || !mm.cars.bike) bike(mm, o.from); /* (gone on from inside the office before: the bike was never made) */ if (mm.retry && !near) K.be('mara', K.spot('street', o.from, 2, 3)); leg(mm, mm.retry && near || o.from, o.to); K.holds(mm, 'bag', '#a98558'); if (o.enter) o.enter(mm); },
      check: function (mm, dt) { soup(mm, dt); if (NEAR[o.id]) K.hop(mm, mm.cars.bike, NEAR[o.id], o.to, function (was) { cool(mm, was, NEAR[o.id], K.at(o.to)); }); if (o.mid && mm.hop === 2 && K.speed() > 3) K.fill(mm, dt, 7, o.mid === 'mid1' && mm.said.mid1 ? 'mid1b' : o.mid); return K.near(K.spot(o.spot, o.to), 8) && K.speed() < 4; } };
  }

  K.mission({
    id: 'lunch-rush', num: 2, title: 'Lunch Rush', kind: 'story', who: 'mara', giver: 'nell', at: 'diner', needs: ['borrowed-time'], pay: 600,
    people: ['nell', 'nyf14', 'nym14', 'nyf18', 'sentry'],
    blurb: "Who bought Walter's loan? Nell knows how to ask: with lunch. Nobody has ever looked twice at a person holding soup.",
    setup: function (mm) { K.be('mara'); },
    steps: [
      ride({ id: 'one', first: true, mid: 'mid1', text: 'Take the first lunch to the loan office in Chinatown', sub: 'Your delivery bike is outside. Hot soup, better tip.', from: 'diner', to: 'chinatown', spot: 'loan.door',
        enter: function (mm) { if (!mm.retry) K.person(mm, 'nell', K.spot('street', 'diner', 1, 4)); K.say(mm, 'open', { then: function () { K.say(mm, 'ride'); } }); } }),

      { id: 'loan', text: 'Find out who bought the loan', sub: 'Everyone is out. The door is locked, and it is not much of a lock.', at: function () { return K.spot('loan.door', 'chinatown'); }, checkpoint: true,
        enter: function (mm) {
          if (mm.retry) K.be('mara', K.spot('loan.door', 'chinatown', 2)); given(mm); K.say(mm, 'loan'); mm.open = mm.read = false;
          K.use(mm, 'pick', K.spot('loan.door', 'chinatown'), 'Pick the lock', 3.2, function () {
            mm.open = true; RP.emit('door', 'loan', true); tip(mm, 1, K.spot('loan.tip', 'chinatown', -4, 5));
            K.use(mm, 'book', K.spot('loan.desk', 'chinatown', 3, 5.5), 'Read the loan book', 1.4, function () { K.say(mm, 'loanbook', { then: function () { mm.read = true; } }); });
          });
          mm.pickT = 0;
        },
        check: function (mm, dt) { if (!mm.open && RP.Use.held > 0.2 && RP.Use.best && /pick$/.test(RP.Use.best.id)) K.once(mm, 'lock'); return mm.read; } },

      ride({ id: 'two', mid: 'mid2', text: 'Take the second lunch to the records office', sub: 'By City Hall', from: 'chinatown', to: 'cityHall', spot: 'records.door', enter: function (mm) { K.say(mm, 'ride2'); } }),

      { id: 'records', text: "Find the garage's deed", sub: 'Upstairs, visitors with a pass only. Ask nicely, borrow one, or look for another way up.', at: function () { return K.spot('records.desk', 'cityHall'); }, checkpoint: true,
        enter: function (mm) {
          if (mm.retry) K.be('mara', K.spot('records.door', 'cityHall', 2)); mm.pass = mm.deed = false; given(mm, true);
          var g = K.person(mm, 'guard', K.spot('records.desk', 'cityHall', 0, 4.5), 'guard');
          var in_ = function () { if (mm.pass) return; mm.pass = true; K.holds(mm, null); ['ask', 'tray', 'window'].forEach(function (i) { K.unuse(mm, i); }); tip(mm, 2, K.spot('records.tip', 'cityHall', -6, 5));
            K.use(mm, 'deed', K.spot('records.stacks', 'cityHall', 9, 5.5), 'Read the deed', 1.4, function () { K.say(mm, 'deed', { then: function () { mm.deed = true; } }); }); };
          K.use(mm, 'ask', K.spot('records.desk', 'cityHall', 1.2, 4), 'Talk to the guard', 0, function () { K.face(g); K.say(mm, 'records', { do: { pass: in_, nopass: function () { K.tip('The fire escape is in the alley. And there are passes on that tray'); } } }); });
          K.use(mm, 'tray', K.spot('records.tray', 'cityHall', -3, 5), 'Borrow a pass', 1.2, function () { K.once(mm, 'lift'); in_(); });
          K.use(mm, 'window', K.spot('records.window', 'cityHall', 14, 5), 'Climb in by the window', 1.6, function () { K.once(mm, 'windowin'); in_(); });
        },
        check: function (mm) { return mm.deed; } },

      ride({ id: 'three', text: 'Take the last lunch to the lawyer', sub: 'Prentiss Cole, two streets away', from: 'cityHall', to: LAW, spot: 'law.door' }),

      { id: 'law', text: 'Deliver lunch to Mr. Cole', sub: 'Sixth floor. Keep your eyes open and your mouth shut.', at: function () { return K.spot('law.desk', LAW); }, checkpoint: true,
        enter: function (mm) {
          if (mm.retry) K.be('mara', K.spot('law.door', LAW, 2)); mm.seen = false; given(mm, true); K.person(mm, 'desk', K.spot('law.desk', LAW, 1, 5), 'guest');
          var cole = function () { K.person(mm, 'cole', K.spot('law.cole', LAW, 8, 5.5), 'guest'); K.use(mm, 'cole', K.spot('law.cole', LAW, 8, 4.5), 'Deliver the soup', 0.6, function () { K.holds(mm, null);
            K.say(mm, 'cole', { then: function () { K.say(mm, 'invite', { then: function () { mm.seen = true; } }); } }); }); tip(mm, 3, K.spot('law.tip', LAW, 12, 5));
            K.use(mm, 'card', K.spot('law.card', LAW, 10, 4.2), 'Take the invitation', 0.8, function () { T.set('tookinvite'); }); };
          K.say(mm, 'law', { then: function () { K.say(mm, 'doctor', { do: { jonah: function () { K.face(K.person(mm, 'jonah', K.spot('law.in', LAW, -2, 4))); }, crash: function () { RP.emit('broke', { kind: 'vase', pos: K.spot('law.in', LAW, -2, 4), by: null }); } }, then: cole }); } });
        },
        check: function (mm) { return mm.seen; } },

      { id: 'out', text: 'Get out of there', sub: 'Lose the jacket and walk, or run and be quick about it.', at: null, checkpoint: true,
        enter: function (mm) {
          if (mm.retry) K.be('mara', K.spot('law.cole', LAW, 8, 4.5)); mm.plain = false; mm.outT = 0; bike(mm, LAW); K.say(mm, 'trouble', { do: { hunt: function () { mm.hunt = true; } } });
          for (var i = 0; i < 3; i++) K.guard(mm, 'lobby' + i, K.spot('law.lobby' + i, LAW, 22 + i * 7, 3.5), { patrol: [K.spot('', LAW, 30, 3.5), K.spot('', LAW, -20, 3.5)], fists: true });
          K.use(mm, 'jacket', K.spot('law.coats', LAW, 4, 5), 'Change your jacket', 1, function () { mm.plain = true; K.forget('clothes'); K.once(mm, 'walkout'); });
        },
        check: function (mm, dt) {
          var close = 99; for (var k in mm.men) if (/^lobby/.test(k) && mm.men[k].alive) close = Math.min(close, K.to(mm.men[k].pos));
          if (mm.hunt && close < (mm.plain ? 2.5 : 12) && (!mm.plain || K.speed() > 3)) { mm.spotted = true; K.bark('spotted'); }
          mm.outT = K.to(LAW) > (mm.spotted ? 160 : 70) && close > 25 ? mm.outT + dt : 0; return mm.outT > 2 && !!mm.said.trouble;
        } },

      { id: 'bend', text: 'Lose them round the bend in Doyers Street', sub: 'Chinatown. The street turns where nobody can see it coming.', at: function () { var c = chair(0.6, 0); return { x: c.x, y: c.y, z: c.z, r: 3 }; }, checkpoint: true,
        enter: function (mm) { mm.hop = mm.retry ? 2 : 0; if (mm.retry) onto(mm, NEAR.bend); mm.sat = mm.jam = false; K.gone(mm, 'jonah'); K.say(mm, 'doyers'); K.car(mm, 'bastion0', 'bastionTruck', mm.retry ? K.curb(TAIL, TAIL.yaw) : K.curb({ x: LAW.x - 40, z: LAW.z + 55 }), '#8d9094'); chase(mm); K.mark(mm, 'truck', function () { var v = mm.cars.bastion0; return v ? v.pos : DOY; }, 'Bastion', 'eye'); K.use(mm, 'seat', function () { return chair(0.6, 0); }, 'Sit down', 0, function () { mm.sat = true; }); },
        check: function (mm, dt) { K.hop(mm, mm.cars.bike, NEAR.bend, DOY, function () { if (!mm.cars.bastion0) return; K.put(mm.cars.bastion0, K.curb(TAIL, TAIL.yaw)); chase(mm); }); if (K.to(DOY) < 160) shop(mm); var b = mm.cars.bastion0; if (b && !mm.jam && K.to(DOY) < 60) { mm.jam = true; b.driven = null; K.halt(b); K.unmark(mm, 'truck'); if (K.off(b) < 120) K.once(mm, 'jam'); } if (b && !mm.jam && mm.said.doyers && K.off(b) < 45) K.bark('hail'); if (mm.said.doyers && mm.hop === 2 && K.speed() > 3) K.fill(mm, dt, mm.said.doyers2 ? 10 : 6, mm.said.doyers2 ? 'doyers3' : 'doyers2'); if (K.to(DOY) < 14 && !mm.sat) K.bark('sit'); return mm.sat; } },

      { id: 'chair', sights: false, text: '', at: null,
        enter: function (mm) {
          var p = RP.G.player, c = chair(0.12, 0); shop(mm); mm.by = null; mm.shaved = false; T.hush(); K.wantedOff(); K.patrol(false); K.lock(true); mm.seated = c; sit();
          K.face(mm.men.winnie, c); mm.look = 0.12;
          K.say(mm, 'towel', { do: {
            towel: function () { K.dark(-0.86); },
            run: function () { K.gone(mm, 'guard'); K.gone(mm, 'guard1'); K.face(K.person(mm, 'guard', { x: 1412.6, z: 4733.4 }, 'guard'), c); K.face(K.person(mm, 'guard1', { x: 1414.6, z: 4734.6 }, 'guard'), c); },
            gone: function () { mm.by = [{}, {}]; }, light: function () { K.dark(0); },
            jonah: function () { mm.by = mm.seated = null; K.gone(mm, 'guard'); K.gone(mm, 'guard1'); K.face(K.person(mm, 'jonah', chair(2.6, -1.8))); if (p.actor && p.actor.act) p.actor.act(null); },
            done: function () { mm.shaved = true; }
          } });
        },
        check: function (mm, dt) { runby(mm, dt); var c = mm.seated, p = RP.G.player; if (c) { p.pos.x = c.x; p.pos.z = c.z; p.yaw = c.yaw; sit(); } if (mm.look > 0 && (mm.look -= dt) <= 0 && RP.Cam && RP.Cam.reset) { RP.Cam.reset(RP.G.player); RP.Cam.yaw = DOY.yaw + 2.75; }   // (from the street: the chair, Winnie and her pole)
          if (!mm.shaved) return false; K.lock(false); K.patrol(true); return true; } },

      { id: 'end', text: '', film: ['jonah', 'winnie'], enter: function (mm) { K.say(mm, 'end', { then: function () { mm.over = true; } }); }, check: function (mm) { return mm.over; } }
    ],
    medals: [
      { id: 'hot', text: 'Still hot: all three on time', test: function (mm) { return !mm.cold; } },
      { id: 'nobody', text: 'Nobody: walked out unseen', test: function (mm) { return !mm.spotted; } },
      { id: 'tips', text: 'Tip included: all three envelopes', test: function (mm) { return mm.tips >= 3; } }
    ]
  });
})();
