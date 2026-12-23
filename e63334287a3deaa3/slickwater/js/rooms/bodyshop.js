/*
 * Bent Out of Shape (RP.Rooms.all.bodyshop), auto body on East 69th Street. Its shutter goes up for a car that comes near. Stop inside, press Use, and for $250 the car is mended and
 * painted another colour, and City Patrol looks for the old one. The mission 'golden-gull' (js/story/m05.js) has its bar welded on here: 'shop.loud' and 'shop.weld' are this
 * room's points. What it's made of: tools/rooms/rooms/bodyshop.py.
 */
(function () {
  'use strict';
  var PRICE = 250, COLORS = ['#8f1f1b', '#1f4d7a', '#c9a227', '#2f5a3c', '#d9d6cc', '#23262a', '#b4541d', '#5b2f5f', '#7d8a90', '#e8e4d8'], next = 0, busy = 0, want = null;
  function mine() { var p = RP.G.player; return p && p.vehicle && !p.vehicle.ty.air && !p.vehicle.ty.water ? p.vehicle : null; }
  function work(r, v) {
    var roll = r.parts.roll0; if (!RP.Cash.pay(PRICE, 'paint')) { RP.emit('sub', RP.t('Sal: ') + RP.t('Two hundred and fifty. Paint doesn’t grow on cars.'), 2.5); return; }
    busy = 1; v.vx = v.vz = 0; roll.open(0); RP.after(1.8, function () {
      if (RP.Audio && RP.Audio.play) RP.Audio.play('spray', { pos: v.pos, gain: 0.7 });
      RP.after(1.4, function () {
        busy = 0; if (!v.h || r.st !== 'in') return; var c; do { c = COLORS[next++ % COLORS.length]; } while (c === v.hex); RP.Vehicles.mend(v); RP.Vehicles.paint(v, c); if (RP.Police) RP.Police.forget('car');
        RP.emit('painted', v); RP.emit('sub', RP.t('Sal: ') + RP.t('Never seen this car before. Neither have you.'), 3); roll.open(1);
      });
    });
  }
  RP.Rooms.add({ id: 'bodyshop', at: { x: 1561.3, z: -1938.3, yaw: Math.PI }, low: 3.0, as: { 'shop.loud': 'bar', 'shop.weld': 'welder' },
    rob: { clerk: { kind: 'worker', name: 'Sal' }, till: { cash: [120, 260] }, safe: { cash: [900, 1700] }, bell: 6, staff: function (q) { return q.x < -2.6 && q.z > 2.3 && q.z < 4.3; } },
    use: function (r) {
      var roll = r.parts.roll0, p = r.points; want = null;
      RP.Use.add({ id: 'bodyshop.paint', at: p.car, r: 3, rank: 1, get label() { return RP.t('Fix and repaint') + ' · $' + PRICE; }, when: function () { var v = mine(); return v && !busy && !v.dead && !RP.G.mission && Math.hypot(v.vx || 0, v.vz || 0) < 1.5; }, fn: function () { work(r, mine()); } });
      RP.Use.add({ id: 'bodyshop.roller', at: p.roller, r: 1.8, get label() { return roll.want ? RP.t('Lower the roller door') : RP.t('Raise the roller door'); }, when: function () { return !busy && !mine(); }, fn: function () { roll.open(roll.want ? 0 : 1); } });
    },
    leave: function () { RP.Use.del('bodyshop.paint'); RP.Use.del('bodyshop.roller'); busy = 0; want = null; },
    frame: function (r) {   // up for a car that comes near, down again when it has gone; what somebody does by hand in between stays
      if (busy) return; var v = mine(), m = r.points.car, d = v ? Math.hypot(v.pos.x - m.x, v.pos.z - m.z) : 99, w = d < 17 ? 1 : d > 24 ? 0 : want; if (w !== want) { if (w || want) r.parts.roll0.open(w); want = w; }
    } });
})();
