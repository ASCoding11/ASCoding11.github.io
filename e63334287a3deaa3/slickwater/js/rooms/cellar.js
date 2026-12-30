/*
 * The Cellar on Seventh Avenue South (tools/rooms/rooms/cellar.py), a jazz club at the foot of fifteen red stairs: the building is js/city/landmarks/villageswest.js (vanguard). The Hartwell Four play
 * what the radio plays of them (js/radio.js, Blue Window), all day and all night; people come after dark. Sit through a set and City Patrol has gone home. The till and the tip jar are for anybody
 * nobody is looking at, the safe is in the office, and the office has a ladder to the sidewalk.
 *   points: cellar.front (the head of the stairs, inside) .in .counter .clerk .till .sit .tips .safe .hatch .office .stage .band0-3 .g0 ...
 */
(function () {
  'use strict';
  var PI = Math.PI, OUT = 1.6597, DOOR = { x: -6.16, y: 0.15, z: 2790.75 }, HATCH = { x: -6.05, y: 0.19, z: 2787.7 }, SONGS = ['blue1', 'blue3', 'blue2'], ids = [], band = [], folk = [], said = 0, song = 0, set = null, room = null, late = null;
  var SAYS = ['Fifteen stairs down. Going up is extra.', 'They have played that one every night since the piano arrived. It arrived by accident.', 'If you hear a wrong note, it was on purpose. That is the whole idea.'];
  function P() { return RP.G.player; }
  function play(n, p, g) { if (RP.Audio.play) RP.Audio.play(n, { pos: p, gain: g }); }
  function put(q, yaw) { RP.HUD.fade(function () { var p = P(); p.pos.set(q.x, q.y, q.z); if (p.vel) p.vel.set(0, 0, 0); p.yaw = yaw; p.ppos = null; p.fallStart = q.y; if (RP.Cam.reset) RP.Cam.reset(p); RP.Cam.yaw = yaw; }); }
  function sub(t) { RP.emit('sub', RP.t('Bartender') + ': ' + RP.t(t), 3.5); }
  function calm() { var s = RP.Rob && RP.Rob.state('cellar'); return !(s && (s.fear || s.alarm)); }
  function night() { var h = RP.Clock.h; return h >= 18 || h < 4; }
  function watched() { return RP.Police && RP.Police.level > 0 && RP.Police.seen; }

  // ------------------------------------------------------------------ the band's sound: the song itself, louder the nearer the stage
  function tune(on) {
    var A = RP.Audio, c = A && A.ctx, I = A && A.index && A.index(); if (!on) { if (set) { var s = set; set = null; s.g.gain.cancelScheduledValues(c.currentTime); s.g.gain.setTargetAtTime(0, c.currentTime, 0.25); setTimeout(function () { s.el.pause(); s.el.removeAttribute('src'); s.el.load(); s.n.disconnect(); s.g.disconnect(); }, 1200); } return; }
    if (set || !A || !A.ok || !c || c.state !== 'running' || !I || !I.songs || !A.music) return;
    var el = new Audio(); el.preload = 'auto'; el.crossOrigin = 'anonymous'; set = { el: el, n: c.createMediaElementSource(el), g: c.createGain(), v: 0 }; set.g.gain.value = 0; set.n.connect(set.g); set.g.connect(A.music); el.onended = next; next();
  }
  // (a song that has been played gets the hands of the house: roomsound.js)
  function next() { if (!set) return; if (set.played && folk.length && calm()) { var m = { x: 0, y: 0, z: 0 }; folk.forEach(function (h) { m.x += h.pos.x / folk.length; m.y += h.pos.y / folk.length; m.z += h.pos.z / folk.length; }); RP.emit('applause', { pos: m, people: folk.length, room: 'cellar' }); } set.played = true; var id = SONGS[song++ % SONGS.length], v = RP.Audio.index().songs[id]; set.el.src = RP.Audio.base + id + '.mp3?v=' + (v ? v[1] : 0); var p = set.el.play(); if (p && p.catch) p.catch(function () {}); }
  function loud(r) { if (!set) return; var p = P(), q = r.points.stage, d = Math.hypot(p.pos.x - q.x, p.pos.y - q.y, p.pos.z - q.z), v = 1.15 / (1 + d / 7) * (calm() ? 1 : 0); if (Math.abs(v - set.v) > 0.01) { set.v = v; set.g.gain.setTargetAtTime(v, RP.Audio.ctx.currentTime, 0.2); } }

  RP.Rooms.add({
    id: 'cellar', at: { x: -7.161, z: 2790.84, yaw: OUT - PI }, lift: 70, noWall: true, a: 1, b: 0.6,
    flights: [{ line: [[0, 5.2], [0, 0.85]], y: [0, 2.72] }],   // the fifteen red stairs: without them nobody finds the way down to the club
    rob: {
      clerk: { kind: 'guest', name: 'Bartender' }, till: { cash: [240, 460] }, safe: { cash: [1100, 1900] }, snack: 6, heal: 35, meal: 'Drink a ginger ale', enjoy: 'It comes with a cherry. You did not ask for a cherry.', bell: 8, hey: 'The show is on the other side!', plea: 'Take it! Just let them finish the song!',
      staff: function (q) { return q.z > 5.3 && q.z < 6.5 && q.x > 1.2 || q.z < 5.1 && q.x < -0.8; }, things: { tips: { cash: [18, 44], sec: 0.7, label: 'Take the tip jar' } }
    },
    use: function (r) {
      var p = r.points; ids = []; room = r;
      function use(id, u) { u.id = 'cellar.' + id; ids.push(u.id); RP.Use.add(u); }
      use('in', { at: DOOR, r: 1.9, get label() { return RP.t('Down to The Cellar'); }, when: function () { return !P().vehicle; }, fn: function () { if (watched()) { RP.emit('sub', RP.t('Not with City Patrol watching the door.'), 2.5); return; } play('door.wood.shut', P().pos, 0.5); put(p.front, r.yaw); } });
      use('out', { at: p.front, r: 1.0, rank: 2, get label() { return RP.t('Up to Seventh Avenue'); }, fn: function () { play('door.wood.shut', P().pos, 0.5); put(DOOR, OUT); } });
      use('hatch', { at: p.hatch, r: 1.0, hold: 0.8, get label() { return RP.t('Climb out by the hatch'); }, fn: function () { play('door.wood.shut', P().pos, 0.5); put(HATCH, OUT); } });
      use('down', { at: HATCH, r: 1.1, hold: 1.2, get label() { return RP.t('Lift the cellar hatch'); }, when: function () { return !P().vehicle && !watched(); }, fn: function () { play('door.wood.shut', P().pos, 0.5); put(p.hatch, r.yaw); } });
      use('sit', { at: p.sit, r: 1.4, hold: 0.8, get label() { return RP.t(RP.Sit && RP.Sit.on ? 'Stay a while longer' : RP.Police && RP.Police.level > 0 ? 'Sit in the dark until they stop looking' : 'Sit down for a set'); }, when: function () { return calm() && !RP.G.mission && !(RP.Police && RP.Police.seen); }, fn: function () {
        RP.HUD.fade(function () { var K = RP.Police, w = P(); if (K && K.level > 0) { if (K.level < 3) K.clear(); else K.hid += 25; } RP.Clock.set((RP.Clock.h + 1) % 24); w.hp = Math.min(w.maxHp || 100, w.hp + 40); if (RP.Sit) { RP.Sit.down(r.at(-0.5, 0, 7.62), r.yaw + 0.75, p.sit); RP.Cam.yaw = r.yaw; } next(); RP.emit('sub', RP.t('Four songs. Two of them were the same song.'), 3); }); } });
      use('ask', { at: p.stage, r: 1.5, get label() { return RP.t('Ask for another song') + ' · $5'; }, when: function () { return calm() && !!set; }, fn: function () { if (!RP.Cash.pay(5, 'song')) return; next(); RP.emit('sub', RP.t('They nod. They were going to play it anyway.'), 2.5); } });
      use('talk', { at: p.clerk, r: 1.9, get label() { return RP.t('Talk to the bartender'); }, when: function () { return calm() && !!(RP.Rob && RP.Rob.state('cellar')); }, fn: function () { sub(SAYS[said++ % SAYS.length]); } });
    },
    leave: function () { ids.forEach(RP.Use.del); home(); tune(false); room = null; },
    step: function (r) {
      var here = RP.Rooms.here === r, n = night(); if (here) { if (!band.length) stage(r); if (late !== n) { late = n; crowd(r, n); } if (calm()) tune(true); } else { if (band.length) home(); if (set) tune(false); }
      if (set) loud(r); if (band.length && !band[0].hid && !calm()) band.concat(folk).forEach(function (h) { h.hid = 1; h.act = 'cower'; });
    },
    frame: function () { if (!band.length || !set) return; for (var i = 0, t = set.el.currentTime; i < band.length; i++) if (!band[i].hid) band[i].yaw = band[i].y0 + 0.045 * Math.sin(t * 3.1 + i * 1.7); }   // (they sway a little)
  });
  function one(r, n, act, L) { var q = r.points[n], h = q && RP.Crowd.add({ x: q.x, y: q.y, z: q.z, yaw: q.yaw, act: act, speed: 0, kind: 'guest', brolly: false, carry: null }); if (h) { h.y0 = h.yaw; L.push(h); } }
  function stage(r) { if (!RP.Crowd || RP.Crowd.ready && !RP.Crowd.ready()) return; ['sit', 'sit', 'stand', 'stand'].forEach(function (a, i) { one(r, 'band' + i, a, band); }); late = null; }
  function crowd(r, n) { folk.forEach(function (h) { RP.Crowd.remove(h); }); folk = []; if (!band.length) { late = null; return; } for (var i = 0; r.points['g' + i]; i++) if (n ? i % 3 !== 2 : i % 6 === 1) one(r, 'g' + i, 'sit', folk); }
  function home() { band.concat(folk).forEach(function (h) { RP.Crowd.remove(h); }); band = []; folk = []; late = null; }
  RP.sys.add('cellar', { clear: function () { band = []; folk = []; late = null; tune(false); }, init: function () {
    if (RP.Atlas && RP.Atlas.add) RP.Atlas.add({ key: 'theCellar', sort: 'h', x: DOOR.x, z: DOOR.z, tier: 2, en: ['The Cellar', 'Fifteen red stairs down, and The Hartwell Four at the bottom of them. Sit through a set and nobody is looking for you anymore.'], es: ['The Cellar', 'Quince escalones rojos hacia abajo, y al fondo The Hartwell Four. Quédate un pase entero y ya nadie te busca.'] });
  } });
})();
