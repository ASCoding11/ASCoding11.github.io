/*
 * The everyday shops you can walk into, all over the island (RP.CORNERS: where, made by tools/rooms/sites.js): a slice counter, a corner grocery, a laundromat, a coffee place, a barber, second-hand books, a pharmacy, a bar; a bakery in Chinatown, records in the Village, buttons in the Garment District. Each kind is one
 * pack (tools/rooms/rooms/slice.py, grocer.py, laundry.py, cafe.py, barber.py, books.py, pharmacy.py, tavern.py, bakery.py, vinyl.py, buttons.py on tools/rooms/corner.py); the sign over the door (parts sign0..3) and who stands behind the counter differ from place to place.
 * A few dollars make you better, a haircut makes City Patrol forget your face, the till and the tip jar make you worse.
 */
(function () {
  'use strict';
  var BODY = ['nym03', 'nyf04', 'nym08', 'nyf09', 'nym12', 'nyf13', 'nym17', 'nyf18', 'nym21', 'nyf06'], KIND = {
    slice: { who: 'Pizza cook', till: [90, 220], snack: 4, meal: 'Eat a slice', enjoy: 'Fold it. Don’t make me watch you use a fork.', hey: 'Hey! Customers eat on that side!', plea: 'Take it! Leave the oven on!', staff: function (q) { return q.x < -0.6 && q.z < 6.8 || q.z > 6.9; } },
    grocer: { who: 'Grocer', till: [120, 280], snack: 6, meal: 'Buy a bacon, egg and cheese', enjoy: 'Salt, pepper, ketchup. I know, I know.', hey: 'Boss, that side is mine!', plea: 'Okay, okay! Don’t scare the cat!', staff: function (q) { return q.x < -1.35 && q.z < 3.9 || q.z > 8; } },
    laundry: { who: 'Laundry', till: [60, 160], hey: 'Back here is drop-off only!', plea: 'It’s mostly quarters!', staff: function (q) { return q.z > 7 && q.x > -0.3 || q.z > 8.2; } },
    cafe: { who: 'Barista', till: [80, 190], snack: 5, meal: 'Have a coffee', enjoy: 'It’s hot. It’s coffee. Go be somebody.', hey: 'The bar is for baristas!', plea: 'Take it! Take the oat milk!', staff: function (q) { return q.x > 0.25 && q.z > 1.7 && q.z < 6.2 || q.z > 7.4; } },
    barber: { who: 'Barber', till: [90, 210], hey: 'Behind there is scissors and me!', plea: 'Take it! Mind the mirrors!', staff: function (q) { return q.z > 5.4 && q.x < -0.9 || q.z > 7; } },
    books: { who: 'Bookseller', till: [40, 130], snack: 3, meal: 'Buy a paperback', enjoy: 'Good one. The butler is innocent. Oh. Sorry.', hey: 'The till is not self-service!', plea: 'It’s a bookshop! What did you expect?', staff: function (q) { return q.z > 6.6; } },
    pharmacy: { who: 'Pharmacist', till: [140, 320], snack: 15, heal: 100, meal: 'Buy a first aid kit', enjoy: 'Twice a day, and stop doing whatever that was.', hey: 'That side is for people with a license!', plea: 'Take it! Leave the insulin!', staff: function (q) { return q.z > 6.1 && q.x > -1.15 || q.z > 8.4; } },
    tavern: { who: 'Bartender', till: [110, 260], snack: 4, meal: 'Have a ginger ale', enjoy: 'On the rocks. Like everybody who comes in here.', hey: 'My side of the wood, friend!', plea: 'Easy! It’s mostly singles!', staff: function (q) { return q.x > 0.95 && q.z > 1.5 && q.z < 6.9 || q.z > 8; } },
    // one neighbourhood's own: Chinatown, the Village and what lies east of it, the Garment District
    bakery: { who: 'Baker', till: [90, 210], snack: 2, meal: 'Buy a pineapple bun', enjoy: 'Still warm. No pineapple. Everybody asks.', hey: 'Tray and tongs! Other side!', plea: 'Take the money! Not the egg tarts!', staff: function (q) { return q.z > 6.3; } },
    vinyl: { who: 'Record man', till: [60, 180], snack: 8, meal: 'Buy a record', enjoy: 'Side B. Trust me. Nobody ever does.', hey: 'Hands off the turntable!', plea: 'Take it! That one’s a first pressing, please!', staff: function (q) { return q.z > 6.6; } },
    buttons: { who: 'Button seller', till: [50, 160], snack: 1, heal: 10, meal: 'Have a button sewn on', enjoy: 'There. Now you’re holding together again.', hey: 'Eleven thousand drawers, and I know every one. Out!', plea: 'Money? In a button shop?', staff: function (q) { return q.z > 6.4; } }
  };
  // on the map and in its search: what the sign says (in the order of sign0..3 in tools/rooms/rooms/<kind>.py) and what it is, so that 'pharmacy' finds one whatever it calls itself
  var MAP = {
    slice: ['f', ['Pizza', 'Big Fold Pizza', 'Mama Knows Pizza', 'Slice & Sons'], 'pizza', 'pizza', 'A slice, a stool, no conversation.', 'Una porción, un taburete, nada de charla.'],
    grocer: ['s', ['Deli Grocery', 'Corner Market', 'Open Late Deli', 'Good Neighbor Grocery'], 'corner grocery', 'tienda de la esquina', 'Everything from milk to batteries, and a cat.', 'De todo, de leche a pilas, y un gato.'],
    laundry: ['s', ['Laundromat', 'Spin City Laundry', 'Wash Dry Fold', 'Suds & Co.'], 'laundromat', 'lavandería', 'Bring quarters.', 'Trae monedas.'],
    cafe: ['f', ['Coffee', 'Second Cup Cafe', 'The Slow Drip', 'Morning People'], 'coffee', 'café', 'It’s hot. It’s coffee.', 'Está caliente. Es café.'],
    barber: ['s', ['Barber Shop', 'Good Side Barbers', 'A Little Off the Top', 'Next! Barbers'], 'barber', 'barbería', 'A haircut, and City Patrol forgets your face.', 'Un corte de pelo, y la Patrulla olvida tu cara.'],
    books: ['s', ['Books', 'Dog-Eared Books', 'Once Read', 'The Last Chapter'], 'books', 'librería', 'Second hand. So are the opinions.', 'De segunda mano. Las opiniones también.'],
    pharmacy: ['s', ['Pharmacy', 'Better by Monday Pharmacy', 'Chemist & Sundries', 'Take Two Drugstore'], 'pharmacy', 'farmacia', 'First aid, and patched up at once.', 'Primeros auxilios, y como nuevo al momento.'],
    tavern: ['f', ['The Last Ferry', 'Low Tide Tavern', 'The Crooked Stool', 'Good Company'], 'bar', 'bar', 'Ginger ale, darts and three booths.', 'Ginger ale, dardos y tres mesas.'],
    bakery: ['f', ['Lucky Oven Bakery', 'Bun Intended', 'Golden Crumb', 'Eight Treasures Cakes'], 'bakery', 'panadería', 'Take a tray and tongs. Pineapple buns, still warm.', 'Toma una bandeja y pinzas. Bollos de piña, aún calientes.'],
    vinyl: ['s', ['Records', 'Needle Drop', 'Side B', 'The Locked Groove'], 'records', 'discos', 'Old records, strong opinions.', 'Discos viejos, opiniones firmes.'],
    buttons: ['s', ['Buttons', 'Trim & Proper', 'Loose Threads', 'Notions of Grandeur'], 'buttons', 'botones', 'Eleven thousand drawers. One button in each hand.', 'Once mil cajones. Un botón en cada mano.']
  };
  function chart() {
    if (!RP.Atlas || !RP.Atlas.add) return; for (var k in RP.CORNERS) RP.CORNERS[k].forEach(function (q, i) {
      var m = MAP[k], s = m[1][dice(q[0], q[1]) % 4], has = function (w) { return s.toLowerCase().indexOf(w) >= 0 ? s : s + ', ' + w; };
      RP.Atlas.add({ key: 'shop.' + k + i, sort: m[0], x: q[0], z: q[1], tier: 3, en: [has(m[2]), m[4]], es: [has(m[3]), m[5]] });
    });
  }
  RP.sys.add('cornershops', { init: chart });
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
      rob: { clerk: { kind: 'guest', name: o.who, body: BODY[(n >>> 4) % BODY.length] }, till: { cash: o.till }, snack: o.snack, heal: o.heal, meal: o.meal, enjoy: o.enjoy, hey: o.hey, plea: o.plea, bell: 7, staff: o.staff,
        things: { tips: { cash: [10, 25], sec: 0.7, label: 'Take the tip jar' }, box: { cash: [140, 360], sec: 1.6, label: 'Take the cash box' } } },
      use: function (r) { sign(r); chair(r); }, leave: function (r) { RP.Use.del(r.id + '.chair'); } });
  });
})();
