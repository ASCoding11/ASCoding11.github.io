/*
 * Pike's, the jeweller's on 47th Street (RP.Rooms.all.jewel). Ways in: the shop door; the big window, for a truck; the upstairs door beside it, which
 * leads to the workshop over the shop and, at the end of the hall, to the shop's back door. In the workshop floor are boards over the private room.
 * What it's made of: tools/rooms/rooms/jewel.py. The mission 'forty-seven' (story/m09.js) finds its places here by name and brings its own Pike.
 */
(function () {
  'use strict';
  var J = 'jewel', M9 = 'forty-seven';
  function room() { var r = RP.Rooms.all[J]; return r.st === 'in' ? r : null; }
  function lift(r) { var b = r.parts.boards; if (!b || b.up) return; b.up = true; b.show(false); RP.W.navStale = true; if (RP.FX) { var q = r.points.workshop; RP.FX.dust(q.x - 0.9, q.y + 0.1, q.z, 0, 1, 0, '#c9bfae', 12, 0.3, 1.2); } if (RP.Audio.play) RP.Audio.play('door.wood.open', { gain: 0.8, rate: 0.8 }); }
  RP.Rooms.add({ id: J, at: { x: 475.935, z: -156.55, yaw: 0 },
    // the stairs to the workshop, foot to top (tools/rooms/rooms/jewel.py), so whoever is after you can follow
    flights: [{ line: [[5.17, 2.85], [5.17, 8.15]], y: [0, 3] }],
    rob: { clerk: { kind: 'guest', name: 'Pike' }, till: { cash: [300, 600] }, safe: { at: 'safe', loot: 'loot', cash: [3500, 5000] }, fuse: 'fuse', bell: 5, not: [M9],
      cases: { a: [450, 1.6], b: [550, 2], c: [700, 2.4], d: [800, 2.8], e: [900, 3.2], f: [1200, 3.8], g: [1400, 4.4], h: [2600, 5] },
      staff: function (q) { return q.z > 12.1 || q.x < -2.35; } },
    use: function (r) {
      var q = r.points.workshop; if (q) RP.Use.add({ id: 'jewel.boards', at: { x: q.x, y: q.y, z: q.z }, r: 1.3, hold: 2.5, get label() { return RP.t('Lift the boards'); }, when: function () { return !r.parts.boards.up && !(RP.G.mission && RP.G.mission.id === M9); }, fn: function () { lift(r); } });
    }, leave: function () { RP.Use.del('jewel.boards'); } });
  // the mission's own doings, shown: a truck in the window, boards up, a case emptied (its prompt says which only by where you stand)
  RP.on('broke', function (o) { var r = room(); if (!r || !RP.G.mission || RP.G.mission.id !== M9) return; if (o.kind === 'shopfront') RP.Rob.smash(J, 'window'); if (o.kind === 'floor') lift(r); });
  RP.on('take', function () { var r = room(), p = RP.G.player, best = null, bd = 3; if (!r || !p || !r.def.rob) return; 'abcdefgh'.split('').forEach(function (k) { var q = r.points['case.' + k], g = r.parts['case.' + k + '.loot'], d = q && g && g.g.visible ? Math.hypot(q.x - p.pos.x, q.z - p.pos.z) : 9; if (d < bd) { bd = d; best = k; } }); if (best) { RP.Rob.smash(J, 'case.' + best); r.parts['case.' + best + '.loot'].show(false); } });
})();
