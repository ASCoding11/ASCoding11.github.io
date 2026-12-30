/*
 * Fulton Market (RP.Rooms.all.seaport), the hall under the brick building at the Seaport: a long fish counter, shellfish on ice, fruit, flowers, a chowder bar. 'keep-it-running' (js/story/m07.js)
 * walks through it. The building is js/city/landmarks/fultonstreet.js: its street side, one dark sheet, is folded away while the room is in and the room brings a whole new one, 55 m of it.
 * What it's made of: tools/rooms/rooms/seaport.py.
 */
(function () {
  'use strict';
  RP.Rooms.add({
    id: 'seaport', at: { x: 1458.15, z: 5713.3, yaw: 2.6326 }, landmark: 'fultonMarket', hall: [-14.7, 14.7, 18.8], plan: [[1, 0, 14.6], [-1, 0, 14.6]],
    rob: { clerk: { kind: 'guest', body: 'nym10', name: 'Fishmonger' }, not: ['keep-it-running'], till: { cash: [260, 520] }, snack: 7, meal: 'Eat a bowl of chowder', enjoy: 'Red or white, it’s still the harbor.', hey: 'Behind the counter you wear boots!', plea: 'Take it! Mind the ice!',
      staff: function (q) { return q.z > 11 && q.x < 5.4 || q.z > 15; }, things: { tips: { cash: [9, 31], sec: 0.5, label: 'Take the tip jar' }, lobster: { cash: [40, 40], sec: 1.2, label: 'Take the blue lobster' }, box: { cash: [480, 900], sec: 1.6, label: 'Take the cash box' } } }
  });
})();
