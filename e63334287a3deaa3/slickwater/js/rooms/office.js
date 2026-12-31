/*
 * The forty-eighth floor of Hale Meridian (RP.Rooms.all.office): where the buildings are bought. You ride up from the lobby (tower.lift) when no mission has the elevators; the second elevator goes on to the penthouse (penthouse.js); a suit may walk about
 * the desks, nobody may go into the corner office or the machine room. What it's made of: tools/rooms/rooms/office.py. Both ends are glass: the city stays, the tower's own face is put away.
 */
(function () {
  'use strict';
  var ids = [], room, late = null;
  function play(n, p, g) { if (RP.Audio.play) RP.Audio.play(n, { pos: p, gain: g }); }
  function free() { var m = RP.Story && RP.Story.now; return !(m && (m.id === 'the-viewing' || m.id === 'the-quiet-room')); }
  function put(q, yaw) { RP.HUD.fade(function () { var p = RP.G.player; p.pos.set(q.x, q.y, q.z); if (p.vel) p.vel.set(0, 0, 0); p.yaw = yaw; if (RP.Cam.reset) RP.Cam.reset(p); RP.Cam.yaw = yaw; play('bell.shop', p.pos, 0.4); }); }
  function suited() { var p = RP.G.player, b = p && p.actor && p.actor.body; return /_suit$/.test(b || '') || String(p && (p.outfit || p.clothes)) === 'suit'; }
  function use(id, u) { u.id = 'office.' + id; ids.push(u.id); RP.Use.add(u); }
  function shut() { return room.parts.corner && room.parts.corner.locked; }
  room = RP.Rooms.add({
    id: 'office', at: { x: 210.6, z: -1010.75, yaw: Math.PI }, lift: 204.85, noWall: true, view: 'city', a: 1, b: 0, lazy: function () { var p = RP.G.player, t = RP.Rooms.all.tower; return !RP.Story || RP.Rooms.here === t || !!p && p.pos.y > 150 && p.pos.y < 260; },   // (it comes in while you cross the lobby)
    rob: { clerk: { kind: 'guest', body: 'nyf14', name: 'Front desk' }, fuse: 'fuse', bell: 6, not: ['the-viewing', 'the-quiet-room'], hey: 'Excuse me! That’s Mr. Hale’s office!', plea: 'I only answer the phone! Take what you want!',
      safe: { cash: [3800, 6200] }, things: { laptop: { cash: [280, 360], sec: 0.8, label: 'Take the laptop' }, pens: { cash: [420, 600], sec: 0.7, label: 'Take the gold pen set' }, parcel: { cash: [60, 140], sec: 0.5, label: 'Take the parcel' } },
      staff: function (q) { return q.z > 14.5 && q.x < 0.7 || Math.abs(q.x) < 3 && q.z > 9.3 && q.z < 12.9 || !suited() && Math.abs(q.x) > 3.3 && q.z < 13; } },
    // after hours only the lamps that nobody turns off
    step: function (r) { var h = RP.Clock.h, n = h < 7 || h >= 20; if (n !== late) { late = n; r.light(n ? 0.12 : 1, n ? 1 : 0, 2); } },
    use: function (r) {
      var p = r.points; ids = []; late = null;
      use('lift', { at: p.lift, r: 1.1, rank: 1, get label() { return RP.t('Take the elevator down'); }, when: free, fn: function () { var q = RP.Rooms.all.tower.points.lift; if (q) put(q, Math.PI + RP.Rooms.all.tower.yaw); } });
      use('up2', { at: p.lift2, r: 1.1, rank: 1, hold: 2.8, get label() { return RP.t('Open the panel and ride to the penthouse'); }, when: function () { return free() && RP.Rooms.all.penthouse.st === 'in'; }, fn: function (w) { var q = RP.Rooms.all.penthouse.points.step; RP.emit('crime', { kind: 'trespass', pos: w.pos, by: w, loud: 0 }); put(q, q.yaw); } });
      if (r.parts.corner) r.parts.corner.lock('Mr. Hale’s office. Locked');
      use('pick', { at: p.cornerdoor, r: 1.1, rank: 3, hold: 3, get label() { return RP.t('Pick the lock'); }, when: shut, fn: function (w) { r.parts.corner.unlock(); play('mech.open', w.pos, 0.6); RP.emit('crime', { kind: 'burglary', pos: w.pos, by: w, loud: 0 }); } });
      use('in', { at: p.cornerin, r: 1, rank: 3, get label() { return RP.t('Unlock the door'); }, when: shut, fn: function () { r.parts.corner.unlock(); } });
    },
    leave: function () { ids.forEach(RP.Use.del); ids = []; }
  });
  // the way up: in the lobby, at the same elevator
  RP.sys.add('office', { order: 72, step: function () {
    var t = RP.Rooms.all.tower, on = !!t && t.st === 'in' && !!t.points.lift, k = 'office.up'; if (on === !!RP.Use.all[k]) return; if (!on) return RP.Use.del(k);
    RP.Use.add({ id: k, at: t.points.lift, r: 1.3, rank: 1, get label() { return RP.t('Take the elevator to 48'); }, when: function (w) { return free() && room.st === 'in' && !w.vehicle && !(t.rob && t.rob.alarm); }, fn: function () { put(room.points.lift, 0); } });
  } });
})();
