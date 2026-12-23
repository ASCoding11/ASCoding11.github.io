/*
 * Seams Likely and A Little Off (RP.Rooms.all.tailor): a tailor and a barber in one tenement front on East 63rd Street, with one workroom behind both.
 * At the mirror you change (js/locker.js); in the chair, for the price of both, City Patrol forgets your face. The mission 'golden-gull' (js/story/m05.js)
 * tries its suit on here: 'shop.clever' and 'shop.tailor' are this room's points. What it's made of: tools/rooms/rooms/tailor.py.
 */
(function () {
  'use strict';
  var PRICE = 30, at = 0;
  function open(r) { var s = RP.Rob && RP.Rob.state('tailor'); return !RP.G.mission && !(s && s.alarm) && r.st === 'in'; }
  RP.Rooms.add({ id: 'tailor', at: { x: 1257.0, z: -1697.8, yaw: Math.PI }, as: { 'shop.clever': 'fitting', 'shop.tailor': 'seller' },
    rob: { clerk: { kind: 'guest', name: 'Tailor' }, till: { cash: [160, 340] }, safe: { cash: [1100, 2100] }, bell: 6, staff: function (q) { return q.z > 8.7 || q.z > 7.1 && q.x < 1.8 && q.x > -1.5; } },
    use: function (r) {
      RP.Use.add({ id: 'tailor.mirror', at: r.points.fitting, r: 1.3, label: RP.t('Try something on'), when: function () { return open(r) && RP.Locker && RP.Locker.may(); }, fn: function () { RP.Locker.open(); } });
      RP.Use.add({ id: 'tailor.chair', at: r.points.chair, r: 1.4, get label() { return RP.t('Haircut and shave') + ' · $' + PRICE; }, when: function () { return open(r) && RP.G.time > at; }, fn: function () {
        if (!RP.Cash.pay(PRICE, 'barber')) { RP.emit('sub', RP.t('Barber: ') + RP.t('Come back with thirty dollars. Or a hat.'), 2.5); return; }
        at = RP.G.time + 60; var known = RP.Police && RP.Police.clues.some(function (c) { return c.kind === 'face'; }); if (RP.Police) RP.Police.forget('face');
        RP.emit('sub', RP.t('Barber: ') + (known ? RP.t('There. Your own mother would walk past you.') : RP.t('There. You look like somebody who pays taxes.')), 3);
      } });
    },
    leave: function () { RP.Use.del('tailor.mirror'); RP.Use.del('tailor.chair'); } });
})();
