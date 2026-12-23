/*
 * Plain White (RP.Rooms.all.gallery), a gallery on West 24th Street: the hall, a dark room where a film goes round, the office with the safe, the store with a steel door of its own on the
 * street (pick it and nobody at the desk has seen you come in). What it's made of: tools/rooms/rooms/gallery.py.
 */
(function () {
  'use strict';
  function locked(r) { return !!r.parts.staff.locked; }
  RP.Rooms.add({
    id: 'gallery', at: { x: -919.0, z: 1659.865, yaw: Math.PI },
    rob: { clerk: { kind: 'guest', body: 'nyf16', name: 'Front desk' }, fuse: 'fuse', bell: 5, goods: 'art', hey: 'The office isn’t part of the show.', plea: 'It’s insured! Take the bricks!',
      safe: { cash: [1500, 2600] }, cases: { a: [1300, 2.4], b: [2200, 3] }, things: { small: { cash: [1700, 2400], sec: 2.2, label: 'Take the small painting' } },
      staff: function (q) { return q.x > 3.6 || q.z > 11 && q.x > -1.2; } },
    use: function (r) {
      r.parts.staff.lock('Locked'); var p = r.points.staffdoor, l = r.loc(p.x, p.z), o = r.at(l.x, 0, -0.6);
      RP.Use.add({ id: 'gallery.staff', at: o, r: 1.5, rank: 3, hold: 2.6, get label() { return RP.t('Pick the lock'); }, when: function (w) { return locked(r) && !w.vehicle; }, fn: function (w) { r.parts.staff.unlock(); if (RP.Audio.play) RP.Audio.play('mech.open', { pos: w.pos, gain: 0.6 }); RP.emit('crime', { kind: 'burglary', pos: w.pos, by: w, loud: 0 }); } });
      RP.Use.add({ id: 'gallery.bolt', at: p, r: 1.1, rank: 3, get label() { return RP.t('Draw the bolt'); }, when: function () { return locked(r); }, fn: function () { r.parts.staff.unlock(); } });
    },
    leave: function () { RP.Use.del('gallery.staff'); RP.Use.del('gallery.bolt'); }
  });
})();
