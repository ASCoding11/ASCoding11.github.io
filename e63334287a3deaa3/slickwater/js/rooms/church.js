/*
 * Most Precious Blood in Little Italy, inside (tools/rooms/rooms/church.py): the building on Baxter Street is js/city/landmarks/lowereastchurch.js, and you come in by its middle door.
 * A place to be left alone in: a candle for a wish, and a pew where City Patrol gives up on you, so long as nobody saw you come in. In daylight the windows burn; at night they are dark and most of the lamps are down.
 *   points: church.door .candles .pew .front .confess .notice .priest, and .sit0 to .sit3, where people sit
 */
(function () {
  'use strict';
  var PI = Math.PI, DOOR = { x: 1161.6, y: 0.15, z: 4443.95 }, IN = 1.636, WISH = 2, SIT = 25, ids = [], folk = [], day = null, said = 0, lit = 0;
  var SAYS = ['Take your time. The candles are two dollars, the quiet is free.', 'Whoever you are hiding from, they will want to wipe their feet.', 'The organ is out of tune. So is the organist. We forgive them both.'];
  function P() { return RP.G.player; }
  function play(n, p, g, rate) { if (RP.Audio.play) RP.Audio.play(n, { pos: p, gain: g, rate: rate || 1 }); }
  function put(q, yaw) { RP.HUD.fade(function () { var p = P(); p.pos.set(q.x, q.y, q.z); if (p.vel) p.vel.set(0, 0, 0); p.yaw = yaw; if (RP.Cam.reset) RP.Cam.reset(p); RP.Cam.yaw = yaw; }); }
  function sub(t) { RP.emit('sub', RP.t('Caretaker') + ': ' + RP.t(t), 3.5); }
  function calm() { var s = RP.Rob && RP.Rob.state('church'); return !(s && s.fear); }
  RP.Rooms.add({
    id: 'church', at: { x: 1163.75, z: 4443.8, yaw: IN }, lift: 33, noWall: true, a: 1, b: 0.7,
    flights: [{ line: [[0, 20.2], [0, 21.7]], y: [0, 0.45] }],   // the three low steps up to the altar
    rob: { clerk: { kind: 'guest', name: 'Caretaker', at: 'priest' }, bell: 9, hey: 'Not in here. Please.', plea: 'There is nothing here to take!' },
    use: function (r) {
      var p = r.points; ids = []; day = null; r.parts.out.lock('It opens on Baxter Street');
      function use(id, u) { u.id = 'church.' + id; ids.push(u.id); RP.Use.add(u); }
      use('in', { at: DOOR, r: 1.8, get label() { return RP.t('Go into the church'); }, when: function () { return !P().vehicle; }, fn: function () {
        var seen = RP.Police && RP.Police.level > 0 && RP.Police.seen; if (seen) { RP.emit('sub', RP.t('Not with City Patrol watching the door.'), 2.5); return; } play('door.wood.shut', P().pos, 0.5); put(p.door, r.yaw); } });
      use('out', { at: p.door, r: 1.3, rank: 2, get label() { return RP.t('Out to Baxter Street'); }, fn: function () { play('door.wood.shut', P().pos, 0.5); put(DOOR, IN - PI); } });
      use('candle', { at: p.candles, r: 1.4, hold: 0.8, get label() { return RP.t('Light a candle') + ' · $' + WISH; }, when: function () { return calm() && RP.G.time > lit; }, fn: function (w) {
        if (!RP.Cash.pay(WISH, 'candle')) return; lit = RP.G.time + 20; w = w || P(); w.hp = Math.min(w.maxHp || 100, w.hp + 15); RP.emit('sub', RP.t('You make a wish. It is about money, mostly.'), 3); } });
      use('sit', { at: p.pew, r: 1.6, hold: 0.8, get label() { return RP.t(RP.Sit && RP.Sit.on ? 'Stay a while longer' : RP.Police && RP.Police.level > 0 ? 'Sit down until they stop looking' : 'Sit down for a while'); }, when: function () { return calm() && !RP.G.mission && !(RP.Police && RP.Police.seen); }, fn: function () {
        RP.HUD.fade(function () { var K = RP.Police, w = P(); if (K && K.level > 0) { if (K.level < 3) K.clear(); else K.hid += SIT; } if (RP.Clock.set) RP.Clock.set((RP.Clock.h + 0.5) % 24); w.hp = Math.min(w.maxHp || 100, w.hp + 25); if (RP.Sit) { RP.Sit.down(r.at(1.5, 0, 9.55), r.yaw, p.pew); RP.Cam.yaw = r.yaw; } }); } });
      use('talk', { at: { x: p.front.x, y: p.front.y, z: p.front.z }, r: 2, get label() { return RP.t('Talk to the caretaker'); }, when: function () { return calm() && !!(RP.Rob && RP.Rob.state('church')); }, fn: function () { sub(SAYS[said++ % SAYS.length]); } });
    },
    leave: function () { ids.forEach(RP.Use.del); home(); },
    step: function (r) {
      var here = RP.Rooms.here === r; if (here && !folk.length) seat(r); else if (!here && folk.length) home(); if (folk.length && folk[0].act === 'sit' && !calm()) folk.forEach(function (h) { h.act = 'cower'; });
    },
    frame: function (r) { var d = !(RP.night > 0.5); if (d === day) return; day = d; r.ta = d ? 1 : 0.42; r.tb = d ? 0.7 : 1; for (var i = 0; i < 10; i++) if (r.parts['day' + i]) r.parts['day' + i].show(d); }
  });
  // four people in the pews (js/crowd.js): they duck when somebody makes trouble
  function seat(r) {
    if (!RP.Crowd || RP.Crowd.ready && !RP.Crowd.ready()) return;
    ['sit0', 'sit1', 'sit2', 'sit3'].forEach(function (n) { var q = r.points[n], h = q && RP.Crowd.add({ x: q.x, y: q.y, z: q.z, yaw: q.yaw, act: 'sit', speed: 0, kind: 'guest', brolly: false, carry: null }); if (h) folk.push(h); });
  }
  function home() { folk.forEach(function (h) { RP.Crowd.remove(h); }); folk = []; }
  RP.sys.add('church', { clear: function () { folk = []; }, init: function () {   // (its own line on the map, in place of the bare name there)
    if (RP.Atlas && RP.Atlas.add) RP.Atlas.add({ key: 'leBlood', sort: 'c', x: DOOR.x, z: DOOR.z, tier: 2, en: ['Most Precious Blood Church', 'The door is open. A candle is two dollars, and nobody asks what you did.'], es: ['Iglesia de la Preciosísima Sangre', 'La puerta está abierta. Una vela cuesta dos dólares y nadie pregunta qué hiciste.'] });
  } });
})();
