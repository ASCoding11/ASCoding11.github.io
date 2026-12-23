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
  function leaves(r, n, v) { ['a', 'b'].forEach(function (s) { r.parts['lift' + n + s].want = v; }); }
  function ride(r, up) {   // the two cabins are the same: shut the doors on one, open them on the other
    if (r.ride) return; r.ride = { t: 0, up: up }; leaves(r, 0, 0); leaves(r, 1, 0); if (RP.Audio.play) RP.Audio.play('door.slide', { gain: 0.6 });
  }
  function inside(r, p) { var q = r.loc(p.pos.x, p.pos.z); return q.x > 4.1 && q.x < 5.9 && q.z > 9.35 && q.z < 11.4; }
  RP.Rooms.add({ id: A, at: { x: 1898.36, z: -2157.75, yaw: 0 },
    rob: { clerk: { kind: 'guest', name: 'Front desk' }, till: { cash: [200, 450] }, fuse: 'fuse', bell: 5, not: [M5], goods: 'art', plea: 'That is not your lot!',
      cases: { a: [900, 2], b: [2400, 3.5], c: [700, 1.6], d: [800, 1.8], e: [1300, 2.6] }, staff: function (q) { return q.x > 9.9 || (q.x > 3.5 && q.z > 11.5); } },
    use: function (r) {
      var p = r.points, roll = r.parts.roll0; leaves(r, 0, 1); leaves(r, 1, 1); if (r.parts.rope) r.parts.rope.show(false);
      RP.Use.add({ id: 'auction.shutter', at: p.shutter, r: 1.6, get label() { return roll.want ? RP.t('Lower the shutter') : RP.t('Raise the shutter'); }, fn: function () { roll.open(roll.want ? 0 : 1); } });
      var o = r.at(13.3, 0, -0.5); RP.Use.add({ id: 'auction.heave', at: { x: o.x, y: 0.15, z: o.z }, r: 2, hold: 2.5, get label() { return RP.t('Force the shutter'); }, when: function () { return !roll.want && !story(); }, fn: function (w) { roll.open(1); if (r.rob) RP.emit('crime', { kind: 'burglary', pos: w.pos, by: w, loud: 12 }); } });
      [['up', 'liftdown', true, 'Take the lift up'], ['down', 'lift', false, 'Take the lift down']].forEach(function (d) { RP.Use.add({ id: 'auction.' + d[0], at: p[d[1]], r: 1.1, get label() { return RP.t(d[3]); }, when: function (w) { return !r.ride && !story() && inside(r, w); }, fn: function () { ride(r, d[2]); } }); });
    },
    leave: function () { ['shutter', 'heave', 'up', 'down'].forEach(function (k) { RP.Use.del('auction.' + k); }); RP.Rooms.all[A].ride = null; },
    frame: function (r, dt) {
      if (r.parts.rope) { var on = story() && RP.G.mission.plan === 'quiet'; if (r.parts.rope.g.visible !== on) r.parts.rope.show(on); }
      var d = r.ride, p = RP.G.player; if (!d) return; d.t += dt;
      if (!d.done && d.t > 2.4) { d.done = true; if (p && !p.car && inside(r, p)) { var y = (d.up ? r.points.lift : r.points.liftdown).y; p.pos.y = y; if (p.vel) p.vel.y = 0; } if (RP.Audio.play) RP.Audio.play('bell.shop', { gain: 0.4 }); leaves(r, 0, 1); leaves(r, 1, 1); }
      if (d.t > 3.4) r.ride = null;
    } });
  // the mission's own doings, shown: the van through the shutter, the gull out of its case
  RP.on('broke', function (o) {
    var r = room(); if (!r || !story()) return;
    if (o.kind === 'shutter') { for (var i = 0; i < 5; i++) r.parts['roll' + i].show(false); if (r.parts.roll0.gate) r.parts.roll0.gate.off = true; RP.W.navStale = true; }
    if (o.kind === 'glass') { RP.Rob.smash(A, 'gullcase'); r.parts['gullcase.loot'].show(false); }
  });
})();
