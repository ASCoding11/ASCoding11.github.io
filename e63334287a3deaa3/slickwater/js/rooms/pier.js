/*
 * Bay 36 (RP.Rooms.all.pier), in the shed behind the tow pound on Pier 36: Bastion's store of things nobody has come back for. A roller door on the yard (it can be picked, and it is loud),
 * a staff door beside it (quiet, but it opens in front of the guard's hut), a cage with a lock of its own. While missions 1 and 4 use the yard both doors stay shut.
 * What it's made of: tools/rooms/rooms/pier.py.
 */
(function () {
  'use strict';
  var NOT = ['borrowed-time', 'slow-tail'], ids = [], late = null;
  function free() { var m = RP.G.mission; return !(m && NOT.indexOf(m.id) >= 0); }
  function crime(w, loud) { RP.emit('crime', { kind: 'burglary', pos: w.pos, by: w, loud: loud }); }
  function play(n, p, g) { if (RP.Audio.play) RP.Audio.play(n, { pos: p, gain: g }); }
  function use(id, u) { u.id = 'pier.' + id; ids.push(u.id); RP.Use.add(u); }
  RP.Rooms.add({
    id: 'pier', at: { x: 2675.20, z: 4610.85, yaw: -0.9385 }, low: 4.2,
    rob: { clerk: { kind: 'worker', body: 'nym08', name: 'Night guard' }, fuse: 'fuse', bell: 7, not: NOT, hey: 'You got Form 88-C? No? Then you were never here. Out!', plea: 'It’s not even my stuff! It’s nobody’s stuff!',
      safe: { cash: [1100, 1900] }, things: { watches: { cash: [1300, 1900], sec: 1.6, label: 'Take the tray of watches' }, silver: { cash: [520, 760], sec: 1.2, label: 'Take the silver cup' } },
      staff: function (q) { return q.z > 0.4; } },
    step: function (r) { var h = RP.Clock.h, n = h < 6.5 || h >= 19; if (n !== late) { late = n; r.light(n ? 0.1 : 1, n ? 1 : 0, 2); } },   // (at night two lamps and the hut)
    use: function (r) {
      late = null; var p = r.points, P = r.parts, roll = P.roll0; ids = []; P.staff.lock('Staff only'); P.cage.lock('The cage is locked');
      use('roller', { at: p.outroll, r: 1.8, rank: 1, hold: 2.2, get label() { return RP.t('Force the roller door'); }, when: function (w) { return free() && !roll.want && !w.vehicle; }, fn: function (w) { roll.open(1); play('creak', w.pos, 0.8); crime(w, 1); } });
      use('inside', { at: p.roller, r: 1.6, rank: 1, get label() { return roll.want ? RP.t('Lower the roller door') : RP.t('Raise the roller door'); }, fn: function () { roll.open(roll.want ? 0 : 1); } });
      use('staff', { at: p.outstaff, r: 1.2, rank: 3, hold: 2.6, get label() { return RP.t('Pick the lock'); }, when: function (w) { return free() && !!P.staff.locked && !w.vehicle; }, fn: function (w) { P.staff.unlock(); play('mech.open', w.pos, 0.5); crime(w, 0); } });
      use('out', { at: p.staffdoor, r: 1, rank: 3, get label() { return RP.t('Unlock the door'); }, when: function () { return !!P.staff.locked; }, fn: function () { P.staff.unlock(); } });
      use('cage', { at: p.cagedoor, r: 1.1, rank: 3, hold: 3.2, get label() { return RP.t('Pick the lock'); }, when: function () { return !!P.cage.locked; }, fn: function (w) { P.cage.unlock(); P.cage.open(1); play('mech.open', w.pos, 0.6); crime(w, 0); } });
    },
    leave: function () { ids.forEach(RP.Use.del); ids = []; }
  });
})();
