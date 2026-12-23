/* 2. Lunch Rush (BIBLE.md): Mara takes soup to three offices and leaves with who bought her father's loan. Three rooms, three ways of
   getting something: a lock, a lie (or a window, or a tray), and being looked straight through. */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, LAW = { x: 1012, z: 5470 };
  var RUN = 13;                                        // m/s a hot lunch expects of you, plus a minute to find the door
  function bike(mm, at) { return K.car(mm, 'bike', 'ebike', K.curb(at), '#c9522f'); }
  function leg(mm, from, to) { var a = K.at(from), b = K.at(to), r = RP.Roads && RP.Roads.route(a.x, a.z, b.x, b.z); mm.hotT = (r ? r.L : 1300) / RUN + 60; mm.wasCold = false; }
  function soup(mm, dt) { if (mm.hotT == null || mm.wasCold) return; mm.hotT -= dt; K.meter('Soup', Math.max(0, mm.hotT / 150), mm.hotT < 25); if (mm.hotT <= 0) { mm.wasCold = true; mm.cold = (mm.cold || 0) + 1; K.meter(null); K.bark('cold'); } }
  function given(mm) { mm.hotT = null; K.meter(null); }
  function tip(mm, id, at) { K.use(mm, 'tip' + id, at, 'Take the envelope', 0, function () { mm.tips = (mm.tips || 0) + 1; RP.Cash.add(40, 'tip'); }); }
  function ride(o) {
    return { id: o.id, text: o.text, sub: o.sub, at: function () { var a = K.spot(o.spot, o.to); return { x: a.x, y: a.y, z: a.z, r: 7 }; }, checkpoint: true,
      enter: function (mm) { if (mm.retry || o.first) bike(mm, o.from); if (mm.retry) K.be('mara', K.spot('street', o.from, 2, 3)); leg(mm, o.from, o.to); if (o.enter) o.enter(mm); },
      check: function (mm, dt) { soup(mm, dt); if (o.mid && K.speed() > 3) K.fill(mm, dt, 22, o.mid === 'mid1' && mm.said.mid1 ? 'mid1b' : o.mid); return K.near(K.spot(o.spot, o.to), 8) && K.speed() < 4; } };
  }

  K.mission({
    id: 'lunch-rush', num: 2, title: 'Lunch Rush', kind: 'story', who: 'mara', giver: 'nell', at: 'diner', needs: ['borrowed-time'], pay: 600,
    people: ['nell', 'nyf14', 'nym14', 'sentry'],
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
          if (mm.retry) K.be('mara', K.spot('records.door', 'cityHall', 2)); mm.pass = mm.deed = false; given(mm);
          var g = K.person(mm, 'guard', K.spot('records.desk', 'cityHall', 0, 4.5), 'guard');
          var in_ = function () { if (mm.pass) return; mm.pass = true; ['ask', 'tray', 'window'].forEach(function (i) { K.unuse(mm, i); }); tip(mm, 2, K.spot('records.tip', 'cityHall', -6, 5));
            K.use(mm, 'deed', K.spot('records.stacks', 'cityHall', 9, 5.5), 'Read the deed', 1.4, function () { K.say(mm, 'deed', { then: function () { mm.deed = true; } }); }); };
          K.use(mm, 'ask', K.spot('records.desk', 'cityHall', 1.2, 4), 'Talk to the guard', 0, function () { K.face(g); K.say(mm, 'records', { do: { pass: in_, nopass: function () { K.tip('The fire escape is in the alley. And there are passes on that tray'); } } }); });
          K.use(mm, 'tray', K.spot('records.tray', 'cityHall', -3, 5), 'Borrow a pass', 1.2, function () { K.once(mm, 'lift'); in_(); });
          K.use(mm, 'window', K.spot('records.window', 'cityHall', 14, 5), 'Climb in by the window', 1.6, function () { K.once(mm, 'windowin'); in_(); });
        },
        check: function (mm) { return mm.deed; } },

      ride({ id: 'three', text: 'Take the last lunch to the lawyer', sub: 'Prentiss Cole, two streets away', from: 'cityHall', to: LAW, spot: 'law.door' }),

      { id: 'law', text: 'Deliver lunch to Mr. Cole', sub: 'Sixth floor. Keep your eyes open and your mouth shut.', at: function () { return K.spot('law.desk', LAW); }, checkpoint: true,
        enter: function (mm) {
          if (mm.retry) K.be('mara', K.spot('law.door', LAW, 2)); mm.seen = false; given(mm); K.person(mm, 'desk', K.spot('law.desk', LAW, 1, 5), 'guest');
          var cole = function () { K.person(mm, 'cole', K.spot('law.cole', LAW, 8, 5.5), 'guest'); K.use(mm, 'cole', K.spot('law.cole', LAW, 8, 4.5), 'Deliver the soup', 0.6, function () {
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

      { id: 'end', text: '', enter: function (mm) { K.gone(mm, 'jonah'); K.say(mm, 'end', { then: function () { mm.over = true; } }); }, check: function (mm) { return mm.over; } }
    ],
    medals: [
      { id: 'hot', text: 'Still hot: all three on time', test: function (mm) { return !mm.cold; } },
      { id: 'nobody', text: 'Nobody: walked out unseen', test: function (mm) { return !mm.spotted; } },
      { id: 'tips', text: 'Tip included: all three envelopes', test: function (mm) { return mm.tips >= 3; } }
    ]
  });
})();
