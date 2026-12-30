/*
 * What is up in Hale Meridian for mission 16: the Quiet Room on the 94th floor (RP.Rooms.all.quiet: a room of white felt wedges, Walter's round door, and what is behind it)
 * and the freight elevator on its way there (RP.Rooms.all.liftcar). What they're made of: tools/rooms/rooms/quiet.py and liftcar.py. The mission itself only knows
 * js/story/tower.js, which draws plain stand-ins; this file takes a stand-in's place as soon as the room is in, and answers the same calls: K.tower.show('white' or 'car', on),
 * .door(0..1), .empty(shelf). The places are the same to the centimetre, so nothing in the mission changes.
 */
(function () {
  'use strict';
  var A, show, at, dr, em, clear, k = 0, gone = {}, mark = null, S = { white: { step: 2, is: /^(entry|chair|lock[AB]|door|inside|far|guard\d|shelf\d)$/ }, car: { step: 1, is: /^car\d?$/ } }, room;
  function add(n, o) { var s = S[n]; o.noWall = true; o.a = o.b = 1; o.lazy = function () { var m = RP.Story && RP.Story.now; return !RP.Story || !!s.want || !!m && m.id === 'the-quiet-room' && m.step >= s.step; }; return s.room = RP.Rooms.add(o); }
  room = add('white', { id: 'quiet', at: { x: 210.6, z: -1003.6, yaw: Math.PI }, lift: 379.85, use: function () { mark = null; set(); scratch(); }, leave: function () { if (mark) { mark.m.removeFromParent(); mark.d.forEach(function (d) { d.dispose(); }); mark = null; } } });
  add('car', { id: 'liftcar', at: { x: 216.6, z: -1017.9, yaw: Math.PI }, lift: 299.85 });
  function set() {   // the round door and the shelves, as the mission last left them
    var d = room.parts.round, i, q; if (!d) return;
    d.t = d.want = k; d.turn(-1.75 * k); d.boxes.forEach(function (b) { b[0].off = k > 0.55; b[0].nocol = k > 0.05 && k <= 0.55; }); for (i = 0; i < 8; i++) if ((q = room.parts['load' + i])) q.show(!gone[i]);
  }
  // what Walter scratched on the inside of it, with a nail, where only somebody who had got it open would ever see
  function scratch() {
    var d = room.parts.round; if (!d || mark) return; var c = document.createElement('canvas'), x, t, g, m, o; c.width = 1024; c.height = 512; x = c.getContext('2d'); x.textAlign = 'center'; x.lineJoin = 'round'; x.translate(512, 256); x.rotate(-0.05); x.font = 'italic 118px "Segoe Script", "Bradley Hand", Georgia, serif';
    [RP.t('Told you'), RP.t('it took two.')].forEach(function (s, n) { var y = n * 150 - 36; x.lineWidth = 7; x.strokeStyle = 'rgba(28,32,34,.55)'; x.strokeText(s, n * 16 + 3, y + 4); x.lineWidth = 3.4; x.strokeStyle = '#f4f7f7'; x.strokeText(s, n * 16, y); }); x.lineWidth = 3; x.beginPath(); x.moveTo(330, 128); x.lineTo(402, 176); x.stroke();
    t = new THREE.CanvasTexture(c); t.colorSpace = 'srgb'; t.anisotropy = 8; g = new THREE.PlaneGeometry(1.8, 0.9); m = new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, depthWrite: false, color: '#c9ced0' }); o = new THREE.Mesh(g, m); o.position.set(-1.82, 1.62, 0.56); d.g.add(o); mark = { m: o, d: [t, g, m] };
  }
  function real(s) { return s.room.st === 'in'; }
  function hook() {   // (the story's files come after the rooms')
    A = RP.Story && RP.Story.tower; if (!A || show) return; show = A.show; at = A.at; dr = A.door; em = A.empty; clear = A.clear;
    A.at = function (n) { var q = at(n); for (var i in S) if (S[i].is.test(n) && S[i].room.set) q.room = S[i].room.id; return q; };
    A.show = function (n, v) {
      var s = S[n]; if (!s) return show(n, v); v = v !== false; if (v && !s.want && n === 'white') { gone = {}; k = 0; } s.want = v; if (!v) { if (s.stand) { s.stand = false; show(n, false); } return; }
      if (real(s)) { if (n === 'white') set(); } else if (!s.stand) { s.stand = true; show(n, true); }
    };
    A.door = function (q) { k = q; dr(q); if (real(S.white)) set(); };
    A.empty = function (i) { gone[i] = 1; em(i); if (real(S.white)) set(); };
    A.clear = function () { for (var i in S) S[i].want = S[i].stand = false; clear(); };
  }
  // the room has come while its stand-in was up: they change places
  RP.sys.add('quiet', { order: 71, init: hook, frame: function () { for (var i in S) if (S[i].stand && real(S[i])) { S[i].stand = false; show(i, false); if (i === 'white') set(); } } });
})();
