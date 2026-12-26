/*
 * York Avenue Auctions (RP.Rooms.all.auction), where Lot 47 is sold: foyer, sale room, viewing room upstairs, goods lift, store, loading bay.
 * Ways in: the front doors; the shutter of the loading bay, by its switch inside, a van, or a good heave from the street. The lift goes between the store
 * and the viewing room. What it's made of: tools/rooms/rooms/auction.py. The mission 'golden-gull' (story/m05.js) finds its places here by name.
 */
(function () {
  'use strict';
  var A = 'auction', M5 = 'golden-gull';
  function room() { var r = RP.Rooms.all[A]; return r.st === 'in' ? r : null; }
  function story() { return !!RP.G.mission && RP.G.mission.id === M5; }
  RP.Rooms.add({ id: A, at: { x: 1898.36, z: -2157.75, yaw: 0 }, lamps: [[-6, 3.8, -0.9, 6, 0.38], [0, 3.8, -0.9, 6, 0.42], [6, 3.8, -0.9, 6, 0.38]], stairs: [[8.72, 1.5], [8.72, 10.1], [7.2, 10.1]],
    rob: { clerk: { kind: 'guest', name: 'Front desk' }, till: { cash: [200, 450] }, fuse: 'fuse', bell: 5, not: [M5], goods: 'art', plea: 'That is not your lot!',
      cases: { a: [900, 2], b: [2400, 3.5], c: [700, 1.6], d: [800, 1.8], e: [1300, 2.6] }, staff: function (q) { return q.x > 9.9 || (q.x > 3.5 && q.z > 11.5); } },
    use: function (r) {
      var p = r.points, roll = r.parts.roll0; r.lift = RP.Lift(r, { id: 'auction', at: [4.1, 5.9, 9.35, 11.4], down: 'liftdown', up: 'lift', when: function () { return !story(); } }); if (r.parts.rope) r.parts.rope.show(false);
      RP.Use.add({ id: 'auction.shutter', at: p.shutter, r: 1.6, get label() { return roll.want ? RP.t('Lower the shutter') : RP.t('Raise the shutter'); }, fn: function () { roll.open(roll.want ? 0 : 1); } });
      var o = r.at(13.3, 0, -0.5); RP.Use.add({ id: 'auction.heave', at: { x: o.x, y: 0.15, z: o.z }, r: 2, hold: 2.5, get label() { return RP.t('Force the shutter'); }, when: function () { return !roll.want && !story(); }, fn: function (w) { roll.open(1); if (r.rob) RP.emit('crime', { kind: 'burglary', pos: w.pos, by: w, loud: 12 }); } });
    },
    leave: function () { ['shutter', 'heave'].forEach(function (k) { RP.Use.del('auction.' + k); }); RP.Rooms.all[A].lift.end(); },
    frame: function (r, dt) {
      if (r.parts.rope) { var on = story() && RP.G.mission.plan === 'quiet'; if (r.parts.rope.g.visible !== on) r.parts.rope.show(on); }
      r.lift.frame(dt);
    } });
  // the mission's own doings, shown: the van through the shutter, the gull out of its case
  RP.on('broke', function (o) {
    var r = room(); if (!r || !story()) return;
    if (o.kind === 'shutter') { for (var i = 0; i < 5; i++) r.parts['roll' + i].show(false); if (r.parts.roll0.gate) r.parts.roll0.gate.off = true; RP.W.navStale = true; }
    if (o.kind === 'glass') { RP.Rob.smash(A, 'gullcase'); r.parts['gullcase.loot'].show(false); }
  });
})();
