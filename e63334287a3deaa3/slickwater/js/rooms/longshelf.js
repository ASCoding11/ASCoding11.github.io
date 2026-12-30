/*
 * The Long Shelf at Broadway and 12th Street, inside (tools/rooms/rooms/longshelf.py): the house, its awnings and the carts on the pavement are js/city/landmarks/villageseast.js.
 * You come in by the red door in the middle of the Broadway side. A guidebook leads to the nearest of Walter's boxes you haven't found (js/story/boxes.js); behind glass at the back lies
 * something worth more than the rest of the shop.
 *   points: longshelf.door .counter .clerk .raredoor .case.first .chair .table .mid, and .b0 to .b2, where people look at books
 */
(function () {
  'use strict';
  var PI = Math.PI, DOOR = { x: 924.87, y: 0.15, z: 2611 }, IN = 1.8986, GUIDE = 15, REST = 60, ids = [], folk = [], day = null, tired = 0;
  function P() { return RP.G.player; }
  function play(n, p, g) { if (RP.Audio.play) RP.Audio.play(n, { pos: p, gain: g }); }
  function put(q, yaw) { RP.HUD.fade(function () { var p = P(); p.pos.set(q.x, q.y, q.z); if (p.vel) p.vel.set(0, 0, 0); p.yaw = yaw; if (RP.Cam.reset) RP.Cam.reset(p); RP.Cam.yaw = yaw; }); }
  function sub(t) { RP.emit('sub', RP.t('Bookseller') + ': ' + RP.t(t), 3.5); }
  function calm() { var s = RP.Rob && RP.Rob.state('longshelf'); return !(s && (s.fear || s.alarm)); }
  RP.Rooms.add({
    id: 'longshelf', at: { x: 926.2, z: 2610.55, yaw: IN }, lift: 53, noWall: true, a: 1, b: 0.7,
    rob: {
      clerk: { kind: 'guest', name: 'Bookseller' }, till: { cash: [240, 480] }, bell: 8, hey: 'Rare books is by appointment!', plea: 'Take the money! Leave the first editions!', goods: 'art', cases: { first: [2600, 3.2] },
      things: { tips: { cash: [10, 25], sec: 0.7, label: 'Take the tip jar' } }, staff: function (q) { return q.z > 16.3 && q.x > 0.9 || q.x > 4.4 && q.z < 4.7; }
    },
    use: function (r) {
      var p = r.points, g = r.parts.rare; ids = []; day = null; r.parts.out.lock('Out to Broadway'); g.lock('Rare books. Please ask');
      function use(id, u) { u.id = 'longshelf.' + id; ids.push(u.id); RP.Use.add(u); }
      use('in', { at: DOOR, r: 1.7, get label() { return RP.t('Go into the bookshop'); }, when: function () { return !P().vehicle; }, fn: function () { play('door.wood.shut', P().pos, 0.4); put(p.door, r.yaw); } });
      use('out', { at: p.door, r: 1.3, rank: 2, get label() { return RP.t('Out to Broadway'); }, fn: function () { play('door.wood.shut', P().pos, 0.4); put(DOOR, IN - PI); } });
      use('rare', { at: p.raredoor, r: 1.1, rank: 2, hold: 3.4, get label() { return RP.t('Pick the lock'); }, when: function () { return !!g.locked; }, fn: function () { g.unlock(); play('mech.open', p.raredoor, 0.6); RP.emit('crime', { kind: 'burglary', pos: P().pos, by: P(), loud: 0 }); } });
      use('guide', { at: p.counter, r: 1.6, get label() { return RP.t('Buy a guidebook') + ' · $' + GUIDE; }, when: function () { return calm() && !RP.G.mission && !!next(); }, fn: guide });
      use('read', { at: p.chair, r: 1.5, hold: 0.8, get label() { return RP.t('Read a chapter'); }, when: function () { return calm() && !RP.G.mission && !(RP.Police && RP.Police.level) && RP.G.time > tired; }, fn: function () {
        tired = RP.G.time + REST; RP.HUD.fade(function () { var w = P(); if (RP.Clock.set) RP.Clock.set((RP.Clock.h + 1) % 24); w.hp = Math.min(w.maxHp || 100, w.hp + 30); RP.emit('sub', RP.t('It was the brother. It is always the brother.'), 3); }); } });
    },
    leave: function () { ids.forEach(RP.Use.del); home(); },
    step: function (r) { var here = RP.Rooms.here === r; if (here && !folk.length) seat(r); else if (!here && folk.length) home(); if (folk.length && folk[0].act !== 'cower' && !calm()) folk.forEach(function (h) { h.act = 'cower'; }); },
    frame: function (r) { var d = !(RP.night > 0.5); if (d === day) return; day = d; r.parts.day0.show(d); }
  });
  // the nearest box of Walter's not found yet, once you know there are any: it becomes the pin on your map
  function next() {
    var B = RP.Story && RP.Story.boxes, s, p = P(), best = null, bd = 1e9; if (!B || !RP.Run.done('borrowed-time')) return null; s = RP.part('story', { flags: {} }).boxes || {};
    B.list.forEach(function (b) { if (s[b.id] || RP.Marks.all.pin && Math.hypot(RP.Marks.all.pin.x - b.x, RP.Marks.all.pin.z - b.z) < 5) return; var d = Math.hypot(b.x - p.pos.x, b.z - p.pos.z); if (d < bd) { bd = d; best = b; } }); return best;
  }
  function guide() {
    var b = next(); if (!b) return; if (!RP.Cash.pay(GUIDE, 'guidebook')) { sub('Fifteen. It has maps in it.'); return; }
    RP.Marks.add({ id: 'pin', x: b.x, z: b.z, icon: 'pin', name: 'A box of Walter’s', edge: true, goal: true }); sub('Somebody wrote in this one. A little gray box, and a cross on the map.');
  }
  function seat(r) {
    if (!RP.Crowd || RP.Crowd.ready && !RP.Crowd.ready()) return;
    ['b0', 'b1', 'b2'].forEach(function (n, i) { var q = r.points[n], h = q && RP.Crowd.add({ x: q.x, y: q.y, z: q.z, yaw: q.yaw, act: i ? 'text' : 'stand', speed: 0, kind: 'guest', brolly: false, carry: null }); if (h) folk.push(h); });
  }
  // on the map it stands under another name than on its own awning: the awning's is the right one
  var named = false;
  RP.sys.add('longshelf', { clear: function () { folk = []; }, frame: function () {
    if (named || !RP.Atlas || !RP.Atlas.ready) return; named = true; RP.Atlas.places.forEach(function (q) { if (q.key !== 'strand') return; q.en = ['The Long Shelf, books', 'Sixteen miles of shelves, less one. The good ones are behind glass.']; q.es = ['The Long Shelf, librería', 'Veinticinco kilómetros de estantes, menos uno. Los buenos están tras el cristal.']; });
  } });
  function home() { folk.forEach(function (h) { RP.Crowd.remove(h); }); folk = []; }
})();
