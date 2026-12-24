/*
 * The everyday shops you can walk into, all over the island (RP.CORNERS: where, made by tools/rooms/sites.js): a slice counter, a corner grocery, a laundromat, a coffee place, a barber, second-hand books, a pharmacy, a bar. Each kind is one
 * pack (tools/rooms/rooms/slice.py, grocer.py, laundry.py, cafe.py, barber.py, books.py, pharmacy.py, tavern.py on tools/rooms/corner.py); the sign over the door (parts sign0..3) and who stands behind the counter differ from place to place.
 * A few dollars make you better, a haircut makes City Patrol forget your face, the till and the tip jar make you worse.
 */
(function () {
  'use strict';
  var BODY = ['nym03', 'nyf04', 'nym08', 'nyf09', 'nym12', 'nyf13', 'nym17', 'nyf18', 'nym21', 'nyf06'], KIND = {
    slice: { till: [90, 220], snack: 4, meal: 'Eat a slice', enjoy: 'Fold it. Don’t make me watch you use a fork.', hey: 'Hey! Customers eat on that side!', plea: 'Take it! Leave the oven on!', staff: function (q) { return q.x < -0.6 && q.z < 6.8 || q.z > 6.9; } },
    grocer: { till: [120, 280], snack: 6, meal: 'Buy a bacon, egg and cheese', enjoy: 'Salt, pepper, ketchup. I know, I know.', hey: 'Boss, that side is mine!', plea: 'Okay, okay! Don’t scare the cat!', staff: function (q) { return q.x < -1.35 && q.z < 3.9 || q.z > 8; } },
    laundry: { till: [60, 160], hey: 'Back here is drop-off only!', plea: 'It’s mostly quarters!', staff: function (q) { return q.z > 7 && q.x > -0.3 || q.z > 8.2; } },
    cafe: { till: [80, 190], snack: 5, meal: 'Have a coffee', enjoy: 'It’s hot. It’s coffee. Go be somebody.', hey: 'The bar is for baristas!', plea: 'Take it! Take the oat milk!', staff: function (q) { return q.x > 0.25 && q.z > 1.7 && q.z < 6.2 || q.z > 7.4; } },
    barber: { till: [90, 210], hey: 'Behind there is scissors and me!', plea: 'Take it! Mind the mirrors!', staff: function (q) { return q.z > 5.4 && q.x < -0.9 || q.z > 7; } },
    books: { till: [40, 130], snack: 3, meal: 'Buy a paperback', enjoy: 'Good one. The butler is innocent. Oh. Sorry.', hey: 'The till is not self-service!', plea: 'It’s a bookshop! What did you expect?', staff: function (q) { return q.z > 6.6; } },
    pharmacy: { till: [140, 320], snack: 15, heal: 100, meal: 'Buy a first aid kit', enjoy: 'Twice a day, and stop doing whatever that was.', hey: 'That side is for people with a license!', plea: 'Take it! Leave the insulin!', staff: function (q) { return q.z > 6.1 && q.x > -1.15 || q.z > 8.4; } },
    tavern: { till: [110, 260], snack: 4, meal: 'Have a ginger ale', enjoy: 'On the rocks. Like everybody who comes in here.', hey: 'My side of the wood, friend!', plea: 'Easy! It’s mostly singles!', staff: function (q) { return q.x > 0.95 && q.z > 1.5 && q.z < 6.9 || q.z > 8; } }
  };
  function dice(x, z) { var v = Math.imul(Math.round(x * 100), 0x9E3779B1) ^ Math.imul(Math.round(z * 100), 0x85EBCA6B); v = Math.imul(v ^ v >>> 15, 0x2C1B3C6D); return (v ^ v >>> 13) >>> 0; }
  function sign(r) { var n = dice(r.x, r.z) % 4; for (var i = 0; i < 4; i++) if (r.parts['sign' + i]) r.parts['sign' + i].show(i === n); }
  var CUT = 25, next = 0;   // a haircut, as at the tailor's (js/rooms/tailor.js): City Patrol forgets your face
  function chair(r) {
    if (!r.points.chair) return; RP.Use.add({ id: r.id + '.chair', at: r.points.chair, r: 1.3, get label() { return RP.t('Get a haircut') + ' · $' + CUT; },
      when: function () { var s = RP.Rob && RP.Rob.state(r.id); return !RP.G.mission && !(s && (s.alarm || s.fear)) && r.st === 'in' && RP.G.time > next; }, fn: function () {
        if (!RP.Cash.pay(CUT, 'barber')) { RP.emit('sub', RP.t('Barber: ') + RP.t('The sign says twenty-five. The sign is not a suggestion.'), 2.5); return; }
        next = RP.G.time + 60; var known = RP.Police && RP.Police.clues.some(function (c) { return c.kind === 'face'; }); if (RP.Police) RP.Police.forget('face');
        RP.emit('sub', RP.t('Barber: ') + (known ? RP.t('Done. Whoever they are looking for, it isn’t you.') : RP.t('There. Now you look like you have a lawyer.')), 3);
      } });
  }
  for (var k in RP.CORNERS) RP.CORNERS[k].forEach(function (q, i) {
    var o = KIND[k], n = dice(q[0], q[1]);
    RP.Rooms.add({ id: k + i, pack: k, at: { x: q[0], z: q[1], yaw: q[2] }, corner: true, w: k === 'grocer' || k === 'pharmacy' ? 5.6 : 5,   // (w: its front, known before its pack is)
      rob: { clerk: { kind: 'guest', name: 'Counter', body: BODY[(n >>> 4) % BODY.length] }, till: { cash: o.till }, snack: o.snack, heal: o.heal, meal: o.meal, enjoy: o.enjoy, hey: o.hey, plea: o.plea, bell: 7, staff: o.staff,
        things: { tips: { cash: [6, 24], sec: 0.7, label: 'Take the tip jar' }, box: { cash: [140, 360], sec: 1.6, label: 'Take the cash box' } } },
      use: function (r) { sign(r); chair(r); }, leave: function (r) { RP.Use.del(r.id + '.chair'); } });
  });
})();
