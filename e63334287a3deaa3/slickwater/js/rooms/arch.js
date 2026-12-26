/*
 * The whispering arch under Grand Central (tools/rooms/rooms/arch.py): say something to the wall in one corner, and whoever stands in the corner across hears it.
 * It stands at street level inside the terminal's own walls, which are solid right through (js/city/landmarks/midtown.js): they give way while somebody is in here, and only then.
 * Mission 10 ends here (js/story/m10.js); afterwards it is a place like others.     points: arch.jonah .mara .marlow .fourth (the corners) .middle .in .up
 */
(function () {
  'use strict';
  var DOOR = { x: 897, y: 0.15, z: 207.1 }, solid = [], wait = 0, due = 0;      // (due: somebody is on the way in: seconds the terminal's wall stays open for them)
  function mission() { var m = RP.Story && RP.Story.now; return m && m.id === 'dust-to-dust' ? m : null; }
  function put(q, yaw) { RP.HUD.fade(function () { var p = RP.G.player; p.pos.set(q.x, q.y, q.z); if (p.vel) p.vel.set(0, 0, 0); p.yaw = yaw; if (RP.Cam.reset) RP.Cam.reset(p); RP.Cam.yaw = yaw; }); }
  function shut() { if (solid.length) { solid.forEach(function (b) { b.off = false; }); solid = []; RP.W.navStale = true; } }
  function walls(r, dt) {
    var p = RP.G.player, m = mission(), on = p && r.has(p.pos.x, p.pos.z, p.pos.y) || m && m.inArch || due > 0 || RP.G.loading && r.asked2; if (due > 0 && !RP.G.loading) due -= dt; if ((wait -= dt) > 0 && !on === !solid.length) return; wait = 0.5;
    if (!on) { shut(); return; } if (solid.length) return; var c = r.at(0, 0, 9); RP.W.near(c.x, c.z, 1, []).forEach(function (b) { if (!b.room && !b.off && b.hx > 8 && b.hz > 8) { b.off = true; solid.push(b); } }); if (solid.length) { RP.W.navStale = true; if (RP.Inside) RP.Inside.stale(r); }
  }
  // the way in from the street, once you've been
  RP.sys.add('arch', { order: 89, start: function () { RP.Use.add({ id: 'arch.down', at: DOOR, r: 1.8, get label() { return RP.t('Go down to the whispering arch'); }, when: function () { return !RP.G.player.vehicle && !(RP.Run && RP.Run.cur) && !!(RP.Run && RP.Run.done && RP.Run.done('dust-to-dust')); }, fn: function () { var r = RP.Rooms.all.arch; due = 1.5; if (r.st === 'in') walls(r, 0); if (RP.Game && RP.Game.go) RP.Game.go(RP.Story.spot('arch.in', 'arch')); } }); }, clear: function () { RP.Use.del('arch.down'); },
    // (while the game is loading nothing is simulated, and whoever is put in here then would be pushed out through the terminal's wall by the first step: it gives way in time)
    frame: function () { var r = RP.Rooms.all.arch, m = mission(), p = RP.G.player; if (r.st === 'in' && (m && m.inArch || due > 0 || p && r.has(p.pos.x, p.pos.z, p.pos.y))) walls(r, 0); } });
  RP.Rooms.add({ id: 'arch', at: { x: 897, z: 200, yaw: Math.PI }, noWall: true, a: 1, b: 1, lazy: function () { return !RP.Story || !!mission(); },
    use: function (r) {
      RP.Use.add({ id: 'arch.up', at: r.points.up, r: 1.8, get label() { return RP.t('Go up to 42nd Street'); }, when: function () { return !mission(); }, fn: function () { put(DOOR, 0); } });
    },
    leave: function () { shut(); RP.Use.del('arch.up'); },
    step: walls
  });
})();
